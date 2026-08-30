import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { createNewCareer } from '../characterCreation';
import { onJoinedNewTeam, applyCoachTrust, applyTeammateChemistry, maybeTradePlayer } from '../relationshipEngine';
import type { GameResultData } from '../gameSimEngine';

function makeGame(seed: number) {
  const rng = createRng(seed);
  const game = createNewCareer(rng, {
    firstName: 'T', lastName: 'Ester', gender: 'male', jerseyNumber: 1,
    appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
    pathway: 'usa', positionPreference: 'PG',
  }, 2026);
  return { game, rng };
}

function makeResult(overrides: Partial<GameResultData>): GameResultData {
  return {
    homeScore: 100, awayScore: 90, won: true,
    box: { points: 10, rebounds: 4, assists: 3, steals: 1, blocks: 0, turnovers: 2, fieldGoalsMade: 4, fieldGoalsAttempted: 9, threesMade: 1, threesAttempted: 2, shots: [] },
    performance: 'good', log: [], rating: 6, playerOfTheGame: false,
    ...overrides,
  };
}

describe('coach trust and teammate chemistry', () => {
  it('joining a team resets coach trust to a neutral baseline and assigns real teammates off the roster', () => {
    const { game, rng } = makeGame(1);
    game.player.teamId = game.world.hsTeams[0].id;
    game.world.hsTeams[0].roster.push(game.player.id);
    onJoinedNewTeam(rng, game.world, game.player);
    expect(game.player.coachTrust).toBe(50);
    expect(game.player.coachTrustLog.length).toBe(1);
    expect(game.player.teammates.length).toBeGreaterThan(0);
    for (const t of game.player.teammates) {
      expect(t.npcId).not.toBe(game.player.id);
      expect(t.chemistry).toBe(50);
    }
  });

  it('a great, winning game raises coach trust; a poor loss lowers it', () => {
    const { game, rng } = makeGame(2);
    game.player.teamId = game.world.hsTeams[0].id;
    game.world.hsTeams[0].roster.push(game.player.id);
    onJoinedNewTeam(rng, game.world, game.player);
    const team = game.world.hsTeams[0];

    const before = game.player.coachTrust;
    applyCoachTrust(game.player, team, makeResult({ performance: 'great', won: true }));
    expect(game.player.coachTrust).toBeGreaterThan(before);

    game.player.coachTrust = 50;
    applyCoachTrust(game.player, team, makeResult({ performance: 'poor', won: false }));
    expect(game.player.coachTrust).toBeLessThan(50);
  });

  it('sharing the ball on a win grows teammate chemistry; hero-balling a loss erodes it', () => {
    const { game, rng } = makeGame(3);
    game.player.teamId = game.world.hsTeams[0].id;
    game.world.hsTeams[0].roster.push(game.player.id);
    onJoinedNewTeam(rng, game.world, game.player);
    expect(game.player.teammates.length).toBeGreaterThan(0);

    const startChem = game.player.teammates[0].chemistry;
    applyTeammateChemistry(game.player, makeResult({ won: true, box: { points: 20, rebounds: 4, assists: 8, steals: 1, blocks: 0, turnovers: 1, fieldGoalsMade: 8, fieldGoalsAttempted: 14, threesMade: 2, threesAttempted: 4, shots: [] } }));
    expect(game.player.teammates[0].chemistry).toBeGreaterThan(startChem);

    game.player.teammates[0].chemistry = 50;
    applyTeammateChemistry(game.player, makeResult({ won: false, box: { points: 30, rebounds: 2, assists: 0, steals: 0, blocks: 0, turnovers: 4, fieldGoalsMade: 10, fieldGoalsAttempted: 22, threesMade: 2, threesAttempted: 8, shots: [] } }));
    expect(game.player.teammates[0].chemistry).toBeLessThan(50);
  });

  it('a trusted player is never at trade risk, no matter how many offseasons roll by', () => {
    const { game, rng } = makeGame(4);
    const proTeam = game.world.proLeague[0];
    game.player.level = 'pro';
    game.player.teamId = proTeam.id;
    proTeam.roster.push(game.player.id);
    game.player.coachTrust = 80;
    for (let i = 0; i < 30; i++) {
      const traded = maybeTradePlayer(rng, game.world, game.player);
      expect(traded).toBeNull();
    }
    expect(game.player.teamId).toBe(proTeam.id);
  });

  it('a distrusted, poor-fit player carries real trade risk and actually gets moved to a new roster', () => {
    const { game } = makeGame(5);
    const proTeam = game.world.proLeague[0];
    proTeam.scheme = 'postUp';
    game.player.level = 'pro';
    game.player.teamId = proTeam.id;
    proTeam.roster.push(game.player.id);
    game.player.coachTrust = 5;
    game.player.skills = { shooting: 90, finishing: 5, passing: 90, ballHandling: 90, defense: 90, rebounding: 5, speed: 90, vertical: 90 };

    const fixedRng = () => 0.05; // guarantees the trade-chance roll succeeds and picks the first candidate deterministically
    const newTeam = maybeTradePlayer(fixedRng, game.world, game.player);
    expect(newTeam).not.toBeNull();
    expect(game.player.teamId).toBe(newTeam!.id);
    expect(game.player.teamId).not.toBe(proTeam.id);
    expect(proTeam.roster).not.toContain(game.player.id);
    expect(newTeam!.roster).toContain(game.player.id);
    expect(game.player.coachTrust).toBe(50);
  });
});
