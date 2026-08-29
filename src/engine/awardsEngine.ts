import type { Athlete, Award, PlayerCharacter, Team, WorldState } from './types';
import { conferencePeers } from './seasonEngine';
import { getTeam, teamRoster } from './worldQuery';
import { addHistory } from './historyEngine';

function composite(stats: Athlete['seasonStats']): number {
  if (stats.gamesPlayed === 0) return 0;
  return (stats.points + stats.rebounds + stats.assists * 1.5 + stats.steals * 2 + stats.blocks * 2) / stats.gamesPlayed;
}

/** Real, stat-earned recognition — computed against the actual pool of peers the player's own team faced this season (their conference), not a fabricated placement. */
export function computeSeasonAwards(world: WorldState, player: PlayerCharacter, year: number): Award[] {
  const team = getTeam(world, player.teamId);
  if (!team || player.careerStats.gamesPlayed === 0) return [];
  const peers = conferencePeers(world, team);
  const pool: { id: string; score: number }[] = [{ id: player.id, score: composite(player.seasonStats) }];
  for (const peerTeam of peers) {
    for (const athlete of teamRoster(world, player, peerTeam)) {
      if (athlete.id === player.id) continue;
      pool.push({ id: athlete.id, score: composite(athlete.seasonStats) });
    }
  }
  for (const athlete of teamRoster(world, player, team)) {
    if (athlete.id !== player.id) pool.push({ id: athlete.id, score: composite(athlete.seasonStats) });
  }
  pool.sort((a, b) => b.score - a.score);
  const rank = pool.findIndex((p) => p.id === player.id);
  if (rank === -1 || pool[rank].score <= 0) return [];
  const percentileRank = rank / Math.max(1, pool.length - 1);

  const awards: Award[] = [];
  if (rank === 0) awards.push({ year, level: player.level, type: 'mvp', label: 'Season MVP' });
  else if (percentileRank <= 0.05) awards.push({ year, level: player.level, type: 'allLeagueFirst', label: 'All-League First Team' });
  else if (percentileRank <= 0.15) awards.push({ year, level: player.level, type: 'allLeagueSecond', label: 'All-League Second Team' });
  else if (percentileRank <= 0.25) awards.push({ year, level: player.level, type: 'allStarFirst', label: 'All-Star Selection' });

  for (const award of awards) {
    player.awards.push(award);
    addHistory(player, year, `${player.firstName} was named ${award.label}!`, true);
  }
  return awards;
}

export function computeChampionshipAward(player: PlayerCharacter, year: number, championTeam: Team, playerTeamId: string): void {
  if (championTeam.id !== playerTeamId) return;
  const award: Award = { year, level: player.level, type: 'championship', label: 'League Champion' };
  player.awards.push(award);
  addHistory(player, year, `${player.firstName} and the ${championTeam.name} won the championship!`, true);
}
