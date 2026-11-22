// "Defining moments" — the club's milestones from 1949 to today, each pointing at the game (or page)
// where it happened. Facts follow Eyal Hatav's book and our own game data; the selection and the
// era framing draw on HBS FANS' "הספר האדום" (credited on the page). Games are found by date +
// opponent at render time, so the list needs no database ids and survives re-imports.
import prisma from '@/lib/prisma';
import { hbsGameWhere } from '@/lib/videos/service';

export interface Milestone {
  year: number;
  title: string;
  text: string;
  /** The game this milestone is about: Israel date (YYYY-MM-DD) + a piece of the opponent's Hebrew name. */
  game?: { date: string; opp: string };
  /** A page instead of a game. */
  href?: string;
}

export const MILESTONES: Milestone[] = [
  { year: 1949, title: 'הקמת המועדון', text: 'זלמן כספי מקים קבוצת כדורגל בעיר שזה עתה קמה. בשנים הראשונות היא משחקת משחקי ידידות מול קבוצות הדרום.' },
  { year: 1955, title: 'רישום להתאחדות', text: 'אחרי שנים של סירוב הקבוצה נרשמת סוף-סוף לליגה ג׳ — ועולה כבר בעונה הראשונה.' },
  { year: 1959, title: 'האצטדיון העירוני נפתח', text: 'הבית שיהפוך לווסרמיל נחנך באוקטובר 1959 וישמש את הקבוצה 56 שנה.', href: '/club/eras' },
  { year: 1965, title: 'לראשונה בליגה הבכירה', text: 'בהדרכת סלבליו סטנקוביץ׳ באר שבע עולה לליגה הלאומית, הליגה הבכירה של אותם ימים.' },
  { year: 1975, title: 'האליפות הראשונה', text: '1:0 על מכבי יפו במחזור הלפני אחרון — אליפות ראשונה לדרום, בהדרכת אמציה לבקוביץ׳.', game: { date: '1975-05-10', opp: 'מכבי יפו' } },
  { year: 1976, title: 'אליפות שנייה ואירופה', text: 'אליפות שנייה ברציפות, ובקיץ — משחק אירופי ראשון, בגביע האינטרטוטו מול קוגה הדנית.', game: { date: '1976-06-26', opp: 'קוגה' } },
  { year: 1984, title: 'גמר הגביע הראשון', text: '0:0 מול הפועל לוד אחרי 120 דקות והפסד בפנדלים — אבל באר שבע לראשונה בגמר גביע המדינה.', game: { date: '1984-05-01', opp: 'לוד' } },
  { year: 1988, title: 'השם וסרמיל', text: 'אחרי שיפוץ בתרומת לילי פרידמן-וסרמיל נקרא האצטדיון על שם בנה ארתור, שנרצח בשואה.' },
  { year: 1989, title: 'גביע הטוטו הראשון', text: 'עונה עם שני תארים: גביע ליליאן וגביע הטוטו הראשון.', href: '/history/cups' },
  { year: 1995, title: 'ברצלונה בווסרמיל', text: 'אחרי הדחת טירנה, ברצלונה של קרויף מגיעה לנגב בגביע אופ״א. 0:7 בבית — ורגע שאף אחד לא שכח.', game: { date: '1995-09-12', opp: 'ברצלונה' } },
  { year: 1997, title: 'גביע המדינה הראשון', text: '1:0 על מכבי תל אביב בגמר, בהדרכת אלי גוטמן — הגביע הראשון בתולדות המועדון.', game: { date: '1997-05-01', opp: 'מכבי תל אביב' } },
  { year: 1998, title: 'ירידה אחרי 27 עונות', text: 'הסגל שהביא את הגביע מתפרק והקבוצה יורדת מהליגה הבכירה. יוסי בניון בן ה-17 הוא נקודת האור.' },
  { year: 2001, title: 'חזרה לליגת העל', text: '0:5 על הפועל רמת גן בקרב הישיר במחזור האחרון — עלייה מהמקום הראשון בהדרכת לופא קדוש.', game: { date: '2001-05-25', opp: 'רמת גן' } },
  { year: 2003, title: 'עוד גמר גביע', text: '1:1 מול הפועל רמת גן והפסד בפנדלים.', game: { date: '2003-05-27', opp: 'רמת גן' } },
  { year: 2007, title: 'עידן אלונה ברקת', text: 'אלונה ברקת רוכשת את המועדון — הבעלים הראשונה של קבוצת כדורגל בישראל, ותחילתו של מועדון אחר.' },
  { year: 2009, title: 'חזרה לליגה הבכירה', text: 'גביע הטוטו של הליגה הלאומית ועלייה חזרה לליגת העל.' },
  { year: 2015, title: 'טרנר נפתח', text: 'המשחק הרשמי הראשון בבית החדש: 0:0 מול מכבי חיפה. בתוך חודשים טרנר הופך למבצר.', game: { date: '2015-09-21', opp: 'מכבי חיפה' } },
  { year: 2016, title: 'אליפות אחרי 40 שנה', text: '3:1 על בני סכנין ואליפות ראשונה מאז 1976, בהדרכת ברק בכר.', game: { date: '2016-05-21', opp: 'סכנין' } },
  { year: 2016, title: 'הלילה בסן סירו', text: '0:2 לאינטר במילאנו — פתיחה של עונה אירופית שהסתיימה בשלב 32 האחרונות של הליגה האירופית.', game: { date: '2016-09-15', opp: 'אינטר' } },
  { year: 2018, title: 'שלוש ברציפות', text: 'אליפות שלישית רצופה — שיא השושלת של בכר.', href: '/history/cups' },
  { year: 2020, title: 'גביע המדינה השני', text: '2:0 על מכבי פתח תקווה בגמר.', game: { date: '2020-07-13', opp: 'פתח תקווה' } },
  { year: 2022, title: 'גביע שלישי', text: 'גמר דרמטי מול מכבי חיפה ששם נגמר רק בפנדלים — ואחריו שלב בתים בקונפרנס ליג.', game: { date: '2022-05-24', opp: 'מכבי חיפה' } },
  { year: 2025, title: 'גביע המדינה הרביעי', text: '2:0 על בית״ר ירושלים בגמר, בעונתו הראשונה של רן קוז׳וך.', game: { date: '2025-05-29', opp: 'בית"ר ירושלים' } },
  { year: 2025, title: '7:0 — שיא בליגת העל', text: 'הניצחון הגדול ביותר של באר שבע בליגת העל, על עירוני טבריה, בפתח עונת האליפות.', game: { date: '2025-08-30', opp: 'טבריה' } },
  { year: 2026, title: 'האליפות השישית', text: '4:2 על מכבי תל אביב מחזור לפני הסוף — האליפות הראשונה מאז 2018.', game: { date: '2026-05-19', opp: 'מכבי תל אביב' } },
  { year: 2026, title: 'רגע מליגת האלופות', text: 'בפלייאוף מול סבאח: 2:1 בטרנר, ובגומלין בבאקו שער בדקות הסיום, הארכה והדחה. משם — לשלב הליגה של הליגה האירופית.', game: { date: '2026-08-25', opp: 'סבח' } },
];

export interface ResolvedMilestone extends Milestone {
  link: string | null;
  score: string | null;
}

const israelDate = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d);

/** Attach each milestone's game link (date ± a day, opponent name match). */
export async function resolveMilestones(list: Milestone[] = MILESTONES): Promise<ResolvedMilestone[]> {
  const dated = list.filter((m) => m.game);
  const ranges = dated.map((m) => {
    const d = new Date(`${m.game!.date}T12:00:00Z`);
    return { dateTime: { gte: new Date(d.getTime() - 36 * 3600_000), lte: new Date(d.getTime() + 36 * 3600_000) } };
  });
  const games = ranges.length
    ? await prisma.game.findMany({
        where: { AND: [hbsGameWhere, { OR: ranges }] },
        select: { id: true, dateTime: true, homeScore: true, awayScore: true, homeTeam: { select: { nameHe: true } }, awayTeam: { select: { nameHe: true } } },
      })
    : [];
  const norm = (s: string) => s.replace(/[״"׳']/g, '');
  return list.map((m) => {
    if (!m.game) return { ...m, link: m.href ?? null, score: null };
    const target = m.game.date;
    const g = games
      .filter((x) => norm(`${x.homeTeam.nameHe} ${x.awayTeam.nameHe}`).includes(norm(m.game!.opp)))
      .sort((a, b) => Math.abs(Date.parse(israelDate(a.dateTime)) - Date.parse(target)) - Math.abs(Date.parse(israelDate(b.dateTime)) - Date.parse(target)))[0];
    if (!g) return { ...m, link: m.href ?? null, score: null };
    const score = g.homeScore != null && g.awayScore != null ? `${g.homeTeam.nameHe} ${g.homeScore}-${g.awayScore} ${g.awayTeam.nameHe}` : null;
    return { ...m, link: `/games/${g.id}`, score };
  });
}
