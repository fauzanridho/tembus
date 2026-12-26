'use client';

import Link from 'next/link';
import { ArrowUpRight, Play } from 'lucide-react';
import { formatRelativeTime } from '@/lib/format';
import { ModuleCoverArtwork } from './ModuleCoverArtwork';

export interface SimulatorCardData {
  id: 'kraepelin' | 'ielts-ws' | 'gba' | 'intray';
  name: string;
  category: string;
  description: string;
  icon: string;
  sessionsCount?: number;
  bestScore?: number | null;
  lastPlayedAt?: string | null;
}

const SIMULATOR_ROUTES: Record<SimulatorCardData['id'], string> = {
  kraepelin: '/simulators/kraepelin',
  'ielts-ws': '/simulators/ielts',
  gba: '/simulators/gba',
  intray: '/simulators/intray',
};

export function SimulatorCard({
  sim,
  viewMode = 'grid',
}: {
  sim: SimulatorCardData;
  viewMode?: 'grid' | 'list';
}) {
  const href = SIMULATOR_ROUTES[sim.id];

  if (viewMode === 'list') {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded-2xl border border-[#EAECF0] bg-white hover:border-[#D0D5DD] hover:shadow-[0_2px_8px_rgba(16,24,40,0.04)] transition-all">
        <div className="relative w-full sm:w-28 h-20 rounded-xl overflow-hidden shrink-0 border border-[#F2F4F7]">
          <ModuleCoverArtwork variantKey={sim.id} category={sim.category} />
          <span className="absolute top-1.5 left-1.5 bg-[#1D2939]/80 text-white text-[10px] font-medium px-1.5 py-0.5 rounded-md">
            Interaktif
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[14px] font-semibold text-[#101828]">{sim.name}</h3>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F4F3FF] text-[#4C3EE8]">
              Simulator
            </span>
          </div>
          <p className="text-[12px] text-[#667085] mt-1 line-clamp-1">{sim.description}</p>
        </div>
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12px] font-medium shrink-0 transition-colors"
        >
          <Play className="w-3 h-3 fill-current" />
          Mulai Latihan
        </Link>
      </div>
    );
  }

  return (
    <div className="group flex flex-col p-3.5 rounded-2xl border border-[#EAECF0] bg-white hover:border-[#D0D5DD] hover:shadow-[0_4px_12px_rgba(16,24,40,0.05)] transition-all">
      <div className="relative h-28 rounded-xl overflow-hidden border border-[#F2F4F7]">
        <ModuleCoverArtwork variantKey={sim.id} category={sim.category} />
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span className="bg-[#1D2939]/80 backdrop-blur-xs text-white text-[11px] font-medium px-2 py-0.5 rounded-md">
            Simulator
          </span>
          {(sim.sessionsCount ?? 0) > 0 ? (
            <span className="bg-white/90 text-[#101828] text-[11px] font-medium px-2 py-0.5 rounded-md">
              {sim.sessionsCount} sesi
            </span>
          ) : null}
        </div>
      </div>

      <h3 className="mt-3 text-[15px] font-semibold text-[#101828] leading-snug line-clamp-2 min-h-[42px]">
        {sim.name}
      </h3>
      <p className="mt-1.5 text-[12px] text-[#667085] line-clamp-2 min-h-[34px]">
        {sim.description}
      </p>

      <div className="mt-3 pt-3 border-t border-[#F2F4F7] flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-[11px] text-[#667085]">
            {sim.bestScore !== null && sim.bestScore !== undefined
              ? `Skor terbaik: ${sim.bestScore}`
              : sim.category}
          </span>
          {sim.lastPlayedAt ? (
            <span className="text-[10px] text-[#98A2B3]">
              {formatRelativeTime(sim.lastPlayedAt)}
            </span>
          ) : null}
        </div>
        <Link
          href={href}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12px] font-medium transition-colors"
        >
          Mulai
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
