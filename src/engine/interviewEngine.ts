// Postgame/milestone interviews — a real choice (not flavor text) that nudges
// fame and confidence depending on how you answer.

import type { RngFn } from './rng';
import { pick } from './rng';
import type { PlayerCharacter } from './types';
import { clamp } from './rng';
import { addHistory } from './historyEngine';

export type InterviewTrigger = 'breakout' | 'badGame' | 'milestone';

export interface InterviewResponseOption {
  id: 'confident' | 'humble' | 'deflect';
  label: string;
  preview: string;
}

export interface InterviewPrompt {
  trigger: InterviewTrigger;
  reporterQuestion: string;
  context: string;
  options: InterviewResponseOption[];
}

const BREAKOUT_QUESTIONS = ['That was one of the best games anyone has seen from you — walk us through it.', 'Where does that performance rank for you personally?'];
const BAD_GAME_QUESTIONS = ["Tough night out there — what happened?", 'A lot of people expected more tonight. Your response?'];
const MILESTONE_QUESTIONS: Record<string, string[]> = {
  draft: ['How does it feel to hear your name called?'],
  firstStart: ["First start of your career — what was going through your head?"],
  championship: ['You just won it all — what does this mean to you?'],
};

const RESPONSE_OPTIONS: InterviewResponseOption[] = [
  { id: 'confident', label: 'Own it', preview: '"I expect that from myself. This is who I am."' },
  { id: 'humble', label: 'Stay humble', preview: '"It\'s a team game — I just did my job out there."' },
  { id: 'deflect', label: 'Deflect', preview: '"Honestly, just trying to help us win. Not about me."' },
];

/** Should a postgame interview trigger at all — breakout games always draw questions, a bad game only once you're actually a known name. */
export function shouldTriggerPostgameInterview(fame: number, performance: 'great' | 'good' | 'ok' | 'poor'): InterviewTrigger | null {
  if (performance === 'great' && fame >= 12) return 'breakout';
  if (performance === 'poor' && fame >= 35) return 'badGame';
  return null;
}

export function generateInterview(rng: RngFn, trigger: InterviewTrigger, milestoneKind?: keyof typeof MILESTONE_QUESTIONS): InterviewPrompt {
  const question =
    trigger === 'breakout' ? pick(rng, BREAKOUT_QUESTIONS) :
    trigger === 'badGame' ? pick(rng, BAD_GAME_QUESTIONS) :
    pick(rng, MILESTONE_QUESTIONS[milestoneKind ?? 'draft']);
  const context =
    trigger === 'breakout' ? 'Reporters are waiting by your locker after that performance.' :
    trigger === 'badGame' ? 'The media wants to talk about tonight.' :
    'Cameras are on you for this moment.';
  return { trigger, reporterQuestion: question, context, options: RESPONSE_OPTIONS };
}

/** Applies the real consequence of the chosen response — confident plays best when you back it up, humble is the safe universal choice, deflecting protects you a little after a bad game. */
export function resolveInterviewResponse(player: PlayerCharacter, prompt: InterviewPrompt, responseId: InterviewResponseOption['id'], year: number): void {
  let fameDelta = 0;
  let confidenceDelta = 0;
  if (prompt.trigger === 'breakout') {
    if (responseId === 'confident') { fameDelta = 4; confidenceDelta = 3; }
    else if (responseId === 'humble') { fameDelta = 2; confidenceDelta = 1; }
    else { fameDelta = 1; confidenceDelta = 0; }
  } else if (prompt.trigger === 'badGame') {
    if (responseId === 'confident') { fameDelta = 0; confidenceDelta = 2; }
    else if (responseId === 'humble') { fameDelta = 1; confidenceDelta = 1; }
    else { fameDelta = -1; confidenceDelta = -1; }
  } else {
    fameDelta = 3;
    confidenceDelta = 2;
  }
  player.fame = clamp(player.fame + fameDelta, 0, 99);
  player.attributes.confidence = clamp(player.attributes.confidence + confidenceDelta, 0, 99);
  addHistory(player, year, `${player.firstName} spoke to the media after ${prompt.trigger === 'breakout' ? 'a breakout game' : prompt.trigger === 'badGame' ? 'a rough night' : 'the big moment'}.`, false);
}
