// The block box: one set of painted beech blocks and four peg dolls, laid out
// again for every hour of the day. Light is added up from many small lamps
// (sun, sky, bounce from the floor), so shadows are soft where they should be.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { SCENES, STILLS } from './scenes.js'

const PAINT = {
  orange: '#f47a16', pink: '#ff86ad', leaf: '#3f9f4f', violet: '#6b3cc4', white: '#fff4e4',
  sun: '#ffb51f', lilac: '#b795f2', plum: '#43205a', lime: '#b9d23c', wood: '#eebf8a', dark: '#7d4a2c', tan: '#cf9462',
}
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.NoToneMapping
renderer.outputColorSpace = THREE.LinearSRGBColorSpace

// Paint over beech: the grain runs along x of each block and shows through a little.
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float grain(vec3 p){float w=n3(p*vec3(.7,3.,3.))*3.;return .55*n3(p*vec3(1.4,26.,26.)+w)+.45*n3(p*vec3(3.,70.,70.)+w);}
float fleck(vec3 p){return smoothstep(.79,.86,n3(p*vec3(7.,60.,34.)));}`
let seed = 1
function paint(name, wood = /wood|tan|dark/.test(name)) {
  const m = new THREE.MeshPhysicalMaterial({ color: PAINT[name], roughness: wood ? 0.62 : 0.5, clearcoat: wood ? 0.05 : 0.22, clearcoatRoughness: 0.42 })
  const off = (seed++ * 7.31).toFixed(2)
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying float vH;').replace('#include <project_vertex>', '#include <project_vertex>\nvO=position;vH=(modelMatrix*vec4(position,1.)).y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;varying float vH;${NOISE}`)
      .replace('#include <opaque_fragment>', 'outgoingLight*=mix(.34,1.,smoothstep(0.,.16,vH));\n#include <opaque_fragment>')
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gp=vO+${off};float g=grain(gp);
      ${wood ? 'diffuseColor.rgb*=mix(vec3(.74,.66,.58),vec3(1.1),g);diffuseColor.rgb*=1.-.34*fleck(gp);' : 'diffuseColor.rgb*=.92+.13*g;'}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(g-.5)*.3,.2,1.);')
  }
  m.customProgramCacheKey = () => off
  return m
}
const box = (w, h, d, r = 0.07) => new RoundedBoxGeometry(w, h, d, 5, r)
const cut = (shape, d, bevel = 0.06) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 48, steps: 1 }); g.translate(0, 0, -(d - bevel * 2) / 2); return g }
const B = 0.06
function arch(w, h, r, d) { // stands on its two feet, middle of the bottom at 0
  const s = new THREE.Shape(); const W = w / 2 - B, R = r + B
  s.moveTo(-W, B); s.lineTo(-W, h - B); s.lineTo(W, h - B); s.lineTo(W, B); s.lineTo(R, B)
  s.absarc(0, B, R, 0, Math.PI, false); s.lineTo(-W, B)
  return cut(s, d)
}
function half(r, d) { const s = new THREE.Shape(); s.absarc(0, B, r - B, 0, Math.PI, false); s.closePath(); return cut(s, d) }
function tri(w, h, d) { const s = new THREE.Shape(); const k = B * 1.6; s.moveTo(-w / 2 + k, B); s.lineTo(w / 2 - k, B); s.lineTo(0, h - k); s.closePath(); return cut(s, d) }
function ramp(w, h, d) { const s = new THREE.Shape(); const k = B * 1.8; s.moveTo(-w / 2 + B, B); s.lineTo(w / 2 - k * 1.6, B); s.lineTo(-w / 2 + B, h - k); s.closePath(); return cut(s, d) }
function round(r, h, b = 0.06) { const p = [[0, 0], [r - b, 0]]; for (let i = 1; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; p.push([r - b + Math.sin(a) * b, b - Math.cos(a) * b]) } for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; p.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]) } p.push([0, h]); return new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), 72) }
function cone(r, h) { const b = 0.09; const p = [[0, 0], [r - b, 0], [r - 0.03, 0.03], [r, b], [r - 0.02, b + 0.06]]; p.push([0.09, h - 0.1], [0.06, h - 0.03], [0, h]); return new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), 72) }

// Every geometry has the middle of its underside at 0,0,0 (y up).
const up = (g, h) => g.translate(0, h / 2, 0)
export const PIECES = {
  door: [arch(4, 2, 1.25, 1), 'violet'], bridge: [arch(2, 1, 0.55, 1), 'pink'],
  cubeA: [up(box(1, 1, 1), 1), 'orange'], cubeB: [up(box(1, 1, 1), 1), 'white'], cubeC: [up(box(1, 1, 1), 1), 'pink'], cubeD: [up(box(1, 1, 1), 1), 'wood'],
  brickA: [up(box(2, 1, 1), 1), 'leaf'], brickB: [up(box(2, 1, 1), 1), 'wood'], brickC: [up(box(2, 1, 1), 1), 'orange'], brickD: [up(box(2, 1, 1), 1), 'white'],
  plankA: [up(box(4, 0.5, 1), 0.5), 'wood'], plankB: [up(box(4, 0.5, 1), 0.5), 'pink'], plankC: [up(box(4, 0.5, 1), 0.5), 'white'],
  roof: [tri(4, 1.7, 1), 'orange'], gable: [tri(2, 1, 1), 'violet'], slide: [ramp(3, 1.5, 1), 'violet'],
  moon: [half(1, 1), 'sun'], moonB: [half(1, 1), 'lime'],
  postA: [round(0.42, 1), 'violet'], postB: [round(0.42, 1), 'wood'], postC: [round(0.42, 1), 'violet'], postD: [round(0.42, 1), 'wood'], tall: [round(0.42, 2), 'white'],
  wheelA: [round(0.5, 0.34), 'white'], wheelB: [round(0.5, 0.34), 'orange'], wheelC: [round(0.5, 0.34), 'white'], wheelD: [round(0.5, 0.34), 'orange'], wheelE: [round(0.5, 0.34), 'white'], wheelF: [round(0.5, 0.34), 'orange'],
  matA: [up(box(1.5, 0.22, 1.12, 0.06), 0.22), 'orange'], matB: [up(box(1.5, 0.22, 1.12, 0.06), 0.22), 'lime'], matC: [up(box(1.5, 0.22, 1.12, 0.06), 0.22), 'violet'],
  treeA: [cone(0.85, 2), 'leaf'], treeB: [cone(0.7, 1.5), 'leaf'],
  sunny: [round(1, 0.42, 0.12), 'sun'],
  ball: [new THREE.SphereGeometry(0.42, 64, 48).translate(0, 0.42, 0), 'orange'],
}
function doll(size, coat, skin, hair, kind) {
  const g = new THREE.Group(); const k = size
  const body = [[0, 0], [0.3, 0], [0.35, 0.02], [0.37, 0.07], [0.36, 0.3], [0.31, 0.6], [0.24, 0.8], [0.17, 0.88], [0, 0.9]]
  const curve = new THREE.CatmullRomCurve3(body.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal')
  g.add(new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(60).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 64), paint(coat)))
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 64, 48), paint(skin)); head.position.y = 1.1; g.add(head)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.327, 64, 32, 0, Math.PI * 2, 0, 1.42), paint(hair)); cap.position.y = 1.1; cap.rotation.x = -0.42; g.add(cap)
  if (kind === 'bun') { const t = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 24), paint(hair)); t.position.set(0, 1.47, -0.1); g.add(t) }
  if (kind === 'tails') for (const x of [-1, 1]) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24), paint(hair)); t.position.set(x * 0.34, 1.2, -0.08); g.add(t) }
  const ink = new THREE.MeshPhysicalMaterial({ color: '#2a1230', roughness: 0.35 })
  for (const x of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.034, 20, 16), ink); e.position.set(x * 0.105, 1.07, 0.29); g.add(e) }
  g.scale.setScalar(k); return g
}
const things = {}
const scene = new THREE.Scene()
for (const [id, [geo, colour]] of Object.entries(PIECES)) things[id] = new THREE.Mesh(geo, paint(colour))
things.adult = doll(1.5, 'plum', 'tan', 'plum', 'bun')
things.parent = doll(1.5, 'pink', 'wood', 'dark')
things.kidA = doll(1, 'orange', 'dark', 'plum', 'tails')
things.kidB = doll(1, 'leaf', 'wood', 'orange')
things.kidC = doll(0.86, 'violet', 'tan', 'dark')
for (const t of Object.values(things)) { scene.add(t); t.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.shadowSide = THREE.DoubleSide } }) }
const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ color: 0x000000, blending: THREE.NoBlending }))
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor)
const lamp = new THREE.DirectionalLight(0xffffff, 1)
lamp.castShadow = true; lamp.shadow.mapSize.set(2560, 2560); lamp.shadow.bias = -0.0005; lamp.shadow.normalBias = 0.03
scene.add(lamp, lamp.target)

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=texture2D(t,u)*k;}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false }))
quad.frustumCulled = false
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }

// day 0..1 is 7:30..15:00. The sun crosses from the left to the right, in
// front of the blocks, so the shadows swing round behind them.
function sunAt(day) {
  const across = -1 + 1.72 * day
  const height = 0.36 + 0.95 * Math.sin(Math.PI * Math.min(1, 0.1 + day * 0.76))
  return new THREE.Vector3(across * 1.25, height, 0.42).normalize()
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const pose = (p) => ({ at: new THREE.Vector3(p[0], p[1], p[2]), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p[3] ?? [0, 0, 0]).map((d) => (d * Math.PI) / 180), 'YXZ')) })
function lay(name, next, t) {
  const from = SCENES[name], to = next ? SCENES[next] : null
  const ids = Object.keys(things)
  const topA = Math.max(...ids.map((i) => from[i]?.[1] ?? 0)), topB = to ? Math.max(...ids.map((i) => to[i]?.[1] ?? 0)) : 0
  ids.forEach((id, i) => {
    const thing = things[id]
    thing.visible = Boolean(from[id])
    if (!from[id]) return
    const a = pose(from[id])
    if (!to || !t || !to[id]) { thing.position.copy(a.at); thing.quaternion.copy(a.turn); return }
    const b = pose(to[id])
    const wait = 0.44 * (0.55 * (to[id][1] / (topB || 1)) + 0.45 * (1 - from[id][1] / (topA || 1))) + ((i * 37) % 10) * 0.008
    const u = Math.min(1, Math.max(0, (t - wait) / 0.5)), e = ease(u)
    thing.position.lerpVectors(a.at, b.at, e)
    thing.position.y += Math.sin(Math.PI * e) * (0.9 + 0.22 * a.at.distanceTo(b.at) + ((i * 13) % 7) * 0.1)
    thing.quaternion.slerpQuaternions(a.turn, b.turn, e)
  })
}

// Small still lifes: a list of [piece, colour or null, x, y, z, [turns], size].
let extra = []
function still(list) {
  for (const e of extra) scene.remove(e)
  for (const t of Object.values(things)) t.visible = false
  extra = list.map(([piece, colour, x, y, z, turn, size]) => {
    const e = things[piece].clone(true); e.visible = true
    if (colour) e.traverse((m) => { if (m.isMesh) { m.material = paint(colour); m.material.shadowSide = THREE.DoubleSide } })
    const p = pose([x, y, z, turn]); e.position.copy(p.at); e.quaternion.copy(p.turn); if (Array.isArray(size)) e.scale.set(...size); else if (size) e.scale.multiplyScalar(size)
    scene.add(e); return e
  })
}

window.shoot = async (job) => {
  const { out, w = 1200, h = 800, n = 220, day = 0.3, scene: name = 'house', next, t = 0, cam = [0, 7.6, 24.5], look = [0, 2.35, 0], fov = 22.6, quality = 0.86, shade = 0.7, only, soft = 0.11, groups, bg, sun: sunDir, ground = true } = job
  if (job.still) still(STILLS[job.still] ?? job.still)
  else { still([]); lay(name, next, t) }
  if (job.from !== undefined) for (const thing of Object.values(things)) if (thing.position.x < job.from) thing.visible = false
  if (only) for (const [id, thing] of Object.entries(things)) thing.visible = only.includes(id)
  floor.visible = ground
  const frames = groups ? groups.map((_, i) => groups.slice(0, i + 1).flat()) : [null]
  const results = {}; let before = null
  for (const [index, seen] of frames.entries()) {
    if (seen) for (const [id, thing] of Object.entries(things)) thing.visible = seen.includes(id) && Boolean(SCENES[name][id])
    const { total, mask } = expose({ w, h, n, day, cam, look, fov, soft, sunDir, tag: groups ? groups[index] : null })
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d'); const img = x.createImageData(w, h), d = img.data
    const enc = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055)
    const tint = [38, 8, 52]
    for (let i = 0; i < w * h; i++) {
      const px = i % w, py = h - 1 - Math.floor(i / w), o = (py * w + px) * 4
      const a = total[i * 4 + 3], cover = mask[i * 4]
      // the floor's shadow, faded out before the edge of the picture
      const fade = job.nofade ? 1 : Math.min(1, px / (w * 0.09), (w - px) / (w * 0.09), (h - py) / (h * 0.05))
      const sh = Math.max(0, Math.min(1, (a - cover - 0.025) / 0.975)) * shade * Math.max(0, fade) ** 1.2
      const sum = Math.min(1, cover + sh)
      const rgb = [0, 1, 2].map((k) => (cover > 0.002 ? enc(total[i * 4 + k] / cover) : 0))
      if (bg) { for (let k = 0; k < 3; k++) d[o + k] = rgb[k] * cover + tint[k] * sh + bg[k] * (1 - sum); d[o + 3] = 255 } else if (sum > 0.003) { for (let k = 0; k < 3; k++) d[o + k] = (rgb[k] * cover + tint[k] * sh) / sum; d[o + 3] = 255 * sum }
    }
    if (groups) { // a layer: its own blocks, plus the shadow they add to what was there
      const now = new Uint8ClampedArray(d)
      if (before) for (let i = 0; i < w * h; i++) {
        const px = i % w, py = h - 1 - Math.floor(i / w), o = (py * w + px) * 4, own = mask[i * 4 + 1]
        const an = now[o + 3] / 255, ab = before[o + 3] / 255
        const lum = (q, al, k) => (q[o + k] / 255) * al + (1 - al)
        let r = 0; for (let k = 0; k < 3; k++) r += lum(now, an, k) / Math.max(0.02, lum(before, ab, k)); r /= 3
        const s = own > 0.98 ? 0 : Math.max(0, Math.min(1, 1 - r))
        // contact lines between blocks would show while a layer is still in the air
        const al = own > 0.01 ? an : ab > 0.9 ? (index === groups.length - 1 ? Math.min(0.26, s * 0.7) : 0) : s
        for (let k = 0; k < 3; k++) d[o + k] = own > 0.01 ? now[o + k] : tint[k] * 0.6
        d[o + 3] = al > 0.012 ? 255 * al : 0
      }
      before = now
    }
    x.putImageData(img, 0, 0)
    const file = groups ? out.replace('.', `-${index + 1}.`) : out
    results[file] = c.toDataURL(file.endsWith('png') ? 'image/png' : 'image/webp', quality)
  }
  return results
}

const targets = {}
function expose({ w, h, n, day, cam, look, fov, soft, sunDir, tag }) {
  renderer.setSize(w, h, false)
  const key = `${w}x${h}`
  targets[key] ??= [new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false }), new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false })]
  const [one, sum, cover] = targets[key]
  const camera = new THREE.PerspectiveCamera(fov, w / h, 1, 90)
  camera.position.set(...cam); camera.lookAt(...look)
  const sun = sunDir ? new THREE.Vector3(...sunDir).normalize() : sunAt(day)
  const side = new THREE.Vector3().crossVectors(sun, new THREE.Vector3(0, 0, 1)).normalize(), over = new THREE.Vector3().crossVectors(side, sun)
  const noon = 1 - Math.abs(day - 0.55) * 1.5
  const warm = new THREE.Color().setRGB(1, 0.9 + 0.07 * Math.max(0, noon), 0.76 + 0.18 * Math.max(0, noon))
  const lamps = []
  const nSun = Math.round(n * 0.42), nSky = Math.round(n * 0.4), nLow = n - nSun - nSky
  for (let i = 0; i < nSun; i++) { const r = Math.sqrt(halton(i + 1, 2)) * soft, a = halton(i + 1, 3) * 6.2832; lamps.push([sun.clone().addScaledVector(side, r * Math.cos(a)).addScaledVector(over, r * Math.sin(a)), warm, 4.1 / nSun]) }
  for (let i = 0; i < nSky; i++) { const y = 0.04 + 0.96 * halton(i + 1, 2), a = halton(i + 1, 3) * 6.2832, r = Math.sqrt(1 - y * y); lamps.push([new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)), new THREE.Color(0.93, 0.95, 1.06), 3.05 / nSky]) }
  for (let i = 0; i < nLow; i++) { const y = -0.04 - 0.96 * halton(i + 1, 2), a = halton(i + 1, 3) * 6.2832, r = Math.sqrt(1 - y * y); lamps.push([new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)), new THREE.Color(1, 0.9, 0.86), 1.25 / nLow]) }
  const allUp = lamps.reduce((s, [d, , k], i) => s + Math.max(0, d.y) * k * (i < nSun ? 2.6 : 1), 0)
  const middle = new THREE.Vector3(look[0], 2, 0)
  Object.assign(lamp.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 }); lamp.shadow.camera.updateProjectionMatrix()
  renderer.setClearColor(0, 0)
  renderer.setRenderTarget(sum); renderer.clear(); renderer.setRenderTarget(cover); renderer.clear()
  renderer.autoClear = true
  const N = lamps.length
  const mark = new THREE.MeshBasicMaterial({ color: 0xff0000 }), own = new THREE.MeshBasicMaterial({ color: 0xffff00 }), none = new THREE.MeshBasicMaterial({ color: 0 })
  const add = (from, to, k) => { renderer.autoClear = false; quad.material.uniforms.t.value = from.texture; quad.material.uniforms.k.value = k; renderer.setRenderTarget(to); renderer.render(quad, flat); renderer.autoClear = true }
  lamps.forEach(([dir, colour, power], i) => {
    lamp.position.copy(middle).addScaledVector(dir, 34); lamp.target.position.copy(middle)
    lamp.color.copy(colour); lamp.intensity = power * N
    floor.material.opacity = (Math.max(0, dir.y) * power * N * (i < nSun ? 2.6 : 1)) / allUp
    camera.setViewOffset(w, h, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, w, h)
    renderer.setRenderTarget(one); renderer.render(scene, camera); add(one, sum, 1 / N)
  })
  // which pixels are blocks, and which are this layer's own
  const M = 24, kept = new Map()
  const fv = floor.visible; floor.visible = false; renderer.shadowMap.enabled = false
  for (const [id, thing] of [...Object.entries(things), ...extra.map((e) => ['', e])]) thing.traverse((m) => { if (m.isMesh) { kept.set(m, m.material); m.material = tag && tag.includes(id) ? own : mark } })
  for (let i = 0; i < M; i++) { camera.setViewOffset(w, h, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, w, h); renderer.setRenderTarget(one); renderer.render(scene, camera); add(one, cover, 1 / M) }
  for (const [m, material] of kept) m.material = material
  floor.visible = fv; renderer.shadowMap.enabled = true
  const total = new Float32Array(w * h * 4), mask = new Float32Array(w * h * 4)
  renderer.readRenderTargetPixels(sum, 0, 0, w, h, total); renderer.readRenderTargetPixels(cover, 0, 0, w, h, mask)
  return { total, mask }
}
