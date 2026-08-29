import { useGameStore } from '../../state/store';
import { computeTryoutEvaluation } from '../../engine/tryoutEngine';
import { Card, Pill, PrimaryButton, StatBar } from '../components/Card';

export function TryoutPanel() {
  const game = useGameStore((s) => s.game)!;
  const lastTryoutResult = useGameStore((s) => s.lastTryoutResult);
  const runTryout = useGameStore((s) => s.runTryout);
  const clearTryoutResult = useGameStore((s) => s.clearTryoutResult);
  useGameStore((s) => s.version);

  const p = game.player;

  if (lastTryoutResult) {
    const made = lastTryoutResult.made;
    return (
      <Card className={made ? 'border-[var(--good)]/40' : 'border-[var(--bad)]/40'}>
        <div className={`text-lg font-black mb-1 ${made ? 'text-[var(--good)]' : 'text-[var(--bad)]'}`} style={{ fontFamily: 'var(--font-display)' }}>
          {made ? '✅ YOU MADE THE TEAM' : "❌ YOU DIDN'T MAKE THE TEAM"}
        </div>
        <p className="text-sm text-[var(--ink-soft)] mb-4">
          {made
            ? `Welcome to the ${lastTryoutResult.evaluation.teamName}. You're starting on the bench — go earn your minutes.`
            : `The coaches liked some of what they saw, but it wasn't enough this time. You can train and try again.`}
        </p>
        {made ? (
          <PrimaryButton onClick={clearTryoutResult}>Continue</PrimaryButton>
        ) : (
          <div className="flex flex-col gap-2">
            <PrimaryButton onClick={() => { clearTryoutResult(); runTryout(); }}>Try Again</PrimaryButton>
          </div>
        )}
      </Card>
    );
  }

  const evaluation = computeTryoutEvaluation(p, game.world);
  if (!evaluation) return null;

  return (
    <Card>
      <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--ink-faint)] mb-1">Tryout</div>
      <div className="text-lg font-black mb-0.5" style={{ fontFamily: 'var(--font-display)' }}>{evaluation.teamName}</div>
      <div className="mb-3"><Pill tone="accent">{evaluation.accessLabel}</Pill></div>
      <p className="text-xs text-[var(--ink-faint)] mb-4">
        {evaluation.accessLabel.includes('AAU') || evaluation.accessLabel.includes('Elite')
          ? "Your family can get you into serious coaching — but a roster spot still isn't guaranteed."
          : "You're coming up through the local track — the same road plenty of pros started on."}
      </p>
      <div className="flex flex-col gap-2.5 mb-4">
        <StatBar label="Skill Preview" value={evaluation.skillPreview} />
        <StatBar label="Athleticism" value={evaluation.athleticism} />
        <StatBar label="Coordination" value={evaluation.coordination} />
        <StatBar label="Effort" value={evaluation.effort} />
        <StatBar label="Experience" value={evaluation.experience} />
      </div>
      <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-4 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">Make Team Chance</span>
        <span className="text-xl font-black text-[var(--accent)]">{evaluation.chance}%</span>
      </div>
      <PrimaryButton onClick={runTryout}>Try Out</PrimaryButton>
      <div className="mt-2 text-center text-[10px] text-[var(--ink-faint)]">Potential: {evaluation.potentialLabel}</div>
    </Card>
  );
}
