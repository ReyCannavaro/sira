import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { badRequest, ok, serverError } from '@/lib/api/response'
import { getAuthUser, parseValidatedBody } from '@/lib/api/auth'
import { joinCommunitySchema } from '@/lib/validation/schemas'

interface JoinRpcRow {
  status: 'invalid_code' | 'already_member' | 'joined'
  community_id: string | null
  community_name: string | null
}

export async function POST(request: NextRequest) {
  const { user, error: authError } = await getAuthUser()
  if (authError) return authError

  const { data: body, errorResponse } = await parseValidatedBody(request, joinCommunitySchema)
  if (errorResponse || !body) return errorResponse!

  const code = body.invite_code.toUpperCase()
  const admin = createSupabaseAdminClient()

  const { data: rpcRows, error: rpcError } = await admin.rpc('join_community_atomic', {
    p_user_id: user!.id,
    p_invite_code: code,
  })

  const row = Array.isArray(rpcRows) ? (rpcRows[0] as JoinRpcRow | undefined) : undefined
  if (!rpcError && row) {
    if (row.status === 'invalid_code') {
      return badRequest('Kode undangan tidak valid atau sudah kadaluarsa.')
    }
    if (row.status === 'already_member') {
      return badRequest('Kamu sudah menjadi anggota komunitas ini.')
    }
    return ok(
      { community_id: row.community_id, name: row.community_name },
      `Berhasil bergabung ke ${row.community_name}!`
    )
  }

  const supabase = await createSupabaseServerClient()
  const { data: community, error: findError } = await supabase
    .from('communities')
    .select('id, name, type, member_count')
    .eq('invite_code', code)
    .single()

  if (findError || !community) return badRequest('Kode undangan tidak valid atau sudah kadaluarsa.')

  const { data: existing } = await supabase
    .from('community_members')
    .select('id')
    .eq('community_id', community.id)
    .eq('user_id', user!.id)
    .maybeSingle()

  if (existing) return badRequest('Kamu sudah menjadi anggota komunitas ini.')

  const { error: joinError } = await supabase
    .from('community_members')
    .insert({ community_id: community.id, user_id: user!.id, role: 'member' })

  if (joinError) return serverError('Gagal bergabung ke komunitas.')

  await supabase
    .from('communities')
    .update({ member_count: (community.member_count ?? 0) + 1 })
    .eq('id', community.id)

  return ok({ community_id: community.id, name: community.name }, `Berhasil bergabung ke ${community.name}!`)
}
