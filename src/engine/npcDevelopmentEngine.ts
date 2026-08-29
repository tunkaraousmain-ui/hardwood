// Runs once per year (offseason) to keep the whole persistent world alive: NPCs
// age, develop, graduate, retire, and get replaced — so a rival faced as a
// freshman is played against a roster that's genuinely different (and genuinely
// aged a year) by the time you meet again senior year.

import type { RngFn } from './rng';
import { chance, clamp, randInt } from './rng';
import type { Athlete, PlayerCharacter, Team, WorldState } from './types';
import { HS_LEVELS, COLLEGE_LEVELS, emptySeasonStats } from './types';
import { generateNpc } from './athleteGen';
import { annualDevelopmentBudget, computeOverall } from './attributes';
import { computeDraftStock } from './rankingsEngine';

function developNpcSkills(rng: RngFn, npc: Athlete): void {
  const budget = annualDevelopmentBudget(npc.age, npc.attributes.workEthic);
  const keys = Object.keys(npc.skills) as (keyof typeof npc.skills)[];
  for (const key of keys) {
    if (!chance(rng, 0.7)) continue;
    const gain = randInt(rng, 0, Math.max(1, Math.round(budget / 3)));
    npc.skills[key] = clamp(npc.skills[key] + gain, 0, npc.attributes.potential);
  }
  if (npc.age >= 30) {
    // Gentle age decline for veterans, same principle as a real aging curve.
    for (const key of keys) {
      if (chance(rng, 0.3)) npc.skills[key] = clamp(npc.skills[key] - randInt(rng, 1, 2), 5, 99);
    }
  }
}

function refreshTeamStrength(world: WorldState, team: Team): void {
  const roster = team.roster.map((id) => world.npcs[id]).filter((a): a is Athlete => !!a);
  if (roster.length === 0) return;
  team.strength = clamp(Math.round(roster.reduce((sum, a) => sum + computeOverall(a.skills, a.position), 0) / roster.length), 20, 99);
}

function graduateHsClass(rng: RngFn, world: WorldState, player: PlayerCharacter, team: Team): void {
  const rosterIds = team.roster.filter((id) => id !== player.id);
  const keep: string[] = [];
  const graduating: Athlete[] = [];
  for (const id of rosterIds) {
    const npc = world.npcs[id];
    if (!npc) continue;
    if (npc.level === 'hs_senior') { graduating.push(npc); continue; }
    const idx = HS_LEVELS.indexOf(npc.level);
    if (idx >= 0 && idx < HS_LEVELS.length - 1) npc.level = HS_LEVELS[idx + 1];
    keep.push(id);
  }
  // A graduate who's an active rival gets carried into a fitting college roster so the
  // storyline continues; everyone else moves on off-screen (see GAME_DESIGN.md scoping note).
  const isRival = (id: string) => player.rivals.some((r) => r.npcId === id);
  for (const grad of graduating) {
    if (isRival(grad.id)) {
      const stock = computeDraftStock(grad);
      const target = stock.score >= 65 ? world.colleges.filter((c) => c.tier === 'blueblood' || c.tier === 'power') : world.colleges.filter((c) => c.tier === 'midMajor' || c.tier === 'juco');
      const pool = target.length > 0 ? target : world.colleges;
      const college = pool[randInt(rng, 0, pool.length - 1)];
      grad.level = 'college_fr';
      grad.age += 1;
      grad.teamId = college.id;
      college.roster.push(grad.id);
    }
  }
  const freshmenNeeded = 12 - keep.length;
  for (let i = 0; i < freshmenNeeded; i++) {
    const age = 14;
    const fresh = generateNpc(rng, { age, birthYear: world.year - age, level: 'hs_freshman', tier: 'mid' });
    fresh.teamId = team.id;
    world.npcs[fresh.id] = fresh;
    keep.push(fresh.id);
  }
  team.roster = keep;
}

function graduateCollegeClass(rng: RngFn, world: WorldState, team: Team): void {
  const keep: string[] = [];
  for (const id of team.roster) {
    const npc = world.npcs[id];
    if (!npc) continue;
    if (npc.level === 'college_sr') continue; // left via the draft (or went undrafted and fades out)
    const idx = COLLEGE_LEVELS.indexOf(npc.level);
    if (idx >= 0 && idx < COLLEGE_LEVELS.length - 1) npc.level = COLLEGE_LEVELS[idx + 1];
    keep.push(id);
  }
  const recruitsNeeded = 11 - keep.length;
  for (let i = 0; i < recruitsNeeded; i++) {
    const age = 18;
    const tier = team.tier === 'blueblood' ? 'elite' : team.tier === 'power' ? 'high' : team.tier === 'midMajor' ? 'mid' : 'low';
    const recruit = generateNpc(rng, { age, birthYear: world.year - age, level: 'college_fr', tier: tier as 'elite' | 'high' | 'mid' | 'low' });
    recruit.teamId = team.id;
    world.npcs[recruit.id] = recruit;
    keep.push(recruit.id);
  }
  team.roster = keep;
}

function ageProRoster(rng: RngFn, world: WorldState, team: Team, player: PlayerCharacter): void {
  const keep: string[] = [];
  for (const id of team.roster) {
    if (id === player.id) { keep.push(id); continue; } // the player ages/retires through their own explicit actions, not this generic NPC pass
    const npc = world.npcs[id];
    if (!npc) continue;
    npc.age += 1;
    npc.yearsPro += 1;
    const retireChance = npc.age >= 36 ? 0.4 : npc.age >= 33 ? 0.15 : npc.age >= 30 ? 0.04 : 0;
    if (chance(rng, retireChance)) { npc.retired = true; continue; }
    keep.push(id);
  }
  while (keep.length < 13) {
    const age = randInt(rng, 19, 24);
    const rookie = generateNpc(rng, { age, birthYear: world.year - age, level: 'pro', tier: team.tier === 'proElite' ? 'high' : team.tier === 'proMid' ? 'mid' : 'low' });
    rookie.teamId = team.id;
    world.npcs[rookie.id] = rookie;
    keep.push(rookie.id);
  }
  team.roster = keep;
}

function ageIntlRoster(rng: RngFn, world: WorldState, team: Team, player: PlayerCharacter): void {
  const keep: string[] = [];
  for (const id of team.roster) {
    if (id === player.id) continue;
    const npc = world.npcs[id];
    if (!npc) continue;
    npc.age += 1;
    if (npc.level === 'intl_academy' && npc.age >= 19) npc.level = 'intl_pro';
    const retireChance = npc.level === 'intl_pro' && npc.age >= 34 ? 0.25 : 0;
    if (chance(rng, retireChance)) { npc.retired = true; continue; }
    keep.push(id);
  }
  team.roster = keep;
}

/** The single yearly-tick entry point — call once per season transition (offseason). Advances the whole persistent world by one year. */
export function advanceWorldYear(rng: RngFn, world: WorldState, player: PlayerCharacter): void {
  for (const npc of Object.values(world.npcs)) {
    if (npc.retired) continue;
    developNpcSkills(rng, npc);
  }

  for (const team of world.hsTeams) {
    if (team.id === player.teamId) continue; // the player's own HS class advances via the season/level engine instead
    graduateHsClass(rng, world, player, team);
  }
  for (const team of world.colleges) {
    if (team.id === player.teamId) continue;
    graduateCollegeClass(rng, world, team);
  }
  for (const team of world.proLeague) {
    ageProRoster(rng, world, team, player);
  }
  for (const team of world.intlClubs) {
    ageIntlRoster(rng, world, team, player);
  }

  for (const team of [...world.hsTeams, ...world.colleges, ...world.proLeague, ...world.intlClubs]) {
    refreshTeamStrength(world, team);
    team.roster = team.roster.filter((id) => id === player.id || (world.npcs[id] && !world.npcs[id].retired));
    for (const id of team.roster) {
      const npc = world.npcs[id];
      if (npc) npc.seasonStats = emptySeasonStats();
    }
  }

  world.year += 1;
}
