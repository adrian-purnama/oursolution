// node stills.mjs > jobs.json : every picture but the day.
const groups = [['door','cubeB','cubeD','brickA','brickB','brickD','treeA','treeB','slide','postB','wheelC','postD','wheelA','wheelE','tall','matA','matB','matC'],['plankA','plankC','moonB','wheelF','wheelB'],['bridge','cubeA','postA','postC','cubeC','brickC','wheelD'],['plankB','moon','gable'],['roof'],['adult','kidA','kidB','kidC','ball']]
const sun = [-0.55, 0.8, 0.6], near = { w: 900, h: 900, n: 260, cam: [0, 5, 15], look: [0, 1.7, 0], fov: 20, sun }
const hero = { scene: 'hero', w: 1840, h: 1035, look: [-3.75, 2.25, 0], cam: [-3.75, 7.6, 24.5], fov: 21.2, sun: [-0.62, 0.72, 0.5], n: 260 }
const still = (name, x = {}) => ({ ...near, still: name, out: `colorful-${name}.png`, ...x })
const cube = { w: 360, h: 360, look: [0.02, 0.5, 0], cam: [1.2, 2.4, 9], fov: 8.8, shade: 0.4 }
const band = (name, scene, x = {}) => ({ out: `colorful-band-${name}.png`, scene, from: -4.7, w: 1400, h: 875, n: 240, look: [-2.6, 2.35, 0], cam: [-2.6, 7.6, 24.5], sun, ...x })
console.log(JSON.stringify([
  { ...hero, out: 'colorful-school.png', groups },
  still('rounds'), still('squares'), still('arches', { look: [-0.1, 1.95, 0], fov: 21.5 }), still('holiday'),
  still('food', { w: 1200, h: 1000, cam: [0, 9, 11], look: [0, 0.35, 0], fov: 24 }),
  still('steps', { w: 1800, h: 860, cam: [0, 5, 24], look: [-0.1, 2.35, 0], fov: 15.6 }),
  still('pickup', { look: [0.2, 1.9, 0], fov: 21.5, w: 1200 }), still('fallen', { w: 1300, h: 800, fov: 20, look: [0.7, 1.1, 0] }),
  still('sun', { w: 360, h: 360, look: [0, 5, 0.2], cam: [0, 5, 12], fov: 11, ground: false }),
  ...['Orange', 'Pink', 'Lime', 'Violet', 'Sun'].map((c) => still(`cube${c}`, { ...cube, out: `colorful-cube-${c.toLowerCase()}.png` })),
  band('groups', 'story'), band('parents', 'lunch'), band('about', 'tower'), band('visit', 'garden', { from: -5 }),
  { ...hero, out: 'share.png', w: 1200, h: 630, look: [-2.4, 2.45, 0], cam: [-2.4, 7.6, 24.5], fov: 19, bg: [196, 170, 245] },
]))
