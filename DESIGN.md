# SIRA Design Direction

Reading this as: **Coding learning platform & RPG progression workspace** for **Indonesian developers and students**, in a **Clean Minimalist Documentation Terminal** style, dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

## Personality & Identity

- **Voice**: tenang, presisi, teknis, dan bersahabat seperti dokumentasi developer yang rapi dengan sentuhan progresi RPG yang fungsional (bukan kostum neon/cyberpunk).
- **Theme (R-21)**: Dark mode tetap menjadi tema utama karena aplikasi berpusat pada code editor, terminal output, dan pembacaan instruksi teknis dalam sesi belajar panjang.
- **Identity Motif**:
  - Tata letak bertipe *manual dokumentasi + terminal* dengan border hairline `1px` yang tegas, permukaan matte solid, dan hierarki tipografi yang jelas.
  - Penanda progresi RPG (peta Adventure zigzag, node status, badge SVG, dan level gate) tampil tenang di atas kanvas netral tanpa latar belakang grid/orb dekoratif.
  - **One deliberate accent**: warna aksen utama (`#2DD4BF` Terminal Teal) dipakai hanya pada aksi primer, item navigasi aktif, dan indikator fokus.

## Color Palette (Terverifikasi WCAG 2.x)

Batas palet aktif sesuai R-29: netral berbasis graphite/charcoal + maksimal 3 warna semantik/aksen.

### Neutrals & Surfaces
- `--bg-canvas`: `#0B0D10` (dasar halaman)
- `--bg-surface`: `#12161B` (panel, kartu, modal)
- `--bg-elevated`: `#191F26` (hover state, popover, bar aktif)
- `--bg-inset`: `#080A0C` (editor kode, terminal output, input field)
- `--border-subtle`: `#262D37` (pemisah struktural antar panel)
- `--border-interactive`: `#5E6B7D` (`3.59:1` di `#0B0D10`, batas input & tombol outline agar lolos WCAG 1.4.11 >= 3:1)

### Text Hierarchy (Semua >= 4.5:1)
- `--text-primary`: `#F3F4F6` (`17.68:1` di `#0B0D10`, `16.50:1` di `#12161B`)
- `--text-secondary`: `#C4CCD6` (`12.00:1` di `#0B0D10`, `11.20:1` di `#12161B`)
- `--text-muted`: `#8E99A8` (`6.74:1` di `#0B0D10`, `6.29:1` di `#12161B`, `5.75:1` di `#191F26`)

### Core & Semantic Accents
- `--accent-primary`: `#2DD4BF` (`10.45:1` di `#0B0D10`, teks tombol `#080A0C` = `10.65:1`)
- `--region-coastal`: `#2DD4BF` (Web Development / Coastal Republic)
- `--region-highlands`: `#A78BFA` (`6.67:1` di `#12161B`, Machine Learning / Data Highlands)
- `--region-citadel`: `#F59E0B` (`8.46:1` di `#12161B`, Computer Science / Logic Citadel)
- `--status-success`: `#34D399` (`9.45:1` di `#12161B`)
- `--status-error`: `#F87171` (`6.68:1` di `#1B1113`)

## Typography & Hierarchy

- **UI & Prose**: `Inter` (`--font-inter`) untuk judul halaman, instruksi quest, deskripsi komunitas, form, dan tombol umum.
- **Technical Labels & RPG Numerals**: `Geist Mono` (`--font-geist-mono`) hanya untuk nilai angka (`EXP`, `Lv.10`, peringkat, kode undangan) dan nama brand `SIRA`. Hindari `letter-spacing` ekstrem pada label kecil biasa.
- **Code & Terminal**: `JetBrains Mono` (`--font-jetbrains-mono`) khusus untuk editor Monaco/Workshop, output console, dan potongan expected output.

## Layout, Rhythm, & Dose Caps

- **No Decorative AI Tells**:
  - Tidak ada gradien cyan-ungu pada tombol atau heading.
  - Tidak ada radial glowing orbs, dot-grid stock pattern, atau garis vertikal/horizontal berwarna yang murni dekoratif.
  - Tidak ada em dash (`—`) di copy UI maupun metadata halaman (R-02).
- **Glassmorphism (R-10)**: maksimal 1 permukaan (backdrop overlay modal/drawer saja). Navbar, card, dan panel tetap solid matte (`#12161B` / `#0B0D10`).
- **Glow & Shadow (R-12, R-13)**: hampir seluruh komponen duduk rata (*flat*) dengan border `1px`. Glow dibatasi maksimal 1 elemen fokus per layar (node quest aktif di peta Adventure).
- **Border Radius (R-11)**: `6px` (badge/tag/input kecil), `8px` (tombol/panel kontrol), `12px` (kartu/modal). Tidak menyeragamkan semua elemen menjadi pill (`999px`).
- **Motion (DIAL `MOTION 1`, R-19, R-39)**: hanya transisi hover/focus/tab `150ms` yang responsif. Tidak ada animasi pulse/float berulang. Nonaktifkan transisi non-esensial di bawah `prefers-reduced-motion: reduce`.
- **Responsiveness & Accessibility (R-03, R-32, R-39)**: semua kontrol menggunakan elemen native (`button`, `a`/`Link`, `role="switch"`), target sentuh minimal `44px` di mobile, `:focus-visible` `2px solid #2DD4BF`, dan zero horizontal overflow di `390px`.
