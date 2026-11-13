// Suite B — spec §10 items 1-2: create → appears in switcher/grid/search;
// lifecycle rename → pin → duplicate → archive → restore → delete via real UI.
// Harness rule: never mutate SSR'd DOM attributes (causes React hydration-mismatch
// console noise) — locate by predicate and click via CDP coordinates.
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

// Toolbar status pill inside main ("Archived2") — sidebar also has "Archived" text.
const pill = (label) => `[...document.querySelectorAll('main button')].find(e => e.getBoundingClientRect().width>0 && new RegExp('^' + ${JSON.stringify(label)} + '\\\\d+$').test(e.textContent.trim()))`;

const menuItem = (exact) =>
  `[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim().toUpperCase()===${JSON.stringify(exact.toUpperCase())})`;

const leafEl = (text) => `(function(){
  const snap = document.evaluate('//*[normalize-space(text())=' + ${JSON.stringify(JSON.stringify(text))} + ']', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    // Scope to the main content grid: sidebar/topbar also render project names.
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

const dismissMenu = async () => {
  for (const type of ["keyDown", "keyUp"]) {
    await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  }
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 4000).catch(() => {});
};

const reg = () => s.ev(`JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'null')`);
const findProj = async (name) => (await reg()).projects.find((p) => p.name === name);
const names = async () => (await reg()).projects.map((p) => p.name);
const toastText = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
const cleanErrs = () => s.appErrors();

try {
  // Deterministic start: drop prior QA state, reseed from app seeds.
  await s.ev(`localStorage.removeItem('arvo:project-registry:v2'); localStorage.removeItem('arvo:project-registry:v2:cutover'); localStorage.removeItem('arvo:conversations'); true`);
  await s.reload();
  s.consoleErrors.length = 0;

  // ── B1: create through NewProjectDialog ────────────────────────────
  await clickWhere(btn("New project"), "New project button");
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('#name');})()`, 6000);
  ok("B1a dialog two-column + preview", await s.ev(`(()=>{const d=document.querySelector('[role=dialog]');
    return !!d && /Create a new project/.test(d.innerText) && !!d.querySelector('[aria-label="Project icon"]')
      && /est\\./.test(d.innerText);})()`));
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] #name'),'QA Alpha')`);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] #desc'),'QA lifecycle probe')`);
  ok("B1b live preview updates", await s.wait(`(()=>{const d=document.querySelector('[role=dialog]');
    return d && /QA Alpha/.test(d.innerText);})()`, 3000).catch(() => false));
  await clickWhere(btn("Create with Arvo"), "Create button");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 6000);
  const alpha = await findProj("QA Alpha");
  ok("B1c registry has QA Alpha", !!alpha, alpha ? alpha.id : "missing");
  ok("B1d grid card visible", await s.wait(`(()=>document.body.innerText.includes('QA Alpha'))()`, 5000).catch(() => false));
  ok("B1d2 toast confirm", /Created QA Alpha/.test(await toastText()));

  // ── B2: switcher surface ───────────────────────────────────────────
  const SW = `document.querySelector('button[aria-label="Switch project"]')`;
  await clickWhere(SW, "switcher trigger");
  await s.wait(`(()=>[...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0 && e.textContent.includes('QA Alpha')))()`, 5000);
  ok("B2a switcher lists QA Alpha", true);
  ok("B2b archived excluded from switcher", !(await menuItems()).some((t) => /Archived/i.test(t)));
  await dismissMenu();

  // ── B3: global search surface ─────────────────────────────────────
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search or jump to..."]'),'QA Alpha')`);
  await s.wait(`(()=>[...document.querySelectorAll('button')].some(b=>b.getBoundingClientRect().width>0 && b.textContent.includes('QA Alpha') && b.textContent.includes('Project')))()`, 5000);
  ok("B3 global search finds project", true);

  // ── B4: rename via context menu ───────────────────────────────────
  await openCtxOn("QA Alpha");
  const items4 = await menuItems();
  ok("B4a grouped menu sections", ["Open", "Open Forge", "Open Workspace", "Rename", "Change icon", "Pin", "Duplicate", "Archive", "Delete"].every((l) => items4.includes(l)), items4.join("|"));
  await clickMenu("Rename");
  await s.wait(`(()=>!!document.querySelector('[role=dialog] input'))()`, 5000);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input'),'QA Bravo')`);
  await clickWhere(btn("Save"), "Save (rename)");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 5000);
  ok("B4b renamed in registry", !!(await findProj("QA Bravo")) && !(await findProj("QA Alpha")));
  ok("B4c grid shows new name", await s.wait(`(()=>document.body.innerText.includes('QA Bravo'))()`, 4000).catch(() => false));

  // ── B5: pin + switcher ordering ──────────────────────────────────
  await openCtxOn("QA Bravo");
  await clickMenu("Pin");
  await s.wait(`(()=>/Pinned QA Bravo/.test([...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' ')))()`, 5000).catch(() => {});
  ok("B5a registry pinned", (await findProj("QA Bravo"))?.pinned === true);
  await clickWhere(SW, "switcher 2");
  await s.wait(`(()=>[...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
  const first = (await menuItems())[0] ?? "";
  ok("B5b pinned project leads switcher", first.includes("QA Bravo"), first);
  await dismissMenu();

  // ── B6: duplicate independence ───────────────────────────────────
  await openCtxOn("QA Bravo");
  await clickMenu("Duplicate");
  await s.wait(`(()=>!!(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(p=>p.name==='QA Bravo copy'))()`, 5000);
  const copy = await findProj("QA Bravo copy");
  ok("B6a copy created meta-only", !!copy && copy.tasks.length === 0, copy ? `copyTasks=${copy.tasks.length}` : "no copy");
  await openCtxOn("QA Bravo copy");
  await clickMenu("Rename");
  await s.wait(`(()=>!!document.querySelector('[role=dialog] input'))()`, 5000);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input'),'QA Delta')`);
  await clickWhere(btn("Save"), "Save (rename copy)");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 5000);
  const n = await names();
  ok("B6b rename copy leaves source", n.includes("QA Bravo") && n.includes("QA Delta"), n.join(","));

  // ── B7: archive → Archived filter → restore (on the independent copy) ──
  await openCtxOn("QA Delta");
  await clickMenu("Archive");
  await s.wait(`(()=>(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(p=>p.name==='QA Delta')?.archived===true)()`, 5000);
  ok("B7a registry archived", true);
  ok("B7b gone from All grid", await s.ev(`(${leafEl("QA Delta")}) === null`).catch(() => false));
  await clickWhere(pill("Archived"), "Archived filter");
  let b7c = false;
  try { await s.wait(`(${leafEl("QA Delta")}) !== null`, 5000); b7c = true; } catch {
    console.log("B7c DEBUG grid under Archived:", JSON.stringify(await s.ev(`[...document.querySelectorAll('h3')].filter(h=>h.getBoundingClientRect().width>0).map(h=>h.textContent.trim())`)), "pills:", JSON.stringify(await s.ev(`[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/^(All|Archived)\\d+$/.test(t))`)));
  }
  ok("B7c visible under Archived filter", b7c);
  await openCtxOn("QA Delta");
  await clickMenu("Unarchive");
  await s.wait(`(()=>(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).find(p=>p.name==='QA Delta')?.archived===false)()`, 5000);
  ok("B7d restored", true);
  ok("B7e console clean through lifecycle (pre-reload)", cleanErrs().length === 0, cleanErrs()[0]?.replace(/\s+/g, " ").slice(0, 200) ?? "");

  // ── B8: reload persistence ──────────────────────────────────────
  s.consoleErrors.length = 0;
  await s.reload();
  ok("B8a clean-reload hydration", cleanErrs().length === 0, cleanErrs()[0]?.slice(0, 260) ?? "");
  const n2 = await names();
  ok("B8b reload keeps Bravo/Delta once",
    ["QA Bravo", "QA Delta"].every((x) => n2.filter((y) => y === x).length === 1), n2.join(","));

  // ── B9: delete via context menu danger zone ─────────────────────
  await openCtxOn("QA Delta");
  const dangerHeader = await s.ev(`(()=>[...document.querySelectorAll('[role=menu]')].some(m => m.innerText.toUpperCase().includes('DANGER ZONE')))()`);
  ok("B9a danger zone section", dangerHeader);
  await clickMenu("Delete");
  await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 5000);
  const alertTxt = await s.ev(`document.querySelector('[role=alertdialog]').innerText`);
  ok("B9b confirm dialog + impact", /Delete QA Delta/.test(alertTxt) && /kept, not destroyed|Nothing else is stored/.test(alertTxt));
  await clickWhere(btn("Delete project"), "Delete project action");
  await s.wait(`(()=>!(JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'{}').projects||[]).some(p=>p.name==='QA Delta'))()`, 5000);
  ok("B9c removed from registry", true);
  await s.reload();
  const n3 = await names();
  ok("B9d stays deleted after reload", !n3.includes("QA Delta") && n3.includes("QA Bravo"), n3.join(","));
  await clickWhere(SW, "switcher 3");
  await s.wait(`(()=>[...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
  ok("B9e switcher hides deleted", !(await menuItems()).some((t) => t.includes("QA Delta")));

  // ── B11: knowledge written through the UI is durable ─────────────
  // #111's acceptance is write-then-read, not structural presence: an item added
  // through the dialog has to land in the registry document AND still render on
  // the section after a reload. Anything less proves only that the form opened.
  const DOC = "QAB persisted doc";
  const bravo = await findProj("QA Bravo");
  await s.goto(`${BASE}/projects/${bravo.id}/knowledge`);
  await s.wait(`(()=>[...document.querySelectorAll('button')].some(b=>b.getBoundingClientRect().width>0 && /^Add (first )?knowledge$/i.test(b.textContent.trim())))()`, 8000);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && /^Add (first )?knowledge$/i.test(b.textContent.trim()))`, "Add knowledge");
  // Create mode intentionally opens on the kind picker (KnowledgeDialog step === "pick"),
  // so the form fields only exist after a kind tile is chosen.
  const pickerShown = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && /What are you adding\?/.test(d.innerText) && !d.querySelector('#knowledge-title');})()`, 6000).catch(() => false);
  ok("B11a create mode opens the kind picker before any field", pickerShown);
  await clickWhere(`[...document.querySelectorAll('[role=dialog] button')].find(b=>/^Note/.test(b.textContent.trim()))`, "Note kind tile");
  await s.wait(`(()=>!!document.querySelector('#knowledge-title'))()`, 6000);
  await s.ev(`window.__qa.setInput(document.querySelector('#knowledge-title'), ${JSON.stringify(DOC)})`);
  await clickWhere(`[...document.querySelectorAll('[role=dialog] button')].find(b=>b.textContent.trim()==='Add')`, "dialog Add");
  const cardShown = await s.wait(`(()=>document.querySelector('main').innerText.includes(${JSON.stringify(DOC)}))()`, 8000).catch(() => false);
  ok("B11b knowledge added through the dialog renders on the section", cardShown);
  const docInRegistry = (await findProj("QA Bravo"))?.documents?.some((d) => d.title === DOC) === true;
  ok("B11c the write reached the canonical registry document", docInRegistry);
  await s.reload();
  const afterReload = await s.wait(`(()=>document.querySelector('main').innerText.includes(${JSON.stringify(DOC)}))()`, 10000).catch(() => false);
  ok("B11d it still renders after a reload", afterReload);
  ok("B11e it is still in the registry after a reload",
    (await findProj("QA Bravo"))?.documents?.some((d) => d.title === DOC) === true);

  // ── B12: a task created through the dialog is durable ────────────
  const TASK = "QAB persisted task";
  await s.goto(`${BASE}/projects/${bravo.id}/tasks`);
  await s.wait(`(()=>[...document.querySelectorAll('button')].some(b=>b.getBoundingClientRect().width>0 && /^New Task$/i.test(b.textContent.trim())))()`, 8000);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && /^New Task$/i.test(b.textContent.trim()))`, "New Task");
  await s.wait(`(()=>!!document.querySelector('#task-title'))()`, 6000);
  await s.ev(`window.__qa.setInput(document.querySelector('#task-title'), ${JSON.stringify(TASK)})`);
  await clickWhere(`[...document.querySelectorAll('[role=dialog] button')].find(b=>b.textContent.trim()==='Create Task')`, "Create Task");
  const taskShown = await s.wait(`(()=>document.querySelector('main').innerText.includes(${JSON.stringify(TASK)}))()`, 8000).catch(() => false);
  ok("B12a task created through the dialog renders on the board", taskShown);
  ok("B12b the write reached the canonical registry document",
    (await findProj("QA Bravo"))?.tasks?.some((t) => t.title === TASK) === true);
  await s.reload();
  ok("B12c it still renders after a reload",
    await s.wait(`(()=>document.querySelector('main').innerText.includes(${JSON.stringify(TASK)}))()`, 10000).catch(() => false));
  ok("B12d it is still in the registry after a reload",
    (await findProj("QA Bravo"))?.tasks?.some((t) => t.title === TASK) === true);

  // ── B13: a memory written through the UI is durable ──────────────
  const MEM = "QAB persisted memory";
  await s.goto(`${BASE}/projects/${bravo.id}/memory`);
  await s.wait(`(()=>[...document.querySelectorAll('button')].some(b=>b.getBoundingClientRect().width>0 && /^Add (first )?memory$/i.test(b.textContent.trim())))()`, 8000);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && /^Add (first )?memory$/i.test(b.textContent.trim()))`, "Add memory");
  const memPicker = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && /What should ArVO remember\?/.test(d.innerText) && !d.querySelector('#memory-title');})()`, 6000).catch(() => false);
  ok("B13a create mode opens the type picker before any field", memPicker);
  await clickWhere(`[...document.querySelectorAll('[role=dialog] button')].find(b=>/^Fact/.test(b.textContent.trim()))`, "Fact type tile");
  await s.wait(`(()=>!!document.querySelector('#memory-title'))()`, 6000);
  await s.ev(`window.__qa.setInput(document.querySelector('#memory-title'), ${JSON.stringify(MEM)})`);
  await s.ev(`window.__qa.setInput(document.querySelector('#memory-content'), 'Written by suite B to prove write-then-read.')`);
  await clickWhere(`[...document.querySelectorAll('[role=dialog] button')].find(b=>b.textContent.trim()==='Add')`, "dialog Add (memory)");
  const memShown = await s.wait(`(()=>document.querySelector('main').innerText.includes(${JSON.stringify(MEM)}))()`, 8000).catch(() => false);
  ok("B13b memory added through the dialog renders on the section", memShown);
  ok("B13c the write reached the canonical registry document",
    (await findProj("QA Bravo"))?.memories?.some((m) => m.title === MEM) === true);
  await s.reload();
  ok("B13d it still renders after a reload",
    await s.wait(`(()=>document.querySelector('main').innerText.includes(${JSON.stringify(MEM)}))()`, 10000).catch(() => false));
  ok("B13e it is still in the registry after a reload",
    (await findProj("QA Bravo"))?.memories?.some((m) => m.title === MEM) === true);

  // ── B14: each section's own search field really filters ──────────
  // #111 also asks for search/filter: a search box that only decorative would
  // let a green "CRUD persists" run hide a dead affordance.
  const filterCheck = async (route, label, needle) => {
    await s.goto(`${BASE}/projects/${bravo.id}/${route}`);
    const inputSel = `input[aria-label="${label}"]`;
    if (!(await s.wait(`(()=>{const i=document.querySelector(${JSON.stringify(inputSel)});return !!i&&i.getBoundingClientRect().width>0})()`, 8000).catch(() => false))) return false;
    await s.ev(`window.__qa.setInput(document.querySelector(${JSON.stringify(inputSel)}),'zzqq-no-such-item')`);
    const hid = await s.wait(`(()=>!document.querySelector('main').innerText.includes(${JSON.stringify(needle)}))()`, 6000).catch(() => false);
    await s.ev(`window.__qa.setInput(document.querySelector(${JSON.stringify(inputSel)}),'')`);
    const back = await s.wait(`(()=>document.querySelector('main').innerText.includes(${JSON.stringify(needle)}))()`, 6000).catch(() => false);
    return hid && back;
  };
  ok("B14a the tasks search filters the board and restores it", await filterCheck("tasks", "Search tasks", TASK));
  // Knowledge keeps its concept graph and Pinned rail visible while searching (the query
  // dims non-matches there), so the contract to verify is the filtered results list:
  // a non-matching query must empty it, a matching one must count the hit, clearing restores browse mode.
  {
    await s.goto(`${BASE}/projects/${bravo.id}/knowledge`);
    const kSel = `input[aria-label="Search knowledge"]`;
    const noMatch = await s.wait(`(()=>{const i=document.querySelector(${JSON.stringify(kSel)});
      if(!i||i.getBoundingClientRect().width===0) return false;
      window.__qa.setInput(i,'zzqq-no-such-item');
      return true})()`, 8000).catch(() => false);
    const emptyState = noMatch && await s.wait(`(()=>document.querySelector('main').innerText.includes('No knowledge matches'))()`, 6000).catch(() => false);
    await s.ev(`window.__qa.setInput(document.querySelector(${JSON.stringify(kSel)}), ${JSON.stringify(DOC)})`);
    const oneHit = await s.wait(`(()=>{const t=document.querySelector('main').innerText;
      return /1 knowledge item matching/.test(t) && !/No knowledge matches/.test(t)})()`, 6000).catch(() => false);
    await s.ev(`window.__qa.setInput(document.querySelector(${JSON.stringify(kSel)}),'')`);
    const browse = await s.wait(`(()=>{const t=document.querySelector('main').innerText;
      return !/matching/.test(t) && !/No knowledge matches/.test(t)})()`, 6000).catch(() => false);
    ok("B14b the knowledge search drives the filtered results list and restores browse mode",
      emptyState && oneHit && browse, `empty=${emptyState} oneHit=${oneHit} browse=${browse}`);
  }
  ok("B14c the memory search filters the section and restores it", await filterCheck("memory", "Search memories", MEM));

  // ── B10: console hygiene ────────────────────────────────────────
  ok("B10 zero console errors", cleanErrs().length === 0, cleanErrs().slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 500));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errors=", cleanErrs().slice(0, 3).map((x) => x.slice(0, 140)));
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-B: ${pass}/${results.length} pass`);
await s.close();
process.exit(pass === results.length ? 0 : 1);
