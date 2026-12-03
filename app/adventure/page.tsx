import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { AdventureClient } from '@/components/map/AdventureClient'
import type { QuestsByRegion, RegionKey } from '@/components/map/constants'
import type { Difficulty, QuestMapData } from '@/types'

interface Props {
  searchParams: Promise<{ notice?: string }>
}

const SLUG_TO_KEY: Record<string, RegionKey> = {
  'coastal-republic': 'coastal',
  'data-highlands': 'highlands',
  'logic-citadel': 'citadel',
}

export default async function AdventurePage({ searchParams }: Props) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profRes, statsRes, regionsRes, questsRes, attemptsRes, params] = await Promise.all([
    supabase
      .from('profiles')
      .select('username, display_name, avatar_url, hero_class')
      .eq('id', user.id)
      .single(),
    supabase
      .from('user_stats')
      .select('current_level, total_exp, weekly_exp, current_streak')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('regions')
      .select('id, slug')
      .eq('is_active', true),
    supabase
      .from('quests')
      .select('id, region_id, slug, title, difficulty, exp_reward, order_index')
      .eq('is_active', true)
      .order('order_index', { ascending: true }),
    supabase
      .from('quest_attempts')
      .select('quest_id')
      .eq('user_id', user.id)
      .in('status', ['passed_clean', 'passed_dirty']),
    searchParams,
  ])

  const profile = profRes.data
  if (!profile?.hero_class) {
    redirect('/onboarding')
  }

  const completedIds = new Set((attemptsRes.data ?? []).map(a => a.quest_id))
  const regionIdToKey = new Map<string, RegionKey>()
  for (const r of regionsRes.data ?? []) {
    const key = SLUG_TO_KEY[r.slug]
    if (key) regionIdToKey.set(r.id, key)
  }

  const rawByRegion: Record<RegionKey, Array<{
    id: string
    slug: string
    title: string
    difficulty: Difficulty
    exp_reward: number
    order_index: number
  }>> = {
    coastal: [],
    highlands: [],
    citadel: [],
  }

  for (const q of questsRes.data ?? []) {
    const key = regionIdToKey.get(q.region_id)
    if (!key) continue
    rawByRegion[key].push({
      id: q.id,
      slug: q.slug,
      title: q.title,
      difficulty: q.difficulty as Difficulty,
      exp_reward: q.exp_reward,
      order_index: q.order_index,
    })
  }

  const buildMapData = (items: typeof rawByRegion.coastal): QuestMapData[] =>
    items.map((q, i) => {
      const done = completedIds.has(q.id)
      const prevDone = i === 0 || completedIds.has(items[i - 1].id)
      const status: QuestMapData['status'] = done ? 'done' : prevDone ? 'active' : 'locked'
      return { ...q, status }
    })

  const questsByRegion: QuestsByRegion = {
    coastal: buildMapData(rawByRegion.coastal),
    highlands: buildMapData(rawByRegion.highlands),
    citadel: buildMapData(rawByRegion.citadel),
  }

  const initialNotice =
    params.notice === 'leaderboard_locked'
      ? 'Leaderboard terbuka di Level 10. Terus belajar!'
      : ''

  return (
    <AdventureClient
      profile={{
        username: profile.username ?? '',
        display_name: profile.display_name ?? '',
        avatar_url: profile.avatar_url ?? null,
        hero_class: profile.hero_class ?? null,
      }}
      stats={{
        current_level: statsRes.data?.current_level ?? 1,
        total_exp: statsRes.data?.total_exp ?? 0,
        weekly_exp: statsRes.data?.weekly_exp ?? 0,
        current_streak: statsRes.data?.current_streak ?? 0,
      }}
      questsByRegion={questsByRegion}
      initialNotice={initialNotice}
    />
  )
}
