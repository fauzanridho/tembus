import { NextResponse } from 'next/server';
import { db } from '@/db';
import { studyNotes } from '@/db/schema';
import { generateId } from '@/lib/hash';
import { getStudyNotes } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Silakan masuk untuk melihat catatan belajarmu.' },
        { status: 401 }
      );
    }
    const notes = await getStudyNotes(user.id);
    return NextResponse.json({ notes });
  } catch (err) {
    console.error('GET /api/notes error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat catatan belajar.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Silakan masuk untuk menyimpan catatan belajar.' },
        { status: 401 }
      );
    }

    const body = (await req.json()) as {
      title?: string;
      content?: string;
      moduleId?: string | null;
      questionId?: string | null;
    };

    const title = body.title?.trim();
    const content = body.content?.trim();

    if (!title || !content) {
      return NextResponse.json(
        { error: 'Judul dan isi catatan wajib diisi.' },
        { status: 400 }
      );
    }

    const id = generateId('note');
    const now = new Date();
    await db.insert(studyNotes).values({
      id,
      userId: user.id,
      moduleId: body.moduleId || null,
      questionId: body.questionId || null,
      title,
      content,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      {
        note: {
          id,
          moduleId: body.moduleId || null,
          questionId: body.questionId || null,
          title,
          content,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/notes error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan catatan belajar.' },
      { status: 500 }
    );
  }
}
