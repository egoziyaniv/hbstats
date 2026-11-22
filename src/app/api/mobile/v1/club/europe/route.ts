import { NextResponse } from 'next/server';
import { getEuropeanCampaigns } from '@/lib/club-history/europe';
import type { ClubEuropePayload } from '@shared/types/mobile-api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ campaigns: await getEuropeanCampaigns() } satisfies ClubEuropePayload);
}
