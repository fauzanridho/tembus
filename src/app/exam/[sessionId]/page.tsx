import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import {
  attemptAnswers,
  examAttempts,
  modules,
  passages,
  questions,
  targetModules,
} from '@/db/schema';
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

function formatQuestionRow(
  q: typeof questions.$inferSelect,
  pMap: Map<string, typeof passages.$inferSelect>
): QuestionWithPassage {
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
}

function pickRoundRobin(
  pool: QuestionWithPassage[],
  moduleOrder: string[],
  limit: number,
  shuffle: boolean
): QuestionWithPassage[] {
  if (limit <= 0 || pool.length <= limit) {
    return shuffle ? fisherYatesShuffle(pool) : pool;
  }

  const buckets = new Map<string, QuestionWithPassage[]>();
  for (const id of moduleOrder) buckets.set(id, []);
  for (const q of pool) {
    const list = buckets.get(q.moduleId) ?? [];
    list.push(q);
    buckets.set(q.moduleId, list);
  }
  if (shuffle) {
    for (const [id, list] of buckets.entries()) {
      buckets.set(id, fisherYatesShuffle(list));
    }
  }

  const orderedIds = [
    ...moduleOrder,
    ...Array.from(buckets.keys()).filter((k) => !moduleOrder.includes(k)),
  ];

  const picked: QuestionWithPassage[] = [];
  let round = 0;
  let added = true;
  while (picked.length < limit && added) {
    added = false;
    for (const id of orderedIds) {
      if (picked.length >= limit) break;
      const list = buckets.get(id);
      if (list && round < list.length) {
        picked.push(list[round]);
        added = true;
      }
    }
    round += 1;
  }
  return shuffle ? fisherYatesShuffle(picked) : picked;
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

  const isDailyDrill = sessionId === 'daily-drill';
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
  let effectiveTargetId: string | null = sp.targetId || null;

  if (isDailyDrill) {
    const dailyLimit = limit > 0 ? limit : 18;
    durationMins = Number(sp.mins) > 0 ? Number(sp.mins) : 15;
    effectiveTargetId = sp.targetId || user?.activeTargetId || null;

    let focusModuleIds: string[] = [];
    if (sp.modules) {
      focusModuleIds = sp.modules
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (effectiveTargetId) {
      const targetRels = await db
        .select({ moduleId: targetModules.moduleId })
        .from(targetModules)
        .where(eq(targetModules.targetId, effectiveTargetId))
        .orderBy(targetModules.stageOrder);
      focusModuleIds = targetRels.map((r) => r.moduleId);
    }
    if (focusModuleIds.length === 0) {
      focusModuleIds = moduleRows.map((m) => m.id);
    }
    const focusSet = new Set(focusModuleIds);

    const [allQRows, pRows, historyRows] = await Promise.all([
      db.select().from(questions).where(eq(questions.status, 'published')),
      db.select().from(passages),
      user?.id
        ? db
            .select({
              questionId: attemptAnswers.questionId,
              moduleId: attemptAnswers.moduleId,
              subtopic: attemptAnswers.subtopic,
              earnedPoints: attemptAnswers.earnedPoints,
              maxPoints: attemptAnswers.maxPoints,
              isCorrect: attemptAnswers.isCorrect,
              createdAt: attemptAnswers.createdAt,
            })
            .from(attemptAnswers)
            .innerJoin(examAttempts, eq(attemptAnswers.attemptId, examAttempts.id))
            .where(eq(examAttempts.userId, user.id))
            .orderBy(desc(attemptAnswers.createdAt), desc(examAttempts.createdAt))
        : Promise.resolve([]),
    ]);

    const pMap = new Map(pRows.map((p) => [p.id, p]));
    const allPublished = allQRows.map((q) => formatQuestionRow(q, pMap));

    if (!user?.id) {
      const focusPool = allPublished.filter((q) => focusSet.has(q.moduleId));
      const basePool = focusPool.length > 0 ? focusPool : allPublished;
      sessionQuestions = pickRoundRobin(basePool, focusModuleIds, dailyLimit, true);
    } else {
      const latestByQuestion = new Map<string, boolean>();
      const subtopicStats = new Map<string, { earned: number; max: number }>();

      for (const row of historyRows) {
        if (!latestByQuestion.has(row.questionId)) {
          latestByQuestion.set(row.questionId, row.isCorrect);
        }
        const key = `${row.moduleId}::${row.subtopic || 'Umum'}`;
        const prev = subtopicStats.get(key) ?? { earned: 0, max: 0 };
        prev.earned += row.earnedPoints;
        prev.max += row.maxPoints;
        subtopicStats.set(key, prev);
      }

      const weakTargetCount = Math.ceil(dailyLimit / 2);
      const pickedIds = new Set<string>();
      const picked: QuestionWithPassage[] = [];

      const addQuestion = (q: QuestionWithPassage) => {
        if (picked.length >= dailyLimit || pickedIds.has(q.id)) return false;
        pickedIds.add(q.id);
        picked.push(q);
        return true;
      };

      // Priority 1: Active mistakes in focus modules, then outside focus modules
      const mistakeFocus = fisherYatesShuffle(
        allPublished.filter(
          (q) =>
            latestByQuestion.get(q.id) === false && focusSet.has(q.moduleId)
        )
      );
      const mistakeOther = fisherYatesShuffle(
        allPublished.filter(
          (q) =>
            latestByQuestion.get(q.id) === false && !focusSet.has(q.moduleId)
        )
      );

      for (const q of [...mistakeFocus, ...mistakeOther]) {
        if (picked.length >= weakTargetCount) break;
        addQuestion(q);
      }

      // Priority 2: Weak subtopics (< 75% accuracy) sorted weakest first
      if (picked.length < weakTargetCount) {
        const weakSubtopics = Array.from(subtopicStats.entries())
          .map(([key, st]) => ({
            key,
            ratio: st.max > 0 ? st.earned / st.max : 1,
          }))
          .filter((item) => item.ratio < 0.75)
          .sort((a, b) => a.ratio - b.ratio);

        for (const ws of weakSubtopics) {
          if (picked.length >= weakTargetCount) break;
          const candidates = fisherYatesShuffle(
            allPublished.filter(
              (q) =>
                !pickedIds.has(q.id) &&
                focusSet.has(q.moduleId) &&
                `${q.moduleId}::${q.subtopic || 'Umum'}` === ws.key
            )
          );
          for (const q of candidates) {
            if (picked.length >= weakTargetCount) break;
            addQuestion(q);
          }
        }
      }

      // Priority 3: Unseen questions in focus modules (round-robin)
      const remainingNeed = dailyLimit - picked.length;
      if (remainingNeed > 0) {
        const unseenFocus = allPublished.filter(
          (q) =>
            !pickedIds.has(q.id) &&
            !latestByQuestion.has(q.id) &&
            focusSet.has(q.moduleId)
        );
        for (const q of pickRoundRobin(
          unseenFocus,
          focusModuleIds,
          remainingNeed,
          true
        )) {
          addQuestion(q);
        }
      }

      // Fallback 1: Unseen questions outside focus modules
      if (picked.length < dailyLimit) {
        const unseenOther = fisherYatesShuffle(
          allPublished.filter(
            (q) =>
              !pickedIds.has(q.id) &&
              !latestByQuestion.has(q.id) &&
              !focusSet.has(q.moduleId)
          )
        );
        for (const q of unseenOther) {
          if (picked.length >= dailyLimit) break;
          addQuestion(q);
        }
      }

      // Fallback 2: Mastered questions in focus modules, then anywhere
      if (picked.length < dailyLimit) {
        const masteredFocus = fisherYatesShuffle(
          allPublished.filter(
            (q) => !pickedIds.has(q.id) && focusSet.has(q.moduleId)
          )
        );
        const masteredOther = fisherYatesShuffle(
          allPublished.filter(
            (q) => !pickedIds.has(q.id) && !focusSet.has(q.moduleId)
          )
        );
        for (const q of [...masteredFocus, ...masteredOther]) {
          if (picked.length >= dailyLimit) break;
          addQuestion(q);
        }
      }

      sessionQuestions = fisherYatesShuffle(picked);
    }
  } else if (mode === 'mistake_drill') {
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
    const formatted: QuestionWithPassage[] = qRows.map((q) =>
      formatQuestionRow(q, pMap)
    );

    sessionQuestions = pickRoundRobin(
      formatted,
      moduleIds,
      limit,
      shouldShuffle
    );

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
    (isDailyDrill
      ? 'Latihan Harian 15 Menit'
      : mode === 'mistake_drill'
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
      targetId={effectiveTargetId}
    />
  );
}
