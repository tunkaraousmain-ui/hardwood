import type { RngFn } from './rng';
import { clamp, pick, randInt } from './rng';
import type { PlayerCharacter } from './types';
import { computeRanking } from './rankingsEngine';
import { randomAthleteName, randomCity } from './names';

const PROGRAM_KINDS = ['Recruiting Service', 'Regional Scouting Network', 'National Prospect Report', 'College Program', 'Pro Scouting Department'];

function randomScoutName(rng: RngFn): string {
  const { lastName } = randomAthleteName(rng, pick(rng, ['male', 'female'] as const), null);
  return `Scout ${lastName}`;
}

/** A real, building relationship — not a one-off quote. Called after games/seasons once the player is old enough for it to matter; interest tracks their actual play instead of being decorative. */
export function updateScoutInterest(rng: RngFn, player: PlayerCharacter): void {
  if (player.level === 'pro' || player.level === 'retired') return;
  const ranking = computeRanking(player);
  if (player.scoutInterests.length === 0 && ranking.stars >= 2) {
    const count = ranking.stars >= 4 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      player.scoutInterests.push({
        scoutName: randomScoutName(rng),
        programName: `${randomCity(rng)} ${pick(rng, PROGRAM_KINDS)}`,
        interest: randInt(rng, 10, 28),
        lastNote: 'Just starting to track your games.',
      });
    }
    return;
  }
  for (const s of player.scoutInterests) {
    const delta = ranking.stars >= 4 ? randInt(rng, 3, 9) : ranking.stars >= 3 ? randInt(rng, 1, 5) : randInt(rng, -3, 2);
    s.interest = clamp(s.interest + delta, 0, 100);
    if (delta >= 6) s.lastNote = 'Very high on you right now — real buzz building.';
    else if (delta >= 2) s.lastNote = 'Steadily climbing up their board.';
    else if (delta <= -2) s.lastNote = 'Interest has cooled off a bit lately.';
  }
}
