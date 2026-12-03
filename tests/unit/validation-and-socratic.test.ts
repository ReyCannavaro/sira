import { describe, expect, it } from 'vitest'
import { generateSocraticFeedback } from '@/lib/ai/socratic'
import { createCommunitySchema, questSubmitSchema, registerSchema } from '@/lib/validation/schemas'

describe('Zod validation schemas', () => {
  it('validates register payload and normalizes username', () => {
    const ok = registerSchema.safeParse({
      email: 'pelajar@sira.id',
      password: 'password123',
      username: 'Budi_Kode1',
      display_name: 'Budi',
    })
    expect(ok.success).toBe(true)
    if (ok.success) {
      expect(ok.data.username).toBe('budi_kode1')
    }

    const bad = registerSchema.safeParse({
      email: 'bukan-email',
      password: '123',
      username: 'x',
      display_name: '',
    })
    expect(bad.success).toBe(false)
  })

  it('rejects oversized quest submissions and invalid community types', () => {
    expect(questSubmitSchema.safeParse({ quest_id: '', submitted_code: 'x' }).success).toBe(false)
    expect(createCommunitySchema.safeParse({ name: 'Tim', type: 'guild' }).success).toBe(false)
  })
})

describe('Socratic feedback engine (fallback & guardrails)', () => {
  it('returns targeted Socratic questions without em dashes', async () => {
    const res = await generateSocraticFeedback({
      userId: 'user-test-1',
      questId: 'quest-1',
      questTitle: 'Rata-rata',
      language: 'python',
      status: 'syntax_error',
      submittedCode: 'def f():\nprint(1)',
      testResults: [{ passed: false, input: 'f()', actual: '', expected: '1', error: 'IndentationError: expected an indented block' }],
      cleanCodeScore: 90,
      cleanCodeIssues: [],
    })

    expect(res.source).toBe('fallback')
    expect(res.feedback).toContain('indentasi')
    expect(res.feedback).not.toContain('—')
  })

  it('uses clean-code issues when status is passed_dirty', async () => {
    const res = await generateSocraticFeedback({
      userId: 'user-test-2',
      questId: 'quest-2',
      language: 'javascript',
      status: 'passed_dirty',
      submittedCode: 'let zz = 1;',
      testResults: [{ passed: true, input: '', actual: '1', expected: '1' }],
      cleanCodeScore: 70,
      cleanCodeIssues: ['Nama variabel terlalu singkat (zz), gunakan nama yang deskriptif.'],
    })

    expect(res.feedback).toContain('zz')
    expect(res.feedback).not.toContain('—')
  })
})
