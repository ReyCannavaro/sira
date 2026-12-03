import { z } from 'zod'

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('NEXT_PUBLIC_SUPABASE_URL harus berupa URL valid'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'NEXT_PUBLIC_SUPABASE_ANON_KEY wajib diisi'),
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
})

const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY wajib diisi'),
  AI_PROVIDER: z.enum(['gemini', 'openai', 'anthropic']).optional(),
  AI_MODEL: z.string().min(1).optional(),
  AI_BASE_URL: z.string().url().optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
  OPENAI_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  SANDBOX_PROVIDER: z.enum(['piston', 'judge0']).optional(),
  SANDBOX_API_URL: z.string().url().optional(),
  SANDBOX_API_KEY: z.string().min(1).optional(),
  SANDBOX_RAPIDAPI_HOST: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(16).optional(),
})

export type PublicEnv = z.infer<typeof publicEnvSchema>
export type ServerEnv = z.infer<typeof serverEnvSchema>

/**
 * Validate and return public environment variables safe for client and server use.
 */
export function getPublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  })
  if (!parsed.success) {
    throw new Error(`Invalid public env: ${parsed.error.issues.map(i => i.message).join('; ')}`)
  }
  return parsed.data
}

/**
 * Validate and return server-only environment variables. Never import in Client Components.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    AI_PROVIDER: process.env.AI_PROVIDER || undefined,
    AI_MODEL: process.env.AI_MODEL || undefined,
    AI_BASE_URL: process.env.AI_BASE_URL || undefined,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || undefined,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY || undefined,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || undefined,
    SANDBOX_PROVIDER: process.env.SANDBOX_PROVIDER || undefined,
    SANDBOX_API_URL: process.env.SANDBOX_API_URL || undefined,
    SANDBOX_API_KEY: process.env.SANDBOX_API_KEY || undefined,
    SANDBOX_RAPIDAPI_HOST: process.env.SANDBOX_RAPIDAPI_HOST || undefined,
    CRON_SECRET: process.env.CRON_SECRET || undefined,
  })
  if (!parsed.success) {
    throw new Error(`Invalid server env: ${parsed.error.issues.map(i => i.message).join('; ')}`)
  }
  return parsed.data
}
