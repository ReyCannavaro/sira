'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle,
  Code2,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react'
import { MonacoCodeEditor } from '@/components/quest/MonacoCodeEditor'
import { TestResultsList } from '@/components/quest/TestResultsList'
import { SocraticFeedbackCard } from '@/components/quest/SocraticFeedbackCard'
import { ExpRewardToast } from '@/components/quest/ExpRewardToast'
import type { AttemptFeedbackStatus } from '@/lib/ai/socratic'
import type { TestResult } from '@/lib/sandbox'

interface Quest {
  id: string
  slug: string
  title: string
  story_intro: string | null
  instructions: string
  language: 'javascript' | 'python'
  starter_code: string | null
  expected_output: string
  test_cases: { input: string; expected_output: string }[]
  hints: { level: number; text: string }[]
  difficulty: string
  exp_reward: number
  order_index: number
  prerequisite_quest_id: string | null
}

interface Region {
  slug: string
  name: string
  color: string
}

interface NextQuest {
  slug: string
  title: string
  difficulty: string
  exp_reward: number
}

interface LastAttempt {
  submitted_code: string
  status: string
  exp_earned: number
  socratic_feedback: string | null
}

const DIFF_COLOR: Record<string, string> = {
  easy: '#34D399',
  normal: '#2DD4BF',
  hard: '#A78BFA',
  expert: '#F59E0B',
}

const DIFF_LABEL: Record<string, string> = {
  easy: 'Mudah',
  normal: 'Normal',
  hard: 'Sulit',
  expert: 'Expert',
}

export default function QuestEditorClient({
  quest,
  region,
  lastAttempt,
  isFirstPass,
  nextQuest,
}: {
  quest: Quest
  region: Region
  lastAttempt: LastAttempt | null
  isFirstPass: boolean
  userId: string
  nextQuest: NextQuest | null
}) {
  const router = useRouter()
  const setEditorValueRef = useRef<((v: string) => void) | null>(null)

  const [code, setCode] = useState(lastAttempt?.submitted_code ?? quest.starter_code ?? '')
  const [feedback, setFeedback] = useState<{
    status: AttemptFeedbackStatus
    text: string
    exp: number
    issues: string[]
  } | null>(null)
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [hintText, setHintText] = useState<string | null>(null)
  const [startTime] = useState(() => Date.now())
  const [runOutput, setRunOutput] = useState<string | null>(null)
  const [running, setRunning] = useState(false)
  const [panel, setPanel] = useState<'instructions' | 'output'>('instructions')
  const [mobileView, setMobileView] = useState<'instructions' | 'editor' | 'output'>('editor')
  const [expPopup, setExpPopup] = useState<{
    exp: number
    streak: number
    leveledUp: boolean
    newLevel: number
  } | null>(null)

  const isPython = quest.language === 'python'
  const isRetry = !isFirstPass
  const hintsLeft = (quest.hints?.length ?? 0) - hintsUsed
  const passed = feedback?.status === 'passed_clean' || feedback?.status === 'passed_dirty'
  const regionColor = region.color || '#2DD4BF'

  const pyWorkerRef = useRef<Worker | null>(null)
  const pyPendingRef = useRef<
    Map<string, (res: { output: string; stderr: string; result: string | null; error: string | null }) => void>
  >(new Map())

  useEffect(() => {
    if (!isPython) return
    const worker = new Worker('/pyodide-worker.js')
    worker.onmessage = (
      e: MessageEvent<{ id: string; output?: string; stderr?: string; result?: string | null; error?: string | null }>
    ) => {
      const { id, output = '', stderr = '', result = null, error = null } = e.data
      const resolve = pyPendingRef.current.get(id)
      if (resolve) {
        pyPendingRef.current.delete(id)
        resolve({ output, stderr, result, error })
      }
    }
    pyWorkerRef.current = worker
    const pendingMap = pyPendingRef.current
    return () => {
      pendingMap.clear()
      worker.terminate()
      pyWorkerRef.current = null
    }
  }, [isPython])

  const handleRun = useCallback(async () => {
    setPanel('output')
    setMobileView('output')
    if (isPython) {
      if (!pyWorkerRef.current) {
        setRunOutput('// Python runtime belum siap, coba lagi sebentar.')
        return
      }
      setRunning(true)
      setRunOutput('Menjalankan Python...')
      const id = Math.random().toString(36).slice(2)
      const res = await new Promise<{
        output: string
        stderr: string
        result: string | null
        error: string | null
      }>(resolve => {
        pyPendingRef.current.set(id, resolve)
        pyWorkerRef.current?.postMessage({ id, code, packages: [] })
      })
      setRunning(false)
      if (res.error) {
        setRunOutput([res.stderr, res.error].filter(Boolean).join('\n'))
      } else {
        const out = [res.output, res.stderr, !res.output && res.result ? res.result : '']
          .filter(Boolean)
          .join('\n')
          .trim()
        setRunOutput(out || '// Tidak ada output\n// Tambahkan print() untuk melihat hasil')
      }
      return
    }

    setRunning(true)
    try {
      const res = await fetch('/api/quests/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language: 'javascript' }),
      })
      const payload = await res.json()
      if (!res.ok || !payload.success) {
        setRunOutput(`// ${payload.error ?? 'Gagal menjalankan kode'}`)
        return
      }
      const out = (payload.data?.outputs ?? []).join('\n').trim()
      setRunOutput(out || '// Tidak ada output\n// Tambahkan console.log() untuk melihat hasil')
    } catch {
      setRunOutput('// Gagal terhubung ke server eksekusi')
    } finally {
      setRunning(false)
    }
  }, [code, isPython])

  const handleSubmit = async () => {
    if (submitting || !code.trim()) return
    setSubmitting(true)
    setFeedback(null)
    setTestResults([])
    setRunOutput(null)
    const dur = Math.round((Date.now() - startTime) / 1000)

    try {
      const res = await fetch('/api/quests/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quest_id: quest.id,
          submitted_code: code,
          hints_used_count: hintsUsed,
          duration_sec: dur,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setFeedback({
          status: 'syntax_error',
          text: data.error ?? 'Terjadi kesalahan server.',
          exp: 0,
          issues: [],
        })
        setPanel('output')
        setMobileView('output')
        return
      }

      const d = data.data
      setFeedback({
        status: d?.status as AttemptFeedbackStatus,
        text: d?.socratic_feedback ?? '',
        exp: d?.exp_earned ?? 0,
        issues: d?.clean_code_issues ?? [],
      })
      if (d?.test_results?.length) {
        setTestResults(d.test_results)
        setPanel('output')
        setMobileView('output')
      }

      const isPassed = d?.status === 'passed_clean' || d?.status === 'passed_dirty'
      if (isPassed && (d?.exp_earned ?? 0) > 0) {
        setExpPopup({
          exp: d.exp_earned,
          streak: d.current_streak ?? 0,
          leveledUp: d.leveled_up ?? false,
          newLevel: d.new_level ?? 1,
        })
        setTimeout(() => setExpPopup(null), 4500)
      }
      if (isPassed) {
        fetch('/api/badges/award', { method: 'POST' }).catch(() => {})
        setTimeout(() => router.refresh(), 2000)
      }
    } catch {
      setFeedback({
        status: 'syntax_error',
        text: 'Koneksi gagal. Periksa internet dan coba lagi.',
        exp: 0,
        issues: [],
      })
      setPanel('output')
      setMobileView('output')
    } finally {
      setSubmitting(false)
    }
  }

  const handleHint = () => {
    const h = quest.hints?.[hintsUsed]
    if (!h) return
    setHintText(h.text)
    setHintsUsed(n => n + 1)
    setPanel('instructions')
    setMobileView('instructions')
  }

  const handleReset = () => {
    const starter = quest.starter_code ?? ''
    setCode(starter)
    setEditorValueRef.current?.(starter)
    setFeedback(null)
    setRunOutput(null)
    setTestResults([])
  }

  const instructionsContent = (
    <>
      {quest.story_intro && (
        <div className="mb-3.5 rounded-lg border border-[#262D37] bg-[#0B0D10] p-3 text-xs italic leading-relaxed text-[#C4CCD6]">
          {quest.story_intro}
        </div>
      )}
      <div className="mb-4 text-sm leading-relaxed text-[#F3F4F6]">{quest.instructions}</div>

      <div className="mb-4">
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8E99A8]">
          Output yang Diharapkan
        </div>
        <pre className="max-h-32 overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-[#262D37] bg-[#080A0C] p-2.5 font-mono text-xs text-[#2DD4BF]">
          {quest.expected_output}
        </pre>
      </div>

      {quest.test_cases?.filter(tc => tc.input).length > 0 && (
        <div className="mb-4">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8E99A8]">
            Test Cases
          </div>
          {quest.test_cases
            .filter(tc => tc.input)
            .slice(0, 3)
            .map((tc, i) => (
              <div key={i} className="mb-1.5 rounded-md border border-[#262D37] bg-[#080A0C] px-2.5 py-2 font-mono text-xs">
                <div>
                  <span className="text-[#8E99A8]">Input: </span>
                  <span className="text-[#C4CCD6]">{tc.input}</span>
                </div>
                <div>
                  <span className="text-[#8E99A8]">Output: </span>
                  <span className="text-[#2DD4BF]">{tc.expected_output}</span>
                </div>
              </div>
            ))}
        </div>
      )}

      <div className="mb-4 rounded-lg border border-[#262D37] bg-[#0B0D10] p-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#8E99A8]">
          Hadiah EXP
        </div>
        {[
          { label: isRetry ? 'Attempt lagi' : 'Tanpa hint', val: isRetry ? '+0' : `+${quest.exp_reward * 2}`, color: '#34D399' },
          { label: 'Dengan hint', val: `+${quest.exp_reward}`, color: '#2DD4BF' },
          { label: 'Clean Code >= 80', val: '+25 bonus', color: '#A78BFA' },
        ].map(r => (
          <div key={r.label} className="mb-1 flex justify-between text-xs last:mb-0">
            <span className="text-[#8E99A8]">{r.label}</span>
            <span className="font-mono font-bold" style={{ color: r.color }}>{r.val}</span>
          </div>
        ))}
      </div>

      {hintText && (
        <div className="mb-3 rounded-lg border border-[#4A3615] bg-[#1D160B] p-3">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#F59E0B]">
            <Lightbulb size={13} aria-hidden="true" />
            Hint
          </div>
          <p className="text-xs leading-relaxed text-[#FDE68A]">{hintText}</p>
        </div>
      )}

      <SocraticFeedbackCard
        status={feedback?.status ?? null}
        text={feedback?.text ?? ''}
        exp={feedback?.exp ?? 0}
        isRetry={isRetry}
        issues={feedback?.issues}
      />

      {passed && nextQuest && (
        <button
          type="button"
          onClick={() => router.push(`/adventure/${region.slug}/${nextQuest.slug}`)}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold text-[#080A0C]"
          style={{ background: regionColor }}
        >
          Quest Berikutnya <ArrowRight size={13} aria-hidden="true" />
        </button>
      )}
    </>
  )

  const outputContent = (
    <>
      <TestResultsList results={testResults} />
      {feedback && (
        <div className="mb-3.5">
          <SocraticFeedbackCard
            status={feedback.status}
            text={feedback.text}
            exp={feedback.exp}
            isRetry={isRetry}
            issues={feedback.issues}
          />
        </div>
      )}
      {runOutput && (
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8E99A8]">
            Console
          </div>
          <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-[#262D37] bg-[#080A0C] p-3 font-mono text-xs text-[#C4CCD6]">
            {runOutput}
          </pre>
        </div>
      )}
      {passed && nextQuest && (
        <button
          type="button"
          onClick={() => router.push(`/adventure/${region.slug}/${nextQuest.slug}`)}
          className="mb-3.5 mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold text-[#080A0C]"
          style={{ background: regionColor }}
        >
          Quest Berikutnya <ArrowRight size={13} aria-hidden="true" />
        </button>
      )}
      {!testResults.length && !runOutput && !feedback && (
        <div className="mt-12 text-center text-[#8E99A8]">
          <Terminal size={28} className="mx-auto mb-3 opacity-60" aria-hidden="true" />
          <p className="text-xs">
            Klik <strong>Run</strong> untuk preview atau <strong>Submit Quest</strong> untuk dinilai.
          </p>
        </div>
      )}
    </>
  )

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0B0D10] text-[#F3F4F6]">
      {expPopup && <ExpRewardToast {...expPopup} />}

      <header className="flex h-12 shrink-0 items-center gap-2.5 border-b border-[#262D37] bg-[#12161B] px-3.5">
        <button
          type="button"
          onClick={() => router.push('/adventure')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[#C4CCD6] hover:bg-[#191F26]"
        >
          <ArrowLeft size={14} aria-hidden="true" /> Peta
        </button>
        <span className="text-[#262D37]" aria-hidden="true">|</span>
        <span className="hidden text-xs text-[#8E99A8] sm:inline">{region.name}</span>
        <span className="hidden text-[#262D37] sm:inline" aria-hidden="true">/</span>
        <span className="truncate font-mono text-xs font-bold" style={{ color: regionColor }}>
          #{quest.order_index} {quest.title}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <span
            className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
            style={{
              color: DIFF_COLOR[quest.difficulty] ?? '#8E99A8',
              border: `1px solid ${(DIFF_COLOR[quest.difficulty] ?? '#8E99A8')}55`,
            }}
          >
            {DIFF_LABEL[quest.difficulty] ?? quest.difficulty}
          </span>
          <span className="hidden rounded-md border border-[#34D39955] px-2 py-0.5 font-mono text-[11px] text-[#34D399] sm:inline">
            +{quest.exp_reward} EXP
          </span>
          <span className="rounded-md border border-[#262D37] bg-[#080A0C] px-2 py-0.5 font-mono text-[11px] text-[#C4CCD6]">
            {quest.language === 'python' ? 'Python' : 'JavaScript'}
          </span>
        </div>
      </header>

      <div className="flex border-b border-[#262D37] bg-[#12161B] md:hidden">
        {([
          { id: 'instructions', label: 'Instruksi', Icon: BookOpen },
          { id: 'editor', label: 'Editor', Icon: Code2 },
          { id: 'output', label: 'Output', Icon: Terminal },
        ] as const).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMobileView(id)
              if (id === 'instructions' || id === 'output') setPanel(id)
            }}
            className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 border-b-2 text-xs font-semibold"
            style={{
              color: mobileView === id ? '#F3F4F6' : '#8E99A8',
              borderColor: mobileView === id ? regionColor : 'transparent',
            }}
          >
            <Icon size={13} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <main className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className={`${
            mobileView === 'editor' ? 'hidden' : 'flex'
          } w-full shrink-0 flex-col overflow-hidden border-r border-[#262D37] bg-[#12161B] md:flex md:w-[370px]`}
        >
          <div className="hidden shrink-0 border-b border-[#262D37] md:flex">
            {(['instructions', 'output'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setPanel(tab)}
                className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 border-b-2 text-xs font-semibold"
                style={{
                  color: panel === tab ? '#F3F4F6' : '#8E99A8',
                  borderColor: panel === tab ? regionColor : 'transparent',
                }}
              >
                {tab === 'instructions' ? (
                  <>
                    <BookOpen size={13} aria-hidden="true" /> Instruksi
                  </>
                ) : (
                  <>
                    <Terminal size={13} aria-hidden="true" /> Output
                  </>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {panel === 'instructions' ? instructionsContent : outputContent}
          </div>
        </aside>

        <section
          className={`${
            mobileView === 'editor' ? 'flex' : 'hidden'
          } min-w-0 flex-1 flex-col overflow-hidden bg-[#080A0C] md:flex`}
        >
          <div className="flex h-9 shrink-0 items-center border-b border-[#262D37] bg-[#12161B] px-3">
            <div className="flex items-center gap-2 rounded-t border border-b-0 border-[#262D37] bg-[#080A0C] px-3 py-1 font-mono text-xs text-[#C4CCD6]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: quest.language === 'python' ? '#38BDF8' : '#F59E0B' }}
                aria-hidden="true"
              />
              solution.{quest.language === 'python' ? 'py' : 'js'}
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#5E6B7D] px-2.5 py-1 text-xs text-[#C4CCD6] hover:bg-[#191F26]"
            >
              <RotateCcw size={11} aria-hidden="true" /> Reset
            </button>
          </div>

          <MonacoCodeEditor
            value={code}
            language={quest.language}
            onChange={setCode}
            onReadyApi={fn => {
              setEditorValueRef.current = fn
            }}
          />

          <div className="flex shrink-0 items-center gap-2 border-t border-[#262D37] bg-[#12161B] px-3 py-2">
            <button
              type="button"
              onClick={handleHint}
              disabled={hintsLeft === 0}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold"
              style={{
                borderColor: hintsLeft > 0 ? '#F59E0B66' : '#262D37',
                color: hintsLeft > 0 ? '#F59E0B' : '#5E6B7D',
                cursor: hintsLeft > 0 ? 'pointer' : 'not-allowed',
              }}
            >
              <Lightbulb size={13} aria-hidden="true" /> Hint ({hintsLeft})
            </button>

            <button
              type="button"
              onClick={handleRun}
              disabled={!code.trim() || running}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[#5E6B7D] px-3 text-xs font-semibold text-[#F3F4F6] hover:bg-[#191F26] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {running ? (
                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
              ) : (
                <Play size={11} fill="currentColor" aria-hidden="true" />
              )}
              {running ? 'Running...' : 'Run'}
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || !code.trim()}
              className="flex h-9 flex-1 items-center justify-center gap-2 rounded-md text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                background: submitting || !code.trim() ? '#262D37' : passed ? '#0D1C15' : regionColor,
                color: submitting || !code.trim() ? '#8E99A8' : passed ? '#34D399' : '#080A0C',
                border: passed ? '1px solid #34D39955' : 'none',
              }}
            >
              {submitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" /> Memvalidasi...
                </>
              ) : passed ? (
                <>
                  <CheckCircle size={13} aria-hidden="true" /> Selesai!
                </>
              ) : (
                <>
                  <Play size={12} fill="currentColor" aria-hidden="true" /> Submit Quest
                </>
              )}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
