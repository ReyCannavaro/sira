import { parentPort, workerData } from 'node:worker_threads'
import { loadPyodide } from 'pyodide'

try {
  const py = await loadPyodide()
  py.runPython(`
import sys, io, json as __json__
_stdout_capture = io.StringIO()
_stderr_capture = io.StringIO()
sys.stdout = _stdout_capture
sys.stderr = _stderr_capture
`)

  if (workerData.mode === 'execute') {
    const outputs = []
    let hadSyntaxError = false
    let errorMsg = ''

    for (const tcInput of workerData.inputs) {
      py.runPython(
        '_stdout_capture.truncate(0); _stdout_capture.seek(0); _stderr_capture.truncate(0); _stderr_capture.seek(0)'
      )
      const trimmed = (tcInput || '').trim()
      py.globals.set('__sira_user_code__', workerData.code)
      py.globals.set('__sira_tc_input__', trimmed)
      try {
        py.runPython(`
__ns__ = {}
exec(compile(__sira_user_code__, '<quest>', 'exec'), __ns__)
if __sira_tc_input__:
    try:
        __r__ = eval(compile(__sira_tc_input__, '<input>', 'eval'), __ns__)
        if __r__ is not None:
            try:
                print(__json__.dumps(__r__, ensure_ascii=False))
            except Exception:
                print(__r__)
    except Exception as __e__:
        print(type(__e__).__name__ + ': ' + str(__e__))
`)
        const out = py.runPython('_stdout_capture.getvalue()')
        const err = py.runPython('_stderr_capture.getvalue()')
        outputs.push((out || err || '').trim())
      } catch (runErr) {
        const msg = runErr && runErr.message ? runErr.message : String(runErr)
        outputs.push(msg)
        hadSyntaxError = true
        errorMsg = msg
        break
      }
    }

    parentPort.postMessage({ ok: true, data: { outputs, hadSyntaxError, errorMsg } })
  } else {
    py.globals.set('__sira_user_code__', workerData.userCode)
    py.globals.set('__sira_validator_code__', workerData.validatorCode)
    const jsonOut = py.runPython(`
__val_ns__ = {'__json__': __json__}
exec(compile(__sira_validator_code__, '<validator>', 'exec'), __val_ns__)
try:
    __result__ = __val_ns__['validate'](__sira_user_code__)
    __json_out__ = __json__.dumps(__result__, ensure_ascii=False)
except Exception as __e__:
    __json_out__ = __json__.dumps({
        'passed': False,
        'results': [{'passed': False, 'input': 'validate()', 'actual': str(__e__), 'expected': '', 'error': str(__e__)}],
        'score': 0
    }, ensure_ascii=False)
__json_out__
`)
    parentPort.postMessage({ ok: true, data: JSON.parse(String(jsonOut)) })
  }
} catch (err) {
  const msg = err && err.message ? err.message : String(err)
  parentPort.postMessage({ ok: false, error: msg })
}
