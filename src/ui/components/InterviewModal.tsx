import { useGameStore } from '../../state/store';

export function InterviewModal() {
  const pendingInterview = useGameStore((s) => s.pendingInterview);
  const resolveInterview = useGameStore((s) => s.resolveInterview);
  if (!pendingInterview) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center bg-black/60">
      <div className="w-full rounded-t-3xl bg-[var(--surface)] border-t border-[var(--border-soft)] p-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--ink-faint)] mb-1">🎙️ Media</div>
        <p className="text-xs text-[var(--ink-faint)] mb-3">{pendingInterview.context}</p>
        <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-3 mb-4 text-sm font-semibold italic">"{pendingInterview.reporterQuestion}"</div>
        <div className="flex flex-col gap-2">
          {pendingInterview.options.map((o) => (
            <button
              key={o.id}
              onClick={() => resolveInterview(o.id)}
              className="text-left px-3 py-2.5 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] active:scale-[0.98] transition"
            >
              <div className="text-xs font-bold mb-0.5">{o.label}</div>
              <div className="text-[11px] text-[var(--ink-faint)] italic">{o.preview}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
