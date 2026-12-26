// Joins a template's fragments into plain pages for local checking.
// node build.mjs <folder> [out folder]: layout.html + pages/*.html -> out/*.html
// packages.json ({"gsap": "3.15.1"}) lists what app.js imports. Here it comes
// from a CDN; on the site, Instatic bundles it.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, existsSync } from "node:fs";
import { join, basename } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("Usage: node build.mjs <template folder>");
const read = (name) => readFileSync(join(dir, name), "utf8");
const layout = read("layout.html");
if (!layout.includes("<!--outlet-->")) throw new Error("layout.html needs <!--outlet-->");
const head = existsSync(join(dir, "head.html")) ? read("head.html") : "";

// Instatic fills <instatic-loop> from a table. Here the rows come from
// data/<table>.json, so the local page shows the same list.
const safe = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const loops = (html) =>
  html.replace(/<instatic-loop([^>]*)>([\s\S]*?)<\/instatic-loop>/g, (_, attrs, item) => {
    const get = (name) => attrs.match(new RegExp(`${name}="([^"]*)"`))?.[1];
    const field = get("data-cell-field");
    const rows = JSON.parse(read(join("data", `${get("data-table-id")}.json`))).rows.filter(
      (row) => !field || String(row[field]) === get("data-cell-value"),
    );
    const tag = get("data-tag") ?? "div";
    const items = rows.map((row) => item.replace(/\{currentEntry\.(\w+)\}/g, (_, name) => safe(row[name])));
    return `<${tag} class="${get("class") ?? ""}">${items.join("")}</${tag}>`;
  });

const out = process.argv[3] ?? join(dir, "out");
mkdirSync(out, { recursive: true });
for (const folder of ["media", "fonts"]) if (existsSync(join(dir, folder))) cpSync(join(dir, folder), join(out, folder), { recursive: true });
cpSync(join(dir, "styles.css"), join(out, "styles.css"));
cpSync(join(dir, "app.js"), join(out, "app.js"));

const imports = {};
for (const [name, version] of Object.entries(existsSync(join(dir, "packages.json")) ? JSON.parse(read("packages.json")) : {})) {
  const root = `https://cdn.jsdelivr.net/npm/${name}@${version}/`;
  const answer = await fetch(`${root}package.json`);
  if (!answer.ok) throw new Error(`${name}@${version} not found`);
  const about = await answer.json();
  imports[name] = new URL(about.module ?? about.main ?? "index.js", root).href;
  imports[`${name}/`] = root;
}
const importMap = Object.keys(imports).length ? `<script type="importmap">${JSON.stringify({ imports })}</script>` : "";

for (const file of readdirSync(join(dir, "pages")).filter((f) => f.endsWith(".html"))) {
  const body = loops(layout.replace("<!--outlet-->", () => read(join("pages", file))));
  writeFileSync(
    join(out, file),
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${basename(file, ".html")}</title>${head}${importMap}<link rel="stylesheet" href="styles.css"></head><body>${body}<script type="module" src="app.js"></script></body></html>`,
  );
}
console.log(`Built ${out}`);
