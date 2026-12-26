import { NextResponse } from 'next/server';
import { getAnalyticsSummary } from '@/lib/queries';

export async function GET() {
  try {
    const summary = await getAnalyticsSummary();
    return NextResponse.json(summary);
  } catch (err) {
    console.error('GET /api/analytics error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat data analitik.' },
      { status: 500 }
    );
  }
}
