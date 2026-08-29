// Computed once, at retirement — a real verdict off actual career totals
// (awards actually won, stats actually posted), not a flavor summary. Gives
// the whole 15-20 year arc an actual payoff instead of ending on a blank
// "you retired" screen.

import type { HofVerdict, LegacyCase, LegacyPillar, PlayerCharacter } from './types';

/** Rough games-per-season across HS/college/pro schedules in this sim — used only to translate total career games into an approximate "seasons played" figure for the HOF case, since the engine doesn't track season count directly. */
const APPROX_GAMES_PER_SEASON = 24;

function careerPerGame(total: number, games: number): number {
  return games > 0 ? total / games : 0;
}

export function computeLegacyCase(player: PlayerCharacter): LegacyCase {
  const stats = player.careerStats;
  const mvps = player.awards.filter((a) => a.type === 'mvp').length;
  const championships = player.awards.filter((a) => a.type === 'championship').length;
  const allLeagueCount = player.awards.filter((a) => a.type === 'allLeagueFirst' || a.type === 'allLeagueSecond').length;
  const allStars = player.awards.filter((a) => a.type === 'allStarFirst').length;
  const careerPpg = careerPerGame(stats.points, stats.gamesPlayed);
  const careerRpg = careerPerGame(stats.rebounds, stats.gamesPlayed);
  const careerApg = careerPerGame(stats.assists, stats.gamesPlayed);
  const yearsPlayed = Math.max(1, Math.round(stats.gamesPlayed / APPROX_GAMES_PER_SEASON));

  let hofPercent = 0;
  hofPercent += Math.min(mvps, 3) * 18;
  hofPercent += Math.min(championships, 4) * 12;
  hofPercent += Math.min(allLeagueCount, 6) * 5;
  hofPercent += Math.min(allStars, 5) * 3;
  hofPercent += Math.min(careerPpg / 30, 1) * 18;
  hofPercent += Math.min(yearsPlayed / 14, 1) * 14;
  hofPercent = Math.max(0, Math.min(100, Math.round(hofPercent)));

  let verdict: HofVerdict;
  let headline: string;
  if (hofPercent >= 85) { verdict = 'firstBallot'; headline = `A First-Ballot Hall of Famer`; }
  else if (hofPercent >= 65) { verdict = 'inducted'; headline = `A Hall of Fame Career`; }
  else if (hofPercent >= 40) { verdict = 'onTheBubble'; headline = `A Real Case — On the Bubble`; }
  else if (hofPercent >= 15) { verdict = 'longShot'; headline = `A Long Shot for Canton`; }
  else { verdict = 'notEnough'; headline = `A Career Worth Being Proud Of`; }

  const pillars: LegacyPillar[] = [
    { label: 'MVP Awards', met: mvps >= 1, detail: mvps > 0 ? `${mvps} Season MVP${mvps > 1 ? 's' : ''}` : 'Never won an MVP' },
    { label: 'Championship Pedigree', met: championships >= 1, detail: championships > 0 ? `${championships} championship${championships > 1 ? 's' : ''}` : 'Never won it all' },
    { label: 'Elite Scoring', met: careerPpg >= 18, detail: `${careerPpg.toFixed(1)} PPG for a career` },
    { label: 'All-League Recognition', met: allLeagueCount >= 1, detail: allLeagueCount > 0 ? `${allLeagueCount} All-League selection${allLeagueCount > 1 ? 's' : ''}` : 'No All-League selections' },
    { label: 'Sustained Excellence', met: yearsPlayed >= 8, detail: `~${yearsPlayed} seasons played` },
  ];

  return { hofPercent, verdict, headline, pillars, yearsPlayed, careerPpg, careerRpg, careerApg, championships, mvps, allLeagueCount };
}
