import { describe, it, expect } from 'vitest';
import { computeLegacyCase } from '../legacyEngine';
import { emptySeasonStats, type Award, type PlayerCharacter } from '../types';

function makeRetiree(careerStats: PlayerCharacter['careerStats'], awards: Award[]): PlayerCharacter {
  return { firstName: 'A', awards, careerStats } as PlayerCharacter;
}

describe('legacyEngine', () => {
  it('gives a modest, honest career a low HOF percent and the "not enough" verdict', () => {
    const stats = { ...emptySeasonStats(), gamesPlayed: 60, points: 60 * 8, rebounds: 60 * 3, assists: 60 * 2 };
    const legacy = computeLegacyCase(makeRetiree(stats, []));
    expect(legacy.hofPercent).toBeLessThan(15);
    expect(legacy.verdict).toBe('notEnough');
    expect(legacy.mvps).toBe(0);
    expect(legacy.championships).toBe(0);
    expect(legacy.pillars.find((p) => p.label === 'MVP Awards')?.met).toBe(false);
  });

  it('gives a stacked career (multiple MVPs, championships, elite scoring, longevity) a first-ballot case', () => {
    const stats = { ...emptySeasonStats(), gamesPlayed: 336, points: 336 * 27, rebounds: 336 * 7, assists: 336 * 6 };
    const awards: Award[] = [
      { year: 2020, level: 'pro', type: 'mvp', label: 'Season MVP' },
      { year: 2021, level: 'pro', type: 'mvp', label: 'Season MVP' },
      { year: 2021, level: 'pro', type: 'championship', label: 'League Champion' },
      { year: 2022, level: 'pro', type: 'championship', label: 'League Champion' },
      { year: 2020, level: 'pro', type: 'allLeagueFirst', label: 'All-League First Team' },
      { year: 2022, level: 'pro', type: 'allLeagueFirst', label: 'All-League First Team' },
    ];
    const legacy = computeLegacyCase(makeRetiree(stats, awards));
    expect(legacy.hofPercent).toBeGreaterThanOrEqual(85);
    expect(legacy.verdict).toBe('firstBallot');
    expect(legacy.mvps).toBe(2);
    expect(legacy.championships).toBe(2);
    expect(legacy.pillars.every((p) => p.met)).toBe(true);
  });

  it('never crashes on a career with zero games played', () => {
    const legacy = computeLegacyCase(makeRetiree(emptySeasonStats(), []));
    expect(legacy.careerPpg).toBe(0);
    expect(Number.isFinite(legacy.hofPercent)).toBe(true);
  });
});
