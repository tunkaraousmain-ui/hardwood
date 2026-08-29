import { useGameStore } from '../../state/store';
import { computeRanking, computeDraftStock } from '../../engine/rankingsEngine';
import { isDraftEligible } from '../../engine/draftEngine';
import { computePpg } from '../../engine/seasonEngine';
import { Card, Pill, SectionTitle, ordinal } from '../components/Card';
import { PlayerHeader } from '../components/PlayerHeader';

export function RankingsScreen() {
  const game = useGameStore((s) => s.game)!;
  useGameStore((s) => s.version);
  const p = game.player;
  const ranking = computeRanking(p);
  const stock = isDraftEligible(p) ? computeDraftStock(p) : null;
  const ppg = computePpg(p.careerStats);

  return (
    <div className="px-4 py-4 flex flex-col gap-4 pb-24">
      <PlayerHeader />

      <Card>
        <SectionTitle icon="📈">Rankings</SectionTitle>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-2xl font-black" style={{ fontFamily: 'var(--font-display)' }}>{ranking.stars}★</div>
            <div className="text-[11px] text-[var(--ink-faint)] capitalize">{ranking.scope} · {ordinal(ranking.percentile)} percentile</div>
          </div>
          <div className="text-right">
            <div className="text-xl font-black tabular-nums">#{ranking.rank}</div>
            <div className="text-[10px] text-[var(--ink-faint)] uppercase font-semibold">of {ranking.poolSize}</div>
          </div>
        </div>
        {game.season?.madeAllStarGame && <Pill tone="gold">All-Star Selection</Pill>}
      </Card>

      {stock && (
        <Card>
          <SectionTitle icon="🎯">Draft Stock</SectionTitle>
          <div className="text-lg font-black mb-1">{stock.projectedRange}</div>
          <div className="text-[11px] text-[var(--ink-faint)]">Composite score: {stock.score}</div>
        </Card>
      )}

      <Card>
        <SectionTitle icon="📊">Career Stats</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          <StatTile label="PPG" value={ppg} />
          <StatTile label="GP" value={p.careerStats.gamesPlayed} />
          <StatTile label="W-L" value={`${p.careerStats.wins}-${p.careerStats.losses}`} />
        </div>
      </Card>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] py-2.5 text-center">
      <div className="text-base font-extrabold tabular-nums">{value}</div>
      <div className="text-[9px] uppercase text-[var(--ink-faint)] font-semibold">{label}</div>
    </div>
  );
}
