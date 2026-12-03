import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetUser = vi.fn()
const mockServerFrom = vi.fn()
const mockAdminRpc = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: mockGetUser },
    from: mockServerFrom,
  }),
}))

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: () => ({
    rpc: mockAdminRpc,
  }),
}))

describe('Community, Workshop, and Profile API routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
  })

  it('blocks squad creation below level 15', async () => {
    mockServerFrom.mockImplementation((table: string) => {
      if (table === 'user_stats') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { total_exp: 200, current_level: 1 } }),
            }),
          }),
        }
      }
      return {}
    })

    const { POST } = await import('@/app/api/communities/route')
    const req = new Request('http://localhost/api/communities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Squad Level Rendah',
        type: 'squad',
        is_public: true,
      }),
    })

    const res = await POST(req as never)
    expect(res.status).toBe(403)
  })

  it('handles atomic invite-code join responses from RPC', async () => {
    mockAdminRpc.mockResolvedValueOnce({
      data: [{ status: 'invalid_code', community_id: null, community_name: null }],
      error: null,
    })

    const { POST } = await import('@/app/api/communities/join/route')
    const badReq = new Request('http://localhost/api/communities/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invite_code: 'BADCODE1' }),
    })
    const badRes = await POST(badReq as never)
    expect(badRes.status).toBe(400)

    mockAdminRpc.mockResolvedValueOnce({
      data: [{ status: 'joined', community_id: 'comm-1', community_name: 'SIRA Squad' }],
      error: null,
    })
    const goodReq = new Request('http://localhost/api/communities/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invite_code: 'ABCD1234' }),
    })
    const goodRes = await POST(goodReq as never)
    const goodJson = await goodRes.json()
    expect(goodRes.status).toBe(200)
    expect(goodJson.data.community_id).toBe('comm-1')
  })

  it('enforces maximum 20 workshop projects per account', async () => {
    mockServerFrom.mockImplementation((table: string) => {
      if (table === 'workshop_projects') {
        return {
          select: () => ({
            eq: async () => ({ count: 20 }),
          }),
        }
      }
      return {}
    })

    const { POST } = await import('@/app/api/workshop/projects/route')
    const req = new Request('http://localhost/api/workshop/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Project Ke-21',
        html: '<h1>Hi</h1>',
        css: '',
        js: '',
        is_public: false,
      }),
    })

    const res = await POST(req as never)
    expect(res.status).toBe(400)
  })

  it('enforces maximum 3 featured badges per profile', async () => {
    const validBadgeId = '11111111-1111-4111-8111-111111111111'
    mockServerFrom.mockImplementation((table: string) => {
      if (table === 'user_badges') {
        return {
          select: (cols: string) => {
            if (cols.includes('is_featured')) {
              return {
                eq: () => ({
                  eq: () => ({
                    single: async () => ({ data: { id: validBadgeId, is_featured: false } }),
                  }),
                }),
              }
            }
            return {
              eq: () => ({
                eq: async () => ({ count: 3 }),
              }),
            }
          },
        }
      }
      return {}
    })

    const { PATCH } = await import('@/app/api/profile/badges/featured/route')
    const req = new Request('http://localhost/api/profile/badges/featured', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_badge_id: validBadgeId,
        is_featured: true,
      }),
    })

    const res = await PATCH(req as never)
    expect(res.status).toBe(400)
  })
})
