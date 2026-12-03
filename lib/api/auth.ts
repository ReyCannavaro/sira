import type { z } from 'zod'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { badRequest, unauthorized } from './response'

export async function getAuthUser() {
  const supabase = await createSupabaseServerClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return { user: null, error: unauthorized('Kamu harus login terlebih dahulu') }
  }
  return { user, error: null }
}

export async function parseBody<T>(
  request: Request
): Promise<{ body: T | null; error: string | null }> {
  try {
    const body = (await request.json()) as T
    return { body, error: null }
  } catch {
    return { body: null, error: 'Request body harus berupa JSON yang valid' }
  }
}

export async function parseValidatedBody<TSchema extends z.ZodTypeAny>(
  request: Request,
  schema: TSchema
): Promise<{ data: z.infer<TSchema> | null; errorResponse: ReturnType<typeof badRequest> | null }> {
  const { body, error } = await parseBody<unknown>(request)
  if (error) {
    return { data: null, errorResponse: badRequest(error) }
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? 'Input tidak valid'
    return { data: null, errorResponse: badRequest(firstMsg) }
  }

  return { data: parsed.data, errorResponse: null }
}
