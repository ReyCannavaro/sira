'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  ChevronRight,
  Code2,
  Download,
  Eye,
  FolderOpen,
  Layout,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Save,
  Terminal,
  X,
} from 'lucide-react'
import { createSupabaseBrowserClient } from '@/lib/supabase/browser'
import Navbar from '@/components/navigation/Navbar'
import { CodeTextarea } from '@/components/workshop/CodeTextarea'
import { PythonWorkshopPanel } from '@/components/workshop/PythonWorkshopPanel'
import { SaveProjectModal } from '@/components/workshop/SaveProjectModal'
import { ProjectsDrawer } from '@/components/workshop/ProjectsDrawer'
import { WORKSHOP_TEMPLATES } from '@/components/workshop/templates'

interface ConsoleEntry {
  type: 'log' | 'error' | 'warn' | 'info'
  args: string[]
  ts: number
}

interface Profile {
  username: string
  display_name: string
  avatar_url: string | null
}

interface Stats {
  current_level: number
}

const TAB_COLOR = {
  html: '#F59E0B',
  css: '#A78BFA',
  js: '#2DD4BF',
  python: '#34D399',
} as const

export default function WorkshopPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)

  const [html, setHtml] = useState(WORKSHOP_TEMPLATES.hello.html)
  const [css, setCss] = useState(WORKSHOP_TEMPLATES.hello.css)
  const [js, setJs] = useState(WORKSHOP_TEMPLATES.hello.js)
  const [python, setPython] = useState(
    '# Python Workshop\nprint("Halo dari Python!")\n\n# Coba list comprehension\nkuadrat = [x * x for x in range(1, 6)]\nprint("Kuadrat:", kuadrat)'
  )
  const [pyOutput, setPyOutput] = useState('')
  const [pyError, setPyError] = useState('')
  const [pyLoading, setPyLoading] = useState(false)
  const [pyReady, setPyReady] = useState(false)

  const workerRef = useRef<Worker | null>(null)
  const pendingRef = useRef<
    Map<string, (result: { output: string; error: string | null; stderr: string }) => void>
  >(new Map())

  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'js' | 'python'>('html')
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([])
  const [showTemplates, setShowTemplates] = useState(false)
  const [showSave, setShowSave] = useState(false)
  const [showProjects, setShowProjects] = useState(false)
  const [previewFull, setPreviewFull] = useState(false)
  const [autoRun, setAutoRun] = useState(true)
  const [runKey, setRunKey] = useState(0)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [isDirty, setIsDirty] = useState(false)
  const [currentProject, setCurrentProject] = useState<{ id: string; title: string } | null>(null)

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const handleQuickSave = useCallback(async () => {
    if (!currentProject) return
    try {
      const res = await fetch(`/api/workshop/projects/${currentProject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, css, js }),
      })
      const data = await res.json()
      if (data.success) {
        setIsDirty(false)
        showToast('Tersimpan')
      } else {
        showToast(data.error ?? 'Gagal menyimpan', 'error')
      }
    } catch {
      showToast('Koneksi gagal', 'error')
    }
  }, [currentProject, html, css, js, showToast])

  useEffect(() => {
    const sb = createSupabaseBrowserClient()
    sb.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      Promise.all([
        sb.from('profiles').select('username, display_name, avatar_url').eq('id', user.id).single(),
        sb.from('user_stats').select('current_level').eq('user_id', user.id).single(),
      ]).then(([p, s]) => {
        setProfile(p.data)
        setStats(s.data)
      })
    })
  }, [])

  useEffect(() => {
    const worker = new Worker('/pyodide-worker.js')
    worker.onmessage = e => {
      const { id, output, error, stderr } = e.data
      if (id === '__ready__') {
        if (!error) setPyReady(true)
        return
      }
      const resolve = pendingRef.current.get(id)
      if (resolve) {
        resolve({ output, error, stderr })
        pendingRef.current.delete(id)
      }
    }
    const pingTimer = setTimeout(
      () => worker.postMessage({ id: '__ready__', code: 'print("ready")', packages: [] }),
      100
    )
    workerRef.current = worker
    return () => {
      clearTimeout(pingTimer)
      worker.terminate()
    }
  }, [])

  const runPython = (code: string) =>
    new Promise<{ output: string; error: string | null; stderr: string }>(resolve => {
      const id = Math.random().toString(36).slice(2)
      pendingRef.current.set(id, resolve)
      workerRef.current?.postMessage({ id, code, packages: [] })
    })

  useEffect(() => {
    if (!autoRun) return
    const t = setTimeout(() => setRunKey(k => k + 1), 800)
    return () => clearTimeout(t)
  }, [html, css, js, autoRun])

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'console') {
        setConsoleLogs(prev => [
          ...prev.slice(-99),
          { type: e.data.level, args: e.data.args, ts: Date.now() },
        ])
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (currentProject) {
          handleQuickSave()
        } else {
          setShowSave(true)
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [currentProject, handleQuickSave])

  const srcDoc = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>${css}</style>
<script>
['log','error','warn','info'].forEach(function(level) {
  var orig = console[level].bind(console);
  console[level] = function() {
    var args = Array.from(arguments).map(function(a) {
      try { return typeof a === 'object' ? JSON.stringify(a) : String(a); } catch(e) { return String(a); }
    });
    window.parent.postMessage({ type: 'console', level: level, args: args }, '*');
    orig.apply(console, arguments);
  };
});
window.onerror = function(msg, src, line) {
  window.parent.postMessage({ type: 'console', level: 'error', args: [msg + ' (line ' + line + ')'] }, '*');
};
</script>
</head>
<body>
${html
  .replace(/<!DOCTYPE[^>]*>/i, '')
  .replace(/<html[^>]*>/i, '')
  .replace(/<\/html>/i, '')
  .replace(/<head>[\s\S]*<\/head>/i, '')
  .replace(/<body[^>]*>/i, '')
  .replace(/<\/body>/i, '')}
<script>${js}</script>
</body>
</html>`

  const handleRun = () => {
    setConsoleLogs([])
    setRunKey(k => k + 1)
  }

  const handleReset = () => {
    setHtml(WORKSHOP_TEMPLATES.blank.html)
    setCss(WORKSHOP_TEMPLATES.blank.css)
    setJs(WORKSHOP_TEMPLATES.blank.js)
    setConsoleLogs([])
    setRunKey(k => k + 1)
    setCurrentProject(null)
    setIsDirty(false)
  }

  const handleTemplate = (key: string) => {
    const t = WORKSHOP_TEMPLATES[key]
    setHtml(t.html)
    setCss(t.css)
    setJs(t.js)
    setConsoleLogs([])
    setShowTemplates(false)
    setRunKey(k => k + 1)
    setCurrentProject(null)
    setIsDirty(false)
  }

  const handleDownload = () => {
    const full = `<!DOCTYPE html>\n<html lang="id">\n<head>\n<meta charset="UTF-8">\n<style>\n${css}\n</style>\n</head>\n<body>\n${html}\n<script>\n${js}\n</script>\n</body>\n</html>`
    const blob = new Blob([full], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${currentProject?.title ?? 'workshop'}.html`
    a.click()
  }

  const values = { html, css, js }
  const setters = {
    html: (v: string) => {
      setHtml(v)
      setIsDirty(true)
    },
    css: (v: string) => {
      setCss(v)
      setIsDirty(true)
    },
    js: (v: string) => {
      setJs(v)
      setIsDirty(true)
    },
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0B0D10] text-[#F3F4F6]">
      <Navbar
        username={profile?.username ?? ''}
        displayName={profile?.display_name}
        avatarUrl={profile?.avatar_url}
        currentLevel={stats?.current_level}
      />

      <div className="mt-[60px] flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[#262D37] bg-[#12161B] px-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Code2 size={15} className="shrink-0 text-[#2DD4BF]" aria-hidden="true" />
          <span className="truncate font-mono text-xs font-bold text-[#F3F4F6]">
            {currentProject?.title ?? 'Workshop'}
          </span>
          {isDirty && currentProject && (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F59E0B]" title="Ada perubahan belum tersimpan" />
          )}
          {!currentProject && (
            <span className="hidden text-xs text-[#8E99A8] sm:inline">Belum disimpan</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 sm:flex">
            <span className="text-[11px] text-[#8E99A8]">Auto</span>
            <button
              type="button"
              role="switch"
              aria-checked={autoRun}
              aria-label="Auto run preview"
              onClick={() => setAutoRun(v => !v)}
              className="relative h-5 w-9 cursor-pointer rounded-full transition-colors"
              style={{ background: autoRun ? '#2DD4BF' : '#262D37' }}
            >
              <span
                className="absolute top-0.5 h-4 w-4 rounded-full bg-[#F3F4F6] transition-all"
                style={{ left: autoRun ? 18 : 2 }}
              />
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTemplates(v => !v)}
              aria-expanded={showTemplates}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#5E6B7D] px-2.5 py-1.5 text-xs text-[#C4CCD6] hover:bg-[#191F26]"
            >
              <Layout size={12} aria-hidden="true" /> Template
            </button>
            {showTemplates && (
              <div className="absolute right-0 top-full z-20 mt-1.5 min-w-[150px] rounded-lg border border-[#262D37] bg-[#12161B] p-1.5">
                {Object.entries(WORKSHOP_TEMPLATES).map(([key, t]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleTemplate(key)}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-[#C4CCD6] hover:bg-[#191F26] hover:text-[#F3F4F6]"
                  >
                    <ChevronRight size={11} aria-hidden="true" /> {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowProjects(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#5E6B7D] px-2.5 py-1.5 text-xs text-[#C4CCD6] hover:bg-[#191F26]"
          >
            <FolderOpen size={12} aria-hidden="true" /> Proyek
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset workspace"
            className="inline-flex cursor-pointer items-center rounded-md border border-[#5E6B7D] p-1.5 text-[#C4CCD6] hover:bg-[#191F26]"
          >
            <RotateCcw size={12} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Unduh file HTML"
            className="inline-flex cursor-pointer items-center rounded-md border border-[#5E6B7D] p-1.5 text-[#C4CCD6] hover:bg-[#191F26]"
          >
            <Download size={12} aria-hidden="true" />
          </button>

          {currentProject && isDirty ? (
            <button
              type="button"
              onClick={handleQuickSave}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#F59E0B] px-3 py-1.5 font-mono text-xs font-bold text-[#080A0C]"
            >
              <Save size={12} aria-hidden="true" /> Simpan
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSave(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#2DD4BF66] px-3 py-1.5 font-mono text-xs font-bold text-[#2DD4BF] hover:bg-[#191F26]"
            >
              <Save size={12} aria-hidden="true" /> {currentProject ? 'Simpan Baru' : 'Simpan'}
            </button>
          )}

          <button
            type="button"
            onClick={handleRun}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#2DD4BF] px-3 py-1.5 font-mono text-xs font-bold text-[#080A0C]"
          >
            <Play size={11} fill="currentColor" aria-hidden="true" /> Run
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        {!previewFull && (
          <div className="flex h-1/2 w-full shrink-0 flex-col border-b border-[#262D37] md:h-full md:w-1/2 md:border-b-0 md:border-r">
            <div className="flex shrink-0 border-b border-[#262D37] bg-[#12161B]">
              {(['html', 'css', 'js', 'python'] as const).map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className="cursor-pointer border-b-2 px-5 py-2.5 font-mono text-xs font-bold uppercase transition-colors"
                  style={{
                    background: activeTab === tab ? '#080A0C' : 'transparent',
                    color: activeTab === tab ? TAB_COLOR[tab] : '#8E99A8',
                    borderColor: activeTab === tab ? TAB_COLOR[tab] : 'transparent',
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
            {activeTab === 'python' ? (
              <PythonWorkshopPanel
                value={python}
                onChange={v => {
                  setPython(v)
                  setIsDirty(true)
                }}
                onRun={async () => {
                  setPyLoading(true)
                  setPyOutput('')
                  setPyError('')
                  const result = await runPython(python)
                  setPyOutput(result.output)
                  setPyError(result.error ?? result.stderr ?? '')
                  setPyLoading(false)
                }}
                output={pyOutput}
                error={pyError}
                loading={pyLoading}
                ready={pyReady}
              />
            ) : (
              <CodeTextarea
                value={values[activeTab]}
                onChange={setters[activeTab]}
                label={`Editor ${activeTab.toUpperCase()}`}
              />
            )}
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            className="flex flex-col border-b border-[#262D37]"
            style={{ flex: previewFull ? 1 : '0 0 60%' }}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#262D37] bg-[#12161B] px-3.5 py-1.5">
              <div className="flex items-center gap-1.5">
                <Eye size={12} className="text-[#8E99A8]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-semibold text-[#8E99A8]">PREVIEW</span>
              </div>
              <button
                type="button"
                aria-label={previewFull ? 'Perkecil preview' : 'Perbesar preview'}
                onClick={() => setPreviewFull(v => !v)}
                className="cursor-pointer rounded p-1 text-[#8E99A8] hover:text-[#F3F4F6]"
              >
                {previewFull ? <Minimize2 size={12} aria-hidden="true" /> : <Maximize2 size={12} aria-hidden="true" />}
              </button>
            </div>
            <iframe
              key={runKey}
              srcDoc={srcDoc}
              sandbox="allow-scripts allow-modals"
              width="100%"
              height="100%"
              className="flex-1 border-none bg-white"
              title="Preview Workshop"
            />
          </div>

          {!previewFull && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex shrink-0 items-center justify-between border-b border-[#262D37] bg-[#12161B] px-3.5 py-1.5">
                <div className="flex items-center gap-1.5">
                  <Terminal size={12} className="text-[#8E99A8]" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-semibold text-[#8E99A8]">CONSOLE</span>
                  {consoleLogs.length > 0 && (
                    <span className="rounded bg-[#262D37] px-1.5 font-mono text-[10px] text-[#C4CCD6]">
                      {consoleLogs.length}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Bersihkan console"
                  onClick={() => setConsoleLogs([])}
                  className="cursor-pointer rounded p-1 text-[#8E99A8] hover:text-[#F3F4F6]"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto bg-[#080A0C] px-3.5 py-2.5 font-mono text-xs">
                {consoleLogs.length === 0 ? (
                  <span className="text-[#8E99A8]">{'// console.log() akan muncul di sini'}</span>
                ) : (
                  consoleLogs.map((log, i) => {
                    const color =
                      log.type === 'error' ? '#F87171' : log.type === 'warn' ? '#F59E0B' : '#C4CCD6'
                    const prefix = log.type === 'error' ? '!' : log.type === 'warn' ? '?' : '>'
                    return (
                      <div key={i} className="mb-1 flex items-start gap-2">
                        <span className="shrink-0" style={{ color }}>{prefix}</span>
                        <span className="break-all leading-relaxed" style={{ color }}>
                          {log.args.join(' ')}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showTemplates && (
        <div className="fixed inset-0 z-10" onClick={() => setShowTemplates(false)} aria-hidden="true" />
      )}

      {showSave && (
        <SaveProjectModal
          html={html}
          css={css}
          js={js}
          currentProject={null}
          onClose={() => setShowSave(false)}
          onSaved={p => {
            setCurrentProject(p)
            setIsDirty(false)
            setShowSave(false)
            showToast(`"${p.title}" berhasil disimpan`)
          }}
        />
      )}

      {showProjects && (
        <ProjectsDrawer
          currentId={currentProject?.id ?? null}
          onClose={() => setShowProjects(false)}
          onLoad={p => {
            setHtml(p.html)
            setCss(p.css)
            setJs(p.js)
            setCurrentProject({ id: p.id, title: p.title })
            setIsDirty(false)
            setRunKey(k => k + 1)
            setShowProjects(false)
            showToast(`Project "${p.title}" dimuat`)
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 font-mono text-xs font-semibold"
          style={{
            background: toast.type === 'success' ? '#0D1C15' : '#1B1113',
            border: `1px solid ${toast.type === 'success' ? '#1E3D2D' : '#4C2126'}`,
            color: toast.type === 'success' ? '#34D399' : '#F87171',
          }}
        >
          {toast.type === 'success' ? (
            <Check size={13} aria-hidden="true" />
          ) : (
            <AlertCircle size={13} aria-hidden="true" />
          )}
          {toast.msg}
        </div>
      )}
    </div>
  )
}
