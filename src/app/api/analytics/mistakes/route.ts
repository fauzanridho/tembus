import { NextResponse } from 'next/server';
import { getMistakeItems } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';

export async function GET() {
  try {
    const user = await getCurrentUser();
    const mistakes = await getMistakeItems(user?.id ?? null);
    return NextResponse.json({
      mistakes,
      total: mistakes.length,
    });
  } catch (err) {
    console.error('GET /api/analytics/mistakes error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar soal salah.' },
      { status: 500 }
    );
  }
}
