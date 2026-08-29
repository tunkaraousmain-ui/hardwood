import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { generateWorld } from '../worldGen';
import { allTeams } from '../worldQuery';

describe('generateWorld', () => {
  it('produces a real persistent HS conference with named, staffed teams', () => {
    const world = generateWorld(createRng(50), 2026);
    expect(world.hsTeams.length).toBe(8);
    for (const team of world.hsTeams) {
      expect(team.roster.length).toBeGreaterThan(0);
      expect(team.name).toBeTruthy();
      expect(team.coachName).toBeTruthy();
    }
  });

  it('every HS roster spot resolves to a real NPC with skills', () => {
    const world = generateWorld(createRng(51), 2026);
    for (const team of world.hsTeams) {
      for (const id of team.roster) {
        const npc = world.npcs[id];
        expect(npc).toBeDefined();
        expect(npc.skills.shooting).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('college conferences mix tiers (not one conference of only 4 bluebloods)', () => {
    const world = generateWorld(createRng(52), 2026);
    const conferenceIds = new Set(world.colleges.map((c) => c.conferenceId));
    for (const confId of conferenceIds) {
      const teamsInConf = world.colleges.filter((c) => c.conferenceId === confId);
      expect(teamsInConf.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('generates a pro league and international clubs with real rosters', () => {
    const world = generateWorld(createRng(53), 2026);
    expect(world.proLeague.length).toBeGreaterThan(10);
    expect(world.intlClubs.length).toBeGreaterThan(0);
    for (const team of allTeams(world)) {
      expect(team.roster.length).toBeGreaterThan(0);
    }
  });
});
