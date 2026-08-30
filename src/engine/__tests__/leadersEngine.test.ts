import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { attemptTryout } from '../tryoutEngine';
import { startSeason } from '../seasonEngine';
import { computeLeagueLeaders, LEADER_CATEGORIES } from '../leadersEngine';

function makeTeamedGame(seed: number) {
  const rng = createRng(seed);
  const game = createNewCareer(rng, {
    firstName: 'Lead', lastName: 'Erboard', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
  let made = false;
  for (let i = 0; i < 80 && !made; i++) made = attemptTryout(rng, game.player, game.world)?.made ?? false;
  if (!made) throw new Error('setup failed to make the team');
  game.season = startSeason(rng, game.world, game.player, null);
  return { game, rng };
}

describe('league leaders', () => {
  it('every category returns a real, sorted-descending board that includes the player', () => {
    const { game, rng } = makeTeamedGame(300);
    game.player.seasonStats = { ...game.player.seasonStats, gamesPlayed: 10, points: 180, rebounds: 30, assists: 60, steals: 15, blocks: 2, turnovers: 20, wins: 7, losses: 3, fieldGoalsMade: 70, fieldGoalsAttempted: 140, threesMade: 10, threesAttempted: 30 };

    for (const category of LEADER_CATEGORIES) {
      const board = computeLeagueLeaders(rng, game.world, game.player, category);
      expect(board.poolSize).toBeGreaterThan(0);
      expect(board.playerRank).toBeGreaterThanOrEqual(0);
      for (let i = 1; i < board.leaders.length; i++) {
        expect(board.leaders[i - 1].value).toBeGreaterThanOrEqual(board.leaders[i].value);
      }
    }
  });

  it('a real league-leading scoring season actually tops the points board', () => {
    const { game, rng } = makeTeamedGame(301);
    // Unambiguously elite: 35 PPG is far beyond even a #1-usage synthetic NPC's ceiling (34 clamp).
    game.player.seasonStats = { ...game.player.seasonStats, gamesPlayed: 20, points: 700, rebounds: 60, assists: 40, steals: 10, blocks: 2, turnovers: 30, wins: 15, losses: 5, fieldGoalsMade: 250, fieldGoalsAttempted: 480, threesMade: 40, threesAttempted: 100 };

    const board = computeLeagueLeaders(rng, game.world, game.player, 'ppg');
    expect(board.playerRank).toBe(0);
    expect(board.leaders[0].isPlayer).toBe(true);
  });

  it('a player not on a team gets an empty board instead of crashing', () => {
    const { game } = makeTeamedGame(302);
    game.player.teamId = null;
    const board = computeLeagueLeaders(createRng(1), game.world, game.player, 'ppg');
    expect(board.poolSize).toBe(0);
    expect(board.leaders).toEqual([]);
  });
});
