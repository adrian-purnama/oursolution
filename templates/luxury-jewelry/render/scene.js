import * as THREE from 'three'
import { WebGLPathTracer, PhysicalCamera } from 'three-gpu-pathtracer'
import * as L from './lib.js'
import * as J from './jewels.js'
import { SHOTS } from './shots.js'

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? Number(q.get(k)) : d)
const shot = SHOTS[q.get('shot')], opt = Object.fromEntries(q)
const W = num('w', shot.w ?? 900), H = num('h', shot.h ?? 900), N = num('n', shot.n ?? 100), k = num('k', 1)
window.gpu = "starting";console.warn = (...a) => window.log.push("W " + a.join(" ").slice(0, 900));  const say = console.error; window.log = []; console.error = (...a) => { window.log.push(a.join(" ").slice(0, 600)); say(...a) }; addEventListener("error", (e) => { window.log.push(e.message); window.gpu = e.message; window.done = "x,"})
const scene = new THREE.Scene(), camera = new PhysicalCamera(30, W / H, 0.1, 2000)
scene.background = new THREE.Color(shot.bg ?? 0x000000); camera.aspect = W / H; shot.build({ scene, camera, opt, L, J, THREE })
// near zero the tracer's ray offset is too small and surfaces shade themselves: move away from it
for (const o of [...scene.children, camera]) o.position.y -= 40
camera.aspect = W / H; camera.updateProjectionMatrix()
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(1); renderer.setSize(Math.round(W * k), Math.round(H * k))
renderer.toneMapping = THREE[shot.tone ?? 'NeutralToneMapping']; renderer.toneMappingExposure = num('e', shot.e ?? 1)
document.body.append(renderer.domElement)
const pt = new WebGLPathTracer(renderer)
pt.bounces = shot.bounces ?? 7; pt.transmissiveBounces = shot.trans ?? 14; pt.filterGlossyFactor = 0.25; pt.tiles.set(3, 3)
pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 1; pt.rasterizeScene = false; pt.dynamicLowRes = false; pt.renderToCanvas = false
pt.setScene(scene, camera)
window.log.push("compiling " + pt.isCompiling + " alpha " + pt._pathTracer.alpha + " ebl " + renderer.extensions.get("EXT_float_blend")); const g = renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info')
const card = g.getParameter(d.UNMASKED_RENDERER_WEBGL).slice(0, 60)
const until = performance.now() + num('t', 100) * 1000
function go() {
  for (let i = 0; i < 9; i++) pt.renderSample()
  g.finish(); window.gpu = `${card} ${Math.floor(pt.samples)} samples`
  if (pt.samples < N && performance.now() < until) return setTimeout(go, 0)
  pt.renderToCanvas = true; pt.pausePathTracing = true; pt.renderSample()
  window.done = renderer.domElement.toDataURL('image/png')
}
setTimeout(go, 0)
