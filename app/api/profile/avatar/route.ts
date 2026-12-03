import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { ok, badRequest, serverError } from '@/lib/api/response'
import { getAuthUser } from '@/lib/api/auth'

const ALLOWED_AVATAR_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

function hasValidImageSignature(bytes: Uint8Array, mime: string): boolean {
  if (mime === 'image/png') {
    return bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  }
  if (mime === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }
  if (mime === 'image/webp') {
    return bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  }
  return false
}

export async function POST(request: NextRequest) {
  const { user, error: authError } = await getAuthUser()
  if (authError) return authError

  const formData = await request.formData()
  const file = formData.get('file') as File | null

  if (!file) return badRequest('File tidak ditemukan')
  const ext = ALLOWED_AVATAR_TYPES[file.type]
  if (!ext) return badRequest('Format gambar harus PNG, JPG, atau WebP')
  if (file.size > 2 * 1024 * 1024) return badRequest('Ukuran file maksimal 2MB')

  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  if (!hasValidImageSignature(bytes, file.type)) {
    return badRequest('Isi file tidak cocok dengan format gambar yang diizinkan')
  }

  const supabase = await createSupabaseServerClient()
  const path = `avatars/${user!.id}.${ext}`

  const stalePaths = Object.values(ALLOWED_AVATAR_TYPES)
    .filter(e => e !== ext)
    .map(e => `avatars/${user!.id}.${e}`)
  if (stalePaths.length > 0) {
    await supabase.storage.from('avatars').remove(stalePaths)
  }

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, buffer, { upsert: true, contentType: file.type })

  if (uploadError) {
    console.error('upload avatar error:', uploadError)
    return serverError('Gagal upload avatar.')
  }

  const { data: { publicUrl } } = supabase.storage
    .from('avatars')
    .getPublicUrl(path)

  await supabase.from('profiles')
    .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
    .eq('id', user!.id)

  return ok({ avatar_url: publicUrl }, 'Avatar berhasil diupdate')
}

export async function DELETE() {
  const { user, error: authError } = await getAuthUser()
  if (authError) return authError

  const supabase = await createSupabaseServerClient()

  await supabase.storage.from('avatars').remove([
    `avatars/${user!.id}.jpg`,
    `avatars/${user!.id}.jpeg`,
    `avatars/${user!.id}.png`,
    `avatars/${user!.id}.webp`,
  ])

  await supabase.from('profiles')
    .update({ avatar_url: null, updated_at: new Date().toISOString() })
    .eq('id', user!.id)

  return ok(null, 'Avatar dihapus')
}
