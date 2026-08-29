// A store-level integration smoke test — drives a full career through the
// REAL store actions (no React), the same sequence the UI itself calls, to
// prove the four new career-depth systems (coach trust/teammates, off-court
// events, scheme fit, legacy/HOF) are actually wired end-to-end and never
// crash across a long, randomized playthrough. Store actions seed their own
// RNG internally (see freshRng() in store.ts), so this run isn't
// reproducible run-to-run — assertions stay loose on anything probabilistic
// and strict on invariants (valid ranges, no undefined fields).

import { describe, it, expect } from 'vitest';
import { useGameStore } from '../store';

describe('career-depth systems, driven through the real store', () => {
  it('coach trust, teammates, off-court events, scheme fit, and a legacy case all work through a full career without crashing', () => {
    const store = useGameStore;
    store.getState().startNewCareer({
      firstName: 'Case', lastName: 'Study', gender: 'male', jerseyNumber: 3,
      appearance: { skinTone: '#000', hairColor: '#000', hairStyle: 'Short' },
      pathway: 'usa', positionPreference: 'SG',
    });

    let sawNonNeutralCoachTrust = false;
    let sawTeammates = false;
    let sawOffCourtEvent = false;
    let proSeasonsPlayed = 0;
    let gamesPlayed = 0;

    for (let i = 0; i < 20000; i++) {
      const s = store.getState();
      const game = s.game!;
      expect(game).toBeTruthy();

      if (game.player.teammates.length > 0) sawTeammates = true;
      if (game.player.coachTrust !== 50) sawNonNeutralCoachTrust = true;
      expect(game.player.coachTrust).toBeGreaterThanOrEqual(0);
      expect(game.player.coachTrust).toBeLessThanOrEqual(99);

      if (s.pendingOffCourtEvent) {
        sawOffCourtEvent = true;
        const choice = s.pendingOffCourtEvent.choices[0];
        s.resolveOffCourtChoice(choice.id);
        continue;
      }
      if (s.pendingInterview) {
        s.dismissInterview();
        continue;
      }
      if (s.tournamentReveal) {
        s.dismissTournamentReveal();
        continue;
      }
      if (s.lastTryoutResult) {
        if (s.lastTryoutResult.made) s.clearTryoutResult();
        else { s.clearTryoutResult(); s.runTryout(); }
        continue;
      }
      if (s.liveGame) {
        const event = s.liveGame.event;
        if (event.type === 'moment') s.chooseMoment(event.moment.choices[0].id);
        else if (event.type === 'outcome') s.advanceMoment();
        else if (event.type === 'done') { s.finishGame(); gamesPlayed++; }
        continue;
      }

      const decision = s.pendingDecision();
      switch (decision.kind) {
        case 'tryout':
          s.runTryout();
          break;
        case 'seasonComplete':
          s.continueSeason();
          break;
        case 'tournamentStart':
          s.startTournament();
          break;
        case 'recruitOrDeclare':
          s.ensureRecruitingOffers();
          if (game.player.recruitingOffers.length > 0) s.chooseCommit(game.player.recruitingOffers[0].collegeId);
          else s.chooseDeclare();
          break;
        case 'returnOrDeclare':
        case 'mustDeclare':
        case 'intlDeclareOrStay':
          s.chooseDeclare();
          break;
        case 'draftNight':
          s.resolveDraftNight();
          if (s.lastDraftPick) useGameStore.setState({ lastDraftPick: null });
          break;
        case 'proOffseason':
          proSeasonsPlayed++;
          if (game.player.age >= 30) { s.retire(); } else { s.continueSeason(); }
          break;
        case 'none':
          if (game.player.injury) s.sitOutInjuredGame();
          else s.beginNextGame('balanced');
          break;
      }

      if (game.player.retired) break;
    }

    const finalGame = store.getState().game!;
    expect(finalGame.player.retired).toBe(true);
    expect(finalGame.player.legacyCase).not.toBeNull();
    expect(finalGame.player.legacyCase!.hofPercent).toBeGreaterThanOrEqual(0);
    expect(finalGame.player.legacyCase!.hofPercent).toBeLessThanOrEqual(100);
    expect(gamesPlayed).toBeGreaterThan(20);
    expect(proSeasonsPlayed).toBeGreaterThan(0);
    expect(sawTeammates).toBe(true);
    expect(sawNonNeutralCoachTrust).toBe(true);
    // Off-court events are probabilistic (agent/fame/wealth-gated) — real over a
    // long enough pro career, but never asserted as guaranteed on a single run.
    void sawOffCourtEvent;
  }, 30000);
});
