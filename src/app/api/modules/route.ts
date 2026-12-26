import { NextResponse } from 'next/server';
import { getEnrichedModules } from '@/lib/queries';

export async function GET() {
  try {
    const data = await getEnrichedModules();
    return NextResponse.json({ modules: data });
  } catch (err) {
    console.error('GET /api/modules error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat katalog modul.' },
      { status: 500 }
    );
  }
}
