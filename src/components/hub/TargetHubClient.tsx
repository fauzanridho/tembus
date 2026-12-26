'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Flame,
  LayoutGrid,
  List,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Timer,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { ModuleCard } from '@/components/cards/ModuleCard';
import { SimulatorCard } from '@/components/cards/SimulatorCard';
import type { EnrichedModule, EnrichedTarget, UserStreak } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import { SIMULATORS } from '@/data/modules';
import { getTargetColor } from '@/lib/format';

interface TargetHubClientProps {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  modules: EnrichedModule[];
  mistakeCount: number;
  streak?: UserStreak;
  initialTargetId?: string;
}

export function TargetHubClient({
  user,
  targets,
  modules,
  mistakeCount,
  streak,
  initialTargetId,
}: TargetHubClientProps) {
  const defaultTargetId =
    targets.find((t) => t.id === initialTargetId)?.id ??
    targets.find((t) => t.id === user?.activeTargetId)?.id ??
    targets[0]?.id ??
    '';
  const [activeTargetId, setActiveTargetId] = useState(defaultTargetId);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [onlyWithQuestions, setOnlyWithQuestions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'order' | 'questions' | 'accuracy' | 'name'>('order');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sessionLimit, setSessionLimit] = useState<number>(30);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);

  const activeTarget = useMemo(
    () => targets.find((t) => t.id === activeTargetId) ?? targets[0],
    [targets, activeTargetId]
  );

  const targetModules = useMemo(() => {
    if (!activeTarget) return modules;
    const modMap = new Map(modules.map((m) => [m.id, m]));
    return activeTarget.moduleIds
      .map((id) => modMap.get(id))
      .filter((m): m is EnrichedModule => Boolean(m));
  }, [activeTarget, modules]);

  const targetSimulators = useMemo(() => {
    if (!activeTarget) return [];
    const simSet = new Set(activeTarget.simulators);
    return SIMULATORS.filter((s) => simSet.has(s.id));
  }, [activeTarget]);

  const categoriesInTarget = useMemo(() => {
    return Array.from(new Set(targetModules.map((m) => m.category)));
  }, [targetModules]);

  const filteredModules = useMemo(() => {
    if (activeTab === 'simulators') return [];

    let list = targetModules.filter((m) => {
      if (activeTab !== 'all' && activeTab !== 'modules' && m.category !== activeTab) {
        return false;
      }
      if (onlyWithQuestions && m.questionCount === 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === 'questions') {
      list = [...list].sort((a, b) => b.questionCount - a.questionCount);
    } else if (sortBy === 'accuracy') {
      list = [...list].sort(
        (a, b) => (b.avgAccuracyPct ?? -1) - (a.avgAccuracyPct ?? -1)
      );
    } else if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [targetModules, activeTab, onlyWithQuestions, searchQuery, sortBy]);

  const filteredSimulators = useMemo(() => {
    if (activeTab !== 'all' && activeTab !== 'simulators') return [];
    if (!searchQuery.trim()) return targetSimulators;
    const q = searchQuery.toLowerCase();
    return targetSimulators.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
    );
  }, [targetSimulators, activeTab, searchQuery]);

  const handleSelectTarget = (id: string) => {
    setActiveTargetId(id);
    setActiveTab('all');
    if (user) {
      fetch('/api/profile/target', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId: id }),
      }).catch(() => {});
    }
  };

  const resetFilters = () => {
    setActiveTab('all');
    setOnlyWithQuestions(false);
    setSearchQuery('');
    setSortBy('order');
  };

  const totalCount = filteredModules.length + filteredSimulators.length;
  const totalMins = targetModules.reduce((acc, m) => acc + m.defaultMins, 0);
  const effectiveMins =
    sessionLimit > 0 && activeTarget && sessionLimit < activeTarget.totalQuestions
      ? Math.max(5, Math.ceil(sessionLimit * 1.2))
      : totalMins;
  const sessionExtraParams = `${sessionLimit > 0 ? `&limit=${sessionLimit}` : ''}${
    shuffleQuestions ? '&shuffle=1' : ''
  }`;
  const targetColor = getTargetColor(activeTarget?.color);
  const combinedModulesQuery = activeTarget?.moduleIds.join(',') ?? '';
  const combinedStudyHref = `/exam/${activeTarget?.id ?? 'gabungan'}?modules=${encodeURIComponent(
    combinedModulesQuery
  )}&mode=study&title=${encodeURIComponent(
    `Latihan Gabungan — ${activeTarget?.name ?? 'Tembus'}`
  )}&mins=${effectiveMins}&targetId=${activeTarget?.id ?? ''}${sessionExtraParams}`;
  const fullTryoutHref = `/exam/${activeTarget?.id ?? 'paket'}?modules=${encodeURIComponent(
    combinedModulesQuery
  )}&mode=tryout&title=${encodeURIComponent(
    `Simulasi Full Paket — ${activeTarget?.name ?? 'Tembus'}`
  )}&mins=${effectiveMins}&targetId=${activeTarget?.id ?? ''}${sessionExtraParams}`;

  const tabs = [
    { id: 'all', label: 'Semua' },
    { id: 'modules', label: 'Modul' },
    ...(targetSimulators.length > 0 ? [{ id: 'simulators', label: 'Simulator' }] : []),
    ...categoriesInTarget.map((cat) => ({ id: cat, label: cat })),
  ];

  return (
    <AppShell
      user={user}
      targets={targets}
      mistakeCount={mistakeCount}
      streak={streak}
      activeTargetId={activeTargetId}
      onSelectTarget={handleSelectTarget}
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-6">
        {/* Top Target Header (matching Fikri Studio layout) */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-[14px] shrink-0"
              style={{ backgroundColor: targetColor.hex }}
            >
              {(activeTarget?.name ?? 'T').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-[20px] font-bold text-[#101828] tracking-tight truncate">
                  {activeTarget?.name ?? 'Pilih Jalur Seleksi'}
                </h1>
                {activeTarget ? (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${targetColor.bg} ${targetColor.text} ${targetColor.border}`}
                  >
                    {activeTarget.badge}
                  </span>
                ) : null}
                <Link
                  href="/builder"
                  title="Susun paket latihan baru"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-dashed border-[#D0D5DD] text-[#667085] hover:border-[#4C3EE8] hover:text-[#4C3EE8] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </Link>
              </div>
              {activeTarget?.passingNote ? (
                <p className="text-[12px] text-[#667085] mt-0.5 truncate">
                  {activeTarget.passingNote}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <Link
              href={combinedStudyHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Mode Belajar</span>
            </Link>
            <Link
              href={fullTryoutHref}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Mulai Tryout</span>
            </Link>
          </div>
        </header>

        {/* Quick Daily Drill Banner */}
        <section className="mb-5 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white border border-[#EAECF0] flex items-center justify-center shrink-0">
              {streak?.activeToday ? (
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
              ) : (
                <Flame className="w-4.5 h-4.5 text-amber-500" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[13.5px] font-bold text-[#101828]">
                  Latihan Harian 15 Menit
                </h2>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    streak?.activeToday
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-[#475467] border-[#EAECF0]'
                  }`}
                >
                  {streak?.activeToday ? 'Selesai hari ini' : '18 soal campuran'}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
                  <Flame className="w-3 h-3 text-amber-500" />
                  {streak?.currentStreak ?? 0} hari beruntun
                </span>
              </div>
              <p className="text-[12px] text-[#667085] mt-0.5">
                {user
                  ? 'Racikan otomatis 50% topik terlemah & soal salah + 50% materi baru di jalur pilihanmu.'
                  : 'Paket ringkas 18 soal lintas modul untuk latihan cepat setiap hari.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              href={`/exam/daily-drill?mode=tryout&mins=15&limit=18&targetId=${activeTarget?.id ?? ''}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F2F4F7] text-[#344054] text-[12.5px] font-medium transition-colors"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Timer 15 Menit</span>
            </Link>
            <Link
              href={`/exam/daily-drill?mode=study&mins=15&limit=18&targetId=${activeTarget?.id ?? ''}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12.5px] font-semibold transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Mulai Latihan</span>
            </Link>
          </div>
        </section>

        {/* Horizontal Underline Tabs */}
        <div className="border-b border-[#EAECF0] overflow-x-auto">
          <div className="flex items-center gap-6 min-w-max">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 text-[13px] border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#101828] text-[#101828] font-semibold'
                      : 'border-transparent text-[#667085] hover:text-[#101828] font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Chips + Sort + Grid/List Controls */}
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {activeTarget ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F4F3FF] border border-[#E0DEFF] text-[#4C3EE8] text-[12px] font-medium">
                <span>
                  {activeTarget.totalQuestions} soal • Estimasi {totalMins} menit
                </span>
              </span>
            ) : null}

            {onlyWithQuestions ? (
              <button
                type="button"
                onClick={() => setOnlyWithQuestions(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F3FF] border border-[#E0DEFF] text-[#4C3EE8] text-[12px] font-medium hover:bg-[#EAE8FF]"
              >
                <span>Hanya yang tersedia</span>
                <X className="w-3 h-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOnlyWithQuestions(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-transparent hover:bg-[#F2F4F7] text-[#344054] text-[12px] font-medium"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#667085]" />
                <span>Hanya yang tersedia</span>
              </button>
            )}

            {(activeTab !== 'all' || onlyWithQuestions || searchQuery || sortBy !== 'order') ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[12px] font-medium text-[#4C3EE8] hover:underline px-1.5"
              >
                Atur ulang
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[12px] text-[#344054]">
              <span className="text-[#667085]">Sesi:</span>
              <select
                value={sessionLimit}
                onChange={(e) => setSessionLimit(Number(e.target.value))}
                className="bg-transparent focus:outline-none text-[12px] font-medium cursor-pointer"
                aria-label="Jumlah soal per sesi"
              >
                <option value={15}>15 soal</option>
                <option value={30}>30 soal</option>
                <option value={50}>50 soal</option>
                <option value={100}>100 soal</option>
                <option value={0}>Semua</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShuffleQuestions((v) => !v)}
              className={`inline-flex items-center px-2.5 py-1.5 rounded-lg border text-[12px] font-medium transition-colors ${
                shuffleQuestions
                  ? 'bg-[#F4F3FF] border-[#E0DEFF] text-[#4C3EE8]'
                  : 'bg-white border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB]'
              }`}
            >
              {shuffleQuestions ? 'Acak Aktif' : 'Urut Modul'}
            </button>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[12px] text-[#344054]">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#667085]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-transparent focus:outline-none text-[12px] font-medium cursor-pointer"
                aria-label="Urutkan modul"
              >
                <option value="order">Urutan Paket</option>
                <option value="questions">Soal Terbanyak</option>
                <option value="accuracy">Akurasi Tertinggi</option>
                <option value="name">Nama (A–Z)</option>
              </select>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-lg border border-[#EAECF0] bg-[#F9FAFB]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan Grid"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#101828] shadow-xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="Tampilan List"
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-[#101828] shadow-xs'
                    : 'text-[#667085] hover:text-[#101828]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Count & Inline Search */}
        <div className="flex items-center gap-4 pb-4">
          <span className="text-[13px] font-semibold text-[#101828] whitespace-nowrap">
            {totalCount} materi
          </span>
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari modul atau simulator..."
              className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-transparent border border-transparent focus:border-[#D0D5DD] focus:bg-white rounded-lg focus:outline-none placeholder:text-[#98A2B3]"
            />
          </div>
        </div>

        {/* Cards Grid / List */}
        {totalCount === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB] py-14 px-6 text-center">
            <p className="text-[14px] font-semibold text-[#101828]">
              Materi tidak ditemukan
            </p>
            <p className="text-[12px] text-[#667085] mt-1">
              Coba kata kunci lain atau kembalikan pengaturan filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center px-3.5 py-2 rounded-lg bg-[#4C3EE8] text-white text-[12px] font-medium hover:bg-[#4032D4]"
            >
              Atur Ulang Filter
            </button>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                : 'flex flex-col gap-3'
            }
          >
            {filteredModules.map((mod) => (
              <ModuleCard
                key={mod.id}
                mod={mod}
                viewMode={viewMode}
                targetId={activeTarget?.id}
              />
            ))}
            {filteredSimulators.map((sim) => (
              <SimulatorCard key={sim.id} sim={sim} viewMode={viewMode} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
