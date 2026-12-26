// node build.mjs <folder with node_modules>: bundles the scene into bundle.js
import { createRequire } from 'node:module'; import { join } from 'node:path'
const mods = process.argv[2]; const esbuild = createRequire(join(mods, 'x.js'))('esbuild')
await esbuild.build({ entryPoints: [join(import.meta.dirname, 'scene.js')], bundle: true, format: 'iife', outfile: join(import.meta.dirname, 'bundle.js'), nodePaths: [join(mods, 'node_modules')], logLevel: 'error' })
