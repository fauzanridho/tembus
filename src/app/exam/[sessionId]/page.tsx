import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { modules, passages, questions, targetModules } from '@/db/schema';
import { getMistakeItems, type QuestionWithPassage } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';
import { ExamEngineClient } from '@/components/exam/ExamEngineClient';

export const dynamic = 'force-dynamic';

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

  const moduleRows = await db
    .select({ id: modules.id, name: modules.name, defaultMins: modules.defaultMins })
    .from(modules);
  const moduleNames = Object.fromEntries(moduleRows.map((m) => [m.id, m.name]));

  let sessionQuestions: QuestionWithPassage[] = [];
  let durationMins = Number(sp.mins) > 0 ? Number(sp.mins) : 15;

  if (mode === 'mistake_drill') {
    const mistakes = await getMistakeItems(user?.id ?? null);
    sessionQuestions = mistakes.map((m) => m.question);
    durationMins = Math.max(10, Math.ceil(sessionQuestions.length * 1.5));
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
    const orderMap = new Map(moduleIds.map((id, i) => [id, i]));

    sessionQuestions = qRows
      .sort((a, b) => (orderMap.get(a.moduleId) ?? 99) - (orderMap.get(b.moduleId) ?? 99))
      .map((q) => {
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

    if (!sp.mins) {
      durationMins = Math.max(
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
