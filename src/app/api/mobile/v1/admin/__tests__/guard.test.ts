import { NextRequest } from 'next/server';

const getRequestUser = jest.fn();
jest.mock('@/lib/auth', () => ({ getRequestUser: (...a: unknown[]) => getRequestUser(...a) }));
const listAdminAnalyses = jest.fn(async () => []);
jest.mock('@/lib/match-analysis/admin', () => ({
  listAdminAnalyses: (...a: unknown[]) => listAdminAnalyses(...(a as [])),
  countAnalysesByStatus: async () => ({ DRAFT: 2, PUBLISHED: 5 }),
}));

import { GET } from '../analyses/route';

const req = () => new NextRequest('http://localhost/api/mobile/v1/admin/analyses');

describe('GET /api/mobile/v1/admin/analyses', () => {
  beforeEach(() => { getRequestUser.mockReset(); listAdminAnalyses.mockClear(); });
  it('401 when signed out, so the app refreshes its token', async () => {
    getRequestUser.mockResolvedValue(null);
    expect((await GET(req())).status).toBe(401);
  });
  it('403 for a signed-in non-admin, and nothing is read', async () => {
    getRequestUser.mockResolvedValue({ id: 'u', role: 'USER' });
    expect((await GET(req())).status).toBe(403);
    expect(listAdminAnalyses).not.toHaveBeenCalled();
  });
  it('the queue and counts for an admin', async () => {
    getRequestUser.mockResolvedValue({ id: 'a', role: 'ADMIN' });
    const res = await GET(req());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ drafts: [], published: [], counts: { DRAFT: 2, PUBLISHED: 5 } });
  });
});
