import { createHash } from 'node:crypto'
import type { SandboxLanguage, TestResult } from '@/lib/sandbox'

export type AttemptFeedbackStatus =
  | 'syntax_error'
  | 'logic_error'
  | 'passed_dirty'
  | 'passed_clean'

export interface SocraticInput {
  userId: string
  questId: string
  questTitle?: string | null
  questInstructions?: string | null
  language: SandboxLanguage | string
  status: AttemptFeedbackStatus
  submittedCode: string
  testResults: TestResult[]
  cleanCodeScore: number
  cleanCodeIssues: string[]
}

export interface SocraticOutput {
  feedback: string
  source: 'ai' | 'cache' | 'fallback' | 'rule'
}

type AIProvider = 'gemini' | 'openai' | 'anthropic'

interface ProviderConfig {
  provider: AIProvider
  apiKey: string
  model: string
  baseUrl?: string
}

const AI_TIMEOUT_MS = 8000
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_CALLS = 10
const CACHE_TTL_MS = 10 * 60_000
const CACHE_MAX_ENTRIES = 500

const rateLimitBuckets = new Map<string, number[]>()
const feedbackCache = new Map<string, { feedback: string; expiresAt: number }>()

const SYSTEM_PROMPT = `Kamu adalah mentor pemrograman Socratic di SIRA Academy.
Tugasmu membimbing pelajar Indonesia menemukan solusi sendiri melalui pertanyaan reflektif.

Aturan ketat:
1. Jangan pernah menulis kode jawaban jadi, fungsi solusi utuh, atau potongan kode perbaikan langsung.
2. Maksimal 2 sampai 3 kalimat singkat dalam Bahasa Indonesia yang alami dan ramah.
3. Berikan 1 observasi spesifik tentang bagian logika/sintaks/kebersihan kode yang bermasalah, lalu ajukan 1 atau 2 pertanyaan penuntun agar siswa mengecek baris terkait sendiri.
4. Dilarang memakai karakter em dash (—), basa-basi chatbot ("Pertanyaan bagus!", "Tentu!"), atau pujian kosong.
5. Jika status adalah "passed_dirty", akui bahwa logikanya sudah benar lalu ajukan 1 pertanyaan reflektif tentang kebersihan kode berdasarkan isu yang ditemukan.`

function resolveProviderConfig(): ProviderConfig | null {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase() as AIProvider | undefined
  const modelOverride = process.env.AI_MODEL?.trim()
  const baseUrl = process.env.AI_BASE_URL?.trim()

  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  const openaiKey = process.env.OPENAI_API_KEY?.trim()
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim()

  if (explicit === 'gemini' && geminiKey) {
    return { provider: 'gemini', apiKey: geminiKey, model: modelOverride || 'gemini-2.5-flash' }
  }
  if (explicit === 'openai' && openaiKey) {
    return { provider: 'openai', apiKey: openaiKey, model: modelOverride || 'gpt-4o-mini', baseUrl }
  }
  if (explicit === 'anthropic' && anthropicKey) {
    return { provider: 'anthropic', apiKey: anthropicKey, model: modelOverride || 'claude-3-5-haiku-latest' }
  }

  if (geminiKey) return { provider: 'gemini', apiKey: geminiKey, model: modelOverride || 'gemini-2.5-flash' }
  if (openaiKey) return { provider: 'openai', apiKey: openaiKey, model: modelOverride || 'gpt-4o-mini', baseUrl }
  if (anthropicKey) return { provider: 'anthropic', apiKey: anthropicKey, model: modelOverride || 'claude-3-5-haiku-latest' }
  return null
}

function consumeRateLimit(userId: string): boolean {
  const now = Date.now()
  const cutoff = now - RATE_LIMIT_WINDOW_MS
  const existing = (rateLimitBuckets.get(userId) ?? []).filter(ts => ts > cutoff)
  if (existing.length >= RATE_LIMIT_MAX_CALLS) {
    rateLimitBuckets.set(userId, existing)
    return false
  }
  existing.push(now)
  rateLimitBuckets.set(userId, existing)
  return true
}

function buildCacheKey(input: SocraticInput): string {
  const failed = input.testResults.find(r => !r.passed)
  const normalizedErr = (failed?.error ?? '').trim().slice(0, 120)
  const normalizedCode = input.submittedCode.replace(/\s+/g, ' ').trim().slice(0, 1000)
  return createHash('sha256')
    .update(JSON.stringify([
      input.questId,
      input.status,
      normalizedErr,
      normalizedCode,
      input.cleanCodeIssues.join('|'),
    ]))
    .digest('hex')
}

function getCachedFeedback(key: string): string | null {
  const entry = feedbackCache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    feedbackCache.delete(key)
    return null
  }
  return entry.feedback
}

function setCachedFeedback(key: string, feedback: string) {
  if (feedbackCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = feedbackCache.keys().next().value
    if (oldestKey) feedbackCache.delete(oldestKey)
  }
  feedbackCache.set(key, { feedback, expiresAt: Date.now() + CACHE_TTL_MS })
}

function sanitizeSocraticResponse(raw: string): string {
  let text = raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/—/g, ',')
    .replace(/\s+/g, ' ')
    .trim()

  if (text.length > 420) {
    const truncated = text.slice(0, 420)
    const lastStop = Math.max(truncated.lastIndexOf('?'), truncated.lastIndexOf('.'))
    text = lastStop > 120 ? truncated.slice(0, lastStop + 1) : `${truncated}...`
  }

  return text
}

function buildUserPrompt(input: SocraticInput): string {
  const failed = input.testResults.find(r => !r.passed)
  const codeExcerpt = input.submittedCode.slice(0, 1800)

  const parts = [
    `Quest: ${input.questTitle ?? 'Coding Quest'}`,
    input.questInstructions ? `Instruksi: ${input.questInstructions.slice(0, 500)}` : '',
    `Bahasa: ${input.language}`,
    `Status hasil: ${input.status}`,
    `Clean code score: ${input.cleanCodeScore}/100`,
    input.cleanCodeIssues.length > 0 ? `Temuan clean code: ${input.cleanCodeIssues.join(' ')}` : '',
    failed
      ? `Test gagal pada input "${failed.input.slice(0, 100)}". Output aktual: "${failed.actual.slice(0, 120)}". Ekspektasi: "${failed.expected.slice(0, 120)}". Error: "${(failed.error ?? '').slice(0, 160)}".`
      : '',
    `Kode siswa:\n${codeExcerpt}`,
  ]

  return parts.filter(Boolean).join('\n')
}

async function callProvider(cfg: ProviderConfig, userPrompt: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)

  try {
    if (cfg.provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 220 },
        }),
        signal: controller.signal,
      })
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      return data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    }

    if (cfg.provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cfg.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: cfg.model,
          max_tokens: 220,
          temperature: 0.4,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userPrompt }],
        }),
        signal: controller.signal,
      })
      if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`)
      const data = (await res.json()) as {
        content?: Array<{ type?: string; text?: string }>
      }
      return data.content?.find(c => c.type === 'text')?.text ?? ''
    }

    const base = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '')
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.4,
        max_tokens: 220,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`)
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    return data.choices?.[0]?.message?.content ?? ''
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Deterministic Socratic guidance used when no LLM key is configured,
 * when the rate limit is reached, or when the provider times out.
 */
export function buildDeterministicSocraticFeedback(input: SocraticInput): string {
  const { status, testResults, language, cleanCodeIssues } = input

  if (status === 'passed_clean') {
    return 'Logika kamu tepat dan struktur kodenya bersih. Lanjutkan ke tantangan berikutnya.'
  }

  if (status === 'passed_dirty') {
    if (cleanCodeIssues.length > 0) {
      return `Logika kamu sudah lulus semua test, tapi ${cleanCodeIssues[0].toLowerCase()} Bagaimana caramu menyederhanakan bagian itu agar lebih mudah dibaca?`
    }
    return 'Quest selesai, namun struktur kode masih bisa dirapikan. Variabel atau blok mana yang paling sulit dibaca sekilas?'
  }

  const failed = testResults.find(r => !r.passed)
  const err = failed?.error ?? ''

  if (status === 'syntax_error') {
    if (/IndentationError|TabError/i.test(err)) {
      return 'Python menemukan masalah indentasi pada blok kodemu. Apakah spasi di dalam fungsi, perulangan, atau percabangan sudah sejajar?'
    }
    if (/ExecutionTimeout/i.test(err)) {
      return 'Eksekusi kode berhenti karena melewati batas waktu. Coba periksa kondisi penghenti di perulanganmu, kapan loop tersebut seharusnya selesai?'
    }
    return language === 'python'
      ? 'Ada kesalahan sintaks Python sebelum kode sempat dijalankan. Coba cek tanda titik dua (:), kurung, dan kutip di baris yang dilaporkan error.'
      : 'Ada kesalahan sintaks JavaScript sehingga kode tidak bisa diparsing. Coba periksa apakah seluruh kurung kurawal {}, tanda kurung (), dan kutip sudah berpasangan.'
  }

  if (/NameError|ReferenceError|is not defined/i.test(err)) {
    return `Program tidak mengenali salah satu nama variabel atau fungsi (${err.slice(0, 80)}). Apakah nama tersebut sudah dideklarasikan sebelum dipakai atau ada salah ketik?`
  }

  if (/TypeError/i.test(err)) {
    return `Terjadi ketidakcocokan tipe data saat runtime (${err.slice(0, 80)}). Tipe nilai apa yang sebenarnya masuk ke operasi tersebut dibanding yang kamu perkirakan?`
  }

  if (!failed?.actual) {
    return language === 'python'
      ? 'Kode berjalan tanpa error, tetapi belum mengembalikan atau mencetak nilai yang diuji. Nilai apa yang seharusnya dikirim lewat return atau print()?'
      : 'Kode berjalan tanpa error, tetapi tidak menghasilkan output. Apakah fungsi sudah mengembalikan nilai lewat return atau mencetak lewat console.log()?'
  }

  return `Pada input "${failed.input.slice(0, 60)}", kodemu menghasilkan "${failed.actual.slice(0, 80)}" sedangkan ekspektasinya "${failed.expected.slice(0, 80)}". Di langkah mana nilai tersebut mulai berbeda dari perkiraanmu?`
}

/**
 * Generate Socratic feedback for a quest attempt with rate limiting, response caching,
 * strict prompt guardrails, and deterministic fallback.
 */
export async function generateSocraticFeedback(input: SocraticInput): Promise<SocraticOutput> {
  if (input.status === 'passed_clean') {
    return {
      feedback: buildDeterministicSocraticFeedback(input),
      source: 'rule',
    }
  }

  const cacheKey = buildCacheKey(input)
  const cached = getCachedFeedback(cacheKey)
  if (cached) {
    return { feedback: cached, source: 'cache' }
  }

  const providerCfg = resolveProviderConfig()
  if (!providerCfg || !consumeRateLimit(input.userId)) {
    return {
      feedback: buildDeterministicSocraticFeedback(input),
      source: 'fallback',
    }
  }

  try {
    const raw = await callProvider(providerCfg, buildUserPrompt(input))
    const cleaned = sanitizeSocraticResponse(raw)
    if (!cleaned) {
      return {
        feedback: buildDeterministicSocraticFeedback(input),
        source: 'fallback',
      }
    }
    setCachedFeedback(cacheKey, cleaned)
    return { feedback: cleaned, source: 'ai' }
  } catch (err) {
    console.warn('Socratic AI fallback triggered:', err instanceof Error ? err.message : String(err))
    return {
      feedback: buildDeterministicSocraticFeedback(input),
      source: 'fallback',
    }
  }
}
