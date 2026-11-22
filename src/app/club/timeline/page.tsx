import Link from 'next/link';
import { resolveMilestones } from '@/lib/club-history/milestones';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'רגעים מכוננים — ציר הזמן של הפועל באר שבע | StatsAI' };

export default async function ClubTimelinePage() {
  const items = await resolveMilestones();
  return (
    <main dir="rtl" className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <Link href="/club" className="text-sm font-semibold text-stone-500 hover:text-[var(--accent)]">→ חזרה לעמוד הקבוצה</Link>
      <header className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">1949 — היום</p>
        <h1 className="text-3xl font-black text-stone-900 sm:text-4xl">רגעים מכוננים</h1>
        <p className="text-stone-600">שבעים ושבע שנים של הפועל באר שבע על קו אחד. לחיצה על רגע מובילה למשחק עצמו — הרכבים, שערים ותקציר כשיש.</p>
      </header>

      <ol className="relative space-y-6 border-r-[3px] border-[var(--accent)]/70 pr-6">
        {items.map((m, i) => {
          const body = (
            <>
              <div className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-2xl font-black tabular-nums text-[var(--accent)]">{m.year}</span>
                <span className="text-lg font-black text-stone-900">{m.title}</span>
              </div>
              <p className="mt-1 leading-7 text-stone-700">{m.text}</p>
              {m.score ? <p className="mt-2 text-sm font-bold text-stone-500">{m.score}</p> : null}
              {m.link ? <span className="mt-2 inline-block text-sm font-bold text-[var(--accent)]">{m.link.startsWith('/games/') ? 'למשחק ←' : 'להרחבה ←'}</span> : null}
            </>
          );
          return (
            <li key={`${m.year}-${i}`} className="relative">
              <span className="absolute -right-[33px] top-2 h-4 w-4 rounded-full border-[3px] border-[var(--accent)] bg-white" aria-hidden="true" />
              {m.link ? (
                <Link href={m.link} className="block rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:border-[var(--accent)]">{body}</Link>
              ) : (
                <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm">{body}</div>
              )}
            </li>
          );
        })}
      </ol>

      <footer className="rounded-2xl border border-stone-200 bg-white/70 px-5 py-4 text-center text-xs leading-6 text-stone-500">
        הבחירה ברגעים נעזרה ב״הספר האדום״ של HBS FANS; התאריכים והתוצאות לפי נתוני האתר והספר ״הפועל באר-שבע – כל המשחקים 1950–2020״ מאת אייל חטב.
      </footer>
    </main>
  );
}
