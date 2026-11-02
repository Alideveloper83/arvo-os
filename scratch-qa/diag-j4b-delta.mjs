// Does the hardened J4b assertion (delta of on-screen toasts) actually beat the
// old "concatenate everything visible" form? Worst case on purpose: no drain
// between the success copy and the blocked copy, so J4a's toast is still live.
//   Phase A — honest product, stale success toast present.
//             old predicate must FAIL (spurious) and new predicate must PASS.
//   Phase B — a fresh "Copied…" toast, which is exactly what a dishonest blocked
//             write looks like. New predicate must FAIL.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const settle = (ms = 1000) => new Promise((r) => setTimeout(r, ms));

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

// Exactly the two helpers now in suite J.
const toastSet = () => s.ev(`(()=>[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.trim()))()`);
const freshToasts = async (before, ms = 4000) => {
  const deadline = Date.now() + ms;
  for (;;) {
    const fresh = (await toastSet().catch(() => [])).filter((t) => !before.includes(t));
    if (fresh.length) return fresh;
    if (Date.now() > deadline) return [];
    await new Promise((r) => setTimeout(r, 120));
  }
};
// The two predicates, verbatim from the old and new assertion bodies.
const oldPass = (all) => !/Copied/i.test(all) && /couldn|failed|blocked|not available/i.test(all);
const newPass = (delta) => !!delta && !/Copied/i.test(delta) && /couldn|failed|blocked|not available/i.test(delta);

await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.goto(`${BASE}/workspace`);
await settle();
await s.ev(`(() => {
  window.__qa.clip = []; window.__qa.clipFail = false;
  const realWrite = navigator.clipboard ? navigator.clipboard.writeText.bind(navigator.clipboard) : null;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: (t) => {
      window.__qa.clip.push(t);
      if (window.__qa.clipFail) return Promise.reject(new Error('blocked'));
      return realWrite ? realWrite(t) : Promise.resolve();
    },
  }});
  return true;})()`);

// J4a equivalent — a real success toast that is still on screen afterwards.
await clickWhere(copySel, "Copy (allowed)");
await s.wait(`(()=>window.__qa.clip.length>0)()`, 5000).catch(() => false);
await settle(700);

// ── Phase A: blocked copy with NO drain ────────────────────────────
await s.ev(`window.__qa.clipFail = true; window.__qa.clip = []; true`);
const baseline = await toastSet();
await clickWhere(copySel, "Copy (blocked)");
const delta = (await freshToasts(baseline)).join(" | ");
const all = (await toastSet()).join(" | ");
console.log(`Phase A toasts at baseline: ${JSON.stringify(baseline)}`);
console.log(`Phase A OLD  all="${all}" => pass=${oldPass(all)}   (must be false: the failure is only a leftover)`);
console.log(`Phase A NEW delta="${delta}" => pass=${newPass(delta)}  (must be true: product stayed honest)`);

// ── Phase B: a fresh success toast = what dishonesty looks like ─────
await s.ev(`window.__qa.clipFail = false; window.__qa.clip = []; true`);
await settle(4200); // start from a clean toaster so the delta is unambiguous
const b2 = await toastSet();
await clickWhere(copySel, "Copy (allowed again)");
const d2 = (await freshToasts(b2)).join(" | ");
console.log(`Phase B NEW delta="${d2}" => pass=${newPass(d2)}    (must be false: a claimed success is rejected)`);
await s.close();
