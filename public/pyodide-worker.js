importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js')

let pyodide = null
let initPromise = null

async function initPyodide() {
  if (pyodide) return pyodide
  if (initPromise) return initPromise

  initPromise = (async () => {
    try {
      const instance = await globalThis.loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
      })
      instance.runPython(`
import sys
import io
_stdout_capture = io.StringIO()
_stderr_capture = io.StringIO()
sys.stdout = _stdout_capture
sys.stderr = _stderr_capture
`)
      pyodide = instance
      return instance
    } catch (err) {
      initPromise = null
      throw err
    }
  })()

  return initPromise
}

initPyodide().catch(() => {})

self.onmessage = async (e) => {
  const { id, code, packages } = e.data

  try {
    const py = await initPyodide()
    if (!py) {
      self.postMessage({ id, output: '', error: 'Pyodide gagal dimuat, coba lagi sebentar.', stderr: '' })
      return
    }

    if (packages && packages.length > 0) {
      try {
        await py.loadPackage(packages)
      } catch (pkgErr) {
        console.warn('Package load warning:', pkgErr)
      }
    }

    py.runPython(`
_stdout_capture.truncate(0)
_stdout_capture.seek(0)
_stderr_capture.truncate(0)
_stderr_capture.seek(0)
`)

    let result = null
    try {
      result = py.runPython(code)
    } catch (runErr) {
      const stderr = py.runPython('_stderr_capture.getvalue()')
      self.postMessage({
        id,
        output: '',
        error: runErr.message || String(runErr),
        stderr: stderr || '',
      })
      return
    }

    const stdout = py.runPython('_stdout_capture.getvalue()')
    const stderr = py.runPython('_stderr_capture.getvalue()')

    self.postMessage({
      id,
      output: stdout || '',
      stderr: stderr || '',
      result: result !== undefined && result !== null ? String(result) : null,
      error: null,
    })
  } catch (err) {
    self.postMessage({
      id,
      output: '',
      error: err.message || String(err),
      stderr: '',
    })
  }
}
