import { describe, it, expect } from 'vitest';
import { computeAnnualSalary } from '../contractEngine';
import type { PlayerCharacter, Team } from '../types';
import { emptySeasonStats } from '../types';

function makePlayer(overall: number, ppg: number): PlayerCharacter {
  const skillVal = overall;
  return {
    __isPlayer: true,
    id: 'p1', firstName: 'A', lastName: 'B', gender: 'male', age: 25, birthYear: 2000,
    hometown: 'X', country: 'USA', pathway: 'usa', positionPreference: 'PG', position: 'PG', jerseyNumber: 1,
    skills: { shooting: skillVal, finishing: skillVal, passing: skillVal, ballHandling: skillVal, defense: skillVal, rebounding: skillVal, speed: skillVal, vertical: skillVal },
    attributes: { athleticism: overall, coordination: overall, workEthic: 50, confidence: 50, basketballIq: overall, potential: 99 },
    level: 'pro', teamId: 't1', role: 'starter', form: 0, fatigue: 0,
    seasonStats: emptySeasonStats(), careerStats: { ...emptySeasonStats(), points: ppg * 82, gamesPlayed: 82 },
    ranking: null, draftStock: null, yearsPro: 3, retired: false, injury: null,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'x' },
    wealthTier: 'middleClass', fame: 50, programTier: null, intlAccessTier: null, tryoutAttempts: 0, money: 0,
    contract: null, endorsements: [], nilDeals: [], agent: null, scoutInterests: [], awards: [],
    history: [], buzzFeed: [], rivals: [], teammates: [], coachTrust: 50, coachTrustLog: [], legacyCase: null,
    currentTeamName: 'x', currentSchoolName: null,
    recruitingOffers: [], committedSchoolId: null, draftEligible: true, declaredForDraft: true, targetTeamId: null,
    trainingGainsThisWindow: {},
  };
}

function makeTeam(tier: 'proElite' | 'proMid' | 'proSmall'): Team {
  return { id: 't1', name: 'Test', city: 'X', division: 'pro', tier, conferenceId: 'c1', wins: 0, losses: 0, roster: [], coachName: 'Coach', strength: 60, scheme: 'balanced' };
}

describe('contracts are uncapped and performance/market driven', () => {
  it('an elite player in a big market earns dramatically more than a scrub in a small one', () => {
    const star = computeAnnualSalary(makePlayer(96, 28), makeTeam('proElite'));
    const scrub = computeAnnualSalary(makePlayer(35, 2), makeTeam('proSmall'));
    expect(star).toBeGreaterThan(scrub * 10);
  });

  it('same overall, bigger market pays more', () => {
    const elite = computeAnnualSalary(makePlayer(80, 15), makeTeam('proElite'));
    const small = computeAnnualSalary(makePlayer(80, 15), makeTeam('proSmall'));
    expect(elite).toBeGreaterThan(small);
  });

  it('there is no hard ceiling — a max-overall superstar can clear $40M', () => {
    const max = computeAnnualSalary(makePlayer(99, 32), makeTeam('proElite'));
    expect(max).toBeGreaterThan(40_000_000);
  });

  it('salary is never negative or zero', () => {
    const worst = computeAnnualSalary(makePlayer(1, 0), makeTeam('proSmall'));
    expect(worst).toBeGreaterThan(0);
  });
});
