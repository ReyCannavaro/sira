'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  GraduationCap,
  Hash,
  Shield,
  Users,
  Zap,
} from 'lucide-react'
import Navbar from '@/components/navigation/Navbar'
import { formatExp } from '@/lib/utils/format'

interface CommunityInfo {
  id: string
  name: string
  description: string | null
  type: 'squad' | 'school'
  invite_code: string | null
  is_public: boolean
  focus_topic: string | null
  member_count: number
  weekly_exp_total: number
  squad_war_rank: number | null
  created_at: string
}

interface MemberItem {
  id: string
  user_id: string
  role: string
  joined_at: string
  weekly_exp_contribution: number
  profile: {
    username: string
    display_name: string
    avatar_url: string | null
    hero_class: string | null
  } | null
}

interface ViewerInfo {
  username: string
  displayName: string | null
  avatarUrl: string | null
  currentLevel: number
}

const HERO_COLOR: Record<string, string> = {
  logic_warrior: '#F59E0B',
  web_mage: '#2DD4BF',
  data_ranger: '#A78BFA',
}

export default function CommunityDetailClient({
  community,
  members,
  isMember,
  viewer,
}: {
  community: CommunityInfo
  members: MemberItem[]
  isMember: boolean
  viewer: ViewerInfo
}) {
  const [copied, setCopied] = useState(false)
  const col = community.type === 'school' ? '#F59E0B' : '#2DD4BF'
  const typeLabel = community.type === 'school' ? 'Sekolah' : 'Squad'

  const copyCode = async () => {
    if (!community.invite_code) return
    try {
      await navigator.clipboard.writeText(community.invite_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6]">
      <Navbar
        username={viewer.username}
        displayName={viewer.displayName ?? undefined}
        avatarUrl={viewer.avatarUrl}
        currentLevel={viewer.currentLevel}
      />

      <main className="mx-auto max-w-5xl px-4 pb-14 pt-20 sm:px-6">
        <div className="mb-5">
          <Link
            href="/community"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#262D37] bg-[#12161B] px-3.5 text-xs font-medium text-[#C4CCD6] transition-colors hover:border-[#5E6B7D] hover:bg-[#191F26] hover:text-[#F3F4F6]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Kembali ke Community Hub</span>
          </Link>
        </div>

        <section className="mb-6 rounded-xl border border-[#262D37] bg-[#12161B] p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-[#080A0C]"
                  style={{ borderColor: `${col}55` }}
                >
                  {community.type === 'squad' ? (
                    <Shield size={20} color={col} aria-hidden="true" />
                  ) : (
                    <GraduationCap size={20} color={col} aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h1 className="font-mono text-xl font-bold text-[#F3F4F6]">
                    {community.name}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-md border bg-[#080A0C] px-2 py-0.5 font-mono text-xs font-semibold"
                      style={{ borderColor: `${col}44`, color: col }}
                    >
                      {typeLabel}
                    </span>
                    <span className="rounded-md border border-[#262D37] bg-[#080A0C] px-2 py-0.5 font-mono text-xs text-[#C4CCD6]">
                      {community.is_public ? 'Publik' : 'Privat'}
                    </span>
                    {community.focus_topic && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#262D37] bg-[#080A0C] px-2 py-0.5 font-mono text-xs text-[#8E99A8]">
                        <Hash size={11} color={col} aria-hidden="true" />
                        <span>{community.focus_topic}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {community.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-[#C4CCD6]">
                  {community.description}
                </p>
              )}
            </div>

            {isMember && community.invite_code && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#262D37] bg-[#080A0C] px-4 py-3 sm:shrink-0">
                <div>
                  <div className="font-mono text-[11px] text-[#8E99A8]">KODE UNDANGAN</div>
                  <div className="mt-0.5 font-mono text-base font-bold tracking-widest text-[#F3F4F6]">
                    {community.invite_code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={copyCode}
                  aria-label="Salin kode undangan"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#5E6B7D] bg-[#12161B] px-3 font-mono text-xs font-semibold text-[#C4CCD6] hover:border-[#2DD4BF] hover:bg-[#191F26] hover:text-[#F3F4F6]"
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
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#262D37] pt-5 sm:grid-cols-3">
            <div className="rounded-lg border border-[#262D37] bg-[#080A0C] p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#8E99A8]">
                <Users size={13} aria-hidden="true" />
                <span>Total Anggota</span>
              </div>
              <p className="mt-1 font-mono text-lg font-bold text-[#F3F4F6]">
                {community.member_count}
              </p>
            </div>
            <div className="rounded-lg border border-[#262D37] bg-[#080A0C] p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-[#8E99A8]">
                <Zap size={13} color={col} aria-hidden="true" />
                <span>EXP Minggu Ini</span>
              </div>
              <p className="mt-1 font-mono text-lg font-bold" style={{ color: col }}>
                {formatExp(community.weekly_exp_total)}
              </p>
            </div>
            <div className="rounded-lg border border-[#262D37] bg-[#080A0C] p-3.5">
              <div className="text-xs text-[#8E99A8]">Peringkat Squad War</div>
              <p className="mt-1 font-mono text-lg font-bold text-[#A78BFA]">
                {community.squad_war_rank ? `#${community.squad_war_rank}` : 'Belum Terperingkat'}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#262D37] bg-[#12161B]">
          <div className="flex items-center justify-between border-b border-[#262D37] px-5 py-3.5">
            <h2 className="font-mono text-xs font-bold tracking-wider text-[#C4CCD6]">
              DAFTAR ANGGOTA ({members.length})
            </h2>
            <span className="text-xs text-[#8E99A8]">Diurutkan berdasarkan EXP mingguan</span>
          </div>

          {members.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#8E99A8]">
              Belum ada data anggota yang dapat ditampilkan.
            </div>
          ) : (
            <div className="divide-y divide-[#262D37]">
              {members.map((m, idx) => {
                const heroCol = m.profile?.hero_class
                  ? HERO_COLOR[m.profile.hero_class] ?? '#2DD4BF'
                  : '#2DD4BF'
                const displayName = m.profile?.display_name ?? 'Anggota Privat'
                const username = m.profile?.username
                const initial = displayName[0]?.toUpperCase() ?? '?'

                const rowContent = (
                  <>
                    <span className="w-7 shrink-0 font-mono text-xs font-bold text-[#8E99A8]">
                      #{idx + 1}
                    </span>

                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-[#080A0C]"
                      style={{ borderColor: `${heroCol}66` }}
                    >
                      {m.profile?.avatar_url ? (
                        <Image
                          src={m.profile.avatar_url}
                          alt={displayName}
                          width={36}
                          height={36}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-mono text-xs font-bold" style={{ color: heroCol }}>
                          {initial}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#F3F4F6]">
                          {displayName}
                        </span>
                        {m.role === 'leader' && (
                          <span className="inline-flex items-center gap-1 rounded border border-[#F59E0B]/40 bg-[#080A0C] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F59E0B]">
                            <Crown size={10} aria-hidden="true" />
                            <span>Leader</span>
                          </span>
                        )}
                      </div>
                      {username && (
                        <p className="font-mono text-xs text-[#8E99A8]">@{username}</p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-mono text-sm font-bold" style={{ color: col }}>
                        +{formatExp(m.weekly_exp_contribution)} EXP
                      </p>
                      <p className="text-xs text-[#8E99A8]">minggu ini</p>
                    </div>
                  </>
                )

                return username ? (
                  <Link
                    key={m.id}
                    href={`/profile/${username}`}
                    className="flex min-h-[60px] items-center gap-3 px-5 py-3 transition-colors hover:bg-[#191F26]"
                  >
                    {rowContent}
                  </Link>
                ) : (
                  <div key={m.id} className="flex min-h-[60px] items-center gap-3 px-5 py-3">
                    {rowContent}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
