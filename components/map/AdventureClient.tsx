'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/navigation/Navbar'
import { ProgressBar } from '@/components/shared/ProgressBar'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getLevelProgress } from '@/lib/utils/level'
import { formatExp } from '@/lib/utils/format'
import { REGION_META, type QuestsByRegion, type RegionKey } from './constants'
import { RegionMap } from './RegionMap'
import { ActiveQuestCard, QuestPanel, RegionTabs } from './RegionTabs'
import type { QuestMapData } from '@/types'

interface AdventureClientProps {
  profile: {
    username: string
    display_name: string
    avatar_url: string | null
    hero_class: string | null
  }
  stats: {
    current_level: number
    total_exp: number
    weekly_exp: number
    current_streak: number
  }
  questsByRegion: QuestsByRegion
  initialNotice?: string
}

export function AdventureClient({
  profile,
  stats,
  questsByRegion,
  initialNotice = '',
}: AdventureClientProps) {
  const router = useRouter()
  const [selectedQuest, setSelectedQuest] = useState<QuestMapData | null>(null)
  const [activeRegion, setActiveRegion] = useState<RegionKey>('coastal')
  const [notice, setNotice] = useState(initialNotice)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const lvProgress = getLevelProgress(stats.total_exp)
  const activeAll = [
    ...questsByRegion.coastal.filter(q => q.status === 'active').map(q => ({ quest: q, region: 'coastal' as RegionKey })),
    ...questsByRegion.highlands.filter(q => q.status === 'active').map(q => ({ quest: q, region: 'highlands' as RegionKey })),
    ...questsByRegion.citadel.filter(q => q.status === 'active').map(q => ({ quest: q, region: 'citadel' as RegionKey })),
  ]

  const currentMeta = REGION_META[activeRegion]
  const currentQuests = questsByRegion[activeRegion]
  const currentColor = currentMeta.color

  function regionOfQuest(id: string): RegionKey {
    if (questsByRegion.coastal.some(q => q.id === id)) return 'coastal'
    if (questsByRegion.highlands.some(q => q.id === id)) return 'highlands'
    return 'citadel'
  }

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F3F4F6]">
      <Navbar
        username={profile.username}
        displayName={profile.display_name}
        avatarUrl={profile.avatar_url}
        currentLevel={stats.current_level}
      />

      {notice && (
        <div
          role="status"
          className="fixed left-1/2 top-16 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#F59E0B66] bg-[#12161B] px-5 py-2 font-mono text-xs text-[#F3F4F6]"
        >
          {notice}
        </div>
      )}

      <main className="mx-auto max-w-[1400px] px-4 pb-12 pt-20 sm:px-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-0.5 font-mono text-xl font-bold text-[#F3F4F6]">
              Adventure Map
            </h1>
            <p className="text-sm text-[#8E99A8]">
              {profile.display_name || profile.username || 'Prajurit'} ·{' '}
              {activeAll.length > 0 ? `${activeAll.length} quest aktif` : 'Semua quest selesai'}
            </p>
          </div>
          <div className="flex gap-5">
            {[
              { label: 'EXP', value: formatExp(stats.total_exp), color: '#F3F4F6' },
              { label: 'Streak', value: `${stats.current_streak}d`, color: '#F59E0B' },
              { label: 'Minggu ini', value: `+${formatExp(stats.weekly_exp)}`, color: '#2DD4BF' },
            ].map(s => (
              <div key={s.label} className="text-right">
                <p className="text-[11px] text-[#8E99A8]">{s.label}</p>
                <p className="font-mono text-sm font-bold" style={{ color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-4 flex items-center gap-3.5 rounded-xl border border-[#262D37] bg-[#12161B] px-4 py-2.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border font-mono text-base font-bold"
            style={{
              background: '#080A0C',
              borderColor: `${currentColor}66`,
              color: currentColor,
            }}
          >
            {stats.current_level}
          </div>
          <div className="flex-1">
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-[#8E99A8]">Level {stats.current_level} ke {stats.current_level + 1}</span>
              <span className="font-mono font-bold" style={{ color: currentColor }}>
                {lvProgress.percent}%
              </span>
            </div>
            <ProgressBar current={lvProgress.currentExp} max={lvProgress.neededExp} color={currentColor} height={5} />
          </div>
        </div>

        <RegionTabs
          activeRegion={activeRegion}
          questsByRegion={questsByRegion}
          onSelectRegion={r => {
            setActiveRegion(r)
            setSelectedQuest(null)
          }}
        />

        <div className="flex flex-col items-start gap-4 lg:flex-row">
          <div className="w-full min-w-0 flex-1 rounded-xl border border-[#262D37] bg-[#12161B]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262D37] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold" style={{ color: currentColor }}>
                  {currentMeta.label}
                </span>
                <StatusBadge color={currentColor} sm>{currentMeta.subtitle}</StatusBadge>
              </div>
              <div className="flex gap-3 text-[11px] text-[#8E99A8]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: currentColor }} aria-hidden="true" />
                  Aktif
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full opacity-55" style={{ background: currentColor }} aria-hidden="true" />
                  Selesai
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#38424F]" aria-hidden="true" />
                  Terkunci
                </span>
              </div>
            </div>

            {currentQuests.length === 0 ? (
              <div className="py-16 text-center text-sm text-[#8E99A8]">
                Belum ada quest aktif di region ini.
              </div>
            ) : (
              <RegionMap
                quests={currentQuests}
                color={currentColor}
                selectedId={selectedQuest?.id ?? null}
                onSelect={setSelectedQuest}
              />
            )}
          </div>

          <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-[290px]">
            {selectedQuest && (
              <QuestPanel
                quest={selectedQuest}
                color={currentColor}
                regionSlug={REGION_META[regionOfQuest(selectedQuest.id)].slug}
                onStart={p => router.push(p)}
                onClose={() => setSelectedQuest(null)}
              />
            )}

            <div className="overflow-hidden rounded-xl border border-[#262D37] bg-[#12161B]">
              <div className="flex items-center justify-between border-b border-[#262D37] px-3.5 py-2.5">
                <span className="font-mono text-xs font-bold text-[#C4CCD6]">Quest Aktif</span>
                {activeAll.length > 0 && <StatusBadge color="#2DD4BF" sm>{activeAll.length}</StatusBadge>}
              </div>
              <div className="flex max-h-[360px] flex-col gap-1.5 overflow-y-auto p-2">
                {activeAll.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#8E99A8]">Semua quest selesai!</p>
                ) : (
                  activeAll.map(({ quest, region }) => (
                    <ActiveQuestCard
                      key={quest.id}
                      quest={quest}
                      color={REGION_META[region].color}
                      regionSlug={REGION_META[region].slug}
                      onFocus={() => {
                        setActiveRegion(region)
                        setSelectedQuest(quest)
                      }}
                      onStart={p => router.push(p)}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#262D37] bg-[#12161B] p-3.5">
              <p className="mb-3 font-mono text-xs font-bold text-[#C4CCD6]">Progress Region</p>
              <div className="flex flex-col gap-2.5">
                {(Object.entries(REGION_META) as [RegionKey, (typeof REGION_META)[RegionKey]][]).map(([key, meta]) => {
                  const list = questsByRegion[key]
                  const done = list.filter(q => q.status === 'done').length
                  const total = list.length || 40
                  return (
                    <div key={key}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-[#8E99A8]">{meta.label}</span>
                        <span className="font-mono text-[11px] font-bold" style={{ color: meta.color }}>
                          {done}/{total}
                        </span>
                      </div>
                      <ProgressBar current={done} max={total} color={meta.color} height={4} />
                    </div>
                  )
                })}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
