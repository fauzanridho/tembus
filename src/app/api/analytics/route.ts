import { NextResponse } from 'next/server';
import { getAnalyticsSummary } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';

export async function GET() {
  try {
    const user = await getCurrentUser();
    const summary = await getAnalyticsSummary(user?.id ?? null);
    return NextResponse.json(summary);
  } catch (err) {
    console.error('GET /api/analytics error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat progres belajar.' },
      { status: 500 }
    );
  }
}
