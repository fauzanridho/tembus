'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Mic, PenTool, Play, RotateCcw, Save } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import type { EnrichedTarget } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import { formatTimer } from '@/lib/format';

const WRITING_PROMPTS = [
  {
    id: 'task2-digital-bank',
    type: 'Task 2 (Min. 250 kata • 40 mnt)',
    mins: 40,
    minWords: 250,
    prompt:
      'Many traditional banks are closing physical branches as digital banking grows. Do the advantages of this trend outweigh the disadvantages? Give reasons and include relevant examples from your own knowledge.',
  },
  {
    id: 'task2-remote-work',
    type: 'Task 2 (Min. 250 kata • 40 mnt)',
    mins: 40,
    minWords: 250,
    prompt:
      'Hybrid and remote working arrangements have become standard in many technology and corporate organizations. Discuss both the positive and negative impacts on team collaboration and employee productivity.',
  },
  {
    id: 'task1-summary',
    type: 'Task 1 (Min. 150 kata • 20 mnt)',
    mins: 20,
    minWords: 150,
    prompt:
      'Summarise the shift in transaction channels between 2022 and 2025: Mobile Banking rose from 38% to 68%, ATM usage fell from 34% to 18%, Internet Banking remained stable at around 12%, and Branch Teller dropped from 16% to 2%.',
  },
];

const SPEAKING_PROMPTS = [
  'Ceritakan situasi saat Anda harus menyelesaikan masalah teknis atau tugas penting dengan tenggat waktu yang sangat ketat.',
  'Describe a time when you disagreed with a teammate’s approach. How did you resolve it professionally?',
  'Mengapa Anda tertarik mengikuti jalur Officer Development Program (ODP) / MT dan apa kontribusi nyata yang dapat Anda berikan dalam 6 bulan pertama?',
  'Describe a technology trend that you believe will transform the financial or public sector in the next five years.',
];

export function IeltsStudioClient({
  user,
  targets,
  mistakeCount,
}: {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  mistakeCount: number;
}) {
  const [tab, setTab] = useState<'writing' | 'speaking'>('writing');

  // Writing state
  const [selectedPromptId, setSelectedPromptId] = useState(WRITING_PROMPTS[0].id);
  const activePrompt =
    WRITING_PROMPTS.find((p) => p.id === selectedPromptId) ?? WRITING_PROMPTS[0];
  const [essay, setEssay] = useState('');
  const [writingSec, setWritingSec] = useState(activePrompt.mins * 60);
  const [writingActive, setWritingActive] = useState(false);
  const [rubric, setRubric] = useState({
    task: false,
    coherence: false,
    lexical: false,
    grammar: false,
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Speaking / HireVue state
  const [spkIdx, setSpkIdx] = useState(0);
  const [spkPhase, setSpkPhase] = useState<'idle' | 'prep' | 'speak' | 'done'>('idle');
  const [spkSec, setSpkSec] = useState(30);

  const wordCount = useMemo(() => {
    const trimmed = essay.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [essay]);

  useEffect(() => {
    if (!writingActive) return;
    const id = setInterval(() => {
      setWritingSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [writingActive]);

  useEffect(() => {
    if (spkPhase !== 'prep' && spkPhase !== 'speak') return;
    const id = setInterval(() => {
      setSpkSec((prev) => {
        if (prev <= 1) {
          if (spkPhase === 'prep') {
            setSpkPhase('speak');
            return 120;
          }
          setSpkPhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [spkPhase]);

  const handleSaveEssay = async () => {
    if (!essay.trim()) return;
    const rubricScore = Object.values(rubric).filter(Boolean).length * 15;
    const wordScore = Math.min(40, Math.round((wordCount / activePrompt.minWords) * 40));
    try {
      const res = await fetch('/api/simulators/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          simulatorType: 'ielts_writing',
          summaryScore: rubricScore + wordScore,
          payload: {
            promptId: activePrompt.id,
            wordCount,
            minWords: activePrompt.minWords,
            rubric,
            essay,
          },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setSavedMsg(
          json.saved
            ? 'Esai dan catatan rubrik sudah tersimpan.'
            : 'Masuk ke akun untuk menyimpan esai ke riwayatmu.'
        );
      }
    } catch {
      setSavedMsg('Gagal menyimpan esai.');
    }
  };

  return (
    <AppShell user={user} targets={targets} mistakeCount={mistakeCount}>
      <div className="max-w-[1040px] mx-auto px-5 sm:px-8 py-6">
        <div className="mb-5">
          <Link
            href="/simulators"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#667085] hover:text-[#101828] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Simulator
          </Link>
          <h1 className="text-[20px] font-bold text-[#101828]">
            Studio Writing & Wawancara
          </h1>
        </div>

        <div className="border-b border-[#EAECF0] flex items-center gap-6 mb-6">
          <button
            type="button"
            onClick={() => setTab('writing')}
            className={`pb-3 text-[13px] border-b-2 inline-flex items-center gap-2 ${
              tab === 'writing'
                ? 'border-[#101828] text-[#101828] font-semibold'
                : 'border-transparent text-[#667085] font-medium'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            Menulis Esai
          </button>
          <button
            type="button"
            onClick={() => setTab('speaking')}
            className={`pb-3 text-[13px] border-b-2 inline-flex items-center gap-2 ${
              tab === 'speaking'
                ? 'border-[#101828] text-[#101828] font-semibold'
                : 'border-transparent text-[#667085] font-medium'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            Wawancara & Speaking
          </button>
        </div>

        {tab === 'writing' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-4 space-y-2.5">
                <select
                  value={selectedPromptId}
                  onChange={(e) => {
                    const next =
                      WRITING_PROMPTS.find((p) => p.id === e.target.value) ??
                      WRITING_PROMPTS[0];
                    setSelectedPromptId(next.id);
                    setWritingSec(next.mins * 60);
                    setWritingActive(false);
                    setSavedMsg(null);
                  }}
                  className="px-3 py-1.5 text-[12px] font-semibold rounded-lg border border-[#D0D5DD] bg-white"
                >
                  {WRITING_PROMPTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.type}
                    </option>
                  ))}
                </select>
                <p className="text-[14px] text-[#101828] leading-relaxed">
                  {activePrompt.prompt}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAECF0] bg-white p-4">
                <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-[#F2F4F7]">
                  <span
                    className={`text-[12px] font-semibold tabular-nums ${
                      wordCount >= activePrompt.minWords
                        ? 'text-emerald-600'
                        : 'text-[#475467]'
                    }`}
                  >
                    {wordCount} / {activePrompt.minWords} kata
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] font-semibold text-[#101828] tabular-nums">
                      {formatTimer(writingSec)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setWritingActive((v) => !v)}
                      className="px-2.5 py-1 rounded-md border border-[#D0D5DD] text-[12px] font-medium hover:bg-[#F9FAFB]"
                    >
                      {writingActive ? 'Jeda' : 'Mulai Timer'}
                    </button>
                  </div>
                </div>
                <textarea
                  value={essay}
                  onChange={(e) => setEssay(e.target.value)}
                  rows={14}
                  placeholder="Tulis jawaban esai Bahasa Inggris di sini..."
                  className="w-full text-[14px] leading-relaxed text-[#101828] focus:outline-none resize-y"
                />
              </div>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-[#EAECF0] bg-white p-4 space-y-3">
                <h2 className="text-[14px] font-bold text-[#101828]">
                  Self-Check Rubrik IELTS
                </h2>
                {[
                  ['task', 'Task Achievement — menjawab semua bagian prompt'],
                  ['coherence', 'Coherence & Cohesion — paragraf & transisi logis'],
                  ['lexical', 'Lexical Resource — kosakata akademik variatif'],
                  ['grammar', 'Grammar Accuracy — kalimat kompleks akurat'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-start gap-2.5 text-[12px] text-[#344054] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={rubric[key as keyof typeof rubric]}
                      onChange={(e) =>
                        setRubric((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="mt-0.5 rounded accent-[#4C3EE8]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
                {savedMsg ? (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12px] text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {savedMsg}
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={handleSaveEssay}
                  disabled={!essay.trim()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Esai
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl border border-[#EAECF0] bg-white p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-[#F4F3FF] text-[#4C3EE8]">
                  Pertanyaan {spkIdx + 1} / {SPEAKING_PROMPTS.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSpkIdx((i) => (i + 1) % SPEAKING_PROMPTS.length);
                    setSpkPhase('idle');
                    setSpkSec(30);
                  }}
                  className="text-[12px] font-medium text-[#4C3EE8] hover:underline"
                >
                  Ganti Pertanyaan
                </button>
              </div>
              <p className="text-[17px] font-semibold text-[#101828] leading-snug">
                {SPEAKING_PROMPTS[spkIdx]}
              </p>

              <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-6 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085]">
                  {spkPhase === 'prep'
                    ? 'Fase Persiapan (30 Detik)'
                    : spkPhase === 'speak'
                      ? 'Waktu Berbicara (2 Menit)'
                      : spkPhase === 'done'
                        ? 'Waktu Selesai'
                        : 'Siap Dimulai'}
                </div>
                <div
                  className={`font-mono text-[44px] font-bold tabular-nums mt-1 ${
                    spkPhase === 'speak' ? 'text-emerald-600' : 'text-[#4C3EE8]'
                  }`}
                >
                  {formatTimer(spkSec)}
                </div>
                <div className="mt-4 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSpkSec(30);
                      setSpkPhase('prep');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Mulai 30s Prep → 2m Jawab
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpkPhase('idle');
                      setSpkSec(30);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#D0D5DD] text-[13px] font-medium text-[#344054]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-5 space-y-3">
              <h2 className="text-[14px] font-bold text-[#101828]">
                Panduan Struktur STAR
              </h2>
              {[
                ['S', 'Situation', 'Jelaskan konteks singkat dan tantangan utama (15–20 dtk).'],
                ['T', 'Task', 'Peran dan target spesifik yang menjadi tanggung jawabmu (15 dtk).'],
                ['A', 'Action', 'Langkah konkret yang kamu ambil secara terukur (60 dtk).'],
                ['R', 'Result', 'Hasil terukur (angka/persentase) & pembelajaran (25 dtk).'],
              ].map(([letter, heading, desc]) => (
                <div
                  key={letter}
                  className="flex items-start gap-3 rounded-xl bg-white border border-[#EAECF0] p-3"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#F4F3FF] text-[#4C3EE8] font-bold text-[13px] flex items-center justify-center shrink-0">
                    {letter}
                  </span>
                  <div>
                    <div className="text-[13px] font-semibold text-[#101828]">{heading}</div>
                    <div className="text-[12px] text-[#667085]">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
