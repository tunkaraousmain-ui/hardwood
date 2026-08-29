import type { RngFn } from './rng';
import { chance, randInt } from './rng';
import type { PlayerCharacter, Team } from './types';
import { athleteOverall } from './attributes';
import { computePpg } from './seasonEngine';
import { addHistory } from './historyEngine';
import { agentDealMultiplier, agentFeeMultiplier } from './agentEngine';

const MARKET_MULTIPLIER: Record<string, number> = { proElite: 1.35, proMid: 1.0, proSmall: 0.72 };

/** Uncapped at the top — a real formula off overall + team market + recent performance, not a flat number. An elite player in a big market chasing a hot season can command a real supermax; a fringe roster player earns near the league floor. A hired agent gets you a real bump here (see agentEngine.ts), at the cost of their fee. */
export function computeAnnualSalary(player: PlayerCharacter, team: Team): number {
  const overall = athleteOverall(player);
  const overallCurve = Math.pow(Math.max(overall, 1) / 99, 3.1);
  const base = 480_000 + overallCurve * 46_000_000;
  const market = MARKET_MULTIPLIER[team.tier ?? 'proMid'] ?? 1;
  const recentPpg = computePpg(player.careerStats);
  const performanceMultiplier = recentPpg >= 22 ? 1.3 : recentPpg >= 14 ? 1.1 : recentPpg >= 6 ? 1.0 : 0.85;
  const negotiated = base * market * performanceMultiplier * agentDealMultiplier(player) * agentFeeMultiplier(player);
  return Math.round(negotiated / 10000) * 10000;
}

export function signContract(rng: RngFn, world: { year: number }, player: PlayerCharacter, team: Team): void {
  const annualSalary = computeAnnualSalary(player, team);
  const yearsTotal = randInt(rng, 1, 5);
  player.contract = { teamId: team.id, teamName: team.name, yearsTotal, yearsRemaining: yearsTotal, annualSalary, signedAge: player.age, signedYear: world.year };
  const agentNote = player.agent ? ` (negotiated by ${player.agent.name})` : '';
  addHistory(player, world.year, `${player.firstName} signed a ${yearsTotal}-year, $${(annualSalary * yearsTotal).toLocaleString()} deal with the ${team.name}${agentNote}.`, true);
}

/** Called each pro offseason — ticks the contract down, or negotiates a fresh one (same formula, reflecting whatever the player's actual season looked like) once it expires. */
export function advanceContractYear(rng: RngFn, world: { year: number }, player: PlayerCharacter, team: Team): void {
  if (!player.contract) { signContract(rng, world, player, team); return; }
  player.contract.yearsRemaining -= 1;
  if (player.contract.yearsRemaining <= 0) signContract(rng, world, player, team);
}

const SPONSORS = ['Apex Athletic', 'Nova Sports Drink', 'Skyline Footwear', 'Ignite Energy', 'Cascade Streaming', 'Vertex Trading Cards'];

/** A second, fame-driven income stream, separate from the contract — bigger for famous, likable, highlight-reel players. */
export function maybeSignEndorsement(rng: RngFn, world: { year: number }, player: PlayerCharacter): void {
  if (player.fame < 20) return;
  if (player.endorsements.length >= 4) return;
  if (!chance(rng, Math.min(0.5, player.fame / 150))) return;
  const sponsor = SPONSORS[randInt(rng, 0, SPONSORS.length - 1)];
  if (player.endorsements.some((e) => e.sponsor === sponsor)) return;
  const annualValue = Math.round((Math.pow(player.fame / 99, 1.6) * 8_000_000 * agentDealMultiplier(player) * agentFeeMultiplier(player)) / 5000) * 5000;
  player.endorsements.push({ sponsor, annualValue, signedYear: world.year });
  addHistory(player, world.year, `${player.firstName} signed an endorsement deal with ${sponsor}.`, false);
}

export function totalAnnualIncome(player: PlayerCharacter): number {
  const salary = player.contract?.annualSalary ?? 0;
  const endorsements = player.endorsements.reduce((sum, e) => sum + e.annualValue, 0);
  const nil = player.nilDeals.reduce((sum, d) => sum + d.annualValue, 0);
  return salary + endorsements + nil;
}
