import type { ModuleDefinition, SimulatorDefinition } from '../lib/types';

export const MODULES: ModuleDefinition[] = [
  { id: 'twk', name: 'Wawasan Kebangsaan (TWK)', category: 'CPNS', scoringMode: 'binary', defaultMins: 10, description: 'Nasionalisme, integritas, bela negara, empat konsensus kebangsaan (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika), dan Bahasa Indonesia.', icon: 'landmark' },
  { id: 'tiu-verbal', name: 'Penalaran Verbal (TIU)', category: 'Kognitif & CPNS', scoringMode: 'binary', defaultMins: 10, description: 'Silogisme (deduktif), penalaran induktif (pola & generalisasi), serta penalaran analitis berbasis syarat dan batasan.', icon: 'book-open' },
  { id: 'tiu-numerik', name: 'Penalaran Numerik (TIU)', category: 'Kognitif & CPNS', scoringMode: 'binary', defaultMins: 12, description: 'Berhitung, deret angka, perbandingan kuantitatif (2–3 data), dan soal cerita.', icon: 'calculator' },
  { id: 'tiu-figural', name: 'Penalaran Figural (TIU)', category: 'Kognitif & CPNS', scoringMode: 'binary', defaultMins: 10, description: 'Serial (deret gambar), analogi hubungan antar-gambar, dan penalaran matriks multi-perspektif.', icon: 'shapes' },
  { id: 'tkp', name: 'Karakteristik Pribadi (TKP)', category: 'CPNS', scoringMode: 'weighted', defaultMins: 10, description: 'Pelayanan publik, jejaring kerja, sosial budaya, adaptasi TIK secara etis, profesionalisme, dan anti radikalisme (skala 1–5).', icon: 'heart-handshake' },

  { id: 'shl-numerical', name: 'SHL Numerik', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 12, description: 'Analisis tabel bisnis, rasio keuangan, dan pertumbuhan data.', icon: 'bar-chart-3' },
  { id: 'shl-verbal', name: 'SHL Verbal', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 10, description: 'Evaluasi pernyataan Benar, Salah, atau Tidak Dapat Disimpulkan.', icon: 'file-text' },
  { id: 'akhlak', name: 'Core Values AKHLAK', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 8, description: 'Penerapan nilai Amanah, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif.', icon: 'award' },
  { id: 'sjt-agility', name: 'Situational Judgement (SJT)', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 10, description: 'Pengambilan keputusan kerja dan ketangkasan belajar di situasi nyata.', icon: 'compass' },
  { id: 'banking-tkt', name: 'Pengetahuan Perbankan (TKT)', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 10, description: 'Dasar perbankan konvensional & syariah (akad), rasio kesehatan bank, BI, OJK, dan produk digital.', icon: 'building-2' },
  { id: 'regulasi-keuangan', name: 'Kebanksentralan BI, OJK & LPS', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 12, description: 'Mandat BI, kebijakan moneter, QRIS/BI-FAST, BSPI 2030, Proyek Garuda, sektor jasa keuangan OJK, dan penjaminan LPS (UU P2SK).', icon: 'landmark' },

  { id: 'toefl-structure', name: 'TOEFL Structure', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 12, description: 'Tata bahasa akademik, pelengkapan kalimat, dan analisis struktur.', icon: 'languages' },
  { id: 'toefl-reading', name: 'TOEFL Reading', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 15, description: 'Pemahaman bacaan akademik, ide pokok, dan kosakata konteks.', icon: 'book-marked' },
  { id: 'toefl-listening', name: 'TOEFL Listening', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 12, description: 'Latihan menyimak percakapan pendek dan paparan materi audio.', icon: 'headphones' },
  { id: 'ielts-reading', name: 'IELTS Reading', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 15, description: 'Latihan True/False/Not Given dan isian singkat berbasis teks.', icon: 'globe' },
  { id: 'toeic-business', name: 'TOEIC Bisnis', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 10, description: 'Memo internal, korespondensi kantor, dan tata bahasa korporat.', icon: 'briefcase' },

  { id: 'it-sql', name: 'SQL & Basis Data', category: 'Teknis IT', scoringMode: 'binary', defaultMins: 12, description: 'JOIN, agregasi, indexing, normalisasi, dan transaksi ACID.', icon: 'database' },
  { id: 'it-netsec', name: 'Jaringan & Keamanan Siber', category: 'Teknis IT', scoringMode: 'binary', defaultMins: 12, description: 'TCP/IP, HTTPS/TLS, pencegahan OWASP, dan autentikasi modern.', icon: 'shield-check' },
  { id: 'it-algosys', name: 'Algoritma & Arsitektur Sistem', category: 'Teknis IT', scoringMode: 'binary', defaultMins: 12, description: 'Kompleksitas Big-O, skalabilitas, caching, dan pemulihan bencana.', icon: 'cpu' },
];

export const SIMULATORS: SimulatorDefinition[] = [
  { id: 'kraepelin', name: 'Tes Koran Kraepelin', category: 'Psikotes Khusus', description: 'Latihan penjumlahan cepat beruntun dengan grafik kecepatan dan ketelitian.', icon: 'grid-3x3' },
  { id: 'ielts-ws', name: 'Studio Writing & Wawancara', category: 'Bahasa Inggris', description: 'Latihan esai berwaktu dengan penghitung kata serta simulasi bicara STAR.', icon: 'mic' },
  { id: 'gba', name: 'Tes Kognitif Interaktif (GBA)', category: 'Psikotes Khusus', description: 'Latihan memori pola spasial dan kecepatan respons warna Stroop.', icon: 'gamepad-2' },
  { id: 'intray', name: 'Studi Kasus In-Tray', category: 'Corporate & BUMN', description: 'Simulasi pengelolaan kotak masuk manajer untuk melatih skala prioritas.', icon: 'inbox' },
];
