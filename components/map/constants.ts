import type { QuestMapData } from '@/types'

export type RegionKey = 'coastal' | 'highlands' | 'citadel'

export interface RegionMeta {
  label: string
  color: string
  slug: string
  subtitle: string
}

export const REGION_META: Record<RegionKey, RegionMeta> = {
  coastal: { label: 'Coastal Republic', color: '#2DD4BF', slug: 'coastal-republic', subtitle: 'Web Development' },
  highlands: { label: 'Data Highlands', color: '#A78BFA', slug: 'data-highlands', subtitle: 'Machine Learning & AI' },
  citadel: { label: 'Logic Citadel', color: '#F59E0B', slug: 'logic-citadel', subtitle: 'Computer Science' },
}

export const DIFF_COLOR: Record<string, string> = {
  easy: '#34D399',
  normal: '#2DD4BF',
  hard: '#A78BFA',
  expert: '#F59E0B',
}

export const DIFF_LABEL: Record<string, string> = {
  easy: 'Mudah',
  normal: 'Normal',
  hard: 'Sulit',
  expert: 'Expert',
}

export type QuestsByRegion = Record<RegionKey, QuestMapData[]>
