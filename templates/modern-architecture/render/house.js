// The house on a slope. Every storey is a group of its own, so the model can
// be taken apart. Signal colour = the way in: garden steps, hall, stair.
import { THREE, rnd, mix, rect, wallX, wallZ, floor, box, stick, rod, frame, stairs, ribbed, contours, tree, person, bed, table, chair, sofa } from './kit.js'

export const UP = 2.86, EAVE = 1.75, RISE = 2.55
const G = { x0: -6.5, x1: 3.5, z0: -3.4, z1: 3.0, h: 2.7 }, U = { x0: -3.5, x1: 7.5, z0: -3.0, z1: 2.6 }, MID = -0.2

export function house({ only, cut = 99, people = true, trees = true, steps = true } = {}) {
  const on = (n) => !only || only.includes(n), all = new THREE.Group()
  const part = (n) => { const g = new THREE.Group(); g.name = n; all.add(g); return g }
  const front = Math.min(10.2, cut), sec = cut < 90

  if (on('ground')) {
    const g = part('ground')
    contours(g, { x0: -9.4, x1: 10.4, back: -7.6, front, from: -8, to: 6, edge: (k, x) => {
      const wave = 0.7 * Math.sin(x * 0.27 + 0.6) + 0.35 * Math.sin(x * 0.61 + k * 0.25)
      if (k < 0) return k <= -7 ? 99 : 5.3 + (-k - 1) * 0.8 + wave * 0.7          // falls to the street
      const slope = -4.7 - k * 0.42 + wave * 0.6                                          // rises behind
      return x > -7.6 && x < 8.8 ? Math.min(slope, -4.4) : slope + 1.6 * Math.min(1, Math.max(0, (x > 0 ? x - 8.8 : -7.6 - x) / 1.4))
    } })
    // concrete slab and strips the house stands on
    floor(g, 0.12, rect(G.x0 - 0.15, G.z0 - 0.15, G.x1 + 0.15, Math.min(G.z1 + 0.15, cut)), [], { t: 0.13, kind: 'white' })
    floor(g, 0.1, rect(3.8, -2.9, 8.2, Math.min(3.4, cut)), [], { t: 0.1, kind: 'white' })
    if (steps && !sec) {
      floor(g, 0.05, rect(1.95, 3.15, 3.05, 6.0), [], { t: 0.06, kind: 'signal' })
      stairs(g, { x: 1.95, y: -1.8, z: 10.2, w: 1.1, rise: 1.85, n: 12, go: 0.355, dir: 'z-', solid: true })
    }
    if (trees && !sec) { if (trees !== 'right') tree(g, -7.7, -0.3, 5.6, 5.2, 1.45); tree(g, 8.9, 0.6, -5.4, 6.2, 1.6); tree(g, 8.6, -1.5, 8.6, 3.8, 1.05) }
    if (trees && sec) { tree(g, -8, 0, 1, 5.6, 1.3); tree(g, 9.2, 0, 0.6, 6.4, 1.1) }
    if (people && !sec) { person(g, 0.9, 0, 6, { turn: 0.5 }); person(g, 0.45, 0, 5.6, { turn: 0.5, h: 0.62 }) }
    if (people && sec) person(g, 6.4, 0.1, 1.6, { turn: 0.2 })
  }

  if (on('floor1')) {
    const g = part('floor1'), y = 0.12, w1 = Math.min(G.z1, cut)
    const door = [1.95, y, 3.05, 2.32], big = [-3.6, 0.5, 1.2, 2.42], side = [-2.4, y, 1.6, 2.42]
    floor(g, y + 0.1, rect(G.x0, G.z0, G.x1, w1), [], { t: 0.1 })
    const Y = y + 0.1
    if (!sec) {
      wallX(g, G.z1, rect(G.x0, y, G.x1, G.h), [door.map((v, i) => (i === 1 ? v + 0.03 : v)), big, [-5.7, 1.1, -4.5, 2.2]])
      frame(g, 'x', G.z1 - 0.04, big, 3); frame(g, 'x', G.z1 - 0.04, [-5.7, 1.1, -4.5, 2.2], 0)
    }
    wallX(g, G.z0 + 0.15, rect(G.x0, y, G.x1, G.h), [[-5.4, 1, -3.4, 2.2], [0.4, 1, 2.6, 2.2]])
    wallZ(g, G.x0 + 0.15, rect(G.z0, y, w1, G.h), [side.map((v, i) => (i === 1 ? v + 0.03 : v))]); frame(g, 'z', G.x0 + 0.1, side, 2)
    wallZ(g, G.x1, rect(G.z0, y, w1, G.h), [[-2.2, y + 0.03, 0.6, 2.42]]); frame(g, 'z', G.x1 - 0.04, [-2.2, y + 0.03, 0.6, 2.42], 1)
    // rooms
    wallZ(g, -2.9, rect(G.z0 + 0.15, Y, 1.1, G.h), [[-1.6, Y + 0.01, -0.5, 2.2]], { t: 0.1 })
    wallX(g, 1.25, rect(-0.4, Y, G.x1 - 0.15, G.h), [[2.0, Y + 0.01, 2.95, 2.2]], { t: 0.1 })
    // hall and stair: the way through the house
    floor(g, Y + 0.04, rect(1.5, 1.3, 3.2, Math.min(2.85, cut)), [], { t: 0.05, kind: 'signal' })
    stairs(g, { x: 1.5, y: Y, z: 1.42, w: 1.02, rise: UP + 0.1 - Y, n: 15, go: 0.272, dir: 'x-' })
    // kitchen, table, sofa
    box(g, -2.8, Y, -3.2, 0.2, Y + 0.9, -2.6); box(g, -1.7, Y, -1.5, 0.3, Y + 0.9, -0.7)
    table(g, 1.1, Y, -2.3, 1.7, 0.9); for (const [a, b, r] of [[1.5, -2.55, 0], [2.4, -2.55, 0], [1.5, -1.15, Math.PI], [2.4, -1.15, Math.PI]]) chair(g, a, Y, b, r)
    sofa(g, -5.9, Y, -2.9, 2.4); box(g, -5.4, Y, -1.4, -4.2, Y + 0.32, -0.8); box(g, -6.2, Y, 1.4, -5.8, Y + 1.9, 2.4)
    if (people) { person(g, -0.7, Y, -0.35, { turn: 0.2 }); person(g, -3.9, Y, 0.4, { turn: -0.4 }) }
  }

  if (on('floor2')) {
    const g = part('floor2'), y = UP - 0.16, z1 = Math.min(U.z1, cut)
    // one plate: terrace on the left, rooms on the right
    floor(g, UP, [[G.x0, G.z0], [G.x1, G.z0], [G.x1, U.z0], [U.x1, U.z0], [U.x1, z1], [G.x1, z1], [G.x1, Math.min(G.z1, cut)], [G.x0, Math.min(G.z1, cut)]], [[-2.55, 1.4, 1.35, Math.min(2.44, cut - 0.02)]], { t: 0.16 })
    for (const m of [[G.x0 + 0.12, [G.z0, UP, Math.min(G.z1, cut), UP + 0.5]]]) wallZ(g, m[0], rect(...m[1]), [], { t: 0.12 })
    if (!sec) wallX(g, G.z1, rect(G.x0 + 0.12, UP, U.x0, UP + 0.5), [], { t: 0.12 })
    wallX(g, G.z0 + 0.12, rect(G.x0 + 0.12, UP, U.x0, UP + 0.5), [], { t: 0.12 })
    const wide = [-2.6, UP + 0.45, 1.4, UP + 1.5], two = [4.4, UP + 0.45, 6.4, UP + 1.5]
    if (!sec) { wallX(g, U.z1, rect(U.x0, UP, U.x1, UP + EAVE), [wide, two]); frame(g, 'x', U.z1 - 0.04, wide, 3); frame(g, 'x', U.z1 - 0.04, two, 1) }
    wallX(g, U.z0 + 0.15, rect(U.x0, UP, U.x1, UP + EAVE), [[-1.6, UP + 0.5, 0.4, UP + 1.5], [3.4, UP + 0.5, 5.4, UP + 1.5]])
    const top = UP + EAVE + RISE, gable = (z) => UP + EAVE + RISE * (1 - Math.abs(z - MID) / 2.8), zc = Math.min(U.z1, cut)
    const end = sec ? [[U.z0, UP], [zc, UP], [zc, gable(zc)], [MID, top], [U.z0, UP + EAVE]] : [[U.z0, UP], [U.z1, UP], [U.z1, UP + EAVE], [MID, top], [U.z0, UP + EAVE]]
    const eye = [[-1.75, UP + 0.02], [1.35, UP + 0.02], [1.35, UP + 1.95], [MID, UP + 3.35], [-1.75, UP + 1.95]]
    wallZ(g, U.x1, end, [eye])
    for (const z of [-1.75, 1.29]) wallZ(g, U.x1 - 0.04, rect(z, UP + 0.02, z + 0.06, UP + 1.95), [], { t: 0.09, kind: 'white' })
    wallZ(g, U.x1 - 0.04, rect(-0.23, UP + 0.02, -0.17, UP + 3.3), [], { t: 0.09, kind: 'white' }); wallZ(g, U.x1 - 0.04, rect(-1.7, UP + 1.95, 1.3, UP + 2.01), [], { t: 0.09, kind: 'white' })
    wallZ(g, U.x0 + 0.15, end, [[-1.4, UP + 0.02, 0.6, UP + 2.15]]); frame(g, 'z', U.x0 + 0.1, [-1.4, UP + 0.02, 0.6, UP + 2.15], 1)
    const wall = (x, holes) => wallZ(g, x, [[U.z0 + 0.15, UP], [1.35, UP], [1.35, UP + EAVE + 0.55], [MID, UP + EAVE + 0.55], [U.z0 + 0.15, UP + EAVE]], holes, { t: 0.1 })
    wall(1.9, [[0.1, UP + 0.02, 1.0, UP + 2.05]]); wall(-0.6, [[0.1, UP + 0.02, 1.0, UP + 2.05]])
    floor(g, UP + 0.04, rect(-3.3, 1.42, -2.6, Math.min(2.42, cut)), [], { t: 0.05, kind: 'signal' })
    floor(g, UP + 0.04, rect(-3.3, 0.3, 7.2, 1.36), [], { t: 0.05, kind: 'signal' })
    bed(g, 4.6, UP, -2.7, 1.7, 2.1); box(g, 2.0, UP, -2.75, 2.6, UP + 1.6, -1); table(g, 5.0, UP, 1.55, 1.9, 0.7); chair(g, 5.6, UP, 1.5, 0.1)
    bed(g, -0.4, UP, -2.75, 1.0, 2.0); table(g, -2.9, UP, -2.7, 1.7, 0.7); chair(g, -2, UP, -1.75, Math.PI)
    if (people) person(g, 3.6, UP + 0.04, 0.8, { turn: 0.3 })
  // two posts under the overhang
    rod(g, [7.0, 0.1, 2.1], [7.0, UP - 0.16, 2.1], 0.07, 'white'); rod(g, [7.0, 0.1, -2.5], [7.0, UP - 0.16, -2.5], 0.07, 'white')
    if (people) person(g, -5.2, UP, 0.6, { turn: 0.8 })
  }

  if (on('frame')) {
    const g = part('frame'), y = UP + EAVE, top = y + RISE - 0.16, zc = Math.min(U.z1, cut)
    const line = (z) => top - (RISE - 0.02) * Math.abs(z - MID) / 2.8
    stick(g, [U.x0 + 0.2, top - 0.06, MID], [U.x1 - 0.2, top - 0.06, MID], 0.12, 0.2)
    if (!sec) stick(g, [U.x0 + 0.2, y + 0.05, U.z1 - 0.1], [U.x1 - 0.2, y + 0.05, U.z1 - 0.1], 0.12, 0.1)
    stick(g, [U.x0 + 0.2, y + 0.05, U.z0 + 0.1], [U.x1 - 0.2, y + 0.05, U.z0 + 0.1], 0.12, 0.1)
    for (let i = 0; i < 11; i++) {
      const x = mix(U.x0 + 0.34, U.x1 - 0.34, i / 10)
      stick(g, [x, line(U.z0 + 0.06) + 0.04, U.z0 + 0.06], [x, top, MID], 0.09, 0.15)
      if (!sec) stick(g, [x, line(zc - 0.06) + 0.04, zc - 0.06], [x, top, MID], 0.09, 0.15)
      if (i % 2 === 0) stick(g, [x, y + 1.5, MID - 1.05], [x, y + 1.5, sec ? MID : MID + 1.05], 0.06, 0.12)
    }
  }

  if (on('roof')) {
    const g = part('roof'), y = UP + EAVE, o = 0.42, s = RISE / 2.8, zc = Math.min(U.z1 + o, cut), at = (z) => y + RISE - Math.abs(z - MID) * s + 0.03
    const light = [[-1.1, 0.3, 0.42, 0.72], [4.6, 5.6, 0.42, 0.72]]
    if (!sec) ribbed(g, 'x', [U.z1 + o, at(U.z1 + o)], [MID, at(MID)], U.x0 - 0.35, U.x1 + 0.35, { holes: light })
    ribbed(g, 'x', [U.z0 - o, at(U.z0 - o)], [MID, at(MID)], U.x0 - 0.35, U.x1 + 0.35, { holes: [[0.6, 2.0, 0.42, 0.72]] })
    // ridge strip and rooflight frames
    const a = Math.atan(s)
    for (const d of sec ? [-1] : [1, -1]) { const m = box(g, U.x0 - 0.38, -0.02, 0, U.x1 + 0.38, 0.03, 0.34, 'kraft'); m.geometry.translate(0, 0, 0); m.rotation.x = d * a; m.position.set((U.x0 + U.x1) / 2, at(MID) + 0.17 - 0.17 * Math.sin(a) * 1, MID + d * 0.17 * Math.cos(a)) }
    // a card box for the flue
    const chim = sec ? null : box(g, 1.9, y + 1.5, -1.5, 2.6, y + 3.3, -0.8, 'white')
    if (chim) box(g, 1.82, y + 3.3, -1.58, 2.68, y + 3.4, -0.72, 'white')
  }
  return all
}
