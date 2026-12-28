#!/usr/bin/env node
'use strict';
/**
 * refresh-fixture-schedule.js — keep stored kickoff times in step with reality.
 *
 * Why this exists: the season fixture list is imported months ahead, when the league has
 * only published a round's date, so every game in a round lands on one placeholder slot
 * (all seven round-4 games at 2026-09-14T17:00). The league later staggers them across
 * Saturday/Sunday/Monday at 16:45-17:30 — and nothing re-read the schedule, so our rows
 * kept the placeholder.
 *
 * That silently broke the whole live pipeline for round 3: matchday-live.js watches a
 * window around each kickoff, so it opened the window on Saturday for four games actually
 * played on Monday (the log shows "7 fixture(s) in window" on a day only three were
 * played), and by Monday it believed they were long past. cron-matchday.sh only ever
 * looks at today, so nothing revisited them either. Monday's results, events, lineups and
 * per-player statistics were never collected until someone refreshed by hand.
 *
 * The same payload also carries the status and score, so this reconciles finished games
 * whose result we never stored — the three Liga Leumit games of 2026-09-07 sat SCHEDULED
 * with no score because our rows had them a day early and nothing looked there again.
 *
 * Coverage is two passes. The first reads the full fixture list of Ligat HaAl, Liga Leumit
 * and the three domestic cups (State Cup, Toto Cup, Super Cup). The by-id pass then sweeps every OTHER game we hold with an apiFootballId in
 * the window — European ties, friendlies — which the first pass cannot see: the
 * Europa League tie against Dinamo Zagreb lives under a different competition entirely, so
 * nothing was re-reading its kickoff and a UEFA reschedule would have gone unnoticed the
 * same way round 3 did.
 *
 * The first pass also creates fixtures we have no row for at all. A round the
 * original import never covered (round 6 of 2026/27) was otherwise invisible: the games
 * page had nothing to list, and matchday-live.js — which works from our rows — never
 * pulled its lineups. A row already held without an apiFootballId (IFA import) is linked
 * rather than duplicated; see scripts/lib/missing-fixture.js.
 *
 * Cups are in that pass because nothing else adds them: each cup round is drawn during the
 * season, so the 2026/27 State Cup (including Sakhnin - Beer Sheva, 2026-12-26) and the Toto
 * Cup placement games never appeared on the site. A cup club with no Team row this season
 * (lower divisions) gets one, named as in its last season with us; see scripts/lib/cup-teams.js.
 *
 * A handful of API calls per run, so it is cheap enough to run every few hours.
 *
 * Usage:
 *   node scripts/refresh-fixture-schedule.js                 # current season, all competitions
 *   node scripts/refresh-fixture-schedule.js --season 2026
 *   node scripts/refresh-fixture-schedule.js --league 383    # that league only, no by-id pass
 *   node scripts/refresh-fixture-schedule.js --dry-run
 */
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const { schedulingStatusUpdate } = require('./lib/fixture-schedule-status');
const { planMissingFixture, overtimeScores } = require('./lib/missing-fixture');
const { planCupTeam } = require('./lib/cup-teams');

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf-8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(k in process.env)) process.env[k] = v;
  }
}
loadEnv(path.resolve(__dirname, '..', '.env'));

const prisma = new PrismaClient();
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const DRY = process.argv.includes('--dry-run');
// Ligat HaAl + Liga Leumit, then State Cup, Toto Cup and Super Cup.
const SINGLE_LEAGUE = Boolean(arg('league', null));
const LEAGUES = SINGLE_LEAGUE ? [Number(arg('league'))] : [383, 382, 384, 385, 659];
const COMPETITION_BY_LEAGUE = {
  383: 'comp_liga_haal', 382: 'comp_liga_leumit',
  384: 'comp_state_cup', 385: 'comp_toto_cup_al', 659: 'comp_super_cup',
};
const CUPS = new Set([384, 385, 659]);

// Season start year: from July onwards the new season has begun.
function currentSeason() {
  const now = new Date();
  return now.getUTCMonth() + 1 >= 7 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
}
const SEASON = Number(arg('season', currentSeason()));

async function fetchFixtures(leagueId, season) {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) throw new Error('API_FOOTBALL_KEY missing from .env');
  const base = process.env.API_FOOTBALL_BASE_URL || 'https://v3.football.api-sports.io';
  const res = await fetch(`${base}/fixtures?league=${leagueId}&season=${season}`, {
    headers: { 'x-apisports-key': key },
  });
  if (!res.ok) throw new Error(`fixtures ${leagueId}/${season}: ${res.status} ${await res.text()}`);
  const body = await res.json();
  return Array.isArray(body.response) ? body.response : [];
}

// API-Football accepts up to 20 dash-separated fixture ids per call.
async function fetchFixturesByIds(ids) {
  const key = process.env.API_FOOTBALL_KEY;
  const base = process.env.API_FOOTBALL_BASE_URL || 'https://v3.football.api-sports.io';
  const res = await fetch(`${base}/fixtures?ids=${ids.join('-')}`, {
    headers: { 'x-apisports-key': key },
  });
  if (!res.ok) throw new Error(`fixtures ids: ${res.status} ${await res.text()}`);
  const body = await res.json();
  return Array.isArray(body.response) ? body.response : [];
}

(async () => {
  console.log(`═══ ${new Date().toISOString()} — fixture schedule refresh (season ${SEASON}) ═══`);
  let moved = 0;
  let scored = 0;
  let checked = 0;
  let missing = 0;
  let created = 0;
  let linked = 0;
  const seen = new Set();

  async function applyFixture(f) {
    const apiId = f.fixture?.id;
    const iso = f.fixture?.date;
    if (!apiId || !iso) return;
    seen.add(apiId);
    const kickoff = new Date(iso);
    if (Number.isNaN(kickoff.getTime())) return;

    const game = await prisma.game.findUnique({
      where: { apiFootballId: apiId },
      select: { id: true, dateTime: true, status: true, statusShort: true, statusLong: true, homeScore: true, awayScore: true, homeScoreRegular: true, homePenalty: true },
    });
    if (!game) { missing++; return false; }
    checked++;

    const data = schedulingStatusUpdate(game, f.fixture?.status);
    if (Object.keys(data).length) {
      console.log(`  ${DRY ? 'WOULD UPDATE STATUS' : 'STATUS'} ${apiId}: ${game.statusShort || game.status} -> ${f.fixture.status.short}`);
    }
    const label = `${f.teams?.home?.name} vs ${f.teams?.away?.name}`;

    // Sub-minute drift is noise; anything more is a real reschedule.
    if (Math.abs(game.dateTime.getTime() - kickoff.getTime()) >= 60_000) {
      console.log(
        `  ${DRY ? 'WOULD MOVE' : 'MOVE'} ${apiId}: ` +
        `${game.dateTime.toISOString().slice(0, 16)} -> ${kickoff.toISOString().slice(0, 16)}  ${label}`,
      );
      data.dateTime = kickoff;
      moved++;
    }

    // Reconcile a finished result we never recorded. Only ever fills a gap: a score we
    // already hold is left alone, since the richer sources (IFA / FotMob) may have
    // corrected it.
    const short = String(f.fixture?.status?.short || '').toUpperCase();
    const finished = ['FT', 'AET', 'PEN'].includes(short);
    const hg = f.goals?.home;
    const ag = f.goals?.away;
    if (finished && typeof hg === 'number' && typeof ag === 'number' &&
        (game.homeScore === null || game.awayScore === null || game.status !== 'COMPLETED')) {
      console.log(
        `  ${DRY ? 'WOULD SCORE' : 'SCORE'} ${apiId}: ${game.status} ${game.homeScore}:${game.awayScore}` +
        ` -> COMPLETED ${hg}:${ag}  ${label}`,
      );
      if (game.homeScore === null) data.homeScore = hg;
      if (game.awayScore === null) data.awayScore = ag;
      data.status = 'COMPLETED';
      data.statusShort = short;
      data.statusLong = f.fixture?.status?.long ?? null;
      scored++;
    }

    // 90-minute score / shootout tally: fill gaps only, and only while we agree on the final score.
    if (finished && (data.homeScore ?? game.homeScore) === hg && (data.awayScore ?? game.awayScore) === ag) {
      const { homeScoreRegular, awayScoreRegular, homePenalty, awayPenalty } = overtimeScores(f);
      if (homeScoreRegular != null && game.homeScoreRegular === null) Object.assign(data, { homeScoreRegular, awayScoreRegular });
      if (homePenalty != null && game.homePenalty === null) Object.assign(data, { homePenalty, awayPenalty });
    }

    if (!DRY && Object.keys(data).length) {
      await prisma.game.update({ where: { id: game.id }, data });
    }
    return true;
  }

  // A Team row for a cup club that has none this season.
  async function ensureCupTeam(apiTeam, seasonId, teamByApiId) {
    if (!apiTeam?.id || teamByApiId.has(apiTeam.id)) return;
    const previous = await prisma.team.findFirst({
      where: { apiFootballId: apiTeam.id }, orderBy: { season: { year: 'desc' } },
    });
    const data = planCupTeam(apiTeam, previous);
    // Same name already in this season under another source: attach the id, or leave it if it is another club.
    const sameName = await prisma.team.findFirst({ where: { seasonId, nameEn: data.nameEn }, select: { id: true, apiFootballId: true } });
    if (sameName && sameName.apiFootballId != null) { console.log(`  TEAM ${apiTeam.id} ${data.nameEn}: name taken by another club — not added`); return; }
    console.log(`  ${DRY ? 'WOULD ADD' : 'ADD'} TEAM ${apiTeam.id} ${data.nameEn} / ${data.nameHe}`);
    if (DRY) { teamByApiId.set(apiTeam.id, `new-${apiTeam.id}`); return; }
    const row = sameName
      ? await prisma.team.update({ where: { id: sameName.id }, data: { apiFootballId: apiTeam.id }, select: { id: true } })
      : await prisma.team.create({ data: { ...data, seasonId }, select: { id: true } });
    teamByApiId.set(apiTeam.id, row.id);
  }

  // Create (or link) a league or cup fixture we hold no row for. Never touches a row that
  // already has an apiFootballId.
  async function addMissingFixtures(leagueId, fixtures) {
    const competitionId = COMPETITION_BY_LEAGUE[leagueId];
    if (!competitionId || !fixtures.length) return;
    const season = await prisma.season.findUnique({ where: { year: SEASON }, select: { id: true } });
    if (!season) { console.log(`  [league ${leagueId}] no season row for ${SEASON} — not adding fixtures`); return; }

    const teams = await prisma.team.findMany({
      where: { seasonId: season.id, apiFootballId: { not: null } },
      select: { id: true, apiFootballId: true },
    });
    const teamByApiId = new Map(teams.map((t) => [t.apiFootballId, t.id]));
    const existing = await prisma.game.findMany({
      where: { seasonId: season.id, competitionId },
      select: { id: true, apiFootballId: true, dateTime: true, homeTeamId: true, awayTeamId: true, roundNameEn: true, roundNameHe: true },
    });
    // Reuse the Hebrew round label our rows already carry so the new games group with them.
    const roundHeByEn = new Map();
    for (const g of existing) if (g.roundNameEn && g.roundNameHe) roundHeByEn.set(g.roundNameEn, g.roundNameHe);

    if (CUPS.has(leagueId) && !DRY) {
      await prisma.competitionSeason.upsert({
        where: { competitionId_seasonId: { competitionId, seasonId: season.id } },
        update: {}, create: { competitionId, seasonId: season.id },
      });
    }

    for (const f of fixtures) {
      if (CUPS.has(leagueId)) for (const t of [f.teams?.home, f.teams?.away]) await ensureCupTeam(t, season.id, teamByApiId);
      const homeTeamId = teamByApiId.get(f.teams?.home?.id) || null;
      const awayTeamId = teamByApiId.get(f.teams?.away?.id) || null;
      const plan = planMissingFixture({
        fixture: f,
        homeTeamId,
        awayTeamId,
        candidates: existing.filter((g) => g.homeTeamId === homeTeamId && g.awayTeamId === awayTeamId),
        roundNameHe: roundHeByEn.get(f.league?.round),
      });
      const label = `${f.fixture?.id} ${f.league?.round || ''}  ${f.teams?.home?.name} vs ${f.teams?.away?.name}`;
      if (plan.action === 'skip') { console.log(`  SKIP ${label}: ${plan.reason}`); continue; }
      if (plan.action === 'link') {
        console.log(`  ${DRY ? 'WOULD LINK' : 'LINK'} ${label} -> game ${plan.gameId}`);
        if (!DRY) await prisma.game.update({ where: { id: plan.gameId }, data: plan.data });
        const row = existing.find((g) => g.id === plan.gameId);
        if (row) row.apiFootballId = plan.data.apiFootballId;
        linked++;
        continue;
      }
      console.log(`  ${DRY ? 'WOULD CREATE' : 'CREATE'} ${label}  ${plan.data.dateTime.toISOString().slice(0, 16)}`);
      if (!DRY) {
        const row = await prisma.game.create({
          data: { ...plan.data, seasonId: season.id, competitionId },
          select: { id: true, apiFootballId: true, dateTime: true, homeTeamId: true, awayTeamId: true },
        });
        existing.push(row);
      }
      created++;
    }
  }

  // ── Pass 1: the two Israeli leagues and the domestic cups, by full fixture list ──
  for (const leagueId of LEAGUES) {
    let fixtures;
    try {
      fixtures = await fetchFixtures(leagueId, SEASON);
    } catch (e) {
      console.log(`[league ${leagueId}] FAILED: ${e.message}`);
      continue;
    }
    console.log(`\nleague ${leagueId}: ${fixtures.length} fixtures from API-Football`);
    const unmatched = [];
    for (const f of fixtures) if ((await applyFixture(f)) === false) unmatched.push(f);
    await addMissingFixtures(leagueId, unmatched);
  }

  // ── Pass 2: everything else we hold in the window — European ties, friendlies.
  // Those live outside the lists above, so pass 1 never sees them.
  if (!SINGLE_LEAGUE) {
    const from = new Date(Date.now() - 7 * 864e5);
    const to = new Date(Date.now() + 180 * 864e5);
    const others = await prisma.game.findMany({
      where: { apiFootballId: { not: null }, dateTime: { gte: from, lte: to } },
      select: { apiFootballId: true },
      orderBy: { dateTime: 'asc' },
    });
    const ids = others.map((g) => g.apiFootballId).filter((id) => !seen.has(id));
    console.log(`\nother competitions: ${ids.length} fixture(s) to check by id`);
    for (let i = 0; i < ids.length; i += 20) {
      const batch = ids.slice(i, i + 20);
      try {
        const fixtures = await fetchFixturesByIds(batch);
        for (const f of fixtures) await applyFixture(f);
      } catch (e) {
        console.log(`[ids ${batch[0]}...] FAILED: ${e.message}`);
      }
    }
  }

  console.log(
    `\n${DRY ? 'DRY RUN' : 'DONE'} — matched ${checked} fixtures, rescheduled ${moved},` +
    ` results filled ${scored}, ${missing} API fixtures not in our DB` +
    ` (games created ${created}, linked ${linked})`,
  );
  await prisma.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
