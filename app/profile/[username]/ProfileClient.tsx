'use client'

import React, { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Check, Settings } from 'lucide-react'
import Navbar from '@/components/navigation/Navbar'
import BadgeIcon from '@/components/shared/BadgeIcon'
import { formatExp } from '@/lib/utils/format'
import { getLevelProgress } from '@/lib/utils/level'

interface Profile {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  hero_class: string | null
  bio: string | null
  is_public: boolean
  created_at: string
}

interface Stats {
  total_exp: number
  current_level: number
  weekly_exp: number
  quests_completed: number
  current_streak: number
  longest_streak: number
  hints_used_total: number
  clean_code_avg: number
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

interface StreakDay {
  activity_date: string
  quests_done: number
  exp_earned: number
}

interface Membership {
  role: string
  community: {
    id: string
    name: string
    type: string
    weekly_exp_total: number
    squad_war_rank: number | null
  }
}

interface RecentAttempt {
  id: string
  exp_earned: number
  status: string
  created_at: string
  quest: {
    title: string
    difficulty: string
  }
}

interface WorkshopProject {
  id: string
  title: string
  description: string | null
  is_public: boolean
  updated_at: string
}

const HERO: Record<string, { label: string; color: string }> = {
  logic_warrior: { label: 'Logic Warrior', color: '#F59E0B' },
  web_mage: { label: 'Web Mage', color: '#2DD4BF' },
  data_ranger: { label: 'Data Ranger', color: '#A78BFA' },
}

const RARITY: Record<string, { color: string; label: string }> = {
  common: { color: '#8E99A8', label: 'Common' },
  rare: { color: '#2DD4BF', label: 'Rare' },
  epic: { color: '#A78BFA', label: 'Epic' },
  legendary: { color: '#F59E0B', label: 'Legendary' },
}

const DIFF_COLOR: Record<string, string> = {
  easy: '#34D399',
  normal: '#2DD4BF',
  hard: '#A78BFA',
  expert: '#F59E0B',
}

function XPBar({ pct, color }: { pct: number; color: string }) {
  const safePct = Math.max(0, Math.min(100, pct))
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#080A0C]">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${safePct}%`, background: color }}
      />
    </div>
  )
}

const emptySubscribe = () => () => {}

function Heatmap({ streaks, color }: { streaks: StreakDay[]; color: string }) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  const cellFill = (count: number) => {
    if (count === 0) return '#191F26'
    if (count === 1) return `${color}44`
    if (count <= 3) return `${color}88`
    return color
  }

  if (!mounted) {
    return (
      <div className="overflow-x-auto">
        <div className="h-[98px]" />
      </div>
    )
  }

  const map = new Map(streaks.map(s => [s.activity_date, s.quests_done]))
  const cells: { date: string; count: number }[] = []
  const today = new Date()

  for (let i = 364; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-')
    cells.push({ date: key, count: map.get(key) ?? 0 })
  }

  const weeks: { date: string; count: number }[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7))
  }

  return (
    <div className="overflow-x-auto">
      <svg width={weeks.length * 14} height={7 * 14} className="block" role="img" aria-label="Grafik aktivitas belajar 365 hari terakhir">
        {weeks.map((week, wi) =>
          week.map((cell, di) => (
            <rect key={`${wi}-${di}`} x={wi * 14} y={di * 14} width={11} height={11} rx={2} fill={cellFill(cell.count)}>
              <title>{cell.date}: {cell.count} quest</title>
            </rect>
          )),
        )}
      </svg>
    </div>
  )
}

function Avatar({
  username,
  avatarUrl,
  size,
  color,
}: {
  username: string
  avatarUrl: string | null
  size: number
  color: string
}) {
  const initial = (username || '?')[0].toUpperCase()
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={`Avatar ${username}`}
        width={size}
        height={size}
        unoptimized
        style={{ width: size, height: size }}
        className="block rounded-full border border-[#262D37] object-cover"
      />
    )
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderColor: color,
        color,
        fontSize: Math.round(size * 0.38),
      }}
      className="flex items-center justify-center rounded-full border-2 bg-[#080A0C] font-mono font-bold"
    >
      {initial}
    </div>
  )
}

function BadgeCard({ ub }: { ub: UserBadge }) {
  const r = RARITY[ub.badge.rarity] ?? { color: '#8E99A8', label: ub.badge.rarity }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-[#262D37] bg-[#080A0C] p-3">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-[#12161B]"
        style={{ borderColor: `${r.color}44` }}
      >
        <BadgeIcon slug={ub.badge.slug} rarity={ub.badge.rarity} size={20} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-[#F3F4F6]">{ub.badge.name}</p>
        <p className="font-mono text-xs font-semibold" style={{ color: r.color }}>
          {r.label}
        </p>
        {ub.badge.description && (
          <p className="mt-0.5 truncate text-xs text-[#8E99A8]">{ub.badge.description}</p>
        )}
      </div>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <div className="py-8 text-center">
      <p className="text-sm text-[#8E99A8]">{text}</p>
    </div>
  )
}

export default function ProfileClient({
  profile,
  stats,
  userBadges,
  streaks,
  memberships,
  recentAttempts,
  workshopProjects,
  isOwner,
}: {
  profile: Profile
  stats: Stats | null
  userBadges: UserBadge[]
  streaks: StreakDay[]
  memberships: Membership[]
  recentAttempts: RecentAttempt[]
  workshopProjects: WorkshopProject[]
  isOwner: boolean
}) {
  const hero = profile.hero_class ? HERO[profile.hero_class] : null
  const color = hero?.color ?? '#2DD4BF'
  const lvProg = stats ? getLevelProgress(stats.total_exp) : null
  const remainingExp = Math.max(0, (lvProg?.neededExp ?? 500) - (lvProg?.currentExp ?? 0))

  const [tab, setTab] = useState<'badges' | 'history' | 'community' | 'projects'>('badges')

  const featuredBadges = userBadges.filter(ub => ub.is_featured && ub.badge).slice(0, 3)
  const allBadges = userBadges.filter(ub => ub.badge)

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6]">
      <Navbar
        username={profile.username}
        displayName={profile.display_name}
        avatarUrl={profile.avatar_url}
        currentLevel={stats?.current_level}
      />

      <main className="mx-auto max-w-5xl px-4 pb-14 pt-20 sm:px-6">
        <section
          aria-label="Ringkasan profil"
          className="mb-5 rounded-xl border border-[#262D37] bg-[#12161B] p-6"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="shrink-0">
              <Avatar
                username={profile.display_name || profile.username}
                avatarUrl={profile.avatar_url}
                size={80}
                color={color}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2.5">
                <h1 className="font-mono text-xl font-bold text-[#F3F4F6]">
                  {profile.display_name}
                </h1>
                <span className="font-mono text-xs text-[#8E99A8]">@{profile.username}</span>

                {hero && (
                  <span
                    className="rounded-md border bg-[#080A0C] px-2.5 py-0.5 font-mono text-xs font-semibold"
                    style={{ borderColor: `${color}55`, color }}
                  >
                    {hero.label}
                  </span>
                )}

                {isOwner && (
                  <Link
                    href="/settings"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#5E6B7D] bg-[#080A0C] px-3 text-xs font-medium text-[#C4CCD6] transition-colors hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6] sm:ml-auto"
                  >
                    <Settings size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>Edit Profil</span>
                  </Link>
                )}
              </div>

              {profile.bio && (
                <p className="mb-2.5 max-w-2xl text-sm leading-relaxed text-[#C4CCD6]">
                  {profile.bio}
                </p>
              )}

              <p className="mb-3 text-xs text-[#8E99A8]">
                Bergabung {new Date(profile.created_at).getFullYear()}
              </p>

              {featuredBadges.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {featuredBadges.map(ub => {
                    const r = RARITY[ub.badge.rarity] ?? { color: '#8E99A8', label: ub.badge.rarity }
                    return (
                      <div
                        key={ub.id}
                        className="inline-flex items-center gap-1.5 rounded-md border bg-[#080A0C] px-2.5 py-1 text-xs font-medium"
                        style={{ borderColor: `${r.color}44`, color: r.color }}
                      >
                        <BadgeIcon slug={ub.badge.slug} rarity={ub.badge.rarity} size={14} />
                        <span>{ub.badge.name}</span>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="max-w-md">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[#C4CCD6]">
                    Level {stats?.current_level ?? 1} · {formatExp(lvProg?.currentExp ?? 0)} /{' '}
                    {formatExp(lvProg?.neededExp ?? 500)} EXP
                  </span>
                  <span className="font-mono font-bold" style={{ color }}>
                    {lvProg?.percent ?? 0}%
                  </span>
                </div>
                <XPBar pct={lvProg?.percent ?? 0} color={color} />
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_300px]">
          <div className="flex min-w-0 flex-col gap-5">
            <section
              aria-label="Aktivitas belajar"
              className="rounded-xl border border-[#262D37] bg-[#12161B] p-5"
            >
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <h2 className="font-mono text-sm font-bold text-[#F3F4F6]">AKTIVITAS BELAJAR</h2>
                <span className="text-xs text-[#8E99A8]">365 hari terakhir</span>
              </div>

              <Heatmap streaks={streaks} color={color} />

              <div className="mt-3.5 flex flex-wrap gap-x-5 gap-y-2 text-xs">
                <div>
                  <span className="text-[#8E99A8]">Streak terpanjang: </span>
                  <span className="font-mono font-bold text-[#F59E0B]">
                    {stats?.longest_streak ?? 0} hari
                  </span>
                </div>
                <div>
                  <span className="text-[#8E99A8]">Hints dipakai: </span>
                  <span className="font-mono font-bold text-[#A78BFA]">
                    {stats?.hints_used_total ?? 0}
                  </span>
                </div>
                <div>
                  <span className="text-[#8E99A8]">Avg clean code: </span>
                  <span className="font-mono font-bold text-[#34D399]">
                    {Math.round(stats?.clean_code_avg ?? 0)}%
                  </span>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-[#262D37] bg-[#12161B]">
              <div
                role="tablist"
                aria-label="Detail aktivitas profil"
                className="no-scrollbar flex overflow-x-auto border-b border-[#262D37]"
              >
                {(['badges', 'history', 'community', 'projects'] as const).map(t => {
                  const active = tab === t
                  const label =
                    t === 'badges'
                      ? 'BADGE'
                      : t === 'history'
                        ? 'RIWAYAT'
                        : t === 'community'
                          ? 'KOMUNITAS'
                          : 'PROYEK'
                  const count =
                    t === 'badges'
                      ? allBadges.length
                      : t === 'projects'
                        ? workshopProjects.length
                        : null

                  return (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(t)}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-4 font-mono text-xs font-bold transition-colors"
                      style={{
                        background: active ? '#191F26' : 'transparent',
                        color: active ? color : '#8E99A8',
                        borderBottomColor: active ? color : 'transparent',
                      }}
                    >
                      <span>{label}</span>
                      {count !== null && count > 0 && (
                        <span className="rounded bg-[#080A0C] px-1.5 py-0.5 text-[11px] text-[#C4CCD6]">
                          {count}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="p-4 sm:p-5">
                {tab === 'badges' &&
                  (allBadges.length === 0 ? (
                    <Empty text="Belum ada badge. Selesaikan quest untuk mendapatkan badge." />
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {allBadges.map(ub => (
                        <BadgeCard key={ub.id} ub={ub} />
                      ))}
                    </div>
                  ))}

                {tab === 'history' &&
                  (recentAttempts.length === 0 ? (
                    <Empty text="Belum ada riwayat quest yang diselesaikan." />
                  ) : (
                    <div className="flex flex-col gap-2">
                      {recentAttempts.map(a => (
                        <div
                          key={a.id}
                          className="flex items-center gap-3 rounded-lg border border-[#262D37] bg-[#080A0C] px-3.5 py-3"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#2DD4BF]/40 bg-[#12161B] text-[#2DD4BF]">
                            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#F3F4F6]">
                              {a.quest?.title ?? 'Quest'}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs">
                              <span
                                className="font-mono font-medium"
                                style={{ color: DIFF_COLOR[a.quest?.difficulty] ?? '#C4CCD6' }}
                              >
                                {a.quest?.difficulty}
                              </span>
                              <span className="text-[#8E99A8]">
                                {new Date(a.created_at).toLocaleDateString('id-ID')}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-bold text-[#34D399]">
                            +{a.exp_earned} EXP
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}

                {tab === 'community' &&
                  (memberships.length === 0 ? (
                    <Empty text="Belum bergabung ke komunitas mana pun." />
                  ) : (
                    <div className="flex flex-col gap-2">
                      {memberships.map((m, i) => {
                        const col = m.community?.type === 'school' ? '#F59E0B' : '#2DD4BF'
                        return (
                          <div
                            key={m.community?.id ?? i}
                            className="flex items-center justify-between gap-3 rounded-lg border border-[#262D37] bg-[#080A0C] px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#F3F4F6]">
                                {m.community?.name}
                              </p>
                              <p className="mt-0.5 font-mono text-xs font-semibold" style={{ color: col }}>
                                {m.community?.type === 'school' ? 'SEKOLAH' : 'SQUAD'} ·{' '}
                                {m.role === 'leader' ? 'Leader' : 'Anggota'}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-mono text-sm font-bold" style={{ color: col }}>
                                {formatExp(m.community?.weekly_exp_total ?? 0)}
                              </p>
                              <p className="text-xs text-[#8E99A8]">EXP minggu ini</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ))}

                {tab === 'projects' &&
                  (workshopProjects.length === 0 ? (
                    <Empty text="Belum ada project Workshop yang disimpan." />
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {workshopProjects.map(p => {
                        const cardBody = (
                          <>
                            <div className="mb-1.5 flex items-start justify-between gap-2">
                              <p className="line-clamp-2 flex-1 text-sm font-semibold text-[#F3F4F6]">
                                {p.title}
                              </p>
                              <span
                                className="shrink-0 rounded border px-2 py-0.5 font-mono text-[11px] font-semibold"
                                style={{
                                  borderColor: p.is_public ? '#1E3D2D' : '#262D37',
                                  background: p.is_public ? '#0D1C15' : '#12161B',
                                  color: p.is_public ? '#34D399' : '#C4CCD6',
                                }}
                              >
                                {p.is_public ? 'PUBLIK' : 'PRIVAT'}
                              </span>
                            </div>

                            {p.description && (
                              <p className="mb-2.5 line-clamp-2 text-xs leading-relaxed text-[#C4CCD6]">
                                {p.description}
                              </p>
                            )}

                            <p className="mt-auto font-mono text-xs text-[#8E99A8]">
                              {new Date(p.updated_at).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </p>
                          </>
                        )

                        return isOwner ? (
                          <Link
                            key={p.id}
                            href="/workshop"
                            className="flex flex-col rounded-lg border border-[#262D37] bg-[#080A0C] p-3.5 transition-colors hover:border-[#5E6B7D] hover:bg-[#191F26]"
                          >
                            {cardBody}
                          </Link>
                        ) : (
                          <article
                            key={p.id}
                            className="flex flex-col rounded-lg border border-[#262D37] bg-[#080A0C] p-3.5"
                          >
                            {cardBody}
                          </article>
                        )
                      })}
                    </div>
                  ))}
              </div>
            </section>
          </div>

          <aside className="flex flex-col gap-5">
            <section
              aria-label="Level pengguna"
              className="flex flex-col items-center rounded-xl border border-[#262D37] bg-[#12161B] p-5 text-center"
            >
              <div
                className="mb-2.5 flex h-16 w-16 items-center justify-center rounded-full border-2 bg-[#080A0C] font-mono text-2xl font-bold"
                style={{ borderColor: color, color }}
              >
                {stats?.current_level ?? 1}
              </div>
              <p className="font-mono text-xs font-bold text-[#C4CCD6]">LEVEL SAAT INI</p>
              <p className="mt-0.5 mb-3 text-xs text-[#8E99A8]">
                {formatExp(stats?.total_exp ?? 0)} EXP total
              </p>
              <div className="w-full">
                <XPBar pct={lvProg?.percent ?? 0} color={color} />
                <p className="mt-2 text-xs text-[#8E99A8]">
                  {formatExp(remainingExp)} EXP ke level berikutnya
                </p>
              </div>
            </section>

            <section
              aria-label="Statistik belajar"
              className="rounded-xl border border-[#262D37] bg-[#12161B] p-5"
            >
              <h2 className="mb-3.5 font-mono text-xs font-bold tracking-wider text-[#8E99A8]">
                STATISTIK
              </h2>
              <div className="flex flex-col gap-2.5">
                {[
                  { label: 'Total EXP', value: formatExp(stats?.total_exp ?? 0), col: color },
                  {
                    label: 'EXP minggu ini',
                    value: `+${formatExp(stats?.weekly_exp ?? 0)}`,
                    col: '#34D399',
                  },
                  {
                    label: 'Quest selesai',
                    value: `${stats?.quests_completed ?? 0}`,
                    col: '#2DD4BF',
                  },
                  {
                    label: 'Streak aktif',
                    value: `${stats?.current_streak ?? 0} hari`,
                    col: '#F59E0B',
                  },
                  {
                    label: 'Streak terbaik',
                    value: `${stats?.longest_streak ?? 0} hari`,
                    col: '#F59E0B',
                  },
                  {
                    label: 'Avg clean code',
                    value: `${Math.round(stats?.clean_code_avg ?? 0)}%`,
                    col: '#A78BFA',
                  },
                  {
                    label: 'Hints dipakai',
                    value: `${stats?.hints_used_total ?? 0}`,
                    col: '#C4CCD6',
                  },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between text-xs">
                    <span className="text-[#C4CCD6]">{item.label}</span>
                    <span className="font-mono font-bold" style={{ color: item.col }}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  )
}
