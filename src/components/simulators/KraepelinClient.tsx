'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Play, RotateCcw, CheckCircle2 } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/components/shell/AppShell';
import type { EnrichedTarget } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import { formatTimer } from '@/lib/format';

interface ColumnStats {
  col: number;
  answered: number;
  correct: number;
  accuracy: number;
}

const ROWS_PER_COL = 14;

function generateGrid(cols: number): number[][] {
  return Array.from({ length: cols }, () =>
    Array.from({ length: ROWS_PER_COL }, () => Math.floor(Math.random() * 10))
  );
}

export function KraepelinClient({
  user,
  targets,
  mistakeCount,
}: {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  mistakeCount: number;
}) {
  const [colsCount, setColsCount] = useState(10);
  const [secPerCol, setSecPerCol] = useState(15);
  const [phase, setPhase] = useState<'setup' | 'running' | 'done'>('setup');
  const [grid, setGrid] = useState<number[][]>([]);
  const [colIdx, setColIdx] = useState(0);
  const [rowIdx, setRowIdx] = useState(0); // counts from bottom pair (0 -> ROWS_PER_COL - 2)
  const [secLeft, setSecLeft] = useState(15);
  const [history, setHistory] = useState<ColumnStats[]>([]);
  const [currentAnswered, setCurrentAnswered] = useState(0);
  const [currentCorrect, setCurrentCorrect] = useState(0);
  const [savedId, setSavedId] = useState<string | null>(null);

  const curAnsRef = useRef(0);
  const curCorRef = useRef(0);
  const histRef = useRef<ColumnStats[]>([]);
  const colIdxRef = useRef(0);
  const rowIdxRef = useRef(0);
  const gridRef = useRef<number[][]>([]);

  const finishSession = useCallback(async (finalHistory: ColumnStats[]) => {
    setPhase('done');
    const totalAns = finalHistory.reduce((s, c) => s + c.answered, 0);
    const totalCor = finalHistory.reduce((s, c) => s + c.correct, 0);
    const avgSpeed =
      finalHistory.length > 0
        ? Math.round((totalAns / finalHistory.length) * 10) / 10
        : 0;
    const accuracy = totalAns > 0 ? Math.round((totalCor / totalAns) * 100) : 0;

    try {
      const res = await fetch('/api/simulators/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          simulatorType: 'kraepelin',
          summaryScore: accuracy,
          payload: {
            colsCount: finalHistory.length,
            secPerCol,
            totalAnswered: totalAns,
            totalCorrect: totalCor,
            avgPerCol: avgSpeed,
            accuracyPct: accuracy,
            columns: finalHistory,
          },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setSavedId(json.saved ? json.id : null);
      }
    } catch {
      // ignore offline
    }
  }, [secPerCol]);

  const advanceColumn = useCallback(() => {
    const colNumber = colIdxRef.current + 1;
    const ans = curAnsRef.current;
    const cor = curCorRef.current;
    const stat: ColumnStats = {
      col: colNumber,
      answered: ans,
      correct: cor,
      accuracy: ans > 0 ? Math.round((cor / ans) * 100) : 0,
    };
    const nextHist = [...histRef.current, stat];
    histRef.current = nextHist;
    setHistory(nextHist);

    if (colIdxRef.current + 1 >= gridRef.current.length) {
      finishSession(nextHist);
      return;
    }

    colIdxRef.current += 1;
    rowIdxRef.current = 0;
    curAnsRef.current = 0;
    curCorRef.current = 0;
    setColIdx(colIdxRef.current);
    setRowIdx(0);
    setCurrentAnswered(0);
    setCurrentCorrect(0);
    setSecLeft(secPerCol);
  }, [finishSession, secPerCol]);

  const startGame = () => {
    const newGrid = generateGrid(colsCount);
    gridRef.current = newGrid;
    histRef.current = [];
    colIdxRef.current = 0;
    rowIdxRef.current = 0;
    curAnsRef.current = 0;
    curCorRef.current = 0;

    setGrid(newGrid);
    setHistory([]);
    setColIdx(0);
    setRowIdx(0);
    setCurrentAnswered(0);
    setCurrentCorrect(0);
    setSecLeft(secPerCol);
    setSavedId(null);
    setPhase('running');
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => {
      setSecLeft((prev) => {
        if (prev <= 1) {
          advanceColumn();
          return secPerCol;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase, advanceColumn, secPerCol]);

  const submitDigit = useCallback(
    (digit: number) => {
      if (phase !== 'running') return;
      const colData = gridRef.current[colIdxRef.current];
      if (!colData) return;

      const bottomIdx = colData.length - 1 - rowIdxRef.current;
      const topIdx = bottomIdx - 1;
      if (topIdx < 0) {
        advanceColumn();
        return;
      }

      const expected = (colData[bottomIdx] + colData[topIdx]) % 10;
      const isRight = digit === expected;

      curAnsRef.current += 1;
      if (isRight) curCorRef.current += 1;
      setCurrentAnswered(curAnsRef.current);
      setCurrentCorrect(curCorRef.current);

      if (rowIdxRef.current + 1 >= colData.length - 1) {
        advanceColumn();
      } else {
        rowIdxRef.current += 1;
        setRowIdx(rowIdxRef.current);
      }
    },
    [phase, advanceColumn]
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        submitDigit(Number(e.key));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, submitDigit]);

  const summary = useMemo(() => {
    const totalAns = history.reduce((s, c) => s + c.answered, 0);
    const totalCor = history.reduce((s, c) => s + c.correct, 0);
    const maxSpd = history.length ? Math.max(...history.map((c) => c.answered)) : 0;
    const minSpd = history.length ? Math.min(...history.map((c) => c.answered)) : 0;
    return {
      totalAns,
      totalCor,
      avgSpeed:
        history.length > 0 ? (totalAns / history.length).toFixed(1) : '0.0',
      accuracyPct: totalAns > 0 ? Math.round((totalCor / totalAns) * 100) : 0,
      range: maxSpd - minSpd,
    };
  }, [history]);

  const activeCol = grid[colIdx] ?? [];
  const activeBottomIdx = activeCol.length - 1 - rowIdx;
  const activeTopIdx = activeBottomIdx - 1;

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
            Tes Koran Kraepelin
          </h1>
          <p className="text-[13px] text-[#667085]">
            Jumlahkan dua angka berurutan dari bawah ke atas, lalu ketik digit satuannya saja (mis. 7 + 8 = 15 → tekan <span className="font-mono font-semibold text-[#101828]">5</span>).
          </p>
        </div>

        {phase === 'setup' ? (
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-6 max-w-xl space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#344054] mb-1.5">
                  Jumlah Kolom
                </label>
                <select
                  value={colsCount}
                  onChange={(e) => setColsCount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg bg-white"
                >
                  <option value={5}>5 kolom (Pemanasan)</option>
                  <option value={10}>10 kolom (Standar)</option>
                  <option value={20}>20 kolom (Intensif)</option>
                  <option value={30}>30 kolom (Simulasi Penuh)</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#344054] mb-1.5">
                  Durasi per Kolom
                </label>
                <select
                  value={secPerCol}
                  onChange={(e) => setSecPerCol(Number(e.target.value))}
                  className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg bg-white"
                >
                  <option value={10}>10 detik</option>
                  <option value={15}>15 detik</option>
                  <option value={30}>30 detik</option>
                  <option value={60}>60 detik</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-3.5 text-[12px] text-[#475467]">
              Total estimasi durasi: <strong>{formatTimer(colsCount * secPerCol)}</strong>. Gunakan tombol angka <kbd className="px-1 py-0.5 bg-white border rounded font-mono">0–9</kbd> pada keyboard atau Numpad agar maksimal.
            </div>

            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Mulai Tes Kraepelin
            </button>
          </div>
        ) : null}

        {phase === 'running' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 rounded-2xl border border-[#EAECF0] bg-white p-6 flex flex-col items-center">
              <div className="w-full flex items-center justify-between mb-4 pb-3 border-b border-[#F2F4F7]">
                <div>
                  <span className="text-[11px] font-semibold text-[#667085]">
                    KOLOM
                  </span>
                  <div className="text-[16px] font-bold text-[#101828] tabular-nums">
                    {colIdx + 1} / {grid.length}
                  </div>
                </div>
                <div className="text-center">
                  <span className="text-[11px] font-semibold text-[#667085]">
                    TERJAWAB
                  </span>
                  <div className="text-[16px] font-bold text-[#101828] tabular-nums">
                    {currentAnswered}{' '}
                    <span className="text-[12px] font-medium text-emerald-600">
                      ({currentCorrect} benar)
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-semibold text-[#667085]">
                    WAKTU
                  </span>
                  <div
                    className={`font-mono text-[18px] font-bold tabular-nums ${
                      secLeft <= 5 ? 'text-red-600' : 'text-[#4C3EE8]'
                    }`}
                  >
                    {secLeft}s
                  </div>
                </div>
              </div>

              {/* Active Pair Highlight + Column preview */}
              <div className="flex flex-col items-center gap-1 py-2">
                {activeCol.map((num, idx) => {
                  const isPair = idx === activeBottomIdx || idx === activeTopIdx;
                  const isPast = idx > activeBottomIdx;
                  if (idx < activeTopIdx - 2 || idx > activeBottomIdx + 2) return null;
                  return (
                    <div
                      key={idx}
                      className={`w-16 h-12 rounded-xl flex items-center justify-center font-mono text-[26px] font-bold transition-all ${
                        isPair
                          ? 'bg-[#F4F3FF] border-2 border-[#4C3EE8] text-[#101828] scale-105'
                          : isPast
                            ? 'bg-[#F9FAFB] border border-[#EAECF0] text-[#98A2B3] opacity-60'
                            : 'bg-white border border-[#EAECF0] text-[#475467]'
                      }`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
              <p className="text-[12px] text-[#667085] mt-3">
                Jumlahkan 2 angka berbingkai ungu ({activeCol[activeTopIdx]} +{' '}
                {activeCol[activeBottomIdx]}) → ketik digit akhir
              </p>
            </div>

            {/* Touch/Click Keypad */}
            <div className="md:col-span-5 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-5 space-y-3">
              <div className="text-[12px] font-semibold text-[#475467] text-center">
                Keypad / Tekan Keyboard 0–9
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => submitDigit(d)}
                    className="h-14 rounded-xl bg-white border border-[#D0D5DD] hover:border-[#4C3EE8] hover:bg-[#F4F3FF] font-mono text-[20px] font-bold text-[#101828] active:scale-95 transition-all"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => submitDigit(0)}
                  className="col-span-2 h-14 rounded-xl bg-white border border-[#D0D5DD] hover:border-[#4C3EE8] hover:bg-[#F4F3FF] font-mono text-[20px] font-bold text-[#101828] active:scale-95 transition-all"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => advanceColumn()}
                  className="h-14 rounded-xl bg-[#EAECF0] hover:bg-[#D0D5DD] text-[12px] font-semibold text-[#344054]"
                >
                  Lewati
                </button>
              </div>
              <button
                type="button"
                onClick={() => finishSession(histRef.current)}
                className="w-full py-2 rounded-lg text-[12px] font-medium text-[#667085] hover:text-red-600"
              >
                Selesai Lebih Awal
              </button>
            </div>
          </div>
        ) : null}

        {phase === 'done' ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#EAECF0] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#F2F4F7]">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full mb-2">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {savedId ? 'Hasil latihan tersimpan' : 'Sesi selesai'}
                  </div>
                  <h2 className="text-[18px] font-bold text-[#101828]">
                    Kurva Kecepatan vs Ketelitian
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ulangi Tes
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
                <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-3.5">
                  <div className="text-[11px] text-[#667085]">Total Hitungan</div>
                  <div className="text-[20px] font-bold text-[#101828] tabular-nums">
                    {summary.totalAns}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-3.5">
                  <div className="text-[11px] text-[#667085]">Rata-rata / Kolom</div>
                  <div className="text-[20px] font-bold text-[#4C3EE8] tabular-nums">
                    {summary.avgSpeed}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-3.5">
                  <div className="text-[11px] text-[#667085]">Ketelitian (Akurasi)</div>
                  <div className="text-[20px] font-bold text-emerald-600 tabular-nums">
                    {summary.accuracyPct}%
                  </div>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-3.5">
                  <div className="text-[11px] text-[#667085]">Stabilitas (Janker)</div>
                  <div className="text-[20px] font-bold text-[#101828] tabular-nums">
                    {summary.range}
                  </div>
                </div>
              </div>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAECF0" />
                    <XAxis dataKey="col" tick={{ fontSize: 12, fill: '#667085' }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#667085' }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: '#667085' }}
                    />
                    <Tooltip />
                    <Legend />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="answered"
                      name="Kecepatan (Jawaban)"
                      stroke="#4C3EE8"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="accuracy"
                      name="Ketelitian (%)"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
