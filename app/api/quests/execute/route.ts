import { NextRequest } from 'next/server'
import { ok } from '@/lib/api/response'
import { getAuthUser, parseValidatedBody } from '@/lib/api/auth'
import { executeCodeInSandbox } from '@/lib/sandbox'
import { questExecuteSchema } from '@/lib/validation/schemas'

export async function POST(request: NextRequest) {
  const { error: authError } = await getAuthUser()
  if (authError) return authError

  const { data: body, errorResponse } = await parseValidatedBody(request, questExecuteSchema)
  if (errorResponse || !body) return errorResponse!

  const result = await executeCodeInSandbox(
    body.language,
    body.code,
    body.input,
    body.test_cases
  )
  return ok(result)
}
