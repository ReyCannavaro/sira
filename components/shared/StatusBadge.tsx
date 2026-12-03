import React from 'react'

interface StatusBadgeProps {
  children: React.ReactNode
  color?: string
  sm?: boolean
}

export function StatusBadge({ children, color = '#2DD4BF', sm = false }: StatusBadgeProps) {
  return (
    <span
      className="inline-flex items-center rounded-md font-mono font-bold"
      style={{
        padding: sm ? '2px 7px' : '3px 9px',
        border: `1px solid ${color}55`,
        background: `${color}15`,
        color,
        fontSize: sm ? 10 : 11,
      }}
    >
      {children}
    </span>
  )
}
