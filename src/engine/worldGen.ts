import { nanoid } from 'nanoid';
import type { RngFn } from './rng';
import { pick, randInt } from './rng';
import type { Athlete, Conference, RecruitingProgramTier, Team, WorldState } from './types';
import { HS_LEVELS, COLLEGE_LEVELS } from './types';
import { generateNpc, type TalentTier } from './athleteGen';
import { randomCity, randomCoachName, randomMascot, randomSchoolName } from './names';
import { INTERNATIONAL_COUNTRIES } from './names';
import { randomScheme } from './schemeEngine';

const HS_CONFERENCE_SIZE = 8;
const HS_ROSTER_PER_GRADE = 3;

const COLLEGE_TIER_COUNTS: Record<RecruitingProgramTier, number> = { blueblood: 4, power: 10, midMajor: 12, juco: 6 };
const COLLEGE_TIER_TALENT: Record<RecruitingProgramTier, TalentTier> = { blueblood: 'elite', power: 'high', midMajor: 'mid', juco: 'low' };
const COLLEGE_ROSTER_SIZE = 11;

const PRO_TEAM_TIERS: Array<'proElite' | 'proMid' | 'proSmall'> = [
  'proElite', 'proElite', 'proElite', 'proElite',
  'proMid', 'proMid', 'proMid', 'proMid', 'proMid', 'proMid', 'proMid', 'proMid',
  'proSmall', 'proSmall', 'proSmall', 'proSmall', 'proSmall', 'proSmall', 'proSmall', 'proSmall',
];
const PRO_TIER_TALENT: Record<'proElite' | 'proMid' | 'proSmall', TalentTier> = { proElite: 'elite', proMid: 'high', proSmall: 'mid' };
const PRO_ROSTER_SIZE = 13;

function buildHsTeam(rng: RngFn, currentYear: number, conferenceId: string): { team: Team; athletes: Athlete[] } {
  const school = randomSchoolName(rng);
  const mascot = randomMascot(rng);
  const team: Team = {
    id: nanoid(10),
    name: `${school} ${mascot}`,
    city: randomCity(rng),
    division: 'hs',
    tier: null,
    conferenceId,
    wins: 0,
    losses: 0,
    roster: [],
    coachName: randomCoachName(rng),
    strength: randInt(rng, 35, 70),
    scheme: randomScheme(rng),
  };
  const athletes: Athlete[] = [];
  HS_LEVELS.forEach((level, gradeIndex) => {
    const age = 14 + gradeIndex;
    for (let i = 0; i < HS_ROSTER_PER_GRADE; i++) {
      const a = generateNpc(rng, { age, birthYear: currentYear - age, level, tier: 'mid' });
      a.teamId = team.id;
      athletes.push(a);
      team.roster.push(a.id);
    }
  });
  return { team, athletes };
}

function buildCollegeTeam(rng: RngFn, currentYear: number, tier: RecruitingProgramTier, conferenceId: string): { team: Team; athletes: Athlete[] } {
  const school = randomSchoolName(rng).replace(/ (High School|Prep|Academy)$/, '');
  const mascot = randomMascot(rng);
  const team: Team = {
    id: nanoid(10),
    name: `${school} ${mascot}`,
    city: randomCity(rng),
    division: 'college',
    tier,
    conferenceId,
    wins: 0,
    losses: 0,
    roster: [],
    coachName: randomCoachName(rng),
    strength: tier === 'blueblood' ? randInt(rng, 75, 95) : tier === 'power' ? randInt(rng, 60, 80) : tier === 'midMajor' ? randInt(rng, 45, 65) : randInt(rng, 30, 50),
    scheme: randomScheme(rng),
  };
  const athletes: Athlete[] = [];
  const perGrade = Math.ceil(COLLEGE_ROSTER_SIZE / COLLEGE_LEVELS.length);
  COLLEGE_LEVELS.forEach((level, gradeIndex) => {
    const age = 18 + gradeIndex;
    for (let i = 0; i < perGrade && athletes.length < COLLEGE_ROSTER_SIZE; i++) {
      const a = generateNpc(rng, { age, birthYear: currentYear - age, level, tier: COLLEGE_TIER_TALENT[tier] });
      a.teamId = team.id;
      athletes.push(a);
      team.roster.push(a.id);
    }
  });
  return { team, athletes };
}

function buildProTeam(rng: RngFn, currentYear: number, tier: 'proElite' | 'proMid' | 'proSmall', conferenceId: string): { team: Team; athletes: Athlete[] } {
  const city = randomCity(rng);
  const mascot = randomMascot(rng);
  const team: Team = {
    id: nanoid(10),
    name: `${city} ${mascot}`,
    city,
    division: 'pro',
    tier,
    conferenceId,
    wins: 0,
    losses: 0,
    roster: [],
    coachName: randomCoachName(rng),
    strength: tier === 'proElite' ? randInt(rng, 78, 96) : tier === 'proMid' ? randInt(rng, 58, 80) : randInt(rng, 38, 62),
    scheme: randomScheme(rng),
  };
  const athletes: Athlete[] = [];
  for (let i = 0; i < PRO_ROSTER_SIZE; i++) {
    const age = randInt(rng, 19, 36);
    const a = generateNpc(rng, { age, birthYear: currentYear - age, level: 'pro', tier: PRO_TIER_TALENT[tier] });
    a.yearsPro = Math.max(0, age - 19);
    a.teamId = team.id;
    athletes.push(a);
    team.roster.push(a.id);
  }
  return { team, athletes };
}

const INTL_CLUB_COUNT = 10;
const INTL_ACADEMY_PER_CLUB = 4;
const INTL_PRO_PER_CLUB = 9;

function buildIntlClub(rng: RngFn, currentYear: number): { team: Team; athletes: Athlete[] } {
  const country = pick(rng, INTERNATIONAL_COUNTRIES);
  const city = pick(rng, country.hometowns);
  const club: Team = {
    id: nanoid(10),
    name: `${city} ${randomMascot(rng)}`,
    city,
    division: 'international',
    tier: null,
    conferenceId: 'international',
    wins: 0,
    losses: 0,
    roster: [],
    coachName: randomCoachName(rng),
    strength: randInt(rng, 45, 90),
    scheme: randomScheme(rng),
  };
  const athletes: Athlete[] = [];
  for (let i = 0; i < INTL_ACADEMY_PER_CLUB; i++) {
    const age = randInt(rng, 14, 18);
    const a = generateNpc(rng, { age, birthYear: currentYear - age, level: 'intl_academy', tier: 'mid', country });
    a.teamId = club.id;
    athletes.push(a);
    club.roster.push(a.id);
  }
  for (let i = 0; i < INTL_PRO_PER_CLUB; i++) {
    const age = randInt(rng, 19, 34);
    const a = generateNpc(rng, { age, birthYear: currentYear - age, level: 'intl_pro', tier: 'high', country });
    a.yearsPro = Math.max(0, age - 18);
    a.teamId = club.id;
    athletes.push(a);
    club.roster.push(a.id);
  }
  return { team: club, athletes };
}

export function generateWorld(rng: RngFn, currentYear: number): WorldState {
  const npcs: Record<string, Athlete> = {};
  const hsConferenceId = nanoid(8);
  const hsTeams: Team[] = [];
  // Slot 0 is reserved for the player's own school — filled in by characterCreation.
  for (let i = 0; i < HS_CONFERENCE_SIZE; i++) {
    const { team, athletes } = buildHsTeam(rng, currentYear, hsConferenceId);
    hsTeams.push(team);
    for (const a of athletes) npcs[a.id] = a;
  }
  const hsConference: Conference = { id: hsConferenceId, name: `${randomCity(rng)} Metro Conference`, division: 'hs', teamIds: hsTeams.map((t) => t.id) };

  const collegeConferenceIds = [nanoid(8), nanoid(8), nanoid(8), nanoid(8)];
  const colleges: Team[] = [];
  const tierOrder: RecruitingProgramTier[] = ['blueblood', 'power', 'midMajor', 'juco'];
  // Flatten every tier into one list first, then deal conferences round-robin —
  // so each conference is a realistic MIX of tiers (a blueblood or two, several
  // power/midMajor programs, a juco) instead of one conference being entirely
  // bluebloods and too small to schedule (only 4 teams) while another is all juco.
  const collegeTierQueue: RecruitingProgramTier[] = [];
  tierOrder.forEach((tier) => { for (let i = 0; i < COLLEGE_TIER_COUNTS[tier]; i++) collegeTierQueue.push(tier); });
  collegeTierQueue.forEach((tier, idx) => {
    const confId = collegeConferenceIds[idx % collegeConferenceIds.length];
    const { team, athletes } = buildCollegeTeam(rng, currentYear, tier, confId);
    colleges.push(team);
    for (const a of athletes) npcs[a.id] = a;
  });

  const proConferenceIds = [nanoid(8), nanoid(8)];
  const proLeague: Team[] = [];
  PRO_TEAM_TIERS.forEach((tier, i) => {
    const confId = proConferenceIds[i % 2];
    const { team, athletes } = buildProTeam(rng, currentYear, tier, confId);
    proLeague.push(team);
    for (const a of athletes) npcs[a.id] = a;
  });

  const intlClubs: Team[] = [];
  for (let i = 0; i < INTL_CLUB_COUNT; i++) {
    const { team, athletes } = buildIntlClub(rng, currentYear);
    intlClubs.push(team);
    for (const a of athletes) npcs[a.id] = a;
  }

  return {
    year: currentYear,
    hsConference,
    hsTeams,
    colleges,
    collegeConferenceId: collegeConferenceIds[0],
    proLeague,
    intlClubs,
    npcs,
    lastDraftYear: null,
    lastDraftResults: [],
  };
}
