import { NextResponse } from 'next/server';
import { resolveMilestones } from '@/lib/club-history/milestones';
import type { ClubTimelinePayload } from '@shared/types/mobile-api';

export const dynamic = 'force-dynamic';

export async function GET() {
  const items: ClubTimelinePayload['items'] = (await resolveMilestones()).map(({ year, title, text, link, score }) => ({ year, title, text, link, score }));
  return NextResponse.json({ items } satisfies ClubTimelinePayload);
}
