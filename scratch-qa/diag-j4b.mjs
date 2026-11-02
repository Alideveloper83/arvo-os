// Diagnostic for the suite-J J4b failure ("blocked clipboard never claims success"
// saw two toasts): is the stale success toast from the previous step an
// auto-dismiss that never ran because the CDP tab is hidden/throttled?
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const settle = (ms = 1500) => new Promise((r) => setTimeout(r, ms));

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el || el.getBoundingClientRect().width===0) return null;
  el.scrollIntoView({block:'center', behavior:'instant'});
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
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
};
const leafW = (text) => `(function(){
  const snap = document.evaluate('//*[contains(text(), ' + ${JSON.stringify(JSON.stringify(text))} + ')]', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu],[role=alertdialog]')) return el;
  }
  return null;})()`;

// Same deterministic start suite J uses: the artifact card lives in the
// default active chat, so the previous run's conversation state must go.
await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.goto(`${BASE}/workspace`);
await settle();

await s.ev(`(() => {
  window.__qa.clip = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: (t) => { window.__qa.clip.push(t); return Promise.resolve(); },
  }});
  return true;})()`);

await clickWhere(`(()=>{const el=${leafW("Student Budget Tracker — PRD v0.1")}; return el?.closest('button') ?? null;})()`, "artifact card");
await settle(800);
await s.ev(`window.__qa.clip = []; true`);
const panelCopy = `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && /^copy artifact$/i.test(b.title||''))`;
await clickWhere(panelCopy, "panel Copy");
const t0 = Date.now();
const first = await s.wait(`(()=>document.querySelectorAll('[data-sonner-toast]').length)()`, 6000).catch(() => 0);
console.log(`toast appeared after ${Date.now() - t0}ms, count=${first} text=${JSON.stringify(await s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent)`))}`);

for (let i = 1; i <= 12; i++) {
  await settle(1000);
  const st = await s.ev(`(() => ({
    secs: ${i},
    toasts: [...document.querySelectorAll('[data-sonner-toast]')].map(t => t.textContent.slice(0, 24)),
    closing: [...document.querySelectorAll('[data-sonner-toast]')].map(t => t.getAttribute('data-x') ?? t.getAttribute('data-state') ?? '-'),
    vis: document.visibilityState,
    focus: document.hasFocus(),
  }))()`);
  console.log(JSON.stringify(st));
}
console.log("consoleErrors =", JSON.stringify(s.consoleErrors.slice(0, 3)));
await s.close();
