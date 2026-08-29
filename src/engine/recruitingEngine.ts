import type { RngFn } from './rng';
import { chance, pick, shuffle } from './rng';
import type { NilDeal, PlayerCharacter, RecruitingOffer, RecruitingProgramTier, WorldState } from './types';
import { computeRanking } from './rankingsEngine';
import { addHistory } from './historyEngine';
import { getTeam, removeFromCurrentTeam, teamRoster } from './worldQuery';
import { athleteOverall } from './attributes';

const TIER_STAR_REQUIREMENT: Record<RecruitingProgramTier, number> = { blueblood: 5, power: 4, midMajor: 2, juco: 1 };
const TIER_SCHOLARSHIP: Record<RecruitingProgramTier, number> = { blueblood: 65000, power: 45000, midMajor: 25000, juco: 8000 };

const VISIT_NOTES: Record<RecruitingProgramTier, string[]> = {
  blueblood: ['The arena was packed for an exhibition scrimmage just for your visit.', 'The head coach personally walked you through their pro alumni wall.'],
  power: ['You sat courtside for a real conference game during your visit.', 'The coaching staff already has a role mapped out for you.'],
  midMajor: ['The team took you to their new practice facility, still under construction.', 'You met the whole returning roster over dinner with the coaches.'],
  juco: ['A small campus, but the coach made time to talk about your whole future, not just this year.', 'They showed you real transfer-portal success stories from past players.'],
};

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
    offers.push({ collegeId: college.id, collegeName: college.name, tier, scholarshipValue: TIER_SCHOLARSHIP[tier], visitNote: pick(rng, VISIT_NOTES[tier]) });
  }
  // Never a true dead end — same principle as an undrafted player still landing a two-way deal.
  // Even a bad-luck recruiting cycle leaves at least one open door (walking on somewhere small),
  // instead of silently leaving a senior with zero options besides skipping college outright.
  if (offers.length === 0 && eligible.length > 0) {
    const fallback = shuffled[0];
    const tier = fallback.tier as RecruitingProgramTier;
    offers.push({ collegeId: fallback.id, collegeName: fallback.name, tier, scholarshipValue: TIER_SCHOLARSHIP[tier], visitNote: pick(rng, VISIT_NOTES[tier]) });
  }
  player.recruitingOffers = offers;
  if (offers.length > 0) addHistory(player, world.year, `${player.firstName} received ${offers.length} college scholarship offer${offers.length > 1 ? 's' : ''}.`, true);
  return offers;
}

const NIL_SPONSORS = ['Corner Deli & Grill', 'Downtown Auto Group', "Campus Barbers", 'Local Realty Co.', 'Metro Fitness'];

/** College-only endorsement income, separate from a pro Endorsement — the real NIL era college athletes actually play in now. */
export function maybeSignNilDeal(rng: RngFn, world: WorldState, player: PlayerCharacter): void {
  if (!player.level.startsWith('college')) return;
  if (player.nilDeals.length >= 3) return;
  const ranking = computeRanking(player);
  const chanceToSign = ranking.stars >= 4 ? 0.55 : ranking.stars >= 3 ? 0.3 : ranking.stars >= 2 ? 0.12 : 0.03;
  if (!chance(rng, chanceToSign)) return;
  const sponsor = pick(rng, NIL_SPONSORS);
  if (player.nilDeals.some((d) => d.sponsor === sponsor)) return;
  const annualValue = Math.round((500 + ranking.stars * 3500 + ranking.percentile * 60) / 100) * 100;
  const deal: NilDeal = { sponsor, annualValue, signedYear: world.year };
  player.nilDeals.push(deal);
  addHistory(player, world.year, `${player.firstName} signed an NIL deal with ${sponsor}.`, false);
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
