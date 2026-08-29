import type { RngFn } from './rng';
import { pick } from './rng';

export interface DialogueLine {
  speaker: string;
  role: 'coach' | 'scout';
  quote: string;
}

const TRYOUT_MADE = ["You earned this spot. Now go earn your minutes.", "Welcome to the team — don't get comfortable.", 'Good tryout. Prove it wasn’t a fluke.'];
const TRYOUT_FAILED = ["Not this year. Keep working and come back.", "You've got something, but it's not enough yet.", 'Close, but I need more from you right now.'];
const PERF_GREAT = ['That was special tonight.', "Everybody's going to be talking about that game.", "I've never seen a kid your age play like that."];
const PERF_GOOD = ["Solid game. Keep building on that.", 'I liked what I saw tonight.'];
const PERF_POOR = ["Rough night. Shake it off.", "We need more from you next time out."];
const SCOUT_INTEREST = ["We've had our eye on you for a while now.", 'Your name is coming up in a lot of conversations.', "Keep this up and you'll hear from a lot of programs."];

export function coachTryoutQuote(rng: RngFn, coachName: string, made: boolean): DialogueLine {
  return { speaker: coachName, role: 'coach', quote: pick(rng, made ? TRYOUT_MADE : TRYOUT_FAILED) };
}

export function coachPerformanceQuote(rng: RngFn, coachName: string, performance: 'great' | 'good' | 'ok' | 'poor'): DialogueLine | null {
  if (performance === 'great') return { speaker: coachName, role: 'coach', quote: pick(rng, PERF_GREAT) };
  if (performance === 'good') return { speaker: coachName, role: 'coach', quote: pick(rng, PERF_GOOD) };
  if (performance === 'poor') return { speaker: coachName, role: 'coach', quote: pick(rng, PERF_POOR) };
  return null;
}

export function scoutInterestQuote(rng: RngFn, scoutName: string): DialogueLine {
  return { speaker: scoutName, role: 'scout', quote: pick(rng, SCOUT_INTEREST) };
}
