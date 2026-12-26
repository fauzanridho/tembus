export const QUESTION_TYPE_LABELS: Record<string, string> = {
  single_choice: 'Pilihan Ganda',
  weighted_choice: 'Bobot 1–5 (TKP)',
  multi_select: 'Multi Jawaban',
  short_answer: 'Isian Singkat',
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dasar',
  medium: 'Menengah',
  hard: 'Lanjut',
};

export const TARGET_COLOR_STYLES: Record<
  string,
  {
    dot: string;
    bg: string;
    text: string;
    border: string;
    hex: string;
  }
> = {
  blue: {
    dot: 'bg-blue-500',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    hex: '#3B82F6',
  },
  amber: {
    dot: 'bg-amber-500',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    hex: '#F59E0B',
  },
  emerald: {
    dot: 'bg-emerald-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    hex: '#10B981',
  },
  teal: {
    dot: 'bg-teal-500',
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    hex: '#14B8A6',
  },
  indigo: {
    dot: 'bg-indigo-600',
    bg: 'bg-[#F4F3FF]',
    text: 'text-[#4C3EE8]',
    border: 'border-[#E0DEFF]',
    hex: '#4C3EE8',
  },
  purple: {
    dot: 'bg-purple-500',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    hex: '#A855F7',
  },
  rose: {
    dot: 'bg-pink-500',
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    border: 'border-pink-200',
    hex: '#EC4899',
  },
};

export function getTargetColor(color: string | null | undefined) {
  return TARGET_COLOR_STYLES[color ?? 'indigo'] ?? TARGET_COLOR_STYLES.indigo;
}

export function formatTimer(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const EXAM_MODE_LABELS: Record<string, string> = {
  study: 'Mode Belajar',
  tryout: 'Tryout',
  mistake_drill: 'Ulang Soal Salah',
};

export function formatRelativeTime(isoDate: string | Date | null | undefined): string {
  if (!isoDate) return 'Belum dikerjakan';
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return 'Belum dikerjakan';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} hari lalu`;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate: string | Date): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function slugifyTargetId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `custom-${slug || 'grup'}-${Math.random().toString(36).slice(2, 6)}`;
}

export const SIMULATOR_TYPE_LABELS: Record<string, string> = {
  kraepelin: 'Tes Koran Kraepelin',
  ielts_writing: 'Studio Writing IELTS',
  ielts_speaking: 'Simulasi Wawancara & Speaking',
  gba_memory: 'Tes Kognitif: Memori Pola',
  gba_stroop: 'Tes Kognitif: Reaksi Stroop',
  intray: 'Studi Kasus In-Tray',
};
