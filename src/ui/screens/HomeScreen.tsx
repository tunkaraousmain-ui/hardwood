import { useGameStore } from '../../state/store';
import { TryoutPanel } from './TryoutPanel';
import { SeasonPanel } from './SeasonPanel';
import { SeasonCompletePanel, TournamentStartPanel, TournamentRevealPanel, RecruitOrDeclarePanel, ReturnOrDeclarePanel, MustDeclarePanel, IntlDeclareOrStayPanel, DraftNightPanel, ProOffseasonPanel, LegacyPanel } from './DecisionPanels';
import { PlayerHeader } from '../components/PlayerHeader';

export function HomeScreen() {
  const pendingDecision = useGameStore((s) => s.pendingDecision);
  const lastTryoutResult = useGameStore((s) => s.lastTryoutResult);
  const tournamentReveal = useGameStore((s) => s.tournamentReveal);
  const game = useGameStore((s) => s.game);
  useGameStore((s) => s.version);
  const decision = pendingDecision();

  return (
    <div className="px-4 py-4 flex flex-col gap-4 pb-24">
      <PlayerHeader />
      {game?.player.retired ? (
        // A retired player has no more decisions to make — the career retrospective
        // is the whole rest of the screen, same override pattern as below.
        <LegacyPanel />
      ) : lastTryoutResult ? (
        // A just-made tryout instantly starts the season underneath, which would
        // otherwise change pendingDecision() away from 'tryout' before the player
        // ever sees the "You Made The Team!" confirmation — show it explicitly
        // until they dismiss it (TryoutPanel clears this on Continue/Try Again).
        <TryoutPanel />
      ) : tournamentReveal ? (
        // Same idea — qualifying (or advancing a round) immediately schedules the next
        // bracket game underneath, which would otherwise skip straight past the "you're
        // in" moment. Held here until dismissed (Continue/Let's Go in the reveal panel).
        <TournamentRevealPanel />
      ) : (
        <>
          {decision.kind === 'tryout' && <TryoutPanel />}
          {decision.kind === 'none' && <SeasonPanel />}
          {decision.kind === 'seasonComplete' && <SeasonCompletePanel />}
          {decision.kind === 'tournamentStart' && <TournamentStartPanel />}
          {decision.kind === 'recruitOrDeclare' && <RecruitOrDeclarePanel />}
          {decision.kind === 'returnOrDeclare' && <ReturnOrDeclarePanel />}
          {decision.kind === 'mustDeclare' && <MustDeclarePanel />}
          {decision.kind === 'intlDeclareOrStay' && <IntlDeclareOrStayPanel />}
          {decision.kind === 'draftNight' && <DraftNightPanel />}
          {decision.kind === 'proOffseason' && <ProOffseasonPanel />}
        </>
      )}
    </div>
  );
}
