// Decisive J4b probe. Step 1: on a page that has NEVER had a successful copy,
// click Copy with the clipboard blocked. If a success toast appears, the app
// emits two toasts for one action (real defect). Step 2: do a real success copy
// and time its full lifecycle precisely, so J4b's stale-toast theory can be
// confirmed or ruled out with numbers.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

const rectOf = (p) => s.ev(`(()=>{const el=(${p});
  if(!el || el.getBoundingClientRect().width===0) return null;
  el.scrollIntoView({block:'center', behavior:'instant'});
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
const clickWhere = async (p, what) => {
  const dl = Date.now() + 8000;
  for (;;) {
    const pt = await rectOf(p).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"]) {
        await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      }
      return;
    }
    if (Date.now() > dl) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};
const copySel = `[...document.querySelectorAll('button[title="Copy"]')].find(b=>b.getBoundingClientRect().width>0)`;
const toasts = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.slice(0,26))`);

await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.goto(`${BASE}/workspace`);
await settle();
await s.ev(`(() => {
  window.__qa.clip = []; window.__qa.clipFail = true;   // blocked from the very first click
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: (t) => { window.__qa.clip.push(t); return Promise.reject(new Error('blocked')); },
  }});
  return true;})()`);

await clickWhere(copySel, "Copy (blocked, first ever)");
await settle(900);
console.log("STEP1 blocked-only toasts:", JSON.stringify(await toasts()), "clipPushes=", await s.ev(`window.__qa.clip.length`));
const t1 = Date.now();
for (let i = 0; i < 40; i++) {
  if ((await s.ev(`document.querySelectorAll('[data-sonner-toast]').length`)) === 0) break;
  await settle(250);
}
console.log(`STEP1 those toasts cleared after ${Date.now() - t1}ms`);

// ── step 2: real success copy, timed ───────────────────────────────
await s.ev(`window.__qa.clipFail = false; true`);
const t2 = Date.now();
await clickWhere(copySel, "Copy (allowed)");
let appeared = null;
for (let i = 0; i < 40; i++) {
  if ((await toasts()).length > 0) { appeared = Date.now() - t2; break; }
  await settle(100);
}
console.log(`STEP2 success toast appeared after ${appeared}ms:`, JSON.stringify(await toasts()));
const t3 = Date.now();
let cleared = null;
for (let i = 0; i < 100; i++) {
  if ((await s.ev(`document.querySelectorAll('[data-sonner-toast]').length`)) === 0) { cleared = Date.now() - t3; break; }
  await settle(100);
}
console.log(`STEP2 success toast gone after ${cleared}ms from appearance`);
console.log("errors:", JSON.stringify(s.consoleErrors.filter((e) => !/favicon|DevTools|React/i.test(e)).slice(0, 3)));
await s.close();
