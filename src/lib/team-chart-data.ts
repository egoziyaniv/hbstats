import { sortStandings } from '@/lib/standings';

export type TeamChartGame = {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  status: string;
  round: number | null;
  /** Set on playoff games, where the table is split in two groups. */
  group?: PlayoffGroup | null;
  dateTime: Date;
};

export type PlayoffGroup = 'championship' | 'relegation';

export type TeamChartTeam = {
  id: string;
  name: string;
  /** Points deducted (negative) or added by the league, as in the official table. */
  pointsAdjustment?: number;
};

export function filterCompletedGames<T extends TeamChartGame>(games: T[]) {
  return games
    .filter((game) => game.status === 'COMPLETED' && game.homeScore !== null && game.awayScore !== null)
    .sort((left, right) => +left.dateTime - +right.dateTime);
}

export function getRoundNumber(roundName: string | null | undefined) {
  const match = roundName?.match(/(\d+)\s*$/);
  return match ? Number(match[1]) : null;
}

function getPlayoffGroup(roundName: string | null | undefined): PlayoffGroup | null {
  if (/championship/i.test(roundName ?? '')) return 'championship';
  if (/relegation/i.test(roundName ?? '')) return 'relegation';
  return null;
}

/**
 * Numbers a league season's rounds in one sequence. Some seasons restart the playoffs at 1
 * ("Championship Round - 1"), others continue ("Championship Group - 27"); read as is, the
 * first kind lands a playoff game on top of the opening round.
 */
export function withLeagueRounds<T extends { roundNameHe: string | null; roundNameEn: string | null }>(games: T[]) {
  const parsed = games.map((game) => ({
    game,
    number: getRoundNumber(game.roundNameHe ?? game.roundNameEn),
    group: getPlayoffGroup(game.roundNameEn) ?? getPlayoffGroup(game.roundNameHe),
  }));
  const max = (values: number[]) => values.reduce((top, value) => Math.max(top, value), 0);
  const regularRounds = max(parsed.filter((entry) => !entry.group).map((entry) => entry.number ?? 0));
  const playoffNumbers = parsed.filter((entry) => entry.group && entry.number !== null).map((entry) => entry.number!);
  const restarts = playoffNumbers.length > 0 && Math.min(...playoffNumbers) <= regularRounds;
  return parsed.map(({ game, number, group }) => ({
    ...game,
    group,
    round: number !== null && group && restarts ? number + regularRounds : number,
  }));
}

type TableRow = {
  id: string;
  position: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  pointsAdjustment: number;
  pointsAdjustmentNoteHe: null;
  teamId: string;
};

function createRows(teams: TeamChartTeam[]) {
  return new Map<string, TableRow>(teams.map((team, index) => [team.id, {
    id: `chart-${team.id}`,
    position: index + 1,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    pointsAdjustment: team.pointsAdjustment ?? 0,
    pointsAdjustmentNoteHe: null,
    teamId: team.id,
  }]));
}

function applyGame(rows: Map<string, TableRow>, game: TeamChartGame) {
  if (game.homeScore === null || game.awayScore === null) return;
  const home = rows.get(game.homeTeamId);
  const away = rows.get(game.awayTeamId);
  if (!home || !away) return;

  home.played += 1;
  away.played += 1;
  home.goalsFor += game.homeScore;
  home.goalsAgainst += game.awayScore;
  away.goalsFor += game.awayScore;
  away.goalsAgainst += game.homeScore;

  if (game.homeScore > game.awayScore) {
    home.wins += 1;
    home.points += 3;
  } else if (game.homeScore < game.awayScore) {
    away.wins += 1;
    away.points += 3;
  } else {
    home.draws += 1;
    away.draws += 1;
    home.points += 1;
    away.points += 1;
  }
}

/** Builds a position-at-the-end-of-round series from finished league matches. */
export function buildLeaguePositionSeries(
  teams: TeamChartTeam[],
  games: TeamChartGame[],
  selectedTeamIds: string[],
) {
  const completed = filterCompletedGames(games).filter((game) => game.round !== null);
  const rounds = [...new Set(completed.map((game) => game.round!))].sort((a, b) => a - b);
  const selected = teams.filter((team) => selectedTeamIds.includes(team.id));
  const rows = createRows(teams);
  const championship = new Set(completed.filter((game) => game.group === 'championship').flatMap((game) => [game.homeTeamId, game.awayTeamId]));
  const output: Array<Record<string, string | number>> = [];

  for (const round of rounds) {
    for (const game of completed.filter((item) => item.round === round)) applyGame(rows, game);
    // Once the league splits, the championship group holds the top places whatever the points.
    const split = completed.some((game) => game.group && game.round! <= round);
    const ranked = split
      ? [
          ...sortStandings([...rows.values()].filter((row) => championship.has(row.teamId))),
          ...sortStandings([...rows.values()].filter((row) => !championship.has(row.teamId))),
        ].map((row, index) => ({ ...row, displayPosition: index + 1 }))
      : sortStandings([...rows.values()]);
    const positions = new Map(ranked.map((row) => [row.teamId, row.displayPosition]));
    output.push({
      מחזור: String(round),
      ...Object.fromEntries(selected.map((team) => [team.name, positions.get(team.id) ?? teams.length])),
    });
  }

  return output;
}

export type Contribution = { goals: number; assists: number };

/** Below this share of the team's goals, a source is too partial to name leading players. */
const MIN_SCORER_SHARE = 0.5;
// Many goals have no assist at all, so a full record still sits well under the goal count.
const MIN_ASSIST_SHARE = 1 / 3;
const FULL_SCORER_SHARE = 0.9;

/**
 * Leading scorers and assisters. The games themselves (goal events) come first; the imported
 * PlayerStatistics totals lag them - they stopped at round 3 of 2026/27 - and are used only for
 * seasons whose events are the poorer record. A metric neither source covers returns empty.
 */
export function buildTopContributors(
  goalsScored: number,
  fromGames: Map<string, Contribution>,
  fromStatistics: Map<string, Contribution>,
  limit = 5,
) {
  const total = (source: Map<string, Contribution>, key: keyof Contribution) =>
    [...source.values()].reduce((sum, entry) => sum + entry[key], 0);
  const pick = (key: keyof Contribution, enough: number) => {
    const games = total(fromGames, key);
    const statistics = total(fromStatistics, key);
    // Totals above the goals scored belong to other games, so they cannot describe this set.
    const useStatistics = games < enough && statistics > games && statistics <= goalsScored;
    return { source: useStatistics ? fromStatistics : fromGames, covered: useStatistics ? statistics : games };
  };
  const top = (source: Map<string, Contribution>, key: keyof Contribution, other: keyof Contribution) =>
    [...source.entries()]
      .filter(([, entry]) => entry[key] > 0)
      .sort((left, right) => right[1][key] - left[1][key] || right[1][other] - left[1][other])
      .slice(0, limit)
      .map(([id, entry]) => ({ id, value: entry[key] }));

  const goals = pick('goals', goalsScored * FULL_SCORER_SHARE);
  const assists = pick('assists', goalsScored * MIN_ASSIST_SHARE);
  return {
    scorers: goals.covered >= goalsScored * MIN_SCORER_SHARE ? top(goals.source, 'goals', 'assists') : [],
    assisters: assists.covered >= goalsScored * MIN_ASSIST_SHARE ? top(assists.source, 'assists', 'goals') : [],
    /** Goals with a named scorer, when that is noticeably fewer than were scored. */
    partialGoals: goals.covered < goalsScored * FULL_SCORER_SHARE ? goals.covered : null,
  };
}
