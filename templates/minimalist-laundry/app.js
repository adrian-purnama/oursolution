// Quarterfold. Everything on the page works without this file, except the
// price calculator and the shirt that folds while you scroll (without it, the
// shirt lies folded on the pile).
//
// Attributes used inside inline drawings, for the styles: data-thing, data-fold.
// Class names built or switched here: today, rate-on, item-in.
//
// render/make.mjs writes app.js from render/engine.js, render/scenes.js and
// render/app.src.js. Edit those, not app.js.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger.js'

// The drawing engine: a real shirt pattern, folded in three dimensions and
// projected to flat SVG shapes. Used by the page (the folding scene, the
// calculator) and by render/make.mjs (the still drawings).
// World: x to the right, y down the shirt and towards the viewer, z up.
const TAU = Math.PI
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const bend = (a, c, b, n = 10) => Array.from({ length: n }, (_, i) => {
  const t = i / n, u = 1 - t
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]
})
const mirror = (points) => points.map(([x, y]) => [-x, y]).reverse()
const inside = ([x, y], poly) => {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}
const dense = (poly, step = 9) => poly.flatMap((a, i) => {
  const b = poly[(i + 1) % poly.length]
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
  return Array.from({ length: n }, (_, k) => [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)])
})
// Parallel lines across a shape, cut at its edge.
const hatch = (poly, dir, gap, shift = 0, step = 5, trim = 0.5) => {
  const [dx, dy] = dir, lines = []
  const across = poly.map(([x, y]) => x * dy - y * dx), along = poly.map(([x, y]) => x * dx + y * dy)
  const from = Math.min(...along), to = Math.max(...along)
  for (let c = Math.ceil((Math.min(...across) - shift) / gap) * gap + shift; c < Math.max(...across); c += gap) {
    let run = [], was = false, last = 0
    for (let s = from; s <= to + step; s += step) {
      const at = (v) => [c * dy + v * dx, -c * dx + v * dy], here = inside(at(s), poly)
      if (here !== was) {
        let a = s - step, b = s
        for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (inside(at(m), poly) === was) a = m; else b = m }
        const end = (a + b) / 2 + (here ? 1 : -1) * trim
        while (!here && run.length && last > end) { run.pop(); last -= step }
        run.push(at(end))
        last = end
      }
      if (here) { if (run.length !== 1 || s > last) { run.push(at(s)); last = s } }
      else { if (run.length > 1) lines.push(run); run = [] }
      was = here
    }
    if (run.length > 1) lines.push(run)
  }
  const long = (l) => Math.hypot(l.at(-1)[0] - l[0][0], l.at(-1)[1] - l[0][1]) > 3.5
  return lines.filter(long)
}

// The shirt. Seams follow a plain long-sleeved shirt laid flat.
const RIGHT = [
  ...bend([29, 3], [62, 9], [91, 21], 6),
  ...bend([91, 21], [80, 58], [96, 93], 8),
  ...bend([96, 93], [90, 180], [95, 254], 10),
  ...bend([95, 254], [78, 260], [58, 281], 6),
  ...bend([58, 281], [30, 292], [0, 292], 5), [0, 292],
]
const BODY = dense([...RIGHT, ...mirror(RIGHT.slice(0, -1)), ...bend([-29, 3], [0, 12], [29, 3], 8)])
const SLEEVE = dense([
  ...bend([91, 21], [120, 42], [136, 98], 8), ...bend([136, 98], [156, 160], [172, 206], 6),
  [172, 206], [144, 216],
  ...bend([144, 216], [120, 150], [96, 93], 8), ...bend([96, 93], [80, 58], [91, 21], 6),
])
const CUFF = dense([[173.5, 205], [181, 232], [151, 243], [142.5, 216]], 8)
const DOWN = [0, 1], ALONG = [0.36, 0.933]
const flat = (points, ox = 0, oy = 0) => points.map(([x, y]) => [x + ox, y + oy])
const YOKE = dense([...bend([29, 3], [62, 9], [91, 21], 6), [91, 21], [85.5, 44], ...bend([85.5, 44], [0, 50], [-85.5, 44], 10), [-85.5, 44], [-91, 21], ...mirror(bend([29, 3], [62, 9], [91, 21], 6)), ...bend([-29, 3], [0, 12], [29, 3], 8)])
const COLLAR_BACK = dense([...bend([-31, 5], [0, 15], [31, 5], 10), ...bend([31, 5], [32, -4], [26, -9], 4), ...bend([26, -9], [0, -4], [-26, -9], 8), ...bend([-26, -9], [-32, -4], [-31, 5], 4)], 5)
const NECK = dense([...bend([-27, 0], [0, -13], [27, 0], 10), ...bend([27, 0], [14, 12], [0, 14], 6), ...bend([0, 14], [-14, 12], [-27, 0], 6)], 5)
const WING = dense([[0, 15], ...bend([0, 15], [16, 9], [27, -3], 10), ...bend([27, -3], [33, 0], [35, 8], 8), [35, 8], [23, 41], ...bend([23, 41], [10, 29], [0, 15], 5)], 5)
const PLACKET = dense([[-5.5, 17], [5.5, 17], [5.5, 291.5], [-5.5, 291.5]])
const TAIL = dense([...bend([-94, 250], [0, 300], [94, 250], 20).filter(([x]) => Math.abs(x) < 60)])
const dot = (x, y, r = 2.1) => Array.from({ length: 20 }, (_, i) => [x + r * Math.cos((i * TAU) / 10), y + r * Math.sin((i * TAU) / 10)])
const both = (lines) => [...lines, ...lines.map((line) => line.map(([x, y]) => [-x, y]))]

const INK = 'var(--draw)', CLOTH = 'var(--cloth)', THREAD = 'var(--thread)'
const shape = (poly, fill = CLOTH) => ({ poly: [poly], fill, edge: true })
const lines = (list, w = 2.5, color = THREAD) => ({ lines: list, w, color })
const seam = (line, dash) => ({ lines: [line], w: 0.7, color: INK, dash })
const GAP = 8
const bodyLines = hatch(BODY, DOWN, GAP)
const sleeveLines = hatch(SLEEVE, ALONG, GAP)
const cuffLines = hatch(CUFF, [0.94, -0.34], GAP * 0.8)

// Each part has a drawing for either side of the cloth.
const PARTS = [
  { name: 'sleeve', back: [shape(SLEEVE), lines(sleeveLines), shape(CUFF), lines(cuffLines)], front: [shape(SLEEVE), lines(sleeveLines), shape(CUFF), lines(cuffLines), { poly: [dot(163, 224)], fill: INK }] },
  {},
  {
    name: 'body',
    back: [
      shape(BODY), lines(bodyLines.map((l) => l.filter(([, y]) => y > 46)).filter((l) => l.length > 1)),
      { poly: [YOKE], fill: CLOTH }, lines(hatch(YOKE, [1, 0], GAP, 0)), { lines: [YOKE], w: 0.9, color: INK },
      seam([[-5, 47], [-5, 84]]), seam([[5, 47], [5, 84]]),
      { stain: true, poly: [blot(26, 128)], fill: 'var(--spot)' },
      shape(COLLAR_BACK), lines(hatch(COLLAR_BACK, [1, 0.0001], GAP * 0.75, 0, 3), 2),
    ],
    front: [
      { poly: [NECK], fill: 'var(--fold)', edge: true },
      shape(dense([...RIGHT, ...mirror(RIGHT.slice(0, -1)), ...bend([-29, 3], [-14, 14], [0, 16], 6), ...bend([0, 16], [14, 14], [29, 3], 6)])),
      lines(bodyLines.map((l) => l.filter(([x, y]) => y > 12 || Math.abs(x) > 26)).filter((l) => l.length > 1 && Math.abs(l[0][0]) > 6)),
      shape(PLACKET), lines([-3.4, 0, 3.4].map((x) => dense([[x, 18], [x, 290]], 8).slice(0, 35)), 1.5),
      { poly: [22, 58, 94, 130, 166, 202, 238].map((y) => dot(0, y)), fill: CLOTH, edge: true },
      shape(WING), shape(WING.map(([x, y]) => [-x, y])),
      lines(both(hatch(WING, [0.35, 0.94], GAP * 0.75, 0, 3, 1.3)), 2),
      { lines: both([[...WING, WING[0]]]), w: 0.75, color: INK },
    ],
  },
]
PARTS[1] = { name: 'sleeve', ...Object.fromEntries(['back', 'front'].map((side) => [side, PARTS[0][side]]).map(([side, list]) => [side, list.map((d) => ({ ...d, ...(d.poly ? { poly: d.poly.map((p) => p.map(([x, y]) => [-x, y])) } : { lines: d.lines.map((l) => l.map(([x, y]) => [-x, y])) }) }))])) }
function blot(cx, cy) {
  return Array.from({ length: 40 }, (_, i) => {
    const a = (i * TAU) / 20, r = 17 + 3.4 * Math.sin(a * 3 + 1) + 2.2 * Math.sin(a * 5) + 1.4 * Math.cos(a * 8)
    return [cx + r * 1.15 * Math.cos(a), cy + r * Math.sin(a)]
  })
}

// Points are [x, y, z]. Cutting keeps the side of a line where keep(p) >= 0.
const cutPoly = (poly, far) => {
  const out = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = far(a), db = far(b)
    if (da >= 0) out.push(a)
    if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]) }
  }
  return out
}
const cutLine = (line, far) => {
  const runs = []
  let run = []
  for (let i = 0; i < line.length; i++) {
    const a = line[i], da = far(a)
    if (i) {
      const b = line[i - 1], db = far(b)
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db), edge = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
        run.push(edge)
        if (db >= 0) { runs.push(run); run = [] }
      }
    }
    if (da >= 0) run.push(a)
  }
  if (run.length > 1) runs.push(run)
  return runs
}
const each = (list, poly, line) => list.map((d) => (d.poly ? { ...d, poly: d.poly.map(poly).filter((p) => p.length > 2) } : { ...d, lines: d.lines.flatMap(line) })).filter((d) => (d.poly ?? d.lines).length)
const moved = (piece, f) => ({ ...piece, front: each(piece.front, (p) => p.map(f), (l) => [l.map(f)]), back: each(piece.back, (p) => p.map(f), (l) => [l.map(f)]) })
const cut = (piece, far) => ({ ...piece, front: each(piece.front, (p) => cutPoly(p, far), (l) => cutLine(l, far)), back: each(piece.back, (p) => cutPoly(p, far), (l) => cutLine(l, far)) })
const other = { front: 'back', back: 'front' }

// Cloth drawn over a line: up to the line it lies flat, then it rolls round a
// small bend and lies on top, the other side up.
const roll = (pieces, [nx, ny], at, r) => {
  const far = ([x, y]) => x * nx + y * ny - at
  const round = (p) => {
    const s = far(p)
    if (s <= 0) return p
    const a = s / r
    const to = a < TAU ? r * Math.sin(a) : -(s - TAU * r)
    const h = a < TAU ? r * (1 - Math.cos(a)) : 2 * r
    return [p[0] + nx * (to - s), p[1] + ny * (to - s), p[2] + h]
  }
  const half = (TAU / 2) * r
  const low = pieces.map((p) => moved(cut(p, (q) => half - far(q)), round))
  const high = pieces.filter((p) => p.back.concat(p.front).some((d) => (d.poly ?? d.lines).flat().some((q) => far(q) > half)))
    .map((p) => ({ ...moved(cut(p, (q) => far(q) - half), round), up: other[p.up], lift: (p.lift ?? 0) + 1 + r * 0.45 })).reverse()
  return [...low, ...high]
}
const raw = () => PARTS.map((part) => {
  const lift3 = (list) => list.map((d) => (d.poly ? { ...d, poly: d.poly.map((p) => p.map(([x, y]) => [x, y, 0])) } : { ...d, lines: d.lines.map((l) => l.map(([x, y]) => [x, y, 0])) }))
  return { front: lift3(part.front), back: lift3(part.back), up: 'back', lift: 0, name: part.name }
})
const SHIRT = raw()
const WIDE = 60, HALF = 148
const soft = (t) => t * t * (3 - 2 * t)

// How far each fold is, 0 to 1: right side, left side, tail, turning over.
const fold = ({ right = 0, left = 0, tail = 0, turn = 0 }, thick = 0) => {
  let pieces = SHIRT
  for (const [part, sign] of [[right, 1], [left, -1]]) {
    if (part <= 0) continue
    const lean = 0.42 * (1 - soft(part)), r = lerp(13, 0.9, soft(clamp(part * 1.4 - 0.4)))
    pieces = roll(pieces, [sign * Math.cos(lean), Math.sin(lean)], lerp(262, WIDE, 1 - (1 - part) ** 1.6) - (part < 1 ? 0 : 0), r)
  }
  if (tail > 0) pieces = roll(pieces, [0, 1], lerp(296, HALF, tail), lerp(15, 1.6, soft(clamp(tail * 1.4 - 0.4)))).map((p) => (p.name === 'sleeve' ? { ...p, lift: 0 } : p))
  if (turn > 0) {
    const a = TAU * turn, c = Math.cos(a), s = Math.sin(a)
    const spin = ([x, y, z]) => [x * c + z * s, y, Math.abs(x * s) * 0 - x * s + 62 * Math.sin(a) + z * c]
    pieces = pieces.map((p) => moved(p, spin))
    if (turn >= 0.5) pieces = pieces.map((p) => ({ ...p, up: other[p.up], lift: 0 })).reverse()
  }
  return thick ? pieces.map((p) => moved(p, ([x, y, z]) => [x, y, z + thick])) : pieces
}

// The camera: tilt 0 looks straight down, 1.57 straight from the front.
const camera = ({ tilt = 0, scale = 2, x = 0, y = 0, cx = 0, cy = 146, cz = 0, far = 900, line = 1 }) => {
  const c = Math.cos(tilt), s = Math.sin(tilt)
  const look = ([px, py, pz = 0]) => {
    const dy = py - cy, dz = pz - cz, f = (far / (far - (dz * c + dy * s))) * scale
    return [x + (px - cx) * f, y + (dy * c - dz * s) * f]
  }
  look.scale = scale
  look.line = line
  return look
}
const num = (v) => Math.round(v * 10) / 10
const pathOf = (points, close) => `M${points.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}${close ? 'Z' : ''}`
const tag = (d, look) => `<path d="${d}" ${look}/>`
// Attributes, not style="": the import drops inline styles.
const fillOf = (color, alpha = 1) => `fill="${color}"${alpha < 1 ? ` fill-opacity="${Math.round(alpha * 100) / 100}"` : ''}`
const strokeOf = (color, w, cap = 'round', dash = '') => `fill="none" stroke="${color}" stroke-width="${num(w)}" stroke-linejoin="round" stroke-linecap="${cap}"${dash ? ` stroke-dasharray="${dash}"` : ''}`
const edged = (fill, color, w) => `fill="${fill}" stroke="${color}" stroke-width="${num(w)}" stroke-linejoin="round"`

const drawPieces = (pieces, look, { spot = 0, shade = 0 } = {}) => pieces.map((piece) => {
  const list = piece[piece.up]
  let out = ''
  if (piece.lift > 0) {
    const h = piece.lift, drop = ([x, y, z]) => look([x + h * 0.9, y + h * 1.1, Math.max(0, z - h * 2)])
    for (const d of list) if (d.poly && d.edge) out += tag(d.poly.map((p) => pathOf(p.map(drop), true)).join(''), fillOf('var(--shadow)', 0.16))
  }
  for (const d of list) {
    if (d.stain) { if (spot > 0) out += tag(d.poly.map((p) => pathOf(p.map(look), true)).join(''), fillOf(d.fill, spot * 0.8)); continue }
    if (d.poly) {
      const path = d.poly.map((p) => pathOf(p.map(look), true)).join('')
      out += d.edge ? tag(path, edged(d.fill, INK, 0.75 * look.scale * look.line)) : tag(path, fillOf(d.fill))
    } else out += tag(d.lines.map((l) => pathOf(l.map(look))).join(''), strokeOf(d.color, d.w * look.scale * (d.color === INK ? look.line : 1), d.color === THREAD ? 'butt' : 'round'))
  }
  if (shade > 0) for (const d of list) if (d.poly && d.edge && !d.stain) out += tag(d.poly.map((p) => pathOf(p.map(look), true)).join(''), fillOf('var(--shadow)', shade))
  return out
}).join('')

// Folded things lying on the pile, seen by their front edge.
const CLOTHS = {
  stripe: { base: CLOTH, stripes: [8, 2.5, THREAD] },
  fine: { base: CLOTH, stripes: [4, 1.1, THREAD] },
  white: { base: CLOTH },
  blue: { base: 'var(--thread)' },
  navy: { base: 'var(--deep)' },
  sky: { base: 'var(--wash)' },
  wide: { base: 'var(--wash)', stripes: [22, 11, CLOTH] },
  check: { base: CLOTH, stripes: [11, 3.4, 'var(--wash)'], rows: 1 },
}
const wave = (seed, x) => Math.sin(x * 0.045 + seed * 2.1) * 0.5 + Math.sin(x * 0.11 + seed) * 0.28
const calmEnds = (x, a, b) => clamp(Math.min(x - a, b - x) / 14)
const item = ({ cloth = 'white', z, h, half = WIDE, shift = 0, seed = 0, kind = 'shirt', front = HALF, back = 4, open = false }, look) => {
  const { base, stripes, rows } = CLOTHS[cloth]
  const rimInk = cloth === 'navy' ? 'var(--thread)' : INK
  const x0 = shift - half, x1 = shift + half, r = Math.min(h * 0.5, 7), n = 24
  const at = (x, zz) => look([x, front, zz])
  let out = ''
  // the top, mostly hidden by what lies on it
  const top = dense([[x0 + 2, back], [x1 - 2, back], [x1 - 1, front - 3], [x1 - r, front], [x0 + r, front], [x0 + 1, front - 3]], 20).map(([x, y]) => look([x, y, z + h]))
  if (open) out += tag(pathOf(top, true), edged(base, rimInk, 0.75 * look.scale * look.line))
  const layers = kind === 'towel' ? 2 : kind === 'sheet' ? 4 : kind === 'jeans' ? 2 : 1
  for (let k = 0; k < layers; k++) {
    const lh = h / layers, lz = z + k * lh, lr = Math.min(lh * 0.5, 7), inset = kind === 'sheet' ? Math.abs(wave(seed + k, 9)) * 2 : 0
    const a = x0 + inset, b = x1 - inset
    const upper = Array.from({ length: n + 1 }, (_, i) => { const x = lerp(a + lr, b - lr, i / n); return [x, lz + lh + wave(seed + k * 3, x) * calmEnds(x, a + lr, b - lr) * Math.min(1, lh * 0.08)] })
    const lower = Array.from({ length: n + 1 }, (_, i) => { const x = lerp(b - lr, a + lr, i / n); return [x, lz + wave(seed + k * 3 - 3, x) * calmEnds(x, a + lr, b - lr) * Math.min(1, lh * 0.08) * (k ? 1 : 0)] })
    const cap = (cx, dir) => Array.from({ length: 19 }, (_, i) => { const t = (i / 18) * TAU; return [cx + dir * lr * Math.sin(t), lz + lh / 2 + (dir > 0 ? 1 : -1) * (lh / 2) * Math.cos(t)] })
    const rim = [...upper, ...cap(b - lr, 1), ...lower, ...cap(a + lr, -1)]
    const line = pathOf(rim.map(([x, zz]) => at(x, zz)), true)
    out += tag(line, fillOf(base))
    if (stripes) {
      const [gap, w, color] = stripes, runs = []
      for (let x = Math.ceil((a + 1) / gap) * gap; x < b - 1; x += gap) {
        const edge = Math.min(x - a, b - x), dip = edge < lr ? lh / 2 - (lh / 2) * Math.sqrt(1 - (1 - edge / lr) ** 2) : 0
        runs.push(pathOf([at(x, lz + lh - dip - 0.3), at(x, lz + dip + 0.3)]))
      }
      out += tag(runs.join(''), strokeOf(color, w * look.scale, 'butt'))
      if (rows) out += tag([0.36, 0.74].map((t) => pathOf([at(a + 1.5, lz + lh * t), at(b - 1.5, lz + lh * t)])).join(''), strokeOf(color, w * look.scale, 'butt'))
    }
    // the cloth turns away from the light towards the bottom
    const under = [...rim.slice(0, n + 1).map(([x]) => [x, lz + lh * 0.36 + wave(seed + 5, x) * lh * 0.03]), ...rim.slice(n + 11)].filter(([, zz]) => zz <= lz + lh * 0.45)
    out += tag(pathOf(under.map(([x, zz]) => at(x, zz)), true), fillOf('var(--shadow)', cloth === 'navy' ? 0.42 : 0.15))
    if (kind === 'towel') out += tag(pathOf([at(a + 3, lz + lh * 0.62), at(b - 3, lz + lh * 0.62)]) + pathOf([at(a + 3, lz + lh * 0.7), at(b - 3, lz + lh * 0.7)]), strokeOf(cloth === 'white' ? THREAD : CLOTH, 0.9 * look.scale))
    if (kind === 'jeans') out += tag(pathOf([at(a + 5, lz + lh * 0.72), at(b - 5, lz + lh * 0.72)]), strokeOf('var(--wash)', 0.7 * look.scale, 'round', `${num(2.4 * look.scale)} ${num(2 * look.scale)}`))
    out += tag(line, strokeOf(rimInk, 0.75 * look.scale * look.line))
  }
  return out
}
// The shirt as it lies on the pile: folded, front up, with its own edge.
const folded = (look, z, h) => item({ cloth: 'stripe', z, h, seed: 3 }, look) + drawPieces(fold({ right: 1, left: 1, tail: 1, turn: 1 }).filter((p) => p.name === 'body').slice(-1).map((p) => cut(p, ([, y]) => HALF - 0.5 - y)).map((p) => moved(p, ([x, y]) => [x * 0.985, y, z + h])), look)

// The red sock, hanging out of the pile.
const sock = (look, { x, z, front = HALF, size = 1, flip = 1 }) => {
  const at = ([px, py]) => look([x + px * size * flip, front + 3, z - py * size])
  const leg = [[-11, -3], [-11, 26], ...bend([-11, 26], [-11, 38], [-1, 42], 14), ...bend([-1, 42], [16, 50], [27, 48], 14), ...bend([27, 48], [37, 44], [33, 34], 14), ...bend([33, 34], [28, 28], [18, 27], 12), ...bend([18, 27], [11, 26], [11, 18], 12), [11, -3]]
  const toe = [...bend([17.2, 48], [20, 37], [30.2, 31.3], 12), ...bend([30.2, 31.3], [31.75, 32.5], [33, 34], 4), ...bend([33, 34], [37, 44], [27, 48], 14), ...bend([27, 48], [22.6, 48.8], [17.2, 48], 8)]
  const heel = [...bend([-11, 26], [-11, 38], [-1, 42], 14), ...bend([-1, 42], [3, 32], [-11, 26], 12)]
  return tag(pathOf(leg.map(at), true), fillOf('var(--brand)')) + tag(pathOf(toe.map(at), true) + pathOf(heel.map(at), true), fillOf('var(--shadow)', 0.28)) + tag(pathOf(leg.map(at), true), strokeOf(INK, 0.75 * look.scale * look.line))
}
// The pile, top to bottom. Heights are how thick each thing lies.
const PILE = [
  { cloth: 'navy', kind: 'jeans', h: 24, shift: 1, half: 61 },
  { cloth: 'white', kind: 'towel', h: 27, shift: -2, half: 63 },
  { cloth: 'sky', h: 14, shift: 2, half: 60 },
  { cloth: 'check', h: 15, shift: -1, half: 61 },
  { cloth: 'blue', h: 14, shift: 1.5, half: 60 },
  { cloth: 'wide', kind: 'sheet', h: 26, shift: -1, half: 64 },
  { cloth: 'fine', h: 14, shift: 1, half: 61 },
  { cloth: 'navy', h: 14, shift: -1, half: 60 },
]
let floor = 0
for (const [i, thing] of PILE.entries()) { floor -= thing.h; thing.z = floor; thing.seed = i + 1 }
const SHIRT_H = 15
// Everything below the top shirt, bottom first. The sock hangs out below the jeans.
const pile = (look, { wrap = (s) => s, sock: withSock = true, list = PILE, open = false } = {}) => {
  const parts = []
  for (let i = list.length - 1; i >= 0; i--) {
    const thing = list[i]
    parts.push(item({ ...thing, open: open && i === 0 }, look))
    if (withSock && i === 1) parts.push(sock(look, { x: 12, z: thing.z + thing.h + 1, size: 0.92 }))
  }
  return parts.map(wrap).join('')
}


const $ = (selector, from = document) => from.querySelector(selector)
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)]
const calm = matchMedia('(prefers-reduced-motion: reduce)')
gsap.registerPlugin(ScrollTrigger)

// The phone menu: the button opens the links over the whole screen.
const head = $('.top')
const burger = $('.burger')
if (head && burger) {
  const setMenu = (open) => {
    head.toggleAttribute('data-open', open)
    burger.setAttribute('aria-expanded', String(open))
    document.documentElement.style.overflow = open ? 'hidden' : ''
    for (const rest of $$('main, footer')) rest.inert = open
  }
  burger.addEventListener('click', () => setMenu(!head.hasAttribute('data-open')))
  head.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false) })
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !head.hasAttribute('data-open')) return
    setMenu(false)
    burger.focus()
  })
  matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false))
}
for (const link of $$('.links a:not([href^="#"])')) {
  if (new URL(link.href).pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) link.setAttribute('aria-current', 'page')
}

// Opening hours, read from the table: "7 am to 8 pm" or "07:00-20:00".
// Anything else, such as "Closed", is a closed day. Put data-tz="Europe/Paris"
// on the table if visitors may be in another time zone.
const clock = (text) => [...text.matchAll(/(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)?/gi)].map(([, h, m = 0, half]) => {
  const hour = half ? (Number(h) % 12) + (/pm/i.test(half) ? 12 : 0) : Number(h)
  return hour * 60 + Number(m)
})
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const nowIn = (timeZone) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((part) => [part.type, part.value]))
  return { day: DAYS.indexOf(parts.weekday), minutes: Number(parts.hour) * 60 + Number(parts.minute) }
}
for (const table of $$('[data-hours]')) {
  const now = nowIn(table.dataset.tz || undefined)
  const row = $(`[data-day="${now.day}"]`, table)
  if (!row) continue
  row.classList.add('today')
  const status = $('[data-status]', table.parentElement)
  if (!status) continue
  const text = $('td', row).textContent
  const [from, to] = clock(text), [opens, shuts] = text.split(/\s*(?:to|-|–)\s*/)
  if (to === undefined) status.textContent = 'Closed today'
  else if (now.minutes < from) status.textContent = `Opens today at ${opens}`
  else if (now.minutes < to) status.textContent = `Open now, until ${shuts}`
  else status.textContent = 'Closed for today'
  status.hidden = false
}

// The next pickup, read from the week: which bar is next, and when it is back.
for (const list of $$('[data-slots]')) {
  const now = nowIn(list.dataset.tz || undefined)
  let best
  for (const slot of $$('[data-day]', list)) {
    const hours = clock($('.slot-out span', slot).textContent.replace(/^(\d+)( to .*?(am|pm))/, '$1 $3$2'))
    let wait = (Number(slot.dataset.day) - now.day + 7) % 7
    if (wait === 0 && now.minutes >= hours[0]) wait = 7
    if (!best || wait < best.wait) best = { slot, wait }
  }
  if (!best) continue
  best.slot.classList.add('today')
  const say = (part) => { const [day, time] = $(part, best.slot).children; return [day.textContent, time.textContent.replaceAll(' ', '\u00a0')] }
  const [day, time] = say('.slot-out'), [back, until] = say('.slot-back')
  const line = $('[data-next]', list.parentElement)
  if (line) line.textContent = `Next pickup: ${best.wait === 0 ? 'today' : best.wait === 1 ? 'tomorrow' : day}, ${time}. Back on ${back}, ${until}.`
}

// Money keeps the way it is written in the list: "$4.50", "Rp45.000", "30 €".
const money = (text) => {
  const found = text.match(/\d[\d.,]*/)
  if (!found) return null
  const cents = /[.,]\d{2}$/.test(found[0])
  const value = Number(cents ? found[0].slice(0, -3).replace(/\D/g, '') + '.' + found[0].slice(-2) : found[0].replace(/\D/g, ''))
  const point = cents ? found[0].at(-3) : ''
  const [before, after] = text.trim().split(found[0])
  const group = point === ',' ? '.' : !cents && /\.\d{3}/.test(found[0]) ? '.' : ','
  return { value, write: (n) => {
    const [whole, rest] = (cents ? n.toFixed(2) : String(Math.round(n))).split('.')
    return before + whole.replace(/\B(?=(\d{3})+$)/g, group) + (rest ? point + rest : '') + after
  } }
}
const kilos = (text) => Number((text.match(/\d+(?:[.,]\d+)?/) ?? ['0'])[0].replace(',', '.'))

// The calculator. Weights, prices and fees are read from the page, so editing
// the text or the price list is enough.
const counts = $('[data-counts]')
const pileBox = $('[data-pile]')
if (counts && pileBox) {
  const LOOKS = {
    shirts: { h: 12, cloths: ['stripe', 'sky', 'white', 'check', 'wide', 'fine'] },
    jeans: { h: 22, kind: 'jeans', cloths: ['navy'] },
    towels: { h: 25, kind: 'towel', cloths: ['white', 'sky'] },
    sheets: { h: 30, kind: 'sheet', cloths: ['wide', 'white'] },
  }
  const things = []
  let made = 0
  const add = (piece, at = things.length) => {
    const { h, kind, cloths } = LOOKS[piece], n = things.filter((t) => t.piece === piece).length
    const thing = { piece, h, kind, cloth: cloths[n % cloths.length], seed: ++made, shift: [0, -2, 1.5, -1, 2.5, -1.5, 1][made % 7], half: 58 + ((made * 5) % 6), drop: 0 }
    things.splice(at, 0, thing)
    return thing
  }
  const view = { scale: 3 }
  const W = 440, H = 680
  pileBox.innerHTML = `<svg viewBox="0 0 ${W} ${H}"></svg>`
  const picture = pileBox.firstChild
  const tall = () => things.reduce((sum, t) => sum + t.h, 0)
  const fit = () => Math.min(3.3, (H - 40) / (tall() * 0.98 + 46))
  const draw = () => {
    const look = camera({ tilt: 1.32, scale: view.scale, x: W / 2, y: H - 14, cy: HALF, cz: 0, far: 2600, line: 0.8 })
    let z = 0, out = ''
    things.forEach((thing, i) => {
      const last = i === things.length - 1
      out += last && thing.piece === 'shirts' ? folded(look, z + thing.drop, thing.h) : item({ ...thing, z: z + thing.drop, open: last || things[i + 1].drop - thing.drop > 2 }, look)
      z += thing.h
    })
    picture.innerHTML = out
  }
  const settle = () => {
    if (calm.matches) { view.scale = fit(); draw(); return }
    gsap.to(view, { scale: fit(), duration: 0.5, ease: 'power3.out', overwrite: true, onUpdate: draw })
  }
  const boxes = $$('[data-piece]', counts).map((box) => ({ box, piece: box.dataset.piece, each: kilos($('.count-kg', box).textContent), out: $('.count-num', box), n: Number($('.count-num', box).textContent) || 0 })).filter(({ piece }) => LOOKS[piece])
  const order = ['sheets', 'towels', 'jeans', 'shirts']
  for (const piece of order) for (let i = 0; i < (boxes.find((b) => b.piece === piece)?.n ?? 0); i++) add(piece)

  const rates = $$('.rate').map((el) => ({ el, price: money($('.rate-fig', el).textContent), name: $('.rate-name', el).textContent, ready: $('.rate-ready', el).textContent })).filter((r) => r.price)
  let rate = rates[0]
  const min = kilos($('[data-min]')?.textContent ?? '0'), free = kilos($('[data-free]')?.textContent ?? '0'), fee = money($('[data-fee]')?.textContent ?? '')
  const book = $('[data-book]'), bookTo = book?.getAttribute('href')
  const sum = () => {
    const kg = Math.round(boxes.reduce((all, b) => all + b.n * b.each, 0) * 10) / 10
    const paid = kg ? Math.max(kg, min) : 0
    const trip = kg && fee && kg < free ? fee.value : 0
    $('[data-kg]').textContent = `${kg} kg`
    $('[data-total]').textContent = rate.price.write(paid * rate.price.value + trip)
    $('[data-how]').textContent = !kg ? 'The basket is empty.' : `${rate.name}${kg < min ? `, charged as ${min} kg` : ''}. ${trip ? `Includes ${fee.write(trip)} for pickup and delivery` : 'Pickup and delivery are free'}.`
    if (book) book.setAttribute('href', kg ? `${bookTo}?kg=${kg}` : bookTo)
    for (const b of boxes) { b.out.textContent = b.n; $('[data-less]', b.box).disabled = b.n === 0; $('[data-more]', b.box).disabled = b.n >= 15 }
  }
  if (rates.length) {
    $('.rates').setAttribute('role', 'radiogroup')
    $('.rates').setAttribute('aria-label', 'Service')
    const pick = (chosen, focus) => {
      rate = chosen
      for (const r of rates) { r.el.classList.toggle('rate-on', r === chosen); r.el.setAttribute('aria-checked', String(r === chosen)); r.el.tabIndex = r === chosen ? 0 : -1 }
      if (focus) chosen.el.focus()
      sum()
    }
    rates.forEach((r, i) => {
      r.el.setAttribute('role', 'radio')
      r.el.addEventListener('click', () => pick(r))
      r.el.addEventListener('keydown', (event) => {
        const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key]
        if (by) { event.preventDefault(); pick(rates[(i + by + rates.length) % rates.length], true) }
        else if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); pick(r) }
      })
    })
    for (const b of boxes) {
      $('[data-more]', b.box).addEventListener('click', () => {
        b.n++
        const thing = add(b.piece)
        if (!calm.matches) { thing.drop = 90; gsap.to(thing, { drop: 0, duration: 0.45, ease: 'power3.in', onUpdate: draw }) }
        settle(); sum()
      })
      $('[data-less]', b.box).addEventListener('click', () => {
        if (!b.n) return
        b.n--
        const at = things.findLastIndex((t) => t.piece === b.piece)
        things.splice(at, 1)
        settle(); sum()
      })
    }
    pick(rates[0])
    $('[data-sum]').hidden = false
    view.scale = fit()
    draw()
    // The first time it is seen, the basket is stacked piece by piece.
    if (!calm.matches && pileBox.getBoundingClientRect().top > innerHeight * 0.9) {
      const waiting = things.map((t) => t)
      ScrollTrigger.create({ trigger: pileBox, start: 'top 75%', once: true, onEnter: () => {
        waiting.forEach((t, i) => gsap.fromTo(t, { drop: 60 + i * 34 }, { drop: 0, duration: 0.5 + i * 0.06, ease: 'power2.in', onUpdate: i === waiting.length - 1 ? draw : undefined }))
      } })
    }
  }
}
// The kilos from the calculator arrive in the booking form.
const guess = new URLSearchParams(location.search).get('kg')
const kgField = $('[data-kg-field]') ?? $('#p-kg')
if (guess && kgField && Number(guess) > 0) kgField.value = String(Number(guess))

// The shirt that folds. Position p runs from 0 (collected) to 5 (back home):
// each step's text brings one fold, finished by the time the text is centred.
const stage = $('[data-stage]')
const steps = $$('.step')
if (stage && steps.length === 6) {
  const svg = $('svg', stage)
  const ease = (from, to) => (p) => soft(clamp((p - from) / (to - from)))
  const wash = ease(0.12, 0.42), right = ease(0.4, 0.95), left = ease(1.4, 1.95), tail = ease(2.4, 2.95), turn = ease(3.35, 3.95), down = ease(4.25, 4.9)
  const wide = matchMedia('(min-width: 861px)')
  let drawn = -1
  const show = (p) => {
    if (Math.abs(p - drawn) < 0.001) return
    drawn = p
    const d = down(p)
    const zoom = lerp(lerp(2.38, 2.7, left(p)), 3.9, tail(p))
    const look = camera({ tilt: lerp(0.1, 1.3, d), scale: lerp(zoom, wide.matches ? 4.5 : 4.05, d), x: 500, y: lerp(lerp(440, 455, tail(p)), wide.matches ? 330 : 290, d), cy: lerp(lerp(140, 72, tail(p)), 146, d), cz: lerp(0, 15, d), far: 1100, line: lerp(1, 0.7, d) })
    let out = ''
    if (d > 0) {
      // the pile comes up from below, then the shirt lies on it
      const rise = 1 - clamp(d * 1.15)
      const from = ([x, y, z]) => { const [a, b] = look([x, y, z - rise * 40]); return [a, b + rise * 620] }
      from.scale = look.scale
      from.line = look.line
      out += pile(from, { sock: false, open: p < 4.7 })
    }
    if (p >= 4.9) out += folded(look, 0, SHIRT_H)
    else {
      if (d > 0) out += item({ cloth: 'stripe', z: 0, h: SHIRT_H, seed: 3 }, look)
      const a = turn(p)
      const cloth = fold({ right: right(p), left: left(p), tail: tail(p), turn: a }, SHIRT_H * d)
      out += drawPieces(d > 0 ? cloth.filter((x) => x.name === 'body').slice(-1) : cloth, look, { spot: 1 - wash(p), shade: 0.3 * Math.sin(TAU * a) })
    }
    svg.innerHTML = out
  }
  svg.setAttribute('aria-label', 'A striped shirt being folded in five steps')
  const state = { p: 0 }
  let marks = []
  let stuck = null
  const target = () => {
    // On a phone a step's text sticks under the shirt, and its fold plays
    // while that text is there.
    if (stuck) {
      for (let i = steps.length - 1; i > 0; i--) {
        const from = stuck.at[i] - stuck.gap * 0.12
        if (scrollY >= from) return i - 1 + clamp((scrollY - from) / (stuck.gap * 0.67))
      }
      return 0
    }
    const line = wide.matches ? 0.5 : 0.78
    const y = scrollY + innerHeight * line
    if (!marks.length || y <= marks[0]) return 0
    for (let i = 1; i < marks.length; i++) if (y < marks[i]) return i - 1 + (y - marks[i - 1]) / (marks[i] - marks[i - 1])
    return marks.length - 1
  }
  const mark = () => {
    stuck = null
    const css = getComputedStyle(steps[0])
    if (css.position === 'sticky') {
      const list = steps[0].parentElement
      let y = list.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(list).paddingTop) - parseFloat(css.top)
      const at = steps.map((step) => {
        y += parseFloat(getComputedStyle(step).marginTop)
        const here = y
        y += step.offsetHeight
        return here
      })
      stuck = { at, gap: at[2] - at[1] }
      return
    }
    marks = steps.map((step) => { const box = $('.step-say', step).getBoundingClientRect(); return box.top + scrollY + box.height / 2 })
  }
  const follow = () => {
    const p = target()
    if (calm.matches) show(Math.round(p))
    else gsap.to(state, { p, duration: 0.35, ease: 'power2.out', overwrite: true, onUpdate: () => show(state.p) })
  }
  mark()
  state.p = target()
  show(calm.matches ? Math.round(state.p) : state.p)
  ScrollTrigger.create({ trigger: '.day', start: 'top bottom', end: 'bottom top', onUpdate: follow, onRefresh: () => { mark(); follow() } })
}

// Inquiry forms. The site saves them by itself; the second button opens
// WhatsApp instead, with the same answers written out.
for (const form of $$('form[data-title]')) {
  const date = $('input[type="date"]', form)
  if (date) date.min = new Date().toLocaleDateString('en-CA')
  $('[data-by-wa]', form)?.addEventListener('click', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    const said = [form.dataset.title]
    for (const field of $$('.field input, .field select, .field textarea', form)) {
      const answer = (field.selectedOptions?.[0]?.textContent ?? field.value).trim()
      if (answer) said.push(`${field.labels[0].textContent.replace(/ \(.*\)$/, '')}: ${answer}`)
    }
    const link = event.currentTarget
    window.open(`${link.href.split('?')[0]}?text=${encodeURIComponent(said.join('\n'))}`, link.target || '_self')
  })
  // Instatic drops "data-instatic-" names from imported text, so the two
  // messages get theirs here.
  $('.form-ok', form)?.setAttribute('data-instatic-form-message', 'success')
  const problem = $('.form-bad', form)
  if (!problem) continue
  problem.setAttribute('data-instatic-form-message', 'error')
  const words = problem.textContent
  new MutationObserver(() => { if (problem.textContent !== words) problem.textContent = words }).observe(problem, { childList: true })
}

// Business details for search engines, read from the page.
const say = (selector) => $(selector)?.textContent.trim() || undefined
const shop = {
  '@context': 'https://schema.org', '@type': 'DryCleaningOrLaundry', name: say('.foot-name'),
  description: $('meta[name="description"]')?.content || undefined, url: location.origin,
  address: say('[data-address]'), telephone: say('[data-phone]'),
}
const share = $('meta[property="og:image"]')
if (share) shop.image = new URL(share.content, location.href).href
const two = (n) => String(n).padStart(2, '0')
const hours = $$('[data-hours] [data-day]').flatMap((row) => {
  const [from, to] = clock($('td', row).textContent)
  const time = (m) => `${two(Math.floor(m / 60))}:${two(m % 60)}`
  return to === undefined ? [] : [`${DAYS[row.dataset.day].slice(0, 2)} ${time(from)}-${time(to)}`]
})
if (hours.length) shop.openingHours = hours
const details = document.createElement('script')
details.type = 'application/ld+json'
details.textContent = JSON.stringify(shop)
document.head.append(details)

// Motion while scrolling. Whole elements only, nothing is hidden in the CSS,
// and what is already on screen is left alone.
const landed = (el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((move) => move.finished))
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', (motion) => {
  const all = (selector) => gsap.utils.toArray(selector)
  const below = (selector) => all(selector).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9)

  // Headings unfold downwards from their top edge.
  for (const title of below('section h2:not(.sort-name)')) {
    gsap.fromTo(title, { clipPath: 'inset(0% 0% 100% 0%)', y: -22 }, {
      clipPath: 'inset(-10% -5% -20% -5%)', y: 0, duration: 0.85, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: title, start: 'top 86%', once: true },
    })
  }
  // List rows are laid down one after another.
  const rows = below('.price, .facts > div, .wrongs > div, .ready-list li, .prose p, .hours tr, .count').filter((el) => !el.closest('.page-top'))
  gsap.set(rows, { opacity: 0, y: 30 })
  ScrollTrigger.batch(rows, {
    start: 'top 93%', once: true,
    onEnter: (group) => gsap.to(group, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', stagger: 0.06, clearProps: 'opacity,transform' }),
  })
  // Pickup bars unroll from the day out to the day back.
  for (const list of all('.slots')) {
    if (list.getBoundingClientRect().top < innerHeight * 0.9) continue
    gsap.fromTo(list.children, { clipPath: 'inset(0% 70% 0% 0% round 34px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 34px)', duration: 0.9, ease: 'expo.out', stagger: 0.09, clearProps: 'clipPath',
      scrollTrigger: { trigger: list, start: 'top 82%', once: true },
    })
  }
  // What we refuse is struck through.
  for (const word of below('.not-word')) {
    gsap.fromTo(word, { '--strike': 0 }, { '--strike': 1, duration: 0.7, ease: 'power3.inOut', scrollTrigger: { trigger: word, start: 'top 78%', once: true } })
  }
  // The sock hangs from the edge and swings.
  for (const hung of all('.wrong-pic, .lost-pic')) {
    gsap.fromTo(hung, { rotation: hung.matches('.lost-pic') ? 0 : 9 }, { rotation: -7, transformOrigin: '30% 0%', ease: 'none', scrollTrigger: { trigger: hung.closest('section'), start: hung.matches('.lost-pic') ? 0 : 'top bottom', end: 'bottom top', scrub: 0.7 } })
  }
  // The pile airs a little as the opening scrolls away.
  const heroPile = $('.hero-pile')
  if (heroPile) landed(heroPile).then(() => calm.matches || motion.add(() => {
    const parts = $$('[data-thing]', heroPile)
    parts.forEach((part, i) => gsap.fromTo(part, { y: 0 }, { y: -(i + 1) * 16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top 72px', end: 'bottom top', scrub: 0.4 } }))
  }))
  // The three sorted piles come up to their height.
  for (const pic of below('.sort-pic')) gsap.fromTo(pic, { clipPath: 'inset(55% 0% 0% 0%)', y: 40 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1, ease: 'expo.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: pic, start: 'top 88%', once: true } })

  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause()
  const watcher = new ResizeObserver(() => measure.restart(true))
  watcher.observe(document.body)
  return () => watcher.disconnect()
})
