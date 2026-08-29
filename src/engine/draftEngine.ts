import type { RngFn } from './rng';
import { chance } from './rng';
import type { Athlete, DraftPickResult, PlayerCharacter, WorldState } from './types';
import { computeDraftStock } from './rankingsEngine';
import { addHistory } from './historyEngine';
import { removeFromCurrentTeam } from './worldQuery';

export function isDraftEligible(player: PlayerCharacter): boolean {
  return player.level === 'hs_senior' || player.level.startsWith('college') || player.level === 'intl_pro';
}

export function declareForDraft(player: PlayerCharacter, year: number): boolean {
  if (!isDraftEligible(player)) return false;
  player.declaredForDraft = true;
  addHistory(player, year, `${player.firstName} officially declared for the draft.`, true);
  return true;
}

/** Builds this year's real entrant pool: every graduating college senior, a chance for underclassmen with strong stock to declare early, a chance for international pros to enter, plus the player if they've declared. */
function collectEntrants(rng: RngFn, world: WorldState, player: PlayerCharacter): { entrant: Athlete; isPlayer: boolean }[] {
  const entrants: { entrant: Athlete; isPlayer: boolean }[] = [];
  for (const npc of Object.values(world.npcs)) {
    if (npc.retired) continue;
    if (npc.level === 'college_sr') { entrants.push({ entrant: npc, isPlayer: false }); continue; }
    if ((npc.level === 'college_jr' || npc.level === 'college_so') && chance(rng, computeDraftStock(npc).score >= 70 ? 0.35 : 0.05)) {
      entrants.push({ entrant: npc, isPlayer: false });
      continue;
    }
    if (npc.level === 'intl_pro' && chance(rng, 0.08)) entrants.push({ entrant: npc, isPlayer: false });
  }
  if (player.declaredForDraft) entrants.push({ entrant: player, isPlayer: true });
  return entrants;
}

export function runDraft(rng: RngFn, world: WorldState, player: PlayerCharacter): DraftPickResult[] {
  const entrants = collectEntrants(rng, world, player)
    .map((e) => ({ ...e, stock: computeDraftStock(e.entrant) }))
    .sort((a, b) => b.stock.score - a.stock.score);

  // Weaker teams pick earlier — same inverse-standings logic every real draft uses.
  const draftOrder = [...world.proLeague].sort((a, b) => a.strength - b.strength);
  const results: DraftPickResult[] = [];

  let pickNumber = 1;
  for (let round = 1 as 1 | 2; round <= 2; round++) {
    for (const team of draftOrder) {
      const next = entrants.shift();
      if (!next) break;
      const athlete = next.entrant;
      removeFromCurrentTeam(world, athlete.id);
      athlete.teamId = team.id;
      athlete.level = 'pro';
      athlete.role = 'bench';
      athlete.yearsPro = 0;
      team.roster.push(athlete.id);
      results.push({ round, pick: pickNumber, teamId: team.id, athleteId: athlete.id, isPlayer: next.isPlayer });
      if (next.isPlayer) {
        player.currentTeamName = team.name;
        player.currentSchoolName = null;
        addHistory(player, world.year, `Draft Night: ${player.firstName} was picked by the ${team.name} — Round ${round}, Pick ${pickNumber}!`, true);
      }
      pickNumber++;
    }
  }

  // Anyone left over went undrafted — still guaranteed a fringe two-way deal somewhere
  // (never a dead end with no path forward; real undrafted players sign all the time).
  // A player's teamId still points at their old HS/college/club team right up until a
  // pick or this signing actually moves them — it's never cleared to null on its own —
  // so "were they actually picked" has to come from the results list, not teamId.
  const wasDrafted = results.some((r) => r.isPlayer);
  if (player.declaredForDraft && !wasDrafted) {
    const undraftedTeam = [...world.proLeague].sort((a, b) => a.strength - b.strength)[0];
    if (undraftedTeam) {
      removeFromCurrentTeam(world, player.id);
      player.teamId = undraftedTeam.id;
      player.currentTeamName = undraftedTeam.name;
      player.currentSchoolName = null;
      undraftedTeam.roster.push(player.id);
      addHistory(player, world.year, `Undrafted, but ${undraftedTeam.name} signed ${player.firstName} to a two-way deal.`, true);
    }
  }

  world.lastDraftYear = world.year;
  world.lastDraftResults = results;
  return results;
}

export function playerDraftResult(world: WorldState, player: PlayerCharacter): DraftPickResult | null {
  return world.lastDraftResults.find((r) => r.athleteId === player.id) ?? null;
}
