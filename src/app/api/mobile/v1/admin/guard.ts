import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/auth';

/** The app's admin endpoints: 401 = not signed in (the client refreshes), 403 = signed in, not an admin. */
export async function requireAdmin(request: NextRequest): Promise<NextResponse | null> {
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return null;
}
