import type { PlayerCharacter } from './types';
import { clamp } from './rng';
import { addHistory } from './historyEngine';

/** Making a team doesn't make you a starter — role only moves on real performance, tracked via `form` as a short-term coach-trust accumulator. */
export function applyRoleProgression(player: PlayerCharacter, performance: 'great' | 'good' | 'ok' | 'poor', year: number): void {
  const delta = performance === 'great' ? 6 : performance === 'good' ? 3 : performance === 'poor' ? -5 : 1;
  player.form = clamp(player.form + delta, -20, 20);

  if (player.form >= 12 && player.role !== 'starter') {
    player.role = player.role === 'bench' ? 'rotation' : 'starter';
    player.form = 0;
    addHistory(player, year, `${player.firstName} earned a ${player.role} role with the ${player.currentTeamName}.`, true);
  } else if (player.form <= -12 && player.role !== 'bench') {
    player.role = player.role === 'starter' ? 'rotation' : 'bench';
    player.form = 0;
    addHistory(player, year, `${player.firstName} lost minutes and dropped to the ${player.role === 'rotation' ? 'rotation' : 'bench'}.`, false);
  }
}
