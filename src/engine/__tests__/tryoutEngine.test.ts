import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { attemptTryout, computeTryoutEvaluation } from '../tryoutEngine';

function newGame(seed: number) {
  const rng = createRng(seed);
  return createNewCareer(rng, {
    firstName: 'Test',
    lastName: 'Player',
    gender: 'male',
    jerseyNumber: 7,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa',
    positionPreference: 'PG',
  }, 2026);
}

describe('tryout gate', () => {
  it('never auto-joins a team at character creation — teamId starts null', () => {
    const game = newGame(1);
    expect(game.player.teamId).toBeNull();
    expect(game.player.targetTeamId).not.toBeNull();
  });

  it('chance rises with repeated attempts (experience) for the same player', () => {
    const game = newGame(2);
    const before = computeTryoutEvaluation(game.player, game.world)!;
    game.player.tryoutAttempts = 5;
    const after = computeTryoutEvaluation(game.player, game.world)!;
    expect(after.experience).toBeGreaterThan(before.experience);
    expect(after.chance).toBeGreaterThanOrEqual(before.chance);
  });

  it('a made tryout puts the player on the roster; a failed one does not', () => {
    const rng = createRng(3);
    const game = newGame(3);
    let made = false;
    for (let i = 0; i < 50 && !made; i++) {
      const result = attemptTryout(rng, game.player, game.world)!;
      made = result.made;
      if (!made) expect(game.player.teamId).toBeNull();
    }
    expect(made).toBe(true);
    expect(game.player.teamId).not.toBeNull();
    const team = game.world.hsTeams.find((t) => t.id === game.player.teamId)!;
    expect(team.roster).toContain(game.player.id);
    // Making the team starts on the bench, never an automatic starter.
    expect(game.player.role).toBe('bench');
  });

  it('failure and success are both genuinely possible outcomes across many random seeds', () => {
    let sawFail = false;
    let sawMade = false;
    for (let seed = 100; seed < 140 && !(sawFail && sawMade); seed++) {
      const rng = createRng(seed);
      const game = newGame(seed);
      const result = attemptTryout(rng, game.player, game.world)!;
      if (result.made) sawMade = true; else sawFail = true;
    }
    expect(sawFail).toBe(true);
    expect(sawMade).toBe(true);
  });
});
