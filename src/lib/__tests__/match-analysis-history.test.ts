const gameFindMany = jest.fn(async (_args: { where: Record<string, unknown> }) => []);
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    // Friendlies live under two competitions: the archive's and API-Football's (667).
    competition: { findMany: jest.fn(async () => [{ id: 'comp_friendlies' }, { id: 'api-friendlies' }]) },
    team: { findMany: jest.fn(async () => []) },
    game: { findMany: (a: { where: Record<string, unknown> }) => gameFindMany(a), groupBy: jest.fn(async () => []) },
    standing: { findMany: jest.fn(async () => []) },
  },
}));
jest.mock('@/lib/history/club-identity', () => ({
  getClubFamily: jest.fn(async () => ({ nameHe: 'הפועל באר שבע', teamIds: ['t1'] })),
  getClubTeamIndex: jest.fn(async () => new Map()),
}));

import prisma from '@/lib/prisma';
import { loadAnalysisContext } from '@/lib/match-analysis/history';

it('leaves both kinds of friendlies out of the club record', async () => {
  await loadAnalysisContext();
  expect(prisma.competition.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { OR: [{ id: 'comp_friendlies' }, { apiFootballId: 667 }] },
  }));
  expect(gameFindMany.mock.calls[0][0].where.NOT).toEqual({ competitionId: { in: ['comp_friendlies', 'api-friendlies'] } });
});
