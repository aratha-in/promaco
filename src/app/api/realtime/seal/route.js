import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';
import { getRealtime, rawSql } from '@/lib/realtime';

// POST - Admin Only - Seal a live SQL query over inquiries for Neon Realtime
export async function POST(request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized access' }, { status: 401 });
  }

  try {
    const realtime = getRealtime();
    const sealed = await realtime.seal({
      query: rawSql(
        'SELECT id, client_name, email, phone, project_type, budget, description, status, notes, created_at, updated_at FROM inquiries ORDER BY created_at DESC LIMIT 100',
        []
      ),
    });

    return NextResponse.json({
      ...sealed,
      url: process.env.NEON_REALTIME_URL,
    });
  } catch (error) {
    console.error('Realtime seal error:', error);
    return NextResponse.json({ error: 'Failed to seal realtime query' }, { status: 500 });
  }
}
