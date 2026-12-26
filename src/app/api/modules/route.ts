import { NextResponse } from 'next/server';
import { getEnrichedModules } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';

export async function GET() {
  try {
    const user = await getCurrentUser();
    const data = await getEnrichedModules(user?.id ?? null);
    return NextResponse.json({ modules: data });
  } catch (err) {
    console.error('GET /api/modules error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat katalog modul.' },
      { status: 500 }
    );
  }
}
