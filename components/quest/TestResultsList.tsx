'use client'

import React, { useState } from 'react'
import { CheckCircle, ChevronRight, XCircle } from 'lucide-react'
import type { TestResult } from '@/lib/sandbox'

function TestRow({ result, index }: { result: TestResult; index: number }) {
  const [open, setOpen] = useState(!result.passed)
  const accent = result.passed ? '#34D399' : '#F87171'
  const bg = result.passed ? '#0D1C15' : '#1B1113'
  const border = result.passed ? '#1E3D2D' : '#4C2126'

  return (
    <div className="mb-1.5 overflow-hidden rounded-lg" style={{ border: `1px solid ${border}` }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left"
        style={{ background: bg, color: accent }}
      >
        {result.passed ? <CheckCircle size={14} aria-hidden="true" /> : <XCircle size={14} aria-hidden="true" />}
        <span className="text-xs font-semibold">Test {index + 1}</span>
        {result.input && (
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#C4CCD6]">
            {result.input}
          </span>
        )}
        <ChevronRight
          size={12}
          className="shrink-0 text-[#8E99A8] transition-transform duration-150"
          style={{ transform: open ? 'rotate(90deg)' : 'none' }}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="border-t bg-[#080A0C] px-3 py-2" style={{ borderColor: border }}>
          {result.error && !result.passed && (
            <div className="mb-1.5 font-mono text-xs text-[#F87171]">Error: {result.error}</div>
          )}
          <div className="grid grid-cols-[76px_1fr] gap-x-2 gap-y-1 font-mono text-xs">
            <span className="text-[#8E99A8]">Output:</span>
            <span className="break-all" style={{ color: accent }}>
              {result.actual || '(kosong)'}
            </span>
            <span className="text-[#8E99A8]">Expected:</span>
            <span className="break-all text-[#C4CCD6]">{result.expected}</span>
          </div>
        </div>
      )}
    </div>
  )
}

export function TestResultsList({ results }: { results: TestResult[] }) {
  if (results.length === 0) return null
  const passedCount = results.filter(r => r.passed).length

  return (
    <div className="mb-3.5">
      <div className="mb-2 text-xs font-semibold text-[#8E99A8]">
        Hasil Test: {passedCount}/{results.length} lolos
      </div>
      {results.map((r, i) => (
        <TestRow key={`${i}-${r.input}`} result={r} index={i} />
      ))}
    </div>
  )
}
