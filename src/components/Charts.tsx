'use client';

import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function ChartCard({
  title,
  note,
  children,
}: {
  title: string;
  note?: string | null;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[24px] border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-black text-stone-900">{title}</h2>
      {/* Charts are drawn left to right; inheriting the page's RTL flips the axis labels onto the plot. */}
      <div className="h-[320px] w-full" dir="ltr">{children}</div>
      {note ? <p className="mt-3 text-sm text-stone-500">{note}</p> : null}
    </section>
  );
}

function EmptyChart({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl bg-stone-50 px-8 text-center text-stone-600" dir="rtl">
      {children}
    </div>
  );
}

// A closing geresh (זלאטנוביץ') jumps to the start of the name in a left-to-right drawing.
const keepHebrewEnd = (name: string) => `${name}\u200F`;
const RTL_TOOLTIP = { direction: 'rtl', textAlign: 'right' } as const;

export function TeamChartsView({
  goalsByMatchday,
  leaguePositions,
  comparedTeams,
  leagueTeamCount,
  resultBreakdown,
  topScorers,
  topAssisters,
  scorersNote,
}: {
  goalsByMatchday: Array<{ משחק: string; תיאור: string; זכות: number; חובה: number }>;
  leaguePositions: Array<Record<string, string | number>>;
  comparedTeams: Array<{ id: string; name: string; color: string }>;
  leagueTeamCount: number | null;
  resultBreakdown: Array<{ name: string; value: number }>;
  topScorers: Array<{ שחקן: string; שערים: number }>;
  topAssisters: Array<{ שחקן: string; בישולים: number }>;
  scorersNote?: string | null;
}) {
  const resultColors = ['#16a34a', '#eab308', '#dc2626'];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartCard title={leagueTeamCount ? 'שערי זכות מול שערי חובה לפי מחזור' : 'שערי זכות מול שערי חובה לפי משחק'}>
        {goalsByMatchday.length > 0 ? (
          <ResponsiveContainer>
            <BarChart data={goalsByMatchday} margin={{ top: 8, right: 12, left: 0, bottom: 4 }} barGap={1}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="משחק" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} width={32} tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={RTL_TOOLTIP} labelFormatter={(label, payload) => payload?.[0]?.payload?.תיאור ?? label} />
              <Legend />
              <Bar dataKey="זכות" fill="#dc2626" radius={[3, 3, 0, 0]} />
              <Bar dataKey="חובה" fill="#2563eb" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart>עדיין לא שוחקו משחקים במסגרת הזאת.</EmptyChart>
        )}
      </ChartCard>

      <ChartCard title="מקום בטבלה לפי מחזור">
        {leagueTeamCount && leaguePositions.length > 0 ? (
          <ResponsiveContainer>
            <LineChart data={leaguePositions} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="מחזור" tickMargin={10} padding={{ left: 20, right: 20 }} />
              <YAxis width={36} tickMargin={8} tick={{ fill: '#475569', fontSize: 12 }} reversed interval={0} domain={[1, leagueTeamCount]} allowDecimals={false} ticks={Array.from({ length: leagueTeamCount }, (_, index) => index + 1)} />
              <Tooltip contentStyle={RTL_TOOLTIP} labelFormatter={(label) => `מחזור ${label}`} formatter={(value: number, name: string) => [`מקום ${value}`, name]} />
              <Legend />
              {comparedTeams.map((team) => (
                <Line key={team.id} type="monotone" dataKey={team.name} stroke={team.color} strokeWidth={3} dot={{ r: 3 }} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <EmptyChart>גרף מיקום בטבלה זמין במסגרת ליגה לאחר שהושלם לפחות מחזור אחד.</EmptyChart>
        )}
      </ChartCard>

      <ChartCard title="התפלגות ניצחונות / תיקו / הפסדים">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={resultBreakdown} dataKey="value" nameKey="name" outerRadius={100} label>
              {resultBreakdown.map((entry, index) => <Cell key={entry.name} fill={resultColors[index % resultColors.length]} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="חמשת הכובשים המובילים" note={scorersNote}>
        {topScorers.length > 0 ? (
        <ResponsiveContainer>
          <BarChart data={topScorers} layout="vertical" margin={{ top: 8, right: 32, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="שחקן" tickFormatter={keepHebrewEnd} width={160} tickLine={false} tickMargin={14} tick={{ fontSize: 12, textAnchor: 'end' }} />
            <Tooltip />
            <Bar dataKey="שערים" fill="#dc2626" radius={[0, 8, 8, 0]} maxBarSize={36} label={{ position: 'right', fontSize: 13, fontWeight: 700 }} />
          </BarChart>
        </ResponsiveContainer>
        ) : (
          <EmptyChart>אין נתוני כובשים מספיקים לעונה ולמסגרת האלה.</EmptyChart>
        )}
      </ChartCard>

      <div className="lg:col-span-2">
        <ChartCard title="חמשת המבשלים המובילים">
          {topAssisters.length > 0 ? (
          <ResponsiveContainer>
            <BarChart data={topAssisters} layout="vertical" margin={{ top: 8, right: 32, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="שחקן" tickFormatter={keepHebrewEnd} width={160} tickLine={false} tickMargin={14} tick={{ fontSize: 12, textAnchor: 'end' }} />
              <Tooltip />
              <Bar dataKey="בישולים" fill="#2563eb" radius={[0, 8, 8, 0]} maxBarSize={36} label={{ position: 'right', fontSize: 13, fontWeight: 700 }} />
            </BarChart>
          </ResponsiveContainer>
          ) : (
            <EmptyChart>אין נתוני בישולים מספיקים לעונה ולמסגרת האלה.</EmptyChart>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

export function PlayerChartsView({
  goalsAssists,
  minutesPlayed,
  cards,
}: {
  goalsAssists: Array<{ עונה: string; שערים: number; בישולים: number }>;
  minutesPlayed: Array<{ עונה: string; דקות: number }>;
  cards: Array<{ עונה: string; צהובים: number; אדומים: number }>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <ChartCard title="שערים ובישולים לפי עונה">
        <ResponsiveContainer>
          <BarChart data={goalsAssists}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="עונה" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="שערים" fill="#b91c1c" />
            <Bar dataKey="בישולים" fill="#1d4ed8" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="דקות משחק לפי עונה">
        <ResponsiveContainer>
          <BarChart data={minutesPlayed}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="עונה" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="דקות" fill="#0f766e" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="כרטיסים לפי עונה">
        <ResponsiveContainer>
          <BarChart data={cards}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="עונה" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="צהובים" stackId="cards" fill="#eab308" />
            <Bar dataKey="אדומים" stackId="cards" fill="#b91c1c" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

export function GoalMinutesChart({ data }: { data: Array<{ name: string; goals: number }> }) {
  return (
    <div className="h-[200px] w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }}
            formatter={(value: number) => [`${value} שערים`, 'שערים']}
          />
          <Bar dataKey="goals" fill="#991b1b" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ClubPointsTrendChart({ data }: { data: Array<{ match: number; points: number }> }) {
  return (
    <div className="h-[190px] w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis dataKey="match" tick={{ fontSize: 11 }} allowDecimals={false} />
          <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }}
            labelFormatter={(match) => `משחק ${match}`}
            formatter={(value: number) => [`${value} נקודות`, 'צבירה']}
          />
          <Line type="monotone" dataKey="points" stroke="var(--accent, #b91c1c)" strokeWidth={3} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ContractExpiryChart({ data }: { data: Array<{ year: number; count: number }> }) {
  return (
    <div className="h-[260px] w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis dataKey="year" tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }}
            formatter={(value: number) => [`${value} שחקנים`, 'מסיימים חוזה']}
            labelFormatter={(label) => `שנת ${label}`}
          />
          <Bar dataKey="count" fill="var(--accent, #b91c1c)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
