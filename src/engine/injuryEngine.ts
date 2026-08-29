import type { RngFn } from './rng';
import { chance, randInt } from './rng';
import type { PlayerCharacter } from './types';
import { addHistory } from './historyEngine';

const MINOR_DESC = ['a sprained ankle', 'a jammed finger', 'a bruised knee', 'a tweaked hamstring'];
const MODERATE_DESC = ['a hamstring strain', 'a sprained wrist', 'a moderate knee sprain', 'a strained calf'];
const MAJOR_DESC = ['a stress fracture', 'a torn ligament', 'a significant knee injury', 'a broken hand'];

/** Real injury risk from playing — scales with fatigue, same idea as a tired player being more injury-prone in real basketball. */
export function maybeInjureFromGame(rng: RngFn, player: PlayerCharacter, year: number): boolean {
  if (player.injury) return false;
  const riskChance = 0.012 + (player.fatigue / 100) * 0.035;
  if (!chance(rng, riskChance)) return false;
  const severity = chance(rng, 0.12) ? 'major' : chance(rng, 0.4) ? 'moderate' : 'minor';
  const pool = severity === 'major' ? MAJOR_DESC : severity === 'moderate' ? MODERATE_DESC : MINOR_DESC;
  const description = pool[randInt(rng, 0, pool.length - 1)];
  const gamesRemaining = severity === 'major' ? randInt(rng, 8, 20) : severity === 'moderate' ? randInt(rng, 3, 8) : randInt(rng, 1, 3);
  player.injury = { description, severity, gamesRemaining, sustainedYear: year };
  addHistory(player, year, `${player.firstName} suffered ${description} — expected to miss ${gamesRemaining} games.`, severity !== 'minor');
  return true;
}

/** Overtraining without rest carries its own (smaller, mostly-minor) injury risk — the fatigue cost of training isn't just a performance debuff. */
export function maybeInjureFromTraining(rng: RngFn, player: PlayerCharacter, year: number, intensity: 'light' | 'normal' | 'intense'): boolean {
  if (player.injury) return false;
  const base = intensity === 'intense' ? 0.012 : intensity === 'normal' ? 0.004 : 0.001;
  const riskChance = base * (1 + player.fatigue / 100);
  if (!chance(rng, riskChance)) return false;
  const description = MINOR_DESC[randInt(rng, 0, MINOR_DESC.length - 1)];
  const gamesRemaining = randInt(rng, 1, 3);
  player.injury = { description, severity: 'minor', gamesRemaining, sustainedYear: year };
  addHistory(player, year, `${player.firstName} tweaked something in training — ${description}, expected out ${gamesRemaining} games.`, false);
  return true;
}

/** Advances recovery by however many games just passed while the player couldn't suit up. */
export function tickInjuryRecovery(player: PlayerCharacter, games = 1): void {
  if (!player.injury) return;
  player.injury.gamesRemaining -= games;
  if (player.injury.gamesRemaining <= 0) player.injury = null;
}
