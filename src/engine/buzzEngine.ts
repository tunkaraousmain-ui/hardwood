// The "Buzz" feed — purely reactive social-media flavor driven by real triggers (a
// standout game, an award, a milestone). Nothing here drives the simulation; it's the
// internet reacting to what already happened, same spirit as the interview system.

import { nanoid } from 'nanoid';
import type { RngFn } from './rng';
import { pick, randInt } from './rng';
import type { BuzzPost, BuzzTrigger } from './types';

const HANDLES = ['@PrepHoopsWire', '@CourtVision', '@PhenomWatch', '@BucketReport', '@HoopsInsider', '@NextUpHoops', '@SidelineIntel', '@GymRatReport', '@RecruitingCentral', '@LeagueBuzz'];
const PLATFORMS = ['Hoop Twitter', 'Ball Talk', 'Courtside Intel', 'Recruiting Wire'];
const AVATARS = ['🏀', '📸', '🎙️', '📰', '🔥', '👀'];

function randomHandle(rng: RngFn): { platform: string; handle: string; avatar: string } {
  return { platform: pick(rng, PLATFORMS), handle: pick(rng, HANDLES), avatar: pick(rng, AVATARS) };
}

function engagement(rng: RngFn, heat: number): { likes: number; reposts: number } {
  const likes = Math.round(randInt(rng, 20, 200) * heat);
  const reposts = Math.round(likes * (0.08 + randInt(rng, 0, 10) / 100));
  return { likes, reposts };
}

export type BuzzContext =
  | { trigger: 'breakoutGame'; playerName: string; points: number; rebounds: number; assists: number; won: boolean }
  | { trigger: 'badGame'; playerName: string; points: number }
  | { trigger: 'award'; playerName: string; awardLabel: string }
  | { trigger: 'milestone'; playerName: string; milestoneKind: 'draft' | 'firstStart' | 'championship'; teamName: string }
  | { trigger: 'statLine'; playerName: string; points: number; rebounds: number; assists: number; kind: 'double-double' | 'triple-double' };

const BREAKOUT_TEMPLATES = [
  (p: string, pts: number, reb: number, ast: number) => `🔥 ${p} just dropped ${pts} PTS (${reb} REB, ${ast} AST). Somebody get the highlights up NOW.`,
  (p: string, pts: number, reb: number, ast: number) => `Everybody's talking about ${p}'s game tonight. ${pts}-${reb}-${ast}. That's not normal.`,
  (p: string, pts: number) => `${p} was UNGUARDABLE tonight. ${pts} points and the other team had no answer.`,
  (p: string) => `Is ${p} the best player nobody's talking about yet? After tonight, people are starting to notice.`,
];

const BAD_GAME_TEMPLATES = [
  (p: string, pts: number) => `Rough night for ${p} — ${pts} pts on a tough shooting night. Everybody has one of these.`,
  (p: string) => `${p} struggled tonight. One game. Not worried about it long-term.`,
  (p: string) => `Off night for ${p}. Curious to see the response next time out.`,
];

const AWARD_TEMPLATES = [
  (p: string, a: string) => `🏆 ${p} named ${a}. Fully deserved after the season they put together.`,
  (p: string, a: string) => `${a} goes to ${p}. Book it.`,
];

const STATLINE_TEMPLATES: Record<'double-double' | 'triple-double', ((p: string, pts: number, reb: number, ast: number) => string)[]> = {
  'double-double': [
    (p, pts, reb) => `${p} with a double-double tonight — ${pts} PTS, ${reb} REB. Building a real case.`,
    (p, pts, reb, ast) => `Quietly effective: ${p} finishes with ${pts} and ${reb > 9 ? reb + ' boards' : ast + ' assists'}. Winning basketball.`,
  ],
  'triple-double': [
    (p, pts, reb, ast) => `TRIPLE-DOUBLE ALERT: ${p} finishes with ${pts} PTS, ${reb} REB, ${ast} AST. That's special.`,
    (p, pts, reb, ast) => `${p} just posted a triple-double (${pts}/${reb}/${ast}). Full-stat-sheet performance.`,
  ],
};

const MILESTONE_TEMPLATES: Record<'draft' | 'firstStart' | 'championship', ((p: string, team: string) => string)[]> = {
  draft: [
    (p, team) => `${p} hears their name called on Draft Night, headed to ${team}. A journey worth watching.`,
    (p, team) => `Draft Night: ${team} get their guy in ${p}. Big night for the whole family.`,
  ],
  firstStart: [
    (p) => `${p} gets the first start of their career tonight. Big moment — the kind you remember.`,
    (p) => `First start for ${p}. Every career has a night one. This is it.`,
  ],
  championship: [
    (p, team) => `${p} and ${team} are CHAMPIONS. 🏆 What a run.`,
    (p, team) => `Title secured. ${team} — led by ${p} — are champions tonight.`,
  ],
};

/** Builds one flavor post from a real trigger — call right after the event that earned it (a standout game, an award, a milestone). */
export function generateBuzzPost(rng: RngFn, year: number, ctx: BuzzContext): BuzzPost {
  const { platform, handle, avatar } = randomHandle(rng);
  let text: string;
  let heat = 1;

  switch (ctx.trigger) {
    case 'breakoutGame':
      text = pick(rng, BREAKOUT_TEMPLATES)(ctx.playerName, ctx.points, ctx.rebounds, ctx.assists);
      heat = 1.6;
      break;
    case 'badGame':
      text = pick(rng, BAD_GAME_TEMPLATES)(ctx.playerName, ctx.points);
      heat = 0.7;
      break;
    case 'award':
      text = pick(rng, AWARD_TEMPLATES)(ctx.playerName, ctx.awardLabel);
      heat = 2.2;
      break;
    case 'milestone':
      text = pick(rng, MILESTONE_TEMPLATES[ctx.milestoneKind])(ctx.playerName, ctx.teamName);
      heat = 2.5;
      break;
    case 'statLine':
      text = pick(rng, STATLINE_TEMPLATES[ctx.kind])(ctx.playerName, ctx.points, ctx.rebounds, ctx.assists);
      heat = ctx.kind === 'triple-double' ? 2 : 1.3;
      break;
  }

  const { likes, reposts } = engagement(rng, heat);
  return { id: nanoid(8), platform, handle, avatar, text, likes, reposts, year, trigger: ctx.trigger as BuzzTrigger };
}

/** Detects a double-double / triple-double from a box line — used to trigger a statLine buzz post independent of the overall performance grade. */
export function detectStatLineMilestone(box: { points: number; rebounds: number; assists: number; steals: number; blocks: number }): 'double-double' | 'triple-double' | null {
  const categories = [box.points, box.rebounds, box.assists, box.steals, box.blocks].filter((v) => v >= 10).length;
  if (categories >= 3) return 'triple-double';
  if (categories >= 2) return 'double-double';
  return null;
}

const MAX_BUZZ_FEED = 40;

/** Pushes a post onto the feed, keeping it capped to the most recent posts (newest first). */
export function pushBuzz(feed: BuzzPost[], post: BuzzPost): BuzzPost[] {
  const next = [post, ...feed];
  return next.slice(0, MAX_BUZZ_FEED);
}
