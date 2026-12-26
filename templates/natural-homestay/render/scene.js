// The window: a clay-plastered wall, a deep opening, a timber sill, louvred shutters. Lengths in centimetres.
// window.html?hour=dawn&frame=wide|tall&shutters=open|closed|none&pass=color|mask
import * as THREE from 'three'
import { WebGLPathTracer, PhysicalCamera } from 'three-gpu-pathtracer'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

window.log = []; window.gpu = 'starting'
addEventListener('error', (e) => { window.log.push(e.message); window.gpu = e.message; window.done = 'x,' })
addEventListener('unhandledrejection', (e) => { window.log.push(String(e.reason?.stack ?? e.reason)); window.done = 'x,' })
const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d)
const hour = q.get('hour') ?? 'morning', tall = q.get('frame') === 'tall', state = q.get('shutters') ?? 'open', mask = q.get('pass') === 'mask'
const props = q.get('props') !== '0'

// ---- frame: how much wall the picture shows, and where the window sits in it
export const W = 160, H = 165, DEEP = 30, HALF = W / 2
const empty = q.get('empty') === '1'                                     // only the wall and its patch of sun, for the other pages
const view = empty ? { w: 330, h: 124, d: 466, cx: -128, cy: -8 } : tall ? { w: 206, h: 218, d: 560, cx: 0, cy: 0 + 9 } : { w: 400, h: 250, d: 466, cx: -84, cy: -7 }
const px = num('px', tall ? 1000 : 2000), pw = Math.round(px), ph = Math.round(px * view.h / view.w)
const OFF = new THREE.Vector3(700, 700, 700)                              // the tracer dislikes surfaces near zero

let seed = 11
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j); return mix(mix(hash(i, j, z), hash(i + 1, j, z), u), mix(hash(i, j + 1, z), hash(i + 1, j + 1, z), u), v) * 2 - 1 }
const fbm = (x, y, z, o = 5) => { let a = 0, w = 0.5; for (let k = 0; k < o; k++) { a += w * noise(x, y, z + k); x *= 2.03; y *= 2.03; w *= 0.5 } return a }

const HOURS = {
  //          sky from outside      room fill        sun: colour, power, azimuth, height   patch on the wall
  dawn:      { sky: [0.42, 0.46, 0.54], low: [0.55, 0.46, 0.40], out: 1.0, fill: [0.27, 0.30, 0.37], sun: null, patch: null, e: 1.0 },
  morning:   { sky: [0.80, 0.86, 0.95], low: [0.90, 0.80, 0.62], out: 1.15, fill: [0.40, 0.39, 0.38], sun: [[1, 0.82, 0.58], 4.6, -38, 24], patch: [[1, 0.76, 0.50], 0.42, -112, 10, 0.55], e: 1.0 },
  noon:      { sky: [0.70, 0.84, 1.05], low: [0.62, 0.74, 0.52], out: 1.35, fill: [0.42, 0.43, 0.44], sun: [[1, 0.95, 0.86], 5.0, -8, 58], patch: [[1, 0.88, 0.70], 0.36, -120, -84, 0.2], e: 1.0 },
  afternoon: { sky: [0.88, 0.80, 0.66], low: [0.86, 0.72, 0.42], out: 1.2, fill: [0.40, 0.355, 0.30], sun: [[1, 0.76, 0.42], 5.0, 40, 28], patch: [[1, 0.66, 0.30], 0.46, -196, -70, -0.5], e: 1.0 },
  sunset:    { sky: [0.62, 0.34, 0.36], low: [1.10, 0.48, 0.22], out: 1.0, fill: [0.27, 0.20, 0.22], sun: [[1, 0.42, 0.14], 3.0, 47, 9], patch: [[1, 0.34, 0.12], 0.34, -206, -8, -0.8], e: 1.0 },
  night:     { sky: [0.030, 0.050, 0.095], low: [0.03, 0.045, 0.07], out: 1.0, fill: [0.25, 0.170, 0.115], sun: null, patch: null, lamp: true, e: 1.0 },
}
const T = HOURS[hour]; if (empty) T.patch = [[1, 0.66, 0.30], 0.46, -40, 0, -0.5]

const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = fn(x / w, y / h, x, y), i = (y * w + x) * 4; d.data[i] = p[0]; d.data[i + 1] = p[1]; d.data[i + 2] = p[2]; d.data[i + 3] = 255 } g.putImageData(d, 0, 0); return c }
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t }
const normals = (n, height, k) => { const h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x / n, y / n); const at = (x, y) => h[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)]; return tex(canvas(n, n, (u, v, x, y) => { const a = (at(x - 1, y) - at(x + 1, y)) * k, b = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(a, b, 1); return [(a / l * 0.5 + 0.5) * 255, (b / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255] }), false) }

const scene = new THREE.Scene(), root = new THREE.Group(); root.position.copy(OFF); scene.add(root)
const add = (geo, mat, fn) => { const m = new THREE.Mesh(geo, mat); fn?.(m); root.add(m); return m }
const solid = (hex, rough = 0.6, more = {}) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex), roughness: rough, metalness: 0, ...more })

// ---- wall: one sheet with a hole, trowelled clay plaster, soft round edges
const WALLW = 620, WALLH = 460, wallAt = (x, y) => [x / WALLW + 0.5, y / WALLH + 0.5]
const trowel = (x, y) => fbm(x * 0.018 + fbm(x * 0.02, y * 0.02, 3) * 1.4, y * 0.035, 1, 5) * 1.0 + fbm(x * 0.09, y * 0.16, 7, 4) * 0.34 + Math.abs(fbm(x * 0.03, y * 0.05, 13, 4)) * 0.7
const clay = canvas(2048, 1520, (u, v) => {
  const x = (u - 0.5) * WALLW, y = (0.5 - v) * WALLH, t = trowel(x, y), m = fbm(x * 0.012, y * 0.012, 21, 5), s = noise(x * 2.3, y * 2.3, 31) * 0.5 + noise(x * 1.1, y * 1.1, 33) * 0.5
  const k = 1 + t * 0.10 + m * 0.30 + s * 0.03
  return [Math.min(255, 172 * k), Math.min(255, 108 * k * (1 - m * 0.06)), Math.min(255, 86 * k * (1 - m * 0.12))]
})
const wallMap = tex(clay), wallNor = normals(2048, (u, v) => trowel((u - 0.5) * WALLW, (0.5 - v) * WALLH) * 1.0 + noise((u - 0.5) * WALLW * 1.6, v * WALLH * 1.6, 41) * 0.035, 9)
const wallMat = new THREE.MeshPhysicalMaterial({ map: wallMap, normalMap: wallNor, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.94 })
if (T.patch) { // sun from the room's other window, with its bars and a few leaves; painted as light on the plaster
  const [c, power, cx, cy, skew] = T.patch
  const leaf = Array.from({ length: 26 }, () => [mix(-50, 62, rnd()), mix(-10, 78, rnd()), mix(5, 13, rnd()), rnd() * 6.3]).filter(([a, b]) => a + b * 0.7 > 38)
  const lit = document.createElement('canvas'); lit.width = 1024; lit.height = 760; const g = lit.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 760)
  const s = 1024 / WALLW; g.filter = `blur(${2.6 * s}px)`; g.setTransform(s, 0, -skew * s, -s, 512, 380); g.translate(cx + skew * -cy * 0, cy); g.fillStyle = '#fff'
  for (const [x, y] of [[-48, 4], [3, 4], [-48, -62], [3, -62]]) g.fillRect(x, y, 45, 60)
  g.fillStyle = '#000'; for (const [x, y, r, a] of leaf) { g.beginPath(); g.ellipse(x, y, r, r * 0.42, a, 0, 7); g.fill() }
  const m = g.getImageData(0, 0, 1024, 760).data
  wallMat.emissive = new THREE.Color(1, 1, 1).multiplyScalar(1); wallMat.emissiveIntensity = power
  const base = clay.getContext('2d').getImageData(0, 0, 2048, 1520).data
  wallMat.emissiveMap = tex(canvas(1024, 760, (u, v, x, y) => { const k = Math.pow(m[(y * 1024 + x) * 4] / 255, 0.6), i = (y * 2 * 2048 + x * 2) * 4, b = (1 + trowel((u - 0.5) * WALLW, (0.5 - v) * WALLH) * 0.16) * k; return [0, 1, 2].map((n) => Math.min(255, base[i + n] * b * Math.pow(c[n], 0.45))) }))
}
const R = 3.2, wall = new THREE.Shape(); wall.moveTo(-WALLW / 2, -WALLH / 2); wall.lineTo(WALLW / 2, -WALLH / 2); wall.lineTo(WALLW / 2, WALLH / 2); wall.lineTo(-WALLW / 2, WALLH / 2)
const hole = new THREE.Path(), a = HALF, b = H / 2; hole.moveTo(-a, -b); hole.lineTo(-a, b); hole.lineTo(a, b); hole.lineTo(a, -b); if (!empty) wall.holes.push(hole)
const wallGeo = new THREE.ExtrudeGeometry(wall, { depth: DEEP - R, bevelEnabled: true, bevelThickness: R, bevelSize: R, bevelOffset: -R, bevelSegments: 6, curveSegments: 4 })
{ const p = wallGeo.attributes.position, uv = wallGeo.attributes.uv; for (let i = 0; i < p.count; i++) { const n = wallGeo.attributes.normal; let x = p.getX(i), y = p.getY(i); if (Math.abs(n.getZ(i)) < 0.5) { if (Math.abs(n.getX(i)) > 0.5) x += p.getZ(i); else y += p.getZ(i) } uv.setXY(i, ...wallAt(x, y)) } }
add(wallGeo, wallMat, (m) => { m.position.z = -DEEP })

// ---- sill and outer frame
const grain = (u, v, k) => { const x = u * 9 + fbm(u * 3, v * 3, k) * 0.35, y = v * 3; const ring = Math.sin((y * 3.2 + fbm(u * 1.6, v * 5, k + 2) * 2.4) * 6.3), fine = fbm(x * 1.2, v * 210, k + 5, 3); return ring * 0.16 + fine * 0.5 + fbm(u * 4, v * 22, k + 9, 3) * 0.45 }
const oak = tex(canvas(2048, 512, (u, v) => { const g = grain(u, v, 3), k = 1 + g * 0.42; return [Math.min(255, 158 * k), Math.min(255, 112 * k), Math.min(255, 70 * k)] }))
const oakMat = solid('#ffffff', 0.55, { map: oak, clearcoat: 0.12, clearcoatRoughness: 0.5 })
const SILL = -b + 4.5
if (!empty) add(new RoundedBoxGeometry(W + 22, 5, DEEP + 12, 5, 1.1), oakMat, (m) => { const uv = m.geometry.attributes.uv, p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 190 + 0.5, (p.getZ(i) + p.getY(i)) / 60 + 0.5); m.position.set(0, SILL - 2.5, -DEEP + (DEEP + 12) / 2 - 1) })
const FERN = '#5c8a66', green = solid(FERN, 0.42, { clearcoat: 0.25, clearcoatRoughness: 0.35 })
const F = 5.5, box = (w, h, d, x, y, z, mat, r = 0.5) => !empty && add(new RoundedBoxGeometry(w, h, d, 3, r), mat, (m) => m.position.set(x, y, z))
box(F, H, 7, -a + F / 2, 0, -DEEP + 3.5, green); box(F, H, 7, a - F / 2, 0, -DEEP + 3.5, green); box(W, F, 7, 0, b - F / 2, -DEEP + 3.5, green); box(W, 3, 7, 0, SILL + 1.5, -DEEP + 3.5, green)

// ---- shutters: two louvred leaves, hinged on the wall face, opening into the room
export const OPEN = [112, 104]
const paint = solid(FERN, 0.44, { clearcoat: 0.22, clearcoatRoughness: 0.4 }), iron = solid('#191b1a', 0.45, { metalness: 0.6 })
function leafGeo() {
  const w = HALF - 0.6, h = H - 5.5, t = 3.4, s = 7.2, parts = [], put = (gw, gh, gd, x, y, z, r = 0.35, rx = 0) => { const g = new RoundedBoxGeometry(gw, gh, gd, 3, r); if (rx) g.rotateX(rx); g.translate(x, y, z); parts.push(g) }
  put(s, h, t, s / 2, 0, 0); put(s, h, t, w - s / 2, 0, 0); put(w, 8.5, t, w / 2, h / 2 - 4.25, 0); put(w, 11, t, w / 2, -h / 2 + 5.5, 0); put(w, 7, t, w / 2, -4, 0)
  const slats = (y0, y1) => { const n = Math.round((y1 - y0) / 5.4), p = (y1 - y0) / n; for (let i = 0; i < n; i++) put(w - 2 * s + 1, 7.2, 0.8, w / 2, y0 + (i + 0.5) * p, 0, 0.3, -0.72) }
  slats(-h / 2 + 11, -7.5); slats(-0.5, h / 2 - 8.5)
  return mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g))
}
if (state !== 'none' && !empty) {
  const g = leafGeo()
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * a, 2.6, 0); pivot.scale.x = 1; root.add(pivot)
    const angle = state === 'closed' ? 0 : (tall ? 101 : side < 0 ? OPEN[0] : OPEN[1])
    const m = new THREE.Mesh(side < 0 ? g : g.clone().rotateY(Math.PI), paint); if (side > 0) m.geometry.rotateY(0); pivot.add(m); pivot.rotation.y = side * angle * Math.PI / 180
    for (const y of [-52, 52]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 9, 20), iron); k.position.set(side * -0.2, y, 1.6); pivot.add(k) }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.38, 12, 36), iron); ring.position.set(-side * (HALF - 4.2), -4, 2.4); pivot.add(ring)
  }
}

// ---- what a guest finds on the sill at that hour
const lathe = (pts, mat, x, z, seg = 72) => add(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(90).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), seg), mat, (m) => m.position.set(x, SILL, z))
const glaze = (hex) => solid(hex, 0.28, { clearcoat: 0.7, clearcoatRoughness: 0.12, side: THREE.DoubleSide })
const tube = (pts, r, mat) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, r, 14), mat)
const cup = (x, z, col, s = 1, drink) => {
  lathe([[0, 0.5], [3 * s, 0.4], [3.6 * s, 1.2], [4.3 * s, 4], [4.5 * s, 8.6 * s], [4.2 * s, 8.7 * s], [4 * s, 4], [3 * s, 1.6], [0, 1.4]], glaze(col), x, z)
  tube([[x + 4.2 * s, SILL + 7.2 * s, z], [x + 7.2 * s, SILL + 7 * s, z], [x + 7.0 * s, SILL + 3.2 * s, z], [x + 4.1 * s, SILL + 2.8 * s, z]], 0.62 * s, glaze(col))
  if (drink) add(new THREE.CircleGeometry(4.1 * s, 48), solid(drink, 0.08), (m) => { m.rotation.x = -Math.PI / 2; m.position.set(x, SILL + 7.4 * s, z) })
}
const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 1, ior: 1.48, thickness: 0.2 })
const X = tall ? 4 : 6
const before = new Set(root.children)
if (props && !empty) ({
  dawn() { // tea
    const pot = glaze('#dfe5e1'); const x = X + 30, z = -12
    lathe([[0, 0.3], [6, 0.3], [9.6, 5], [10, 9], [7.4, 14], [5, 15.6], [4.9, 16.2]], pot, x, z); lathe([[5.4, 16], [4.6, 17.4], [1.6, 18.4], [0.9, 19], [1.5, 20.2], [0, 21]], pot, x, z)
    tube([[x - 8.6, SILL + 6, z], [x - 13, SILL + 8, z], [x - 15, SILL + 13, z], [x - 17.4, SILL + 15, z]], 1.35, pot); tube([[x + 7.6, SILL + 13.4, z], [x + 14, SILL + 14, z], [x + 15, SILL + 8, z], [x + 9, SILL + 5, z]], 0.8, pot)
    cup(X + 3, -6, '#b9603f', 1, '#7a3a12')
  },
  morning() { // breakfast
    const x = X + 34, z = -8; lathe([[0, 0.3], [4.6, 0.4], [4.4, 1], [1.5, 2.4], [1.4, 4], [3.6, 6.4], [3.9, 9], [3.5, 9], [3.1, 6.6], [0, 5.4]], glaze('#e4e8e2'), x, z)
    lathe([[0, 5.6], [2.6, 6.4], [3.45, 9.2], [2.9, 12.4], [1.4, 14.2], [0, 14.6]], solid('#c98d63', 0.6), x, z)
    cup(X + 10, -9, '#e4e8e2', 1.08, '#2a140a')
    const jar = [[0, 0.3], [4.6, 0.3], [5, 1.2], [5, 8.4], [4.2, 9.8], [4.2, 11.4]]; lathe(jar, solid('#c97a12', 0.05, { transmission: 0.85, ior: 1.45, attenuationColor: new THREE.Color('#e08a10'), attenuationDistance: 5 }), x + 17, z - 5); lathe([[4.6, 11], [4.6, 13], [4.3, 13.4], [0, 13.5]], solid('#dfe5e1', 0.5), x + 17, z - 5)
  },
  noon() { // out for the day: flask and folded map
    const x = X + 42, z = -11, f = solid('#b9603f', 0.36, { clearcoat: 0.3 }); lathe([[0, 0.2], [4.6, 0.2], [5, 0.8], [5, 18], [4.6, 20.6], [2.9, 23], [2.8, 24.4]], f, x, z); lathe([[3.3, 24.2], [3.3, 28.4], [2.9, 29], [0, 29]], solid('#20302a', 0.5), x, z); tube([[x - 2.6, SILL + 28.6, z], [x - 2.4, SILL + 32, z], [x + 2.4, SILL + 32, z], [x + 2.6, SILL + 28.6, z]], 0.45, iron)
    const c = canvas(1024, 512, (u, v) => { const h = fbm(u * 4 + 3, v * 2.2, 77, 3) * 11, l = Math.abs(h - Math.round(h)), line = step(0.02, 0.07, l / Math.max(0.35, 1)), r = Math.abs(v - 0.5 - 0.2 * Math.sin(u * 7) - 0.03 * Math.sin(u * 23)); const p = r < 0.02 ? [70, 128, 158] : h > 0.3 ? [168, 196, 150] : [226, 230, 214]; return p.map((n, i) => n * mix([0.62, 0.5, 0.42][i], 1, line)) })
    const g = new THREE.BufferGeometry(), pos = [], uv = [], n = 6; for (let i = 0; i < n; i++) { const p = (k) => [k * 5.2, 0, k % 2 ? 2.2 : -0.8], A = p(i), B = p(i + 1), q4 = [[A, 0], [B, 0], [B, 1], [A, 0], [B, 1], [A, 1]]; for (const [P, t] of q4) { pos.push(P[0], t * 21, P[2] - t * 3); uv.push(P[0] / (n * 5.2), t) } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
    add(g, new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.85, side: THREE.DoubleSide }), (m) => { m.position.set(X - 2, SILL + 0.1, -9); m.rotation.y = 0.12 })
  },
  afternoon() { // the key to your room, on its wooden tag, against a jug
    const x = X + 34, z = -14, j = glaze('#dfe5e1'); lathe([[0, 0.3], [6, 0.3], [8.4, 4], [8.8, 9], [6, 15], [4.6, 19], [5.6, 22.6], [5.2, 22.6], [4.2, 19]], j, x, z); tube([[x + 5, SILL + 20.4, z], [x + 12, SILL + 20, z], [x + 13, SILL + 11, z], [x + 8.4, SILL + 7, z]], 0.95, j)
    const s = new THREE.Shape(); s.absellipse(0, 0, 5.4, 9, 0, Math.PI * 2); const o = new THREE.Path(); o.absellipse(0, 6.4, 0.9, 0.9, 0, Math.PI * 2); s.holes.push(o)
    const lean = new THREE.Group(); lean.position.set(x - 6, SILL + 9.0, z + 11.4); lean.rotation.set(-0.2, 0.1, 0.12); root.add(lean); const tg = new THREE.ExtrudeGeometry(s, { depth: 1, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 4, curveSegments: 40 }); { const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) / 40, uv.getX(i) / 40) } lean.add(new THREE.Mesh(tg, oakMat))
    const brass = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.83, 0.58, 0.24), metalness: 1, roughness: 0.24 }), key = new THREE.Group(); key.position.set(x - 22, SILL + 0.7, z + 12); key.rotation.set(-Math.PI / 2 + 0.55, 0, 0.5); root.add(key)
    const kb = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.55, 16, 48), brass); kb.position.y = 8.6; const ks = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 9.5, 24), brass); ks.position.y = 1.6; key.add(kb, ks); for (const [y, l] of [[-2.4, 2.6], [-0.6, 1.9]]) { const t = new THREE.Mesh(new RoundedBoxGeometry(l, 1.1, 0.6, 3, 0.15), brass); t.position.set(l / 2, y, 0); key.add(t) }
    tube([[x - 7, SILL + 15.6, z + 11.6], [x - 13, SILL + 14, z + 14], [x - 18, SILL + 9, z + 13], [x - 19.4, SILL + 6.2, z + 10]], 0.22, solid('#8d3f28', 0.8))
  },
  sunset() { // dinner
    const x = X + 30, z = -9; for (const [i, c] of [['0', '#dfe5e1'], ['1', '#b9603f'], ['2', '#dfe5e1']]) lathe([[0, 0.3], [4.4, 0.3], [4.6, 1.2], [10.4, 6.6], [10.9, 8.2], [10.4, 8.2], [4.4, 2], [0, 1.8]].map(([r, y]) => [r, y + i * 3]), glaze(c), x, z)
    const wine = (wx, wz) => { lathe([[0, 0.25], [4, 0.3], [3.8, 0.7], [0.6, 1.2], [0.45, 5], [0.5, 9.4], [2.6, 11], [4.5, 14.5], [4.4, 18.5], [3.7, 22.4], [3.55, 22.4], [4.2, 18.5], [4.3, 14.6], [2.4, 11.5], [0, 10.6]], glass, wx, wz); lathe([[0, 10.8], [2.35, 11.7], [4.1, 14.6], [4.12, 15.2], [0, 15.2]], solid('#4a0710', 0.03, { transmission: 0.6, ior: 1.34, attenuationColor: new THREE.Color('#8a1020'), attenuationDistance: 4 }), wx, wz) }
    wine(x - 22, -11); wine(x + 20, -15)
  },
  night() { // the lamp
    const x = X + 34, z = -10, met = solid('#5c8a66', 0.35, { clearcoat: 0.5 }); lathe([[0, 0.2], [7.4, 0.2], [7.8, 1.2], [6.4, 2.4], [6.8, 5], [5.4, 7.4], [3.2, 8], [3.4, 9.6], [4.4, 10]], met, x, z)
    lathe([[4, 10], [5.8, 13], [6, 17], [4.4, 22], [3.5, 27.5], [3.36, 27.5], [4.24, 22], [5.84, 17], [5.6, 13], [3.9, 10.2]], glass, x, z)
    const fl = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0, 0], [1.1, 1], [1.35, 2.4], [0.7, 5], [0, 7.4]].map((p) => new THREE.Vector2(...p))).getPoints(30), 24), new THREE.MeshStandardMaterial({ color: 0, emissive: new THREE.Color(1, 0.55, 0.16), emissiveIntensity: 9 })); fl.position.set(x, SILL + 11.4, z); root.add(fl)
    cup(X + 6, -7, '#dfe5e1', 1, '#5a2a10')
    // the lamp's own glow comes from a point beside the chimney, so the glass does not make noise of it
    for (const [dx, dy, dz, p] of [[0, 20, 13, 1], [-9, 16, 8, 0.5]]) { const l = new THREE.PointLight(new THREE.Color(1, 0.58, 0.27), 2600 * p, 0, 2); l.position.set(x + dx, SILL + dy, z + dz); root.add(l) }
  },
})[hour]()
{ const g = new THREE.Group(), k = 1.42, c = [X + 24, SILL, -7]; for (const o of [...root.children]) if (!before.has(o)) g.add(o); g.scale.setScalar(k); g.position.set(...c.map((v) => v * (1 - k))); root.add(g) }

// ---- light from outside (behind the wall) and from the room
{
  const w = 512, h = 256, d = new Float32Array(w * h * 4), v = new THREE.Vector3()
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const phi = ((x + 0.5) / w - 0.5) * 2 * Math.PI, th = (0.5 - (y + 0.5) / h) * Math.PI; v.set(Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi))
    const o = step(0.05, -0.05, v.z), up = step(-0.1, 0.5, v.y), ground = step(0.02, -0.06, v.y)
    const s = [0, 1, 2].map((k) => mix(mix(T.low[k], T.sky[k], up), [0.10, 0.16, 0.05][k] * T.out * (hour === 'night' ? 0.05 : 0.9), ground) * T.out * 1.5)
    const r = [0, 1, 2].map((k) => T.fill[k] * (0.72 + (T.lamp ? -0.9 : T.sun?.[2] > 0 ? 0.5 : -0.5) * v.x + 0.35 * v.y)), q4 = ((h - 1 - y) * w + x) * 4
    for (let k = 0; k < 3; k++) d[q4 + k] = Math.max(0.0005, mix(r[k], s[k], o)); d[q4 + 3] = 1
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true
  scene.environment = t; scene.background = t
}
if (T.sun) { const [c, p, az, el] = T.sun, rad = Math.PI / 180; for (let i = 0; i < 5; i++) { const l = new THREE.DirectionalLight(new THREE.Color(...c), p / 5), A = (az + (rnd() - 0.5) * 1.6) * rad, E = (el + (rnd() - 0.5) * 1.6) * rad; l.position.copy(OFF).add(new THREE.Vector3(Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E)).multiplyScalar(300)); l.target.position.copy(OFF); scene.add(l, l.target) } }

const camera = new PhysicalCamera(2 * Math.atan(view.h / 2 / view.d) * 180 / Math.PI, pw / ph, 1, 9000)
camera.position.set(view.cx, view.cy, view.d).add(OFF); camera.lookAt(view.cx + OFF.x, view.cy + OFF.y, OFF.z); camera.fStop = 1e6; camera.updateMatrixWorld()

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(1); document.body.append(renderer.domElement); renderer.toneMapping = THREE.NoToneMapping
async function start() {
  if (mask) { // white where the view shows
    const k = 2; renderer.setSize(pw * k, ph * k); scene.environment = null; scene.background = new THREE.Color(0xffffff); const black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }); scene.traverse((o) => { if (o.isMesh) o.material = black }); scene.traverse((o) => { if (o.isLight) o.visible = false }); renderer.render(scene, camera); window.gpu = 'mask'; window.done = renderer.domElement.toDataURL('image/png'); return
  }
  // the view itself, far behind, so that glass bends it
  const img = await new THREE.TextureLoader().loadAsync(q.get('view')); img.colorSpace = THREE.SRGBColorSpace
  const far = 2600, k = (view.d + far) / (view.d + DEEP), ow = W * 1.10 * k, back = new THREE.Mesh(new THREE.PlaneGeometry(ow, ow), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: img, emissiveIntensity: 1 }))
  back.position.set(view.cx + (0 - view.cx) * k, view.cy + (0 - view.cy) * k, -far); root.add(back)
  renderer.setSize(pw, ph); renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = T.e * num('e', 1)
  const pt = new WebGLPathTracer(renderer); pt.bounces = 6; pt.transmissiveBounces = 10; pt.filterGlossyFactor = 0.4; pt.tiles.set(3, 3); pt.textureSize.set(2048, 2048); pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 1; pt.rasterizeScene = false; pt.dynamicLowRes = false; pt.renderToCanvas = false
  scene.updateMatrixWorld(true); pt.setScene(scene, camera)
  const N = num('n', 60), until = performance.now() + num('t', 100) * 1000, g = renderer.getContext()
  const go = () => { for (let i = 0; i < 9; i++) pt.renderSample(); g.finish(); window.gpu = Math.floor(pt.samples) + ' samples'; if (pt.samples < N && performance.now() < until) return setTimeout(go, 0); pt.renderToCanvas = true; pt.pausePathTracing = true; pt.renderSample(); window.done = renderer.domElement.toDataURL('image/png') }
  go()
}
start()
