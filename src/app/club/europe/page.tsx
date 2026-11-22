import Link from 'next/link';
import { getEuropeanCampaigns } from '@/lib/club-history/europe';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'באר שבע באירופה — כל המשחקים האירופיים | StatsAI' };

const RESULT_CLS = { W: 'bg-emerald-600', D: 'bg-amber-500', L: 'bg-red-600' } as const;
const RESULT_HE = { W: 'נ', D: 'ת', L: 'ה' } as const;
const fmt = (iso: string) => new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Jerusalem' });

export default async function ClubEuropePage() {
  const campaigns = await getEuropeanCampaigns();
  const total = campaigns.reduce((t, c) => ({
    played: t.played + c.record.played, w: t.w + c.record.w, d: t.d + c.record.d, l: t.l + c.record.l, gf: t.gf + c.record.gf, ga: t.ga + c.record.ga,
  }), { played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 });
  const stats = [
    { value: campaigns.length, label: 'עונות באירופה' },
    { value: total.played, label: 'משחקים' },
    { value: `${total.w}-${total.d}-${total.l}`, label: 'נ-ת-ה' },
    { value: `${total.gf}:${total.ga}`, label: 'שערים' },
  ];

  return (
    <main dir="rtl" className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <Link href="/club" className="text-sm font-semibold text-stone-500 hover:text-[var(--accent)]">→ חזרה לעמוד הקבוצה</Link>
      <header className="overflow-hidden rounded-3xl bg-gradient-to-l from-red-900 via-red-800 to-stone-900 p-6 text-white shadow-lg sm:p-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/70">UEFA · 1976 — היום</p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">באר שבע באירופה</h1>
        <p className="mt-2 max-w-2xl text-white/80">מהאינטרטוטו של 1976, דרך ברצלונה בווסרמיל, אינטר בסן סירו ועד שלב הליגה של 2026 — כל משחק אירופי של באר שבע.</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/10 px-3 py-3 text-center">
              <div className="text-2xl font-black tabular-nums">{s.value}</div>
              <div className="text-xs font-semibold text-white/75">{s.label}</div>
            </div>
          ))}
        </div>
      </header>

      {campaigns.map((c) => (
        <section key={c.season} className="modern-card overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-100 px-5 py-4">
            <h2 className="text-xl font-black text-stone-900">{c.season} <span className="text-base font-bold text-stone-500">· {c.competitions.join(' · ')}</span></h2>
            {c.record.played ? (
              <span className="text-sm font-bold text-stone-500">{c.record.w}-{c.record.d}-{c.record.l} · שערים {c.record.gf}:{c.record.ga}</span>
            ) : null}
          </div>
          <ul className="divide-y divide-stone-100">
            {c.games.map((g) => (
              <li key={g.id}>
                <Link href={`/games/${g.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-stone-50">
                  <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-black text-white ${g.result ? RESULT_CLS[g.result] : 'bg-stone-300'}`}>
                    {g.result ? RESULT_HE[g.result] : '·'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-stone-900">{g.home ? 'נגד' : 'ב'} {g.opponent}</span>
                    <span className="block text-xs text-stone-500">{fmt(g.date)}{g.round ? ` · ${g.round}` : ''}{c.competitions.length > 1 ? ` · ${g.competition}` : ''}</span>
                  </span>
                  <span className="flex-none text-lg font-black tabular-nums text-stone-900">
                    {g.goalsFor != null ? `${g.goalsFor}:${g.goalsAgainst}` : 'טרם'}
                    {g.penalties ? <span className="mr-1 text-xs font-bold text-stone-500">(פנ׳ {g.penalties})</span> : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
