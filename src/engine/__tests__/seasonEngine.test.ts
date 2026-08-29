import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { attemptTryout } from '../tryoutEngine';
import { startSeason, SEASON_LENGTH, nextLevel, seasonComplete } from '../seasonEngine';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'Season', lastName: 'Tester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
}

describe('season schedule', () => {
  it('a fresh HS season has the full realistic game count, every game unplayed', () => {
    const rng = createRng(40);
    const game = newGame(40);
    let made = false;
    for (let i = 0; i < 50 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    expect(made).toBe(true);
    const season = startSeason(rng, game.world, game.player, null);
    expect(season.schedule.length).toBe(SEASON_LENGTH.hs);
    expect(season.schedule.every((g) => !g.played)).toBe(true);
    expect(seasonComplete(season)).toBe(false);
  });

  it('an empty schedule (no games played) is never reported complete', () => {
    const rng = createRng(41);
    const game = newGame(41);
    let made = false;
    for (let i = 0; i < 50 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    const season = startSeason(rng, game.world, game.player, null);
    expect(seasonComplete(season)).toBe(false);
  });
});

describe('nextLevel progression', () => {
  it('walks freshman through senior year in order', () => {
    expect(nextLevel('hs_freshman')).toBe('hs_sophomore');
    expect(nextLevel('hs_sophomore')).toBe('hs_junior');
    expect(nextLevel('hs_junior')).toBe('hs_senior');
  });

  it('walks college years in order and stops at senior', () => {
    expect(nextLevel('college_fr')).toBe('college_so');
    expect(nextLevel('college_sr')).toBeNull();
  });
});
