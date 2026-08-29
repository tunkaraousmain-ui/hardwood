import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { trainSkill, remainingBudget, resetTrainingWindow, perGameBudget } from '../trainingEngine';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'Cap', lastName: 'Tester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
}

describe('per-game training window', () => {
  it('spam-training one skill many times in one sitting cannot exceed the per-game budget', () => {
    const rng = createRng(9);
    const game = newGame(9);
    const before = game.player.skills.shooting;
    const cap = perGameBudget(game.player.age, game.player.attributes.workEthic);

    for (let i = 0; i < 40; i++) {
      trainSkill(rng, game.player, 'shooting', 'intense');
    }

    const gained = game.player.skills.shooting - before;
    expect(gained).toBeLessThanOrEqual(cap);
    expect(remainingBudget(game.player, 'shooting')).toBe(0);
  });

  it('resetting the training window (a new game played) allows further real gains', () => {
    const rng = createRng(10);
    const game = newGame(10);
    for (let i = 0; i < 20; i++) trainSkill(rng, game.player, 'passing', 'intense');
    expect(remainingBudget(game.player, 'passing')).toBe(0);

    resetTrainingWindow(game.player);
    expect(remainingBudget(game.player, 'passing')).toBeGreaterThan(0);

    const before = game.player.skills.passing;
    trainSkill(rng, game.player, 'passing', 'intense');
    expect(game.player.skills.passing).toBeGreaterThan(before);
  });

  it('training never pushes a skill above the player\'s potential ceiling', () => {
    const rng = createRng(11);
    const game = newGame(11);
    game.player.attributes.potential = 40;
    game.player.skills.rebounding = 38;
    for (let window = 0; window < 10; window++) {
      resetTrainingWindow(game.player);
      for (let i = 0; i < 20; i++) trainSkill(rng, game.player, 'rebounding', 'intense');
    }
    expect(game.player.skills.rebounding).toBeLessThanOrEqual(40);
  });
});
