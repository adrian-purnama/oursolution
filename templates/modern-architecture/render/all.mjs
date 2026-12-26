// node all.mjs <work folder> <samples> name="shot=...&w=..&h=.." ... : the four pictures per name, then finish.py
import { spawnSync } from 'node:child_process'; import { join } from 'node:path'
const [mods, n, ...jobs] = process.argv.slice(2), out = join(mods, '..', 'p'), args = [], names = []
for (const j of jobs) { const i = j.indexOf('='), name = j.slice(0, i), q = j.slice(i + 1); names.push(name); args.push(join(out, name + '.png'), `n=${n}&${q}`); for (const p of ['albedo', 'guide', 'mask']) args.push(join(out, `${name}-${p}.png`), `${q}&pass=${p}`) }
spawnSync('node', [join(import.meta.dirname, 'run.mjs'), mods, ...args], { stdio: 'inherit', env: { T: '1500', ...process.env } })
spawnSync('python', [join(import.meta.dirname, 'finish.py'), out, ...names], { stdio: 'inherit' })
