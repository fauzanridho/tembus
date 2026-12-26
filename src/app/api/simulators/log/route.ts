import { NextResponse } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { simulatorLogs } from '@/db/schema';
import { generateId } from '@/lib/hash';
import { getCurrentUser } from '@/lib/session';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ logs: [] });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');

    const rows = type
      ? await db
          .select()
          .from(simulatorLogs)
          .where(
            and(
              eq(simulatorLogs.userId, user.id),
              eq(simulatorLogs.simulatorType, type)
            )
          )
          .orderBy(desc(simulatorLogs.createdAt))
          .limit(30)
      : await db
          .select()
          .from(simulatorLogs)
          .where(eq(simulatorLogs.userId, user.id))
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
      { error: 'Gagal memuat riwayat simulator.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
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

    if (!user) {
      return NextResponse.json({
        id: null,
        saved: false,
        requiresAuth: true,
      });
    }

    const id = generateId('sim');
    await db.insert(simulatorLogs).values({
      id,
      userId: user.id,
      simulatorType: body.simulatorType,
      summaryScore: Math.round(Number(body.summaryScore ?? 0)),
      payloadJson: body.payload ?? {},
    });

    return NextResponse.json({ id, saved: true, requiresAuth: false }, { status: 201 });
  } catch (err) {
    console.error('POST /api/simulators/log error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan hasil simulator.' },
      { status: 500 }
    );
  }
}
