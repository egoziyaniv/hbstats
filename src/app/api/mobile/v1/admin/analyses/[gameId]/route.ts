import { NextRequest, NextResponse } from 'next/server';
import { AnalysisEditError, getAdminAnalyses, saveAnalysisEdit, type AnalysisEdit } from '@/lib/match-analysis/admin';
import { buildAnalyses, rebuildMessage, rewriteAnalysis } from '@/lib/match-analysis/job';
import prisma from '@/lib/prisma';
import { requireAdmin } from '../../guard';

export const dynamic = 'force-dynamic';
export const maxDuration = 180;

type Params = { params: Promise<{ gameId: string }> };

/** The POST piece of a finished game and the PRE piece of the game after it. */
export async function GET(request: NextRequest, { params }: Params) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { gameId } = await params;
  return NextResponse.json({ analyses: await getAdminAnalyses(gameId) });
}

/** Save text / fact choices, publish or unpublish. */
export async function PUT(request: NextRequest, { params }: Params) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { gameId } = await params;
  const body = (await request.json().catch(() => null)) as AnalysisEdit | null;
  try {
    return NextResponse.json({ analyses: await saveAnalysisEdit(gameId, body) });
  } catch (e) {
    if (e instanceof AnalysisEditError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}

/** mode 'rebuild': recompute facts + text of the drafts (published pieces are left alone); mode 'rewrite' + id: new wording from the kept facts. */
export async function POST(request: NextRequest, { params }: Params) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { gameId } = await params;
  const body = (await request.json().catch(() => ({}))) as { mode?: 'rebuild' | 'rewrite'; id?: string };
  let message: string | undefined;
  try {
    if (body.mode === 'rewrite') {
      const row = body.id ? await prisma.matchAnalysis.findFirst({ where: { id: body.id, OR: [{ sourceGameId: gameId }, { gameId }] }, select: { id: true } }) : null;
      if (!row) return NextResponse.json({ error: 'הניתוח לא נמצא' }, { status: 404 });
      if (!(await rewriteAnalysis(row.id))) return NextResponse.json({ error: 'לא ניתן לכתוב מחדש כרגע (אין מפתח AI פעיל או אין עובדות).' }, { status: 502 });
    } else {
      message = rebuildMessage(await buildAnalyses(gameId, { force: true }));
    }
  } catch (e) {
    console.error('[mobile admin] analysis generate failed:', e);
    return NextResponse.json({ error: 'החישוב נכשל' }, { status: 400 });
  }
  return NextResponse.json({ analyses: await getAdminAnalyses(gameId), message });
}
