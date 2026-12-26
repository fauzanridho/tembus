import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { simulatorLogs } from '@/db/schema';
import { generateId } from '@/lib/hash';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');

    const rows = type
      ? await db
          .select()
          .from(simulatorLogs)
          .where(eq(simulatorLogs.simulatorType, type))
          .orderBy(desc(simulatorLogs.createdAt))
          .limit(30)
      : await db
          .select()
          .from(simulatorLogs)
          .orderBy(desc(simulatorLogs.createdAt))
          .limit(30);

    return NextResponse.json({
      logs: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error('GET /api/simulators/log error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat log simulator.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      simulatorType?: string;
      summaryScore?: number;
      payload?: Record<string, unknown>;
    };

    const allowed = new Set([
      'kraepelin',
      'gba_memory',
      'gba_stroop',
      'intray',
      'ielts_writing',
      'ielts_speaking',
    ]);

    if (!body.simulatorType || !allowed.has(body.simulatorType)) {
      return NextResponse.json(
        { error: 'Tipe simulator tidak valid.' },
        { status: 400 }
      );
    }

    const id = generateId('sim');
    await db.insert(simulatorLogs).values({
      id,
      userId: 'default-user',
      simulatorType: body.simulatorType,
      summaryScore: Math.round(Number(body.summaryScore ?? 0)),
      payloadJson: body.payload ?? {},
    });

    return NextResponse.json({ id, saved: true }, { status: 201 });
  } catch (err) {
    console.error('POST /api/simulators/log error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan hasil simulator.' },
      { status: 500 }
    );
  }
}
