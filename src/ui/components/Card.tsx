import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-[var(--surface)] border border-[var(--border-soft)] p-4 ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, icon }: { children: ReactNode; icon?: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest font-bold text-[var(--ink-faint)] mb-3">
      {icon && <span className="text-sm">{icon}</span>}
      {children}
    </div>
  );
}

export function Pill({ children, tone }: { children: ReactNode; tone?: 'good' | 'bad' | 'gold' | 'accent' }) {
  const toneClass =
    tone === 'good' ? 'bg-[var(--good)]/15 text-[var(--good)] border-[var(--good)]/35' :
    tone === 'bad' ? 'bg-[var(--bad)]/15 text-[var(--bad)] border-[var(--bad)]/35' :
    tone === 'gold' ? 'bg-[var(--gold)]/15 text-[var(--gold)] border-[var(--gold)]/35' :
    tone === 'accent' ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/35' :
    'bg-[var(--bg-tint)] text-[var(--ink-soft)] border-[var(--border-soft)]';
  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${toneClass}`}>{children}</span>;
}

export function PrimaryButton({ children, onClick, disabled, className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full py-3 rounded-xl bg-[var(--accent)] text-[var(--bg-base)] text-sm font-bold disabled:opacity-35 active:scale-[0.98] transition ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, onClick, disabled, className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full py-3 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] text-sm font-semibold disabled:opacity-35 active:scale-[0.98] transition ${className}`}
    >
      {children}
    </button>
  );
}

export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  if (mod10 === 1) return `${n}st`;
  if (mod10 === 2) return `${n}nd`;
  if (mod10 === 3) return `${n}rd`;
  return `${n}th`;
}

export function StatBar({ label, value, max = 99 }: { label: string; value: number; max?: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="flex justify-between text-[11px] text-[var(--ink-soft)] mb-1">
        <span>{label}</span>
        <span className="tabular-nums font-semibold text-[var(--ink)]">{Math.round(value)}</span>
      </div>
      <div className="h-1.5 rounded-full bg-[var(--bg-tint)] overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[var(--wood)] to-[var(--accent)] rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
