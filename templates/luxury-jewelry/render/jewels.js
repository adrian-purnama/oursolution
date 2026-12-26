import { LatheGeometry, Vector2 } from 'three'
// The pieces, as distance functions. A ring stands upright: its axis is z, its top is +y.
import { mesh, rbox, smin, smax, mix, step, clamp, noise } from './lib.js'
export const IN = 8.65 // inner radius: 17.3 mm across, US 7

const oct = (x, z, a, b, c) => { const p = Math.abs(x) - a, q = Math.abs(z) - b; return Math.max(p, q, (p + q + c) * Math.SQRT1_2) }
// rounded octagon, exact enough near its edge
const octr = (x, z, a, b, c, r) => { const p = Math.abs(x) - a + r, q = Math.abs(z) - b + r, s = (p + q + c - r * 0.586) * Math.SQRT1_2; const m = Math.max(p, q, s); return m < 0 ? m - r : smax(smax(p, q, 0.12), s, 0.12) - r }

export const STONE = { a: 4.1, b: 3.0, y: IN + 4.35 }

export function band(x, y, z, { w0 = 3.0, w1 = 2.0, t0 = 1.55, t1 = 1.9, round = 0.86, off = 0 } = {}) {
  const r = Math.hypot(x, y), up = step(-0.35, 0.95, y / (r || 1))
  const w = mix(w0, w1, up) / 2 + off, t = mix(t0, t1, up) / 2 + off
  return rbox(r - IN - t + off, z, t, w, Math.min(t, w) * round)
}
// The collet ring: a band that rises into a cut-corner cup.
export function collet(x, y, z, { off = 0, seat = true, wax = 0 } = {}) {
  let d = band(x, y, z, { off })
  const { a, b, y: g } = STONE
  if (y > IN - 1.5) {
    const lo = IN + 0.75, hi = g + 0.4, h = clamp((y - lo) / (hi - lo)), s = mix(0.6, 1, Math.pow(h, 0.7)), wall = 0.44 + off
    const o = octr(x, z, a * s + wall, b * s + wall, 1.5 * s, 0.35)
    let cup = smax(o * 0.94, Math.abs(y - (lo + hi) / 2) - (hi - lo) / 2 - off * 0.5, 0.22)
    d = smin(d, cup, 0.55)
    if (seat) {
      const inner = octr(x, z, a * s - 0.02, b * s - 0.02, 1.5 * s, 0.25)
      const hole = octr(x, z, a * s - 0.75, b * s - 0.75, 1.3 * s, 0.25)
      d = smax(d, -Math.max(inner * 0.94, g - 0.35 - y), 0.1)
      d = smax(d, -hole, 0.1)
    }
  }
  return wax ? d : smax(d, IN - Math.hypot(x, y), 0.3)
}
const RINGBOX = [[-11.4, -11.4, -4.4], [11.4, 15.2, 4.4]]
export const colletRing = (h = 0.085) => mesh((x, y, z) => collet(x, y, z), RINGBOX, h)
export const colletWax = (h = 0.085) => mesh((x, y, z) => {
  // file marks run across the work, with flats where the file was turned
  const a = Math.atan2(y, x), flat = noise(a * 7, z * 0.5, 2) * 0.05, marks = noise(a * 90 + z * 1.6, z * 0.35 + y * 0.4, 5) * 0.016 + noise(x * 9, y * 9, z * 9) * 0.006
  return collet(x, y, z, { off: 0.1, seat: true, wax: 1 }) + flat + marks
}, RINGBOX, h)
export const colletCast = (h = 0.085) => mesh((x, y, z) => {
  const skin = noise(x * 5, y * 5, z * 5) * 0.012 + noise(x * 13, y * 13, z * 13) * 0.007 + noise(x * 1.1, y * 1.1, z * 1.1) * 0.035
  let d = collet(x, y, z, { off: 0.07, wax: 1 })
  // the sprue: the channel the metal came in through, sawn short
  const a = 197 * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), t = x * dx + y * dy, px = x - dx * t, py = y - dy * t
  const rod = Math.max(Math.hypot(px, py, z) - 1.25 - 0.1 * step(14, 10, t), 9.6 - t, t - 15.2 - 0.1 * noise(x * 3, y * 3, z * 3))
  d = smin(d, rod, 0.7)
  return d + skin
}, [[-16.4, -11.4, -4.4], [11.4, 15.2, 4.4]], h)

// Court band: rounded inside and out. ring size by `inner`.
export const court = (w, t, h = 0.09, inner = IN, extra) => mesh((x, y, z) => {
  const r = Math.hypot(x, y) - inner - t / 2, e = rbox(r, z, t / 2, w / 2, t * 0.46)
  const dome = Math.hypot(r + w * 1.02, z) - (w * 1.02 + t / 2) // the outside is a shallow curve
  const d = smax(e, dome, 0.25)
  return extra ? extra(d, x, y, z) : d
}, [[-inner - t - 0.5, -inner - t - 0.5, -w / 2 - 0.4], [inner + t + 0.5, inner + t + 0.5, w / 2 + 0.4]], h)

// Signet: the band swells into a flat, cut-corner face.
export const signet = (h = 0.09) => mesh((x, y, z) => {
  const r = Math.hypot(x, y), u = clamp(y / (r || 1), -1, 1), up = step(-0.1, 0.98, u)
  const w = mix(2.6, 9.6, Math.pow(up, 1.9)) / 2, t = mix(1.5, 3.4, up * up) / 2
  let d = rbox(r - IN - t, z, t, w, 0.62)
  d = smax(d, y - (IN + 2.75), 0.28)
  d = smax(d, y > 4 ? (Math.abs(x) - 6.9 - (IN + 2.75 - y) * 0.75) * 0.8 : -9, 0.7)
  return smax(d, IN - r, 0.3)
}, [[-12, -12, -5.4], [12, 12.6, 5.4]], h)

// Row ring: seven round stones sunk between two rails.
export const ROW = { n: 7, r: 1.18, gap: 2.55, at: IN + 1.78 }
export const row = (h = 0.075) => mesh((x, y, z) => {
  let d = band(x, y, z, { w0: 2.2, w1: 3.1, t0: 1.5, t1: 2.0, round: 0.7 })
  for (let i = 0; i < ROW.n; i++) {
    const a = (i - (ROW.n - 1) / 2) * ROW.gap / ROW.at, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a)
    if (Y < IN || Math.abs(X) > 3) continue
    d = smax(d, -Math.max(Math.hypot(X, z) - (Y > ROW.at - 0.25 ? ROW.r + 0.02 : 0.75), IN + 0.3 - Y), 0.06)
  }
  return d
}, [[-11.4, -11.4, -2.4], [11.4, 11.4, 2.4]], h)

// A round cup for studs and pendants; y up, stone girdle at y = 0.
export const cup = (r, h = 0.05, bail = 0) => mesh((x, y, z) => {
  const q = Math.hypot(x, z), hi = 0.34, lo = -r * 1.05, s = mix(0.55, 1, Math.pow(clamp((y - lo) / (hi - lo)), 0.6))
  let d = smax((q - r * s - 0.34) * 0.9, Math.abs(y - (hi + lo) / 2) - (hi - lo) / 2, 0.14)
  d = smax(d, -Math.max(q - r - 0.01, -0.3 - y), 0.05); d = smax(d, -(q - Math.min(r - 0.22, r * 0.99 + y * 0.8) - 0.1), 0.05)
  if (bail) { const a = Math.hypot(Math.hypot(z + r + 1.05, x) - 0.72, y + 0.25) - 0.26; d = smin(d, a, 0.18) }
  return d
}, [[-r - 1, -r * 1.3, -r - 2.6], [r + 1, 0.8, r + 1]], h)

// Crescent hoop: thin at the ear, full at the bottom.
export const hoop = (R = 9.5, thin = 0.55, full = 2.1, h = 0.09) => mesh((x, y, z) => {
  const r = Math.hypot(x, y), u = step(-1, 1, -y / (r || 1)), a = mix(thin, full, Math.pow(u, 1.35)), k = R - a * 0.35
  return smax((Math.hypot(r - k, z * 0.94) - a) * 0.97, y > 0 ? 0.5 - Math.abs(x + 1.5) : -9, 0.15)
}, [[-R - 2.6, -R - 2.6, -2.6], [R + 2.6, R + 2.6, 2.6]], h)
export const wire = (pts, r, h = 0.07) => { // a bent wire through points
  const lo = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - r - 0.3), hi = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + r + 0.3)
  return mesh((x, y, z) => {
    let d = 1e9
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [x - a[0], y - a[1], z - a[2]]
      const t = clamp((v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / (v[0] ** 2 + v[1] ** 2 + v[2] ** 2)), e = Math.hypot(w[0] - v[0] * t, w[1] - v[1] * t, w[2] - v[2] * t) - r
      d = Math.min(d, e)
    }
    return d
  }, [lo, hi], h)
}
// One chain link in the xz plane, long along x.
export const link = (len, wide, thick, h) => mesh((x, y, z) => {
  const s = Math.max(Math.abs(x) - (len - wide) / 2, 0), q = Math.hypot(s, z) - (wide - thick) / 2
  return rbox(q, y, thick / 2, thick / 2, thick * 0.42)
}, [[-len / 2 - 0.3, -thick, -wide / 2 - 0.3], [len / 2 + 0.3, thick, wide / 2 + 0.3]], h)

// Open cuff, oval, with a slight swell to each end. Lies in the xz plane.
export const cuff = (h = 0.16) => mesh((x, y, z) => {
  const A = 29, B = 23.5, a = Math.atan2(z / B, x / A), g = Math.abs(a - Math.PI / 2 > Math.PI ? a : a), open = 0.36
  const to = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) // 0 in the middle of the gap
  const c = Math.max(to, open), ang = Math.PI / 2 + Math.sign(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)) || 1) * c
  const px = Math.cos(ang) * A, pz = Math.sin(ang) * B, k = mix(2.35, 1.35, step(open, open + 0.75, to))
  return (Math.hypot(x - px, y, z - pz) - k) * 0.82
}, [[-32, -2.8, -27], [32, 2.8, 27]], h)

// Ring stick with a groove at every size.
// Turned like the real one, so the grooves stay clean.
export const stick = (len = 42) => {
  const pts = [new Vector2(0, -len)], r = (x) => 8.15 + x * 0.026
  for (let x = -len; x <= len + 1e-6; x += 0.02) {
    const k = Math.abs(((x + 200) % 4) - 2), end = Math.max(0, 0.4 - (len - Math.abs(x)))
    if (k < 0.24 || end || Math.abs(x * 5 - Math.round(x * 5)) < 1e-6) pts.push(new Vector2(r(x) - 0.09 * (1 - step(0.05, 0.16, k)) - (0.4 - Math.sqrt(0.16 - end * end)), x))
  }
  pts.push(new Vector2(0, len))
  const g = new LatheGeometry(pts, 720); g.rotateZ(-Math.PI / 2); return g
}

export const blob = (s, h = 0.09) => mesh((x, y, z) => {
  const k = 1 + noise(s * 9, s, 1) * 0.16, q = Math.hypot(x * k, y * 1.12, z / k)
  return (q - 1 + noise(x * 1.1 + s * 7, y * 1.1, z * 1.1) * 0.16 + noise(x * 3 + s, y * 3, z * 3) * 0.025) * 0.8
}, [[-1.6, -1.6, -1.6], [1.6, 1.6, 1.6]], h)

// A wide band with the marks struck into the inside at the bottom.
export const stamped = (img, h = 0.045) => mesh((x, y, z) => {
  const r = Math.hypot(x, y), W = 5.2, T = 1.7, d = rbox(r - IN - T / 2, z, T / 2, W / 2, 0.5)
  if (y > 0 || r > IN + 0.6) return d
  const s = Math.atan2(x, -y) * IN; if (Math.abs(s) > 7) return d
  return d + img(s, z) * 0.13
}, [[-10.8, -10.8, -3], [10.8, 10.8, 3]], h)
