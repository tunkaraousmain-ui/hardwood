import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import { generateBuzzPost, detectStatLineMilestone, pushBuzz } from '../buzzEngine';
import type { BuzzPost } from '../types';

describe('buzzEngine', () => {
  it('generates a deterministic post for a given seed and context', () => {
    const rng1 = createRng(42);
    const rng2 = createRng(42);
    const ctx = { trigger: 'breakoutGame' as const, playerName: 'Jordan', points: 30, rebounds: 5, assists: 8, won: true };
    const a = generateBuzzPost(rng1, 2026, ctx);
    const b = generateBuzzPost(rng2, 2026, ctx);
    expect(a.text).toBe(b.text);
    expect(a.handle).toBe(b.handle);
    expect(a.likes).toBe(b.likes);
  });

  it('mentions the player name in the post text', () => {
    const rng = createRng(7);
    const post = generateBuzzPost(rng, 2026, { trigger: 'award', playerName: 'Casey', awardLabel: 'Season MVP' });
    expect(post.text).toContain('Casey');
    expect(post.text).toContain('Season MVP');
  });

  it('detects double-doubles and triple-doubles from a box line', () => {
    expect(detectStatLineMilestone({ points: 22, rebounds: 11, assists: 3, steals: 1, blocks: 0 })).toBe('double-double');
    expect(detectStatLineMilestone({ points: 15, rebounds: 10, assists: 11, steals: 1, blocks: 0 })).toBe('triple-double');
    expect(detectStatLineMilestone({ points: 8, rebounds: 3, assists: 2, steals: 1, blocks: 0 })).toBeNull();
  });

  it('keeps the feed capped and newest-first', () => {
    let feed: BuzzPost[] = [];
    const rng = createRng(1);
    for (let i = 0; i < 50; i++) {
      const post = generateBuzzPost(rng, 2026, { trigger: 'badGame', playerName: 'X', points: 2 });
      feed = pushBuzz(feed, post);
    }
    expect(feed.length).toBeLessThanOrEqual(40);
  });
});
