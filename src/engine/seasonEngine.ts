import { nanoid } from 'nanoid';
import type { RngFn } from './rng';
import { clamp, randInt, shuffle } from './rng';
import type { Bracket, Level, PlayerCharacter, ScheduledGame, Season, Team, WorldState } from './types';
import { emptySeasonStats } from './types';
import { getTeam, teamRoster, allTeams } from './worldQuery';
import { athleteOverall } from './attributes';
import { addHistory } from './historyEngine';

/** Realistic full-schedule game counts per level — every one of these is playable, see gameSimEngine.ts. */
export const SEASON_LENGTH: Record<'hs' | 'college' | 'pro' | 'international', number> = { hs: 26, college: 30, pro: 82, international: 34 };

export function conferencePeers(world: WorldState, team: Team): Team[] {
  return allTeams(world).filter((t) => t.conferenceId === team.conferenceId && t.division === team.division && t.id !== team.id);
}

/** Distributes `totalGames` across `opponents`, roughly balanced home/away, weighting the designated rival in slightly more often for a real recurring-rivalry feel. */
export function generateSchedule(rng: RngFn, homeTeamId: string, opponents: Team[], totalGames: number, rivalId: string | null): ScheduledGame[] {
  const games: ScheduledGame[] = [];
  if (opponents.length === 0) return games;
  const pool: Team[] = [];
  while (pool.length < totalGames) {
    const shuffled = shuffle(rng, opponents);
    for (const t of shuffled) {
      pool.push(t);
      if (t.id === rivalId) pool.push(t);
      if (pool.length >= totalGames) break;
    }
  }
  const trimmed = pool.slice(0, totalGames);
  for (let week = 0; week < trimmed.length; week++) {
    const opp = trimmed[week];
    const isHome = week % 2 === 0;
    games.push({
      id: nanoid(10),
      week,
      homeTeamId: isHome ? homeTeamId : opp.id,
      awayTeamId: isHome ? opp.id : homeTeamId,
      played: false,
      isRivalry: opp.id === rivalId,
      isPlayoff: false,
    });
  }
  return games;
}

export function startSeason(rng: RngFn, world: WorldState, player: PlayerCharacter, rivalId: string | null): Season {
  const team = getTeam(world, player.teamId)!;
  const division = team.division;
  const lengthKey = division === 'hs' ? 'hs' : division === 'college' ? 'college' : division === 'international' ? 'international' : 'pro';
  const opponents = conferencePeers(world, team);
  const schedule = generateSchedule(rng, team.id, opponents, SEASON_LENGTH[lengthKey], rivalId);
  team.wins = 0;
  team.losses = 0;
  for (const opp of opponents) { opp.wins = 0; opp.losses = 0; }
  player.seasonStats = emptySeasonStats();
  return { year: world.year, level: player.level, teamId: team.id, schedule, results: [], phase: 'regular', madeAllStarGame: false, bracket: null };
}

export function nextUnplayedGame(season: Season): ScheduledGame | null {
  return season.schedule.find((g) => !g.played) ?? null;
}

/** Fast strength-based resolution for a game the player isn't part of — keeps conference standings alive without needing full moment-by-moment detail for every other team. */
export function simulateAbstractGame(rng: RngFn, home: Team, away: Team): { homeScore: number; awayScore: number } {
  const gap = home.strength - away.strength;
  let homeScore = Math.round(68 + gap / 3 + 3 + randInt(rng, -10, 10));
  let awayScore = Math.round(68 - gap / 3 - 3 + randInt(rng, -10, 10));
  homeScore = clamp(homeScore, 40, 130);
  awayScore = clamp(awayScore, 40, 130);
  if (homeScore === awayScore) homeScore += 1;
  return { homeScore, awayScore };
}

/** Resolves every other still-unplayed game scheduled for the same week as the player's next game, so conference standings/rankings stay consistent even though the player only plays their own team's games in detail. */
export function simulateConferenceWeek(rng: RngFn, world: WorldState, season: Season, week: number): void {
  const team = getTeam(world, season.teamId)!;
  const peers = conferencePeers(world, team);
  for (const peer of peers) {
    // Give each peer a same-week opponent drawn from the pool (approximate — this
    // world doesn't maintain a full cross-team schedule, only the player's own).
    const opponentPool = peers.filter((p) => p.id !== peer.id).concat([team]);
    if (opponentPool.length === 0) continue;
    const opp = opponentPool[week % opponentPool.length];
    const { homeScore, awayScore } = simulateAbstractGame(rng, peer, opp);
    if (homeScore > awayScore) { peer.wins += 1; } else { peer.losses += 1; }
  }
}

export function recordGameResult(world: WorldState, player: PlayerCharacter, season: Season, game: ScheduledGame, homeScore: number, awayScore: number, playerBox: { points: number; rebounds: number; assists: number; steals: number; blocks: number; turnovers: number; fieldGoalsMade?: number; fieldGoalsAttempted?: number; threesMade?: number; threesAttempted?: number } | null, performance: 'great' | 'good' | 'ok' | 'poor' | null, notableMoments: string[]): void {
  game.played = true;
  const homeTeam = getTeam(world, game.homeTeamId)!;
  const awayTeam = getTeam(world, game.awayTeamId)!;
  const winnerId = homeScore > awayScore ? homeTeam.id : awayTeam.id;
  if (winnerId === homeTeam.id) { homeTeam.wins += 1; awayTeam.losses += 1; } else { awayTeam.wins += 1; homeTeam.losses += 1; }

  season.results.push({ gameId: game.id, homeScore, awayScore, winnerTeamId: winnerId, playerStatline: playerBox, performance, notableMoments });

  if (playerBox) {
    const won = winnerId === player.teamId;
    player.seasonStats.gamesPlayed += 1;
    player.seasonStats.points += playerBox.points;
    player.seasonStats.rebounds += playerBox.rebounds;
    player.seasonStats.assists += playerBox.assists;
    player.seasonStats.steals += playerBox.steals;
    player.seasonStats.blocks += playerBox.blocks;
    player.seasonStats.turnovers += playerBox.turnovers;
    player.seasonStats.fieldGoalsMade += playerBox.fieldGoalsMade ?? 0;
    player.seasonStats.fieldGoalsAttempted += playerBox.fieldGoalsAttempted ?? 0;
    player.seasonStats.threesMade += playerBox.threesMade ?? 0;
    player.seasonStats.threesAttempted += playerBox.threesAttempted ?? 0;
    if (won) player.seasonStats.wins += 1; else player.seasonStats.losses += 1;

    player.careerStats.gamesPlayed += 1;
    player.careerStats.points += playerBox.points;
    player.careerStats.rebounds += playerBox.rebounds;
    player.careerStats.assists += playerBox.assists;
    player.careerStats.steals += playerBox.steals;
    player.careerStats.blocks += playerBox.blocks;
    player.careerStats.turnovers += playerBox.turnovers;
    player.careerStats.fieldGoalsMade += playerBox.fieldGoalsMade ?? 0;
    player.careerStats.fieldGoalsAttempted += playerBox.fieldGoalsAttempted ?? 0;
    player.careerStats.threesMade += playerBox.threesMade ?? 0;
    player.careerStats.threesAttempted += playerBox.threesAttempted ?? 0;
    if (won) player.careerStats.wins += 1; else player.careerStats.losses += 1;
  }
}

export function seasonComplete(season: Season): boolean {
  return season.schedule.every((g) => g.played);
}

export function computePpg(stats: { points: number; gamesPlayed: number }): number {
  return stats.gamesPlayed === 0 ? 0 : Math.round((stats.points / stats.gamesPlayed) * 10) / 10;
}

/** Per-game average for any counting stat — RPG/APG/SPG/BPG all share this shape. */
export function perGameAvg(total: number, gamesPlayed: number): number {
  return gamesPlayed === 0 ? 0 : Math.round((total / gamesPlayed) * 10) / 10;
}

/** Shooting percentage, 0-100 — 0 on no attempts rather than NaN/Infinity. */
export function shootingPct(made: number, attempted: number): number {
  return attempted === 0 ? 0 : Math.round((made / attempted) * 1000) / 10;
}

export function averageTeamOverall(world: WorldState, player: PlayerCharacter, team: Team): number {
  const roster = teamRoster(world, player, team);
  if (roster.length === 0) return 30;
  return Math.round(roster.reduce((sum, a) => sum + athleteOverall(a), 0) / roster.length);
}

export function nextLevel(level: Level): Level | null {
  const order: Level[] = ['hs_freshman', 'hs_sophomore', 'hs_junior', 'hs_senior', 'college_fr', 'college_so', 'college_jr', 'college_sr'];
  const idx = order.indexOf(level);
  if (idx === -1 || idx === order.length - 1) return null;
  return order[idx + 1];
}

/** One label per round of a 3-round, 8-team bracket — index 0 is round 1, so the final game (round 3) always reads "Championship", never mislabeled as a semifinal. */
const BRACKET_ROUND_LABELS = ['Quarterfinals', 'Semifinals', 'Championship'];
/** Standard 8-team bracket seeding: seed 0 faces seed 7, 1 faces 6, etc. */
const SEED_PAIR_MAP = [7, 6, 5, 4, 3, 2, 1, 0];

/** Ranks the player's team against its conference peers by wins to find a bracket seed — top 8 qualify, same as a real conference/league postseason field. */
function bracketSeed(world: WorldState, season: Season): number {
  const team = getTeam(world, season.teamId)!;
  const peers = conferencePeers(world, team);
  const field = [team, ...peers].sort((a, b) => b.wins - a.wins || a.losses - b.losses);
  return field.findIndex((t) => t.id === team.id);
}

/** Picks a fresh bracket opponent for the player's next round — the other side of the bracket isn't simulated as a full tree, so this approximates "whoever won over there" with a peer team roughly matched to the round's stakes. */
function pickBracketOpponent(rng: RngFn, world: WorldState, season: Season, excludeTeamId: string): Team {
  const team = getTeam(world, season.teamId)!;
  const peers = conferencePeers(world, team).filter((t) => t.id !== excludeTeamId);
  if (peers.length === 0) return getTeam(world, excludeTeamId)!;
  const ranked = shuffle(rng, peers).sort((a, b) => b.strength - a.strength);
  return ranked[0];
}

function appendBracketGame(world: WorldState, season: Season, opponent: Team, roundLabel: string): void {
  const team = getTeam(world, season.teamId)!;
  const isHome = season.schedule.length % 2 === 0;
  season.schedule.push({
    id: nanoid(10),
    week: season.schedule.length,
    homeTeamId: isHome ? team.id : opponent.id,
    awayTeamId: isHome ? opponent.id : team.id,
    played: false,
    isRivalry: false,
    isPlayoff: true,
    playoffRound: roundLabel,
  });
}

/** Checks the player's team into the postseason field if they earned it (top 8 in-conference by record), and if so, seeds and schedules their own first-round bracket game. A miss just moves the season straight to the offseason, same as a real team that didn't make the cut. */
export function beginTournament(rng: RngFn, world: WorldState, player: PlayerCharacter, season: Season, isPro: boolean): void {
  const team = getTeam(world, season.teamId)!;
  const seed = bracketSeed(world, season);
  if (seed === -1 || seed >= 8) {
    season.phase = 'offseason';
    season.bracket = null;
    addHistory(player, season.year, `${team.name} missed the ${isPro ? 'playoffs' : 'conference tournament'} this year.`, false);
    return;
  }
  season.phase = isPro ? 'playoffs' : 'conferenceTournament';
  const bracket: Bracket = { currentRound: 1, totalRounds: 3, roundLabel: BRACKET_ROUND_LABELS[0], championTeamId: null, championTeamName: null, playerEliminated: false, mySeed: seed };
  season.bracket = bracket;
  const opponentSeed = SEED_PAIR_MAP[seed] ?? (seed % 2 === 0 ? seed + 1 : seed - 1);
  const peers = conferencePeers(world, team);
  const field = [team, ...peers].sort((a, b) => b.wins - a.wins || a.losses - b.losses);
  const opponent = field[opponentSeed] ?? pickBracketOpponent(rng, world, season, team.id);
  appendBracketGame(world, season, opponent, bracket.roundLabel);
  addHistory(player, season.year, `${team.name} earned the #${seed + 1} seed in the ${isPro ? 'playoffs' : 'conference tournament'} and will face ${opponent.name}.`, true);
}

/** Advances (or ends) the bracket after a playoff/tournament game resolves — call right after recordGameResult for any game tagged isPlayoff. Win and it's on to the next round or the title; lose and the run is over. */
export function advanceBracket(rng: RngFn, world: WorldState, player: PlayerCharacter, season: Season, game: ScheduledGame, won: boolean): void {
  const bracket = season.bracket;
  if (!bracket || !game.isPlayoff) return;
  const team = getTeam(world, season.teamId)!;
  if (!won) {
    bracket.playerEliminated = true;
    season.phase = 'offseason';
    addHistory(player, season.year, `${team.name} were eliminated in the ${game.playoffRound ?? 'postseason'}.`, false);
    return;
  }
  if (bracket.currentRound >= bracket.totalRounds) {
    bracket.championTeamId = team.id;
    bracket.championTeamName = team.name;
    season.phase = 'offseason';
    addHistory(player, season.year, `${team.name} won the championship!`, true);
    return;
  }
  bracket.currentRound += 1;
  bracket.roundLabel = BRACKET_ROUND_LABELS[bracket.currentRound - 1] ?? `Round ${bracket.currentRound}`;
  const opponent = pickBracketOpponent(rng, world, season, team.id);
  appendBracketGame(world, season, opponent, bracket.roundLabel);
  addHistory(player, season.year, `${team.name} advanced to the ${bracket.roundLabel} and will face ${opponent.name}.`, true);
}
