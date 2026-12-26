'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  NotebookPen,
  RotateCcw,
  Save,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import type { QuestionWithPassage } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import { scoreQuestion } from '@/lib/scoring';
import { computeScoreConversions } from '@/lib/score-conversion';
import type { PerModuleStats } from '@/lib/types';
import { formatTimer, QUESTION_TYPE_LABELS } from '@/lib/format';
import { sanitizeSvg } from '@/lib/sanitize-svg';
import { PassagePanel } from './PassagePanel';
import { AudioPlayer } from './AudioPlayer';
import { ProgressRing } from '@/components/cards/ProgressRing';

interface ExamEngineClientProps {
  user: CurrentUser | null;
  questions: QuestionWithPassage[];
  moduleNames: Record<string, string>;
  title: string;
  mode: 'study' | 'tryout' | 'mistake_drill';
  durationMins: number;
  targetId?: string | null;
}

interface SubmittedResult {
  attemptId: string | null;
  saved?: boolean;
  requiresAuth?: boolean;
  earnedScore: number;
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  perModule: Record<string, PerModuleStats>;
}

export function ExamEngineClient({
  user,
  questions,
  moduleNames,
  title,
  mode,
  durationMins,
  targetId,
}: ExamEngineClientProps) {
  const isTryout = mode === 'tryout';
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[] | null>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(Math.max(60, durationMins * 60));
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmittedResult | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSavedMsg, setNoteSavedMsg] = useState<string | null>(null);

  const timePerQRef = useRef<Record<string, number>>({});
  const lastSwitchRef = useRef<number>(Date.now());
  const submittedRef = useRef(false);

  const currentQ = questions[currentIdx];

  const recordTimeForCurrent = useCallback(() => {
    if (!currentQ) return;
    const now = Date.now();
    const diff = Math.round((now - lastSwitchRef.current) / 1000);
    if (diff > 0) {
      timePerQRef.current[currentQ.id] =
        (timePerQRef.current[currentQ.id] ?? 0) + diff;
    }
    lastSwitchRef.current = now;
  }, [currentQ]);

  const handleSubmit = useCallback(async () => {
    if (submittedRef.current || questions.length === 0) return;
    submittedRef.current = true;
    recordTimeForCurrent();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetId: targetId || null,
          title,
          mode,
          moduleIds: Array.from(new Set(questions.map((q) => q.moduleId))),
          questionIds: questions.map((q) => q.id),
          durationSec: elapsedSec,
          answers,
          perQuestionTimeSec: timePerQRef.current,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        submittedRef.current = false;
        setSubmitError(json.error || 'Gagal menyimpan hasil.');
        return;
      }
      setResult(json as SubmittedResult);
    } catch {
      submittedRef.current = false;
      setSubmitError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  }, [questions, recordTimeForCurrent, targetId, title, mode, elapsedSec, answers]);

  // Countdown & elapsed timer
  useEffect(() => {
    if (result || questions.length === 0) return;
    const id = setInterval(() => {
      setElapsedSec((e) => e + 1);
      if (isTryout) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(id);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [result, isTryout, questions.length, handleSubmit]);

  const goToQuestion = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= questions.length) return;
      recordTimeForCurrent();
      setCurrentIdx(idx);
    },
    [questions.length, recordTimeForCurrent]
  );

  // Keyboard shortcuts (A-E, Left/Right arrows)
  useEffect(() => {
    if (result || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        goToQuestion(currentIdx + 1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        goToQuestion(currentIdx - 1);
        return;
      }
      if (
        currentQ.questionType === 'single_choice' ||
        currentQ.questionType === 'weighted_choice'
      ) {
        const key = e.key.toUpperCase();
        const opt = currentQ.optionsJson.find((o) => o.key.toUpperCase() === key);
        if (opt) {
          setAnswers((prev) => ({ ...prev, [currentQ.id]: opt.key }));
          if (!isTryout) {
            setRevealed((prev) => ({ ...prev, [currentQ.id]: true }));
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [result, currentQ, currentIdx, goToQuestion, isTryout]);

  const answeredCount = useMemo(() => {
    return questions.filter((q) => {
      const a = answers[q.id];
      if (Array.isArray(a)) return a.length > 0;
      return typeof a === 'string' && a.trim().length > 0;
    }).length;
  }, [questions, answers]);

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#EAECF0] bg-white p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#F4F3FF] text-[#4C3EE8] flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-[18px] font-bold text-[#101828]">
            Belum ada soal tersedia
          </h1>
          <p className="text-[13px] text-[#667085] mt-2">
            Tambahkan soal ke modul ini terlebih dahulu, atau pilih modul lain untuk mulai berlatih.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2.5">
            <Link
              href="/modules"
              className="px-4 py-2 rounded-lg border border-[#D0D5DD] text-[#344054] text-[13px] font-medium hover:bg-[#F9FAFB]"
            >
              Pilih Modul Lain
            </Link>
            <Link
              href="/bank?import=1"
              className="px-4 py-2 rounded-lg bg-[#4C3EE8] text-white text-[13px] font-semibold hover:bg-[#4032D4]"
            >
              Impor Soal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveQuickNote = async () => {
    if (!currentQ || !noteText.trim()) return;
    setNoteSaving(true);
    setNoteSavedMsg(null);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${moduleNames[currentQ.moduleId] ?? currentQ.moduleId} — ${currentQ.subtopic || 'Catatan Soal'}`,
          content: noteText.trim(),
          moduleId: currentQ.moduleId,
          questionId: currentQ.id,
        }),
      });
      if (res.ok) {
        setNoteText('');
        setNoteSavedMsg('Catatan tersimpan di menu Catatan.');
      } else {
        setNoteSavedMsg('Masuk akun untuk menyimpan catatan.');
      }
    } catch {
      setNoteSavedMsg('Gagal menyimpan catatan.');
    } finally {
      setNoteSaving(false);
    }
  };

  // Scorecard Review Screen
  if (result) {
    const wrongCount = result.totalQuestions - result.correctCount;
    const conversions = computeScoreConversions(result.perModule, targetId);
    return (
      <div className="min-h-screen bg-[#F9FAFB]">
        <header className="bg-white border-b border-[#EAECF0] sticky top-0 z-20">
          <div className="max-w-[1040px] mx-auto px-5 h-14 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#475467] hover:text-[#101828]"
            >
              <ArrowLeft className="w-4 h-4" />
              Beranda
            </Link>
            <span className="text-[13px] font-semibold text-[#101828]">
              Ringkasan Hasil
            </span>
            <Link
              href="/analytics"
              className="text-[13px] font-semibold text-[#4C3EE8] hover:underline"
            >
              Lihat Progres
            </Link>
          </div>
        </header>

        <main className="max-w-[1040px] mx-auto px-5 py-8 space-y-6">
          {/* Summary Card */}
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F4F3FF] text-[#4C3EE8] border border-[#E0DEFF]">
                  {isTryout ? 'Tryout' : mode === 'mistake_drill' ? 'Ulang Soal Salah' : 'Mode Belajar'}
                </span>
                <h1 className="text-[22px] font-bold text-[#101828] mt-2">{title}</h1>
                <p className="text-[13px] text-[#667085] mt-1">
                  Selesai dalam <span className="font-mono font-medium text-[#101828]">{formatTimer(elapsedSec)}</span> •{' '}
                  {result.saved === false
                    ? 'Mode tamu: hasil ini belum disimpan ke akun.'
                    : 'Progres dan hasil evaluasi sudah tersimpan otomatis.'}
                </p>
                {result.saved === false ? (
                  <Link
                    href="/login"
                    className="mt-2 inline-flex items-center text-[12px] font-semibold text-[#4C3EE8] hover:underline"
                  >
                    Masuk untuk menyimpan progres sesi berikutnya →
                  </Link>
                ) : null}
              </div>
              <div className="flex items-center gap-6">
                <ProgressRing
                  value={result.accuracyPct}
                  label="Akurasi"
                  size={52}
                  strokeWidth={5}
                />
                <div className="border-l border-[#EAECF0] pl-6">
                  <div className="text-[11px] font-medium text-[#667085]">Skor</div>
                  <div className="text-[22px] font-bold text-[#101828] tabular-nums">
                    {result.earnedScore}
                    <span className="text-[14px] font-medium text-[#98A2B3]">
                      {' '}/ {result.maxScore}
                    </span>
                  </div>
                </div>
                <div className="border-l border-[#EAECF0] pl-6">
                  <div className="text-[11px] font-medium text-[#667085]">Benar</div>
                  <div className="text-[22px] font-bold text-emerald-600 tabular-nums">
                    {result.correctCount}
                    <span className="text-[14px] font-medium text-[#98A2B3]">
                      {' '}/ {result.totalQuestions}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Score Conversion & Passing Grade */}
            {conversions.length > 0 ? (
              <div className="mt-6 pt-5 border-t border-[#F2F4F7] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h2 className="text-[13px] font-semibold text-[#101828]">
                    Konversi Skor & Indikator Kelulusan
                  </h2>
                  <span className="text-[11px] text-[#667085]">
                    Estimasi otomatis berdasarkan standar seleksi
                  </span>
                </div>
                <div className="space-y-3">
                  {conversions.map((conv) => (
                    <div
                      key={conv.id}
                      className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[13px] font-bold text-[#101828]">
                              {conv.title}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                                conv.passed
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {conv.passed ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <AlertTriangle className="w-3 h-3" />
                              )}
                              {conv.verdictLabel}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-[#667085] mt-0.5">
                            {conv.subtitle}
                          </p>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <div className="text-[11px] font-medium text-[#667085]">
                            {conv.headlineLabel}
                          </div>
                          <div
                            className={`text-[20px] font-bold tabular-nums leading-tight ${
                              conv.passed ? 'text-emerald-700' : 'text-[#101828]'
                            }`}
                          >
                            {conv.headlineValue}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {conv.subtests.map((sub) => (
                          <div
                            key={sub.id}
                            className="rounded-lg border border-[#EAECF0] bg-white px-3 py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[12px] font-semibold text-[#101828] truncate">
                                  {sub.label}
                                </span>
                                <span
                                  className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                                    sub.passed
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-red-50 text-red-700'
                                  }`}
                                >
                                  {sub.passed ? 'Lolos' : 'Belum'}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#667085] truncate mt-0.5">
                                {sub.rawText}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-[13px] font-bold text-[#101828] tabular-nums">
                                {sub.scaledText}
                              </div>
                              <div className="text-[10px] text-[#667085] tabular-nums">
                                {sub.thresholdText}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {conv.footnote ? (
                        <p className="text-[11px] text-[#667085]">
                          {conv.footnote}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Per-Module Breakdown */}
            <div className="mt-6 pt-5 border-t border-[#F2F4F7]">
              <h2 className="text-[13px] font-semibold text-[#101828] mb-3">
                Breakdown per Modul
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {Object.entries(result.perModule).map(([mId, st]) => {
                  const pct = st.max > 0 ? Math.round((st.earned / st.max) * 100) : 0;
                  return (
                    <div
                      key={mId}
                      className="rounded-xl border border-[#EAECF0] bg-[#F9FAFB] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-[#101828] truncate">
                          {moduleNames[mId] ?? mId}
                        </div>
                        <div className="text-[11px] text-[#667085]">
                          {st.correct}/{st.total} tepat • {st.earned}/{st.max} poin
                        </div>
                      </div>
                      <span
                        className={`text-[13px] font-bold tabular-nums ${
                          pct >= 75
                            ? 'text-emerald-600'
                            : pct >= 50
                              ? 'text-amber-600'
                              : 'text-red-600'
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {wrongCount > 0 ? (
                <Link
                  href="/exam/mistakes?mode=mistake_drill&title=Drill%20Bank%20Kesalahan"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ulangi Soal Salah ({wrongCount})
                </Link>
              ) : null}
              <Link
                href="/analytics"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium"
              >
                Lihat Progres Belajar
              </Link>
            </div>
          </div>

          {/* Full Explanation Review */}
          <div className="space-y-4">
            <h2 className="text-[16px] font-bold text-[#101828]">
              Review Pembahasan ({questions.length} Soal)
            </h2>
            {questions.map((q, idx) => {
              const userAns = answers[q.id];
              const scored = scoreQuestion(q, userAns);
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-[#EAECF0] bg-white p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12px] font-bold text-[#101828]">
                        Soal {idx + 1}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F2F4F7] text-[#475467]">
                        {moduleNames[q.moduleId] ?? q.moduleId}
                      </span>
                      {q.subtopic ? (
                        <span className="text-[11px] text-[#667085]">{q.subtopic}</span>
                      ) : null}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${
                        scored.isCorrect
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {scored.isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {scored.earnedPoints}/{scored.maxPoints} poin
                    </span>
                  </div>
                  <p className="text-[14px] text-[#101828] font-medium leading-relaxed">
                    {q.prompt}
                  </p>
                  <div className="text-[12px] text-[#475467] flex flex-wrap gap-4">
                    <span>
                      Jawabanmu:{' '}
                      <strong className="text-[#101828]">
                        {Array.isArray(userAns)
                          ? userAns.join(', ') || '—'
                          : userAns || '—'}
                      </strong>
                    </span>
                    {q.correctKey ? (
                      <span>
                        Jawaban Terbaik:{' '}
                        <strong className="text-emerald-700">{q.correctKey}</strong>
                      </span>
                    ) : null}
                    {q.answerMetaJson?.acceptedKeys?.length ? (
                      <span>
                        Kunci:{' '}
                        <strong className="text-emerald-700">
                          {q.answerMetaJson.acceptedKeys.join(', ')}
                        </strong>
                      </span>
                    ) : null}
                    {q.answerMetaJson?.acceptedTexts?.length ? (
                      <span>
                        Jawaban diterima:{' '}
                        <strong className="text-emerald-700">
                          {q.answerMetaJson.acceptedTexts.join(' / ')}
                        </strong>
                      </span>
                    ) : null}
                  </div>
                  <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-3.5 text-[13px] text-[#344054] leading-relaxed">
                    <span className="font-semibold text-[#101828]">Pembahasan: </span>
                    {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  const userAnswer = answers[currentQ.id];
  const isRevealed = !isTryout && Boolean(revealed[currentQ.id]);
  const liveScore = isRevealed ? scoreQuestion(currentQ, userAnswer) : null;
  const sanitizedSvg = currentQ.visualSvg ? sanitizeSvg(currentQ.visualSvg) : '';
  const hasPassage = Boolean(currentQ.passage);
  const timerUrgent = isTryout && secondsLeft <= 120;

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
      {/* Top Exam Bar */}
      <header className="bg-white border-b border-[#EAECF0] sticky top-0 z-20">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB] shrink-0"
              title="Kembali ke Hub"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[14px] font-bold text-[#101828] truncate">
                  {title}
                </h1>
                <span
                  className={`hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    isTryout
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-[#F4F3FF] text-[#4C3EE8] border-[#E0DEFF]'
                  }`}
                >
                  {isTryout ? 'Tryout' : mode === 'mistake_drill' ? 'Ulang Soal Salah' : 'Mode Belajar'}
                </span>
              </div>
              <div className="text-[11px] text-[#667085]">
                Soal {currentIdx + 1} dari {questions.length} • {answeredCount} terjawab
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-[13px] font-semibold tabular-nums ${
                timerUrgent
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-[#F9FAFB] border-[#EAECF0] text-[#101828]'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {formatTimer(isTryout ? secondsLeft : elapsedSec)}
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="px-3.5 py-1.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Menilai...' : 'Kumpulkan'}
            </button>
          </div>
        </div>
      </header>

      {submitError ? (
        <div className="max-w-[1360px] mx-auto w-full px-4 sm:px-6 pt-3">
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-[12px] font-medium">
            {submitError}
          </div>
        </div>
      ) : null}

      {/* Main Exam Area */}
      <div className="flex-1 max-w-[1360px] mx-auto w-full px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Question Content */}
        <div className="lg:col-span-9 flex flex-col gap-4">
          <div
            className={`grid gap-5 ${
              hasPassage ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {currentQ.passage ? (
              <PassagePanel passage={currentQ.passage} />
            ) : null}

            <div className="rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 flex flex-col">
              {/* Meta Header */}
              <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F4F3FF] text-[#4C3EE8]">
                    {moduleNames[currentQ.moduleId] ?? currentQ.moduleId}
                  </span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F2F4F7] text-[#475467]">
                    {QUESTION_TYPE_LABELS[currentQ.questionType] ?? currentQ.questionType}
                  </span>
                  {currentQ.subtopic ? (
                    <span className="text-[11px] text-[#667085]">{currentQ.subtopic}</span>
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setNoteOpen((v) => !v);
                      setNoteSavedMsg(null);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[12px] font-medium transition-colors ${
                      noteOpen
                        ? 'bg-[#F4F3FF] border-[#C7C2FD] text-[#4C3EE8]'
                        : 'bg-white border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <NotebookPen className="w-3.5 h-3.5" />
                    Catat
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFlagged((prev) => ({
                        ...prev,
                        [currentQ.id]: !prev[currentQ.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[12px] font-medium transition-colors ${
                      flagged[currentQ.id]
                        ? 'bg-amber-50 border-amber-300 text-amber-800'
                        : 'bg-white border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Tandai Ragu
                  </button>
                </div>
              </div>

              {noteOpen ? (
                <div className="mb-4 rounded-xl border border-[#E0DEFF] bg-[#F4F3FF]/50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#101828]">
                      Catatan Cepat untuk Soal Ini
                    </span>
                    <button
                      type="button"
                      onClick={() => setNoteOpen(false)}
                      className="text-[#667085] hover:text-[#101828]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {user ? (
                    <>
                      <textarea
                        rows={2}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Tulis rumus atau poin penting dari soal ini..."
                        className="w-full px-3 py-2 text-[12.5px] rounded-lg border border-[#D0D5DD] bg-white focus:outline-none focus:border-[#4C3EE8]"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#4C3EE8] font-medium">
                          {noteSavedMsg || ''}
                        </span>
                        <button
                          type="button"
                          onClick={handleSaveQuickNote}
                          disabled={noteSaving || !noteText.trim()}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12px] font-semibold disabled:opacity-50"
                        >
                          <Save className="w-3 h-3" />
                          {noteSaving ? 'Menyimpan...' : 'Simpan'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-[12px] text-[#475467]">
                      <Link href="/login" className="font-semibold text-[#4C3EE8] hover:underline">
                        Masuk ke akun
                      </Link>{' '}
                      untuk mencatat dan menyimpan poin penting dari soal ini.
                    </p>
                  )}
                </div>
              ) : null}

              {/* Audio Player */}
              <AudioPlayer
                audioScript={currentQ.audioScript}
                audioUrl={currentQ.audioUrl}
                allowTranscript={!isTryout}
              />

              {/* Visual SVG */}
              {sanitizedSvg ? (
                <div
                  className="mb-4 rounded-xl border border-[#EAECF0] bg-[#F8FAFC] p-3 flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
                  dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
                />
              ) : null}

              {/* Question Image */}
              {currentQ.imageUrl ? (
                <img
                  src={currentQ.imageUrl}
                  alt="Ilustrasi soal"
                  className="mb-4 max-h-64 object-contain rounded-xl border border-[#EAECF0] bg-[#F9FAFB]"
                />
              ) : null}

              {/* Code Snippet */}
              {currentQ.codeSnippet ? (
                <pre className="mb-4 p-4 rounded-xl bg-[#0F172A] text-[#E2E8F0] font-mono text-[12.5px] leading-relaxed overflow-x-auto">
                  <code>{currentQ.codeSnippet}</code>
                </pre>
              ) : null}

              {/* Prompt */}
              <p className="text-[15px] font-medium text-[#101828] leading-relaxed mb-5">
                {currentQ.prompt}
              </p>

              {/* Answer Input by Question Type */}
              {currentQ.questionType === 'short_answer' ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={typeof userAnswer === 'string' ? userAnswer : ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQ.id]: e.target.value,
                      }))
                    }
                    placeholder="Ketik jawaban singkat di sini..."
                    className="w-full px-4 py-3 text-[14px] rounded-xl border border-[#D0D5DD] focus:outline-none focus:border-[#4C3EE8] bg-white"
                  />
                  {!isTryout && !isRevealed ? (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealed((prev) => ({ ...prev, [currentQ.id]: true }))
                      }
                      className="px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                    >
                      Cek Jawaban
                    </button>
                  ) : null}
                </div>
              ) : currentQ.questionType === 'multi_select' ? (
                <div className="space-y-2.5">
                  <p className="text-[12px] text-[#667085] mb-1">
                    Pilih semua opsi yang benar (multi jawaban).
                  </p>
                  {currentQ.optionsJson.map((opt) => {
                    const selectedArr = Array.isArray(userAnswer) ? userAnswer : [];
                    const checked = selectedArr.includes(opt.key);
                    const expectedKeys = currentQ.answerMetaJson?.acceptedKeys ?? [];
                    const isExpected = expectedKeys.includes(opt.key);

                    let borderClass = checked
                      ? 'border-[#4C3EE8] bg-[#F4F3FF]/60'
                      : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD]';
                    if (isRevealed) {
                      if (isExpected) borderClass = 'border-emerald-400 bg-emerald-50';
                      else if (checked) borderClass = 'border-red-300 bg-red-50';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => {
                            const cur = Array.isArray(prev[currentQ.id])
                              ? (prev[currentQ.id] as string[])
                              : [];
                            const next = cur.includes(opt.key)
                              ? cur.filter((k) => k !== opt.key)
                              : [...cur, opt.key];
                            return { ...prev, [currentQ.id]: next };
                          });
                        }}
                        className={`w-full flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${borderClass}`}
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 text-[11px] font-bold ${
                            checked
                              ? 'bg-[#4C3EE8] border-[#4C3EE8] text-white'
                              : 'border-[#D0D5DD] bg-white text-[#475467]'
                          }`}
                        >
                          {checked ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : opt.key}
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="text-[14px] text-[#101828]">{opt.text}</span>
                          {opt.image_url ? (
                            <img
                              src={opt.image_url}
                              alt={`Opsi ${opt.key}`}
                              className="mt-2 max-h-28 rounded-lg border border-[#EAECF0]"
                            />
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                  {!isTryout && !isRevealed ? (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealed((prev) => ({ ...prev, [currentQ.id]: true }))
                      }
                      className="mt-2 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                    >
                      Cek Jawaban
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentQ.optionsJson.map((opt) => {
                    const selected = userAnswer === opt.key;
                    const isWeighted = currentQ.questionType === 'weighted_choice';
                    const isBest = opt.key === currentQ.correctKey;

                    let cardClass = selected
                      ? 'border-[#4C3EE8] bg-[#F4F3FF]/70'
                      : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD]';
                    if (isRevealed) {
                      if (isBest) cardClass = 'border-emerald-400 bg-emerald-50/80';
                      else if (selected) cardClass = isWeighted ? 'border-amber-300 bg-amber-50' : 'border-red-300 bg-red-50';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => ({ ...prev, [currentQ.id]: opt.key }));
                          if (!isTryout) {
                            setRevealed((prev) => ({ ...prev, [currentQ.id]: true }));
                          }
                        }}
                        className={`w-full flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${cardClass}`}
                      >
                        <span
                          className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 text-[12px] font-bold ${
                            selected
                              ? 'bg-[#4C3EE8] border-[#4C3EE8] text-white'
                              : 'border-[#D0D5DD] bg-[#F9FAFB] text-[#344054]'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <div className="flex-1 min-w-0 flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[14px] text-[#101828] leading-snug">
                              {opt.text}
                            </span>
                            {opt.image_url ? (
                              <img
                                src={opt.image_url}
                                alt={`Opsi ${opt.key}`}
                                className="mt-2 max-h-28 rounded-lg border border-[#EAECF0]"
                              />
                            ) : null}
                          </div>
                          {isRevealed && isWeighted ? (
                            <span
                              className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                (opt.score ?? 0) === 5
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-[#EAECF0] text-[#475467]'
                              }`}
                            >
                              Bobot {opt.score ?? 0}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Immediate Study Explanation */}
              {isRevealed && liveScore ? (
                <div
                  className={`mt-5 rounded-xl border p-4 text-[13px] leading-relaxed ${
                    liveScore.isCorrect
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50/70 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5 mb-1">
                    {liveScore.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Jawaban Tepat! ({liveScore.earnedPoints}/{liveScore.maxPoints} poin)
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-amber-600" />
                        {liveScore.earnedPoints}/{liveScore.maxPoints} poin — Periksa Pembahasan
                      </>
                    )}
                  </div>
                  <p>{currentQ.explanation}</p>
                </div>
              ) : null}

              {/* Bottom Prev / Next Controls */}
              <div className="mt-auto pt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => goToQuestion(currentIdx - 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Sebelumnya
                </button>
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => goToQuestion(currentIdx + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                  >
                    Selanjutnya
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold disabled:opacity-60"
                  >
                    Selesai & Lihat Skor
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Question Navigator */}
        <aside className="lg:col-span-3">
          <div className="sticky top-20 rounded-2xl border border-[#EAECF0] bg-white p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-[#101828]">Daftar Soal</h2>
              <span className="text-[11px] font-medium text-[#667085] tabular-nums">
                {answeredCount}/{questions.length}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((q, idx) => {
                const a = answers[q.id];
                const isAnswered = Array.isArray(a)
                  ? a.length > 0
                  : typeof a === 'string' && a.trim().length > 0;
                const isFlagged = Boolean(flagged[q.id]);
                const isCurrent = idx === currentIdx;
                const isStudyRevealed = !isTryout && Boolean(revealed[q.id]);
                const studyOk = isStudyRevealed ? scoreQuestion(q, a).isCorrect : null;

                let cls = 'bg-[#F9FAFB] border-[#EAECF0] text-[#475467]';
                if (isFlagged) cls = 'bg-amber-100 border-amber-300 text-amber-900';
                else if (studyOk === true) cls = 'bg-emerald-100 border-emerald-300 text-emerald-800';
                else if (studyOk === false) cls = 'bg-red-100 border-red-300 text-red-800';
                else if (isAnswered) cls = 'bg-[#F4F3FF] border-[#C7C2FD] text-[#4C3EE8]';

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    className={`h-9 rounded-lg border text-[12px] font-semibold tabular-nums transition-all ${cls} ${
                      isCurrent ? 'ring-2 ring-[#4C3EE8] ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#F2F4F7] space-y-1.5 text-[11px] text-[#667085]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-[#F4F3FF] border border-[#C7C2FD]" />
                Terjawab
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-amber-100 border border-amber-300" />
                Ditandai Ragu-ragu
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-[#F9FAFB] border border-[#EAECF0]" />
                Belum Dijawab
              </div>
            </div>

            <p className="text-[11px] text-[#98A2B3] pt-1">
              Pintasan: tekan tombol <kbd className="px-1 py-0.5 rounded bg-[#F2F4F7] text-[#475467] font-mono">A–E</kbd> untuk memilih opsi atau panah kiri/kanan.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
