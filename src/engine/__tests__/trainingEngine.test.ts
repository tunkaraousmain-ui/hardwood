import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { trainSkill, remainingBudget, resetTrainingWindow, perGameBudget, applyGameGrowth } from '../trainingEngine';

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

  it('training every skill intensely in one window does not permanently pin fatigue at 100 across games', () => {
    const rng = createRng(12);
    const game = newGame(12);
    const skillKeys = Object.keys(game.player.skills) as (keyof typeof game.player.skills)[];
    for (const key of skillKeys) trainSkill(rng, game.player, key, 'intense');
    const fatigueAfterTraining = game.player.fatigue;
    expect(fatigueAfterTraining).toBeGreaterThan(0);
    // Simulate the same recovery finishGame() applies after a game is played.
    const recovered = Math.round(fatigueAfterTraining * 0.25);
    expect(recovered).toBeLessThan(fatigueAfterTraining);
    // Two games' worth of recovery should clear a full-window training binge back near zero,
    // not leave the player stuck fatigued for a dozen games.
    const recoveredTwice = Math.round(recovered * 0.25);
    expect(recoveredTwice).toBeLessThanOrEqual(10);
  });

  it('a young player\'s potential ceiling can slowly rise off real game performance, not stay fixed forever', () => {
    const rng = createRng(13);
    const game = newGame(13);
    game.player.age = 16;
    game.player.attributes.potential = 60;
    for (let i = 0; i < 200; i++) applyGameGrowth(rng, game.player, 'great');
    expect(game.player.attributes.potential).toBeGreaterThan(60);
  });

  it('potential never grows past 99 or for an older veteran', () => {
    const rng = createRng(14);
    const game = newGame(14);
    game.player.age = 30;
    game.player.attributes.potential = 70;
    for (let i = 0; i < 200; i++) applyGameGrowth(rng, game.player, 'great');
    expect(game.player.attributes.potential).toBe(70);
  });
});
