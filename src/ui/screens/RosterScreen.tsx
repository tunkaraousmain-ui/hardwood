import { useGameStore } from '../../state/store';
import { SKILL_KEYS, SKILL_LABELS } from '../../engine/types';
import { athleteOverall } from '../../engine/attributes';
import { remainingBudget } from '../../engine/trainingEngine';
import { getTeam, teamRoster } from '../../engine/worldQuery';
import { Card, SectionTitle, StatBar } from '../components/Card';
import { PlayerHeader } from '../components/PlayerHeader';

export function RosterScreen() {
  const game = useGameStore((s) => s.game)!;
  const train = useGameStore((s) => s.train);
  useGameStore((s) => s.version);
  const p = game.player;
  const team = getTeam(game.world, p.teamId);
  const roster = team ? teamRoster(game.world, p, team).sort((a, b) => athleteOverall(b) - athleteOverall(a)) : [];

  return (
    <div className="px-4 py-4 flex flex-col gap-4 pb-24">
      <PlayerHeader />
      <Card>
        <SectionTitle icon="💪">Training</SectionTitle>
        <div className="flex flex-col gap-3">
          {SKILL_KEYS.map((k) => {
            const budget = remainingBudget(p, k);
            const capped = budget <= 0;
            return (
              <div key={k}>
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <div className="text-xs font-semibold">{SKILL_LABELS[k]}</div>
                    <div className="text-[9px] text-[var(--ink-faint)]">{capped ? 'Maxed for this year' : `+${budget} left this year`}</div>
                  </div>
                  <span className="text-xs font-bold tabular-nums">{p.skills[k]}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-tint)] overflow-hidden mb-1.5">
                  <div className="h-full bg-gradient-to-r from-[var(--wood)] to-[var(--accent)] rounded-full" style={{ width: `${p.skills[k]}%` }} />
                </div>
                <div className="flex gap-1.5">
                  <button disabled={capped} onClick={() => train(k, 'light')} className="flex-1 py-1.5 rounded-lg bg-[var(--bg-tint)] border border-[var(--border-soft)] text-[10px] font-semibold disabled:opacity-30">Light</button>
                  <button disabled={capped} onClick={() => train(k, 'normal')} className="flex-1 py-1.5 rounded-lg bg-[var(--bg-tint)] border border-[var(--border-soft)] text-[10px] font-semibold disabled:opacity-30">Normal</button>
                  <button disabled={capped} onClick={() => train(k, 'intense')} className="flex-1 py-1.5 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-[var(--accent)] text-[10px] font-semibold disabled:opacity-30">Intense</button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <SectionTitle icon="⚡">Attributes</SectionTitle>
        <div className="flex flex-col gap-2.5">
          <StatBar label="Athleticism" value={p.attributes.athleticism} />
          <StatBar label="Coordination" value={p.attributes.coordination} />
          <StatBar label="Work Ethic" value={p.attributes.workEthic} />
          <StatBar label="Confidence" value={p.attributes.confidence} />
          <StatBar label="Basketball IQ" value={p.attributes.basketballIq} />
        </div>
      </Card>

      {team && (
        <Card>
          <SectionTitle icon="👥">{team.name} Roster</SectionTitle>
          <div className="flex flex-col gap-1.5">
            {roster.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-xs py-1">
                <span className={a.id === p.id ? 'font-bold text-[var(--accent)]' : 'text-[var(--ink-soft)]'}>
                  {a.firstName} {a.lastName}{a.id === p.id ? ' (You)' : ''}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[var(--ink-faint)]">{a.position}</span>
                  <span className="tabular-nums font-semibold w-6 text-right">{athleteOverall(a)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {p.rivals.length > 0 && (
        <Card>
          <SectionTitle icon="🔥">Rivals</SectionTitle>
          <div className="flex flex-col gap-3">
            {p.rivals.map((r) => (
              <div key={r.npcId}>
                <div className="text-sm font-bold">{r.name}</div>
                <div className="text-[11px] text-[var(--ink-faint)] mb-1">{r.originText}</div>
                {r.meetings.slice(-2).map((m, i) => (
                  <div key={i} className="text-[11px] text-[var(--ink-soft)]">{m}</div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
