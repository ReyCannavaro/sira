import { describe, expect, it } from 'vitest'
import { analyzeCleanCode } from '@/lib/sandbox/clean-code'

describe('analyzeCleanCode', () => {
  it('scores clean JavaScript above passing threshold', () => {
    const code = `
function hitungTotal(hargaBarang, jumlah) {
  if (jumlah <= 0) return 0;
  return hargaBarang * jumlah;
}
`
    const result = analyzeCleanCode(code, 'javascript')
    expect(result.score).toBeGreaterThanOrEqual(80)
    expect(result.issues).toEqual([])
  })

  it('penalizes deep nesting and short variable names in JavaScript', () => {
    const code = `
function cek(items) {
  let zz = 0;
  if (items) {
    for (let i = 0; i < items.length; i++) {
      if (items[i] > 0) {
        if (items[i] % 2 === 0) {
          if (items[i] > 10) {
            zz += items[i];
          }
        }
      }
    }
  }
  return zz;
}
`
    const result = analyzeCleanCode(code, 'javascript')
    expect(result.score).toBeLessThan(80)
    expect(result.issues.length).toBeGreaterThan(0)
  })

  it('evaluates Python indentation depth and allows standard ML aliases', () => {
    const cleanPy = `
def hitung_rata(df, nilai_awal):
    if len(df) == 0:
        return nilai_awal
    return sum(df) / len(df)
`
    const cleanRes = analyzeCleanCode(cleanPy, 'python')
    expect(cleanRes.score).toBeGreaterThanOrEqual(80)
    expect(cleanRes.issues).toEqual([])

    const messyPy = `
def proses(items):
    zz = 0
    for item in items:
        if item > 0:
            if item % 2 == 0:
                if item > 10:
                    if item < 100:
                        zz += item
    return zz
`
    const messyRes = analyzeCleanCode(messyPy, 'python')
    expect(messyRes.score).toBeLessThan(80)
    expect(messyRes.issues.some(i => i.includes('Indentasi'))).toBe(true)
  })
})
