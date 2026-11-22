import Link from 'next/link';
import prisma from '@/lib/prisma';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'סיפור המועדון | StatsAI' };

// The crests Beer Sheva wore, oldest first (files in public/crests; season rows carry them too).
const CRESTS = [
  { src: '/crests/hbs-1949-1992.png', years: 'עד 1992', label: 'סמל הפועל הקלאסי' },
  { src: '/crests/hbs-1992-1994.png', years: '1992–1994', label: 'הגמל' },
  { src: '/crests/hbs-1994-2016.png', years: '1994–2016', label: 'מגדל המים' },
  { src: '/uploads/teams/2026/563-hapoel-beer-sheva.png', years: '2016 — היום', label: 'הסמל של היום' },
];

function CrestStrip() {
  return (
    <section className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-stone-900">הסמלים לאורך השנים</h2>
      <ol className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {CRESTS.map((c) => (
          <li key={c.src} className="flex flex-col items-center gap-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.src} alt={`סמל הפועל באר שבע, ${c.years}`} className="h-20 w-20 object-contain" loading="lazy" />
            <span className="text-sm font-black tabular-nums text-[var(--accent)]">{c.years}</span>
            <span className="text-xs text-stone-500">{c.label}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-stone-400">בדפי המשחקים מוצג הסמל של אותה עונה.</p>
    </section>
  );
}
export default async function ErasPage() {
  const pages = await prisma.clubPage.findMany({ where: { category: 'HISTORY', isPublished: true }, select: { id: true, slug: true, title: true }, orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }] });
  return <main dir="rtl" className="mx-auto max-w-4xl space-y-6 px-4 py-10"><Link href="/club" className="underline">חזרה למועדון</Link><h1 className="text-3xl font-black">סיפור המועדון</h1><p>פרקי ההיסטוריה שפורסמו באתר. התוכן נערך בנפרד מהסטטיסטיקה; הארכיון אינו בהכרח מכסה כל תקופה.</p><CrestStrip />{pages.length ? <div className="grid gap-4 sm:grid-cols-2">{pages.map(page => <Link key={page.id} href={`/club/${encodeURIComponent(page.slug)}`} className="rounded-2xl border bg-white p-6 text-xl font-bold">{page.title}<span className="mt-3 block text-sm font-normal underline">לקריאת הפרק</span></Link>)}</div> : <p className="rounded-2xl border bg-white p-6">עדיין לא פורסמו פרקי היסטוריה. אפשר בינתיים לעיין <Link href="/club/seasons" className="underline">בתיקי העונות</Link>.</p>}</main>;
}
