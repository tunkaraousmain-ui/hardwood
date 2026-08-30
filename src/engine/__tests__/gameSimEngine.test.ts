import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { attemptTryout } from '../tryoutEngine';
import { startSeason } from '../seasonEngine';
import { getTeam } from '../worldQuery';
import { playGame, type GameResultData } from '../gameSimEngine';
import type { RoleStatus } from '../types';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'Sim', lastName: 'Tester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
}

function makeTeamedGame(seed: number) {
  const rng = createRng(seed);
  const game = newGame(seed);
  let made = false;
  for (let i = 0; i < 80 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
  if (!made) throw new Error('setup failed to make the team');
  game.season = startSeason(rng, game.world, game.player, null);
  return { game, rng };
}

function playOneGame(rng: ReturnType<typeof createRng>, game: ReturnType<typeof newGame>): GameResultData {
  const team = getTeam(game.world, game.player.teamId)!;
  const opponent = getTeam(game.world, game.season!.schedule[0].awayTeamId === game.player.teamId ? game.season!.schedule[0].homeTeamId : game.season!.schedule[0].awayTeamId)!;
  const generator = playGame(rng, game.world, game.player, team, opponent, true, 'balanced');
  let step = generator.next();
  while (!step.done) {
    if (step.value.type === 'moment') {
      step = generator.next(step.value.moment.choices[0].id);
    } else if (step.value.type === 'outcome') {
      step = generator.next('');
    } else {
      return step.value.result;
    }
  }
  throw new Error('generator ended without a done event');
}

function averagePpgForRole(seed: number, role: RoleStatus, games: number): number {
  const { game, rng } = makeTeamedGame(seed);
  game.player.role = role;
  let total = 0;
  for (let i = 0; i < games; i++) {
    const result = playOneGame(rng, game);
    total += result.box.points;
  }
  return total / games;
}

describe('whole-game simulation produces realistic role-based scoring', () => {
  it('a bench player averages a modest, non-zero PPG', () => {
    const ppg = averagePpgForRole(100, 'bench', 25);
    expect(ppg).toBeGreaterThan(1);
    expect(ppg).toBeLessThan(12);
  });

  it('a starter averages meaningfully more than a bench player', () => {
    const benchPpg = averagePpgForRole(101, 'bench', 25);
    const starterPpg = averagePpgForRole(101, 'starter', 25);
    expect(starterPpg).toBeGreaterThan(benchPpg);
    expect(starterPpg).toBeGreaterThan(8);
  });

  it('a single box score is internally consistent (points line up with makes)', () => {
    const { game, rng } = makeTeamedGame(102);
    game.player.role = 'starter';
    const result = playOneGame(rng, game);
    const expectedPoints = (result.box.fieldGoalsMade - result.box.threesMade) * 2 + result.box.threesMade * 3;
    expect(result.box.points).toBeGreaterThanOrEqual(expectedPoints);
    expect(result.box.fieldGoalsAttempted).toBeGreaterThanOrEqual(result.box.fieldGoalsMade);
    expect(result.box.threesAttempted).toBeGreaterThanOrEqual(result.box.threesMade);
  });
});

describe('post-game rating', () => {
  it('every game gets a real 0-10 rating, and Player of the Game only fires on a genuinely elite one', () => {
    const { game, rng } = makeTeamedGame(103);
    game.player.role = 'starter';
    for (let i = 0; i < 10; i++) {
      const result = playOneGame(rng, game);
      expect(result.rating).toBeGreaterThanOrEqual(0);
      expect(result.rating).toBeLessThanOrEqual(10);
      if (result.playerOfTheGame) expect(result.rating).toBeGreaterThanOrEqual(8.5);
    }
  });

  it('a quiet bench game never earns Player of the Game', () => {
    const { game, rng } = makeTeamedGame(104);
    game.player.role = 'bench';
    let anyPotg = false;
    for (let i = 0; i < 10; i++) {
      const result = playOneGame(rng, game);
      if (result.playerOfTheGame) anyPotg = true;
    }
    expect(anyPotg).toBe(false);
  });
});

describe('shot chart tracking', () => {
  it('every field-goal attempt (make or miss) lands a real, in-bounds shot on the chart', () => {
    const { game, rng } = makeTeamedGame(105);
    game.player.role = 'starter';
    let sawMake = false;
    let sawMiss = false;
    for (let i = 0; i < 10; i++) {
      const result = playOneGame(rng, game);
      // The chart should track exactly the real field-goal attempts, not free throws/assists/etc.
      expect(result.box.shots.length).toBe(result.box.fieldGoalsAttempted);
      expect(result.box.shots.filter((s) => s.made).length).toBe(result.box.fieldGoalsMade);
      expect(result.box.shots.filter((s) => s.value === 3).length).toBe(result.box.threesAttempted);
      for (const shot of result.box.shots) {
        expect(shot.x).toBeGreaterThanOrEqual(0);
        expect(shot.x).toBeLessThanOrEqual(100);
        expect(shot.y).toBeGreaterThanOrEqual(0);
        expect(shot.y).toBeLessThanOrEqual(47);
        if (shot.made) sawMake = true; else sawMiss = true;
      }
    }
    expect(sawMake).toBe(true);
    expect(sawMiss).toBe(true);
  });

  it('a shooting guard, who has an actual three-point choice in their pool, attempts real threes', () => {
    const rng = createRng(106);
    const game = createNewCareer(rng, {
      firstName: 'Sim', lastName: 'Shooter', gender: 'male', jerseyNumber: 2,
      appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
      pathway: 'usa', positionPreference: 'SG',
    }, 2026);
    let made = false;
    for (let i = 0; i < 80 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    if (!made) throw new Error('setup failed to make the team');
    game.season = startSeason(rng, game.world, game.player, null);
    game.player.role = 'starter';
    let sawThree = false;
    for (let i = 0; i < 10 && !sawThree; i++) {
      const result = playOneGame(rng, game);
      if (result.box.shots.some((s) => s.value === 3)) sawThree = true;
    }
    expect(sawThree).toBe(true);
  });
});
