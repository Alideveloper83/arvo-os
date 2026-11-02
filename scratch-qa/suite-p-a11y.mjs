// Suite P — keyboard and focus accessibility for the surfaces the completion
// sprint changed. The regression batches drive the app with real clicks and
// page-side predicates, so nothing in A–O has ever proven that the same flows
// work from the keyboard, that a dialog keeps focus inside itself, or that every
// control says what it does. This suite asserts those contracts on their own.
//   P1 the palette opens from the keyboard, focuses its own search field, and
//      hands focus back on Escape.
//   P2 a dialog traps focus while it is open and closes on Escape.
//   P3 every visible button and link on the app's main surfaces has an
//      accessible name.
//   P4 every field in the create-project form is labelled.
//   P5 a sheet behaves like a dialog: focus stays inside, Escape dismisses.
//   P6 one h1 per screen plus a main landmark, so a screen-reader user gets a
//      heading structure that matches the visual one.
//   P7 sidebar navigation works by Tab + Enter, not only by mouse.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

const s = await Session.create(`${BASE}/home`);

const key = async (k, code, vk, modifiers = 0, text) => {
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
  if (text) await s.send("Input.dispatchKeyEvent", { type: "char", key: k, code, windowsVirtualKeyCode: vk, modifiers, text });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers });
};
const tab = async () => { await key("Tab", "Tab", 9); };
const press = async (k, code, vk, text) => { await key(k, code, vk, 0, text); };

// Where does focus live right now, in words the assertions can print?
const focusInfo = () => s.ev(`(()=>{
  const el = document.activeElement;
  if (!el) return null;
  const dlg = el.closest('[role=dialog],[role=alertdialog]');
  return {
    tag: el.tagName.toLowerCase(),
    label: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 40) || el.getAttribute('placeholder') || '',
    inDialog: !!dlg,
    dialogText: dlg ? dlg.innerText.slice(0, 40) : '',
  };})()`);

// An element has an accessible name if it carries aria-label, aria-labelledby,
// a title, non-empty text, or is a labelled control.
const UNNAMED = `(()=>{
  const name = (el) => (el.getAttribute('aria-label') || '').trim()
    || (el.getAttribute('aria-labelledby') ? (document.getElementById(el.getAttribute('aria-labelledby').trim().split(/\\s+/)[0])?.textContent || '').trim() : '')
    || (el.getAttribute('title') || '').trim()
    || el.textContent.trim()
    || (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ? (el.getAttribute('placeholder') || '').trim() : '')
    || (el.tagName === 'INPUT' && el.id ? (document.querySelector(\`label[for="\${el.id}"]\`)?.textContent || '').trim() : '');
  const controls = [...document.querySelectorAll('button,a[href],[role=menuitem],[role=tab]')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('[hidden]'); });
  return { total: controls.length, unnamed: controls.filter((el) => !name(el)).map((el) => (el.tagName.toLowerCase() + ':' + (el.className || '').toString().slice(0, 34))) };})()`;

const closeOpenDialog = async () => {
  await press("Escape", "Escape", 27);
  return s.wait(`(()=>![...document.querySelectorAll('[role=dialog],[role=alertdialog]')].some(d=>d.getBoundingClientRect().width>0))()`, 4000).catch(() => false);
};

try {
  // Deterministic seeds, as in A/E/H/I/L: the profile is shared with every suite.
  await s.ev(`localStorage.clear(); true`);
  await s.reload();
  await settle();
  s.consoleErrors.length = 0;

  // ── P1 palette from the keyboard ─────────────────────────────────
  await key("k", "KeyK", 75, 2);
  const paletteOpen = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && !!d.querySelector('input[placeholder^="Search anything"]');})()`, 5000).catch(() => false);
  ok("P1a Ctrl+K opens the palette", paletteOpen);
  await settle(300);
  const f1 = await focusInfo();
  ok("P1b the palette search field takes focus", /input/i.test(f1?.tag || "") && f1?.inDialog, JSON.stringify(f1));
  ok("P1c closing leaves focus outside any dialog", await closeOpenDialog() && !(await focusInfo())?.inDialog);

  // ── P2 create-project dialog traps focus ─────────────────────────
  await s.goto(`${BASE}/projects`);
  await settle();
  const openProjectDialog = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().includes('New project')&&x.getBoundingClientRect().width>0);
    if(!b) return false; b.click(); return true;})()`);
  const dialogShown = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && d.innerText.includes('Create a new project');})()`, 5000).catch(() => false);
  ok("P2a New project dialog opens", openProjectDialog && !!dialogShown, `clicked=${openProjectDialog} shown=${!!dialogShown}`);
  const f2 = await focusInfo();
  ok("P2b focus starts inside the dialog", !!f2?.inDialog, JSON.stringify(f2));
  let escapedAt = -1;
  for (let i = 0; i < 30; i++) {
    await tab();
    const f = await focusInfo();
    if (!f?.inDialog) { escapedAt = i + 1; break; }
  }
  ok("P2c Tab stays inside the dialog (no focus leak)", escapedAt === -1, escapedAt === -1 ? "30 tabs contained" : `leaked after ${escapedAt} Tab presses`);
  ok("P2d Shift+Tab does not leak either", await (async () => {
    for (let i = 0; i < 30; i++) { await key("Tab", "Tab", 9, 1 << 10); if (!(await focusInfo())?.inDialog) return false; }
    return true;})());
  ok("P2e Escape closes the dialog", await closeOpenDialog());
  const f2b = await focusInfo();
  ok("P2f focus is on the page after close", !!f2b && !f2b.inDialog, JSON.stringify(f2b));

  // ── P3 every control names itself ────────────────────────────────
  for (const [route, label] of [["/home", "home"], ["/projects", "projects"], ["/agents", "agents"], ["/inbox", "inbox"], ["/tasks", "tasks"]]) {
    await s.goto(`${BASE}${route}`);
    await settle();
    const r = await s.ev(UNNAMED);
    ok(`P3${label}: every visible control has an accessible name`,
      r.total > 0 && r.unnamed.length === 0,
      `${r.total - r.unnamed.length}/${r.total} named${r.unnamed.length ? ` — missing: ${r.unnamed.slice(0, 6).join(", ")}` : ""}`);
  }

  // ── P4 the create form is labelled ───────────────────────────────
  await s.goto(`${BASE}/projects`);
  await settle();
  await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim().includes('New project')&&x.getBoundingClientRect().width>0); b.click(); return true;})()`);
  await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d && d.innerText.includes('Create a new project');})()`, 5000).catch(() => false);
  const fields = await s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0)||document;
    const inputs=[...d.querySelectorAll('input,textarea,select')];
    const unnamed=inputs.filter((el)=>{
      if ((el.getAttribute('aria-label')||'').trim()) return false;
      if (el.id && document.querySelector(\`label[for="\${el.id}"]\`)) return false;
      if (el.closest('label')) return false;
      return true;});
    return {total:inputs.length, unnamed:unnamed.map((el)=>el.id||el.type||el.tagName)};})()`);
  ok("P4 every form field has a label", fields.total > 0 && fields.unnamed.length === 0,
    `${fields.total - fields.unnamed.length}/${fields.total} labelled${fields.unnamed.length ? ` — ${fields.unnamed.join(", ")}` : ""}`);
  await closeOpenDialog();

  // ── P5 the agent detail sheet keeps focus ────────────────────────
  await s.goto(`${BASE}/agents`);
  await settle();
  const rowSel = `[...document.querySelectorAll('section[aria-label] button[aria-label]')].find(b=>!/^(Pause|Activate|More actions|Edit|Delete)/.test(b.getAttribute('aria-label'))&&b.getBoundingClientRect().width>0)`;
  const opened = await s.ev(`(()=>{const el=${rowSel}; if(!el) return false; el.click(); return true;})()`);
  await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].filter(x=>x.getBoundingClientRect().width>0);
    return d.length>0&&Math.min(...d.map(x=>x.getBoundingClientRect().left))<=2;})()`, 5000).catch(() => false);
  ok("P5a agent detail sheet opens", opened);
  const f5 = await focusInfo();
  ok("P5b focus moves into the sheet", !!f5?.inDialog, JSON.stringify(f5));
  let sheetLeak = -1;
  for (let i = 0; i < 25; i++) { await tab(); if (!(await focusInfo())?.inDialog) { sheetLeak = i + 1; break; } }
  ok("P5c Tab stays inside the sheet", sheetLeak === -1, sheetLeak === -1 ? "25 tabs contained" : `leaked after ${sheetLeak}`);
  ok("P5d Escape closes the sheet", await closeOpenDialog());

  // ── P6 heading + landmark structure ──────────────────────────────
  for (const [route, label] of [["/home", "home"], ["/projects", "projects"], ["/agents", "agents"], ["/inbox", "inbox"]]) {
    await s.goto(`${BASE}${route}`);
    await settle(700);
    const h = await s.ev(`(()=>({h1:[...document.querySelectorAll('h1')].filter(e=>e.getBoundingClientRect().width>0||e.textContent.trim()).length,
      main:document.querySelectorAll('main').length}))()`);
    ok(`P6${label}: one h1 and one main landmark`, h.h1 === 1 && h.main === 1, JSON.stringify(h));
  }

  // ── P7 navigation from the keyboard ──────────────────────────────
  await s.goto(`${BASE}/home`);
  await settle();
  const reached = await (async () => {
    for (let i = 0; i < 40; i++) {
      await tab();
      const f = await focusInfo();
      if (f && /inbox/i.test(f.label || "")) {
        await press("Enter", "Enter", 13, "\r");
        await s.wait(`(()=>location.pathname.startsWith('/inbox'))()`, 5000).catch(() => false);
        return await s.ev("location.pathname");
      }
    }
    return null;
  })();
  ok("P7 Tab reaches the sidebar nav and Enter activates it", typeof reached === "string" && reached.startsWith("/inbox"), String(reached));

  ok("P8 no console errors during the keyboard pass", s.appErrors().length === 0, s.appErrors().slice(0, 2).join(" / ") + s.noiseNote());
} catch (e) {
  ok("SUITE-EXEC", false, String(e.message || e).slice(0, 200));
} finally {
  await s.close();
}

const failed = results.filter(([, p]) => !p);
for (const [id, pass, detail] of results) console.log(`${pass ? "PASS" : "FAIL"} ${id}${detail ? ` — ${detail}` : ""}`);
console.log(`SUITE-P: ${results.length - failed.length}/${results.length} pass`);
process.exit(failed.length ? 1 : 0);
