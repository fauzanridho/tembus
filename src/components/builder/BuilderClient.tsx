'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Clock,
  Layers,
  Play,
  Save,
  Trash2,
  BookOpen,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import type { EnrichedModule, EnrichedTarget, UserStreak } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import { SIMULATORS } from '@/data/modules';
import { TARGET_COLOR_STYLES, getTargetColor } from '@/lib/format';

interface BuilderClientProps {
  user: CurrentUser | null;
  initialTargets: EnrichedTarget[];
  modules: EnrichedModule[];
  mistakeCount: number;
  streak?: UserStreak;
}

const COLOR_OPTIONS = Object.keys(TARGET_COLOR_STYLES);

export function BuilderClient({
  user,
  initialTargets,
  modules,
  mistakeCount,
  streak,
}: BuilderClientProps) {
  const router = useRouter();
  const [targets, setTargets] = useState(initialTargets);
  const [selectedModules, setSelectedModules] = useState<string[]>([
    'tiu-verbal',
    'tiu-numerik',
    'it-sql',
  ]);
  const [selectedSims, setSelectedSims] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [badge, setBadge] = useState('Custom Grup');
  const [color, setColor] = useState('indigo');
  const [description, setDescription] = useState('');
  const [passingNote, setPassingNote] = useState('');
  const [durationMins, setDurationMins] = useState(30);
  const [questionLimit, setQuestionLimit] = useState(30);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const groupedModules = useMemo(() => {
    const map = new Map<string, EnrichedModule[]>();
    for (const m of modules) {
      const list = map.get(m.category) ?? [];
      list.push(m);
      map.set(m.category, list);
    }
    return Array.from(map.entries());
  }, [modules]);

  const totalSelectedQuestions = useMemo(() => {
    const set = new Set(selectedModules);
    return modules
      .filter((m) => set.has(m.id))
      .reduce((acc, m) => acc + m.questionCount, 0);
  }, [modules, selectedModules]);

  const customTargets = targets.filter((t) => t.isCustom);

  const toggleModule = (id: string) => {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSim = (id: string) => {
    setSelectedSims((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setFeedback(null);
    if (!user) {
      setFeedback({
        type: 'err',
        msg: 'Masuk ke akun terlebih dahulu untuk menyimpan paket ke daftar target.',
      });
      return;
    }
    if (!groupName.trim()) {
      setFeedback({ type: 'err', msg: 'Isi nama grup target terlebih dahulu.' });
      return;
    }
    if (selectedModules.length === 0) {
      setFeedback({ type: 'err', msg: 'Pilih minimal 1 modul.' });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/targets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: groupName.trim(),
          badge: badge.trim() || 'Custom Grup',
          color,
          description: description.trim(),
          passingNote: passingNote.trim() || null,
          modules: selectedModules,
          simulators: selectedSims,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', msg: json.error || 'Gagal menyimpan grup.' });
        return;
      }

      const refreshed = await fetch('/api/targets');
      const data = await refreshed.json();
      if (Array.isArray(data.targets)) setTargets(data.targets);

      setGroupName('');
      setDescription('');
      setPassingNote('');
      setFeedback({
        type: 'ok',
        msg: `Paket "${json.name}" berhasil disimpan ke daftar jalur seleksi.`,
      });
    } catch {
      setFeedback({ type: 'err', msg: 'Terjadi kesalahan jaringan.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/targets/${id}`, { method: 'DELETE' });
      if (!res.ok) return;
      setTargets((prev) => prev.filter((t) => t.id !== id));
    } catch {
      // ignore
    }
  };

  const launchInstant = (mode: 'study' | 'tryout') => {
    if (selectedModules.length === 0) {
      setFeedback({ type: 'err', msg: 'Pilih minimal 1 modul untuk memulai sesi.' });
      return;
    }
    const qs = new URLSearchParams({
      modules: selectedModules.join(','),
      mode,
      title: groupName.trim() || 'Custom Tryout Tembus',
      mins: String(Math.max(1, durationMins)),
    });
    if (questionLimit > 0) qs.set('limit', String(questionLimit));
    if (shuffleQuestions) qs.set('shuffle', '1');
    router.push(`/exam/custom?${qs.toString()}`);
  };

  return (
    <AppShell
      user={user}
      targets={targets}
      mistakeCount={mistakeCount}
      streak={streak}
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-6">
        <header className="pb-5 border-b border-[#EAECF0]">
          <h1 className="text-[20px] font-bold text-[#101828] tracking-tight">
            Susun Paket Latihan
          </h1>
          <p className="text-[13px] text-[#667085] mt-0.5">
            Kombinasikan modul dan simulator pilihanmu. Langsung mulai kerjakan atau simpan ke daftar jalur seleksi.
          </p>
        </header>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Module & Simulator Checklists */}
          <div className="lg:col-span-8 space-y-6">
            {groupedModules.map(([category, items]) => (
              <section key={category} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold text-[#101828]">{category}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      const ids = items.map((i) => i.id);
                      const allSelected = ids.every((id) => selectedModules.includes(id));
                      setSelectedModules((prev) =>
                        allSelected
                          ? prev.filter((id) => !ids.includes(id))
                          : Array.from(new Set([...prev, ...ids]))
                      );
                    }}
                    className="text-[12px] font-medium text-[#4C3EE8] hover:underline"
                  >
                    {items.every((i) => selectedModules.includes(i.id))
                      ? 'Batalkan kategori'
                      : 'Pilih semua'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {items.map((m) => {
                    const checked = selectedModules.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleModule(m.id)}
                        className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                          checked
                            ? 'border-[#4C3EE8] bg-[#F4F3FF]/60'
                            : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                            checked
                              ? 'bg-[#4C3EE8] border-[#4C3EE8] text-white'
                              : 'border-[#D0D5DD] bg-white'
                          }`}
                        >
                          {checked ? <Check className="w-3 h-3 stroke-[3]" /> : null}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold text-[#101828] truncate">
                            {m.name}
                          </div>
                          <div className="text-[11px] text-[#667085] mt-0.5">
                            {m.questionCount} soal • {m.defaultMins} mnt
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}

            {/* Simulators */}
            <section className="space-y-2.5">
              <h2 className="text-[13px] font-semibold text-[#101828]">
                Sertakan Simulator Interaktif (Opsional)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SIMULATORS.map((s) => {
                  const checked = selectedSims.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSim(s.id)}
                      className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                        checked
                          ? 'border-[#4C3EE8] bg-[#F4F3FF]/60'
                          : 'border-[#EAECF0] bg-white hover:border-[#D0D5DD]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          checked
                            ? 'bg-[#4C3EE8] border-[#4C3EE8] text-white'
                            : 'border-[#D0D5DD] bg-white'
                        }`}
                      >
                        {checked ? <Check className="w-3 h-3 stroke-[3]" /> : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold text-[#101828]">{s.name}</div>
                        <div className="text-[11px] text-[#667085] mt-0.5 line-clamp-1">
                          {s.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right: Summary & Actions Panel */}
          <div className="lg:col-span-4">
            <div className="sticky top-6 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-bold text-[#101828]">Ringkasan Paket</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F3FF] text-[#4C3EE8] border border-[#E0DEFF]">
                  {selectedModules.length} modul
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-white border border-[#EAECF0] p-3">
                  <div className="text-[11px] text-[#667085]">Total Soal</div>
                  <div className="text-[18px] font-bold text-[#101828] mt-0.5 tabular-nums">
                    {totalSelectedQuestions}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#EAECF0] p-3">
                  <div className="text-[11px] text-[#667085]">Simulator</div>
                  <div className="text-[18px] font-bold text-[#101828] mt-0.5 tabular-nums">
                    {selectedSims.length}
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">
                    Nama Paket
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Misal: Persiapan ODP IT Bank BNI"
                    className="w-full px-3 py-2 text-[13px] bg-white border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#4C3EE8]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[12px] font-medium text-[#344054] mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={badge}
                      onChange={(e) => setBadge(e.target.value)}
                      placeholder="Paket Kustom"
                      className="w-full px-3 py-2 text-[13px] bg-white border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#4C3EE8]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#344054] mb-1">
                      Durasi (menit)
                    </label>
                    <div className="relative">
                      <Clock className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        min={1}
                        max={240}
                        value={durationMins}
                        onChange={(e) => setDurationMins(Number(e.target.value) || 10)}
                        className="w-full pl-8 pr-3 py-2 text-[13px] bg-white border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#4C3EE8] tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 items-end">
                  <div>
                    <label className="block text-[12px] font-medium text-[#344054] mb-1">
                      Jumlah Soal
                    </label>
                    <select
                      value={questionLimit}
                      onChange={(e) => setQuestionLimit(Number(e.target.value))}
                      className="w-full px-3 py-2 text-[13px] bg-white border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#4C3EE8]"
                    >
                      <option value={0}>Semua Soal</option>
                      <option value={15}>15 Soal</option>
                      <option value={30}>30 Soal</option>
                      <option value={50}>50 Soal</option>
                      <option value={100}>100 Soal</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-[#EAECF0] bg-white text-[12.5px] font-medium text-[#344054] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={shuffleQuestions}
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
                      className="rounded accent-[#4C3EE8]"
                    />
                    <span>Acak urutan soal</span>
                  </label>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1.5">
                    Warna Target
                  </label>
                  <div className="flex items-center gap-2">
                    {COLOR_OPTIONS.map((c) => {
                      const style = TARGET_COLOR_STYLES[c];
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColor(c)}
                          aria-label={c}
                          className={`w-6 h-6 rounded-md transition-transform ${
                            color === c ? 'ring-2 ring-offset-2 ring-[#4C3EE8] scale-105' : ''
                          }`}
                          style={{ backgroundColor: style.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">
                    Target Skor (opsional)
                  </label>
                  <input
                    type="text"
                    value={passingNote}
                    onChange={(e) => setPassingNote(e.target.value)}
                    placeholder="Misal: Kejar akurasi minimal 80%"
                    className="w-full px-3 py-2 text-[13px] bg-white border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#4C3EE8]"
                  />
                </div>
              </div>

              {feedback ? (
                <div
                  className={`rounded-lg px-3 py-2 text-[12px] font-medium border ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {feedback.msg}
                </div>
              ) : null}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => launchInstant('tryout')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Mulai Tryout Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => launchInstant('study')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Latihan Mode Belajar
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#E0DEFF] bg-[#F4F3FF] hover:bg-[#EAE8FF] text-[#4C3EE8] text-[13px] font-semibold transition-colors disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Menyimpan...' : 'Simpan ke Daftar Target'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Saved Custom Targets */}
        <section className="mt-10 pt-6 border-t border-[#EAECF0]">
          <h2 className="text-[15px] font-bold text-[#101828] mb-3">
            Paket Tersimpan ({customTargets.length})
          </h2>
          {customTargets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D0D5DD] bg-[#F9FAFB] p-6 text-center text-[13px] text-[#667085]">
              Belum ada paket kustom yang disimpan. Susun satu di atas agar langsung muncul di daftar jalur seleksi.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {customTargets.map((t) => {
                const c = getTargetColor(t.color);
                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[#EAECF0] bg-white p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#101828] truncate">
                          <span className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${c.dot}`} />
                          {t.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(t.id)}
                          title="Hapus grup kustom"
                          className="p-1.5 rounded-lg text-[#98A2B3] hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[12px] text-[#667085] mt-1">
                        {t.moduleIds.length} modul • {t.simulators.length} simulator •{' '}
                        {t.totalQuestions} soal
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/?target=${t.id}`}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#4C3EE8] hover:underline"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        Buka di Hub
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
