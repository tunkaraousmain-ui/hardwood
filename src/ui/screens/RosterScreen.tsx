import { useEffect } from 'react';
import { useGameStore } from '../../state/store';
import { SKILL_KEYS, SKILL_LABELS } from '../../engine/types';
import { athleteOverall, potentialGrade } from '../../engine/attributes';
import { remainingBudget } from '../../engine/trainingEngine';
import { canHaveAgent } from '../../engine/agentEngine';
import { totalAnnualIncome } from '../../engine/contractEngine';
import { getTeam, teamRoster } from '../../engine/worldQuery';
import { computeSchemeFit, schemeFitLabel } from '../../engine/schemeEngine';
import { TEAM_SCHEME_LABELS, TEAM_SCHEME_DESCRIPTIONS } from '../../engine/types';
import { Card, Pill, SectionTitle, StatBar, SecondaryButton } from '../components/Card';
import { PlayerHeader } from '../components/PlayerHeader';

function formatMoney(n: number): string {
  return `$${n.toLocaleString()}`;
}

function coachTrustLabel(trust: number): string {
  if (trust >= 80) return 'Believes in You';
  if (trust >= 60) return 'Trusted';
  if (trust >= 35) return 'Building';
  if (trust >= 15) return 'Skeptical';
  return 'Distrustful';
}

export function RosterScreen() {
  const game = useGameStore((s) => s.game)!;
  const train = useGameStore((s) => s.train);
  const agentPool = useGameStore((s) => s.agentPool);
  const refreshAgentPool = useGameStore((s) => s.refreshAgentPool);
  const hireAgent = useGameStore((s) => s.hireAgent);
  const fireAgentAction = useGameStore((s) => s.fireAgent);
  useGameStore((s) => s.version);
  const p = game.player;
  const team = getTeam(game.world, p.teamId);
  const roster = team ? teamRoster(game.world, p, team).sort((a, b) => athleteOverall(b) - athleteOverall(a)) : [];
  const eligibleForAgent = canHaveAgent(p);

  useEffect(() => {
    if (eligibleForAgent && !p.agent && agentPool.length === 0) refreshAgentPool();
  }, [eligibleForAgent, p.agent, agentPool.length, refreshAgentPool]);

  const income = totalAnnualIncome(p);
  const hasIncome = p.endorsements.length > 0 || p.nilDeals.length > 0;

  return (
    <div className="px-4 py-4 flex flex-col gap-4 pb-24">
      <PlayerHeader />

      {p.injury && (
        <Card className="border-[var(--bad)]/40">
          <SectionTitle icon="🩹">Injury</SectionTitle>
          <div className="text-sm font-bold text-[var(--bad)] mb-1">Out with {p.injury.description}</div>
          <div className="text-xs text-[var(--ink-faint)]">Expected to miss {p.injury.gamesRemaining} more game{p.injury.gamesRemaining === 1 ? '' : 's'}. Training is paused until you're healthy.</div>
        </Card>
      )}

      <Card>
        <SectionTitle icon="💪">Training</SectionTitle>
        <div className="flex flex-col gap-3">
          {SKILL_KEYS.map((k) => {
            const budget = remainingBudget(p, k);
            const atCeiling = p.skills[k] >= p.attributes.potential;
            const capped = budget <= 0 || !!p.injury || atCeiling;
            const capMessage = p.injury
              ? 'Resting the injury'
              : atCeiling
                ? 'At your potential ceiling — needs a real breakthrough to grow'
                : budget <= 0
                  ? 'Maxed until your next game'
                  : `+${budget} left until your next game`;
            return (
              <div key={k}>
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <div className="text-xs font-semibold">{SKILL_LABELS[k]}</div>
                    <div className="text-[9px] text-[var(--ink-faint)]">{capMessage}</div>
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
        <div className="mt-2 text-[10px] text-[var(--ink-faint)]">Fatigue: {p.fatigue}/100 — higher fatigue lowers your next game's success chances and injury risk.</div>
      </Card>

      {eligibleForAgent && (
        <Card>
          <SectionTitle icon="🤝">Agent</SectionTitle>
          {p.agent ? (
            <>
              <div className="text-sm font-bold mb-0.5">{p.agent.name}</div>
              <div className="text-[11px] text-[var(--ink-faint)] mb-3">Reputation {p.agent.reputation} · {p.agent.feePercent}% fee</div>
              <SecondaryButton onClick={fireAgentAction}>Part Ways</SecondaryButton>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              {agentPool.map((a) => (
                <button key={a.id} onClick={() => hireAgent(a.id)} className="text-left px-3 py-2.5 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] active:scale-[0.97] transition flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold">{a.name}</div>
                    <div className="text-[10px] text-[var(--ink-faint)]">Rep {a.reputation} · {a.feePercent}% fee</div>
                  </div>
                  <Pill>Hire</Pill>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {hasIncome && (
        <Card>
          <SectionTitle icon="💰">Endorsements & NIL</SectionTitle>
          <div className="text-[11px] text-[var(--ink-faint)] mb-2">Total: {formatMoney(income)}/yr</div>
          <div className="flex flex-col gap-1">
            {p.endorsements.map((e, i) => (
              <div key={`e${i}`} className="text-xs text-[var(--ink-soft)] flex justify-between"><span>{e.sponsor}</span><span className="tabular-nums">{formatMoney(e.annualValue)}/yr</span></div>
            ))}
            {p.nilDeals.map((d, i) => (
              <div key={`n${i}`} className="text-xs text-[var(--ink-soft)] flex justify-between"><span>{d.sponsor} (NIL)</span><span className="tabular-nums">{formatMoney(d.annualValue)}/yr</span></div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <SectionTitle icon="⚡">Attributes</SectionTitle>
        <div className="flex flex-col gap-2.5">
          <StatBar label="Athleticism" value={p.attributes.athleticism} />
          <StatBar label="Coordination" value={p.attributes.coordination} />
          <StatBar label="Work Ethic" value={p.attributes.workEthic} />
          <StatBar label="Confidence" value={p.attributes.confidence} />
          <StatBar label="Basketball IQ" value={p.attributes.basketballIq} />
        </div>
        <div className="mt-3 pt-3 border-t border-[var(--border-soft)] flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold">Potential Ceiling</div>
            <div className="text-[9px] text-[var(--ink-faint)]">{potentialGrade(p.attributes.potential)} — the hard cap every skill trains toward. Can inch up slightly while you're young and playing well.</div>
          </div>
          <span className="text-sm font-black tabular-nums shrink-0 ml-2">{p.attributes.potential}</span>
        </div>
      </Card>

      {team && (
        <Card>
          <SectionTitle icon="👥">{team.name} Roster</SectionTitle>
          <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-3">
            <div className="flex items-center justify-between mb-0.5">
              <div className="text-xs font-bold">{TEAM_SCHEME_LABELS[team.scheme]}</div>
              <Pill tone={computeSchemeFit(p, team.scheme) >= 0.15 ? 'gold' : computeSchemeFit(p, team.scheme) <= -0.15 ? 'bad' : undefined}>
                {schemeFitLabel(computeSchemeFit(p, team.scheme))}
              </Pill>
            </div>
            <div className="text-[10px] text-[var(--ink-faint)]">{TEAM_SCHEME_DESCRIPTIONS[team.scheme]}</div>
          </div>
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

      {team && (
        <Card>
          <SectionTitle icon="🤝">Coach & Locker Room</SectionTitle>
          <div className="mb-1 flex items-center justify-between">
            <div className="text-xs font-semibold">Coach {team.coachName}</div>
            <span className="text-[10px] font-bold text-[var(--ink-faint)]">{coachTrustLabel(p.coachTrust)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--bg-tint)] overflow-hidden mb-1.5">
            <div className="h-full bg-gradient-to-r from-[var(--wood)] to-[var(--gold)] rounded-full" style={{ width: `${p.coachTrust}%` }} />
          </div>
          {p.coachTrustLog.length > 0 && (
            <div className="text-[10px] text-[var(--ink-faint)] italic mb-3">{p.coachTrustLog[p.coachTrustLog.length - 1]}</div>
          )}

          {p.teammates.length > 0 && (
            <div className="flex flex-col gap-3 pt-3 border-t border-[var(--border-soft)]">
              {p.teammates.map((t) => (
                <div key={t.npcId}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-semibold">{t.name}</div>
                    <span className="text-[10px] tabular-nums text-[var(--ink-faint)]">{t.chemistry}/99</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-tint)] overflow-hidden mb-1">
                    <div className="h-full bg-gradient-to-r from-[var(--wood)] to-[var(--accent)] rounded-full" style={{ width: `${t.chemistry}%` }} />
                  </div>
                  <div className="text-[10px] text-[var(--ink-faint)] italic">{t.log.length > 0 ? t.log[t.log.length - 1] : t.originText}</div>
                </div>
              ))}
            </div>
          )}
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
