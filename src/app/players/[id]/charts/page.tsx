import { notFound } from 'next/navigation';
import { PlayerChartsView } from '@/components/Charts';
import { isFriendlyCompetition } from '@/lib/friendlies';
import { buildPlayerSeasonTotals } from '@/lib/player-chart-data';
import { formatPlayerName } from '@/lib/player-display';
import prisma from '@/lib/prisma';

export default async function PlayerChartsPage({
  params: paramsPromise,
  searchParams: searchParamsPromise,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ season?: string; competition?: string }>;
}) {
  const params = await paramsPromise;
  const searchParams = await searchParamsPromise;
  const matchedPlayer = await prisma.player.findFirst({
    where: {
      OR: [{ id: params.id }, { canonicalPlayerId: params.id }],
    },
  });

  if (!matchedPlayer) {
    notFound();
  }

  const canonicalPlayerId = matchedPlayer.canonicalPlayerId || matchedPlayer.id;
  const linkedPlayers = await prisma.player.findMany({
    where: {
      OR: [{ id: canonicalPlayerId }, { canonicalPlayerId }],
    },
    include: {
      playerStats: {
        orderBy: [{ season: { year: 'asc' } }],
        include: { season: true, competition: true },
      },
    },
  });

  const canonicalPlayer = linkedPlayers.find((player) => player.id === canonicalPlayerId) || linkedPlayers[0];
  const playerDisplayName = formatPlayerName(canonicalPlayer);

  const playerIds = linkedPlayers.map((player) => player.id);
  const allStats = linkedPlayers.flatMap((player) => player.playerStats);
  const allGames = await prisma.game.findMany({
    where: {
      status: 'COMPLETED',
      OR: [
        { lineupEntries: { some: { playerId: { in: playerIds } } } },
        { events: { some: { OR: [{ playerId: { in: playerIds } }, { relatedPlayerId: { in: playerIds } }] } } },
      ],
    },
    select: {
      id: true, status: true, homeTeamId: true, awayTeamId: true, homeScore: true, awayScore: true, competitionId: true,
      season: { select: { id: true, name: true, year: true } },
      competition: { select: { id: true, nameHe: true, nameEn: true, apiFootballId: true } },
      events: {
        where: { OR: [{ playerId: { in: playerIds } }, { relatedPlayerId: { in: playerIds } }] },
        select: { type: true, minute: true, extraMinute: true, playerId: true, relatedPlayerId: true, assistPlayerId: true, teamId: true },
      },
      lineupEntries: { where: { playerId: { in: playerIds } }, select: { playerId: true, role: true, teamId: true } },
    },
  });
  const selectedCompetition = searchParams?.competition
    ? allStats.find((stat) => stat.competitionId === searchParams.competition)?.competition
      ?? allGames.find((game) => game.competitionId === searchParams.competition)?.competition
    : null;
  const inScope = (row: { competitionId: string | null; competition: { id: string; apiFootballId: number | null } | null }) =>
    selectedCompetition ? row.competitionId === selectedCompetition.id : !isFriendlyCompetition(row.competition);

  const aggregatedBySeason = buildPlayerSeasonTotals(
    playerIds,
    allStats.filter(inScope).map((stat) => ({ ...stat, seasonLabel: stat.seasonLabelHe || stat.seasonLabelEn })),
    allGames.filter(inScope).map((game) => ({ ...game, gameStats: null })),
  );

  const goalsAssists = aggregatedBySeason.map((stat) => ({
    'עונה': stat.seasonName,
    'שערים': stat.goals,
    'בישולים': stat.assists,
  }));

  const minutesPlayed = aggregatedBySeason.map((stat) => ({
    'עונה': stat.seasonName,
    'דקות': stat.minutesPlayed,
  }));

  const cards = aggregatedBySeason.map((stat) => ({
    'עונה': stat.seasonName,
    'צהובים': stat.yellowCards,
    'אדומים': stat.redCards,
  }));

  return (
    <div className="min-h-screen bg-stone-100 px-4 py-8" dir="rtl">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm">
          <h1 className="text-3xl font-black text-stone-900">{`סטטיסטיקות שחקן: ${playerDisplayName}`}</h1>
          <p className="mt-2 text-stone-600">
            גרפים עונתיים מצטברים של השחקן לאורך כל הקריירה במערכת, במשחקים רשמיים.
            {selectedCompetition ? ` מסגרת: ${selectedCompetition.nameHe || selectedCompetition.nameEn}.` : ''}
          </p>
        </section>
        <PlayerChartsView goalsAssists={goalsAssists} minutesPlayed={minutesPlayed} cards={cards} />
      </div>
    </div>
  );
}
