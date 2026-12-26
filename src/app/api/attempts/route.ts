import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { inArray } from 'drizzle-orm';
import { db } from '@/db';
import { attemptAnswers, examAttempts, questions } from '@/db/schema';
import { generateId } from '@/lib/hash';
import { evaluateExamSession } from '@/lib/scoring';
import { getCurrentUser } from '@/lib/session';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ attempts: [] });
    }

    const rows = await db
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.userId, user.id))
      .orderBy(desc(examAttempts.createdAt))
      .limit(50);

    return NextResponse.json({
      attempts: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error('GET /api/attempts error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat riwayat sesi.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const body = (await req.json()) as {
      targetId?: string | null;
      title?: string;
      mode?: 'study' | 'tryout' | 'mistake_drill';
      moduleIds?: string[];
      questionIds?: string[];
      durationSec?: number;
      answers?: Record<string, string | string[] | null>;
      perQuestionTimeSec?: Record<string, number>;
    };

    const answers = body.answers ?? {};
    const requestedIds = Array.isArray(body.questionIds)
      ? body.questionIds.filter(Boolean)
      : Object.keys(answers);

    if (requestedIds.length === 0) {
      return NextResponse.json(
        { error: 'Tidak ada soal yang dikirim untuk dinilai.' },
        { status: 400 }
      );
    }

    const dbQuestions = await db
      .select()
      .from(questions)
      .where(inArray(questions.id, requestedIds));

    if (dbQuestions.length === 0) {
      return NextResponse.json(
        { error: 'Soal tidak ditemukan.' },
        { status: 404 }
      );
    }

    const evaluation = evaluateExamSession(dbQuestions, answers);

    if (!user) {
      return NextResponse.json(
        {
          attemptId: null,
          saved: false,
          requiresAuth: true,
          ...evaluation,
        },
        { status: 200 }
      );
    }

    const attemptId = generateId('att');
    const moduleIds =
      Array.isArray(body.moduleIds) && body.moduleIds.length > 0
        ? Array.from(new Set(body.moduleIds))
        : Array.from(new Set(dbQuestions.map((q) => q.moduleId)));

    const attemptInsert = db.insert(examAttempts).values({
      id: attemptId,
      userId: user.id,
      targetId: body.targetId || null,
      title: body.title?.trim() || 'Sesi Latihan Tembus',
      mode: body.mode || 'study',
      moduleIdsJson: moduleIds,
      earnedScore: evaluation.earnedScore,
      maxScore: evaluation.maxScore,
      correctCount: evaluation.correctCount,
      totalQuestions: evaluation.totalQuestions,
      accuracyPct: evaluation.accuracyPct,
      durationSec: Math.max(0, Math.round(body.durationSec ?? 0)),
      perModuleJson: evaluation.perModule,
    });

    const answerInserts = evaluation.details.map((d) =>
      db.insert(attemptAnswers).values({
        id: generateId('ans'),
        attemptId,
        questionId: d.questionId,
        moduleId: d.moduleId,
        subtopic: d.subtopic,
        userAnswerJson: answers[d.questionId] ?? null,
        earnedPoints: d.earnedPoints,
        maxPoints: d.maxPoints,
        isCorrect: d.isCorrect,
        timeSpentSec: Math.max(
          0,
          Math.round(body.perQuestionTimeSec?.[d.questionId] ?? 0)
        ),
      })
    );

    await db.batch([attemptInsert, ...answerInserts]);

    return NextResponse.json(
      {
        attemptId,
        saved: true,
        requiresAuth: false,
        ...evaluation,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/attempts error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan hasil ujian.' },
      { status: 500 }
    );
  }
}
