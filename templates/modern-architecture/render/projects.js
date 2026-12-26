// The invented projects, as models from the same workshop. Grey card is what
// was there before, brown card is new, the signal colour is the way in.
// Every builder takes { open }: true leaves the roof (or the front) off.
import { THREE, rnd, rect, wallX, wallZ, floor, box, stick, rod, frame, stairs, ribbed, tree, person, bed, table, chair, sofa, card } from './kit.js'
const base = (g, x0, z0, x1, z1, sheets = 2) => { for (let i = 0; i < sheets; i++) floor(g, -0.3 * i, rect(x0 - i * 0.0, z0, x1 + i * 0.0, z1), [], { t: 0.295, kind: 'grey' }) }

// A house with a pitched roof, ridge along z. win: {front, back, left, right} lists of holes [a0, y0, a1, y1]
function gable(g, { x0, x1, z0, z1, y = 0.1, eave = 2.5, rise = 2, kind = 'kraft', roof = 'kraft', win = {}, lights = [], open, over = 0.25, wood = false, bars = 1, inside = [] }) {
  const xm = (x0 + x1) / 2, h = (x1 - x0) / 2, end = [[x0, y], [x1, y], [x1, y + eave], [xm, y + eave + rise], [x0, y + eave]], fr = kind === 'grey' ? 'grey' : 'white', o = { kind }
  wallX(g, z1, end, win.front ?? [], o); wallX(g, z0 + 0.15, end, win.back ?? [], o)
  wallZ(g, x0 + 0.15, rect(z0 + 0.15, y, z1 - 0.15, y + eave), win.left ?? [], o); wallZ(g, x1, rect(z0 + 0.15, y, z1 - 0.15, y + eave), win.right ?? [], o)
  const rects = (l) => (l ?? []).filter((v) => !Array.isArray(v[0]))
  for (const v of rects(win.front)) frame(g, 'x', z1 - 0.03, v, v[4] ?? bars, fr); for (const v of rects(win.right)) frame(g, 'z', x1 - 0.03, v, v[4] ?? bars, fr); for (const v of rects(win.left)) frame(g, 'z', x0 + 0.12, v, v[4] ?? bars, fr); for (const v of rects(win.back)) frame(g, 'x', z0 + 0.12, v, v[4] ?? bars, fr)
  floor(g, y + 0.06, rect(x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15), [], { t: 0.06, kind })
  const s = rise / h, at = (x) => y + eave + rise - Math.abs(x - xm) * s + 0.03
  if (wood || open) { const n = Math.max(2, Math.round((z1 - z0) / 1.2)); for (let i = 0; i <= n; i++) { const z = z0 + 0.35 + (z1 - z0 - 0.7) * i / n; if (!open || wood) for (const d of [-1, 1]) stick(g, [xm + d * (h - 0.08), at(xm + d * (h - 0.08)) - 0.12, z], [xm, at(xm) - 0.14, z], 0.08, 0.14) } }
  if (!open) {
    for (const d of [-1, 1]) ribbed(g, 'z', [xm + d * (h + over), at(xm + d * (h + over))], [xm, at(xm)], z0 - over, z1 + over, { kind: roof, holes: d > 0 ? lights : [] })
    const a = Math.atan(s); for (const d of [-1, 1]) { const m = box(g, -0.17, -0.02, z0 - over - 0.03, 0.17, 0.03, z1 + over + 0.03, roof); m.rotation.z = -d * a; m.position.set(xm + d * 0.16 * Math.cos(a), at(xm) + 0.16 - 0.15 * Math.sin(a), (z0 + z1) / 2) }
  }
}

function yard({ open }) {
  const g = new THREE.Group(), y = 0.1, h = 2.9, A = 7.2, B = 2.7
  base(g, -10.5, -10, 10.5, 10.5)
  floor(g, y, rect(-A, -A, A, A), [], { t: 0.1, kind: 'white' })
  // outer walls, then the walls round the yard
  wallX(g, A, rect(-A, y, A, h + 0.45), [[-0.9, y + 0.03, 0.5, 2.5], [2.4, 0.9, 5.8, 2.3], [-5.6, 1.5, -2.8, 2.3]]); frame(g, 'x', A - 0.04, [2.4, 0.9, 5.8, 2.3], 2); frame(g, 'x', A - 0.04, [-5.6, 1.5, -2.8, 2.3], 2)
  wallX(g, -A + 0.15, rect(-A, y, A, h + 0.45), [[-5, 0.7, -1, 2.4], [1, 0.7, 5, 2.4]])
  wallZ(g, A, rect(-A + 0.15, y, A - 0.15, h + 0.45), [[-5.4, y + 0.03, -1.6, 2.5], [0.6, 0.9, 1.9, 2.3], [3.2, 0.9, 4.5, 2.3]]); frame(g, 'z', A - 0.04, [-5.4, y + 0.03, -1.6, 2.5], 2); frame(g, 'z', A - 0.04, [0.6, 0.9, 1.9, 2.3], 0); frame(g, 'z', A - 0.04, [3.2, 0.9, 4.5, 2.3], 0)
  wallZ(g, -A + 0.15, rect(-A + 0.15, y, A - 0.15, h + 0.45), [[-3, 0.9, 1, 2.3]])
  const glass = [-B + 0.2, y + 0.02, B - 0.2, 2.6]
  for (const [f, k, at] of [[wallX, 'x', B + 0.12], [wallX, 'x', -B], [wallZ, 'z', B + 0.12], [wallZ, 'z', -B]]) { f(g, at, rect(-B, y, B, h), [glass], { t: 0.12 }); frame(g, k, at - 0.02, glass, 3) }
  floor(g, y + 0.05, rect(-0.85, B, 0.45, A + 3.2), [], { t: 0.05, kind: 'signal' }); floor(g, y + 0.05, rect(-0.85, -1.7, 0.45, B), [], { t: 0.05, kind: 'signal' })
  tree(g, 1.5, y, -0.9, 5.4, 1.35); tree(g, -8.7, 0, 8.4, 4.6, 1.2); tree(g, 9, 0, -8.6, 5.2, 1.3)
  // rooms
  wallX(g, 0.6, rect(B + 0.1, y, A - 0.15, h), [], { t: 0.1 }); wallX(g, B + 0.1, rect(B + 0.1, y, A - 0.15, h), [[5.2, y, 6.1, 2.2]], { t: 0.1 }); wallZ(g, -1.6, rect(B + 0.1, y, A - 0.15, h), [[3, y, 3.9, 2.2]], { t: 0.1 }); wallX(g, -0.9, rect(-A + 0.15, y, -B - 0.1, h), [[-3.8, y, -2.9, 2.2]], { t: 0.1 })
  table(g, 3.6, y, -5.7, 2.4, 1); for (let i = 0; i < 3; i++) { chair(g, 4 + i * 0.75, y, -5.95); chair(g, 4 + i * 0.75, y, -4.45, Math.PI) } sofa(g, -1.4, y, -6.6, 2.6); box(g, -6.9, y, -6.9, -3.2, y + 0.9, -6.3); box(g, -6, y, -5.2, -3.6, y + 0.9, -4.3); bed(g, 4.6, y, 0.8, 1.7, 1.9, 'x'); bed(g, 4.3, y, 4.6, 1.5, 2.1); bed(g, -6.7, y, 1.2, 1.7, 2.1, 'x'); table(g, -6.8, y, 5.6, 2, 0.8)
  person(g, -0.2, y + 0.05, 9.4, { turn: 0.4 }); person(g, -0.9, y, 0.7, { turn: 0.9 })
  if (!open) {
    floor(g, h + 0.16, rect(-A + 0.16, -A + 0.16, A - 0.16, A - 0.16), [rect(-B, -B, B, B), rect(3.8, 2.8, 5.0, 4.0), rect(-5.6, 3.6, -4.2, 5)], { t: 0.16 })
    // the taller living room
    const [a, b, c, d] = [2.8, -6.9, 6.95, -2.8]; wallX(g, d, rect(a, h + 0.16, c, h + 1.75), [[a + 0.4, h + 0.55, c - 0.4, h + 1.45]]); frame(g, 'x', d - 0.04, [a + 0.4, h + 0.55, c - 0.4, h + 1.45], 3); wallX(g, b + 0.15, rect(a, h + 0.16, c, h + 1.75), []); wallZ(g, a + 0.15, rect(b + 0.15, h + 0.16, d - 0.15, h + 1.75), []); wallZ(g, c, rect(b + 0.15, h + 0.16, d - 0.15, h + 1.75), [[b + 0.6, h + 0.55, d - 0.6, h + 1.45]]); frame(g, 'z', c - 0.04, [b + 0.6, h + 0.55, d - 0.6, h + 1.45], 2)
    floor(g, h + 1.91, rect(a - 0.3, b - 0.1, c + 0.3, d + 0.3), [], { t: 0.16 })
    box(g, 3.7, h + 0.16, 2.7, 5.1, h + 0.3, 2.8); box(g, 3.7, h + 0.16, 4.0, 5.1, h + 0.3, 4.1); box(g, 3.7, h + 0.16, 2.8, 3.8, h + 0.3, 4.0); box(g, 5.0, h + 0.16, 2.8, 5.1, h + 0.3, 4.0)
  }
  return g
}

function roofs({ open }) {
  const g = new THREE.Group(); base(g, -11.5, -7, 11.5, 8)
  const y = 0.1
  gable(g, { x0: -9.6, x1: -4.8, z0: -4.6, z1: 2.6, eave: 2.5, rise: 2.7, open, win: { front: [[-8.7, y + 0.03, -5.7, 2.4, 2]], right: [[-3.4, 0.9, -1.4, 2.2]], left: [[-3, 0.9, 0, 2.2]] }, lights: [[-2.4, -1.4, 0.35, 0.7]] })
  gable(g, { x0: -2.4, x1: 2.4, z0: -4.6, z1: 4.2, eave: 3.3, rise: 2.9, open, win: { front: [[[-1.7, y + 0.03], [1.7, y + 0.03], [1.7, 3.3], [0, 5.25], [-1.7, 3.3]]], right: [[-0.4, y + 0.03, 3, 2.5, 2]], left: [[-0.4, y + 0.03, 3, 2.5, 2]] }, lights: [[-3, -2, 0.35, 0.7], [0, 1, 0.35, 0.7]] })
  for (const x of [-0.63, 0.57]) wallX(g, 4.16, rect(x, y + 0.03, x + 0.06, 4.5), [], { t: 0.09, kind: 'white' }); wallX(g, 4.16, rect(-1.7, 2.5, 1.7, 2.57), [], { t: 0.09, kind: 'white' })
  gable(g, { x0: 4.8, x1: 9.0, z0: -4.6, z1: 1.6, eave: 2.3, rise: 2.4, open, win: { front: [[5.6, 0.9, 8.2, 2.1, 1]], right: [[-3.6, 0.9, -1.8, 2.1], [-0.6, 0.9, 0.8, 2.1, 0]], left: [] }, lights: [[-2.6, -1.6, 0.35, 0.7]] })
  for (const [a, b] of [[-4.8, -2.4], [2.4, 4.8]]) { wallX(g, -1.2, rect(a, y, b, 2.5), [[a + 0.15, y + 0.03, b - 0.15, 2.3]], { t: 0.1 }); frame(g, 'x', -1.23, [a + 0.15, y + 0.03, b - 0.15, 2.3], 2); wallX(g, -3.2, rect(a, y, b, 2.5), [], { t: 0.1 }); floor(g, y + 0.05, rect(a - 0.1, -3.2, b + 0.1, -1.3), [], { t: 0.05, kind: 'signal' }); if (!open) floor(g, 2.66, rect(a, -3.5, b, -0.9), [], { t: 0.15 }) }
  floor(g, y + 0.05, rect(3.1, -1.2, 4.1, 8), [], { t: 0.05, kind: 'signal' })
  bed(g, -8.6, y, -4.1, 1.7, 2.1); bed(g, -6.6, y, -0.6, 1.1, 2); wallX(g, -1.4, rect(-9.45, y, -4.95, 2.5), [[-7.4, y, -6.5, 2.2]], { t: 0.1 }); table(g, -1.1, y, 0.4, 2.2, 1); for (const [a, b, r] of [[-0.6, 0.1, 0], [0.5, 0.1, 0], [-0.6, 1.7, Math.PI], [0.5, 1.7, Math.PI]]) chair(g, a, y, b, r); box(g, -2.1, y, -4.3, 2.1, y + 0.9, -3.7); box(g, -1.2, y, -2.6, 1.2, y + 0.9, -1.8); sofa(g, 5.4, y, -4, 2.2); table(g, 5.2, y, 0.2, 2, 0.8)
  tree(g, -10, 0, 5.6, 5, 1.35); tree(g, 10.1, 0, 4.6, 5.4, 1.35); tree(g, 7.4, 0, 6.9, 3.4, 0.9); person(g, 3.6, y + 0.05, 5.6, { turn: 0.3 }); person(g, 4.4, 0, 5.2, { turn: 0.3, h: 0.6 }); person(g, 0.2, y, 3.2, { turn: 0.4 })
  return g
}

function back({ open }) {
  const g = new THREE.Group(); base(g, -13.5, -6.5, 13.5, 11)
  const y = 0.05, d0 = -4.6, d1 = 3.2, eave = 5.6, rise = 2.6, zm = (d0 + d1) / 2
  for (let i = -2; i <= 2; i++) {
    const x0 = i * 5.1 - 2.55, x1 = x0 + 5.1, mine = i === 0, w = [[x0 + 0.6, 3.6, x0 + 1.9, 5], [x0 + 3.1, 3.6, x0 + 4.4, 5]]
    wallX(g, d1, rect(x0, y, x1, y + eave), mine ? [rect(x0 + 0.5, y + 0.1, x1 - 0.5, 2.7), w[0], w[1]] : [[x0 + 0.6, 0.9, x0 + 2.2, 2.4], [x0 + 3.2, y + 0.05, x0 + 4.2, 2.3], ...w], { kind: 'grey' })
    for (const v of w) frame(g, 'x', d1 - 0.05, v, 1, mine ? 'white' : 'grey'); if (!mine) frame(g, 'x', d1 - 0.05, [x0 + 0.6, 0.9, x0 + 2.2, 2.4], 1, 'grey')
    wallX(g, d0 + 0.15, rect(x0, y, x1, y + eave), [[x0 + 0.6, 0.9, x0 + 2.2, 2.4], ...w], { kind: 'grey' })
    const side = [[d0 + 0.15, y], [d1 - 0.15, y], [d1 - 0.15, y + eave], [zm, y + eave + rise - 0.05], [d0 + 0.15, y + eave]]
    if (i === -2) wallZ(g, x0 + 0.15, side, [], { kind: 'grey' }); wallZ(g, x1, side, [], { kind: 'grey' })
    if (!(mine && open)) for (const s of [1, -1]) { // plain grey roofs, with a card dormer on ours
      const zE = s > 0 ? d1 + 0.3 : d0 - 0.3, len = Math.hypot(Math.abs(zE - zm), rise * Math.abs(zE - zm) / (d1 - zm)), a = Math.atan(rise / (d1 - zm))
      const p = new THREE.Group(); floor(p, 0.06, rect(x0 + 0.01, 0, x1 - 0.01, len), mine && s > 0 ? [rect(x0 + 0.9, len * 0.3, x1 - 0.9, len * 0.78)] : [], { t: 0.12, kind: 'grey' }); if (s < 0) p.scale.z = -1; const q = new THREE.Group(); q.add(p); q.position.set(0, y + eave + rise, zm); p.rotation.x = s > 0 ? a : a; if (s < 0) { p.scale.z = 1; p.rotation.x = Math.PI - a; p.children[0].position.y = 0.06 } g.add(q)
    }
    if (i % 2 === 0) box(g, x1 - 0.45, y + eave + rise - 0.9, zm - 0.7, x1 + 0.45, y + eave + rise + 1, zm + 0.1, 'grey')
    if (i !== 0) { wallZ(g, x1 + (i === 2 ? 0 : 0.05), rect(d1, 0, 10.4, 1.3), [], { t: 0.1, kind: 'grey' }) }
  }
  wallZ(g, 2.6, rect(8.2, 0, 10.4, 1.3), [], { t: 0.1, kind: 'grey' }); wallZ(g, -2.5, rect(8.2, 0, 10.4, 1.3), [], { t: 0.1, kind: 'grey' })
  if (!open) { // dormer
    const [a, b] = [-1.7, 1.7], y0 = y + eave + 0.35, y1 = y + eave + 2.25; wallX(g, 2.35, rect(a, y0, b, y1), [[a + 0.3, y0 + 0.35, b - 0.3, y1 - 0.25]]); frame(g, 'x', 2.31, [a + 0.3, y0 + 0.35, b - 0.3, y1 - 0.25], 2)
    for (const x of [a + 0.15, b]) wallZ(g, x, [[2.2, y0], [2.2, y1], [-0.2, y1]], []); floor(g, y1 + 0.15, rect(a - 0.2, -0.5, b + 0.2, 2.65), [], { t: 0.15 })
  }
  // the new room at the back
  const E = 8.2, h = 3; wallX(g, E, rect(-2.6, y, 2.6, h), [[-2.1, y + 0.05, 2.1, 2.6]]); frame(g, 'x', E - 0.04, [-2.1, y + 0.05, 2.1, 2.6], 3); wallZ(g, -2.45, rect(d1, y, E - 0.15, h), []); wallZ(g, 2.6, rect(d1, y, E - 0.15, h), [])
  floor(g, y + 0.1, rect(-2.45, d1 - 0.2, 2.45, E - 0.15), [], { t: 0.1 }); floor(g, y + 0.1, rect(-2.4, d0 + 0.15, 2.45, d1 - 0.2), [], { t: 0.1, kind: 'grey' })
  floor(g, y + 0.15, rect(-1.0, d1 - 5, 0, 10.6), [], { t: 0.05, kind: 'signal' })
  if (!open) { floor(g, h + 0.15, rect(-2.75, d1 + 0.02, 2.75, E + 0.35), [rect(-1.6, 4.3, 1.6, 5.7)], { t: 0.15 }); for (const v of [[-1.75, 4.15, 1.75, 4.3], [-1.75, 5.7, 1.75, 5.85], [-1.75, 4.3, -1.6, 5.7], [1.6, 4.3, 1.75, 5.7]]) box(g, v[0], h + 0.15, v[1], v[2], h + 0.42, v[3]) }
  table(g, 0.5, y + 0.1, 5.2, 1.0, 2.2); for (const z of [5.7, 6.7]) { chair(g, 0.25, y + 0.1, z, Math.PI / 2); chair(g, 1.75, y + 0.1, z, -Math.PI / 2) } box(g, 1.8, y + 0.1, 0.2, 2.4, y + 1, 4.4)
  person(g, -0.5, y + 0.15, 9.4, { turn: 0.3 }); person(g, 0.3, y, 9.9, { turn: 0.3, h: 0.6 }); tree(g, -8, 0, 8.6, 4.2, 1.1); tree(g, 5.6, 0, 8.9, 4.8, 1.2); tree(g, 11.4, 0, 7.8, 3.8, 1)
  return g
}

function barn({ open }) {
  const g = new THREE.Group(); base(g, -10, -11, 10.5, 10.5)
  const y = 0.1
  gable(g, { x0: -5.2, x1: 5.2, z0: -8.6, z1: 6, eave: 4.2, rise: 4.1, kind: 'grey', roof: 'grey', open, wood: true, win: { front: [rect(-2.4, y + 0.03, 2.4, 4)], right: [rect(-1.8, y + 0.03, 1.8, 3.6), [-7.4, 1.6, -6.4, 3], [-4.6, 1.6, -3.6, 3], [3.6, 1.6, 4.6, 3]], left: [rect(-1.8, y + 0.03, 1.8, 3.6)] }, lights: [[-6.4, -4.8, 0.3, 0.6], [2.6, 4.2, 0.3, 0.6]] })
  // the new house stands inside, clear of the old walls
  const Y = y + 0.08, h = 2.7
  floor(g, Y + 0.08, rect(-4, -7.6, 4, -2.4), [], { t: 0.12 }); wallX(g, -2.4, rect(-4, Y, 4, h), [[-3.2, Y + 0.1, -0.4, 2.4], [2.2, Y + 0.1, 3.2, 2.3]]); frame(g, 'x', -2.43, [-3.2, Y + 0.1, -0.4, 2.4], 2); wallX(g, -7.45, rect(-4, Y, 4, h), []); wallZ(g, 4, rect(-7.45, Y, -2.55, h), [[-6.8, 0.9, -3.6, 2.3]]); frame(g, 'z', 3.96, [-6.8, 0.9, -3.6, 2.3], 2); wallZ(g, -3.85, rect(-7.45, Y, -2.55, h), [])
  floor(g, h + 0.15, rect(-4, -7.6, 4, -2.4), [[-3.7, -7.3, -2.6, -3.9]], { t: 0.15 }); wallX(g, -2.4, rect(-4, h + 0.15, 4, h + 1.05), [], { t: 0.1 }); bed(g, 1.6, h + 0.15, -6.6, 1.7, 2.1); table(g, -1.8, h + 0.15, -4, 2, 0.8); chair(g, -0.8, h + 0.15, -4.2)
  stairs(g, { x: 0.6, y: Y, z: -2.3, w: 1, rise: h + 0.1 - Y, n: 15, go: 0.27, dir: 'x+' })
  floor(g, y + 0.1, rect(-0.6, -2.3, 0.6, 9.8), [], { t: 0.05, kind: 'signal' })
  box(g, 2.6, y, 1.6, 4.4, y + 1.0, 5.2, 'kraft'); table(g, -4, y, 1.4, 1.2, 3); for (const z of [1.9, 2.9, 3.9]) { chair(g, -4.3, y, z, Math.PI / 2); chair(g, -2.5, y, z, -Math.PI / 2) } sofa(g, 1.2, y, -0.6, 2.4)
  person(g, 0.1, y + 0.1, 8, { turn: 0.3 }); person(g, 1.6, y, 2.6, { turn: 0.5 }); tree(g, 8.9, 0, 8.6, 4.4, 1.1); tree(g, -8.2, 0, 7.4, 5.4, 1.35); tree(g, 8.6, 0, -8, 5.8, 1.45)
  wallX(g, 6.25, rect(2.55, y, 4.95, 4.05), [], { t: 0.12 }); stick(g, [-2.6, 4.2, 6.2], [5.05, 4.2, 6.2], 0.1, 0.12); wallZ(g, 5.45, rect(-3.75, y, -1.85, 3.65), [], { t: 0.12 })
  return g
}

function flat() {
  const g = new THREE.Group(), y = 0.3, h = 3; base(g, -9, -6, 9, 6, 1)
  floor(g, y, rect(-8.4, -5.2, 8.4, 5.2), [], { t: 0.3, kind: 'grey' })
  const o = { kind: 'grey', t: 0.3 }
  wallX(g, -4.9, rect(-8.4, y, 8.4, h), [[-7.2, 1.1, -5.2, 2.7], [-3.4, 1.1, -1.4, 2.7], [1.2, 1.1, 3.2, 2.7], [5.2, 1.1, 7.2, 2.7]], o)
  for (const v of [[-7.2, 1.1, -5.2, 2.7], [-3.4, 1.1, -1.4, 2.7], [1.2, 1.1, 3.2, 2.7], [5.2, 1.1, 7.2, 2.7]]) frame(g, 'x', -5.02, v, 1)
  wallZ(g, -8.1, rect(-4.9, y, 5.2, h), [], o); wallZ(g, 8.4, rect(-4.9, y, 5.2, h), [rect(-3.6, 0.9, -0.6, 2.7)], o); frame(g, 'z', 8.28, [-3.6, 0.9, -0.6, 2.7], 2)
  wallX(g, 5.2, rect(-8.1, y, 8.1, 1.0), [], o) // cut low, so you can look in
  // one long wall: cupboards, bed niche, desk, bookshelves
  const z = 0.9, D = 0.75, parts = [[-8.1, -5.9, 0], [-5.9, -4.9, 1], [-3.9, -1.4, 2], [-1.4, 1.4, 3], [1.4, 3.6, 0], [3.6, 6.4, 2]]
  for (const [a, b, type] of parts) {
    if (type === 1) continue
    box(g, a, y, z, b, h, z + 0.06, 'kraft'); for (const x of [a, b - 0.06]) box(g, x, y, z + 0.06, x + 0.06, h, z + D, 'kraft'); box(g, a + 0.06, h - 0.06, z + 0.06, b - 0.06, h, z + D, 'kraft')
    if (type === 0) { const n = 3, w = (b - a - 0.12) / n; for (let i = 0; i < n; i++) box(g, a + 0.07 + i * w, y + 0.06, z + D - 0.02, a + 0.05 + (i + 1) * w, h - 0.08, z + D + 0.04, 'kraft') }
    if (type === 2) { for (let r = 1; r < 6; r++) box(g, a + 0.06, y + r * 0.45, z + 0.06, b - 0.06, y + r * 0.45 + 0.05, z + D, 'kraft'); for (let c = 1; c < 3; c++) { const x = a + (b - a) * c / 3; box(g, x, y, z + 0.06, x + 0.05, h - 0.06, z + D, 'kraft') } for (let i = 0; i < 26; i++) { const r = Math.floor(rnd() * 6), x = a + 0.12 + rnd() * (b - a - 0.4), w = 0.1 + rnd() * 0.24, s = r === 0 ? 0 : r * 0.45 + 0.05; box(g, x, y + s, z + 0.12, x + w, y + s + 0.2 + rnd() * 0.16, z + D - 0.12, rnd() < 0.12 ? 'signal' : 'white') } }
    if (type === 3) { box(g, a + 0.06, y, z + 0.06, b - 0.06, y + 0.45, z + D + 0.25, 'signal'); box(g, a + 0.06, h - 0.7, z + 0.06, b - 0.06, h - 0.64, z + D, 'kraft') }
  }
  floor(g, y + 0.04, rect(-4.9, z - 0.6, -3.9, 4.9), [], { t: 0.04, kind: 'signal' })
  sofa(g, -7.4, y, -3.9, 2.6); box(g, -6.9, y, -2.4, -5.3, y + 0.32, -1.6); table(g, 0.4, y, -3.4, 2.6, 1.1); for (let i = 0; i < 3; i++) { chair(g, 0.9 + i * 0.8, y, -3.7); chair(g, 0.9 + i * 0.8, y, -2, Math.PI) } bed(g, 5.9, y, 2.4, 1.8, 2.2, 'x'); bed(g, -7.9, y, 2.5, 1.5, 2.1, 'x'); box(g, 5.4, y, -4.8, 8, y + 0.9, -4.2); wallZ(g, 1.6, rect(z + D, y, 4.9, h), [[3, y, 3.9, 2.4]], { t: 0.12 }); wallZ(g, -2.6, rect(z + D, y, 4.9, h), [[3, y, 3.9, 2.4]], { t: 0.12 }); box(g, -2.4, y, 3.9, 0.1, y + 0.5, 4.8)
  person(g, -4.4, y + 0.04, 3.4, { turn: 0.4 }); person(g, 3.9, y, -1.2, { turn: -0.3 })
  return g
}

function saw({ open }) {
  const g = new THREE.Group(); base(g, -12, -8, 12.5, 10)
  const y = 0.1, h = 3.6, n = 4, w = 4.6, x0 = -9.2, D0 = -5.6, D1 = 5.6, up = 2.1
  floor(g, y + 0.05, rect(x0, D0, x0 + n * w, D1), [], { t: 0.12, kind: 'white' })
  const saw = [[x0, y]]; saw.push([x0 + n * w, y]); for (let i = n; i > 0; i--) { saw.push([x0 + i * w, y + h + up]); saw.push([x0 + (i - 1) * w, y + h]) } // steep glass faces right
  const clean = saw.filter((p, i) => i === 0 || Math.hypot(p[0] - saw[i - 1][0], p[1] - saw[i - 1][1]) > 0.01)
  wallX(g, D1, clean, [rect(-4.0, y + 0.03, -0.6, 3.3), [1, 1.1, 4, 2.9], [5.4, 1.1, 8.4, 2.9], [-8.2, 1.1, -5.4, 2.9]]); for (const v of [[1, 1.1, 4, 2.9], [5.4, 1.1, 8.4, 2.9], [-8.2, 1.1, -5.4, 2.9]]) frame(g, 'x', D1 - 0.04, v, 3)
  wallX(g, D0 + 0.15, clean, []); wallZ(g, x0 + 0.15, rect(D0 + 0.15, y, D1 - 0.15, y + h), [[-3, 1.1, 3, 2.9]]); wallZ(g, x0 + n * w, rect(D0 + 0.15, y, D1 - 0.15, y + h), [[-4.4, 1.1, -1.4, 2.9], [0.4, 1.1, 3.4, 2.9]]); frame(g, 'z', x0 + n * w - 0.04, [-4.4, 1.1, -1.4, 2.9], 3); frame(g, 'z', x0 + n * w - 0.04, [0.4, 1.1, 3.4, 2.9], 3)
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w, b = a + w
    if (!open) { ribbed(g, 'z', [a - 0.05, y + h + 0.02], [b, y + h + up + 0.02], D0 - 0.2, D1 + 0.2); const s = (a) => [D0 + 0.1, y + h + 0.05, D1 - 0.1, y + h + up - 0.05]; frame(g, 'z', b - 0.02, s(b), 9) }
    else if (i) stick(g, [a, y + h + 0.1, D0 + 0.2], [a, y + h + 0.1, D1 - 0.2], 0.14, 0.26)
    if (i) for (const z of [-1.9, 1.9]) rod(g, [a, y, z], [a, y + h, z], 0.08, 'white')
  }
  floor(g, y + 0.09, rect(-3.6, -4.8, -1, 9.6), [], { t: 0.05, kind: 'signal' })
  for (const [a, z] of [[1, -4], [1, -1], [1, 2], [5.4, -4], [5.4, -1], [5.4, 2]]) { table(g, a, y + 0.05, z, 2.8, 1.2, 0.9); box(g, a + 0.3 + rnd(), y + 0.95, z + 0.3, a + 1.3 + rnd(), y + 1.1 + rnd() * 0.4, z + 0.8, rnd() < 0.5 ? 'kraft' : 'wood') }
  box(g, -8.9, y, -5.2, -8.2, y + 2.4, 1.6, 'kraft'); wallZ(g, -5, rect(D0 + 0.15, y, 0.4, h), [[-2, y + 0.06, -0.8, 2.3]], { t: 0.12 }); table(g, -8, y + 0.05, -3.8, 2, 1); table(g, -8, y + 0.05, 2.6, 2.4, 1); chair(g, -7, y + 0.05, 2.4)
  person(g, -2.4, y + 0.09, 7.6, { turn: 0.4 }); person(g, 4.4, y, 0.4, { turn: 0.6 }); person(g, -0.2, y, 7, { turn: 0.2 }); person(g, 0.3, y, -2.4, { turn: 0.2 }); tree(g, 11, 0, 8, 4.8, 1.2); tree(g, -10.6, 0, 8.2, 4.2, 1.1)
  return g
}

function slim({ open }) {
  const g = new THREE.Group(); base(g, -10.5, -7, 10.5, 9)
  // neighbours
  const next = (a, b, h, rows) => { const w = []; for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) { const x = a + 1 + c * ((b - a - 1) / 2); w.push([x, 1 + r * 3.1, x + 1.3, 2.8 + r * 3.1]) } wallX(g, 4, rect(a, 0, b, h), w, { kind: 'grey' }); wallX(g, -5.6, rect(a, 0, b, h), [], { kind: 'grey' }); wallZ(g, a + 0.15, rect(-5.6, 0, 3.85, h), [], { kind: 'grey' }); wallZ(g, b, rect(-5.6, 0, 3.85, h), [], { kind: 'grey' }); for (let r = 1; r < rows; r++) floor(g, r * 3.1, rect(a + 0.15, -5.6, b - 0.15, 3.85), [], { t: 0.12, kind: 'grey' }); floor(g, h - 0.35, rect(a + 0.15, -5.6, b - 0.15, 3.85), [], { t: 0.15, kind: 'grey' }) }
  next(-9.6, -3.2, 9.8, 3); next(3.2, 9.6, 6.7, 2)
  const H = 3.2, n = 4, X = 3.05
  for (let i = 0; i <= n; i++) floor(g, 0.12 + i * H, rect(-X, -5.6, X, 3.6), i && i < n ? [] : [], { t: 0.18, kind: i ? 'kraft' : 'white' })
  for (let i = 0; i < n; i++) {
    const y = 0.12 + i * H, t = y + H - 0.18
    for (const x of [-X + 0.12, 0, X - 0.12]) for (const z of [-5.4, -1, 3.4]) stick(g, [x, y, z], [x, t, z], 0.16, 0.16)
    for (const z of [-5.4, -1, 3.4]) stick(g, [-X, t - 0.13, z], [X, t - 0.13, z], 0.14, 0.24)
    if (!open || i === 0) for (const [a, b] of [[-X + 0.22, -0.1], [0.1, X - 0.22]]) frame(g, 'x', 3.36, i === 0 && a > 0 ? [a, y + 0.02, b, t - 0.25] : [a, y + 0.02, b, t - 0.25], 1)
    if (i > 1) { wallZ(g, X, rect(-5.6, y, 3.3, t), [[-4.8, y + 0.9, -1.6, t - 0.5], [-0.4, y + 0.9, 2.6, t - 0.5]], { t: 0.12 }); for (const v of [[-4.8, y + 0.9, -1.6, t - 0.5], [-0.4, y + 0.9, 2.6, t - 0.5]]) frame(g, 'z', X - 0.02, v, 2) } if (i > 2) wallZ(g, -X + 0.12, rect(-5.6, y, 3.3, t), [], { t: 0.12 })
    wallX(g, -5.45, rect(-X, y, X, t), [], { t: 0.12 })
    for (const [a, z] of i === 0 ? [[-2.4, 1.2]] : [[-2.5, 1.4], [0.6, 1.4], [-2.5, -2.6], [0.6, -2.6]]) { table(g, a, y, z, 1.8, 0.8); chair(g, a + 0.9, y, z - 0.25, 0.2) }
    person(g, [1.6, -0.6, 1.4, -1.2][i], y, [2.6, 0.6, 0.4, 2.2][i], { turn: 0.3 })
  }
  // the stair climbs the front
  for (let i = 0; i < n - 1; i++) { const y = 0.12 + i * H, right = i % 2 === 0; stairs(g, { x: right ? -2 : 2, y, z: 3.75, w: 1.05, rise: H, n: 16, go: 0.25, dir: right ? 'x+' : 'x-', t: 0.1 }); floor(g, y + H, right ? rect(2, 3.62, 3.05, 4.85) : rect(-3.05, 3.62, -2, 4.85), [], { t: 0.14, kind: 'signal' }) }
  floor(g, 0.1, rect(-3.05, 3.62, -1.9, 8.6), [], { t: 0.08, kind: 'signal' })
  for (const x of [-2.95, 2.95]) rod(g, [x, 0, 4.75], [x, 0.12 + H * (x < 0 ? 2 : 3), 4.75], 0.05, 'white')
  floor(g, 0.12 + n * H + 0.3, rect(-X, -5.6, X, 3.6), [rect(-X + 0.15, -5.45, X - 0.15, 3.45)], { t: 0.3 })
  tree(g, 8.4, 0, 6.2, 5, 1.25); tree(g, -7.4, 0, 7.2, 4.4, 1.15); person(g, -2.4, 0.1, 7.2, { turn: 0.4 }); person(g, 0.8, 0, 7, { turn: -0.2 })
  return g
}


// Three rough ideas for one plot, in white and brown card
function ideas() {
  const g = new THREE.Group()
  ;[-15, 0, 15].forEach((dx, i) => {
    const m = new THREE.Group(); m.position.x = dx; g.add(m)
    for (let k = 0; k < 4; k++) { const pts = [[5.6, -5.6], [-5.6, -5.6]]; for (let q = 0; q <= 40; q++) { const x = -5.6 + 11.2 * q / 40; pts.push([x, k === 0 ? 5.6 : 3.4 - k * 2.1 + 0.6 * Math.sin(x * 0.45 + k * 0.2)]) } floor(m, k * 0.35, pts, [], { t: 0.345, kind: 'grey' }) }
    const y = 0.35
    if (i === 0) { box(m, -4, y, -1.6, 3.6, y + 2.8, 1.6, 'wood'); box(m, -1, y + 2.8, -1.6, 3.6, y + 5.2, 1.6, 'wood'); box(m, 0.4, 0, 1.6, 1.2, y + 0.3, 5.6, 'signal') }
    if (i === 1) { for (const [a, b, h] of [[-4, -1.4, 3.6], [1, 4, 5]]) wallX(m, 1.9, [[a, y], [b, y], [b, y + h - 1.6], [(a + b) / 2, y + h], [a, y + h - 1.6]], [], { t: 4.4, kind: 'wood' }); box(m, -1.4, y, -1.4, 1, y + 2.3, 0.6, 'white'); box(m, -0.6, 0, 0.6, 0.2, y + 0.3, 5.6, 'signal') }
    if (i === 2) { wallX(m, 1.4, [[-3.6, y], [3.8, y], [3.8, y + 2.2], [0.1, y + 4.6], [-3.6, y + 2.2]], [], { t: 4.2, kind: 'wood' }); box(m, -4.6, y, 0.2, -1, y + 2.4, 3, 'white'); box(m, 1, 0, 1.4, 1.8, y + 0.3, 5.6, 'signal') }
    tree(m, -4.6, i === 1 ? 0.3 : 0, 4.6, 3.4, 0.95, 'white', 8); person(m, 2.8, 0.35, 3.0, { turn: 0.4 })
  })
  return g
}
// People of card, standing on the table. The one in the signal colour is the visitor.
const smooth = (pts, n = 160) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((v) => [v.x, v.y])
const head = (x, y, r = 0.118) => Array.from({ length: 22 }, (_, i) => { const a = -1.15 + i / 21 * (Math.PI + 2.3); return [x + Math.cos(a) * r, y + Math.sin(a) * r * 1.14] })
const FIGURES = {
  plain: { r: [[0.03, 0], [0.19, 0], [0.19, 0.05], [0.12, 0.09], [0.13, 0.5], [0.15, 0.86], [0.2, 0.84], [0.24, 0.9], [0.225, 1.12], [0.22, 1.34], [0.18, 1.45], [0.06, 1.5]], l: [[-0.06, 1.5], [-0.18, 1.45], [-0.22, 1.34], [-0.225, 1.12], [-0.24, 0.9], [-0.2, 0.84], [-0.15, 0.86], [-0.13, 0.5], [-0.12, 0.09], [-0.19, 0.05], [-0.19, 0], [-0.03, 0]], gap: [[-0.02, 0.1], [0, 0.72], [0.02, 0.1]] },
  coat: { r: [[0.05, 0], [0.15, 0], [0.16, 0.04], [0.1, 0.08], [0.1, 0.42], [0.24, 0.44], [0.2, 0.8], [0.17, 1.02], [0.21, 1.2], [0.2, 1.36], [0.15, 1.44], [0.05, 1.49]], l: [[-0.05, 1.49], [-0.15, 1.44], [-0.2, 1.36], [-0.21, 1.2], [-0.17, 1.02], [-0.2, 0.8], [-0.24, 0.44], [-0.1, 0.42], [-0.1, 0.08], [-0.16, 0.04], [-0.15, 0], [-0.05, 0]], gap: [[-0.03, 0.1], [-0.02, 0.4], [0.02, 0.4], [0.03, 0.1]] },
  hip: { r: [[0.05, 0], [0.22, 0], [0.22, 0.05], [0.15, 0.09], [0.15, 0.5], [0.16, 0.86], [0.17, 0.95], [0.34, 1.13], [0.36, 1.19], [0.23, 1.4], [0.17, 1.46], [0.06, 1.5]], l: [[-0.06, 1.5], [-0.18, 1.45], [-0.23, 1.34], [-0.24, 1.12], [-0.25, 0.86], [-0.2, 0.8], [-0.16, 0.86], [-0.15, 0.5], [-0.16, 0.09], [-0.23, 0.05], [-0.23, 0], [-0.07, 0]], gap: [[-0.05, 0.1], [0, 0.74], [0.04, 0.1]] },
}
function figure(g, name, x, z, h, turn, kind) {
  const f = FIGURES[name], pts = [...smooth(f.r), ...head(0, 1.665), ...smooth(f.l), ...smooth(f.gap, 30)], c = new THREE.Group()
  const m = wallX(c, 0.03, pts.map(([a, b]) => [a * h * 1.1, b * h]), name === 'hip' ? [[[0.2 * h, 1.06 * h], [0.29 * h, 1.16 * h], [0.23 * h, 1.27 * h]]] : [], { t: 0.06, kind }); m.position.z = 0.03
  const d = floor(c, 0.0, Array.from({ length: 60 }, (_, i) => [Math.cos(i / 60 * 6.2832) * 0.36, Math.sin(i / 60 * 6.2832) * 0.3]), [], { t: 0.05, kind: kind === 'signal' ? 'signal' : 'kraft' }); d.position.y = 0; c.position.set(x, 0.05, z); c.rotation.y = turn; g.add(c); return c
}
function people() {
  const g = new THREE.Group()
  figure(g, 'hip', -2.4, 0.05, 1.03, 0.2, 'dark'); figure(g, 'coat', -0.8, -0.1, 0.98, -0.12, 'kraft'); figure(g, 'plain', 0.8, 0.05, 1.07, 0.08, 'mid')
  const c = figure(g, 'coat', 2.4, 0, 0.97, -0.35, 'signal'); c.userData.you = true
  rod(g, [0.47, 0.9, 0.15], [1.21, 1.22, 0.17], 0.045, 'grey') // a roll of drawings
  return g
}
// The streets round the studio. The way from the station is the signal colour.
function map() {
  const g = new THREE.Group(); floor(g, 0, rect(-30, -21, 30, 21), [], { t: 0.6, kind: 'grey' })
  const xs = [-30, -17.5, -4, 9.5, 21, 30], zs = [-21, -11, 1, 12.5, 21]
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const a = xs[i] + (i ? 1.5 : 0.6), b = xs[i + 1] - (i < 4 ? 1.5 : 0.6), c = zs[j] + (j ? 1.4 : 0.6), d = zs[j + 1] - (j < 3 ? 1.4 : 0.6)
    if (i === 1 && j === 2) { for (let k = 0; k < 9; k++) tree(g, a + 1.2 + rnd() * (b - a - 2.4), 0, c + 1 + rnd() * (d - c - 2), 2.6 + rnd() * 1.4, 1 + rnd() * 0.4, 'white', 7); continue } // the park
    if (i === 0 && j === 1) { for (let k = 0; k < 4; k++) box(g, a, 0, c + k * 2.3, b, 0.25, c + k * 2.3 + 0.35, 'dark'); box(g, a + 1, 0, d - 1.8, b - 0.6, 2.2, d - 0.3, 'white'); continue } // station
    const n = 2 + Math.floor(rnd() * 2), w = (b - a) / n
    for (let k = 0; k < n; k++) for (const [e, f] of [[c, c + (d - c) * 0.42], [d - (d - c) * 0.42, d]]) { const ours = i === 3 && j === 1 && k === 0 && f === d, h = ours ? 2.8 : 1 + rnd() * 1.7; ours ? wallX(g, f, [[a, 0], [a + w - 0.15, 0], [a + w - 0.15, h], [a + w / 2, h + 1.9], [a, h]], [], { t: f - e, kind: 'wood' }) : box(g, a + k * w, 0, e, a + (k + 1) * w - 0.15, h, f, 'white') }
  }
  const path = [[-18.6, -0.3], [-18.6, 1.55], [13.0, 1.55], [13.0, -0.35]], t = 0.45
  floor(g, 0.12, rect(-19, -1.6, -18.2, 1.4 + t), [], { t: 0.12, kind: 'signal' }); floor(g, 0.12, rect(-18.2, 0.8, 12.6, 1.4 + t - 0.25), [], { t: 0.12, kind: 'signal' }); floor(g, 0.12, rect(11.8, -0.4, 12.6, 0.8), [], { t: 0.12, kind: 'signal' })
  return g
}
// The table in the studio: sheets, a rule, a knife, offcuts and the model
function desk({ sheets }) {
  const g = new THREE.Group()
  const sheet = (img, x, z, w, h, turn, y = 0.03) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, h), new THREE.MeshPhysicalMaterial({ map: img, roughness: 0.9, specularIntensity: 0.2 })); m.position.set(x, y, z); m.rotation.y = turn; m.userData.kind = 'white'; g.add(m) }
  sheet(sheets[0], -11.5, 1.5, 15, 15 * 0.75, 0.12); sheet(sheets[1], -6, -9.4, 13, 13 * 0.75, -0.14, 0.06); sheet(sheets[2], 11, 8.2, 13, 13 * 0.75, -0.2)
  // steel rule, pencil, knife
  const r = new THREE.Group(); box(r, -9, 0.0, -0.75, 9, 0.12, 0.75, 'white'); for (let i = 0; i <= 90; i++) box(r, -8.9 + i * 0.198, 0.12, 0.72 - (i % 10 === 0 ? 0.62 : i % 5 === 0 ? 0.44 : 0.28), -8.9 + i * 0.198 + 0.03, 0.125, 0.74, 'dark'); r.position.set(-7, 0.02, 11.4); r.rotation.y = 0.3; g.add(r)
  rod(g, [2.6, 0.32, 12.6], [9.2, 0.32, 15.4], 0.3, 'signal'); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.1, 20), card('wood', 0.4)[0]); tip.userData.kind = 'wood'; tip.position.set(2.1, 0.32, 12.39); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-6.6, 0, -2.8).normalize()); g.add(tip)
  // offcuts
  for (let i = 0; i < 9; i++) { const c = new THREE.Group(), a = 0.8 + rnd() * 2.2, b = 0.5 + rnd() * 1.6; floor(c, 0.16, [[0, 0], [a, 0.1 * rnd()], [a * (0.6 + rnd() * 0.4), b], [0, b * (0.7 + rnd() * 0.3)]], [], { t: 0.15 }); c.position.set(4 + rnd() * 13, 0, -13 + rnd() * 5); c.rotation.y = rnd() * 6; g.add(c) }
  const m = roofs({}); m.scale.setScalar(0.62); m.position.set(7.4, 0.4, -1.6); m.rotation.y = -0.12; g.add(m)
  return g
}
export const EXTRA = { ideas, people, map, desk }
export const PROJECTS = { yard, roofs, back, barn, flat, saw, slim }
