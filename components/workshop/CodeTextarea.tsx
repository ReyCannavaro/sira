'use client'

import React, { useCallback, useRef } from 'react'

interface CodeTextareaProps {
  value: string
  onChange: (value: string) => void
  indentSize?: number
  label: string
  onRunShortcut?: () => void
}

export function CodeTextarea({
  value,
  onChange,
  indentSize = 2,
  label,
  onRunShortcut,
}: CodeTextareaProps) {
  const taRef = useRef<HTMLTextAreaElement>(null)
  const lnRef = useRef<HTMLDivElement>(null)
  const lines = value.split('\n').length

  const syncScroll = useCallback(() => {
    if (taRef.current && lnRef.current) {
      lnRef.current.scrollTop = taRef.current.scrollTop
    }
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const ta = e.currentTarget
      const start = ta.selectionStart
      const end = ta.selectionEnd
      const indent = ' '.repeat(indentSize)
      const next = value.slice(0, start) + indent + value.slice(end)
      onChange(next)
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + indentSize
      })
    }
    if (onRunShortcut && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      onRunShortcut()
    }
  }

  return (
    <div className="flex flex-1 overflow-hidden bg-[#080A0C]">
      <div
        ref={lnRef}
        aria-hidden="true"
        className="w-11 shrink-0 select-none overflow-hidden border-r border-[#262D37] bg-[#0B0D10] pt-3.5"
      >
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            className="pr-2.5 text-right font-mono text-[11px] leading-[1.7em] text-[#8E99A8]"
          >
            {i + 1}
          </div>
        ))}
      </div>
      <textarea
        ref={taRef}
        aria-label={label}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onScroll={syncScroll}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        className="flex-1 resize-none overflow-y-auto border-none bg-transparent px-4 py-3.5 font-mono text-[13px] leading-[1.7em] text-[#F3F4F6] outline-none"
      />
    </div>
  )
}
