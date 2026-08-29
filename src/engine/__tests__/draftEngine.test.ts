import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { isDraftEligible, declareForDraft, runDraft } from '../draftEngine';
import { attemptTryout } from '../tryoutEngine';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'Draft', lastName: 'Tester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
}

describe('draft eligibility (prep-to-pro allowed)', () => {
  it('a fresh freshman is not draft eligible', () => {
    const game = newGame(30);
    expect(isDraftEligible(game.player)).toBe(false);
  });

  it('an HS senior IS draft eligible — prep-to-pro is a real allowed path', () => {
    const game = newGame(31);
    game.player.level = 'hs_senior';
    expect(isDraftEligible(game.player)).toBe(true);
  });

  it('declaring requires eligibility', () => {
    const game = newGame(32);
    expect(declareForDraft(game.player, 2026)).toBe(false);
    game.player.level = 'hs_senior';
    expect(declareForDraft(game.player, 2026)).toBe(true);
    expect(game.player.declaredForDraft).toBe(true);
  });
});

describe('runDraft', () => {
  it('a declared, eligible player always ends up on a pro roster (drafted or a guaranteed undrafted signing)', () => {
    const rng = createRng(33);
    const game = newGame(33);
    game.player.level = 'hs_senior';
    // Give them a real shot at being interesting to teams.
    for (const key of Object.keys(game.player.skills) as (keyof typeof game.player.skills)[]) game.player.skills[key] = 70;
    game.player.attributes.potential = 85;
    declareForDraft(game.player, game.world.year);

    runDraft(rng, game.world, game.player);

    expect(game.player.teamId).not.toBeNull();
    expect(game.player.level).toBe('pro');
    const team = game.world.proLeague.find((t) => t.id === game.player.teamId)!;
    expect(team.roster).toContain(game.player.id);
  });

  it('a non-declared player is untouched by the draft', () => {
    const rng = createRng(34);
    const game = newGame(34);
    runDraft(rng, game.world, game.player);
    expect(game.player.teamId).toBeNull();
  });

  it('leaving a team via the draft removes the player from their old roster (no stale duplicate entries)', () => {
    const rng = createRng(35);
    const game = newGame(35);
    let made = false;
    for (let i = 0; i < 50 && !made; i++) {
      made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    }
    expect(made).toBe(true);
    const oldTeamId = game.player.teamId!;
    game.player.level = 'hs_senior';
    declareForDraft(game.player, game.world.year);
    runDraft(rng, game.world, game.player);
    const oldTeam = game.world.hsTeams.find((t) => t.id === oldTeamId)!;
    expect(game.player.teamId).not.toBe(oldTeamId);
    expect(oldTeam.roster).not.toContain(game.player.id);
  });
});
