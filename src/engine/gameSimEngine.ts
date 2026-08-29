// "Manage + watch, light choices": a game plays out as a short pregame approach
// pick plus a handful of key-moment decisions, resolved through real attributes —
// not full possession-by-possession arcade play, not a silent auto-sim either.
// Built as a generator so the UI can step through it one moment at a time.

import type { RngFn } from './rng';
import { chance, clamp, randInt } from './rng';
import type { PlayerCharacter, Team } from './types';
import { athleteOverall } from './attributes';

export type GameApproach = 'aggressive' | 'playmaker' | 'lockdown' | 'balanced';

export const APPROACHES: { id: GameApproach; label: string; description: string }[] = [
  { id: 'aggressive', label: 'Score First', description: 'Hunt your own shot every chance you get.' },
  { id: 'playmaker', label: 'Run the Offense', description: 'Set up your teammates, look for the extra pass.' },
  { id: 'lockdown', label: 'Lock In on D', description: 'Focus on defense and hustle plays.' },
  { id: 'balanced', label: 'Play Balanced', description: 'A bit of everything, read the game as it comes.' },
];

export type MomentChoiceId = 'shoot' | 'drive' | 'pass' | 'defend';

export const MOMENT_CHOICES: { id: MomentChoiceId; label: string; icon: string }[] = [
  { id: 'shoot', label: 'Take the Shot', icon: '🎯' },
  { id: 'drive', label: 'Drive & Finish', icon: '🏀' },
  { id: 'pass', label: 'Find the Open Man', icon: '🤝' },
  { id: 'defend', label: 'Lock Down the Ball', icon: '🛡️' },
];

const TOTAL_MOMENTS = 4;
const SITUATIONS = [
  { label: 'Early Offense', body: 'Your team pushes the pace off a rebound.' },
  { label: 'Late Shot Clock', body: 'The clock is winding down and the defense is set.' },
  { label: 'Crunch Time', body: 'The game is close and every possession matters.' },
  { label: 'Fast Break', body: "You're ahead of the defense with a numbers advantage." },
  { label: 'Their Best Scorer', body: 'The other team is going right at you on defense.' },
];

export interface MomentChoiceInfo {
  id: MomentChoiceId;
  label: string;
  icon: string;
  successChance: number;
}

export interface GameMoment {
  index: number;
  total: number;
  situationLabel: string;
  situationBody: string;
  choices: MomentChoiceInfo[];
}

export interface GameBoxLine {
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
}

export interface GameResultData {
  homeScore: number;
  awayScore: number;
  won: boolean;
  box: GameBoxLine;
  performance: 'great' | 'good' | 'ok' | 'poor';
  log: string[];
}

export type GameEvent = { type: 'moment'; moment: GameMoment } | { type: 'done'; result: GameResultData };

function approachSkillWeight(approach: GameApproach, choice: MomentChoiceId): number {
  if (approach === 'aggressive' && (choice === 'shoot' || choice === 'drive')) return 1.15;
  if (approach === 'playmaker' && choice === 'pass') return 1.2;
  if (approach === 'lockdown' && choice === 'defend') return 1.25;
  return 1;
}

export function* playGame(rng: RngFn, player: PlayerCharacter, playerTeam: Team, opponent: Team, isHome: boolean, approach: GameApproach): Generator<GameEvent, void, MomentChoiceId> {
  const overall = athleteOverall(player);
  const roleMultiplier = player.role === 'starter' ? 1 : player.role === 'rotation' ? 0.65 : 0.35;
  const log: string[] = [];
  const box: GameBoxLine = { points: 0, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0 };
  let successes = 0;

  for (let i = 0; i < TOTAL_MOMENTS; i++) {
    const situation = SITUATIONS[randInt(rng, 0, SITUATIONS.length - 1)];
    const choiceInfos: MomentChoiceInfo[] = MOMENT_CHOICES.map((c) => {
      const skillMap: Record<MomentChoiceId, number> = {
        shoot: player.skills.shooting,
        drive: player.skills.finishing,
        pass: player.skills.passing,
        defend: player.skills.defense,
      };
      const base = c.id === 'shoot' ? 42 : c.id === 'drive' ? 50 : c.id === 'pass' ? 64 : 58;
      const skillTerm = (skillMap[c.id] - opponent.strength) / 2.4;
      const weight = approachSkillWeight(approach, c.id);
      const successChance = clamp(Math.round((base + skillTerm) * weight + player.attributes.confidence / 12 - player.fatigue / 10), 10, 95);
      return { id: c.id, label: c.label, icon: c.icon, successChance };
    });

    const moment: GameMoment = { index: i + 1, total: TOTAL_MOMENTS, situationLabel: situation.label, situationBody: situation.body, choices: choiceInfos };
    const picked = yield { type: 'moment', moment };
    const info = choiceInfos.find((c) => c.id === picked) ?? choiceInfos[0];
    const succeeded = chance(rng, info.successChance / 100);

    if (succeeded) {
      successes++;
      if (picked === 'shoot') {
        const isThree = chance(rng, 0.32);
        box.points += isThree ? 3 : 2;
        log.push(isThree ? 'You pull up from deep — splash!' : 'You knock down the jumper.');
      } else if (picked === 'drive') {
        box.points += 2;
        log.push('You drive and finish through contact.');
      } else if (picked === 'pass') {
        box.assists += 1;
        log.push('A perfect pass — your teammate scores.');
      } else {
        const stealOrBlock = chance(rng, 0.5);
        if (stealOrBlock) box.steals += 1; else box.blocks += 1;
        log.push(stealOrBlock ? 'You jump the passing lane for the steal!' : 'You reject the shot at the rim!');
      }
    } else {
      if (picked === 'pass') { box.turnovers += 1; log.push('Your pass is picked off — turnover.'); }
      else if (picked === 'shoot' || picked === 'drive') log.push('The defense forces a miss.');
      else log.push('Your assignment scores anyway.');
    }
  }

  box.rebounds = randInt(rng, 0, 3) + (player.skills.rebounding > 60 ? 2 : 0);

  const teamGap = playerTeam.strength - opponent.strength;
  const playerImpact = Math.round((overall - 50) / 4) * roleMultiplier;
  const homeCourtBump = isHome ? 3 : -3;
  const baseHome = 68 + teamGap / 3 + homeCourtBump;
  const baseAway = 68 - teamGap / 3 - homeCourtBump;
  let homeScore = Math.round(baseHome + randInt(rng, -8, 8));
  let awayScore = Math.round(baseAway + randInt(rng, -8, 8));
  if (isHome) homeScore += Math.round(playerImpact); else awayScore += Math.round(playerImpact);
  homeScore = clamp(homeScore, 45, 130);
  awayScore = clamp(awayScore, 45, 130);
  if (homeScore === awayScore) homeScore += 2;

  const won = isHome ? homeScore > awayScore : awayScore > homeScore;
  const performance: GameResultData['performance'] = box.points >= 20 || successes >= 4 ? 'great' : box.points >= 10 || successes === 3 ? 'good' : successes >= 1 ? 'ok' : 'poor';

  const result: GameResultData = { homeScore, awayScore, won, box, performance, log };
  yield { type: 'done', result };
}
