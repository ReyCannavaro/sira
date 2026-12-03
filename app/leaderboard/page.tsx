import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import LeaderboardClient from './LeaderboardClient'

export const metadata: Metadata = {
  title: 'Leaderboard',
  description: 'Peringkat global learner SIRA berdasarkan total EXP.',
}

export default async function LeaderboardPage() {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [profRes, statsRes] = await Promise.all([
    supabase.from('profiles').select('username, display_name, avatar_url, hero_class').eq('id', user.id).single(),
    supabase.from('user_stats').select('current_level').eq('user_id', user.id).single(),
  ])

  if (!profRes.data?.hero_class) {
    redirect('/onboarding')
  }

  const currentLevel = statsRes.data?.current_level ?? 1
  if (currentLevel < 10) {
    redirect('/adventure?notice=leaderboard_locked')
  }

  return (
    <LeaderboardClient
      profile={{
        username: profRes.data.username ?? '',
        display_name: profRes.data.display_name ?? '',
        avatar_url: profRes.data.avatar_url ?? null,
      }}
      currentLevel={currentLevel}
    />
  )
}
