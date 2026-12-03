'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'

declare global {
  interface Window {
    monaco: {
      editor: {
        create: (el: HTMLElement, opts: object) => MonacoInstance
        defineTheme: (name: string, data: object) => void
      }
    }
    require: {
      (deps: string[], cb: (m: Window['monaco']) => void): void
      config: (o: object) => void
    }
  }
}

export interface MonacoInstance {
  getValue: () => string
  setValue: (v: string) => void
  onDidChangeModelContent: (fn: () => void) => { dispose: () => void }
  layout: () => void
  dispose: () => void
}

interface MonacoCodeEditorProps {
  value: string
  language: 'javascript' | 'python'
  onChange: (value: string) => void
  onReadyApi?: (setValue: (value: string) => void) => void
}

export function MonacoCodeEditor({ value, language, onChange, onReadyApi }: MonacoCodeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<MonacoInstance | null>(null)
  const onChangeRef = useRef(onChange)
  const initialValueRef = useRef(value)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const setEditorValue = useCallback((next: string) => {
    if (editorRef.current && editorRef.current.getValue() !== next) {
      editorRef.current.setValue(next)
    }
  }, [])

  useEffect(() => {
    onReadyApi?.(setEditorValue)
  }, [onReadyApi, setEditorValue])

  useEffect(() => {
    let disposed = false
    let pollTimer: ReturnType<typeof setInterval> | null = null

    const init = (monaco: Window['monaco']) => {
      if (!containerRef.current || disposed) return
      if (containerRef.current.querySelector('.monaco-editor')) return

      monaco.editor.defineTheme('sira-terminal', {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'comment', foreground: '6B7280', fontStyle: 'italic' },
          { token: 'keyword', foreground: 'C4B5FD' },
          { token: 'string', foreground: '86EFAC' },
          { token: 'number', foreground: 'FDBA74' },
          { token: 'type', foreground: 'FDE68A' },
          { token: 'function', foreground: '7DD3FC' },
          { token: 'variable', foreground: 'F3F4F6' },
          { token: 'operator', foreground: '2DD4BF' },
        ],
        colors: {
          'editor.background': '#080A0C',
          'editor.foreground': '#F3F4F6',
          'editor.lineHighlightBackground': '#12161B',
          'editor.selectionBackground': '#191F26',
          'editorLineNumber.foreground': '#5E6B7D',
          'editorLineNumber.activeForeground': '#C4CCD6',
          'editorCursor.foreground': '#2DD4BF',
          'editorIndentGuide.background1': '#262D37',
          'editorBracketMatch.background': '#191F26',
          'editorBracketMatch.border': '#2DD4BF',
          'editorGutter.background': '#080A0C',
          'scrollbarSlider.background': '#262D37',
          'scrollbarSlider.hoverBackground': '#38424F',
          'editor.findMatchBackground': '#F59E0B40',
        },
      })

      const editor = monaco.editor.create(containerRef.current, {
        value: initialValueRef.current,
        language: language === 'python' ? 'python' : 'javascript',
        theme: 'sira-terminal',
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Cascadia Code', monospace",
        fontLigatures: true,
        lineNumbers: 'on',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: language === 'python' ? 4 : 2,
        insertSpaces: true,
        wordWrap: 'on',
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true, indentation: true },
        suggest: { showKeywords: true, showSnippets: true },
        quickSuggestions: { other: true, comments: false, strings: false },
        scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
        padding: { top: 14, bottom: 14 },
        overviewRulerBorder: false,
        renderLineHighlight: 'gutter',
        contextmenu: false,
      })

      editorRef.current = editor
      setReady(true)
      editor.onDidChangeModelContent(() => {
        if (!disposed) onChangeRef.current(editor.getValue())
      })
    }

    if (typeof window !== 'undefined') {
      if (window.monaco) {
        init(window.monaco)
      } else if (!document.getElementById('monaco-loader')) {
        const script = document.createElement('script')
        script.id = 'monaco-loader'
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs/loader.min.js'
        script.onload = () => {
          window.require.config({
            paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' },
          })
          window.require(['vs/editor/editor.main'], m => {
            window.monaco = m
            init(m)
          })
        }
        document.head.appendChild(script)
      } else {
        pollTimer = setInterval(() => {
          if (window.monaco) {
            if (pollTimer) clearInterval(pollTimer)
            init(window.monaco)
          }
        }, 100)
      }
    }

    return () => {
      disposed = true
      if (pollTimer) clearInterval(pollTimer)
      if (editorRef.current) {
        editorRef.current.dispose()
        editorRef.current = null
      }
    }
  }, [language])

  return (
    <div className="relative h-full w-full flex-1 bg-[#080A0C]">
      {!ready && (
        <div className="absolute inset-0 z-10 flex items-center justify-center gap-2.5 bg-[#080A0C]">
          <Loader2 size={18} className="animate-spin text-[#8E99A8]" aria-hidden="true" />
          <span className="text-sm text-[#8E99A8]">Memuat editor...</span>
        </div>
      )}
      <div ref={containerRef} className="h-full w-full" />
    </div>
  )
}
