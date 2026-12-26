'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Inbox, Mail, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import type { EnrichedTarget } from '@/lib/queries';
import type { CurrentUser } from '@/lib/session';

type PriorityLevel = 'urgent_important' | 'schedule' | 'delegate' | 'low';

interface EmailCase {
  id: string;
  sender: string;
  role: string;
  time: string;
  subject: string;
  body: string;
  idealPriority: PriorityLevel;
  options: Array<{ key: string; text: string; score: number }>;
  debrief: string;
}

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  urgent_important: 'Urgent & Important',
  schedule: 'Jadwalkan',
  delegate: 'Delegasikan',
  low: 'Prioritas Rendah',
};

const EMAIL_CASES: EmailCase[] = [
  {
    id: 'em-1',
    sender: 'Raka Pratama',
    role: 'VP IT Operations',
    time: '08:12',
    subject: 'ALERT: Latency transfer BI-FAST melonjak 4× sejak 07:55',
    body: 'Tim monitoring mendeteksi lonjakan latency dari rata-rata 400ms menjadi 1.800ms pada gateway BI-FAST. Beberapa nasabah prioritas mulai melapor di media sosial. Mohon langkah penanganan segera dan pembaruan status dalam 15 menit.',
    idealPriority: 'urgent_important',
    options: [
      { key: 'A', text: 'Aktifkan war room insiden bersama infra & vendor, cek bottleneck koneksi/DB, dan kirim update awal ke VP dalam 10 menit', score: 2 },
      { key: 'B', text: 'Tunggu sampai jam istirahat siang siapa tahu trafik turun sendiri', score: 0 },
      { key: 'C', text: 'Balas email bahwa tim sedang rapat bulanan dan akan dicek besok pagi', score: 0 },
    ],
    debrief: 'Gangguan layanan pembayaran berdampak langsung ke nasabah & reputasi — wajib masuk kuadran Urgent & Important dengan eskalasi dan komunikasi cepat.',
  },
  {
    id: 'em-2',
    sender: 'Nadia Kusuma',
    role: 'Compliance & Audit',
    time: '08:30',
    subject: 'Permintaan dokumen log akses VPN untuk audit OJK (Deadline: 5 hari)',
    body: 'Mohon bantuannya menyiapkan rekap log akses VPN server produksi periode Q3–Q4. Dokumen perlu diserahkan ke tim audit eksternal paling lambat Jumat pukul 17:00.',
    idealPriority: 'schedule',
    options: [
      { key: 'A', text: 'Jadwalkan slot khusus hari ini/besok untuk tarik data & verifikasi dengan tim security agar selesai H-1', score: 2 },
      { key: 'B', text: 'Hentikan seluruh penanganan insiden produksi untuk mengerjakan dokumen ini detik ini juga', score: 1 },
      { key: 'C', text: 'Abaikan karena masih lima hari lagi', score: 0 },
    ],
    debrief: 'Audit regulator sangat penting tetapi tidak darurat dalam hitungan menit. Jadwalkan pengerjaan terstruktur agar tuntas sebelum tenggat.',
  },
  {
    id: 'em-3',
    sender: 'Dina Saputri',
    role: 'Marketing Campaign Lead',
    time: '08:42',
    subject: 'Tanya posisi logo sponsor di halaman promo microsite',
    body: 'Hai tim, untuk landing page promo kartu debit minggu depan, apakah ukuran logo sponsor lebih baik 120px atau 140px? Tidak butuh keputusan segera, cukup dari tim UI.',
    idealPriority: 'delegate',
    options: [
      { key: 'A', text: 'Teruskan ke UI designer/frontend PIC di tim dengan guideline brand singkat agar langsung diputuskan', score: 2 },
      { key: 'B', text: 'Rapat darurat seluruh divisi IT untuk membahas ukuran logo', score: 0 },
      { key: 'C', text: 'Mengerjakan sendiri perubahan CSS microsite di tengah jam kritis', score: 1 },
    ],
    debrief: 'Permintaan teknis ringan yang sesuai ranah anggota tim sebaiknya didelegasikan agar fokus manajerial tetap terjaga.',
  },
  {
    id: 'em-4',
    sender: 'Info Gedung',
    role: 'Facility Management',
    time: '09:05',
    subject: 'Undangan survei menu katering makan siang kuartal depan',
    body: 'Rekan-rekan diundang mengisi survei pilihan menu katering kantor selama 3 menit sebelum akhir bulan.',
    idealPriority: 'low',
    options: [
      { key: 'A', text: 'Arsipkan atau isi santai di akhir hari setelah semua agenda prioritas selesai', score: 2 },
      { key: 'B', text: 'Kerjakan segera sebelum menangani insiden BI-FAST', score: 0 },
    ],
    debrief: 'Survei fasilitas internal berdampak rendah dan tidak mendesak sehingga aman ditaruh di prioritas rendah.',
  },
  {
    id: 'em-5',
    sender: 'Bima Wijaya',
    role: 'Product Manager Mobile',
    time: '09:18',
    subject: 'Persetujuan go/no-go rilis fitur QRIS Tap malam ini (22:00)',
    body: 'Hasil UAT menunjukkan 1 bug minor pada tampilan struk di layar kecil, namun alur pembayaran lulus 100%. Mohon konfirmasi apakah rilis malam ini lanjut atau ditunda.',
    idealPriority: 'urgent_important',
    options: [
      { key: 'A', text: 'Review risiko bug bersama QA & PM, konfirmasi tidak menyentuh integritas nominal transaksi, setujui rilis dengan rencana hotfix minor', score: 2 },
      { key: 'B', text: 'Setujui tanpa membaca laporan QA sama sekali', score: 0 },
      { key: 'C', text: 'Biarkan email tidak dibalas sampai besok pagi', score: 0 },
    ],
    debrief: 'Keputusan rilis produksi hari yang sama membutuhkan penilaian risiko cepat dan jelas sebelum jadwal deploy.',
  },
];

export function IntrayClient({
  user,
  targets,
  mistakeCount,
}: {
  user: CurrentUser | null;
  targets: EnrichedTarget[];
  mistakeCount: number;
}) {
  const [selectedId, setSelectedId] = useState(EMAIL_CASES[0].id);
  const [priorities, setPriorities] = useState<Record<string, PriorityLevel>>({});
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);

  const activeEmail =
    EMAIL_CASES.find((e) => e.id === selectedId) ?? EMAIL_CASES[0];

  const completedCount = EMAIL_CASES.filter(
    (e) => priorities[e.id] && decisions[e.id]
  ).length;

  const calculateScore = () => {
    let earned = 0;
    const max = EMAIL_CASES.length * 4; // 2 priority + 2 action
    for (const e of EMAIL_CASES) {
      if (priorities[e.id] === e.idealPriority) earned += 2;
      const opt = e.options.find((o) => o.key === decisions[e.id]);
      earned += opt?.score ?? 0;
    }
    return { earned, max, pct: Math.round((earned / max) * 100) };
  };

  const handleSubmit = async () => {
    const score = calculateScore();
    setSubmitted(true);
    try {
      await fetch('/api/simulators/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          simulatorType: 'intray',
          summaryScore: score.pct,
          payload: {
            earned: score.earned,
            max: score.max,
            priorities,
            decisions,
          },
        }),
      });
      setSaved(true);
    } catch {
      // ignore
    }
  };

  const resetAll = () => {
    setPriorities({});
    setDecisions({});
    setSubmitted(false);
    setSaved(false);
    setSelectedId(EMAIL_CASES[0].id);
  };

  const score = submitted ? calculateScore() : null;

  return (
    <AppShell user={user} targets={targets} mistakeCount={mistakeCount}>
      <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EAECF0]">
          <div>
            <Link
              href="/simulators"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#667085] hover:text-[#101828] mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Simulator
            </Link>
            <h1 className="text-[20px] font-bold text-[#101828]">
              Studi Kasus In-Tray
            </h1>
            <p className="text-[13px] text-[#667085]">
              Tentukan prioritas (Eisenhower Matrix) dan keputusan tindakan terbaik untuk setiap email masuk.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {submitted ? (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white text-[13px] font-medium text-[#344054]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ulangi Simulasi
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={completedCount < EMAIL_CASES.length}
                className="px-4 py-2 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[13px] font-semibold disabled:opacity-50"
              >
                Evaluasi Keputusan ({completedCount}/{EMAIL_CASES.length})
              </button>
            )}
          </div>
        </header>

        {score ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <div>
                <div className="text-[14px] font-bold text-emerald-950">
                  Skor Prioritas & Keputusan: {score.pct}% ({score.earned}/{score.max} poin)
                </div>
                <div className="text-[12px] text-emerald-800">
                  {saved ? 'Hasil latihan tersimpan. Pilih email di kiri untuk membaca pembahasan.' : 'Pilih tiap email di kiri untuk membaca pembahasan.'}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Email List */}
          <div className="lg:col-span-4 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] overflow-hidden divide-y divide-[#EAECF0]">
            <div className="px-4 py-3 bg-white flex items-center gap-2 text-[13px] font-bold text-[#101828]">
              <Inbox className="w-4 h-4 text-[#4C3EE8]" />
              Kotak Masuk ({EMAIL_CASES.length})
            </div>
            {EMAIL_CASES.map((em) => {
              const active = em.id === selectedId;
              const done = Boolean(priorities[em.id] && decisions[em.id]);
              return (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => setSelectedId(em.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors ${
                    active ? 'bg-[#F4F3FF]' : 'bg-white hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#667085]">
                    <span className="font-semibold text-[#101828] truncate">
                      {em.sender}
                    </span>
                    <span className="font-mono shrink-0">{em.time}</span>
                  </div>
                  <div className="text-[12.5px] font-medium text-[#344054] line-clamp-1 mt-0.5">
                    {em.subject}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    {done ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                        Terisi
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#F2F4F7] text-[#667085]">
                        Belum dinilai
                      </span>
                    )}
                    {priorities[em.id] ? (
                      <span className="text-[10px] text-[#4C3EE8] font-medium truncate">
                        {PRIORITY_LABELS[priorities[em.id]]}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Email Detail & Decision Panel */}
          <div className="lg:col-span-8 rounded-2xl border border-[#EAECF0] bg-white p-6 space-y-5">
            <div className="pb-4 border-b border-[#F2F4F7]">
              <div className="flex items-center gap-2 text-[12px] text-[#667085] mb-1">
                <Mail className="w-3.5 h-3.5" />
                <span>
                  <strong className="text-[#101828]">{activeEmail.sender}</strong> —{' '}
                  {activeEmail.role} • {activeEmail.time} WIB
                </span>
              </div>
              <h2 className="text-[17px] font-bold text-[#101828]">
                {activeEmail.subject}
              </h2>
            </div>

            <p className="text-[14px] text-[#344054] leading-relaxed">
              {activeEmail.body}
            </p>

            {/* Step 1: Priority */}
            <div className="space-y-2">
              <div className="text-[12px] font-bold text-[#101828]">
                1. Klasifikasi Prioritas
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(PRIORITY_LABELS) as PriorityLevel[]).map((key) => {
                  const chosen = priorities[activeEmail.id] === key;
                  const isIdeal = submitted && key === activeEmail.idealPriority;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setPriorities((p) => ({ ...p, [activeEmail.id]: key }))
                      }
                      className={`px-3 py-2 rounded-lg border text-[12px] font-medium transition-colors ${
                        isIdeal
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                          : chosen
                            ? 'bg-[#F4F3FF] border-[#4C3EE8] text-[#4C3EE8]'
                            : 'bg-white border-[#EAECF0] text-[#475467] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      {PRIORITY_LABELS[key]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Decision */}
            <div className="space-y-2">
              <div className="text-[12px] font-bold text-[#101828]">
                2. Tindakan Keputusan Terbaik
              </div>
              <div className="space-y-2">
                {activeEmail.options.map((opt) => {
                  const chosen = decisions[activeEmail.id] === opt.key;
                  const isBest = submitted && opt.score === 2;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setDecisions((d) => ({ ...d, [activeEmail.id]: opt.key }))
                      }
                      className={`w-full text-left px-4 py-3 rounded-xl border text-[13px] transition-colors ${
                        isBest
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                          : chosen
                            ? 'bg-[#F4F3FF] border-[#4C3EE8] text-[#101828]'
                            : 'bg-white border-[#EAECF0] text-[#344054] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <strong className="mr-2">{opt.key}.</strong>
                      {opt.text}
                    </button>
                  );
                })}
              </div>
            </div>

            {submitted ? (
              <div className="rounded-xl bg-[#F9FAFB] border border-[#EAECF0] p-4 text-[13px] text-[#344054]">
                <strong className="text-[#101828]">Ringkasan Pembahasan: </strong>
                {activeEmail.debrief}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
