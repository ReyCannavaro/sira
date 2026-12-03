import { JS_DOM_MOCK_PREAMBLE } from './dom-mock'
import type { ExecutionResult, SandboxLanguage, TestCase, ValidatorResult } from './types'

const REMOTE_TIMEOUT_MS = 12000
const SYNTAX_ERR_RE = /SyntaxError|IndentationError|TabError|Unexpected token|Unexpected identifier/i

type SandboxProvider = 'piston' | 'judge0'

interface RemoteConfig {
  provider: SandboxProvider
  url: string
  apiKey?: string
  rapidApiHost?: string
}

export function getRemoteSandboxConfig(): RemoteConfig | null {
  const url = process.env.SANDBOX_API_URL?.trim()
  if (!url) return null
  const provider: SandboxProvider =
    process.env.SANDBOX_PROVIDER?.toLowerCase() === 'judge0' ? 'judge0' : 'piston'
  return {
    provider,
    url: url.replace(/\/+$/, ''),
    apiKey: process.env.SANDBOX_API_KEY?.trim(),
    rapidApiHost: process.env.SANDBOX_RAPIDAPI_HOST?.trim(),
  }
}

async function runPiston(
  cfg: RemoteConfig,
  language: SandboxLanguage,
  source: string
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS)

  try {
    const res = await fetch(`${cfg.url}/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
      },
      body: JSON.stringify({
        language: language === 'python' ? 'python' : 'javascript',
        version: '*',
        files: [{ content: source }],
        run_timeout: 5000,
        compile_timeout: 5000,
        run_memory_limit: 128 * 1024 * 1024,
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      throw new Error(`Piston sandbox error (${res.status})`)
    }

    const data = (await res.json()) as {
      run?: { stdout?: string; stderr?: string; code?: number }
      compile?: { stderr?: string; code?: number }
    }

    return {
      stdout: data.run?.stdout ?? '',
      stderr: data.compile?.stderr || data.run?.stderr || '',
      exitCode: data.run?.code ?? data.compile?.code ?? 0,
    }
  } finally {
    clearTimeout(timer)
  }
}

async function runJudge0(
  cfg: RemoteConfig,
  language: SandboxLanguage,
  source: string
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS)

  const languageId = language === 'python' ? 71 : 93

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (cfg.apiKey) {
    if (cfg.rapidApiHost) {
      headers['X-RapidAPI-Key'] = cfg.apiKey
      headers['X-RapidAPI-Host'] = cfg.rapidApiHost
    } else {
      headers['X-Auth-Token'] = cfg.apiKey
    }
  }

  try {
    const res = await fetch(`${cfg.url}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        language_id: languageId,
        source_code: source,
        cpu_time_limit: 5,
        wall_time_limit: 8,
        memory_limit: 128000,
        enable_network: false,
      }),
      signal: controller.signal,
    })

    if (!res.ok) {
      throw new Error(`Judge0 sandbox error (${res.status})`)
    }

    const data = (await res.json()) as {
      stdout?: string | null
      stderr?: string | null
      compile_output?: string | null
      status?: { id?: number; description?: string }
    }

    const stderr = data.compile_output || data.stderr || ''
    const exitCode = data.status?.id === 3 ? 0 : 1
    return { stdout: data.stdout ?? '', stderr, exitCode }
  } finally {
    clearTimeout(timer)
  }
}

function invokeRemote(cfg: RemoteConfig, language: SandboxLanguage, source: string) {
  return cfg.provider === 'judge0'
    ? runJudge0(cfg, language, source)
    : runPiston(cfg, language, source)
}

function buildRemoteValidatorScript(
  language: SandboxLanguage,
  userCode: string,
  validatorCode: string
): string {
  if (language === 'python') {
    return `
import json as __json__
${validatorCode}
__user_code__ = ${JSON.stringify(userCode)}
try:
    __result__ = validate(__user_code__)
    print(__json__.dumps(__result__, ensure_ascii=False))
except Exception as __e__:
    print(__json__.dumps({
        "passed": False,
        "results": [{"passed": False, "input": "validate()", "actual": str(__e__), "expected": "", "error": str(__e__)}],
        "score": 0
    }, ensure_ascii=False))
`
  }

  return `
${JS_DOM_MOCK_PREAMBLE}
${validatorCode}
const __userCode__ = ${JSON.stringify(userCode)};
(async () => {
  try {
    const __res__ = await validate(__userCode__);
    console.log(JSON.stringify(__res__));
  } catch (e) {
    const msg = e && e.message ? e.message : String(e);
    console.log(JSON.stringify({
      passed: false,
      results: [{ passed: false, input: 'validate()', actual: msg, expected: '', error: msg }],
      score: 0
    }));
  }
})();
`
}

export async function executeInRemoteSandbox(
  cfg: RemoteConfig,
  language: SandboxLanguage,
  code: string,
  input: string,
  testCases: TestCase[]
): Promise<ExecutionResult> {
  const inputs = testCases.length > 0 ? testCases.map(tc => tc.input) : [input]
  const outputs: string[] = []

  for (const tcInput of inputs) {
    let source = code
    if (language === 'python' && tcInput.trim()) {
      source += `\ntry:\n    __r__ = ${tcInput.trim()}\n    if __r__ is not None:\n        import json\n        try:\n            print(json.dumps(__r__, ensure_ascii=False))\n        except Exception:\n            print(__r__)\nexcept Exception as __e__:\n    print(type(__e__).__name__ + ': ' + str(__e__))\n`
    } else if (language === 'javascript' && tcInput.trim()) {
      source = `${JS_DOM_MOCK_PREAMBLE}\n${code}\nconst __r__ = (${tcInput.trim()}); if (__r__ !== undefined && __r__ !== null) console.log(typeof __r__ === 'object' ? JSON.stringify(__r__) : String(__r__));`
    } else if (language === 'javascript') {
      source = `${JS_DOM_MOCK_PREAMBLE}\n${code}`
    }

    const res = await invokeRemote(cfg, language, source)
    if (res.exitCode !== 0 && res.stderr) {
      outputs.push(res.stderr.trim())
      return { outputs, hadSyntaxError: SYNTAX_ERR_RE.test(res.stderr), errorMsg: res.stderr.trim() }
    }
    outputs.push((res.stdout || res.stderr || '').trim())
  }

  return { outputs, hadSyntaxError: false, errorMsg: '' }
}

export async function validateInRemoteSandbox(
  cfg: RemoteConfig,
  language: SandboxLanguage,
  userCode: string,
  validatorCode: string
): Promise<ValidatorResult> {
  const script = buildRemoteValidatorScript(language, userCode, validatorCode)
  const { stdout, stderr } = await invokeRemote(cfg, language, script)
  const combined = (stdout || stderr || '').trim()
  const lines = combined.split('\n').filter(l => l.trim())

  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(lines[i]) as ValidatorResult
      if (parsed && typeof parsed === 'object' && 'passed' in parsed) {
        const firstErr = parsed.results?.[0]?.error ?? ''
        return {
          ...parsed,
          _syntaxError: !parsed.passed && SYNTAX_ERR_RE.test(firstErr),
        }
      }
    } catch {
      continue
    }
  }

  return {
    passed: false,
    results: [{ passed: false, input: 'load', actual: combined || 'no output', expected: '', error: combined || 'parse error' }],
    score: 0,
    _syntaxError: SYNTAX_ERR_RE.test(combined),
  }
}
