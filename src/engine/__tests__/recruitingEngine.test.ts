import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { generateRecruitingOffers, commitToCollege, joinCollegeTeam } from '../recruitingEngine';
import { removeFromCurrentTeam } from '../worldQuery';
import { attemptTryout } from '../tryoutEngine';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'Rec', lastName: 'Tester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
}

describe('recruiting offers are ranking-gated', () => {
  it('a low-ranked prospect never gets a blueblood offer', () => {
    const rng = createRng(60);
    const game = newGame(60);
    // Deliberately weak prospect.
    for (const key of Object.keys(game.player.skills) as (keyof typeof game.player.skills)[]) game.player.skills[key] = 15;
    game.player.level = 'hs_senior';
    const offers = generateRecruitingOffers(rng, game.world, game.player);
    expect(offers.every((o) => o.tier !== 'blueblood')).toBe(true);
  });

  it('an elite prospect can draw offers from top programs', () => {
    const rng = createRng(61);
    const game = newGame(61);
    for (const key of Object.keys(game.player.skills) as (keyof typeof game.player.skills)[]) game.player.skills[key] = 90;
    game.player.attributes.potential = 99;
    game.player.level = 'hs_senior';
    const offers = generateRecruitingOffers(rng, game.world, game.player);
    expect(offers.length).toBeGreaterThan(0);
  });
});

describe('committing to a college', () => {
  it('joining a college roster removes the player from their old HS roster', () => {
    const rng = createRng(62);
    const game = newGame(62);
    let made = false;
    for (let i = 0; i < 50 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    const oldTeamId = game.player.teamId!;
    game.player.level = 'hs_senior';
    const offers = generateRecruitingOffers(rng, game.world, game.player);
    expect(offers.length).toBeGreaterThan(0);
    const ok = commitToCollege(game.world, game.player, offers[0].collegeId);
    expect(ok).toBe(true);
    joinCollegeTeam(game.world, game.player);

    expect(game.player.level).toBe('college_fr');
    expect(game.player.teamId).toBe(offers[0].collegeId);
    const oldHsTeam = game.world.hsTeams.find((t) => t.id === oldTeamId)!;
    expect(oldHsTeam.roster).not.toContain(game.player.id);
    const college = game.world.colleges.find((c) => c.id === offers[0].collegeId)!;
    expect(college.roster).toContain(game.player.id);
  });
});

describe('removeFromCurrentTeam', () => {
  it('is a safe no-op when the athlete is not on any roster', () => {
    const game = newGame(63);
    expect(() => removeFromCurrentTeam(game.world, 'not-a-real-id')).not.toThrow();
  });
});
