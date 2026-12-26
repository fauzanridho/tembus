# Tembus — All-in-One Career & Recruitment Exam Prep Platform

**Tembus** adalah platform latihan terpadu berbasis **Next.js (App Router) + TypeScript + Tailwind CSS + Drizzle ORM + Neon PostgreSQL** untuk persiapan seleksi **ODP BUMN/Perbankan (BTN, Mandiri, BNI, BSI), CPNS (SKD & SKB IT), RBB BUMN, TOEFL/IELTS/TOEIC, SHL/SJT, hingga perusahaan multinasional (MNC/Consulting/Tech)**.

## Konsep Inti: One Bank, Many Targets
- **Master Bank Soal Terpusat (`questions` & `passages`):** Satu soal tidak pernah diduplikasi meski dipakai lintas instansi.
- **Target-First Grouping (`target_profiles` + `target_modules`):** Pilih **Bank BTN ODP IT**, **Bank Mandiri ODP IT**, **CPNS**, **RBB BUMN**, atau **MNC Global** — hanya modul dan simulator yang relevan yang tampil.
- **Fokus Satuan & Custom Grouping:** Bisa latihan 1 modul/paket saja (misal *Hanya SKD* atau *Hanya TOEFL*) atau membuat grup kombinasi sendiri lalu menyimpannya ke database.
- **Import Bank Soal Anti-Duplikat:** Mendukung *bulk import* JSON hasil olahan dari PDF/internet dengan `content_hash` (SHA-256) dan `source_batch`.

## Quick Start (Lokal / Antigravity)
1. Inisialisasi Next.js (jika belum ada `package.json`):
   ```bash
   npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
   ```
   *(Jika folder sudah berisi `src/` dan `docs/`, pilih untuk mempertahankan file yang ada atau salin kembali `src/db`, `src/lib`, `src/data`, dan `drizzle.config.ts`.)*
2. Install dependensi utama:
   ```bash
   npm install lucide-react recharts drizzle-orm @neondatabase/serverless dotenv
   npm install -D drizzle-kit tsx
   ```
3. Salin `.env.example` menjadi `.env.local` lalu isi `DATABASE_URL` dari dashboard **Neon PostgreSQL**.
4. Dorong skema ke Neon & jalankan seeder awal:
   ```bash
   npx drizzle-kit push
   npx tsx src/db/seed.ts
   ```
5. Jalankan dev server:
   ```bash
   npm run dev
   ```

## Panduan Build di Antigravity
Buka folder ini di Antigravity lalu arahkan agen untuk membaca `docs/BLUEPRINT.md` dan `src/db/schema.ts` sebagai acuan tunggal (*source of truth*) saat membangun halaman UI, Server Actions, API Routes, dan 4 Arena Simulator.
