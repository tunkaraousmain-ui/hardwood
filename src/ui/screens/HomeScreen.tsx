import { useGameStore } from '../../state/store';
import { TryoutPanel } from './TryoutPanel';
import { SeasonPanel } from './SeasonPanel';
import { SeasonCompletePanel, TournamentStartPanel, RecruitOrDeclarePanel, ReturnOrDeclarePanel, MustDeclarePanel, IntlDeclareOrStayPanel, DraftNightPanel, ProOffseasonPanel } from './DecisionPanels';
import { PlayerHeader } from '../components/PlayerHeader';

export function HomeScreen() {
  const pendingDecision = useGameStore((s) => s.pendingDecision);
  const lastTryoutResult = useGameStore((s) => s.lastTryoutResult);
  useGameStore((s) => s.version);
  const decision = pendingDecision();

  return (
    <div className="px-4 py-4 flex flex-col gap-4 pb-24">
      <PlayerHeader />
      {lastTryoutResult ? (
        // A just-made tryout instantly starts the season underneath, which would
        // otherwise change pendingDecision() away from 'tryout' before the player
        // ever sees the "You Made The Team!" confirmation — show it explicitly
        // until they dismiss it (TryoutPanel clears this on Continue/Try Again).
        <TryoutPanel />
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
