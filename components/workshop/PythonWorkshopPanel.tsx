'use client'

import React from 'react'
import { Loader2, Play, Terminal } from 'lucide-react'
import { CodeTextarea } from './CodeTextarea'

interface PythonWorkshopPanelProps {
  value: string
  onChange: (value: string) => void
  onRun: () => void
  output: string
  error: string
  loading: boolean
  ready: boolean
}

export function PythonWorkshopPanel({
  value,
  onChange,
  onRun,
  output,
  error,
  loading,
  ready,
}: PythonWorkshopPanelProps) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <CodeTextarea
        value={value}
        onChange={onChange}
        indentSize={4}
        label="Editor Python"
        onRunShortcut={onRun}
      />

      <div className="flex shrink-0 items-center justify-between border-t border-[#262D37] bg-[#12161B] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: ready ? '#34D399' : '#F59E0B' }}
            aria-hidden="true"
          />
          <span className="font-mono text-[11px] text-[#8E99A8]">
            {ready ? 'Pyodide siap' : 'Loading Python runtime...'}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden text-[11px] text-[#8E99A8] sm:inline">Ctrl+Enter</span>
          <button
            type="button"
            onClick={onRun}
            disabled={loading || !ready}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 font-mono text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:bg-[#262D37] disabled:text-[#8E99A8]"
            style={!loading && ready ? { background: '#34D399', color: '#080A0C' } : undefined}
          >
            {loading ? (
              <>
                <Loader2 size={12} className="animate-spin" aria-hidden="true" /> Running...
              </>
            ) : (
              <>
                <Play size={11} fill="currentColor" aria-hidden="true" /> Run Python
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex h-[35%] shrink-0 flex-col border-t border-[#262D37]">
        <div className="flex shrink-0 items-center gap-2 border-b border-[#262D37] bg-[#12161B] px-3.5 py-1.5">
          <Terminal size={12} className="text-[#8E99A8]" aria-hidden="true" />
          <span className="font-mono text-[11px] font-semibold text-[#8E99A8]">OUTPUT</span>
          {error && <span className="ml-1 font-mono text-[11px] text-[#F87171]">ERROR</span>}
        </div>
        <div className="flex-1 overflow-y-auto bg-[#080A0C] px-3.5 py-2.5 font-mono text-xs">
          {!output && !error && !loading && (
            <span className="text-[#8E99A8]">
              {'// Klik Run atau tekan Ctrl+Enter untuk menjalankan Python'}
            </span>
          )}
          {loading && <span className="text-[#34D399]">Menjalankan...</span>}
          {output && (
            <pre className="m-0 whitespace-pre-wrap break-words text-[#F3F4F6]">{output}</pre>
          )}
          {error && (
            <pre
              className="whitespace-pre-wrap break-words text-[#F87171]"
              style={{ margin: output ? '8px 0 0' : 0 }}
            >
              {error}
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}
