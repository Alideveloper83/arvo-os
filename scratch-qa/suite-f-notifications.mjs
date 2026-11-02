// Suite F — TASK 004.9C notification consolidation, written FIRST (TDD RED).
// Asserts the desired single-store contract across bell, drawer, /notifications,
// /inbox independence, persistence, quota/malformed storage, and mobile.
// Harness recipes proven in suites B–E: settle after goto, CDP coordinate clicks,
// main/dialog-scoped predicates, no SSR-DOM mutation, no backslash escapes in
// page-side template literals.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const KEY = "'arvo:notifications'";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };

const s = await Session.create(`${BASE}/dashboard`);
await s.injectHelpers();
const settle = (ms = 2200) => new Promise((r) => setTimeout(r, ms));

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el) return null;
  el.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
  const r=el.getBoundingClientRect();
  if(r.width===0) return null;
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
const clickWhere = async (predicate, what, waitMs = 6000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"]) {
        await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      }
      return pt;
    }
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};
const inDialog = (pred) => `[...document.querySelectorAll('[role=dialog]')].flatMap(d=>[${pred}])`;
const bell = `document.querySelector('button[aria-label="Notifications"]')`;
const bellText = () => s.ev(`(${bell}||{innerText:''}).innerText.trim()`);
const clearToasts = async () => {
  const gone = await s
    .wait(`(()=>![...document.querySelectorAll('[data-sonner-toast]')].some(t=>t.getBoundingClientRect().width>0))()`, 6000)
    .catch(() => null);
  if (!gone) await s.ev(`document.querySelectorAll('[data-sonner-toast]').forEach(t=>t.remove()); true`);
  await settle(300);
};
const openDrawer = async () => {
  await clearToasts(); // desktop toasts render over the bell zone; wait them out first
  for (let attempt = 0; attempt < 3; attempt++) {
    await clickWhere(bell, "bell button");
    const up = await s
      .wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&/Notifications/.test(x.innerText));return !!d;})()`, 4000)
      .then(() => true).catch(() => false);
    if (up) { await settle(400); return; }
    await settle(900); // stale-Overlay quirk: retry the click
  }
  throw new Error("drawer never opened");
};
const closeDrawer = async () => {
  for (const type of ["keyDown", "keyUp"]) {
    await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  }
  await s.wait(`(()=>![...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0))()`, 5000);
  await settle(500); // let Radix removal animation finish before next open
};
const rowAction = (title, action) =>
  `[...document.querySelectorAll('[role=dialog] [class*=group]')]
     .filter(r=>(r.innerText||'').includes(${JSON.stringify(title)}))
     .flatMap(r=>[...r.querySelectorAll('button')])
     .find(b=>b.textContent.trim()===${JSON.stringify(action)})`;
const store = () => s.ev(`(function(){try{return JSON.parse(localStorage.getItem(${KEY})||'null')}catch(e){return 'BAD'}}())`);
const storeJson = async () => JSON.stringify(await store());
const toastText = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
const cleanErrs = () => s.appErrors();
const resetNotifs = async () => {
  await s.ev(`localStorage.removeItem(${KEY}); true`);
  await s.reload();
  await settle();
  s.consoleErrors.length = 0;
};

try {
  // ── F1 seed adoption + accurate bell count ───────────────────────
  await resetNotifs();
  ok("F1a store adopted 7 seeds", Array.isArray(await store()) && (await store()).length === 7, await storeJson());
  await openDrawer();
  ok("F1b drawer lists seeded item", await s.ev(`[...document.querySelectorAll('[role=dialog]')].some(d=>d.innerText.includes('Sample: deploy alert'))`));
  ok("F1c bell badge shows unread count", (await bellText()).includes("3"), `bell="${await bellText()}"`);

  // ── F2 mark one read in drawer → badge + store update live ───────
  await clickWhere(rowAction("Sample: deploy alert", "Mark read"), "Mark read (n1)");
  ok("F2a badge decremented to 2", await s.wait(`(()=>(${bell}).innerText.includes('2'))()`, 4000).catch(() => false), `bell="${await bellText()}"`);
  ok("F2b store persisted read flag", (await store() || []).find((n) => n.id === "n1")?.read === true);

  // ── F3 cross-surface: /notifications reflects the same state ─────
  await closeDrawer();
  await s.goto(`${BASE}/notifications`); await settle();
  ok("F3a screen unread chip = 2", await s.wait(`(()=>[...document.querySelectorAll('main button')].some(b=>/Unread · 2/.test(b.textContent)))()`, 5000).catch(() => false));
  ok("F3b n1 row rendered as read", await s.ev(`(()=>{const row=[...document.querySelectorAll('main button')].find(b=>b.innerText.includes('Sample: deploy alert'));
    return !!row && !row.querySelector('span[class*=rounded-full]');})()`));

  // ── F4 persistence across refresh ────────────────────────────────
  s.consoleErrors.length = 0;
  await s.reload(); await settle();
  ok("F4a read state survives refresh", (await store() || []).find((n) => n.id === "n1")?.read === true);
  ok("F4b clean reload hydration", cleanErrs().length === 0, cleanErrs()[0]?.slice(0, 200) ?? "");

  // ── F5 mark all read (screen) → zero everywhere ──────────────────
  await clickWhere(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Mark all read')`, "Mark all read (screen)");
  ok("F5a store all read", await s.wait(`(()=>(JSON.parse(localStorage.getItem(${KEY})||'[]')).every(n=>n.read===true))()`, 5000).catch(() => false));
  ok("F5b bell badge cleared", await s.wait(`(()=>!/[1-9]/.test((${bell}).innerText))()`, 4000).catch(() => false), `bell="${await bellText()}"`);
  await openDrawer();
  ok("F5c drawer header count gone", await s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && !/Unread\\s*·\\s*[1-9]/.test(d.innerText) && ![...d.querySelectorAll('span')].some(x=>/^\\d+$/.test(x.textContent.trim())&&x.textContent.trim()!=='0'&&x.className.includes('rounded-full'));})()`));
  await closeDrawer();

  // ── F6 remove one → gone from drawer + screen, no resurrection ───
  await openDrawer();
  await clickWhere(rowAction("Sample: overdue task", "Remove"), "Remove (n2)");
  const goneFromStore = `(()=>{const v=JSON.parse(localStorage.getItem(${KEY})||'[]');return !v.some(n=>n.id==='n2');})()`;
  let removed = await s.wait(goneFromStore, 2500).catch(() => false);
  for (let retry = 0; !removed && retry < 2; retry++) {
    // Hover-revealed action affordance occasionally swallows a synthetic click; bounded re-click.
    await clickWhere(rowAction("Sample: overdue task", "Remove"), `Remove retry ${retry + 1}`, 2500).catch(() => {});
    removed = await s.wait(goneFromStore, 2500).catch(() => false);
  }
  ok("F6a removed from store", removed);
  await closeDrawer();
  await s.reload(); await settle();
  ok("F6b no resurrection after refresh", !(await store() || []).some((n) => n.id === "n2"), `len=${(await store() || []).length}`);
  await s.goto(`${BASE}/notifications`); await settle();
  ok("F6c absent from screen too", await s.ev(`(()=>!document.querySelector('main').innerText.includes('Sample: overdue task'))()`));

  // ── F7 open from screen marks read + navigates to kind source ────
  await clickWhere(`[...document.querySelectorAll('main button')].find(b=>b.innerText.includes('Sample: agent result'))`, "row n3");
  ok("F7a navigated to /workspace (ai kind)", await s.wait(`(()=>location.pathname.startsWith('/workspace'))()`, 5000).catch(() => false), await s.ev("location.pathname"));
  ok("F7b opened row marked read", (await store() || []).find((n) => n.id === "n3")?.read === true);

  // ── F8 filter by kind on the screen ──────────────────────────────
  await s.goto(`${BASE}/notifications`); await settle();
  await clickWhere(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Deploys')`, "Deploys chip");
  ok("F8a only deploy items", await s.ev(`(()=>{const m=document.querySelector('main').innerText;
    return m.includes('Sample: preview build') && !m.includes('Sample: research summary') && !m.includes('Sample: welcome notice');})()`));
  await clickWhere(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Unread · 0'||/^Unread/.test(b.textContent.trim()))`, "Unread chip");
  ok("F8b unread-only filter", await s.ev(`(()=>{const m=document.querySelector('main').innerText;
    return !m.includes('Sample: preview build');})()`));

  // ── F9 clear all → confirm → empty everywhere, stays empty ───────
  await clickWhere(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Clear all')`, "Clear all (screen)");
  let confirmed = false;
  try {
    await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 3000);
    await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/Clear/.test(b.textContent.trim()))`, "confirm Clear");
    confirmed = true;
  } catch { /* no confirmation dialog — record below */ }
  ok("F9a destructive bulk asks confirmation", confirmed);
  ok("F9b store emptied", await s.wait(`(()=>{const v=JSON.parse(localStorage.getItem(${KEY})||'null');return Array.isArray(v)&&v.length===0;})()`, 5000).catch(() => false));
  ok("F9c screen empty state", await s.ev(`(()=>document.querySelector('main').innerText.includes(\"all caught up\"))()`));
  await s.reload(); await settle();
  ok("F9d stays empty after refresh (no re-seed)", await s.wait(`(()=>{const v=JSON.parse(localStorage.getItem(${KEY})||'null');return Array.isArray(v)&&v.length===0;})()`, 4000).catch(() => false));
  await openDrawer();
  ok("F9e drawer empty state matches", await s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && /all caught up/i.test(d.innerText);})()`));
  await closeDrawer();

  // ── F10 Inbox independence: activity survives, bell untouched ────
  await resetNotifs();
  await s.goto(`${BASE}/inbox`); await settle();
  const feedBefore = await s.ev(`(()=>{const rows=[...document.querySelectorAll('main [class*=group]')].map(r=>(r.innerText||'').split('\\n')[0]).filter(Boolean);return rows.slice(0,5).join('|');})()`);
  await clickWhere(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Mark all read')`, "Inbox mark all read").catch(() => {});
  await settle(800);
  ok("F10a inbox read-all does not touch bell count", (await bellText()).includes("3"), `bell="${await bellText()}"`);
  await openDrawer();
  await clickWhere(rowAction("Sample: deploy alert", "Remove"), "Remove n1 (for F10b)");
  await closeDrawer();
  await s.goto(`${BASE}/inbox`); await settle();
  const feedAfter = await s.ev(`(()=>{const rows=[...document.querySelectorAll('main [class*=group]')].map(r=>(r.innerText||'').split('\\n')[0]).filter(Boolean);return rows.slice(0,5).join('|');})()`);
  ok("F10b notification removal leaves activity intact", feedBefore === feedAfter && feedBefore.length > 0, `before=${feedBefore.slice(0,60)}`);

  // ── F11 simulated quota failure → honest no-op (drawer-based, no navigation) ──
  await resetNotifs(); // F10 removed n1 — re-adopt the full seed set first
  await s.goto(`${BASE}/notifications`); await settle();
  const before = await storeJson();
  await openDrawer();
  await s.ev(`(()=>{const orig=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){ if(k==='arvo:notifications'){ throw new DOMException('quota exceeded','QuotaExceededError'); } return orig.apply(this,arguments); };
    return true;})()`);
  await clickWhere(rowAction("Sample: deploy alert", "Mark read"), "Mark read under quota failure");
  await s.wait(`(()=>[...document.querySelectorAll('[data-sonner-toast]')].some(t=>/Couldn.t save/.test(t.textContent)))()`, 5000).catch(() => {});
  ok("F11a failure toast shown", /Couldn.t save/.test(await toastText()), (await toastText()).slice(0, 120));
  ok("F11b memory not advanced (badge still 3)", (await bellText()).includes("3"), `bell="${await bellText()}"`);
  ok("F11c storage untouched during failure", (await storeJson()) === before);
  await closeDrawer().catch(() => {});
  await s.reload(); await settle();
  ok("F11d storage unchanged after reload", (await storeJson()) === before);

  // ── F12 malformed + junk storage handling ────────────────────────
  await s.ev(`localStorage.setItem(${KEY}, '{{{ definitely not json'); true`);
  await s.reload(); await settle();
  ok("F12a malformed re-seeds", Array.isArray(await store()) && (await store()).length === 7);
  ok("F12b no console errors on malformed", cleanErrs().length === 0, cleanErrs()[0]?.slice(0, 200) ?? "");
  await s.ev(`localStorage.setItem(${KEY}, JSON.stringify([null, 42, {id:'ok1',title:'Junk probe',description:'kept',time:'1h',read:false,kind:'system',severity:'info'}])); true`);
  await s.reload(); await settle();
  await openDrawer();
  const junkRows = await s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return d ? d.querySelectorAll('div.group').length : -1;})()`);
  ok("F12c junk entries dropped from rendered feed", junkRows === 1, `rows=${junkRows}`);
  ok("F12d custom record renders with stable id/read", await s.ev(`[...document.querySelectorAll('[role=dialog]')].some(d=>d.innerText.includes('Junk probe'))`));
  ok("F12e bell counts custom store", (await bellText()).includes("1"), `bell="${await bellText()}"`);
  await closeDrawer();

  // ── F13 mobile 390×844 drawer usability ──────────────────────────
  await s.mobile(true);
  await s.goto(`${BASE}/dashboard`); await settle();
  await openDrawer();
  ok("F13a drawer usable at 390px", await s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && d.innerText.includes('Junk probe') && document.documentElement.scrollWidth - document.documentElement.clientWidth <= 2;})()`));
  await closeDrawer();
  ok("F13b no overflow after close", (await s.ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`)) <= 2);
  await s.mobile(false);

  // ── F14 existing surfaces still work (quick smoke) ───────────────
  await s.goto(`${BASE}/workspace`); await settle();
  ok("F14a workspace still renders", await s.ev(`(()=>!!document.querySelector('textarea'))()`));

  ok("F15 zero console errors (whole suite)", cleanErrs().length === 0, cleanErrs().slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 300));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errors=", cleanErrs().slice(0, 3).map((x) => x.slice(0, 140)));
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-F: ${pass}/${results.length} pass`);
await s.close();
process.exit(pass === results.length ? 0 : 1);
