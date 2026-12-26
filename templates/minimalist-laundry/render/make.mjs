// Joins render/engine.js + scenes.js + app.src.js into app.js, and puts the
// still drawings into pages-src/*.html -> pages/*.html, media/*.svg.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..')
const read = (p) => readFileSync(join(root, p), 'utf8')
const engine = read('render/engine.js') + read('render/scenes.js')
const E = new Function(`${engine};return { fold, camera, drawPieces, item, folded, sock, pile, PILE, SHIRT_H, WIDE, HALF }`)()
const svg = (w, h, body, extra = '') => `<svg viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>`
const label = (text) => `role="img" aria-label="${text}"`
const group = (s, i, name = 'data-thing') => `<g ${name}="${i}">${s}</g>`
const hero = () => {
  const look = E.camera({ tilt: 1.3, scale: 6.6, x: 470, y: 262, cy: 146, cz: 15, far: 1100, line: 0.6 })
  let i = 0
  const count = E.PILE.length + 1
  return svg(960, 1225, E.pile(look, { wrap: (s) => group(s, i++) }) + group(E.folded(look, 0, 15), count), label('A pile of folded laundry with a striped shirt on top and one red sock hanging out'))
}
const last = () => {
  const look = E.camera({ tilt: 1.3, scale: 4.5, x: 500, y: 330, cy: 146, cz: 15, far: 1100, line: 0.7 })
  return svg(1000, 900, `<g data-fold>${E.pile(look, { sock: false })}${E.folded(look, 0, 15)}</g>`, label('A striped shirt, folded and lying on a pile of clean laundry'))
}
const open = () => svg(900, 760, E.drawPieces(E.fold({ turn: 1 }), E.camera({ scale: 2.4, x: 450, y: 372, tilt: 0.05 })), label('A striped shirt laid flat, front up'))
const sorted = (which) => {
  const sets = {
    white: [['stripe', 'shirt', 15], ['fine', 'shirt', 14], ['white', 'sheet', 26], ['white', 'shirt', 15], ['white', 'towel', 27]],
    colour: [['sky', 'shirt', 14], ['wide', 'sheet', 26], ['blue', 'shirt', 15], ['check', 'shirt', 15], ['blue', 'towel', 27]],
    dark: [['navy', 'jeans', 24], ['navy', 'shirt', 14], ['navy', 'jeans', 24], ['navy', 'shirt', 15], ['navy', 'sheet', 20]],
  }
  let z = 0
  const list = sets[which].map(([cloth, kind, h], i) => ({ cloth, kind, h, z: (z -= h), seed: i * 2 + 1, shift: [0, -2, 1.5, -1, 1][i], half: [60, 61, 62, 60, 63][i] }))
  const look = E.camera({ tilt: 1.36, scale: 2.95, x: 200, y: 105, cy: 146, far: 1100 })
  const top = list[0]
  return svg(400, 420, which === 'white' ? E.pile(look, { list: list.slice(1), sock: false }) + E.folded(look, top.z, top.h) : E.pile(look, { list, sock: false, open: true }), 'aria-hidden="true"')
}
const lone = () => svg(420, 560, E.sock(E.camera({ tilt: 1.5708, scale: 9, x: 145, y: 50, cy: 151, far: 1e6, line: 0.6 }), { x: 0, z: 0 }), label('One red sock'))
const drawings = { hero, last, open, white: () => sorted('white'), colour: () => sorted('colour'), dark: () => sorted('dark'), sock: lone }
for (const file of readdirSync(join(root, 'pages-src'))) {
  const html = read(`pages-src/${file}`).replace(/<!--svg:(\w+)-->/g, (_, name) => drawings[name]())
  writeFileSync(join(root, 'pages', file), html)
}
const app = read('render/app.src.js').replace('/* ENGINE */', () => engine)
writeFileSync(join(root, 'app.js'), app)
console.log('made', readdirSync(join(root, 'pages')).join(' '))
