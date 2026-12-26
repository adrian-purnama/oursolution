// Full-page pictures and mechanical checks at four sizes, with the
// installed Chrome over its debugging protocol. No packages. Node 22+.
//
// The full pages are taken with reduced motion, so they show the finished
// state. Motion is checked apart: the page is scrolled through as a visitor
// would, with a picture of every other screen on the first path (-gerak-),
// and anything still hidden at the end, or out of place after the opening, is
// reported. On phones the menu is opened, pictured (-menu) and closed with
// Escape.
//
//   node shots.mjs <origin or folder> <out folder> [paths...]
//
// Paths default to "/". For a folder, a path is a file in it: "index.html".
// CHROME=<path> picks another Chrome or Edge.
// PREVIEW=<link> checks an Instatic branch: its "Share preview" link is opened
// first, and what only the preview adds is not reported.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [base, outArg, ...rest] = process.argv.slice(2);
if (!base || !outArg) throw new Error("Usage: node shots.mjs <origin or folder> <out folder> [paths...]");
const web = /^https?:/.test(base);
const paths = rest.length ? rest : [web ? "/" : "index.html"];
const WIDTHS = [[390, 844], [768, 1024], [1366, 768], [1440, 900]];

const chrome = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("No Chrome found: set CHROME to its path");

const profile = mkdtempSync(join(tmpdir(), "shots-"));
const browser = spawn(chrome, [
  "--headless=new", "--remote-debugging-port=0", "--hide-scrollbars", "--no-first-run",
  "--allow-file-access-from-files", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", `--user-data-dir=${profile}`, "about:blank",
]);
const address = await new Promise((ok, fail) => {
  let text = "";
  browser.stderr.on("data", (chunk) => {
    text += chunk;
    const found = text.match(/ws:\/\/\S+/);
    if (found) ok(found[0]);
  });
  browser.on("exit", () => fail(new Error(`Chrome stopped: ${text.slice(-400)}`)));
});

const socket = new WebSocket(address);
await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });
let last = 0;
const waiting = new Map();
const listeners = new Set();
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  const call = waiting.get(message.id);
  if (call) {
    waiting.delete(message.id);
    if (message.error) call.fail(new Error(message.error.message));
    else call.ok(message.result);
  } else for (const listener of listeners) listener(message);
};
const send = (method, params = {}, sessionId) =>
  new Promise((ok, fail) => {
    waiting.set(++last, { ok, fail });
    socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Runs in the page.
function inspect() {
  const name = (el) => {
    const text = (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `<${el.localName}${typeof el.className === "string" && el.className ? "." + el.className.split(" ")[0] : ""}> ${text}`;
  };
  const seen = (el) => {
    const box = el.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && getComputedStyle(el).visibility !== "hidden" && el.checkVisibility?.({ opacityProperty: true }) !== false;
  };
  const rgb = (value) => {
    const n = value.match(/[\d.]+/g)?.map(Number);
    return n && value.startsWith("rgb") ? { c: n.slice(0, 3), a: n[3] ?? 1 } : null;
  };
  const light = (c) => {
    const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const problems = [];
  const top = document.querySelector("header");
  if (innerWidth < 700 && top && top.offsetHeight > 90) problems.push(`header is ${top.offsetHeight}px high on a phone: put the links behind a menu button`);
  const foot = document.querySelector("footer");
  if (!foot || ![...foot.querySelectorAll("a[href]")].some((a) => a.querySelector("img, svg") && a.querySelector("img, svg").getBoundingClientRect().width > 0)) problems.push("no logo in the footer");
  const width = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > width + 1) problems.push(`scrolls sideways: ${document.documentElement.scrollWidth} > ${width}`);
  for (const img of document.images) if (!img.naturalWidth) problems.push(`broken image: ${img.src}`);
  for (const el of document.querySelectorAll("a, button, summary, input, select, textarea")) {
    if (!seen(el) || el.closest("p, li p")) continue;
    const box = el.getBoundingClientRect();
    if (box.height < 43.5 && !/^Exit preview$/.test(el.innerText.trim())) problems.push(`tap target ${Math.round(box.height)}px: ${name(el)}`);
  }
  for (const el of document.querySelectorAll("body *")) {
    if (!seen(el) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const box = el.getBoundingClientRect();
    if (box.right > width + 1 || box.left < -1) problems.push(`text off screen: ${name(el)}`);
    const style = getComputedStyle(el);
    const ink = rgb(style.color);
    let ground = null;
    for (let up = el; up; up = up.parentElement) {
      const s = getComputedStyle(up);
      if (s.backgroundImage !== "none") break; // needs eyes
      const bg = rgb(s.backgroundColor);
      if (bg?.a === 1) { ground = bg; break; }
    }
    if (!ink || !ground || ink.a < 1) continue;
    const [hi, lo] = [light(ink.c), light(ground.c)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) problems.push(`contrast ${ratio.toFixed(1)}: ${name(el)}`);
  }
  return [...new Set(problems)];
}

const out = resolve(outArg);
mkdirSync(out, { recursive: true });

// Runs in the page after scrolling through it with motion on.
function stuck() {
  return [...document.querySelectorAll("main *, footer *")]
    .filter((el) => {
      const style = getComputedStyle(el);
      if (!el.checkVisibility() || !el.getBoundingClientRect().height) return false;
      return Number(style.opacity) < 0.99 || /^inset\((?:0(?:%|px)? )*100%/.test(style.clipPath);
    })
    .slice(0, 8)
    .map((el) => `still hidden after scrolling: <${el.localName}.${String(el.className).split(" ")[0]}> ${(el.innerText ?? "").trim().slice(0, 30)}`);
}

// Runs in the page: where everything in the header and the first section is.
function places() {
  return [...document.querySelectorAll("header *, main section:first-of-type *")].map((el) => {
    const box = el.getBoundingClientRect();
    return [Math.round(box.left), Math.round(box.top), `<${el.localName}.${String(el.className).split(" ")[0]}>`];
  });
}

async function shoot(path, width, height) {
  const url = web ? new URL(path, base).href : pathToFileURL(resolve(base, path)).href;
  const { targetId } = await send("Target.createTarget", { url: "about:blank", newWindow: true });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const errors = [];
  let loaded;
  const load = new Promise((ok) => { loaded = ok; });
  const listener = (m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === "Page.loadEventFired") loaded();
    if (m.method === "Runtime.exceptionThrown") errors.push(`script error: ${m.params.exceptionDetails.exception?.description?.split("\n")[0] ?? m.params.exceptionDetails.text}`);
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && !(process.env.PREVIEW && m.params.response.url.endsWith("/_instatic/form/challenge"))) errors.push(`HTTP ${m.params.response.status}: ${m.params.response.url}`);
  };
  listeners.add(listener);
  const on = (method, params) => send(method, params, sessionId);
  await Promise.all([on("Page.enable"), on("Runtime.enable"), on("Network.enable")]);
  const size = (tall) => on("Emulation.setDeviceMetricsOverride", { width, height: tall, deviceScaleFactor: 1, mobile: width < 700 });
  const still = (value) => on("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: value ? "reduce" : "no-preference" }] });
  const run = async (expression) => (await on("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  const name = `${path.replace(/\.html$/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "index"}-${width}`;
  const picture = async (label = "") => {
    const { data } = await on("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${name}${label}.png`), Buffer.from(data, "base64"));
  };
  await on("Emulation.setFocusEmulationEnabled", { enabled: true });
  await size(height);
  await still(true);
  await on("Page.navigate", { url });
  await Promise.race([load, pause(20_000)]);
  // Lazy images load only once scrolled to.
  await on("Runtime.evaluate", { awaitPromise: true, expression: `(async()=>{await document.fonts.ready;for(const i of document.images)i.loading="eager";for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0);await Promise.race([Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,8000))])})()` });
  await pause(1500);
  const { result } = await on("Runtime.evaluate", { expression: `(${inspect})()`, returnByValue: true });
  // A window as tall as the page: capturing beyond the window loses pictures.
  const tall = await run("document.documentElement.scrollHeight");
  await size(Math.min(tall, 16_000));
  await pause(600);
  await picture();
  await size(height);
  await pause(300);
  const problems = [...errors, ...(result.value ?? ["page check did not run"])];

  const settled = await run(`(${places})()`);

  // The menu on a phone.
  if (width < 700) {
    const button = `["header button[aria-expanded]", "header summary"].flatMap((s) => [...document.querySelectorAll(s)]).find((b) => b.getBoundingClientRect().width)`;
    const links = `[...document.querySelectorAll("header a")].filter((a) => a.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length`;
    const shut = await run(links);
    if (!(await run(`Boolean(${button})`))) problems.push("no menu button in the header on a phone");
    else {
      await run(`${button}.click()`);
      await pause(900);
      await picture("-menu");
      if ((await run(links)) <= shut) problems.push("the menu button shows no links");
      for (const type of ["keyDown", "keyUp"]) await on("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      await pause(700);
      if ((await run(links)) !== shut) problems.push("Escape does not close the menu");
    }
  }

  // The same page as most visitors get it, with motion.
  await still(false);
  await run(`scrollTo({ top: 0, behavior: "instant" })`); // or the reload starts lower down
  const again = new Promise((ok) => { loaded = ok; });
  await on("Page.reload");
  await Promise.race([again, pause(20_000)]);
  await pause(2500);
  if (path === paths[0]) await picture("-gerak-0");
  // Once the opening is over, everything is where it is without motion.
  const moved = ((await run(`(${places})()`)) ?? []).filter(([x, y], i) => settled?.[i] && Math.hypot(x - settled[i][0], y - settled[i][1]) > 4);
  for (const [x, y, what] of moved.slice(0, 4)) problems.push(`not in its place after the opening: ${what} at ${x},${y}`);
  const end = await run("document.documentElement.scrollHeight");
  let widest = 0;
  for (let y = 0, screen = 0; y < end; y += height / 2, screen++) {
    await run(`scrollTo({ top: ${y}, behavior: "instant" })`);
    await pause(250);
    widest = Math.max(widest, (await run("document.documentElement.scrollWidth - document.documentElement.clientWidth")) ?? 0);
    if (path === paths[0] && screen % 2 === 1) await picture(`-gerak-${(screen + 1) / 2}`);
  }
  if (widest > 1) problems.push(`scrolls sideways by ${widest}px while something moves`);
  await pause(1500);
  problems.push(...((await run(`(${stuck})()`)) ?? ["motion check did not run"]));
  problems.push(...errors.filter((error) => !problems.includes(error)));
  const file = `${name}.png`;
  listeners.delete(listener);
  await send("Target.closeTarget", { targetId });
  return { file, problems };
}

let total = 0;
try {
  if (process.env.PREVIEW) {
    const { targetId } = await send("Target.createTarget", { url: process.env.PREVIEW });
    await pause(5000);
    await send("Target.closeTarget", { targetId });
    const { cookies } = await send("Storage.getCookies");
    if (!cookies.some(({ name, value }) => name === "instatic_branch_preview" && value)) throw new Error("The preview link no longer works: a newer one was made. Copy that one");
  }
  const jobs = paths.flatMap((path) => WIDTHS.map(([width, height]) => [path, width, height]));
  const results = [];
  let taken = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (taken < jobs.length) {
      const at = taken++;
      results[at] = await shoot(...jobs[at]);
    }
  }));
  for (const { file, problems } of results) {
    total += problems.length;
    console.log(`${file}: ${problems.length ? "" : "ok"}`);
    for (const problem of problems) console.log(`  - ${problem}`);
  }
} finally {
  browser.removeAllListeners("exit");
  await send("Browser.close").catch(() => {});
  await pause(500);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Chrome may still hold it */ }
}
console.log(total ? `${total} problem(s)` : "No mechanical problems. Now look at the pictures.");
process.exit(0);
