// Puts body.glsl and live.glsl, without comments, into ../app.js.
import { readFileSync, writeFileSync } from 'node:fs'
const at = (n) => new URL(n, import.meta.url), read = (n) => readFileSync(at(n), 'utf8')
const src = read('live.glsl').replace('const float PI', read('body.glsl') + '\nconst float PI')
  .replace(/\/\/.*$/gm, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n')
const app = read('../app.js')
writeFileSync(at('../app.js'), app.replace(/\/\/ <shader>[\s\S]*?\/\/ <\/shader>/, () => `// <shader>\nconst SHADER = \`${src}\`\n// </shader>`))
