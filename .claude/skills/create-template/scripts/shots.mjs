// Full-page pictures and mechanical checks at three widths, with the
// installed Chrome over its debugging protocol. No packages. Node 22+.
//
//   node shots.mjs <origin or folder> <out folder> [paths...]
//
// Paths default to "/". For a folder, a path is a file in it: "index.html".
// CHROME=<path> picks another Chrome or Edge.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [base, outArg, ...rest] = process.argv.slice(2);
if (!base || !outArg) throw new Error("Usage: node shots.mjs <origin or folder> <out folder> [paths...]");
const web = /^https?:/.test(base);
const paths = rest.length ? rest : [web ? "/" : "index.html"];
const WIDTHS = [[390, 844], [768, 1024], [1440, 900]];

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
  "--allow-file-access-from-files", `--user-data-dir=${profile}`, "about:blank",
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
  const width = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > width + 1) problems.push(`scrolls sideways: ${document.documentElement.scrollWidth} > ${width}`);
  for (const img of document.images) if (!img.naturalWidth) problems.push(`broken image: ${img.src}`);
  for (const el of document.querySelectorAll("a, button, summary, input, select, textarea")) {
    if (!seen(el) || el.closest("p, li p")) continue;
    const box = el.getBoundingClientRect();
    if (box.height < 43.5) problems.push(`tap target ${Math.round(box.height)}px: ${name(el)}`);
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
async function shoot(path, width, height) {
  const url = web ? new URL(path, base).href : pathToFileURL(resolve(base, path)).href;
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const errors = [];
  let loaded;
  const load = new Promise((ok) => { loaded = ok; });
  const listener = (m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === "Page.loadEventFired") loaded();
    if (m.method === "Runtime.exceptionThrown") errors.push(`script error: ${m.params.exceptionDetails.exception?.description?.split("\n")[0] ?? m.params.exceptionDetails.text}`);
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400) errors.push(`HTTP ${m.params.response.status}: ${m.params.response.url}`);
  };
  listeners.add(listener);
  const on = (method, params) => send(method, params, sessionId);
  await Promise.all([on("Page.enable"), on("Runtime.enable"), on("Network.enable")]);
  await on("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
  await on("Page.navigate", { url });
  await Promise.race([load, pause(20_000)]);
  // Lazy images load only once scrolled to.
  await on("Runtime.evaluate", { awaitPromise: true, expression: `(async()=>{await document.fonts.ready;for(const i of document.images)i.loading="eager";for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0);await Promise.race([Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,8000))])})()` });
  await pause(1500);
  const { result } = await on("Runtime.evaluate", { expression: `(${inspect})()`, returnByValue: true });
  const { data } = await on("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: await on("Page.getLayoutMetrics").then(({ cssContentSize: s }) => ({ x: 0, y: 0, width, height: Math.min(s.height, 16_000), scale: 1 })) });
  const file = `${path.replace(/\.html$/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "index"}-${width}.png`;
  writeFileSync(join(out, file), Buffer.from(data, "base64"));
  const problems = [...errors, ...(result.value ?? ["page check did not run"])];
  listeners.delete(listener);
  await send("Target.closeTarget", { targetId });
  return { file, problems };
}

let total = 0;
try {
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
