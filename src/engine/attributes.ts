import type { Athlete, Position, Skills } from './types';
import { POSITION_SKILL_WEIGHTS, SKILL_KEYS } from './types';
import { clamp } from './rng';

/** A position-weighted 0-99 composite — the number scouts/rankings/game-sim all actually use, never just an unweighted average. */
export function computeOverall(skills: Skills, position: Position): number {
  const weights = POSITION_SKILL_WEIGHTS[position];
  let sum = 0;
  let weightTotal = 0;
  for (const key of SKILL_KEYS) {
    const w = weights[key] ?? 0.6;
    sum += skills[key] * w;
    weightTotal += w;
  }
  return clamp(Math.round(sum / weightTotal), 0, 99);
}

export function athleteOverall(a: Athlete): number {
  return computeOverall(a.skills, a.position);
}

/** Believable per-year ceiling on how much a single skill can grow from training + game reps combined — a real climb, not a punishing one. Wider than the old project's same-day cap since growth here is meant to be felt across a whole season, not gated session to session. */
export function annualDevelopmentBudget(age: number, workEthic: number): number {
  const base = age < 16 ? 14 : age < 19 ? 12 : age < 23 ? 9 : age < 28 ? 5 : 2;
  return Math.round(base * (0.85 + workEthic / 400));
}

/** Scouting-grade label for a hidden potential number — the player never sees the raw 0-99, only this, same spirit as a real scouting report. */
export function potentialGrade(potential: number): string {
  if (potential >= 90) return 'Generational';
  if (potential >= 80) return 'Elite';
  if (potential >= 68) return 'High Upside';
  if (potential >= 55) return 'Solid';
  if (potential >= 40) return 'Limited';
  return 'Long Shot';
}
