export {};
const { schedulingStatusUpdate } = require('../../../scripts/lib/fixture-schedule-status');
const game = { status: 'SCHEDULED', statusShort: 'NS', statusLong: 'Not Started' };

it.each([['PST', 'Match Postponed', 'SCHEDULED'], ['CANC', 'Match Cancelled', 'CANCELLED']])('persists %s independent of an unchanged kickoff or final result', (short, long, status) => {
  expect(schedulingStatusUpdate(game, { short, long })).toEqual({ statusShort: short, statusLong: long, ...(status === game.status ? {} : { status }) });
});
it.each(['ONGOING', 'COMPLETED'])('does not downgrade %s from stale scheduling metadata', (status) => {
  expect(schedulingStatusUpdate({ ...game, status }, { short: 'PST', long: 'Match Postponed' })).toEqual({});
  expect(schedulingStatusUpdate({ ...game, status }, { short: 'CANC', long: 'Match Cancelled' })).toEqual({});
});
it('clears an earlier postponement when a confirmed schedule returns', () => {
  expect(schedulingStatusUpdate({ ...game, statusShort: 'PST', statusLong: 'Match Postponed' }, { short: 'NS', long: 'Not Started' })).toEqual({ statusShort: 'NS', statusLong: 'Not Started' });
});
it('avoids meaningless updates and never clears metadata on incomplete provider payloads', () => {
  expect(schedulingStatusUpdate(game, { short: 'NS', long: 'Not Started' })).toEqual({});
  expect(schedulingStatusUpdate(game, {})).toEqual({});
});

it.each([
  ['SCHEDULED', 'PST', true], ['SCHEDULED', 'CANC', true],
  ['ONGOING', 'PST', false], ['COMPLETED', 'CANC', false],
])('cron applies unchanged-kickoff %s -> %s safely', async (storedStatus, short, shouldUpdate) => {
  const { readFileSync } = require('node:fs');
  const { resolve } = require('node:path');
  const { runInNewContext } = require('node:vm');
  const scriptPath = resolve(process.cwd(), 'scripts/refresh-fixture-schedule.js');
  const kickoff = new Date('2026-10-01T17:00:00Z');
  const update = jest.fn().mockResolvedValue({});
  let complete!: () => void;
  let fail!: (reason: Error) => void;
  const done = new Promise<void>((resolve, reject) => { complete = resolve; fail = reject; });
  const client = { game: { findUnique: jest.fn().mockResolvedValue({ ...game, id: 'game', status: storedStatus, dateTime: kickoff, homeScore: null, awayScore: null }), update }, $disconnect: () => { complete(); } };
  runInNewContext(readFileSync(scriptPath, 'utf8'), {
    require: (name: string) => name === '@prisma/client' ? { PrismaClient: function () { return client; } } : name === 'fs' ? { existsSync: () => false } : name === './lib/fixture-schedule-status' ? { schedulingStatusUpdate } : name.startsWith('./lib/') ? require(`../../../scripts/${name.slice(2)}`) : require(name),
    __dirname: resolve(process.cwd(), 'scripts'),
    process: { env: { API_FOOTBALL_KEY: 'test' }, argv: ['node', scriptPath, '--league', '383', '--season', '2026'], exit: () => fail(new Error('script failed')) },
    console: { log: jest.fn(), error: jest.fn() },
    fetch: jest.fn().mockResolvedValue({ ok: true, json: async () => ({ response: [{ fixture: { id: 123, date: kickoff.toISOString(), status: { short, long: short === 'PST' ? 'Match Postponed' : 'Match Cancelled' } } }] }) }),
  });
  await done;
  expect(update).toHaveBeenCalledTimes(shouldUpdate ? 1 : 0);
  if (shouldUpdate) {
    expect(update.mock.calls[0][0].data.statusShort).toBe(short);
    expect(update.mock.calls[0][0].data.dateTime).toBeUndefined();
    if (short === 'CANC') expect(update.mock.calls[0][0].data.status).toBe('CANCELLED');
  }
});
it('cron creates a league fixture we hold no row for', async () => {
  const { readFileSync } = require('node:fs');
  const { resolve } = require('node:path');
  const { runInNewContext } = require('node:vm');
  const scriptPath = resolve(process.cwd(), 'scripts/refresh-fixture-schedule.js');
  const create = jest.fn().mockResolvedValue({ id: 'new', apiFootballId: 456, dateTime: new Date('2026-10-10T17:00:00Z'), homeTeamId: 'h', awayTeamId: 'a' });
  let complete!: () => void;
  let fail!: (reason: Error) => void;
  const done = new Promise<void>((resolve, reject) => { complete = resolve; fail = reject; });
  const client = {
    game: {
      findUnique: jest.fn().mockResolvedValue(null), update: jest.fn(), create,
      findMany: jest.fn().mockResolvedValue([{ id: 'old', apiFootballId: 400, dateTime: new Date('2026-10-03T17:00:00Z'), homeTeamId: 'x', awayTeamId: 'y', roundNameEn: 'Regular Season - 6', roundNameHe: 'מחזור 6' }]),
    },
    season: { findUnique: jest.fn().mockResolvedValue({ id: 's2026' }) },
    team: { findMany: jest.fn().mockResolvedValue([{ id: 'h', apiFootballId: 563 }, { id: 'a', apiFootballId: 604 }]) },
    $disconnect: () => { complete(); },
  };
  runInNewContext(readFileSync(scriptPath, 'utf8'), {
    require: (name: string) => name === '@prisma/client' ? { PrismaClient: function () { return client; } } : name === 'fs' ? { existsSync: () => false } : name === './lib/fixture-schedule-status' ? { schedulingStatusUpdate } : name.startsWith('./lib/') ? require(`../../../scripts/${name.slice(2)}`) : require(name),
    __dirname: resolve(process.cwd(), 'scripts'),
    process: { env: { API_FOOTBALL_KEY: 'test' }, argv: ['node', scriptPath, '--league', '383', '--season', '2026'], exit: () => fail(new Error('script failed')) },
    console: { log: jest.fn(), error: jest.fn() },
    fetch: jest.fn().mockResolvedValue({ ok: true, json: async () => ({ response: [{
      fixture: { id: 456, date: '2026-10-10T17:00:00+00:00', status: { short: 'NS', long: 'Not Started' } },
      league: { round: 'Regular Season - 6' },
      teams: { home: { id: 563, name: 'Hapoel Beer Sheva' }, away: { id: 604, name: 'Maccabi Tel Aviv' } },
      goals: { home: null, away: null },
    }] }) }),
  });
  await done;
  expect(client.game.findMany.mock.calls[0][0].where).toEqual({ seasonId: 's2026', competitionId: 'comp_liga_haal' });
  expect(create).toHaveBeenCalledTimes(1);
  expect(create.mock.calls[0][0].data).toMatchObject({
    apiFootballId: 456, seasonId: 's2026', competitionId: 'comp_liga_haal', homeTeamId: 'h', awayTeamId: 'a', roundNameHe: 'מחזור 6', status: 'SCHEDULED',
  });
});
it('cron creates a cup tie and the row of a lower-division club that has none this season', async () => {
  const { readFileSync } = require('node:fs');
  const { resolve } = require('node:path');
  const { runInNewContext } = require('node:vm');
  const scriptPath = resolve(process.cwd(), 'scripts/refresh-fixture-schedule.js');
  let complete!: () => void;
  let fail!: (reason: Error) => void;
  const done = new Promise<void>((res, rej) => { complete = res; fail = rej; });
  const client = {
    game: { findUnique: jest.fn().mockResolvedValue(null), findMany: jest.fn().mockResolvedValue([]), create: jest.fn().mockResolvedValue({ id: 'new' }) },
    season: { findUnique: jest.fn().mockResolvedValue({ id: 's2026' }) },
    team: {
      findMany: jest.fn().mockResolvedValue([{ id: 'h', apiFootballId: 563 }]),
      findFirst: jest.fn(async ({ where }) => (where.apiFootballId ? { nameEn: 'Hapoel Sderot', nameHe: 'הפועל שדרות' } : null)),
      create: jest.fn().mockResolvedValue({ id: 'sderot-2026' }),
    },
    competitionSeason: { upsert: jest.fn() },
    $disconnect: () => { complete(); },
  };
  runInNewContext(readFileSync(scriptPath, 'utf8'), {
    require: (name: string) => name === '@prisma/client' ? { PrismaClient: function () { return client; } } : name === 'fs' ? { existsSync: () => false } : name.startsWith('./lib/') ? require(`../../../scripts/${name.slice(2)}`) : require(name),
    __dirname: resolve(process.cwd(), 'scripts'),
    process: { env: { API_FOOTBALL_KEY: 'test' }, argv: ['node', scriptPath, '--league', '384', '--season', '2026'], exit: () => fail(new Error('script failed')) },
    console: { log: jest.fn(), error: jest.fn() },
    fetch: jest.fn().mockResolvedValue({ ok: true, json: async () => ({ response: [{
      fixture: { id: 789, date: '2026-12-26T13:00:00+00:00', status: { short: 'FT', long: 'Match Finished' } },
      league: { round: 'Round of 32' },
      teams: { home: { id: 563, name: 'Hapoel Beer Sheva' }, away: { id: 6167, name: 'Hapoel Sderot' } },
      goals: { home: 2, away: 1 },
    }] }) }),
  });
  await done;
  expect(client.team.create.mock.calls[0][0].data).toMatchObject({ seasonId: 's2026', apiFootballId: 6167, nameHe: 'הפועל שדרות' });
  expect(client.game.create.mock.calls[0][0].data).toMatchObject({
    apiFootballId: 789, competitionId: 'comp_state_cup', homeTeamId: 'h', awayTeamId: 'sderot-2026', homeScore: 2, awayScore: 1, status: 'COMPLETED',
  });
});
