import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { ok, badRequest, unauthorized, serverError } from '@/lib/api/response'
import vm from 'vm'
import { exec } from 'child_process'
import { promisify } from 'util'
import { writeFile, unlink } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { randomBytes } from 'crypto'

const execAsync = promisify(exec)

interface TestResult {
  passed: boolean
  input: string
  actual: string
  expected: string
  error?: string
}
interface ValidatorResult {
  passed: boolean
  results: TestResult[]
  score: number
}

function calcCleanCodeScore(code: string): number {
  let score = 100
  const lines = code.split('\n').filter(l => l.trim().length > 0)
  if (lines.length > 30) score -= 20
  else if (lines.length > 20) score -= 10
  const allowed = new Set(['i','j','k','n','x','y','a','b'])
  for (const m of (code.match(/\b(?:let|var|const)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\b/g) ?? [])) {
    const name = m.split(/\s+/).pop()
    if (name && name.length <= 2 && !allowed.has(name)) score -= 10
  }
  let maxDepth = 0, depth = 0
  for (const ch of code) {
    if (ch === '{') { depth++; if (depth > maxDepth) maxDepth = depth }
    if (ch === '}') depth = Math.max(0, depth - 1)
  }
  if (maxDepth > 4) score -= 20
  else if (maxDepth > 3) score -= 10
  return Math.max(0, Math.min(100, score))
}

function buildFeedback(
  status: string,
  results: TestResult[],
  lang: string
): string {
  if (status === 'syntax_error') {
    return lang === 'python'
      ? 'Ada kesalahan sintaks Python. Periksa indentasi dan penulisan kode.'
      : 'Ada kesalahan sintaks. Periksa kurung kurawal {} dan tanda kurung () sudah berpasangan dengan benar.'
  }
  if (status === 'logic_error') {
    const failed = results.find(r => !r.passed)
    if (!failed?.actual) return 'Kode berjalan tapi tidak menghasilkan output. Pastikan ada return atau console.log.'
    return `Output kamu "${failed.actual.slice(0, 100)}" tapi seharusnya "${failed.expected.slice(0, 100)}". Trace kodemu baris per baris.`
  }
  if (status === 'passed_dirty') return 'Quest selesai! Ada ruang untuk kode yang lebih bersih, perhatikan penamaan variabel dan struktur.'
  if (status === 'passed_clean') return 'Luar biasa! Kode kamu bersih dan logikanya tepat. Wilayah berikutnya menantimu!'
  return ''
}

function makeDomMock() {
  const store: Record<string, unknown> = {}
  const makeEl = (id = '') => ({
    id, style: {}, innerHTML: '', textContent: '', value: '',
    classList: {
      _classes: new Set<string>(),
      toggle(c: string) { 
        if (this._classes.has(c)) this._classes.delete(c)
        else this._classes.add(c)
        store[id + '_' + c] = this._classes.has(c)
        return this._classes.has(c)
      },
      add(c: string) { this._classes.add(c); store[id + '_' + c] = true },
      remove(c: string) { this._classes.delete(c); store[id + '_' + c] = false },
      contains(c: string) { return this._classes.has(c) },
    },
    addEventListener(ev: string, fn: () => void) { store['_ev_' + id + '_' + ev] = fn },
    click() { const f = store['_ev_' + id + '_click'] as (() => void) | undefined; if (f) f() },
    getAttribute(a: string) { return store[id + '_attr_' + a] ?? null },
    setAttribute(a: string, v: unknown) { store[id + '_attr_' + a] = v },
    children: [], childNodes: [],
    appendChild() { return makeEl() },
  })
  return {
    getElementById: (id: string) => makeEl(id),
    querySelector: (sel: string) => makeEl(sel),
    querySelectorAll: () => [],
    createElement: (t: string) => makeEl(t),
    body: { appendChild() { return makeEl() }, innerHTML: '', style: {} },
    head: { appendChild() { return makeEl() } },
  }
}

async function runJSValidator(userCode: string, validatorCode: string): Promise<ValidatorResult> {
  const isSyntaxErr = (msg: string) =>
    /SyntaxError|Unexpected token|Unexpected identifier|Invalid or unexpected/.test(msg)

  const sandbox = {
    Math, JSON, Array, Object, String, Number, Boolean, Date, RegExp, Set, Map,
    parseInt, parseFloat, isNaN, isFinite, Infinity, NaN, undefined,
    Promise,
    document: makeDomMock(),
    window: { location: { href: '' }, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } },
    console: { log: () => {}, error: () => {}, warn: () => {}, info: () => {} },
    setTimeout: (fn: () => void) => { try { fn() } catch {} return 0 },
    clearTimeout: () => {},
    __userCode__: userCode,
    __result__: null as ValidatorResult | null,
  }

  try {
    const ctx = vm.createContext(sandbox)
    const runCode = `
${validatorCode}
try {
  __result__ = validate(__userCode__);
} catch(e) {
  __result__ = { passed: false, results: [{ passed: false, input: 'validate()', actual: e.message, expected: '', error: e.message }], score: 0 };
}
`
    vm.runInContext(runCode, ctx, { timeout: 15000 })
    const r = ctx.__result__ as ValidatorResult | Promise<ValidatorResult> | null

    if (r && typeof (r as Promise<ValidatorResult>).then === 'function') {
      return await (r as Promise<ValidatorResult>)
    }

    if (r && typeof r === 'object' && 'passed' in r) return r as ValidatorResult
    return { passed: false, results: [{ passed: false, input: '', actual: 'validator tidak mengembalikan hasil', expected: '', error: 'invalid result' }], score: 0 }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    const isSyntax = isSyntaxErr(msg)
    return {
      passed: false,
      results: [{ passed: false, input: 'load', actual: msg, expected: '', error: msg }],
      score: 0,
      ...(isSyntax ? { _syntaxError: true } : {}),
    } as ValidatorResult & { _syntaxError?: boolean }
  }
}

async function runPythonValidator(userCode: string, validatorCode: string): Promise<ValidatorResult> {
  const tmpFile = join(tmpdir(), `sira_v_${randomBytes(8).toString('hex')}.py`)
  try {
    const script = `
import json as __json__
import sys

${validatorCode}

__user_code__ = ${JSON.stringify(userCode)}
try:
    __result__ = validate(__user_code__)
    print(__json__.dumps(__result__, ensure_ascii=False))
except Exception as __e__:
    print(__json__.dumps({
        "passed": False,
        "results": [{"passed": False, "input": "validate()", "actual": str(__e__), "expected": "", "error": str(__e__)}],
        "score": 0
    }))
`
    await writeFile(tmpFile, script, 'utf8')
    const pyCmd = process.platform === 'win32' ? 'python' : 'python3'
    const { stdout, stderr } = await execAsync(`${pyCmd} "${tmpFile}"`, { timeout: 15000 })
    const out = (stdout || stderr || '').trim()
    const lines = out.split('\n').filter(l => l.trim())
    for (let i = lines.length - 1; i >= 0; i--) {
      try {
        const parsed = JSON.parse(lines[i]) as ValidatorResult
        if (parsed && typeof parsed === 'object' && 'passed' in parsed) return parsed
      } catch { continue }
    }
    return { passed: false, results: [{ passed: false, input: '', actual: out || 'no output', expected: '', error: 'parse error' }], score: 0 }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    return { passed: false, results: [{ passed: false, input: '', actual: msg, expected: '', error: msg }], score: 0 }
  } finally {
    await unlink(tmpFile).catch(() => {})
  }
}

async function updateStreak(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
  exp: number,
  incrementQuestCount: boolean
) {
  const today = new Date().toISOString().split('T')[0]
  const { data: existingToday } = await admin
    .from('streaks')
    .select('id, quests_done, exp_earned')
    .eq('user_id', userId)
    .eq('activity_date', today)
    .maybeSingle()

  if (existingToday) {
    await admin
      .from('streaks')
      .update({
        quests_done: (existingToday.quests_done ?? 0) + (incrementQuestCount ? 1 : 0),
        exp_earned: (existingToday.exp_earned ?? 0) + exp,
      })
      .eq('id', existingToday.id)
  } else {
    await admin.from('streaks').insert({
      user_id: userId,
      activity_date: today,
      quests_done: 1,
      exp_earned: exp,
    })
  }

  const { data } = await admin.from('streaks').select('activity_date')
    .eq('user_id', userId)
    .gte('activity_date', new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0])
    .order('activity_date', { ascending: false })
  const dates = new Set((data ?? []).map((s: { activity_date: string }) => s.activity_date))
  let streak = 0
  let cur = new Date()
  while (dates.has(cur.toISOString().split('T')[0])) {
    streak++
    cur = new Date(cur.getTime() - 86400000)
  }
  const { data: sr } = await admin.from('user_stats').select('longest_streak').eq('user_id', userId).maybeSingle()
  const longest = Math.max((sr as { longest_streak?: number } | null)?.longest_streak ?? 0, streak)
  return { currentStreak: streak, longestStreak: longest }
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return unauthorized()
  const admin = createSupabaseAdminClient()

  const body = await request.json().catch(() => null)
  if (!body) return badRequest('Body tidak valid')

  const { quest_id, submitted_code, hints_used_count = 0, duration_sec = 0 } = body
  if (!quest_id || !submitted_code) return badRequest('quest_id dan submitted_code wajib diisi')

  const { data: quest } = await supabase
    .from('quests')
    .select('exp_reward, language, validator_code')
    .eq('id', quest_id)
    .single()
  if (!quest) return badRequest('Quest tidak ditemukan')

  const q = quest as { exp_reward: number; language: string; validator_code: string | null }

  const { data: priorPassed } = await supabase
    .from('quest_attempts')
    .select('status')
    .eq('user_id', user.id)
    .eq('quest_id', quest_id)
    .in('status', ['passed_clean', 'passed_dirty'])

  const isFirstPass = (priorPassed?.length ?? 0) === 0
  const hasCleanBefore = (priorPassed ?? []).some(a => a.status === 'passed_clean')

  let vr: ValidatorResult & { _syntaxError?: boolean }
  if (!q.validator_code?.trim()) {
    vr = {
      passed: false,
      results: [{ passed: false, input: '', actual: 'Quest belum dikonfigurasi', expected: '', error: 'no validator' }],
      score: 0
    }
  } else if (q.language === 'python') {
    vr = await runPythonValidator(submitted_code, q.validator_code)
  } else {
    vr = await runJSValidator(submitted_code, q.validator_code) as ValidatorResult & { _syntaxError?: boolean }
  }

  const errorMsg = vr.results[0]?.error ?? ''
  const isSyntaxError = (vr as { _syntaxError?: boolean })._syntaxError ||
    (!vr.passed && /SyntaxError|Unexpected token|IndentationError|unexpected identifier/i.test(errorMsg))

  let attemptStatus: 'syntax_error' | 'logic_error' | 'passed_dirty' | 'passed_clean'
  if (isSyntaxError) {
    attemptStatus = 'syntax_error'
  } else if (!vr.passed) {
    attemptStatus = 'logic_error'
  } else {
    const cs = calcCleanCodeScore(submitted_code)
    attemptStatus = cs >= 80 ? 'passed_clean' : 'passed_dirty'
  }

  const cleanCodeScore = calcCleanCodeScore(submitted_code)
  const passed = attemptStatus === 'passed_clean' || attemptStatus === 'passed_dirty'
  const socraticText = buildFeedback(attemptStatus, vr.results, q.language)
  const baseReward = q.exp_reward ?? 100

  let expEarned = 0
  if (passed) {
    if (isFirstPass) expEarned = hints_used_count === 0 ? baseReward * 2 : baseReward
    if (cleanCodeScore >= 80 && !hasCleanBefore) expEarned += 25
  }

  const { data: attempt, error: insertError } = await supabase
    .from('quest_attempts')
    .insert({
      user_id: user.id,
      quest_id,
      submitted_code,
      status: attemptStatus,
      correctness_score: vr.score,
      efficiency_score: cleanCodeScore,
      speed_score: Math.max(0, 100 - Math.floor((duration_sec ?? 0) / 60) * 5),
      final_score: passed ? Math.round((vr.score + cleanCodeScore) / 2) : 0,
      exp_earned: expEarned,
      hints_used_count,
      is_first_pass: isFirstPass && passed,
      execution_output: vr.results[0]?.actual ?? '',
      socratic_feedback: socraticText,
      attempt_duration_sec: duration_sec ?? 0,
    })
    .select('id')
    .single()

  if (insertError) {
    console.error('insert attempt:', insertError)
    return serverError('Gagal menyimpan attempt.')
  }

  let newLevel = 1, oldLevel = 1, newTotalExp = 0
  let currentStreak = 0, longestStreak = 0, leveledUp = false

  if (passed) {
    const { data: stats } = await admin
      .from('user_stats')
      .select('total_exp,current_level,weekly_exp,quests_completed,clean_code_avg,hints_used_total,current_streak,longest_streak')
      .eq('user_id', user.id)
      .single()

    const s = (stats as Record<string, number> | null) ?? {
      total_exp: 0, current_level: 1, weekly_exp: 0,
      quests_completed: 0, clean_code_avg: 0,
      hints_used_total: 0, current_streak: 0, longest_streak: 0,
    }

    oldLevel = s.current_level ?? 1
    newTotalExp = (s.total_exp ?? 0) + expEarned
    newLevel = Math.floor(1 + Math.sqrt(newTotalExp / 500))
    leveledUp = newLevel > oldLevel

    const nc = isFirstPass ? (s.quests_completed ?? 0) + 1 : (s.quests_completed ?? 0)
    const newAvg = isFirstPass
      ? (((s.clean_code_avg ?? 0) * (Math.max(nc, 1) - 1)) + cleanCodeScore) / Math.max(nc, 1)
      : (s.clean_code_avg ?? 0)

    const streak = await updateStreak(admin, user.id, expEarned, isFirstPass)
    currentStreak = streak.currentStreak
    longestStreak = streak.longestStreak

    await admin.from('user_stats').upsert({
      user_id: user.id,
      total_exp: newTotalExp,
      current_level: newLevel,
      weekly_exp: (s.weekly_exp ?? 0) + expEarned,
      quests_completed: nc,
      clean_code_avg: Math.round(newAvg * 100) / 100,
      hints_used_total: (s.hints_used_total ?? 0) + hints_used_count,
      last_active_date: new Date().toISOString().split('T')[0],
      current_streak: currentStreak,
      longest_streak: longestStreak,
    }, { onConflict: 'user_id' })
  }

  return ok({
    attempt_id: (attempt as { id: string } | null)?.id,
    status: attemptStatus,
    execution_output: vr.results[0]?.actual ?? '',
    test_results: vr.results,
    socratic_feedback: socraticText,
    clean_code_score: cleanCodeScore,
    exp_earned: expEarned,
    new_total_exp: newTotalExp,
    new_level: newLevel,
    old_level: oldLevel,
    leveled_up: leveledUp,
    current_streak: currentStreak,
    is_first_pass: isFirstPass && passed,
  })
}