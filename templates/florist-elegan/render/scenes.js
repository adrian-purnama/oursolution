// What is drawn, and at what size. Each returns [width, height, x, y, height in cm].

// The tall stem of the opening. It is cut into the stem itself with its closed
// top, and four tiers of flowers, each as bud, half open and open.
const spike = curve([[0.6, -30, 0], [0.5, -14, 0], [0.1, 4, 0], [-1.1, 20, 0]])
const VIEW = [1000, 3000, -0.5, -0.5, 45]
const stem = (part, stage = () => 1) => { start(); seed = 11; tuberose(spike, { from: 0.44, nodes: 14, tight: 6, size: 1.22, r: 0.46, part, stage }); return VIEW }

// The bouquet, one layer per flower. Everything crosses at TIE.
const TIE = [0, -9.5, 0]
const BUKET = [1200, 1500, 0, -0.5, 47]
const shoot = (x, y, z = 0, sag = 0) => curve([[-x * 0.34, -23 - Math.abs(x) * 0.05, -z * 0.3], [-x * 0.1, -14, 0], TIE, [x * 0.42, (y + TIE[1]) / 2 + 1, z * 0.5], [x + sag * 0.3, y, z], [x + sag, y + 1.6 - Math.abs(sag) * 0.55, z]].slice(0, sag ? 6 : 5))
const layers = {
  daun() {
    for (const [x, y, z, s] of [[-16, 9, -5, 2], [16, 8, -5, 2], [-7.5, 17, -6, 2], [8.5, 17.5, -6, 2], [-16, -1, -3, 1.7], [16.5, -2, -3, 1.7]]) fern(shoot(x, y, z), s, { n: 34, from: 0.52 })
    for (const [x, y, k] of [[-10, -4, 1], [10, -5, 1], [-5, -7, 0.8], [6, -7, 0.8]]) { const p = shoot(x, y, 1); stalk(p, 0.14, 0.08, hex('#5d7f45')); leaf(place(p(0.82), [x * 0.12, 0.35, 0.3], [0.2, -0.3, 1]), 9 * k, 2.3, shiny) }
  },
  sedapmalam() {
    for (const [x, y, z, t] of [[-11, 16, -2, 0.3], [-3.2, 21.5, -3, 1.2], [4.8, 20, -2.6, 2.4], [12.5, 14.5, -2, 4]]) tuberose(shoot(x, y, z), { from: 0.66, nodes: 11, tight: 4, size: 0.74, r: 0.28, leaves: 0, turn: t, stage: () => 1 })
  },
  anggrek() {
    const spray = (p, list) => { stalk(p, 0.17, 0.07, hex('#6d8a4a'), 60); list.forEach(([t, dx, dy, s, o = 1]) => { const at = p(t), o2 = [at[0] + dx, at[1] + dy, at[2] + 2.4]; stalk(curve([at, V.add(V.mul(V.add(at, o2), 0.5), [0, 0.5, 0]), o2]), 0.08, 0.07, hex('#8fa866'), 10); orchid(place(o2, [dx * 0.12 + vary(0.12), 0.05 + vary(0.12), 1], [1, vary(0.18), 0]), s, o) }) }
    spray(curve([[2.4, -22, 0], [0.8, -14, 0], TIE, [-3, 1, 2], [-8, 8, 3.6], [-12.4, 7.6, 4], [-15.6, 3.6, 4]]), [[0.5, 1.8, -0.4, 0.98], [0.6, -1.5, -2.6, 0.96], [0.68, 1.4, 1.5, 0.9], [0.78, 0.2, -2.2, 0.84], [0.89, -0.9, -0.6, 0.66], [0.95, 0, -0.6, 0.55, 0], [1, 0, -0.5, 0.42, 0]])
    spray(curve([[-2, -22, 0], [-0.6, -14, 0], TIE, [3, -1, 2.4], [7.5, 4.5, 4], [13, 4.6, 4.4], [17, 0.4, 4.4]]), [[0.52, 0.2, 1.2, 0.96], [0.64, 1.3, 2.2, 0.92], [0.7, 0.4, -2.6, 0.88], [0.82, 0.9, 0.5, 0.78], [0.94, 0.2, -0.8, 0.52, 0], [1, 0, -0.5, 0.4, 0]])
  },
  melati() {
    const twig = (x, y, z, n) => { const p = shoot(x, y, z); stalk(p, 0.12, 0.06, hex('#6b8b4a')); const e = p(1), d = along(p, 1)
      for (let i = 0; i < 4; i++) leaf(place(p(0.86 + i * 0.035), [i % 2 ? 1 : -1, 0.5 + vary(0.3), 0.5], [0.2, -0.4, 1]), 3.4, 1.05, shiny)
      for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i + 0.3) * 1.12, o = V.add(e, [Math.cos(a) * q, Math.sin(a) * q * 0.9, 1.4 + vary(0.4)]); stalk(curve([e, V.add(V.mul(V.add(e, o), 0.5), [0, 0, 0.1]), V.add(o, [0, 0, -0.9])]), 0.06, 0.06, hex('#88a45c'), 6); melati(place(o, [Math.cos(a) * 0.45, Math.sin(a) * 0.45 + 0.2, 1]), 0.92, i % 3 === 2 ? 0 : 1) } }
    twig(-9.5, -1.5, 5, 6); twig(-3.4, -2.6, 6.5, 8); twig(4.2, -3.4, 6.4, 8); twig(10.4, -2.4, 5, 6); twig(0.8, 11.6, 4, 7)
  },
  cempaka() {
    for (const [x, y, z, s] of [[0.6, 3.6, 7, 0.82], [-6.8, -4.6, 7.6, 0.7], [8, -5.6, 7.6, 0.72]]) { const p = shoot(x, y, z); stalk(p, 0.16, 0.12, hex('#5d7f45')); leaf(place(V.add(p(1), [0, -0.3, -0.6]), [-0.9, -0.2, 0.4], [0, -0.4, 1]), 4.4, 1.25, shiny); leaf(place(V.add(p(1), [0, -0.3, -0.6]), [0.9, 0.1, 0.4], [0, -0.4, 1]), 4, 1.15, shiny); cempaka(place(p(1), [x * 0.04, 0.45, 1]), s) }
  },
  ikat() {
    const silk = hex('#efece0')
    for (let k = 0; k < 5; k++) surf((u, v) => { const a = v * 6.283, r = 1.75 + 0.08 * Math.sin(a * 3 + k) + 0.12 * Math.sin(Math.PI * u); return [TIE[0] + Math.cos(a) * r, TIE[1] - 1.7 + k * 0.62 + u * 0.8 + Math.cos(a + k) * 0.16, Math.sin(a) * r * 0.8 + 0.5] }, 6, 40, silk, { trans: 0.1, gloss: 0.2 })
    for (const [x, l, ph] of [[-3.2, 10.5, 0], [2.3, 12.5, 2]]) { const p = curve([[x * 0.12, TIE[1] - 0.6, 1.0], [x * 0.4, TIE[1] - 3, 2.4], [x, TIE[1] - l * 0.55, 2.6], [x * 0.8, TIE[1] - l, 2.8]])
      surf((u, v) => { const c = p(u), w = (v - 0.5) * 1.35, t = 0.7 * Math.sin(u * 5 + ph); return [c[0] + w * Math.cos(t), c[1] - (u > 0.97 ? Math.abs(v - 0.5) * -0.8 : 0), c[2] + w * Math.sin(t)] }, 50, 8, silk, { trans: 0.7, gloss: 0.1 }) }
  },
}
const one = (fn, view, s = 5) => { start(); seed = s; fn(); return view }
// A string of melati buds, as worn and hung at a wedding.
const strand = (x, len, z = 0, end = 1) => { let y = 24, i = 0; const sway = vary(0.3); while (y > 24 - len) { const q = (24 - y) / len, a = i * 2.2; for (const w of [0, 3.14]) melati(place([x + sway * Math.sin(q * 3) + Math.cos(a + w) * 0.42, y, z + Math.sin(a + w) * 0.42], [Math.cos(a + w) * 0.7, -1, Math.sin(a + w) * 0.7]), 0.86, 0); y -= 0.56; i++ } const o = [x + sway * Math.sin(3), y - 0.4, z + 0.3]; if (end) cempaka(place(o, [0.05, -0.9, 0.55]), 0.5); else melati(place(o, [0, -0.6, 1]), 1.05) }

const scenes = {
  tangkai: () => stem('all'),
  kuncup: () => stem('all', () => 0),
  batang: () => stem('base'),
  ...Object.fromEntries([0, 1, 2, 3].flatMap((k) => [0, 0.5, 1].map((o, i) => [`tingkat-${k}-${i}`, () => {
    start(); seed = 11
    tuberose(spike, { from: 0.44, nodes: 14, tight: 6, size: 1.22, r: 0.46, part: 'tier', pick: [2 * k, 2 * k + 1], stage: () => o })
    return VIEW
  }]))),
  ...Object.fromEntries(Object.keys(layers).map((k) => [`buket-${k}`, () => one(layers[k], BUKET)])),
  buket: () => one(() => Object.values(layers).forEach((f) => f()), BUKET),
  kecil: () => one(() => {
    for (const [x, y, z, t] of [[-4, 13.5, -1, 0.3], [4.6, 11, 0, 2.2]]) tuberose(shoot(x, y, z), { from: 0.62, nodes: 11, tight: 5, size: 0.78, r: 0.28, leaves: 0, turn: t })
    fern(shoot(-9, 6, -3), 1.7, { n: 32, from: 0.5 }); fern(shoot(9.5, 4, -3), 1.7, { n: 32, from: 0.5 })
    const old = layers.ikat; old()
    for (const [x, y] of [[-3.5, -2.4], [3, -3.4]]) { const p = shoot(x, y, 4); stalk(p, 0.12, 0.07, hex('#6b8b4a')); for (let i = 0; i < 3; i++) leaf(place(p(0.92), [Math.cos(i * 2.4), Math.sin(i * 2.4), 0.4], [0, -0.4, 1]), 3.4, 1.05, shiny); for (let i = 0; i < 6; i++) { const a = i * 2.4, q = Math.sqrt(i + 0.3) * 1.1; melati(place(V.add(p(1), [Math.cos(a) * q, Math.sin(a) * q, 1.4]), [Math.cos(a) * 0.45, Math.sin(a) * 0.45 + 0.2, 1]), 0.92, i % 3 === 2 ? 0 : 1) } }
  }, [1000, 1400, 0, -3.5, 42]),
  ronce: () => one(() => { [[-31, 25], [-27.4, 17], [-24, 31], [-20.2, 21], [-16.6, 14], [16, 15], [19.6, 23], [23, 32], [26.8, 18], [30.4, 27]].forEach(([x, l], i) => strand(x, l, 0, i % 2 === 0)) }, [1800, 1000, 0, 5.4, 37]),
  'potret-melati': () => one(() => { const e = [0, 0, 0]; stalk(curve([[0.6, -9, -1], [0.3, -4, -0.6], e]), 0.13, 0.1, hex('#6b8b4a')); for (const [t, x, y] of [[-5.2, -1, 0.3], [-4.8, 1, 0.45], [-1.2, -1, 0.1], [-1, 1, 0.2]]) leaf(place([0.3, t, -0.5], [x, y, 0.35], [0, -0.4, 1]), 5, 1.6, shiny); for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.5, q = Math.sqrt(i + 0.2) * 1.3; melati(place([Math.cos(a) * q, Math.sin(a) * q + 0.4, 1.4 + vary(0.3)], [Math.cos(a) * 0.5, Math.sin(a) * 0.5 + 0.2, 1]), 1.12, i % 3 === 2 ? 0 : 1) } }, [900, 900, 0, -1.6, 14]),
  'potret-anggrek': () => one(() => { const p = curve([[-7.4, -9, -3], [-4.6, -3, -1.6], [-1, 1.6, -0.6], [3.6, 1.4, -1.4], [6.4, -2.6, -2.2]]); stalk(p, 0.2, 0.1, hex('#6d8a4a'), 60); orchid(place([-1.6, 2, 1], [-0.12, 0.05, 1], [1, 0.08, 0]), 1.05); orchid(place([3.8, -1.2, 0], [0.25, -0.05, 1], [1, -0.15, 0]), 0.84); orchid(place([-5, -3.6, -0.4], [-0.3, -0.05, 1], [1, 0.1, 0]), 0.7); orchid(place([6.2, -2.4, -2.2], [0.1, -0.9, 0.5]), 0.62, 0) }, [900, 900, -0.6, -0.8, 15]),
  'potret-cempaka': () => one(() => { stalk(curve([[1.6, -10, -2], [0.8, -5, -1.2], [0, -0.2, 0]]), 0.2, 0.17, hex('#5d7f45')); leaf(place([0.8, -4.4, -1], [-1, 0.1, 0.3], [0, -0.4, 1]), 6.4, 1.9, shiny); leaf(place([0.6, -3, -1], [1, 0.35, 0.3], [0, -0.4, 1]), 6.2, 1.8, shiny); cempaka(place([0, 0, 0], [-0.1, 0.75, 0.8]), 1.15) }, [900, 900, 0, -1.2, 14]),
  'potret-pakis': () => one(() => { fern(curve([[1.5, -10, 0], [0.6, -5, 0], [-0.4, 1, 0], [-3, 6, 1]]), 1.5, { n: 30, wide: 2.8 }) }, [900, 900, -0.5, -1.4, 17]),
  'potret-sedap-malam': () => { start(); seed = 11; tuberose(spike, { from: 0.44, nodes: 14, tight: 6, size: 1.22, r: 0.46, turn: 0.9 }); return [900, 900, -0.6, 12.6, 21] },
}
