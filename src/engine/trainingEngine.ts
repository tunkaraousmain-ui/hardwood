import type { RngFn } from './rng';
import { chance, clamp, randInt } from './rng';
import type { PlayerCharacter, Skills } from './types';
import { POSITION_SKILL_WEIGHTS } from './types';

export type TrainingIntensity = 'light' | 'normal' | 'intense';

const GAIN_RANGES: Record<TrainingIntensity, [number, number]> = { light: [1, 2], normal: [2, 4], intense: [3, 6] };
/** Per-skill fatigue cost — real, but sized so training several skills in one window doesn't permanently pin fatigue at 100 (recovery happens in finishGame, see store.ts). */
const FATIGUE_COST: Record<TrainingIntensity, number> = { light: 2, normal: 5, intense: 9 };

/** How much a single skill can realistically grow between now and your NEXT game — a real, modest window, not a season-long budget that empties and leaves you stuck for dozens of remaining games. Resets every time a game is played (see finishGame in store.ts), which is also when it's actually earned back — not on some invisible "next year." */
export function perGameBudget(age: number, workEthic: number): number {
  const base = age < 16 ? 2.2 : age < 19 ? 1.8 : age < 23 ? 1.3 : age < 28 ? 0.8 : 0.4;
  return base * (0.85 + workEthic / 400);
}

export interface TrainResult {
  gain: number;
  newValue: number;
  capped: boolean;
}

/** How much of this skill's window is still available — the UI reads this to show/disable per-skill training before the player even clicks. */
export function remainingBudget(player: PlayerCharacter, skillKey: keyof Skills): number {
  const cap = perGameBudget(player.age, player.attributes.workEthic);
  const banked = player.trainingGainsThisWindow[skillKey] ?? 0;
  return Math.max(0, Math.round((cap - banked) * 10) / 10);
}

export function trainSkill(rng: RngFn, player: PlayerCharacter, skillKey: keyof Skills, intensity: TrainingIntensity): TrainResult {
  const budget = remainingBudget(player, skillKey);
  const [min, max] = GAIN_RANGES[intensity];
  const raw = randInt(rng, min, max);
  const gain = Math.min(raw, budget);

  const banked = player.trainingGainsThisWindow[skillKey] ?? 0;
  player.trainingGainsThisWindow[skillKey] = banked + gain;
  player.skills[skillKey] = clamp(player.skills[skillKey] + gain, 0, player.attributes.potential);
  // Training fatigue is real and carries into your NEXT game(s) — it isn't wiped until you
  // rest or the smaller per-game recovery eats into it (see finishGame's fatigue recovery).
  player.fatigue = clamp(player.fatigue + FATIGUE_COST[intensity], 0, 100);

  return { gain, newValue: player.skills[skillKey], capped: gain === 0 };
}

/** Called once at the top of every finishGame — the per-game development window resets so training never sits "maxed" for the rest of a long season. */
export function resetTrainingWindow(player: PlayerCharacter): void {
  player.trainingGainsThisWindow = {};
}

/** Real games grow you too, not just clicking Train — pulls from the SAME per-game window as manual training, so a player who already trained hard before tipoff has earned less room left over, and vice versa. */
export function applyGameGrowth(rng: RngFn, player: PlayerCharacter, performance: 'great' | 'good' | 'ok' | 'poor'): void {
  const pool = performance === 'great' ? 3 : performance === 'good' ? 2 : performance === 'ok' ? 1 : 0;
  if (pool > 0) {
    const weights = POSITION_SKILL_WEIGHTS[player.position];
    const topSkills = (Object.entries(weights) as [keyof Skills, number][]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
    for (const key of topSkills) {
      const budget = remainingBudget(player, key);
      const gain = Math.min(pool, budget);
      if (gain <= 0) continue;
      const banked = player.trainingGainsThisWindow[key] ?? 0;
      player.trainingGainsThisWindow[key] = banked + gain;
      player.skills[key] = clamp(player.skills[key] + gain, 0, player.attributes.potential);
    }
  }
  if (chance(rng, 0.35 + pool * 0.1)) {
    player.attributes.basketballIq = clamp(player.attributes.basketballIq + randInt(rng, 1, 2), 0, 99);
  }
  // A real, if slow, "turned out better than scouts thought" arc — young players especially can
  // still raise their own ceiling through real performance, not just grow into a number fixed at
  // creation forever. Rare on its own, more likely off a genuinely great game, and it fades out
  // by the mid-20s same as real physical/skill development does.
  if (player.age < 25 && player.attributes.potential < 99) {
    const growthChance = (player.age < 20 ? 0.05 : 0.025) + pool * 0.02;
    if (chance(rng, growthChance)) {
      player.attributes.potential = Math.min(99, player.attributes.potential + 1);
    }
  }
}
