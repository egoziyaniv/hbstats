#!/usr/bin/env node
'use strict';
/**
 * Give Hapoel Beer Sheva's (and Hapoel Petah Tikva's) per-season team rows the crest the club wore
 * that season, instead of today's crest on every season. Eras follow the crests shown per season in
 * the Hapoel Petah Tikva museum's game pages (owner-supplied copies; files in public/crests/).
 * Seasons outside the known eras are left alone. Every change is ledgered (source 'era-crests'),
 * so it can be rolled back from data_import_changes.
 *
 * Usage: node scripts/club/apply-era-crests.js [--apply]
 */
const fs = require('fs');
const path = require('path');
for (const line of (fs.existsSync(path.resolve(__dirname, '../../.env')) ? fs.readFileSync(path.resolve(__dirname, '../../.env'), 'utf-8') : '').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
}
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');

// [first season start year, last season start year, crest] — season year = the season's start year.
const ERAS = {
  'הפועל באר שבע': [
    [1900, 1991, '/crests/hbs-1949-1992.png'],
    [1992, 1993, '/crests/hbs-1992-1994.png'],
    [1994, 2015, '/crests/hbs-1994-2016.png'],
  ],
  'הפועל פתח תקווה': [
    [1966, 1991, '/crests/hpt-1966-1992.png'],
    [1992, 1996, '/crests/hpt-1992-1997.png'],
    [1997, 2009, '/crests/hpt-1997-2010.png'],
  ],
};

(async () => {
  const batchId = `era-crests-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  const ledger = [];
  for (const [name, eras] of Object.entries(ERAS)) {
    const teams = await prisma.team.findMany({ where: { nameHe: name }, select: { id: true, logoUrl: true, season: { select: { year: true } } } });
    const counts = {};
    for (const t of teams) {
      const era = eras.find(([a, b]) => t.season.year >= a && t.season.year <= b);
      if (!era || t.logoUrl === era[2]) continue;
      counts[era[2]] = (counts[era[2]] || 0) + 1;
      ledger.push({ source: 'era-crests', batchId, table: 'teams', recordId: t.id, field: 'logoUrl', oldValue: t.logoUrl, newValue: era[2], sourceRef: `season ${t.season.year}` });
    }
    console.log(name, counts);
  }
  if (APPLY && ledger.length) {
    await prisma.$transaction(async (tx) => {
      for (const c of ledger) await tx.team.update({ where: { id: c.recordId }, data: { logoUrl: c.newValue } });
      await tx.dataImportChange.createMany({ data: ledger });
    });
  }
  console.log(`${APPLY ? 'applied' : 'dry run'}: ${ledger.length} team rows${APPLY ? `, batch ${batchId}` : ''}`);
  await prisma.$disconnect();
})();
