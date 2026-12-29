import { derivePlayerDeepStats } from '@/lib/deep-stats';
import { playerBreakdownFromGames } from '@/lib/team-player-stats-from-games';

const FIELDS = ['goals', 'assists', 'minutesPlayed', 'yellowCards', 'redCards'] as const;
type Totals = Record<(typeof FIELDS)[number], number>;
type SeasonRef = { id: string; name: string; year: number };

export type PlayerChartStat = Totals & {
  seasonId: string | null;
  competitionId: string | null;
  season: SeasonRef | null;
  seasonLabel: string | null;
};
export type PlayerChartGame = Parameters<typeof derivePlayerDeepStats>[1][number] & {
  competitionId: string | null;
  season: SeasonRef;
};

const zero = (): Totals => ({ goals: 0, assists: 0, minutesPlayed: 0, yellowCards: 0, redCards: 0 });
const combine = (left: Totals, right: Totals, how: (a: number, b: number) => number) =>
  Object.fromEntries(FIELDS.map((field) => [field, how(left[field], right[field])])) as Totals;
const add = (a: number, b: number) => a + b;

/**
 * One line per season for a player's charts. PlayerStatistics lags the current season and is
 * partial for many past ones, while old games lack lineups or assists; so each competition takes
 * the fuller of the two, field by field, before the competitions are added up.
 */
export function buildPlayerSeasonTotals(playerIds: string[], stats: PlayerChartStat[], games: PlayerChartGame[]) {
  type Season = { name: string; year: number; imported: Map<string, Totals>; played: Map<string, PlayerChartGame[]> };
  const seasons = new Map<string, Season>();
  const seasonOf = (key: string, name: string, year: number) => {
    const existing = seasons.get(key);
    if (existing) return existing;
    const created: Season = { name, year, imported: new Map(), played: new Map() };
    seasons.set(key, created);
    return created;
  };

  for (const stat of stats) {
    const label = stat.season?.name ?? stat.seasonLabel ?? 'עונה';
    const season = seasonOf(stat.seasonId ?? label, label, stat.season?.year ?? (Number(label.match(/\d{4}/)?.[0]) || 0));
    const competition = stat.competitionId ?? '';
    // The same season line is often stored under two rows of one player, so repeats are not added;
    // a mid-season move still counts in full, through the games.
    season.imported.set(competition, combine(season.imported.get(competition) ?? zero(), stat, Math.max));
  }
  for (const game of games) {
    const season = seasonOf(game.season.id, game.season.name, game.season.year);
    const competition = game.competitionId ?? '';
    season.played.set(competition, [...(season.played.get(competition) ?? []), game]);
  }

  const own = new Set(playerIds);
  const countGames = (list: PlayerChartGame[]): Totals => {
    const counted = playerBreakdownFromGames(list, null, (id) => (own.has(id) ? 'player' : null)).totals.get('player');
    return {
      goals: counted?.goals ?? 0,
      assists: counted?.assists ?? 0,
      yellowCards: counted?.yellowCards ?? 0,
      redCards: counted?.redCards ?? 0,
      minutesPlayed: playerIds.reduce((sum, id) => sum + derivePlayerDeepStats(id, list).minutesPlayed, 0),
    };
  };

  return [...seasons.values()]
    .sort((left, right) => left.year - right.year)
    .map((season) => {
      let total = zero();
      for (const competition of new Set([...season.imported.keys(), ...season.played.keys()])) {
        if (competition === '') continue;
        total = combine(total, combine(season.imported.get(competition) ?? zero(), countGames(season.played.get(competition) ?? []), Math.max), add);
      }
      // A row with no competition is a whole-season total, not one more competition to add.
      total = combine(total, combine(season.imported.get('') ?? zero(), countGames(season.played.get('') ?? []), Math.max), Math.max);
      return { seasonName: season.name, ...total };
    })
    .filter((row) => FIELDS.some((field) => row[field] > 0));
}
