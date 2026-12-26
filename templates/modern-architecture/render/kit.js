// The model maker's box: card, corrugated edges, contour sheets, sticks, trees
// and small people. All lengths in metres of the real house; the model is 1:50,
// so 0.15 here is 3 mm board.
import * as THREE from 'three'

let seed = 5
export const reseed = (n) => { seed = n }
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const mix = (a, b, t) => a + (b - a) * t

// ---- textures, drawn on canvases
const SIZE = 2048
function paper(base, { fibre = 5200, ribs = 0, speck = 260, blotch = 0.03 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d')
  g.fillStyle = base; g.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 26; i++) { // soft tone changes, wrapped round the tile
    const x = rnd() * SIZE, y = rnd() * SIZE, r = 200 + rnd() * 420, dark = rnd() < 0.5
    for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
      const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r), k = dark ? '0,0,0' : '255,255,255'
      f.addColorStop(0, `rgba(${k},${blotch})`); f.addColorStop(1, `rgba(${k},0)`); g.fillStyle = f; g.fillRect(0, 0, SIZE, SIZE)
    }
  }
  if (ribs) for (let x = 0; x < SIZE; x++) { g.fillStyle = `rgba(0,0,0,${ribs * (0.5 + 0.5 * Math.sin(x / SIZE * Math.PI * 2 * 14))})`; g.fillRect(x, 0, 1, SIZE) }
  for (let i = 0; i < fibre; i++) {
    const x = rnd() * SIZE, y = rnd() * SIZE, a = rnd() * 6.3, l = 8 + rnd() * 34
    g.strokeStyle = rnd() < 0.55 ? `rgba(60,34,12,${0.05 + rnd() * 0.09})` : `rgba(255,246,228,${0.05 + rnd() * 0.12})`; g.lineWidth = 1 + rnd() * 2
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.6) * l * 1.6, y + Math.sin(a + 0.6) * l * 1.6); g.stroke()
  }
  for (let i = 0; i < speck; i++) { g.fillStyle = `rgba(70,40,16,${0.1 + rnd() * 0.25})`; g.beginPath(); g.arc(rnd() * SIZE, rnd() * SIZE, 1 + rnd() * 2.4, 0, 7); g.fill() }
  return tex(c)
}
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t }
// The cut edge of corrugated card: two liners with the wave between them.
function flute(liner, wave, hole) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d')
  g.fillStyle = hole; g.fillRect(0, 0, SIZE, SIZE)
  const n = 4
  g.strokeStyle = wave; g.lineWidth = 170; g.beginPath()
  for (let x = -40; x <= SIZE + 40; x += 8) { const y = SIZE / 2 + Math.sin(x / SIZE * Math.PI * 2 * n) * SIZE * 0.33; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y) }
  g.stroke()
  g.fillStyle = liner; g.fillRect(0, 0, SIZE, SIZE * 0.15); g.fillRect(0, SIZE * 0.85, SIZE, SIZE * 0.15)
  return tex(c)
}
function solidEdge(base, line) { // pressed board: fine layers
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d')
  g.fillStyle = base; g.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${line},${0.05 + rnd() * 0.12})`; g.fillRect(0, rnd() * SIZE, SIZE, 10 + rnd() * 50) }
  return tex(c)
}
const mat = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.92, metalness: 0, specularIntensity: 0.25, side: THREE.DoubleSide, ...o })
const scaled = (t, u, v) => { const k = t.clone(); k.repeat.set(u, v); k.needsUpdate = true; return k }

export const SIGNAL = new URLSearchParams(location.search).get('signal') ? '#' + new URLSearchParams(location.search).get('signal') : '#ff3d63'
const cache = {}
const make = {
  kraft: () => ({ face: paper('#cfa26c', { ribs: 0.045 }), edge: flute('#c0905a', '#b98a55', '#4d3218'), pitch: 1.05 }),
  grey: () => ({ face: paper('#dcdedd', { fibre: 2600, speck: 420, blotch: 0.02 }), edge: solidEdge('#c6c9c8', '90,92,92'), pitch: 1 }),
  white: () => ({ face: paper('#efeeea', { fibre: 900, speck: 40, blotch: 0.012 }), edge: solidEdge('#e3e1db', '150,140,120'), pitch: 1 }),
  mid: () => ({ face: paper('#a3a8aa', { fibre: 900, speck: 0 }), edge: solidEdge('#8f9496', '60,60,60'), pitch: 1 }),
  dark: () => ({ face: paper('#4a4d50', { fibre: 900, speck: 0 }), edge: solidEdge('#3f4245', '20,20,20'), pitch: 1 }),
  signal: () => ({ face: paper(SIGNAL, { fibre: 300, speck: 0, blotch: 0.02 }), edge: solidEdge(SIGNAL, '120,0,20'), pitch: 1 }),
  wood: () => ({ face: paper('#e0c08e', { fibre: 1200, speck: 0 }), edge: solidEdge('#dcb982', '120,80,30'), pitch: 1 }),
}
export function card(kind, t = 0.15) {
  const base = (cache[kind] ??= make[kind]())
  const k = 0.965 + rnd() * 0.07, tint = new THREE.Color().setRGB(k, k, k)
  const face = scaled(base.face, 1 / 5, 1 / 5); face.offset.set(rnd(), rnd())
  return [mat({ map: face, color: tint }), mat({ map: scaled(base.edge, 1 / base.pitch, 1 / t), color: tint })]
}

// ---- boards
// Along an upright cut the wave is seen from the side: plain stripes.
const uv = {
  generateTopUV: (g, v, a, b, c) => [a, b, c].map((i) => new THREE.Vector2(v[i * 3], v[i * 3 + 1])),
  generateSideWallUV: (g, v, a, b, c, d) => {
    const p = [a, b, c, d].map((i) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]])
    const flat = Math.abs(p[0][1] - p[1][1]) <= Math.abs(p[0][0] - p[1][0])
    return p.map(([x, , z]) => new THREE.Vector2(flat ? x : 0.13, z))
  },
}
const shapeOf = (pts, holes = []) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
  for (const h of holes) s.holes.push(new THREE.Path((!Array.isArray(h[0]) ? rect(...h.slice(0, 4)) : h).map(([x, y]) => new THREE.Vector2(x, y))))
  return s
}
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const put = (into, geo, m, name) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; o.userData.kind = name; into.add(o); return o }
function board(into, pts, holes, t, kind) {
  const g = new THREE.ExtrudeGeometry(shapeOf(pts, holes), { depth: t, bevelEnabled: false, UVGenerator: uv, curveSegments: 24 })
  // faces and cut edges are two meshes: the tracer mixes up material groups
  const [face, edge] = card(kind, t), o = new THREE.Group(), flat = g.toNonIndexed ? g : g
  g.groups.forEach((q, i) => {
    const part = new THREE.BufferGeometry()
    for (const n of ['position', 'normal', 'uv']) { const a = flat.attributes[n]; part.setAttribute(n, new THREE.BufferAttribute(a.array.slice(q.start * a.itemSize, (q.start + q.count) * a.itemSize), a.itemSize)) }
    put(o, part, i ? edge : face, kind)
  })
  o.userData.whole = g; into.add(o); return o
}
// wall facing the viewer: outline in (x, y), front face at z
export const wallX = (into, z, pts, holes, { t = 0.15, kind = 'kraft' } = {}) => { const m = board(into, pts, holes, t, kind); m.position.z = z - t; return m }
// wall seen from the side: outline in (z, y), right face at x
export const wallZ = (into, x, pts, holes, { t = 0.15, kind = 'kraft' } = {}) => { const m = board(into, pts, holes, t, kind); m.rotation.y = -Math.PI / 2; m.position.x = x; return m }
// floor: outline in (x, z), top at y
export const floor = (into, y, pts, holes, { t = 0.15, kind = 'kraft' } = {}) => { const m = board(into, pts, holes, t, kind); m.rotation.x = Math.PI / 2; m.position.y = y; return m }
export const box = (into, x0, y0, z0, x1, y1, z1, kind = 'white') => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m = put(into, g, card(kind, 0.4)[0], kind); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m
}
// a stick between two points
export const stick = (into, a, b, w = 0.1, h = w, kind = 'wood') => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B)
  const m = put(into, new THREE.BoxGeometry(w, h, l), card(kind, 0.4)[0], kind)
  m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(into.localToWorld ? B : B); return m
}
export const rod = (into, a, b, r = 0.05, kind = 'wood') => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
  const m = put(into, new THREE.CylinderGeometry(r, r, A.distanceTo(B), 20), card(kind, 0.4)[0], kind)
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m
}
// A window: thin frame with bars standing in its opening, in a wall along x or z
export function frame(into, along, at, [a0, y0, a1, y1], bars = 1, kind = 'white', w = 0.07, t = 0.09) {
  const holes = [], n = bars + 1, gap = (a1 - a0 - w * (n + 1)) / n
  for (let i = 0; i < n; i++) holes.push([a0 + w + i * (gap + w), y0 + w, a0 + w + i * (gap + w) + gap, y1 - w])
  return (along === 'x' ? wallX : wallZ)(into, at, rect(a0, y0, a1, y1), holes, { t, kind })
}
// Stairs of stacked card: from (x, y, z) going `dir` ('x+','x-','z+','z-')
export function stairs(into, { x, y, z, w = 1, rise, n, go = 0.26, dir = 'x-', kind = 'signal', solid = false, t = 0.12 }) {
  const h = rise / n
  for (let i = 0; i < n; i++) {
    const a = i * go, b = a + go + (solid ? 0 : 0.03), top = y + (i + 1) * h, low = solid ? y - 0.02 : top - Math.max(t, h + 0.05)
    if (dir === 'x-') box(into, x - b, low, z, x - a, top, z + w, kind)
    if (dir === 'x+') box(into, x + a, low, z, x + b, top, z + w, kind)
    if (dir === 'z-') box(into, x, low, z - b, x + w, top, z - a, kind)
    if (dir === 'z+') box(into, x, low, z + a, x + w, top, z + b, kind)
  }
}
// One roof slope of single-faced card, waves up. a: eaves point, b: ridge point in
// the (cross, y) plane; from l0 to l1 along the ridge. holes: [l0, l1, s0, s1], s along the slope 0..1
export function ribbed(into, axis, a, b, l0, l1, { pitch = 0.24, amp = 0.035, t = 0.07, holes = [], kind = 'kraft' } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  let nor = [-dir[1], dir[0]]; if (nor[1] < 0) nor = [-nor[0], -nor[1]]
  const cuts = [...new Set([0, 1, ...holes.flatMap((h) => [h[2], h[3]])])].sort((p, q) => p - q), step = pitch / 12
  const lines = [...new Set([...Array.from({ length: Math.floor((l1 - l0) / step) + 1 }, (_, i) => l0 + i * step), l1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((p, q) => p - q)
  const pos = [], uvs = [], idx = [[], []]
  const P = (l, s, k) => { const o = k + 0, c = a[0] + dir[0] * len * s + nor[0] * o, y = a[1] + dir[1] * len * s + nor[1] * o; return axis === 'x' ? [l, y, c] : [c, y, l] }
  const wave = (l) => t + amp + amp * Math.sin((l / pitch) * Math.PI * 2)
  const quad = (p, uvq, g) => { const i = pos.length / 3; for (const v of p) pos.push(...v); for (const v of uvq) uvs.push(...v); idx[g].push(i, i + 1, i + 2, i, i + 2, i + 3) }
  const open = (l, s) => holes.some((h) => l > h[0] && l < h[1] && s > h[2] && s < h[3])
  for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < cuts.length - 1; j++) {
    const [p, q] = [lines[i], lines[i + 1]], [s, r] = [cuts[j], cuts[j + 1]], lm = (p + q) / 2, sm = (s + r) / 2
    if (open(lm, sm)) continue
    const u = (l, k) => [k * len, l]
    quad([P(p, s, wave(p)), P(q, s, wave(q)), P(q, r, wave(q)), P(p, r, wave(p))], [u(p, s), u(q, s), u(q, r), u(p, r)], 0)
    quad([P(p, s, 0), P(q, s, 0), P(q, r, 0), P(p, r, 0)], [u(p, s), u(q, s), u(q, r), u(p, r)], 0)
    for (const [k, other] of [[s, sm - (r - s)], [r, sm + (r - s)]]) if (k === 0 || k === 1 || open(lm, other)) quad([P(p, k, 0), P(q, k, 0), P(q, k, wave(q)), P(p, k, wave(p))], [[p, 0], [q, 0], [q, 0.1], [p, 0.1]], 0)
  }
  for (const l of [l0, l1, ...holes.flatMap((h) => [h[0], h[1]])]) for (let j = 0; j < cuts.length - 1; j++) {
    const sm = (cuts[j] + cuts[j + 1]) / 2; if (open(l - 1e-4, sm) === open(l + 1e-4, sm) && l !== l0 && l !== l1) continue
    quad([P(l, cuts[j], 0), P(l, cuts[j + 1], 0), P(l, cuts[j + 1], wave(l)), P(l, cuts[j], wave(l))], [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], 0)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx[0]); g.computeVertexNormals()
  // smooth the waves
  const nrm = g.attributes.normal, key = new Map(), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const n = [nrm.getX(i), nrm.getY(i), nrm.getZ(i)], k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join(); (key.get(k) ?? key.set(k, []).get(k)).push([i, n]) }
  for (const list of key.values()) { const out = list.map(([, n]) => { const s = [0, 0, 0]; for (const [, m] of list) if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0.5) for (let q = 0; q < 3; q++) s[q] += m[q]; const l = Math.hypot(...s); return s.map((v) => v / l) }); list.forEach(([i], q) => nrm.setXYZ(i, ...out[q])) }
  return put(into, g, card(kind, 0.4)[0], kind)
}
// Contour sheets. edge(k, x) = front z of sheet k; everything behind it is card.
export function contours(into, { x0, x1, back, front, from, to, t = 0.3, edge, kind = 'grey', holes = () => [] }) {
  for (let k = from; k < to; k++) {
    const pts = [[x0, back]], n = 140; let some = false
    const line = []
    for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), z = Math.max(back, Math.min(front, edge(k, x))); if (z > back + 0.02) some = true; line.push([x, z]) }
    if (!some) continue
    const shape = [[x1, back], [x0, back], ...line].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4)
    const m = floor(into, (k + 1) * t, shape, holes(k), { t: t * 0.985, kind }); m.position.x += (rnd() - 0.5) * 0.03; m.position.z += (rnd() - 0.5) * 0.03
  }
}
// A tree: rounds of card on a stick
export function tree(into, x, y, z, h = 5, r = 1.5, kind = 'white', n = 9) {
  rod(into, [x, y - 0.1, z], [x, y + h, z], 0.05)
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), rr = r * (0.42 + 0.62 * Math.sin(Math.PI * (0.16 + f * 0.74))), pts = [], w = 0.05 + rnd() * 0.03, a0 = rnd() * 6
    for (let j = 0; j < 60; j++) { const a = j / 60 * Math.PI * 2, q = rr * (1 + w * Math.sin(a * 3 + a0)); pts.push([Math.cos(a) * q, Math.sin(a) * q]) }
    const m = floor(into, y + h * (0.3 + 0.67 * f), pts, [], { t: 0.09, kind }); m.position.x = x; m.position.z = z; for (const c of m.children) c.userData.soft = true; m.rotation.x += (rnd() - 0.5) * 0.07; m.rotation.y = (rnd() - 0.5) * 0.07
  }
}
// A person cut from card: no face, 1.7 m
const BODY = [[-0.13, 0], [-0.02, 0], [0.02, 0.78], [0.06, 0], [0.18, 0], [0.17, 0.85], [0.23, 1.3], [0.19, 1.43], [0.05, 1.47], [0.05, 1.52]]
export function person(into, x, y, z, { turn = 0, h = 1, kind = 'dark' } = {}) {
  const head = Array.from({ length: 15 }, (_, i) => { const a = -1.1 + i / 14 * (Math.PI + 2.2); return [Math.cos(a) * 0.115, 1.63 + Math.sin(a) * 0.125] })
  const pts = [...BODY, ...head, [-0.05, 1.52], [-0.05, 1.47], [-0.18, 1.43], [-0.23, 1.28], [-0.16, 0.85]].map(([a, b]) => [a * h * 1.12, b * h])
  const g = new THREE.Group(); const m = board(g, pts, [], 0.06, kind); m.position.z = -0.03; g.position.set(x, y, z); g.rotation.y = turn; into.add(g); return g
}
// furniture in white card
export const bed = (g, x, y, z, w = 1.6, l = 2.1, dir = 'z') => { const [a, b] = dir === 'z' ? [w, l] : [l, w]; box(g, x, y, z, x + a, y + 0.42, z + b); dir === 'z' ? box(g, x + 0.1, y + 0.42, z + 0.1, x + a - 0.1, y + 0.54, z + 0.5) : box(g, x + 0.1, y + 0.42, z + 0.1, x + 0.5, y + 0.54, z + b - 0.1) }
export const table = (g, x, y, z, a = 2, b = 0.95, h = 0.74) => { box(g, x, y + h - 0.07, z, x + a, y + h, z + b); for (const [p, q] of [[0.08, 0.08], [a - 0.16, 0.08], [0.08, b - 0.16], [a - 0.16, b - 0.16]]) box(g, x + p, y, z + q, x + p + 0.08, y + h - 0.07, z + q + 0.08) }
export const chair = (g, x, y, z, turn = 0) => { const c = new THREE.Group(); box(c, -0.21, 0.38, -0.21, 0.21, 0.45, 0.21); box(c, -0.21, 0.45, -0.21, 0.21, 0.86, -0.16); box(c, -0.21, 0, -0.21, -0.15, 0.38, 0.21); box(c, 0.15, 0, -0.21, 0.21, 0.38, 0.21); c.position.set(x, y, z); c.rotation.y = turn; g.add(c) }
export const sofa = (g, x, y, z, a = 2.2, turn = 0) => { const c = new THREE.Group(); box(c, 0, 0.05, 0, a, 0.42, 0.9); box(c, 0, 0.42, 0, a, 0.8, 0.2); box(c, 0, 0.42, 0.2, 0.16, 0.6, 0.9); box(c, a - 0.16, 0.42, 0.2, a, 0.6, 0.9); c.position.set(x, y, z); c.rotation.y = turn; g.add(c) }
export { THREE, mix }
