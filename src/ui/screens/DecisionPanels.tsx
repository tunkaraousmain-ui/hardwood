import { useEffect } from 'react';
import { useGameStore } from '../../state/store';
import { computeDraftStock, computeRanking } from '../../engine/rankingsEngine';
import { getTeam } from '../../engine/worldQuery';
import { totalAnnualIncome } from '../../engine/contractEngine';
import { scoutInterestQuote, coachPerformanceQuote } from '../../engine/dialogueEngine';
import { createRng } from '../../engine/rng';
import { Card, Pill, PrimaryButton, SecondaryButton, ordinal } from '../components/Card';
import { BracketTrack } from '../components/BracketTrack';
import { computeSchemeFit, schemeFitLabel } from '../../engine/schemeEngine';
import { TEAM_SCHEME_LABELS } from '../../engine/types';

function formatMoney(n: number): string {
  return `$${n.toLocaleString()}`;
}

export function SeasonCompletePanel() {
  const continueSeason = useGameStore((s) => s.continueSeason);
  const game = useGameStore((s) => s.game)!;
  const p = game.player;
  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Season Complete</div>
      <p className="text-sm text-[var(--ink-soft)] mb-4">
        {p.currentTeamName} finished the year. Time to keep building.
      </p>
      <PrimaryButton onClick={continueSeason}>Continue to Next Season</PrimaryButton>
    </Card>
  );
}

export function TournamentStartPanel() {
  const game = useGameStore((s) => s.game)!;
  const startTournament = useGameStore((s) => s.startTournament);
  const p = game.player;
  const isPro = p.level === 'pro';
  const team = getTeam(game.world, p.teamId);
  return (
    <Card className="border-[var(--gold)]/40">
      <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--gold)] mb-1">🏆 {isPro ? 'Playoff Picture' : 'Postseason'}</div>
      <div className="text-xl font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Regular Season Complete</div>
      <p className="text-sm text-[var(--ink-soft)] mb-1">
        {p.currentTeamName} closed the year at {team ? `${team.wins}-${team.losses}` : ''}.
      </p>
      <p className="text-sm text-[var(--ink-soft)] mb-4">
        The field is set. Time to find out if you punched a ticket to the {isPro ? 'playoffs' : 'conference tournament'}.
      </p>
      <PrimaryButton onClick={startTournament}>See Where You Stand</PrimaryButton>
    </Card>
  );
}

function seedHype(seed: number, isPro: boolean): string {
  const bracketName = isPro ? 'playoffs' : 'tournament';
  if (seed === 0) return `The #1 seed. Every team in this ${bracketName} is gunning for you.`;
  if (seed <= 2) return `A top seed — the expectation is you make a real run.`;
  if (seed <= 4) return `A dangerous middle seed. Nobody wanted to draw you.`;
  return `The #${seed + 1} seed — nobody's picking you. Prove them wrong.`;
}

export function TournamentRevealPanel() {
  const game = useGameStore((s) => s.game)!;
  const reveal = useGameStore((s) => s.tournamentReveal)!;
  const dismissTournamentReveal = useGameStore((s) => s.dismissTournamentReveal);
  const p = game.player;

  if (!reveal.qualified) {
    return (
      <Card className="border-[var(--bad)]/30">
        <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--bad)] mb-1">{reveal.isPro ? 'Playoff Picture' : 'Postseason'}</div>
        <div className="text-lg font-black mb-2" style={{ fontFamily: 'var(--font-display)' }}>Missed the Cut</div>
        <p className="text-sm text-[var(--ink-soft)] mb-4">
          {p.currentTeamName} didn't finish in the top of the conference this year — no {reveal.isPro ? 'playoff' : 'tournament'} run. There's always next season.
        </p>
        <PrimaryButton onClick={dismissTournamentReveal}>Continue</PrimaryButton>
      </Card>
    );
  }

  const isFinal = reveal.roundLabel === 'Championship';
  return (
    <Card className="border-[var(--gold)]/50">
      <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--gold)] mb-1">{reveal.isPro ? 'Playoffs' : 'Conference Tournament'} · {reveal.roundLabel}</div>
      <div className="text-2xl font-black mb-2" style={{ fontFamily: 'var(--font-display)' }}>
        {isFinal ? '🏆 This Is It' : reveal.currentRound === 1 ? "You're In!" : 'Advancing'}
      </div>
      <BracketTrack currentRound={reveal.currentRound} totalRounds={reveal.totalRounds} eliminated={false} championed={false} />
      {reveal.currentRound === 1 && (
        <div className="mt-3 mb-3">
          <Pill tone="gold">#{reveal.seed + 1} Seed</Pill>
        </div>
      )}
      <p className="text-xs text-[var(--ink-faint)] mb-3">{seedHype(reveal.seed, reveal.isPro)}</p>
      <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-4">
        <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)] mb-1">Up Next</div>
        <div className="text-sm font-bold">{reveal.opponentName}</div>
        <div className="text-[10px] text-[var(--ink-faint)]">{reveal.opponentRecord}</div>
      </div>
      <p className="text-xs text-[var(--ink-soft)] mb-4 font-semibold">
        {isFinal ? 'Win and you\'re the champion. Lose and the season\'s over.' : 'Win and you keep dancing. Lose and you\'re done.'}
      </p>
      <PrimaryButton onClick={dismissTournamentReveal}>Let's Go</PrimaryButton>
    </Card>
  );
}

export function RecruitOrDeclarePanel() {
  const game = useGameStore((s) => s.game)!;
  const ensureRecruitingOffers = useGameStore((s) => s.ensureRecruitingOffers);
  const chooseCommit = useGameStore((s) => s.chooseCommit);
  const chooseDeclare = useGameStore((s) => s.chooseDeclare);
  useGameStore((s) => s.version);

  useEffect(() => { ensureRecruitingOffers(); }, [ensureRecruitingOffers]);

  const p = game.player;
  const ranking = computeRanking(p);
  const stock = computeDraftStock(p);
  const rng = createRng(p.tryoutAttempts + p.age + 7);
  const quote = scoutInterestQuote(rng, `${p.currentTeamName} area scout`);

  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Senior Year Is Over</div>
      <div className="flex items-center gap-2 mb-3">
        <Pill tone="gold">{ranking.stars}★ Prospect</Pill>
        <Pill>{ranking.scope} · {ordinal(ranking.percentile)} percentile</Pill>
      </div>
      <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-3 text-xs italic text-[var(--ink-soft)]">
        "{quote.quote}" — {quote.speaker}
      </div>
      <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-4">
        <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)] mb-1">Draft Projection</div>
        <div className="text-sm font-bold">{stock.projectedRange}</div>
      </div>

      {p.recruitingOffers.length > 0 && (
        <div className="flex flex-col gap-2 mb-4">
          <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">Scholarship Offers</div>
          {p.recruitingOffers.map((o) => {
            const school = getTeam(game.world, o.collegeId);
            const fit = school ? computeSchemeFit(p, school.scheme) : 0;
            return (
              <button key={o.collegeId} onClick={() => chooseCommit(o.collegeId)} className="text-left px-3 py-2.5 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-bold">{o.collegeName}</div>
                  {school && <Pill tone={fit >= 0.15 ? 'gold' : undefined}>{schemeFitLabel(fit)}</Pill>}
                </div>
                <div className="text-[10px] text-[var(--ink-faint)] capitalize mb-1">
                  {o.tier} · {formatMoney(o.scholarshipValue)}/yr scholarship{school ? ` · ${TEAM_SCHEME_LABELS[school.scheme]} scheme` : ''}
                </div>
                <div className="text-[10px] text-[var(--ink-soft)] italic">"{o.visitNote}"</div>
              </button>
            );
          })}
        </div>
      )}

      <PrimaryButton onClick={chooseDeclare}>Declare for the Draft (Skip College)</PrimaryButton>
    </Card>
  );
}

export function ReturnOrDeclarePanel() {
  const game = useGameStore((s) => s.game)!;
  const chooseReturnToSchool = useGameStore((s) => s.chooseReturnToSchool);
  const chooseDeclare = useGameStore((s) => s.chooseDeclare);
  const p = game.player;
  const stock = computeDraftStock(p);

  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Season's Over — What's Next?</div>
      <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-4">
        <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)] mb-1">Current Draft Projection</div>
        <div className="text-sm font-bold">{stock.projectedRange}</div>
      </div>
      <div className="flex flex-col gap-2">
        <PrimaryButton onClick={chooseReturnToSchool}>Return to {p.currentSchoolName}</PrimaryButton>
        <SecondaryButton onClick={chooseDeclare}>Declare for the Draft</SecondaryButton>
      </div>
    </Card>
  );
}

export function MustDeclarePanel() {
  const chooseDeclare = useGameStore((s) => s.chooseDeclare);
  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Senior Season Complete</div>
      <p className="text-sm text-[var(--ink-soft)] mb-4">Eligibility's up — it's time to enter the draft.</p>
      <PrimaryButton onClick={chooseDeclare}>Enter the Draft</PrimaryButton>
    </Card>
  );
}

export function IntlDeclareOrStayPanel() {
  const chooseDeclare = useGameStore((s) => s.chooseDeclare);
  const chooseStayOverseas = useGameStore((s) => s.chooseStayOverseas);
  const game = useGameStore((s) => s.game)!;
  const stock = computeDraftStock(game.player);
  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Season Complete</div>
      <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-4">
        <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)] mb-1">Draft Projection If You Declare</div>
        <div className="text-sm font-bold">{stock.projectedRange}</div>
      </div>
      <div className="flex flex-col gap-2">
        <PrimaryButton onClick={chooseDeclare}>Declare for the Draft</PrimaryButton>
        <SecondaryButton onClick={chooseStayOverseas}>Stay Overseas Another Season</SecondaryButton>
      </div>
    </Card>
  );
}

export function DraftNightPanel() {
  const resolveDraftNight = useGameStore((s) => s.resolveDraftNight);
  const lastDraftPick = useGameStore((s) => s.lastDraftPick);
  const game = useGameStore((s) => s.game)!;
  useGameStore((s) => s.version);

  if (lastDraftPick) {
    return (
      <Card className="border-[var(--accent)]/50">
        <div className="text-lg font-black mb-1 text-[var(--accent)]" style={{ fontFamily: 'var(--font-display)' }}>Draft Night</div>
        <p className="text-sm text-[var(--ink-soft)] mb-4">
          Round {lastDraftPick.round}, Pick {lastDraftPick.pick} — {game.player.currentTeamName} selects {game.player.firstName} {game.player.lastName}!
        </p>
        <PrimaryButton onClick={() => useGameStore.setState({ lastDraftPick: null })}>Continue</PrimaryButton>
      </Card>
    );
  }

  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>It's Draft Night</div>
      <p className="text-sm text-[var(--ink-soft)] mb-4">Everything you've built comes down to this. Find out where you land.</p>
      <PrimaryButton onClick={resolveDraftNight}>Enter the Draft Room</PrimaryButton>
    </Card>
  );
}

export function ProOffseasonPanel() {
  const game = useGameStore((s) => s.game)!;
  const continueSeason = useGameStore((s) => s.continueSeason);
  const retire = useGameStore((s) => s.retire);
  const p = game.player;
  const team = getTeam(game.world, p.teamId);
  const income = totalAnnualIncome(p);
  const rng = createRng(p.age + p.careerStats.gamesPlayed);
  const quote = team ? coachPerformanceQuote(rng, team.coachName, p.seasonStats.gamesPlayed > 0 && p.seasonStats.points / Math.max(1, p.seasonStats.gamesPlayed) >= 18 ? 'great' : 'good') : null;

  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Offseason</div>
      {quote && <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5 mb-3 text-xs italic text-[var(--ink-soft)]">"{quote.quote}" — {quote.speaker}</div>}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">Contract</div>
          <div className="text-sm font-bold">{p.contract ? formatMoney(p.contract.annualSalary) + '/yr' : '—'}</div>
        </div>
        <div className="rounded-xl bg-[var(--bg-tint)] px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">Total Income</div>
          <div className="text-sm font-bold">{formatMoney(income)}</div>
        </div>
      </div>
      {p.endorsements.length > 0 && (
        <div className="mb-4 flex flex-col gap-1">
          <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">Endorsements</div>
          {p.endorsements.map((e, i) => (
            <div key={i} className="text-xs text-[var(--ink-soft)]">{e.sponsor} — {formatMoney(e.annualValue)}/yr</div>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <PrimaryButton onClick={continueSeason}>Continue to Next Season</PrimaryButton>
        {p.age >= 30 && <SecondaryButton onClick={retire}>Retire</SecondaryButton>}
      </div>
    </Card>
  );
}

const HOF_VERDICT_TONE: Record<string, 'gold' | 'good' | 'accent' | undefined> = {
  firstBallot: 'gold',
  inducted: 'gold',
  onTheBubble: 'accent',
  longShot: undefined,
  notEnough: undefined,
};

export function LegacyPanel() {
  const game = useGameStore((s) => s.game)!;
  const exitToMenu = useGameStore((s) => s.exitToMenu);
  const p = game.player;
  const legacy = p.legacyCase;
  if (!legacy) return null;

  return (
    <Card className="border-[var(--gold)]/40">
      <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--gold)] mb-1">🏛️ Career Retrospective</div>
      <div className="text-xl font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>{p.firstName} {p.lastName}</div>
      <div className="flex items-center gap-2 mb-3">
        <Pill tone={HOF_VERDICT_TONE[legacy.verdict]}>{legacy.headline}</Pill>
        <Pill>{legacy.hofPercent}% HOF Case</Pill>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="rounded-xl bg-[var(--bg-tint)] px-2.5 py-2 text-center">
          <div className="text-sm font-black">{legacy.careerPpg.toFixed(1)}</div>
          <div className="text-[9px] uppercase tracking-wide text-[var(--ink-faint)]">Career PPG</div>
        </div>
        <div className="rounded-xl bg-[var(--bg-tint)] px-2.5 py-2 text-center">
          <div className="text-sm font-black">{legacy.careerRpg.toFixed(1)}</div>
          <div className="text-[9px] uppercase tracking-wide text-[var(--ink-faint)]">Career RPG</div>
        </div>
        <div className="rounded-xl bg-[var(--bg-tint)] px-2.5 py-2 text-center">
          <div className="text-sm font-black">{legacy.careerApg.toFixed(1)}</div>
          <div className="text-[9px] uppercase tracking-wide text-[var(--ink-faint)]">Career APG</div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 mb-4">
        <div className="text-[10px] uppercase tracking-wide font-bold text-[var(--ink-faint)]">The Case</div>
        {legacy.pillars.map((pillar) => (
          <div key={pillar.label} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-[var(--bg-tint)]">
            <span className={pillar.met ? 'font-semibold' : 'text-[var(--ink-faint)]'}>{pillar.met ? '✓' : '—'} {pillar.label}</span>
            <span className="text-[10px] text-[var(--ink-faint)]">{pillar.detail}</span>
          </div>
        ))}
      </div>

      <p className="text-xs text-[var(--ink-soft)] mb-4">
        ~{legacy.yearsPlayed} seasons played · {legacy.championships} championship{legacy.championships === 1 ? '' : 's'} · {legacy.mvps} MVP{legacy.mvps === 1 ? '' : 's'} · {legacy.allLeagueCount} All-League selection{legacy.allLeagueCount === 1 ? '' : 's'}
      </p>

      <PrimaryButton onClick={exitToMenu}>Back to Menu</PrimaryButton>
    </Card>
  );
}
