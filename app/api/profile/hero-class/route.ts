import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { ok, serverError } from '@/lib/api/response'
import { getAuthUser, parseValidatedBody } from '@/lib/api/auth'
import { heroClassSchema } from '@/lib/validation/schemas'

export async function POST(request: NextRequest) {
  const { user, error: authError } = await getAuthUser()
  if (authError) return authError

  const { data: body, errorResponse } = await parseValidatedBody(request, heroClassSchema)
  if (errorResponse || !body) return errorResponse!

  const supabase = await createSupabaseServerClient()

  const { error } = await supabase
    .from('profiles')
    .update({ hero_class: body.hero_class })
    .eq('id', user!.id)

  if (error) {
    console.error('update hero_class error:', error)
    return serverError('Gagal menyimpan hero class. Coba lagi.')
  }

  return ok({ hero_class: body.hero_class }, 'Hero class berhasil dipilih')
}
