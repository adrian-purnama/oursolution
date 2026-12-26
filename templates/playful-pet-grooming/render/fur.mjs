// Drawing tools: shaggy outlines, single locks of hair, foam. Seeded, so the
// same numbers always give the same drawing.
export const C = { ink: '#14234f', coat: '#2c4785', coatLo: '#223a72', white: '#ffffff', shade: '#cfe7f7', shade2: '#a9d3ec', sky: '#62c7f3', red: '#d93016', redLo: '#ad2510', yellow: '#ffd044', yellowLo: '#f0b21f', mud: '#8a5a34', mudLo: '#6b4224', tongue: '#ff8a7a' }
export const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const f = (n) => Math.round(n * 10) / 10
// A smooth closed line through points, as many small points.
export const smooth = (pts, per = 24) => {
  const out = [], n = pts.length
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => pts[(i + k + n) % n])
    for (let j = 0; j < per; j++) {
      const t = j / per, q = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
      out.push([q(0), q(1)])
    }
  }
  return out
}
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
// Shaggy outline: hair locks around a smooth form. flow(x,y) gives the way the
// hair falls; `out` how much it stands off the body; step/len in px.
export const fur = (pts, { step = 60, len = 46, flow = () => [0, 1], out = 0.6, seed = 1, fill = C.white, jitter = 0.45, extra = '' } = {}) => {
  const r = rng(seed), line = smooth(pts)
  let area = 0
  line.forEach((p, i) => { const q = line[(i + 1) % line.length]; area += p[0] * q[1] - q[0] * p[1] })
  const sign = area > 0 ? 1 : -1
  const total = line.reduce((s, p, i) => s + d2(p, line[(i + 1) % line.length]), 0)
  const stops = []
  let s = 0
  while (s < total - step * 0.6) { stops.push(s); s += step * (1 - jitter / 2 + r() * jitter) }
  const at = (dist) => { let left = dist; for (let i = 0; ; i++) { const a = line[i % line.length], b = line[(i + 1) % line.length], l = d2(a, b); if (left <= l) { const t = left / (l || 1); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n: [(sign * (b[1] - a[1])) / (l || 1), (-sign * (b[0] - a[0])) / (l || 1)] } } left -= l } }
  const V = stops.map(at)
  let d = `M${f(V[0].p[0])} ${f(V[0].p[1])}`
  V.forEach((a, i) => {
    const b = V[(i + 1) % V.length], w = d2(a.p, b.p)
    const m = [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2]
    const n = [a.n[0] + b.n[0], a.n[1] + b.n[1]], nl = Math.hypot(...n) || 1
    const fl = flow(m[0], m[1]), dir = [(n[0] / nl) * out + fl[0], (n[1] / nl) * out + fl[1]], dl = Math.hypot(...dir) || 1
    const L = Math.min(len, w * 1.3) * (0.7 + r() * 0.6), u = [dir[0] / dl, dir[1] / dl]
    const tip = [m[0] + u[0] * L, m[1] + u[1] * L]
    const k = [(n[0] / nl) * L * 0.62, (n[1] / nl) * L * 0.62]
    // The full side of a lock is the side the hair falls away from.
    const along = (tip[0] - m[0]) * (b.p[0] - a.p[0]) + (tip[1] - m[1]) * (b.p[1] - a.p[1]) >= 0
    const [p, q] = along ? [a.p, b.p] : [b.p, a.p]
    const back = [(p[0] + tip[0]) / 2 + k[0] * 0.75, (p[1] + tip[1]) / 2 + k[1] * 0.75]
    const front = [(q[0] + tip[0]) / 2 + k[0] * 0.05 + (m[0] - q[0]) * 0.12, (q[1] + tip[1]) / 2 + k[1] * 0.05 + (m[1] - q[1]) * 0.12]
    const [one, two] = along ? [back, front] : [front, back]
    d += `Q${one.map(f).join(' ')} ${tip.map(f).join(' ')}Q${two.map(f).join(' ')} ${b.p.map(f).join(' ')}`
  })
  return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="7" stroke-linejoin="round" ${extra}/>`
}
// One lock of hair from root to tip. bend > 0 curls it to its left.
export const lock = (x, y, X, Y, w, bend = 0, fill = C.white, tip = 6) => {
  const L = Math.hypot(X - x, Y - y) || 1, u = [(X - x) / L, (Y - y) / L], v = [-u[1], u[0]]
  const P = (t, s) => `${f(x + u[0] * L * t + v[0] * (s + bend * Math.sin(Math.PI * t)))} ${f(y + u[1] * L * t + v[1] * (s + bend * Math.sin(Math.PI * t)))}`
  return `<path d="M${P(0, -w / 2)}C${P(0.35, -w * 0.66)} ${P(0.75, -w * 0.4)} ${P(1, 0)}C${P(0.8, w * 0.42)} ${P(0.35, w * 0.62)} ${P(0, w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${P(0, -w / 2)}Z" fill="${fill}" stroke="${fill}" stroke-width="${tip}" stroke-linejoin="round"/>`
}
export const blob = (pts, fill, extra = '') => `<path d="M${smooth(pts, 14).map((p) => p.map(f).join(' ')).join('L')}Z" fill="${fill}" ${extra}/>`
export const line = (d, w = 10, c = C.ink, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
export const dot = (x, y, r, c = C.ink, ry = r, rot = 0) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(ry)}" fill="${c}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`
// Foam: white balls, each with its own shaded foot, a few rings and holes.
export const foam = (balls, { shade = C.shade, seed = 3, rings = true } = {}) => {
  const r = rng(seed)
  let a = '', b = '', c = ''
  for (const [x, y, R] of balls) {
    a += dot(x, y + R * 0.1, R * 1.02, shade)
    b += dot(x - R * 0.05, y - R * 0.05, R * 0.93, C.white)
    if (rings && R > 26) { const q = r() * 6.28; c += `<path d="M${f(x + R * 0.55 * Math.cos(0.3))} ${f(y + R * 0.55 * Math.sin(0.3))}A${f(R * 0.55)} ${f(R * 0.55)} 0 0 1 ${f(x + R * 0.55 * Math.cos(1.5))} ${f(y + R * 0.55 * Math.sin(1.5))}" fill="none" stroke="${shade}" stroke-width="${f(Math.max(5, R * 0.1))}" stroke-linecap="round"/>`; if (R > 40 && r() > 0.4) c += dot(x + Math.cos(q) * R * 0.35, y - R * 0.3, R * 0.09, shade) }
  }
  return a + b + c
}
export const bubble = (x, y, r, c = C.white) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity=".35" stroke="${c}" stroke-width="${f(Math.max(4, r * 0.13))}"/>` + `<path d="M${f(x - r * 0.55)} ${f(y - r * 0.1)}A${f(r * 0.56)} ${f(r * 0.56)} 0 0 1 ${f(x - r * 0.1)} ${f(y - r * 0.55)}" fill="none" stroke="${c}" stroke-width="${f(Math.max(4, r * 0.14))}" stroke-linecap="round"/>`
export const drop = (x, y, r, a = 0, c = C.white) => `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" d="M0 ${-r * 1.9}C${r * 0.5} ${-r} ${r} ${-r * 0.4} ${r} ${r * 0.2}A${r} ${r} 0 0 1 ${-r} ${r * 0.2}C${-r} ${-r * 0.4} ${-r * 0.5} ${-r} 0 ${-r * 1.9}Z" fill="${c}"/>`

// Brushed and blown dry: a round, cloudy outline.
export const puff = (pts, { step = 90, seed = 1, fill = C.white, jitter = 0.5, bulge = 0.62 } = {}) => {
  const r = rng(seed), line = smooth(pts)
  let area = 0; line.forEach((p, i) => { const q = line[(i + 1) % line.length]; area += p[0] * q[1] - q[0] * p[1] })
  const V = [line[0]]; let run = 0, goal = step * (1 - jitter / 2 + r() * jitter)
  for (let i = 1; i < line.length; i++) { run += d2(line[i - 1], line[i]); if (run >= goal && d2(line[i], line[0]) > step * 0.5) { V.push(line[i]); run = 0; goal = step * (1 - jitter / 2 + r() * jitter) } }
  let d = `M${V[0].map(f).join(' ')}`
  V.forEach((a, i) => { const b = V[(i + 1) % V.length], R = f(d2(a, b) * bulge); d += `A${R} ${R} 0 0 ${area > 0 ? 1 : 0} ${b.map(f).join(' ')}` })
  return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="3" stroke-linejoin="round"/>`
}
