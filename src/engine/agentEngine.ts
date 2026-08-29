import { nanoid } from 'nanoid';
import type { RngFn } from './rng';
import { clamp, pick, randInt } from './rng';
import type { Agent, PlayerCharacter } from './types';
import { randomAthleteName } from './names';
import { addHistory } from './historyEngine';

/** No agent in high school — that's the real rule this is gated on. Available once NIL-eligible in college, and always once pro (including a declared-for-draft college/international player, who realistically would've retained one by then). */
export function canHaveAgent(player: PlayerCharacter): boolean {
  if (player.pathway === 'usa') return player.level.startsWith('college') || player.level === 'pro';
  return player.level === 'intl_pro' || player.level === 'pro';
}

export function generateAgentPool(rng: RngFn, count = 5): Agent[] {
  const agents: Agent[] = [];
  for (let i = 0; i < count; i++) {
    const rep = randInt(rng, 30, 96);
    const { firstName, lastName } = randomAthleteName(rng, pick(rng, ['male', 'female'] as const), null);
    agents.push({
      id: nanoid(8),
      name: `${firstName} ${lastName}`,
      reputation: rep,
      negotiationSkill: clamp(rep + randInt(rng, -15, 15), 10, 99),
      feePercent: rep >= 80 ? randInt(rng, 8, 12) : rep >= 55 ? randInt(rng, 5, 8) : randInt(rng, 3, 5),
    });
  }
  return agents.sort((a, b) => b.reputation - a.reputation);
}

export function hireAgent(player: PlayerCharacter, agent: Agent, year: number): void {
  player.agent = agent;
  addHistory(player, year, `${player.firstName} signed with agent ${agent.name}.`, false);
}

export function fireAgent(player: PlayerCharacter, year: number): void {
  if (!player.agent) return;
  addHistory(player, year, `${player.firstName} parted ways with agent ${player.agent.name}.`, false);
  player.agent = null;
}

/** A better agent gets you a better deal — small, real multiplier off their negotiation skill, at the cost of their fee cut. */
export function agentDealMultiplier(player: PlayerCharacter): number {
  if (!player.agent) return 1;
  return 1 + player.agent.negotiationSkill / 350;
}

export function agentFeeMultiplier(player: PlayerCharacter): number {
  if (!player.agent) return 1;
  return 1 - player.agent.feePercent / 100;
}
