/**
 * Find YouTube videos of Hapoel Beer Sheva games and link them to the games.
 * Confident matches go straight onto the game page; the rest wait in /admin/videos.
 *
 *   npx tsx scripts/videos/scan-youtube.ts --after-game     # cron every 6h: only within 24h after a Beer Sheva game
 *                                                           # ends (4 runs per game); otherwise exits without touching YouTube
 *   npx tsx scripts/videos/scan-youtube.ts                  # recent games (last 21 days) + newest uploads
 *   npx tsx scripts/videos/scan-youtube.ts --backfill 40    # also 40 older games without a video (weekly cron)
 *   npx tsx scripts/videos/scan-youtube.ts --days 60 --dry  # print matches, write nothing
 *
 * YouTube rate-limits the server after ~14 searches, so searches are kept for when they pay off.
 */
import prisma from '@/lib/prisma';
import { searchYouTube, fetchVideoMeta } from '@/lib/videos/youtube-fetch';
import { matchVideo, mentionsHbs } from '@/lib/videos/match';
import { loadHbsGames, recordVideo, hbsGameWhere } from '@/lib/videos/service';

const arg = (name: string, def: number) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? Number(process.argv[i + 1]) : def;
};
const DRY = process.argv.includes('--dry');
const DAYS = arg('days', 21);
const BACKFILL = arg('backfill', 0);
const AFTER_GAME = process.argv.includes('--after-game');
const GAME_LENGTH_MS = 2 * 3600_000; // kickoff to final whistle, roughly
const AFTER_WINDOW_MS = 24 * 3600_000; // keep looking for a day after the game
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const games = await loadHbsGames();
  const byId = new Map(games.map((g) => [g.id, g]));
  const label = (id: string) => {
    const g = byId.get(id);
    return g ? `${g.dateTime.toISOString().slice(0, 10)} ${g.homeName} ${g.homeScore}-${g.awayScore} ${g.awayName}` : id;
  };
  const opp = (id: string) => { const g = byId.get(id)!; return g.hbsHome ? g.awayName : g.homeName; };

  type Q = { q: string; newestFirst: boolean; gameId?: string };
  const queries: Q[] = [
    { q: 'הפועל באר שבע תקציר', newestFirst: true },
    { q: 'הפועל באר שבע משחק מלא', newestFirst: true },
  ];

  if (AFTER_GAME) {
    // Games whose final whistle was within the last 24 hours; none -> nothing to do, no YouTube calls.
    const now = Date.now();
    const just = await prisma.game.findMany({
      where: { ...hbsGameWhere, dateTime: { gte: new Date(now - GAME_LENGTH_MS - AFTER_WINDOW_MS), lte: new Date(now - GAME_LENGTH_MS) } },
      select: { id: true },
    });
    const ids = just.map((g) => g.id).filter((id) => byId.has(id));
    if (!ids.length) { await prisma.$disconnect(); return; }
    for (const id of ids) {
      queries.push({ q: `הפועל באר שבע ${opp(id)} תקציר`, newestFirst: true, gameId: id });
      queries.push({ q: `הפועל באר שבע ${opp(id)} משחק מלא`, newestFirst: true, gameId: id });
    }
    console.log(`after-game: ${ids.map(label).join(' | ')}`);
  }
  const since = new Date(Date.now() - DAYS * 86_400_000);
  const noVideo = { OR: [{ editorial: null }, { editorial: { recapVideoUrl: null } }] };
  const recent = AFTER_GAME ? [] : await prisma.game.findMany({
    where: { ...hbsGameWhere, status: 'COMPLETED', dateTime: { gte: since }, AND: [noVideo] },
    select: { id: true }, orderBy: { dateTime: 'desc' },
  });
  for (const g of recent) if (byId.has(g.id)) queries.push({ q: `הפועל באר שבע ${opp(g.id)} תקציר`, newestFirst: true, gameId: g.id });
  if (BACKFILL > 0) {
    const old = await prisma.game.findMany({
      where: { ...hbsGameWhere, status: 'COMPLETED', dateTime: { lt: since }, AND: [noVideo] },
      select: { id: true },
      orderBy: [{ videoScannedAt: { sort: 'asc', nulls: 'first' } }, { dateTime: 'desc' }],
      take: BACKFILL,
    });
    for (const g of old) {
      if (!byId.has(g.id)) continue;
      const x = byId.get(g.id)!;
      queries.push({ q: `הפועל באר שבע ${opp(g.id)} ${x.homeScore}-${x.awayScore} ${x.dateTime.getUTCFullYear()}`, newestFirst: false, gameId: g.id });
    }
  }

  const known = new Set((await prisma.gameVideoCandidate.findMany({ select: { videoId: true } })).map((c) => c.videoId));
  const tally: Record<string, number> = {};
  let searched = 0, fetched = 0, throttled = false;
  const is429 = (e: unknown) => /\b429\b/.test((e as Error)?.message ?? '');
  for (const q of queries) {
    if (throttled) break;
    let hits;
    try { hits = await searchYouTube(q.q, { newestFirst: q.newestFirst }); searched++; }
    catch (e) {
      console.error(`search failed "${q.q}": ${(e as Error).message}`);
      if (is429(e)) { throttled = true; break; } // YouTube is rate-limiting us — stop, the next run continues
      await sleep(5000); continue;
    }
    if (q.gameId && !DRY && !throttled) await prisma.game.update({ where: { id: q.gameId }, data: { videoScannedAt: new Date() } });
    for (const h of hits.slice(0, 20)) {
      if (known.has(h.videoId) || !mentionsHbs(h.title)) continue;
      known.add(h.videoId);
      // The search hit already has title, channel, length and an approximate upload date —
      // enough to match. The watch page (exact date) is often walled off from the server.
      let meta: { videoId: string; title: string; channel: string | null; durationSec: number | null; publishedAt: Date | null } | null = h;
      if (!h.publishedAt) {
        await sleep(1200);
        try { const m = await fetchVideoMeta(h.videoId); fetched++; if (m?.publishedAt) meta = { ...h, ...m, durationSec: m.durationSec ?? h.durationSec }; }
        catch (e) { if (is429(e)) { console.error('YouTube 429 — stopping this run'); throttled = true; break; } }
      }
      if (!meta) continue;
      if (DRY) {
        const r = matchVideo(meta, games);
        if (r.candidates[0]) console.log(`[${r.confidence}/${r.kind}] ${meta.title}\n    → ${label(r.candidates[0].gameId)} (${r.why})`);
        continue;
      }
      const { result, status } = await recordVideo(meta, games, 'scan');
      tally[status ?? 'skip'] = (tally[status ?? 'skip'] ?? 0) + 1;
      if (status === 'AUTO' || status === 'PENDING') {
        console.log(`${status} [${result.kind}] ${meta.title}\n    → ${label(result.candidates[0].gameId)} (${result.why})`);
      }
    }
    await sleep(1500);
  }
  console.log(`${new Date().toISOString()}${throttled ? ' THROTTLED' : ''} queries=${searched}/${queries.length} videos=${fetched} ${JSON.stringify(tally)}`);
  await prisma.$disconnect();
})().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
