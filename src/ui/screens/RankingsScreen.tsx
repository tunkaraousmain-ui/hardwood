import { useState } from 'react';
import { useGameStore } from '../../state/store';
import { computeRanking, computeDraftStock } from '../../engine/rankingsEngine';
import { computePpg, perGameAvg, shootingPct } from '../../engine/seasonEngine';
import { computeLeagueLeaders, LEADER_CATEGORIES, LEADER_CATEGORY_LABELS, type LeaderCategory } from '../../engine/leadersEngine';
import { createRng } from '../../engine/rng';
import type { GameState, SeasonStats } from '../../engine/types';
import { Card, Pill, SectionTitle, ordinal } from '../components/Card';
import { PlayerHeader } from '../components/PlayerHeader';

const DRAFT_STOCK_HIDDEN_LEVELS = new Set(['hs_freshman', 'draft', 'retired']);

function StatLine({ stats }: { stats: SeasonStats }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      <StatTile label="PPG" value={computePpg(stats)} />
      <StatTile label="RPG" value={perGameAvg(stats.rebounds, stats.gamesPlayed)} />
      <StatTile label="APG" value={perGameAvg(stats.assists, stats.gamesPlayed)} />
      <StatTile label="SPG" value={perGameAvg(stats.steals, stats.gamesPlayed)} />
      <StatTile label="BPG" value={perGameAvg(stats.blocks, stats.gamesPlayed)} />
      <StatTile label="FG%" value={shootingPct(stats.fieldGoalsMade, stats.fieldGoalsAttempted)} />
      <StatTile label="3P%" value={shootingPct(stats.threesMade, stats.threesAttempted)} />
      <StatTile label="W-L" value={`${stats.wins}-${stats.losses}`} />
    </div>
  );
}

function LeagueLeadersCard({ game }: { game: GameState }) {
  const [category, setCategory] = useState<LeaderCategory>('ppg');
  const p = game.player;
  if (!p.teamId) return null;
  // Stable within a given season/game-count so switching tabs doesn't visibly reshuffle NPC lines.
  const rng = createRng(game.world.year * 97 + p.seasonStats.gamesPlayed);
  const board = computeLeagueLeaders(rng, game.world, p, category);
  if (board.poolSize === 0) return null;
  const playerInTop = board.leaders.some((l) => l.isPlayer);

  return (
    <Card>
      <SectionTitle icon="🏅">League Leaders</SectionTitle>
      <div className="flex gap-1.5 mb-3 overflow-x-auto">
        {LEADER_CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide ${category === c ? 'bg-[var(--accent)] text-[var(--bg-base)]' : 'bg-[var(--bg-tint)] text-[var(--ink-faint)]'}`}
          >
            {LEADER_CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        {board.leaders.map((entry, i) => (
          <div key={entry.id} className={`flex items-center justify-between text-xs py-1 px-1.5 rounded-lg ${entry.isPlayer ? 'bg-[var(--accent-soft)]' : ''}`}>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-4 text-[10px] font-bold text-[var(--ink-faint)] tabular-nums shrink-0">{i + 1}</span>
              <div className="min-w-0">
                <div className={`font-semibold truncate ${entry.isPlayer ? 'text-[var(--accent)]' : ''}`}>{entry.name}{entry.isPlayer ? ' (You)' : ''}</div>
                <div className="text-[9px] text-[var(--ink-faint)] truncate">{entry.teamName}</div>
              </div>
            </div>
            <span className="tabular-nums font-bold shrink-0 ml-2">{entry.value.toFixed(1)}</span>
          </div>
        ))}
      </div>
      {!playerInTop && board.playerRank >= 0 && (
        <div className="mt-2 pt-2 border-t border-[var(--border-soft)] flex items-center justify-between text-xs px-1.5">
          <span className="font-semibold text-[var(--accent)]">You — #{board.playerRank + 1} of {board.poolSize}</span>
          <span className="tabular-nums font-bold">{board.playerValue.toFixed(1)}</span>
        </div>
      )}
    </Card>
  );
}

export function RankingsScreen() {
  const game = useGameStore((s) => s.game)!;
  useGameStore((s) => s.version);
  const p = game.player;
  const ranking = computeRanking(p);
  const stock = DRAFT_STOCK_HIDDEN_LEVELS.has(p.level) ? null : computeDraftStock(p);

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

      <LeagueLeadersCard game={game} />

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

      {p.seasonStats.gamesPlayed > 0 && (
        <Card>
          <SectionTitle icon="📊">This Season ({p.seasonStats.gamesPlayed} GP)</SectionTitle>
          <StatLine stats={p.seasonStats} />
        </Card>
      )}

      <Card>
        <SectionTitle icon="📊">Career Stats ({p.careerStats.gamesPlayed} GP)</SectionTitle>
        <StatLine stats={p.careerStats} />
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
