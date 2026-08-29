import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { applyRoleProgression } from '../roleEngine';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'Role', lastName: 'Tester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
}

describe('role progression', () => {
  it('making a team never auto-starts the player — role starts on the bench', () => {
    const game = newGame(20);
    expect(game.player.role).toBe('bench');
  });

  it('consistently great performances earn a bench player a starting role over time', () => {
    const game = newGame(21);
    for (let i = 0; i < 10 && game.player.role !== 'starter'; i++) {
      applyRoleProgression(game.player, 'great', 2026);
    }
    expect(game.player.role).toBe('starter');
  });

  it('a starter who plays poorly repeatedly loses their role', () => {
    const game = newGame(22);
    game.player.role = 'starter';
    game.player.form = 0;
    for (let i = 0; i < 10 && game.player.role === 'starter'; i++) {
      applyRoleProgression(game.player, 'poor', 2026);
    }
    expect(game.player.role).not.toBe('starter');
  });
});
