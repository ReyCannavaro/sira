'use client'

import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Trophy, Medal, Zap, Shield } from 'lucide-react'
import Navbar from '@/components/navigation/Navbar'
import { formatExp } from '@/lib/utils/format'

interface Entry {
  rank: number
  user_id: string
  total_exp: number
  current_level: number
  weekly_exp: number
  quests_completed: number
  username: string
  display_name: string
  avatar_url: string | null
  hero_class: string | null
  is_me: boolean
}

interface LeaderboardClientProps {
  profile: { username: string; display_name: string; avatar_url: string | null }
  currentLevel: number
}

const HERO_COLOR: Record<string, string> = {
  logic_warrior: '#F59E0B',
  web_mage: '#2DD4BF',
  data_ranger: '#A78BFA',
}

function HeroIcon({ heroClass, size = 12 }: { heroClass: string | null; size?: number }) {
  const col = heroClass ? HERO_COLOR[heroClass] ?? '#8E99A8' : '#8E99A8'
  if (heroClass === 'logic_warrior') return <Shield size={size} color={col} strokeWidth={1.75} aria-hidden="true" />
  if (heroClass === 'web_mage') return <Zap size={size} color={col} strokeWidth={1.75} aria-hidden="true" />
  if (heroClass === 'data_ranger') return <Trophy size={size} color={col} strokeWidth={1.75} aria-hidden="true" />
  return null
}

function RankBadge({ rank }: { rank: number }) {
  const medals: Record<number, { color: string; bg: string }> = {
    1: { color: '#F59E0B', bg: '#F59E0B18' },
    2: { color: '#C4CCD6', bg: '#C4CCD618' },
    3: { color: '#FB923C', bg: '#FB923C18' },
  }
  const medal = medals[rank]
  if (medal) {
    return (
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
        style={{ background: medal.bg, border: `1px solid ${medal.color}55` }}
      >
        <Medal size={15} color={medal.color} strokeWidth={2} aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
      <span className="font-mono text-xs font-bold text-[#8E99A8]">#{rank}</span>
    </div>
  )
}

function Avatar({ entry, size = 40 }: { entry: Entry; size?: number }) {
  const col = entry.hero_class ? HERO_COLOR[entry.hero_class] ?? '#2DD4BF' : '#2DD4BF'
  const initial = (entry.display_name || entry.username || '?')[0].toUpperCase()
  return (
    <div
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full font-mono font-bold"
      style={{
        width: size,
        height: size,
        background: `${col}18`,
        border: `2px solid ${col}66`,
        fontSize: size * 0.4,
        color: col,
      }}
    >
      {entry.avatar_url ? (
        <Image src={entry.avatar_url} alt={entry.display_name || entry.username} width={size} height={size} unoptimized className="h-full w-full object-cover" />
      ) : (
        initial
      )}
    </div>
  )
}

function EntryRow({ entry, onClick }: { entry: Entry; onClick: () => void }) {
  const col = entry.hero_class ? HERO_COLOR[entry.hero_class] ?? '#2DD4BF' : '#2DD4BF'
  const isMe = entry.is_me

  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-1.5 flex w-full cursor-pointer items-center gap-3.5 rounded-xl px-4 py-3 text-left transition-colors"
      style={{
        background: isMe ? '#191F26' : '#12161B',
        border: `1px solid ${isMe ? '#2DD4BF66' : '#262D37'}`,
      }}
    >
      <RankBadge rank={entry.rank} />
      <Avatar entry={entry} size={38} />

      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center gap-2">
          <span
            className="truncate font-mono text-sm font-bold"
            style={{ color: isMe ? '#2DD4BF' : '#F3F4F6' }}
          >
            {entry.display_name}
          </span>
          {isMe && (
            <span className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#2DD4BF] border border-[#2DD4BF55]">
              KAMU
            </span>
          )}
          <HeroIcon heroClass={entry.hero_class} size={11} />
        </div>
        <div className="text-xs text-[#8E99A8]">
          @{entry.username} · <span style={{ color: col }}>Lv.{entry.current_level}</span> · {entry.quests_completed} quest
        </div>
      </div>

      <div className="shrink-0 text-right">
        <div className="font-mono text-sm font-bold" style={{ color: entry.rank <= 3 || isMe ? col : '#F3F4F6' }}>
          {formatExp(entry.total_exp)}
        </div>
        <div className="text-[10px] text-[#8E99A8]">TOTAL EXP</div>
        {entry.weekly_exp > 0 && (
          <div className="font-mono text-[11px] text-[#34D399]">
            +{formatExp(entry.weekly_exp)} minggu ini
          </div>
        )}
      </div>
    </button>
  )
}

function Podium({ entries }: { entries: Entry[] }) {
  if (entries.length < 3) return null
  const order = [entries[1], entries[0], entries[2]]
  const heights = [108, 136, 92]
  const ranks = [2, 1, 3]

  return (
    <div className="mb-9 flex items-end justify-center gap-2">
      {order.map((e, i) => {
        const col = e.hero_class ? HERO_COLOR[e.hero_class] ?? '#2DD4BF' : '#2DD4BF'
        const rank = ranks[i]
        const height = heights[i]
        const initial = (e.display_name || e.username || '?')[0].toUpperCase()

        return (
          <div key={e.user_id} className="flex max-w-[180px] flex-1 flex-col items-center gap-1.5">
            <div
              className="flex items-center justify-center overflow-hidden rounded-full font-mono font-bold"
              style={{
                width: rank === 1 ? 56 : 46,
                height: rank === 1 ? 56 : 46,
                background: `${col}18`,
                border: `${rank === 1 ? 3 : 2}px solid ${col}`,
                fontSize: rank === 1 ? 22 : 18,
                color: col,
              }}
            >
              {e.avatar_url ? (
                <Image src={e.avatar_url} alt={e.display_name || e.username} width={rank === 1 ? 56 : 46} height={rank === 1 ? 56 : 46} unoptimized className="h-full w-full object-cover" />
              ) : (
                initial
              )}
            </div>

            <div className="text-center">
              <p className="max-w-[140px] truncate font-mono text-xs font-bold" style={{ color: col }}>
                {e.display_name}
              </p>
              <p className="text-[11px] text-[#8E99A8]">Lv.{e.current_level}</p>
            </div>

            <div
              className="flex w-full flex-col items-center gap-1.5 rounded-t-lg border border-b-0 pt-3"
              style={{
                height,
                background: '#12161B',
                borderColor: `${col}55`,
              }}
            >
              <RankBadge rank={rank} />
              <span className="font-mono text-xs font-bold" style={{ color: col }}>
                {formatExp(e.total_exp)}
              </span>
              <span className="text-[10px] text-[#8E99A8]">EXP</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function LeaderboardClient({ profile, currentLevel }: LeaderboardClientProps) {
  const router = useRouter()
  const [entries, setEntries] = useState<Entry[]>([])
  const [myRank, setMyRank] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)

  useEffect(() => {
    let active = true
    fetch(`/api/leaderboard/global?page=${page}&limit=50`)
      .then(r => r.json())
      .then(lbData => {
        if (!active) return
        if (!lbData.success) {
          setErrorMsg(lbData.error ?? 'Gagal memuat leaderboard.')
          setLoading(false)
          return
        }
        const newEntries: Entry[] = lbData.data?.entries ?? []
        setEntries(prev => (page === 1 ? newEntries : [...prev, ...newEntries]))
        setMyRank(lbData.data?.my_rank ?? null)
        setHasMore(newEntries.length >= 50)
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setErrorMsg('Koneksi gagal saat memuat leaderboard.')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page])

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6]">
      <Navbar
        username={profile.username}
        displayName={profile.display_name}
        avatarUrl={profile.avatar_url}
        currentLevel={currentLevel}
      />

      <main className="mx-auto max-w-[780px] px-6 pb-12 pt-20">
        <div className="mb-9 text-center">
          <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#F59E0B55] bg-[#12161B]">
            <Trophy size={22} color="#F59E0B" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="mb-1.5 font-mono text-2xl font-bold text-[#F3F4F6]">
            Leaderboard Global
          </h1>
          <p className="text-sm text-[#8E99A8]">
            Top learner SIRA berdasarkan total EXP
          </p>

          {myRank && !loading && (
            <div className="mt-3.5 inline-flex items-center gap-2 rounded-lg border border-[#2DD4BF55] bg-[#12161B] px-4 py-1.5">
              <span className="text-xs text-[#C4CCD6]">Posisi kamu</span>
              <span className="font-mono text-base font-bold text-[#2DD4BF]">#{myRank}</span>
            </div>
          )}
        </div>

        {!loading && !errorMsg && entries.length >= 3 && (
          <Podium entries={entries.slice(0, 3)} />
        )}

        {loading ? (
          <div className="flex flex-col gap-1.5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="shimmer h-16 rounded-xl" />
            ))}
          </div>
        ) : errorMsg ? (
          <div className="rounded-xl border border-[#F8717155] bg-[#1B1113] p-6 text-center">
            <p className="mb-3 text-sm text-[#F87171]">{errorMsg}</p>
            <button
              type="button"
              onClick={() => {
                setErrorMsg('')
                setLoading(true)
                setPage(1)
              }}
              className="cursor-pointer rounded-lg border border-[#5E6B7D] bg-[#12161B] px-4 py-2 font-mono text-xs font-bold text-[#F3F4F6]"
            >
              Coba Lagi
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#8E99A8]">
            Belum ada data leaderboard.
          </div>
        ) : (
          <>
            {entries.map(e => (
              <EntryRow
                key={e.user_id}
                entry={e}
                onClick={() => e.username && router.push(`/profile/${e.username}`)}
              />
            ))}

            {hasMore && (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => setPage(p => p + 1)}
                  className="cursor-pointer rounded-lg border border-[#2DD4BF66] bg-[#12161B] px-7 py-2.5 font-mono text-xs font-bold text-[#2DD4BF] hover:bg-[#191F26]"
                >
                  Muat lebih banyak
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
