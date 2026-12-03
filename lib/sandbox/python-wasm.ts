import path from 'node:path'
import { Worker } from 'node:worker_threads'
import type { ExecutionResult, TestCase, ValidatorResult } from './types'

const SYNTAX_ERR_RE = /SyntaxError|IndentationError|TabError/i

interface WorkerExecutePayload {
  mode: 'execute'
  code: string
  inputs: string[]
}

interface WorkerValidatePayload {
  mode: 'validate'
  userCode: string
  validatorCode: string
}

type WorkerPayload = WorkerExecutePayload | WorkerValidatePayload

function getWorkerEntryPath(): string {
  return path.join(/* turbopackIgnore: true */ process.cwd(), 'lib', 'sandbox', 'python-worker.mjs')
}

function runInIsolatedPythonWorker<T>(payload: WorkerPayload, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(getWorkerEntryPath(), {
      env: {},
      workerData: payload,
      resourceLimits: { maxOldGenerationSizeMb: 256, maxYoungGenerationSizeMb: 64 },
    })

    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      worker.terminate().catch(() => {})
      reject(new Error('ExecutionTimeout: Eksekusi Python melebihi batas waktu.'))
    }, timeoutMs)

    worker.on('message', (msg: { ok: boolean; data?: T; error?: string }) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      worker.terminate().catch(() => {})
      if (msg.ok && msg.data !== undefined) {
        resolve(msg.data)
      } else {
        reject(new Error(msg.error ?? 'Eksekusi Python gagal'))
      }
    })

    worker.on('error', err => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(err)
    })
  })
}

/**
 * Execute user Python code inside an isolated Pyodide WebAssembly worker thread
 * with stripped host environment variables and a strict wall-clock timeout.
 */
export async function executePythonInWasm(
  code: string,
  input: string,
  testCases: TestCase[]
): Promise<ExecutionResult> {
  const inputs = testCases.length > 0 ? testCases.map(tc => tc.input) : [input]
  try {
    const res = await runInIsolatedPythonWorker<ExecutionResult>(
      { mode: 'execute', code, inputs },
      12000
    )
    if (res.errorMsg) {
      res.hadSyntaxError = SYNTAX_ERR_RE.test(res.errorMsg)
    }
    return res
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return { outputs: [msg], hadSyntaxError: SYNTAX_ERR_RE.test(msg), errorMsg: msg }
  }
}

/**
 * Validate user Python submission inside an isolated Pyodide WebAssembly worker thread.
 */
export async function validatePythonInWasm(
  userCode: string,
  validatorCode: string
): Promise<ValidatorResult> {
  try {
    const res = await runInIsolatedPythonWorker<ValidatorResult>(
      { mode: 'validate', userCode, validatorCode },
      15000
    )
    if (res && typeof res === 'object' && 'passed' in res) {
      const firstErr = res.results?.[0]?.error ?? ''
      return {
        ...res,
        _syntaxError: !res.passed && SYNTAX_ERR_RE.test(firstErr),
      }
    }
    return {
      passed: false,
      results: [{ passed: false, input: '', actual: 'validator tidak mengembalikan hasil', expected: '', error: 'invalid result' }],
      score: 0,
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return {
      passed: false,
      results: [{ passed: false, input: 'validate()', actual: msg, expected: '', error: msg }],
      score: 0,
      _syntaxError: SYNTAX_ERR_RE.test(msg),
    }
  }
}
