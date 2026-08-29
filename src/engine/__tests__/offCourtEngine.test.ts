import { describe, it, expect } from 'vitest';
import { maybeTriggerOffCourtEvent, resolveOffCourtEvent } from '../offCourtEngine';
import type { RngFn } from '../rng';
import type { Agent, PlayerCharacter } from '../types';

function fixedRng(value: number): RngFn {
  return () => value;
}

function makeAgent(): Agent {
  return { id: 'a1', name: 'Agent Smith', reputation: 80, negotiationSkill: 80, feePercent: 8 };
}

function basePlayer(overrides: Partial<PlayerCharacter>): PlayerCharacter {
  return {
    firstName: 'A', money: 10000, fame: 10, wealthTier: 'middleClass', agent: null,
    contract: null, endorsements: [], teammates: [], coachTrust: 50, history: [],
    attributes: { athleticism: 50, coordination: 50, workEthic: 50, confidence: 50, basketballIq: 50, potential: 90 },
    ...overrides,
  } as PlayerCharacter;
}

describe('off-court life events', () => {
  it('never fires when none of the trigger conditions are met', () => {
    const player = basePlayer({});
    expect(maybeTriggerOffCourtEvent(fixedRng(0.01), player)).toBeNull();
  });

  it('agent pressure only fires with a hired agent, gated behind its own probability slice', () => {
    const withAgent = basePlayer({ agent: makeAgent() });
    expect(maybeTriggerOffCourtEvent(fixedRng(0.05), withAgent)?.type).toBe('agentPressure');
    expect(maybeTriggerOffCourtEvent(fixedRng(0.99), withAgent)).toBeNull();
    const noAgent = basePlayer({});
    expect(maybeTriggerOffCourtEvent(fixedRng(0.05), noAgent)?.type).not.toBe('agentPressure');
  });

  it('a family ask only fires for a poor/working-class player with real money saved', () => {
    const poorWithMoney = basePlayer({ wealthTier: 'poor', money: 10000 });
    expect(maybeTriggerOffCourtEvent(fixedRng(0.05), poorWithMoney)?.type).toBe('familyAsk');
    const wealthy = basePlayer({ wealthTier: 'wealthy', money: 10000 });
    expect(maybeTriggerOffCourtEvent(fixedRng(0.05), wealthy)?.type).not.toBe('familyAsk');
  });

  it('media backlash and brand interest only fire once fame is real', () => {
    const famous = basePlayer({ fame: 60 });
    expect(maybeTriggerOffCourtEvent(fixedRng(0.05), famous)?.type).toBe('mediaBacklash');
    expect(maybeTriggerOffCourtEvent(fixedRng(0.2), famous)?.type).toBe('brandInterest');
    const unknown = basePlayer({ fame: 10 });
    expect(maybeTriggerOffCourtEvent(fixedRng(0.05), unknown)).toBeNull();
  });

  it('resolving agent pressure moves real money and coach trust in opposite directions depending on the choice', () => {
    const pushed = basePlayer({ contract: { teamId: 't', teamName: 'T', yearsTotal: 1, yearsRemaining: 1, annualSalary: 1_000_000, signedAge: 25, signedYear: 2026 }, coachTrust: 50 });
    const prompt = maybeTriggerOffCourtEvent(fixedRng(0.05), { ...pushed, agent: makeAgent() })!;
    resolveOffCourtEvent(pushed, prompt, 'push', 2026);
    expect(pushed.contract!.annualSalary).toBeGreaterThan(1_000_000);
    expect(pushed.coachTrust).toBeLessThan(50);

    const patient = basePlayer({ coachTrust: 50 });
    resolveOffCourtEvent(patient, prompt, 'patient', 2026);
    expect(patient.coachTrust).toBeGreaterThan(50);
  });

  it('resolving a family ask actually spends money when you help, and keeps it when you set a boundary', () => {
    const helper = basePlayer({ money: 10000 });
    const prompt = maybeTriggerOffCourtEvent(fixedRng(0.05), { ...helper, wealthTier: 'poor' })!;
    resolveOffCourtEvent(helper, { ...prompt, type: 'familyAsk' }, 'help', 2026);
    expect(helper.money).toBeLessThan(10000);

    const boundary = basePlayer({ money: 10000 });
    resolveOffCourtEvent(boundary, { ...prompt, type: 'familyAsk' }, 'boundary', 2026);
    expect(boundary.money).toBe(10000);
  });

  it('signing a brand deal actually adds a real endorsement', () => {
    const player = basePlayer({ fame: 60, endorsements: [] });
    resolveOffCourtEvent(player, { type: 'brandInterest', headline: '', body: '', choices: [] }, 'signIt', 2026);
    expect(player.endorsements.length).toBe(1);
    expect(player.endorsements[0].annualValue).toBeGreaterThan(0);
  });
});
