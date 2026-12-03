import type { ClubGame, Detector, Fact } from '../types';
import { gameHe, played, seasonHe } from '../util';

const HEAVY = 4;

/**
 * Four or more goals conceded (or scored): when did it last happen at all, how often this season,
 * and when did it last happen against this opponent.
 */
export const heavyScore: Detector = ({ kind, target, history, clubHe }) => {
  if (kind !== 'POST' || !played(target)) return [];
  const past = history.filter(played);
  const opp = target.opponentHe;
  const facts: Fact[] = [];

  for (const side of ['against', 'for'] as const) {
    const n = side === 'against' ? target.ga! : target.gf!;
    if (n < HEAVY) continue;
    const goals = (h: ClubGame) => (side === 'against' ? h.ga! : h.gf!);
    const what = side === 'against' ? `${clubHe} ספגה ${n} שערים או יותר` : `${clubHe} כבשה ${n} שערים או יותר`;
    const hits = past.filter((h) => goals(h) >= n);
    const last = hits[hits.length - 1];

    if (!last) {
      facts.push({
        key: `heavy-${side}`, kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 1,
        textHe: `לראשונה בתולדות המועדון ש${what} במשחק רשמי`,
        numbers: { goals: n }, evidenceGameIds: [target.id],
      });
    } else {
      const gamesSince = past.length - past.indexOf(last);
      const thisSeason = hits.filter((h) => h.seasonYear === target.seasonYear).length;
      const recentRepeat = gamesSince <= 15 && thisSeason > 0;
      const textHe = recentRepeat
        ? `הפעם ה-${thisSeason + 1} העונה ש${what}; הקודמת לפני ${gamesSince} משחקים בלבד (${gameHe(last)})`
        : `לראשונה מאז ${gameHe(last)} ש${what} — ${gamesSince} משחקים רשמיים`;
      facts.push({
        key: `heavy-${side}`, kind, scope: 'club', coverageHe: 'בתולדות המועדון',
        rarity: recentRepeat ? 0.6 : Math.min(0.9, 0.4 + gamesSince / 200),
        textHe, numbers: { goals: n, gamesSince, thisSeason: thisSeason + 1 },
        evidenceGameIds: [last.id, target.id],
      });
    }

    const meetings = past.filter((h) => h.opponentKey === target.opponentKey);
    if (meetings.length < 3) continue;
    const oppHits = meetings.filter((h) => goals(h) >= n);
    const oppLast = oppHits[oppHits.length - 1];
    const whoScored = side === 'against' ? `${opp} כובשת ${n} שערים או יותר מול ${clubHe}` : `${clubHe} כובשת ${n} שערים או יותר מול ${opp}`;
    if (!oppLast) {
      facts.push({
        key: `heavy-${side}-opponent`, kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.85,
        textHe: `לראשונה ב-${meetings.length + 1} מפגשים ש${whoScored}`,
        numbers: { goals: n, meetings: meetings.length + 1 }, evidenceGameIds: [target.id],
      });
    } else {
      const years = target.seasonYear - oppLast.seasonYear;
      facts.push({
        key: `heavy-${side}-opponent`, kind, scope: 'club', coverageHe: 'בתולדות המועדון',
        rarity: Math.min(0.85, 0.4 + years / 25),
        textHe: `לראשונה מאז ${seasonHe(oppLast.seasonYear)} ש${whoScored} (אז: ${gameHe(oppLast)}); ${oppHits.length + 1} פעמים ב-${meetings.length + 1} מפגשים`,
        numbers: { goals: n, times: oppHits.length + 1, meetings: meetings.length + 1, since: seasonHe(oppLast.seasonYear) },
        evidenceGameIds: [oppLast.id, target.id],
      });
    }
  }
  return facts;
};
