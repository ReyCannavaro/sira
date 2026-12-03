'use client'

import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Shield, GraduationCap, Key, Users, Plus, Crown,
  Hash, Zap, Lock, X, Copy, Check, AlertCircle, RefreshCw,
} from 'lucide-react'
import Navbar from '@/components/navigation/Navbar'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'
import { formatExp } from '@/lib/utils/format'

interface Community {
  id: string
  name: string
  description: string | null
  type: 'squad' | 'school'
  invite_code: string
  is_public: boolean
  focus_topic: string | null
  member_count: number
  weekly_exp_total: number
  squad_war_rank: number | null
  created_at: string
  owner_id: string
}

interface Membership {
  role: string
  joined_at: string
  weekly_exp_contribution: number
  community: Community
}

interface Profile {
  username: string
  display_name: string
  avatar_url: string | null
}

interface Stats {
  current_level: number
  total_exp: number
}

const TYPE_COLOR = {
  squad: '#2DD4BF',
  school: '#F59E0B',
} as const

const TYPE_LABEL = {
  squad: 'Squad',
  school: 'Sekolah',
} as const

function BadgeChip({
  children,
  color,
}: {
  children: React.ReactNode
  color?: string
}) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md border bg-[#080A0C] px-2 py-0.5 font-mono text-xs font-semibold"
      style={{
        borderColor: color ? `${color}44` : '#262D37',
        color: color ?? '#C4CCD6',
      }}
    >
      {children}
    </span>
  )
}

function CommunityCard({
  membership,
  onSelect,
}: {
  membership: Membership
  onSelect: (trigger: HTMLButtonElement) => void
}) {
  const { community: c, role } = membership
  const col = TYPE_COLOR[c.type]
  const isLeader = role === 'leader'

  return (
    <button
      type="button"
      onClick={e => onSelect(e.currentTarget)}
      className="flex h-full w-full flex-col rounded-xl border border-[#262D37] bg-[#12161B] p-5 text-left transition-colors hover:border-[#5E6B7D] hover:bg-[#191F26]"
    >
      <div className="mb-3 flex w-full items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-[#080A0C]"
              style={{ borderColor: `${col}44` }}
            >
              {c.type === 'squad' ? (
                <Shield size={15} color={col} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <GraduationCap size={15} color={col} strokeWidth={1.75} aria-hidden="true" />
              )}
            </div>
            <span className="truncate font-mono text-sm font-bold text-[#F3F4F6]">
              {c.name}
            </span>
            {isLeader && (
              <span
                title="Leader"
                aria-label="Leader"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#F59E0B]/40 bg-[#080A0C]"
              >
                <Crown size={11} color="#F59E0B" strokeWidth={1.75} aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <BadgeChip color={col}>{TYPE_LABEL[c.type]}</BadgeChip>
            <BadgeChip>
              <Users size={11} strokeWidth={2} aria-hidden="true" />
              <span>{c.member_count}</span>
            </BadgeChip>
            {c.squad_war_rank && (
              <BadgeChip color="#A78BFA">
                <Hash size={11} strokeWidth={2} aria-hidden="true" />
                <span>{c.squad_war_rank} War</span>
              </BadgeChip>
            )}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="flex items-center justify-end gap-1">
            <Zap size={12} color={col} strokeWidth={2} aria-hidden="true" />
            <span className="font-mono text-base font-bold" style={{ color: col }}>
              {formatExp(c.weekly_exp_total)}
            </span>
          </div>
          <div className="text-xs text-[#8E99A8]">EXP minggu ini</div>
        </div>
      </div>

      {c.description && (
        <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-[#C4CCD6]">
          {c.description}
        </p>
      )}

      {c.focus_topic && (
        <div className="mt-auto inline-flex items-center gap-1 self-start rounded-md border border-[#262D37] bg-[#080A0C] px-2.5 py-1 font-mono text-xs text-[#8E99A8]">
          <Hash size={11} color={col} strokeWidth={2} aria-hidden="true" />
          <span>{c.focus_topic}</span>
        </div>
      )}
    </button>
  )
}

function EmptyState({
  type,
  userLevel,
  onJoin,
  onCreate,
}: {
  type: 'squad' | 'school'
  userLevel: number
  onJoin: () => void
  onCreate: () => void
}) {
  const col = TYPE_COLOR[type]
  const minLevel = type === 'squad' ? 15 : 25
  const canCreate = userLevel >= minLevel

  return (
    <div className="rounded-xl border border-[#262D37] bg-[#12161B] px-6 py-12 text-center">
      <div
        className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border bg-[#080A0C]"
        style={{ borderColor: `${col}44` }}
      >
        {type === 'squad' ? (
          <Shield size={26} color={col} strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <GraduationCap size={26} color={col} strokeWidth={1.5} aria-hidden="true" />
        )}
      </div>

      <h2 className="font-mono text-base font-bold text-[#F3F4F6]">
        Belum ada {TYPE_LABEL[type]}
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#C4CCD6]">
        {type === 'squad'
          ? 'Bergabung atau buat Squad untuk mulai kompetisi mingguan bersama teman.'
          : 'Bergabung atau buat komunitas Sekolah untuk belajar lebih terstruktur.'}
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <button
          type="button"
          onClick={onJoin}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-4 font-mono text-xs font-semibold text-[#C4CCD6] transition-colors hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6]"
        >
          <Key size={14} aria-hidden="true" />
          <span>Pakai Kode Undangan</span>
        </button>

        {canCreate ? (
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 font-mono text-xs font-bold text-[#080A0C] transition-colors"
            style={{ background: col }}
          >
            <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
            <span>Buat {TYPE_LABEL[type]}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#262D37] bg-[#191F26] px-4 font-mono text-xs font-semibold text-[#8E99A8] disabled:cursor-not-allowed"
          >
            <Lock size={13} aria-hidden="true" />
            <span>
              Buat {TYPE_LABEL[type]} (Perlu Level {minLevel})
            </span>
          </button>
        )}
      </div>
    </div>
  )
}

function CreateModal({
  type,
  userLevel,
  onClose,
  onCreated,
}: {
  type: 'squad' | 'school'
  userLevel: number
  onClose: () => void
  onCreated: () => void
}) {
  const col = TYPE_COLOR[type]
  const minLevel = type === 'school' ? 25 : 15
  const titleId = useId()
  const nameId = useId()
  const descId = useId()
  const topicId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [topic, setTopic] = useState('')
  const [pub, setPub] = useState(type === 'squad')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    inputRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nama komunitas wajib diisi.')
      return
    }
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/communities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: desc.trim() || undefined,
          type,
          is_public: pub,
          focus_topic: topic.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'Gagal membuat komunitas.')
        return
      }
      onCreated()
    } catch {
      setError('Koneksi gagal. Periksa jaringan kamu.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={e => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-[480px] rounded-xl border border-[#262D37] bg-[#12161B] p-6">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#262D37] pb-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-[#080A0C]"
              style={{ borderColor: `${col}44` }}
            >
              {type === 'squad' ? (
                <Shield size={16} color={col} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <GraduationCap size={16} color={col} strokeWidth={1.75} aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 id={titleId} className="font-mono text-base font-bold text-[#F3F4F6]">
                Buat {TYPE_LABEL[type]}
              </h2>
              <p className="text-xs text-[#8E99A8]">
                Syarat minimal Level {minLevel} (Level kamu: {userLevel})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#8E99A8] transition-colors hover:bg-[#191F26] hover:text-[#F3F4F6]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div>
            <label htmlFor={nameId} className="mb-1.5 block font-mono text-xs font-semibold text-[#C4CCD6]">
              NAMA KOMUNITAS *
            </label>
            <input
              ref={inputRef}
              id={nameId}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={type === 'squad' ? 'JavaScript Juggernauts' : 'SMKN 1 Coding Class'}
              maxLength={60}
              className="min-h-[44px] w-full rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#8E99A8] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor={descId} className="mb-1.5 block font-mono text-xs font-semibold text-[#C4CCD6]">
              DESKRIPSI
            </label>
            <input
              id={descId}
              value={desc}
              onChange={e => setDesc(e.target.value)}
              placeholder="Ceritakan tentang komunitas ini..."
              maxLength={200}
              className="min-h-[44px] w-full rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#8E99A8] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor={topicId} className="mb-1.5 block font-mono text-xs font-semibold text-[#C4CCD6]">
              TOPIK FOKUS
            </label>
            <input
              id={topicId}
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="React, Python, Algoritma..."
              maxLength={50}
              className="min-h-[44px] w-full rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#8E99A8] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          {type === 'squad' && (
            <div className="flex items-center justify-between gap-4 rounded-lg border border-[#262D37] bg-[#080A0C] px-3.5 py-3">
              <div>
                <div className="text-sm font-medium text-[#F3F4F6]">Komunitas Publik</div>
                <div className="text-xs text-[#8E99A8]">Siapa saja bisa melihat status publik komunitas</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={pub}
                aria-label="Komunitas Publik"
                onClick={() => setPub(prev => !prev)}
                className="relative h-7 w-12 shrink-0 rounded-full border transition-colors"
                style={{
                  background: pub ? '#2DD4BF' : '#191F26',
                  borderColor: pub ? '#2DD4BF' : '#5E6B7D',
                }}
              >
                <span
                  className="block h-5 w-5 rounded-full bg-[#F3F4F6] transition-transform"
                  style={{ transform: pub ? 'translateX(22px)' : 'translateX(3px)' }}
                />
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#4C2126] bg-[#1B1113] px-3.5 py-2.5 text-xs text-[#F87171]"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-1 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-lg border border-[#5E6B7D] bg-[#080A0C] text-xs font-medium text-[#C4CCD6] transition-colors hover:bg-[#191F26] hover:text-[#F3F4F6]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] flex-[2] rounded-lg font-mono text-xs font-bold text-[#080A0C] transition-colors disabled:cursor-not-allowed disabled:bg-[#191F26] disabled:text-[#8E99A8]"
              style={{ background: loading ? undefined : col }}
            >
              {loading ? 'Membuat...' : `Buat ${TYPE_LABEL[type]}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function JoinModal({ onClose, onJoined }: { onClose: () => void; onJoined: () => void }) {
  const titleId = useId()
  const codeId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    inputRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) {
      setError('Masukkan kode undangan.')
      return
    }
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/communities/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invite_code: code.trim() }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'Kode undangan tidak valid.')
        return
      }
      onJoined()
    } catch {
      setError('Koneksi gagal. Periksa jaringan kamu.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={e => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-[420px] rounded-xl border border-[#262D37] bg-[#12161B] p-6">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#262D37] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2DD4BF]/40 bg-[#080A0C] text-[#2DD4BF]">
              <Key size={16} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 id={titleId} className="font-mono text-base font-bold text-[#F3F4F6]">
                Masukkan Kode Undangan
              </h2>
              <p className="text-xs text-[#8E99A8]">Minta kode dari leader komunitas</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#8E99A8] transition-colors hover:bg-[#191F26] hover:text-[#F3F4F6]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleJoin} className="flex flex-col gap-4">
          <div>
            <label htmlFor={codeId} className="mb-1.5 block font-mono text-xs font-semibold text-[#C4CCD6]">
              KODE UNDANGAN
            </label>
            <input
              ref={inputRef}
              id={codeId}
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="XXXXXXXX"
              maxLength={8}
              className="min-h-[52px] w-full rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.25em] text-[#2DD4BF] placeholder:text-[#8E99A8] focus:border-[#2DD4BF] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#4C2126] bg-[#1B1113] px-3.5 py-2.5 text-xs text-[#F87171]"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-lg border border-[#5E6B7D] bg-[#080A0C] text-xs font-medium text-[#C4CCD6] transition-colors hover:bg-[#191F26] hover:text-[#F3F4F6]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] flex-[2] rounded-lg bg-[#2DD4BF] font-mono text-xs font-bold text-[#080A0C] transition-colors hover:bg-[#5EEAD4] disabled:cursor-not-allowed disabled:bg-[#191F26] disabled:text-[#8E99A8]"
            >
              {loading ? 'Bergabung...' : 'Bergabung'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function DetailModal({
  membership,
  onClose,
}: {
  membership: Membership
  onClose: () => void
}) {
  const { community: c, role, weekly_exp_contribution } = membership
  const col = TYPE_COLOR[c.type]
  const titleId = useId()
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    closeBtnRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(c.invite_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={e => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-[460px] rounded-xl border border-[#262D37] bg-[#12161B] p-6">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#262D37] pb-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-[#080A0C]"
              style={{ borderColor: `${col}44` }}
            >
              {c.type === 'squad' ? (
                <Shield size={18} color={col} aria-hidden="true" />
              ) : (
                <GraduationCap size={18} color={col} aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 id={titleId} className="font-mono text-base font-bold text-[#F3F4F6]">
                {c.name}
              </h2>
              <p className="text-xs text-[#8E99A8]">
                {TYPE_LABEL[c.type]} · Peran: {role === 'leader' ? 'Leader' : 'Anggota'}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup detail komunitas"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#8E99A8] transition-colors hover:bg-[#191F26] hover:text-[#F3F4F6]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {c.description && (
          <p className="mb-4 text-sm leading-relaxed text-[#C4CCD6]">{c.description}</p>
        )}

        <div className="mb-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-lg border border-[#262D37] bg-[#080A0C] p-3">
            <div className="text-xs text-[#8E99A8]">Anggota</div>
            <div className="mt-1 font-mono text-base font-bold text-[#F3F4F6]">{c.member_count}</div>
          </div>
          <div className="rounded-lg border border-[#262D37] bg-[#080A0C] p-3">
            <div className="text-xs text-[#8E99A8]">EXP Total</div>
            <div className="mt-1 font-mono text-base font-bold" style={{ color: col }}>
              {formatExp(c.weekly_exp_total)}
            </div>
          </div>
          <div className="rounded-lg border border-[#262D37] bg-[#080A0C] p-3">
            <div className="text-xs text-[#8E99A8]">Kontribusimu</div>
            <div className="mt-1 font-mono text-base font-bold text-[#34D399]">
              +{formatExp(weekly_exp_contribution)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#262D37] bg-[#080A0C] px-4 py-3">
          <div>
            <div className="font-mono text-xs text-[#8E99A8]">KODE UNDANGAN</div>
            <div className="mt-0.5 font-mono text-base font-bold tracking-widest text-[#F3F4F6]">
              {c.invite_code}
            </div>
          </div>
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#5E6B7D] bg-[#12161B] px-3.5 font-mono text-xs font-semibold text-[#C4CCD6] transition-colors hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6]"
          >
            {copied ? (
              <>
                <Check size={14} color="#34D399" aria-hidden="true" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={14} aria-hidden="true" />
                <span>Salin</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function CommunityPage() {
  const router = useRouter()
  const lastTriggerRef = useRef<HTMLElement | null>(null)

  const [profile, setProfile] = useState<Profile | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [activeTab, setActiveTab] = useState<'squad' | 'school'>('squad')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [modal, setModal] = useState<null | 'join' | 'squad' | 'school'>(null)
  const [selectedMembership, setSelectedMembership] = useState<Membership | null>(null)

  const load = useCallback(async () => {
    setErrorMsg('')
    try {
      const sb = createSupabaseBrowserClient()
      const {
        data: { user },
      } = await sb.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const [profRes, statsRes, commRes] = await Promise.all([
        sb.from('profiles').select('username, display_name, avatar_url').eq('id', user.id).single(),
        sb.from('user_stats').select('current_level, total_exp').eq('user_id', user.id).single(),
        fetch('/api/communities'),
      ])

      setProfile(profRes.data)
      setStats(statsRes.data)

      const commData = await commRes.json()
      if (!commRes.ok || !commData.success) {
        setErrorMsg(commData.error ?? 'Gagal memuat daftar komunitas.')
      } else {
        setMemberships(commData.data ?? [])
      }
    } catch {
      setErrorMsg('Koneksi gagal saat memuat daftar komunitas.')
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    void load()
  }, [load])

  const openModal = (type: 'join' | 'squad' | 'school', trigger?: HTMLElement) => {
    lastTriggerRef.current = trigger ?? null
    setModal(type)
  }

  const closeModal = () => {
    setModal(null)
    lastTriggerRef.current?.focus()
  }

  const closeDetail = () => {
    setSelectedMembership(null)
    lastTriggerRef.current?.focus()
  }

  const userLevel = stats?.current_level ?? 1
  const squads = memberships.filter(m => m.community?.type === 'squad')
  const schools = memberships.filter(m => m.community?.type === 'school')
  const shown = activeTab === 'squad' ? squads : schools

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6]">
      <Navbar
        username={profile?.username ?? ''}
        displayName={profile?.display_name}
        avatarUrl={profile?.avatar_url}
        currentLevel={stats?.current_level}
      />

      <main className="mx-auto max-w-5xl px-4 pb-14 pt-20 sm:px-6">
        <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-mono text-2xl font-bold text-[#F3F4F6]">Community Hub</h1>
            <p className="mt-1 text-sm text-[#C4CCD6]">
              Belajar bersama dalam squad atau kelas ·{' '}
              <span className="font-mono font-semibold text-[#2DD4BF]">Level {userLevel}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={e => openModal('join', e.currentTarget)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5E6B7D] bg-[#12161B] px-3.5 font-mono text-xs font-semibold text-[#C4CCD6] transition-colors hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6]"
            >
              <Key size={14} aria-hidden="true" />
              <span>Pakai Kode</span>
            </button>

            <button
              type="button"
              disabled={userLevel < 15}
              onClick={e => userLevel >= 15 && openModal('squad', e.currentTarget)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 font-mono text-xs font-semibold transition-colors disabled:cursor-not-allowed"
              style={{
                borderColor: userLevel >= 15 ? '#2DD4BF' : '#262D37',
                background: userLevel >= 15 ? '#12161B' : '#191F26',
                color: userLevel >= 15 ? '#2DD4BF' : '#8E99A8',
              }}
            >
              {userLevel >= 15 ? (
                <>
                  <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                  <span>Buat Squad</span>
                </>
              ) : (
                <>
                  <Lock size={13} aria-hidden="true" />
                  <span>Squad · Lv.15</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={userLevel < 25}
              onClick={e => userLevel >= 25 && openModal('school', e.currentTarget)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 font-mono text-xs font-semibold transition-colors disabled:cursor-not-allowed"
              style={{
                borderColor: userLevel >= 25 ? '#F59E0B' : '#262D37',
                background: userLevel >= 25 ? '#12161B' : '#191F26',
                color: userLevel >= 25 ? '#F59E0B' : '#8E99A8',
              }}
            >
              {userLevel >= 25 ? (
                <>
                  <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                  <span>Buat Sekolah</span>
                </>
              ) : (
                <>
                  <Lock size={13} aria-hidden="true" />
                  <span>Sekolah · Lv.25</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Jenis komunitas"
          className="mb-5 inline-flex rounded-lg border border-[#262D37] bg-[#12161B] p-1"
        >
          {(['squad', 'school'] as const).map(t => {
            const active = activeTab === t
            const col = TYPE_COLOR[t]
            const count = t === 'squad' ? squads.length : schools.length
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-4 font-mono text-xs font-bold transition-colors"
                style={{
                  background: active ? col : 'transparent',
                  color: active ? '#080A0C' : '#C4CCD6',
                }}
              >
                {t === 'squad' ? (
                  <Shield size={13} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <GraduationCap size={13} strokeWidth={2} aria-hidden="true" />
                )}
                <span>{TYPE_LABEL[t].toUpperCase()}</span>
                <span
                  className="rounded px-1.5 py-0.5 text-[11px]"
                  style={{
                    background: active ? 'rgba(8,10,12,0.18)' : '#191F26',
                    color: active ? '#080A0C' : '#C4CCD6',
                  }}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="shimmer h-36 rounded-xl" />
            ))}
          </div>
        ) : errorMsg ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-xl border border-[#4C2126] bg-[#1B1113] p-8 text-center"
          >
            <AlertCircle size={22} color="#F87171" aria-hidden="true" />
            <p className="mt-2.5 text-sm text-[#F87171]">{errorMsg}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                void load()
              }}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#5E6B7D] bg-[#12161B] px-4 font-mono text-xs font-semibold text-[#F3F4F6] hover:bg-[#191F26]"
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Muat Ulang</span>
            </button>
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            type={activeTab}
            userLevel={userLevel}
            onJoin={() => openModal('join')}
            onCreate={() => openModal(activeTab)}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map(m => (
              <CommunityCard
                key={m.community.id}
                membership={m}
                onSelect={trigger => {
                  lastTriggerRef.current = trigger
                  setSelectedMembership(m)
                }}
              />
            ))}
          </div>
        )}
      </main>

      {modal === 'join' && (
        <JoinModal
          onClose={closeModal}
          onJoined={() => {
            setModal(null)
            void load()
          }}
        />
      )}
      {modal === 'squad' && (
        <CreateModal
          type="squad"
          userLevel={userLevel}
          onClose={closeModal}
          onCreated={() => {
            setModal(null)
            void load()
          }}
        />
      )}
      {modal === 'school' && (
        <CreateModal
          type="school"
          userLevel={userLevel}
          onClose={closeModal}
          onCreated={() => {
            setModal(null)
            void load()
          }}
        />
      )}
      {selectedMembership && (
        <DetailModal membership={selectedMembership} onClose={closeDetail} />
      )}
    </div>
  )
}
