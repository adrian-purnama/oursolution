import { house } from './house.js'
import { PROJECTS, EXTRA } from './projects.js'
const LAYERS = ['ground', 'floor1', 'floor2', 'frame', 'roof']
const AXO = { from: [44, 42, 50], to: [1, 0.6, 1], span: 28, sun: { az: 18, el: 44 } }
const LOW = -2.41
function day(h) { const r = Math.PI / 180, la = 45 * r, d = 20 * r, t = (h - 13) * 15 * r, el = Math.asin(Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(t)), south = Math.cos(t) * Math.sin(la) - Math.tan(d) * Math.cos(la), west = Math.sin(t); return { el: el / r, az: Math.atan2(south, -west) / r, warm: 0.4 + 1.6 * (1 - Math.sin(el)) ** 3, sun: 3300 * Math.min(1, 0.25 + 1.2 * Math.sin(el)) } }
export const SHOTS = {
  hero: { w: 1900, h: 1240, build: () => ({ group: house({ trees: 'right' }), from: [30, 13, 40], to: [0.6, 1.7, 0.4], fov: 23, table: LOW, sun: { az: 22, el: 36 } }) },
  // the model up to storey s, and one storey by itself
  stage: { w: 1100, h: 1000, build: ({ s = 4 }) => ({ group: house({ only: LAYERS.slice(0, +s + 1) }), table: LOW, ...AXO }) },
  layer: { w: 1100, h: 1000, build: ({ s = 4 }) => ({ group: house({ only: [LAYERS[+s]] }), ...AXO }) },
  // the sun of a long summer day, hour by hour (front = south)
  sun: { w: 900, h: 780, build: ({ hour = 12 }) => ({ group: house(), table: LOW, ...AXO, span: 29, sun: day(+hour) }) },
  ideas: { w: 1700, h: 760, build: () => ({ group: EXTRA.ideas({}), from: [18, 30, 60], to: [0, 1.0, 0.2], span: 45, table: -0.35, sun: { az: 25, el: 36 } }) },
  people: { w: 1500, h: 800, build: () => ({ group: EXTRA.people({}), from: [0.5, 2.6, 14], to: [0, 0.72, 0], fov: 14.4, table: 0, sun: { az: 35, el: 30 } }) },
  map: { w: 1500, h: 1220, build: () => ({ group: EXTRA.map({}), from: [9, 70, 36], to: [0, 0, 0.6], span: 71, table: -0.6, sun: { az: 200, el: 38 } }) },
  desk: { w: 1700, h: 1130, sheets: ['sheet-slope.png', 'sheet-yard.png', 'sheet-saw.png'], build: (o) => ({ group: EXTRA.desk(o), from: [4, 46, 34], to: [-0.4, 0, 0.8], fov: 31, table: 0, sun: { az: 215, el: 34 } }) },
  section: { w: 1700, h: 900, build: () => ({ group: house({ cut: 2.52 }), from: [1, 2.6, 60], to: [1, 2.6, 0], span: 21, sun: { az: 70, el: 30 } }) },
}
// Plans: seen from above, cut 1.4 m over the floor, all at one scale
const CUT = { slope: 1.5, yard: 1.5, roofs: 1.5, back: 1.5, barn: 1.75, flat: 1.6, saw: 1.5, slim: 0.12 + 2 * 3.2 + 1.4 }
for (const name of Object.keys(CUT)) SHOTS['plan-' + name] = { w: 1000, h: 750, build: () => ({ group: name === 'slope' ? house() : PROJECTS[name]({}), from: [0.4, 200, 0.6], to: [0.4, 0, 0.6], up: [0, 0, -1], span: 29.4, clip: [0, -1, 0, CUT[name]] }) }
const CAM = {
  slope: { from: [40, 26, 38], to: [0.8, 1.6, 0.6], fov: 22, table: LOW, sun: { az: 18, el: 42 } },
  yard: { from: [34, 36, 46], to: [0, 0.6, 0.6], sun: { az: 12, el: 40 } },
  roofs: { from: [26, 24, 50], to: [0, 1.4, 0.5], sun: { az: 150, el: 40 } },
  back: { from: [30, 26, 46], to: [0, 2.4, 1.6], sun: { az: 25, el: 42 } },
  barn: { from: [36, 24, 44], to: [0, 2.6, -0.4], sun: { az: 140, el: 40 } },
  flat: { table: -0.3, from: [20, 34, 34], to: [0, 0.6, 0], sun: { az: 200, el: 50 } },
  saw: { from: [36, 26, 44], to: [0, 1.8, 0.6], sun: { az: 130, el: 42 } },
  slim: { from: [30, 20, 46], to: [0, 5.4, 0.8], sun: { az: 25, el: 40 } },
}
for (const [name, cam] of Object.entries(CAM)) {
  const group = (o) => name === 'slope' ? house({ only: o.open ? LAYERS.slice(0, 3) : undefined }) : PROJECTS[name]({ open: Boolean(o.open) })
  SHOTS[name] = { w: 1200, h: 900, build: (o) => ({ group: group(o), fov: 23, table: -0.6, ...cam }) }
}
