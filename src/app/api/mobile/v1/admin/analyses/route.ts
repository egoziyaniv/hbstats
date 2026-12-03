import { NextRequest, NextResponse } from 'next/server';
import { countAnalysesByStatus, listAdminAnalyses } from '@/lib/match-analysis/admin';
import { requireAdmin } from '../guard';

export const dynamic = 'force-dynamic';

/** The approval queue and the latest published pieces, for the app's admin screen. */
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const [drafts, published, counts] = await Promise.all([
    listAdminAnalyses('DRAFT', 50),
    listAdminAnalyses('PUBLISHED', 20),
    countAnalysesByStatus(),
  ]);
  return NextResponse.json({ drafts, published, counts });
}
