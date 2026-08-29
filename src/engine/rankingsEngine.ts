import type { Athlete, DraftStock, RankingInfo } from './types';
import { HS_LEVELS } from './types';
import { clamp } from './rng';
import { athleteOverall } from './attributes';

/** Believable peer-population mean/spread per level — the same normal-distribution-percentile trick as the prior project, so a percentile always means something real relative to age-appropriate competition, not a fabricated number. */
const PEER_MEAN_BY_LEVEL: Record<string, number> = {
  hs_freshman: 32, hs_sophomore: 38, hs_junior: 44, hs_senior: 48,
  college_fr: 50, college_so: 55, college_jr: 58, college_sr: 60,
  intl_academy: 40, intl_pro: 55,
};
const PEER_STDDEV = 12;

function normalCdf(z: number): number {
  // Abramowitz-Stegun approximation — good enough for a percentile display, no need for a stats library.
  // `p` starts as the right-tail probability P(Z > |z|); for z>0 that's flipped to the
  // left-tail (the CDF); for z<=0 the right-tail-of-|z| value IS the CDF already, by
  // symmetry — so the final return must NOT flip it again (an earlier version did,
  // which silently inverted every below-average player into a near-100th-percentile
  // "prospect", e.g. a genuinely weak player was drawing blueblood-level offers).
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  let p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  if (z > 0) p = 1 - p;
  return p;
}

/** Converts real per-game production into a rough 0-99 scale comparable to a skill overall, so a ranking can actually be pulled down by a season of quiet box scores instead of floating on talent alone forever. */
function productionOverall(stats: Athlete['careerStats']): number {
  if (stats.gamesPlayed === 0) return 0;
  const composite = (stats.points + stats.rebounds + stats.assists * 1.5 + stats.steals * 2 + stats.blocks * 2) / stats.gamesPlayed;
  return clamp(Math.round(composite * 2.2), 0, 99);
}

export function computeRanking(player: Athlete): RankingInfo {
  const talentOverall = athleteOverall(player);
  // Rankings start purely on talent (real recruiting rankings work the same way pre-production),
  // then blend in what you've actually put on the floor as real games pile up — up to 45% weight
  // by ~30 games — so a "5-star" who's actually averaging next to nothing sees that reflected,
  // not just their skill ceiling.
  const gamesPlayed = player.careerStats.gamesPlayed;
  const productionWeight = clamp(gamesPlayed / 30, 0, 0.45);
  const overall = Math.round(talentOverall * (1 - productionWeight) + productionOverall(player.careerStats) * productionWeight);
  const mean = PEER_MEAN_BY_LEVEL[player.level] ?? 45;
  const z = (overall - mean) / PEER_STDDEV;
  const percentile = clamp(Math.round(normalCdf(z) * 100), 1, 99);

  const stars = percentile >= 97 ? 5 : percentile >= 88 ? 4 : percentile >= 68 ? 3 : percentile >= 40 ? 2 : 1;
  const isJuniorPlus = HS_LEVELS.indexOf(player.level) >= 2 || player.level.startsWith('college');
  const scope: RankingInfo['scope'] = percentile >= 92 && isJuniorPlus ? 'national' : percentile >= 70 && isJuniorPlus ? 'state' : 'conference';
  const poolSize = scope === 'national' ? 2400 : scope === 'state' ? 340 : 24;
  const rank = Math.max(1, Math.round(poolSize * (1 - percentile / 100)));

  return { score: overall, percentile, stars: stars as RankingInfo['stars'], scope, rank, poolSize };
}

export function computeDraftStock(player: Athlete): DraftStock {
  const overall = athleteOverall(player);
  const score = clamp(Math.round(overall * 0.62 + player.attributes.potential * 0.28 + player.attributes.basketballIq * 0.1), 0, 99);
  if (score >= 78) return { projectedRound: 1, projectedRange: 'Lottery (Picks 1-14)', score };
  if (score >= 66) return { projectedRound: 1, projectedRange: 'Late First Round', score };
  if (score >= 50) return { projectedRound: 2, projectedRange: 'Second Round', score };
  return { projectedRound: 0, projectedRange: 'Undrafted Territory', score };
}
