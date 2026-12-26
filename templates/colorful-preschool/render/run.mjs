// Renders the blocks in headless Chrome.  node run.mjs <folder with node_modules/three> <out folder> <jobs.json or inline json>
// A job: {"out":"film-01.webp", ...options read by studio.js}
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const [mods, out, jobsArg] = process.argv.slice(2)
const jobs = JSON.parse(existsSync(jobsArg) ? readFileSync(jobsArg, 'utf8') : jobsArg)
mkdirSync(out, { recursive: true })
const here = import.meta.dirname
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0])
  const file = path.startsWith('/three/') ? join(mods, 'node_modules', path) : join(here, path)
  try { r.setHeader('Content-Type', path.endsWith('.html') ? 'text/html' : 'text/javascript'); r.end(readFileSync(file)) } catch { r.statusCode = 404; r.end() }
}).listen(0)
const port = server.address().port
const b = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--use-angle=d3d11', '--enable-gpu', '--force_high_performance_gpu', '--disable-gpu-watchdog', '--ignore-gpu-blocklist', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'r-'))}`, 'about:blank'])
const a = await new Promise((k) => { let t = ''; b.stderr.on('data', (d) => { t += d; const m = t.match(/ws:\/\/\S+/); if (m) k(m[0]) }) })
const w = new WebSocket(a); await new Promise((k) => (w.onopen = k))
let n = 0; const W = new Map()
w.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') console.log(m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled') console.log(...m.params.args.map((x) => x.value)); W.get(m.id)?.(m.result) }
const s = (method, params = {}, sessionId) => new Promise((k) => { W.set(++n, k); w.send(JSON.stringify({ id: n, method, params, sessionId })) })
const { targetId } = await s('Target.createTarget', { url: `http://localhost:${port}/studio.html` })
const { sessionId } = await s('Target.attachToTarget', { targetId, flatten: true })
await s('Runtime.enable', {}, sessionId)
const ev = async (x) => { const r = await s('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, sessionId); if (r?.exceptionDetails) console.log(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r?.result?.value }
for (let i = 0; i < 100 && !(await ev('!!window.shoot')); i++) await new Promise((k) => setTimeout(k, 200))
const t0 = Date.now()
for (const job of jobs) {
  const made = await ev(`shoot(${JSON.stringify(job)})`)
  if (!made) { console.log('failed', job.out); continue }
  for (const [name, data] of Object.entries(made)) writeFileSync(join(out, name), Buffer.from(data.split(',')[1], 'base64'))
}
console.log(`${jobs.length} jobs, ${((Date.now() - t0) / 1000).toFixed(1)}s`)
s('Browser.close'); setTimeout(() => process.exit(0), 400)
