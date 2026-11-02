// Diagnostic 2 for the suite-C C5j timeout: replay the exact prefix
// (wipe → create → rename → reload) and measure how long the renamed project
// takes to appear as a visible leaf inside <main> after a cold reload.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/projects`);
await s.injectHelpers();

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el || el.getBoundingClientRect().width===0) return null;
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);

const at = async (predicate, what, waitMs = 12000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) return pt;
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};

const clickWhere = async (predicate, what) => {
  const pt = await at(predicate, what);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};

const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;

const leafEl = (text) => `(function(){
  const snap = document.evaluate('//*[normalize-space(text())=' + ${JSON.stringify(JSON.stringify(text))} + ']', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu]')) return el;
  }
  return null;})()`;

const openCtxOn = async (text) => {
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem],[role=menu]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
  const pt = await at(leafEl(text), `leaf "${text}"`);
  await s.ev(`(function(){const el=document.elementFromPoint(${pt.x},${pt.y});
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:2,buttons:2,clientX:${pt.x},clientY:${pt.y},pointerType:'mouse'}));
    el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:${pt.x},clientY:${pt.y}}));
    return true;})()`);
  await s.wait(`(()=>{const els=[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')]
    .filter(e=>e.getBoundingClientRect().width>0);
    return els.length>=3 && /Rename/.test(els.map(e=>e.textContent).join(' '));})()`, 6000);
};

const menuItem = (exact) =>
  `[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')].filter(e => e.getBoundingClientRect().width>0 && e.textContent.trim().toUpperCase()===${JSON.stringify(exact.toUpperCase())}).pop()`;

const clickMenu = async (exact) => {
  await clickWhere(menuItem(exact), `menu "${exact}"`);
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
};

const openSettings = async () => {
  await clickWhere(`document.querySelector('button[aria-label$="project configuration"]')`, "config menu");
  await s.wait(`(()=>[...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
  await clickMenu("Project Settings");
  await s.wait(`(()=>!!document.querySelector('#ps-name'))()`, 12000);
};

// ── replay C1 + C5 rename ───────────────────────────────────────────
await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
await s.reload();

await s.goto(`${BASE}/projects`);
await clickWhere(btn("New project"), "New project button");
await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('#name');})()`, 12000);
await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] #name'),'QA Nav Alpha')`);
await clickWhere(btn("Create with Arvo"), "Create button");
await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 8000);
await s.wait(`(${leafEl("QA Nav Alpha")}) !== null`, 12000);
const reg0 = await s.ev(`JSON.parse(localStorage.getItem('arvo:project-registry')||'null')`);
const alpha = reg0.projects.find((p) => p.name === "QA Nav Alpha");
console.log("C1 fixture:", alpha?.id, "aiActive=", alpha?.aiActive);

await openCtxOn("QA Nav Alpha");
await clickMenu("Open");
await s.wait(`(()=>location.pathname===${JSON.stringify(`/projects/${alpha.id}`)})()`, 12000);
await s.wait(`(()=>document.querySelectorAll('nav[aria-label$="project navigation"] a').length>0)()`, 12000).catch(() => false);
await openSettings();
await s.ev(`window.__qa.setInput(document.querySelector('#ps-name'),'QA Nav Alpha Ed')`);
await clickWhere(btn("Save changes", true), "Save (rename)");
await s.wait(`(()=>!!(JSON.parse(localStorage.getItem('arvo:project-registry')||'{}').projects||[]).find(p=>p.name==='QA Nav Alpha Ed'))()`, 8000);
console.log("rename persisted in storage: true");

// ── the suite's failing step, with a 45s measurement budget ─────────
const t0 = Date.now();
await s.goto(`${BASE}/projects`);
const afterGoto = Date.now() - t0;
let hit = null;
for (let i = 0; i < 180 && hit === null; i++) {
  hit = await s.ev(`(${leafEl("QA Nav Alpha Ed")}) !== null`).catch(() => false);
  if (!hit) await new Promise((r) => setTimeout(r, 250));
}
console.log(`goto=${afterGoto}ms leafAfterGoto=${hit ? Date.now() - t0 - afterGoto : "never"}ms (suite budget after goto = 8000ms)`);
const dump = await s.ev(`(() => {
  const main = document.querySelector('main');
  return {
    names: main ? [...main.querySelectorAll('*')].filter(e => e.childElementCount===0 && /^[\\w ]+$/.test(e.textContent.trim())).map(e=>e.textContent.trim()).filter(t=>/QA Nav/.test(t)) : [],
    mainLen: main ? main.innerText.length : -1,
    bodyLen: document.body.innerText.length,
    tabs: [...document.querySelectorAll('[role=tab]')].map(t=>t.textContent.trim()+':'+t.getAttribute('aria-selected')),
    buttons: [...document.querySelectorAll('main button')].map(b=>b.textContent.trim()).filter(Boolean).slice(0,15),
  };})()`);
console.log("dump =", JSON.stringify(dump));
console.log("errors =", JSON.stringify(s.consoleErrors.filter((e) => !/favicon|DevTools|Download the React/i.test(e))));
await s.close();
