'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Swords, Globe, Database, ChevronRight, ChevronLeft,
  Loader2, AlertCircle, MapPin, Check,
  Zap, Brain, Code2, BarChart3,
  Network, Layers, Terminal, ArrowRight,
} from 'lucide-react'

type HeroClassId = 'logic_warrior' | 'web_mage' | 'data_ranger'

interface HeroClass {
  id: HeroClassId
  Icon: React.ElementType
  name: string
  tagline: string
  focus: string
  startRegion: string
  regionColor: string
  desc: string
  skills: { label: string; Icon: React.ElementType }[]
  radar: { label: string; value: number }[]
  difficulty: { label: string; level: number; max: number }[]
}

const HEROES: HeroClass[] = [
  {
    id: 'logic_warrior',
    Icon: Swords,
    name: 'Logic Warrior',
    tagline: 'Kuasai logika, taklukkan algoritma',
    focus: 'Algoritma & Struktur Data',
    startRegion: 'Logic Citadel',
    regionColor: '#F59E0B',
    desc: 'Pejuang yang memecahkan masalah dengan logika tajam. Dilatih untuk berpikir algoritmik, menguasai struktur data, dan merancang solusi efisien.',
    skills: [
      { label: 'Algoritma', Icon: Brain },
      { label: 'Struktur Data', Icon: Layers },
      { label: 'Problem Solving', Icon: Zap },
      { label: 'Complexity', Icon: BarChart3 },
    ],
    radar: [
      { label: 'Logic', value: 95 },
      { label: 'Speed', value: 60 },
      { label: 'Creative', value: 70 },
      { label: 'Data', value: 65 },
      { label: 'Build', value: 50 },
    ],
    difficulty: [
      { label: 'Kurva Belajar', level: 4, max: 5 },
      { label: 'Kreativitas', level: 3, max: 5 },
      { label: 'Matematika', level: 4, max: 5 },
    ],
  },
  {
    id: 'web_mage',
    Icon: Globe,
    name: 'Web Mage',
    tagline: 'Ciptakan dunia digital dengan kode',
    focus: 'HTML / CSS / JavaScript / React',
    startRegion: 'Coastal Republic',
    regionColor: '#2DD4BF',
    desc: 'Penyihir yang membangun antarmuka rapi dan aplikasi web yang hidup. Menguasai frontend development dari dasar hingga React dan Next.js modern.',
    skills: [
      { label: 'HTML & CSS', Icon: Code2 },
      { label: 'JavaScript', Icon: Terminal },
      { label: 'React', Icon: Network },
      { label: 'UI/UX', Icon: Layers },
    ],
    radar: [
      { label: 'Logic', value: 65 },
      { label: 'Speed', value: 85 },
      { label: 'Creative', value: 90 },
      { label: 'Data', value: 55 },
      { label: 'Build', value: 95 },
    ],
    difficulty: [
      { label: 'Kurva Belajar', level: 2, max: 5 },
      { label: 'Kreativitas', level: 5, max: 5 },
      { label: 'Matematika', level: 2, max: 5 },
    ],
  },
  {
    id: 'data_ranger',
    Icon: Database,
    name: 'Data Ranger',
    tagline: 'Temukan pola tersembunyi di balik data',
    focus: 'Python & Machine Learning',
    startRegion: 'Data Highlands',
    regionColor: '#A78BFA',
    desc: 'Penjelajah yang mahir membaca pola tersembunyi di balik tumpukan data. Menyelami Python, analisis data, machine learning, dan kecerdasan buatan.',
    skills: [
      { label: 'Python', Icon: Terminal },
      { label: 'Data Analysis', Icon: BarChart3 },
      { label: 'Machine Learning', Icon: Brain },
      { label: 'Neural Networks', Icon: Network },
    ],
    radar: [
      { label: 'Logic', value: 80 },
      { label: 'Speed', value: 60 },
      { label: 'Creative', value: 70 },
      { label: 'Data', value: 98 },
      { label: 'Build', value: 55 },
    ],
    difficulty: [
      { label: 'Kurva Belajar', level: 5, max: 5 },
      { label: 'Kreativitas', level: 4, max: 5 },
      { label: 'Matematika', level: 5, max: 5 },
    ],
  },
]

const PROLOGUE_LINES = [
  {
    text: 'Di suatu masa, Digital Realm sedang dalam bahaya.',
    sub: 'Ancaman dari dalam sistem mulai menyebar dan membuat kode-kode kuno perlahan membusuk.',
  },
  {
    text: 'Hanya satu harapan yang tersisa: seorang Pahlawan Kode.',
    sub: 'Seseorang yang menguasai logika, struktur, dan disiplin penulisan kode untuk memulihkan sistem.',
  },
  {
    text: 'Kamu dipilih untuk memulai perjalanan ini.',
    sub: 'Pilih hero class awalmu dan kuasai tiap region secara bertahap.',
  },
]

function Prologue({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const current = PROLOGUE_LINES[step]
  const isLast = step === PROLOGUE_LINES.length - 1
  const progress = Math.round(((step + 1) / PROLOGUE_LINES.length) * 100)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDone()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onDone])

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0D10] px-4 py-8 text-[#F3F4F6]">
      <section
        aria-label="Prolog SIRA"
        className="w-full max-w-xl rounded-xl border border-[#262D37] bg-[#12161B] p-6 sm:p-8"
      >
        <div className="mb-6 flex items-center justify-between border-b border-[#262D37] pb-4">
          <span className="font-mono text-xs font-semibold text-[#8E99A8]">
            PROLOG · {String(step + 1).padStart(2, '0')} / {String(PROLOGUE_LINES.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={onDone}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#5E6B7D] px-3.5 font-mono text-xs font-semibold text-[#C4CCD6] transition-colors hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6]"
          >
            Lewati Prolog
          </button>
        </div>

        <div className="min-h-[140px]">
          <h1 className="font-mono text-xl font-bold leading-snug text-[#F3F4F6] sm:text-2xl">
            {current.text}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C4CCD6]">
            {current.sub}
          </p>
        </div>

        <div className="my-6 h-1.5 w-full overflow-hidden rounded-full bg-[#080A0C]">
          <div
            className="h-full rounded-full bg-[#2DD4BF] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setStep(s => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#5E6B7D] px-4 text-xs font-medium text-[#C4CCD6] transition-colors hover:bg-[#191F26] hover:text-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={15} aria-hidden="true" />
            <span>Kembali</span>
          </button>

          <button
            type="button"
            onClick={() => (isLast ? onDone() : setStep(s => s + 1))}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2DD4BF] px-5 font-mono text-xs font-bold text-[#080A0C] transition-colors hover:bg-[#5EEAD4]"
          >
            <span>{isLast ? 'Pilih Hero Class' : 'Lanjut'}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>
  )
}

function PentagonChart({ data, color }: { data: { label: string; value: number }[]; color: string }) {
  const size = 128
  const cx = size / 2
  const cy = size / 2
  const radius = 42
  const levels = 4
  const n = data.length
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2
  const pt = (i: number, r: number) => ({
    x: cx + r * Math.cos(angle(i)),
    y: cy + r * Math.sin(angle(i)),
  })

  const gridPolygons = Array.from({ length: levels }, (_, l) => {
    const r = (radius * (l + 1)) / levels
    return Array.from({ length: n }, (_, i) => pt(i, r))
      .map(p => `${p.x},${p.y}`)
      .join(' ')
  })

  const dataPoints = data.map((d, i) => pt(i, (d.value / 100) * radius))
  const dataPolygon = dataPoints.map(p => `${p.x},${p.y}`).join(' ')
  const spokes = Array.from({ length: n }, (_, i) => {
    const outer = pt(i, radius)
    return { x1: cx, y1: cy, x2: outer.x, y2: outer.y }
  })

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="overflow-visible">
      {gridPolygons.map((pts, l) => (
        <polygon key={l} points={pts} fill="none" stroke="#262D37" strokeWidth="1" />
      ))}

      {spokes.map((s, i) => (
        <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="#262D37" strokeWidth="1" />
      ))}

      <polygon points={dataPolygon} fill={`${color}26`} stroke={color} strokeWidth="1.5" strokeLinejoin="round" />

      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={2.5} fill={color} />
      ))}

      {data.map((d, i) => {
        const p = pt(i, radius + 15)
        return (
          <text
            key={d.label}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={9}
            fill="#C4CCD6"
            className="font-mono"
          >
            {d.label}
          </text>
        )
      })}
    </svg>
  )
}

function DifficultyRow({ label, level, max, color }: { label: string; level: number; max: number; color: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-[#C4CCD6]">{label}</span>
      <div className="flex gap-1.5" aria-label={`${label} ${level} dari ${max}`}>
        {Array.from({ length: max }, (_, i) => (
          <span
            key={i}
            className="h-2.5 w-2.5 rounded-sm border"
            style={{
              background: i < level ? color : '#080A0C',
              borderColor: i < level ? color : '#5E6B7D',
            }}
          />
        ))}
      </div>
    </div>
  )
}

function HeroCard({ hero, selected, onSelect }: { hero: HeroClass; selected: boolean; onSelect: () => void }) {
  const { Icon } = hero
  const totalDiff = hero.difficulty.reduce((sum, d) => sum + d.level, 0)
  const diffLabel = totalDiff >= 12 ? 'EXPERT' : totalDiff >= 8 ? 'MENENGAH' : 'PEMULA FRIENDLY'

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="relative flex h-full flex-col rounded-xl border p-5 text-left transition-colors"
      style={{
        background: selected ? '#191F26' : '#12161B',
        borderColor: selected ? hero.regionColor : '#262D37',
      }}
    >
      {selected && (
        <span
          className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full"
          style={{ background: hero.regionColor }}
        >
          <Check size={13} color="#080A0C" strokeWidth={3} aria-hidden="true" />
        </span>
      )}

      <div className="mb-3.5 flex items-center gap-3 pr-7">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-[#080A0C]"
          style={{ borderColor: `${hero.regionColor}55` }}
        >
          <Icon size={20} color={hero.regionColor} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-mono text-base font-bold text-[#F3F4F6]">{hero.name}</h2>
          <p className="text-xs font-medium" style={{ color: hero.regionColor }}>
            {hero.tagline}
          </p>
        </div>
      </div>

      <div
        className="mb-3 inline-flex items-center gap-1.5 self-start rounded-md border bg-[#080A0C] px-2.5 py-1"
        style={{ borderColor: `${hero.regionColor}44` }}
      >
        <MapPin size={11} color={hero.regionColor} aria-hidden="true" />
        <span className="font-mono text-xs font-medium" style={{ color: hero.regionColor }}>
          {hero.startRegion}
        </span>
      </div>

      <p className="mb-4 flex-1 text-xs leading-relaxed text-[#C4CCD6]">{hero.desc}</p>

      <div className="mb-5">
        <div className="mb-2 font-mono text-xs font-semibold text-[#8E99A8]">SKILL UTAMA</div>
        <div className="flex flex-wrap gap-1.5">
          {hero.skills.map(({ label, Icon: SkillIcon }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#262D37] bg-[#080A0C] px-2.5 py-1 text-xs font-medium text-[#C4CCD6]"
            >
              <SkillIcon size={12} color={hero.regionColor} strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-4 border-t border-[#262D37] pt-4 sm:flex-row sm:items-start">
        <div className="flex shrink-0 flex-col items-center gap-1">
          <div className="self-start font-mono text-xs font-semibold text-[#8E99A8]">RADAR</div>
          <PentagonChart data={hero.radar} color={hero.regionColor} />
        </div>

        <div className="flex-1">
          <div className="mb-2.5 font-mono text-xs font-semibold text-[#8E99A8]">TINGKAT KESULITAN</div>
          <div className="flex flex-col gap-2">
            {hero.difficulty.map(d => (
              <DifficultyRow key={d.label} label={d.label} level={d.level} max={d.max} color={hero.regionColor} />
            ))}
          </div>

          <div
            className="mt-3.5 inline-flex items-center rounded-md border bg-[#080A0C] px-2.5 py-1 font-mono text-xs font-semibold"
            style={{ borderColor: `${hero.regionColor}55`, color: hero.regionColor }}
          >
            {diffLabel}
          </div>
        </div>
      </div>
    </button>
  )
}

function ComparisonTable({ selected }: { selected: HeroClassId | null }) {
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#262D37] bg-[#12161B] md:grid-cols-3">
      {HEROES.map((hero, index) => (
        <div
          key={hero.id}
          className={`p-4 transition-colors ${
            index < HEROES.length - 1 ? 'border-b border-[#262D37] md:border-b-0 md:border-r' : ''
          }`}
          style={{ background: selected === hero.id ? '#191F26' : '#12161B' }}
        >
          <div className="mb-2.5 font-mono text-xs font-bold" style={{ color: hero.regionColor }}>
            {hero.name}
          </div>
          <div className="flex flex-col gap-2">
            <div>
              <div className="font-mono text-xs text-[#8E99A8]">REGION</div>
              <div className="text-xs font-medium text-[#C4CCD6]">{hero.startRegion}</div>
            </div>
            <div>
              <div className="font-mono text-xs text-[#8E99A8]">FOKUS</div>
              <div className="text-xs font-medium text-[#C4CCD6]">{hero.focus}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function OnboardingPage() {
  const router = useRouter()

  const [showPrologue, setShowPrologue] = useState(true)
  const [selected, setSelected] = useState<HeroClassId | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleDone = useCallback(() => {
    setShowPrologue(false)
  }, [])

  const handleConfirm = async () => {
    if (!selected) return
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/profile/hero-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hero_class: selected }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'Gagal menyimpan. Coba lagi.')
        return
      }
      router.push('/adventure')
    } catch {
      setError('Koneksi gagal. Periksa internet kamu.')
    } finally {
      setLoading(false)
    }
  }

  const selectedHero = HEROES.find(h => h.id === selected)

  if (showPrologue) {
    return <Prologue onDone={handleDone} />
  }

  return (
    <main className="min-h-screen bg-[#0B0D10] px-4 py-10 text-[#F3F4F6] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 text-center">
          <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#2DD4BF]">
            Onboarding SIRA
          </p>
          <h1 className="font-mono text-2xl font-bold text-[#F3F4F6] sm:text-4xl">
            Pilih Jalanmu, Pahlawan
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#C4CCD6]">
            Setiap hero memiliki jalur belajar awal yang unik. Kamu bisa mengeksplorasi semua region nantinya, tetapi petualangan dimulai dari satu titik.
          </p>
        </header>

        <section aria-label="Pilihan Hero Class" className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {HEROES.map(hero => (
            <HeroCard
              key={hero.id}
              hero={hero}
              selected={selected === hero.id}
              onSelect={() => setSelected(hero.id)}
            />
          ))}
        </section>

        <section aria-label="Perbandingan singkat hero class" className="mb-8">
          <h2 className="mb-2.5 text-center font-mono text-xs font-semibold text-[#8E99A8]">
            PERBANDINGAN SINGKAT
          </h2>
          <ComparisonTable selected={selected} />
        </section>

        <div className="flex flex-col items-center gap-3">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-[#4C2126] bg-[#1B1113] px-4 py-2.5 text-xs text-[#F87171]"
            >
              <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selected || loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-7 py-3 font-mono text-sm font-bold transition-colors disabled:cursor-not-allowed"
            style={{
              background: !selected || loading ? '#191F26' : selectedHero?.regionColor ?? '#2DD4BF',
              color: !selected || loading ? '#8E99A8' : '#080A0C',
              border: !selected || loading ? '1px solid #262D37' : '1px solid transparent',
            }}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                <span>Menyimpan pilihan...</span>
              </>
            ) : selectedHero ? (
              <>
                <span>Mulai sebagai {selectedHero.name}</span>
                <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
              </>
            ) : (
              <>
                <span>Pilih Hero Class terlebih dahulu</span>
                <ChevronRight size={16} aria-hidden="true" />
              </>
            )}
          </button>

          {selectedHero && (
            <p className="text-center text-xs text-[#C4CCD6]">
              Perjalanan dimulai di{' '}
              <span className="font-semibold" style={{ color: selectedHero.regionColor }}>
                {selectedHero.startRegion}
              </span>
              . Region lain terbuka setelah Level 5.
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
