import type { Athlete, PlayerCharacter, Team, WorldState } from './types';

export function allTeams(world: WorldState): Team[] {
  return [...world.hsTeams, ...world.colleges, ...world.proLeague, ...world.intlClubs];
}

export function getTeam(world: WorldState, teamId: string | null): Team | null {
  if (!teamId) return null;
  return allTeams(world).find((t) => t.id === teamId) ?? null;
}

export function getAthlete(world: WorldState, player: PlayerCharacter, athleteId: string): Athlete | null {
  if (athleteId === player.id) return player;
  return world.npcs[athleteId] ?? null;
}

export function teamRoster(world: WorldState, player: PlayerCharacter, team: Team): Athlete[] {
  return team.roster.map((id) => getAthlete(world, player, id)).filter((a): a is Athlete => a !== null);
}

/** Strips an athlete id out of whichever roster currently holds it — call this before adding them to a new team (draft, college commitment, trade) so a departed player never lingers as a stale roster entry that would otherwise skew that old team's strength/size. */
export function removeFromCurrentTeam(world: WorldState, athleteId: string): void {
  for (const team of allTeams(world)) {
    const idx = team.roster.indexOf(athleteId);
    if (idx !== -1) team.roster.splice(idx, 1);
  }
}
