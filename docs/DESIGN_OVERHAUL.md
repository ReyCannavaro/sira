# SIRA: UI/UX Audit & Design Overhaul Plan

Dokumen ini menganalisa ulang desain UI/UX **SIRA (Socratic Interactive RPG Academy)** secara menyeluruh menggunakan kerangka kerja **antislop** (`antislop-ui`, `antislop-human`, `antislop-copywriting`, `antislop-code`, dan `antislop-pixel`) dalam mode **DURING** sebagai panduan sebelum dan selama implementasi ulang UI.

> **Status Arah Desain (R-37)**: Arah desain telah ditetapkan bersama pemilik proyek di [DESIGN.md](../DESIGN.md) dengan gaya **Clean Minimalist Documentation Terminal** dan dial `ENERGY 1 / RHYTHM 2 / MOTION 1`.
>
> **Status Pengukuran Piksel (`antislop-pixel`)**: Belum dijalankan pada hasil render langsung karena belum ada screenshot, rekaman layar, atau live link yang diberikan. Seluruh rasio kontras di bawah dihitung langsung dari token hex kode sumber menggunakan `contrast-check.py`.

---

## Bagian 1: Audit Desain Saat Ini (Berbasis Bukti Kode)

### 1.1 Pola AI Slop Visual & Struktural (`antislop-ui`)

1. **Palet Default AI (Dark Navy + Cyan/Violet Gradient + Radial Orbs)**
   - `app/login/page.tsx` dan `app/onboarding/page.tsx` menumpuk gradien cyan-ke-violet (`#22D3EE` ke `#818CF8` / `#A78BFA`), `backdrop-filter: blur(...)`, grid/dot SVG background ber-opacity rendah, dan radial glowing orbs dekoratif di belakang konten (R-01, R-07).
   - **Fragmentasi warna permukaan**: alih-alih sistem surface yang konsisten, kode menggunakan banyak hex gelap yang saling berdekatan tanpa peran hierarki yang jelas: `#020810`, `#060810`, `#060C18`, `#07090F`, `#080E1C`, `#080F1C`, `#0A0E1A`, `#0A1220`, `#0B1524`, `#0D1526`, `#0F172A`, `#111D35`.
2. **Penumpukan Efek di Luar Dose Cap (R-10, R-12, R-13)**
   - `backdrop-filter: blur(...)` dipakai bersamaan pada navbar (`Navbar.tsx`), kartu login (`login/page.tsx`), dan backdrop modal (`community/page.tsx`, `workshop/page.tsx`), melebihi batas aksen 1-2 elemen (R-10).
   - Glow (`box-shadow` berwarna) dan dot animasi berulang (`pulse-glow`, `ring-pulse`, `inner-pulse`) dipakai di banyak komponen sekaligus (R-13, R-19). Dot indikator di `adventure/page.tsx` (header panel) dan `onboarding/page.tsx` (status kesulitan & badge header) berfungsi sebagai hiasan, bukan penanda status live (R-09, R-31).
3. **Garis Dekoratif & Tipografi Default (R-01, R-06)**
   - `CommunityCard` (`app/community/page.tsx`) dan daftar komunitas di `ProfileClient.tsx` memakai garis vertikal berwarna di sisi kiri (`borderLeft: 3px solid ...`) serta garis gradien tipis di atas kartu modal/panel sebagai hiasan semata.
   - Label kecil uppercase dengan `letterSpacing` lebar (`0.1em` hingga `0.22em`) muncul hampir di setiap blok kecil (`STATISTIK`, `TOTAL EXP`, `RADAR`, `SKILL`, `KESULITAN`, `PROGRESS REGION`).
   - `QuestEditorClient.tsx` baris 359 mengabaikan font sistem (`--font-inter` / `--font-geist-mono`) dan kembali ke `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`.
4. **Responsiveness Mobile Belum Selesai (R-03)**
   - Hanya `components/navigation/Navbar.tsx` yang memiliki media query mobile.
   - Halaman inti masih *hardcoded* untuk desktop:
     - `app/onboarding/page.tsx` (`gridTemplateColumns: "repeat(3, 1fr)"`, tanpa stack di layar kecil).
     - `app/adventure/page.tsx` (`flex` horizontal dengan sidebar `width: 284` tanpa breakpoint mobile).
     - `app/adventure/[region]/[quest]/QuestEditorClient.tsx` (panel kiri `width: 360` + editor dalam `height: 100vh`, tidak ada switcher tab mobile).
     - `app/profile/[username]/ProfileClient.tsx` (`gridTemplateColumns: '1fr 300px'` dan `minWidth: 280` di grid stat).
5. **Aset & Elemen yang Sudah Punya Karakter (Pertahankan & Perkuat)**
   - Peta SVG zigzag di `app/adventure/page.tsx` dengan garis progres `polyline` dan status node (`done`, `active`, `locked`).
   - `PentagonChart` di `app/onboarding/page.tsx` dan 14 badge SVG custom di `lib/badges.ts`.
   - Tata letak IDE split-pane di Quest Editor & Workshop.
   - Podium Top 3 di `app/leaderboard/page.tsx`.

---

### 1.2 Audit Aksesibilitas & Faktor Manusia (`antislop-human`)

#### A. Hasil Pengukuran Kontras WCAG 2.x (`contrast-check.py`)

Seluruh pasangan warna di bawah dicek langsung dari kode sumber menggunakan `contrast-check.py` (standar WCAG AA: teks normal minimal `4.5:1`, teks besar 18px+ minimal `3.0:1`):

| Pasangan Hex (Teks / Latar) | Lokasi Ditemukan | Rasio | Teks Normal | Teks Besar |
| :--- | :--- | :--- | :--- | :--- |
| `#1E2D42` / `#080E1C` | Label `SKILL`, `RADAR`, `KESULITAN` (`onboarding`), `ATAU` (`login`) | `1.38:1` | FAIL | FAIL |
| `#1E2D3D` / `#020810` | Tombol `LEWATI` di Prologue (`onboarding`) | `1.43:1` | FAIL | FAIL |
| `#263348` / `#0B1524` | `TOTAL EXP` (`leaderboard`), `Bergabung` (`ProfileClient`), `Ctrl+Enter` (`workshop`) | `1.44:1` | FAIL | FAIL |
| `#334155` / `#080F1C` | `PROGRESS REGION` (`adventure`), `Pyodide siap` / `OUTPUT` / `CONSOLE` (`workshop`) | `1.85:1` | FAIL | FAIL |
| `#3A4F6A` / `#0A0E1A` | `story_intro`, label `Hadiah EXP`, `Run`, `Reset` (`QuestEditorClient`) | `2.30:1` | FAIL | FAIL |
| `#3D5068` / `#080E1C` | Subjudul & label input (`login`), deskripsi hero & kesulitan (`onboarding`) | `2.34:1` | FAIL | FAIL |
| `#475569` / `#0D1526` | Link nav inaktif (`Navbar`), subjudul & legend (`adventure`), deskripsi (`community`) | `2.40:1` | FAIL | FAIL |
| `#64748B` / `#0D1526` | Subteks di `adventure`, `community`, `ProfileClient` | `3.83:1` | FAIL | PASS |
| `#5C7CA0` / `#0A1F10` | Teks feedback di `QuestEditorClient.tsx` | `3.98:1` | FAIL | PASS |
| `#B8860B` / `#120E00` | Teks hint di `QuestEditorClient.tsx` | `5.93:1` | PASS | PASS |
| `#94A3B8` / `#0D1526` | Teks sekunder (rekomendasi) | `7.11:1` | PASS | PASS |
| `#F1F5F9` / `#0D1526` | Heading & teks utama | `16.63:1` | PASS | PASS |

**Kesimpulan kontras**: Mayoritas label, placeholder, metadata, dan tombol sekunder saat ini berada di rentang `1.38:1` sampai `2.40:1`, jauh di bawah batas minimum WCAG AA (`4.5:1`).

#### B. Keyboard, Semantik Kontrol, & UI States (R-26, R-27, R-32, R-39)

1. **Kontrol Interaktif Memakai `<div>` Tanpa Keyboard Support**:
   - `Navbar.tsx`: logo (`div onClick`) dan profile pill (`div onClick`).
   - `onboarding/page.tsx`: `HeroCard` (`div onClick`).
   - `community/page.tsx`: `CommunityCard` (`div onClick`), toggle publik (`div onClick` tanpa `role="switch"` atau `aria-checked`).
   - `workshop/page.tsx`: toggle Auto-run & Project Publik (`div onClick`).
   - `leaderboard/page.tsx`: `EntryRow` (`div onClick`).
   - **Dampak**: tidak bisa dijangkau dengan `Tab`, tidak aktif dengan `Enter`/`Space`, dan tidak terbaca screen reader sebagai kontrol.
2. **Tombol Ikon Tanpa Accessible Name**:
   - Tombol Leaderboard, Settings, dan Hamburger di `Navbar.tsx`; tombol tutup/maximize/clear di `workshop/page.tsx`; tombol close modal di `community/page.tsx` belum memiliki `aria-label` dan `aria-hidden="true"` pada SVG ikonnya.
3. **Modal & Input Belum Mendukung Keyboard Standar**:
   - Modal (`CreateModal`, `JoinModal`, `SaveModal`, `ProjectsDrawer`) hanya menutup lewat klik backdrop, belum menangani tombol `Escape` maupun *focus trap* / mengembalikan fokus ke tombol pemicu.
   - Input form di `login/page.tsx`, `community/page.tsx`, `workshop/page.tsx`, dan `settings/page.tsx` memakai `<label>` tanpa atribut `htmlFor` yang terhubung ke `id` input, dan banyak memakai `outline: none` tanpa gaya `:focus-visible` yang teruji kontras `3:1`.
4. **Prologue & Motion (`prefers-reduced-motion`)**:
   - `Prologue` di `onboarding/page.tsx` berjalan otomatis tiap `2300ms` dan memblokir konten tanpa tombol kontrol jeda/lanjut/kembali yang jelas (R-39) dan tanpa menghormati `prefers-reduced-motion: reduce`.
5. **UI States & Redundansi Informasi**:
   - Loading state sebagian halaman hanya spinner/shimmer tanpa teks konteks yang jelas; error state di beberapa fetch (`workshop/page.tsx` ProjectsDrawer) diam-diam hanya `setLoading(false)` tanpa menampilkan pesan error + tombol coba lagi (R-27).
   - Di `ProfileClient.tsx`, ringkasan 6 statistik (`TOTAL EXP`, `STREAK`, `QUEST SELESAI`, `EXP MINGGU`, `CLEAN CODE`, `STREAK BEST`) diulang lagi pada panel `STATISTIK` di kolom kanan bawah.
   - Di `ProfileClient.tsx` baris 512, `formatExp(lvProg?.neededExp ?? 500 - (lvProg?.currentExp ?? 0))` keliru akibat prioritas operator (`??` vs `-`), sehingga menampilkan total `neededExp`, bukan sisa EXP yang dibutuhkan menuju level berikutnya.

---

### 1.3 Audit Copywriting & Konten (`antislop-copywriting`)

1. **Penggunaan Em Dash (`—`) yang Melanggar R-02**:
   - Ditemukan di `app/layout.tsx` (`"SIRA — Socratic Interactive RPG Academy"`), `app/adventure/layout.tsx`, `app/onboarding/layout.tsx`, `app/onboarding/page.tsx` (`"LANGKAH 1 DARI 1 — PILIH HERO CLASS"`), `app/workshop/page.tsx` (`"— ERROR"`, `"— belum disimpan"`), dan pesan `passed_dirty` di `app/api/quests/submit/route.ts`.
2. **Copy Gimmick & Label Kosong**:
   - `app/login/page.tsx` baris 420: `SIRA v2.0 · NEURAL NETWORK` tidak mencerminkan fitur aplikasi yang sebenarnya (R-36, R-38).
   - `app/onboarding/page.tsx` baris 471: `"LANGKAH 1 DARI 1"` tidak informatif karena memang hanya satu layar pilihan hero.
3. **Kontrol Mati (R-26, C-2)**:
   - `app/login/page.tsx`: tombol `"Lupa password?"` dan tombol OAuth `"GitHub"` tidak melakukan apa pun.
4. **Emoji Dekoratif di UI (R-04)**:
   - `QuestEditorClient.tsx`: memakai emoji literal (`⚡`, `💡 Hint`, `▶`) di UI meski sudah mengimpor ikon SVG `Zap`, `Lightbulb`, `Play`.

---

### 1.4 Audit Komentar Kode (`antislop-code`)

- Ditemukan komentar pemisah dekoratif bergaya AI (`/* ─── Types ── */`, `/* ─── Main Page ── */`, `{/* ── Topbar ── */}`, `/* ─── Avatar ───... */`) di `app/community/page.tsx`, `app/workshop/page.tsx`, dan `components/navigation/Navbar.tsx`.
- Ditemukan komentar yang mengulang baris kode (`// Load user`, `// Track perubahan`, `// Console listener`, `// Header`, `// Body`, `// List`) di `app/workshop/page.tsx` dan `app/community/page.tsx`.
- **Aturan Pembersihan (`antislop-code`)**: saat melakukan pembersihan komentar, ubah komentarnya saja dalam commit/PR terpisah tanpa menyentuh logika eksekusi; pertahankan komentar yang menjelaskan alasan non-obvious (seperti batas arsitektur, workaround SSR/hydration, atau aturan keamanan).

---

### 1.5 Kesiapan Verifikasi Piksel (`antislop-pixel`)

`antislop-pixel` berfungsi memverifikasi hasil render nyata (pixel diff, zoom `110%` dan `90%`, OCR text wrapping, dan inspeksi ikon SVG 4x) melalui `shots.py`, `measure.py`, `render.py`, atau `capture.py` + `spec.py`. Karena proyek belum dijalankan untuk pengambilan gambar terukur, audit ini baru mencakup level kode. Verifikasi piksel akan dijalankan sebagai gate wajib setelah refactor UI per halaman selesai (lihat Bagian 4).

---

## Bagian 2: Design Direction (Clean Minimalist Documentation Terminal)

### Design Read
> Reading this as: **Coding learning platform & RPG progression workspace** for **Indonesian developers and students**, in a **Clean Minimalist Documentation Terminal** style, dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

Spesifikasi lengkap arah visual berada di [DESIGN.md](../DESIGN.md). Ringkasan keputusan kuncinya:

### Identitas Visual yang Ditetapkan
Mengingat SIRA menggabungkan **code editor (IDE)**, **materi instruksi teknis**, dan **peta progresi RPG**, tema gelap tetap beralasan kuat secara fungsional (R-21: keterbacaan kode dan kenyamanan sesi belajar panjang), tetapi bergerak ke arah **terminal dokumentasi yang bersih, tenang, dan minimalis**:

1. **Konsep Motif Identitas ("Clean Minimalist Documentation Terminal")**
   - Surface graphite/charcoal matte yang solid dan netral (tanpa biru-ungu neon, tanpa kaca buram berlapis, tanpa orb melayang, tanpa grid dekoratif).
   - Hierarki berbasis kontras permukaan dan border hairline `1px`, bukan `box-shadow` besar atau glow di setiap komponen.
   - Warna region (`#2DD4BF` Coastal, `#A78BFA` Highlands, `#F59E0B` Citadel) dipakai khusus untuk **wayfinding dan penanda status progres**, bukan membanjiri seluruh elemen.

2. **Sistem Token Warna Terverifikasi WCAG AA (`contrast-check.py`)**
   - **Surfaces (netral, konsisten)**:
     - `--bg-canvas`: `#0B0D10` (dasar halaman)
     - `--bg-surface`: `#12161B` (kartu, panel utama)
     - `--bg-elevated`: `#191F26` (hover, popover, elemen aktif)
     - `--bg-inset`: `#080A0C` (editor, terminal output, input field)
     - `--border-subtle`: `#262D37` (pemisah struktural)
     - `--border-interactive`: `#5E6B7D` (`3.59:1` di `#0B0D10`, memenuhi batas non-text contrast `>= 3:1`)
   - **Teks (semua lolos >= 4.5:1 di `#0B0D10` dan `#12161B`)**:
     - `--text-primary`: `#F3F4F6` (`17.68:1` di `#0B0D10`, `16.50:1` di `#12161B`)
     - `--text-secondary`: `#C4CCD6` (`12.00:1` di `#0B0D10`, `11.20:1` di `#12161B`)
     - `--text-muted`: `#8E99A8` (`6.74:1` di `#0B0D10`, `6.29:1` di `#12161B`, `5.75:1` di `#191F26`), menggantikan seluruh hex `#1E2D42` sampai `#64748B` yang gagal WCAG.
   - **Core & Semantic Accents (R-29)**:
     - Primary Accent: `#2DD4BF` (`10.45:1` di `#0B0D10`, teks tombol `#080A0C` = `10.65:1`)
     - Region Coastal / Web: `#2DD4BF` (`9.76:1` di `#12161B`)
     - Region Highlands / ML: `#A78BFA` (`6.67:1` di `#12161B`)
     - Region Citadel / CS: `#F59E0B` (`8.46:1` di `#12161B`)
     - Success: `#34D399` (`9.45:1` di `#12161B`), Error: `#F87171` (`6.68:1` di `#1B1113`)

3. **Dose Caps & Tipografi (R-06, R-10, R-11, R-12, R-13, R-19)**
   - **Tipografi**: `Inter` untuk UI prose, instruksi quest, dan label; `Geist Mono` hanya untuk angka EXP/level, judul map/navigasi pendek, dan badge kode; `JetBrains Mono` khusus untuk editor kode & terminal console. Hentikan `letterSpacing` lebar (`>0.12em`) pada label mikro biasa.
   - **Glassmorphism**: maksimal 1 elemen (backdrop overlay modal/drawer saja). Navbar, kartu, dan sidebar solid matte.
   - **Glow**: maksimal 1 elemen fokus per layar (node quest aktif di peta Adventure); tombol dan kartu lain duduk rata tanpa neon glow.
   - **Motion (`MOTION 1`)**: hanya transisi hover/focus/tab yang fungsional dan cepat (`150ms`); matikan animasi berulang (`pulse-glow`, `ring-pulse`) pada elemen dekoratif, dan bungkus seluruh transisi dengan `prefers-reduced-motion: reduce`.

---

## Bagian 3: Rencana Eksekusi Overhaul UI/UX (Berbasis File)

### Tahap A: Fondasi Design System & Aksesibilitas Global
1. **Standarisasi Token di `app/globals.css` & `DESIGN.md`**
   - Konsolidasikan warna surface (`#0B0D10`, `#12161B`, `#191F26`, `#080A0C`), text (`--text-muted: #8E99A8`), radius (`6px`, `8px`, `12px`), dan focus ring global (`:focus-visible { outline: 2px solid #2DD4BF; outline-offset: 2px; }`).
   - Tambahkan base rule cursor: tombol dan link enabled menggunakan `cursor: pointer`, disabled menggunakan `cursor: not-allowed` (R-39).
   - Tambahkan `@media (prefers-reduced-motion: reduce)` global untuk menghentikan animasi non-esensial.
2. **Bersihkan Title & Metadata (R-02)**
   - Ubah `—` pada `title` di `app/layout.tsx`, `app/adventure/layout.tsx`, dan `app/onboarding/layout.tsx` menjadi `|` (misalnya `Adventure Map | SIRA`).
3. **Audit & Pembersihan `components/navigation/Navbar.tsx`**
   - Ubah logo dan profile pill dari `<div>` menjadi `<Link href="/adventure">` dan `<Link href="/profile">`.
   - Tambahkan `aria-label` pada tombol ikon Leaderboard (`"Leaderboard Global"`), Settings (`"Pengaturan Akun"`), dan tombol menu mobile (`aria-expanded`, `aria-controls`), serta tutup drawer mobile dengan tombol `Escape`.
   - Naikkan warna item nav inaktif dari `#475569` ke `#8E99A8` / `#C4CCD6` agar lolos `4.5:1`.

### Tahap B: Perbaikan Per Halaman

1. **Halaman Auth (`app/login/page.tsx`)**
   - Hapus orb mengambang berlebih, dot/grid background generik, dan footer fiktif `"SIRA v2.0 · NEURAL NETWORK"`.
   - Perbaiki seluruh label, placeholder, dan teks `"ATAU"` agar minimal memakai `#8E99A8` / `#C4CCD6`.
   - **Tangani Dead Controls (R-26)**:
     - Sambungkan `"Lupa password?"` ke alur `supabase.auth.resetPasswordForEmail()` dengan feedback inline yang jelas, atau sembunyikan sampai siap.
     - Sambungkan tombol `"GitHub"` ke `/api/auth/oauth/github` jika provider aktif di Supabase, atau hapus tombolnya agar tidak menjadi tombol mati.
   - Pastikan setiap `<input>` terhubung dengan `<label htmlFor="...">` dan error ditampilkan dengan ikon + teks (bukan warna saja).

2. **Halaman Onboarding (`app/onboarding/page.tsx`)**
   - **Prologue**: ganti auto-advance timer paksa menjadi kontrol manual (tombol `Lanjut` / `Lewati`, dukungan keyboard, dan indikator langkah yang terbaca kontras `>= 4.5:1`).
   - **Pemilihan Hero Class**:
     - Ubah grid `repeat(3, 1fr)` menjadi responsif (`grid-cols-1 md:grid-cols-3`) agar tidak terpotong di mobile.
     - Ubah `HeroCard` dari `<div onClick>` menjadi `<button type="button">` atau `<fieldset>` radio card dengan `aria-pressed` / `checked` dan focus ring terlihat.
     - Hapus label `"LANGKAH 1 DARI 1 — PILIH HERO CLASS"` beserta dot dekoratifnya; biarkan headline langsung menjelaskan tugasnya.
     - Naikkan seluruh label `#1E2D42` dan `#3D5068` (`SKILL`, `RADAR`, `KESULITAN`, deskripsi, `ComparisonTable`) ke `#8E99A8` / `#C4CCD6`.

3. **Halaman Adventure Map (`app/adventure/page.tsx`)**
   - Pertahankan **SVG Zigzag Map** dan hilangkan orb/dot animasi dekoratif berulang di header panel.
   - Jadikan node peta interaktif sebagai `<button>` dengan `aria-label` (misal `"Quest 3: Variabel Dasar, Status Aktif"`) agar bisa dinavigasi dengan `Tab` + `Enter`.
   - Buat layout responsif: pada mobile/tablet (`< 1024px`), sidebar kanan (`QuestPanel`, `QUEST AKTIF`, `PROGRESS REGION`) turun ke bawah atau menjadi drawer/sheet yang nyaman di layar sempit, dan area peta mendukung scroll horizontal yang mulus tanpa memotong halaman utama.
   - Tambahkan state error yang informatif (bukan hanya loading + empty) jika fetch quest gagal, lengkap dengan tombol `"Muat Ulang"`.

4. **Quest Editor (`app/adventure/[region]/[quest]/QuestEditorClient.tsx`)**
   - Terapkan font `--font-inter` untuk instruksi/UI dan `--font-jetbrains-mono` untuk kode/console.
   - Naikkan warna teks instruksi, `story_intro`, label `Output yang Diharapkan`, `Hadiah EXP`, dan body feedback dari `#3A4F6A` / `#5C7CA0` ke `#C4CCD6` / `#8E99A8`.
   - Ganti emoji literal (`⚡`, `💡`, `▶`) pada JSX dengan ikon Lucide (`Zap`, `Lightbulb`, `Play`) + `aria-hidden="true"`.
   - Hilangkan `—` pada `passed_dirty` feedback di `submit/route.ts`.
   - Tambahkan layout responsif untuk layar kecil (`< 900px`): tab switcher antara **Instruksi**, **Editor**, dan **Output** agar editor tetap luas dan tap target minimal `44px`.

5. **Workshop (`app/workshop/page.tsx`)**
   - Ganti emoji/simbol dan em dash (`— ERROR`, `— belum disimpan`) dengan label bersih (`ERROR`, `Belum disimpan`).
   - Naikkan kontras status bar (`Pyodide siap`, `Ctrl+Enter`, `OUTPUT`, `CONSOLE`) dari `#334155`/`#263348` ke `#8E99A8`.
   - Ubah `SaveModal` dan `ProjectsDrawer` agar mendukung `Escape`, `aria-modal="true"`, `role="dialog"`, dan fokus awal yang benar; tampilkan pesan error + tombol retry di `ProjectsDrawer` jika fetch gagal.
   - Ubah toggle `Auto` dan `Project Publik` menjadi `<button role="switch" aria-checked={...}>`.
   - Tambahkan tab responsif di mobile untuk berpindah antara **Editor** dan **Preview/Console**.

6. **Community, Leaderboard, Profile, & Settings**
   - **`app/community/page.tsx`**: ubah `CommunityCard` menjadi semantik interaktif yang keyboard-accessible, hapus `borderLeft` dekoratif atau ubah menjadi badge teks tipe komunitas (`Squad` / `Sekolah`), tambahkan `Escape` & `role="dialog"` pada modal, perbaiki kontras `#334155`/`#475569` ke `#8E99A8`.
   - **`app/leaderboard/page.tsx`**: ubah `EntryRow` menjadi `<Link href="/profile/...">` atau `<button>`, perbaiki kontras label `#263348` / `#334155` ke `#8E99A8`.
   - **`app/profile/[username]/ProfileClient.tsx`**:
     - Hilangkan duplikasi 6 kartu statistik (pertahankan di ringkasan header atau di sidebar, tidak keduanya).
     - Perbaiki bug hitung sisa EXP (`Math.max(0, (lvProg?.neededExp ?? 500) - (lvProg?.currentExp ?? 0))`).
     - Ganti `gridTemplateColumns: '1fr 300px'` dengan layout responsif 1 kolom di mobile.
     - Hindari `dangerouslySetInnerHTML` untuk ikon badge jika memungkinkan (render komponen React SVG terstruktur dari `BADGE_MAP[slug]`).
   - **`app/settings/page.tsx`**: pastikan semua field terhubung via `htmlFor`/`id`, state toggle punya `role="switch"` + `aria-checked`, dan alert sukses/gagal terbaca dengan ikon + teks kontras tinggi.

### Tahap C: Code Comment Hygiene (`antislop-code`)
- Lakukan satu pass khusus komentar saja (*tanpa mengubah kode eksekusi*):
  - Hapus header dekoratif (`/* ─── ... ── */`, `{/* ── ... ── */}`) di `app/community/page.tsx`, `app/workshop/page.tsx`, `components/navigation/Navbar.tsx`.
  - Hapus komentar yang mengulang kode (`// Load user`, `// Header`, `// Body`, `// List`, `// Footer`).
  - Pertahankan komentar yang menjelaskan kontrak API, keamanan, atau edge case bisnis.

---

## Bagian 4: Gerbang Verifikasi Akhir (`antislop` Delivery Gate & `antislop-pixel`)

Sebelum perubahan UI dinyatakan selesai, wajib lolos seluruh gerbang berikut:

1. **Contrast Gate (`antislop-human`)**:
   - Jalankan `contrast-check.py` pada setiap kombinasi warna teks/latar baru. Tidak boleh ada teks normal `< 4.5:1` atau batas kontrol `< 3.0:1`.
2. **Keyboard & Accessibility Click-Through (`antislop` R-32, R-35, R-39)**:
   - Navigasi penuh hanya dengan `Tab`, `Shift+Tab`, `Enter`, `Space`, dan `Escape` di `/login`, `/onboarding`, `/adventure`, `/adventure/[region]/[quest]`, `/workshop`, `/community`, `/leaderboard`, `/profile/[username]`, `/settings`.
   - Uji di viewport mobile `390px` (tanpa horizontal overflow, tap target `>= 44px`), tablet `768px`, dan desktop `1440px`.
3. **Pixel & Zoom Gate (`antislop-pixel`)**:
   - Ambil screenshot atau jalankan `antislop-pixel` (`capture.py` / `shots.py` + `render.py`) pada aplikasi lokal yang berjalan (`npm run dev`).
   - Pastikan `render.py` melaporkan `zoom check: clean` pada zoom `110%` dan `90%`.
   - Inspeksi 14 custom badge SVG dan PentagonChart pada pembesaran `4x` untuk ketajaman garis dan proporsi.
   - Simpan seluruh artefak inspeksi sementara hanya di `.antislop-pixel/`.
4. **Copy & Build Gate (`antislop-copywriting`, R-02, R-35)**:
   - Pastikan tidak ada karakter `—` pada copy UI maupun judul halaman, tidak ada tombol mati, dan `npm run build` + `npm run lint` lulus tanpa error.
