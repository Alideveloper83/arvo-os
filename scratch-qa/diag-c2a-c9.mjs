// Diagnostic (not a suite): localizes suite C's two open failures.
//  1. C2a — samples nav presence per animation frame after the pathname gate, so the
//     "URL is right but zero anchors" window is measured rather than inferred.
//  2. C9  — replays the exact C8 storage-corruption + goto pattern while recording every
//     Network.loadingFailed with its URL, resource type and initiator, which is what
//     identifies whether ERR_CONNECTION_CLOSED belongs to the app or to dev-server assets.
// Assertion-free by design: it prints observations, it does not pass/fail the product.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/projects`);
await s.injectHelpers();

// --- network forensics -------------------------------------------------------------
const reqs = new Map();
const failures = [];
s.on((e) => e.method === "Network.requestWillBeSent", (e) => {
  reqs.set(e.params.requestId, {
    url: e.params.request.url,
    type: e.params.resourceType,
    initator: e.params.initiator?.type,
  });
});
s.on((e) => e.method === "Network.loadingFailed", (e) => {
  const meta = reqs.get(e.params.requestId) ?? { url: "?" };
  failures.push({ ...meta, error: e.params.errorText, canceled: e.params.canceled });
});

const NAV_COUNT = `document.querySelectorAll('nav[aria-label$="project navigation"] a').length`;
const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el || el.getBoundingClientRect().width===0) return null;
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
const at = async (predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) return pt;
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};
const clickWhere = async (predicate, what, waitMs = 8000) => {
  const pt = await at(predicate, what, waitMs);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};
const btn = (text) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim().includes(${JSON.stringify(text)}))`;
const menuItem = (exact) =>
  `[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim().toUpperCase()===${JSON.stringify(exact.toUpperCase())})`;
const leafEl = (text) => `(function(){
  const snap = document.evaluate('//*[normalize-space(text())=' + ${JSON.stringify(JSON.stringify(text))} + ']', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu]')) return el;
  }
  return null;})()`;
const clickMenu = async (exact) => {
  await clickWhere(menuItem(exact), `menu "${exact}"`);
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
};

const log = (label, obj) => console.log(`\n### ${label}\n` + JSON.stringify(obj, null, 1));

// =============================================================================
// PHASE 1 — C2a: is there a real window where pathname is right and nav is zero?
// =============================================================================
await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.goto(`${BASE}/projects`);

await clickWhere(btn("New project"), "New project button");
await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('#name');})()`, 6000);
await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] #name'),'QA Diag Echo')`);
await clickWhere(btn("Create with Arvo"), "Create button");
await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 6000);
await s.wait(`(${leafEl("QA Diag Echo")}) !== null`, 6000);

const diag = await s.ev(`(JSON.parse(localStorage.getItem('arvo:project-registry')||'null')||{}).projects
  ?.find(p=>p.name==='QA Diag Echo')?.id`);
console.log("fixture id =", diag);

// Sampler installed BEFORE the navigation click: rAF-resolution, monotonic clock.
await s.ev(`window.__navLog = []; window.__t0 = performance.now();
  window.__navTimer = setInterval(() => {
    window.__navLog.push({
      t: Math.round(performance.now() - window.__t0),
      path: location.pathname,
      nav: document.querySelectorAll('nav[aria-label$="project navigation"]').length,
      anchors: ${NAV_COUNT},
      notFound: /Project not found/i.test(document.body.innerText),
      stillList: /New project/.test(document.body.innerText),
      len: document.body.innerText.length,
    });
  }, 25); true`);

await s.ev(`(function(){const el=(${leafEl("QA Diag Echo")});
  const r = el.getBoundingClientRect();
  const x = Math.round(r.x + r.width / 2), y = Math.round(r.y + r.height / 2);
  el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:2,buttons:2,clientX:x,clientY:y,pointerType:'mouse'}));
  el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:x,clientY:y}));
  return true;})()`);
await s.wait(`(()=>{const els=[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')]
  .filter(e=>e.getBoundingClientRect().width>0);
  return els.length>=3 && /Rename/.test(els.map(e=>e.textContent).join(' '));})()`, 6000);
const tClick = await s.ev(`Math.round(performance.now() - window.__t0)`);
await clickMenu("Open");

// Exactly suite C's gate, then exactly suite C's read.
const gateTrue = await s.wait(`(()=>location.pathname===${JSON.stringify(`/projects/${diag}`)})()`, 8000).catch(() => false);
const tGate = await s.ev(`Math.round(performance.now() - window.__t0)`);
const anchorsAtGate = await s.ev(NAV_COUNT);
const detailAtGate = await s.ev(`(()=>({
  path: location.pathname,
  navEls: document.querySelectorAll('nav[aria-label$="project navigation"]').length,
  anchors: ${NAV_COUNT},
  anyNav: [...document.querySelectorAll('nav')].map(n=>n.getAttribute('aria-label')),
  head: document.body.innerText.slice(0,160)
}))()`);
await s.ev(`clearInterval(window.__navTimer); true`);
const samples = await s.ev(`window.__navLog`);

log("C2a gate", { gateTrue, tClick, tGate, anchorsAtGate });
log("C2a DOM at gate instant", detailAtGate);
log("C2a timeline (deduped by anchors value)", samples.filter((v, i, a) => i === 0 || v.anchors !== a[i - 1].anchors || v.path !== a[i - 1].path).slice(0, 14));

// =============================================================================
// PHASE 2 — C9: replay C8's corruption+goto pattern with network forensics
// =============================================================================
s.consoleErrors.length = 0;
failures.length = 0;

await s.ev(`localStorage.setItem('arvo:project-registry','{{{ definitely not json'); true`);
await s.goto(`${BASE}/projects`);
const afterBroken = await s.ev(`(JSON.parse(localStorage.getItem('arvo:project-registry')||'null')||{}).projects?.length`);
const errsAfterA = s.consoleErrors.slice();
const failAfterA = failures.slice();

await s.ev(`localStorage.setItem('arvo:conversations','~~~not json~~~'); true`);
await s.goto(`${BASE}/workspace`);
const errsAfterB = s.consoleErrors.slice();
const failAfterB = failures.slice();

await s.ev(`localStorage.setItem('arvo:conversations', JSON.stringify([
  { garbage: true },
  null,
  { id:"qa-persist-1", title:"QA Persist Chat", messages:[{ id:"m1", role:"user", content:"hello qa", createdAt:"2026-10-20T00:00:00.000Z" }], pinned:false, archived:false, updatedAt:"2026-10-20T00:00:00.000Z" }
])); true`);
await s.goto(`${BASE}/workspace`);
await s.wait(`(()=>document.body.innerText.includes('QA Persist Chat'))()`, 8000).catch(() => {});

log("C8 replay", { afterBrokenProjects: afterBroken });
log("console errors after goto /projects", errsAfterA);
log("loadingFailed after goto /projects", failAfterA);
log("console errors after goto /workspace", errsAfterB);
log("loadingFailed after goto /workspace", failAfterB);
log("final", {
  consoleErrors: s.consoleErrors.filter((e) => !/favicon|DevTools|Download the React/i.test(e)),
  loadingFailed: failures,
});

// =============================================================================
// PHASE 3 — §9: render both branches of the chat-delete confirmation copy
// =============================================================================
const seed = (n) => JSON.stringify([
  { id: "qa-copy-0", title: "QA Copy Zero", messages: [], pinned: false, archived: false, updatedAt: "2026-10-20T00:00:00.000Z" },
  { id: "qa-copy-1", title: "QA Copy One", messages: [{ id: "m1", role: "user", content: "one", createdAt: "2026-10-20T00:00:00.000Z" }], pinned: false, archived: false, updatedAt: "2026-10-20T00:00:01.000Z" },
  { id: "qa-copy-3", title: "QA Copy Three", messages: Array.from({ length: 3 }, (_, i) => ({ id: `m${i}`, role: "user", content: `m${i}`, createdAt: `2026-10-20T00:00:0${i}.000Z` })), pinned: false, archived: false, updatedAt: "2026-10-20T00:00:02.000Z" },
]);
await s.ev(`localStorage.setItem('arvo:conversations', ${JSON.stringify(seed(3))}); true`);
await s.goto(`${BASE}/workspace`);
await s.wait(`(()=>document.body.innerText.includes('QA Copy Three'))()`, 9000).catch(() => {});

const alertText = () => s.ev(`document.querySelector('[role=alertdialog]')?.innerText ?? ''`);
const copyReadings = [];
for (const title of ["QA Copy Zero", "QA Copy One", "QA Copy Three"]) {
  await s.ev(`(function(){const el=(${leafEl(title)});
    const r = el.getBoundingClientRect();
    const x = Math.round(r.x + r.width / 2), y = Math.round(r.y + r.height / 2);
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:2,buttons:2,clientX:x,clientY:y,pointerType:'mouse'}));
    el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:x,clientY:y}));
    return true;})()`);
  await s.wait(`(()=>{const els=[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')]
    .filter(e=>e.getBoundingClientRect().width>0);
    return els.map(e=>e.textContent).join(' ');})().includes('Delete')`, 8000).catch(() => false);
  await clickMenu("Delete");
  const opened = await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 6000).catch(() => false);
  const text = (await alertText()).replace(/\s+/g, " ").trim();
  copyReadings.push({ title, opened, text });
  await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/cancel/i.test(b.textContent))`, "cancel");
  await s.wait(`(()=>!document.querySelector('[role=alertdialog]'))()`, 6000).catch(() => {});
}
log("§9 delete-copy rendered text", copyReadings);

// Leave storage in the same wiped state suite C expects on its next run.
await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.close();
process.exit(0);
