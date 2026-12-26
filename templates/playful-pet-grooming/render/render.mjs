// Draws every picture and writes ../media. node render.mjs <scratch folder>
import { spawnSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as M from './mop.mjs'
import * as F from './friends.mjs'
import { C, foam, rng, drop, bubble, puff, blob } from './fur.mjs'
const tmp = resolve(process.argv[2]), media = resolve(import.meta.dirname, '../media')
mkdirSync(tmp, { recursive: true })
const all = { ...M.scenes, ...F }
const svg = (inside, w = 1200, h = 1200) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inside}</svg>`
const shot = (name, inside, w, h, scale, bg) => {
  const page = join(tmp, `${name}.html`), png = join(tmp, `${name}.png`)
  writeFileSync(page, `<body style="margin:0;${bg ? `background:${bg}` : ''}">${svg(inside, w, h).replace('<svg', `<svg style="display:block;width:${w * scale}px;height:${h * scale}px"`)}`)
  spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${join(tmp, 'chrome')}`, `--window-size=${Math.round(w * scale)},${Math.round(h * scale)}`, ...(bg ? [] : ['--default-background-color=00000000']), `--screenshot=${png}`, pathToFileURL(page).href], { timeout: 60000 })
  return png
}
const webp = (name, png, q = 88) => spawnSync('python', ['-c', `import sys;from PIL import Image;im=Image.open(sys.argv[1]);im.save(sys.argv[2],quality=${q},method=6)`, png, join(media, name)], { stdio: 'inherit' })
// Foam: a bumpy top edge and bubbles all the way down.
const wave = () => { const r = rng(12); const balls = []; for (let row = 0; row < 19; row++) for (let x = -40 + (row % 2) * 40; x < 2660; x += 74 + r() * 50 + (row > 3 ? 26 : 0)) balls.push([x, 150 + row * 78 + Math.sin(x / 210) * (row < 4 ? 34 : 10) + r() * 46, 58 + r() * 48]); return foam(balls.slice(0, 90), { seed: 6 }) + `<rect x="-10" y="318" width="2620" height="1300" fill="#fff"/>` + foam(balls.slice(60).filter((_, i) => i % 3 === 0), { seed: 7 }) }
// The shower: streaks of water with a drop at the end.
const water = () => { const r = rng(5); let o = ''; for (let x = 20; x < 1190; x += 34 + r() * 26) { const y = 150 + r() * 120, l = 60 + r() * 130, w = 7 + r() * 8; o += `<path d="M${x} ${y - l}V${y}" stroke="#fff" stroke-width="${w}" stroke-linecap="round"/>` + (r() > 0.5 ? drop(x, y + 22, w * 0.9) : '') } return o }
const row = (names, w, gap, y = 0, k = 0.5) => names.map((n, i) => `<g transform="translate(${w + i * gap} ${y}) scale(${k})">${all[n]()}</g>`).join('')
const jobs = {
  ...Object.fromEntries(['hero-back', 'hero-head', 'hero-tub', 'filthy', 'foamed', 'wet', 'shaken', 'fluffy', 'peek', 'cat', 'rabbit'].map((n) => [`playful-${n}`, [all[n](), 1200, 1200, 1]])),
  ...Object.fromEntries(['short', 'double', 'long', 'curly'].map((n) => [`playful-coat-${n}`, [all[n](), 1200, 1200, 0.7]])),
  'playful-foam': [wave(), 2600, 1500, 0.8],
  'playful-water': [water(), 1200, 300, 1],
  'playful-bubble': [bubble(100, 100, 88), 200, 200, 1],
  'playful-everyone': [row(['cat', 'short', 'fluffy', 'double', 'curly', 'rabbit'], 0, 380, 0, 0.5), 2500, 600, 0.8],
}
const only = process.argv.slice(3)
for (const [name, [inside, w, h, k]] of Object.entries(jobs)) if (!only.length || only.some((o) => name.includes(o))) webp(`${name}.webp`, shot(name, inside, w, h, k))
if (!only.length || only.includes('mark')) {
  writeFileSync(join(media, 'playful-favicon.svg'), svg(all.mark()))
  spawnSync('python', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((180,180),Image.LANCZOS).save(sys.argv[2])', shot('icon', `<g transform="translate(60 60) scale(.9)">${all.mark()}</g>`, 1200, 1200, 0.6, C.yellow), join(media, 'playful-icon-180.png')])
  spawnSync('python', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=88)', shot('share', `<rect y="540" width="1200" height="90" fill="${C.yellow}"/><g transform="translate(-10 200) scale(.33)">${all.cat()}</g><g transform="translate(300 6) scale(.5)">${all.hero()}</g><g transform="translate(810 190) scale(.34)">${all.rabbit()}</g>`, 1200, 630, 1, C.sky), join(media, 'playful-share.jpg')])
}
