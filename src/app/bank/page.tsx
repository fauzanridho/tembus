import Link from 'next/link';
import { desc } from 'drizzle-orm';
import { ShieldAlert } from 'lucide-react';
import { db } from '@/db';
import { passages, questions } from '@/db/schema';
import { getShellData, type QuestionWithPassage } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';
import { AppShell } from '@/components/shell/AppShell';
import { BankClient } from '@/components/bank/BankClient';

export const dynamic = 'force-dynamic';

export default async function BankPage({
  searchParams,
}: {
  searchParams: Promise<{ import?: string }>;
}) {
  const user = await getCurrentUser();
  const { targets, modules, mistakeCount, streak } = await getShellData(user);

  if (!user || user.role !== 'admin') {
    return (
      <AppShell
        user={user}
        targets={targets}
        mistakeCount={mistakeCount}
        streak={streak}
      >
        <div className="max-w-[540px] mx-auto px-5 py-24 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#4C3EE8] flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-[20px] font-bold text-[#101828]">
            Halaman Khusus Admin
          </h1>
          <p className="text-[13.5px] text-[#667085] mt-2 leading-relaxed">
            Pengelolaan dan impor bank soal hanya dapat diakses oleh akun dengan peran Admin. Kamu tetap bisa mengerjakan seluruh modul dan menyimpan progres belajar seperti biasa.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/"
              className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium"
            >
              Kembali ke Beranda
            </Link>
            {!user ? (
              <Link
                href="/login?next=/bank"
                className="px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
              >
                Masuk
              </Link>
            ) : null}
          </div>
        </div>
      </AppShell>
    );
  }

  const [sp, qRows, pRows] = await Promise.all([
    searchParams,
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
      user={user}
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      streak={streak}
      initialQuestions={initialQuestions}
      openImportInitially={sp.import === '1'}
    />
  );
}
