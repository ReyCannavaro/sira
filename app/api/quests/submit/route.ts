import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { ok, badRequest, unauthorized, serverError } from '@/lib/api/response'
import { parseValidatedBody } from '@/lib/api/auth'
import { questSubmitSchema } from '@/lib/validation/schemas'
import {
  analyzeCleanCode,
  validateQuestSubmission,
  type SandboxLanguage,
  type ValidatorResult,
} from '@/lib/sandbox'
import { generateSocraticFeedback, type AttemptFeedbackStatus } from '@/lib/ai/socratic'

async function updateStreakFallback(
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

interface CompletionRpcRow {
  new_total_exp: number
  new_level: number
  old_level: number
  leveled_up: boolean
  current_streak: number
  longest_streak: number
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return unauthorized()
  const admin = createSupabaseAdminClient()

  const { data: body, errorResponse } = await parseValidatedBody(request, questSubmitSchema)
  if (errorResponse || !body) return errorResponse!

  const { quest_id, submitted_code, hints_used_count, duration_sec } = body

  const { data: quest } = await admin
    .from('quests')
    .select('title, instructions, exp_reward, language, validator_code, region:regions(learning_path)')
    .eq('id', quest_id)
    .single()
  if (!quest) return badRequest('Quest tidak ditemukan')

  type QuestRow = {
    title: string | null
    instructions: string | null
    exp_reward: number
    language: string
    validator_code: string | null
    region: { learning_path: string } | { learning_path: string }[] | null
  }
  const q = quest as unknown as QuestRow
  const language: SandboxLanguage = q.language === 'python' ? 'python' : 'javascript'
  const regionObj = Array.isArray(q.region) ? q.region[0] : q.region
  const learningPath = regionObj?.learning_path ?? 'web_dev'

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
    if (isFirstPass) expEarned = hints_used_count === 0 ? baseReward * 2 : baseReward
    if (cleanCodeScore >= 80 && !hasCleanBefore) expEarned += 25
  }
  const speedScore = Math.max(0, 100 - Math.floor(duration_sec / 60) * 5)

  const { data: attempt, error: insertError } = await supabase
    .from('quest_attempts')
    .insert({
      user_id: user.id,
      quest_id,
      submitted_code,
      status: attemptStatus,
      correctness_score: vr.score,
      efficiency_score: cleanCodeScore,
      speed_score: speedScore,
      final_score: passed ? Math.round((vr.score + cleanCodeScore) / 2) : 0,
      exp_earned: expEarned,
      hints_used_count,
      is_first_pass: isFirstPass && passed,
      execution_output: vr.results[0]?.actual ?? '',
      socratic_feedback: socraticText,
      attempt_duration_sec: duration_sec,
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
  let leveledUp = false

  if (passed) {
    const { data: rpcRows, error: rpcError } = await admin.rpc('record_quest_completion', {
      p_user_id: user.id,
      p_exp_earned: expEarned,
      p_is_first_pass: isFirstPass,
      p_clean_code_score: cleanCodeScore,
      p_speed_score: speedScore,
      p_hints_used: hints_used_count,
      p_learning_path: learningPath,
    })

    const rpcRow = Array.isArray(rpcRows) ? (rpcRows[0] as CompletionRpcRow | undefined) : undefined
    if (!rpcError && rpcRow) {
      newTotalExp = rpcRow.new_total_exp
      newLevel = rpcRow.new_level
      oldLevel = rpcRow.old_level
      leveledUp = rpcRow.leveled_up
      currentStreak = rpcRow.current_streak
    } else {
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

      const streak = await updateStreakFallback(admin, user.id, expEarned, isFirstPass)
      currentStreak = streak.currentStreak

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
        longest_streak: streak.longestStreak,
      }, { onConflict: 'user_id' })
    }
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
