'use client'

import React, { useMemo, useState } from 'react'
import type { QuestMapData } from '@/types'

const M_COLS = 6
const M_GAP_X = 140
const M_GAP_Y = 130
const M_PAD_X = 60
const M_PAD_Y = 60
const M_YOFF = [0, -25, 15, -15, 25, 0]

function getPos(i: number) {
  const row = Math.floor(i / M_COLS)
  const col = i % M_COLS
  const colX = row % 2 === 0 ? col : M_COLS - 1 - col
  return {
    x: M_PAD_X + colX * M_GAP_X,
    y: M_PAD_Y + row * M_GAP_Y + M_YOFF[colX],
  }
}

function getMapSize(count: number) {
  const rows = Math.max(1, Math.ceil(count / M_COLS))
  return {
    w: M_PAD_X * 2 + (M_COLS - 1) * M_GAP_X,
    h: M_PAD_Y * 2 + (rows - 1) * M_GAP_Y + 80,
  }
}

function makePolyline(pts: { x: number; y: number }[]): string {
  return pts.map(p => `${p.x},${p.y}`).join(' ')
}

interface RegionMapProps {
  quests: QuestMapData[]
  color: string
  selectedId: string | null
  onSelect: (quest: QuestMapData | null) => void
}

export function RegionMap({ quests, color, selectedId, onSelect }: RegionMapProps) {
  const [hoverId, setHoverId] = useState<string | null>(null)
  const allPos = useMemo(() => quests.map((_, i) => getPos(i)), [quests])
  const { w, h } = getMapSize(quests.length)

  const lastDoneIdx = quests.reduce((acc, q, i) => (q.status === 'done' ? i : acc), -1)
  const fullPoints = makePolyline(allPos)
  const donePoints = lastDoneIdx >= 1 ? makePolyline(allPos.slice(0, lastDoneIdx + 1)) : ''

  return (
    <div className="overflow-x-auto overflow-y-auto">
      <div className="relative" style={{ width: w, height: h, minWidth: w }}>
        <svg width={w} height={h} className="pointer-events-none absolute left-0 top-0" aria-hidden="true">
          {fullPoints && (
            <polyline
              points={fullPoints}
              fill="none"
              stroke="#262D37"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {donePoints && (
            <polyline
              points={donePoints}
              fill="none"
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.85"
            />
          )}
        </svg>

        {quests.map((q, i) => {
          const pos = allPos[i]
          const done = q.status === 'done'
          const active = q.status === 'active'
          const locked = q.status === 'locked'
          const hov = hoverId === q.id
          const sel = selectedId === q.id
          const lit = hov || sel
          const R = 22
          const SIZE = R * 2
          const statusLabel = done ? 'Selesai' : active ? 'Aktif' : 'Terkunci'

          return (
            <button
              key={q.id}
              type="button"
              disabled={locked}
              aria-label={`Quest #${q.order_index}: ${q.title} (${statusLabel})`}
              aria-pressed={sel}
              onClick={() => !locked && onSelect(sel ? null : q)}
              onMouseEnter={() => !locked && setHoverId(q.id)}
              onMouseLeave={() => setHoverId(null)}
              onFocus={() => !locked && setHoverId(q.id)}
              onBlur={() => setHoverId(null)}
              className="absolute flex items-center justify-center rounded-full transition-transform duration-150"
              style={{
                left: pos.x - R,
                top: pos.y - R,
                width: SIZE,
                height: SIZE,
                cursor: locked ? 'not-allowed' : 'pointer',
                zIndex: active ? 3 : done ? 2 : 1,
                background: done ? `${color}22` : active ? '#191F26' : '#0B0D10',
                border: locked
                  ? '1px dashed #38424F'
                  : done || active
                  ? `2px solid ${color}`
                  : `1.5px solid ${color}77`,
                boxShadow: active ? `0 0 12px ${color}44` : 'none',
                transform: lit && !locked ? 'scale(1.08)' : 'scale(1)',
              }}
            >
              {done && (
                <svg width={SIZE} height={SIZE} className="pointer-events-none" aria-hidden="true">
                  <path
                    d={`M ${SIZE * 0.28} ${SIZE * 0.52} L ${SIZE * 0.44} ${SIZE * 0.68} L ${SIZE * 0.72} ${SIZE * 0.34}`}
                    fill="none"
                    stroke={color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              {active && (
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: color }}
                  aria-hidden="true"
                />
              )}

              {locked && (
                <svg width={14} height={16} viewBox="0 0 14 16" aria-hidden="true">
                  <rect x="1" y="7" width="12" height="9" rx="2.5" fill="none" stroke="#5E6B7D" strokeWidth="1.5" />
                  <path
                    d="M 3.5 7 L 3.5 4.5 A 3.5 3.5 0 0 1 10.5 4.5 L 10.5 7"
                    fill="none"
                    stroke="#5E6B7D"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              )}

              <span
                className="pointer-events-none absolute font-mono text-[11px] font-bold"
                style={{
                  top: SIZE + 4,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  color: locked ? '#8E99A8' : done ? color : '#C4CCD6',
                  whiteSpace: 'nowrap',
                }}
              >
                {q.order_index}
              </span>

              {lit && !locked && (
                <span
                  className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold"
                  style={{
                    bottom: SIZE + 10,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: '#080A0C',
                    border: `1px solid ${color}`,
                    color: '#F3F4F6',
                  }}
                >
                  {q.title.length > 26 ? `${q.title.slice(0, 25)}...` : q.title}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
