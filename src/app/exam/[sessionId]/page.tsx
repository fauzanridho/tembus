import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { modules, passages, questions, targetModules } from '@/db/schema';
import { getMistakeItems, type QuestionWithPassage } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';
import { ExamEngineClient } from '@/components/exam/ExamEngineClient';

export const dynamic = 'force-dynamic';

function fisherYatesShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default async function ExamSessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{
    modules?: string;
    mode?: string;
    title?: string;
    mins?: string;
    targetId?: string;
    limit?: string;
    shuffle?: string;
  }>;
}) {
  const [{ sessionId }, sp, user] = await Promise.all([
    params,
    searchParams,
    getCurrentUser(),
  ]);

  const rawMode = sp.mode;
  const mode: 'study' | 'tryout' | 'mistake_drill' =
    sessionId === 'mistakes' || rawMode === 'mistake_drill'
      ? 'mistake_drill'
      : rawMode === 'tryout'
        ? 'tryout'
        : 'study';

  const limit =
    Number(sp.limit) > 0 ? Math.min(500, Math.floor(Number(sp.limit))) : 0;
  const shouldShuffle = sp.shuffle === '1' || sp.shuffle === 'true';

  const moduleRows = await db
    .select({ id: modules.id, name: modules.name, defaultMins: modules.defaultMins })
    .from(modules);
  const moduleNames = Object.fromEntries(moduleRows.map((m) => [m.id, m.name]));

  let sessionQuestions: QuestionWithPassage[] = [];
  let durationMins = Number(sp.mins) > 0 ? Number(sp.mins) : 15;

  if (mode === 'mistake_drill') {
    const mistakes = await getMistakeItems(user?.id ?? null);
    let pool = mistakes.map((m) => m.question);
    if (shouldShuffle) pool = fisherYatesShuffle(pool);
    if (limit > 0 && pool.length > limit) pool = pool.slice(0, limit);
    sessionQuestions = pool;
    durationMins =
      Number(sp.mins) > 0
        ? Number(sp.mins)
        : Math.max(10, Math.ceil(sessionQuestions.length * 1.5));
  } else {
    let moduleIds: string[] = [];
    if (sp.modules) {
      moduleIds = sp.modules
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else {
      const targetRels = await db
        .select({ moduleId: targetModules.moduleId })
        .from(targetModules)
        .where(eq(targetModules.targetId, sessionId))
        .orderBy(targetModules.stageOrder);
      if (targetRels.length > 0) {
        moduleIds = targetRels.map((r) => r.moduleId);
      } else {
        moduleIds = [sessionId];
      }
    }

    const [qRows, pRows] = await Promise.all([
      db
        .select()
        .from(questions)
        .where(
          and(
            inArray(questions.moduleId, moduleIds),
            eq(questions.status, 'published')
          )
        ),
      db.select().from(passages),
    ]);

    const pMap = new Map(pRows.map((p) => [p.id, p]));
    const formatted: QuestionWithPassage[] = qRows.map((q) => {
      const p = q.passageId ? pMap.get(q.passageId) ?? null : null;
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

    // Group by requested module order
    const buckets = new Map<string, QuestionWithPassage[]>();
    for (const id of moduleIds) buckets.set(id, []);
    for (const q of formatted) {
      const bucket = buckets.get(q.moduleId) ?? [];
      bucket.push(q);
      buckets.set(q.moduleId, bucket);
    }

    if (shouldShuffle) {
      for (const [id, list] of buckets.entries()) {
        buckets.set(id, fisherYatesShuffle(list));
      }
    }

    if (limit > 0 && formatted.length > limit) {
      // Round-robin across modules so every selected module is represented proportionally
      const picked: QuestionWithPassage[] = [];
      let round = 0;
      let addedInRound = true;
      while (picked.length < limit && addedInRound) {
        addedInRound = false;
        for (const id of moduleIds) {
          if (picked.length >= limit) break;
          const list = buckets.get(id);
          if (list && round < list.length) {
            picked.push(list[round]);
            addedInRound = true;
          }
        }
        round += 1;
      }
      sessionQuestions = shouldShuffle ? fisherYatesShuffle(picked) : picked;
    } else {
      const ordered = moduleIds.flatMap((id) => buckets.get(id) ?? []);
      sessionQuestions = shouldShuffle ? fisherYatesShuffle(ordered) : ordered;
    }

    if (!sp.mins) {
      durationMins =
        limit > 0
          ? Math.max(5, Math.ceil(sessionQuestions.length * 1.2))
          : Math.max(
              5,
              moduleRows
                .filter((m) => moduleIds.includes(m.id))
                .reduce((acc, m) => acc + m.defaultMins, 0)
            );
    }
  }

  const title =
    sp.title?.trim() ||
    (mode === 'mistake_drill'
      ? 'Ulang Soal Salah'
      : `Latihan ${moduleNames[sessionId] ?? sessionId}`);

  return (
    <ExamEngineClient
      user={user}
      questions={sessionQuestions}
      moduleNames={moduleNames}
      title={title}
      mode={mode}
      durationMins={durationMins}
      targetId={sp.targetId || null}
    />
  );
}
