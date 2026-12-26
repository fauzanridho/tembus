import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { targetProfiles } from '@/db/schema';
import { getCurrentUser } from '@/lib/session';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Harus masuk terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await context.params;
    const rows = await db
      .select({
        id: targetProfiles.id,
        isCustom: targetProfiles.isCustom,
        userId: targetProfiles.userId,
      })
      .from(targetProfiles)
      .where(eq(targetProfiles.id, id));

    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Paket tidak ditemukan.' }, { status: 404 });
    }
    if (!existing.isCustom) {
      return NextResponse.json(
        { error: 'Jalur seleksi bawaan tidak dapat dihapus.' },
        { status: 403 }
      );
    }
    if (existing.userId !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Tidak memiliki izin menghapus paket ini.' },
        { status: 403 }
      );
    }

    await db.delete(targetProfiles).where(eq(targetProfiles.id, id));
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/targets/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus paket.' },
      { status: 500 }
    );
  }
}
