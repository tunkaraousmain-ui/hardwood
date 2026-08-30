import { useGameStore } from '../../state/store';
import { APPROACHES } from '../../engine/gameSimEngine';
import { nextUnplayedGame, computePpg, shootingPct } from '../../engine/seasonEngine';
import { getTeam } from '../../engine/worldQuery';
import { Card, Pill, PrimaryButton, SecondaryButton } from '../components/Card';
import { BracketTrack } from '../components/BracketTrack';
import { ShotChart } from '../components/ShotChart';

export function SeasonPanel() {
  const game = useGameStore((s) => s.game)!;
  const liveGame = useGameStore((s) => s.liveGame);
  const lastGameResult = useGameStore((s) => s.lastGameResult);
  const beginNextGame = useGameStore((s) => s.beginNextGame);
  const chooseMoment = useGameStore((s) => s.chooseMoment);
  const advanceMoment = useGameStore((s) => s.advanceMoment);
  const finishGame = useGameStore((s) => s.finishGame);
  const sitOutInjuredGame = useGameStore((s) => s.sitOutInjuredGame);
  useGameStore((s) => s.version);

  const p = game.player;
  const season = game.season!;
  const team = getTeam(game.world, p.teamId)!;

  if (liveGame) {
    if (liveGame.event.type === 'moment') {
      const m = liveGame.event.moment;
      return (
        <Card>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] uppercase tracking-widest font-bold text-[var(--ink-faint)]">Moment {m.index} of {m.total} · Q{m.quarter}</span>
            <span className="text-[10px] font-bold tabular-nums text-[var(--ink-faint)]">{m.clockLabel}</span>
          </div>
          <div className="flex items-center gap-2 mb-2">
            <Pill tone={m.scoreGapLabel.startsWith('Up') ? 'good' : m.scoreGapLabel.startsWith('Down') ? 'bad' : undefined}>{m.scoreGapLabel}</Pill>
            <span className="text-[10px] text-[var(--ink-faint)]">Guarded by {m.defenderName}</span>
          </div>
          <div className="text-base font-black mb-1">{m.situationLabel}</div>
          <p className="text-xs text-[var(--ink-soft)] mb-4">{m.situationBody}</p>
          <div className="grid grid-cols-2 gap-2">
            {m.choices.map((c) => (
              <button key={c.id} onClick={() => chooseMoment(c.id)} className="flex flex-col items-center gap-1 px-2 py-3.5 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] active:scale-[0.97] transition">
                <span className="text-xl">{c.icon}</span>
                <span className="text-xs font-bold text-center leading-tight">{c.label}</span>
                <span className="text-[10px] text-[var(--ink-faint)] tabular-nums">{c.successChance}% chance</span>
              </button>
            ))}
          </div>
        </Card>
      );
    }

    if (liveGame.event.type === 'outcome') {
      const o = liveGame.event.outcome;
      return (
        <Card className={o.succeeded ? 'border-[var(--good)]/40' : 'border-[var(--bad)]/40'}>
          <div className="flex flex-col items-center text-center py-4">
            <span className="text-4xl mb-2">{o.icon}</span>
            <div className={`text-xl font-black mb-1 ${o.succeeded ? 'text-[var(--good)]' : 'text-[var(--bad)]'}`} style={{ fontFamily: 'var(--font-display)' }}>
              {o.pointsScored > 0 ? `+${o.pointsScored} PTS` : o.succeeded ? o.label : 'No Good'}
            </div>
            <p className="text-sm text-[var(--ink-soft)] mb-3">{o.log}</p>
            <Pill tone={o.scoreGapLabel.startsWith('Up') ? 'good' : o.scoreGapLabel.startsWith('Down') ? 'bad' : undefined}>{o.scoreGapLabel}</Pill>
          </div>
          <PrimaryButton onClick={advanceMoment}>Continue</PrimaryButton>
        </Card>
      );
    }

    const result = liveGame.event.result;
    const perfLabel = { great: 'Standout Performance', good: 'Solid Performance', ok: 'Decent Performance', poor: 'Rough Outing' }[result.performance];

    // The bracket game just played is still the next-unplayed one — finishGame() (fired by
    // the Continue button below) is what records it and advances the bracket, so this is
    // still the pre-result bracket state: correct round label, correct "is this the final".
    const justPlayedScheduled = nextUnplayedGame(season);
    const bracketNow = season.bracket;
    const isPlayoffResult = !!(justPlayedScheduled?.isPlayoff && bracketNow);
    const isChampionshipGame = !!(bracketNow && bracketNow.currentRound === bracketNow.totalRounds);

    let headline = result.won ? 'Victory' : 'Defeat';
    let headlineTone = result.won ? 'text-[var(--good)]' : 'text-[var(--bad)]';
    let bannerClass: string | undefined;
    let stakesLine: string | null = null;
    if (isPlayoffResult && bracketNow) {
      if (result.won && isChampionshipGame) {
        headline = '🏆 CHAMPIONS';
        headlineTone = 'text-[var(--gold)]';
        bannerClass = 'border-[var(--gold)]/60';
        stakesLine = `${team.name} win the ${season.phase === 'playoffs' ? 'title' : 'conference tournament'}!`;
      } else if (result.won) {
        headline = 'Advancing';
        headlineTone = 'text-[var(--gold)]';
        bannerClass = 'border-[var(--gold)]/40';
        stakesLine = `${bracketNow.roundLabel} win — moving on.`;
      } else {
        headline = 'Eliminated';
        headlineTone = 'text-[var(--bad)]';
        bannerClass = 'border-[var(--bad)]/40';
        stakesLine = `Season over — lost in the ${bracketNow.roundLabel}.`;
      }
    }

    return (
      <Card className={bannerClass}>
        {isPlayoffResult && headline === '🏆 CHAMPIONS' && <div className="text-center text-4xl mb-1">🏆🎉🏆</div>}
        <div className="flex items-center justify-between mb-1">
          <div className={`text-lg font-black ${headlineTone}`} style={{ fontFamily: 'var(--font-display)' }}>
            {headline} · {result.homeScore}-{result.awayScore}
          </div>
          <div className="flex flex-col items-end shrink-0">
            <span className="text-xl font-black tabular-nums">{result.rating.toFixed(1)}</span>
            <span className="text-[9px] uppercase text-[var(--ink-faint)] font-semibold">Rating</span>
          </div>
        </div>
        {stakesLine && <div className="text-xs font-semibold mb-1" style={{ color: isPlayoffResult && !result.won ? 'var(--bad)' : 'var(--gold)' }}>{stakesLine}</div>}
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs text-[var(--ink-faint)]">{perfLabel}</span>
          {result.playerOfTheGame && <Pill tone="gold">⭐ Player of the Game</Pill>}
        </div>
        <div className="grid grid-cols-3 gap-2 mb-3">
          <StatTile label="PTS" value={result.box.points} />
          <StatTile label="REB" value={result.box.rebounds} />
          <StatTile label="AST" value={result.box.assists} />
        </div>
        {result.box.fieldGoalsAttempted > 0 && (
          <div className="rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] p-2.5 mb-3">
            <div className="flex items-center justify-between mb-2 px-0.5">
              <span className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">
                {result.box.fieldGoalsMade}/{result.box.fieldGoalsAttempted} FG ({shootingPct(result.box.fieldGoalsMade, result.box.fieldGoalsAttempted)}%)
              </span>
              {result.box.threesAttempted > 0 && (
                <span className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">
                  {result.box.threesMade}/{result.box.threesAttempted} 3PT ({shootingPct(result.box.threesMade, result.box.threesAttempted)}%)
                </span>
              )}
            </div>
            <ShotChart shots={result.box.shots} />
          </div>
        )}
        <div className="flex flex-col gap-1 mb-4">
          {result.log.slice(-4).map((l: string, i: number) => (
            <div key={i} className="text-[11px] text-[var(--ink-faint)]">{l}</div>
          ))}
        </div>
        <PrimaryButton onClick={finishGame}>Continue</PrimaryButton>
      </Card>
    );
  }

  const scheduled = nextUnplayedGame(season);
  const ppg = computePpg(p.seasonStats);
  const bracket = season.bracket;
  const inLiveBracket = bracket && !bracket.playerEliminated && !bracket.championTeamId;
  const opponent = scheduled?.isPlayoff
    ? getTeam(game.world, scheduled.homeTeamId === p.teamId ? scheduled.awayTeamId : scheduled.homeTeamId)
    : null;

  return (
    <Card className={inLiveBracket ? 'border-[var(--gold)]/40' : bracket?.championTeamId === team.id ? 'border-[var(--gold)]/60' : undefined}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--ink-faint)]">{team.name}</div>
          <div className="text-base font-black">{team.wins}-{team.losses}</div>
        </div>
        <Pill tone={p.role === 'starter' ? 'good' : undefined}>{p.role === 'starter' ? 'Starter' : p.role === 'rotation' ? 'Rotation' : 'Bench'}</Pill>
      </div>
      {inLiveBracket && (
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <Pill tone="gold">{season.phase === 'playoffs' ? 'Playoffs' : 'Conference Tournament'} · #{bracket.mySeed + 1} Seed</Pill>
          </div>
          <BracketTrack currentRound={bracket.currentRound} totalRounds={bracket.totalRounds} eliminated={false} championed={false} />
          {opponent && (
            <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2 mt-2">
              <div className="text-[9px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">{bracket.roundLabel} vs.</div>
              <div className="text-sm font-bold">{opponent.name} <span className="font-normal text-[var(--ink-faint)]">({opponent.wins}-{opponent.losses})</span></div>
            </div>
          )}
        </div>
      )}
      {bracket?.championTeamId === team.id && (
        <div className="mb-3 text-center py-2">
          <div className="text-3xl mb-1">🏆</div>
          <Pill tone="gold">League Champions</Pill>
        </div>
      )}
      {bracket?.playerEliminated && (
        <div className="mb-3"><Pill tone="bad">Eliminated · {bracket.roundLabel}</Pill></div>
      )}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <StatTile label="PPG" value={ppg} />
        <StatTile label="GP" value={p.seasonStats.gamesPlayed} />
        <StatTile label="Games Left" value={season.schedule.filter((g) => !g.played).length} />
      </div>
      {lastGameResult && (
        <div className="mb-3 text-[11px] text-[var(--ink-faint)] flex items-center gap-1.5">
          <span>Last game: {lastGameResult.won ? 'W' : 'L'} — {lastGameResult.box.points} pts, {lastGameResult.box.assists} ast · {lastGameResult.rating.toFixed(1)} rating</span>
          {lastGameResult.playerOfTheGame && <span title="Player of the Game">⭐</span>}
        </div>
      )}
      {p.injury ? (
        <div className="rounded-xl bg-[var(--bad)]/10 border border-[var(--bad)]/30 px-3 py-2.5 mb-2">
          <div className="text-xs font-bold text-[var(--bad)] mb-1">Out with {p.injury.description}</div>
          <div className="text-[10px] text-[var(--ink-faint)] mb-3">Expected to miss {p.injury.gamesRemaining} more game{p.injury.gamesRemaining === 1 ? '' : 's'}.</div>
          {scheduled && <SecondaryButton onClick={sitOutInjuredGame}>Sit This One Out</SecondaryButton>}
        </div>
      ) : scheduled ? (
        <>
          <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)] mb-2">Pick Your Approach</div>
          <div className="grid grid-cols-2 gap-2">
            {APPROACHES.map((a) => (
              <button key={a.id} onClick={() => beginNextGame(a.id)} className="text-left px-3 py-2.5 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] active:scale-[0.97] transition">
                <div className="text-xs font-bold">{a.label}</div>
                <div className="text-[10px] text-[var(--ink-faint)] mt-0.5">{a.description}</div>
              </button>
            ))}
          </div>
        </>
      ) : (
        <SecondaryButton disabled>Season Complete</SecondaryButton>
      )}
    </Card>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)] py-2 text-center">
      <div className="text-base font-extrabold tabular-nums">{value}</div>
      <div className="text-[9px] uppercase text-[var(--ink-faint)] font-semibold">{label}</div>
    </div>
  );
}
