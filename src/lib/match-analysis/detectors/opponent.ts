import type { Detector, Fact } from '../types';
import { dateHe, played, recordHe, resultOf, resultScoreHe, scoreHe, seasonHe } from '../util';

/** The opponent and the ground: first win (ever / in years), biggest-ever win; PRE: the head-to-head record. */
export const opponent: Detector = ({ kind, target, history, clubHe }) => {
  const meetings = history.filter((h) => played(h) && h.opponentKey === target.opponentKey);
  const opp = target.opponentHe;
  const facts: Fact[] = [];

  if (kind === 'PRE') {
    if (!meetings.length) {
      return [{
        key: 'opponent-record', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.65,
        textHe: `מפגש ראשון אי-פעם של ${clubHe} מול ${opp}`, numbers: { meetings: 0 }, evidenceGameIds: [],
      }];
    }
    const w = meetings.filter((m) => resultOf(m) === 'W').length;
    const d = meetings.filter((m) => resultOf(m) === 'D').length;
    const l = meetings.length - w - d;
    const last = meetings[meetings.length - 1];
    facts.push({
      key: 'opponent-record', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.5,
      textHe: `מאזן מול ${opp}: ${w} ניצחונות, ${d} תיקו ו-${l} הפסדים ב-${meetings.length} מפגשים; האחרון: ${resultScoreHe(last)} ב-${seasonHe(last.seasonYear)}`,
      numbers: { wins: w, draws: d, losses: l, meetings: meetings.length, lastGf: last.gf!, lastGa: last.ga!, lastSeason: seasonHe(last.seasonYear) },
      evidenceGameIds: meetings.slice(-5).map((m) => m.id),
    });
    if (meetings.length >= 3) {
      const recent = meetings.slice(-5);
      facts.push({
        key: 'opponent-recent', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.5,
        textHe: `המפגשים האחרונים מול ${opp} (מהישן לחדש): ${recent.map((m) => `${resultScoreHe(m)} ${m.atHome ? 'בבית' : 'בחוץ'} (${dateHe(m.date)})`).join(' · ')}`,
        numbers: Object.fromEntries(recent.map((m, i) => [`m${i + 1}`, `${m.gf}-${m.ga}`])),
        evidenceGameIds: recent.map((m) => m.id),
      });
      // The run the club is on against this opponent.
      const tail = (ok: (r: string | null) => boolean) => {
        let n = 0;
        for (let i = meetings.length - 1; i >= 0 && ok(resultOf(meetings[i])); i -= 1) n += 1;
        return n;
      };
      const runs = [
        { n: tail((r) => r === 'W'), min: 3, he: `${clubHe} ניצחה ב-%n המפגשים האחרונים מול ${opp}`, rarity: 0.65 },
        { n: tail((r) => r === 'L'), min: 3, he: `${clubHe} הפסידה ב-%n המפגשים האחרונים מול ${opp}`, rarity: 0.65 },
        { n: tail((r) => r !== 'L'), min: 4, he: `${clubHe} לא הפסידה ל${opp} ב-%n המפגשים האחרונים`, rarity: 0.6 },
        { n: tail((r) => r !== 'W'), min: 4, he: `${clubHe} לא ניצחה את ${opp} ב-%n המפגשים האחרונים`, rarity: 0.6 },
      ].find((r) => r.n >= r.min);
      if (runs) {
        facts.push({
          key: 'opponent-run', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: Math.min(0.85, runs.rarity + runs.n / 50),
          textHe: runs.he.replace('%n', String(runs.n)), numbers: { run: runs.n },
          evidenceGameIds: meetings.slice(-runs.n).map((m) => m.id),
        });
      }
      const sameSide = meetings.filter((m) => m.atHome === target.atHome);
      if (sameSide.length >= 3) {
        const r = recordHe(sameSide);
        facts.push({
          key: 'opponent-side-record', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.45,
          textHe: `${target.atHome ? 'בבית' : 'בחוץ'} מול ${opp}: ${r.w} ניצחונות, ${r.d} תיקו ו-${r.l} הפסדים ב-${sameSide.length} מפגשים`,
          numbers: { wins: r.w, draws: r.d, losses: r.l, meetings: sameSide.length },
          evidenceGameIds: sameSide.slice(-5).map((m) => m.id),
        });
      }
    }
    if (target.venueKey) {
      const there = history.filter((h) => played(h) && h.venueKey === target.venueKey && h.atHome === target.atHome && h.opponentKey === target.opponentKey);
      if (there.length >= 3 && !target.atHome) {
        const tw = there.filter((m) => resultOf(m) === 'W').length;
        facts.push({
          key: 'venue-record', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.45,
          textHe: `ב${target.venueHe ?? 'מגרש הזה'} מול ${opp}: ${tw} ניצחונות ב-${there.length} ביקורים`,
          numbers: { wins: tw, visits: there.length }, evidenceGameIds: there.slice(-5).map((m) => m.id),
        });
      }
    }
    return facts;
  }

  if (resultOf(target) === 'L') {
    const losses = meetings.filter((m) => resultOf(m) === 'L');
    const lastLoss = losses[losses.length - 1];
    if (!losses.length && meetings.length >= 4) {
      facts.push({
        key: 'opponent-first-loss', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.85,
        textHe: `הפסד ראשון אי-פעם של ${clubHe} ל${opp}, במפגש ה-${meetings.length + 1}`,
        numbers: { meeting: meetings.length + 1 }, evidenceGameIds: [target.id],
      });
    } else if (lastLoss && target.seasonYear - lastLoss.seasonYear >= 5) {
      facts.push({
        key: 'opponent-first-loss', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.6,
        textHe: `הפסד ראשון ל${opp} מאז ${seasonHe(lastLoss.seasonYear)}`,
        numbers: { since: seasonHe(lastLoss.seasonYear) }, evidenceGameIds: [lastLoss.id, target.id],
      });
    }
    const margin = target.ga! - target.gf!;
    if (meetings.length >= 5 && margin >= 2) {
      const worse = losses.filter((m) => m.ga! - m.gf! >= margin);
      if (!worse.length) {
        facts.push({
          key: 'opponent-biggest-loss', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.85,
          textHe: `${scoreHe(target.gf!, target.ga!)} — ההפסד הגדול ביותר אי-פעם של ${clubHe} מול ${opp} (${meetings.length + 1} מפגשים)`,
          numbers: { gf: target.gf!, ga: target.ga!, meetings: meetings.length + 1 }, evidenceGameIds: [target.id],
        });
      } else {
        const w = worse[worse.length - 1];
        if (target.seasonYear - w.seasonYear >= 5) {
          facts.push({
            key: 'opponent-biggest-loss', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: Math.min(0.8, 0.45 + (target.seasonYear - w.seasonYear) / 30),
            textHe: `ההפסד הגדול ביותר ל${opp} מאז הפסד ${scoreHe(w.gf!, w.ga!)} ב-${dateHe(w.date)}`,
            numbers: { since: dateHe(w.date) }, evidenceGameIds: [w.id, target.id],
          });
        }
      }
    }
    return facts;
  }
  if (resultOf(target) !== 'W') return facts;
  const wins = meetings.filter((m) => resultOf(m) === 'W');
  if (!wins.length && meetings.length >= 3) {
    facts.push({
      key: 'opponent-first-win', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.9,
      textHe: `ניצחון ראשון אי-פעם של ${clubHe} על ${opp}, במפגש ה-${meetings.length + 1}`,
      numbers: { meeting: meetings.length + 1 }, evidenceGameIds: [target.id],
    });
  } else if (wins.length) {
    const lastWin = wins[wins.length - 1];
    if (target.seasonYear - lastWin.seasonYear >= 5) {
      facts.push({
        key: 'opponent-first-win', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.6,
        textHe: `ניצחון ראשון על ${opp} מאז ${seasonHe(lastWin.seasonYear)}`,
        numbers: { since: seasonHe(lastWin.seasonYear) }, evidenceGameIds: [lastWin.id, target.id],
      });
    }
    const margin = target.gf! - target.ga!;
    if (meetings.length >= 5 && wins.every((m) => m.gf! - m.ga! < margin)) {
      facts.push({
        key: 'opponent-biggest-win', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.8,
        textHe: `${scoreHe(target.gf!, target.ga!)} — הניצחון הגדול ביותר אי-פעם של ${clubHe} על ${opp} (${meetings.length + 1} מפגשים)`,
        numbers: { gf: target.gf!, ga: target.ga!, meetings: meetings.length + 1 }, evidenceGameIds: [target.id],
      });
    }
  }
  if (!target.atHome && target.venueKey) {
    const visits = history.filter((h) => played(h) && !h.atHome && h.venueKey === target.venueKey);
    const venueWins = visits.filter((m) => resultOf(m) === 'W');
    const lastVenueWin = venueWins[venueWins.length - 1];
    const place = target.venueHe ?? 'מגרש הזה';
    if (!lastVenueWin && visits.length >= 3) {
      facts.push({
        key: 'venue-first-win', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.75,
        textHe: `ניצחון חוץ ראשון אי-פעם ב${place}, בביקור ה-${visits.length + 1}`,
        numbers: { visit: visits.length + 1 }, evidenceGameIds: [target.id],
      });
    } else if (lastVenueWin && target.seasonYear - lastVenueWin.seasonYear >= 5) {
      facts.push({
        key: 'venue-first-win', kind, scope: 'club', coverageHe: 'בתולדות המועדון', rarity: 0.55,
        textHe: `ניצחון ראשון ב${place} מאז ${seasonHe(lastVenueWin.seasonYear)}`,
        numbers: { since: seasonHe(lastVenueWin.seasonYear) }, evidenceGameIds: [lastVenueWin.id, target.id],
      });
    }
  }
  return facts;
};
