import type { Athlete, Award, PlayerCharacter, Team, WorldState } from './types';
import type { RngFn } from './rng';
import { gaussian, clamp } from './rng';
import { conferencePeers } from './seasonEngine';
import { getTeam, teamRoster } from './worldQuery';
import { addHistory } from './historyEngine';
import { athleteOverall } from './attributes';

function composite(stats: Athlete['seasonStats']): number {
  if (stats.gamesPlayed === 0) return 0;
  return (stats.points + stats.rebounds + stats.assists * 1.5 + stats.steals * 2 + stats.blocks * 2) / stats.gamesPlayed;
}

export interface SyntheticStatLine {
  ppg: number;
  rpg: number;
  apg: number;
  spg: number;
  bpg: number;
}

/** NPCs never have their individual games simulated (only team wins/losses are), so their seasonStats sit at zero forever — comparing awards (or league leaderboards, see leadersEngine.ts) against that would let literally any real number win by default. This synthesizes a believable per-game line instead: usage (and so production) naturally concentrates in a team's best players, tapering down the roster, scaled by each NPC's own skill — the same shape real box scores take without needing to simulate every NPC's every game. */
export function syntheticNpcStatLine(rng: RngFn, npc: Athlete, usageRank: number): SyntheticStatLine {
  const tierPpg = usageRank === 0 ? 22 : usageRank === 1 ? 17 : usageRank <= 3 ? 12 : usageRank <= 6 ? 7 : 3;
  const overall = athleteOverall(npc);
  const ppg = clamp(tierPpg + (overall - 55) / 6 + gaussian(rng, 0, 2.5), 0.5, 34);
  const rpg = clamp(ppg * 0.32 + gaussian(rng, 0, 1.2), 0, 15);
  const assistRate = npc.position === 'PG' ? 0.38 : npc.position === 'SG' ? 0.2 : npc.position === 'C' ? 0.08 : 0.16;
  const apg = clamp(ppg * assistRate + gaussian(rng, 0, 1), 0, 12);
  const spg = clamp(1 + gaussian(rng, 0, 0.6), 0, 4);
  const blockRate = npc.position === 'C' || npc.position === 'PF' ? 1 : 0.3;
  const bpg = clamp(blockRate + gaussian(rng, 0, 0.5), 0, 4);
  return { ppg, rpg, apg, spg, bpg };
}

function compositeFromLine(line: SyntheticStatLine): number {
  return line.ppg + line.rpg + line.apg * 1.5 + line.spg * 2 + line.bpg * 2;
}

/** Ranks a roster by real ability (best player first) — real teams naturally funnel usage to their best players even without this game tracking an explicit minutes/role history for every NPC. */
export function rosterByUsage(world: WorldState, player: PlayerCharacter, team: Team): Athlete[] {
  return teamRoster(world, player, team).sort((a, b) => athleteOverall(b) - athleteOverall(a));
}

/** Real, stat-earned recognition — computed against the actual pool of peers the player's own team faced this season (their conference), not a fabricated placement. */
export function computeSeasonAwards(rng: RngFn, world: WorldState, player: PlayerCharacter, year: number): Award[] {
  const team = getTeam(world, player.teamId);
  if (!team || player.careerStats.gamesPlayed === 0) return [];
  const peers = conferencePeers(world, team);
  const pool: { id: string; score: number }[] = [{ id: player.id, score: composite(player.seasonStats) }];
  for (const peerTeam of peers) {
    const ranked = rosterByUsage(world, player, peerTeam);
    ranked.forEach((athlete, usageRank) => {
      if (athlete.id === player.id) return;
      pool.push({ id: athlete.id, score: compositeFromLine(syntheticNpcStatLine(rng, athlete, usageRank)) });
    });
  }
  const ownRanked = rosterByUsage(world, player, team);
  ownRanked.forEach((athlete, usageRank) => {
    if (athlete.id === player.id) return;
    pool.push({ id: athlete.id, score: compositeFromLine(syntheticNpcStatLine(rng, athlete, usageRank)) });
  });
  pool.sort((a, b) => b.score - a.score);
  const rank = pool.findIndex((p) => p.id === player.id);
  if (rank === -1 || pool[rank].score <= 0) return [];
  const percentileRank = rank / Math.max(1, pool.length - 1);

  const awards: Award[] = [];
  if (rank === 0) awards.push({ year, level: player.level, type: 'mvp', label: 'Season MVP' });
  else if (percentileRank <= 0.05) awards.push({ year, level: player.level, type: 'allLeagueFirst', label: 'All-League First Team' });
  else if (percentileRank <= 0.15) awards.push({ year, level: player.level, type: 'allLeagueSecond', label: 'All-League Second Team' });
  else if (percentileRank <= 0.25) awards.push({ year, level: player.level, type: 'allStarFirst', label: 'All-Star Selection' });

  for (const award of awards) {
    player.awards.push(award);
    addHistory(player, year, `${player.firstName} was named ${award.label}!`, true);
  }
  return awards;
}

export function computeChampionshipAward(player: PlayerCharacter, year: number, championTeam: Team, playerTeamId: string): void {
  if (championTeam.id !== playerTeamId) return;
  const award: Award = { year, level: player.level, type: 'championship', label: 'League Champion' };
  player.awards.push(award);
  addHistory(player, year, `${player.firstName} and the ${championTeam.name} won the championship!`, true);
}
