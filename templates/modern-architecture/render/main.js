// ?shot=<name>&w=&h=&n=<samples>&pass=beauty|mask|lines : one picture
import { WebGLPathTracer } from 'three-gpu-pathtracer'
import { THREE, reseed } from './kit.js'
import { SHOTS } from './shots.js'
import { draw } from './draw.js'

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d)
window.log = []; window.gpu = 'start'
addEventListener('error', (e) => { window.gpu = e.message + ' ' + e.filename?.split('/').pop() + ':' + e.lineno; window.done = 'x,' })
const err = console.error; console.error = (...a) => { window.log.push(a.join(' ').slice(0, 400)); err(...a) }
const deg = Math.PI / 180

// Sky dome with a sun in it. The sun is about 2 degrees wide: crisp shadows with a soft rim.
function sky({ az, el, sun = 3300, dome = 0.8, warm = 0.6, size = 2.2, side = 0 }) {
  const W = 2048, H = 1024, data = new Float32Array(W * H * 4)
  const s = [Math.cos(el * deg) * Math.cos(az * deg), Math.sin(el * deg), Math.cos(el * deg) * Math.sin(az * deg)], lim = Math.cos(size / 2 * deg)
  const S = [1, 1 - 0.09 * warm, 1 - 0.24 * warm]
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI, th = (0.5 - (y + 0.5) / H) * Math.PI
    const v = [Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi)], d = v[0] * s[0] + v[1] * s[1] + v[2] * s[2]
    const up = v[1] > 0 ? 0.75 + 0.35 * v[1] : 0.6, glow = side * Math.max(0, d) ** 3, k = (((H - 1 - y) * W) + x) * 4
    const c = [0.965, 0.985, 1.02].map((b, i) => dome * up * b + glow + (d > lim ? sun * S[i] : 0))
    data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 1
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType)
  t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true
  return t
}

;(async () => {
const shot = SHOTS[q.get('shot')], opt = Object.fromEntries(q), pass = q.get('pass') ?? 'beauty'
const W = num('w', shot.w ?? 1000), H = num('h', shot.h ?? 1000)
reseed(shot.seed ?? 5)
if (shot.sheets) opt.sheets = await Promise.all(shot.sheets.map((n) => new THREE.TextureLoader().loadAsync('../../p/' + n).then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t })))
const scene = new THREE.Scene(), made = shot.build(opt); scene.add(made.group)
const [px, py, pz] = made.from, to = new THREE.Vector3(...made.to)
let camera
if (made.span) { const a = W / H, s = made.span / 2; camera = new THREE.OrthographicCamera(-s, s, s / a, -s / a, 0.1, 4000) } else camera = new THREE.PerspectiveCamera(made.fov ?? 24, W / H, 0.5, 4000)
if (made.up) camera.up.set(...made.up)
camera.position.set(px, py, pz); camera.lookAt(to); if (made.shift) camera.setViewOffset(W, H, made.shift[0] * W, made.shift[1] * H, W, H)
camera.updateProjectionMatrix(); camera.updateMatrixWorld(true)
const table = made.table ?? null
window.at = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2] }
const renderer = new THREE.WebGLRenderer({ antialias: pass !== 'beauty', preserveDrawingBuffer: true, powerPreference: 'high-performance', alpha: true })
renderer.setPixelRatio(1); document.body.append(renderer.domElement)

if (pass !== 'beauty') { draw({ THREE, scene, camera, renderer, W, H, pass, made, opt }) }
else {
  renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping
  if (table !== null && !q.has('notable')) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.74, 0.755, 0.76), roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = table; scene.add(m)
  }
  scene.background = new THREE.Color().setRGB(0.42, 0.42, 0.42)
  scene.environment = sky({ ...(made.sun ?? { az: 60, el: 38 }), ...(q.has('az') ? { az: num('az') } : {}), ...(q.has('el') ? { el: num('el') } : {}) })
  scene.environmentIntensity = num('e', made.e ?? 0.68)
  // near zero the tracer's ray offset is too small: move away from it
  for (const o of [...scene.children]) o.position.y += 60; camera.position.y += 60; camera.updateMatrixWorld(true)
  const pt = new WebGLPathTracer(renderer), N = num('n', 100)
  pt.bounces = 6; pt.filterGlossyFactor = 0.5; pt.tiles.set(3, 3); pt.textureSize.set(2048, 2048)
  pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 1; pt.rasterizeScene = false; pt.dynamicLowRes = false; pt.renderToCanvas = false
  pt.setScene(scene, camera)
  const g = renderer.getContext(), i = g.getExtension('WEBGL_debug_renderer_info'), name = g.getParameter(i.UNMASKED_RENDERER_WEBGL).slice(0, 40)
  const go = () => {
    for (let k = 0; k < 9; k++) pt.renderSample()
    g.finish(); window.gpu = `${name} ${Math.floor(pt.samples)}`
    if (pt.samples < N) return setTimeout(go, 0)
    pt.renderToCanvas = true; pt.pausePathTracing = true; pt.renderSample()
    window.done = renderer.domElement.toDataURL('image/png')
  }
  setTimeout(go, 0)
}
})().catch((e) => { window.gpu = e.stack; window.done = 'x,' })
