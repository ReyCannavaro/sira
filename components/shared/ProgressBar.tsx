import React from 'react'

interface ProgressBarProps {
  current: number
  max: number
  color?: string
  height?: number
}

export function ProgressBar({ current, max, color = '#2DD4BF', height = 6 }: ProgressBarProps) {
  const pct = max > 0 ? Math.min((current / max) * 100, 100) : 0
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-[#262D37]"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  )
}
