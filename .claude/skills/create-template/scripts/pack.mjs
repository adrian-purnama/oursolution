// Packs a template into one ZIP for Instatic's "Import site" window.
// node pack.mjs <template folder> <out.zip> [local table=real table id ...]
//
// The ZIP holds each page with its title and SEO from seo.json, the layout as
// "tata-letak" and the 404 as "tidak-ditemukan" (Instatic makes both pages;
// turn them into templates afterwards), styles.css, app.js, media and fonts.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

const [dir, out, ...pairs] = process.argv.slice(2);
if (!dir || !out) throw new Error("Usage: node pack.mjs <template folder> <out.zip> [local table=real table id ...]");
const read = (name) => readFileSync(join(dir, name), "utf8");
const seo = JSON.parse(read("seo.json"));
const packages = existsSync(join(dir, "packages.json")) ? JSON.parse(read("packages.json")) : {};
const files = (folder) => (existsSync(join(dir, folder)) ? readdirSync(join(dir, folder)).filter((f) => /\.(webp|avif|svg|png|jpe?g|gif|woff2)$/i.test(f)) : []);
const media = files("media");
const warnings = [];
const safe = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// "/uploads/<id>-favicon.svg" in seo.json is media/favicon.svg here.
const local = (address) => {
  const name = media.filter((file) => address.endsWith(`-${file}`) || basename(address) === file).sort((a, b) => b.length - a.length)[0];
  if (!name) warnings.push(`seo.json names a picture that is not in media/: ${address}`);
  return name ? `media/${name}` : address;
};
const head = (about) => {
  const tags = [`<title>${safe(about.title ?? "Tata letak")}</title>`];
  const meta = (kind, name, value) => value && tags.push(`<meta ${kind}="${name}" content="${safe(value)}">`);
  meta("name", "description", about.description);
  meta("name", "robots", about.robots);
  meta("name", "color-scheme", about.colorScheme);
  for (const { color } of about.themeColors ?? []) meta("name", "theme-color", color);
  const share = about.openGraph ?? {};
  for (const [key, name] of Object.entries({ type: "og:type", siteName: "og:site_name", title: "og:title", description: "og:description", imageAlt: "og:image:alt" })) meta("property", name, share[key]);
  if (share.image) meta("property", "og:image", local(share.image));
  meta("name", "twitter:card", about.twitter?.card);
  if (about.favicon) tags.push(`<link rel="icon" type="${safe(about.favicon.type ?? "image/svg+xml")}" href="${local(about.favicon.href)}">`);
  for (const link of about.links ?? []) tags.push(`<link rel="${safe(link.rel)}"${link.sizes ? ` sizes="${safe(link.sizes)}"` : ""} href="${local(link.href)}">`);
  return tags.join("");
};

const tables = Object.fromEntries(pairs.map((pair) => pair.split("=")));
const page = (name, about, body) => {
  // Without a loading attribute Instatic makes every picture lazy.
  body = body.replace(/<img(?![^>]*\sloading=)/g, '<img loading="eager"');
  body = body.replace(/(data-table-id|data-instatic-target-table)="([^"]*)"/g, (all, key, table) => {
    if (tables[table]) return `${key}="${tables[table]}"`;
    if (table.length < 21) warnings.push(`${name}: table "${table}" needs its real id, add ${table}=<id>`);
    return all;
  });
  for (const [, type] of body.matchAll(/<input[^>]*\stype="(range|color|month|week)"/g)) warnings.push(`${name}: Instatic turns type="${type}" into a text box, set the type again in app.js`);
  return `<!doctype html><html lang="${seo.language ?? "id"}"><head><meta charset="utf-8">${head(about)}<link rel="stylesheet" href="styles.css"></head><body>${body}<script type="module" src="app.js"></script></body></html>`;
};

const entries = [["tata-letak.html", page("layout", seo.layout ?? {}, read("layout.html").replace("<!--outlet-->", '<instatic-outlet data-tag="div"></instatic-outlet>'))]];
for (const file of readdirSync(join(dir, "pages")).filter((f) => f.endsWith(".html")).sort()) {
  const name = basename(file, ".html");
  const about = seo[name] ?? seo.pages?.[name];
  if (!about) warnings.push(`seo.json has nothing for ${name}`);
  entries.push([name === "404" ? "tidak-ditemukan.html" : file, page(name, about ?? { title: name }, read(join("pages", file)))]);
}
// The import turns npm CDN addresses into bundled packages.
let script = read("app.js");
for (const [name, version] of Object.entries(packages)) {
  script = script.replace(new RegExp(`(from\\s*|import\\s*)(['"])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(/[^'"]*)?\\2`, "g"), (_, word, quote, path = "") => `${word}${quote}https://cdn.jsdelivr.net/npm/${name}@${version}${path}${quote}`);
}
entries.push(["styles.css", read("styles.css")], ["app.js", script]);
for (const folder of ["media", "fonts"]) for (const file of files(folder)) entries.push([`${folder}/${file}`, readFileSync(join(dir, folder, file))]);
if (!files("fonts").length) warnings.push("no fonts/*.woff2: the customer would get a system font");

const parts = [];
const index = [];
let at = 0;
for (const [name, content] of entries) {
  const data = Buffer.from(content);
  const packed = [".html", ".css", ".js", ".svg"].includes(extname(name)) ? deflateRawSync(data) : data;
  const label = Buffer.from(name);
  const about = Buffer.alloc(26);
  about.writeUInt16LE(20, 0);
  about.writeUInt16LE(0x0800, 2);
  about.writeUInt16LE(packed === data ? 0 : 8, 4);
  about.writeUInt16LE(0x21, 8); // 1 January 1980
  about.writeUInt32LE(crc32(data), 10);
  about.writeUInt32LE(packed.length, 14);
  about.writeUInt32LE(data.length, 18);
  about.writeUInt16LE(label.length, 22);
  const tail = Buffer.alloc(14);
  tail.writeUInt32LE(at, 10);
  index.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), about, tail, label);
  parts.push(Buffer.from("PK\x03\x04", "latin1"), about, label, packed);
  at += 30 + label.length + packed.length;
}
const list = Buffer.concat(index);
const end = Buffer.alloc(22);
end.write("PK\x05\x06", "latin1");
end.writeUInt16LE(entries.length, 8);
end.writeUInt16LE(entries.length, 10);
end.writeUInt32LE(list.length, 12);
end.writeUInt32LE(at, 16);
const zip = Buffer.concat([...parts, list, end]);
writeFileSync(out, zip);
console.log(`Packed ${entries.length} files, ${(zip.length / 1e6).toFixed(1)} MB: ${out}`);
if (zip.length > 10e6) warnings.push("over 10 MB: the browser pane cannot upload it");
for (const warning of new Set(warnings)) console.log(`  - ${warning}`);
