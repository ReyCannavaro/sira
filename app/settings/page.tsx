'use client'

import React, { useState, useEffect, useId, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'
import Navbar from '@/components/navigation/Navbar'
import BadgeIcon from '@/components/shared/BadgeIcon'
import {
  Camera,
  Trash2,
  Save,
  Star,
  Check,
  AlertCircle,
  Loader2,
  User,
  Shield,
} from 'lucide-react'

interface Profile {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  hero_class: string | null
  bio: string | null
  is_public: boolean
}

interface Stats {
  current_level: number
  total_exp: number
}

interface Badge {
  id: string
  slug: string
  name: string
  description: string
  category: string
  rarity: string
  icon_url: string | null
}

interface UserBadge {
  id: string
  earned_at: string
  is_featured: boolean
  badge: Badge
}

interface SupabaseBadgeRow {
  id: string
  earned_at: string
  is_featured: boolean
  badge: Badge | Badge[] | null
}

function normalizeBadges(rows: SupabaseBadgeRow[]): UserBadge[] {
  return rows
    .map(r => ({ ...r, badge: Array.isArray(r.badge) ? r.badge[0] : r.badge }))
    .filter(r => r.badge != null) as UserBadge[]
}

const RARITY_COLOR: Record<string, string> = {
  common: '#8E99A8',
  rare: '#2DD4BF',
  epic: '#A78BFA',
  legendary: '#F59E0B',
}

const HERO_COLOR: Record<string, string> = {
  logic_warrior: '#F59E0B',
  web_mage: '#2DD4BF',
  data_ranger: '#A78BFA',
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: React.ElementType
  children: React.ReactNode
}) {
  return (
    <section className="mb-5 overflow-hidden rounded-xl border border-[#262D37] bg-[#12161B]">
      <div className="flex items-center gap-2.5 border-b border-[#262D37] px-5 py-3.5">
        <Icon size={15} strokeWidth={1.75} className="text-[#8E99A8]" aria-hidden="true" />
        <h2 className="font-mono text-xs font-bold tracking-wider text-[#C4CCD6]">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  type = 'text',
  hint,
  error,
  multiline,
  disabled,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  maxLength?: number
  type?: string
  hint?: string
  error?: string
  multiline?: boolean
  disabled?: boolean
}) {
  const fieldId = useId()
  const baseInputClass =
    'w-full rounded-lg border bg-[#080A0C] px-3.5 py-2.5 text-sm text-[#F3F4F6] placeholder:text-[#8E99A8] focus:border-[#2DD4BF] focus:outline-none disabled:cursor-not-allowed disabled:opacity-70 ' +
    (error ? 'border-[#F87171]' : 'border-[#5E6B7D]')

  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label
          htmlFor={fieldId}
          className={`font-mono text-xs font-semibold ${
            error ? 'text-[#F87171]' : 'text-[#C4CCD6]'
          }`}
        >
          {label}
        </label>
        {maxLength && (
          <span
            className={`font-mono text-xs ${
              value.length > maxLength * 0.85 ? 'text-[#F59E0B]' : 'text-[#8E99A8]'
            }`}
          >
            {value.length}/{maxLength}
          </span>
        )}
      </div>

      {multiline ? (
        <textarea
          id={fieldId}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          rows={3}
          disabled={disabled}
          className={`${baseInputClass} min-h-[88px] resize-y leading-relaxed`}
        />
      ) : (
        <input
          id={fieldId}
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={!!error || undefined}
          className={`${baseInputClass} min-h-[44px]`}
        />
      )}

      {hint && !error && <p className="mt-1.5 text-xs text-[#8E99A8]">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-[#F87171]">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  )
}

function Toggle({
  value,
  onChange,
  label,
  hint,
}: {
  value: boolean
  onChange: (v: boolean) => void
  label: string
  hint?: string
}) {
  const labelId = useId()

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p id={labelId} className="text-sm font-medium text-[#F3F4F6]">
          {label}
        </p>
        {hint && <p className="mt-0.5 text-xs text-[#8E99A8]">{hint}</p>}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-labelledby={labelId}
        onClick={() => onChange(!value)}
        className="relative h-7 w-12 shrink-0 rounded-full border transition-colors"
        style={{
          background: value ? '#2DD4BF' : '#191F26',
          borderColor: value ? '#2DD4BF' : '#5E6B7D',
        }}
      >
        <span
          className="block h-5 w-5 rounded-full bg-[#F3F4F6] transition-transform"
          style={{ transform: value ? 'translateX(22px)' : 'translateX(3px)' }}
        />
      </button>
    </div>
  )
}

function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-lg border px-4 py-2.5 font-mono text-xs font-semibold"
      style={{
        background: type === 'success' ? '#0D1C15' : '#1B1113',
        borderColor: type === 'success' ? '#1E3D2D' : '#4C2126',
        color: type === 'success' ? '#34D399' : '#F87171',
      }}
    >
      {type === 'success' ? (
        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <AlertCircle size={14} strokeWidth={2} aria-hidden="true" />
      )}
      <span>{msg}</span>
    </div>
  )
}

export default function SettingsPage() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)

  const [profile, setProfile] = useState<Profile | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [userBadges, setUserBadges] = useState<UserBadge[]>([])
  const [loading, setLoading] = useState(true)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [savingAvatar, setSavingAvatar] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    async function load() {
      const sb = createSupabaseBrowserClient()
      const {
        data: { user },
      } = await sb.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const [profRes, statsRes, badgeRes] = await Promise.all([
        sb
          .from('profiles')
          .select('id, username, display_name, avatar_url, hero_class, bio, is_public')
          .eq('id', user.id)
          .single(),
        sb.from('user_stats').select('current_level, total_exp').eq('user_id', user.id).single(),
        sb
          .from('user_badges')
          .select(
            'id, earned_at, is_featured, badge:badges(id, slug, name, description, category, rarity, icon_url)',
          )
          .eq('user_id', user.id)
          .order('earned_at', { ascending: false }),
      ])

      if (profRes.data) {
        setProfile(profRes.data)
        setDisplayName(profRes.data.display_name ?? '')
        setBio(profRes.data.bio ?? '')
        setIsPublic(profRes.data.is_public ?? true)
      }
      setStats(statsRes.data)
      setUserBadges(normalizeBadges((badgeRes.data ?? []) as SupabaseBadgeRow[]))
      setLoading(false)
    }
    void load()
  }, [router])

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      showToast('Ukuran file maksimal 2MB', 'error')
      return
    }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleAvatarSave = async () => {
    if (!avatarFile) return
    setSavingAvatar(true)
    try {
      const fd = new FormData()
      fd.append('file', avatarFile)
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok || !data.success) {
        showToast(data.error ?? 'Gagal mengunggah avatar', 'error')
        return
      }
      setProfile(p => (p ? { ...p, avatar_url: data.data?.avatar_url } : p))
      setAvatarFile(null)
      setAvatarPreview(null)
      showToast('Avatar berhasil diperbarui')
    } catch {
      showToast('Koneksi gagal', 'error')
    } finally {
      setSavingAvatar(false)
    }
  }

  const handleAvatarRemove = async () => {
    setSavingAvatar(true)
    try {
      const res = await fetch('/api/profile/avatar', { method: 'DELETE' })
      if (!res.ok) {
        showToast('Gagal menghapus avatar', 'error')
        return
      }
      setProfile(p => (p ? { ...p, avatar_url: null } : p))
      setAvatarPreview(null)
      setAvatarFile(null)
      showToast('Avatar dihapus')
    } catch {
      showToast('Koneksi gagal', 'error')
    } finally {
      setSavingAvatar(false)
    }
  }

  const handleSave = async () => {
    if (!displayName.trim()) {
      showToast('Display name tidak boleh kosong', 'error')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/profile/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: displayName.trim(),
          bio: bio.trim(),
          is_public: isPublic,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        showToast(data.error ?? 'Gagal menyimpan perubahan', 'error')
        return
      }
      showToast('Profil berhasil disimpan')
    } catch {
      showToast('Koneksi gagal', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleFeatured = async (ub: UserBadge) => {
    const nextFeatured = !ub.is_featured
    setUserBadges(prev =>
      prev.map(b => (b.id === ub.id ? { ...b, is_featured: nextFeatured } : b)),
    )
    try {
      const res = await fetch('/api/profile/badges/featured', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_badge_id: ub.id, is_featured: nextFeatured }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setUserBadges(prev =>
          prev.map(b => (b.id === ub.id ? { ...b, is_featured: ub.is_featured } : b)),
        )
        showToast(data.error ?? 'Gagal memperbarui badge', 'error')
      } else {
        showToast(nextFeatured ? 'Badge ditambahkan ke unggulan' : 'Badge dihapus dari unggulan')
      }
    } catch {
      setUserBadges(prev =>
        prev.map(b => (b.id === ub.id ? { ...b, is_featured: ub.is_featured } : b)),
      )
      showToast('Koneksi gagal', 'error')
    }
  }

  const accentColor = profile?.hero_class ? HERO_COLOR[profile.hero_class] ?? '#2DD4BF' : '#2DD4BF'
  const initial = (profile?.display_name || profile?.username || '?')[0].toUpperCase()
  const currentAvatar = avatarPreview ?? profile?.avatar_url
  const featuredCount = userBadges.filter(b => b.is_featured).length
  const validBadges = userBadges.filter(b => b.badge)

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D10]">
        <Loader2 size={24} className="animate-spin text-[#2DD4BF]" aria-label="Memuat pengaturan" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6]">
      <Navbar
        username={profile?.username ?? ''}
        displayName={profile?.display_name}
        avatarUrl={profile?.avatar_url}
        currentLevel={stats?.current_level}
      />

      <main className="mx-auto max-w-2xl px-4 pb-14 pt-20 sm:px-6">
        <header className="mb-7">
          <h1 className="font-mono text-2xl font-bold text-[#F3F4F6]">Settings</h1>
          <p className="mt-1 text-sm text-[#C4CCD6]">Kelola profil dan preferensi akun kamu</p>
        </header>

        <Section title="AVATAR" icon={Camera}>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="relative shrink-0">
              <div
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 bg-[#080A0C]"
                style={{ borderColor: accentColor }}
              >
                {currentAvatar ? (
                  <Image
                    src={currentAvatar}
                    alt={`Avatar ${profile?.display_name || profile?.username || 'pengguna'}`}
                    width={80}
                    height={80}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-mono text-2xl font-bold" style={{ color: accentColor }}>
                    {initial}
                  </span>
                )}
              </div>
              {avatarFile && (
                <span
                  aria-label="Foto baru belum disimpan"
                  className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-[#12161B] bg-[#F59E0B]"
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="mb-3 text-xs text-[#8E99A8]">JPG, PNG, atau WebP · Maksimal 2MB</p>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                  aria-label="Unggah foto avatar"
                />

                {avatarFile ? (
                  <>
                    <button
                      type="button"
                      onClick={handleAvatarSave}
                      disabled={savingAvatar}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#34D399] px-4 font-mono text-xs font-bold text-[#080A0C] transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingAvatar ? (
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Save size={14} strokeWidth={2.5} aria-hidden="true" />
                      )}
                      <span>Simpan Avatar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarFile(null)
                        setAvatarPreview(null)
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-4 text-xs font-medium text-[#C4CCD6] hover:bg-[#191F26] hover:text-[#F3F4F6]"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border bg-[#080A0C] px-4 font-mono text-xs font-bold transition-colors hover:bg-[#191F26]"
                      style={{ borderColor: accentColor, color: accentColor }}
                    >
                      <Camera size={14} strokeWidth={2} aria-hidden="true" />
                      <span>Ganti Foto</span>
                    </button>
                    {profile?.avatar_url && (
                      <button
                        type="button"
                        onClick={handleAvatarRemove}
                        disabled={savingAvatar}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#4C2126] bg-[#1B1113] px-4 text-xs font-medium text-[#F87171] transition-colors hover:bg-[#2A171A] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </Section>

        <Section title="INFORMASI PROFIL" icon={User}>
          <Field
            label="USERNAME"
            value={profile?.username ?? ''}
            onChange={() => {}}
            hint="Username tidak bisa diubah"
            disabled
          />
          <Field
            label="DISPLAY NAME"
            value={displayName}
            onChange={setDisplayName}
            placeholder="Nama yang tampil di profil"
            maxLength={50}
            error={displayName.trim().length === 0 ? 'Display name wajib diisi' : undefined}
          />
          <Field
            label="BIO"
            value={bio}
            onChange={setBio}
            placeholder="Ceritakan sedikit tentang dirimu..."
            maxLength={280}
            multiline
          />
        </Section>

        <Section title="PRIVASI" icon={Shield}>
          <Toggle
            value={isPublic}
            onChange={setIsPublic}
            label="Profil Publik"
            hint="Profil dan statistik kamu bisa dilihat pengguna lain"
          />
          <div className="mt-3.5 rounded-lg border border-[#262D37] bg-[#080A0C] px-3.5 py-2.5 text-xs leading-relaxed text-[#C4CCD6]">
            {isPublic
              ? 'Profil kamu bisa dilihat siapa saja yang mengetahui username kamu.'
              : 'Profil kamu hanya bisa dilihat oleh dirimu sendiri.'}
          </div>
        </Section>

        {validBadges.length > 0 && (
          <Section title="BADGE UNGGULAN" icon={Star}>
            <p className="mb-4 text-xs leading-relaxed text-[#C4CCD6]">
              Pilih hingga <span className="font-semibold text-[#F59E0B]">3 badge</span> untuk ditampilkan di profilmu. Terpilih:{' '}
              <span className="font-mono font-semibold text-[#F59E0B]">{featuredCount}/3</span>
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {validBadges.map(ub => {
                const col = RARITY_COLOR[ub.badge.rarity] ?? '#8E99A8'
                const featured = ub.is_featured
                const canAdd = !featured && featuredCount < 3

                return (
                  <button
                    key={ub.id}
                    type="button"
                    aria-pressed={featured}
                    disabled={!featured && !canAdd}
                    onClick={() => (featured || canAdd) && toggleFeatured(ub)}
                    className="flex min-h-[56px] items-center gap-3 rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                    style={{
                      background: featured ? '#191F26' : '#080A0C',
                      borderColor: featured ? col : '#262D37',
                    }}
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-[#12161B]"
                      style={{ borderColor: `${col}44` }}
                    >
                      <BadgeIcon slug={ub.badge.slug} rarity={ub.badge.rarity} size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#F3F4F6]">
                        {ub.badge.name}
                      </p>
                      <p className="font-mono text-xs font-semibold" style={{ color: col }}>
                        {ub.badge.rarity}
                      </p>
                    </div>
                    {featured && (
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                        style={{ background: col }}
                      >
                        <Check size={12} color="#080A0C" strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </Section>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <Link
            href="/profile"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#5E6B7D] bg-[#12161B] px-5 text-sm font-medium text-[#C4CCD6] transition-colors hover:bg-[#191F26] hover:text-[#F3F4F6]"
          >
            Lihat Profil
          </Link>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !displayName.trim()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#2DD4BF] px-5 font-mono text-sm font-bold text-[#080A0C] transition-colors hover:bg-[#5EEAD4] disabled:cursor-not-allowed disabled:bg-[#191F26] disabled:text-[#8E99A8]"
          >
            {saving ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save size={15} strokeWidth={2.5} aria-hidden="true" />
                <span>Simpan Perubahan</span>
              </>
            )}
          </button>
        </div>
      </main>

      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  )
}
