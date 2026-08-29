import type { RngFn } from './rng';
import { clamp, gaussian, pick, randInt } from './rng';
import { nanoid } from 'nanoid';
import type { Athlete, Skills } from './types';
import { POSITIONS, emptySeasonStats } from './types';
import { computeOverall } from './attributes';
import { randomAthleteName, randomJerseyNumber, randomUsaHometown, type CountryOption } from './names';

/** Roughly how strong a generated prospect's base skills/potential should be, before individual variance — a blueblood college's bench player still averages higher than a JUCO's, same principle real recruiting rankings run on. */
export type TalentTier = 'elite' | 'high' | 'mid' | 'low';

const TIER_SKILL_MEAN: Record<TalentTier, number> = { elite: 62, high: 48, mid: 36, low: 26 };
const TIER_POTENTIAL_MEAN: Record<TalentTier, number> = { elite: 80, high: 65, mid: 52, low: 40 };

export function generateSkills(rng: RngFn, tier: TalentTier, ageBonus = 0): Skills {
  const mean = TIER_SKILL_MEAN[tier] + ageBonus;
  const roll = () => clamp(Math.round(gaussian(rng, mean, 10)), 5, 90);
  return {
    shooting: roll(),
    finishing: roll(),
    passing: roll(),
    ballHandling: roll(),
    defense: roll(),
    rebounding: roll(),
    speed: roll(),
    vertical: roll(),
  };
}

export function generateNpc(rng: RngFn, opts: { age: number; birthYear: number; level: Athlete['level']; tier: TalentTier; country?: CountryOption | null; gender?: 'male' | 'female' }): Athlete {
  const gender = opts.gender ?? 'male';
  const country = opts.country ?? null;
  const { firstName, lastName } = randomAthleteName(rng, gender, country);
  const position = pick(rng, POSITIONS);
  const potential = clamp(Math.round(gaussian(rng, TIER_POTENTIAL_MEAN[opts.tier], 12)), 25, 99);
  const skills = generateSkills(rng, opts.tier);
  for (const key of Object.keys(skills) as (keyof Skills)[]) {
    skills[key] = clamp(skills[key], 0, potential);
  }
  const athlete: Athlete = {
    id: nanoid(10),
    firstName,
    lastName,
    gender,
    age: opts.age,
    birthYear: opts.birthYear,
    hometown: country ? pick(rng, country.hometowns) : randomUsaHometown(rng),
    country: country ? country.country : 'USA',
    pathway: country ? 'international' : 'usa',
    positionPreference: position,
    position,
    jerseyNumber: randomJerseyNumber(rng),
    skills,
    attributes: {
      athleticism: clamp(Math.round(gaussian(rng, TIER_SKILL_MEAN[opts.tier] + 5, 12)), 10, 99),
      coordination: clamp(Math.round(gaussian(rng, TIER_SKILL_MEAN[opts.tier], 12)), 10, 99),
      workEthic: clamp(Math.round(gaussian(rng, 55, 15)), 10, 99),
      confidence: clamp(Math.round(gaussian(rng, 55, 15)), 10, 99),
      basketballIq: clamp(Math.round(gaussian(rng, TIER_SKILL_MEAN[opts.tier] - 5, 12)), 10, 99),
      potential,
    },
    level: opts.level,
    teamId: null,
    role: 'bench',
    form: 0,
    fatigue: 0,
    seasonStats: emptySeasonStats(),
    careerStats: emptySeasonStats(),
    ranking: null,
    draftStock: null,
    yearsPro: 0,
    retired: false,
    injury: null,
  };
  return athlete;
}

export function randomAge(rng: RngFn, min: number, max: number): number {
  return randInt(rng, min, max);
}

export { computeOverall };
