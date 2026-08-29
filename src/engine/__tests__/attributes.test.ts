import { describe, it, expect } from 'vitest';
import { computeOverall, annualDevelopmentBudget, potentialGrade } from '../attributes';
import type { Skills } from '../types';

const flatSkills: Skills = { shooting: 50, finishing: 50, passing: 50, ballHandling: 50, defense: 50, rebounding: 50, speed: 50, vertical: 50 };

describe('computeOverall', () => {
  it('returns the flat value when every skill is equal, regardless of position', () => {
    expect(computeOverall(flatSkills, 'PG')).toBe(50);
    expect(computeOverall(flatSkills, 'C')).toBe(50);
  });

  it('weights a position\'s premium skills more heavily', () => {
    const shooter: Skills = { ...flatSkills, shooting: 90 };
    // A shooting guard's overall should benefit from a 90 shooting rating more than a center's.
    const sgOverall = computeOverall(shooter, 'SG');
    const cOverall = computeOverall(shooter, 'C');
    expect(sgOverall).toBeGreaterThan(cOverall);
  });

  it('clamps to 0-99', () => {
    const maxed: Skills = { shooting: 99, finishing: 99, passing: 99, ballHandling: 99, defense: 99, rebounding: 99, speed: 99, vertical: 99 };
    expect(computeOverall(maxed, 'PG')).toBeLessThanOrEqual(99);
    const zeroed: Skills = { shooting: 0, finishing: 0, passing: 0, ballHandling: 0, defense: 0, rebounding: 0, speed: 0, vertical: 0 };
    expect(computeOverall(zeroed, 'C')).toBeGreaterThanOrEqual(0);
  });
});

describe('annualDevelopmentBudget', () => {
  it('gives younger players a bigger yearly ceiling than veterans', () => {
    expect(annualDevelopmentBudget(15, 50)).toBeGreaterThan(annualDevelopmentBudget(30, 50));
  });

  it('rewards higher work ethic with a larger budget, same age', () => {
    expect(annualDevelopmentBudget(20, 90)).toBeGreaterThan(annualDevelopmentBudget(20, 10));
  });

  it('never returns a negative or absurd budget', () => {
    for (const age of [10, 16, 20, 25, 30, 40]) {
      const budget = annualDevelopmentBudget(age, 50);
      expect(budget).toBeGreaterThan(0);
      expect(budget).toBeLessThan(30);
    }
  });
});

describe('potentialGrade', () => {
  it('labels the extremes correctly', () => {
    expect(potentialGrade(95)).toBe('Generational');
    expect(potentialGrade(20)).toBe('Long Shot');
  });
});
