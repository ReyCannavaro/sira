import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { badRequest, created, serverError } from '@/lib/api/response'
import { parseValidatedBody } from '@/lib/api/auth'
import { registerSchema } from '@/lib/validation/schemas'

export async function POST(request: NextRequest) {
  const { data: body, errorResponse } = await parseValidatedBody(request, registerSchema)
  if (errorResponse || !body) return errorResponse!

  const supabase = await createSupabaseServerClient()

  const { data: existing } = await supabase
    .from('profiles')
    .select('username')
    .eq('username', body.username)
    .maybeSingle()

  if (existing) return badRequest('Username sudah digunakan. Pilih username lain.')

  const { data, error: signUpError } = await supabase.auth.signUp({
    email: body.email.toLowerCase(),
    password: body.password,
    options: {
      data: {
        username: body.username,
        display_name: body.display_name,
        full_name: body.display_name,
      },
    },
  })

  if (signUpError) {
    if (signUpError.message.includes('already registered')) {
      return badRequest('Email sudah terdaftar. Coba login.')
    }
    console.error('signUp error:', signUpError)
    return serverError('Gagal mendaftar. Coba lagi.')
  }

  if (!data.user) return serverError('Gagal membuat akun. Coba lagi.')

  await supabase
    .from('profiles')
    .update({ username: body.username, display_name: body.display_name })
    .eq('id', data.user.id)

  return created(
    {
      user: { id: data.user.id, email: data.user.email },
      session: data.session,
    },
    data.session
      ? 'Akun berhasil dibuat. Selamat datang di SIRA!'
      : 'Akun berhasil dibuat. Cek email untuk verifikasi.'
  )
}
