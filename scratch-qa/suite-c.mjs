// Suite C — spec §4 (project navigation + settings live matrix) and §7
// resilience (malformed storage boots safely, quota failure = honest no-op).
// Disposable QA Chrome profile on :9333 — wiping arvo keys only destroys test state.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };

const s = await Session.create(`${BASE}/projects`);
await s.injectHelpers();

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el || el.getBoundingClientRect().width===0) return null;
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);

const at = async (predicate, what, waitMs = 6000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) return pt;
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};

const clickWhere = async (predicate, what, waitMs = 6000) => {
  const pt = await at(predicate, what, waitMs);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};

const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;

// Newest portal wins: a Radix menu leaving the DOM keeps a width>0 copy during its
// exit animation, and body-appended portals put that zombie FIRST in document order.
const menuItem = (exact) =>
  `[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')].filter(e => e.getBoundingClientRect().width>0 && e.textContent.trim().toUpperCase()===${JSON.stringify(exact.toUpperCase())}).pop()`;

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

const clickMenu = async (exact) => {
  await clickWhere(menuItem(exact), `menu "${exact}"`);
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
};

const menuItems = () => s.ev(`(()=>[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')]
  .filter(e=>e.getBoundingClientRect().width>0).map(e=>e.textContent.trim()))()`);

const reg = () => s.ev(`JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'null')`);
const findProj = async (name) => (await reg()).projects.find((p) => p.name === name);
const names = async () => (await reg()).projects.map((p) => p.name);
const toastText = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
const cleanErrs = () => s.appErrors();
const url = () => s.ev("location.pathname");

const navLink = (label) =>
  `[...document.querySelectorAll('nav[aria-label$="project navigation"] a')].find(a => a.getBoundingClientRect().width>0 && a.textContent.trim()===${JSON.stringify(label)})`;

const createProject = async (name) => {
  await s.goto(`${BASE}/projects`);
  await clickWhere(btn("New project"), "New project button");
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('#name');})()`, 6000);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] #name'),${JSON.stringify(name)})`);
  await clickWhere(btn("Create with Arvo"), "Create button");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 6000);
  await s.wait(`(${leafEl(name)}) !== null`, 6000);
};

/**
 * The configuration menu is the recorded flake: Radix keeps it open across steps,
 * so the next click on the trigger *closes* it and the assertion that follows
 * finds no items. Dismiss whatever is open first, then open and confirm the menu
 * itself appeared, retrying the whole sequence once. The assertions are unchanged
 * — only the setup is made deterministic, and a menu that genuinely cannot open
 * still fails after both attempts.
 */
const cfgTrigger = `document.querySelector('button[aria-label$="project configuration"]')`;
const cfgMenuShown = () => s.wait(`(()=>{const m=[...document.querySelectorAll('[role=menu]')]
  .find(x=>x.getBoundingClientRect().width>0); return !!m && m.innerText.includes('Project Settings');})()`, 5000).catch(() => false);
const dismissMenus = async () => {
  for (const type of ["keyDown", "keyUp"]) await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await s.wait(`(()=>![...document.querySelectorAll('[role=menu]')].some(x=>x.getBoundingClientRect().width>0))()`, 4000).catch(() => false);
};
const openConfigMenu = async () => {
  for (let attempt = 0; attempt < 2; attempt++) {
    await dismissMenus();
    await clickWhere(cfgTrigger, "config menu");
    if (await cfgMenuShown()) return true;
  }
  return false;
};

const openSettings = async () => {
  await openConfigMenu();
  await clickMenu("Project Settings");
  await s.wait(`(()=>!!document.querySelector('#ps-name'))()`, 8000);
};

try {
  // Deterministic start.
  await s.ev(`localStorage.removeItem('arvo:project-registry:v2'); localStorage.removeItem('arvo:project-registry:v2:cutover'); localStorage.removeItem('arvo:conversations'); true`);
  await s.reload();
  s.consoleErrors.length = 0;

  // ── C1: fixture project ──────────────────────────────────────────
  await createProject("QA Nav Alpha");
  const alpha = await findProj("QA Nav Alpha");
  ok("C1 fixture created", !!alpha, alpha?.id ?? "missing");

  // ── C2: open project, nav is exactly the 8 sections ──────────────
  await openCtxOn("QA Nav Alpha");
  await clickMenu("Open");
  await s.wait(`(()=>location.pathname===${JSON.stringify(`/projects/${alpha.id}`)})()`, 8000);
  // The router commits the URL before the lazy project route paints — diag-c2a-c9.mjs
  // measured the projects list still mounted ~210ms after pathname matched.
  await s.wait(`(()=>document.querySelectorAll('nav[aria-label$="project navigation"] a').length>0)()`, 8000).catch(() => false);
  const navLabels = await s.ev(`[...document.querySelectorAll('nav[aria-label$="project navigation"] a')].map(a=>a.textContent.trim())`);
  ok("C2a exactly 8 nav sections",
    JSON.stringify(navLabels) === JSON.stringify(["Overview", "Forge", "Workspace", "Tasks", "Knowledge", "Memory", "Agents", "Activity"]),
    navLabels.join("|"));

  // ── C3: every section reachable, renders, stays console-clean ────
  const sections = [["Workspace", "workspace"], ["Forge", "forge"], ["Tasks", "tasks"], ["Knowledge", "knowledge"],
    ["Memory", "memory"], ["Agents", "agents"], ["Activity", "activity"], ["Overview", null]];
  for (const [label, path] of sections) {
    const before = cleanErrs().length;
    await clickWhere(navLink(label), `nav ${label}`);
    const want = `/projects/${alpha.id}${path ? `/${path}` : ""}`;
    const got = await s.wait(`(()=>location.pathname===${JSON.stringify(want)})()`, 8000).catch(() => false);
    const txtLen = await s.ev(`document.body.innerText.length`);
    ok(`C3 ${label} reachable`, got && txtLen > 120 && cleanErrs().length === before, `path=${await url()} len=${txtLen}`);
  }

  // ── C4: config menu surface + Settings route ─────────────────────
  ok("C4z config menu opens", await openConfigMenu());
  const cfg = await menuItems();
  ok("C4a config menu items",
    ["Project Settings", "Integrations", "Deployments", "Archive", "Danger zone — Delete"].every((l) => cfg.includes(l)),
    cfg.join("|"));
  await clickMenu("Integrations");
  ok("C4b Integrations route", /\/integrations$/.test(await s.wait(`(()=>/integrations/.test(location.pathname)?location.pathname:'')()`, 6000).catch(() => "")));
  ok("C4z2 config menu reopens after a route change", await openConfigMenu());
  await clickMenu("Deployments");
  ok("C4c Deployments route", /\/deployments/.test(await s.wait(`(()=>/deployments/.test(location.pathname)?location.pathname:'')()`, 6000).catch(() => "")));

  // ── C5: Settings persistence matrix ──────────────────────────────
  await openSettings();
  ok("C5a settings prefilled", (await s.ev(`document.querySelector('#ps-name').value`)) === "QA Nav Alpha");
  ok("C5b save+cancel disabled when clean", await s.ev(`(()=>{
    const f=[...document.querySelectorAll('button')].filter(b=>['Save changes','Cancel'].includes(b.textContent.trim()));
    return f.length===2 && f.every(b=>b.disabled);})()`));

  await s.ev(`window.__qa.setInput(document.querySelector('#ps-name'),'x')`);
  await clickWhere(btn("Save changes", true), "Save (invalid)");
  ok("C5c name validation error", await s.wait(`(()=>document.body.innerText.includes('Name must be at least 2 characters'))()`, 4000).catch(() => false));
  ok("C5d invalid save rejected in registry", !!(await findProj("QA Nav Alpha")));
  await s.ev(`window.__qa.setInput(document.querySelector('#ps-name'),'QA Nav Alpha Ed')`);
  ok("C5e save enabled when dirty", await s.wait(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Save changes');return b&&!b.disabled;})()`, 3000).catch(() => false));
  await clickWhere(btn("Save changes", true), "Save (rename)");
  ok("C5f rename persisted", await s.wait(`(()=>!!(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(p=>p.name==='QA Nav Alpha Ed'))()`, 5000).catch(() => false));
  ok("C5g toast on save", /Project updated/.test(await toastText()));

  const iconIdx = await s.ev(`Math.min(2, document.querySelectorAll('button[aria-label^="Icon "]').length - 1)`);
  const newIcon = await s.ev(`document.querySelectorAll('button[aria-label^="Icon "]')[${iconIdx}]?.getAttribute('aria-label').slice(5)`);
  await clickWhere(`document.querySelectorAll('button[aria-label^="Icon "]')[${iconIdx}]`, "icon picker");
  await clickWhere(btn("Save changes", true), "Save (icon)");
  await s.wait(`(()=>{const p=(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(x=>x.name==='QA Nav Alpha Ed');return p&&p.icon===${JSON.stringify(newIcon)};})()`, 5000).catch(() => false);
  ok("C5h icon persisted", (await findProj("QA Nav Alpha Ed"))?.icon === newIcon, newIcon ?? "?");

  const aiBefore = (await findProj("QA Nav Alpha Ed"))?.aiActive;
  await clickWhere(`document.querySelector('button[role="switch"]')`, "AI switch");
  await clickWhere(btn("Save changes", true), "Save (AI)");
  await s.wait(`(()=>{const p=(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(x=>x.name==='QA Nav Alpha Ed');return p&&p.aiActive===${JSON.stringify(!aiBefore)};})()`, 5000).catch(() => false);
  const aiAfter = (await findProj("QA Nav Alpha Ed"))?.aiActive;
  ok("C5i AI toggle persisted", aiAfter === !aiBefore, `${aiBefore}->${aiAfter}`);

  // Reload and reopen Settings — everything must still be there.
  await s.goto(`${BASE}/projects`);
  await s.wait(`(${leafEl("QA Nav Alpha Ed")}) !== null`, 8000);
  await openCtxOn("QA Nav Alpha Ed");
  await clickMenu("Open");
  await s.wait(`(()=>location.pathname==='/projects/${alpha.id}')()`, 8000);
  await openSettings();
  ok("C5j settings survives reload",
    (await s.ev(`document.querySelector('#ps-name').value`)) === "QA Nav Alpha Ed",
    await s.ev(`document.querySelector('#ps-name')?.value ?? 'gone'`));

  // ── C6: archive + delete from Settings danger zone ───────────────
  await clickWhere(btn("Archive", true), "Archive (settings)");
  await s.wait(`(()=>{const p=(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(x=>x.name==='QA Nav Alpha Ed');return p&&p.archived===true;})()`, 5000).catch(() => false);
  ok("C6a archive via settings", (await findProj("QA Nav Alpha Ed"))?.archived === true);
  await clickWhere(btn("Unarchive", true), "Unarchive (settings)");
  await s.wait(`(()=>{const p=(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(x=>x.name==='QA Nav Alpha Ed');return p&&p.archived===false;})()`, 5000).catch(() => false);
  ok("C6b unarchive via settings", (await findProj("QA Nav Alpha Ed"))?.archived === false);
  await clickWhere(btn("Delete project", true), "Delete (settings)");
  await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 5000);
  // Scope to the dialog — the Settings card itself has a (disabled) Cancel button.
  await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>b.textContent.trim()==='Cancel')`, "Cancel delete");
  await s.wait(`(()=>!document.querySelector('[role=alertdialog]'))()`, 5000);
  ok("C6c cancel keeps project", !!(await findProj("QA Nav Alpha Ed")));

  // ── C6b: delete real cleanup + cross-view consistency ────────────
  // (Must run before C8 — the corruption tests deliberately wipe the registry.)
  await s.goto(`${BASE}/projects`);
  await openCtxOn("QA Nav Alpha Ed");
  await clickMenu("Delete");
  await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 5000);
  await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/Delete project/.test(b.textContent))`, "confirm delete");
  await s.wait(`(()=>!(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).some(p=>p.name==='QA Nav Alpha Ed'))()`, 5000);
  const n6b = await names();
  ok("C6d alpha deleted, unrelated data kept", !n6b.includes("QA Nav Alpha Ed") && n6b.includes("Arvo Platform"), n6b.join(","));

  // ── C7: quota failure → honest no-op (registry writes) ───────────
  await createProject("QA Cap Bravo");
  const bravo = await findProj("QA Cap Bravo");
  await s.goto(`${BASE}/projects`);
  await s.wait(`(${leafEl("QA Cap Bravo")}) !== null`, 8000);
  await s.ev(`window.__qaOrigSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){
      if (k === 'arvo:project-registry:v2') throw new DOMException('quota exceeded', 'QuotaExceededError');
      return window.__qaOrigSetItem.call(this, k, v);
    }; true`);
  await openCtxOn("QA Cap Bravo");
  await clickMenu("Pin");
  ok("C7a quota failure surfaces toast", await s.wait(`(()=>/Couldn't save/.test([...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' ')))()`, 4000).catch(() => false));
  ok("C7b memory unchanged (write-first)", !(await findProj("QA Cap Bravo"))?.pinned);
  await s.reload();
  ok("C7c storage unchanged after reload", !(await findProj("QA Cap Bravo"))?.pinned);
  ok("C7d quota abort stays console-clean", cleanErrs().length === 0, cleanErrs()[0]?.slice(0, 200) ?? "");

  // ── C8: malformed storage boots safely ───────────────────────────
  // Task 001B contract: a corrupt authoritative registry is preserved and shows
  // recovery — it is never silently re-seeded (the old reseed assertion is
  // replaced by the stronger preservation guarantee, not weakened).
  await s.ev(`localStorage.setItem('arvo:project-registry:v2','{{{ definitely not json'); true`);
  await s.goto(`${BASE}/projects`);
  ok("C8a corrupt registry shows recovery, not a reseed", await s.wait(`(()=>/damaged|could not be read|Recovery/i.test(document.body.innerText))()`, 6000).catch(() => false));
  const brokenRaw = await s.ev(`localStorage.getItem('arvo:project-registry:v2')`);
  ok("C8b corrupt bytes preserved and never seeded over", brokenRaw === '{{{ definitely not json' && !brokenRaw.includes('"version":2'), brokenRaw);
  // Restore a clean registry so the separate conversation-resilience checks render.
  await s.ev(`localStorage.removeItem('arvo:project-registry:v2'); localStorage.removeItem('arvo:project-registry:v2:cutover'); true`);
  await s.goto(`${BASE}/projects`);
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'null');return !!r&&r.version===2;})()`, 10000);

  await s.ev(`localStorage.setItem('arvo:conversations','~~~not json~~~'); true`);
  await s.goto(`${BASE}/workspace`);
  const convAfter = await s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'null')`);
  ok("C8c broken conversations recovered", Array.isArray(convAfter) && convAfter.length >= 1, `${convAfter?.length} chats`);

  await s.ev(`localStorage.setItem('arvo:conversations', JSON.stringify([
    { "garbage": true },
    null,
    { id:"qa-persist-1", title:"QA Persist Chat", messages:[{ id:"m1", role:"user", content:"hello qa", createdAt:"2026-10-20T00:00:00.000Z" }], pinned:false, archived:false, updatedAt:"2026-10-20T00:00:00.000Z" }
  ])); true`);
  await s.goto(`${BASE}/workspace`);
  await s.wait(`(()=>{const el=document.querySelector('aside,div'); return document.body.innerText.includes('QA Persist Chat');})()`, 8000).catch(() => {});
  ok("C8d junk entries ignored, valid one shown", await s.ev(`(()=>document.body.innerText.includes('QA Persist Chat') && !document.body.innerText.includes('garbage'))()`));

  // ── C9: console hygiene ──────────────────────────────────────────
  ok("C9 zero console errors", cleanErrs().length === 0, cleanErrs().slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 400));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errors=", cleanErrs().slice(0, 3).map((x) => x.slice(0, 140)));
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-C: ${pass}/${results.length} pass`);
await s.close();
process.exit(pass === results.length ? 0 : 1);
