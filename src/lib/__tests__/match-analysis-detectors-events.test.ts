import { g, input, red } from './match-analysis-fixtures';
import { heavyScore } from '@/lib/match-analysis/detectors/heavy-score';
import { badRuns } from '@/lib/match-analysis/detectors/bad-runs';
import { redCards } from '@/lib/match-analysis/detectors/red-cards';
import { opponent } from '@/lib/match-analysis/detectors/opponent';
import { cardEraStart, dateHe } from '@/lib/match-analysis/util';
import type { ClubGame } from '@/lib/match-analysis/types';

const L = (p: Partial<ClubGame> = {}) => g({ gf: 0, ga: 1, ...p });
const W = (p: Partial<ClubGame> = {}) => g({ gf: 2, ga: 0, ...p });

describe('heavyScore', () => {
  it('says when the club last conceded four, overall and against this opponent', () => {
    const old = g({ gf: 1, ga: 5, seasonYear: 2001, opponentKey: 'net', opponentHe: 'נתניה' });
    const filler = Array.from({ length: 30 }, () => W({ seasonYear: 2010 }));
    const meetings = [g({ opponentKey: 'net', opponentHe: 'נתניה' }), g({ opponentKey: 'net', opponentHe: 'נתניה' })];
    const t = g({ gf: 0, ga: 4, atHome: false, seasonYear: 2026, opponentKey: 'net', opponentHe: 'נתניה' });
    const facts = heavyScore(input(t, [old, ...filler, ...meetings]));
    const overall = facts.find((f) => f.key === 'heavy-against')!;
    expect(overall.textHe).toContain('לראשונה מאז הפסד 5:1');
    expect(overall.textHe).toContain('ספגה 4 שערים או יותר');
    expect(overall.numbers.gamesSince).toBe(33);
    const opp = facts.find((f) => f.key === 'heavy-against-opponent')!;
    expect(opp.textHe).toContain('לראשונה מאז 2001/02 שנתניה כובשת 4');
    expect(opp.numbers.times).toBe(2);
  });
  it('calls a second heavy defeat within weeks "the Nth this season"', () => {
    const usg = g({ gf: 0, ga: 4, seasonYear: 2026, opponentHe: 'יוניון' });
    const t = g({ gf: 0, ga: 4, seasonYear: 2026 });
    const [f] = heavyScore(input(t, [usg, W({ seasonYear: 2026 }), W({ seasonYear: 2026 })]));
    expect(f.textHe).toContain('הפעם ה-2 העונה');
    expect(f.textHe).toContain('לפני 3 משחקים בלבד');
  });
  it('stays silent under four', () => {
    expect(heavyScore(input(g({ gf: 0, ga: 3 }), []))).toHaveLength(0);
  });
});

describe('badRuns', () => {
  it('reports a second straight league loss and a fourth across competitions with when it last happened', () => {
    const old = [L({ seasonYear: 2019 }), L({ seasonYear: 2019, isLeague: false, competitionId: 'uefa' }), L({ seasonYear: 2019 }), L({ seasonYear: 2019 }), W({ seasonYear: 2019 })];
    const recent = [W({ seasonYear: 2026 }), L({ seasonYear: 2026, isLeague: false, competitionId: 'uefa' }), L({ seasonYear: 2026 }), L({ seasonYear: 2026, isLeague: false, competitionId: 'uefa' })];
    const t = L({ seasonYear: 2026 });
    const facts = badRuns(input(t, [...old, ...recent]));
    const league = facts.find((f) => f.key === 'run-loss-league')!;
    expect(league.textHe).toMatch(/^הפסד שני ברצף בליגה — לראשונה מאז 2019\/20/);
    const all = facts.find((f) => f.key === 'run-loss-all')!;
    expect(all.textHe).toMatch(/^הפסד רביעי ברצף בכל המסגרות — לראשונה מאז 2019\/20 \(4 הפסדים ברצף/);
  });
  it('does not repeat the all-competition run when it is the league run', () => {
    const t = L();
    const facts = badRuns(input(t, [W(), L(), L()]));
    expect(facts.map((f) => f.key)).toEqual(['run-loss-league']);
    expect(facts[0].textHe).toContain('הפסד שלישי ברצף בליגה — לראשונה בתולדות');
  });
  it('before the game: what one more defeat means, and the form', () => {
    const hist = [W(), W(), L(), L(), L({ isLeague: false, competitionId: 'uefa' }), L()];
    const facts = badRuns(input(g({ gf: null, ga: null }), hist, { kind: 'PRE' }));
    const all = facts.find((f) => f.key === 'run-loss-all')!;
    expect(all.textHe).toContain('מגיעה אחרי 4 הפסדים ברצף בכל המסגרות; הפסד נוסף יהיה החמישי ברצף — שיא שלילי למועדון');
    expect(facts.find((f) => f.key === 'form')!.textHe).toContain('הפסד 1:0 מול יריב');
  });
  it('marks a win that ends a long winless run', () => {
    const facts = badRuns(input(W(), [W(), L(), g({ gf: 1, ga: 1 }), L(), L()]));
    expect(facts.find((f) => f.key === 'run-winless-ended')!.textHe).toContain('ניצחון ראשון אחרי 4 משחקים בלי ניצחון');
  });
});

describe('redCards', () => {
  const season = (year: number, n: number, p: Partial<ClubGame> = {}) =>
    Array.from({ length: n }, () => g({ seasonYear: year, cards: [], ...p }));

  it('finds the card era from per-season coverage', () => {
    const games = [...season(2005, 4, { cards: null }), ...season(2006, 4), ...season(2007, 4), ...season(2008, 4)];
    expect(cardEraStart(games, 2009)).toBe(2006);
    expect(cardEraStart(games, 2008)).toBeNull(); // only two judged seasons
  });
  it('an early red: last time the club went down to ten that early, how it ended, and the player\'s reds', () => {
    const earlier = g({ seasonYear: 2015, gf: 1, ga: 2, opponentHe: 'מכבי', cards: [red(12, 'vitor')] });
    const vitorLater = g({ seasonYear: 2019, gf: 2, ga: 2, cards: [red(70, 'vitor')] });
    const hist = [...season(2013, 3), ...season(2014, 3), earlier, ...season(2015, 2), ...season(2016, 3), ...season(2017, 3), ...season(2018, 3), vitorLater, ...season(2019, 3)];
    const t = g({ seasonYear: 2020, gf: 0, ga: 4, cards: [red(4, 'vitor'), red(61, 'x', false)] });
    const facts = redCards(input(t, hist));
    const early = facts.find((f) => f.key === 'red-early')!;
    expect(early.textHe).toContain('הורחק כבר בדקה 4');
    expect(early.textHe).toContain(`הפעם הראשונה מאז הפסד 2:1 בבית מול מכבי, ${dateHe(earlier.date)}`);
    expect(early.textHe).toContain('עד הדקה ה-15');
    const player = facts.find((f) => f.key === 'red-player')!;
    expect(player.textHe).toContain('האדום ה-3 של שחקן vitor');
    expect(player.textHe).toContain('הקודם: דקה 70');
    expect(player.textHe).toContain('אדום מוקדם קודם: דקה 12');
  });
  it('gives the ten-men record against the overall one', () => {
    const tens = [g({ seasonYear: 2017, gf: 0, ga: 1, cards: [red(20)] }), g({ seasonYear: 2017, gf: 1, ga: 1, cards: [red(30)] }), g({ seasonYear: 2018, gf: 2, ga: 1, cards: [red(40)] })];
    const hist = [...season(2016, 3), ...tens, ...season(2018, 3), ...season(2019, 3)];
    const facts = redCards(input(g({ seasonYear: 2020, gf: 0, ga: 2, cards: [red(35)] }), hist));
    const ten = facts.find((f) => f.key === 'red-ten-men')!;
    expect(ten.textHe).toContain('ב-3 משחקים שבהם הפועל באר שבע נותרה בעשרה לפני המחצית: 1 ניצחונות, 1 תיקו, 1 הפסדים');
  });
  it('ignores the opponent\'s red cards', () => {
    expect(redCards(input(g({ cards: [red(10, 'x', false)] }), []))).toHaveLength(0);
  });
});

describe('opponent (losses and the run against them)', () => {
  const O = { opponentKey: 'net', opponentHe: 'נתניה' };
  it('flags the biggest-ever defeat against an opponent', () => {
    const hist = [W(O), L(O), g({ ...O, gf: 1, ga: 3 }), W(O), W(O)];
    const f = opponent(input(g({ ...O, gf: 0, ga: 4 }), hist)).find((x) => x.key === 'opponent-biggest-loss')!;
    expect(f.textHe).toContain('4:0 — ההפסד הגדול ביותר אי-פעם של הפועל באר שבע מול נתניה');
  });
  it('gives the recent meetings and the current run before the game', () => {
    const hist = [W(O), L(O), L({ ...O, atHome: false }), L(O), L(O)];
    const facts = opponent(input(g({ ...O, gf: null, ga: null }), hist, { kind: 'PRE' }));
    expect(facts.find((f) => f.key === 'opponent-run')!.textHe).toBe('הפועל באר שבע הפסידה ב-4 המפגשים האחרונים מול נתניה');
    expect(facts.find((f) => f.key === 'opponent-recent')!.textHe).toContain('הפסד 1:0 בחוץ');
    expect(facts.find((f) => f.key === 'opponent-side-record')!.textHe).toContain('בבית מול נתניה: 1 ניצחונות, 0 תיקו ו-3 הפסדים');
  });
});
