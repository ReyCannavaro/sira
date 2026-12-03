# SIRA — Technical Development Roadmap (Target: 9.5+/10)

Dokumen ini berisi rencana pengembangan teknikal terstruktur untuk meningkatkan kualitas keamanan, arsitektur, kecerdasan AI, integritas data, dan *engineering quality* proyek **SIRA (Socratic Interactive RPG Academy)**.

---

## Ringkasan Audit Awal

| Aspek | Kondisi Saat Ini | Target 9.5+/10 |
| :--- | :--- | :--- |
| **Socratic AI** | `buildFeedback()` di `app/api/quests/submit/route.ts` masih memakai 4 string statis (`if/else`) | LLM Socratic Tutor kontekstual (pertanyaan penuntun tanpa membocorkan jawaban) + fallback deterministik + rate limit |
| **Eksekusi Kode & Keamanan** | Server menjalankan Python via `child_process.exec` dan JS via `vm`; `validator_code` terkirim ke client | Sandbox terisolasi penuh untuk grading; Pyodide Web Worker untuk preview client; `validator_code` hanya di server |
| **Integritas Game Economy** | Celah `+25 EXP` farming saat retry, `streaks` upsert menimpa data harian, badge region menghitung total attempt | Aturan reward idempoten/anti-farming, atomic DB RPC untuk stats/streak/community, perhitungan badge berbasis `quest_id` unik |
| **Arsitektur & Performa** | Logika UI/state menumpuk di page 500–800 baris, folder `components/*` kosong, query berulang di `proxy.ts` | Komponen modular, Server Component data fetching, validasi `zod` di semua API route, dynamic `next.config.ts` |
| **Testing & DevOps** | Belum ada test otomatis, `supabase/migrations` belum di repo, `README.md` masih template | Unit + integration + E2E smoke test, skema SQL/RLS versioned, dokumentasi arsitektur lengkap |

---

## Fase 1 — Critical Fixes & Security Hardening (Prioritas P0)

Fokus fase ini adalah menutup celah keamanan kritis dan memperbaiki bug fungsional yang langsung memengaruhi kebenaran aplikasi.

### 1.1 Tutup Kebocoran `validator_code` ke Client
- **Lokasi**: `app/adventure/[region]/[quest]/page.tsx`
- **Masalah**: Query mengambil `validator_code` lalu melempar seluruh objek `questData` sebagai props ke Client Component `QuestEditorClient`, sehingga logika validator & kunci test ikut terserialisasi ke browser.
- **Tindakan**:
  - Hapus `validator_code` dari `.select(...)` di `app/adventure/[region]/[quest]/page.tsx`.
  - Pastikan `validator_code` hanya dibaca di server pada `app/api/quests/submit/route.ts` (dan pastikan RLS Supabase membatasi akses kolom/tabel sensitif jika client melakukan query langsung).

### 1.2 Perbaiki Bug Rekursi di `pyodide-worker.js`
- **Lokasi**: `public/pyodide-worker.js`
- **Masalah**: Fungsi lokal `async function loadPyodide()` menimpa (*shadowing*) fungsi global `loadPyodide` yang dimuat oleh `importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js')`. Pemanggilan `await loadPyodide(...)` di dalamnya memanggil dirinya sendiri dan mengembalikan `null` saat `loading === true`.
- **Tindakan**:
  - Ubah nama fungsi lokal menjadi `initPyodide()` dan panggil `globalThis.loadPyodide({ indexURL: ... })`.
  - Tangani error inisialisasi dengan mereset `loading = false` agar worker bisa retry jika gagal.
  - Di `app/adventure/[region]/[quest]/QuestEditorClient.tsx`, sambungkan tombol **Run** untuk quest Python ke Pyodide Worker (atau endpoint eksekusi terisolasi) agar tidak sekadar menampilkan teks statis.

### 1.3 Perbaiki Sandbox `iframe`, Upload Avatar, & OAuth Callback
- **Workshop `iframe`** (`app/workshop/page.tsx`):
  - Ubah `sandbox="allow-scripts allow-same-origin"` menjadi `sandbox="allow-scripts"` agar kode preview user tidak berbagi origin dengan aplikasi utama.
- **Upload Avatar** (`app/api/profile/avatar/route.ts`):
  - Ganti pengecekan `file.type.startsWith('image/')` (yang meloloskan `image/svg+xml` / risiko Stored XSS) dengan allowlist ketat: `image/png`, `image/jpeg`, `image/webp`.
  - Validasi ekstensi file berdasarkan MIME type yang diizinkan, bukan memercayai ekstensi mentah dari `file.name`.
- **OAuth Open Redirect** (`app/api/auth/callback/route.ts`):
  - Validasi parameter `redirect_to` agar hanya mengizinkan path internal relatif (harus diawali `/`, tidak boleh diawali `//`, dan tidak mengandung protokol). Fallback aman ke `/adventure`.

### 1.4 Perbaiki Bug Game Economy & Badge
- **EXP Farming saat Retry** (`app/api/quests/submit/route.ts`):
  - Pindahkan bonus `+25` clean code agar tidak terus diberikan pada setiap submission ulang. Bonus hanya boleh diberikan jika sebelumnya user belum pernah mendapatkan status `passed_clean` untuk `quest_id` tersebut.
- **Streak Harian Ter-overwrite** (`app/api/quests/submit/route.ts` — `updateStreak`):
  - `streaks.upsert({ quests_done: 1, exp_earned: exp })` menimpa progres di hari yang sama. Ganti dengan PostgreSQL RPC yang melakukan `quests_done = streaks.quests_done + 1` dan `exp_earned = streaks.exp_earned + exp`.
- **Duplikasi Hitungan Badge Region** (`app/api/badges/award/route.ts`):
  - Saat ini `coastal`, `highlands`, dan `citadel` dihitung dari jumlah baris `quest_attempts` yang lolos, sehingga 1 quest yang disubmit 40 kali bisa memicu badge region.
  - Filter berdasarkan **`quest_id` unik** (`Set<string>`) per `learning_path`.

**Definition of Done Fase 1**:
- `validator_code` tidak muncul di payload RSC/network halaman quest.
- Python di `/workshop` dan tombol Run Python di quest berjalan normal lewat Pyodide Worker.
- Retry quest tidak lagi menambah EXP berulang; badge region hanya bertambah untuk quest unik; streak harian terakumulasi dengan benar.

---

## Fase 2 — Core AI (Socratic Engine) & Isolated Code Execution (Prioritas P1)

Fokus fase ini adalah merealisasikan klaim utama produk ("Socratic Interactive RPG Academy") dan menghilangkan eksekusi kode berbahaya di server Next.js.

### 2.1 Implementasi Real Socratic AI Tutor
- **Lokasi target**: `lib/ai/socratic.ts` (baru) & integrasi di `app/api/quests/submit/route.ts`
- **Arsitektur**:
  1. Trigger LLM hanya ketika user membutuhkan bimbingan (`syntax_error`, `logic_error`, atau `passed_dirty`) — tidak perlu memanggil LLM jika kode sudah `passed_clean`.
  2. Kirim konteks terstruktur ke LLM:
     - Judul & instruksi quest (`instructions`)
     - Bahasa pemrograman (`javascript` | `python`)
     - Kode yang dikirim user (`submitted_code`, dibatasi panjangnya)
     - Ringkasan test case gagal (`input`, `expected`, `actual`, `error`)
     - Skor/temuan clean code (`clean_code_score`)
  3. Terapkan **System Prompt Socratic** yang ketat:
     - Gunakan bahasa Indonesia yang ramah dan ringkas sesuai persona mentor RPG.
     - **Dilarang memberikan solusi kode jadi** atau menulis ulang jawaban yang benar.
     - Fokus pada 1–2 pertanyaan reflektif atau petunjuk terarah untuk membantu user menemukan kesalahannya sendiri.
  4. Tambahkan **Timeout + Fallback Deterministik** (kembali ke feedback rule-based yang diperkaya detail error) bila provider LLM mengalami gangguan/timeout.
  5. Terapkan **Rate Limiting** per `user_id` (misalnya maksimal N kali evaluasi AI per menit) dan caching sederhana untuk kombinasi `(quest_id, normalized_error)` agar biaya API terkendali.

### 2.2 Isolated Code Execution Sandbox
- **Lokasi**: `app/api/quests/execute/route.ts`, `app/api/quests/submit/route.ts`
- **Masalah**: `child_process.exec` untuk Python dan Node `vm` untuk JS tidak aman terhadap *sandbox escape*, *infinite loop* memory exhaustion, atau akses environment variable server, serta tidak kompatibel dengan serverless runtime tanpa Python binary.
- **Opsi Solusi (pilih salah satu sesuai target deployment)**:
  - **Opsi A (Direkomendasikan untuk Cloud/Vercel)**: Integrasikan sandbox eksekusi eksternal seperti **Judge0 / Piston API** (self-hosted di VPS/Docker) atau **Vercel Sandbox / Cloudflare Worker isolate**, lengkap dengan batas CPU time, memory limit, dan tanpa akses jaringan.
  - **Opsi B (Client + Signed Execution untuk skenario ringan)**: Jalankan validasi di isolated worker environment khusus yang terpisah dari proses aplikasi utama dan `SUPABASE_SERVICE_ROLE_KEY`.
- **Perbaikan Analyzer Clean Code untuk Python**:
  - Di `calcCleanCodeScore()`, tambahkan analyzer khusus Python (saat ini kedalaman *nesting* hanya menghitung karakter `{}` yang tidak relevan untuk Python). Evaluasi kedalaman indentasi blok, panjang baris/fungsi, dan konvensi penamaan variabel.

**Definition of Done Fase 2**:
- Tidak ada `child_process.exec` maupun Node `vm` di API route Next.js untuk menjalankan kode user.
- `socratic_feedback` benar-benar dihasilkan oleh LLM berbasis kode & error spesifik user, dengan fallback aman jika API AI gagal.

---

## Fase 3 — Data Integrity, Arsitektur Kode, & Performa (Prioritas P2)

Fokus fase ini adalah menjaga konsistensi database pada kondisi konkurensi tinggi, merapikan struktur kode, dan mempercepat navigasi.

### 3.1 Atomic Database Operations (PostgreSQL RPC / Triggers)
- Buat fungsi RPC di Supabase PostgreSQL untuk menggantikan pola *read-modify-write* di JavaScript:
  1. `record_quest_completion(...)`: atomik mencatat attempt, memperbarui `total_exp`, `current_level`, `weekly_exp`, `quests_completed`, `clean_code_avg`, `hints_used_total`, serta atribut RPG (`str_score`, `int_score`, `agi_score` sesuai region/kecepatan/kebersihan kode).
  2. `upsert_daily_streak(...)`: atomik meng-increment `quests_done` dan `exp_earned` per hari serta menghitung ulang `current_streak` dan `longest_streak`.
  3. `update_community_weekly_exp(...)`: saat user mendapat EXP, ikut memperbarui `weekly_exp_contribution` di `community_members` dan `weekly_exp_total` di `communities`.
  4. `join_community(...)`: atomik insert anggota baru + increment `member_count` (atau jadikan trigger `AFTER INSERT/DELETE` pada `community_members`).
- Tambahkan scheduled job (`pg_cron` atau cron route terproteksi secret) untuk mereset `weekly_exp` / `weekly_exp_total` dan menghitung `squad_war_rank` tiap minggu.

### 3.2 Validasi Input Terpusat dengan Zod
- Manfaatkan `zod` (sudah ada di `package.json`) di `lib/validation/`:
  - Buat schema validasi untuk seluruh endpoint (`auth/register`, `auth/login`, `quests/submit`, `quests/execute`, `communities`, `communities/join`, `workshop/projects`, `profile/me`, `profile/hero-class`, `profile/badges/featured`).
  - Buat `lib/env.ts` untuk memvalidasi seluruh environment variables wajib (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan API key AI) saat runtime/build.

### 3.3 Refactoring Komponen & Optimasi Next.js
- **Modularisasi UI**:
  - Pecah `app/adventure/page.tsx` (680 baris) ke `components/map/` (`RegionMap.tsx`, `QuestPanel.tsx`, `ActiveQuestCard.tsx`, `RegionTabs.tsx`).
  - Pecah `app/adventure/[region]/[quest]/QuestEditorClient.tsx` (577 baris) ke `components/quest/` (`MonacoCodeEditor.tsx`, `TestResultsList.tsx`, `SocraticFeedbackCard.tsx`, `ExpRewardToast.tsx`).
  - Pecah `app/workshop/page.tsx` (795 baris) ke `components/workshop/` (`WebCodeEditor.tsx`, `PythonWorkshopPanel.tsx`, `SaveProjectModal.tsx`, `ProjectsDrawer.tsx`).
  - Migrasikan inline `style={{ ... }}` yang berulang ke utility Tailwind & design tokens di `app/globals.css`.
- **Optimasi Fetching & Middleware (`proxy.ts`)**:
  - Ubah `app/adventure/page.tsx` menjadi Server Component (atau prefetch data awal di server) agar tidak perlu fetch berurutan dari browser setelah halaman tampil.
  - Kurangi query database berulang di `proxy.ts` (saat ini melakukan `getUser()` + `profiles` + `user_stats` per request pada rute tertentu) dengan memindahkan pengecekan level-gate/onboarding non-auth ke Server Component atau menyimpan flag ringkas di session/metadata.
- **Konfigurasi Dinamis** (`next.config.ts`):
  - Ambil hostname Supabase `images.remotePatterns` dari `process.env.NEXT_PUBLIC_SUPABASE_URL` alih-alih hardcode domain project tertentu.

**Definition of Done Fase 3**:
- Semua operasi EXP, streak, dan community membership bersifat atomik di database.
- Seluruh API route memvalidasi input menggunakan schema Zod.
- Tidak ada lagi file UI monolitik >400 baris dengan komponen inline menumpuk; folder `components/*` terstruktur rapi.

---

## Fase 4 — Testing, Reproducibility, & Dokumentasi (Prioritas P3)

Fokus fase ini adalah memastikan proyek mudah diverifikasi, aman saat refactor, dan siap dipresentasikan ke juri/recruiter.

### 4.1 Automated Testing Suite
- **Unit Tests (Vitest)**:
  - `lib/utils/level.ts`: kalkulasi level, progress bar, boundary EXP (`0`, `499`, `500`, negatif), dan `LEVEL_GATES`.
  - `calcCleanCodeScore()` (JS & Python): skenario kode bersih, nesting dalam, nama variabel pendek, panjang baris.
  - `lib/badges.ts`: verifikasi kondisi unlock seluruh 14 badge.
  - Validator Zod schemas & sanitasi `redirect_to`.
- **Integration / API Tests**:
  - Flow `POST /api/quests/submit`: first pass vs retry (anti-farming), hint penalty, level-up, streak accumulation.
  - Flow `POST /api/badges/award`: memastikan pengulangan quest yang sama tidak memicu badge region.
  - Flow `POST /api/communities/join`: kode valid/invalid, duplicate join protection.
- **E2E Smoke Test (Playwright)**:
  - Login → Onboarding pilih Hero Class → Buka Adventure Map → Jalankan & submit quest → Simpan proyek di Workshop.

### 4.2 Database Migrations & Documentation
- Tambahkan direktori `supabase/migrations/` berisi skema tabel (`profiles`, `user_stats`, `regions`, `quests`, `quest_attempts`, `badges`, `user_badges`, `communities`, `community_members`, `streaks`, `workshop_projects`), Row Level Security (RLS) policies, indexes, dan fungsi RPC.
- Tambahkan script `seed` untuk region, quest awal, dan 14 badge agar siapa pun bisa menjalankan proyek dari nol secara lokal.
- Perbarui `README.md` agar mencakup:
  - Deskripsi konsep SIRA & arsitektur sistem (diagram alur Socratic AI + Sandbox).
  - Tech stack & struktur folder.
  - Panduan setup lokal (`.env.example`, migrasi Supabase, menjalankan dev server & tests).
- Tambahkan GitHub Actions workflow (`.github/workflows/ci.yml`) untuk menjalankan `tsc --noEmit`, `eslint`, dan test suite otomatis di setiap push/PR.

---

## Checklist Progress Keseluruhan

- [ ] **P0**: Hapus `validator_code` dari client props halaman quest
- [ ] **P0**: Perbaiki shadowing `loadPyodide` di `public/pyodide-worker.js` + aktifkan Run Python di quest
- [ ] **P0**: Perketat `iframe` sandbox Workshop, MIME upload avatar, & validasi `redirect_to` OAuth
- [ ] **P0**: Tutup celah `+25 EXP` farming, fix streak accumulation, & fix unique `quest_id` pada badge region
- [ ] **P1**: Implementasi Socratic AI Tutor (LLM + prompt pedagogis + fallback + rate limit)
- [ ] **P1**: Ganti `exec`/`vm` di server dengan isolated execution sandbox + analyzer clean code Python
- [ ] **P2**: Pindahkan mutasi stats/streak/community ke PostgreSQL RPC atomik + weekly reset job
- [ ] **P2**: Terapkan validasi `zod` di seluruh API routes & validasi `env`
- [ ] **P2**: Refactor halaman besar ke `components/*`, optimasi `proxy.ts`, & ubah `/adventure` ke Server Component
- [ ] **P3**: Tambahkan Vitest + Playwright, `supabase/migrations/`, `.env.example`, CI workflow, & `README.md` lengkap
