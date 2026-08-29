// Off-court life events — a real choice (same "not flavor text" principle as
// interviewEngine.ts) triggered by real state (having an agent, family wealth
// tier, a hot streak, a media relationship), with consequences that land on
// money, fame, coach trust, or teammate chemistry, not just a log line.

import type { RngFn } from './rng';
import { clamp, pick } from './rng';
import type { PlayerCharacter } from './types';
import { addHistory } from './historyEngine';

export type OffCourtEventType = 'agentPressure' | 'familyAsk' | 'mediaBacklash' | 'brandInterest';

export interface OffCourtChoice {
  id: string;
  label: string;
  preview: string;
}

export interface OffCourtEventPrompt {
  type: OffCourtEventType;
  headline: string;
  body: string;
  choices: OffCourtChoice[];
}

const AGENT_PRESSURE_BODIES = [
  "Your agent thinks you're underpaid for what you're producing and wants to make noise about it.",
  'Your agent says a rival team has quietly been asking around about you.',
];

const FAMILY_ASK_BODIES = [
  "Family back home is going through it financially and asking if you can help out.",
  'An old friend reaches out — car trouble, and they know you have money now.',
];

const MEDIA_BACKLASH_BODIES = [
  "A columnist wrote that you're not the player everyone thought you'd be.",
  'A hot take is circulating that you only get results in meaningless games.',
];

const BRAND_INTEREST_BODIES = [
  'A real brand wants to put your name on a real deal, not just a one-off post.',
  "A local business owner recognized you and offered to talk partnership.",
];

/** Rolls whether an off-court event fires at all — called at natural checkpoints (offseason transitions), not every game, so it never crowds out the interview/buzz systems. */
export function maybeTriggerOffCourtEvent(rng: RngFn, player: PlayerCharacter): OffCourtEventPrompt | null {
  const roll = rng();
  let cursor = 0;

  if (player.agent) {
    cursor += 0.18;
    if (roll < cursor) {
      return {
        type: 'agentPressure',
        headline: '🤝 Your Agent Calls',
        body: pick(rng, AGENT_PRESSURE_BODIES),
        choices: [
          { id: 'push', label: 'Let them push for more', preview: 'Could land more money — but it puts real strain on the coach relationship if it backfires.' },
          { id: 'patient', label: 'Stay patient', preview: 'Let your play do the talking. Slower, safer.' },
        ],
      };
    }
  }

  if (player.wealthTier === 'poor' || player.wealthTier === 'workingClass') {
    cursor += 0.15;
    if (roll < cursor && player.money > 5000) {
      return {
        type: 'familyAsk',
        headline: '📞 A Call From Home',
        body: pick(rng, FAMILY_ASK_BODIES),
        choices: [
          { id: 'help', label: 'Take care of them', preview: 'Costs real money, but it means something.' },
          { id: 'boundary', label: 'Set a boundary', preview: 'Keep the money. Feels a little cold.' },
        ],
      };
    }
  }

  if (player.fame >= 40) {
    cursor += 0.15;
    if (roll < cursor) {
      return {
        type: 'mediaBacklash',
        headline: '📰 A Hot Take Drops',
        body: pick(rng, MEDIA_BACKLASH_BODIES),
        choices: [
          { id: 'clapback', label: 'Clap back publicly', preview: 'Fires up your base, fame up — but it can look thin-skinned.' },
          { id: 'ignore', label: 'Ignore it, keep playing', preview: 'Confidence up. The safe, professional move.' },
        ],
      };
    }

    cursor += 0.15;
    if (roll < cursor) {
      return {
        type: 'brandInterest',
        headline: '💼 A Real Offer',
        body: pick(rng, BRAND_INTEREST_BODIES),
        choices: [
          { id: 'signIt', label: 'Sign it', preview: 'Real money now.' },
          { id: 'passOnIt', label: 'Pass — stay focused on the game', preview: "Your coach and teammates notice you're all business." },
        ],
      };
    }
  }

  return null;
}

/** Applies the real consequence of the choice made. */
export function resolveOffCourtEvent(player: PlayerCharacter, prompt: OffCourtEventPrompt, choiceId: string, year: number): void {
  if (prompt.type === 'agentPressure') {
    if (choiceId === 'push') {
      const bump = Math.round((player.contract?.annualSalary ?? 200_000) * 0.08);
      if (player.contract) player.contract.annualSalary += bump;
      player.coachTrust = clamp(player.coachTrust - 6, 0, 99);
      addHistory(player, year, `${player.firstName}'s agent pushed hard and squeezed out a bigger deal — but it ruffled feathers with the coaching staff.`, false);
    } else {
      player.coachTrust = clamp(player.coachTrust + 3, 0, 99);
      addHistory(player, year, `${player.firstName} stayed patient and let the play speak for itself.`, false);
    }
  } else if (prompt.type === 'familyAsk') {
    if (choiceId === 'help') {
      const amount = Math.max(500, Math.round(player.money * 0.12));
      player.money -= amount;
      player.attributes.confidence = clamp(player.attributes.confidence + 2, 0, 99);
      addHistory(player, year, `${player.firstName} sent money home to help out family.`, false);
    } else {
      player.attributes.confidence = clamp(player.attributes.confidence - 1, 0, 99);
      addHistory(player, year, `${player.firstName} set a boundary and kept the money.`, false);
    }
  } else if (prompt.type === 'mediaBacklash') {
    if (choiceId === 'clapback') {
      player.fame = clamp(player.fame + 3, 0, 99);
      player.attributes.confidence = clamp(player.attributes.confidence - 1, 0, 99);
      addHistory(player, year, `${player.firstName} clapped back at a hot take — the internet took notice.`, false);
    } else {
      player.attributes.confidence = clamp(player.attributes.confidence + 2, 0, 99);
      addHistory(player, year, `${player.firstName} let the noise pass and kept playing.`, false);
    }
  } else if (prompt.type === 'brandInterest') {
    if (choiceId === 'signIt') {
      const annualValue = Math.round((Math.pow(player.fame / 99, 1.6) * 6_000_000) / 5000) * 5000;
      player.endorsements.push({ sponsor: 'A Real Deal', annualValue, signedYear: year });
      addHistory(player, year, `${player.firstName} signed a real brand partnership.`, false);
    } else {
      player.coachTrust = clamp(player.coachTrust + 2, 0, 99);
      for (const teammate of player.teammates) teammate.chemistry = clamp(teammate.chemistry + 1, 0, 99);
      addHistory(player, year, `${player.firstName} passed on a business deal to stay locked in on the team.`, false);
    }
  }
}
