import type { ModuleDefinition, SimulatorDefinition } from '../lib/types';

export const MODULES: ModuleDefinition[] = [
  { id: 'twk', name: 'TWK (Wawasan Kebangsaan)', category: 'CPNS', scoringMode: 'binary', defaultMins: 10, description: 'Pancasila, UUD 1945, NKRI, integritas & bela negara.', icon: 'landmark' },
  { id: 'tiu-verbal', name: 'TIU / TPA Verbal', category: 'Kognitif & CPNS', scoringMode: 'binary', defaultMins: 10, description: 'Sinonim, antonim, analogi, dan penarikan kesimpulan silogisme.', icon: 'book-open' },
  { id: 'tiu-numerik', name: 'TIU / TPA Numerik', category: 'Kognitif & CPNS', scoringMode: 'binary', defaultMins: 12, description: 'Deret angka, aritmatika cepat, dan soal cerita kuantitatif.', icon: 'calculator' },
  { id: 'tiu-figural', name: 'TIU / TPA Figural', category: 'Kognitif & CPNS', scoringMode: 'binary', defaultMins: 10, description: 'Penalaran pola geometris, rotasi, dan deret gambar visual.', icon: 'shapes' },
  { id: 'tkp', name: 'TKP (Karakteristik Pribadi)', category: 'CPNS', scoringMode: 'weighted', defaultMins: 10, description: 'Pelayanan publik, jejaring kerja, anti-radikalisme (bobot 1–5).', icon: 'heart-handshake' },

  { id: 'shl-numerical', name: 'SHL Numerical Reasoning', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 12, description: 'Analisis tabel bisnis, margin, pertumbuhan YoY, dan rasio.', icon: 'bar-chart-3' },
  { id: 'shl-verbal', name: 'SHL Verbal Reasoning', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 10, description: 'Evaluasi pernyataan True / False / Cannot Say dari teks bisnis.', icon: 'file-text' },
  { id: 'akhlak', name: 'AKHLAK BUMN', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 8, description: 'Core values Amanah, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif.', icon: 'award' },
  { id: 'sjt-agility', name: 'SJT & Learning Agility', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 10, description: 'Situational Judgement Test & adaptabilitas di lingkungan kerja.', icon: 'compass' },
  { id: 'banking-tkt', name: 'TKT Perbankan & Kebanksentralan', category: 'Corporate & BUMN', scoringMode: 'binary', defaultMins: 10, description: 'Fungsi bank umum, BI/OJK, LDR, NPL, KPR, dan perbankan digital.', icon: 'building-2' },

  { id: 'toefl-structure', name: 'TOEFL Structure & Written Exp.', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 12, description: 'Tata bahasa akademik, sentence completion, dan error recognition.', icon: 'languages' },
  { id: 'toefl-reading', name: 'TOEFL Reading Comprehension', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 15, description: 'Bacaan akademik dengan split-screen passage & inferensi.', icon: 'book-marked' },
  { id: 'toefl-listening', name: 'TOEFL Listening (Audio)', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 12, description: 'Latihan menyimak percakapan & mini-talk via audio/Web Speech.', icon: 'headphones' },
  { id: 'ielts-reading', name: 'IELTS Academic Reading', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 15, description: 'True / False / Not Given, short answer, dan kosakata akademik.', icon: 'globe' },
  { id: 'toeic-business', name: 'TOEIC Business English', category: 'Bahasa Inggris', scoringMode: 'binary', defaultMins: 10, description: 'Bahasa Inggris korporat, email bisnis, dan memo perusahaan.', icon: 'briefcase' },

  { id: 'it-sql', name: 'Teknis IT: SQL & RDBMS', category: 'Teknis IT', scoringMode: 'binary', defaultMins: 12, description: 'JOIN, indexing, normalisasi, transaksi ACID, dan query analitik.', icon: 'database' },
  { id: 'it-netsec', name: 'Teknis IT: Jaringan & Security', category: 'Teknis IT', scoringMode: 'binary', defaultMins: 12, description: 'TCP/IP, OSI, HTTPS/TLS, OWASP, SQL Injection, dan enkripsi.', icon: 'shield-check' },
  { id: 'it-algosys', name: 'Teknis IT: Algoritma & System Design', category: 'Teknis IT', scoringMode: 'binary', defaultMins: 12, description: 'Kompleksitas Big-O, caching, load balancing, dan arsitektur core.', icon: 'cpu' },
];

export const SIMULATORS: SimulatorDefinition[] = [
  { id: 'kraepelin', name: 'Kraepelin / Pauli Digital', category: 'Psikotes Khusus', description: 'Tes koran penjumlahan cepat per kolom dengan grafik kecepatan & ketelitian.', icon: 'grid-3x3' },
  { id: 'ielts-ws', name: 'IELTS Writing & Speaking / HireVue', category: 'Bahasa Inggris', description: 'Studio esai dengan word counter & timer wawancara/speaking 30s→2m.', icon: 'mic' },
  { id: 'gba', name: 'Game-Based Assessment (GBA)', category: 'Psikotes Khusus', description: 'Mini-game memori pola (Matrix) & fleksibilitas kognitif (Stroop Test).', icon: 'gamepad-2' },
  { id: 'intray', name: 'In-Tray / Business Case Simulator', category: 'Corporate & BUMN', description: 'Simulasi kotak masuk email manajer untuk uji prioritas & keputusan.', icon: 'inbox' },
];
