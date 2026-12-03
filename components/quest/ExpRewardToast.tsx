'use client'

import React from 'react'
import { Flame, TrendingUp, Zap } from 'lucide-react'

interface ExpRewardToastProps {
  exp: number
  streak: number
  leveledUp: boolean
  newLevel: number
}

export function ExpRewardToast({ exp, streak, leveledUp, newLevel }: ExpRewardToastProps) {
  return (
    <div className="fixed bottom-16 right-5 z-50 flex flex-col gap-2" role="status">
      <div className="flex items-center gap-2.5 rounded-lg border border-[#1E3D2D] bg-[#0D1C15] px-4 py-2.5">
        <Zap size={15} className="text-[#34D399]" aria-hidden="true" />
        <span className="font-mono text-sm font-bold text-[#34D399]">+{exp} EXP</span>
      </div>
      {streak > 1 && (
        <div className="flex items-center gap-2 rounded-lg border border-[#4A3615] bg-[#1D160B] px-3.5 py-2">
          <Flame size={14} className="text-[#F59E0B]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#F59E0B]">{streak} hari streak!</span>
        </div>
      )}
      {leveledUp && (
        <div className="flex items-center gap-2 rounded-lg border border-[#3B2E68] bg-[#161228] px-3.5 py-2">
          <TrendingUp size={14} className="text-[#A78BFA]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#A78BFA]">Level Up ke Lv.{newLevel}!</span>
        </div>
      )}
    </div>
  )
}
