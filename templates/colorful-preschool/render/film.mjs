// node film.mjs [width] [samples] > jobs.json : the day in 61 pictures.
// Ten per hour: the first two and a half hold still while the sun moves on.
const [w = 1440, n = 200] = process.argv.slice(2).map(Number)
const names = ['house', 'tower', 'garden', 'lunch', 'rest', 'story', 'train'], jobs = []
for (let i = 0; i <= 60; i++) {
  const k = Math.min(6, Math.floor(i / 10)), f = i / 10 - k
  jobs.push({ out: `colorful-day-${String(i).padStart(2, '0')}.png`, scene: names[k], next: names[k + 1], t: Math.max(0, (f - 0.15) / 0.85), day: i / 60, w, h: Math.round(w / 1.6), n, look: [-2.6, 2.35, 0], cam: [-2.6, 7.6, 24.5] })
}
console.log(JSON.stringify(jobs))
