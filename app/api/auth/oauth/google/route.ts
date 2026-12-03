import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { serverError } from '@/lib/api/response'

function sanitizeRedirectPath(raw: string | null): string {
  if (!raw) return '/adventure'
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/adventure'
  }
  return trimmed
}

async function handleGoogleOAuth(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { searchParams } = new URL(request.url)
  const redirectTo = sanitizeRedirectPath(searchParams.get('redirect_to'))

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/callback?redirect_to=${encodeURIComponent(redirectTo)}`,
      queryParams: { access_type: 'offline', prompt: 'consent' },
    },
  })

  if (error || !data.url) {
    console.error('OAuth error:', error)
    return serverError('Gagal memulai login dengan Google.')
  }

  return NextResponse.redirect(data.url)
}

export async function GET(request: NextRequest) {
  return handleGoogleOAuth(request)
}

export async function POST(request: NextRequest) {
  return handleGoogleOAuth(request)
}
