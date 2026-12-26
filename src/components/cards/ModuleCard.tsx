'use client';

import Link from 'next/link';
import { BookOpen, FileQuestion, Play, Timer } from 'lucide-react';
import type { EnrichedModule } from '@/lib/queries';
import { formatRelativeTime } from '@/lib/format';
import { ModuleCoverArtwork } from './ModuleCoverArtwork';
import { ProgressRing } from './ProgressRing';

interface ModuleCardProps {
  mod: EnrichedModule;
  viewMode?: 'grid' | 'list';
  targetId?: string;
}

export function ModuleCard({ mod, viewMode = 'grid', targetId }: ModuleCardProps) {
  const queryBase = new URLSearchParams({
    modules: mod.id,
    title: mod.name,
    mins: String(mod.defaultMins),
  });
  if (targetId) queryBase.set('targetId', targetId);

  const studyHref = `/exam/${mod.id}?${queryBase.toString()}&mode=study`;
  const tryoutHref = `/exam/${mod.id}?${queryBase.toString()}&mode=tryout&limit=25&shuffle=1`;
  const hasQuestions = mod.questionCount > 0;

  if (viewMode === 'list') {
    return (
      <div className="group flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded-2xl border border-[#EAECF0] bg-white hover:border-[#D0D5DD] hover:shadow-[0_2px_8px_rgba(16,24,40,0.04)] transition-all">
        <div className="relative w-full sm:w-28 h-20 rounded-xl overflow-hidden shrink-0 border border-[#F2F4F7]">
          <ModuleCoverArtwork variantKey={mod.id} category={mod.category} />
          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 bg-[#1D2939]/80 backdrop-blur-xs text-white text-[10px] font-medium px-1.5 py-0.5 rounded-md">
            {mod.defaultMins} mnt
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[14px] font-semibold text-[#101828] truncate">
              {mod.name}
            </h3>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F2F4F7] text-[#475467]">
              {mod.category}
            </span>
            {mod.scoringMode === 'weighted' ? (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F4F3FF] text-[#4C3EE8] border border-[#E0DEFF]">
                Skala 1–5
              </span>
            ) : null}
          </div>
          <p className="text-[12px] text-[#667085] mt-1 line-clamp-1">
            {mod.description}
          </p>
          <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#667085]">
            <span className="inline-flex items-center gap-1">
              <FileQuestion className="w-3.5 h-3.5" />
              {mod.questionCount} Soal
            </span>
            <span>•</span>
            <span>{formatRelativeTime(mod.lastAttemptAt)}</span>
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <div className="hidden md:flex items-center gap-4 pr-3 border-r border-[#EAECF0]">
            <ProgressRing value={mod.avgAccuracyPct} label="Akurasi" size={26} />
            <ProgressRing value={mod.completionPct} label="Tuntas" size={26} />
          </div>
          <div className="flex items-center gap-2">
            {hasQuestions ? (
              <>
                <Link
                  href={studyHref}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[12px] font-medium transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Belajar
                </Link>
                <Link
                  href={tryoutHref}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12px] font-medium transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Tryout
                </Link>
              </>
            ) : (
              <Link
                href="/bank"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-[#D0D5DD] text-[#667085] hover:text-[#101828] text-[12px] font-medium"
              >
                Tambah Soal
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col p-3.5 rounded-2xl border border-[#EAECF0] bg-white hover:border-[#D0D5DD] hover:shadow-[0_4px_12px_rgba(16,24,40,0.05)] transition-all">
      {/* Editorial Pastel Cover */}
      <div className="relative h-28 rounded-xl overflow-hidden border border-[#F2F4F7]">
        <ModuleCoverArtwork variantKey={mod.id} category={mod.category} />
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 bg-[#1D2939]/80 backdrop-blur-xs text-white text-[11px] font-medium px-2 py-0.5 rounded-md">
            <Timer className="w-3 h-3" />
            {mod.defaultMins} mnt
          </span>
          {!hasQuestions ? (
            <span className="inline-flex items-center bg-white/90 text-[#475467] text-[11px] font-medium px-2 py-0.5 rounded-md">
              Belum Ada Soal
            </span>
          ) : null}
        </div>
      </div>

      {/* Title */}
      <h3 className="mt-3 text-[15px] font-semibold text-[#101828] leading-snug line-clamp-2 min-h-[42px]">
        {mod.name}
      </h3>

      {/* Dual Emerald Progress Rings */}
      <div className="mt-3 grid grid-cols-2 items-center py-2.5 border-y border-[#F2F4F7]">
        <div className="pr-3 border-r border-[#EAECF0]">
          <ProgressRing value={mod.avgAccuracyPct} label="Akurasi" />
        </div>
        <div className="pl-3">
          <ProgressRing value={mod.completionPct} label="Tuntas" />
        </div>
      </div>

      {/* Tag pills */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F2F4F7] text-[#475467] truncate">
            {mod.category}
          </span>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
              mod.scoringMode === 'weighted'
                ? 'bg-[#F4F3FF] text-[#4C3EE8]'
                : 'bg-[#F2F4F7] text-[#475467]'
            }`}
          >
            {mod.scoringMode === 'weighted' ? 'Skala 1–5' : 'Skor Tetap'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hasQuestions ? (
            <>
              <Link
                href={studyHref}
                title="Mulai Mode Belajar"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#EAECF0] bg-white hover:bg-[#F9FAFB] hover:border-[#D0D5DD] text-[#344054] transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </Link>
              <Link
                href={tryoutHref}
                title="Mulai Mode Tryout"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
              </Link>
            </>
          ) : (
            <Link
              href="/bank"
              className="text-[11px] font-medium px-2 py-1 rounded-lg border border-dashed border-[#D0D5DD] text-[#667085] hover:text-[#101828]"
            >
              Tambah Soal
            </Link>
          )}
        </div>
      </div>

      {/* Footer Meta */}
      <div className="mt-3 flex items-center justify-between text-[11px] text-[#667085]">
        <span>{formatRelativeTime(mod.lastAttemptAt)}</span>
        <span className="inline-flex items-center gap-1 font-medium text-[#475467]">
          <FileQuestion className="w-3.5 h-3.5 text-[#667085]" />
          {mod.questionCount} Soal
        </span>
      </div>
    </div>
  );
}
