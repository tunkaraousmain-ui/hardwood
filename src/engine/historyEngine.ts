import type { PlayerCharacter } from './types';

/** The single history/timeline log every system writes through — same "don't build a parallel history system" principle as before, just for a fresh engine. */
export function addHistory(player: PlayerCharacter, year: number, text: string, major = false): void {
  player.history.push({ year, age: player.age, level: player.level, text, major });
}
