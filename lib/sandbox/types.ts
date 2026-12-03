export type SandboxLanguage = 'javascript' | 'python'

export interface TestCase {
  input: string
  expected_output: string
}

export interface TestResult {
  passed: boolean
  input: string
  actual: string
  expected: string
  error?: string
}

export interface ExecutionResult {
  outputs: string[]
  hadSyntaxError: boolean
  errorMsg: string
}

export interface ValidatorResult {
  passed: boolean
  results: TestResult[]
  score: number
  _syntaxError?: boolean
}

export interface CleanCodeAnalysis {
  score: number
  issues: string[]
}
