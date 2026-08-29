import { useGameStore } from '../../state/store';
import { Card, SectionTitle } from '../components/Card';
import { PlayerHeader } from '../components/PlayerHeader';

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

export function BuzzScreen() {
  const game = useGameStore((s) => s.game)!;
  useGameStore((s) => s.version);
  const feed = game.player.buzzFeed;

  return (
    <div className="px-4 py-4 flex flex-col gap-4 pb-24">
      <PlayerHeader />
      <Card>
        <SectionTitle icon="📱">Buzz</SectionTitle>
        {feed.length === 0 ? (
          <p className="text-xs text-[var(--ink-faint)] py-4 text-center">
            Nothing yet — go have a big game, win an award, or hit a milestone and people will start talking.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {feed.map((post) => (
              <div key={post.id} className="rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] p-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-8 h-8 rounded-full bg-[var(--bg-base)] border border-[var(--border-soft)] flex items-center justify-center text-base shrink-0">
                    {post.avatar}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{post.handle}</div>
                    <div className="text-[9px] text-[var(--ink-faint)]">{post.platform} · {post.year}</div>
                  </div>
                </div>
                <p className="text-xs text-[var(--ink)] mb-2 leading-snug">{post.text}</p>
                <div className="flex items-center gap-4 text-[10px] text-[var(--ink-faint)]">
                  <span>❤️ {formatCount(post.likes)}</span>
                  <span>🔁 {formatCount(post.reposts)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
