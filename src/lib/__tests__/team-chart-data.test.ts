import { buildLeaguePositionSeries, buildTopContributors, filterCompletedGames, withLeagueRounds } from '@/lib/team-chart-data';

const teams = [
  { id: 'hbs', name: 'הפועל באר שבע' },
  { id: 'mta', name: 'מכבי תל אביב' },
  { id: 'mha', name: 'מכבי חיפה' },
];

const games = [
  { id: '1', homeTeamId: 'hbs', awayTeamId: 'mta', homeScore: 2, awayScore: 0, status: 'COMPLETED', round: 1, dateTime: new Date('2026-08-01') },
  { id: '2', homeTeamId: 'mha', awayTeamId: 'hbs', homeScore: 1, awayScore: 1, status: 'COMPLETED', round: 2, dateTime: new Date('2026-08-08') },
  { id: '3', homeTeamId: 'mta', awayTeamId: 'mha', homeScore: null, awayScore: null, status: 'SCHEDULED', round: 2, dateTime: new Date('2026-08-09') },
];

describe('team chart data', () => {
  it('keeps only completed games with a score', () => {
    expect(filterCompletedGames(games).map((game) => game.id)).toEqual(['1', '2']);
  });

  it('builds positions after each completed league round', () => {
    expect(buildLeaguePositionSeries(teams, games, ['hbs', 'mta'])).toEqual([
      { מחזור: '1', 'הפועל באר שבע': 1, 'מכבי תל אביב': 3 },
      { מחזור: '2', 'הפועל באר שבע': 1, 'מכבי תל אביב': 3 },
    ]);
  });

  it('continues the round count into playoffs that restart at 1', () => {
    const named = [
      { roundNameHe: null, roundNameEn: 'Regular Season - 26' },
      { roundNameHe: null, roundNameEn: 'Championship Round - 1' },
      { roundNameHe: null, roundNameEn: 'Relegation Round - 2' },
    ];
    expect(withLeagueRounds(named).map((game) => [game.round, game.group])).toEqual([[26, null], [27, 'championship'], [28, 'relegation']]);
  });

  it('leaves playoffs that already continue the count, and unnumbered games, as they are', () => {
    const named = [
      { roundNameHe: 'מחזור 26', roundNameEn: 'Regular Season - 26' },
      { roundNameHe: 'Championship Group - 27', roundNameEn: 'Championship Group - 27' },
      { roundNameHe: null, roundNameEn: null },
    ];
    expect(withLeagueRounds(named).map((game) => game.round)).toEqual([26, 27, null]);
  });

  it('applies points deductions, as the official table does', () => {
    const deducted = teams.map((team) => (team.id === 'hbs' ? { ...team, pointsAdjustment: -9 } : team));
    expect(buildLeaguePositionSeries(deducted, games, ['hbs']).map((row) => row['הפועל באר שבע'])).toEqual([3, 3]);
  });

  it('keeps the championship group on top after the split, whatever the points', () => {
    const split = [
      { ...games[0], homeTeamId: 'mha', awayTeamId: 'mta', round: 1 },
      { ...games[0], id: '4', homeTeamId: 'mha', awayTeamId: 'hbs', round: 2 },
      { ...games[0], id: '5', homeTeamId: 'hbs', awayTeamId: 'mta', homeScore: 0, awayScore: 0, round: 3, group: 'championship' as const },
    ];
    expect(buildLeaguePositionSeries(teams, split, ['mha']).map((row) => row['מכבי חיפה'])).toEqual([1, 1, 3]);
  });
});

describe('buildTopContributors', () => {
  const map = (rows: Array<[string, number, number]>) => new Map(rows.map(([id, goals, assists]) => [id, { goals, assists }]));

  it('counts from the games when the imported totals lag them', () => {
    const result = buildTopContributors(10, map([['a', 6, 1], ['b', 4, 5]]), map([['b', 2, 0], ['c', 1, 1]]));
    expect(result.scorers).toEqual([{ id: 'a', value: 6 }, { id: 'b', value: 4 }]);
    expect(result.assisters).toEqual([{ id: 'b', value: 5 }, { id: 'a', value: 1 }]);
    expect(result.partialGoals).toBeNull();
  });

  it('uses the imported totals for what the events do not record', () => {
    const result = buildTopContributors(10, map([['a', 10, 0]]), map([['a', 3, 0], ['b', 1, 7]]));
    expect(result.scorers).toEqual([{ id: 'a', value: 10 }]);
    expect(result.assisters).toEqual([{ id: 'b', value: 7 }]);
  });

  it('names no leaders when neither source covers enough, and never trusts totals above the goals scored', () => {
    const thin = buildTopContributors(60, map([['a', 5, 0]]), map([['a', 8, 5]]));
    expect(thin.scorers).toEqual([]);
    expect(thin.assisters).toEqual([]);
    expect(buildTopContributors(10, map([['a', 6, 0]]), map([['b', 30, 0]])).scorers).toEqual([{ id: 'a', value: 6 }]);
  });

  it('reports how many goals have a named scorer when some are missing', () => {
    expect(buildTopContributors(10, map([['a', 7, 0]]), map([])).partialGoals).toBe(7);
  });
});
