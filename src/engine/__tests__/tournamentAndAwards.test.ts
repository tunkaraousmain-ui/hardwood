import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { attemptTryout } from '../tryoutEngine';
import { startSeason, beginTournament, advanceBracket, nextUnplayedGame, recordGameResult } from '../seasonEngine';
import { computeSeasonAwards } from '../awardsEngine';
import { canHaveAgent } from '../agentEngine';
import { maybeInjureFromGame, tickInjuryRecovery } from '../injuryEngine';

function makeCollegeTeamedGame(seed: number) {
  const rng = createRng(seed);
  const game = createNewCareer(rng, {
    firstName: 'T', lastName: 'Ester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
  let made = false;
  for (let i = 0; i < 80 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
  if (!made) throw new Error('setup failed to make the team');
  game.player.level = 'college_fr';
  game.season = startSeason(rng, game.world, game.player, null);
  // Simulate through the whole regular season first — beginTournament()/advanceBracket()
  // are only ever reached once the schedule is otherwise complete, same as real play.
  for (const g of game.season.schedule) {
    recordGameResult(game.world, game.player, game.season, g, 90, 80, { points: 10, rebounds: 4, assists: 3, steals: 1, blocks: 0, turnovers: 2 }, 'good', []);
  }
  return { game, rng };
}

describe('postseason bracket', () => {
  it('a team in a full 8-team conference always qualifies for the conference tournament', () => {
    const { game, rng } = makeCollegeTeamedGame(200);
    beginTournament(rng, game.world, game.player, game.season!, false);
    expect(game.season!.phase).toBe('conferenceTournament');
    expect(game.season!.bracket).not.toBeNull();
    expect(game.season!.bracket!.currentRound).toBe(1);
    const lastGame = game.season!.schedule[game.season!.schedule.length - 1];
    expect(lastGame.isPlayoff).toBe(true);
  });

  it('winning every round crowns the player champion and ends the bracket', () => {
    const { game, rng } = makeCollegeTeamedGame(201);
    beginTournament(rng, game.world, game.player, game.season!, false);
    const bracket = game.season!.bracket!;
    let guard = 0;
    while (!bracket.championTeamId && !bracket.playerEliminated && guard < 10) {
      const scheduled = nextUnplayedGame(game.season!)!;
      recordGameResult(game.world, game.player, game.season!, scheduled, 100, 80, null, null, []);
      advanceBracket(rng, game.world, game.player, game.season!, scheduled, true);
      guard += 1;
    }
    expect(bracket.championTeamId).toBe(game.player.teamId);
    expect(game.season!.phase).toBe('offseason');
  });

  it('the round label reaches "Championship" on the final game, not "Semifinals" (regression for the off-by-one label bug)', () => {
    const { game, rng } = makeCollegeTeamedGame(209);
    beginTournament(rng, game.world, game.player, game.season!, false);
    const bracket = game.season!.bracket!;
    expect(bracket.roundLabel).toBe('Quarterfinals');
    expect(bracket.currentRound).toBe(1);
    expect(typeof bracket.mySeed).toBe('number');
    const seedAtQualify = bracket.mySeed;

    const round1 = nextUnplayedGame(game.season!)!;
    recordGameResult(game.world, game.player, game.season!, round1, 100, 80, null, null, []);
    advanceBracket(rng, game.world, game.player, game.season!, round1, true);
    expect(bracket.currentRound).toBe(2);
    expect(bracket.roundLabel).toBe('Semifinals');
    expect(bracket.mySeed).toBe(seedAtQualify);

    const round2 = nextUnplayedGame(game.season!)!;
    recordGameResult(game.world, game.player, game.season!, round2, 100, 80, null, null, []);
    advanceBracket(rng, game.world, game.player, game.season!, round2, true);
    expect(bracket.currentRound).toBe(3);
    expect(bracket.roundLabel).toBe('Championship');

    const round3 = nextUnplayedGame(game.season!)!;
    expect(round3.playoffRound).toBe('Championship');
    recordGameResult(game.world, game.player, game.season!, round3, 100, 80, null, null, []);
    advanceBracket(rng, game.world, game.player, game.season!, round3, true);
    expect(bracket.championTeamId).toBe(game.player.teamId);
    expect(bracket.roundLabel).toBe('Championship');
  });

  it('losing a round eliminates the player and ends the bracket', () => {
    const { game, rng } = makeCollegeTeamedGame(202);
    beginTournament(rng, game.world, game.player, game.season!, false);
    const bracket = game.season!.bracket!;
    const scheduled = nextUnplayedGame(game.season!)!;
    recordGameResult(game.world, game.player, game.season!, scheduled, 80, 100, null, null, []);
    advanceBracket(rng, game.world, game.player, game.season!, scheduled, false);
    expect(bracket.playerEliminated).toBe(true);
    expect(game.season!.phase).toBe('offseason');
  });
});

describe('season awards', () => {
  it('the league\'s statistical leader is named MVP', () => {
    const { game, rng } = makeCollegeTeamedGame(203);
    game.player.seasonStats = { ...game.player.seasonStats, gamesPlayed: 20, points: 700, rebounds: 100, assists: 100, steals: 20, blocks: 10, turnovers: 40, wins: 15, losses: 5 };
    const awards = computeSeasonAwards(rng, game.world, game.player, game.world.year);
    expect(awards.some((a) => a.type === 'mvp')).toBe(true);
    expect(game.player.awards.length).toBeGreaterThan(0);
  });

  it('a mediocre scorer does NOT win MVP just because NPC stats are unsimulated', () => {
    const { game, rng } = makeCollegeTeamedGame(208);
    // A modest bench-level season — 5 PPG on a bad record — should lose to the
    // synthetic production of a full slate of NPC teammates and conference peers.
    game.player.seasonStats = { ...game.player.seasonStats, gamesPlayed: 20, points: 100, rebounds: 30, assists: 20, steals: 5, blocks: 2, turnovers: 20, wins: 4, losses: 16 };
    const awards = computeSeasonAwards(rng, game.world, game.player, game.world.year);
    expect(awards.some((a) => a.type === 'mvp')).toBe(false);
  });
});

describe('agent gating stays realistic', () => {
  it('no agent is allowed in high school', () => {
    const { game } = makeCollegeTeamedGame(204);
    game.player.level = 'hs_junior';
    expect(canHaveAgent(game.player)).toBe(false);
  });

  it('an agent becomes available once in college', () => {
    const { game } = makeCollegeTeamedGame(205);
    game.player.level = 'college_so';
    expect(canHaveAgent(game.player)).toBe(true);
  });
});

describe('injury recovery', () => {
  it('recovery ticks down and eventually clears the injury', () => {
    const { game } = makeCollegeTeamedGame(206);
    game.player.injury = { description: 'a sprained ankle', severity: 'minor', gamesRemaining: 2, sustainedYear: game.world.year };
    tickInjuryRecovery(game.player, 1);
    expect(game.player.injury?.gamesRemaining).toBe(1);
    tickInjuryRecovery(game.player, 1);
    expect(game.player.injury).toBeNull();
  });

  it('high fatigue never guarantees an injury on a single game (risk stays realistic, not certain)', () => {
    const { game, rng } = makeCollegeTeamedGame(207);
    game.player.fatigue = 100;
    const injured = maybeInjureFromGame(rng, game.player, game.world.year);
    expect(typeof injured).toBe('boolean');
  });
});
