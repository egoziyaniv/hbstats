import type { ClubGame, LeagueGame } from './types';

/** Hebrew sports convention: the subject's goals on the right → "2:5" for a 5-2 win. */
export const scoreHe = (forGoals: number, againstGoals: number) => `${againstGoals}:${forGoals}`;
export const seasonHe = (year: number) => `${year}/${String((year + 1) % 100).padStart(2, '0')}`;
export const resultOf = (g: { gf: number | null; ga: number | null }) =>
  g.gf == null || g.ga == null ? null : g.gf > g.ga ? 'W' : g.gf === g.ga ? 'D' : 'L';
export const played = (g: ClubGame) => g.gf != null && g.ga != null;

export function halfTime(g: ClubGame): { f: number; a: number } | null {
  if (!g.goals) return null;
  const first = g.goals.filter((x) => x.minute <= 45);
  return { f: first.filter((x) => x.forClub).length, a: first.filter((x) => !x.forClub).length };
}

export function htState(g: ClubGame): 'lead' | 'level' | 'trail' | null {
  const ht = halfTime(g);
  if (!ht) return null;
  return ht.f > ht.a ? 'lead' : ht.f === ht.a ? 'level' : 'trail';
}

export const seasonLeagueGames = (games: ClubGame[], year: number) =>
  games.filter((g) => g.isLeague && g.seasonYear === year && played(g));

/** Share of games carrying the data a stat needs — detectors stay silent below MIN_COVERAGE. */
export const coverage = (games: ClubGame[], pick: (g: ClubGame) => boolean) =>
  games.length ? games.filter(pick).length / games.length : 0;
export const MIN_COVERAGE = 0.8;

export const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0);

export interface TeamGame { game: LeagueGame; home: boolean; gf: number; ga: number }

/** Each club's league games from its own point of view, oldest first. */
export function teamSequences(league: LeagueGame[]): Map<string, TeamGame[]> {
  const m = new Map<string, TeamGame[]>();
  const add = (k: string, t: TeamGame) => {
    const a = m.get(k);
    if (a) a.push(t);
    else m.set(k, [t]);
  };
  for (const g of league) {
    add(g.homeKey, { game: g, home: true, gf: g.hs, ga: g.as });
    add(g.awayKey, { game: g, home: false, gf: g.as, ga: g.hs });
  }
  return m;
}

export const teamHe = (t: TeamGame) => (t.home ? t.game.homeHe : t.game.awayHe);

/** True when the target is a top-flight game inside the era where we hold every league game. */
export const inLeagueEra = (target: ClubGame, leagueFrom: number | null) =>
  leagueFrom != null && target.competitionId === 'comp_liga_haal' && target.seasonYear >= leagueFrom;

export const leagueCoverageHe = (leagueFrom: number) => `בליגה הבכירה מאז ${seasonHe(leagueFrom)}`;

/** 30.11.2026 — the Israeli date form. */
export const dateHe = (d: Date) =>
  `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}`;

/** "הפסד 4:0" — the result word keeps the Hebrew score order from being misread. */
export const resultScoreHe = (g: { gf: number | null; ga: number | null }) =>
  `${{ W: 'ניצחון', D: 'תיקו', L: 'הפסד' }[resultOf(g)!]} ${scoreHe(g.gf!, g.ga!)}`;

/** "הפסד 4:0 בחוץ מול מכבי נתניה, 30.11.2026" — a past game in one phrase, score from the club's side. */
export const gameHe = (g: ClubGame) =>
  `${resultScoreHe(g)} ${g.atHome ? 'בבית מול' : 'בחוץ מול'} ${g.opponentHe}, ${dateHe(g.date)}`;

/** Hebrew ordinal (masculine) for small counts: 2 → "שני". */
const ORD = ['', 'ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי', 'שמיני', 'תשיעי', 'עשירי'];
export const ordHe = (n: number) => ORD[n] ?? `ה-${n}`;

export const recordHe = (games: ClubGame[]) => {
  const w = games.filter((x) => resultOf(x) === 'W').length;
  const d = games.filter((x) => resultOf(x) === 'D').length;
  return { w, d, l: games.length - w - d };
};

/**
 * First season of the unbroken run of seasons (up to `upTo`) in which at least MIN_COVERAGE of
 * the club's played games carry card data. Null when that run is shorter than three seasons.
 * The season of `upTo` itself is still running and is not judged.
 */
export function cardEraStart(games: ClubGame[], upTo: number): number | null {
  const bySeason = new Map<number, ClubGame[]>();
  for (const g of games) {
    if (!played(g) || g.seasonYear >= upTo) continue;
    const a = bySeason.get(g.seasonYear);
    if (a) a.push(g);
    else bySeason.set(g.seasonYear, [g]);
  }
  let from: number | null = null;
  for (let y = upTo - 1; bySeason.has(y) && coverage(bySeason.get(y)!, (g) => g.cards != null) >= MIN_COVERAGE; y -= 1) from = y;
  return from != null && upTo - from >= 3 ? from : null;
}
