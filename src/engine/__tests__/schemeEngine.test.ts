import { describe, it, expect } from 'vitest';
import { computeSchemeFit, schemeFitLabel, schemeFitSuccessBonus, schemeFitTrustMultiplier, randomScheme, TEAM_SCHEMES } from '../schemeEngine';
import { createRng } from '../rng';
import type { PlayerCharacter } from '../types';

function makePlayerWithSkills(overrides: Partial<PlayerCharacter['skills']>): PlayerCharacter['skills'] {
  const base = { shooting: 50, finishing: 50, passing: 50, ballHandling: 50, defense: 50, rebounding: 50, speed: 50, vertical: 50 };
  return { ...base, ...overrides };
}

describe('team scheme fit', () => {
  it('rewards a shooter in a pace-and-space system', () => {
    const player = { skills: makePlayerWithSkills({ shooting: 90, ballHandling: 85 }) } as PlayerCharacter;
    const fit = computeSchemeFit(player, 'paceAndSpace');
    expect(fit).toBeGreaterThan(0);
  });

  it('punishes that same shooter in a post-up system that rewards different skills', () => {
    const player = { skills: makePlayerWithSkills({ shooting: 90, ballHandling: 85, finishing: 20, rebounding: 20 }) } as PlayerCharacter;
    const fit = computeSchemeFit(player, 'postUp');
    expect(fit).toBeLessThan(0);
  });

  it('never rewards or punishes anyone under a balanced scheme', () => {
    const player = { skills: makePlayerWithSkills({ shooting: 95, defense: 10 }) } as PlayerCharacter;
    expect(computeSchemeFit(player, 'balanced')).toBe(0);
  });

  it('fit stays within -1..1 and the label tracks it monotonically', () => {
    const extreme = { skills: makePlayerWithSkills({ finishing: 99, rebounding: 99, shooting: 1, defense: 1, passing: 1, ballHandling: 1, speed: 1, vertical: 1 }) } as PlayerCharacter;
    const fit = computeSchemeFit(extreme, 'postUp');
    expect(fit).toBeGreaterThanOrEqual(-1);
    expect(fit).toBeLessThanOrEqual(1);
    expect(schemeFitLabel(fit)).toBe('Great Fit');
    expect(schemeFitLabel(0)).toBe('Neutral Fit');
    expect(schemeFitLabel(-0.9)).toBe('Poor Fit');
  });

  it('success bonus and trust multiplier scale with fit, staying small and bounded', () => {
    const player = { skills: makePlayerWithSkills({ shooting: 90 }) } as PlayerCharacter;
    const bonus = schemeFitSuccessBonus(player, 'paceAndSpace');
    expect(bonus).toBeGreaterThan(0);
    expect(Math.abs(bonus)).toBeLessThanOrEqual(4);
    const multiplier = schemeFitTrustMultiplier(player, 'paceAndSpace');
    expect(multiplier).toBeGreaterThan(1);
    expect(multiplier).toBeLessThanOrEqual(1.5);
  });

  it('randomScheme is deterministic for a given seed and always a real scheme', () => {
    const a = randomScheme(createRng(5));
    const b = randomScheme(createRng(5));
    expect(a).toBe(b);
    expect(TEAM_SCHEMES).toContain(a);
  });
});
