// Every team has a real tactical identity, not just a strength number — a
// pace-and-space team rewards shooting and ball handling, a post-up team
// rewards finishing and rebounding. Fit is a small, bounded nudge (not a
// dominant factor) applied to in-game success chance, coach-trust growth,
// and surfaced as a real decision factor at recruiting/free agency.

import type { RngFn } from './rng';
import { pick } from './rng';
import type { PlayerCharacter, Skills, TeamScheme } from './types';

export const TEAM_SCHEMES: TeamScheme[] = ['paceAndSpace', 'grindItOut', 'postUp', 'runAndGun', 'balanced'];

/** Which skills each scheme rewards, and how much — 'balanced' rewards nothing extra (see below). */
const SCHEME_SKILL_WEIGHTS: Partial<Record<TeamScheme, Partial<Record<keyof Skills, number>>>> = {
  paceAndSpace: { shooting: 1, ballHandling: 0.6 },
  grindItOut: { defense: 1, rebounding: 0.4 },
  postUp: { finishing: 1, rebounding: 0.7 },
  runAndGun: { speed: 1, passing: 0.7 },
};

/** Roughly evenly split across the 5 schemes for a natural, varied league. */
export function randomScheme(rng: RngFn): TeamScheme {
  return pick(rng, TEAM_SCHEMES);
}

/** -1..1 — how well the player's skill profile matches a scheme. 0 for 'balanced' or an average profile either way. */
export function computeSchemeFit(player: PlayerCharacter, scheme: TeamScheme): number {
  const weights = SCHEME_SKILL_WEIGHTS[scheme];
  if (!weights) return 0;
  let weightedSkill = 0;
  let weightTotal = 0;
  for (const [key, weight] of Object.entries(weights) as [keyof Skills, number][]) {
    weightedSkill += player.skills[key] * weight;
    weightTotal += weight;
  }
  const avgRewarded = weightedSkill / weightTotal;
  // Compare against the player's own overall skill average, so fit reflects a real
  // relative strength/weakness rather than just rewarding a generically skilled player.
  const skillValues = Object.values(player.skills) as number[];
  const overallAvg = skillValues.reduce((a, b) => a + b, 0) / skillValues.length;
  return Math.max(-1, Math.min(1, (avgRewarded - overallAvg) / 30));
}

export function schemeFitLabel(fit: number): string {
  if (fit >= 0.5) return 'Great Fit';
  if (fit >= 0.15) return 'Good Fit';
  if (fit > -0.15) return 'Neutral Fit';
  if (fit > -0.5) return 'Awkward Fit';
  return 'Poor Fit';
}

/** Small, bounded percentage-point nudge to in-game success chance — real enough to feel, never a dominant factor next to actual skill. */
export function schemeFitSuccessBonus(player: PlayerCharacter, scheme: TeamScheme): number {
  return computeSchemeFit(player, scheme) * 4;
}

/** How much faster (or slower) coach trust builds off a good game when you're a real system fit. */
export function schemeFitTrustMultiplier(player: PlayerCharacter, scheme: TeamScheme): number {
  return 1 + computeSchemeFit(player, scheme) * 0.5;
}
