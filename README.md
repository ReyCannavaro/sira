# SIRA (Socratic Interactive RPG Academy)

Platform belajar pemrograman interaktif berbasis gamifikasi RPG dengan tiga jalur pembelajaran: **Coastal Republic** (Web Development), **Data Highlands** (Python & Machine Learning), dan **Logic Citadel** (Algoritma & Computer Science).

## Fitur Utama

- **Adventure Map & Quest System**: Peta progresi berjenjang dengan code editor Monaco, test case runner, sistem hint, dan penilaian clean code terpisah untuk JavaScript dan Python.
- **Socratic AI Tutor**: Feedback otomatis berbasis konteks quest, kode siswa, error runtime, dan kebersihan kode yang menuntun lewat pertanyaan reflektif tanpa langsung membocorkan jawaban.
- **Isolated Code Execution**: Mendukung kontainer eksternal (Piston / Judge0) maupun sandbox WebAssembly bawaan (`quickjs-emscripten` untuk JavaScript dan worker `pyodide` terisolasi untuk Python).
- **Workshop Multi-Bahasa**: Editor HTML, CSS, JavaScript dengan live preview iframe terisolasi dan console capture, ditambah tab Python via Web Worker Pyodide di browser serta penyimpanan proyek ke Supabase.
- **Progresi RPG & Komunitas**: 18 badge SVG custom, streak heatmap 365 hari, level gating (Leaderboard terbuka di Lv. 10, buat Squad di Lv. 15, buat Sekolah di Lv. 25), serta ranking mingguan komunitas.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **Database & Auth**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL RPC & RLS)
- **Sandbox & Code Editor**: Monaco Editor, `quickjs-emscripten` (WASM JS), `pyodide` (WASM Python), Piston/Judge0 adapter
- **Validation & Testing**: Zod v4, Vitest, Playwright

## Struktur Direktori

```text
app/
  adventure/          Peta quest & halaman pengerjaan quest
  api/                Route Handlers (auth, quests, badges, communities, workshop, cron)
  community/          Halaman Squad dan Sekolah
  leaderboard/        Peringkat global (terbuka di Level 10)
  login/              Login & registrasi akun + Google OAuth
  onboarding/         Prologue & pemilihan Hero Class
  profile/            Profil publik, heatmap streak, badge, dan proyek
  settings/           Pengaturan profil, avatar, dan badge unggulan
  workshop/           Sandbox HTML/CSS/JS + Python
components/
  map/                Komponen peta Adventure modular
  navigation/         Navbar responsif
  quest/              Monaco wrapper, hasil test, Socratic feedback, EXP toast
  shared/             ProgressBar & StatusBadge
  workshop/           Editor workshop, Python panel, modal simpan, drawer proyek
lib/
  ai/                 Socratic AI Tutor (multi-provider, rate limit, cache, fallback)
  api/                Helper auth & response terstandar
  sandbox/            Sandbox WASM, remote adapter, dan clean-code analyzer
  supabase/           Server, browser, dan admin client
  validation/         Schema Zod terpusat
supabase/
  migrations/         Skema awal PostgreSQL + RLS + atomic RPC functions
  seed.sql            Data awal 3 region, badge, dan starter quests
tests/                Unit & integration tests (Vitest)
e2e/                  Smoke tests (Playwright)
docs/                 Roadmap teknikal & rencana overhaul UI/UX
```

## Setup Lokal

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Siapkan environment variables**:
   Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase serta variabel opsional (LLM & sandbox):
   ```bash
   cp .env.example .env.local
   ```

3. **Jalankan migrasi & seed database Supabase**:
   Jalankan file berikut secara berurutan di Supabase SQL Editor (atau via Supabase CLI):
   - `supabase/migrations/20261203000000_initial_schema.sql`
   - `supabase/migrations/20261203000001_atomic_rpc_and_weekly_reset.sql`
   - `supabase/seed.sql`

4. **Jalankan server development**:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

## Scripts & Pengujian

```bash
npm run dev          # Menjalankan development server
npm run lint         # Menjalankan ESLint
npm test             # Menjalankan unit & integration tests (Vitest)
npm run test:e2e     # Menjalankan smoke test browser (Playwright)
npm run build        # Build production Next.js
```

## Dokumentasi Pengembangan

- [TECHNICAL_ROADMAP.md](docs/TECHNICAL_ROADMAP.md): Audit arsitektur, keamanan, AI engine, dan checklist pengembangan.
- [DESIGN_OVERHAUL.md](docs/DESIGN_OVERHAUL.md): Audit UI/UX berbasis `antislop` beserta rencana penyempurnaan antarmuka.
- [DESIGN.md](DESIGN.md): Arah desain visual resmi (*Clean Minimalist Documentation Terminal*).
