import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { studyNotes } from '@/db/schema';
import { getCurrentUser } from '@/lib/session';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Harus masuk terlebih dahulu.' }, { status: 401 });
    }

    const { id } = await context.params;
    const rows = await db
      .select({ id: studyNotes.id, userId: studyNotes.userId })
      .from(studyNotes)
      .where(eq(studyNotes.id, id));

    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Catatan tidak ditemukan.' }, { status: 404 });
    }
    if (existing.userId !== user.id) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
    }

    const body = (await req.json()) as {
      title?: string;
      content?: string;
      moduleId?: string | null;
    };

    const title = body.title?.trim();
    const content = body.content?.trim();
    if (!title || !content) {
      return NextResponse.json(
        { error: 'Judul dan isi catatan wajib diisi.' },
        { status: 400 }
      );
    }

    const updatedAt = new Date();
    const [updated] = await db
      .update(studyNotes)
      .set({
        title,
        content,
        moduleId: body.moduleId === undefined ? undefined : body.moduleId || null,
        updatedAt,
      })
      .where(eq(studyNotes.id, id))
      .returning();

    return NextResponse.json({
      note: {
        id: updated.id,
        moduleId: updated.moduleId,
        questionId: updated.questionId,
        title: updated.title,
        content: updated.content,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('PATCH /api/notes/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui catatan.' },
      { status: 500 }
    );
  }
}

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
      .select({ id: studyNotes.id, userId: studyNotes.userId })
      .from(studyNotes)
      .where(eq(studyNotes.id, id));

    const existing = rows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Catatan tidak ditemukan.' }, { status: 404 });
    }
    if (existing.userId !== user.id) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
    }

    await db.delete(studyNotes).where(eq(studyNotes.id, id));
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/notes/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus catatan.' },
      { status: 500 }
    );
  }
}
