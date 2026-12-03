'use client'

import React from 'react'
import { DIFF_COLOR, DIFF_LABEL, REGION_META, type QuestsByRegion, type RegionKey } from './constants'
import { StatusBadge } from '@/components/shared/StatusBadge'
import type { QuestMapData } from '@/types'

interface RegionTabsProps {
  activeRegion: RegionKey
  questsByRegion: QuestsByRegion
  onSelectRegion: (region: RegionKey) => void
}

export function RegionTabs({ activeRegion, questsByRegion, onSelectRegion }: RegionTabsProps) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {(Object.entries(REGION_META) as [RegionKey, (typeof REGION_META)[RegionKey]][]).map(([key, meta]) => {
        const active = activeRegion === key
        const list = questsByRegion[key]
        const done = list.filter(q => q.status === 'done').length
        const total = list.length || 40
        const pct = Math.round((done / total) * 100)

        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelectRegion(key)}
            aria-pressed={active}
            className="flex min-w-[180px] flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left transition-colors sm:flex-none"
            style={{
              background: active ? '#191F26' : '#12161B',
              border: `1px solid ${active ? meta.color : '#262D37'}`,
            }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: meta.color, opacity: active ? 1 : 0.5 }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="mb-0.5 font-mono text-xs font-bold" style={{ color: active ? meta.color : '#C4CCD6' }}>
                {meta.label}
              </p>
              <p className="text-[11px] text-[#8E99A8]">{meta.subtitle}</p>
              <div className="mt-1.5 h-0.5 overflow-hidden rounded-full bg-[#262D37]">
                <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: meta.color }} />
              </div>
            </div>
            <span className="shrink-0 font-mono text-[11px] font-bold" style={{ color: active ? meta.color : '#8E99A8' }}>
              {done}/{total}
            </span>
          </button>
        )
      })}
    </div>
  )
}

interface QuestPanelProps {
  quest: QuestMapData
  color: string
  regionSlug: string
  onStart: (path: string) => void
  onClose: () => void
}

export function QuestPanel({ quest, color, regionSlug, onStart, onClose }: QuestPanelProps) {
  const done = quest.status === 'done'
  return (
    <div className="overflow-hidden rounded-xl border bg-[#12161B]" style={{ borderColor: `${color}66` }}>
      <div className="p-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <StatusBadge color={DIFF_COLOR[quest.difficulty] ?? '#8E99A8'} sm>
            {DIFF_LABEL[quest.difficulty] ?? quest.difficulty}
          </StatusBadge>
          <StatusBadge color="#34D399" sm>+{quest.exp_reward} EXP</StatusBadge>
          {done && <StatusBadge color="#34D399" sm>Selesai</StatusBadge>}
        </div>
        <p className="mb-1 font-mono text-sm font-bold leading-snug text-[#F3F4F6]">
          {quest.title}
        </p>
        <p className="mb-3.5 text-xs text-[#8E99A8]">Quest #{quest.order_index}</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#5E6B7D] bg-transparent px-3 py-2 text-xs text-[#C4CCD6] hover:bg-[#191F26]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => onStart(`/adventure/${regionSlug}/${quest.slug}`)}
            className="flex-1 cursor-pointer rounded-lg px-3 py-2 font-mono text-xs font-bold transition-colors"
            style={
              done
                ? { border: `1px solid ${color}`, background: 'transparent', color }
                : { border: 'none', background: color, color: '#080A0C' }
            }
          >
            {done ? 'Kerjakan Ulang' : 'Mulai Quest'}
          </button>
        </div>
      </div>
    </div>
  )
}

interface ActiveQuestCardProps {
  quest: QuestMapData
  color: string
  regionSlug: string
  onFocus: () => void
  onStart: (path: string) => void
}

export function ActiveQuestCard({ quest, color, regionSlug, onFocus, onStart }: ActiveQuestCardProps) {
  return (
    <div className="rounded-lg border border-[#262D37] bg-[#0B0D10] p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onFocus}
          className="min-w-0 flex-1 cursor-pointer truncate bg-transparent text-left font-mono text-xs font-bold text-[#F3F4F6] hover:underline"
        >
          {quest.title}
        </button>
        <StatusBadge color={DIFF_COLOR[quest.difficulty] ?? '#8E99A8'} sm>
          {DIFF_LABEL[quest.difficulty] ?? quest.difficulty}
        </StatusBadge>
      </div>
      <div className="flex items-center justify-between">
        <StatusBadge color={color} sm>+{quest.exp_reward} EXP</StatusBadge>
        <button
          type="button"
          onClick={() => onStart(`/adventure/${regionSlug}/${quest.slug}`)}
          className="cursor-pointer rounded-md px-3 py-1 font-mono text-[11px] font-bold text-[#080A0C]"
          style={{ background: color }}
        >
          Mulai
        </button>
      </div>
    </div>
  )
}
