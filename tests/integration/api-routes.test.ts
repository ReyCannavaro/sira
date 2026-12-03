import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetUser = vi.fn()
const mockServerFrom = vi.fn()
const mockAdminFrom = vi.fn()
const mockAdminRpc = vi.fn()
const mockValidateQuestSubmission = vi.fn()
const mockGenerateSocratic = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: mockGetUser },
    from: mockServerFrom,
  }),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: () => ({
    from: mockAdminFrom,
    rpc: mockAdminRpc,
  }),
}))

vi.mock('@/lib/sandbox', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/sandbox')>()
  return {
    ...actual,
    validateQuestSubmission: mockValidateQuestSubmission,
  }
})

vi.mock('@/lib/ai/socratic', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/ai/socratic')>()
  return {
    ...actual,
    generateSocraticFeedback: mockGenerateSocratic,
  }
})

describe('API route integration behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
    mockGenerateSocratic.mockResolvedValue({ feedback: 'Bagus!', source: 'rule' })
  })

  it('prevents +25 EXP farming when retrying an already passed_clean quest', async () => {
    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'quests') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  title: 'Test Quest',
                  instructions: 'Return 1',
                  exp_reward: 100,
                  language: 'javascript',
                  validator_code: 'function validate(){}',
                  region: { learning_path: 'web_dev' },
                },
              }),
            }),
          }),
        }
      }
      if (table === 'streaks') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({ maybeSingle: async () => ({ data: { id: 's1', quests_done: 1, exp_earned: 225 } }) }),
              gte: () => ({ order: async () => ({ data: [{ activity_date: new Date().toISOString().split('T')[0] }] }) }),
            }),
          }),
          update: () => ({ eq: async () => ({ error: null }) }),
        }
      }
      if (table === 'user_stats') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { total_exp: 225, current_level: 1, weekly_exp: 225, quests_completed: 1, clean_code_avg: 100, hints_used_total: 0, current_streak: 1, longest_streak: 1 } }),
              maybeSingle: async () => ({ data: { longest_streak: 1 } }),
            }),
          }),
          upsert: async () => ({ error: null }),
        }
      }
      return {}
    })

    mockAdminRpc.mockResolvedValue({
      data: [{ new_total_exp: 225, new_level: 1, old_level: 1, leveled_up: false, current_streak: 1, longest_streak: 1 }],
      error: null,
    })

    mockServerFrom.mockImplementation((table: string) => {
      if (table === 'quest_attempts') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                in: async () => ({ data: [{ status: 'passed_clean' }] }),
              }),
            }),
          }),
          insert: () => ({
            select: () => ({
              single: async () => ({ data: { id: 'attempt-retry-1' }, error: null }),
            }),
          }),
        }
      }
      return {}
    })

    mockValidateQuestSubmission.mockResolvedValue({
      passed: true,
      results: [{ passed: true, input: 'test', actual: '1', expected: '1' }],
      score: 100,
    })

    const { POST } = await import('@/app/api/quests/submit/route')
    const req = new Request('http://localhost/api/quests/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quest_id: 'quest-1',
        submitted_code: 'function solve() { return 1; }',
        hints_used_count: 0,
        duration_sec: 15,
      }),
    })

    const res = await POST(req as never)
    const json = await res.json()
    expect(res.status).toBe(200)
    expect(json.success).toBe(true)
    expect(json.data.exp_earned).toBe(0)
    expect(json.data.is_first_pass).toBe(false)
  })

  it('deduplicates repeated quest_id attempts when awarding region badges', async () => {
    const repeatedSameQuest = Array.from({ length: 40 }, () => ({
      quest_id: 'same-quest-id',
      status: 'passed_clean',
      quest: { region: { learning_path: 'web_dev' } },
    }))

    mockAdminFrom.mockImplementation((table: string) => {
      if (table === 'user_stats') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: { quests_completed: 1, current_streak: 1, longest_streak: 1, current_level: 1 },
              }),
            }),
          }),
        }
      }
      if (table === 'quest_attempts') {
        return {
          select: () => ({
            eq: () => ({
              in: () => ({
                order: async () => ({ data: repeatedSameQuest }),
              }),
            }),
          }),
        }
      }
      if (table === 'user_badges') {
        return {
          select: () => ({
            eq: async () => ({
              data: [{ badge_id: 'b1', badges: { slug: 'first_stone' } }],
            }),
          }),
          insert: async () => ({ error: null }),
        }
      }
      return {}
    })

    const { POST } = await import('@/app/api/badges/award/route')
    const res = await POST()
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.data.awarded).toEqual([])
  })

  it('handles atomic community join responses cleanly', async () => {
    mockAdminRpc.mockResolvedValue({
      data: [{ status: 'joined', community_id: 'comm-1', community_name: 'Squad Teal' }],
      error: null,
    })

    const { POST } = await import('@/app/api/communities/join/route')
    const req = new Request('http://localhost/api/communities/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invite_code: 'abcd1234' }),
    })

    const res = await POST(req as never)
    const json = await res.json()
    expect(res.status).toBe(200)
    expect(json.data.community_id).toBe('comm-1')
    expect(mockAdminRpc).toHaveBeenCalledWith('join_community_atomic', {
      p_user_id: 'user-1',
      p_invite_code: 'ABCD1234',
    })
  })
})
