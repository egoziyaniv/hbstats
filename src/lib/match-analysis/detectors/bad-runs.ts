import type { ClubGame, Detector, Fact } from '../types';
import { dateHe, ordHe, played, resultOf, scoreHe, seasonHe } from '../util';

interface Run { length: number; first: ClubGame; last: ClubGame }

/** Maximal runs of games satisfying `ok`, oldest first; the last may still be open. */
function runsOf(games: ClubGame[], ok: (g: ClubGame) => boolean): Run[] {
  const out: Run[] = [];
  let cur: Run | null = null;
  for (const g of games) {
    if (ok(g)) cur = cur ? { ...cur, length: cur.length + 1, last: g } : { length: 1, first: g, last: g };
    else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

const KINDS = [
  { key: 'loss', ok: (g: ClubGame) => resultOf(g) === 'L', noun: 'הפסדים', one: 'הפסד' },
  { key: 'winless', ok: (g: ClubGame) => resultOf(g) !== 'W', noun: 'משחקים בלי ניצחון', one: 'משחק' },
] as const;

const SCOPES = [
  { key: 'league', label: ' בליגה', pick: (g: ClubGame) => g.isLeague, min: { loss: 2, winless: 4 } },
  { key: 'all', label: ' בכל המסגרות', pick: (_g: ClubGame) => true, min: { loss: 3, winless: 5 } },
] as const;

const spanHe = (r: Run) => (r.length === 1 ? dateHe(r.first.date) : `${dateHe(r.first.date)}–${dateHe(r.last.date)}`);

/** How the open run compares with the past: last time one this long ended, and the club record. */
function compare(open: Run, earlier: Run[]) {
  const longer = earlier.filter((r) => r.length >= open.length);
  const lastLonger = longer[longer.length - 1] ?? null;
  const record = earlier.reduce<Run | null>((m, r) => (!m || r.length > m.length ? r : m), null);
  return { lastLonger, record };
}

/**
 * Losing / winless runs — in the league and across every competition (Europe and cups included):
 * POST says when the club last had one this long, or that it ended one; PRE says what one more
 * defeat would mean, and gives the recent form.
 */
export const badRuns: Detector = ({ kind, target, history, clubHe }) => {
  const facts: Fact[] = [];
  const base = history.filter(played);
  const seqAll = kind === 'POST' && played(target) ? [...base, target] : base;
  const scopes = SCOPES.filter((s) => s.key === 'all' || target.isLeague);
  const reported = new Map<string, number>(); // kind → length already reported in a narrower scope

  for (const k of KINDS) {
    for (const s of scopes) {
      const seq = seqAll.filter(s.pick);
      const all = runsOf(seq, k.ok);
      const lastGame = seq[seq.length - 1];
      const open = all.length && lastGame && all[all.length - 1].last === lastGame ? all[all.length - 1] : null;
      const c = open?.length ?? 0;
      if (!open || c < s.min[k.key]) continue;
      if (kind === 'POST' && open.last !== target) continue;
      // The all-competition run says nothing new when it is the league run.
      if (reported.get(k.key) === c) continue;
      // A winless run that is all defeats is already told by the losing run.
      const lossRun = runsOf(seq, KINDS[0].ok).at(-1);
      if (k.key === 'winless' && lossRun?.last === open.last && lossRun.length === c) continue;
      reported.set(k.key, c);

      const { lastLonger, record } = compare(open, all.slice(0, -1));
      const M = record?.length ?? 0;
      const recordPart = record ? `${M}, ${seasonHe(record.last.seasonYear)}` : '';

      if (kind === 'POST') {
        const head = k.key === 'loss' ? `הפסד ${ordHe(c)} ברצף${s.label}` : `${c} ${k.noun} ברצף${s.label}`;
        let textHe: string;
        let rarity: number;
        if (!lastLonger) {
          textHe = record
            ? `${head} — שיא שלילי חדש למועדון (הקודם: ${recordPart})`
            : `${head} — לראשונה בתולדות ${clubHe}`;
          rarity = 0.95;
        } else {
          const years = target.seasonYear - lastLonger.last.seasonYear;
          textHe = `${head} — לראשונה מאז ${seasonHe(lastLonger.last.seasonYear)} (${lastLonger.length} ${k.noun} ברצף, ${spanHe(lastLonger)}); שיא המועדון: ${recordPart}`;
          rarity = Math.min(0.9, 0.45 + years / 20 + (c >= 4 ? 0.1 : 0));
        }
        facts.push({
          key: `run-${k.key}-${s.key}`, kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity, textHe,
          numbers: { current: c, record: M }, evidenceGameIds: [open.first.id, target.id],
        });
      } else {
        const next = c + 1;
        const tail = next > M
          ? ` — שיא שלילי למועדון${record ? ` (עד היום: ${recordPart})` : ''}`
          : lastLonger && lastLonger.length >= next
            ? ` — רצף שלא היה מאז ${seasonHe(lastLonger.last.seasonYear)}`
            : '';
        const nowHe = k.key === 'loss' ? `${c} הפסדים ברצף${s.label}` : `${c} משחקים ברצף בלי ניצחון${s.label}`;
        const thenHe = k.key === 'loss' ? `הפסד נוסף יהיה ${next <= 10 ? `ה${ordHe(next)}` : `ה-${next}`} ברצף` : `משחק נוסף בלי ניצחון יהיה ה-${next} ברצף`;
        facts.push({
          key: `run-${k.key}-${s.key}`, kind, scope: 'club', coverageHe: 'בתולדות המועדון',
          rarity: next > M ? 0.9 : tail ? 0.7 : 0.55,
          textHe: `${clubHe} מגיעה אחרי ${nowHe}; ${thenHe}${tail}`,
          numbers: { current: c, next, record: M }, evidenceGameIds: [open.first.id, open.last.id],
        });
      }
    }
  }

  if (kind === 'POST' && played(target) && resultOf(target) === 'W') {
    // A win that ends a long winless run, across all competitions.
    const before = runsOf(base, KINDS[1].ok);
    const lastPrev = base[base.length - 1];
    const ended = before.length && lastPrev && before[before.length - 1].last === lastPrev ? before[before.length - 1] : null;
    if (ended && ended.length >= 4) {
      facts.push({
        key: 'run-winless-ended', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: Math.min(0.8, 0.4 + ended.length / 20),
        textHe: `ניצחון ראשון אחרי ${ended.length} משחקים בלי ניצחון בכל המסגרות (מאז ${dateHe(ended.first.date)})`,
        numbers: { ended: ended.length }, evidenceGameIds: [ended.first.id, target.id],
      });
    }
  }

  if (kind === 'PRE' && base.length >= 5) {
    const last5 = base.slice(-5);
    const letter = { W: 'נ', D: 'ת', L: 'ה' } as const;
    facts.push({
      key: 'form', kind, scope: 'club', coverageHe: 'חמשת המשחקים הרשמיים האחרונים', rarity: 0.5,
      textHe: `הכושר בחמשת המשחקים האחרונים (מהישן לחדש): ${last5.map((x) => `${letter[resultOf(x)!]} ${scoreHe(x.gf!, x.ga!)} מול ${x.opponentHe}`).join(' · ')}`,
      numbers: Object.fromEntries(last5.map((x, i) => [`g${i + 1}`, `${x.gf}-${x.ga}`])),
      evidenceGameIds: last5.map((x) => x.id),
    });
  }
  return facts;
};
