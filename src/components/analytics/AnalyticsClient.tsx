'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BarChart2,
  Clock,
  FileCheck2,
  Flame,
  Gamepad2,
  RotateCcw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/components/shell/AppShell';
import { ProgressRing } from '@/components/cards/ProgressRing';
import type {
  EnrichedTarget,
  MistakeItem,
  UserStreak,
  WeaknessSubtopic,
} from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import type { PerModuleStats } from '@/lib/types';
import { getPrimaryScoreBadge } from '@/lib/score-conversion';
import {
  EXAM_MODE_LABELS,
  formatShortDate,
  formatTimer,
  SIMULATOR_TYPE_LABELS,
} from '@/lib/format';

interface AnalyticsClientProps {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  mistakeCount: number;
  streak?: UserStreak;
  summary: {
    kpis: {
      totalSessions: number;
      totalAnswered: number;
      avgAccuracyPct: number;
      totalMistakes: number;
    };
    streak: UserStreak;
    moduleStats: Array<{
      id: string;
      name: string;
      shortName: string;
      category: string;
      accuracyPct: number;
      completionPct: number;
      totalAnswers: number;
    }>;
    weaknesses: WeaknessSubtopic[];
    recentAttempts: Array<{
      id: string;
      targetId?: string | null;
      title: string;
      mode: string;
      earnedScore: number;
      maxScore: number;
      accuracyPct: number;
      durationSec: number;
      perModuleJson?: Record<string, PerModuleStats>;
      createdAt: string;
    }>;
    recentSimulatorLogs: Array<{
      id: string;
      simulatorType: string;
      summaryScore: number;
      createdAt: string;
    }>;
    mistakes: MistakeItem[];
  };
}

export function AnalyticsClient({
  user,
  targets,
  mistakeCount,
  streak,
  summary,
}: AnalyticsClientProps) {
  const { kpis, moduleStats, weaknesses, recentAttempts, recentSimulatorLogs, mistakes } =
    summary;
  const activeStreak = streak ?? summary.streak;

  return (
    <AppShell
      user={user}
      targets={targets}
      mistakeCount={mistakeCount}
      streak={activeStreak}
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-6 space-y-6">
        {!user ? (
          <div className="rounded-2xl border border-[#E0DEFF] bg-[#F4F3FF] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[14px] font-bold text-[#101828]">
                Masuk untuk merekam progres belajarmu
              </div>
              <p className="text-[12.5px] text-[#475467] mt-0.5">
                Saat ini kamu melihat mode tamu. Buat akun gratis agar skor, topik lemah, dan soal salah tersimpan pribadi.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/login?next=/analytics"
                className="px-3.5 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12.5px] font-semibold"
              >
                Masuk
              </Link>
              <Link
                href="/register?next=/analytics"
                className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] bg-white text-[#344054] text-[12.5px] font-medium"
              >
                Daftar
              </Link>
            </div>
          </div>
        ) : null}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EAECF0]">
          <div>
            <h1 className="text-[20px] font-bold text-[#101828] tracking-tight">
              Progres Belajar
            </h1>
            <p className="text-[13px] text-[#667085] mt-0.5">
              Pantau perkembangan akurasi, temukan topik yang perlu diperkuat, dan ulangi soal yang keliru.
            </p>
          </div>
          {mistakes.length > 0 ? (
            <Link
              href="/exam/mistakes?mode=mistake_drill&title=Ulang%20Soal%20Salah"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Ulang Soal Salah ({mistakes.length})
            </Link>
          ) : null}
        </header>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-2xl border border-[#EAECF0] bg-white p-4">
            <div className="flex items-center justify-between text-[12px] text-[#667085]">
              <span>Sesi Selesai</span>
              <FileCheck2 className="w-4 h-4 text-[#98A2B3]" />
            </div>
            <div className="text-[26px] font-bold text-[#101828] mt-2 tabular-nums">
              {kpis.totalSessions}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAECF0] bg-white p-4">
            <div className="flex items-center justify-between text-[12px] text-[#667085]">
              <span>Total Soal</span>
              <BarChart2 className="w-4 h-4 text-[#98A2B3]" />
            </div>
            <div className="text-[26px] font-bold text-[#101828] mt-2 tabular-nums">
              {kpis.totalAnswered}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAECF0] bg-white p-4 flex items-center justify-between">
            <div>
              <div className="text-[12px] text-[#667085]">Akurasi Rata-rata</div>
              <div className="text-[26px] font-bold text-[#101828] mt-2 tabular-nums">
                {kpis.totalAnswered > 0 ? `${kpis.avgAccuracyPct}%` : '—'}
              </div>
            </div>
            <ProgressRing
              value={kpis.totalAnswered > 0 ? kpis.avgAccuracyPct : null}
              label=""
              size={46}
              strokeWidth={4.5}
            />
          </div>

          <div className="rounded-2xl border border-[#EAECF0] bg-white p-4">
            <div className="flex items-center justify-between text-[12px] text-[#667085]">
              <span>Perlu Diulang</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-[26px] font-bold text-amber-600 mt-2 tabular-nums">
              {kpis.totalMistakes}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAECF0] bg-white p-4">
            <div className="flex items-center justify-between text-[12px] text-[#667085]">
              <span>Hari Beruntun</span>
              <Flame className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-[26px] font-bold text-[#101828] mt-2 tabular-nums">
              {activeStreak.currentStreak} hari
            </div>
            <div className="text-[11px] text-[#667085] mt-0.5 tabular-nums">
              Rekor {activeStreak.longestStreak} hari • {activeStreak.totalActiveDays} hari aktif
            </div>
          </div>
        </div>

        {/* Chart + Weakness Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-[#EAECF0] bg-white p-5">
            <h2 className="text-[15px] font-bold text-[#101828] mb-4">
              Akurasi per Modul (%)
            </h2>
            {moduleStats.length === 0 ? (
              <div className="h-[240px] flex flex-col items-center justify-center text-center bg-[#F9FAFB] rounded-xl border border-dashed border-[#D0D5DD]">
                <p className="text-[13px] font-medium text-[#475467]">
                  Belum ada data latihan
                </p>
                <Link
                  href="/modules"
                  className="mt-2 text-[12px] font-semibold text-[#4C3EE8] hover:underline"
                >
                  Mulai modul pertamamu →
                </Link>
              </div>
            ) : (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={moduleStats} margin={{ top: 8, right: 12, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAECF0" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: '#667085' }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#667085' }} />
                    <Tooltip />
                    <Bar
                      dataKey="accuracyPct"
                      name="Akurasi (%)"
                      fill="#4C3EE8"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#EAECF0] bg-white p-5">
            <h2 className="text-[15px] font-bold text-[#101828] mb-1">
              Topik yang Perlu Ditingkatkan
            </h2>
            <p className="text-[12px] text-[#667085] mb-4">
              Diurutkan dari akurasi terendah agar belajarmu lebih tepat sasaran.
            </p>
            {weaknesses.length === 0 ? (
              <div className="h-[210px] flex items-center justify-center text-[13px] text-[#667085] bg-[#F9FAFB] rounded-xl border border-dashed border-[#D0D5DD]">
                Selesaikan satu sesi untuk melihat pemetaan topik terlemahmu.
              </div>
            ) : (
              <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                {weaknesses.slice(0, 8).map((w) => (
                  <div
                    key={`${w.moduleId}-${w.subtopic}`}
                    className="space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <div className="min-w-0">
                        <span className="font-semibold text-[#101828] truncate block">
                          {w.subtopic}
                        </span>
                        <span className="text-[11px] text-[#667085] truncate block">
                          {w.moduleName} ({w.correct}/{w.total})
                        </span>
                      </div>
                      <Link
                        href={`/exam/${w.moduleId}?modules=${w.moduleId}&mode=study&title=${encodeURIComponent(w.moduleName)}`}
                        className={`text-[12px] font-bold tabular-nums shrink-0 hover:underline ${
                          w.accuracyPct < 50
                            ? 'text-red-600'
                            : w.accuracyPct < 75
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                        }`}
                      >
                        {w.accuracyPct}%
                      </Link>
                    </div>
                    <div className="h-2 rounded-full bg-[#F2F4F7] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          w.accuracyPct < 50
                            ? 'bg-red-500'
                            : w.accuracyPct < 75
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(4, w.accuracyPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mistake Bank */}
        <section id="mistakes" className="rounded-2xl border border-[#EAECF0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15px] font-bold text-[#101828]">
                Evaluasi Soal Salah
              </h2>
              <p className="text-[12px] text-[#667085]">
                Kumpulan soal yang masih keliru atau belum mencapai skor maksimal.
              </p>
            </div>
            {mistakes.length > 0 ? (
              <Link
                href="/exam/mistakes?mode=mistake_drill&title=Ulang%20Soal%20Salah"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E0DEFF] bg-[#F4F3FF] text-[#4C3EE8] text-[12px] font-semibold hover:bg-[#EAE8FF]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ulang Semua
              </Link>
            ) : null}
          </div>

          {mistakes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB] p-6 text-center text-[13px] text-[#667085]">
              Belum ada soal salah yang tercatat.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#EAECF0] text-[12px] text-[#667085]">
                    <th className="py-2.5 pr-4 font-semibold">Soal</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Modul</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Subtopik</th>
                    <th className="py-2.5 pl-3 font-semibold text-right whitespace-nowrap">
                      Salah
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7]">
                  {mistakes.slice(0, 15).map((m) => (
                    <tr key={m.question.id} className="hover:bg-[#F9FAFB]">
                      <td className="py-3 pr-4 text-[#101828] max-w-md">
                        <p className="line-clamp-2">{m.question.prompt}</p>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F2F4F7] text-[#475467]">
                          {m.moduleName}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[12px] text-[#667085] whitespace-nowrap">
                        {m.question.subtopic || 'Umum'}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          {m.wrongCount}×
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Attempts & Simulator Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-[#EAECF0] bg-white p-5">
            <h2 className="text-[15px] font-bold text-[#101828] mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#667085]" />
              Riwayat Latihan
            </h2>
            {recentAttempts.length === 0 ? (
              <p className="text-[13px] text-[#667085] py-4">
                Belum ada sesi yang diselesaikan.
              </p>
            ) : (
              <div className="divide-y divide-[#F2F4F7]">
                {recentAttempts.slice(0, 8).map((att) => {
                  const scoreBadge = getPrimaryScoreBadge(
                    att.perModuleJson,
                    att.targetId
                  );
                  return (
                    <div
                      key={att.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13px] font-semibold text-[#101828] truncate">
                            {att.title}
                          </span>
                          {scoreBadge ? (
                            <span
                              className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                scoreBadge.passed
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {scoreBadge.label}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-[#667085] mt-0.5">
                          {formatShortDate(att.createdAt)} •{' '}
                          <span className="font-mono">{formatTimer(att.durationSec)}</span> •{' '}
                          {EXAM_MODE_LABELS[att.mode] ?? att.mode}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[14px] font-bold text-[#101828] tabular-nums">
                          {att.accuracyPct}%
                        </div>
                        <div className="text-[11px] text-[#667085] tabular-nums">
                          {att.earnedScore}/{att.maxScore}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#EAECF0] bg-white p-5">
            <h2 className="text-[15px] font-bold text-[#101828] mb-3 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-[#667085]" />
              Riwayat Simulator
            </h2>
            {recentSimulatorLogs.length === 0 ? (
              <p className="text-[13px] text-[#667085] py-4">
                Belum ada riwayat simulator.
              </p>
            ) : (
              <div className="divide-y divide-[#F2F4F7]">
                {recentSimulatorLogs.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-[13px] font-semibold text-[#101828]">
                        {SIMULATOR_TYPE_LABELS[log.simulatorType] ?? log.simulatorType}
                      </div>
                      <div className="text-[11px] text-[#667085]">
                        {formatShortDate(log.createdAt)}
                      </div>
                    </div>
                    <span className="text-[13px] font-bold text-[#4C3EE8] tabular-nums">
                      Skor {log.summaryScore}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
