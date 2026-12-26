// node render.mjs <out folder> <scene> [scene...]: pictures from scenes.js, as PNG.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const [out, ...names] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const here = new URL('.', import.meta.url)
const code = ['flora.js', 'scenes.js'].map((f) => readFileSync(new URL(f, here), 'utf8')).join('\n')
const profile = mkdtempSync(join(tmpdir(), 'flora-'))
const browser = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--use-angle=d3d11', '--ignore-gpu-blocklist', `--user-data-dir=${profile}`, 'about:blank'])
const address = await new Promise((ok) => { let t = ''; browser.stderr.on('data', (c) => { t += c; const m = t.match(/ws:\/\/\S+/); if (m) ok(m[0]) }) })
const ws = new WebSocket(address); await new Promise((ok) => { ws.onopen = ok })
let id = 0; const wait = new Map()
ws.onmessage = ({ data }) => { const m = JSON.parse(data); wait.get(m.id)?.(m); wait.delete(m.id) }
const send = (method, params = {}, sessionId) => new Promise((ok) => { wait.set(++id, ok); ws.send(JSON.stringify({ id, method, params, sessionId })) })
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' })
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true })
const run = async (expression) => { const { result, error } = await send('Runtime.evaluate', { expression, returnByValue: true }, sessionId); if (error || result.exceptionDetails) throw new Error(error?.message ?? result.exceptionDetails.exception?.description); return result.result.value }
try {
  await run(`${code}; globalThis.scenes = scenes; globalThis.draw = draw; globalThis.meshSize = () => mesh.n; 1`)
  const all = names.length ? names : await run('Object.keys(scenes)')
  for (const name of all) {
    const t = Date.now(), url = await run(`draw(...scenes[${JSON.stringify(name)}]())`)
    writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(',')[1], 'base64')); console.log(name, await run('meshSize()'), 'points', Date.now() - t, 'ms')
  }
} finally { await send('Browser.close'); await new Promise((r) => setTimeout(r, 500)); try { rmSync(profile, { recursive: true, force: true }) } catch {} }
process.exit(0)
