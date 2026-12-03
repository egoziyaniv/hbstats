import type { ClubCard, ClubGame, Detector, Fact } from '../types';
import { cardEraStart, gameHe, played, recordHe, seasonHe } from '../util';

const EARLY = 30;

const clubReds = (g: ClubGame): ClubCard[] =>
  (g.cards ?? []).filter((c) => c.red && c.forClub).sort((a, b) => (a.minute ?? 999) - (b.minute ?? 999));
const firstRedMinute = (g: ClubGame) => clubReds(g)[0]?.minute ?? null;

/**
 * A club player sent off: how early (and when the club last went down to ten that early, and how
 * that game ended), the player's previous red cards, and the club's record when down to ten.
 * Comparisons with "every game" use only the seasons where card data is complete.
 */
export const redCards: Detector = ({ kind, target, history, clubHe }) => {
  if (kind !== 'POST' || !played(target)) return [];
  const reds = clubReds(target);
  if (!reds.length) return [];
  const first = reds[0];
  const facts: Fact[] = [];
  const past = history.filter(played);
  const from = cardEraStart([...past, target], target.seasonYear);
  const era = from == null ? [] : past.filter((h) => h.seasonYear >= from && h.cards != null);
  const eraHe = from == null ? '' : `מאז ${seasonHe(from)}`;
  const name = first.playerHe ?? 'שחקן';

  // 1. Down to ten early — when did that last happen, and how did it end?
  if (first.minute != null && first.minute <= EARLY && from != null) {
    const thr = first.minute <= 15 ? 15 : EARLY;
    const prior = era.filter((h) => { const m = firstRedMinute(h); return m != null && m <= thr; });
    const last = prior[prior.length - 1];
    const textHe = last
      ? `${name} הורחק כבר בדקה ${first.minute} — הפעם הראשונה מאז ${gameHe(last)} ש${clubHe} נותרה בעשרה עד הדקה ה-${thr} (אז: אדום בדקה ${firstRedMinute(last)}); ${prior.length + 1} פעמים ${eraHe}`
      : `${name} הורחק כבר בדקה ${first.minute} — הפעם הראשונה ${eraHe} ש${clubHe} נותרת בעשרה עד הדקה ה-${thr}`;
    facts.push({
      key: 'red-early', kind, scope: 'club', coverageHe: `${eraHe} (שנות נתוני הכרטיסים המלאים)`,
      rarity: last ? Math.min(0.85, 0.55 + (target.seasonYear - last.seasonYear) / 20) : 0.9,
      textHe, numbers: { minute: first.minute, threshold: thr, times: prior.length + 1 },
      evidenceGameIds: last ? [last.id, target.id] : [target.id],
    });
  }

  // 2. The player's own red cards in the club's shirt.
  for (const r of reds) {
    if (!r.playerKey) continue;
    const own = past.flatMap((h) => clubReds(h).filter((c) => c.playerKey === r.playerKey).map((c) => ({ g: h, c })));
    const who = r.playerHe ?? 'השחקן';
    if (!own.length) {
      facts.push({
        key: 'red-player', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.35,
        textHe: `האדום הראשון של ${who} במדי ${clubHe}`, numbers: {}, evidenceGameIds: [target.id],
      });
      continue;
    }
    const prev = own[own.length - 1];
    const early = r.minute != null && r.minute <= EARLY ? own.filter((x) => x.c.minute != null && x.c.minute <= EARLY) : [];
    const lastEarly = early[early.length - 1];
    const earlyPart = r.minute != null && r.minute <= EARLY
      ? (lastEarly
        ? (lastEarly === prev ? '' : `; אדום מוקדם קודם: דקה ${lastEarly.c.minute}, ${gameHe(lastEarly.g)}`)
        : '; הפעם הראשונה שהוא מורחק בחצי השעה הראשונה')
      : '';
    facts.push({
      key: 'red-player', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: own.length >= 2 ? 0.6 : 0.5,
      textHe: `האדום ה-${own.length + 1} של ${who} במדי ${clubHe}; הקודם: דקה ${prev.c.minute ?? '?'}, ${gameHe(prev.g)}${earlyPart}`,
      numbers: { reds: own.length + 1, prevMinute: prev.c.minute ?? '?' },
      evidenceGameIds: [prev.g.id, ...(lastEarly && lastEarly !== prev ? [lastEarly.g.id] : []), target.id],
    });
  }

  // 3. The club's record when down to ten before half-time, against its record overall.
  if (from != null && first.minute != null && first.minute <= 45) {
    const ten = era.filter((h) => { const m = firstRedMinute(h); return m != null && m <= 45; });
    if (ten.length >= 3) {
      const t = recordHe(ten);
      const all = recordHe(era);
      const winPct = (x: { w: number }, n: number) => Math.round((100 * x.w) / n);
      facts.push({
        key: 'red-ten-men', kind, scope: 'club', coverageHe: `${eraHe} (שנות נתוני הכרטיסים המלאים)`, rarity: 0.6,
        textHe: `${eraHe}, ב-${ten.length} משחקים שבהם ${clubHe} נותרה בעשרה לפני המחצית: ${t.w} ניצחונות, ${t.d} תיקו, ${t.l} הפסדים (${winPct(t, ten.length)}% ניצחונות, לעומת ${winPct(all, era.length)}% בכל ${era.length} המשחקים)`,
        numbers: { games: ten.length, w: t.w, d: t.d, l: t.l, winPct: winPct(t, ten.length), allWinPct: winPct(all, era.length), allGames: era.length },
        evidenceGameIds: ten.slice(-5).map((h) => h.id),
      });
    }
  }
  return facts;
};
