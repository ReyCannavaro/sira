import {
  Award,
  Brain,
  CheckCircle2,
  Compass,
  Cpu,
  Crown,
  Database,
  Flame,
  Footprints,
  Globe,
  Layers,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react'

const BADGE_ICON_MAP = {
  first_stone: Award,
  pathfinder: Compass,
  adventurer: Footprints,
  veteran: Shield,
  quest_master: Crown,
  spark: Zap,
  ignition: Flame,
  inferno: Flame,
  clean_hands: CheckCircle2,
  perfectionist: Sparkles,
  apprentice: Layers,
  journeyman: Cpu,
  expert: Brain,
  grandmaster: Trophy,
  coastal_hero: Globe,
  data_ranger: Database,
  logic_lord: Swords,
  realm_conqueror: Crown,
} as const

const RARITY_COLOR: Record<string, string> = {
  common: '#8E99A8',
  rare: '#2DD4BF',
  epic: '#A78BFA',
  legendary: '#F59E0B',
}

interface BadgeIconProps {
  slug?: string | null
  rarity?: string | null
  size?: number
}

export default function BadgeIcon({ slug, rarity, size = 18 }: BadgeIconProps) {
  const Icon = (slug && BADGE_ICON_MAP[slug as keyof typeof BADGE_ICON_MAP]) || Award
  const color = (rarity && RARITY_COLOR[rarity]) || '#8E99A8'

  return <Icon size={size} color={color} strokeWidth={1.75} aria-hidden="true" />
}
