import Link from 'next/link'
import {
  ArrowRight,
  Cpu,
  Database,
  Globe,
  MessageSquareCode,
  ShieldCheck,
  Swords,
  Terminal,
  Trophy,
} from 'lucide-react'

const PILLARS = [
  {
    icon: MessageSquareCode,
    title: 'Socratic AI Tutor',
    desc: 'Saat kode gagal atau kurang rapi, mentor AI memberi pertanyaan penuntun berbasis test case agar kamu menemukan logikanya sendiri tanpa bocoran jawaban.',
  },
  {
    icon: ShieldCheck,
    title: 'Isolated WASM Sandbox',
    desc: 'Eksekusi JavaScript (QuickJS) dan Python (Pyodide) berjalan di sandbox WebAssembly terisolasi, terpisah dari environment server dan database.',
  },
  {
    icon: Trophy,
    title: 'Progresi RPG & Clean Code',
    desc: 'Dapatkan EXP terverifikasi, evaluasi kebersihan kode, streak harian, 18 badge keahlian, serta kompetisi mingguan di Squad atau Sekolah.',
  },
] as const

const REGIONS = [
  {
    name: 'Coastal Republic',
    heroClass: 'Web Mage',
    color: '#2DD4BF',
    icon: Globe,
    topics: 'HTML, CSS, JavaScript, DOM',
    desc: 'Fokus membangun antarmuka web modern dan logika interaksi browser lewat latihan DOM terstruktur.',
  },
  {
    name: 'Data Highlands',
    heroClass: 'Data Ranger',
    color: '#A78BFA',
    icon: Database,
    topics: 'Python, Data Analysis, Logika Numerik',
    desc: 'Mendalami Python, pemrosesan data terstruktur, dan penalaran analitis untuk pemodelan.',
  },
  {
    name: 'Logic Citadel',
    heroClass: 'Logic Warrior',
    color: '#F59E0B',
    icon: Swords,
    topics: 'Algoritma, Struktur Data, Kompleksitas',
    desc: 'Mengasah efisiensi algoritma, pemecahan masalah, dan struktur kode yang bersih serta tahan uji.',
  },
] as const

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6]">
      <header className="sticky top-0 z-30 border-b border-[#262D37] bg-[#12161B]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2DD4BF] bg-[#191F26] font-mono text-xs font-bold text-[#2DD4BF]">
              S
            </span>
            <span className="font-mono text-sm font-bold tracking-wider text-[#F3F4F6]">SIRA</span>
          </Link>

          <nav aria-label="Navigasi beranda" className="hidden items-center gap-6 sm:flex">
            <a href="#fitur" className="text-xs font-medium text-[#C4CCD6] hover:text-[#F3F4F6]">
              Cara Kerja
            </a>
            <a href="#region" className="text-xs font-medium text-[#C4CCD6] hover:text-[#F3F4F6]">
              Region
            </a>
            <Link href="/leaderboard" className="text-xs font-medium text-[#C4CCD6] hover:text-[#F3F4F6]">
              Leaderboard
            </Link>
          </nav>

          <Link
            href="/login"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#2DD4BF] px-4 font-mono text-xs font-bold text-[#080A0C] transition-colors hover:bg-[#5EEAD4]"
          >
            <span>Masuk</span>
            <ArrowRight size={14} strokeWidth={2.25} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-[#2DD4BF]">
                Socratic Interactive RPG Academy
              </p>
              <h1 className="font-mono text-3xl font-bold leading-tight text-[#F3F4F6] sm:text-4xl">
                Pahami logika kodenya, bukan sekadar menyalin jawaban.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#C4CCD6]">
                SIRA menggabungkan editor kode JavaScript dan Python berbasis WebAssembly, mentor AI Socratic berbahasa Indonesia, dan sistem progresi RPG agar setiap latihan membangun pemahaman nyata.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2DD4BF] px-5 font-mono text-sm font-bold text-[#080A0C] transition-colors hover:bg-[#5EEAD4]"
                >
                  <span>Mulai Petualangan</span>
                  <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
                </Link>
                <Link
                  href="/adventure"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5E6B7D] bg-[#12161B] px-5 font-mono text-sm font-semibold text-[#C4CCD6] transition-colors hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6]"
                >
                  <Terminal size={16} aria-hidden="true" />
                  <span>Buka Adventure Map</span>
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#262D37] bg-[#12161B]">
              <div className="flex items-center justify-between border-b border-[#262D37] bg-[#191F26] px-4 py-2.5">
                <span className="font-mono text-xs font-semibold text-[#C4CCD6]">
                  quest-03.py · Logic Citadel
                </span>
                <span className="rounded border border-[#4C2126] bg-[#1B1113] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F87171]">
                  LOGIC_ERROR
                </span>
              </div>

              <div className="border-b border-[#262D37] bg-[#080A0C] p-4 font-mono text-xs leading-6 text-[#C4CCD6]">
                <div>
                  <span className="text-[#8E99A8]">1 </span>
                  <span className="text-[#A78BFA]">def</span> sum_even(nums):
                </div>
                <div>
                  <span className="text-[#8E99A8]">2 </span>
                  {'  '}total = 0
                </div>
                <div>
                  <span className="text-[#8E99A8]">3 </span>
                  {'  '}
                  <span className="text-[#A78BFA]">for</span> n <span className="text-[#A78BFA]">in</span> nums:
                </div>
                <div>
                  <span className="text-[#8E99A8]">4 </span>
                  {'    '}
                  <span className="text-[#A78BFA]">if</span> n % 2 == 1: total += n
                </div>
                <div>
                  <span className="text-[#8E99A8]">5 </span>
                  {'  '}
                  <span className="text-[#A78BFA]">return</span> total
                </div>
              </div>

              <div className="p-4">
                <div className="mb-2 flex items-center gap-2 font-mono text-xs font-bold text-[#2DD4BF]">
                  <Cpu size={14} aria-hidden="true" />
                  <span>SIRA Socratic Mentor</span>
                </div>
                <p className="text-xs leading-relaxed text-[#C4CCD6]">
                  Test input <code className="rounded bg-[#080A0C] px-1.5 py-0.5 text-[#F3F4F6]">[2, 4, 5]</code> mengharapkan <code className="rounded bg-[#080A0C] px-1.5 py-0.5 text-[#F3F4F6]">6</code>, tetapi hasil kodemu <code className="rounded bg-[#080A0C] px-1.5 py-0.5 text-[#F87171]">5</code>. Cek kembali sisa pembagian <code className="rounded bg-[#080A0C] px-1.5 py-0.5 text-[#F3F4F6]">n % 2</code> pada baris 4: nilai mana yang menandakan bilangan genap?
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="border-t border-[#262D37] bg-[#12161B]/40 py-14">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="mb-8">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#8E99A8]">
                Arsitektur Belajar
              </p>
              <h2 className="mt-1 font-mono text-xl font-bold text-[#F3F4F6] sm:text-2xl">
                Dirancang seperti terminal dokumentasi yang interaktif
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {PILLARS.map(item => {
                const Icon = item.icon
                return (
                  <article
                    key={item.title}
                    className="rounded-xl border border-[#262D37] bg-[#12161B] p-5"
                  >
                    <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-lg border border-[#262D37] bg-[#080A0C] text-[#2DD4BF]">
                      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <h3 className="font-mono text-sm font-bold text-[#F3F4F6]">{item.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#C4CCD6]">{item.desc}</p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section id="region" className="border-t border-[#262D37] py-14">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="mb-8">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#8E99A8]">
                Jalur Kurikulum
              </p>
              <h2 className="mt-1 font-mono text-xl font-bold text-[#F3F4F6] sm:text-2xl">
                Tiga region utama yang terbuka bertahap
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {REGIONS.map(region => {
                const Icon = region.icon
                return (
                  <article
                    key={region.name}
                    className="flex flex-col rounded-xl border border-[#262D37] bg-[#12161B] p-5"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-lg border bg-[#080A0C]"
                        style={{ borderColor: `${region.color}55` }}
                      >
                        <Icon size={17} color={region.color} aria-hidden="true" />
                      </div>
                      <span
                        className="rounded-md border bg-[#080A0C] px-2.5 py-0.5 font-mono text-xs font-semibold"
                        style={{ borderColor: `${region.color}44`, color: region.color }}
                      >
                        {region.heroClass}
                      </span>
                    </div>

                    <h3 className="font-mono text-base font-bold text-[#F3F4F6]">{region.name}</h3>
                    <p className="mt-1 font-mono text-xs text-[#8E99A8]">{region.topics}</p>
                    <p className="mt-3 text-xs leading-relaxed text-[#C4CCD6]">{region.desc}</p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#262D37] bg-[#12161B] py-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#8E99A8] sm:px-6">
          <span className="font-mono font-semibold text-[#C4CCD6]">SIRA Academy</span>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-[#F3F4F6]">
              Masuk / Daftar
            </Link>
            <Link href="/leaderboard" className="hover:text-[#F3F4F6]">
              Leaderboard
            </Link>
            <Link href="/workshop" className="hover:text-[#F3F4F6]">
              Workshop
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
