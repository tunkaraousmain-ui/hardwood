import { useGameStore } from '../../state/store';

export function OffCourtEventModal() {
  const prompt = useGameStore((s) => s.pendingOffCourtEvent);
  const resolveOffCourtChoice = useGameStore((s) => s.resolveOffCourtChoice);
  if (!prompt) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/60">
      <div className="w-full rounded-t-3xl bg-[var(--surface)] border-t border-[var(--border-soft)] p-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--ink-faint)] mb-1">{prompt.headline}</div>
        <p className="text-sm text-[var(--ink-soft)] mb-4">{prompt.body}</p>
        <div className="flex flex-col gap-2">
          {prompt.choices.map((c) => (
            <button
              key={c.id}
              onClick={() => resolveOffCourtChoice(c.id)}
              className="text-left px-3 py-2.5 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] active:scale-[0.98] transition"
            >
              <div className="text-xs font-bold mb-0.5">{c.label}</div>
              <div className="text-[11px] text-[var(--ink-faint)] italic">{c.preview}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
