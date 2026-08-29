import { useEffect } from 'react';
import { useGameStore } from '../../state/store';
import { computeDraftStock, computeRanking } from '../../engine/rankingsEngine';
import { getTeam } from '../../engine/worldQuery';
import { totalAnnualIncome } from '../../engine/contractEngine';
import { scoutInterestQuote, coachPerformanceQuote } from '../../engine/dialogueEngine';
import { createRng } from '../../engine/rng';
import { Card, Pill, PrimaryButton, SecondaryButton, ordinal } from '../components/Card';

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
  return (
    <Card>
      <div className="text-lg font-black mb-1" style={{ fontFamily: 'var(--font-display)' }}>Regular Season Complete</div>
      <p className="text-sm text-[var(--ink-soft)] mb-4">
        {p.currentTeamName} finished {p.teamId ? '' : 'the year'} — time to find out if you're headed to the {isPro ? 'playoffs' : 'conference tournament'}.
      </p>
      <PrimaryButton onClick={startTournament}>See Where You Stand</PrimaryButton>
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
          {p.recruitingOffers.map((o) => (
            <button key={o.collegeId} onClick={() => chooseCommit(o.collegeId)} className="text-left px-3 py-2.5 rounded-xl bg-[var(--bg-tint)] border border-[var(--border-soft)]">
              <div className="text-sm font-bold">{o.collegeName}</div>
              <div className="text-[10px] text-[var(--ink-faint)] capitalize mb-1">{o.tier} · {formatMoney(o.scholarshipValue)}/yr scholarship</div>
              <div className="text-[10px] text-[var(--ink-soft)] italic">"{o.visitNote}"</div>
            </button>
          ))}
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
