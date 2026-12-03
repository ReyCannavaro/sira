import { timingSafeEqual } from 'node:crypto'
import { NextRequest } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { ok, unauthorized, serverError } from '@/lib/api/response'

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return false
  const authHeader = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  const a = Buffer.from(authHeader)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export async function POST(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return unauthorized('Cron secret tidak valid')
  }

  const admin = createSupabaseAdminClient()
  const { error } = await admin.rpc('reset_weekly_exp_and_rank')
  if (error) {
    console.error('weekly reset rpc error:', error)
    return serverError('Gagal menjalankan reset mingguan.')
  }

  return ok({ reset_at: new Date().toISOString() }, 'Reset mingguan berhasil dijalankan')
}
