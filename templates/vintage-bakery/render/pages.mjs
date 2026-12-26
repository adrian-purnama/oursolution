// Writes the drawn parts that repeat (clock, doily, hours, form ends) into the
// page fragments: node pages.mjs. Edit pages in ../pages-src, not in ../pages.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const here = import.meta.dirname, src = join(here, "../pages-src"), out = join(here, "../pages");
const n = (v) => +v.toFixed(1);
const doily = (() => {
  const k = 24, R = 226, r = Math.PI * R / k; let d = "";
  for (let i = 0; i <= k; i++) { const a = (i / k) * Math.PI * 2; const p = `${n(R * Math.cos(a))} ${n(R * Math.sin(a))}`; d += i ? `A${n(r)} ${n(r)} 0 0 1 ${p}` : `M${p}`; }
  let holes = "", petals = "";
  for (let i = 0; i < k; i++) { const a = ((i + .5) / k) * Math.PI * 2; holes += `<circle cx="${n(232 * Math.cos(a))}" cy="${n(232 * Math.sin(a))}" r="9"/>`; const b = (i / k) * Math.PI * 2; petals += `<circle cx="${n(203 * Math.cos(b))}" cy="${n(203 * Math.sin(b))}" r="5"/>`; }
  return `<svg class="doily" viewBox="-256 -256 512 512" aria-hidden="true" focusable="false"><path class="doily-paper" d="${d}z"/><g class="doily-holes">${holes}${petals}</g><circle class="doily-line" r="186"/><circle class="doily-line" r="178"/></svg>`;
})();
const clock = (() => {
  let t = ""; for (let i = 0; i < 60; i++) { const big = i % 5 === 0, q = i % 15 === 0; t += `<path class="${big ? "tick-big" : "tick"}" d="M0-86V${q ? -66 : big ? -72 : -81}" transform="rotate(${i * 6})"/>`; }
  return `<svg class="dial" viewBox="-104 -104 208 208" aria-hidden="true" focusable="false"><circle class="dial-rim" r="102"/><circle class="dial-face" r="94"/>${t}<path class="hand-hour" data-hour d="M0 14V-48" transform="rotate(120)"/><path class="hand-min" data-minute d="M0 18V-74"/><circle class="dial-pin" r="8"/></svg>`;
})();
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], hrs = { Saturday: "7:00 am to 4:00 pm", Sunday: "8:00 am to 1:00 pm" };
const hours = `<table class="hours" data-hours data-tz="America/New_York"><caption class="sr">Opening hours</caption><tbody>${days.map((d, i) => `<tr data-day="${(i + 1) % 7}"><th scope="row">${d}</th><td>${hrs[d] ?? "7:00 am to 6:00 pm"}</td></tr>`).join("")}</tbody></table>`;
const clockIcon = `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8"/><path d="M10 5.5V10l3 2"/></svg>`;
const formEnd = (label) => `<div class="wide form-end"><div class="form-acts"><button class="btn btn-red" type="submit">${label}</button><a class="btn btn-line" data-by-chat href="https://wa.me/15550100">Send by WhatsApp</a></div><p class="form-ok" role="status" hidden>Thank you, we have your message. We answer the same day.</p><p class="form-bad" role="alert" hidden>That did not go through. Try again, or send it by WhatsApp.</p></div>`;
const parts = { doily, clock, hours, clockIcon, formEndOrder: formEnd("Send the order"), formEndAsk: formEnd("Send message") };
for (const f of readdirSync(src)) writeFileSync(join(out, f), readFileSync(join(src, f), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!parts[k]) throw Error(k); return parts[k]; }));
