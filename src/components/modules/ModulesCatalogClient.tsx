'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpDown, LayoutGrid, List, Plus, Search, Upload } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { ModuleCard } from '@/components/cards/ModuleCard';
import type { EnrichedModule, EnrichedTarget } from '@/lib/queries';

interface ModulesCatalogClientProps {
  targets: EnrichedTarget[];
  modules: EnrichedModule[];
  mistakeCount: number;
}

const CATEGORIES = [
  'Semua',
  'CPNS',
  'Kognitif & CPNS',
  'Corporate & BUMN',
  'Bahasa Inggris',
  'Teknis IT',
];

export function ModulesCatalogClient({
  targets,
  modules,
  mistakeCount,
}: ModulesCatalogClientProps) {
  const [category, setCategory] = useState('Semua');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'category' | 'questions' | 'accuracy' | 'name'>(
    'category'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filtered = useMemo(() => {
    let list = modules.filter((m) => {
      if (category !== 'Semua' && m.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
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
  }, [modules, category, search, sortBy]);

  return (
    <AppShell targets={targets} mistakeCount={mistakeCount}>
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5">
          <div>
            <h1 className="text-[20px] font-bold text-[#101828] tracking-tight">
              Katalog Semua Modul
            </h1>
            <p className="text-[13px] text-[#667085] mt-0.5">
              Fokus satuan lintas 18 modul tes CPNS, BUMN, Perbankan, Bahasa Inggris, dan Teknis IT.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/bank?import=1"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Soal
            </Link>
            <Link
              href="/builder"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              Gabung Modul
            </Link>
          </div>
        </header>

        {/* Underline Category Tabs */}
        <div className="border-b border-[#EAECF0] overflow-x-auto">
          <div className="flex items-center gap-6 min-w-max">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`pb-3 text-[13px] border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#101828] text-[#101828] font-semibold'
                      : 'border-transparent text-[#667085] hover:text-[#101828] font-medium'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls */}
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span className="text-[13px] font-semibold text-[#101828]">
              {filtered.length} modul
            </span>
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari modul..."
                className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-white border border-[#EAECF0] rounded-lg focus:outline-none focus:border-[#4C3EE8]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#EAECF0] bg-white text-[12px] text-[#344054]">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#667085]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-transparent focus:outline-none text-[12px] font-medium cursor-pointer"
              >
                <option value="category">Kategori</option>
                <option value="questions">Soal Terbanyak</option>
                <option value="accuracy">Akurasi Tertinggi</option>
                <option value="name">Nama (A–Z)</option>
              </select>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-lg border border-[#EAECF0] bg-[#F9FAFB]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'grid' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#667085]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'list' ? 'bg-white text-[#101828] shadow-xs' : 'text-[#667085]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
              : 'flex flex-col gap-3'
          }
        >
          {filtered.map((mod) => (
            <ModuleCard key={mod.id} mod={mod} viewMode={viewMode} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
