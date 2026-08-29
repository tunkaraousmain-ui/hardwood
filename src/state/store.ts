import { create } from 'zustand';
import { nanoid } from 'nanoid';
import { createRng, type RngFn } from '../engine/rng';
import type { GameApproach, GameEvent, GameMoment, GameResultData } from '../engine/gameSimEngine';
import { playGame } from '../engine/gameSimEngine';
import type { Agent, GameState, Level, PlayerCharacter, Position, Skills } from '../engine/types';
import { createNewCareer, type CharacterCreationInput } from '../engine/characterCreation';
import { attemptTryout, type TryoutResult } from '../engine/tryoutEngine';
import { trainSkill, resetTrainingWindow, applyGameGrowth, type TrainingIntensity } from '../engine/trainingEngine';
import {
  startSeason, nextUnplayedGame, recordGameResult, seasonComplete, simulateConferenceWeek,
  simulateAbstractGame, nextLevel, beginTournament, advanceBracket,
} from '../engine/seasonEngine';
import { applyRoleProgression } from '../engine/roleEngine';
import { assignRivals, noteRivalMeeting } from '../engine/rivalsEngine';
import { generateRecruitingOffers, commitToCollege as engineCommitToCollege, joinCollegeTeam, checkAllStarInvite, maybeSignNilDeal } from '../engine/recruitingEngine';
import { declareForDraft as engineDeclare, runDraft, isDraftEligible, playerDraftResult } from '../engine/draftEngine';
import { signContract, advanceContractYear, maybeSignEndorsement } from '../engine/contractEngine';
import { advanceWorldYear } from '../engine/npcDevelopmentEngine';
import { computeRanking, computeDraftStock } from '../engine/rankingsEngine';
import { addHistory } from '../engine/historyEngine';
import { getTeam } from '../engine/worldQuery';
import { saveToSlot as dbSave, loadFromSlot as dbLoad, deleteSlot as dbDelete } from '../engine/save';
import { maybeInjureFromGame, maybeInjureFromTraining, tickInjuryRecovery } from '../engine/injuryEngine';
import { canHaveAgent, generateAgentPool, hireAgent as engineHireAgent, fireAgent as engineFireAgent } from '../engine/agentEngine';
import { updateScoutInterest } from '../engine/scoutingEngine';
import { computeSeasonAwards, computeChampionshipAward } from '../engine/awardsEngine';
import {
  shouldTriggerPostgameInterview, generateInterview, resolveInterviewResponse,
  type InterviewTrigger, type InterviewPrompt, type InterviewResponseOption,
} from '../engine/interviewEngine';
import { generateBuzzPost, pushBuzz, detectStatLineMilestone, type BuzzContext } from '../engine/buzzEngine';
import { onJoinedNewTeam, applyCoachTrust, applyTeammateChemistry, maybeTradePlayer } from '../engine/relationshipEngine';
import { maybeTriggerOffCourtEvent, resolveOffCourtEvent as resolveOffCourtEventEngine, type OffCourtEventPrompt } from '../engine/offCourtEngine';
import { computeLegacyCase } from '../engine/legacyEngine';
import type { Award } from '../engine/types';

export type ScreenId = 'menu' | 'creation' | 'home' | 'roster' | 'rankings' | 'history' | 'buzz' | 'recruiting' | 'draft' | 'proCareer';

export type PendingDecision =
  | { kind: 'tryout' }
  | { kind: 'seasonComplete' }
  | { kind: 'tournamentStart' }
  | { kind: 'recruitOrDeclare' }
  | { kind: 'returnOrDeclare' }
  | { kind: 'intlDeclareOrStay' }
  | { kind: 'mustDeclare' }
  | { kind: 'draftNight' }
  | { kind: 'proOffseason' }
  | { kind: 'none' };

interface LiveGameSession {
  generator: Generator<GameEvent, void, string>;
  event: GameEvent;
  approach: GameApproach;
  opponentTeamId: string;
}

export type TournamentReveal =
  | { qualified: false; isPro: boolean }
  | { qualified: true; isPro: boolean; seed: number; roundLabel: string; currentRound: number; totalRounds: number; opponentName: string; opponentRecord: string };

interface StoreState {
  game: GameState | null;
  screen: ScreenId;
  liveGame: LiveGameSession | null;
  lastTryoutResult: TryoutResult | null;
  lastGameResult: GameResultData | null;
  lastDraftPick: ReturnType<typeof playerDraftResult>;
  pendingInterview: InterviewPrompt | null;
  agentPool: Agent[];
  tournamentReveal: TournamentReveal | null;
  pendingOffCourtEvent: OffCourtEventPrompt | null;
  version: number;

  startNewCareer: (input: CharacterCreationInput) => void;
  setScreen: (s: ScreenId) => void;
  bump: () => void;

  runTryout: () => void;
  clearTryoutResult: () => void;

  train: (skillKey: keyof Skills, intensity: TrainingIntensity) => void;

  beginNextGame: (approach: GameApproach) => void;
  chooseMoment: (choiceId: string) => void;
  advanceMoment: () => void;
  finishGame: () => void;
  sitOutInjuredGame: () => void;

  pendingDecision: () => PendingDecision;
  continueSeason: () => void;
  startTournament: () => void;
  dismissTournamentReveal: () => void;
  ensureRecruitingOffers: () => void;
  chooseCommit: (collegeId: string) => void;
  chooseDeclare: () => void;
  chooseReturnToSchool: () => void;
  chooseStayOverseas: () => void;
  resolveDraftNight: () => void;
  retire: () => void;

  refreshAgentPool: () => void;
  hireAgent: (agentId: string) => void;
  fireAgent: () => void;

  resolveInterview: (responseId: InterviewResponseOption['id']) => void;
  dismissInterview: () => void;

  resolveOffCourtChoice: (choiceId: string) => void;

  saveToSlot: (slot: number) => Promise<void>;
  loadFromSlot: (slot: number) => Promise<void>;
  deleteSlot: (slot: number) => Promise<void>;
  exitToMenu: () => void;
}

function freshRng(seed?: number): RngFn {
  return createRng(seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9)));
}

/** Pushes one flavor post onto the player's Buzz feed off a real trigger — see buzzEngine.ts. */
function pushPlayerBuzz(rng: RngFn, game: GameState, ctx: BuzzContext): void {
  const post = generateBuzzPost(rng, game.world.year, ctx);
  game.player.buzzFeed = pushBuzz(game.player.buzzFeed, post);
}

/** Finalizes real, stat-earned awards off the season about to end — must be called while `season.year`/stats are still the just-finished season's, i.e. before startSeason() wipes seasonStats. Also fires a Buzz post for each award earned. */
function finalizeSeasonAwards(rng: RngFn, game: GameState): Award[] {
  if (!game.season) return [];
  const awards = computeSeasonAwards(rng, game.world, game.player, game.season.year);
  for (const award of awards) {
    pushPlayerBuzz(rng, game, { trigger: 'award', playerName: game.player.firstName, awardLabel: award.label });
  }
  return awards;
}

/** Builds the "who's next" reveal shown at tournament qualification and after every round win — reads the freshly-appended bracket game off the schedule, so call this right after beginTournament()/advanceBracket() append one. */
function buildTournamentReveal(game: GameState): TournamentReveal | null {
  const bracket = game.season?.bracket;
  if (!bracket || !game.season) return null;
  const scheduled = nextUnplayedGame(game.season);
  if (!scheduled) return null;
  const opponentId = scheduled.homeTeamId === game.player.teamId ? scheduled.awayTeamId : scheduled.homeTeamId;
  const opponent = getTeam(game.world, opponentId);
  if (!opponent) return null;
  return {
    qualified: true,
    isPro: game.player.level === 'pro',
    seed: bracket.mySeed,
    roundLabel: bracket.roundLabel,
    currentRound: bracket.currentRound,
    totalRounds: bracket.totalRounds,
    opponentName: opponent.name,
    opponentRecord: `${opponent.wins}-${opponent.losses}`,
  };
}

export const useGameStore = create<StoreState>((set, get) => ({
  game: null,
  screen: 'menu',
  liveGame: null,
  lastTryoutResult: null,
  lastGameResult: null,
  lastDraftPick: null,
  pendingInterview: null,
  agentPool: [],
  tournamentReveal: null,
  pendingOffCourtEvent: null,
  version: 0,

  bump: () => set((s) => ({ version: s.version + 1 })),
  setScreen: (screen) => set({ screen }),

  startNewCareer: (input) => {
    const rng = freshRng();
    const currentYear = 2026;
    const game = createNewCareer(rng, input, currentYear);
    set({ game, screen: 'home', liveGame: null, lastTryoutResult: null, lastGameResult: null, pendingInterview: null, agentPool: [], tournamentReveal: null, pendingOffCourtEvent: null, version: get().version + 1 });
  },

  runTryout: () => {
    const { game } = get();
    if (!game) return;
    const rng = freshRng(game.rngSeed + game.player.tryoutAttempts);
    const result = attemptTryout(rng, game.player, game.world);
    if (result?.made) {
      assignRivals(rng, game.world, game.player);
      onJoinedNewTeam(rng, game.world, game.player);
      const rivalTeamId = game.player.rivals[0] ? (game.world.npcs[game.player.rivals[0].npcId]?.teamId ?? null) : null;
      game.season = startSeason(rng, game.world, game.player, rivalTeamId);
    }
    set({ lastTryoutResult: result, version: get().version + 1 });
  },
  clearTryoutResult: () => set({ lastTryoutResult: null }),

  train: (skillKey, intensity) => {
    const { game } = get();
    if (!game || game.player.injury) return;
    const rng = freshRng();
    trainSkill(rng, game.player, skillKey, intensity);
    maybeInjureFromTraining(rng, game.player, game.world.year, intensity);
    set({ version: get().version + 1 });
  },

  beginNextGame: (approach) => {
    const { game } = get();
    if (!game || !game.season || game.player.injury) return;
    const scheduled = nextUnplayedGame(game.season);
    if (!scheduled) return;
    const isHome = scheduled.homeTeamId === game.player.teamId;
    const opponentTeamId = isHome ? scheduled.awayTeamId : scheduled.homeTeamId;
    const opponent = getTeam(game.world, opponentTeamId);
    const playerTeam = getTeam(game.world, game.player.teamId);
    if (!opponent || !playerTeam) return;
    const rng = freshRng();
    const generator = playGame(rng, game.world, game.player, playerTeam, opponent, isHome, approach);
    const first = generator.next();
    if (first.done) return;
    set({ liveGame: { generator, event: first.value, approach, opponentTeamId }, version: get().version + 1 });
  },

  chooseMoment: (choiceId) => {
    const { liveGame } = get();
    if (!liveGame) return;
    const next = liveGame.generator.next(choiceId);
    if (next.done) return;
    set({ liveGame: { ...liveGame, event: next.value }, version: get().version + 1 });
  },

  advanceMoment: () => {
    const { liveGame } = get();
    if (!liveGame || liveGame.event.type !== 'outcome') return;
    const next = liveGame.generator.next('');
    if (next.done) return;
    set({ liveGame: { ...liveGame, event: next.value }, version: get().version + 1 });
  },

  finishGame: () => {
    const { game, liveGame } = get();
    if (!game || !game.season || !liveGame || liveGame.event.type !== 'done') return;
    const result = liveGame.event.result;
    const scheduled = nextUnplayedGame(game.season);
    if (!scheduled) return;

    const rng = freshRng();
    const isHome = scheduled.homeTeamId === game.player.teamId;
    const won = isHome ? result.homeScore > result.awayScore : result.awayScore > result.homeScore;

    resetTrainingWindow(game.player);
    recordGameResult(game.world, game.player, game.season, scheduled, result.homeScore, result.awayScore, result.box, result.performance, result.log);

    const prevRole = game.player.role;
    applyRoleProgression(game.player, result.performance, game.world.year);
    const playerTeam = getTeam(game.world, game.player.teamId);
    if (playerTeam) {
      applyCoachTrust(game.player, playerTeam, result);
      applyTeammateChemistry(game.player, result);
    }
    noteRivalMeeting(game.player, liveGame.opponentTeamId, game.world, won, result.box.points);
    game.player.fame = Math.min(99, game.player.fame + (result.performance === 'great' ? 3 : result.performance === 'good' ? 1 : 0));
    game.player.ranking = computeRanking(game.player);
    if (isDraftEligible(game.player)) game.player.draftStock = computeDraftStock(game.player);

    applyGameGrowth(rng, game.player, result.performance);
    // Injury risk reads the fatigue the player actually carried INTO this game — resolve it
    // before recovery below wipes that signal away.
    maybeInjureFromGame(rng, game.player, game.world.year);
    // Days of rest between games clear most fatigue back out — a hard training window before
    // tipoff still costs you that game, but it doesn't snowball forever (see trainingEngine.ts).
    game.player.fatigue = Math.round(game.player.fatigue * 0.25);
    updateScoutInterest(rng, game.player);
    maybeSignNilDeal(rng, game.world, game.player);

    let interview: { trigger: InterviewTrigger; milestoneKind?: 'draft' | 'firstStart' | 'championship' } | null = null;
    const postgameTrigger = shouldTriggerPostgameInterview(game.player.fame, result.performance);
    if (postgameTrigger) interview = { trigger: postgameTrigger };
    if (prevRole !== 'starter' && game.player.role === 'starter') {
      interview = { trigger: 'milestone', milestoneKind: 'firstStart' };
      pushPlayerBuzz(rng, game, { trigger: 'milestone', playerName: game.player.firstName, milestoneKind: 'firstStart', teamName: game.player.currentTeamName });
    }

    // One Buzz post per game, most-newsworthy angle wins — a real stat-line milestone beats
    // a generic "great game" note, which beats a rough-night dig.
    const statMilestone = detectStatLineMilestone(result.box);
    if (statMilestone) {
      pushPlayerBuzz(rng, game, { trigger: 'statLine', playerName: game.player.firstName, points: result.box.points, rebounds: result.box.rebounds, assists: result.box.assists, kind: statMilestone });
    } else if (result.performance === 'great') {
      pushPlayerBuzz(rng, game, { trigger: 'breakoutGame', playerName: game.player.firstName, points: result.box.points, rebounds: result.box.rebounds, assists: result.box.assists, won: result.won });
    } else if (postgameTrigger === 'badGame') {
      pushPlayerBuzz(rng, game, { trigger: 'badGame', playerName: game.player.firstName, points: result.box.points });
    }

    let tournamentReveal: TournamentReveal | null = null;
    if (scheduled.isPlayoff && game.season.bracket) {
      advanceBracket(rng, game.world, game.player, game.season, scheduled, won);
      if (game.season.phase === 'offseason') {
        finalizeSeasonAwards(rng, game);
        if (game.season.bracket.championTeamId === game.player.teamId) {
          const team = getTeam(game.world, game.player.teamId);
          if (team) computeChampionshipAward(game.player, game.season.year, team, team.id);
          interview = { trigger: 'milestone', milestoneKind: 'championship' };
          pushPlayerBuzz(rng, game, { trigger: 'milestone', playerName: game.player.firstName, milestoneKind: 'championship', teamName: game.player.currentTeamName });
        }
      } else if (won) {
        // Advanced to a fresh round — line up the next reveal for after this result card.
        tournamentReveal = buildTournamentReveal(game);
      }
    }

    simulateConferenceWeek(freshRng(), game.world, game.season, scheduled.week);

    const pendingInterview = interview ? generateInterview(rng, interview.trigger, interview.milestoneKind) : null;
    set({ liveGame: null, lastGameResult: result, pendingInterview, tournamentReveal, version: get().version + 1 });
  },

  sitOutInjuredGame: () => {
    const { game } = get();
    if (!game || !game.season) return;
    const scheduled = nextUnplayedGame(game.season);
    if (!scheduled) return;
    const homeTeam = getTeam(game.world, scheduled.homeTeamId);
    const awayTeam = getTeam(game.world, scheduled.awayTeamId);
    if (!homeTeam || !awayTeam) return;
    const rng = freshRng();
    const { homeScore, awayScore } = simulateAbstractGame(rng, homeTeam, awayTeam);
    recordGameResult(game.world, game.player, game.season, scheduled, homeScore, awayScore, null, null, []);

    let tournamentReveal: TournamentReveal | null = null;
    if (scheduled.isPlayoff && game.season.bracket) {
      const won = scheduled.homeTeamId === game.player.teamId ? homeScore > awayScore : awayScore > homeScore;
      advanceBracket(rng, game.world, game.player, game.season, scheduled, won);
      if (game.season.phase === 'offseason') {
        finalizeSeasonAwards(rng, game);
        if (game.season.bracket.championTeamId === game.player.teamId) {
          const team = getTeam(game.world, game.player.teamId);
          if (team) computeChampionshipAward(game.player, game.season.year, team, team.id);
        }
      } else if (won) {
        tournamentReveal = buildTournamentReveal(game);
      }
    }

    simulateConferenceWeek(freshRng(), game.world, game.season, scheduled.week);
    tickInjuryRecovery(game.player, 1);
    // A full off day resting the injury clears fatigue out even more than a normal game would.
    game.player.fatigue = Math.round(game.player.fatigue * 0.1);
    set({ tournamentReveal, version: get().version + 1 });
  },

  pendingDecision: () => {
    const { game } = get();
    if (!game) return { kind: 'none' };
    const p = game.player;
    if (p.retired) return { kind: 'none' };
    if (!p.teamId) return { kind: 'tryout' };
    if (!game.season) return { kind: 'none' };
    if (!seasonComplete(game.season)) return { kind: 'none' };

    if (game.season.phase === 'regular' && (p.level.startsWith('hs_') || p.level.startsWith('college') || p.level === 'pro')) {
      return { kind: 'tournamentStart' };
    }

    if (p.pathway === 'usa') {
      if (p.level === 'hs_freshman' || p.level === 'hs_sophomore' || p.level === 'hs_junior') return { kind: 'seasonComplete' };
      if (p.level === 'hs_senior') return p.declaredForDraft ? { kind: 'draftNight' } : { kind: 'recruitOrDeclare' };
      if (p.level.startsWith('college')) {
        if (p.declaredForDraft) return { kind: 'draftNight' };
        if (p.level === 'college_sr') return { kind: 'mustDeclare' };
        return { kind: 'returnOrDeclare' };
      }
      if (p.level === 'pro') return { kind: 'proOffseason' };
    } else {
      if (p.level === 'intl_academy') return { kind: 'seasonComplete' };
      if (p.level === 'intl_pro') return p.declaredForDraft ? { kind: 'draftNight' } : { kind: 'intlDeclareOrStay' };
      if (p.level === 'pro') return { kind: 'proOffseason' };
    }
    return { kind: 'none' };
  },

  startTournament: () => {
    const { game } = get();
    if (!game || !game.season) return;
    const rng = freshRng();
    const isPro = game.player.level === 'pro';
    beginTournament(rng, game.world, game.player, game.season, isPro);
    let tournamentReveal: TournamentReveal;
    if (game.season.phase === 'offseason') {
      finalizeSeasonAwards(rng, game);
      tournamentReveal = { qualified: false, isPro };
    } else {
      tournamentReveal = buildTournamentReveal(game) ?? { qualified: false, isPro };
    }
    set({ tournamentReveal, version: get().version + 1 });
  },
  dismissTournamentReveal: () => set({ tournamentReveal: null }),

  continueSeason: () => {
    const { game } = get();
    if (!game) return;
    const rng = freshRng();
    const p = game.player;
    const rivalOpponentTeamId = () => (p.rivals[0] ? (game.world.npcs[p.rivals[0].npcId]?.teamId ?? null) : null);

    if (p.level === 'pro') {
      const team = getTeam(game.world, p.teamId);
      if (team) advanceContractYear(rng, game.world, p, team);
      maybeSignEndorsement(rng, game.world, p);
      maybeTradePlayer(rng, game.world, p);
      p.age += 1;
      advanceWorldYear(rng, game.world, p);
      resetTrainingWindow(p);
      game.season = startSeason(rng, game.world, p, rivalOpponentTeamId());
      const pendingOffCourtEvent = maybeTriggerOffCourtEvent(rng, p);
      set({ pendingOffCourtEvent, version: get().version + 1 });
      return;
    }

    if (p.pathway === 'international' && p.level === 'intl_academy') {
      finalizeSeasonAwards(rng, game);
      p.age += 1;
      advanceWorldYear(rng, game.world, p);
      resetTrainingWindow(p);
      if (p.age >= 19) {
        p.level = 'intl_pro';
        p.role = 'bench';
        p.form = 0;
        addHistory(p, game.world.year, `${p.firstName} was promoted to the senior professional roster.`, true);
      }
      game.season = startSeason(rng, game.world, p, rivalOpponentTeamId());
      set({ version: get().version + 1 });
      return;
    }

    // HS freshman/sophomore/junior — the only remaining case continueSeason() handles,
    // auto-advancing a grade with no decision required (see pendingDecision()).
    finalizeSeasonAwards(rng, game);
    const next = nextLevel(p.level);
    p.age += 1;
    advanceWorldYear(rng, game.world, p);
    resetTrainingWindow(p);
    if (next) p.level = next;
    game.season = startSeason(rng, game.world, p, rivalOpponentTeamId());
    if (checkAllStarInvite(p) && game.season) game.season.madeAllStarGame = true;
    set({ version: get().version + 1 });
  },

  resolveOffCourtChoice: (choiceId) => {
    const { game, pendingOffCourtEvent } = get();
    if (!game || !pendingOffCourtEvent) return;
    resolveOffCourtEventEngine(game.player, pendingOffCourtEvent, choiceId, game.world.year);
    set({ pendingOffCourtEvent: null, version: get().version + 1 });
  },

  ensureRecruitingOffers: () => {
    const { game } = get();
    if (!game || game.player.recruitingOffers.length > 0 || game.player.committedSchoolId) return;
    const rng = freshRng();
    generateRecruitingOffers(rng, game.world, game.player);
    set({ version: get().version + 1 });
  },

  chooseCommit: (collegeId) => {
    const { game } = get();
    if (!game) return;
    if (!engineCommitToCollege(game.world, game.player, collegeId)) return;
    joinCollegeTeam(game.world, game.player);
    const rng = freshRng();
    onJoinedNewTeam(rng, game.world, game.player);
    game.player.age += 1;
    advanceWorldYear(rng, game.world, game.player);
    resetTrainingWindow(game.player);
    game.season = startSeason(rng, game.world, game.player, null);
    set({ version: get().version + 1 });
  },

  chooseDeclare: () => {
    const { game } = get();
    if (!game) return;
    engineDeclare(game.player, game.world.year);
    set({ version: get().version + 1 });
  },

  chooseReturnToSchool: () => {
    const { game } = get();
    if (!game) return;
    const rng = freshRng();
    const next = nextLevel(game.player.level);
    game.player.age += 1;
    advanceWorldYear(rng, game.world, game.player);
    resetTrainingWindow(game.player);
    if (next) game.player.level = next;
    game.season = startSeason(rng, game.world, game.player, null);
    const pendingOffCourtEvent = maybeTriggerOffCourtEvent(rng, game.player);
    set({ pendingOffCourtEvent, version: get().version + 1 });
  },

  chooseStayOverseas: () => {
    const { game } = get();
    if (!game) return;
    const rng = freshRng();
    finalizeSeasonAwards(rng, game);
    game.player.yearsPro += 1;
    game.player.money += 40000;
    game.player.age += 1;
    advanceWorldYear(rng, game.world, game.player);
    addHistory(game.player, game.world.year, `${game.player.firstName} chose to stay overseas for another season.`, false);
    resetTrainingWindow(game.player);
    game.season = startSeason(rng, game.world, game.player, null);
    const pendingOffCourtEvent = maybeTriggerOffCourtEvent(rng, game.player);
    set({ pendingOffCourtEvent, version: get().version + 1 });
  },

  resolveDraftNight: () => {
    const { game } = get();
    if (!game) return;
    const rng = freshRng();
    if (!game.world.lastDraftYear || game.world.lastDraftYear !== game.world.year) {
      runDraft(rng, game.world, game.player);
    }
    const pick = playerDraftResult(game.world, game.player);
    let pendingInterview: InterviewPrompt | null = null;
    if (game.player.teamId) {
      game.player.level = 'pro';
      game.player.role = 'bench';
      game.player.form = 0;
      game.player.age += 1;
      advanceWorldYear(rng, game.world, game.player);
      const team = getTeam(game.world, game.player.teamId);
      if (team) signContract(rng, game.world, game.player, team);
      onJoinedNewTeam(rng, game.world, game.player);
      resetTrainingWindow(game.player);
      game.season = startSeason(rng, game.world, game.player, null);
      pendingInterview = generateInterview(rng, 'milestone', 'draft');
      pushPlayerBuzz(rng, game, { trigger: 'milestone', playerName: game.player.firstName, milestoneKind: 'draft', teamName: game.player.currentTeamName });
    }
    set({ lastDraftPick: pick, pendingInterview, version: get().version + 1 });
  },

  retire: () => {
    const { game } = get();
    if (!game) return;
    game.player.retired = true;
    game.player.legacyCase = computeLegacyCase(game.player);
    addHistory(game.player, game.world.year, `${game.player.firstName} announced their retirement from professional basketball — ${game.player.legacyCase.headline}.`, true);
    set({ version: get().version + 1 });
  },

  refreshAgentPool: () => {
    const { game } = get();
    if (!game || !canHaveAgent(game.player)) return;
    const rng = freshRng();
    set({ agentPool: generateAgentPool(rng, 5), version: get().version + 1 });
  },

  hireAgent: (agentId) => {
    const { game, agentPool } = get();
    if (!game) return;
    const agent = agentPool.find((a) => a.id === agentId);
    if (!agent) return;
    engineHireAgent(game.player, agent, game.world.year);
    set({ version: get().version + 1 });
  },

  fireAgent: () => {
    const { game } = get();
    if (!game) return;
    engineFireAgent(game.player, game.world.year);
    set({ version: get().version + 1 });
  },

  resolveInterview: (responseId) => {
    const { game, pendingInterview } = get();
    if (!game || !pendingInterview) return;
    resolveInterviewResponse(game.player, pendingInterview, responseId, game.world.year);
    set({ pendingInterview: null, version: get().version + 1 });
  },
  dismissInterview: () => set({ pendingInterview: null }),

  saveToSlot: async (slot) => {
    const { game } = get();
    if (!game) return;
    await dbSave(slot, game);
  },
  loadFromSlot: async (slot) => {
    const loaded = await dbLoad(slot);
    if (!loaded) return;
    set({ game: loaded, screen: 'home', liveGame: null, lastTryoutResult: null, lastGameResult: null, pendingInterview: null, agentPool: [], tournamentReveal: null, pendingOffCourtEvent: null, version: get().version + 1 });
  },
  deleteSlot: async (slot) => {
    await dbDelete(slot);
  },
  exitToMenu: () => set({ game: null, screen: 'menu', liveGame: null }),
}));

export function newAthleteId(): string {
  return nanoid(10);
}

export type { GameMoment, GameApproach, GameResultData, Level, PlayerCharacter, Position };
