import type { AnswerMeta, PerModuleStats, QuestionOption, QuestionType } from './types';

export interface ScorableQuestion {
  id: string;
  moduleId: string;
  subtopic?: string | null;
  questionType: QuestionType | string;
  optionsJson: QuestionOption[];
  correctKey?: string | null;
  answerMetaJson?: AnswerMeta | null;
}

export interface ScoredQuestionResult {
  questionId: string;
  moduleId: string;
  subtopic: string;
  earnedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
}

export function scoreQuestion(
  q: ScorableQuestion,
  userAnswer: string | string[] | null | undefined
): ScoredQuestionResult {
  const subtopic = q.subtopic || 'Umum';
  const base = { questionId: q.id, moduleId: q.moduleId, subtopic };

  if (q.questionType === 'weighted_choice') {
    const maxPoints = Math.max(1, ...q.optionsJson.map((o) => o.score ?? 0));
    const chosen = typeof userAnswer === 'string'
      ? q.optionsJson.find((o) => o.key === userAnswer)
      : undefined;
    const earnedPoints = chosen?.score ?? 0;
    return { ...base, earnedPoints, maxPoints, isCorrect: earnedPoints === maxPoints };
  }

  if (q.questionType === 'multi_select') {
    const expected = new Set(q.answerMetaJson?.acceptedKeys ?? []);
    const given = new Set(Array.isArray(userAnswer) ? userAnswer : []);
    const isExact =
      expected.size > 0 &&
      expected.size === given.size &&
      [...expected].every((k) => given.has(k));
    return { ...base, earnedPoints: isExact ? 5 : 0, maxPoints: 5, isCorrect: isExact };
  }

  if (q.questionType === 'short_answer') {
    const normalized = typeof userAnswer === 'string' ? userAnswer.trim().toLowerCase() : '';
    const accepted = (q.answerMetaJson?.acceptedTexts ?? []).map((t) => t.trim().toLowerCase());
    const isCorrect = normalized.length > 0 && accepted.includes(normalized);
    return { ...base, earnedPoints: isCorrect ? 5 : 0, maxPoints: 5, isCorrect };
  }

  // Default: single_choice
  const isCorrect = typeof userAnswer === 'string' && userAnswer === q.correctKey;
  return { ...base, earnedPoints: isCorrect ? 5 : 0, maxPoints: 5, isCorrect };
}

export function evaluateExamSession(
  questions: ScorableQuestion[],
  answers: Record<string, string | string[] | null>
) {
  let earnedScore = 0;
  let maxScore = 0;
  let correctCount = 0;
  const perModule: Record<string, PerModuleStats> = {};
  const details: ScoredQuestionResult[] = [];

  for (const q of questions) {
    const res = scoreQuestion(q, answers[q.id]);
    details.push(res);
    earnedScore += res.earnedPoints;
    maxScore += res.maxPoints;
    if (res.isCorrect) correctCount += 1;

    if (!perModule[q.moduleId]) {
      perModule[q.moduleId] = { earned: 0, max: 0, correct: 0, total: 0 };
    }
    perModule[q.moduleId].earned += res.earnedPoints;
    perModule[q.moduleId].max += res.maxPoints;
    perModule[q.moduleId].total += 1;
    if (res.isCorrect) perModule[q.moduleId].correct += 1;
  }

  const accuracyPct = maxScore > 0 ? Math.round((earnedScore / maxScore) * 100) : 0;

  return {
    earnedScore,
    maxScore,
    correctCount,
    totalQuestions: questions.length,
    accuracyPct,
    perModule,
    details,
  };
}
