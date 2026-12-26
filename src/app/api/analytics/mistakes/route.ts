import { NextResponse } from 'next/server';
import { getMistakeItems } from '@/lib/queries';

export async function GET() {
  try {
    const mistakes = await getMistakeItems();
    return NextResponse.json({
      mistakes,
      total: mistakes.length,
    });
  } catch (err) {
    console.error('GET /api/analytics/mistakes error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat bank kesalahan.' },
      { status: 500 }
    );
  }
}
