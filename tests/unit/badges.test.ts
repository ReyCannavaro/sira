import { describe, expect, it } from 'vitest'
import { BADGES, BADGE_MAP, type BadgeCheckStats } from '@/lib/badges'

const emptyStats: BadgeCheckStats = {
  quests_completed: 0,
  current_streak: 0,
  longest_streak: 0,
  clean_code_streak: 0,
  current_level: 1,
  coastal_completed: 0,
  highlands_completed: 0,
  citadel_completed: 0,
}

describe('badge definitions and unlock rules', () => {
  it('defines 18 unique badge slugs', () => {
    expect(BADGES).toHaveLength(18)
    expect(Object.keys(BADGE_MAP)).toHaveLength(18)
  })

  it('unlocks none when stats are zero', () => {
    const unlocked = BADGES.filter(b => b.check(emptyStats))
    expect(unlocked).toEqual([])
  })

  it('unlocks milestone, streak, clean code, and realm badges accurately', () => {
    const fullStats: BadgeCheckStats = {
      quests_completed: 50,
      current_streak: 30,
      longest_streak: 30,
      clean_code_streak: 10,
      current_level: 50,
      coastal_completed: 40,
      highlands_completed: 40,
      citadel_completed: 40,
    }
    const unlocked = BADGES.filter(b => b.check(fullStats))
    expect(unlocked).toHaveLength(BADGES.length)
  })
})
