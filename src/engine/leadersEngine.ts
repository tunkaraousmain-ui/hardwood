// League leaderboards — real per-category rankings (PPG/RPG/APG/SPG/BPG)
// across the player's own conference, blending the player's real seasonStats
// with the same synthesized NPC per-game lines the awards engine already
// uses (see awardsEngine.ts's syntheticNpcStatLine) so an MVP-caliber season
// shows up at the top of the boards too, not just in the trophy case.

import type { RngFn } from './rng';
import type { PlayerCharacter, Team, WorldState } from './types';
import { conferencePeers, computePpg, perGameAvg } from './seasonEngine';
import { getTeam } from './worldQuery';
import { rosterByUsage, syntheticNpcStatLine, type SyntheticStatLine } from './awardsEngine';

export type LeaderCategory = 'ppg' | 'rpg' | 'apg' | 'spg' | 'bpg';

export const LEADER_CATEGORIES: LeaderCategory[] = ['ppg', 'rpg', 'apg', 'spg', 'bpg'];

export const LEADER_CATEGORY_LABELS: Record<LeaderCategory, string> = {
  ppg: 'Points', rpg: 'Rebounds', apg: 'Assists', spg: 'Steals', bpg: 'Blocks',
};

export interface LeaderEntry {
  id: string;
  name: string;
  teamName: string;
  value: number;
  isPlayer: boolean;
}

export interface LeaderBoard {
  leaders: LeaderEntry[];
  playerRank: number;
  playerValue: number;
  poolSize: number;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Real, stat-earned leaderboard against the actual conference the player's team plays — same pool computeSeasonAwards() judges against. */
export function computeLeagueLeaders(rng: RngFn, world: WorldState, player: PlayerCharacter, category: LeaderCategory, limit = 10): LeaderBoard {
  const team = getTeam(world, player.teamId);
  if (!team) return { leaders: [], playerRank: -1, playerValue: 0, poolSize: 0 };

  const playerLine: SyntheticStatLine = {
    ppg: computePpg(player.seasonStats),
    rpg: perGameAvg(player.seasonStats.rebounds, player.seasonStats.gamesPlayed),
    apg: perGameAvg(player.seasonStats.assists, player.seasonStats.gamesPlayed),
    spg: perGameAvg(player.seasonStats.steals, player.seasonStats.gamesPlayed),
    bpg: perGameAvg(player.seasonStats.blocks, player.seasonStats.gamesPlayed),
  };
  const pool: LeaderEntry[] = [{ id: player.id, name: `${player.firstName} ${player.lastName}`, teamName: team.name, value: playerLine[category], isPlayer: true }];

  const addRoster = (t: Team) => {
    rosterByUsage(world, player, t).forEach((athlete, usageRank) => {
      if (athlete.id === player.id) return;
      const line = syntheticNpcStatLine(rng, athlete, usageRank);
      pool.push({ id: athlete.id, name: `${athlete.firstName} ${athlete.lastName}`, teamName: t.name, value: round1(line[category]), isPlayer: false });
    });
  };
  addRoster(team);
  for (const peer of conferencePeers(world, team)) addRoster(peer);

  pool.sort((a, b) => b.value - a.value);
  const playerRank = pool.findIndex((e) => e.isPlayer);
  return { leaders: pool.slice(0, limit), playerRank, playerValue: playerLine[category], poolSize: pool.length };
}
