import { useGameStore } from '../../state/store';
import { Card, SectionTitle } from '../components/Card';
import { PlayerHeader } from '../components/PlayerHeader';

export function HistoryScreen() {
  const game = useGameStore((s) => s.game)!;
  useGameStore((s) => s.version);
  const entries = [...game.player.history].reverse();

  return (
    <div className="px-4 py-4 flex flex-col gap-4 pb-24">
      <PlayerHeader />
      <Card>
        <SectionTitle icon="📜">Career Timeline</SectionTitle>
        <div className="flex flex-col">
          {entries.length === 0 && <div className="text-xs text-[var(--ink-faint)] text-center py-6">Your story starts now.</div>}
          {entries.map((e, i) => (
            <div key={i} className="flex gap-3 py-2 border-b border-[var(--border-soft)] last:border-0">
              <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${e.major ? 'bg-[var(--accent)]' : 'bg-[var(--ink-faint)]'}`} />
              <div className="flex-1">
                <div className="text-[10px] text-[var(--ink-faint)] tabular-nums">Age {e.age} · {e.year}</div>
                <div className={`text-xs ${e.major ? 'font-bold' : 'text-[var(--ink-soft)]'}`}>{e.text}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
