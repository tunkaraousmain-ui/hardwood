// Making a team is never automatic — a real, attribute-driven chance of failure,
// same governing principle proven out in the prior project, rebuilt fresh here.
// Used once per pathway: joining the freshman HS team (USA) or a pro academy
// club (International). Later level transitions (HS -> college, academy -> senior
// pro squad) use recruiting/promotion instead of a second tryout.

import type { RngFn } from './rng';
import { chance, clamp } from './rng';
import type { PlayerCharacter, WorldState } from './types';
import { getTeam, teamRoster } from './worldQuery';
import { athleteOverall } from './attributes';
import { addHistory } from './historyEngine';

const WEALTHY_ACCESS_TIERS = new Set(['upperMiddleClass', 'wealthy']);
const MERIT_SKILL_THRESHOLD = 45;

export interface TryoutEvaluation {
  teamId: string;
  teamName: string;
  accessLabel: string;
  skillPreview: number;
  athleticism: number;
  coordination: number;
  effort: number;
  experience: number;
  potentialLabel: string;
  chance: number;
}

function accessTier(player: PlayerCharacter): 'community' | 'aauTravel' | 'regionalClub' | 'eliteAcademy' {
  const wealthy = WEALTHY_ACCESS_TIERS.has(player.wealthTier);
  const meritPath = athleteOverall(player) >= MERIT_SKILL_THRESHOLD;
  if (player.pathway === 'usa') return wealthy || meritPath ? 'aauTravel' : 'community';
  return wealthy || meritPath ? 'eliteAcademy' : 'regionalClub';
}

export function computeTryoutEvaluation(player: PlayerCharacter, world: WorldState): TryoutEvaluation | null {
  const team = getTeam(world, player.targetTeamId);
  if (!team) return null;
  const tier = accessTier(player);
  const accessLabel = tier === 'aauTravel' ? 'AAU Travel Program' : tier === 'community' ? 'Community League' : tier === 'eliteAcademy' ? 'Elite Academy Track' : 'Regional Club Track';
  const accessBonus = tier === 'aauTravel' || tier === 'eliteAcademy' ? 6 : 0;

  const athleticism = player.attributes.athleticism;
  const coordination = player.attributes.coordination;
  const effort = player.attributes.workEthic;
  const experience = clamp(player.tryoutAttempts * 16, 0, 100);
  const overall = athleteOverall(player);
  const skillPreview = clamp(Math.round(overall + accessBonus / 2), 5, 90);

  // Roster spots are scarce relative to real-team strength — trying out against a
  // strong, deep roster is genuinely harder than trying out for a weak one.
  const rosterOverall = teamRoster(world, player, team).length
    ? teamRoster(world, player, team).reduce((sum, a) => sum + athleteOverall(a), 0) / teamRoster(world, player, team).length
    : 30;

  let raw = tier === 'community' || tier === 'regionalClub' ? 55 : 34;
  raw += (skillPreview - rosterOverall) * 1.1;
  raw += (athleticism - 50) * 0.22;
  raw += (coordination - 50) * 0.18;
  raw += (effort - 50) * 0.22;
  raw += experience * 0.15;

  const finalChance = clamp(Math.round(raw), 4, 96);

  return {
    teamId: team.id,
    teamName: team.name,
    accessLabel,
    skillPreview,
    athleticism,
    coordination,
    effort,
    experience,
    potentialLabel: overall >= 55 ? 'Promising' : overall >= 40 ? 'Developing' : 'Raw',
    chance: finalChance,
  };
}

export interface TryoutResult {
  made: boolean;
  evaluation: TryoutEvaluation;
}

export function attemptTryout(rng: RngFn, player: PlayerCharacter, world: WorldState): TryoutResult | null {
  const evaluation = computeTryoutEvaluation(player, world);
  if (!evaluation) return null;
  player.tryoutAttempts += 1;

  const made = chance(rng, evaluation.chance / 100);
  const team = getTeam(world, evaluation.teamId)!;

  if (made) {
    player.teamId = team.id;
    player.role = 'bench';
    player.form = 0;
    team.roster.push(player.id);
    player.programTier = player.pathway === 'usa' ? (evaluation.accessLabel === 'AAU Travel Program' ? 'aauTravel' : 'community') : null;
    player.intlAccessTier = player.pathway === 'international' ? (evaluation.accessLabel === 'Elite Academy Track' ? 'eliteAcademy' : 'regionalClub') : null;
    addHistory(player, world.year, `${player.firstName} tried out for the ${team.name} and made the team!`, true);
  } else {
    addHistory(player, world.year, `${player.firstName} tried out for the ${team.name} but didn't make the cut.`, player.tryoutAttempts === 1);
  }

  return { made, evaluation };
}
