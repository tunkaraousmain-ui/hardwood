import { useGameStore } from '../../state/store';
import { computeRanking, computeDraftStock } from '../../engine/rankingsEngine';
import { computePpg } from '../../engine/seasonEngine';
import { Card, Pill, SectionTitle, ordinal } from '../components/Card';
import { PlayerHeader } from '../components/PlayerHeader';

const DRAFT_STOCK_HIDDEN_LEVELS = new Set(['hs_freshman', 'draft', 'retired']);

export function RankingsScreen() {
  const game = useGameStore((s) => s.game)!;
  useGameStore((s) => s.version);
  const p = game.player;
  const ranking = computeRanking(p);
  const stock = DRAFT_STOCK_HIDDEN_LEVELS.has(p.level) ? null : computeDraftStock(p);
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

      {p.scoutInterests.length > 0 && (
        <Card>
          <SectionTitle icon="🔍">Scouting Attention</SectionTitle>
          <div className="flex flex-col gap-2.5">
            {p.scoutInterests.map((s, i) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <div className="text-xs font-bold">{s.scoutName}</div>
                    <div className="text-[10px] text-[var(--ink-faint)]">{s.programName}</div>
                  </div>
                  <span className="text-xs font-black tabular-nums">{s.interest}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-tint)] overflow-hidden mb-1">
                  <div className="h-full bg-gradient-to-r from-[var(--wood)] to-[var(--accent)] rounded-full" style={{ width: `${s.interest}%` }} />
                </div>
                <div className="text-[10px] text-[var(--ink-soft)] italic">{s.lastNote}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {p.awards.length > 0 && (
        <Card>
          <SectionTitle icon="🏆">Trophy Case</SectionTitle>
          <div className="flex flex-col gap-1.5">
            {[...p.awards].reverse().map((a, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <span className="font-semibold">{a.label}</span>
                <span className="text-[var(--ink-faint)] tabular-nums">{a.year}</span>
              </div>
            ))}
          </div>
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
