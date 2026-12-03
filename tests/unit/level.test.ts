import { describe, expect, it } from 'vitest'
import {
  LEVEL_GATES,
  calculateLevel,
  expRequiredForLevel,
  getLevelProgress,
  getUnlockedPerks,
  meetsLevelGate,
} from '@/lib/utils/level'

describe('level utilities', () => {
  it('computes levels accurately across thresholds', () => {
    expect(calculateLevel(-100)).toBe(1)
    expect(calculateLevel(0)).toBe(1)
    expect(calculateLevel(499)).toBe(1)
    expect(calculateLevel(500)).toBe(2)
    expect(calculateLevel(1999)).toBe(2)
    expect(calculateLevel(2000)).toBe(3)
    expect(calculateLevel(40_500)).toBe(10)
  })

  it('computes level progress within the active bracket', () => {
    const start = getLevelProgress(0)
    expect(start).toEqual({ level: 1, currentExp: 0, neededExp: 500, percent: 0 })

    const mid = getLevelProgress(250)
    expect(mid).toEqual({ level: 1, currentExp: 250, neededExp: 500, percent: 50 })

    expect(expRequiredForLevel(10)).toBe(40_500)
  })

  it('enforces level gates and reports unlocked perks', () => {
    expect(meetsLevelGate(9, 'LEADERBOARD')).toBe(false)
    expect(meetsLevelGate(10, 'LEADERBOARD')).toBe(true)
    expect(meetsLevelGate(14, 'CREATE_SQUAD')).toBe(false)
    expect(meetsLevelGate(15, 'CREATE_SQUAD')).toBe(true)
    expect(LEVEL_GATES.CREATE_SCHOOL).toBe(25)

    expect(getUnlockedPerks(5)).toHaveLength(1)
    expect(getUnlockedPerks(10)).toHaveLength(1)
    expect(getUnlockedPerks(7)).toEqual([])
  })
})
