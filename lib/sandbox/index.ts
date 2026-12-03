import { executeJavaScriptInWasm, validateJavaScriptInWasm } from './js-wasm'
import { executePythonInWasm, validatePythonInWasm } from './python-wasm'
import { executeInRemoteSandbox, getRemoteSandboxConfig, validateInRemoteSandbox } from './remote'
import type { ExecutionResult, SandboxLanguage, TestCase, ValidatorResult } from './types'

export { analyzeCleanCode } from './clean-code'
export type {
  CleanCodeAnalysis,
  ExecutionResult,
  SandboxLanguage,
  TestCase,
  TestResult,
  ValidatorResult,
} from './types'

/**
 * Execute preview or test-case code inside a remote container sandbox when configured,
 * otherwise inside an isolated WebAssembly runtime (QuickJS for JS, Pyodide worker for Python).
 */
export async function executeCodeInSandbox(
  language: SandboxLanguage,
  code: string,
  input = '',
  testCases: TestCase[] = []
): Promise<ExecutionResult> {
  const remote = getRemoteSandboxConfig()
  if (remote) {
    return executeInRemoteSandbox(remote, language, code, input, testCases)
  }

  if (language === 'python') {
    return executePythonInWasm(code, input, testCases)
  }
  return executeJavaScriptInWasm(code, input, testCases)
}

/**
 * Validate a quest submission against validator_code inside an isolated sandbox.
 */
export async function validateQuestSubmission(
  language: SandboxLanguage,
  userCode: string,
  validatorCode: string
): Promise<ValidatorResult> {
  const remote = getRemoteSandboxConfig()
  if (remote) {
    return validateInRemoteSandbox(remote, language, userCode, validatorCode)
  }

  if (language === 'python') {
    return validatePythonInWasm(userCode, validatorCode)
  }
  return validateJavaScriptInWasm(userCode, validatorCode)
}
