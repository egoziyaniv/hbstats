import { notFound } from 'next/navigation';
import { TeamChartsView } from '@/components/Charts';
import { formatPlayerName } from '@/lib/player-display';
import { isFriendlyCompetition } from '@/lib/friendlies';
import { buildLeaguePositionSeries, buildTopContributors, withLeagueRounds, type Contribution } from '@/lib/team-chart-data';
import { teamPlayerTotalsFromGames } from '@/lib/team-player-stats-from-games';
import prisma from '@/lib/prisma';

type SearchParams = Promise<{ season?: string; competition?: string; compare?: string | string[]; compare1?: string; compare2?: string; compare3?: string }>;
const PLAYER_NAME = { id: true, canonicalPlayerId: true, nameHe: true, nameEn: true, firstNameHe: true, lastNameHe: true, firstNameEn: true, lastNameEn: true } as const;
const COMPARISON_COLORS = ['#dc2626', '#1d4ed8', '#ca8a04', '#0f766e'];

export default async function TeamChartsPage({ params: paramsPromise, searchParams: searchParamsPromise }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const [{ id }, searchParams] = await Promise.all([paramsPromise, searchParamsPromise]);
  const baseTeam = await prisma.team.findUnique({ where: { id }, include: { season: { select: { id: true, name: true } } } });
  if (!baseTeam) notFound();

  const identity = baseTeam.apiFootballId ? { apiFootballId: baseTeam.apiFootballId } : { nameEn: baseTeam.nameEn };
  const clubSeasons = await prisma.team.findMany({ where: identity, include: { season: { select: { id: true, name: true, year: true } } }, orderBy: { season: { year: 'desc' } } });
  const selectedSeasonId = clubSeasons.some((entry) => entry.seasonId === searchParams.season) ? searchParams.season! : baseTeam.seasonId;
  const team = clubSeasons.find((entry) => entry.seasonId === selectedSeasonId) ?? baseTeam;

  const [season, ownGames] = await Promise.all([
    prisma.season.findUnique({ where: { id: selectedSeasonId }, select: { id: true, name: true } }),
    prisma.game.findMany({
      where: { seasonId: selectedSeasonId, OR: [{ homeTeamId: team.id }, { awayTeamId: team.id }] },
      include: {
        competition: { select: { id: true, nameHe: true, nameEn: true, type: true, apiFootballId: true } },
        homeTeam: { select: { nameHe: true, nameEn: true } },
        awayTeam: { select: { nameHe: true, nameEn: true } },
        events: {
          where: { teamId: team.id, type: { in: ['GOAL', 'PENALTY_GOAL'] } },
          select: { type: true, minute: true, extraMinute: true, playerId: true, relatedPlayerId: true, assistPlayerId: true, player: { select: PLAYER_NAME }, relatedPlayer: { select: PLAYER_NAME } },
        },
      },
      orderBy: { dateTime: 'asc' },
    }),
  ]);
  if (!season) notFound();

  const competitions = [...new Map(ownGames.filter((game) => game.competition).map((game) => [game.competitionId!, game.competition!])).values()]
    .sort((left, right) => Number(right.type === 'LEAGUE') - Number(left.type === 'LEAGUE') || left.nameHe.localeCompare(right.nameHe, 'he'));
  const defaultCompetition = competitions.find((competition) => competition.type === 'LEAGUE') ?? competitions[0];
  const selectedCompetitionId = searchParams.competition === 'all' ? 'all' : competitions.some((competition) => competition.id === searchParams.competition) ? searchParams.competition! : defaultCompetition?.id ?? 'all';
  const selectedCompetition = competitions.find((competition) => competition.id === selectedCompetitionId) ?? null;
  const filteredGames = ownGames.filter((game) => selectedCompetitionId === 'all' ? !isFriendlyCompetition(game.competition) : game.competitionId === selectedCompetitionId);
  const completedGames = filteredGames.filter((game) => game.status === 'COMPLETED' && game.homeScore !== null && game.awayScore !== null);

  const [leagueGames, standingRows, players] = selectedCompetition?.type === 'LEAGUE'
    ? await Promise.all([
        prisma.game.findMany({ where: { seasonId: selectedSeasonId, competitionId: selectedCompetition.id }, include: { homeTeam: { select: { id: true, nameHe: true, nameEn: true } }, awayTeam: { select: { id: true, nameHe: true, nameEn: true } } }, orderBy: { dateTime: 'asc' } }),
        prisma.standing.findMany({ where: { seasonId: selectedSeasonId, competitionId: selectedCompetition.id }, include: { team: { select: { id: true, nameHe: true, nameEn: true } } } }),
        prisma.player.findMany({ where: { teamId: team.id }, include: { playerStats: { where: { seasonId: selectedSeasonId, competitionId: selectedCompetition.id }, include: { competition: { select: { id: true, apiFootballId: true } } } } } }),
      ])
    : await Promise.all([
        Promise.resolve([]),
        Promise.resolve([]),
        prisma.player.findMany({ where: { teamId: team.id }, include: { playerStats: { where: { seasonId: selectedSeasonId, ...(selectedCompetitionId === 'all' ? {} : { competitionId: selectedCompetitionId }) }, include: { competition: { select: { id: true, apiFootballId: true } } } } } }),
      ]);

  const leagueTeamsById = new Map<string, { id: string; name: string }>();
  for (const row of standingRows) leagueTeamsById.set(row.team.id, { id: row.team.id, name: row.team.nameHe || row.team.nameEn });
  for (const game of leagueGames) {
    leagueTeamsById.set(game.homeTeam.id, { id: game.homeTeam.id, name: game.homeTeam.nameHe || game.homeTeam.nameEn });
    leagueTeamsById.set(game.awayTeam.id, { id: game.awayTeam.id, name: game.awayTeam.nameHe || game.awayTeam.nameEn });
  }
  const adjustmentByTeam = new Map(standingRows.map((row) => [row.teamId, row.pointsAdjustment]));
  const leagueTeams = [...leagueTeamsById.values()].map((entry) => ({ ...entry, pointsAdjustment: adjustmentByTeam.get(entry.id) ?? 0 })).sort((left, right) => left.name.localeCompare(right.name, 'he'));
  const legacyComparisonValues = Array.isArray(searchParams.compare) ? searchParams.compare : searchParams.compare ? [searchParams.compare] : [];
  const compareValues = [searchParams.compare1, searchParams.compare2, searchParams.compare3, ...legacyComparisonValues]
    .filter((teamId): teamId is string => Boolean(teamId));
  const selectedComparisonIds = [team.id, ...Array.from(new Set(compareValues)).filter((teamId) => teamId !== team.id && leagueTeams.some((entry) => entry.id === teamId)).slice(0, 3)];
  const comparedTeams = leagueTeams.filter((entry) => selectedComparisonIds.includes(entry.id)).map((entry, index) => ({ ...entry, color: COMPARISON_COLORS[index] }));
  const numberedLeagueGames = withLeagueRounds(leagueGames);
  const roundByGame = new Map(numberedLeagueGames.map((game) => [game.id, game.round]));
  const leaguePositions = buildLeaguePositionSeries(
    leagueTeams,
    numberedLeagueGames,
    selectedComparisonIds,
  );

  const resultBreakdown = [
    { name: 'ניצחונות', value: completedGames.filter((game) => game.homeTeamId === team.id ? game.homeScore! > game.awayScore! : game.awayScore! > game.homeScore!).length },
    { name: 'תיקו', value: completedGames.filter((game) => game.homeScore === game.awayScore).length },
    { name: 'הפסדים', value: completedGames.filter((game) => game.homeTeamId === team.id ? game.homeScore! < game.awayScore! : game.awayScore! < game.homeScore!).length },
  ];
  // League games read by round (a postponed round 1 can be played after round 2); cup games have
  // no such sequence, so they are labelled by date.
  const goalsByMatchday = completedGames
    .map((game) => {
      const isHome = game.homeTeamId === team.id;
      const opponent = isHome ? game.awayTeam : game.homeTeam;
      const round = roundByGame.get(game.id) ?? null;
      const day = game.dateTime.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', timeZone: 'Asia/Jerusalem' });
      return { round, משחק: round !== null ? String(round) : day, תיאור: `${round !== null ? `מחזור ${round}` : day} · מול ${opponent.nameHe || opponent.nameEn}`, זכות: isHome ? game.homeScore! : game.awayScore!, חובה: isHome ? game.awayScore! : game.homeScore! };
    })
    .sort((left, right) => (left.round ?? Infinity) === (right.round ?? Infinity) ? 0 : (left.round ?? Infinity) - (right.round ?? Infinity))
    .map(({ round: _round, ...row }) => row);

  // Everyone is counted under one id per person: a squad can hold several rows for one player.
  const personOf = new Map<string, string>();
  const nameOf = new Map<string, string>();
  const learn = (player: { id: string; canonicalPlayerId: string | null } & Parameters<typeof formatPlayerName>[0]) => {
    if (!player) return;
    const person = player.canonicalPlayerId || player.id;
    personOf.set(player.id, person);
    if (!nameOf.has(person)) nameOf.set(person, formatPlayerName(player));
  };
  players.forEach(learn);
  for (const event of completedGames.flatMap((game) => game.events)) {
    if (event.player) learn(event.player);
    if (event.relatedPlayer) learn(event.relatedPlayer);
  }
  const fromGames = teamPlayerTotalsFromGames(completedGames.map((game) => ({ lineupEntries: [], events: game.events })), team.id, (playerId) => personOf.get(playerId) ?? null);
  const fromStatistics = new Map<string, Contribution>();
  for (const player of players) {
    const person = personOf.get(player.id)!;
    const entry = fromStatistics.get(person) ?? { goals: 0, assists: 0 };
    for (const row of player.playerStats) {
      if (selectedCompetitionId === 'all' && isFriendlyCompetition(row.competition)) continue;
      entry.goals += row.goals;
      entry.assists += row.assists;
    }
    fromStatistics.set(person, entry);
  }
  const goalsScored = goalsByMatchday.reduce((sum, game) => sum + game.זכות, 0);
  const contributors = buildTopContributors(goalsScored, fromGames, fromStatistics);
  const topScorers = contributors.scorers.map(({ id: person, value }) => ({ שחקן: nameOf.get(person) ?? '-', שערים: value }));
  const topAssisters = contributors.assisters.map(({ id: person, value }) => ({ שחקן: nameOf.get(person) ?? '-', בישולים: value }));
  const scorersNote = contributors.partialGoals !== null && topScorers.length > 0 ? `הכובש ידוע ב-${contributors.partialGoals} מתוך ${goalsScored} שערים.` : null;

  return (
    <div className="min-h-screen bg-stone-100 px-4 py-8" dir="rtl">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm">
          <h1 className="text-3xl font-black text-stone-900">{`סטטיסטיקות קבוצה: ${team.nameHe}`}</h1>
          <p className="mt-2 text-stone-600">{`${season.name} · ${selectedCompetition?.nameHe ?? 'כל המסגרות הרשמיות'}`}</p>
          <form className="mt-5 grid gap-3 border-t border-stone-100 pt-5 md:grid-cols-3" method="get">
            <label className="grid gap-1 text-sm font-bold text-stone-700">עונה<select className="rounded-xl border border-stone-300 bg-white px-3 py-2" name="season" defaultValue={selectedSeasonId}>{clubSeasons.map((entry) => <option key={entry.id} value={entry.seasonId}>{entry.season.name}</option>)}</select></label>
            <label className="grid gap-1 text-sm font-bold text-stone-700">מסגרת<select className="rounded-xl border border-stone-300 bg-white px-3 py-2" name="competition" defaultValue={selectedCompetitionId}><option value="all">כל המסגרות הרשמיות</option>{competitions.map((competition) => <option key={competition.id} value={competition.id}>{competition.nameHe}</option>)}</select></label>
            <div className="flex items-end"><button className="w-full rounded-xl bg-red-600 px-4 py-2 font-black text-white hover:bg-red-700" type="submit">עדכון גרפים</button></div>
            {selectedCompetition?.type === 'LEAGUE' && leagueTeams.length > 1 && <div className="grid gap-3 md:col-span-3 md:grid-cols-3">{[0, 1, 2].map((index) => <label key={index} className="grid gap-1 text-sm font-bold text-stone-700">{`קבוצה ${index + 1} להשוואה`}<select className="rounded-xl border border-stone-300 bg-white px-3 py-2" name={`compare${index + 1}`} defaultValue={selectedComparisonIds[index + 1] ?? ''}><option value="">ללא השוואה</option>{leagueTeams.filter((entry) => entry.id !== team.id).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>)}</div>}
          </form>
        </section>
        <TeamChartsView goalsByMatchday={goalsByMatchday} leaguePositions={leaguePositions} comparedTeams={comparedTeams} leagueTeamCount={selectedCompetition?.type === 'LEAGUE' ? leagueTeams.length : null} resultBreakdown={resultBreakdown} topScorers={topScorers} topAssisters={topAssisters} scorersNote={scorersNote} />
      </div>
    </div>
  );
}
