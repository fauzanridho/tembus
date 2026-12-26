import { NextResponse } from 'next/server';
import { and, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { db } from '@/db';
import { modules, passages, questions } from '@/db/schema';
import { computeQuestionHash, generateId } from '@/lib/hash';
import { getCurrentUser } from '@/lib/session';
import type { ImportQuestionPayload } from '@/lib/types';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const modulesParam = searchParams.get('modules');
    const idsParam = searchParams.get('ids');
    const statusParam = searchParams.get('status') ?? 'published';
    const sourceBatchParam = searchParams.get('sourceBatch');
    const searchParam = searchParams.get('search')?.trim();

    const conditions = [];

    if (modulesParam) {
      const moduleIds = modulesParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (moduleIds.length > 0) {
        conditions.push(inArray(questions.moduleId, moduleIds));
      }
    }

    if (idsParam) {
      const ids = idsParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (ids.length > 0) {
        conditions.push(inArray(questions.id, ids));
      }
    }

    if (statusParam && statusParam !== 'all') {
      conditions.push(eq(questions.status, statusParam));
    }

    if (sourceBatchParam && sourceBatchParam !== 'all') {
      conditions.push(eq(questions.sourceBatch, sourceBatchParam));
    }

    if (searchParam) {
      const pattern = `%${searchParam}%`;
      conditions.push(
        or(ilike(questions.prompt, pattern), ilike(questions.subtopic, pattern))
      );
    }

    const [rows, passageRows] = await Promise.all([
      conditions.length > 0
        ? db
            .select()
            .from(questions)
            .where(and(...conditions))
            .orderBy(desc(questions.createdAt))
        : db.select().from(questions).orderBy(desc(questions.createdAt)),
      db.select().from(passages),
    ]);

    const passageMap = new Map(passageRows.map((p) => [p.id, p]));
    const formatted = rows.map((q) => {
      const p = q.passageId ? passageMap.get(q.passageId) ?? null : null;
      return {
        id: q.id,
        moduleId: q.moduleId,
        passageId: q.passageId,
        questionType: q.questionType,
        subtopic: q.subtopic,
        difficulty: q.difficulty,
        prompt: q.prompt,
        codeSnippet: q.codeSnippet,
        imageUrl: q.imageUrl,
        visualSvg: q.visualSvg,
        audioScript: q.audioScript,
        audioUrl: q.audioUrl,
        optionsJson: q.optionsJson ?? [],
        correctKey: q.correctKey,
        answerMetaJson: q.answerMetaJson ?? null,
        explanation: q.explanation,
        tags: q.tags ?? [],
        sourceBatch: q.sourceBatch,
        status: q.status,
        createdAt: q.createdAt.toISOString(),
        passage: p
          ? {
              id: p.id,
              title: p.title,
              contentType: p.contentType,
              content: p.content,
              imageUrl: p.imageUrl,
              audioUrl: p.audioUrl,
            }
          : null,
      };
    });

    const batches = Array.from(new Set(rows.map((r) => r.sourceBatch))).sort();

    return NextResponse.json({
      questions: formatted,
      total: formatted.length,
      batches,
    });
  } catch (err) {
    console.error('GET /api/questions error:', err);
    return NextResponse.json(
      { error: 'Gagal memuat daftar soal.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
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

    const q = (await req.json()) as ImportQuestionPayload;

    if (!q.module?.trim() || !q.prompt?.trim() || !q.explanation?.trim()) {
      return NextResponse.json(
        { error: 'Field module, prompt, dan explanation wajib diisi.' },
        { status: 400 }
      );
    }

    const validMod = await db
      .select({ id: modules.id })
      .from(modules)
      .where(eq(modules.id, q.module.trim()));
    if (validMod.length === 0) {
      return NextResponse.json(
        { error: `Modul '${q.module}' tidak ditemukan.` },
        { status: 400 }
      );
    }

    const contentHash = computeQuestionHash(q.module.trim(), q.prompt);
    const existing = await db
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.contentHash, contentHash));

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Soal serupa sudah ada di database (duplikat content_hash).' },
        { status: 409 }
      );
    }

    const id = q.id?.trim() || generateId('q');
    await db.insert(questions).values({
      id,
      moduleId: q.module.trim(),
      passageId: q.passage_id || null,
      questionType: q.question_type ?? 'single_choice',
      subtopic: q.subtopic?.trim() || 'Umum',
      difficulty: q.difficulty ?? 'medium',
      prompt: q.prompt.trim(),
      codeSnippet: q.code_snippet || null,
      imageUrl: q.image_url || null,
      visualSvg: q.visual_svg || null,
      audioScript: q.audio_script || null,
      audioUrl: q.audio_url || null,
      optionsJson: q.options ?? [],
      correctKey: q.correct_key || null,
      answerMetaJson: q.answer_meta ?? null,
      explanation: q.explanation.trim(),
      tags: Array.isArray(q.tags) ? q.tags : [],
      sourceBatch: q.source_batch?.trim() || 'manual-entry',
      contentHash,
      status: q.status === 'draft' ? 'draft' : 'published',
    });

    return NextResponse.json({ id, created: true }, { status: 201 });
  } catch (err) {
    console.error('POST /api/questions error:', err);
    return NextResponse.json(
      { error: 'Gagal menambahkan soal.' },
      { status: 500 }
    );
  }
}
