import * as L from './lib.js'
import * as J from './jewels.js'
import * as THREE from 'three'

const qq = new URLSearchParams(location.search)
const lin = (hex) => new THREE.Color(hex)
export const M = {
  gold: () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(1.0, 0.715, 0.37), metalness: 1, roughness: 0.045 }),
  cast: () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(0.70, 0.47, 0.27), metalness: 1, roughness: 0.46 }),
  wax: () => new THREE.MeshPhysicalMaterial({ color: lin('#46607c'), metalness: 0, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
  spinel: () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, ior: 1.72, attenuationColor: lin('#7f97c4'), attenuationDistance: 5.5 }),
  // fill: a little light of its own, for the light that real pale pile passes on
  fibre: (c = '#7a0f2c', fill = 0) => new THREE.MeshPhysicalMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: fill, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, sheen: 0.35, sheenColor: lin(c), sheenRoughness: 0.4 }),
  foam: (c = '#2c0410', fill = 0) => new THREE.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: fill, roughness: 1 }),
}
// Pale velvet. Up close its fibres are finer than a pixel, so it is a soft
// surface: a fine nap in colour and slope, broad brushed patches, a light edge.
let napMaps
function nap() {
  if (napMaps) return napMaps
  const N = 1024, h = new Float32Array(N * N), layer = (n, sx, sy, k) => {
    const a = new Float32Array(N * N); for (let i = 0; i < N * N; i++) a[i] = L.rnd() - 0.5
    for (const [r, dx, dy] of [[sx, 1, 0], [sy, 0, 1]]) for (let pass = 0; pass < 2; pass++) {
      const b = a.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0; for (let j = -r; j <= r; j++) t += b[((y + dy * j + N) % N) * N + ((x + dx * j + N) % N)]; a[y * N + x] = t / (2 * r + 1) }
    }
    let m = 0; for (const v of a) m += v * v; m = Math.sqrt(m / a.length); for (let i = 0; i < a.length; i++) h[i] += a[i] / m * k
  }
  layer(N, 1, 2, 0.6); layer(N, 2, 5, 0.5); layer(N, 9, 14, 0.35)
  const col = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)]
  const C = +(qq.get('nc') ?? 0.055), K = +(qq.get('nn') ?? 0.2)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const q = (y * N + x) * 4, v = L.clamp(0.86 * (1 + at(x, y) * C)) * 255; col[q] = col[q + 1] = col[q + 2] = v; col[q + 3] = 255
    const a = -(at(x + 1, y) - at(x - 1, y)) * K, b = -(at(x, y + 1) - at(x, y - 1)) * K, l = Math.hypot(a, b, 1)
    nor[q] = (a / l * 0.5 + 0.5) * 255; nor[q + 1] = (b / l * 0.5 + 0.5) * 255; nor[q + 2] = (1 / l * 0.5 + 0.5) * 255; nor[q + 3] = 255
  }
  napMaps = [col, nor].map((d) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t })
  return napMaps
}
const velvet = (c) => { const [map, normalMap] = nap(); return new THREE.MeshPhysicalMaterial({ color: lin(c), map, normalMap, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, sheen: 0.5, sheenColor: lin('#d5d8e0'), sheenRoughness: 0.45 }) }
// uv in millimetres / 14, and the brushed patches as vertex colours
function brushed(g, across) {
  const p = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + L.noise(x * 0.13, z * 0.13 + y * 0.1, 3) * 0.07 + L.noise(x * 0.5, z * 0.5 + y * 0.4, 9) * 0.04
    uv.setXY(i, x / 14, (across ? across(i) : z) / 14); c[i * 4] = c[i * 4 + 1] = c[i * 4 + 2] = Math.min(1, 0.93 * k); c[i * 4 + 3] = 1
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g
}
const FILL = +(new URLSearchParams(location.search).get('fill') ?? 0.14)
const add = (scene, geo, mat, fn) => { const m = new THREE.Mesh(geo, mat); fn?.(m); scene.add(m); return m }

// The tray: rounded rolls covered in pile; a ring stands in the slit between two of them.
// The slit runs along x at z = 0. Its top is at y = top.
export function tray(scene, { top = -4.6, count = 260000, half = 11, x = [-46, 34], z = [-60, 34], colour = '#7a0f2c', foam, len = 0.9, wide = 0.055, lean, curl, camera, up = 0, eye } = {}) {
  // fibres only where the camera can see them
  const view = camera && new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), at = new THREE.Vector3()
  const R = half, rise = 5.2 // superellipse roll
  const prof = (t) => { const c = Math.cos(t), s = Math.sin(t), e = 0.62; return [Math.sign(c) * Math.pow(Math.abs(c), e) * R, Math.pow(Math.abs(s), e) * rise] }
  const normal = (t) => { const [a, b] = prof(t - 0.004), [c, d] = prof(t + 0.004); const l = Math.hypot(c - a, d - b) || 1; return [(d - b) / l, -(c - a) / l] }
  const rolls = []; for (let c = -R * Math.ceil(-z[0] / R / 2) * 2 + R; c - R < z[1]; c += 2 * R) rolls.push(c)
  const sag = (px, pz) => L.noise(px * 0.05, pz * 0.05, 1) * 0.5
  const surf = (u, v) => {
    const c = rolls[Math.floor(L.rnd() * rolls.length)], t = 0.02 + v * (Math.PI - 0.04), [dz, dy] = prof(t), n = normal(t)
    const px = L.mix(x[0], x[1], u), pz = c + dz
    if (pz < z[0] || pz > z[1]) return null
    if (view) { at.set(px, top - rise + dy + sag(px, pz), pz).applyMatrix4(view); if (Math.abs(at.x) > 1.12 || Math.abs(at.y) > 1.12) return null }
    return { p: [px, top - rise + dy + sag(px, pz), pz], n: [0, Math.abs(n[1]), Math.abs(n[0]) * Math.sign(dz)] }
  }
  if (eye) { // pale: the soft surface
    const seg = 96, nx = 500, g = new THREE.PlaneGeometry(1, 1, nx, rolls.length * seg), p = g.attributes.position, run = [0], arc = []
    for (let k = 1; k <= seg; k++) { const a = prof(Math.PI * (1 - (k - 1) / seg)), b = prof(Math.PI * (1 - k / seg)); run.push(run[k - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])) }
    for (let i = 0; i < p.count; i++) {
      const row = Math.round((p.getY(i) + 0.5) * rolls.length * seg), r = Math.min(rolls.length - 1, Math.floor(row / seg)), k = row - r * seg, [dz, dy] = prof(Math.PI * (1 - k / seg))
      const px = L.mix(x[0], x[1], p.getX(i) + 0.5), pz = rolls[r] + dz; arc.push(r * 61.7 + run[k]); p.setXYZ(i, px, top - rise + dy + sag(px, pz) + len * 0.6, pz)
    }
    g.computeVertexNormals(); add(scene, brushed(g, (i) => arc[i]), velvet(colour)); return
  }
  add(scene, L.pile(surf, count, { len, wide, lean, curl, up, eye }), M.fibre(colour, eye ? FILL : 0))
  const g = new THREE.PlaneGeometry(1, 1, 40, rolls.length * 48), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const at = (p.getY(i) + 0.5) * rolls.length, r = Math.min(rolls.length - 1, Math.floor(at)), t = Math.PI - (at - r) * Math.PI, [dz, dy] = prof(t)
    const px = L.mix(x[0], x[1], p.getX(i) + 0.5), pz = rolls[r] + dz; p.setXYZ(i, px, top - rise + dy + sag(px, pz) - 0.05, pz)
  }
  g.computeVertexNormals(); const m = M.foam(foam, eye ? FILL * 2 : 0); m.side = THREE.DoubleSide; add(scene, g, m)
}
export const setStone = (scene, mat = M.spinel(), shrink = 0) => add(scene, L.stepCut(J.STONE.a, J.STONE.b, 0.36), mat, (m) => { m.position.y = J.STONE.y })
export const look = (camera, from, to, fov, f = 0, focus) => {
  camera.position.set(...from); camera.lookAt(...to); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
  const t = new THREE.Vector3(...(focus ?? to)), d = camera.getWorldDirection(new THREE.Vector3())
  camera.focusDistance = t.sub(camera.position).dot(d); if (f) camera.bokehSize = f; else camera.fStop = 1e6
}

export const SHOTS = {
  hero: { w: 1440, h: 900, e: 1.15, build({ scene, camera, opt }) {
    look(camera, opt.from?.split(',').map(Number) ?? [-26, 32, 35], opt.to?.split(',').map(Number) ?? [-11, 9.1, 1], Number(opt.fov ?? 24), 0.9, [-1, 10, 3])
    L.reseed(11); tray(scene, { camera, count: Number(opt.c ?? 2100000), len: Number(opt.len ?? 0.22), wide: Number(opt.wide ?? 0.024), up: Number(opt.up ?? 0), curl: 0.5, half: 9, x: [-60, 110], z: [-180, 27], colour: opt.col ? '#' + opt.col : '#e8173a', foam: '#3a0610', lean: [0.28, 0, 0.1] })
    const ring = new THREE.Group(); scene.add(ring)
    if (!opt.empty) { add(ring, J.colletRing(Number(opt.res ?? 0.1)), M.gold()); setStone(ring) }
    ring.rotation.set(-0.05, 0, 0.05); ring.position.y = -0.4
    // three lights, moved and dimmed per picture: k = key, s = side strip, b = back
    const light = Number(opt.l ?? 0), [key, side, back, room] = (opt.lights ?? '15,10,8,0.7').split(',').map(Number)
    scene.environment = L.studio([
      { az: 175 + light, el: 40, w: 90, h: 50, i: key, soft: 0.7, fall: 1, c: [1, 0.95, 0.88] },
      { az: 40 + light, el: 30, w: 26, h: 90, i: side, soft: 0.5, c: [0.9, 0.95, 1] },
      { az: 285, el: 62, w: 70, h: 36, i: back, soft: 0.6, c: [0.96, 0.97, 1] },
    ], [[room, room, room * 1.06], [room * 0.12, room * 0.12, room * 0.13]])
  } },

}
const IN = () => 8.1
const n3 = (t, d) => t?.split(',').map(Number) ?? d
const PEARL = '#abadb2'
const soft = (light = 0, k = 1) => L.studio([
  { az: 165 + light, el: 48, w: 90, h: 55, i: 7.5 * k, soft: 0.7, fall: 1, c: [1, 0.985, 0.96] },
  { az: 30 + light, el: 26, w: 24, h: 90, i: 5 * k, soft: 0.5, c: [0.92, 0.96, 1] },
  { az: 280, el: 60, w: 70, h: 40, i: 4 * k, soft: 0.6 },
], [[0.55, 0.56, 0.6], [0.1, 0.1, 0.11]])
const grey = (scene, camera, o = {}) => tray(scene, { camera, eye: camera.position, count: 2200000, len: +(qq.get('l') ?? 0.15), wide: +(qq.get('wi') ?? 0.026), up: +(qq.get('u') ?? 0.92), curl: +(qq.get('cu') ?? 0.5), half: 9, x: [-70, 130], z: [-216, 27], colour: PEARL, foam: PEARL, lean: [+(qq.get('le') ?? 0.28), 0, 0.1], ...o })
// A flat pad of the same velvet, top at y = 0
export function pad(scene, camera, { colour = PEARL, foam = PEARL, density = +(qq.get("d") ?? 300), x = [-120, 120], z = [-200, 60], len = +(qq.get("l") ?? 0.13), wide = +(qq.get("wi") ?? 0.024), up = +(qq.get("u") ?? 0.92), eye = camera.position } = {}) {
  if (eye) {
    const g = new THREE.PlaneGeometry(x[1] - x[0], z[1] - z[0], 480, 520); g.rotateX(-Math.PI / 2); g.translate((x[0] + x[1]) / 2, 0, (z[0] + z[1]) / 2)
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, L.noise(p.getX(i) * 0.045, p.getZ(i) * 0.045, 1) * 0.35)
    g.computeVertexNormals(); add(scene, brushed(g), velvet(colour)); return
  }
  const view = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), at = new THREE.Vector3()
  const sag = (a, b) => L.noise(a * 0.045, b * 0.045, 1) * 0.35 - len * 0.8
  // the part of the pad the camera sees, `density` fibres to the square millimetre
  const inv = view.clone().invert(), hit = [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].map(([a, b]) => {
    const d = new THREE.Vector3(a, b, 0.5).applyMatrix4(inv).sub(camera.position), t = d.y < -1e-3 ? -camera.position.y / d.y : 1e3
    return [L.clamp(camera.position.x + d.x * t, ...x), L.clamp(camera.position.z + d.z * t, ...z)]
  }), X = hit.map((p) => p[0]), Z = hit.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z)
  const tries = Math.min(4e6, density * (x1 - x0) * (z1 - z0)); let left = tries
  add(scene, L.pile((u, v) => {
    if (left-- <= 0) return null
    const px = L.mix(x0, x1, u), pz = L.mix(z0, z1, v), py = sag(px, pz)
    at.set(px, py, pz).applyMatrix4(view); if (Math.abs(at.x) > 1.1 || Math.abs(at.y) > 1.1) return null
    return { p: [px, py, pz], n: [0, 1, 0] }
  }, Math.ceil(tries), { len, wide, up, eye, curl: +(qq.get('cu') ?? 0.6), lean: [+(qq.get('le') ?? 0.3), 0, 0.12] }), M.fibre(colour, eye ? FILL : 0))
  const g = new THREE.PlaneGeometry(900, 900, 90, 90); g.rotateX(-Math.PI / 2); add(scene, g, M.foam(foam, eye ? FILL * 2 : 0), (m) => { m.position.y = -len * 0.8 - 0.36 })
}
const clear = (hex, d = 6, ior = 1.72) => { const m = M.spinel(); m.attenuationColor.set(hex); m.attenuationDistance = d; m.ior = ior; return m }
const stand = (scene, tilt = [-0.05, 0, 0.05]) => { const r = new THREE.Group(); r.rotation.set(...tilt); r.position.y = -0.4; scene.add(r); return r }
const pearl = () => new THREE.MeshPhysicalMaterial({ color: lin('#9c9aa0'), roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.12, sheen: 0.6, sheenColor: lin('#d9c7d2'), sheenRoughness: 0.3, iridescence: 0.35, iridescenceIOR: 1.5 })
// chain along a list of points: each link follows the line, every second one turned
function chain(scene, curve, geo, pitch, mat, lift = 0, turn = 0.8) {
  const n = Math.floor(curve.getLength() / pitch); curve.arcLengthDivisions = 2000; curve.updateArcLengths()
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt((i + 0.5) / n), t = curve.getTangentAt((i + 0.5) / n), m = new THREE.Mesh(geo, mat)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), t); m.rotateX((i % 2 ? turn : turn - Math.PI / 2) + (L.rnd() - 0.5) * 0.25)
    m.position.copy(p); m.position.y += lift; scene.add(m)
  }
}
const bend = (pts, n = 40) => line(pts).getPoints(n).map((p) => p.toArray())
const line = (pts, closed) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal')

// The four stages, one camera
const stage = (fill) => ({ w: 1400, h: 1400, e: 1.05, build({ scene, camera, opt }) {
  look(camera, n3(opt.from, [-24, 27, 36]), n3(opt.to, [-0.6, 2.6, 0]), Number(opt.fov ?? 33), 0.9, [-1, 9, 3])
  L.reseed(5); grey(scene, camera, { count: +(opt.c ?? 2.2e6), foam: opt.foam ? '#' + opt.foam : PEARL }); scene.environment = soft(); fill(stand(scene), Number(opt.res ?? 0.1))
} })
Object.assign(SHOTS, {
  wax: stage((r, h) => add(r, J.colletWax(h * 0.9), M.wax())),
  cast: stage((r, h) => add(r, J.colletCast(h * 0.9), M.cast())),
  polished: stage((r, h) => add(r, J.colletRing(h), M.gold())),
  set: stage((r, h) => { add(r, J.colletRing(h), M.gold()); setStone(r) }),
})
// Single pieces, 4:5
const piece = (from, to, fov, focus, fill, more = {}) => ({ w: 1000, h: 1250, e: 1.05, ...more, build({ scene, camera, opt }) {
  look(camera, n3(opt.from, from), n3(opt.to, to), Number(opt.fov ?? fov), more.f ?? 0.9, focus)
  L.reseed(9); scene.environment = more.env?.() ?? soft(more.light ?? 0); (more.slit ? grey : pad)(scene, camera, { ...(opt.c ? { count: +opt.c } : {}), ...more.ground }); fill(scene, Number(opt.res ?? 0.09))
} })
Object.assign(SHOTS, {
  collet: piece([-15, 34, 30], [0, 5.6, 0], 34, [0, 11, 2], (s, h) => { const r = stand(s); add(r, J.colletRing(h), M.gold()); setStone(r) }, { slit: 1, light: -20 }),
  court: piece([-13, 31, 34], [-0.7, 2.6, 0.9], 40, [0, 5, 5], (s, h) => {
    add(s, J.court(4.2, 1.75, h), M.gold(), (m) => { m.rotation.x = Math.PI / 2; m.position.set(4.5, 2.1, -3) })
    add(s, J.court(3.0, 1.6, h, IN()), M.gold(), (m) => { m.rotation.set(-1.08, 0.28, 0.1, 'YXZ'); m.position.set(-3.6, 5.6, 5.2) })
  }),
  signet: piece([16, 31, 32], [0, 4.4, 0], 33, [0, 11, 2], (s, h) => { const m = M.gold(); m.roughness = 0.2; add(stand(s, [-0.05, 0, -0.04]), J.signet(h), m) }, { slit: 1, light: 20 }),
  row: piece([-12, 32, 28], [0, 4.4, 0], 33, [0, 10, 2], (s, h) => {
    const r = stand(s); add(r, J.row(h * 0.85), M.gold()); const g = L.brilliant(J.ROW.r)
    for (let i = 0; i < J.ROW.n; i++) { const a = (i - 3) * J.ROW.gap / J.ROW.at; add(r, g, clear('#dfe6f2', 12, 2.0), (m) => { m.position.set(Math.sin(a) * J.ROW.at, Math.cos(a) * J.ROW.at, 0); m.rotation.z = -a }) }
  }, { slit: 1 }),
  studs: piece([-5, 27, 20], [-0.1, 0.6, -0.4], 27, [0, 2.4, 1], (s, h) => {
    const g = J.cup(2.3, h * 0.6), b = L.brilliant(2.3), post = J.wire([[0, -2, 0], [0, -11, 0]], 0.42, 0.08)
    for (const [p, r] of [[[-3.5, 2.5, 2.4], [0.5, 0.3, 0.5]], [[3.4, 2.3, -2.6], [0.75, -0.5, -0.6]]]) { const q = new THREE.Group(); q.position.set(...p); q.rotation.set(...r); s.add(q); add(q, g, M.gold()); add(q, post, M.gold()); add(q, b, clear('#a9b8d8', 8)) }
  }),
  hoops: piece([-14, 34, 26], [-0.7, 0.8, 0.8], 42, [0, 3, 2], (s, h) => {
    const g = J.hoop(9.5, 0.55, 2.1, h)
    add(s, g, M.gold(), (m) => { m.rotation.set(-1.45, 0.02, 0.5, 'YXZ'); m.position.set(-3.6, 1.9, 5.4) })
    add(s, g, M.gold(), (m) => { m.rotation.set(-1.28, 0.1, -0.7, 'YXZ'); m.position.set(5.2, 3.1, -5.6) })
  }),
  drops: piece([-7, 44, 31], [0.6, 1.5, -3.6], 35, [0, 5, 2], (s, h) => {
    for (const [x, z, a] of [[-6.6, 2.4, 0.16], [6.2, -2.2, -0.12]]) {
      const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = a; s.add(q)
      add(q, new THREE.SphereGeometry(4.6, 128, 96), pearl(), (m) => { m.position.set(0, 4.5, 6); m.scale.set(1, 0.99, 1.03) })
      add(q, J.wire(bend([[0, 4.6, 1.6], [0, 4.0, -1.5], [0, 1.9, -8], [0, 1.1, -13]], 16), 0.72, h), M.gold())
      add(q, J.wire(bend([[0, 1.1, -12.8], [0.3, 1.6, -15.2], [1.4, 2.6, -17.2], [3.4, 3, -17.4], [4.8, 2.4, -15.4], [5, 1.4, -12.4], [4.7, 0.6, -9]]), 0.4, h), M.gold())
      add(q, new THREE.SphereGeometry(1.75, 64, 48), M.gold(), (m) => { m.position.set(0, 4.55, 1.35); m.scale.set(1, 1, 0.5) })
    }
  }),
  pendant: piece([-4, 40, 27], [0.4, 0, -3.4], 30, [0, 2, 4], (s, h) => {
    const q = new THREE.Group(); q.position.set(0, 2.6, 6); q.rotation.set(0.3, 0.12, 0.05); s.add(q)
    add(q, J.cup(3.5, h * 0.7, 1), M.gold()); add(q, L.brilliant(3.5), clear('#7f97c4', 7))
    const g = J.link(2.3, 1.55, 0.36, 0.05)
    chain(s, line([[-15, 0.5, -30], [-11.5, 0.5, -19], [-10, 0.5, -10], [-5, 0.6, -2.5], [-0.6, 1.9, 1.3], [0.4, 2.1, 1.15], [4.6, 0.6, -3.4], [8, 0.5, -10], [12, 0.5, -17], [10, 0.5, -30]]), g, 1.62, M.gold())
  }),
  links: piece([-12, 48, 34], [0, 0, 0], 38, [0, 3, 4], (s, h) => {
    chain(s, line([[-24, 1.7, -34], [-13, 1.7, -20], [-13, 1.7, -6], [-3, 1.7, 8], [9, 1.7, 5], [14, 1.7, -8], [15, 1.7, -22], [24, 1.7, -36]]), J.link(8.6, 5.2, 1.35, h), 6.1, M.gold(), 0, 0.42)
  }),
  bracelet: piece([-16, 60, 40], [0, 0, -0.5], 45, [0, 3, 8], (s, h) => {
    const pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; pts.push([Math.cos(a) * 19 + Math.sin(a * 3) * 1.4, 1.5, Math.sin(a) * 23.5 + Math.cos(a * 2) * 1.6]) }
    chain(s, line(pts, true), J.link(11, 5.6, 1.5, h), 8.3, M.gold(), 0, 0.42)
  }),
  cuff: piece([-22, 52, 50], [0, 1, 0], 44, [0, 3, 22], (s, h) => { add(s, J.cuff(h * 1.7), M.gold(), (m) => { m.position.y = 2; m.rotation.y = 0.35 }) }),
})
// Wide pictures
const wine = { colour: '#78102c', foam: '#2c0510', density: 420, len: 0.17, wide: 0.022, up: 0.2, eye: null }
const red = () => L.studio([
  { az: 175, el: 45, w: 90, h: 50, i: 12, soft: 0.7, fall: 1, c: [1, 0.96, 0.9] }, { az: 40, el: 30, w: 26, h: 90, i: 9, soft: 0.5, c: [0.9, 0.95, 1] }, { az: 285, el: 62, w: 70, h: 36, i: 7, soft: 0.6 },
], [[0.65, 0.65, 0.7], [0.08, 0.08, 0.09]])
Object.assign(SHOTS, {
  stick: { ...piece([-16, 30, 40], [0.5, 6.5, 0], 30, [4, 14, 7], (s, h) => {
    const q = new THREE.Group(); q.position.y = 8.6; q.rotation.y = 0.12; s.add(q)
    add(q, J.stick(), new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(0.62, 0.63, 0.66), metalness: 1, roughness: 0.2 }))
    add(q, J.court(3.6, 1.7, h, 8.34), M.gold(), (m) => { m.rotation.y = Math.PI / 2; m.position.x = 5.6 })
  }), w: 1600, h: 1100 },
  stones: { ...piece([-9, 30, 30], [2.4, 0, -1.8], 31, [0, 2, 2], (s) => {
    const put = (g, m, p, r) => add(s, g, m, (o) => { o.position.set(...p); o.rotation.set(...r) })
    put(L.stepCut(4.1, 3, 0.36), clear('#7f97c4', 5.5), [-3, 2.1, 4.5], [0.42, 0.4, 0.1])
    put(L.brilliant(3.4), clear('#dfe6f2', 14, 2.1), [6.4, 2.2, 1.2], [0.3, 0.2, -0.45])
    put(L.brilliant(4.4, 3.3), clear('#6f97bd', 8, 1.77), [-10.5, 2.2, -3.2], [0.2, 0.5, 0.42])
    put(L.stepCut(2.7, 2.7, 0.5), clear('#93b8a8', 9, 1.63), [2.2, 1.9, -7.4], [0.5, 0.9, 0.1])
    put(L.brilliant(2.1), clear('#dfe6f2', 14, 2.1), [13.5, 1.4, -6], [0.55, 0.1, 0.1])
    put(L.brilliant(2.5), clear('#b98a9c', 8, 1.77), [-4.2, 1.6, -13], [0.5, 0.3, -0.2])
    put(L.stepCut(3.4, 2.2, 0.3), clear('#c9d2e2', 9), [14.2, 1.7, 7.5], [0.35, -0.5, 0.25])
  }, { ground: wine, env: red }), w: 1600, h: 1100, e: 1.15 },
  grain: { ...piece([-6, 24, 30], [0.5, 2, 0.6], 33, [0, 4, 4], (s, h) => {
    const G = Array.from({ length: 9 }, (_, i) => J.blob(i + 1, 0.11)), P = []
    for (let i = 0; i < 260; i++) { const a = L.rnd() * 6.283, q = Math.sqrt(L.rnd()) * (i < 226 ? 7.5 : 17); P.push({ x: Math.cos(a) * q * 1.25, z: Math.sin(a) * q, y: 2 + L.rnd() * 26, r: 0.75 + L.rnd() * 0.75 }) }
    for (let k = 0; k < 420; k++) { // let them fall and settle
      for (const p of P) p.y = Math.max(p.y - 0.09, p.r * 0.85)
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], d = [a.x - b.x, a.y - b.y, a.z - b.z], l = Math.hypot(...d) || 1e-3, o = (a.r + b.r) * 0.93 - l; if (o > 0) for (const [q, i] of [['x', 0], ['y', 1], ['z', 2]]) { const v = d[i] / l * o * 0.5 * (i === 1 ? 1 : 0.55); a[q] += v; b[q] -= v } }
    }
    const m = M.gold(); m.roughness = 0.16
    P.forEach((p, i) => add(s, G[i % 9], m, (o) => { o.position.set(p.x, p.y, p.z); o.scale.setScalar(p.r); o.rotation.set(L.rnd() * 6, L.rnd() * 6, L.rnd() * 6) }))
  }), w: 1600, h: 1100 },
  stamp: { ...piece([-5, 16.5, 21], [0.4, 1.9, -8.6], 21, [0, 2.6, -8.6], (s, h) => {
    const c = document.createElement('canvas'); c.width = 1400; c.height = 520; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1400, 520); g.filter = 'blur(5px)'; g.fillStyle = g.strokeStyle = '#fff'
    g.lineWidth = 12; g.strokeRect(610, 150, 390, 220); g.font = '600 185px Arial'; g.textAlign = 'center'; g.fillText('750', 805, 326)
    g.beginPath(); g.moveTo(400, 135); g.lineTo(535, 260); g.lineTo(400, 385); g.lineTo(265, 260); g.closePath(); g.stroke()
    g.beginPath(); g.arc(400, 252, 44, 0, 7); g.stroke(); g.beginPath(); g.moveTo(325, 286); g.lineTo(475, 286); g.stroke()
    const d = g.getImageData(0, 0, 1400, 520).data, at = (x, y) => (x < 0 || y < 0 || x > 1399 || y > 519 ? 0 : d[(Math.floor(y) * 1400 + Math.floor(x)) * 4] / 255)
    const img = (u, v) => { const x = (u / 14 + 0.5) * 1400, y = (v / 5.2 + 0.5) * 520, i = Math.floor(x), j = Math.floor(y), f = x - i, e = y - j; return L.mix(L.mix(at(i, j), at(i + 1, j), f), L.mix(at(i, j + 1), at(i + 1, j + 1), f), e) }
    const m = M.gold(); m.roughness = 0.1; add(s, J.stamped(img, 0.05), m, (o) => { o.rotation.x = Math.PI / 2; o.position.y = 2.7 })
  }, { f: 0.7 }), w: 1600, h: 1100 },
})
