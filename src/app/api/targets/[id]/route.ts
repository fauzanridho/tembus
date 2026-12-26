import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { targetProfiles } from '@/db/schema';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const rows = await db
      .select({ id: targetProfiles.id, isCustom: targetProfiles.isCustom })
      .from(targetProfiles)
      .where(eq(targetProfiles.id, id));

    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Target tidak ditemukan.' }, { status: 404 });
    }
    if (!existing.isCustom) {
      return NextResponse.json(
        { error: 'Target preset bawaan tidak dapat dihapus.' },
        { status: 403 }
      );
    }

    await db.delete(targetProfiles).where(eq(targetProfiles.id, id));
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/targets/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus target.' },
      { status: 500 }
    );
  }
}
