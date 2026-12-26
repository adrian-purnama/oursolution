// Shapes, stones, velvet and light for the renders. All lengths in millimetres.
import * as THREE from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js'

let seed = 7
export const reseed = (n) => { seed = n }
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a, b, t) => a + (b - a) * t
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h) }
export const smax = (a, b, k) => -smin(-a, -b, k)
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
export const noise = (x, y, z) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k)
  const a = (c) => mix(mix(hash(i, j, k + c), hash(i + 1, j, k + c), u), mix(hash(i, j + 1, k + c), hash(i + 1, j + 1, k + c), u), v)
  return mix(a(0), a(1), w) * 2 - 1
}
// 2D rounded box
export const rbox = (x, y, a, b, r) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r; return Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - r }

// A distance function becomes a mesh with its true normals, so polished metal
// reflects cleanly. box = [min, max], h = cell size.
export function mesh(f, box, h = 0.1) {
  const [lo, hi] = box, B = 8, pos = [], nor = []
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h / B))
  const e = 0.004, half = B * h / 2, reach = half * 1.7321 * 1.25 + h
  const V = new Float64Array(9 * 9 * 9)
  const C = [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]]
  const E = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]
  for (let bz = 0; bz < n[2]; bz++) for (let by = 0; by < n[1]; by++) for (let bx = 0; bx < n[0]; bx++) {
    const ox = lo[0] + bx * B * h, oy = lo[1] + by * B * h, oz = lo[2] + bz * B * h
    if (Math.abs(f(ox + half, oy + half, oz + half)) > reach) continue
    for (let k = 0; k < 9; k++) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) V[i + 9 * (j + 9 * k)] = f(ox + i * h, oy + j * h, oz + k * h)
    for (let k = 0; k < B; k++) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
      const v = C.map(([a, b, c]) => V[i + a + 9 * (j + b + 9 * (k + c))])
      let c = 0
      for (let q = 0; q < 8; q++) if (v[q] < 0) c |= 1 << q
      if (!edgeTable[c]) continue
      const at = E.map(([a, b]) => {
        if ((v[a] < 0) === (v[b] < 0)) return null
        const t = v[a] / (v[a] - v[b]); return [0, 1, 2].map((q) => mix(C[a][q], C[b][q], t))
      })
      for (let q = c * 16; triTable[q] !== -1; q += 3) {
        const tri = [triTable[q], triTable[q + 1], triTable[q + 2]].map((s) => at[s]).map((p) => {
          let x = ox + (i + p[0]) * h, y = oy + (j + p[1]) * h, z = oz + (k + p[2]) * h, g
          for (let s = 0; s < 2; s++) {
            g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]
            const l = Math.hypot(...g) || 1; g = g.map((w) => w / l)
            const d = clamp(f(x, y, z), -h, h) * 0.9; x -= g[0] * d; y -= g[1] * d; z -= g[2] * d
          }
          return [x, y, z, ...g]
        })
        const [a, b, d] = tri
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
        const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
        if (Math.hypot(...m) < 1e-9) continue
        const out = m[0] * a[3] + m[1] * a[4] + m[2] * a[5] < 0 ? [a, d, b] : [a, b, d]
        for (const p of out) { pos.push(p[0], p[1], p[2]); nor.push(p[3], p[4], p[5]) }
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2))
  return g
}

// A cut stone is what is left between flat planes [nx,ny,nz,d] (n.p <= d).
function hull(planes) {
  const pts = []
  for (let a = 0; a < planes.length; a++) for (let b = a + 1; b < planes.length; b++) for (let c = b + 1; c < planes.length; c++) {
    const [A, B, C] = [planes[a], planes[b], planes[c]]
    const x = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const bc = x(B, C), det = A[0] * bc[0] + A[1] * bc[1] + A[2] * bc[2]
    if (Math.abs(det) < 1e-7) continue
    const ca = x(C, A), ab = x(A, B)
    const p = [0, 1, 2].map((i) => (A[3] * bc[i] + B[3] * ca[i] + C[3] * ab[i]) / det)
    if (planes.every((q) => q[0] * p[0] + q[1] * p[1] + q[2] * p[2] <= q[3] + 1e-6) && !pts.some((o) => Math.hypot(o.x - p[0], o.y - p[1], o.z - p[2]) < 1e-5)) pts.push(new THREE.Vector3(...p))
  }
  const g = new ConvexGeometry(pts)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  return g
}
const plane = (az, angle, r, y) => { const s = Math.sin(angle), n = [Math.cos(az) * Math.abs(s), Math.cos(angle), Math.sin(az) * Math.abs(s)]; return [...n, Math.abs(s) * r + n[1] * y] }
const deg = Math.PI / 180

// Step cut with cut corners; a, b half sizes, girdle at y = 0.
export function stepCut(a, b, cut = 0.32) {
  const m = Math.min(a, b), planes = [[0, 1, 0, m * 0.3], [0, -1, 0, m * 1.02]]
  const crown = [[0, 0.03], [0.13, 0.16], [0.27, 0.25], [0.4, 0.3]], pav = [[0, -0.03], [0.24, -0.38], [0.52, -0.7], [1, -1.06]]
  for (let i = 0; i < 8; i++) {
    const az = i * 45 * deg, far = i % 4 === 0 ? a : i % 4 === 2 ? b : (a + b) * Math.SQRT1_2 - m * cut * 1.1
    planes.push([Math.cos(az), 0, Math.sin(az), far])
    for (const row of [crown, pav]) for (let j = 0; j < 3; j++) {
      const [e0, y0] = row[j], [e1, y1] = row[j + 1], dx = (e1 - e0) * m, dy = (y1 - y0) * m, l = Math.hypot(dx, dy), s = Math.sign(dy)
      const nr = Math.abs(dy) / l, ny = s * dx / l
      planes.push([Math.cos(az) * nr, ny, Math.sin(az) * nr, nr * (far - e0 * m) + ny * y0 * m])
    }
  }
  return hull(planes)
}
// Round brilliant of radius 1; scale it for ovals.
export function brilliant(rx, rz = rx) {
  const top = 0.02, table = 0.57, tan = Math.tan(34.5 * deg), ht = top + (1 - table) * tan
  const planes = [[0, 1, 0, ht]]
  for (let i = 0; i < 8; i++) {
    planes.push(plane(i * 45 * deg, 34.5 * deg, 1, top), plane((i + 0.5) * 45 * deg, 21 * deg, table * Math.cos(22.5 * deg), ht))
    planes.push(plane(i * 45 * deg, Math.PI - 40.9 * deg, 1, -top))
  }
  for (let i = 0; i < 16; i++) {
    planes.push(plane((i + 0.5) * 22.5 * deg, 40 * deg, 1, top), plane((i + 0.5) * 22.5 * deg, Math.PI - 42.3 * deg, 1, -top))
  }
  for (let i = 0; i < 32; i++) planes.push([Math.cos((i + 0.5) * 11.25 * deg), 0, Math.sin((i + 0.5) * 11.25 * deg), 0.998])
  const g = hull(planes); g.scale(rx, (rx + rz) / 2, rz); g.computeVertexNormals(); return g
}

// Real pile: every fibre is one thin triangle standing on the cushion.
// surface(u, v) -> {p:[x,y,z], n:[x,y,z]} or null
export function pile(surface, count, { len = 1.1, wide = 0.05, lean = [0.25, 0, 0.1], curl = 0.35, up = 0, eye } = {}) {
  const pos = new Float32Array(count * 9), nor = new Float32Array(count * 9); let c = 0
  for (let tries = 0; c < count && tries < Math.min(count * 40, 6e7) && (tries < count || c > 0); tries++) {
    const s = surface(rnd(), rnd()); if (!s) continue
    const { p, n } = s, patch = noise(p[0] * 0.16, p[2] * 0.16, 3) * 0.55 + noise(p[0] * 0.6, p[2] * 0.6, 9) * 0.3
    const d = [n[0] + lean[0] * (1 + patch * 2) + (rnd() - 0.5) * curl, n[1] + lean[1] + (rnd() - 0.5) * curl, n[2] + lean[2] * (1 + patch * 2) + patch * 0.35 + (rnd() - 0.5) * curl]
    const l = Math.hypot(...d), L = len * (0.75 + rnd() * 0.4); for (let k = 0; k < 3; k++) d[k] /= l
    const az = rnd() * 6.283, s0 = [Math.cos(az), 0, Math.sin(az)], dot = s0[0] * d[0] + s0[2] * d[2]
    const w = [s0[0] - d[0] * dot, -d[1] * dot, s0[2] - d[2] * dot], q = c * 9, N = [w[1] * d[2] - w[2] * d[1], w[2] * d[0] - w[0] * d[2], w[0] * d[1] - w[1] * d[0]]
    if (up) { const f = N[0] * n[0] + N[1] * n[1] + N[2] * n[2] < 0 ? -1 : 1; for (let k = 0; k < 3; k++) N[k] = N[k] * f * (1 - up) + n[k] * up }
    // The renderer turns the normal round on the back of a triangle, which made
    // half of a pale pile black. With `eye` every fibre shows its front.
    const s2 = eye && (w[1] * d[2] - w[2] * d[1]) * (eye.x - p[0]) + (w[2] * d[0] - w[0] * d[2]) * (eye.y - p[1]) + (w[0] * d[1] - w[1] * d[0]) * (eye.z - p[2]) > 0 ? -1 : 1
    for (let k = 0; k < 3; k++) {
      pos[q + k] = p[k] + s2 * w[k] * wide / 2; pos[q + 3 + k] = p[k] - s2 * w[k] * wide / 2; pos[q + 6 + k] = p[k] + d[k] * L
      nor[q + k] = nor[q + 3 + k] = nor[q + 6 + k] = N[k]
    }
    c++
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, c * 9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, c * 9), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c * 6), 2))
  return g
}

// The studio: soft boxes painted into an environment map.
// boxes: {az, el, w, h, i, soft, c}, degrees; base: dim surround [r,g,b] top and bottom
export function studio(boxes, base = [[0.05, 0.05, 0.055], [0.02, 0.02, 0.022]]) {
  const W = 1024, H = 512, data = new Float32Array(W * H * 4)
  const B = boxes.map((b) => {
    const d = new THREE.Vector3(Math.cos(b.el * deg) * Math.cos(b.az * deg), Math.sin(b.el * deg), Math.cos(b.el * deg) * Math.sin(b.az * deg))
    const r = new THREE.Vector3(-d.z, 0, d.x).normalize(); if (b.roll) r.applyAxisAngle(d, b.roll * deg)
    return { ...b, d, r, u: new THREE.Vector3().crossVectors(r, d), W: Math.tan(b.w / 2 * deg), H: Math.tan(b.h / 2 * deg), soft: b.soft ?? 0.12, c: b.c ?? [1, 1, 1] }
  })
  const v = new THREE.Vector3()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI, th = (0.5 - (y + 0.5) / H) * Math.PI
    v.set(Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi))
    const up = step(-0.4, 0.8, v.y), c = [0, 1, 2].map((k) => mix(base[1][k], base[0][k], up))
    for (const b of B) {
      const f = v.dot(b.d); if (f <= 0.02) continue
      const a = Math.abs(v.dot(b.r) / f) / b.W, e = Math.abs(v.dot(b.u) / f) / b.H
      const m = (1 - step(1 - b.soft, 1, a)) * (1 - step(1 - b.soft, 1, e)) * (b.fall ? mix(1, 0.45, clamp(Math.hypot(a, e))) : 1) * b.i
      if (m > 0) for (let k = 0; k < 3; k++) c[k] += m * b.c[k]
    }
    const q = (((H - 1 - y) * W) + x) * 4; data[q] = c[0]; data[q + 1] = c[1]; data[q + 2] = c[2]; data[q + 3] = 1
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType)
  t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true
  return t
}
