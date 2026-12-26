// Mop, the salon's dog: an old sheepdog with a white head and an ink-blue coat.
// Every drawing is 1200 x 1200; the head sits at the same place in all of them.
import { C, fur, puff, lock, blob, line, dot, foam, bubble, drop, rng } from './fur.mjs'
const away = (cx, cy, k = 1, down = 0) => (x, y) => { const a = x - cx, b = y - cy, l = Math.hypot(a, b) || 1; return [(a / l) * k, (b / l) * k + down] }
const turn = (deg, x, y, s) => `<g transform="rotate(${deg} ${x} ${y})">${s}</g>`
const flip = (side) => (x) => 600 + side * (x - 600)

export const EAR = [[770, 250], [868, 252], [944, 336], [972, 450], [940, 566], [872, 604], [812, 540], [776, 400]]
export const ear = (side, { lift = 0, round = false } = {}) => {
  const m = flip(side), pts = EAR.map(([x, y]) => [m(x), y])
  return turn(-side * lift, m(800), 290, round ? puff(pts, { fill: C.ink, step: 84, seed: 7 + side }) : fur(pts, { fill: C.ink, step: 78, len: 66, flow: () => [side * 0.3, 1], out: 0.4, seed: 5 + side }))
}
const SKULL = [[600, 176], [700, 190], [792, 262], [842, 380], [846, 500], [806, 610], [716, 690], [600, 716], [484, 690], [394, 610], [354, 500], [358, 380], [408, 262], [500, 190]]
const eyes = (kind, look) => {
  let o = ''
  const at = [[496, 452, 1], [704, 452, 1.04]]
  if (kind === 'shut') return line('M446 432L520 462L448 492', 20) + line('M754 432L680 462L752 492', 20)
  if (kind === 'happy') return line('M444 474C462 424 528 424 548 474', 21) + line('M652 474C672 424 738 424 756 474', 21)
  for (const [x, y, k] of at) {
    if (kind === 'wide') o += dot(x, y - 4, 62, C.white, 66) + dot(x + look[0] * 16, y - 4 + look[1] * 16, 40, C.ink, 43) + dot(x + 14 + look[0] * 18, y - 20 + look[1] * 14, 13, C.white)
    else o += dot(x, y, 50 * k, C.ink, 54 * k) + dot(x + 15 + look[0] * 9, y - 16 + look[1] * 9, 17, C.white) + dot(x - 17 + look[0] * 7, y + 20 + look[1] * 5, 7.5, C.white)
  }
  return o
}
const nose = blob([[600, 502], [660, 508], [680, 544], [648, 588], [600, 606], [552, 588], [520, 544], [540, 508]], C.ink) + `<path d="M556 534C570 521 590 519 606 523" fill="none" stroke="${C.shade2}" stroke-width="14" stroke-linecap="round"/>`
const tongue = `<path d="M560 640C548 730 566 822 624 822C684 820 692 730 674 640Z" fill="${C.red}"/>` + line('M620 690C616 726 620 748 624 768', 9, C.redLo)

// eye: open | wide | shut | happy. beard: the colour below the whiskers.
export const head = ({ eye = 'open', look = [0, 0], tilt = 0, lick = true, beard = C.shade, mud = false, ears = [0, 0], dog = C.white, under = C.shade } = {}) => {
  let o = ear(-1, { lift: ears[0] }) + ear(1, { lift: ears[1] })
  o += fur(SKULL, { fill: dog, step: 86, len: 66, flow: away(600, 330, 0.7, 0.75), out: 0.5, seed: 21 })
  if (mud) o += fur([[690, 210], [770, 262], [812, 350], [790, 420], [716, 380], [668, 290]], { fill: C.mud, step: 62, len: 46, flow: away(600, 330, 0.5, 0.9), seed: 4 })
  o += blob([[388, 438], [446, 372], [552, 376], [592, 452], [546, 526], [436, 526]], under) + blob([[812, 438], [754, 372], [648, 376], [608, 452], [654, 526], [764, 526]], under)
  o += eyes(eye, look)
  const lobe = (side, fill, dy, seed, spread = 0) => fur([[600, 520], [676, 512], [762, 548], [806, 630], [776, 708], [700, 730], [636, 690], [604, 622]].map(([x, y]) => [600 + side * (x - 600 + (x > 640 ? spread : 0)), y + dy]), { fill, step: 74, len: 62, flow: () => [side * 0.45, 0.9], out: 0.45, seed })
  o += lobe(-1, beard, mud ? 46 : 24, 8, mud ? 8 : 0) + lobe(1, beard, mud ? 46 : 24, 9, mud ? 8 : 0) + lobe(-1, dog, 0, 8) + lobe(1, dog, 0, 9)
  if (lick) o += tongue + lock(604, 604, 520, 690, 74, 10, dog) + lock(604, 604, 706, 688, 78, -10, dog)
  o += line('M600 596C600 622 602 634 612 648', 11) + nose
  // Fringe: hangs from the crown to both sides. The right side is blown open,
  // so one eye looks straight at you and the other peeps out.
  const fr = [[584, 240, 352, 446, 76, 34], [590, 240, 414, 478, 80, 30], [598, 246, 494, 446, 78, 20], [624, 240, 856, 414, 76, -40], [618, 244, 790, 394, 78, -34], [608, 250, 690, 384, 72, -20], [600, 246, 590, 456, 70, 14]]
  for (const [x, y, X, Y, W, b] of fr) o += lock(x + 4, y + 17, X + 2, Y + 17, W, b, under)
  fr.forEach(([x, y, X, Y, W, b], i) => { o += lock(x, y, X, Y, W, b, mud && (i === 1 || i === 4) ? C.mud : dog) })
  o += lock(588, 200, 548, 108, 44, -16, dog) + lock(612, 212, 640, 84, 50, 18, mud ? C.mud : dog) + lock(640, 208, 716, 128, 40, 14, dog)
  if (mud) o += lock(600, 190, 610, 262, 90, 0, dog)
  if (!mud) o += line('M520 304C486 334 464 358 448 392', 9, under) + line('M684 300C716 316 742 332 762 352', 9, under) + line('M602 292C596 330 592 356 592 392', 9, under)
  return turn(tilt, 600, 700, o)
}
export const twig = `<g transform="translate(470 190) rotate(-24)">${line('M0 40C-10 -10 -30 -60 -58 -104M-22 -46C-6 -64 10 -72 30 -76', 13, C.mudLo)}<path d="M30 -76C44 -112 84 -118 104 -104C92 -72 62 -62 30 -76Z" fill="#3f9a57"/><path d="M-58 -104C-92 -112 -108 -146 -98 -170C-66 -164 -46 -138 -58 -104Z" fill="#3f9a57"/></g>`

export const back = (seed = 31, fill = C.coat) => fur([[600, 520], [760, 560], [900, 680], [930, 780], [900, 850], [600, 880], [300, 850], [270, 780], [300, 680], [440, 560]], { fill, step: 96, len: 78, flow: away(600, 600, 0.55, 0.9), out: 0.5, seed })
export const paw = (x, y, seed, fill = C.white, toe = C.ink) => fur([[x - 74, y - 34], [x - 30, y - 66], [x + 34, y - 66], [x + 76, y - 30], [x + 78, y + 34], [x + 30, y + 62], [x - 32, y + 62], [x - 76, y + 32]], { fill, step: 58, len: 28, flow: () => [0, 1], out: 0.7, seed }) + line(`M${x - 25} ${y + 22}L${x - 24} ${y + 58}M${x + 25} ${y + 22}L${x + 24} ${y + 58}`, 10, toe)
export const tub = `<path d="M206 880C214 1010 262 1110 350 1130H850C938 1110 986 1010 994 880Z" fill="${C.red}"/><path d="M780 1130H850C938 1110 986 1010 994 880H900C900 1010 860 1100 780 1130Z" fill="${C.redLo}"/>`
  + `<path d="M300 1106C290 1156 262 1170 262 1192H372C380 1170 384 1148 384 1126Z" fill="${C.ink}"/><path d="M900 1106C910 1156 938 1170 938 1192H828C820 1170 816 1148 816 1126Z" fill="${C.ink}"/>`
  + `<rect x="150" y="846" width="900" height="66" rx="33" fill="${C.red}"/><rect x="190" y="862" width="560" height="14" rx="7" fill="#ff7a5e"/>`

// Sitting on the floor, seen from the front.
export const sit = ({ paws = C.white, mud = false } = {}) => {
  let o = fur([[600, 540], [770, 590], [900, 740], [972, 930], [968, 1090], [860, 1160], [600, 1150], [340, 1160], [232, 1090], [228, 930], [300, 740], [430, 590]], { fill: C.coat, step: 100, len: 82, flow: away(600, 640, 0.6, 0.8), out: 0.5, seed: 12 })
  o += line('M268 1010C270 950 296 900 334 872', 12, C.coatLo) + line('M932 1010C930 950 904 900 866 872', 12, C.coatLo)
  if (mud) o += fur([[250, 1000], [340, 980], [400, 1060], [390, 1150], [270, 1150], [228, 1080]], { fill: C.mud, step: 70, len: 40, seed: 3 }) + fur([[850, 900], [930, 930], [960, 1010], [900, 1030], [840, 970]], { fill: C.mud, step: 60, len: 40, seed: 6 })
  o += fur([[600, 620], [716, 690], [744, 850], [704, 990], [600, 1030], [496, 990], [456, 850], [484, 690]], { fill: C.shade, step: 80, len: 62, flow: () => [0, 1], out: 0.4, seed: 17 })
  for (const s of [-1, 1]) o += fur([[600 + s * 40, 860], [600 + s * 130, 850], [600 + s * 160, 960], [600 + s * 158, 1090], [600 + s * 96, 1130], [600 + s * 34, 1090]], { fill: C.white, step: 74, len: 46, flow: () => [s * 0.2, 1], out: 0.4, seed: 40 + s })
  o += line('M600 930L600 1080', 10, C.shade)
  return o + paw(498, 1122, 61, paws) + paw(702, 1122, 62, paws)
}
export const splash = (list, c) => list.map(([x, y, r]) => drop(x, y, r, 0, c)).join('')


const fit = (s, k = 0.94, y = 0) => `<g transform="translate(${600 * (1 - k)} ${1188 * (1 - k) + y}) scale(${k})">${s}</g>`
const rimBack = [[250, 822, 58], [330, 800, 62], [420, 812, 52], [520, 806, 60], [610, 816, 52], [700, 800, 62], [800, 812, 56], [880, 800, 62], [960, 824, 54]]
const rimFront = [[166, 866, 36], [214, 846, 52], [286, 868, 44], [440, 868, 46], [514, 862, 54], [592, 876, 46], [664, 862, 56], [742, 874, 46], [958, 862, 56], [1024, 868, 42], [1066, 882, 26]]

// Wet through: the hair hangs, the head is half as wide, the eyes are not.
const wetHead = () => {
  const d = C.white, u = C.shade
  let o = ''
  for (const s of [-1, 1]) { const m = flip(s); o += lock(m(736), 330, m(846), 640, 104, s * -34, C.ink) + lock(m(748), 340, m(800), 690, 80, s * -16, C.ink) + lock(m(724), 330, m(884), 556, 74, s * -30, C.ink) }
  o += blob([[600, 226], [682, 240], [742, 310], [762, 420], [742, 540], [686, 620], [600, 640], [514, 620], [458, 540], [438, 420], [458, 310], [518, 240]], d)
  // dripping beard
  const drip = (fill, dy) => [[520, 560, 486, 742, 64, 8], [560, 590, 536, 806, 62, 8], [606, 590, 598, 836, 64, 0], [650, 590, 664, 798, 62, -8], [690, 556, 722, 736, 62, -8]].map(([x, y, X, Y, w, b]) => lock(x, y + dy, X, Y + dy, w, b, fill)).join('')
  o += drip(u, 20) + drip(d, 0)
  o += blob([[452, 420], [500, 372], [560, 400], [600, 440], [640, 400], [700, 372], [748, 420], [760, 500], [700, 560], [600, 530], [500, 560], [440, 500]], u) + eyes('wide', [0.1, -0.55])
  o += line('M436 372C466 350 506 342 548 344', 17, C.ink).replace('M436', 'M436') + line('M764 372C734 350 694 342 652 344', 17, C.ink)
  o += line('M600 590C600 612 600 616 600 624M600 624C580 612 556 616 542 636M600 624C620 612 644 616 658 636', 11) + nose
  // flat, parted fringe
  for (const s of [-1, 1]) { const m = flip(s); o += lock(m(640), 262, m(800), 420, 56, s * -40, u) + lock(m(590), 226, m(806), 402, 66, s * -50, d) + lock(m(600), 232, m(716), 330, 50, s * -26, d) }
  o += lock(592, 226, 620, 366, 44, 12, u) + lock(590, 214, 616, 350, 46, 12, d)
  return o
}
const wetBody = fur([[600, 560], [690, 590], [770, 690], [812, 800], [816, 920], [600, 960], [384, 920], [388, 800], [430, 690], [510, 590]], { fill: C.coat, step: 84, len: 80, flow: () => [0, 1], out: 0.12, seed: 14 }) + [[450, 720], [520, 760], [690, 770], [748, 720]].map(([x, y]) => line(`M${x} ${y}q-6 40 -2 74`, 11, C.coatLo)).join('')

// Every hair on end.
const shakeHead = () => {
  const r = away(600, 440, 1, 0)
  let o = ''
  for (const s of [-1, 1]) { const m = flip(s); o += fur([[760, 330], [900, 256], [1060, 220], [1130, 262], [1116, 350], [1000, 410], [860, 452], [770, 440]].map(([x, y]) => [m(x), y + (s < 0 ? 90 : 0)]), { fill: C.ink, step: 76, len: 62, flow: () => [s, s < 0 ? 0.35 : -0.25], out: 0.4, seed: 9 + s }) }
  o += fur(SKULL.map(([x, y]) => [600 + (x - 600) * 1.02, y]), { step: 84, len: 104, flow: r, out: 0.8, seed: 33 })
  o += blob([[388, 438], [446, 392], [552, 396], [592, 452], [546, 516], [436, 516]], C.shade) + blob([[812, 438], [754, 392], [648, 396], [608, 452], [654, 516], [764, 516]], C.shade)
  o += eyes('shut')
  for (const [X, Y, w] of [[404, 330, 70], [490, 372, 74], [580, 392, 70], [676, 378, 74], [776, 322, 72]]) o += lock(600 + (X - 600) * 0.4, 236, X, Y + 14, w, (X - 600) * -0.08, C.shade) + lock(600 + (X - 600) * 0.4, 226, X, Y, w, (X - 600) * -0.08)
  // whiskers blown to one side, mouth wide open
  o += `<path d="M508 640C520 760 586 800 640 780C704 756 716 690 706 634Z" fill="${C.ink}"/><path d="M560 720C600 680 690 700 740 760C790 812 760 850 712 834C650 812 590 776 560 720Z" fill="${C.red}"/>` + line('M620 738C660 756 690 780 716 800', 9, C.redLo)
  const lobe = (s, fill, dy, seed) => fur([[600, 520], [676, 512], [770, 538], [830, 600], [806, 664], [716, 676], [640, 660], [604, 622]].map(([x, y]) => [600 + s * (x - 600), y + dy]), { fill, step: 72, len: 84, flow: () => [s, 0.25], out: 0.5, seed })
  o += lobe(-1, C.shade, 20, 8) + lobe(1, C.shade, 20, 9) + lobe(-1, C.white, 0, 8) + lobe(1, C.white, 0, 9) + nose
  return turn(-13, 600, 640, o)
}
// Brushed: all cloud.
const fluffHead = () => {
  let o = ear(-1, { round: true, lift: 6 }) + ear(1, { round: true, lift: 6 })
  o += puff(SKULL.map(([x, y]) => [600 + (x - 600) * 1.06, 440 + (y - 440) * 1.04]), { step: 118, seed: 5, jitter: 0.4 })
  o += eyes('happy')
  o += puff([[600, 560], [700, 520], [806, 556], [846, 640], [800, 720], [690, 752], [600, 736], [510, 752], [400, 720], [354, 640], [394, 556], [500, 520]], { fill: C.shade, step: 104, seed: 8 }).replace('<path', '<path transform="translate(0 20)"')
  o += puff([[600, 560], [700, 520], [806, 556], [846, 640], [800, 720], [690, 752], [600, 736], [510, 752], [400, 720], [354, 640], [394, 556], [500, 520]], { step: 104, seed: 8 })
  o += `<path d="M540 652C552 716 648 716 660 652C640 668 560 668 540 652Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/><path d="M574 690C584 708 616 708 628 690C612 680 590 680 574 690Z" fill="${C.red}"/>` + line('M600 596L600 664', 11) + nose
  const fr = [[440, 300, 74], [520, 336, 66], [596, 350, 62], [672, 336, 66], [752, 300, 74]]
  o += fr.map(([x, y, r]) => dot(x, y + 14, r, C.shade)).join('') + fr.map(([x, y, r]) => dot(x, y, r, C.white)).join('') + puff([[600, 130], [720, 160], [790, 230], [760, 320], [600, 330], [440, 320], [410, 230], [480, 160]], { step: 100, seed: 3 })
  o += line('M548 214C560 190 590 182 612 192', 11, C.shade) + line('M668 246C690 240 708 250 716 268', 11, C.shade) + line('M470 262C482 244 498 238 514 242', 11, C.shade)
  return o
}
const fluffBody = () => puff([[600, 560], [790, 590], [930, 740], [1000, 930], [980, 1090], [860, 1150], [600, 1140], [340, 1150], [220, 1090], [200, 930], [270, 740], [410, 590]], { fill: C.coat, step: 130, seed: 6 })
  + line('M290 960C300 916 330 890 366 884', 13, C.coatLo) + line('M910 960C900 916 870 890 834 884', 13, C.coatLo)
  + puff([[600, 640], [730, 700], [764, 850], [720, 980], [600, 1020], [480, 980], [436, 850], [470, 700]], { fill: C.shade, step: 100, seed: 4 })
  + [-1, 1].map((s) => puff([[600 + s * 44, 890], [600 + s * 140, 880], [600 + s * 176, 980], [600 + s * 170, 1090], [600 + s * 100, 1136], [600 + s * 34, 1090]], { step: 92, seed: 9 + s })).join('') + line('M600 950L600 1090', 10, C.shade) + line('M474 1100L474 1140M524 1100L524 1140M676 1100L676 1140M726 1100L726 1140', 10)
const scarf = `<path d="M420 786C520 846 680 846 780 786L800 838C760 872 700 890 650 896L604 1000L552 896C500 890 440 872 400 838Z" fill="${C.yellow}"/><path d="M420 786C520 846 680 846 780 786L786 806C680 872 520 872 414 806Z" fill="${C.yellowLo}"/>` + dot(520, 868, 11, C.red) + dot(602, 884, 11, C.red) + dot(684, 868, 11, C.red) + dot(602, 936, 11, C.red)
export const drops = (seed, n, r0, r1, c = C.white) => { const r = rng(seed); let o = ''; for (let i = 0; i < n; i++) { const a = -Math.PI * (0.02 + 0.96 * ((i + r() * 0.6) / n)), R = r0 + r() * (r1 - r0); o += drop(600 + Math.cos(a) * R * 1.02, 560 + Math.sin(a) * R, 11 + r() * 15, (a * 180) / Math.PI + 90 + 180, c) } return o }
const hat = foam([[486, 170, 56], [716, 176, 54], [548, 110, 66], [650, 106, 68], [600, 172, 72], [604, 44, 50], [566, 20, 26], [440, 214, 38], [764, 218, 38]], { seed: 8 })
const sprayer = `<g transform="translate(0 -14)"><path d="M1010 -20C1000 40 960 60 900 66" fill="none" stroke="${C.ink}" stroke-width="30" stroke-linecap="round"/><path d="M936 22L866 118C840 108 812 84 802 60L896 12C914 4 936 6 936 22Z" fill="${C.yellow}"/><path d="M866 118C840 108 812 84 802 60" fill="none" stroke="${C.yellowLo}" stroke-width="16" stroke-linecap="round"/></g>`
// Peeping over the rim.
const peek = () => `<clipPath id="p"><path d="M0 -400H1200V900H0Z"/></clipPath><g clip-path="url(#p)"><g transform="translate(0 316)">${head({ eye: 'wide', look: [-0.5, -0.1], lick: false, ears: [-6, -6] })}</g></g>`
export const scenes = {
  peek: () => fit(peek() + tub + foam([[430, 872, 34], [482, 880, 28], [960, 872, 40], [1016, 880, 30]]) + paw(330, 866, 61) + paw(870, 866, 62)),
  mark: () => `<circle cx="600" cy="600" r="600" fill="${C.yellow}"/><g transform="translate(-6 150) scale(1.01)">${head({ lick: false, look: [0.2, 0] })}</g>`,
  long: () => fit(sit() + head({ look: [0.2, 0] }), 0.92, -44),
  // The opening in three layers, so the head can move on its own.
  'hero-back': () => fit(back() + foam(rimBack, { seed: 5 })),
  'hero-head': () => fit(head({ mud: true, beard: C.mud, tilt: -4, look: [0.3, 0] }) + twig),
  'hero-tub': () => fit(tub + foam(rimFront) + paw(350, 866, 61, C.mud) + paw(850, 866, 62)),
  hero: () => fit(back() + foam(rimBack, { seed: 5 }) + head({ mud: true, beard: C.mud, tilt: -4, look: [0.3, 0] }) + twig + tub + foam(rimFront) + paw(350, 866, 61, C.mud) + paw(850, 866, 62)),
  filthy: () => fit(sit({ mud: true, paws: C.mud }) + head({ mud: true, beard: C.mud, tilt: 5, look: [-0.4, 0.2] }) + twig, 0.92, -44),
  foamed: () => fit(back() + head({ look: [0, -0.7], tilt: 3 }) + hat + foam([[352, 690, 50], [420, 730, 58], [500, 752, 60], [590, 768, 64], [690, 750, 58], [776, 726, 56], [846, 690, 46]], { seed: 2 }) + foam(rimBack, { seed: 5 }) + tub + foam(rimFront) + paw(350, 866, 61) + paw(850, 866, 62) + bubble(170, 560, 44) + bubble(1060, 470, 58) + bubble(1010, 330, 24) + bubble(224, 330, 30) + bubble(110, 700, 20)),
  wet: () => fit(wetBody + wetHead() + tub + foam([[430, 872, 34], [482, 880, 28], [960, 872, 40], [1016, 880, 30]]) + paw(350, 866, 61, C.white) + paw(850, 866, 62) + splash([[474, 806, 13], [536, 838, 11], [668, 832, 13], [724, 772, 11], [320, 700, 14], [884, 700, 14], [860, 610, 10]], C.white)),
  shaken: () => fit(sit() + shakeHead() + drops(4, 15, 560, 690) + drops(9, 9, 480, 560, C.ink).replace(/#14234f/g, C.white), 0.86, -44),
  fluffy: () => fit(fluffBody() + fluffHead() + scarf.replace('<path', '<path'), 0.94),
}

export { away, turn, flip, fit }
