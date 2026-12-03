import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import CommunityDetailClient from './CommunityDetailClient'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createSupabaseServerClient()
  const { data } = await supabase
    .from('communities')
    .select('name')
    .eq('id', id)
    .maybeSingle()

  return {
    title: data?.name ?? 'Detail Komunitas',
  }
}

interface RawMemberRow {
  id: string
  user_id: string
  role: string
  joined_at: string
  weekly_exp_contribution: number
  profile:
    | {
        username: string
        display_name: string
        avatar_url: string | null
        hero_class: string | null
      }
    | Array<{
        username: string
        display_name: string
        avatar_url: string | null
        hero_class: string | null
      }>
    | null
}

export default async function CommunityDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/login?redirect_to=${encodeURIComponent(`/community/${id}`)}`)
  }

  const [communityRes, membersRes, viewerProfileRes, viewerStatsRes] = await Promise.all([
    supabase
      .from('communities')
      .select(
        'id, name, description, type, invite_code, is_public, focus_topic, member_count, weekly_exp_total, squad_war_rank, created_at',
      )
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('community_members')
      .select(
        'id, user_id, role, joined_at, weekly_exp_contribution, profile:profiles(username, display_name, avatar_url, hero_class)',
      )
      .eq('community_id', id)
      .order('weekly_exp_contribution', { ascending: false }),
    supabase
      .from('profiles')
      .select('username, display_name, avatar_url')
      .eq('id', user.id)
      .single(),
    supabase
      .from('user_stats')
      .select('current_level')
      .eq('user_id', user.id)
      .single(),
  ])

  const community = communityRes.data
  if (!community) notFound()

  const rawMembers = (membersRes.data ?? []) as unknown as RawMemberRow[]
  const isMember = rawMembers.some(m => m.user_id === user.id)

  if (!community.is_public && !isMember) {
    notFound()
  }

  const members = rawMembers.map(m => ({
    id: m.id,
    user_id: m.user_id,
    role: m.role,
    joined_at: m.joined_at,
    weekly_exp_contribution: m.weekly_exp_contribution,
    profile: Array.isArray(m.profile) ? (m.profile[0] ?? null) : m.profile,
  }))

  return (
    <CommunityDetailClient
      community={{
        id: community.id,
        name: community.name,
        description: community.description,
        type: community.type as 'squad' | 'school',
        invite_code: isMember ? community.invite_code : null,
        is_public: community.is_public,
        focus_topic: community.focus_topic,
        member_count: community.member_count,
        weekly_exp_total: community.weekly_exp_total,
        squad_war_rank: community.squad_war_rank,
        created_at: community.created_at,
      }}
      members={members}
      isMember={isMember}
      viewer={{
        username: viewerProfileRes.data?.username ?? '',
        displayName: viewerProfileRes.data?.display_name ?? null,
        avatarUrl: viewerProfileRes.data?.avatar_url ?? null,
        currentLevel: viewerStatsRes.data?.current_level ?? 1,
      }}
    />
  )
}
