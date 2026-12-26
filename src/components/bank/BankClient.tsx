'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import type {
  EnrichedModule,
  EnrichedTarget,
  QuestionWithPassage,
  UserStreak,
} from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS } from '@/lib/format';

interface BankClientProps {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  modules: EnrichedModule[];
  mistakeCount: number;
  streak?: UserStreak;
  initialQuestions: QuestionWithPassage[];
  openImportInitially?: boolean;
}

const SAMPLE_JSON = `[
  {
    "module": "it-sql",
    "subtopic": "Indexing",
    "difficulty": "medium",
    "question_type": "single_choice",
    "source_batch": "batch-demo-2026",
    "prompt": "Kapan penggunaan B-Tree Index pada PostgreSQL paling efektif?",
    "options": [
      { "key": "A", "text": "Pada kolom dengan kardinalitas tinggi yang sering dipakai di klausa WHERE / JOIN", "score": 5 },
      { "key": "B", "text": "Pada tabel kecil berisi 10 baris", "score": 0 },
      { "key": "C", "text": "Pada setiap kolom tabel tanpa mempertimbangkan operasi INSERT", "score": 0 }
    ],
    "correct_key": "A",
    "explanation": "Index paling efektif untuk mempercepat pencarian dan join pada kolom berselektivitas tinggi."
  }
]`;

export function BankClient({
  user,
  targets,
  modules,
  mistakeCount,
  streak,
  initialQuestions,
  openImportInitially = false,
}: BankClientProps) {
  const [items, setItems] = useState<QuestionWithPassage[]>(initialQuestions);
  const [filterModule, setFilterModule] = useState('all');
  const [filterBatch, setFilterBatch] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all');
  const [search, setSearch] = useState('');

  // Modals
  const [showImport, setShowImport] = useState(openImportInitially);
  const [showAdd, setShowAdd] = useState(false);

  // Import state
  const [jsonText, setJsonText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<{
    total: number;
    inserted: number;
    skippedDuplicates: number;
    errors: string[];
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Manual form state
  const [formMod, setFormMod] = useState(modules[0]?.id ?? 'twk');
  const [formType, setFormType] = useState<'single_choice' | 'weighted_choice' | 'multi_select' | 'short_answer'>('single_choice');
  const [formSubtopic, setFormSubtopic] = useState('');
  const [formDiff, setFormDiff] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [formBatch, setFormBatch] = useState('manual-entry');
  const [formPrompt, setFormPrompt] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formAudio, setFormAudio] = useState('');
  const [formOptA, setFormOptA] = useState('');
  const [formOptB, setFormOptB] = useState('');
  const [formOptC, setFormOptC] = useState('');
  const [formOptD, setFormOptD] = useState('');
  const [formCorrect, setFormCorrect] = useState('A');
  const [formAcceptedTexts, setFormAcceptedTexts] = useState('');
  const [formExplanation, setFormExplanation] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const moduleNameMap = useMemo(
    () => new Map(modules.map((m) => [m.id, m.name])),
    [modules]
  );

  const batches = useMemo(
    () => Array.from(new Set(items.map((i) => i.sourceBatch))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((q) => {
      if (filterModule !== 'all' && q.moduleId !== filterModule) return false;
      if (filterBatch !== 'all' && q.sourceBatch !== filterBatch) return false;
      if (filterStatus !== 'all' && q.status !== filterStatus) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        return (
          q.prompt.toLowerCase().includes(s) ||
          (q.subtopic ?? '').toLowerCase().includes(s) ||
          q.sourceBatch.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [items, filterModule, filterBatch, filterStatus, search]);

  const reloadQuestions = async () => {
    const res = await fetch('/api/questions?status=all');
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data.questions)) setItems(data.questions);
  };

  const handleToggleStatus = async (q: QuestionWithPassage) => {
    const nextStatus = q.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/questions/${q.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === q.id ? { ...item, status: nextStatus } : item
        )
      );
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/questions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleImportSubmit = async () => {
    setImportError(null);
    setImportReport(null);
    if (!jsonText.trim()) {
      setImportError('Tempel array JSON atau pilih file .json terlebih dahulu.');
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      setImportError('Format JSON tidak valid. Periksa koma dan tanda kutip.');
      return;
    }

    setImporting(true);
    try {
      const res = await fetch('/api/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok) {
        setImportError(json.error || 'Import gagal.');
        return;
      }
      setImportReport(json);
      await reloadQuestions();
    } catch {
      setImportError('Gagal terhubung ke server.');
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formPrompt.trim() || !formExplanation.trim()) {
      setFormError('Pertanyaan dan pembahasan wajib diisi.');
      return;
    }

    const opts =
      formType === 'short_answer'
        ? []
        : [
            { key: 'A', text: formOptA.trim(), score: formCorrect === 'A' ? 5 : formType === 'weighted_choice' ? 4 : 0 },
            { key: 'B', text: formOptB.trim(), score: formCorrect === 'B' ? 5 : formType === 'weighted_choice' ? 3 : 0 },
            { key: 'C', text: formOptC.trim(), score: formCorrect === 'C' ? 5 : formType === 'weighted_choice' ? 2 : 0 },
            { key: 'D', text: formOptD.trim(), score: formCorrect === 'D' ? 5 : formType === 'weighted_choice' ? 1 : 0 },
          ].filter((o) => o.text.length > 0);

    const payload = {
      module: formMod,
      question_type: formType,
      subtopic: formSubtopic.trim() || 'Umum',
      difficulty: formDiff,
      source_batch: formBatch.trim() || 'manual-entry',
      prompt: formPrompt.trim(),
      code_snippet: formCode.trim() || null,
      audio_script: formAudio.trim() || null,
      options: opts,
      correct_key:
        formType === 'single_choice' || formType === 'weighted_choice'
          ? formCorrect
          : null,
      answer_meta:
        formType === 'short_answer'
          ? {
              acceptedTexts: formAcceptedTexts
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : formType === 'multi_select'
            ? {
                acceptedKeys: formCorrect
                  .split(',')
                  .map((s) => s.trim().toUpperCase())
                  .filter(Boolean),
              }
            : null,
      explanation: formExplanation.trim(),
      status: 'published',
    };

    setSaving(true);
    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || 'Gagal menyimpan soal.');
        return;
      }
      await reloadQuestions();
      setFormPrompt('');
      setFormCode('');
      setFormAudio('');
      setFormOptA('');
      setFormOptB('');
      setFormOptC('');
      setFormOptD('');
      setFormExplanation('');
      setShowAdd(false);
    } catch {
      setFormError('Terjadi kesalahan jaringan.');
    } finally {
      setSaving(false);
    }
  };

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
              Bank Soal
            </h1>
            <p className="text-[13px] text-[#667085] mt-0.5">
              Kelola {items.length} soal latihan, atur status tayang, atau impor sekaligus dari file JSON tanpa duplikasi.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setImportReport(null);
                setImportError(null);
                setShowImport(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[13px] font-medium"
            >
              <Upload className="w-3.5 h-3.5" />
              Impor JSON
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              Tambah Soal
            </button>
          </div>
        </header>

        {/* Filter Bar */}
        <div className="py-4 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari teks soal atau subtopik..."
              className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-white border border-[#EAECF0] rounded-lg focus:outline-none focus:border-[#4C3EE8]"
            />
          </div>

          <select
            value={filterModule}
            onChange={(e) => setFilterModule(e.target.value)}
            className="px-3 py-1.5 text-[12px] font-medium border border-[#EAECF0] rounded-lg bg-white text-[#344054]"
          >
            <option value="all">Semua Modul</option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={filterBatch}
            onChange={(e) => setFilterBatch(e.target.value)}
            className="px-3 py-1.5 text-[12px] font-medium border border-[#EAECF0] rounded-lg bg-white text-[#344054]"
          >
            <option value="all">Semua Batch</option>
            {batches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
            className="px-3 py-1.5 text-[12px] font-medium border border-[#EAECF0] rounded-lg bg-white text-[#344054]"
          >
            <option value="all">Semua Status</option>
            <option value="published">Aktif</option>
            <option value="draft">Draf</option>
          </select>

          <span className="text-[12px] font-semibold text-[#667085] ml-auto">
            {filtered.length} ditampilkan
          </span>
        </div>

        {/* Questions Table */}
        <div className="rounded-2xl border border-[#EAECF0] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#F9FAFB] border-b border-[#EAECF0] text-[12px] text-[#667085]">
                  <th className="py-3 px-4 font-semibold">Pertanyaan</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Modul</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Tipe</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Batch</th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {filtered.map((q) => (
                  <tr key={q.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 px-4 max-w-md">
                      <p className="text-[#101828] font-medium line-clamp-2">
                        {q.prompt}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-[#667085]">
                        <span>{q.subtopic || 'Umum'}</span>
                        <span>•</span>
                        <span>{DIFFICULTY_LABELS[q.difficulty] ?? q.difficulty}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F2F4F7] text-[#475467]">
                        {moduleNameMap.get(q.moduleId)?.split('(')[0].trim() ?? q.moduleId}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-[12px] text-[#475467]">
                      {QUESTION_TYPE_LABELS[q.questionType] ?? q.questionType}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-[#667085]">
                      {q.sourceBatch}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(q)}
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border transition-colors ${
                          q.status === 'published'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-[#F2F4F7] border-[#D0D5DD] text-[#475467] hover:bg-[#EAECF0]'
                        }`}
                      >
                        {q.status === 'published' ? 'Aktif' : 'Draf'}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDelete(q.id)}
                        title="Hapus soal"
                        className="p-1.5 rounded-lg text-[#98A2B3] hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bulk Import Modal */}
      {showImport ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101828]/40 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl border border-[#EAECF0] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-bold text-[#101828]">
                  Impor Soal dari JSON
                </h2>
                <p className="text-[12px] text-[#667085]">
                  Soal yang sama akan otomatis dilewati agar bank soal tetap bersih.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="p-1.5 rounded-lg hover:bg-[#F2F4F7] text-[#667085]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] hover:bg-[#F2F4F7] text-[12px] font-medium text-[#344054] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload File .json
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => setJsonText(SAMPLE_JSON)}
                className="text-[12px] font-semibold text-[#4C3EE8] hover:underline"
              >
                Muat contoh format JSON
              </button>
            </div>

            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={10}
              placeholder='Tempel array JSON soal [ { "module": "...", "prompt": "...", ... } ]'
              className="w-full p-3 font-mono text-[12px] rounded-xl border border-[#D0D5DD] bg-[#F9FAFB] focus:bg-white focus:outline-none focus:border-[#4C3EE8]"
            />

            {importError ? (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[12px] text-red-700">
                {importError}
              </div>
            ) : null}

            {importReport ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-[12.5px] text-emerald-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Import Selesai
                </div>
                <div>
                  Total dibaca: <strong>{importReport.total}</strong> • Berhasil masuk:{' '}
                  <strong>{importReport.inserted}</strong> • Duplikat dilewati:{' '}
                  <strong>{importReport.skippedDuplicates}</strong>
                </div>
                {importReport.errors.length > 0 ? (
                  <ul className="list-disc pl-5 text-red-700 pt-1">
                    {importReport.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="px-4 py-2 rounded-lg border border-[#D0D5DD] text-[13px] font-medium text-[#344054]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleImportSubmit}
                disabled={importing}
                className="px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold disabled:opacity-60"
              >
                {importing ? 'Memproses...' : 'Impor Sekarang'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Manual Add Question Modal */}
      {showAdd ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101828]/40 backdrop-blur-[1px]">
          <form
            onSubmit={handleManualAdd}
            className="bg-white rounded-2xl border border-[#EAECF0] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold text-[#101828]">
                Tambah Soal Manual
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="p-1.5 rounded-lg hover:bg-[#F2F4F7] text-[#667085]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#344054] mb-1">
                  Modul
                </label>
                <select
                  value={formMod}
                  onChange={(e) => setFormMod(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg bg-white"
                >
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#344054] mb-1">
                  Tipe Soal
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as typeof formType)}
                  className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg bg-white"
                >
                  <option value="single_choice">Pilihan Ganda (Single)</option>
                  <option value="weighted_choice">Bobot 1–5 (TKP)</option>
                  <option value="multi_select">Multi Jawaban</option>
                  <option value="short_answer">Isian Singkat</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#344054] mb-1">
                  Subtopik
                </label>
                <input
                  type="text"
                  value={formSubtopic}
                  onChange={(e) => setFormSubtopic(e.target.value)}
                  placeholder="cth. JOIN & Aggregations"
                  className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">
                    Kesulitan
                  </label>
                  <select
                    value={formDiff}
                    onChange={(e) => setFormDiff(e.target.value as typeof formDiff)}
                    className="w-full px-2.5 py-2 text-[13px] border border-[#D0D5DD] rounded-lg bg-white"
                  >
                    <option value="easy">Dasar</option>
                    <option value="medium">Menengah</option>
                    <option value="hard">Lanjut</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">
                    Batch
                  </label>
                  <input
                    type="text"
                    value={formBatch}
                    onChange={(e) => setFormBatch(e.target.value)}
                    className="w-full px-2.5 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#344054] mb-1">
                Pertanyaan
              </label>
              <textarea
                rows={3}
                value={formPrompt}
                onChange={(e) => setFormPrompt(e.target.value)}
                required
                className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-[#344054] mb-1">
                  Code Snippet (opsional)
                </label>
                <textarea
                  rows={2}
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  className="w-full px-3 py-2 font-mono text-[12px] border border-[#D0D5DD] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#344054] mb-1">
                  Audio Script Listening (opsional)
                </label>
                <textarea
                  rows={2}
                  value={formAudio}
                  onChange={(e) => setFormAudio(e.target.value)}
                  className="w-full px-3 py-2 text-[12px] border border-[#D0D5DD] rounded-lg"
                />
              </div>
            </div>

            {formType === 'short_answer' ? (
              <div>
                <label className="block text-[12px] font-medium text-[#344054] mb-1">
                  Jawaban Diterima (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={formAcceptedTexts}
                  onChange={(e) => setFormAcceptedTexts(e.target.value)}
                  placeholder="cth. 560, 560 transaksi"
                  className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={formOptA}
                    onChange={(e) => setFormOptA(e.target.value)}
                    placeholder="Opsi A"
                    className="px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
                  />
                  <input
                    value={formOptB}
                    onChange={(e) => setFormOptB(e.target.value)}
                    placeholder="Opsi B"
                    className="px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
                  />
                  <input
                    value={formOptC}
                    onChange={(e) => setFormOptC(e.target.value)}
                    placeholder="Opsi C"
                    className="px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
                  />
                  <input
                    value={formOptD}
                    onChange={(e) => setFormOptD(e.target.value)}
                    placeholder="Opsi D"
                    className="px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#344054] mb-1">
                    {formType === 'multi_select'
                      ? 'Kunci Benar (pisahkan koma, mis. A,C)'
                      : 'Kunci Benar / Poin Tertinggi (A/B/C/D)'}
                  </label>
                  <input
                    value={formCorrect}
                    onChange={(e) => setFormCorrect(e.target.value)}
                    className="w-40 px-3 py-1.5 text-[13px] border border-[#D0D5DD] rounded-lg uppercase"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[12px] font-medium text-[#344054] mb-1">
                Pembahasan
              </label>
              <textarea
                rows={2}
                value={formExplanation}
                onChange={(e) => setFormExplanation(e.target.value)}
                required
                className="w-full px-3 py-2 text-[13px] border border-[#D0D5DD] rounded-lg"
              />
            </div>

            {formError ? (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[12px] text-red-700">
                {formError}
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-lg border border-[#D0D5DD] text-[13px] font-medium text-[#344054]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Soal'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
