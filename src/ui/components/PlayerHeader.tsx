import { useGameStore } from '../../state/store';
import { athleteOverall } from '../../engine/attributes';
import { Pill } from './Card';

const LEVEL_LABELS: Record<string, string> = {
  hs_freshman: 'Freshman', hs_sophomore: 'Sophomore', hs_junior: 'Junior', hs_senior: 'Senior',
  college_fr: 'College Fr.', college_so: 'College So.', college_jr: 'College Jr.', college_sr: 'College Sr.',
  intl_academy: 'Academy Prospect', intl_pro: 'International Pro',
  pro: 'Professional', draft: 'Draft', retired: 'Retired',
};

export function PlayerHeader() {
  const game = useGameStore((s) => s.game)!;
  useGameStore((s) => s.version);
  const p = game.player;

  return (
    <div className="flex items-center gap-3">
      <div className="w-12 h-12 rounded-full border-2 border-[var(--border)] flex items-center justify-center text-sm font-black shrink-0" style={{ background: p.appearance.skinTone, color: p.appearance.hairColor }}>
        {p.firstName[0]}{p.lastName[0]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold truncate">{p.firstName} {p.lastName} <span className="text-[var(--ink-faint)] font-normal">#{p.jerseyNumber}</span></div>
        <div className="text-[11px] text-[var(--ink-faint)] truncate">{p.currentTeamName || 'Unattached'} · Age {p.age}</div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        {p.injury ? <Pill tone="bad">Injured</Pill> : <Pill tone="accent">{LEVEL_LABELS[p.level] ?? p.level}</Pill>}
        <span className="text-[10px] text-[var(--ink-faint)] tabular-nums">OVR {athleteOverall(p)}</span>
      </div>
    </div>
  );
}
