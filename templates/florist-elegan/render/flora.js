// Draws every flower of this template: small parametric petals, lit from many
// directions with shadows, on a transparent ground. Raw WebGL2, no packages.
// Used by render.mjs. Units are about one centimetre; y is up.
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] },
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a + (b - a) * t
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const hex = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
const rad = Math.PI / 180
const tip = (u) => 1 - (1 - u) ** 1.8 // more rows near the end of a petal, so it is round
let seed = 7
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const vary = (x) => (rnd() * 2 - 1) * x

// A place: origin plus three axes. Local y is the way a stem or flower points.
const place = (o, y, x = [1, 0, 0], size = 1, turn = 0) => {
  const b = V.norm(y)
  let a = V.sub(x, V.mul(b, V.dot(x, b)))
  if (Math.hypot(...a) < 1e-3) a = V.cross(b, [0, 0, 1])
  a = V.norm(a)
  const c = V.cross(a, b)
  const s = Math.sin(turn), k = Math.cos(turn)
  const a2 = V.add(V.mul(a, k), V.mul(c, s)), c2 = V.add(V.mul(c, k), V.mul(a, -s))
  return (p) => V.add(o, V.add(V.add(V.mul(a2, p[0] * size), V.mul(b, p[1] * size)), V.mul(c2, p[2] * size)))
}
let mesh
const start = () => { mesh = { data: [], n: 0 } }
// data: position, normal, colour, translucency, gloss
function surf(fn, nu, nv, col, { trans = 0.4, gloss = 0.1 } = {}) {
  const P = [], N = [], C = []
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(fn(i / nu, j / nv)); C.push(typeof col === 'function' ? col(i / nu, j / nv) : col) }
  const at = (i, j) => P[clamp(i, 0, nu) * (nv + 1) + clamp(j, 0, nv)]
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    let n = V.cross(V.sub(at(i + 1, j), at(i - 1, j)), V.sub(at(i, j + 1), at(i, j - 1)))
    if (Math.hypot(...n) < 1e-9) n = V.cross(V.sub(at(i, j), at(i - 2, j)), V.sub(at(i - 2, j + 1), at(i - 2, j - 1)))
    N.push(V.norm(n))
  }
  const put = (k) => { mesh.data.push(...P[k], ...N[k], ...C[k], trans, gloss); mesh.n++ }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1
    put(a); put(c); put(b); put(b); put(c); put(d)
  }
}
// A smooth curve through points.
const curve = (pts) => (t) => {
  const n = pts.length - 1, x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i
  const p = (k) => pts[clamp(k, 0, n)]
  return [0, 1, 2].map((q) => { const a = p(i - 1)[q], b = p(i)[q], c = p(i + 1)[q], d = p(i + 2)[q]
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3) })
}
const along = (path, t) => V.norm(V.sub(path(Math.min(1, t + 0.004)), path(Math.max(0, t - 0.004))))
function stalk(path, r0, r1, col, n = 40, nodes = 0, trans = 0) {
  surf((u, v) => {
    const d = along(path, u), a = V.norm(V.cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b = V.cross(d, a)
    const r = mix(r0, r1, u) * (nodes ? 1 + 0.16 * Math.max(0, Math.cos(u * nodes * 2 * Math.PI)) ** 12 : 1)
    return V.add(path(u), V.add(V.mul(a, Math.cos(v * 2 * Math.PI) * r), V.mul(b, Math.sin(v * 2 * Math.PI) * r)))
  }, n, 12, col, { trans, gloss: 0.15 })
}
// A leaf on a bent midrib. w(t): half width, 0..1.
function leaf(T, len, wide, { bend = 0.6, fold = 0.35, wave = 0, w = (t) => Math.sin(Math.PI * t ** 0.75) ** 0.9, dark = '#2f5b34', light = '#6d9a4f', gloss = 0.1, n = 26, trans = 0.35 } = {}) {
  const A = hex(dark), B = hex(light), ph = rnd() * 6
  surf((u, v) => {
    const s = v * 2 - 1, a = bend * u
    const y = bend ? (Math.sin(a) / bend) * len : u * len, z = bend ? ((1 - Math.cos(a)) / bend) * len : 0
    const hw = wide * Math.max(0.001, w(u) * Math.sqrt(1 - u ** 12)), lift = fold * Math.abs(s) * hw + wave * Math.sin(u * 14 + ph + s) * s * s
    return T([s * hw * 0.96, y + Math.sin(a) * -lift * -0 , -z + lift])
  }, n * 2, 28, (u, v) => { const s = Math.abs(v * 2 - 1), vein = s < 0.07 ? 0.75 : 0.1 * smooth(0.6, 1, Math.sin((u * 26 - s * 5) * 2)); return mix3(A, B, clamp(0.25 + 0.35 * u + vein - 0.15 * s)) }, { trans, gloss })
}

// ---- sedap malam: six petals in one long tube. open: 0 bud, 1 flower.
function floret(T, open, { len = 4.4, green = 0, pink = 0.5, lobe = 0.66 } = {}) {
  const N = 30, white = hex('#f6f3e8'), low = hex('#c9d6a0'), blush = hex('#e9b9a4'), leafy = hex('#a9bf78')
  const bend = 0.42
  const T2 = (p) => { const a = bend * p[1] / len; const y = Math.sin(a) / bend * len, x = (1 - Math.cos(a)) / bend * len; return T([x + p[0] * Math.cos(a), y - p[0] * Math.sin(a), p[2]]) }
  for (let k = 0; k < 6; k++) {
    const inner = k % 2, th = k * 60 * rad, my = open * (1 + vary(0.1)), reach = (92 + vary(14) - inner * 10) * rad, twist = vary(0.12) * open
    let r = 0.19, z = 0
    const C = [[r, z]]
    const rb = (t) => 0.19 + 0.05 * t + 0.27 * smooth(0.3, 0.72, t) - 0.52 * smooth(0.74, 1.01, t) ** 1.5
    for (let i = 1; i <= N; i++) {
      const t = i / N, ds = len / N
      const slope = Math.atan2((rb(t) - rb(t - 1 / N)), 1 / N * len)
      const f = mix(slope, 3.2 * rad + reach * smooth(0.5, 0.86, t) + 0.25 * smooth(0.85, 1, t), smooth(0, 1, my))
      r = Math.max(0.02, r + Math.sin(f) * ds); z += Math.cos(f) * ds; C.push([r, z])
    }
    const nx = Math.cos(th), nz = Math.sin(th), tx = -nz, tz = nx
    surf((u0, v) => {
      const u = tip(u0), s = v * 2 - 1, i = Math.min(N - 1, Math.floor(u * N)), f = u * N - i
      const R = mix(C[i][0], C[i + 1][0], f) * (inner ? 0.955 : 1) * Math.min(1, 0.1 + u * 22), Z = mix(C[i][1], C[i + 1][1], f)
      const x = clamp((u - 0.5) / 0.5), wrap = R * 0.64
      const flat = mix(wrap, lobe * (inner ? 1.08 : 0.95), smooth(0, 0.5, x)) * Math.sqrt(Math.max(0.0008, 1 - clamp((x - 0.42) / 0.58) ** 2.4))
      const kk = my * smooth(0.5, 0.72, u), hw = mix(wrap, flat, kk), a = s * hw / R
      const rr = mix(R * Math.cos(Math.min(1.2, Math.abs(a))), R - 0.0, kk), tt = mix(R * Math.sin(clamp(a, -1.2, 1.2)), s * hw, kk) + twist * kk * x
      const cup = kk * (0.24 * s * s * hw - 0.04 * (1 - s * s) + 0.014 * Math.cos(s * 11) * x)
      return T2([nx * rr + tx * tt, Z + cup, nz * rr + tz * tt])
    }, N, 18, (u0, v) => {
      const u = tip(u0)
      let c = mix3(low, white, smooth(0.02, 0.5, u))
      c = mix3(c, leafy, green * (1 - 0.5 * u))
      return mix3(c, blush, pink * (1 - open * 0.75) * smooth(0.72, 1, u) * 0.75)
    }, { trans: 0.5, gloss: 0.16 })
    if (open > 0.6) {
      const q = th + 0.5, b = place([Math.cos(q) * 0.2, len * 0.56, Math.sin(q) * 0.2], [Math.cos(q) * 0.25, 1, Math.sin(q) * 0.25])
      surf((u, v) => T2(b([Math.cos(v * 6.283) * 0.065 * Math.sin(Math.PI * clamp(u * 0.96 + 0.02)) ** 0.5, u * 0.5, Math.sin(v * 6.283) * 0.065])), 6, 6, hex('#e8c257'), { trans: 0, gloss: 0 })
    }
  }
}
// A whole stem. Nodes from the lowest up; each holds a pair of florets.
// part: 'all', 'base' (stem and the top buds), or 'tier' (only the nodes in pick).
function tuberose(path, { from = 0.42, nodes = 12, tight = 4, size = 1, stage = () => 1, part = 'all', leaves = 5, r = 0.34, turn = 0, pick = [] } = {}) {
  const G = hex('#6f9550'), H = hex('#93b06b')
  // For a tier the stem only covers what is behind it (translucency below 0).
  stalk(path, r, r * 0.45, (u) => mix3(G, H, u), 90, 0, part === 'tier' ? -1 : 0)
  const list = []
  for (let n = 0; n < nodes; n++) for (const side of [0, 1]) {
    const f = n / (nodes - 1), t = from + (1 - from) * (1 - (1 - f) ** 1.18) * 0.985 + side * 0.006
    const th = turn + n * 128 * rad + side * 172 * rad + vary(0.22), top = smooth(1 - tight / nodes, 1, f)
    const jit = [vary(0.1), vary(0.12), vary(0.2), rnd()]
    list.push({ n, side, t, th, f, top, jit })
  }
  for (const q of list) {
    const bud = q.n >= nodes - tight
    if (part === 'base' ? !bud : part === 'tier' ? !pick.includes(q.n) : false) { continue }
    const d = along(path, q.t), a = V.norm(V.cross(d, [0, 0, 1])), b = V.cross(a, d)
    const out = V.add(V.mul(a, Math.cos(q.th)), V.mul(b, Math.sin(q.th)))
    const lean = mix(58, 16, q.f ** 1.3) * rad + q.jit[0]
    const dir = V.add(V.mul(d, Math.cos(lean)), V.mul(out, Math.sin(lean)))
    seed = 1000 + q.n * 77 + q.side * 31
    const rr = r * mix(1, 0.45, q.t), o = V.add(path(q.t), V.mul(out, rr * 0.6))
    const s = size * mix(1, 0.36, bud ? 0.25 + 0.75 * q.top : q.f * 0.32) * (1 + q.jit[1] * 0.6)
    floret(place(o, dir, out, s), bud ? 0 : clamp(stage(q)), { green: bud ? 0.12 + 0.75 * q.top : 0.02, pink: bud ? 0.85 : 0.7, len: 4.5 })
    leaf(place(V.add(o, V.mul(out, 0.02)), V.add(d, V.mul(out, 1.1)), V.cross(out, d), s), 1.25, 0.4, { bend: -0.5, fold: 0.6, dark: '#7d9a58', light: '#b5c78a', gloss: 0.1, n: 10 })
  }
  if (part === 'all' || part === 'base') for (let i = 0; i < leaves; i++) {
    const t = from * (i + 0.6) / (leaves + 0.4), d = along(path, t), a = V.norm(V.cross(d, [0, 0, 1])), sgn = i % 2 || i < 3 ? 1 : -1
    const out = V.norm([a[0] * sgn, a[1] * sgn, 0.35])
    leaf(place(path(t), V.add(d, V.mul(out, 0.18)), V.cross(d, out), size), mix(7.5, 3, i / leaves), 0.5, { bend: -0.85 - rnd() * 0.3, fold: 0.7, w: (x) => (1 - x) ** 0.55 * Math.min(1, x * 14 + 0.5), dark: '#4b7440', light: '#86a862', gloss: 0.2 })
  }
}

// ---- petals for flowers seen from above: T has local y as the way it faces.
function petal(T, th, len, wide, { tilt = 80, curl = 0.3, cup = 0.25, w = (t) => Math.sin(Math.PI * clamp(t * 0.93 + 0.04) ** 0.8) ** 0.7, col, col2, trans = 0.5, gloss = 0.12, r0 = 0.06, wave = 0, n = 20 }) {
  const A = Array.isArray(col) ? col : hex(col), B = col2 ? hex(col2) : A, ph = rnd() * 6, nx = Math.cos(th), nz = Math.sin(th)
  const C = [[r0, 0]]
  for (let i = 1; i <= n; i++) { const f = tilt * rad + curl * (i / n - 0.3); C.push([C[i - 1][0] + Math.sin(f) * len / n, C[i - 1][1] + Math.cos(f) * len / n]) }
  surf((u0, v) => {
    const u = tip(u0), s = v * 2 - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, R = mix(C[i][0], C[i + 1][0], f), Y = mix(C[i][1], C[i + 1][1], f)
    const hw = wide * Math.max(0.002, w(u) * Math.sqrt(1 - u ** 12)), x = s * hw, c = cup * s * s * hw + wave * s * s * Math.sin(u * 9 + ph + s * 2) + 0.012 * wide * Math.cos(s * 13)
    return T([nx * R - nz * x, Y + c, nz * R + nx * x])
  }, n, 20, (u, v) => mix3(A, B, smooth(0, 0.75, tip(u)) * (0.93 + 0.07 * Math.cos((v * 2 - 1) * 26))), { trans, gloss })
}
const ball = (T, r, h, col, o) => surf((u, v) => { const a = u * Math.PI, s = Math.sin(a) * r; return T([Math.cos(v * 6.2832) * s, (1 - Math.cos(a)) * h / 2, Math.sin(v * 6.2832) * s]) }, 14, 14, col, o)

function orchid(T, s = 1, open = 1) {
  const w = '#f5f3ec', g = '#dbe5c0', O = (p) => T([p[0] * s, p[1] * s, -p[2] * s])
  if (open < 1) { ball(O, 0.75, 1.9, (u) => mix3(hex('#a9c07e'), hex('#eef1dc'), u), { trans: 0.2, gloss: 0.2 }); return }
  const oval = (t) => Math.sin(Math.PI * clamp(t * 0.94 + 0.03) ** 0.85) ** 0.65
  for (const a of [90, 218, 322]) petal(O, a * rad, 3.5, 1.15, { tilt: 86, curl: 0.25, cup: 0.14, w: oval, col: g, col2: w })
  const broad = (t) => (t < 0.16 ? 0.12 + t * 3.4 : 1) * Math.sqrt(Math.max(0.001, 1 - Math.abs((t - 0.56) / 0.46) ** 2.5))
  const up = (p) => O([p[0], p[1] + 0.22, p[2]])
  for (const a of [14, 166]) petal(up, a * rad, 3.75, 2.1, { tilt: 82, curl: 0.35, cup: 0.12, w: broad, col: '#e9ecd2', col2: w, wave: 0.05, n: 26 })
  // lip and column
  const lip = (p) => O([p[0], p[1] + 0.35, p[2]])
  for (const a of [215, 325]) petal(lip, a * rad, 1.35, 0.55, { tilt: 48, curl: -1.1, cup: 0.7, col: '#b8431f', col2: '#f0b445', trans: 0.3 })
  petal(lip, 270 * rad, 2.0, 0.62, { tilt: 58, curl: 0.8, cup: 0.55, w: (t) => 0.4 + 0.75 * Math.exp(-(((t - 0.55) / 0.2) ** 2)) - 0.35 * t, col: '#a8361c', col2: '#f3c25e', trans: 0.3 })
  surf((u, v) => { const r = 0.24 * Math.sqrt(Math.max(0, 1 - (u * 1.02 - 0.02) ** 6)) , q = v * 6.283; return O([Math.cos(q) * r, 0.2 + u * 0.95, 0.12 + Math.sin(q) * r + 0.3 * u * u]) }, 12, 12, hex('#f4f0e0'), { trans: 0.2, gloss: 0.15 })
}
function melati(T, s = 1, open = 1) {
  const M = (p) => T(V.mul(p, s)), w = hex('#f7f4ea'), g = hex('#9bb56f')
  surf((u, v) => M([Math.cos(v * 6.283) * mix(0.1, 0.16, u), u * 1.0 - 1.0, Math.sin(v * 6.283) * mix(0.1, 0.16, u)]), 6, 8, (u) => mix3(g, w, u), { trans: 0.3 })
  for (let k = 0; k < 7; k++) petal((p) => M([p[0], p[1] - 0.95, p[2]]), k * 0.9, 0.8, 0.05, { tilt: 24, curl: 0.5, cup: 0, col: '#7da05a', n: 6 })
  if (open < 0.3) { surf((u, v) => { const a = u * Math.PI * 0.98 + 0.02, r = 0.36 * Math.sin(a) ** 0.8 * (1 - 0.35 * u) * (1 + 0.05 * Math.cos(v * 6.283 * 3 + u * 3)); return M([Math.cos(v * 6.283) * r, u * 1.5 - 0.22, Math.sin(v * 6.283) * r]) }, 16, 18, (u) => mix3(hex('#eef0d6'), w, u * 1.5 > 1 ? 1 : u * 1.5), { trans: 0.4, gloss: 0.2 }); return }
  const round = (t) => Math.sqrt(Math.max(0.001, 1 - Math.abs((t - 0.58) / 0.45) ** 2.6)) * (t < 0.2 ? 0.5 + t * 2.5 : 1)
  const P = { cup: 0.3, w: round, col: '#eef0d8', col2: '#fbf9f0', trans: 0.95 }
  for (let k = 0; k < 8; k++) petal(M, k * 45 * rad + vary(0.1), 1.42 + vary(0.1), 0.46, { ...P, tilt: 82 + vary(6), curl: 0.3, n: 14 })
  for (let k = 0; k < 6; k++) petal((p) => M([p[0], p[1] + 0.06, p[2]]), k * 60 * rad + 0.4 + vary(0.15), 0.95, 0.38, { ...P, tilt: 54 + vary(6), curl: 0.3, n: 12 })
  for (let k = 0; k < 3; k++) petal((p) => M([p[0], p[1] + 0.1, p[2]]), k * 120 * rad + 0.1, 0.55, 0.28, { ...P, tilt: 26, curl: -0.4, cup: 0.6, n: 10 })
}
const shiny = { bend: 0.5, fold: 0.22, wave: 0.05, dark: '#1f4a2c', light: '#5f9148', gloss: 0.16, w: (t) => Math.sin(Math.PI * clamp(t * 0.98 + 0.01) ** 0.8) ** 0.85 }
function cempaka(T, s = 1, open = 1) {
  const M = (p) => T(V.mul(p, s))
  const slim = (t) => Math.sin(Math.PI * clamp(t * 0.92 + 0.06) ** 0.95) ** 0.75
  const rings = open < 0.5 ? [[6, 3.6, 8, -0.25]] : [[6, 4.2, 70, 0.15], [6, 3.9, 46, -0.15], [5, 3.2, 22, -0.25]]
  rings.forEach(([n, len, tilt, curl], q) => { for (let k = 0; k < n; k++) petal((p) => M([p[0], p[1] + q * 0.12, p[2]]), (k / n) * 6.283 + q * 0.5 + vary(0.16), len * (1 + vary(0.06)), 0.62 - q * 0.06, { tilt: tilt + vary(7), curl: curl + vary(0.25), cup: 0.55, w: slim, col: '#dd8216', col2: q ? '#fbb43c' : '#f5a02c', trans: 0.55, gloss: 0.15, wave: 0.03 }) })
  ball((p) => M([p[0], p[1] + 0.2, p[2]]), 0.24, 1.25, hex('#b9c06a'), { trans: 0, gloss: 0.1 })
}
function fern(path, size = 1, { n = 26, wide = 2.6, from = 0.18 } = {}) {
  stalk(path, 0.11 * size, 0.03, hex('#7b9a55'), 40)
  for (let i = 3; i < n; i++) for (const side of [-1, 1]) {
    const t = from + (1 - from) * i / n, d = along(path, t), a = V.norm(V.cross(d, [0, 0.1, 1])), out = V.mul(a, side), f = (i - 3) / (n - 3)
    const len = wide * size * Math.sin(Math.PI * (0.16 + 0.84 * f) ** 0.8) ** 0.8 + 0.1
    leaf(place(path(t), V.add(out, V.add(V.mul(d, 0.5), [0, 0, vary(0.12)])), d), len, 0.27 * size, { bend: 0.5 + vary(0.15), fold: 0.25, w: (x) => (1 - x) ** 0.5 * (0.8 + 0.2 * Math.sin(x * 60)), dark: '#30623a', light: '#6f9f52', gloss: 0.15, n: 16 })
  }
}
const sprig = (o, dir, len = 3) => { const d = V.norm(dir); return curve([o, V.add(o, V.mul(d, len * 0.5)), V.add(o, V.add(V.mul(d, len), [0, 0.2, 0.2]))]) }

// ---- the renderer
const VS = `#version 300 es
in vec3 p; in vec3 n; in vec3 c; in vec2 m; uniform vec4 view; uniform vec2 jit; uniform mat4 lm; out vec3 N; out vec3 C; out vec2 M; out vec4 L; out vec3 P;
void main(){ N=n; C=c; M=m; P=p; L=lm*vec4(p,1.); gl_Position=vec4((p.xy-view.xy)*view.zw+jit, -p.z*.012, 1.); }`
const FS = `#version 300 es
precision highp float; precision highp sampler2D; in vec3 N; in vec3 C; in vec2 M; in vec4 L; in vec3 P; uniform sampler2D sm; uniform vec3 dir; uniform vec3 lc; uniform float soft; out vec4 o;
void main(){ if(M.x<0.){o=vec4(0);return;} vec3 n=normalize(N); if(n.z<0.) n=-n; float d=dot(n,dir); vec3 q=L.xyz*.5+.5; float z=texture(sm,q.xy).r;
 float bias=.0011+.0022*(1.-abs(d)); float lit = q.z-bias<z?1.:0.;
 vec3 col=C*max(d,0.)*lit; col+=C*C*M.x*max(-d,0.)*lit*.95; col+=C*M.x*.22*smoothstep(.0,.05,.05-max(q.z-bias-z,0.))*max(-d,0.);
 vec3 h=normalize(dir+vec3(0,0,1)); col+=M.y*pow(max(dot(n,h),0.),34.)*lit*vec3(.8);
 o=vec4(col*lc,1.); }`
const SV = `#version 300 es
in vec3 p; uniform mat4 lm; void main(){ gl_Position=lm*vec4(p,1.); }`
const SF = `#version 300 es
precision highp float; void main(){}`
const QV = `#version 300 es
in vec2 q; out vec2 t; void main(){ t=q*.5+.5; gl_Position=vec4(q,0,1); }`
const QF = `#version 300 es
precision highp float; uniform sampler2D a; in vec2 t; out vec4 o; void main(){ o=texture(a,t); }`
const TF = `#version 300 es
precision highp float; uniform sampler2D a; uniform float n; in vec2 t; out vec4 o; void main(){ vec4 c=texture(a,t); if(c.a<.5/n){o=vec4(0);return;} vec3 l=c.rgb/c.a; l*=.86; l=l*(1.+l*.12)/(1.+l*.5)*1.2; l=clamp(l,0.,1.); vec3 s=mix(l*12.92,1.055*pow(l,vec3(1./2.4))-.055,step(.0031308,l)); o=vec4(s,c.a/n); }`

function draw(W, H, cx, cy, high, samples = 160) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false })
  gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend'); gl.getExtension('OES_texture_float_linear')
  const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) } gl.bindAttribLocation(p, 0, a === QV ? 'q' : 'p'); gl.bindAttribLocation(p, 1, 'n'); gl.bindAttribLocation(p, 2, 'c'); gl.bindAttribLocation(p, 3, 'm'); gl.linkProgram(p); return p }
  const main = prog(VS, FS), shade = prog(SV, SF), copy = prog(QV, QF), tone = prog(QV, TF)
  const u = (p, n) => gl.getUniformLocation(p, n)
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.data), gl.STATIC_DRAW)
  ;[[3, 0], [3, 12], [3, 24], [2, 36]].forEach(([k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 44, o) })
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const tex = (w, h, i, f, t, filt = gl.NEAREST) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filt); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return x }
  const fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f }
  const S = 4096, sd = tex(S, S, gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT), sf = fbo(null, sd)
  const ct = tex(W, H, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), cf = fbo(ct, tex(W, H, gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT))
  const at = tex(W, H, gl.RGBA32F, gl.RGBA, gl.FLOAT), af = fbo(at); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (let i = 0; i < mesh.data.length; i += 11) for (let k = 0; k < 3; k++) { const v = mesh.data[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v }
  const mid = V.mul(V.add(lo, hi), 0.5), R = Math.hypot(...V.sub(hi, lo)) / 2 + 0.5
  seed = 99
  const keyN = Math.round(samples * 0.45), backN = Math.round(samples * 0.12)
  for (let s = 0; s < samples; s++) {
    let dir, lc
    const wob = () => [vary(1), vary(1), vary(1)]
    if (s < keyN) { dir = V.norm(V.add([-0.62, 0.62, 0.55], V.mul(wob(), 0.2))); lc = V.mul([1.06, 1.0, 0.9], 1.2 / 0.45) }
    else if (s < keyN + backN) { dir = V.norm(V.add([0.8, 0.35, -0.55], V.mul(wob(), 0.25))); lc = V.mul([0.95, 1, 1.05], 0.75 / 0.12) }
    else { let w; do w = wob(); while (Math.hypot(...w) > 1); dir = V.norm(V.add([0.1, 0.35, 0.75], w)); lc = V.mul([0.86, 0.93, 1.06], 0.92 / 0.43) }
    const x = V.norm(V.cross([0.01, 1, 0.02], dir)), y = V.cross(dir, x)
    const row = (a, k) => [...V.mul(a, 1 / k), -V.dot(a, mid) / k], X = row(x, R), Y = row(y, R), Z = row(V.mul(dir, -1), R)
    const lm = new Float32Array([X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, X[3], Y[3], Z[3], 1])
    gl.bindVertexArray(vao); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, S, S); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shade); gl.uniformMatrix4fv(u(shade, 'lm'), false, lm); gl.drawArrays(gl.TRIANGLES, 0, mesh.n)
    gl.bindFramebuffer(gl.FRAMEBUFFER, cf); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.useProgram(main)
    gl.uniformMatrix4fv(u(main, 'lm'), false, lm); gl.uniform4f(u(main, 'view'), cx, cy, 2 / (high * W / H), 2 / high); gl.uniform2f(u(main, 'jit'), vary(1.1) / W, vary(1.1) / H); gl.uniform3fv(u(main, 'dir'), dir); gl.uniform3fv(u(main, 'lc'), lc); gl.bindTexture(gl.TEXTURE_2D, sd); gl.drawArrays(gl.TRIANGLES, 0, mesh.n)
    gl.bindVertexArray(quad); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindFramebuffer(gl.FRAMEBUFFER, af); gl.useProgram(copy); gl.bindTexture(gl.TEXTURE_2D, ct); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(tone); gl.uniform1f(u(tone, 'n'), samples); gl.bindTexture(gl.TEXTURE_2D, at); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3)
  const url = cv.toDataURL('image/png'); gl.getExtension('WEBGL_lose_context').loseContext()
  return url
}
