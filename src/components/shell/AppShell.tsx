'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart2,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Database,
  Flame,
  Gamepad2,
  Home,
  Layers,
  LogIn,
  LogOut,
  Menu,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';
import type { EnrichedTarget, UserStreak } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import { getTargetColor } from '@/lib/format';
import { authClient } from '@/lib/auth-client';

interface AppShellProps {
  user?: CurrentUser | null;
  targets: EnrichedTarget[];
  mistakeCount: number;
  streak?: UserStreak;
  activeTargetId?: string;
  onSelectTarget?: (targetId: string) => void;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AppShell({
  user = null,
  targets,
  mistakeCount,
  streak,
  activeTargetId,
  onSelectTarget,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  const isAdmin = user?.role === 'admin';
  const focusPackages = targets.filter((t) => t.badge === 'Paket Fokus');
  const instansiTargets = targets.filter((t) => t.badge !== 'Paket Fokus');

  const railLinks = [
    { href: '/', label: 'Beranda', icon: Home },
    { href: '/modules', label: 'Semua Modul', icon: BookOpen },
    { href: '/builder', label: 'Susun Paket', icon: SlidersHorizontal },
    { href: '/simulators', label: 'Simulator', icon: Gamepad2 },
    { href: '/notes', label: 'Catatan', icon: NotebookPen },
    { href: '/analytics', label: 'Progres', icon: BarChart2 },
    ...(isAdmin ? [{ href: '/bank', label: 'Bank Soal', icon: Database }] : []),
  ];

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push('/');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const renderTargetLink = (t: EnrichedTarget, isFocusStyle = false) => {
    const color = getTargetColor(t.color);
    const isActive = pathname === '/' && activeTargetId === t.id;

    const handleClick = () => {
      setMobileOpen(false);
      if (onSelectTarget && pathname === '/') {
        onSelectTarget(t.id);
      }
    };

    const className = `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors text-left ${
      isActive
        ? 'bg-[#EFEFF5] text-[#101828] font-semibold'
        : 'text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828] font-medium'
    }`;

    const content = (
      <>
        {isFocusStyle ? (
          <span
            className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 text-white"
            style={{ backgroundColor: color.hex }}
          >
            <Layers className="w-3 h-3" />
          </span>
        ) : (
          <span
            className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${color.dot}`}
            aria-hidden="true"
          />
        )}
        <span className="truncate flex-1">
          {t.name.replace('Fokus Paket: ', '').replace('Fokus ', '')}
        </span>
        {t.isCustom ? (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#F4F3FF] text-[#4C3EE8]">
            Kustom
          </span>
        ) : null}
      </>
    );

    if (onSelectTarget && pathname === '/') {
      return (
        <button key={t.id} type="button" onClick={handleClick} className={className}>
          {content}
        </button>
      );
    }

    return (
      <Link
        key={t.id}
        href={`/?target=${t.id}`}
        onClick={() => setMobileOpen(false)}
        className={className}
      >
        {content}
      </Link>
    );
  };

  const secondarySidebarContent = (
    <div className="flex flex-col h-full bg-[#F9FAFB] w-[236px] shrink-0 border-r border-[#EAECF0]">
      {/* Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-transparent">
        <span className="text-[15px] font-bold text-[#101828] tracking-tight">
          Tembus
        </span>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          title="Sembunyikan sidebar"
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#667085] hover:bg-[#EAECF0]/70 hover:text-[#101828] transition-colors"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#667085] hover:bg-[#EAECF0]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable menu body */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-5">
        {/* Quick Navigation */}
        <nav className="space-y-0.5">
          <Link
            href={`/exam/daily-drill?mode=study&mins=15&limit=18${activeTargetId ? `&targetId=${activeTargetId}` : ''}`}
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828] font-medium"
          >
            <span className="flex items-center gap-2.5">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Latihan Harian</span>
            </span>
            {streak && streak.currentStreak > 0 ? (
              <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded-md bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
                {streak.currentStreak} hr
              </span>
            ) : null}
          </Link>
          <Link
            href="/modules"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
              pathname === '/modules'
                ? 'bg-[#EFEFF5] text-[#101828] font-semibold'
                : 'text-[#475467] hover:bg-[#F2F4F7] font-medium'
            }`}
          >
            <BookOpen className="w-4 h-4 text-[#667085]" />
            <span>Semua Modul</span>
          </Link>
          <Link
            href="/notes"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
              pathname === '/notes'
                ? 'bg-[#EFEFF5] text-[#101828] font-semibold'
                : 'text-[#475467] hover:bg-[#F2F4F7] font-medium'
            }`}
          >
            <NotebookPen className="w-4 h-4 text-[#667085]" />
            <span>Catatan</span>
          </Link>
          <Link
            href="/analytics#mistakes"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
              pathname === '/analytics'
                ? 'bg-[#EFEFF5] text-[#101828] font-semibold'
                : 'text-[#475467] hover:bg-[#F2F4F7] font-medium'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#667085]" />
              <span>Soal Salah</span>
            </span>
            {mistakeCount > 0 ? (
              <span className="text-[11px] font-semibold px-1.5 py-0.2 rounded-md bg-amber-100 text-amber-800">
                {mistakeCount}
              </span>
            ) : null}
          </Link>
          <Link
            href="/simulators"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
              pathname.startsWith('/simulators')
                ? 'bg-[#EFEFF5] text-[#101828] font-semibold'
                : 'text-[#475467] hover:bg-[#F2F4F7] font-medium'
            }`}
          >
            <Gamepad2 className="w-4 h-4 text-[#667085]" />
            <span>Simulator</span>
          </Link>
          {isAdmin ? (
            <Link
              href="/bank"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                pathname === '/bank'
                  ? 'bg-[#EFEFF5] text-[#101828] font-semibold'
                  : 'text-[#475467] hover:bg-[#F2F4F7] font-medium'
              }`}
            >
              <Database className="w-4 h-4 text-[#667085]" />
              <span>Bank Soal</span>
            </Link>
          ) : null}
        </nav>

        {/* Fokus Materi */}
        {focusPackages.length > 0 ? (
          <div>
            <button
              type="button"
              onClick={() => setFocusOpen((o) => !o)}
              className="w-full flex items-center justify-between px-2.5 mb-1.5 text-[12px] font-semibold text-[#101828]"
            >
              <span className="flex items-center gap-1.5">
                <span>Fokus Materi</span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EAECF0] text-[#475467]">
                  {focusPackages.length}
                </span>
              </span>
              {focusOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#667085]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#667085]" />
              )}
            </button>
            {focusOpen ? (
              <div className="space-y-0.5">
                {focusPackages.map((t) => renderTargetLink(t, true))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Jalur Seleksi */}
        <div>
          <div className="flex items-center justify-between px-2.5 mb-1.5">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#101828]">
              <span>Jalur Seleksi</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EAECF0] text-[#475467]">
                {instansiTargets.length}
              </span>
            </span>
            <Link
              href="/builder"
              title="Susun paket latihan sendiri"
              className="inline-flex items-center justify-center w-5 h-5 rounded-md text-[#667085] hover:bg-[#EAECF0] hover:text-[#101828] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-0.5">
            {instansiTargets.map((t) => renderTargetLink(t, false))}
          </div>
        </div>
      </div>

      {/* Bottom User Card / Auth Prompt */}
      <div className="p-3 space-y-2.5">
        {user ? (
          <>
            <div className="rounded-xl border border-[#EAECF0] bg-white p-3">
              <div className="text-[12.5px] font-semibold text-[#101828]">
                {mistakeCount > 0 ? `${mistakeCount} Soal Perlu Diulang` : 'Progres Aktif'}
              </div>
              <p className="text-[11px] text-[#667085] mt-0.5 leading-relaxed">
                {mistakeCount > 0
                  ? 'Tinjau ulang soal yang masih keliru agar lebih siap saat tes.'
                  : 'Semua hasil tryout dan catatan belajarmu tersimpan otomatis.'}
              </p>
              <Link
                href={
                  mistakeCount > 0
                    ? '/exam/mistakes?mode=mistake_drill&title=Ulang%20Soal%20Salah'
                    : '/notes'
                }
                className="mt-2.5 w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#101828] text-[12px] font-medium transition-colors"
              >
                <span>{mistakeCount > 0 ? 'Ulang Sekarang' : 'Buka Catatan'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-xl border border-[#EAECF0] bg-white px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#FEF08A] text-[#713F12] text-[11px] font-bold flex items-center justify-center shrink-0 border border-[#FDE047]">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-[12px] font-semibold text-[#101828] truncate">
                    {user.name}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                        isAdmin
                          ? 'bg-[#F4F3FF] text-[#4C3EE8]'
                          : 'bg-[#F2F4F7] text-[#475467]'
                      }`}
                    >
                      {isAdmin ? 'Admin' : 'Peserta'}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 tabular-nums">
                      <Flame className="w-2.5 h-2.5 text-amber-500" />
                      {streak?.currentStreak ?? 0} hari
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                title="Keluar akun"
                className="p-1.5 rounded-lg text-[#667085] hover:bg-red-50 hover:text-red-600 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-[#EAECF0] bg-white p-3.5">
            <div className="w-8 h-8 rounded-lg bg-[#F4F3FF] text-[#4C3EE8] flex items-center justify-center mb-2.5">
              <Zap className="w-4 h-4" />
            </div>
            <div className="text-[13px] font-semibold text-[#101828]">
              Simpan Progres Belajarmu
            </div>
            <p className="text-[11px] text-[#667085] mt-1 leading-relaxed">
              Masuk atau buat akun agar skor tryout, catatan belajar, dan paket kustom tersimpan rapi.
            </p>
            <div className="mt-3 flex items-center gap-1.5">
              <Link
                href="/login"
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12px] font-semibold transition-colors"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="flex-1 inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#101828] text-[12px] font-medium transition-colors"
              >
                Daftar
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-white text-[#101828]">
      {/* Far-left Icon Rail (56px) */}
      <aside className="hidden md:flex flex-col items-center justify-between w-[56px] shrink-0 bg-white border-r border-[#EAECF0] py-3 sticky top-0 h-screen">
        <div className="flex flex-col items-center gap-3 w-full">
          {/* Geometric Tembus Logo */}
          <Link
            href="/"
            title="Tembus"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#F4F3FF] transition-colors mb-1"
          >
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect x="3" y="4" width="14" height="6" rx="3" fill="#4C3EE8" />
              <rect x="9" y="11" width="6" height="13" rx="3" fill="#4C3EE8" />
              <rect x="17" y="11" width="8" height="6" rx="3" fill="#7C72F2" />
              <circle cx="21" cy="21" r="3" fill="#10B981" />
            </svg>
          </Link>

          <nav className="flex flex-col items-center gap-1.5 w-full">
            {railLinks.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-[#F4F3FF] text-[#4C3EE8]'
                      : 'text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828]'
                  }`}
                >
                  {active ? (
                    <span className="absolute -left-2 top-2 bottom-2 w-1 rounded-r-full bg-[#4C3EE8]" />
                  ) : null}
                  <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.1 : 1.8} />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <Link
            href="/builder"
            title="Susun paket latihan"
            className="w-9 h-9 rounded-full bg-[#4C3EE8] hover:bg-[#4032D4] text-white flex items-center justify-center transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" strokeWidth={2.4} />
          </Link>
          <Link
            href="/exam/mistakes?mode=mistake_drill&title=Ulang%20Soal%20Salah"
            title="Ulang soal salah"
            className="w-9 h-9 rounded-full bg-amber-400 hover:bg-amber-500 text-white flex items-center justify-center transition-colors"
          >
            <Zap className="w-4 h-4 fill-current" />
          </Link>
          {user ? (
            <Link
              href="/notes"
              title={`${user.name} (${isAdmin ? 'Admin' : 'Peserta'})`}
              className="w-9 h-9 rounded-full bg-[#FEF08A] text-[#713F12] text-[12px] font-bold flex items-center justify-center border border-[#FDE047]"
            >
              {getInitials(user.name)}
            </Link>
          ) : (
            <Link
              href="/login"
              title="Masuk akun"
              className="w-9 h-9 rounded-full bg-[#F2F4F7] hover:bg-[#EAECF0] text-[#475467] flex items-center justify-center border border-[#EAECF0]"
            >
              <LogIn className="w-4 h-4" />
            </Link>
          )}
        </div>
      </aside>

      {/* Desktop Secondary Collapsible Sidebar */}
      {sidebarOpen ? (
        <aside className="hidden lg:flex sticky top-0 h-screen shrink-0">
          {secondarySidebarContent}
        </aside>
      ) : null}

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101828]/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{secondarySidebarContent}</div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-white">
        {/* Compact bar for mobile or collapsed sidebar */}
        <div
          className={`flex items-center justify-between px-4 py-2.5 border-b border-[#EAECF0] ${
            sidebarOpen ? 'lg:hidden' : ''
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#EAECF0] text-[#475467]"
            >
              <Menu className="w-4 h-4" />
            </button>
            {!sidebarOpen ? (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                title="Tampilkan sidebar"
                className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB]"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            ) : null}
            <Link href="/" className="text-[14px] font-bold text-[#101828]">
              Tembus
            </Link>
          </div>
          <Link
            href={user ? '/notes' : '/login'}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#475467] hover:text-[#101828]"
          >
            <Search className="w-3.5 h-3.5 hidden" />
            <span>{user ? 'Catatan' : 'Masuk'}</span>
          </Link>
        </div>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
