import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { passages, questions } from '@/db/schema';
import { getEnrichedTargets, getMistakeCount, type QuestionWithPassage } from '@/lib/queries';
import { BankClient } from '@/components/bank/BankClient';

export const dynamic = 'force-dynamic';

export default async function BankPage({
  searchParams,
}: {
  searchParams: Promise<{ import?: string }>;
}) {
  const [sp, { targets, modules }, mistakeCount, qRows, pRows] =
    await Promise.all([
      searchParams,
      getEnrichedTargets(),
      getMistakeCount(),
      db.select().from(questions).orderBy(desc(questions.createdAt)),
      db.select().from(passages),
    ]);

  const pMap = new Map(pRows.map((p) => [p.id, p]));
  const initialQuestions: QuestionWithPassage[] = qRows.map((q) => {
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

  return (
    <BankClient
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      initialQuestions={initialQuestions}
      openImportInitially={sp.import === '1'}
    />
  );
}
