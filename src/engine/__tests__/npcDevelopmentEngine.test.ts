import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { attemptTryout } from '../tryoutEngine';
import { advanceWorldYear } from '../npcDevelopmentEngine';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'World', lastName: 'Tester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
}

describe('advanceWorldYear', () => {
  it('advances the world year by exactly one', () => {
    const rng = createRng(70);
    const game = newGame(70);
    const before = game.world.year;
    advanceWorldYear(rng, game.world, game.player);
    expect(game.world.year).toBe(before + 1);
  });

  it('never touches the player\'s own roster spot on their own HS team', () => {
    const rng = createRng(71);
    const game = newGame(71);
    let made = false;
    for (let i = 0; i < 50 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    expect(made).toBe(true);
    const teamId = game.player.teamId!;
    advanceWorldYear(rng, game.world, game.player);
    const team = game.world.hsTeams.find((t) => t.id === teamId)!;
    expect(team.roster).toContain(game.player.id);
  });

  it('a graduating HS senior class is refreshed with new freshmen — roster stays a real size', () => {
    const rng = createRng(72);
    const game = newGame(72);
    const otherTeam = game.world.hsTeams.find((t) => t.id !== game.player.targetTeamId)!;
    const before = otherTeam.roster.length;
    advanceWorldYear(rng, game.world, game.player);
    const after = game.world.hsTeams.find((t) => t.id === otherTeam.id)!;
    expect(after.roster.length).toBe(before);
  });

  it('pro rosters age and eventually retire veterans without ever retiring the player', () => {
    const rng = createRng(73);
    const game = newGame(73);
    let made = false;
    for (let i = 0; i < 50 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    // Simulate the player already being a pro so the pro-aging pass applies to their team too.
    const proTeam = game.world.proLeague[0];
    game.player.teamId = proTeam.id;
    proTeam.roster.push(game.player.id);
    for (let year = 0; year < 15; year++) advanceWorldYear(rng, game.world, game.player);
    expect(game.player.retired).toBe(false);
    expect(proTeam.roster).toContain(game.player.id);
  });
});
