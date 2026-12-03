import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { ok, badRequest, unauthorized } from '@/lib/api/response'
import { executeCodeInSandbox, type SandboxLanguage, type TestCase } from '@/lib/sandbox'

const MAX_CODE_LENGTH = 50_000

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return unauthorized()

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return badRequest('Body tidak valid')

  const { code, language, input = '', test_cases = [] } = body as {
    code?: unknown
    language?: unknown
    input?: unknown
    test_cases?: unknown
  }

  if (typeof code !== 'string' || !code.trim()) return badRequest('code wajib diisi')
  if (code.length > MAX_CODE_LENGTH) return badRequest('Kode melebihi batas maksimal 50.000 karakter')

  const lang: SandboxLanguage = language === 'python' ? 'python' : 'javascript'
  const safeInput = typeof input === 'string' ? input : ''
  const safeTestCases: TestCase[] = Array.isArray(test_cases)
    ? test_cases
        .filter((tc): tc is TestCase => Boolean(tc && typeof tc === 'object'))
        .slice(0, 20)
        .map(tc => ({
          input: typeof tc.input === 'string' ? tc.input : '',
          expected_output: typeof tc.expected_output === 'string' ? tc.expected_output : '',
        }))
    : []

  const result = await executeCodeInSandbox(lang, code, safeInput, safeTestCases)
  return ok(result)
}
