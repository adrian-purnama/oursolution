// Draws the dental chart (32 permanent teeth, seen from the biting side) and
// the milk teeth chart (20) as compact inline SVG. Sizes follow average tooth
// widths; 10 units are 1 mm. node bagan.mjs <template folder>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2] ?? ".";
// The page holds <svg class="..."></svg>; the drawing replaces it.
const put = (page, name, svg) => {
  const file = join(dir, "pages", page), html = readFileSync(file, "utf8");
  const next = html.replace(new RegExp(`<svg class="${name}"[\\s\\S]*?</svg>`), () => svg);
  if (!next.includes(svg)) throw new Error(`${page} has no <svg class="${name}">`);
  writeFileSync(file, next);
};
const r = Math.round;

// A smooth closed or open line through points (Catmull-Rom to Bezier).
function smooth(points, closed, tension = 1) {
  const n = points.length, at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${r(points[0][0])} ${r(points[0][1])}c`, last = [r(points[0][0]), r(points[0][1])];
  const parts = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = tension / 6;
    const c = [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]];
    parts.push(c.map((v, j) => r(v) - last[j % 2]));
    last = [r(p2[0]), r(p2[1])];
  }
  return d + parts.map((p) => p.join(" ").replace(/ -/g, "-")).join(" ").replace(/ -/g, "-") + (closed ? "z" : "");
}

// Shapes: x runs along the arch, +x towards the front (mesial); y runs across
// it, -y towards the lip or cheek. All from -1 to 1. "o" is the outline, "f"
// the lines on the biting surface: ridges, fossae and fissures.
const incisor = {
  o: [[-0.97, -0.5], [-0.78, -0.9], [-0.3, -1], [0.3, -1], [0.8, -0.92], [0.98, -0.55], [0.72, 0.2], [0.42, 0.82], [0, 1], [-0.42, 0.82], [-0.72, 0.2]],
  f: [[[-0.88, -0.52], [-0.4, -0.66], [0.4, -0.67], [0.9, -0.58]], [[-0.84, -0.34], [-0.3, -0.45], [0.35, -0.46], [0.86, -0.4]], [[-0.66, -0.2], [-0.5, 0.3], [-0.2, 0.55], [0, 0.42], [0.2, 0.55], [0.5, 0.3], [0.68, -0.24]]],
};
const canine = {
  o: [[-0.95, -0.2], [-0.62, -0.75], [0, -1], [0.62, -0.78], [0.95, -0.25], [0.68, 0.45], [0.36, 0.86], [0, 1], [-0.36, 0.86], [-0.68, 0.45]],
  f: [[[-0.84, -0.12], [-0.4, -0.34], [0.02, -0.46], [0.42, -0.36], [0.84, -0.16]], [[0.02, -0.46], [0.05, -0.05], [0, 0.42]], [[-0.7, 0.04], [-0.46, 0.42], [-0.16, 0.62], [0, 0.42], [0.16, 0.62], [0.46, 0.42], [0.7, 0]]],
};
const premolarUp = {
  o: [[-0.86, -0.42], [-0.56, -0.88], [0, -1], [0.56, -0.88], [0.86, -0.42], [0.8, 0.3], [0.52, 0.86], [0, 1], [-0.52, 0.86], [-0.8, 0.3]],
  f: [[[-0.44, 0.04], [-0.15, 0.1], [0.15, 0.1], [0.44, 0.04]], [[-0.66, -0.3], [-0.44, 0.04], [-0.62, 0.32]], [[0.66, -0.3], [0.44, 0.04], [0.62, 0.32]], [[-0.64, -0.4], [-0.3, -0.62], [0, -0.68], [0.3, -0.62], [0.64, -0.4]], [[-0.58, 0.44], [-0.28, 0.66], [0, 0.7], [0.28, 0.66], [0.58, 0.44]], [[0, -0.66], [0.02, -0.3], [0, 0.02]]],
};
const premolarLow = {
  o: [[-0.88, -0.3], [-0.6, -0.84], [0, -1], [0.6, -0.84], [0.88, -0.32], [0.8, 0.38], [0.48, 0.86], [0, 0.97], [-0.5, 0.88], [-0.82, 0.38]],
  f: [[[-0.48, 0.2], [-0.24, 0.02], [0, 0.06], [0.26, 0], [0.48, 0.16]], [[-0.68, -0.06], [-0.48, 0.2], [-0.56, 0.48]], [[0.68, -0.1], [0.48, 0.16], [0.56, 0.44]], [[-0.66, -0.3], [-0.34, -0.56], [0, -0.64], [0.34, -0.56], [0.66, -0.32]], [[0, 0.06], [-0.06, 0.36], [0.04, 0.72]]],
};
const molarUp = (s = 1) => ({
  o: [[-0.88, -0.6], [-0.62, -0.93], [-0.28, -0.95], [-0.06, -0.86], [0.2, -0.98], [0.66, -0.98], [0.95, -0.6], [0.92, -0.05], [0.94, 0.5], [0.66, 0.95], [0.18, 1], [-0.16, 0.87], [-0.5 * s, 0.92], [-0.86, 0.62], [-0.9, 0.05]],
  f: [[[-0.05, -0.86], [-0.06, -0.5], [0, -0.14], [0.28, 0], [0.58, -0.04]], [[0.78, -0.3], [0.58, -0.04], [0.74, 0.2]], [[-0.72, 0.02], [-0.5, 0.22], [-0.26, 0.42], [-0.17, 0.86]], [[-0.74, 0.34], [-0.5, 0.22], [-0.58, -0.02]], [[0, -0.14], [-0.16, -0.06], [-0.26, -0.12]],
    [[0.72, -0.44], [0.56, -0.7], [0.22, -0.7], [0.08, -0.5]], [[-0.2, -0.5], [-0.32, -0.68], [-0.58, -0.66], [-0.7, -0.4]], [[0.74, 0.34], [0.56, 0.7], [0.18, 0.74], [-0.02, 0.5]], [[-0.36, 0.62], [-0.56, 0.7], [-0.7, 0.54]], [[0.44, -0.66], [0.34, -0.4], [0.24, -0.16]], [[0.32, 0.7], [0.24, 0.42], [0.26, 0.16]]],
});
const molarLow = (five) => ({
  o: five
    ? [[-0.95, -0.28], [-0.76, -0.76], [-0.46, -0.9], [-0.32, -0.86], [-0.04, -1], [0.14, -0.92], [0.42, -1], [0.82, -0.86], [0.98, -0.4], [0.94, 0.3], [0.78, 0.84], [0.34, 0.98], [0, 0.87], [-0.36, 0.96], [-0.78, 0.76], [-0.95, 0.24]]
    : [[-0.94, -0.3], [-0.78, -0.82], [-0.34, -0.98], [0, -0.88], [0.36, -1], [0.82, -0.86], [0.97, -0.36], [0.94, 0.32], [0.78, 0.84], [0.34, 0.98], [0, 0.87], [-0.36, 0.96], [-0.78, 0.8], [-0.94, 0.28]],
  f: five
    ? [[[0.6, 0], [0.34, 0.08], [0.14, -0.04], [-0.1, 0.08], [-0.36, 0], [-0.62, 0.08]], [[0.14, -0.04], [0.17, -0.44], [0.13, -0.92]], [[-0.36, 0], [-0.4, -0.4], [-0.32, -0.86]], [[-0.1, 0.08], [-0.05, 0.44], [0, 0.87]], [[0.78, -0.24], [0.6, 0], [0.76, 0.24]], [[-0.78, -0.12], [-0.62, 0.08], [-0.74, 0.32]],
      [[0.74, -0.46], [0.56, -0.7], [0.36, -0.66], [0.3, -0.42]], [[0, -0.42], [-0.06, -0.66], [-0.2, -0.62], [-0.26, -0.4]], [[0.72, 0.42], [0.52, 0.68], [0.24, 0.66], [0.12, 0.46]], [[-0.18, 0.46], [-0.32, 0.68], [-0.58, 0.62], [-0.68, 0.44]], [[0.44, -0.62], [0.42, -0.34], [0.34, -0.1]], [[0.4, 0.62], [0.38, 0.38], [0.28, 0.2]], [[-0.42, 0.6], [-0.36, 0.36], [-0.28, 0.18]]]
    : [[[0.62, 0], [0.32, 0.06], [0, 0], [-0.32, 0.06], [-0.62, 0]], [[0, -0.88], [0.05, -0.45], [0, 0], [-0.05, 0.42], [0, 0.87]], [[0.78, -0.24], [0.62, 0], [0.76, 0.24]], [[-0.78, -0.24], [-0.62, 0], [-0.76, 0.24]],
      [[0.72, -0.44], [0.52, -0.68], [0.24, -0.66], [0.14, -0.42]], [[-0.72, -0.44], [-0.52, -0.66], [-0.24, -0.66], [-0.12, -0.44]], [[0.72, 0.42], [0.52, 0.68], [0.24, 0.66], [0.1, 0.44]], [[-0.7, 0.42], [-0.52, 0.66], [-0.24, 0.66], [-0.14, 0.44]], [[0.4, -0.62], [0.36, -0.34], [0.24, -0.12]], [[-0.4, 0.62], [-0.34, 0.34], [-0.22, 0.14]]],
});
const wisdomUp = {
  o: [[-0.86, -0.5], [-0.5, -0.92], [-0.05, -0.88], [0.4, -0.98], [0.88, -0.66], [0.93, 0], [0.7, 0.7], [0.2, 0.98], [-0.32, 0.86], [-0.76, 0.5], [-0.92, 0]],
  f: [[[-0.04, -0.86], [-0.02, -0.4], [0.06, -0.06], [0.32, 0.04], [0.6, -0.04]], [[0.06, -0.06], [-0.22, 0.12], [-0.5, 0.06]], [[-0.22, 0.12], [-0.28, 0.42]], [[0.06, -0.06], [0.1, 0.32]], [[0.66, -0.4], [0.4, -0.68], [0.14, -0.6]], [[-0.24, -0.56], [-0.5, -0.6], [-0.68, -0.3]], [[0.62, 0.36], [0.24, 0.7], [-0.12, 0.62]]],
};
const wisdomLow = {
  o: [[-0.92, -0.2], [-0.7, -0.76], [-0.2, -0.93], [0.1, -0.86], [0.5, -0.96], [0.92, -0.56], [0.94, 0.16], [0.7, 0.78], [0.2, 0.92], [-0.1, 0.84], [-0.5, 0.88], [-0.86, 0.4]],
  f: [[[0.62, -0.02], [0.3, 0.08], [0.04, -0.04], [-0.24, 0.08], [-0.58, 0]], [[0.04, -0.04], [0.12, -0.46], [0.1, -0.86]], [[-0.24, 0.08], [-0.14, 0.46], [-0.1, 0.84]], [[0.3, 0.08], [0.4, 0.38]], [[-0.24, 0.08], [-0.4, -0.3]], [[0.7, -0.4], [0.46, -0.64], [0.26, -0.5]], [[-0.06, -0.52], [-0.36, -0.64], [-0.64, -0.34]], [[0.66, 0.4], [0.4, 0.64], [0.12, 0.52]], [[-0.36, 0.56], [-0.62, 0.36]]],
};

// One-line digits, 6 wide and 10 high: numbers stay sharp and cut cleanly at
// the edge of the screen.
const digits = {
  1: [[[1, 2], [3.4, 0], [3.4, 10]]], 2: [[[0.3, 2.6], [1.2, 0.5], [3.4, 0], [5.4, 1.4], [5, 4], [0.2, 10]], [[0.2, 10], [5.8, 10]]],
  3: [[[0.6, 1], [3, 0], [5.2, 1.4], [4.6, 4], [2.4, 4.7]], [[2.4, 4.7], [5, 5.4], [5.6, 7.6], [4, 9.8], [1.6, 9.9], [0.2, 8.6]]],
  4: [[[4.2, 10], [4.2, 0]], [[4.2, 0], [0, 7]], [[0, 7], [6, 7]]], 5: [[[5.4, 0], [1, 0]], [[1, 0], [0.6, 4.6]], [[0.6, 4.6], [3, 3.8], [5.6, 5.4], [5.4, 8.4], [3, 10], [0.4, 9]]],
  6: [[[4.8, 0], [1.4, 3.6], [0.3, 6.8], [1.4, 9.4], [3.4, 9.9], [5.6, 8.2], [5.2, 5], [3, 4.2], [0.6, 5.8]]], 7: [[[0.2, 0], [5.8, 0]], [[5.8, 0], [2, 10]]],
  8: [[[3, 4.6], [0.8, 3.4], [1, 0.9], [3, 0], [5, 0.9], [5.2, 3.4], [3, 4.6], [0.4, 6.4], [0.6, 9], [3, 10], [5.4, 9], [5.6, 6.4], [3, 4.6]]],
};
const number = (n, x, y, size) => {
  const u = size / 10, text = String(n);
  return [...text].map((c, i) => digits[c].map((line) => {
    const pts = line.map(([a, b]) => [x + (i * 8.4 - 7.2 + a) * u, y + (b - 5) * u]);
    return pts.length === 2 ? `M${pts.map((p) => p.map(r).join(" ")).join("L")}` : smooth(pts, false);
  }).join("")).join("");
};

// Walks along a quarter ellipse and puts each tooth at its own width.
function arch({ teeth, a, b, end, up, gap = 1.5 }) {
  const steps = 4000, points = [];
  let length = 0, px = 0, py = b;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (Math.PI / 2 + 0.25), x = a * Math.sin(t), y = b * Math.cos(t);
    length += Math.hypot(x - px, y - py); px = x; py = y;
    points.push([length, x, y, t]);
  }
  let s = 0;
  return teeth.map(({ w, h, shape }) => {
    s += w / 2;
    const [, x, y, t] = points.find((p) => p[0] >= s) ?? points.at(-1);
    s += w / 2 + gap;
    const nx = Math.sin(t) / a, ny = Math.cos(t) / b, m = Math.hypot(nx, ny);
    return { x, y: up ? end - y : end + y, nx: nx / m, ny: (up ? -ny : ny) / m, w, h, shape };
  });
}

function draw({ upper, lower, numbers, digit, away }) {
  let teeth = "", labels = "";
  const place = {};
  for (const [rowName, row, up] of [["upper", upper, true], ["lower", lower, false]]) {
    for (const side of [-1, 1]) {
      const quadrant = numbers[rowName][side === -1 ? 0 : 1];
      row.forEach((t, i) => {
        const id = quadrant * 10 + i + 1, x = side * t.x;
        // Local axes: +x mesial (towards the midline), -y outwards.
        const out = [side * t.nx, t.ny], turn = (Math.atan2(out[1], out[0]) * 180) / Math.PI + 90;
        // After the turn, +x is clockwise from outwards: the midline for some.
        const flip = up ? side === 1 : side === -1;
        const line = (p) => p.map(([u, v]) => [(u * t.w) / 2, (v * t.h) / 2]);
        const mirror = (p) => (flip ? p.map(([u, v]) => [-u, v]) : p);
        const outline = smooth(mirror(line(t.shape.o)), true), detail = t.shape.f.map((f) => smooth(mirror(line(f)), false)).join("");
        teeth += `<g data-g="${id}" transform="translate(${r(x)} ${r(t.y)})rotate(${r(turn)})"><path d="${outline}"/><path d="${detail}"/></g>`;
        const far = t.h / 2 + away;
        labels += number(id, x + out[0] * far, t.y + out[1] * far, digit);
        place[id] = { x, y: t.y, out, turn, w: t.w, h: t.h, flip };
      });
    }
  }
  return { teeth, labels, place };
}

// ---- 32 permanent teeth
const wide = (list) => list.map(([w, h, shape]) => ({ w, h, shape }));
const upper = arch({ up: true, a: 282, b: 500, end: -62, teeth: wide([[86, 72, incisor], [66, 62, incisor], [76, 82, canine], [70, 91, premolarUp], [68, 90, premolarUp], [103, 112, molarUp()], [94, 110, molarUp(0.9)], [84, 100, wisdomUp]]) });
const lower = arch({ up: false, a: 262, b: 505, end: 62, teeth: wide([[53, 60, incisor], [58, 64, incisor], [68, 77, canine], [70, 78, premolarLow], [72, 82, premolarLow], [111, 104, molarLow(true)], [104, 101, molarLow(false)], [98, 96, wisdomLow]]) });
const big = draw({ upper, lower, numbers: { upper: [1, 2], lower: [4, 3] }, digit: 19, away: 36 });

// The edge of the gum, outside and inside each arch.
const rim = (row, distance, up) => {
  const half = row.map((t) => [t.x + t.nx * (t.h / 2 + distance), t.y + t.ny * (t.h / 2 + distance)]);
  const last = row.at(-1), tail = [last.x + last.nx * distance * 0.6, last.y + (up ? 1 : -1) * (last.w / 2 + Math.abs(distance) + 8)];
  return [half, tail];
};
const gum = (row, up) => {
  const [outer, tail] = rim(row, 15, up);
  const inner = row.map((t) => [t.x - t.nx * (t.h / 2 + 15), t.y - t.ny * (t.h / 2 + 15)]);
  const right = [...outer, tail, ...inner.reverse()];
  const left = right.map(([x, y]) => [-x, y]);
  return smooth([...right.filter((_, i) => i < right.length), ...left.reverse()], true);
};
// Palate: the midline and its folds. Floor of the mouth: the tongue's edge.
const palate = [smooth([[0, -455], [3, -330], [-2, -200], [0, -90]], false)];
for (const [i, w] of [62, 84, 92].entries()) for (const s of [-1, 1]) palate.push(smooth([[s * 16, -424 + i * 36], [s * w * 0.55, -432 + i * 37], [s * w, -414 + i * 42]], false));
palate.push(smooth([[-150, 84], [-142, 230], [-96, 356], [0, 408], [96, 356], [142, 230], [150, 84]], false), smooth([[0, 130], [2, 220], [0, 330]], false));

// ---- What a treatment adds.
const locate = (id, points) => {
  const p = big.place[id], angle = (p.turn * Math.PI) / 180;
  return points.map(([u, v]) => {
    const a = ((p.flip ? -u : u) * p.w) / 2, b = (v * p.h) / 2;
    return [p.x + a * Math.cos(angle) - b * Math.sin(angle), p.y + a * Math.sin(angle) + b * Math.cos(angle)];
  });
};
const filling = smooth(locate(36, [[0.62, -0.08], [0.36, -0.12], [0.24, -0.36], [0.06, -0.36], [0.02, -0.16], [-0.24, -0.12], [-0.32, -0.3], [-0.48, -0.26], [-0.62, 0], [-0.5, 0.2], [-0.24, 0.2], [-0.08, 0.38], [0.06, 0.34], [0.14, 0.14], [0.4, 0.2], [0.64, 0.12]]), true);
const dot = ([x, y], size) => `M${r(x - size)} ${r(y)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0-${size * 2} 0`;
const chamber = smooth(locate(16, [[0.54, -0.44], [0.6, -0.1], [0.34, 0.5], [0.12, 0.54], [-0.14, 0.1], [-0.36, -0.24], [-0.2, -0.42], [0.2, -0.44]]), true);
const canals = locate(16, [[0.42, -0.3], [0.42, -0.02], [-0.18, -0.24], [0.22, 0.38]]).map((p) => dot(p, 5)).join("");
const wire = (row) => {
  const half = row.slice(0, 7).map((t) => [t.x + t.nx * (t.h / 2 + 5), t.y + t.ny * (t.h / 2 + 5)]);
  return smooth([...half.map(([x, y]) => [-x, y]).reverse(), ...half], false);
};
const bracket = (row) => row.slice(0, 7).flatMap((t) => [-1, 1].map((s) => {
  const [nx, ny] = [s * t.nx, t.ny], [cx, cy] = [s * t.x + nx * (t.h / 2 + 3), t.y + ny * (t.h / 2 + 3)], [tx, ty] = [-ny, nx], w = 11, h = 7;
  return "M" + [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => `${r(cx + tx * w * a + nx * h * b)} ${r(cy + ty * w * a + ny * h * b)}`).join("L") + "z";
})).join("");

const chart = (box, attrs) => `<svg ${attrs} viewBox="${box}" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg"><g data-gusi=""><path d="${gum(upper, true)}"/><path d="${gum(lower, false)}"/><path d="${palate.join("")}"/></g><g data-gigi="">${big.teeth}</g><g data-lapis="tambal"><path d="${filling}"/></g><g data-lapis="akar"><path d="${chamber}"/><path d="${canals}"/></g><g data-lapis="kawat"><path d="${wire(upper)}"/><path d="${wire(lower)}"/><path d="${bracket(upper)}${bracket(lower)}"/></g><g data-nomor=""><path d="${big.labels}"/></g></svg>`;
put("index.html", "odon", chart("-431 -655 650 650", `class="odon" role="img" aria-label="Bagan gigi dewasa, rahang atas dan bawah, tiga puluh dua gigi dengan nomornya"`));

// ---- 20 milk teeth
const milk = (up) => wide(up
  ? [[65, 52, incisor], [52, 48, incisor], [68, 68, canine], [72, 86, premolarUp], [86, 98, molarUp()]]
  : [[43, 42, incisor], [47, 46, incisor], [58, 56, canine], [78, 70, molarLow(false)], [98, 88, molarLow(true)]]);
const small = draw({ upper: arch({ up: true, a: 228, b: 300, end: 84, teeth: milk(true) }), lower: arch({ up: false, a: 214, b: 296, end: -84, teeth: milk(false) }), numbers: { upper: [5, 6], lower: [8, 7] }, digit: 17, away: 28 });
put("kunjungan-pertama.html", "susu", `<svg class="susu" role="img" aria-label="Bagan gigi susu, dua puluh gigi dengan nomornya" viewBox="-300 -280 600 560" xmlns="http://www.w3.org/2000/svg"><g data-gigi="">${small.teeth}</g><g data-nomor=""><path d="${small.labels}"/></g></svg>`);

// ---- 404: the lower front teeth with one place empty
const front = [];
const row = [...lower.slice(0, 5).map((t, i) => [t, -1, i]).reverse(), ...lower.slice(0, 5).map((t, i) => [t, 1, i])];
for (const [t, side, i] of row) {
  const m = new RegExp(`<g data-g="${(side === -1 ? 4 : 3) * 10 + i + 1}".*?</g>`).exec(big.teeth)[0];
  front.push(side === 1 && i === 1 ? m.replace("data-g=", "data-kosong=\"\" data-g=").replace(/(<path[^>]*\/>)<path[^>]*\/>/, "$1") : m);
}
put("404.html", "ompong", `<svg class="ompong" role="img" aria-label="Deretan gigi bawah dengan satu tempat kosong" viewBox="-330 290 660 330" xmlns="http://www.w3.org/2000/svg"><g data-gigi="">${front.join("")}</g></svg>`);
console.log(Object.keys(big.place).length, "teeth");
