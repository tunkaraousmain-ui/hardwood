import type { RngFn } from './rng';
import { pick } from './rng';
import type { PlayerCharacter, WorldState } from './types';
import { conferencePeers } from './seasonEngine';
import { getTeam, teamRoster } from './worldQuery';
import { athleteOverall } from './attributes';
import { addHistory } from './historyEngine';

const ORIGIN_LINES = [
  'talked trash after torching you in warmups.',
  "showed up in your neighborhood gym over the summer and wouldn't leave.",
  'has been compared to you by every scout in the state — neither of you loves it.',
  'beat your team on a buzzer-beater last season, and never let you forget it.',
];

/** Called once when the player makes their first team — picks 1-2 real, named opponents who'll recur across the whole career, not a fresh random opponent every time. */
export function assignRivals(rng: RngFn, world: WorldState, player: PlayerCharacter): void {
  const team = getTeam(world, player.teamId);
  if (!team) return;
  const peers = conferencePeers(world, team);
  if (peers.length === 0) return;
  const rivalCount = peers.length >= 2 ? 2 : 1;
  const chosenTeams = new Set<string>();
  for (let i = 0; i < rivalCount; i++) {
    const candidates = peers.filter((p) => !chosenTeams.has(p.id));
    if (candidates.length === 0) break;
    const rivalTeam = pick(rng, candidates);
    chosenTeams.add(rivalTeam.id);
    const roster = teamRoster(world, player, rivalTeam).sort((a, b) => athleteOverall(b) - athleteOverall(a));
    const rivalNpc = roster[0];
    if (!rivalNpc) continue;
    const origin = pick(rng, ORIGIN_LINES);
    player.rivals.push({
      npcId: rivalNpc.id,
      name: `${rivalNpc.firstName} ${rivalNpc.lastName}`,
      originText: `${rivalNpc.firstName} ${rivalNpc.lastName} of the ${rivalTeam.name} ${origin}`,
      meetings: [],
    });
    addHistory(player, world.year, `A rivalry begins: ${rivalNpc.firstName} ${rivalNpc.lastName} of the ${rivalTeam.name} ${origin}`, true);
  }
}

/** Records a flavor note when the player's game involves a rival's team — call after a game resolves. */
export function noteRivalMeeting(player: PlayerCharacter, opponentTeamId: string, world: WorldState, won: boolean, playerPoints: number): void {
  for (const rival of player.rivals) {
    const rivalNpc = world.npcs[rival.npcId];
    if (!rivalNpc || rivalNpc.teamId !== opponentTeamId) continue;
    const line = won
      ? `Beat ${rival.name} head-to-head, dropping ${playerPoints}.`
      : `${rival.name} got the best of this one.`;
    rival.meetings.push(`${world.year}: ${line}`);
  }
}
