import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/auth';
import { AnalysisEditError, getAdminAnalyses, saveAnalysisEdit, type AnalysisEdit } from '@/lib/match-analysis/admin';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const auth = await getRequestUser(request);
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ analyses: await getAdminAnalyses(id) });
}

/** Save the editor's text / fact choices, and publish or unpublish. */
export async function PUT(request: NextRequest, { params }: Params) {
  const { id: gameId } = await params;
  const auth = await getRequestUser(request);
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null) as AnalysisEdit | null;
  try {
    return NextResponse.json({ analyses: await saveAnalysisEdit(gameId, body) });
  } catch (e) {
    if (e instanceof AnalysisEditError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
