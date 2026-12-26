import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { questions } from '@/db/schema';
import { getCurrentUser } from '@/lib/session';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }
    if (user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya admin yang dapat mengelola bank soal.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = (await req.json()) as { status?: string };

    if (body.status !== 'draft' && body.status !== 'published') {
      return NextResponse.json(
        { error: 'Status harus bernilai draft atau published.' },
        { status: 400 }
      );
    }

    const updated = await db
      .update(questions)
      .set({ status: body.status })
      .where(eq(questions.id, id))
      .returning({ id: questions.id, status: questions.status });

    if (updated.length === 0) {
      return NextResponse.json({ error: 'Soal tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (err) {
    console.error('PATCH /api/questions/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui status soal.' },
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
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }
    if (user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya admin yang dapat mengelola bank soal.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const deleted = await db
      .delete(questions)
      .where(eq(questions.id, id))
      .returning({ id: questions.id });

    if (deleted.length === 0) {
      return NextResponse.json({ error: 'Soal tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error('DELETE /api/questions/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus soal.' },
      { status: 500 }
    );
  }
}
