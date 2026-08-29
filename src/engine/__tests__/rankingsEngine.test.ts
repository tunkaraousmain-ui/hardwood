import { describe, it, expect } from 'vitest';
import { computeRanking } from '../rankingsEngine';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { attemptTryout } from '../tryoutEngine';

function newTalentedPlayer(seed: number) {
  const rng = createRng(seed);
  const game = createNewCareer(rng, {
    firstName: 'R', lastName: 'K', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'C',
  }, 2026);
  let made = false;
  for (let i = 0; i < 80 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
  for (const k of Object.keys(game.player.skills) as (keyof typeof game.player.skills)[]) {
    game.player.skills[k] = 90;
  }
  return game;
}

describe('ranking blends real production, not just talent', () => {
  it('a rookie with zero games played is ranked purely on talent', () => {
    const game = newTalentedPlayer(500);
    const ranking = computeRanking(game.player);
    expect(ranking.score).toBe(90);
  });

  it('a real sample of poor production pulls a talented player\'s score down', () => {
    const game = newTalentedPlayer(501);
    const before = computeRanking(game.player);
    game.player.careerStats = { ...game.player.careerStats, gamesPlayed: 25, points: 82, rebounds: 60, assists: 15, steals: 5, blocks: 5, turnovers: 15, wins: 8, losses: 17 };
    const after = computeRanking(game.player);
    expect(after.score).toBeLessThan(before.score);
  });

  it('a production collapse knocks a would-be national prospect back down in scope', () => {
    const game = newTalentedPlayer(502);
    game.player.level = 'college_jr';
    const before = computeRanking(game.player);
    expect(before.scope).toBe('national');
    game.player.careerStats = { ...game.player.careerStats, gamesPlayed: 25, points: 82, rebounds: 60, assists: 15, steals: 5, blocks: 5, turnovers: 15, wins: 8, losses: 17 };
    const after = computeRanking(game.player);
    expect(after.percentile).toBeLessThan(before.percentile);
    expect(after.scope).not.toBe('national');
  });

  it('strong, real production over a real sample raises an average-talent player\'s standing', () => {
    const rng = createRng(503);
    const game = createNewCareer(rng, {
      firstName: 'M', lastName: 'S', gender: 'male', jerseyNumber: 1,
      appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
      pathway: 'usa', positionPreference: 'PG',
    }, 2026);
    let made = false;
    for (let i = 0; i < 80 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
    for (const k of Object.keys(game.player.skills) as (keyof typeof game.player.skills)[]) {
      game.player.skills[k] = 55;
    }
    const before = computeRanking(game.player);
    game.player.careerStats = { ...game.player.careerStats, gamesPlayed: 30, points: 750, rebounds: 150, assists: 210, steals: 60, blocks: 20, turnovers: 80, wins: 24, losses: 6 };
    const after = computeRanking(game.player);
    expect(after.score).toBeGreaterThan(before.score);
  });
});
