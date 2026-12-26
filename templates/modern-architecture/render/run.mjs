// node run.mjs <folder with node_modules> out.png "shot=hero&n=100" ...pairs. Bundles, then renders all in one Chrome.
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'
const [mods, ...A] = process.argv.slice(2), here = import.meta.dirname, t0 = Date.now(), out = join(mods, 'page'), need = createRequire(join(mods, 'x.js'))
await need('esbuild').build({ entryPoints: [join(here, 'main.js')], bundle: true, format: 'iife', outfile: join(out, 'bundle.js'), nodePaths: [join(mods, 'node_modules')], logLevel: 'error' })
writeFileSync(join(out, 'index.html'), '<!doctype html><body style="margin:0"><script src="bundle.js"></script>')
const b = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--use-angle=' + (process.env.ANGLE ?? 'd3d11'), '--enable-gpu', '--force_high_performance_gpu', '--disable-gpu-watchdog', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'r-')), 'about:blank'])
const a = await new Promise((k) => { let t = ''; b.stderr.on('data', (d) => { t += d; const m = t.match(/ws:\/\/\S+/); m && k(m[0]) }) })
const w = new WebSocket(a); await new Promise((k) => (w.onopen = k)); let n = 0; const W = new Map(); w.onmessage = (e) => { const m = JSON.parse(e.data); W.get(m.id)?.(m) }
const s = (method, params = {}, sessionId) => new Promise((k) => { W.set(++n, k); w.send(JSON.stringify({ id: n, method, params, sessionId })) })
for (let i = 0; i < A.length; i += 2) {
  const t1 = Date.now(), { result: { targetId } } = await s('Target.createTarget', { url: pathToFileURL(resolve(out, 'index.html')).href + '?' + A[i + 1] }), { result: { sessionId } } = await s('Target.attachToTarget', { targetId, flatten: true })
  const ev = (x) => s('Runtime.evaluate', { expression: x, returnByValue: true }, sessionId).then((r) => r.result?.result?.value); let v
  while (!(v = await ev('window.done'))) { if (Date.now() - t1 > (+process.env.T || 100) * 1000) { console.log('timeout', await ev('window.gpu')); break } await new Promise((k) => setTimeout(k, 200)) }
  if (v && v.length > 9) writeFileSync(A[i], Buffer.from(v.split(',')[1], 'base64'))
  console.log(A[i].split(/[\\/]/).pop(), await ev('window.gpu'), await ev('(window.log||[]).slice(0,3).join("\\n")'), ((Date.now() - t1) / 1000).toFixed(1) + 's'); await s('Target.closeTarget', { targetId })
}
s('Browser.close'); setTimeout(() => process.exit(0), 400)
