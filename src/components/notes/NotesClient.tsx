'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  NotebookPen,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import type { CurrentUser } from '@/lib/session';
import type {
  EnrichedModule,
  EnrichedTarget,
  StudyNoteItem,
  UserStreak,
} from '@/lib/queries';
import { formatRelativeTime } from '@/lib/format';

interface NotesClientProps {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  modules: EnrichedModule[];
  mistakeCount: number;
  streak?: UserStreak;
  initialNotes: StudyNoteItem[];
}

export function NotesClient({
  user,
  targets,
  modules,
  mistakeCount,
  streak,
  initialNotes,
}: NotesClientProps) {
  const [notes, setNotes] = useState<StudyNoteItem[]>(initialNotes);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialNotes[0]?.id ?? null
  );
  const [search, setSearch] = useState('');
  const [filterModule, setFilterModule] = useState('all');

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  const [title, setTitle] = useState(activeNote?.title ?? '');
  const [moduleId, setModuleId] = useState<string>(activeNote?.moduleId ?? '');
  const [content, setContent] = useState(activeNote?.content ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const moduleNameMap = useMemo(
    () => new Map(modules.map((m) => [m.id, m.name])),
    [modules]
  );

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (filterModule !== 'all' && n.moduleId !== filterModule) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [notes, filterModule, search]);

  const selectNote = (note: StudyNoteItem) => {
    setSelectedId(note.id);
    setTitle(note.title);
    setModuleId(note.moduleId ?? '');
    setContent(note.content);
    setFeedback(null);
    setError(null);
  };

  const startNewNote = () => {
    setSelectedId(null);
    setTitle('');
    setModuleId('');
    setContent('');
    setFeedback(null);
    setError(null);
  };

  const handleSave = async () => {
    setFeedback(null);
    setError(null);
    if (!title.trim() || !content.trim()) {
      setError('Judul dan isi catatan wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      if (selectedId) {
        const res = await fetch(`/api/notes/${selectedId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            moduleId: moduleId || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || 'Gagal menyimpan catatan.');
          return;
        }
        setNotes((prev) =>
          [json.note, ...prev.filter((n) => n.id !== selectedId)]
        );
        setFeedback('Perubahan tersimpan.');
      } else {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            moduleId: moduleId || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || 'Gagal membuat catatan.');
          return;
        }
        setNotes((prev) => [json.note, ...prev]);
        setSelectedId(json.note.id);
        setFeedback('Catatan baru tersimpan.');
      }
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      if (!res.ok) return;
      const next = notes.filter((n) => n.id !== id);
      setNotes(next);
      if (selectedId === id) {
        if (next[0]) selectNote(next[0]);
        else startNewNote();
      }
    } catch {
      // ignore
    }
  };

  if (!user) {
    return (
      <AppShell
        user={null}
        targets={targets}
        mistakeCount={mistakeCount}
        streak={streak}
      >
        <div className="max-w-[680px] mx-auto px-5 py-20 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#4C3EE8] flex items-center justify-center mx-auto mb-4">
            <NotebookPen className="w-6 h-6" />
          </div>
          <h1 className="text-[22px] font-bold text-[#101828]">
            Catatan Belajar Pribadi
          </h1>
          <p className="text-[14px] text-[#667085] mt-2 leading-relaxed">
            Masuk ke akunmu untuk menulis rangkuman rumus, trik menjawab soal, dan catatan evaluasi yang tersimpan rapi per modul.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/login?next=/notes"
              className="px-5 py-2.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
            >
              Masuk
            </Link>
            <Link
              href="/register?next=/notes"
              className="px-5 py-2.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium"
            >
              Buat Akun Gratis
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      user={user}
      targets={targets}
      mistakeCount={mistakeCount}
      streak={streak}
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EAECF0]">
          <div>
            <h1 className="text-[20px] font-bold text-[#101828] tracking-tight">
              Catatan Belajar
            </h1>
            <p className="text-[13px] text-[#667085] mt-0.5">
              Simpan rangkuman rumus, pola soal, dan evaluasi pribadimu — hanya bisa dilihat olehmu.
            </p>
          </div>
          <button
            type="button"
            onClick={startNewNote}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
          >
            <Plus className="w-4 h-4" />
            Catatan Baru
          </button>
        </header>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left list */}
          <div className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari catatan..."
                className="w-full pl-8 pr-3 py-2 text-[13px] rounded-lg border border-[#EAECF0] bg-white focus:outline-none focus:border-[#4C3EE8]"
              />
            </div>

            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value)}
              className="w-full px-3 py-2 text-[12px] font-medium rounded-lg border border-[#EAECF0] bg-white text-[#344054]"
            >
              <option value="all">Semua Modul</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <div className="rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] divide-y divide-[#EAECF0] overflow-hidden max-h-[540px] overflow-y-auto">
              {filteredNotes.length === 0 ? (
                <div className="p-6 text-center text-[12.5px] text-[#667085]">
                  Belum ada catatan. Mulai tulis catatan pertamamu di sebelah kanan.
                </div>
              ) : (
                filteredNotes.map((n) => {
                  const active = n.id === selectedId;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => selectNote(n)}
                      className={`w-full text-left p-3.5 transition-colors ${
                        active ? 'bg-[#F4F3FF]' : 'bg-white hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="text-[13px] font-semibold text-[#101828] truncate">
                        {n.title}
                      </div>
                      <p className="text-[12px] text-[#667085] line-clamp-2 mt-0.5">
                        {n.content}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-2 text-[10.5px] text-[#98A2B3]">
                        <span className="truncate">
                          {n.moduleId ? moduleNameMap.get(n.moduleId) ?? n.moduleId : 'Umum'}
                        </span>
                        <span className="shrink-0">
                          {formatRelativeTime(n.updatedAt)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right editor */}
          <div className="lg:col-span-8 rounded-2xl border border-[#EAECF0] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul catatan..."
                className="flex-1 text-[17px] font-bold text-[#101828] placeholder:text-[#98A2B3] focus:outline-none border-b border-transparent focus:border-[#EAECF0] pb-1"
              />
              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                className="px-3 py-1.5 text-[12px] font-medium rounded-lg border border-[#EAECF0] bg-[#F9FAFB] text-[#344054]"
              >
                <option value="">Umum (tanpa modul)</option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={15}
              placeholder="Tulis rumus cepat, konsep yang sering lupa, atau catatan dari pembahasan soal..."
              className="w-full text-[14px] leading-relaxed text-[#344054] placeholder:text-[#98A2B3] focus:outline-none resize-y rounded-xl border border-[#EAECF0] bg-[#F9FAFB]/50 p-4 focus:bg-white focus:border-[#4C3EE8]"
            />

            {error ? (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[12px] font-medium text-red-700">
                {error}
              </div>
            ) : null}

            {feedback ? (
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[12px] font-medium text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {feedback}
              </div>
            ) : null}

            <div className="flex items-center justify-between pt-2 border-t border-[#F2F4F7]">
              {selectedId ? (
                <button
                  type="button"
                  onClick={() => handleDelete(selectedId)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              ) : (
                <span className="text-[12px] text-[#98A2B3]">
                  Catatan baru belum disimpan
                </span>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Menyimpan...' : 'Simpan Catatan'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
