// A real, persistent relationship layer — coach trust and teammate chemistry —
// separate from `form` (roleEngine.ts's short-term bench/rotation/starter gate).
// Coach trust is a longer arc: it survives a whole tenure, drives real trade
// risk, and (via schemeEngine.ts) grows faster or slower depending on system
// fit. Teammates react to how you actually play (ball-hogging vs. sharing it),
// not to flavor.

import type { RngFn } from './rng';
import { chance, clamp, pick } from './rng';
import type { PlayerCharacter, Team, WorldState } from './types';
import type { GameResultData } from './gameSimEngine';
import { getTeam, teamRoster, removeFromCurrentTeam } from './worldQuery';
import { athleteOverall } from './attributes';
import { addHistory } from './historyEngine';
import { computeSchemeFit, schemeFitTrustMultiplier } from './schemeEngine';

const NEUTRAL_TRUST = 50;

/** Call whenever the player joins a new team (first team, college commit, draft, international promotion, trade) — a new coach has no read on you yet, and old teammates are gone. */
export function onJoinedNewTeam(rng: RngFn, world: WorldState, player: PlayerCharacter): void {
  const team = getTeam(world, player.teamId);
  player.coachTrust = NEUTRAL_TRUST;
  player.coachTrustLog = team ? [`${team.coachName} doesn't have a real read on you yet.`] : [];

  player.teammates = [];
  if (!team) return;
  const roster = teamRoster(world, player, team)
    .filter((a) => a.id !== player.id)
    .sort((a, b) => athleteOverall(b) - athleteOverall(a));
  if (roster.length === 0) return;
  const count = roster.length >= 3 ? 2 : 1;
  const pool = roster.slice(0, Math.max(count * 2, count));
  const chosen = new Set<string>();
  for (let i = 0; i < count && pool.length > 0; i++) {
    const candidates = pool.filter((a) => !chosen.has(a.id));
    if (candidates.length === 0) break;
    const teammate = pick(rng, candidates);
    chosen.add(teammate.id);
    player.teammates.push({
      npcId: teammate.id,
      name: `${teammate.firstName} ${teammate.lastName}`,
      originText: `${teammate.firstName} ${teammate.lastName} welcomed you into the ${team.name} locker room.`,
      chemistry: NEUTRAL_TRUST,
      log: [],
    });
  }
}

function pushCoachLog(player: PlayerCharacter, text: string): void {
  player.coachTrustLog = [...player.coachTrustLog, text].slice(-8);
}

function pushTeammateLog(player: PlayerCharacter, npcId: string, text: string): void {
  const t = player.teammates.find((tm) => tm.npcId === npcId);
  if (!t) return;
  t.log = [...t.log, text].slice(-6);
}

/** Called after every finished game (alongside applyRoleProgression) — a real, longer-running trust arc that (unlike `form`) never resets on a role change and carries real stakes: sustained distrust raises trade risk (see maybeTradePlayer). */
export function applyCoachTrust(player: PlayerCharacter, team: Team, result: GameResultData): void {
  const perfDelta = result.performance === 'great' ? 3 : result.performance === 'good' ? 1 : result.performance === 'poor' ? -3 : 0;
  const winDelta = result.won ? 1 : -1;
  const fitMultiplier = schemeFitTrustMultiplier(player, team.scheme);
  const totalDelta = Math.round((perfDelta + winDelta) * fitMultiplier);
  player.coachTrust = clamp(player.coachTrust + totalDelta, 0, 99);

  if (totalDelta >= 3) pushCoachLog(player, `${team.coachName} is starting to really believe in you.`);
  else if (totalDelta <= -3) pushCoachLog(player, `${team.coachName} is losing patience.`);
}

/** Teammates react to real box-score behavior — sharing the ball and winning grows chemistry, taking over the offense without producing erodes it. Teammates are always drawn from the player's own current roster (see onJoinedNewTeam), so every entry here was on the floor with you. */
export function applyTeammateChemistry(player: PlayerCharacter, result: GameResultData): void {
  if (player.teammates.length === 0) return;
  const { box, won } = result;
  const isBallHog = box.fieldGoalsAttempted >= 16 && box.assists <= 2;
  const delta = (box.assists >= 5 ? 2 : 0) + (won ? 1 : -1) - (isBallHog ? 3 : 0);
  for (const teammate of player.teammates) {
    teammate.chemistry = clamp(teammate.chemistry + delta, 0, 99);
    if (delta <= -3) pushTeammateLog(player, teammate.npcId, `${teammate.name} noticed you were playing hero ball tonight.`);
    else if (delta >= 3) pushTeammateLog(player, teammate.npcId, `${teammate.name} appreciated getting real touches tonight.`);
  }
}

const TRADE_TRUST_THRESHOLD = 20;
const TRADE_FIT_THRESHOLD = -0.3;
const TRADE_CHANCE = 0.3;

/** Pro-only, checked at the offseason — sustained coach distrust plus a real scheme mismatch carries a real consequence: getting moved. Returns the new team if a trade happened. */
export function maybeTradePlayer(rng: RngFn, world: WorldState, player: PlayerCharacter): Team | null {
  if (player.level !== 'pro' || !player.teamId) return null;
  const team = getTeam(world, player.teamId);
  if (!team) return null;
  const fit = computeSchemeFit(player, team.scheme);
  if (player.coachTrust > TRADE_TRUST_THRESHOLD || fit > TRADE_FIT_THRESHOLD) return null;
  if (!chance(rng, TRADE_CHANCE)) return null;

  const candidates = world.proLeague.filter((t) => t.id !== team.id);
  if (candidates.length === 0) return null;
  const newTeam = pick(rng, candidates);

  removeFromCurrentTeam(world, player.id);
  newTeam.roster.push(player.id);
  player.teamId = newTeam.id;
  player.currentTeamName = newTeam.name;
  if (player.contract) {
    player.contract.teamId = newTeam.id;
    player.contract.teamName = newTeam.name;
  }
  addHistory(player, world.year, `${player.firstName} was traded to the ${newTeam.name} after falling out of favor with the coaching staff.`, true);
  onJoinedNewTeam(rng, world, player);
  return newTeam;
}
