import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { ok, badRequest, unauthorized, serverError } from '@/lib/api/response'
import {
  analyzeCleanCode,
  validateQuestSubmission,
  type SandboxLanguage,
  type ValidatorResult,
} from '@/lib/sandbox'
import { generateSocraticFeedback, type AttemptFeedbackStatus } from '@/lib/ai/socratic'

const MAX_CODE_LENGTH = 50_000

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
  if (!body || typeof body !== 'object') return badRequest('Body tidak valid')

  const { quest_id, submitted_code, hints_used_count = 0, duration_sec = 0 } = body as {
    quest_id?: unknown
    submitted_code?: unknown
    hints_used_count?: unknown
    duration_sec?: unknown
  }

  if (typeof quest_id !== 'string' || !quest_id.trim()) {
    return badRequest('quest_id wajib diisi')
  }
  if (typeof submitted_code !== 'string' || !submitted_code.trim()) {
    return badRequest('submitted_code wajib diisi')
  }
  if (submitted_code.length > MAX_CODE_LENGTH) {
    return badRequest('Kode melebihi batas maksimal 50.000 karakter')
  }

  const hintsUsed = typeof hints_used_count === 'number' && hints_used_count >= 0 ? Math.floor(hints_used_count) : 0
  const durationSec = typeof duration_sec === 'number' && duration_sec >= 0 ? Math.floor(duration_sec) : 0

  const { data: quest } = await admin
    .from('quests')
    .select('title, instructions, exp_reward, language, validator_code')
    .eq('id', quest_id)
    .single()
  if (!quest) return badRequest('Quest tidak ditemukan')

  const q = quest as {
    title: string | null
    instructions: string | null
    exp_reward: number
    language: string
    validator_code: string | null
  }
  const language: SandboxLanguage = q.language === 'python' ? 'python' : 'javascript'

  const { data: priorPassed } = await supabase
    .from('quest_attempts')
    .select('status')
    .eq('user_id', user.id)
    .eq('quest_id', quest_id)
    .in('status', ['passed_clean', 'passed_dirty'])

  const isFirstPass = (priorPassed?.length ?? 0) === 0
  const hasCleanBefore = (priorPassed ?? []).some(a => a.status === 'passed_clean')

  let vr: ValidatorResult
  if (!q.validator_code?.trim()) {
    vr = {
      passed: false,
      results: [{ passed: false, input: '', actual: 'Quest belum dikonfigurasi', expected: '', error: 'no validator' }],
      score: 0,
    }
  } else {
    vr = await validateQuestSubmission(language, submitted_code, q.validator_code)
  }

  const errorMsg = vr.results[0]?.error ?? ''
  const isSyntaxError = Boolean(
    vr._syntaxError ||
    (!vr.passed && /SyntaxError|Unexpected token|IndentationError|TabError|unexpected identifier|ExecutionTimeout/i.test(errorMsg))
  )

  const cleanAnalysis = analyzeCleanCode(submitted_code, language)
  const cleanCodeScore = cleanAnalysis.score

  let attemptStatus: AttemptFeedbackStatus
  if (isSyntaxError) {
    attemptStatus = 'syntax_error'
  } else if (!vr.passed) {
    attemptStatus = 'logic_error'
  } else {
    attemptStatus = cleanCodeScore >= 80 ? 'passed_clean' : 'passed_dirty'
  }

  const passed = attemptStatus === 'passed_clean' || attemptStatus === 'passed_dirty'
  const { feedback: socraticText, source: feedbackSource } = await generateSocraticFeedback({
    userId: user.id,
    questId: quest_id,
    questTitle: q.title,
    questInstructions: q.instructions,
    language,
    status: attemptStatus,
    submittedCode: submitted_code,
    testResults: vr.results,
    cleanCodeScore,
    cleanCodeIssues: cleanAnalysis.issues,
  })

  const baseReward = q.exp_reward ?? 100
  let expEarned = 0
  if (passed) {
    if (isFirstPass) expEarned = hintsUsed === 0 ? baseReward * 2 : baseReward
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
      speed_score: Math.max(0, 100 - Math.floor(durationSec / 60) * 5),
      final_score: passed ? Math.round((vr.score + cleanCodeScore) / 2) : 0,
      exp_earned: expEarned,
      hints_used_count: hintsUsed,
      is_first_pass: isFirstPass && passed,
      execution_output: vr.results[0]?.actual ?? '',
      socratic_feedback: socraticText,
      attempt_duration_sec: durationSec,
    })
    .select('id')
    .single()

  if (insertError) {
    console.error('insert attempt:', insertError)
    return serverError('Gagal menyimpan attempt.')
  }

  let newLevel = 1
  let oldLevel = 1
  let newTotalExp = 0
  let currentStreak = 0
  let longestStreak = 0
  let leveledUp = false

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
      hints_used_total: (s.hints_used_total ?? 0) + hintsUsed,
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
    feedback_source: feedbackSource,
    clean_code_score: cleanCodeScore,
    clean_code_issues: cleanAnalysis.issues,
    exp_earned: expEarned,
    new_total_exp: newTotalExp,
    new_level: newLevel,
    old_level: oldLevel,
    leveled_up: leveledUp,
    current_streak: currentStreak,
    is_first_pass: isFirstPass && passed,
  })
}
