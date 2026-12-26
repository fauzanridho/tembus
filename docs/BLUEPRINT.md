# Blueprint Arsitektur Web Tembus (Next.js App Router + Neon)

## 1. Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS, `lucide-react`, `recharts`
- **Database:** Neon Serverless PostgreSQL
- **ORM:** Drizzle ORM (`src/db/schema.ts`)
- **Media:** Gambar figural/grafik disimpan di `public/images/questions/` (atau object storage saat skala besar); audio Listening memakai Web Speech API (`speechSynthesis`) dengan fallback `audio_url` MP3.

## 2. Struktur Halaman (`src/app/`)
1. `/` — **Hub Target & Grup:** Pemilih Target Instansi (Preset + Custom Group user). Memilih satu target otomatis memfilter daftar modul soal & simulator yang relevan. Ada tombol *Latihan Gabungan* dan *Simulasi Full Paket*.
2. `/modules` — **Katalog Semua Modul (Fokus Satuan):** Filter berdasarkan kategori (`CPNS`, `Kognitif & CPNS`, `Corporate & BUMN`, `Bahasa Inggris`, `Teknis IT`).
3. `/builder` — **Custom Group & Tryout Builder:** Centang kombinasi modul + simulator, jalankan tryout instan dengan durasi custom, atau simpan permanen ke tabel `target_profiles` (`is_custom = true`).
4. `/exam/[sessionId]` — **Unified Exam Engine:**
   - Mendukung **Mode Belajar** (pembahasan langsung) dan **Mode Tryout** (*countdown timer* ketat + navigasi nomor + flag ragu-ragu).
   - Mendukung 4 tipe soal: `single_choice`, `weighted_choice` (TKP bobot 1–5), `multi_select`, dan `short_answer`.
   - Mendukung bacaan *split-screen* (`passages`), tabel SHL, gambar (`image_url` di soal maupun opsi), SVG figural (`visual_svg`), potongan kode (`code_snippet`), dan audio Listening (`audio_script` / `audio_url`).
5. `/simulators` — **Arena Simulator Interaktif:**
   - `/simulators/kraepelin`: Kraepelin/Pauli Digital (kolom & durasi bisa diatur, input keyboard 0–9 & numpad, kurva kecepatan vs ketelitian dengan Recharts, simpan ke `simulator_logs`).
   - `/simulators/ielts`: IELTS Writing Task 1/2 Studio (live word counter + rubrik) & Speaking/HireVue Timer (30 detik persiapan → 2 menit bicara + panduan STAR).
   - `/simulators/gba`: Game-Based Assessment (Memory Sequence Matrix + Stroop Cognitive Reaction Speed).
   - `/simulators/intray`: In-Tray / E-Tray Email Priority & Business Case Simulator.
6. `/analytics` — **Dashboard Progres & Bank Kesalahan:**
   - KPI total sesi, soal dikerjakan, rata-rata akurasi, grafik akurasi per modul.
   - **Weakness Radar** sampai level `subtopic`.
   - **Bank Kesalahan (*Mistake Bank*):** Query dari `attempt_answers` (`is_correct = false`) untuk melatih ulang khusus soal yang pernah salah.
7. `/bank` — **Manajer Bank Soal:**
   - Form tambah soal manual.
   - **Bulk Import JSON** (otomatis hitung `content_hash` SHA-256 untuk mencegah duplikat dan melacak `source_batch`).
   - Filter/kelola berdasarkan `source_batch` dan `status` (`draft` / `published`).

## 3. API Routes / Server Actions yang Dibutuhkan
- `GET /api/targets` & `POST /api/targets` & `DELETE /api/targets/[id]` — Kelola preset & grup custom.
- `GET /api/questions?modules=a,b&status=published` — Ambil paket soal untuk Exam Engine.
- `POST /api/questions/import` — Bulk import array JSON dengan deduplikasi `content_hash`.
- `POST /api/attempts` — Simpan ringkasan `exam_attempts` + detail baris `attempt_answers` dalam satu transaksi.
- `GET /api/analytics/mistakes` — Ambil daftar soal yang paling sering salah dijawab user.
- `POST /api/simulators/log` — Simpan hasil Kraepelin, GBA, In-Tray, dan esai IELTS.

## 4. Standar Format Import JSON Soal (Pipeline Olah Soal)
Saat mengolah soal baru dari PDF/internet, gunakan format array JSON berikut (lihat contoh lengkap di `src/data/seed-questions.json`):
```json
[
  {
    "module": "it-sql",
    "subtopic": "JOIN & Aggregations",
    "difficulty": "medium",
    "question_type": "single_choice",
    "source_batch": "odp-it-2026-batch1",
    "prompt": "Teks pertanyaan...",
    "code_snippet": null,
    "image_url": null,
    "visual_svg": null,
    "passage_id": null,
    "audio_script": null,
    "options": [
      { "key": "A", "text": "Opsi A", "score": 0, "image_url": null },
      { "key": "B", "text": "Opsi B", "score": 5, "image_url": null }
    ],
    "correct_key": "B",
    "answer_meta": null,
    "explanation": "Pembahasan lengkap...",
    "tags": ["sql", "rdbms"]
  }
]
```
