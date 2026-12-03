import type { CleanCodeAnalysis, SandboxLanguage } from './types'

const JS_ALLOWED_SHORT_NAMES = new Set(['i', 'j', 'k', 'n', 'x', 'y', 'a', 'b'])
const PY_ALLOWED_SHORT_NAMES = new Set([
  'i', 'j', 'k', 'n', 'x', 'y', 'a', 'b', 'v', 'df', 'np', 'pd', 'tf', 'ax', 'fn', 'id',
])

function analyzeJavaScriptCleanCode(code: string): CleanCodeAnalysis {
  let score = 100
  const issues: string[] = []
  const lines = code.split('\n').filter(l => l.trim().length > 0)

  if (lines.length > 30) {
    score -= 20
    issues.push(`Jumlah baris terlalu panjang (${lines.length} baris, disarankan <= 30 baris).`)
  } else if (lines.length > 20) {
    score -= 10
    issues.push(`Fungsi/blok cukup panjang (${lines.length} baris, pertimbangkan memecah ke helper).`)
  }

  const shortNames = new Set<string>()
  for (const m of code.match(/\b(?:let|var|const)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\b/g) ?? []) {
    const name = m.split(/\s+/).pop()
    if (name && name.length <= 2 && !JS_ALLOWED_SHORT_NAMES.has(name)) {
      shortNames.add(name)
      score -= 10
    }
  }
  if (shortNames.size > 0) {
    issues.push(`Nama variabel terlalu singkat (${[...shortNames].join(', ')}), gunakan nama yang deskriptif.`)
  }

  let maxDepth = 0
  let depth = 0
  for (const ch of code) {
    if (ch === '{') {
      depth++
      if (depth > maxDepth) maxDepth = depth
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1)
    }
  }

  if (maxDepth > 4) {
    score -= 20
    issues.push(`Nesting blok terlalu dalam (${maxDepth} level), gunakan early return.`)
  } else if (maxDepth > 3) {
    score -= 10
    issues.push(`Nesting blok cukup dalam (${maxDepth} level), bisa disederhanakan.`)
  }

  return { score: Math.max(0, Math.min(100, score)), issues }
}

function analyzePythonCleanCode(code: string): CleanCodeAnalysis {
  let score = 100
  const issues: string[] = []
  const rawLines = code.split('\n')
  const logicalLines = rawLines.filter(l => {
    const t = l.trim()
    return t.length > 0 && !t.startsWith('#')
  })

  if (logicalLines.length > 35) {
    score -= 20
    issues.push(`Jumlah baris logika terlalu panjang (${logicalLines.length} baris, disarankan <= 35 baris).`)
  } else if (logicalLines.length > 25) {
    score -= 10
    issues.push(`Kode cukup panjang (${logicalLines.length} baris), pertimbangkan memecah menjadi fungsi kecil.`)
  }

  const indentStack: number[] = [0]
  let maxDepth = 0
  for (const line of logicalLines) {
    const expanded = line.replace(/\t/g, '    ')
    const indent = expanded.length - expanded.trimStart().length
    while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
      indentStack.pop()
    }
    if (indent > indentStack[indentStack.length - 1]) {
      indentStack.push(indent)
    }
    const depth = indentStack.length - 1
    if (depth > maxDepth) maxDepth = depth
  }

  if (maxDepth > 4) {
    score -= 20
    issues.push(`Indentasi blok terlalu dalam (${maxDepth} level), gunakan guard clause atau fungsi terpisah.`)
  } else if (maxDepth > 3) {
    score -= 10
    issues.push(`Indentasi blok cukup dalam (${maxDepth} level), pertimbangkan penyederhanaan.`)
  }

  const shortNames = new Set<string>()
  const camelNames = new Set<string>()
  for (const line of logicalLines) {
    const trimmed = line.trim()
    const match = trimmed.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=[^=]/)
    if (!match) continue
    const name = match[1]
    if (name.startsWith('_')) continue
    if (name.length <= 2 && !PY_ALLOWED_SHORT_NAMES.has(name)) {
      shortNames.add(name)
      score -= 10
    } else if (/[a-z][A-Z]/.test(name)) {
      camelNames.add(name)
    }
  }

  if (shortNames.size > 0) {
    issues.push(`Nama variabel terlalu singkat (${[...shortNames].join(', ')}), gunakan nama yang lebih jelas.`)
  }
  if (camelNames.size >= 2) {
    score -= 10
    issues.push(`Gunakan konvensi snake_case di Python alih-alih camelCase (${[...camelNames].slice(0, 3).join(', ')}).`)
  }

  const longLineCount = rawLines.filter(l => l.length > 100).length
  if (longLineCount > 0) {
    score -= Math.min(10, longLineCount * 5)
    issues.push(`Ada ${longLineCount} baris melebihi 100 karakter.`)
  }

  return { score: Math.max(0, Math.min(100, score)), issues }
}

/**
 * Evaluate code cleanliness metrics tailored to JavaScript or Python.
 */
export function analyzeCleanCode(code: string, language: SandboxLanguage | string): CleanCodeAnalysis {
  if (language === 'python') {
    return analyzePythonCleanCode(code)
  }
  return analyzeJavaScriptCleanCode(code)
}
