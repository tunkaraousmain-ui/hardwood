// Core domain types for Hardwood. See GAME_DESIGN.md for the decisions behind
// these shapes. Kept as one file for now since the whole model is genuinely
// interlinked (player, world, and history all reference each other constantly)
// — split it if/when a section outgrows this.

export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';
export const POSITIONS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

export type WealthTier = 'poor' | 'workingClass' | 'middleClass' | 'upperMiddleClass' | 'wealthy';
export const WEALTH_TIERS: WealthTier[] = ['poor', 'workingClass', 'middleClass', 'upperMiddleClass', 'wealthy'];

/** The 8 trainable/game-visible skills, 0-99. Same shape for the player and every NPC so any two players compare directly. */
export interface Skills {
  shooting: number;
  finishing: number;
  passing: number;
  ballHandling: number;
  defense: number;
  rebounding: number;
  speed: number;
  vertical: number;
}

export const SKILL_KEYS: (keyof Skills)[] = ['shooting', 'finishing', 'passing', 'ballHandling', 'defense', 'rebounding', 'speed', 'vertical'];

export const SKILL_LABELS: Record<keyof Skills, string> = {
  shooting: 'Shooting',
  finishing: 'Finishing',
  passing: 'Passing',
  ballHandling: 'Ball Handling',
  defense: 'Defense',
  rebounding: 'Rebounding',
  speed: 'Speed',
  vertical: 'Vertical',
};

/** How much each skill counts toward a position's overall rating — a center's rebounding matters more than a point guard's. */
export const POSITION_SKILL_WEIGHTS: Record<Position, Partial<Record<keyof Skills, number>>> = {
  PG: { ballHandling: 1.4, passing: 1.3, shooting: 1.0, speed: 1.1, defense: 0.8, finishing: 0.7, rebounding: 0.4, vertical: 0.5 },
  SG: { shooting: 1.4, finishing: 1.0, ballHandling: 1.0, speed: 1.0, defense: 0.9, passing: 0.7, rebounding: 0.5, vertical: 0.7 },
  SF: { shooting: 1.0, finishing: 1.1, defense: 1.1, speed: 1.0, ballHandling: 0.8, passing: 0.8, rebounding: 0.8, vertical: 0.8 },
  PF: { rebounding: 1.3, finishing: 1.2, defense: 1.1, vertical: 1.0, shooting: 0.7, passing: 0.6, ballHandling: 0.5, speed: 0.6 },
  C: { rebounding: 1.4, finishing: 1.2, defense: 1.2, vertical: 1.1, shooting: 0.5, passing: 0.5, ballHandling: 0.3, speed: 0.4 },
};

/** Meta-attributes that aren't a basketball "skill" you can drill, but still drive the sim. 0-99 unless noted. */
export interface Attributes {
  athleticism: number;
  coordination: number;
  workEthic: number;
  confidence: number;
  /** Basketball IQ — grows mostly from real minutes played, not training. */
  basketballIq: number;
  /** 0-99 ceiling every skill is clamped under. Rolled at creation, hidden from the player as a number (shown as a qualitative scouting grade instead). */
  potential: number;
}

export type Pathway = 'usa' | 'international';

export type Level =
  | 'hs_freshman' | 'hs_sophomore' | 'hs_junior' | 'hs_senior'
  | 'college_fr' | 'college_so' | 'college_jr' | 'college_sr'
  | 'intl_academy' | 'intl_pro'
  | 'draft'
  | 'pro'
  | 'retired';

export const HS_LEVELS: Level[] = ['hs_freshman', 'hs_sophomore', 'hs_junior', 'hs_senior'];
export const COLLEGE_LEVELS: Level[] = ['college_fr', 'college_so', 'college_jr', 'college_sr'];

export type TeamDivision = 'hs' | 'college' | 'international' | 'pro';

export type ProgramTier = 'community' | 'aauTravel';
export type IntlAccessTier = 'regionalClub' | 'eliteAcademy';

export type RoleStatus = 'bench' | 'rotation' | 'starter';

export interface Injury {
  description: string;
  severity: 'minor' | 'moderate' | 'major';
  gamesRemaining: number;
  sustainedYear: number;
}

export interface SeasonStats {
  gamesPlayed: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  wins: number;
  losses: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  threesMade: number;
  threesAttempted: number;
}

export function emptySeasonStats(): SeasonStats {
  return { gamesPlayed: 0, points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, wins: 0, losses: 0, fieldGoalsMade: 0, fieldGoalsAttempted: 0, threesMade: 0, threesAttempted: 0 };
}

export interface RankingInfo {
  /** 0-99 composite score the ranking was computed from. */
  score: number;
  /** 0-100 percentile among real peers of the same age/level. */
  percentile: number;
  stars: 1 | 2 | 3 | 4 | 5;
  scope: 'conference' | 'state' | 'national';
  rank: number;
  poolSize: number;
}

export interface DraftStock {
  /** Projected round (1 = lottery-to-late first, 2 = second round, 0 = undrafted projection). */
  projectedRound: 0 | 1 | 2;
  projectedRange: string;
  score: number;
}

export interface Contract {
  teamId: string;
  teamName: string;
  yearsTotal: number;
  yearsRemaining: number;
  annualSalary: number;
  signedAge: number;
  signedYear: number;
}

export interface Endorsement {
  sponsor: string;
  annualValue: number;
  signedYear: number;
}

/** College-only NIL endorsement — kept separate from pro Endorsement so the two income streams (and the eras they belong to) never blur together. */
export interface NilDeal {
  sponsor: string;
  annualValue: number;
  signedYear: number;
}

export interface Agent {
  id: string;
  name: string;
  /** 0-99. Better agents land better contract/endorsement outcomes. */
  reputation: number;
  negotiationSkill: number;
  feePercent: number;
}

export interface ScoutInterest {
  scoutName: string;
  programName: string;
  /** 0-100, builds from real performance over time — not a one-off quote. */
  interest: number;
  lastNote: string;
}

export type AwardType = 'mvp' | 'allStarFirst' | 'allLeagueFirst' | 'allLeagueSecond' | 'championship';

export interface Award {
  year: number;
  level: Level;
  type: AwardType;
  label: string;
}

/** One entry in a player's career-long story. Rendered as the History/timeline screen. */
export interface HistoryEntry {
  year: number;
  age: number;
  level: Level;
  text: string;
  /** Highlighted entries (a big milestone) render bigger in the timeline. */
  major: boolean;
}

export type BuzzTrigger = 'breakoutGame' | 'badGame' | 'award' | 'milestone' | 'statLine';

/** A single social-media-style post about the player — the "Buzz" feed, purely reactive flavor driven by real triggers (big games, awards, milestones), not a separate simulation. */
export interface BuzzPost {
  id: string;
  platform: string;
  handle: string;
  avatar: string;
  text: string;
  likes: number;
  reposts: number;
  year: number;
  trigger: BuzzTrigger;
}

export interface Rival {
  npcId: string;
  name: string;
  /** How the rivalry started, shown the first time you meet them. */
  originText: string;
  /** Running flavor log of notable meetings, most recent last. */
  meetings: string[];
}

/** A notable teammate on the player's CURRENT roster — reassigned every time the player joins a new team (unlike Rival, which persists across the whole career). Chemistry moves with real in-game behavior: sharing the ball and winning together grows it, hero-balling and losing erodes it. */
export interface Teammate {
  npcId: string;
  name: string;
  originText: string;
  /** 0-99. */
  chemistry: number;
  /** Running flavor log of notable moments, most recent last. */
  log: string[];
}

export type TeamScheme = 'paceAndSpace' | 'grindItOut' | 'postUp' | 'runAndGun' | 'balanced';

export const TEAM_SCHEME_LABELS: Record<TeamScheme, string> = {
  paceAndSpace: 'Pace & Space',
  grindItOut: 'Grind It Out',
  postUp: 'Post-Up Heavy',
  runAndGun: 'Run & Gun',
  balanced: 'Balanced',
};

export const TEAM_SCHEME_DESCRIPTIONS: Record<TeamScheme, string> = {
  paceAndSpace: 'Spread the floor and shoot threes — rewards shooting and ball handling.',
  grindItOut: 'Half-court, defense-first basketball — rewards defense and IQ.',
  postUp: 'Feed the block and crash the glass — rewards finishing and rebounding.',
  runAndGun: 'Push every possession — rewards speed and passing.',
  balanced: "No dominant identity — doesn't especially reward or punish any style.",
};

export type HofVerdict = 'firstBallot' | 'inducted' | 'onTheBubble' | 'longShot' | 'notEnough';

export interface LegacyPillar {
  label: string;
  met: boolean;
  detail: string;
}

/** Computed once, at retirement — a real verdict off actual career totals (see legacyEngine.ts), not flavor text. */
export interface LegacyCase {
  hofPercent: number;
  verdict: HofVerdict;
  headline: string;
  pillars: LegacyPillar[];
  yearsPlayed: number;
  careerPpg: number;
  careerRpg: number;
  careerApg: number;
  championships: number;
  mvps: number;
  allLeagueCount: number;
}

/** A basketball-playing entity — used for both the player and every NPC in the world, so scouting/opponent generation and the player's own career run through identical math. */
export interface Athlete {
  id: string;
  firstName: string;
  lastName: string;
  gender: 'male' | 'female';
  age: number;
  birthYear: number;
  hometown: string;
  country: string;
  pathway: Pathway;
  positionPreference: Position;
  position: Position;
  jerseyNumber: number;
  skills: Skills;
  attributes: Attributes;
  level: Level;
  teamId: string | null;
  role: RoleStatus;
  /** -20..20 short-term coach-trust accumulator — see roleEngine.ts. Resets on every role change. */
  form: number;
  fatigue: number;
  seasonStats: SeasonStats;
  careerStats: SeasonStats;
  ranking: RankingInfo | null;
  draftStock: DraftStock | null;
  yearsPro: number;
  retired: boolean;
  injury: Injury | null;
}

export function isPlayerCharacter(a: Athlete): a is PlayerCharacter {
  return (a as PlayerCharacter).__isPlayer === true;
}

export interface PlayerCharacter extends Athlete {
  __isPlayer: true;
  appearance: {
    skinTone: string;
    hairStyle: string;
    hairColor: string;
  };
  wealthTier: WealthTier;
  /** 0-99. Grows from big performances, rankings, and awards — drives endorsement income. */
  fame: number;
  programTier: ProgramTier | null;
  intlAccessTier: IntlAccessTier | null;
  tryoutAttempts: number;
  money: number;
  contract: Contract | null;
  endorsements: Endorsement[];
  nilDeals: NilDeal[];
  agent: Agent | null;
  scoutInterests: ScoutInterest[];
  awards: Award[];
  history: HistoryEntry[];
  buzzFeed: BuzzPost[];
  rivals: Rival[];
  teammates: Teammate[];
  /** 0-99 — how much your CURRENT coach trusts you, separate from the short-term `form` role-progression accumulator. Builds slowly over a real tenure; resets to a neutral baseline whenever you join a new team/coach. Sustained low trust raises real trade risk. */
  coachTrust: number;
  /** Running flavor log of notable coach-trust swings, most recent last. */
  coachTrustLog: string[];
  /** Set once, the moment the player retires — see legacyEngine.ts. */
  legacyCase: LegacyCase | null;
  /** Which school/club/team name the player currently represents, for display (teamId already covers lookups, this survives after a team is gone from the world e.g. after graduating). */
  currentTeamName: string;
  currentSchoolName: string | null;
  /** Colleges currently offering a scholarship — see recruitingEngine.ts. Cleared once committed. */
  recruitingOffers: RecruitingOffer[];
  committedSchoolId: string | null;
  /** Set once eligible to declare for the draft; drives whether the "Declare" action is offered. */
  draftEligible: boolean;
  declaredForDraft: boolean;
  /** The team/club currently being tried out for — becomes teamId once the tryout is actually made. Null once already rostered, or between levels before the next tryout. */
  targetTeamId: string | null;
  /** Per-skill training/game-rep gains already banked since the last game played — see trainingEngine.ts. Resets every time a game is played (not seasonally), so a skill never sits "maxed" for the rest of a long season. */
  trainingGainsThisWindow: Record<string, number>;
}

export type RecruitingProgramTier = 'blueblood' | 'power' | 'midMajor' | 'juco';

export interface RecruitingOffer {
  collegeId: string;
  collegeName: string;
  tier: RecruitingProgramTier;
  scholarshipValue: number;
  /** Flavor from an actual campus visit before you commit — not just an offer number to click. */
  visitNote: string;
}

export interface Team {
  id: string;
  name: string;
  city: string;
  division: TeamDivision;
  tier: RecruitingProgramTier | 'proElite' | 'proMid' | 'proSmall' | null;
  conferenceId: string;
  wins: number;
  losses: number;
  /** Athlete ids on this roster (NPCs, or the player's own id). */
  roster: string[];
  coachName: string;
  /** 0-99, raises this team's average performance in game sim. */
  strength: number;
  /** This team's tactical identity — rewards a real subset of skills over others. See schemeEngine.ts. */
  scheme: TeamScheme;
}

export interface Conference {
  id: string;
  name: string;
  division: TeamDivision;
  teamIds: string[];
}

export interface ScheduledGame {
  id: string;
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  played: boolean;
  isRivalry: boolean;
  isPlayoff: boolean;
  playoffRound?: string;
}

export interface GameResult {
  gameId: string;
  homeScore: number;
  awayScore: number;
  winnerTeamId: string;
  playerStatline: { points: number; rebounds: number; assists: number; steals: number; blocks: number; turnovers: number } | null;
  performance: 'great' | 'good' | 'ok' | 'poor' | null;
  notableMoments: string[];
}

/** A real postseason bracket the player's team either earned a spot in or didn't — tracked round by round rather than as a full visual tree (no other bracket path needs displaying, only the player's own). */
export interface Bracket {
  currentRound: number;
  totalRounds: number;
  roundLabel: string;
  championTeamId: string | null;
  championTeamName: string | null;
  /** True once the player's own team is out (lost a round, or never qualified in the first place). */
  playerEliminated: boolean;
  /** 0-indexed seed (0 = #1 overall) the player's team earned in the field — shown persistently once the bracket starts. */
  mySeed: number;
}

export interface Season {
  year: number;
  level: Level;
  teamId: string;
  schedule: ScheduledGame[];
  results: GameResult[];
  phase: 'regular' | 'conferenceTournament' | 'playoffs' | 'offseason' | 'complete';
  madeAllStarGame: boolean;
  bracket: Bracket | null;
}

/** The whole persistent world outside the player — every league at every level, all with real named/developing rosters. */
export interface WorldState {
  year: number;
  hsConference: Conference;
  hsTeams: Team[];
  colleges: Team[];
  collegeConferenceId: string;
  proLeague: Team[];
  /** International academy/pro clubs — each roster mixes teen academy prospects (level 'intl_academy') and senior pros (level 'intl_pro') under one club, same feeder structure real European clubs use. */
  intlClubs: Team[];
  /** By athlete id — every NPC that exists anywhere in the world right now. */
  npcs: Record<string, Athlete>;
  /** This year's draft class prospects (NPC ids + the player if declared), set once draft day resolves. */
  lastDraftYear: number | null;
  lastDraftResults: DraftPickResult[];
}

export interface DraftPickResult {
  round: 1 | 2;
  pick: number;
  teamId: string;
  athleteId: string;
  isPlayer: boolean;
}

export interface GameState {
  player: PlayerCharacter;
  world: WorldState;
  season: Season | null;
  rngSeed: number;
  createdAt: number;
}
