// Every Beer Sheva game in a European competition, grouped into campaigns (one per season).
import prisma from '@/lib/prisma';
import { hbsGameWhere } from '@/lib/videos/service';
import { HAPOEL_BEER_SHEVA_API_ID } from '@/lib/home-club-hub';

export const EUROPEAN_COMPETITIONS_EN = [
  'UEFA Champions League', 'UEFA Europa League', 'UEFA Europa Conference League',
  'UEFA Cup', "Cup Winners' Cup", 'Intertoto Cup',
];

export interface EuroGame {
  id: string;
  date: string;
  opponent: string;
  home: boolean;
  goalsFor: number | null;
  goalsAgainst: number | null;
  result: 'W' | 'D' | 'L' | null;
  round: string | null;
  competition: string;
  penalties: string | null;
}

export interface EuroCampaign {
  season: string; // "2016/17"
  competitions: string[];
  games: EuroGame[];
  record: { played: number; w: number; d: number; l: number; gf: number; ga: number };
}

const isHbs = (t: { apiFootballId: number | null; nameHe: string }) =>
  t.apiFootballId === HAPOEL_BEER_SHEVA_API_ID || (/^הפועל/.test(t.nameHe) && /באר[ -]שבע/.test(t.nameHe));

const ROUND_HE: Array<[RegExp, string]> = [
  [/^1st Qualifying Round/i, 'סיבוב מוקדם ראשון'], [/^2nd Qualifying Round/i, 'סיבוב מוקדם שני'],
  [/^3rd Qualifying Round/i, 'סיבוב מוקדם שלישי'], [/^Play-offs?/i, 'פלייאוף'],
  [/^Group ([A-Z]) - (\d+)/i, 'בית $1 · מחזור $2'], [/^Group Stage - (\d+)/i, 'שלב הבתים · מחזור $1'],
  [/^League Stage - (\d+)/i, 'שלב הליגה · מחזור $1'], [/^16th Finals/i, 'שלב 32 האחרונות'],
  [/^Round of 16/i, 'שמינית הגמר'], [/^Knockout Round Play-offs/i, 'פלייאוף נוקאאוט'],
];
function roundHe(he: string | null, en: string | null): string | null {
  if (he) return he;
  if (!en) return null;
  for (const [re, out] of ROUND_HE) if (re.test(en)) return en.replace(re, out);
  return en;
}

const seasonOf = (d: Date) => {
  const y = d.getUTCFullYear();
  const start = d.getUTCMonth() >= 5 ? y : y - 1; // European seasons start in June/July
  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`;
};

export async function getEuropeanCampaigns(): Promise<EuroCampaign[]> {
  const rows = await prisma.game.findMany({
    where: { AND: [hbsGameWhere, { competition: { nameEn: { in: EUROPEAN_COMPETITIONS_EN } } }], status: { not: 'CANCELLED' } },
    select: {
      id: true, dateTime: true, status: true, homeScore: true, awayScore: true, homePenalty: true, awayPenalty: true,
      roundNameHe: true, roundNameEn: true,
      competition: { select: { nameHe: true, nameEn: true } },
      homeTeam: { select: { nameHe: true, nameEn: true, apiFootballId: true } },
      awayTeam: { select: { nameHe: true, nameEn: true, apiFootballId: true } },
    },
    orderBy: { dateTime: 'asc' },
  });
  const bySeason = new Map<string, EuroCampaign>();
  for (const g of rows) {
    const home = isHbs(g.homeTeam);
    const played = g.status === 'COMPLETED' && g.homeScore != null && g.awayScore != null;
    const gf = played ? (home ? g.homeScore! : g.awayScore!) : null;
    const ga = played ? (home ? g.awayScore! : g.homeScore!) : null;
    const opp = home ? g.awayTeam : g.homeTeam;
    const comp = g.competition?.nameHe || g.competition?.nameEn || '';
    const pens = g.homePenalty != null && g.awayPenalty != null ? (home ? `${g.homePenalty}-${g.awayPenalty}` : `${g.awayPenalty}-${g.homePenalty}`) : null;
    const game: EuroGame = {
      id: g.id, date: g.dateTime.toISOString(), opponent: opp.nameHe || opp.nameEn, home,
      goalsFor: gf, goalsAgainst: ga, result: gf == null ? null : gf > ga! ? 'W' : gf < ga! ? 'L' : 'D',
      round: roundHe(g.roundNameHe, g.roundNameEn), competition: comp, penalties: pens,
    };
    const s = seasonOf(g.dateTime);
    if (!bySeason.has(s)) bySeason.set(s, { season: s, competitions: [], games: [], record: { played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 } });
    const c = bySeason.get(s)!;
    c.games.push(game);
    if (!c.competitions.includes(comp)) c.competitions.push(comp);
    if (game.result) {
      c.record.played++; c.record[game.result === 'W' ? 'w' : game.result === 'D' ? 'd' : 'l']++;
      c.record.gf += gf!; c.record.ga += ga!;
    }
  }
  return [...bySeason.values()].sort((a, b) => b.season.localeCompare(a.season));
}
