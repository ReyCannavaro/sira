'use client'

import React from 'react'
import { AlertCircle, CheckCircle, XCircle } from 'lucide-react'
import type { AttemptFeedbackStatus } from '@/lib/ai/socratic'

interface SocraticFeedbackCardProps {
  status: AttemptFeedbackStatus | null
  text: string
  exp: number
  isRetry: boolean
  issues?: string[]
}

const STATUS_CFG: Record<
  AttemptFeedbackStatus,
  { icon: React.ReactNode; color: string; bg: string; border: string; label: string }
> = {
  passed_clean: {
    icon: <CheckCircle size={14} aria-hidden="true" />,
    color: '#34D399',
    bg: '#0D1C15',
    border: '#1E3D2D',
    label: 'Kode Bersih',
  },
  passed_dirty: {
    icon: <CheckCircle size={14} aria-hidden="true" />,
    color: '#2DD4BF',
    bg: '#0E1C1D',
    border: '#1D4042',
    label: 'Quest Selesai',
  },
  logic_error: {
    icon: <XCircle size={14} aria-hidden="true" />,
    color: '#F87171',
    bg: '#1B1113',
    border: '#4C2126',
    label: 'Logika Belum Tepat',
  },
  syntax_error: {
    icon: <AlertCircle size={14} aria-hidden="true" />,
    color: '#F59E0B',
    bg: '#1D160B',
    border: '#4A3615',
    label: 'Kesalahan Sintaks',
  },
}

export function SocraticFeedbackCard({ status, text, exp, isRetry, issues = [] }: SocraticFeedbackCardProps) {
  if (!status) return null
  const cfg = STATUS_CFG[status]

  return (
    <div
      role="status"
      className="rounded-lg p-3.5"
      style={{ border: `1px solid ${cfg.border}`, background: cfg.bg }}
    >
      <div className="mb-1.5 flex items-center gap-2">
        <span style={{ color: cfg.color }}>{cfg.icon}</span>
        <span className="text-xs font-bold" style={{ color: cfg.color }}>{cfg.label}</span>
        {exp > 0 && (
          <span className="ml-auto font-mono text-xs font-bold text-[#34D399]">+{exp} EXP</span>
        )}
        {exp === 0 && isRetry && (status === 'passed_dirty' || status === 'passed_clean') && (
          <span className="ml-auto text-[11px] text-[#8E99A8]">Latihan ulang (+0 EXP)</span>
        )}
      </div>
      <p className="text-xs leading-relaxed text-[#C4CCD6]">{text}</p>
      {issues.length > 0 && (
        <ul className="mt-2 list-disc pl-4 text-xs text-[#8E99A8]">
          {issues.map(issue => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
