import type { ScreenId } from '../../state/store';

const TABS: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'roster', label: 'Team', icon: '👥' },
  { id: 'rankings', label: 'Rankings', icon: '📈' },
  { id: 'buzz', label: 'Buzz', icon: '📱' },
  { id: 'history', label: 'History', icon: '📜' },
];

export function BottomNav({ screen, onSelect, onMenu }: { screen: ScreenId; onSelect: (s: ScreenId) => void; onMenu: () => void }) {
  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] border-t border-[var(--border-soft)] bg-[var(--bg-base)]/95 backdrop-blur px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] flex items-center justify-around z-30">
      {TABS.map((t) => (
        <button
          key={t.id}
          onClick={() => onSelect(t.id)}
          className={`flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-lg text-[10px] font-semibold ${screen === t.id ? 'text-[var(--accent)]' : 'text-[var(--ink-faint)]'}`}
        >
          <span className="text-lg">{t.icon}</span>
          {t.label}
        </button>
      ))}
      <button onClick={onMenu} className="flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-lg text-[10px] font-semibold text-[var(--ink-faint)]">
        <span className="text-lg">☰</span>
        Menu
      </button>
    </div>
  );
}
