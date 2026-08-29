import type { RngFn } from './rng';
import { clamp, randInt } from './rng';
import type { PlayerCharacter, Skills } from './types';
import { annualDevelopmentBudget } from './attributes';

export type TrainingIntensity = 'light' | 'normal' | 'intense';

const GAIN_RANGES: Record<TrainingIntensity, [number, number]> = { light: [1, 2], normal: [2, 4], intense: [3, 6] };
const FATIGUE_COST: Record<TrainingIntensity, number> = { light: 4, normal: 10, intense: 18 };

export interface TrainResult {
  gain: number;
  newValue: number;
  capped: boolean;
}

/** How much of this skill's yearly development budget is still available — the UI reads this to show/disable per-skill training before the player even clicks. */
export function remainingBudget(player: PlayerCharacter, skillKey: keyof Skills): number {
  const cap = annualDevelopmentBudget(player.age, player.attributes.workEthic);
  const banked = player.trainingGainsThisYear[skillKey] ?? 0;
  return Math.max(0, Math.round(cap - banked));
}

export function trainSkill(rng: RngFn, player: PlayerCharacter, skillKey: keyof Skills, intensity: TrainingIntensity): TrainResult {
  const budget = remainingBudget(player, skillKey);
  const [min, max] = GAIN_RANGES[intensity];
  const raw = randInt(rng, min, max);
  const gain = Math.min(raw, budget);

  const banked = player.trainingGainsThisYear[skillKey] ?? 0;
  player.trainingGainsThisYear[skillKey] = banked + gain;
  player.skills[skillKey] = clamp(player.skills[skillKey] + gain, 0, player.attributes.potential);
  player.fatigue = clamp(player.fatigue + FATIGUE_COST[intensity], 0, 100);

  return { gain, newValue: player.skills[skillKey], capped: gain === 0 };
}

/** Called once at the start of each new season — the yearly development budget resets, and real game reps (not just training) nudge skills and IQ a little on their own, same as a real player improving just from playing. */
export function resetTrainingBudget(player: PlayerCharacter): void {
  player.trainingGainsThisYear = {};
}

export function applyGameRepsGrowth(rng: RngFn, player: PlayerCharacter, minutesFactor: number): void {
  if (minutesFactor <= 0) return;
  const iqGain = randInt(rng, 0, 2) * minutesFactor;
  player.attributes.basketballIq = clamp(Math.round(player.attributes.basketballIq + iqGain), 0, 99);
}
