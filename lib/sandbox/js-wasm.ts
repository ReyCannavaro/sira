import { getQuickJS, type QuickJSContext, type QuickJSRuntime } from 'quickjs-emscripten'
import { JS_DOM_MOCK_PREAMBLE } from './dom-mock'
import type { ExecutionResult, TestCase, ValidatorResult } from './types'

const MEMORY_LIMIT_BYTES = 32 * 1024 * 1024
const STACK_LIMIT_BYTES = 512 * 1024
const SYNTAX_ERR_RE = /SyntaxError|Unexpected token|Unexpected identifier|Invalid or unexpected|expecting/i

function createIsolatedRuntime(
  qjs: Awaited<ReturnType<typeof getQuickJS>>,
  timeoutMs: number
): { runtime: QuickJSRuntime; ctx: QuickJSContext; resetDeadline: (ms: number) => void } {
  const runtime = qjs.newRuntime()
  runtime.setMemoryLimit(MEMORY_LIMIT_BYTES)
  runtime.setMaxStackSize(STACK_LIMIT_BYTES)
  let deadline = Date.now() + timeoutMs
  runtime.setInterruptHandler(() => Date.now() > deadline)
  const ctx = runtime.newContext()
  return {
    runtime,
    ctx,
    resetDeadline: (ms: number) => {
      deadline = Date.now() + ms
    },
  }
}

function attachConsole(ctx: QuickJSContext, sink: string[]) {
  const consoleObj = ctx.newObject()
  const makeLogger = () =>
    ctx.newFunction('log', (...args) => {
      const parts = args.map(arg => {
        const val = ctx.dump(arg)
        if (typeof val === 'object' && val !== null) {
          try {
            return JSON.stringify(val)
          } catch {
            return String(val)
          }
        }
        return String(val)
      })
      sink.push(parts.join(' '))
    })

  const logFn = makeLogger()
  const errFn = makeLogger()
  const warnFn = makeLogger()
  const noopFn = ctx.newFunction('noop', () => {})

  ctx.setProp(consoleObj, 'log', logFn)
  ctx.setProp(consoleObj, 'error', errFn)
  ctx.setProp(consoleObj, 'warn', warnFn)
  ctx.setProp(consoleObj, 'info', noopFn)
  ctx.setProp(ctx.global, 'console', consoleObj)

  logFn.dispose()
  errFn.dispose()
  warnFn.dispose()
  noopFn.dispose()
  consoleObj.dispose()
}

function evalInContext(
  ctx: QuickJSContext,
  runtime: QuickJSRuntime,
  code: string
): { ok: true; value: unknown } | { ok: false; error: string } {
  const result = ctx.evalCode(code)
  if (result.error) {
    const dumped = ctx.dump(result.error) as { name?: string; message?: string } | string
    result.error.dispose()
    const msg =
      typeof dumped === 'object' && dumped !== null
        ? `${dumped.name ? dumped.name + ': ' : ''}${dumped.message ?? 'Execution error'}`
        : String(dumped)
    return { ok: false, error: msg }
  }

  runtime.executePendingJobs(50)
  const value = ctx.dump(result.value)
  result.value.dispose()
  return { ok: true, value }
}

function formatResultValue(val: unknown): string {
  if (val === undefined || val === null) return ''
  return typeof val === 'object' ? JSON.stringify(val) : String(val)
}

function normalizeJsonSpacing(text: string): string {
  return text.replace(/:\s+/g, ':').replace(/,\s+/g, ',')
}

/**
 * Execute user JavaScript inside an isolated QuickJS WebAssembly runtime.
 */
export async function executeJavaScriptInWasm(
  code: string,
  input: string,
  testCases: TestCase[]
): Promise<ExecutionResult> {
  const qjs = await getQuickJS()
  const outputs: string[] = []
  const inputs = testCases.length > 0 ? testCases.map(tc => tc.input) : [input]

  if (testCases.length === 0) {
    const { runtime, ctx } = createIsolatedRuntime(qjs, 5000)
    const logs: string[] = []
    try {
      attachConsole(ctx, logs)
      const domRes = evalInContext(ctx, runtime, JS_DOM_MOCK_PREAMBLE)
      if (!domRes.ok) return { outputs: [domRes.error], hadSyntaxError: true, errorMsg: domRes.error }

      const runRes = evalInContext(ctx, runtime, code)
      if (!runRes.ok) {
        return {
          outputs: [runRes.error],
          hadSyntaxError: SYNTAX_ERR_RE.test(runRes.error),
          errorMsg: runRes.error,
        }
      }
      outputs.push(logs.join('\n').trim())
      return { outputs, hadSyntaxError: false, errorMsg: '' }
    } finally {
      ctx.dispose()
      runtime.dispose()
    }
  }

  const runSingleTestCase = (tcInputRaw: string, logsSink: string[], ctx: QuickJSContext, runtime: QuickJSRuntime): string => {
    const tcInput = tcInputRaw.trim()
    if (!tcInput) return ''

    const isCode =
      /[a-zA-Z_$][a-zA-Z0-9_$]*\s*[=(]/.test(tcInput) ||
      tcInput.includes(';') ||
      tcInput.includes('=>')

    if (isCode) {
      const stmts = tcInput.split(';').map(s => s.trim()).filter(Boolean)
      let lastResult: unknown
      for (const stmt of stmts) {
        const res = evalInContext(ctx, runtime, stmt)
        if (!res.ok) return res.error
        lastResult = res.value
      }
      if (lastResult !== undefined && lastResult !== null) {
        return formatResultValue(lastResult).trim()
      }
      if (logsSink.length > 0) return logsSink[0].trim()
      const fnName = tcInput.split('(')[0].trim().replace(/[^a-zA-Z0-9_$]/g, '')
      return `${fnName} berhasil`
    }

    const fnMatch = code.match(
      /(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:function|\([^)]*\)\s*=>))/
    )
    if (fnMatch) {
      const fnName = fnMatch[1] || fnMatch[2]
      const res = evalInContext(ctx, runtime, `${fnName}(${tcInput})`)
      if (!res.ok) return res.error
      if (res.value !== undefined && res.value !== null) {
        return formatResultValue(res.value).trim()
      }
    }
    return logsSink[0]?.trim() ?? ''
  }

  const shared = createIsolatedRuntime(qjs, 5000)
  const sharedLogs: string[] = []
  try {
    attachConsole(shared.ctx, sharedLogs)
    evalInContext(shared.ctx, shared.runtime, JS_DOM_MOCK_PREAMBLE)
    const initRes = evalInContext(shared.ctx, shared.runtime, code)
    if (!initRes.ok) {
      return {
        outputs: [initRes.error],
        hadSyntaxError: SYNTAX_ERR_RE.test(initRes.error),
        errorMsg: initRes.error,
      }
    }

    for (const tcInput of inputs) {
      sharedLogs.length = 0
      shared.resetDeadline(2000)
      outputs.push(runSingleTestCase(tcInput, sharedLogs, shared.ctx, shared.runtime))
    }
  } finally {
    shared.ctx.dispose()
    shared.runtime.dispose()
  }

  for (let i = 0; i < testCases.length; i++) {
    const exp = (testCases[i].expected_output ?? '').trim()
    const current = outputs[i] ?? ''
    if (normalizeJsonSpacing(current) === normalizeJsonSpacing(exp)) continue

    const fresh = createIsolatedRuntime(qjs, 3000)
    const freshLogs: string[] = []
    try {
      attachConsole(fresh.ctx, freshLogs)
      evalInContext(fresh.ctx, fresh.runtime, JS_DOM_MOCK_PREAMBLE)
      const initRes = evalInContext(fresh.ctx, fresh.runtime, code)
      if (initRes.ok) {
        const freshOut = runSingleTestCase(inputs[i], freshLogs, fresh.ctx, fresh.runtime)
        if (normalizeJsonSpacing(freshOut) === normalizeJsonSpacing(exp)) {
          outputs[i] = freshOut
        }
      }
    } finally {
      fresh.ctx.dispose()
      fresh.runtime.dispose()
    }
  }

  return { outputs, hadSyntaxError: false, errorMsg: '' }
}

/**
 * Validate user JavaScript submission against quest validator_code inside QuickJS WASM.
 */
export async function validateJavaScriptInWasm(
  userCode: string,
  validatorCode: string
): Promise<ValidatorResult> {
  const qjs = await getQuickJS()
  const { runtime, ctx } = createIsolatedRuntime(qjs, 10000)
  const sink: string[] = []

  try {
    attachConsole(ctx, sink)
    evalInContext(ctx, runtime, JS_DOM_MOCK_PREAMBLE)

    const userCodeHandle = ctx.newString(userCode)
    ctx.setProp(ctx.global, '__userCode__', userCodeHandle)
    userCodeHandle.dispose()

    const runner = `
${validatorCode}
var __out__;
try {
  var __res__ = validate(__userCode__);
  if (__res__ && typeof __res__.then === 'function') {
    __res__.then(
      function(v) { __out__ = v; },
      function(e) { __out__ = { passed: false, results: [{ passed: false, input: 'validate()', actual: String(e && e.message ? e.message : e), expected: '', error: String(e && e.message ? e.message : e) }], score: 0 }; }
    );
  } else {
    __out__ = __res__;
  }
} catch (e) {
  var __msg__ = e && e.message ? e.message : String(e);
  __out__ = {
    passed: false,
    results: [{ passed: false, input: 'validate()', actual: __msg__, expected: '', error: __msg__ }],
    score: 0
  };
}
`
    const evalRes = evalInContext(ctx, runtime, runner)
    if (!evalRes.ok) {
      return {
        passed: false,
        results: [{ passed: false, input: 'load', actual: evalRes.error, expected: '', error: evalRes.error }],
        score: 0,
        _syntaxError: SYNTAX_ERR_RE.test(evalRes.error),
      }
    }

    const outRes = evalInContext(ctx, runtime, '__out__')
    if (!outRes.ok) {
      return {
        passed: false,
        results: [{ passed: false, input: 'validate()', actual: outRes.error, expected: '', error: outRes.error }],
        score: 0,
      }
    }

    const parsed = outRes.value as ValidatorResult | null
    if (parsed && typeof parsed === 'object' && 'passed' in parsed) {
      return parsed
    }

    return {
      passed: false,
      results: [{ passed: false, input: '', actual: 'validator tidak mengembalikan hasil', expected: '', error: 'invalid result' }],
      score: 0,
    }
  } finally {
    ctx.dispose()
    runtime.dispose()
  }
}
