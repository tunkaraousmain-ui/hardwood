import type { RngFn } from './rng';
import { chance, shuffle } from './rng';
import type { PlayerCharacter, RecruitingOffer, RecruitingProgramTier, WorldState } from './types';
import { computeRanking } from './rankingsEngine';
import { addHistory } from './historyEngine';
import { getTeam, removeFromCurrentTeam, teamRoster } from './worldQuery';
import { athleteOverall } from './attributes';

const TIER_STAR_REQUIREMENT: Record<RecruitingProgramTier, number> = { blueblood: 5, power: 4, midMajor: 2, juco: 1 };
const TIER_SCHOLARSHIP: Record<RecruitingProgramTier, number> = { blueblood: 65000, power: 45000, midMajor: 25000, juco: 8000 };

/** Generates real scholarship offers from the college universe, gated by the player's actual ranking — a 2-star prospect never hears from a blueblood, same as real recruiting. */
export function generateRecruitingOffers(rng: RngFn, world: WorldState, player: PlayerCharacter): RecruitingOffer[] {
  const ranking = computeRanking(player);
  const eligible = world.colleges.filter((c) => TIER_STAR_REQUIREMENT[c.tier as RecruitingProgramTier] <= ranking.stars);
  const shuffled = shuffle(rng, eligible);
  const offerCount = ranking.stars >= 4 ? 6 : ranking.stars === 3 ? 4 : ranking.stars === 2 ? 3 : 2;
  const offers: RecruitingOffer[] = [];
  for (const college of shuffled) {
    if (offers.length >= offerCount) break;
    if (!chance(rng, 0.7)) continue;
    const tier = college.tier as RecruitingProgramTier;
    offers.push({ collegeId: college.id, collegeName: college.name, tier, scholarshipValue: TIER_SCHOLARSHIP[tier] });
  }
  player.recruitingOffers = offers;
  if (offers.length > 0) addHistory(player, world.year, `${player.firstName} received ${offers.length} college scholarship offer${offers.length > 1 ? 's' : ''}.`, true);
  return offers;
}

export function commitToCollege(world: WorldState, player: PlayerCharacter, collegeId: string): boolean {
  const offer = player.recruitingOffers.find((o) => o.collegeId === collegeId);
  const college = getTeam(world, collegeId);
  if (!offer || !college) return false;
  player.committedSchoolId = collegeId;
  player.currentSchoolName = college.name;
  player.recruitingOffers = [];
  addHistory(player, world.year, `Signing Day: ${player.firstName} committed to ${college.name}.`, true);
  return true;
}

export function joinCollegeTeam(world: WorldState, player: PlayerCharacter): void {
  const college = getTeam(world, player.committedSchoolId);
  if (!college) return;
  removeFromCurrentTeam(world, player.id);
  player.teamId = college.id;
  player.currentTeamName = college.name;
  player.role = 'bench';
  player.form = 0;
  college.roster.push(player.id);
  player.level = 'college_fr';
}

/** Season-ending all-star exhibition for the top-ranked seniors — fictional McDonald's-All-American-style spectacle. */
export function checkAllStarInvite(player: PlayerCharacter): boolean {
  const ranking = computeRanking(player);
  return (player.level === 'hs_senior' || player.level === 'college_sr') && ranking.stars >= 5;
}

export function averageOfferQuality(world: WorldState, player: PlayerCharacter, collegeId: string): number {
  const team = getTeam(world, collegeId);
  if (!team) return 0;
  const roster = teamRoster(world, player, team);
  if (roster.length === 0) return 40;
  return Math.round(roster.reduce((sum, a) => sum + athleteOverall(a), 0) / roster.length);
}
