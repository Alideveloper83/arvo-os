// Decisive J4b probe: log every toast *creation* (MutationObserver) with the
// phase it belongs to, so J4b's two visible toasts can be attributed either to
// the blocked click (product defect) or to J4a's success toast still living
// (harness sequencing).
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
      for (const t of ["mousePressed", "mouseReleased"]) {
        await s.send("Input.dispatchMouseEvent", { type: t, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      }
      return;
    }
    if (Date.now() > dl) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};
const copySel = `[...document.querySelectorAll('button[title="Copy"]')].find(b=>b.getBoundingClientRect().width>0)`;

await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.goto(`${BASE}/workspace`);
await settle();
await s.ev(`(() => {
  window.__qa.clip = []; window.__qa.clipFail = false; window.__qa.toastLog = []; window.__qa.phase = 'boot';
  const realWrite = navigator.clipboard ? navigator.clipboard.writeText.bind(navigator.clipboard) : null;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: (t) => {
      window.__qa.clip.push(t);
      if (window.__qa.clipFail) return Promise.reject(new Error('blocked'));
      return realWrite ? realWrite(t) : Promise.resolve();
    },
  }});
  const obs = new MutationObserver((muts) => {
    for (const m of muts) for (const n of m.addedNodes) {
      if (n.nodeType === 1 && n.matches && n.matches('[data-sonner-toast]'))
        window.__qa.toastLog.push({ phase: window.__qa.phase, text: n.textContent.slice(0, 34), at: Math.round(performance.now()) });
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });
  return true;})()`);

// ── J4a equivalent: allowed copy ───────────────────────────────────
await s.ev(`window.__qa.phase = 'J4a'; true`);
await clickWhere(copySel, "Copy (allowed)");
await s.wait(`(()=>window.__qa.clip.length>0)()`, 5000).catch(() => false);
await settle(700);
console.log("after J4a:", JSON.stringify(await s.ev(`(()=>({log: window.__qa.toastLog, live: [...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.slice(0,26)), realClipWorks: !!navigator.clipboard}))()`)));

// ── J4b setup exactly as the suite does it ─────────────────────────
await s.ev(`window.__qa.clipFail = true; window.__qa.clip = []; window.__qa.phase = 'J4b'; true`);
const t0 = Date.now();
const emptied = await s.wait(`(()=>document.querySelectorAll('[data-sonner-toast]').length===0)()`, 9000)
  .then(() => true).catch(() => false);
console.log(`noToasts() => ${emptied} after ${Date.now() - t0}ms`);
const before = await s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.slice(0,26))`);
console.log("toasts on screen before the blocked click:", JSON.stringify(before));
await clickWhere(copySel, "Copy (blocked)");
await settle(800);
console.log("toasts after blocked click:", JSON.stringify(await s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.slice(0,26))`)));
console.log("creation log:", JSON.stringify(await s.ev(`window.__qa.toastLog`), null, 1));
await s.close();
