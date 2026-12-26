// The pile, top to bottom. Heights are how thick each thing lies.
const PILE = [
  { cloth: 'navy', kind: 'jeans', h: 24, shift: 1, half: 61 },
  { cloth: 'white', kind: 'towel', h: 27, shift: -2, half: 63 },
  { cloth: 'sky', h: 14, shift: 2, half: 60 },
  { cloth: 'check', h: 15, shift: -1, half: 61 },
  { cloth: 'blue', h: 14, shift: 1.5, half: 60 },
  { cloth: 'wide', kind: 'sheet', h: 26, shift: -1, half: 64 },
  { cloth: 'fine', h: 14, shift: 1, half: 61 },
  { cloth: 'navy', h: 14, shift: -1, half: 60 },
]
let floor = 0
for (const [i, thing] of PILE.entries()) { floor -= thing.h; thing.z = floor; thing.seed = i + 1 }
const SHIRT_H = 15
// Everything below the top shirt, bottom first. The sock hangs out below the jeans.
const pile = (look, { wrap = (s) => s, sock: withSock = true, list = PILE, open = false } = {}) => {
  const parts = []
  for (let i = list.length - 1; i >= 0; i--) {
    const thing = list[i]
    parts.push(item({ ...thing, open: open && i === 0 }, look))
    if (withSock && i === 1) parts.push(sock(look, { x: 12, z: thing.z + thing.h + 1, size: 0.92 }))
  }
  return parts.map(wrap).join('')
}
