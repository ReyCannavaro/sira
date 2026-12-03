import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { ok, serverError } from '@/lib/api/response'
import { getAuthUser, parseValidatedBody } from '@/lib/api/auth'
import { updateProfileSchema } from '@/lib/validation/schemas'

export async function GET() {
  const { user, error: authError } = await getAuthUser()
  if (authError) return authError

  const supabase = await createSupabaseServerClient()

  const { data: profile, error } = await supabase
    .from('profiles')
    .select(`
      id, username, display_name, avatar_url, hero_class, bio, is_public, created_at,
      user_stats (
        total_exp, current_level, weekly_exp, quests_completed,
        current_streak, longest_streak, last_active_date,
        hints_used_total, clean_code_avg
      )
    `)
    .eq('id', user!.id)
    .single()

  if (error || !profile) return serverError('Gagal mengambil profil.')

  const { data: badges } = await supabase
    .from('user_badges')
    .select('id, earned_at, is_featured, badge:badges(id, slug, name, description, category, rarity, icon_url)')
    .eq('user_id', user!.id)
    .order('earned_at', { ascending: false })

  return ok({ ...profile, badges: badges ?? [] })
}

export async function PATCH(request: NextRequest) {
  const { user, error: authError } = await getAuthUser()
  if (authError) return authError

  const { data: body, errorResponse } = await parseValidatedBody(request, updateProfileSchema)
  if (errorResponse || !body) return errorResponse!

  const allowed: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  }
  if (body.display_name !== undefined) allowed.display_name = body.display_name
  if (body.bio !== undefined) allowed.bio = body.bio || null
  if (body.avatar_url !== undefined) allowed.avatar_url = body.avatar_url
  if (body.is_public !== undefined) allowed.is_public = body.is_public

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.from('profiles').update(allowed).eq('id', user!.id)
  if (error) return serverError('Gagal update profil.')

  return ok(null, 'Profil berhasil diperbarui')
}
