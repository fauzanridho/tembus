'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Grid3x3, Palette, Play, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import type { EnrichedTarget } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';

const STROOP_COLORS = [
  { key: 'MERAH', hex: '#EF4444' },
  { key: 'BIRU', hex: '#3B82F6' },
  { key: 'HIJAU', hex: '#10B981' },
  { key: 'KUNING', hex: '#F59E0B' },
];

export function GbaClient({
  user,
  targets,
  mistakeCount,
}: {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  mistakeCount: number;
}) {
  const [tab, setTab] = useState<'memory' | 'stroop'>('memory');

  // Memory Matrix State
  const [memPhase, setMemPhase] = useState<'idle' | 'showing' | 'input' | 'over'>('idle');
  const [level, setLevel] = useState(1);
  const [sequence, setSequence] = useState<number[]>([]);
  const [userSeq, setUserSeq] = useState<number[]>([]);
  const [litCell, setLitCell] = useState<number | null>(null);
  const [memSaved, setMemSaved] = useState(false);

  const gridSize = level >= 6 ? 4 : 3;
  const totalCells = gridSize * gridSize;

  const playSequence = useCallback((seq: number[]) => {
    setMemPhase('showing');
    seq.forEach((cellIdx, i) => {
      setTimeout(() => setLitCell(cellIdx), i * 650 + 250);
      setTimeout(() => setLitCell(null), i * 650 + 620);
    });
    setTimeout(() => {
      setMemPhase('input');
    }, seq.length * 650 + 350);
  }, []);

  const startMemory = () => {
    setLevel(1);
    setUserSeq([]);
    setMemSaved(false);
    const first = [Math.floor(Math.random() * 9)];
    setSequence(first);
    playSequence(first);
  };

  const handleCellClick = async (idx: number) => {
    if (memPhase !== 'input') return;
    const expected = sequence[userSeq.length];
    if (idx !== expected) {
      setMemPhase('over');
      try {
        await fetch('/api/simulators/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            simulatorType: 'gba_memory',
            summaryScore: Math.max(0, (level - 1) * 15),
            payload: { reachedLevel: level, sequenceLength: sequence.length },
          }),
        });
        setMemSaved(true);
      } catch {
        // ignore
      }
      return;
    }

    const nextUser = [...userSeq, idx];
    setUserSeq(nextUser);
    setLitCell(idx);
    setTimeout(() => setLitCell(null), 180);

    if (nextUser.length === sequence.length) {
      const nextLevel = level + 1;
      const nextTotalCells = nextLevel >= 6 ? 16 : 9;
      const nextSeq =
        nextTotalCells !== totalCells
          ? Array.from({ length: nextLevel + 2 }, () =>
              Math.floor(Math.random() * nextTotalCells)
            )
          : [...sequence, Math.floor(Math.random() * nextTotalCells)];
      setLevel(nextLevel);
      setUserSeq([]);
      setSequence(nextSeq);
      setTimeout(() => playSequence(nextSeq), 500);
    }
  };

  // Stroop State
  const TOTAL_ROUNDS = 16;
  const [stroopPhase, setStroopPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [round, setRound] = useState(0);
  const [wordItem, setWordItem] = useState(STROOP_COLORS[0]);
  const [inkItem, setInkItem] = useState(STROOP_COLORS[1]);
  const [correctCount, setCorrectCount] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [stroopSaved, setStroopSaved] = useState(false);
  const roundStartRef = useRef(0);

  const nextStroopRound = useCallback(() => {
    const w = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    let ink = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
    // Bias toward incongruent trials (75%)
    if (Math.random() < 0.75 && ink.key === w.key) {
      ink = STROOP_COLORS[(STROOP_COLORS.indexOf(w) + 1) % STROOP_COLORS.length];
    }
    setWordItem(w);
    setInkItem(ink);
    roundStartRef.current = performance.now();
  }, []);

  const startStroop = () => {
    setRound(1);
    setCorrectCount(0);
    setReactionTimes([]);
    setStroopSaved(false);
    setStroopPhase('running');
    nextStroopRound();
  };

  const handleStroopAnswer = async (colorKey: string) => {
    if (stroopPhase !== 'running') return;
    const rt = Math.round(performance.now() - roundStartRef.current);
    const nextTimes = [...reactionTimes, rt];
    const nextCorrect = correctCount + (colorKey === inkItem.key ? 1 : 0);
    setReactionTimes(nextTimes);
    setCorrectCount(nextCorrect);

    if (round >= TOTAL_ROUNDS) {
      setStroopPhase('done');
      const acc = Math.round((nextCorrect / TOTAL_ROUNDS) * 100);
      const avgRt = Math.round(
        nextTimes.reduce((s, v) => s + v, 0) / nextTimes.length
      );
      try {
        await fetch('/api/simulators/log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            simulatorType: 'gba_stroop',
            summaryScore: acc,
            payload: {
              rounds: TOTAL_ROUNDS,
              correct: nextCorrect,
              accuracyPct: acc,
              avgReactionMs: avgRt,
            },
          }),
        });
        setStroopSaved(true);
      } catch {
        // ignore
      }
      return;
    }

    setRound((r) => r + 1);
    nextStroopRound();
  };

  useEffect(() => {
    return () => {
      setLitCell(null);
    };
  }, []);

  const avgMs =
    reactionTimes.length > 0
      ? Math.round(reactionTimes.reduce((s, v) => s + v, 0) / reactionTimes.length)
      : 0;

  return (
    <AppShell user={user} targets={targets} mistakeCount={mistakeCount}>
      <div className="max-w-[960px] mx-auto px-5 sm:px-8 py-6">
        <div className="mb-5">
          <Link
            href="/simulators"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#667085] hover:text-[#101828] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Simulator
          </Link>
          <h1 className="text-[20px] font-bold text-[#101828]">
            Tes Kognitif Interaktif (GBA)
          </h1>
          <p className="text-[13px] text-[#667085]">
            Latih memori pola spasial dan kecepatan respons warna seperti pada asesmen korporat modern.
          </p>
        </div>

        <div className="border-b border-[#EAECF0] flex items-center gap-6 mb-6">
          <button
            type="button"
            onClick={() => setTab('memory')}
            className={`pb-3 text-[13px] border-b-2 inline-flex items-center gap-2 ${
              tab === 'memory'
                ? 'border-[#101828] text-[#101828] font-semibold'
                : 'border-transparent text-[#667085] font-medium'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
            Memori Pola
          </button>
          <button
            type="button"
            onClick={() => setTab('stroop')}
            className={`pb-3 text-[13px] border-b-2 inline-flex items-center gap-2 ${
              tab === 'stroop'
                ? 'border-[#101828] text-[#101828] font-semibold'
                : 'border-transparent text-[#667085] font-medium'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            Kecepatan Reaksi Stroop
          </button>
        </div>

        {tab === 'memory' ? (
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-6 flex flex-col items-center">
            <div className="w-full max-w-sm flex items-center justify-between mb-5">
              <div>
                <div className="text-[11px] font-semibold text-[#667085]">LEVEL</div>
                <div className="text-[20px] font-bold text-[#101828] tabular-nums">
                  {level}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-semibold text-[#667085]">STATUS</div>
                <div className="text-[13px] font-semibold text-[#4C3EE8]">
                  {memPhase === 'showing'
                    ? 'Perhatikan urutan...'
                    : memPhase === 'input'
                      ? `Ulangi (${userSeq.length}/${sequence.length})`
                      : memPhase === 'over'
                        ? 'Urutan salah — Selesai'
                        : 'Siap bermain'}
                </div>
              </div>
            </div>

            <div
              className="grid gap-2.5 w-full max-w-[300px]"
              style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: totalCells }, (_, i) => {
                const active = litCell === i;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={memPhase !== 'input'}
                    onClick={() => handleCellClick(i)}
                    className={`aspect-square rounded-xl border transition-all ${
                      active
                        ? 'bg-[#4C3EE8] border-[#4C3EE8] scale-95'
                        : 'bg-[#F9FAFB] border-[#EAECF0] hover:border-[#C7C2FD]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="mt-6 flex flex-col items-center gap-2">
              {memPhase === 'over' && memSaved ? (
                <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Skor level {level} tersimpan
                </div>
              ) : null}
              {memPhase === 'idle' || memPhase === 'over' ? (
                <button
                  type="button"
                  onClick={startMemory}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                >
                  {memPhase === 'over' ? (
                    <RotateCcw className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                  {memPhase === 'over' ? 'Main Lagi' : 'Mulai Memory Matrix'}
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-6 flex flex-col items-center text-center">
            {stroopPhase === 'idle' ? (
              <div className="max-w-md space-y-4 py-4">
                <p className="text-[14px] text-[#344054] leading-relaxed">
                  Pilih tombol sesuai <strong>WARNA TINTA</strong> yang muncul, bukan teks yang tertulis. Terdapat {TOTAL_ROUNDS} ronde cepat untuk mengukur akurasi dan waktu reaksi rata-rata (ms).
                </p>
                <button
                  type="button"
                  onClick={startStroop}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Mulai Stroop Test
                </button>
              </div>
            ) : null}

            {stroopPhase === 'running' ? (
              <div className="w-full max-w-md space-y-6">
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#667085]">
                  <span>Ronde {round} / {TOTAL_ROUNDS}</span>
                  <span>Benar: {correctCount}</span>
                </div>
                <div className="py-10 rounded-2xl bg-[#F9FAFB] border border-[#EAECF0]">
                  <span
                    className="text-[48px] font-extrabold tracking-wide select-none"
                    style={{ color: inkItem.hex }}
                  >
                    {wordItem.key}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {STROOP_COLORS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => handleStroopAnswer(c.key)}
                      className="py-3 rounded-xl border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[13px] font-bold text-[#101828] flex items-center justify-center gap-2 active:scale-95 transition-transform"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.key}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {stroopPhase === 'done' ? (
              <div className="w-full max-w-md space-y-4 py-2">
                {stroopSaved ? (
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Hasil latihan tersimpan
                  </span>
                ) : null}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-4">
                    <div className="text-[11px] text-[#667085]">Akurasi</div>
                    <div className="text-[26px] font-bold text-emerald-600 tabular-nums">
                      {Math.round((correctCount / TOTAL_ROUNDS) * 100)}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-4">
                    <div className="text-[11px] text-[#667085]">Rata-rata Reaksi</div>
                    <div className="text-[26px] font-bold text-[#4C3EE8] tabular-nums">
                      {avgMs} ms
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startStroop}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                >
                  <RotateCcw className="w-4 h-4" />
                  Ulangi Stroop Test
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}
