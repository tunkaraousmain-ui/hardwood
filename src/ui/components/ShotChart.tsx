import type { ShotAttempt } from '../../engine/gameSimEngine';

/** A stylized half-court shot chart — viewBox matches the engine's shot-location units (x: 0-100 baseline to baseline, y: 0-47 hoop to half-court). Court markings are illustrative, not regulation-precise. */
export function ShotChart({ shots }: { shots: ShotAttempt[] }) {
  return (
    <svg viewBox="0 0 100 47" className="w-full h-auto" role="img" aria-label="Shot chart">
      <rect x={0} y={0} width={100} height={47} fill="none" stroke="var(--border-soft)" strokeWidth={0.5} />
      <rect x={34} y={0} width={32} height={19} fill="none" stroke="var(--border-soft)" strokeWidth={0.5} />
      <circle cx={50} cy={19} r={6} fill="none" stroke="var(--border-soft)" strokeWidth={0.5} />
      <path
        d="M 4 0 L 4 14 A 46 46 0 0 0 96 14 L 96 0"
        fill="none"
        stroke="var(--border-soft)"
        strokeWidth={0.5}
      />
      <line x1={44} y1={3.5} x2={56} y2={3.5} stroke="var(--border-soft)" strokeWidth={0.8} />
      <circle cx={50} cy={4} r={1.4} fill="none" stroke="var(--border-soft)" strokeWidth={0.5} />

      {shots.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={1.6}
          fill={s.made ? 'var(--good)' : 'none'}
          stroke={s.made ? 'var(--good)' : 'var(--bad)'}
          strokeWidth={s.made ? 0 : 0.9}
          opacity={0.9}
        />
      ))}
    </svg>
  );
}
