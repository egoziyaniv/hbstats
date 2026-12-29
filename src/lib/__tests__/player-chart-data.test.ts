import { buildPlayerSeasonTotals, type PlayerChartGame, type PlayerChartStat } from '@/lib/player-chart-data';

const season = { id: 's27', name: '2026/27', year: 2027 };
const past = { id: 's26', name: '2025/26', year: 2026 };
const stat = (over: Partial<PlayerChartStat>): PlayerChartStat => ({
  seasonId: season.id, competitionId: 'league', season, seasonLabel: null,
  goals: 0, assists: 0, minutesPlayed: 0, yellowCards: 0, redCards: 0, ...over,
});
const goal = { type: 'GOAL', minute: 10, extraMinute: null, playerId: 'row-b', relatedPlayerId: null, teamId: 't' };
const game = (over: Partial<PlayerChartGame>): PlayerChartGame => ({
  id: 'g', status: 'COMPLETED', homeTeamId: 't', awayTeamId: 'x', homeScore: 1, awayScore: 0, gameStats: null,
  competitionId: 'league', season, events: [goal], lineupEntries: [{ playerId: 'row-b', role: 'STARTER', teamId: 't' }], ...over,
});

describe('buildPlayerSeasonTotals', () => {
  it('takes the games over a lagging imported total, across all of the player rows', () => {
    const rows = buildPlayerSeasonTotals(['row-a', 'row-b'], [stat({ goals: 1, minutesPlayed: 30 })], [game({}), game({ id: 'h' })]);
    expect(rows).toEqual([{ seasonName: '2026/27', goals: 2, assists: 0, minutesPlayed: 180, yellowCards: 0, redCards: 0 }]);
  });

  it('keeps imported numbers the games do not record, adds competitions and sorts by season', () => {
    const rows = buildPlayerSeasonTotals(['row-b'], [
      stat({ goals: 0, assists: 4 }),
      stat({ competitionId: 'cup', goals: 3 }),
      stat({ seasonId: past.id, season: past, goals: 5 }),
    ], [game({})]);
    expect(rows.map((row) => [row.seasonName, row.goals, row.assists])).toEqual([['2025/26', 5, 0], ['2026/27', 4, 4]]);
  });

  it('does not add a whole-season total on top of its competitions', () => {
    const rows = buildPlayerSeasonTotals(['row-b'], [stat({ goals: 8 }), stat({ competitionId: null, goals: 8 })], []);
    expect(rows[0].goals).toBe(8);
  });

  it('counts a season line stored under two rows of the same player once', () => {
    const rows = buildPlayerSeasonTotals(['row-a', 'row-b'], [stat({ goals: 14, assists: 4, minutesPlayed: 2615 }), stat({ goals: 14, assists: 5, minutesPlayed: 2615 })], []);
    expect(rows[0]).toMatchObject({ goals: 14, assists: 5, minutesPlayed: 2615 });
  });
});
