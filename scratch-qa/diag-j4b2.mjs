// Diagnostic 2 for J4b: measure the real toast lifecycle around the two copies
// suite J performs back-to-back (success then blocked), using J's own stubs.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el || el.getBoundingClientRect().width===0) return null;
  el.scrollIntoView({block:'center', behavior:'instant'});
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2), title:el.title};})()`);
const at = async (p, what, waitMs = 8000) => {
  const dl = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(p).catch(() => null);
    if (pt) return pt;
    if (Date.now() > dl) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};
const clickWhere = async (p, what) => {
  const pt = await at(p, what);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
  return pt;
};
const copySel = `[...document.querySelectorAll('button[title="Copy"]')].find(b=>b.getBoundingClientRect().width>0)`;
const toasts = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.slice(0,30))`);

await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.goto(`${BASE}/workspace`);
await settle();
await s.ev(`(() => {
  window.__qa.clip = []; window.__qa.clipFail = false;
  const realWrite = navigator.clipboard ? navigator.clipboard.writeText.bind(navigator.clipboard) : null;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: (t) => window.__qa.clipFail ? Promise.reject(new Error('blocked'))
      : ((window.__qa.clip.push(t)), realWrite ? realWrite(t).catch(()=>{}) : Promise.resolve()),
  }});
  return true;})()`);

console.log("Copy buttons on page:", await s.ev(`document.querySelectorAll('button[title="Copy"]').length`));

// ── success copy (J4a equivalent) ───────────────────────────────────
console.log("clicked:", JSON.stringify(await clickWhere(copySel, "Copy (ok)")));
await s.wait(`(()=>window.__qa.clip.length>0)()`, 5000).catch(() => false);
console.log("toast after success copy:", JSON.stringify(await toasts()));

// How long until the toaster is empty? This is what noToasts() depends on.
const t0 = Date.now();
let cleared = null;
for (let i = 0; i < 60; i++) {
  const n = await s.ev(`document.querySelectorAll('[data-sonner-toast]').length`).catch(() => -1);
  if (n === 0) { cleared = Date.now() - t0; break; }
  await settle(250);
}
console.log(`success toast cleared after ${cleared}ms (noToasts budget is 9000ms)`);

// ── blocked copy (J4b equivalent) ──────────────────────────────────
await s.ev(`window.__qa.clipFail = true; window.__qa.clip = []; true`);
console.log("clicked:", JSON.stringify(await clickWhere(copySel, "Copy (blocked)")));
await settle(600);
console.log("toast after blocked copy:", JSON.stringify(await toasts()));
await settle(2000);
console.log("toast 2.6s later:      ", JSON.stringify(await toasts()));
console.log("clip writes during blocked copy:", await s.ev(`window.__qa.clip.length`));
console.log("errors:", JSON.stringify(s.consoleErrors.filter((e) => !/favicon|DevTools|React/i.test(e)).slice(0, 3)));
await s.close();
