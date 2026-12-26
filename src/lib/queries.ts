import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import {
  attemptAnswers,
  examAttempts,
  modules,
  passages,
  questions,
  simulatorLogs,
  targetModules,
  targetProfiles,
} from '@/db/schema';
import { SIMULATORS } from '@/data/modules';
import type { AnswerMeta, QuestionOption, QuestionType } from './types';

export interface EnrichedModule {
  id: string;
  name: string;
  category: string;
  scoringMode: string;
  defaultMins: number;
  description: string;
  icon: string;
  questionCount: number;
  draftCount: number;
  attemptedUniqueCount: number;
  totalAnswers: number;
  avgAccuracyPct: number | null;
  completionPct: number | null;
  lastAttemptAt: string | null;
}

export interface EnrichedTarget {
  id: string;
  name: string;
  badge: string;
  color: string;
  description: string;
  passingNote: string | null;
  isCustom: boolean;
  moduleIds: string[];
  simulators: string[];
  totalQuestions: number;
  avgAccuracyPct: number | null;
  completionPct: number | null;
  createdAt: string;
}

export interface QuestionWithPassage {
  id: string;
  moduleId: string;
  passageId: string | null;
  questionType: QuestionType | string;
  subtopic: string | null;
  difficulty: string;
  prompt: string;
  codeSnippet: string | null;
  imageUrl: string | null;
  visualSvg: string | null;
  audioScript: string | null;
  audioUrl: string | null;
  optionsJson: QuestionOption[];
  correctKey: string | null;
  answerMetaJson: AnswerMeta | null;
  explanation: string;
  tags: string[];
  sourceBatch: string;
  status: string;
  createdAt: string;
  passage: {
    id: string;
    title: string;
    contentType: string;
    content: string;
    imageUrl: string | null;
    audioUrl: string | null;
  } | null;
}

export interface MistakeItem {
  question: QuestionWithPassage;
  moduleName: string;
  wrongCount: number;
  lastWrongAt: string;
}

export interface WeaknessSubtopic {
  moduleId: string;
  moduleName: string;
  subtopic: string;
  total: number;
  correct: number;
  earned: number;
  max: number;
  accuracyPct: number;
}

export async function getEnrichedModules(): Promise<EnrichedModule[]> {
  const [moduleRows, questionRows, answerRows] = await Promise.all([
    db.select().from(modules),
    db
      .select({
        id: questions.id,
        moduleId: questions.moduleId,
        status: questions.status,
      })
      .from(questions),
    db
      .select({
        questionId: attemptAnswers.questionId,
        moduleId: attemptAnswers.moduleId,
        earnedPoints: attemptAnswers.earnedPoints,
        maxPoints: attemptAnswers.maxPoints,
        createdAt: attemptAnswers.createdAt,
      })
      .from(attemptAnswers),
  ]);

  const pubCount = new Map<string, number>();
  const draftCount = new Map<string, number>();
  const pubQuestionIds = new Set<string>();

  for (const q of questionRows) {
    if (q.status === 'published') {
      pubCount.set(q.moduleId, (pubCount.get(q.moduleId) ?? 0) + 1);
      pubQuestionIds.add(q.id);
    } else {
      draftCount.set(q.moduleId, (draftCount.get(q.moduleId) ?? 0) + 1);
    }
  }

  const earnedMap = new Map<string, number>();
  const maxMap = new Map<string, number>();
  const totalAnsMap = new Map<string, number>();
  const uniqueAttempted = new Map<string, Set<string>>();
  const lastAtMap = new Map<string, Date>();

  for (const a of answerRows) {
    earnedMap.set(a.moduleId, (earnedMap.get(a.moduleId) ?? 0) + a.earnedPoints);
    maxMap.set(a.moduleId, (maxMap.get(a.moduleId) ?? 0) + a.maxPoints);
    totalAnsMap.set(a.moduleId, (totalAnsMap.get(a.moduleId) ?? 0) + 1);

    if (pubQuestionIds.has(a.questionId)) {
      let set = uniqueAttempted.get(a.moduleId);
      if (!set) {
        set = new Set();
        uniqueAttempted.set(a.moduleId, set);
      }
      set.add(a.questionId);
    }

    const prev = lastAtMap.get(a.moduleId);
    if (!prev || a.createdAt > prev) {
      lastAtMap.set(a.moduleId, a.createdAt);
    }
  }

  return moduleRows.map((m) => {
    const qCount = pubCount.get(m.id) ?? 0;
    const dCount = draftCount.get(m.id) ?? 0;
    const earned = earnedMap.get(m.id) ?? 0;
    const max = maxMap.get(m.id) ?? 0;
    const attemptedUnique = uniqueAttempted.get(m.id)?.size ?? 0;
    const totalAnswers = totalAnsMap.get(m.id) ?? 0;

    return {
      id: m.id,
      name: m.name,
      category: m.category,
      scoringMode: m.scoringMode,
      defaultMins: m.defaultMins,
      description: m.description,
      icon: m.icon,
      questionCount: qCount,
      draftCount: dCount,
      attemptedUniqueCount: attemptedUnique,
      totalAnswers,
      avgAccuracyPct: max > 0 ? Math.round((earned / max) * 100) : null,
      completionPct:
        totalAnswers > 0 && qCount > 0
          ? Math.min(100, Math.round((attemptedUnique / qCount) * 100))
          : null,
      lastAttemptAt: lastAtMap.get(m.id)?.toISOString() ?? null,
    };
  });
}

export async function getEnrichedTargets(): Promise<{
  targets: EnrichedTarget[];
  modules: EnrichedModule[];
}> {
  const [targetRows, relationRows, enrichedModules] = await Promise.all([
    db.select().from(targetProfiles).orderBy(targetProfiles.isCustom, targetProfiles.createdAt),
    db.select().from(targetModules).orderBy(targetModules.stageOrder),
    getEnrichedModules(),
  ]);

  const moduleMap = new Map(enrichedModules.map((m) => [m.id, m]));
  const relByTarget = new Map<string, string[]>();

  for (const rel of relationRows) {
    const arr = relByTarget.get(rel.targetId) ?? [];
    arr.push(rel.moduleId);
    relByTarget.set(rel.targetId, arr);
  }

  const targets: EnrichedTarget[] = targetRows.map((t) => {
    const mIds = relByTarget.get(t.id) ?? [];
    let totalQ = 0;
    let totalAttempted = 0;
    let accSum = 0;
    let accCount = 0;

    for (const id of mIds) {
      const m = moduleMap.get(id);
      if (!m) continue;
      totalQ += m.questionCount;
      totalAttempted += m.attemptedUniqueCount;
      if (m.avgAccuracyPct !== null) {
        accSum += m.avgAccuracyPct;
        accCount += 1;
      }
    }

    return {
      id: t.id,
      name: t.name,
      badge: t.badge,
      color: t.color,
      description: t.description,
      passingNote: t.passingNote,
      isCustom: t.isCustom,
      moduleIds: mIds,
      simulators: t.simulatorsJson ?? [],
      totalQuestions: totalQ,
      avgAccuracyPct: accCount > 0 ? Math.round(accSum / accCount) : null,
      completionPct:
        totalAttempted > 0 && totalQ > 0
          ? Math.min(100, Math.round((totalAttempted / totalQ) * 100))
          : null,
      createdAt: t.createdAt.toISOString(),
    };
  });

  return { targets, modules: enrichedModules };
}

export async function getMistakeItems(): Promise<MistakeItem[]> {
  const [wrongAnswers, allQuestions, allPassages, allModules] = await Promise.all([
    db
      .select({
        questionId: attemptAnswers.questionId,
        createdAt: attemptAnswers.createdAt,
      })
      .from(attemptAnswers)
      .where(eq(attemptAnswers.isCorrect, false)),
    db.select().from(questions),
    db.select().from(passages),
    db.select({ id: modules.id, name: modules.name }).from(modules),
  ]);

  if (wrongAnswers.length === 0) return [];

  const counts = new Map<string, { count: number; lastAt: Date }>();
  for (const row of wrongAnswers) {
    const existing = counts.get(row.questionId);
    if (!existing) {
      counts.set(row.questionId, { count: 1, lastAt: row.createdAt });
    } else {
      existing.count += 1;
      if (row.createdAt > existing.lastAt) existing.lastAt = row.createdAt;
    }
  }

  const passageMap = new Map(allPassages.map((p) => [p.id, p]));
  const moduleNameMap = new Map(allModules.map((m) => [m.id, m.name]));
  const questionMap = new Map(allQuestions.map((q) => [q.id, q]));

  const items: MistakeItem[] = [];
  for (const [qId, meta] of counts.entries()) {
    const q = questionMap.get(qId);
    if (!q) continue;
    const p = q.passageId ? passageMap.get(q.passageId) ?? null : null;
    items.push({
      question: {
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
      },
      moduleName: moduleNameMap.get(q.moduleId) ?? q.moduleId,
      wrongCount: meta.count,
      lastWrongAt: meta.lastAt.toISOString(),
    });
  }

  return items.sort(
    (a, b) =>
      b.wrongCount - a.wrongCount ||
      new Date(b.lastWrongAt).getTime() - new Date(a.lastWrongAt).getTime()
  );
}

export async function getMistakeCount(): Promise<number> {
  const rows = await db
    .select({ questionId: attemptAnswers.questionId })
    .from(attemptAnswers)
    .where(eq(attemptAnswers.isCorrect, false));
  return new Set(rows.map((r) => r.questionId)).size;
}

export async function getAnalyticsSummary() {
  const [attempts, answers, enrichedModules, simLogs, mistakes] = await Promise.all([
    db.select().from(examAttempts).orderBy(desc(examAttempts.createdAt)).limit(30),
    db
      .select({
        questionId: attemptAnswers.questionId,
        moduleId: attemptAnswers.moduleId,
        subtopic: attemptAnswers.subtopic,
        earnedPoints: attemptAnswers.earnedPoints,
        maxPoints: attemptAnswers.maxPoints,
        isCorrect: attemptAnswers.isCorrect,
      })
      .from(attemptAnswers),
    getEnrichedModules(),
    db.select().from(simulatorLogs).orderBy(desc(simulatorLogs.createdAt)).limit(20),
    getMistakeItems(),
  ]);

  const moduleNameMap = new Map(enrichedModules.map((m) => [m.id, m.name]));

  let totalEarned = 0;
  let totalMax = 0;
  const subtopicAcc = new Map<string, WeaknessSubtopic>();

  for (const a of answers) {
    totalEarned += a.earnedPoints;
    totalMax += a.maxPoints;
    const topic = a.subtopic || 'Umum';
    const key = `${a.moduleId}::${topic}`;
    const existing = subtopicAcc.get(key) ?? {
      moduleId: a.moduleId,
      moduleName: moduleNameMap.get(a.moduleId) ?? a.moduleId,
      subtopic: topic,
      total: 0,
      correct: 0,
      earned: 0,
      max: 0,
      accuracyPct: 0,
    };
    existing.total += 1;
    if (a.isCorrect) existing.correct += 1;
    existing.earned += a.earnedPoints;
    existing.max += a.maxPoints;
    subtopicAcc.set(key, existing);
  }

  const weaknesses = Array.from(subtopicAcc.values())
    .map((w) => ({
      ...w,
      accuracyPct: w.max > 0 ? Math.round((w.earned / w.max) * 100) : 0,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.total - a.total);

  return {
    kpis: {
      totalSessions: attempts.length,
      totalAnswered: answers.length,
      avgAccuracyPct: totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0,
      totalMistakes: mistakes.length,
    },
    moduleStats: enrichedModules
      .filter((m) => m.totalAnswers > 0)
      .map((m) => ({
        id: m.id,
        name: m.name,
        shortName: m.name.split('(')[0].replace('Teknis IT: ', '').trim().slice(0, 18),
        category: m.category,
        accuracyPct: m.avgAccuracyPct ?? 0,
        completionPct: m.completionPct ?? 0,
        totalAnswers: m.totalAnswers,
      })),
    weaknesses,
    recentAttempts: attempts.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
    recentSimulatorLogs: simLogs.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })),
    mistakes,
  };
}

export async function getSimulatorOverview() {
  const logs = await db
    .select()
    .from(simulatorLogs)
    .orderBy(desc(simulatorLogs.createdAt))
    .limit(100);

  return SIMULATORS.map((sim) => {
    const matching = logs.filter((l) => {
      if (sim.id === 'kraepelin') return l.simulatorType === 'kraepelin';
      if (sim.id === 'ielts-ws')
        return l.simulatorType === 'ielts_writing' || l.simulatorType === 'ielts_speaking';
      if (sim.id === 'gba')
        return l.simulatorType === 'gba_memory' || l.simulatorType === 'gba_stroop';
      return l.simulatorType === 'intray';
    });

    const latest = matching[0] ?? null;
    const bestScore =
      matching.length > 0 ? Math.max(...matching.map((m) => m.summaryScore)) : null;

    return {
      ...sim,
      sessionsCount: matching.length,
      bestScore,
      latestScore: latest?.summaryScore ?? null,
      lastPlayedAt: latest?.createdAt.toISOString() ?? null,
    };
  });
}

export async function getShellData() {
  const [{ targets }, mistakeCount] = await Promise.all([
    getEnrichedTargets(),
    getMistakeCount(),
  ]);
  return { targets, mistakeCount };
}
