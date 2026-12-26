import { NextResponse } from 'next/server';
import { db } from '@/db';
import { modules, passages, questions } from '@/db/schema';
import { computeQuestionHash } from '@/lib/hash';
import { getCurrentUser } from '@/lib/session';
import type { ImportQuestionPayload } from '@/lib/types';

interface ImportPassageInput {
  id: string;
  title: string;
  content_type?: string;
  content: string;
  image_url?: string | null;
  audio_url?: string | null;
  source_batch?: string;
}

const CHUNK_SIZE = 50;

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Silakan masuk terlebih dahulu.' },
        { status: 401 }
      );
    }
    if (user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya admin yang dapat mengelola bank soal.' },
        { status: 403 }
      );
    }

    const body = (await req.json()) as
      | ImportQuestionPayload[]
      | {
          passages?: ImportPassageInput[];
          questions?: ImportQuestionPayload[];
          source_batch?: string;
        };

    const items: ImportQuestionPayload[] = Array.isArray(body)
      ? body
      : Array.isArray(body?.questions)
        ? body.questions
        : [];
    const passageItems: ImportPassageInput[] = Array.isArray(body)
      ? []
      : Array.isArray(body?.passages)
        ? body.passages
        : [];
    const defaultBatch =
      !Array.isArray(body) && body?.source_batch?.trim()
        ? body.source_batch.trim()
        : `import-${new Date().toISOString().slice(0, 10)}`;

    if (items.length === 0) {
      return NextResponse.json(
        {
          error:
            'Format JSON kosong. Kirim array soal atau objek { questions: [...] }.',
        },
        { status: 400 }
      );
    }

    const validModules = await db.select({ id: modules.id }).from(modules);
    const validModuleSet = new Set(validModules.map((m) => m.id));

    // Deduplicate & chunk-insert passages
    const seenPassages = new Set<string>();
    const passageRows: Array<typeof passages.$inferInsert> = [];
    for (const p of passageItems) {
      if (!p?.id || !p?.title || !p?.content) continue;
      if (seenPassages.has(p.id)) continue;
      seenPassages.add(p.id);
      passageRows.push({
        id: p.id,
        title: p.title,
        contentType: p.content_type ?? 'text',
        content: p.content,
        imageUrl: p.image_url ?? null,
        audioUrl: p.audio_url ?? null,
        sourceBatch: p.source_batch ?? defaultBatch,
      });
    }

    for (let i = 0; i < passageRows.length; i += CHUNK_SIZE) {
      await db
        .insert(passages)
        .values(passageRows.slice(i, i + CHUNK_SIZE))
        .onConflictDoNothing();
    }

    // Validate & deduplicate questions in memory first
    const errors: string[] = [];
    const seenInPayload = new Set<string>();
    const validRows: Array<typeof questions.$inferInsert> = [];
    let inPayloadDuplicates = 0;

    for (let i = 0; i < items.length; i++) {
      const q = items[i];
      if (!q || !q.module || !q.prompt || !q.explanation) {
        errors.push(
          `Baris #${i + 1}: wajib memiliki module, prompt, dan explanation.`
        );
        continue;
      }
      if (!validModuleSet.has(q.module)) {
        errors.push(`Baris #${i + 1}: modul '${q.module}' tidak terdaftar.`);
        continue;
      }

      const contentHash = computeQuestionHash(q.module, q.prompt);
      if (seenInPayload.has(contentHash)) {
        inPayloadDuplicates += 1;
        continue;
      }
      seenInPayload.add(contentHash);

      validRows.push({
        id: q.id?.trim() || `q_${contentHash.slice(0, 12)}`,
        moduleId: q.module,
        passageId: q.passage_id ?? null,
        questionType: q.question_type ?? 'single_choice',
        subtopic: q.subtopic?.trim() || 'Umum',
        difficulty: q.difficulty ?? 'medium',
        prompt: q.prompt.trim(),
        codeSnippet: q.code_snippet ?? null,
        imageUrl: q.image_url ?? null,
        visualSvg: q.visual_svg ?? null,
        audioScript: q.audio_script ?? null,
        audioUrl: q.audio_url ?? null,
        optionsJson: Array.isArray(q.options) ? q.options : [],
        correctKey: q.correct_key ?? null,
        answerMetaJson: q.answer_meta ?? null,
        explanation: q.explanation.trim(),
        tags: Array.isArray(q.tags) ? q.tags : [],
        sourceBatch: q.source_batch?.trim() || defaultBatch,
        contentHash,
        status: q.status === 'draft' ? 'draft' : 'published',
      });
    }

    // Chunked bulk insert (50 rows per SQL statement) for fast Vercel Serverless execution
    let inserted = 0;
    for (let i = 0; i < validRows.length; i += CHUNK_SIZE) {
      const chunk = validRows.slice(i, i + CHUNK_SIZE);
      const res = await db
        .insert(questions)
        .values(chunk)
        .onConflictDoNothing()
        .returning({ id: questions.id });
      inserted += res.length;
    }

    const skippedDuplicates = inPayloadDuplicates + (validRows.length - inserted);

    return NextResponse.json({
      total: items.length,
      inserted,
      skippedDuplicates,
      errors,
    });
  } catch (err) {
    console.error('POST /api/questions/import error:', err);
    return NextResponse.json(
      { error: 'Gagal memproses bulk import JSON.' },
      { status: 500 }
    );
  }
}
