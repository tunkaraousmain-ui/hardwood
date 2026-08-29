import { nanoid } from 'nanoid';
import type { RngFn } from './rng';
import { clamp, gaussian, pick } from './rng';
import type { GameState, PlayerCharacter, Position, WealthTier } from './types';
import { WEALTH_TIERS, emptySeasonStats } from './types';
import { generateSkills } from './athleteGen';
import { generateWorld } from './worldGen';
import { randomUsaHometown, type CountryOption } from './names';

const WEALTH_TIER_WEIGHTS: Record<WealthTier, number> = { poor: 22, workingClass: 30, middleClass: 28, upperMiddleClass: 14, wealthy: 6 };

export function rollWealthTier(rng: RngFn): WealthTier {
  const total = WEALTH_TIERS.reduce((sum, t) => sum + WEALTH_TIER_WEIGHTS[t], 0);
  let roll = rng() * total;
  for (const tier of WEALTH_TIERS) {
    roll -= WEALTH_TIER_WEIGHTS[tier];
    if (roll <= 0) return tier;
  }
  return 'middleClass';
}

const STARTING_MONEY: Record<WealthTier, number> = { poor: 20, workingClass: 80, middleClass: 200, upperMiddleClass: 600, wealthy: 3000 };

export interface CharacterCreationInput {
  firstName: string;
  lastName: string;
  gender: 'male' | 'female';
  jerseyNumber: number;
  appearance: { skinTone: string; hairStyle: string; hairColor: string };
  pathway: 'usa' | 'international';
  hometown?: string;
  country?: CountryOption;
  positionPreference: Position;
}

export function createNewCareer(rng: RngFn, input: CharacterCreationInput, currentYear: number): GameState {
  const world = generateWorld(rng, currentYear);
  const wealthTier = rollWealthTier(rng);
  const age = input.pathway === 'usa' ? 14 : 15;
  const skills = generateSkills(rng, 'mid');
  // A wide, independent potential roll (not tied to the 'mid' skill tier) — an unproven
  // walk-on can turn out to be anything from a bust to a generational talent; the whole
  // point is neither outcome is baked in at creation.
  const potential = clamp(Math.round(gaussian(rng, 58, 20)), 20, 99);
  for (const key of Object.keys(skills) as (keyof typeof skills)[]) {
    skills[key] = clamp(skills[key], 0, potential);
  }

  const player: PlayerCharacter = {
    __isPlayer: true,
    id: nanoid(10),
    firstName: input.firstName,
    lastName: input.lastName,
    gender: input.gender,
    age,
    birthYear: currentYear - age,
    hometown: input.hometown ?? (input.country ? pick(rng, input.country.hometowns) : randomUsaHometown(rng)),
    country: input.country ? input.country.country : 'USA',
    pathway: input.pathway,
    positionPreference: input.positionPreference,
    position: input.positionPreference,
    jerseyNumber: input.jerseyNumber,
    skills,
    attributes: {
      athleticism: clamp(Math.round(gaussian(rng, 52, 15)), 15, 99),
      coordination: clamp(Math.round(gaussian(rng, 50, 15)), 15, 99),
      workEthic: clamp(Math.round(gaussian(rng, 55, 15)), 15, 99),
      confidence: clamp(Math.round(gaussian(rng, 50, 15)), 15, 99),
      basketballIq: clamp(Math.round(gaussian(rng, 40, 12)), 10, 99),
      potential,
    },
    level: input.pathway === 'usa' ? 'hs_freshman' : 'intl_academy',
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
    appearance: input.appearance,
    wealthTier,
    fame: 2,
    programTier: null,
    intlAccessTier: null,
    tryoutAttempts: 0,
    money: STARTING_MONEY[wealthTier],
    contract: null,
    endorsements: [],
    history: [],
    buzzFeed: [],
    rivals: [],
    teammates: [],
    coachTrust: 50,
    coachTrustLog: [],
    legacyCase: null,
    currentTeamName: '',
    currentSchoolName: null,
    recruitingOffers: [],
    committedSchoolId: null,
    draftEligible: false,
    declaredForDraft: false,
    targetTeamId: null,
    trainingGainsThisWindow: {},
    injury: null,
    nilDeals: [],
    agent: null,
    scoutInterests: [],
    awards: [],
  };

  if (input.pathway === 'usa') {
    const homeTeam = world.hsTeams[0];
    player.targetTeamId = homeTeam.id;
    player.currentSchoolName = homeTeam.name;
    player.currentTeamName = homeTeam.name;
  } else {
    const club = input.country ? world.intlClubs.find((c) => c.city === (input.country?.hometowns[0] ?? '')) ?? pick(rng, world.intlClubs) : pick(rng, world.intlClubs);
    player.targetTeamId = club.id;
    player.currentTeamName = club.name;
  }

  return { player, world, season: null, rngSeed: Math.floor(rng() * 2 ** 31), createdAt: Date.now() };
}
