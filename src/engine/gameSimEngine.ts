// The whole game is simulated — a "background" box score built from every
// realistic touch a player at this role would get, with the personally-
// controlled key moments as a real subset of those same touches (not extra
// points layered on top). Moment count scales with role, so a bench player
// getting 2-3 personal moments in a 6-10 touch game is EXACTLY why their box
// score stays modest — it's their real playing time, not a broken formula.

import type { RngFn } from './rng';
import { chance, clamp, randInt } from './rng';
import type { Athlete, PlayerCharacter, Position, Skills, Team, WorldState } from './types';
import { getAthlete } from './worldQuery';
import { schemeFitSuccessBonus } from './schemeEngine';

export type GameApproach = 'aggressive' | 'playmaker' | 'lockdown' | 'balanced';

export const APPROACHES: { id: GameApproach; label: string; description: string }[] = [
  { id: 'aggressive', label: 'Score First', description: 'Hunt your own shot every chance you get.' },
  { id: 'playmaker', label: 'Run the Offense', description: 'Set up your teammates, look for the extra pass.' },
  { id: 'lockdown', label: 'Lock In on D', description: 'Focus on defense and hustle plays.' },
  { id: 'balanced', label: 'Play Balanced', description: 'A bit of everything, read the game as it comes.' },
];

type MomentContext = 'offense' | 'defense';
type StatEffect = 'shot2' | 'shot3' | 'assist' | 'rebound' | 'foulShots' | 'steal' | 'block' | 'contain';

interface ChoiceDef {
  id: string;
  label: string;
  icon: string;
  context: MomentContext;
  skillKey: keyof Skills;
  basePct: number;
  effect: StatEffect;
}

const OFFENSE_CHOICES_BY_POSITION: Record<Position, ChoiceDef[]> = {
  PG: [
    { id: 'pullup', label: 'Pull-Up Jumper', icon: '🎯', context: 'offense', skillKey: 'shooting', basePct: 44, effect: 'shot2' },
    { id: 'drive', label: 'Drive to the Rim', icon: '🏀', context: 'offense', skillKey: 'finishing', basePct: 50, effect: 'shot2' },
    { id: 'dish', label: 'Dish to the Open Man', icon: '🤝', context: 'offense', skillKey: 'passing', basePct: 66, effect: 'assist' },
  ],
  SG: [
    { id: 'catchshoot', label: 'Catch & Shoot 3', icon: '🎯', context: 'offense', skillKey: 'shooting', basePct: 38, effect: 'shot3' },
    { id: 'closeout', label: 'Attack the Closeout', icon: '🏀', context: 'offense', skillKey: 'finishing', basePct: 48, effect: 'shot2' },
    { id: 'corner', label: 'Find the Corner', icon: '🤝', context: 'offense', skillKey: 'passing', basePct: 62, effect: 'assist' },
  ],
  SF: [
    { id: 'midrange', label: 'Midrange Pull-Up', icon: '🎯', context: 'offense', skillKey: 'shooting', basePct: 42, effect: 'shot2' },
    { id: 'slash', label: 'Slash to the Basket', icon: '🏀', context: 'offense', skillKey: 'finishing', basePct: 49, effect: 'shot2' },
    { id: 'swing', label: 'Swing the Ball', icon: '🤝', context: 'offense', skillKey: 'passing', basePct: 64, effect: 'assist' },
  ],
  PF: [
    { id: 'postup', label: 'Post Up', icon: '💪', context: 'offense', skillKey: 'finishing', basePct: 47, effect: 'shot2' },
    { id: 'putback', label: 'Crash for the Putback', icon: '🔁', context: 'offense', skillKey: 'rebounding', basePct: 45, effect: 'rebound' },
    { id: 'kickout', label: 'Kick Out', icon: '🤝', context: 'offense', skillKey: 'passing', basePct: 60, effect: 'assist' },
  ],
  C: [
    { id: 'backdown', label: 'Back-Down Post Move', icon: '💪', context: 'offense', skillKey: 'finishing', basePct: 49, effect: 'shot2' },
    { id: 'orb', label: 'Offensive Rebound Putback', icon: '🔁', context: 'offense', skillKey: 'rebounding', basePct: 47, effect: 'rebound' },
    { id: 'roll', label: 'Roll to the Rim', icon: '🏀', context: 'offense', skillKey: 'finishing', basePct: 46, effect: 'shot2' },
  ],
};

const DRAW_FOUL: ChoiceDef = { id: 'foul', label: 'Attack & Draw the Foul', icon: '🎁', context: 'offense', skillKey: 'finishing', basePct: 42, effect: 'foulShots' };

const DEFENSE_CHOICES: ChoiceDef[] = [
  { id: 'lockup', label: 'Lock Up the Matchup', icon: '🛡️', context: 'defense', skillKey: 'defense', basePct: 58, effect: 'contain' },
  { id: 'gamble', label: 'Gamble for the Steal', icon: '⚡', context: 'defense', skillKey: 'defense', basePct: 34, effect: 'steal' },
  { id: 'help', label: 'Protect the Rim', icon: '🚫', context: 'defense', skillKey: 'defense', basePct: 40, effect: 'block' },
];

/** How many real offensive touches (shot/pass attempts where the player is the focal point) a player at this role gets across a full game — this, not the formula, is what should separate bench PPG from starter PPG. Offense and defense are separate possessions in real basketball (playing D doesn't cost you a shot attempt), so this is NOT shared with defensiveTouchesForRole below. */
export function touchesForRole(role: 'bench' | 'rotation' | 'starter'): number {
  return role === 'starter' ? 16 : role === 'rotation' ? 9 : 4;
}

/** Standout defensive possessions (a real lockup/steal-gamble/rim-protection attempt) — additive to, not carved out of, the offensive touch budget above. */
export function defensiveTouchesForRole(role: 'bench' | 'rotation' | 'starter'): number {
  return role === 'starter' ? 8 : role === 'rotation' ? 5 : 3;
}

/** How many of those combined touches the player personally resolves as an interactive key moment — the rest happen in the simulated background. */
export function personalMomentCount(role: 'bench' | 'rotation' | 'starter'): number {
  return role === 'starter' ? 9 : role === 'rotation' ? 5 : 3;
}

export interface MomentChoiceInfo {
  id: string;
  label: string;
  icon: string;
  successChance: number;
}

export interface GameMoment {
  index: number;
  total: number;
  quarter: number;
  clockLabel: string;
  scoreGapLabel: string;
  defenderName: string;
  situationLabel: string;
  situationBody: string;
  choices: MomentChoiceInfo[];
}

/** One field-goal attempt's court location, for the post-game shot chart — a stylized half-court (x: 0-100 baseline to baseline, y: 0-47 hoop to half-court), not a literal simulated trajectory. Free throws aren't shots on the chart, so foulShots/assist/rebound(non-putback)/steal/block/contain never add one. */
export interface ShotAttempt {
  x: number;
  y: number;
  made: boolean;
  value: 2 | 3;
}

export interface GameBoxLine {
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  threesMade: number;
  threesAttempted: number;
  shots: ShotAttempt[];
}

function emptyBox(): GameBoxLine {
  return { points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fieldGoalsMade: 0, fieldGoalsAttempted: 0, threesMade: 0, threesAttempted: 0, shots: [] };
}

export interface GameResultData {
  homeScore: number;
  awayScore: number;
  won: boolean;
  box: GameBoxLine;
  performance: 'great' | 'good' | 'ok' | 'poor';
  log: string[];
  rating: number;
  playerOfTheGame: boolean;
}

/** A real, single post-game grade — same shape as a box-score game-score formula (points, efficiency, boards, dimes, D, care of the ball), scaled to a familiar 0-10 and nudged by the result. */
function computeGameRating(box: GameBoxLine, won: boolean): number {
  const missedFg = box.fieldGoalsAttempted - box.fieldGoalsMade;
  const gameScore = box.points + box.rebounds * 0.7 + box.assists * 0.7 + box.steals * 1.7 + box.blocks * 1.7 - box.turnovers - missedFg * 0.5;
  const rating = 2.5 + gameScore / 7 + (won ? 0.4 : -0.2);
  return clamp(Math.round(rating * 10) / 10, 0, 10);
}

export interface MomentOutcome {
  label: string;
  icon: string;
  succeeded: boolean;
  pointsScored: number;
  log: string;
  scoreGapLabel: string;
  runningPoints: number;
}

export type GameEvent = { type: 'moment'; moment: GameMoment } | { type: 'outcome'; outcome: MomentOutcome } | { type: 'done'; result: GameResultData };

function approachSkillWeight(approach: GameApproach, choice: ChoiceDef): number {
  if (approach === 'aggressive' && (choice.effect === 'shot2' || choice.effect === 'shot3' || choice.effect === 'foulShots')) return 1.15;
  if (approach === 'playmaker' && choice.effect === 'assist') return 1.2;
  if (approach === 'lockdown' && choice.context === 'defense') return 1.25;
  return 1;
}

function pickOffenseChoices(position: Position, approach: GameApproach): ChoiceDef[] {
  const base = OFFENSE_CHOICES_BY_POSITION[position];
  const includeFoul = approach !== 'lockdown';
  return includeFoul ? [...base, DRAW_FOUL] : base;
}

/** Approach shifts a few touches between offense and defense on top of the role's base split — hunting your shot means a few extra offensive touches at the cost of a couple defensive ones, and vice versa for locking in on D. */
function approachTouchShift(approach: GameApproach): number {
  if (approach === 'aggressive') return 3;
  if (approach === 'lockdown') return -3;
  return 0;
}

function findPrimaryDefender(world: WorldState, player: PlayerCharacter, opponent: Team): Athlete | null {
  const roster = opponent.roster.map((id) => getAthlete(world, player, id)).filter((a): a is Athlete => !!a);
  if (roster.length === 0) return null;
  return roster.reduce((best, a) => (a.skills.defense > best.skills.defense ? a : best), roster[0]);
}

function clockLabelFor(rng: RngFn, quarter: number): string {
  const minutes = randInt(rng, 0, 11);
  const seconds = randInt(rng, 0, 59);
  return `${minutes}:${String(seconds).padStart(2, '0')} left in the ${['1st', '2nd', '3rd', '4th'][quarter - 1]}`;
}

function scoreGapLabel(myScore: number, oppScore: number): string {
  const gap = myScore - oppScore;
  if (gap === 0) return 'Tied';
  return gap > 0 ? `Up ${gap}` : `Down ${-gap}`;
}

interface TouchResult {
  choice: ChoiceDef;
  succeeded: boolean;
  pointsScored: number;
  log: string;
}

/** The one success-chance formula every touch resolves against — shared by the UI's choice preview, background auto-selection, and the actual outcome roll, so what a player sees is exactly what's simulated. `fitBonus` is the small, bounded team-scheme fit nudge (see schemeEngine.ts) — real, but never dominant next to actual skill. */
function computeSuccessChance(player: PlayerCharacter, choice: ChoiceDef, opponentStrength: number, defenderSkill: number, momentum: number, approach: GameApproach, fitBonus = 0): number {
  const skillVal = player.skills[choice.skillKey];
  const weight = approachSkillWeight(approach, choice);
  const oppFactor = choice.context === 'defense' ? opponentStrength : defenderSkill;
  return clamp(Math.round((choice.basePct + (skillVal - oppFactor) / 2.2) * weight + player.attributes.confidence / 14 - player.fatigue / 9 + momentum / 3 + fitBonus), 8, 95);
}

/** Realistic points-per-attempt for each effect — used to weigh a choice by actual scoring value, not raw success chance (a 66%-to-complete pass is not "better" than a 45%-to-make three the way raw percentage alone would suggest). Assists get a real, non-zero weight so playmaking stays part of the mix, just not treated as worth more than it is to YOUR own box score. */
function pointValueEstimate(choice: ChoiceDef): number {
  switch (choice.effect) {
    case 'shot2': return 2;
    case 'shot3': return 3;
    case 'foulShots': return 1.56;
    case 'rebound': return 1;
    case 'assist': return 1.3;
    case 'steal': return 2;
    case 'block': return 2;
    case 'contain': return 1;
    default: return 0;
  }
}

/** A competent rostered player doesn't deliberately pick their worst option — background (non-personal) touches pick by expected scoring value (successChance × realistic point value), same as a real player reading the game, instead of a uniform-random pick that was silently tanking ambient production. */
function pickBackgroundChoice(player: PlayerCharacter, pool: ChoiceDef[], opponentStrength: number, defenderSkill: number, momentum: number, approach: GameApproach, fitBonus = 0): ChoiceDef {
  return pool.reduce((best, c) => {
    const bestEv = (computeSuccessChance(player, best, opponentStrength, defenderSkill, momentum, approach, fitBonus) / 100) * pointValueEstimate(best);
    const cEv = (computeSuccessChance(player, c, opponentStrength, defenderSkill, momentum, approach, fitBonus) / 100) * pointValueEstimate(c);
    return cEv > bestEv ? c : best;
  }, pool[0]);
}

/** Stylized base court location per choice — not a literal simulated trajectory, just enough zone realism (rim/paint/midrange/three) to make the shot chart mean something. x: 0-100 baseline to baseline, y: 0-47 hoop to half-court. */
const SHOT_ZONE_BY_CHOICE: Record<string, { x: number; y: number; jitter: number }> = {
  pullup: { x: 46, y: 17, jitter: 6 },
  drive: { x: 50, y: 4, jitter: 4 },
  catchshoot: { x: 20, y: 23, jitter: 5 },
  closeout: { x: 50, y: 11, jitter: 4 },
  midrange: { x: 32, y: 18, jitter: 5 },
  slash: { x: 50, y: 4, jitter: 4 },
  postup: { x: 40, y: 7, jitter: 3 },
  backdown: { x: 60, y: 7, jitter: 3 },
  roll: { x: 50, y: 3, jitter: 3 },
  putback: { x: 50, y: 3, jitter: 3 },
  orb: { x: 50, y: 3, jitter: 3 },
};

function shotLocation(rng: RngFn, choiceId: string): { x: number; y: number } {
  const base = SHOT_ZONE_BY_CHOICE[choiceId] ?? { x: 50, y: 15, jitter: 8 };
  return { x: clamp(Math.round(base.x + randInt(rng, -base.jitter, base.jitter)), 0, 100), y: clamp(Math.round(base.y + randInt(rng, -base.jitter, base.jitter)), 0, 47) };
}

function resolveTouch(rng: RngFn, player: PlayerCharacter, choice: ChoiceDef, opponentStrength: number, defenderSkill: number, momentum: number, approach: GameApproach, box: GameBoxLine, fitBonus = 0): TouchResult {
  const successChance = computeSuccessChance(player, choice, opponentStrength, defenderSkill, momentum, approach, fitBonus);
  const succeeded = chance(rng, successChance / 100);
  let pointsScored = 0;
  let log = '';

  if (succeeded) {
    switch (choice.effect) {
      case 'shot2': {
        box.fieldGoalsAttempted += 1;
        box.fieldGoalsMade += 1;
        box.points += 2;
        pointsScored = 2;
        log = `${choice.label} — good, plus 2.`;
        box.shots.push({ ...shotLocation(rng, choice.id), made: true, value: 2 });
        break;
      }
      case 'shot3': {
        box.fieldGoalsAttempted += 1;
        box.fieldGoalsMade += 1;
        box.threesAttempted += 1;
        box.threesMade += 1;
        box.points += 3;
        pointsScored = 3;
        log = `${choice.label} — splash, plus 3.`;
        box.shots.push({ ...shotLocation(rng, choice.id), made: true, value: 3 });
        break;
      }
      case 'foulShots': {
        const makes = (chance(rng, 0.78) ? 1 : 0) + (chance(rng, 0.78) ? 1 : 0);
        box.points += makes;
        pointsScored = makes;
        log = `Drew the foul — ${makes}-for-2 at the line.`;
        break;
      }
      case 'assist': {
        box.assists += 1;
        log = 'A perfect pass — your teammate scores.';
        break;
      }
      case 'rebound': {
        box.rebounds += 1;
        if (chance(rng, 0.5)) {
          box.points += 2; box.fieldGoalsAttempted += 1; box.fieldGoalsMade += 1; pointsScored = 2; log = 'Offensive rebound, put back in!';
          box.shots.push({ ...shotLocation(rng, choice.id), made: true, value: 2 });
        } else log = 'Offensive rebound, kept possession alive.';
        break;
      }
      case 'steal': {
        box.steals += 1;
        log = 'Jumped the passing lane for the steal!';
        break;
      }
      case 'block': {
        box.blocks += 1;
        log = 'Rejected at the rim!';
        break;
      }
      case 'contain': {
        log = 'Locked them up — tough contested miss.';
        break;
      }
    }
  } else {
    if (choice.context === 'offense') {
      if (choice.effect === 'assist') { box.turnovers += 1; log = 'Pass picked off — turnover.'; }
      else if (choice.effect === 'shot2' || choice.effect === 'shot3') {
        box.fieldGoalsAttempted += 1; if (choice.effect === 'shot3') box.threesAttempted += 1; log = 'The defense forces a miss.';
        box.shots.push({ ...shotLocation(rng, choice.id), made: false, value: choice.effect === 'shot3' ? 3 : 2 });
      }
      else log = "Couldn't quite finish the play.";
    } else {
      log = choice.id === 'gamble' ? 'Gambled and got beat — easy bucket the other way.' : 'Your assignment scores anyway.';
    }
  }
  return { choice, succeeded, pointsScored, log };
}

const SITUATIONS = [
  { label: 'Early Offense', body: 'Your team pushes the pace off a rebound.' },
  { label: 'Half-Court Set', body: 'The offense runs through you on this possession.' },
  { label: 'Late Shot Clock', body: 'The clock is winding down and the defense is set.' },
  { label: 'Crunch Time', body: 'The game is close and every possession matters.' },
  { label: 'Fast Break', body: "You're ahead of the defense with a numbers advantage." },
  { label: 'Their Best Scorer', body: 'The other team is going right at you on defense.' },
];

/** Deterministic even interleaving — spreads the minority touch type evenly across the majority instead of clumping it at one end, same spacing trick used for personal-moment placement below. */
function interleavePlan<T>(total: number, minorityCount: number, minorityValue: T, majorityValue: T): T[] {
  const plan: T[] = new Array(total).fill(majorityValue);
  if (minorityCount <= 0) return plan;
  const step = total / minorityCount;
  for (let i = 0; i < minorityCount; i++) plan[Math.min(total - 1, Math.round(i * step))] = minorityValue;
  return plan;
}

export function* playGame(rng: RngFn, world: WorldState, player: PlayerCharacter, playerTeam: Team, opponent: Team, isHome: boolean, approach: GameApproach): Generator<GameEvent, void, string> {
  const box = emptyBox();
  const log: string[] = [];
  const defender = findPrimaryDefender(world, player, opponent);
  const defenderName = defender ? `${defender.firstName} ${defender.lastName}` : 'their defense';
  const fitBonus = schemeFitSuccessBonus(player, playerTeam.scheme);

  const touchShift = approachTouchShift(approach);
  const offTouches = Math.max(2, touchesForRole(player.role) + touchShift);
  const defTouches = Math.max(1, defensiveTouchesForRole(player.role) - touchShift);
  const totalTouches = offTouches + defTouches;
  const personalCount = Math.min(personalMomentCount(player.role), totalTouches);

  // Offense and defense are separate possessions in real basketball — interleave them evenly
  // across the game rather than randomly gating each touch, so a starter's offensive touch
  // count is never accidentally starved by a run of defensive ones (or vice versa).
  const touchTypePlan = totalTouches - offTouches <= offTouches
    ? interleavePlan<'offense' | 'defense'>(totalTouches, defTouches, 'defense', 'offense')
    : interleavePlan<'offense' | 'defense'>(totalTouches, offTouches, 'offense', 'defense');

  // Spread personal moments evenly across the game (deterministic spacing, not front-loaded)
  // so a starter's 9 moments land roughly 2-3 per quarter instead of all at once.
  const personalPlan = interleavePlan<'personal' | 'background'>(totalTouches, personalCount, 'personal', 'background');

  let momentum = 0;
  let myQuarterBaseScore = 0;
  let oppQuarterBaseScore = 0;
  let myScore = 0;
  let oppScore = 0;
  let momentIndex = 0;

  const teamGap = playerTeam.strength - opponent.strength;
  const homeCourtBump = isHome ? 2 : -2;

  for (let quarter = 1; quarter <= 4; quarter++) {
    // "The rest of the team" scores this quarter — a real, present baseline the player's own
    // production is added on top of, so a big personal quarter visibly moves the score gap.
    myQuarterBaseScore = Math.max(6, Math.round(15 + teamGap / 6 + homeCourtBump / 4 + randInt(rng, -4, 4)));
    oppQuarterBaseScore = Math.max(6, Math.round(15 - teamGap / 6 - homeCourtBump / 4 + randInt(rng, -4, 4)));
    myScore += myQuarterBaseScore;
    oppScore += oppQuarterBaseScore;

    const touchesThisQuarter = Math.round(totalTouches / 4);
    for (let t = 0; t < touchesThisQuarter; t++) {
      if (momentIndex >= totalTouches) break;
      const isPersonal = personalPlan[momentIndex] === 'personal';
      const isOffense = touchTypePlan[momentIndex] === 'offense';
      momentIndex++;

      const pool = isOffense ? pickOffenseChoices(player.position, approach) : DEFENSE_CHOICES;

      if (isPersonal) {
        const situation = SITUATIONS[randInt(rng, 0, SITUATIONS.length - 1)];
        const choiceInfos: MomentChoiceInfo[] = pool.map((c) => ({
          id: c.id,
          label: c.label,
          icon: c.icon,
          successChance: computeSuccessChance(player, c, opponent.strength, defender?.skills.defense ?? opponent.strength, momentum, approach, fitBonus),
        }));
        const moment: GameMoment = {
          index: momentIndex,
          total: totalTouches,
          quarter,
          clockLabel: clockLabelFor(rng, quarter),
          scoreGapLabel: scoreGapLabel(myScore, oppScore),
          defenderName,
          situationLabel: situation.label,
          situationBody: situation.body,
          choices: choiceInfos,
        };
        const pickedId = yield { type: 'moment', moment };
        const chosen = pool.find((c) => c.id === pickedId) ?? pool[0];
        const result = resolveTouch(rng, player, chosen, opponent.strength, defender?.skills.defense ?? opponent.strength, momentum, approach, box, fitBonus);
        log.push(result.log);
        myScore += result.pointsScored;
        momentum = clamp(momentum + (result.succeeded ? 3 : -3), -10, 10);
        yield {
          type: 'outcome',
          outcome: {
            label: chosen.label,
            icon: chosen.icon,
            succeeded: result.succeeded,
            pointsScored: result.pointsScored,
            log: result.log,
            scoreGapLabel: scoreGapLabel(myScore, oppScore),
            runningPoints: box.points,
          },
        };
      } else {
        const chosen = pickBackgroundChoice(player, pool, opponent.strength, defender?.skills.defense ?? opponent.strength, momentum, approach, fitBonus);
        const result = resolveTouch(rng, player, chosen, opponent.strength, defender?.skills.defense ?? opponent.strength, momentum, approach, box, fitBonus);
        myScore += result.pointsScored;
        momentum = clamp(momentum + (result.succeeded ? 1 : -1) * 0.5, -10, 10);
      }
    }
  }

  myScore = clamp(myScore, 40, 145);
  oppScore = clamp(oppScore, 40, 145);
  if (myScore === oppScore) myScore += 2;

  const homeScore = isHome ? myScore : oppScore;
  const awayScore = isHome ? oppScore : myScore;
  const won = myScore > oppScore;

  // Performance grade now derives from the SAME rating formula that already weighs
  // rebounds/assists/steals/blocks/efficiency, not a points-dominant formula of its own —
  // a monster rebounding or playmaking night earns 'great' just as much as a scoring one.
  const rating = computeGameRating(box, won);
  const performance: GameResultData['performance'] = rating >= 8 ? 'great' : rating >= 6 ? 'good' : rating >= 4 ? 'ok' : 'poor';
  const playerOfTheGame = rating >= 8.5;

  const result: GameResultData = { homeScore, awayScore, won, box, performance, log, rating, playerOfTheGame };
  yield { type: 'done', result };
}
