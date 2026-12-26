import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { user as userTable } from '@/db/schema';
import { getCurrentUser } from '@/lib/session';

export async function PATCH(req: Request) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ saved: false }, { status: 401 });
    }

    const body = (await req.json()) as { targetId?: string | null };
    const targetId = body.targetId?.trim() || null;

    await db
      .update(userTable)
      .set({ activeTargetId: targetId, updatedAt: new Date() })
      .where(eq(userTable.id, current.id));

    return NextResponse.json({ saved: true, activeTargetId: targetId });
  } catch (err) {
    console.error('PATCH /api/profile/target error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan pilihan jalur seleksi.' },
      { status: 500 }
    );
  }
}
