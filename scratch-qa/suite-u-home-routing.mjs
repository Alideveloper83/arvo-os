// Suite U — authorised §3 (Context-Aware Project Routing), §4 (Home composer
// scope + suggestion UI) and §5 (Home → Workspace handoff).
//
// The routing rules themselves are proven deterministically by
// `unit-project-intent.mjs`; this suite proves the *wiring*: that Home actually
// shows the suggestion, that a manual choice really wins, that clearing really
// produces an Unassigned chat, and that the submission writes the project
// through the one authoritative registry and lands on that project's Workspace.
//
// Origin: 127.0.0.1:8080 — pages are closed/reloaded between phases, and the
// fixture wipes its own registry keys before creating real projects.
import { Session } from "./cdp.mjs";

const BASE = "http://127.0.0.1:8080";
const CONV = "arvo:conversations";
const REG = "arvo:project-registry";
const results = [];
const ok = (id, cond, detail = "") => {
  results.push([id, !!cond, String(detail ?? "").slice(0, 240)]);
  return !!cond;
};
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

const s = await Session.create(`${BASE}/home`);
await s.injectHelpers();

const rectOf = (predicate) =>
  s.ev(`(()=>{const el=(${predicate}); if(!el||el.getBoundingClientRect().width===0) return null;
    el.scrollIntoView({block:'center', behavior:'instant'}); const r=el.getBoundingClientRect();
    return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
const clickWhere = async (predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"])
        await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      return;
    }
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await settle(150);
  }
};
// Enter generates a character and needs `text`; arrows and Escape are raw key
// presses — CDP rejects a non-character `text` value outright.
const key = async (k) => {
  const isChar = k === "Enter";
  await s.send("Input.dispatchKeyEvent", {
    type: isChar ? "keyDown" : "rawKeyDown",
    key: k,
    code: k,
    ...(isChar ? { text: "\r", unmodifiedText: "\r" } : {}),
  });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k });
};
const setInput = async (selector, val) => {
  const sel = JSON.stringify(selector);
  await s.wait(`(()=>!!document.querySelector(${sel}))()`, 8000);
  await s.ev(`(()=>{const el=document.querySelector(${sel});el?.focus();return true;})()`);
  await s.ev(`window.__qa.setInput(document.querySelector(${sel}),${JSON.stringify(val)})`);
  await settle(400);
};
const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;
const menuItem = (text) =>
  `[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width>0 && e.textContent.trim().includes(${JSON.stringify(text)})).pop()`;
const convs = () => s.ev(`JSON.parse(localStorage.getItem(${JSON.stringify(CONV)}))`);
const registryProjects = () => s.ev(`(JSON.parse(localStorage.getItem(${JSON.stringify(REG)})||'{}').projects||[])`);

// ── Home composer scope control ──────────────────────────────────────────────
// The trigger's accessible name changes shape when the scope is a suggestion
// ("Suggested project for this chat: …"), so the locator accepts both spellings.
const scopeTrigger =
  `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/^(Suggested )?[Pp]roject for this chat: /.test(b.getAttribute('aria-label')||''))`;
const scopeState = () =>
  s.ev(`(()=>{const b=(${scopeTrigger});if(!b)return null;return {
      label:(b.getAttribute('aria-label')||'').replace(/^(Suggested )?[Pp]roject for this chat: /,''),
      suggested:b.getAttribute('data-suggested')==='true',
      text:b.innerText.replace(/\\s+/g,' ').trim(),
    };})()`);
const typePrompt = async (text) => {
  await s.goto(`${BASE}/home`);
  await settle(1600);
  await setInput('textarea[placeholder^="What do you want"]', text);
  await settle(400);
};
const openScopeMenu = async () => {
  for (let i = 0; i < 3; i++) {
    await clickWhere(scopeTrigger, "home project scope");
    await settle(500);
    const shown = await s
      .ev(`(()=>{const m=[...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0);return !!m&&/Unassigned/.test(m.innerText);})()`)
      .catch(() => false);
    if (shown) return true;
  }
  return false;
};
const pickScope = async (name) => {
  if (!(await openScopeMenu())) throw new Error("home scope menu never opened");
  await clickWhere(menuItem(name), `scope item ${name}`);
  await settle(700);
};
const menuProjectNames = async () => {
  if (!(await openScopeMenu())) throw new Error("home scope menu never opened");
  const names = await s.ev(
    `(()=>{const m=[...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0);
      return m?[...m.querySelectorAll('[role=menuitem]')].map(i=>i.innerText.replace(/\\s+/g,' ').trim()):null;})()`,
  );
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
  await settle(400);
  return names ?? [];
};
const submitHome = async () => {
  const idsBefore = new Set((await convs()).map((c) => c.id));
  await clickWhere(btn("Ask Arvo"), "Ask Arvo");
  await s.wait(
    `(()=>{const l=(JSON.parse(localStorage.getItem(${JSON.stringify(CONV)}))||[]);return l.some(c=>!${JSON.stringify([...idsBefore])}.includes(c.id));})()`,
    9000,
  );
  const created = (await convs()).find((c) => !idsBefore.has(c.id));
  await settle(900);
  return created;
};

// ── project fixture through the real creation flow ───────────────────────────
const createProject = async (name) => {
  await s.goto(`${BASE}/projects`);
  await settle(900);
  await clickWhere(btn("New project"), "New project button");
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]');return !!d&&!!d.querySelector('#name');})()`, 8000);
  await setInput("[role=dialog] #name", name);
  await clickWhere(btn("Create with Arvo"), "Create button");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 8000);
};
const findProj = async (name) => (await registryProjects()).find((p) => p.name === name);

const ZEPHYR = "QA Route Zephyr";
const NIMBUS = "QA Route Nimbus";
const ORBITAL = "QA Route Orbital";

const P_SUGGEST = "Let's improve QA Route Zephyr's builder architecture.";
const P_GENERAL = "Explain how OAuth authentication works.";
const P_COMPARE_WITH = "Compare QA Route Zephyr's architecture with how other AI tools handle memory.";
const P_COMPARE_TWO = "Compare QA Route Zephyr and QA Route Nimbus.";
const P_ARCHIVED = "Please refactor QA Route Orbital's deploy flow.";
const P_ALSO_ZEPHYR = "And improve QA Route Zephyr's onboarding too.";
const P_LONG =
  "Refactor QA Route Zephyr's composer state machine so that the suggestion, the manual pick and the cleared state cannot drift apart again.";

const deriveExpected = (text) => {
  const c = text.replace(/\s+/g, " ").trim();
  return c.length <= 48 ? c : `${c.slice(0, 47).trimEnd()}…`;
};

let zephyrId = "";
let nimbusId = "";
let orbitalId = "";

try {
  await s.goto(`${BASE}/projects`);
  await s.ev(`localStorage.removeItem(${JSON.stringify(REG)});localStorage.removeItem(${JSON.stringify(CONV)});true`);
  await s.reload();
  await settle(1500);
  s.consoleErrors.length = 0;
  await createProject(ZEPHYR);
  await createProject(NIMBUS);
  await createProject(ORBITAL);
  zephyrId = (await findProj(ZEPHYR))?.id ?? "";
  nimbusId = (await findProj(NIMBUS))?.id ?? "";
  orbitalId = (await findProj(ORBITAL))?.id ?? "";
  ok("U00 fixture: three distinct project ids", !!zephyrId && !!nimbusId && !!orbitalId && new Set([zephyrId, nimbusId, orbitalId]).size === 3, `${zephyrId}|${nimbusId}|${orbitalId}`);

  // Archive Orbital through its own settings screen — §3 archived exclusion.
  await s.goto(`${BASE}/projects/${orbitalId}/settings`);
  await settle(1800);
  await clickWhere(btn("Archive", true), "Archive (settings)");
  await s.wait(`(()=>(JSON.parse(localStorage.getItem(${JSON.stringify(REG)})||'{}').projects||[]).find(p=>p.id===${JSON.stringify(orbitalId)})?.archived===true)()`, 8000);

  // ── §4 behaviour 1: the default is Unassigned ───────────────────────────────
  await s.goto(`${BASE}/home`);
  await settle(1800);
  const fresh = await scopeState();
  eq("U01 the composer opens Unassigned", fresh?.label, "Unassigned");
  eq("U01b a fresh composer is never marked as a suggestion", fresh?.suggested, false);

  // ── §3 example A: clear project-specific work request suggests and selects ──
  await typePrompt(P_SUGGEST);
  const sug = await scopeState();
  eq("U02a the suggested project is visibly selected", sug?.label, ZEPHYR);
  eq("U02b it is marked as a suggestion, not a decision", sug?.suggested, true);
  ok("U02c the suggestion word is rendered, not only in the label", /Suggested/i.test(sug?.text ?? ""), sug?.text);

  // ── §3 examples B–D: everything ambiguous stays Unassigned ─────────────────
  await typePrompt(P_GENERAL);
  eq("U03 a general question stays Unassigned", (await scopeState())?.label, "Unassigned");
  await typePrompt(P_COMPARE_WITH);
  eq("U04 a comparison with other tools stays Unassigned", (await scopeState())?.label, "Unassigned");
  await typePrompt(P_COMPARE_TWO);
  eq("U05 two projects named in one message stay Unassigned", (await scopeState())?.label, "Unassigned");
  await typePrompt(P_ARCHIVED);
  eq("U06 an archived project is never suggested", (await scopeState())?.label, "Unassigned");

  // ── §3 example E + §4 behaviour 7: manual selection always wins ─────────────
  await typePrompt(P_SUGGEST);
  await pickScope(NIMBUS);
  const manual = await scopeState();
  eq("U07a a manual pick overrides the suggestion", manual?.label, NIMBUS);
  eq("U07b a manual pick is not labelled as a suggestion", manual?.suggested, false);
  await s.ev(`window.__qa.setInput(document.querySelector('textarea[placeholder^="What do you want"]'),${JSON.stringify(`${P_SUGGEST} ${P_ALSO_ZEPHYR}`)})`);
  await settle(500);
  eq("U08 further typing never overwrites the manual pick", (await scopeState())?.label, NIMBUS);

  // ── §4 behaviour 6+7: clearing is honoured and keeps automatic mode off ─────
  await pickScope("Unassigned");
  const cleared = await scopeState();
  eq("U09a clearing produces Unassigned", cleared?.label, "Unassigned");
  eq("U09b clearing is not a suggestion", cleared?.suggested, false);
  await s.ev(`window.__qa.setInput(document.querySelector('textarea[placeholder^="What do you want"]'),${JSON.stringify(P_SUGGEST)})`);
  await settle(600);
  eq("U10 after clearing, the suggestion does not come back by itself", (await scopeState())?.label, "Unassigned");

  // ── §3 archived projects must not be an assignment destination ─────────────
  const items = await menuProjectNames();
  ok("U11a the control lists the active project", items.some((t) => t.includes(ZEPHYR)), items.join(" | "));
  ok("U11b the archived project is not offered", !items.some((t) => t.includes(ORBITAL)), items.join(" | "));
  ok("U11c it keeps an explicit Unassigned way out", items.some((t) => /Unassigned/.test(t)), items.join(" | "));

  // ── keyboard: the control is reachable and clearable without a mouse ────────
  // The menu opens with the first item focused and does not loop, so the way to
  // the last row ("Unassigned") is one ArrowDown per remaining item. The item
  // count is read rather than assumed because it grows with the registry.
  await typePrompt(P_SUGGEST);
  await s.ev(`(()=>{const b=(${scopeTrigger});b?.focus();return !!b;})()`);
  await key("Enter");
  await settle(600);
  const opened = await s.ev(`(()=>!![...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0))()`);
  ok("U12a the suggestion control opens with the keyboard", opened, "");
  const itemCount = await s.ev(
    `(()=>{const m=[...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0);return m?m.querySelectorAll('[role=menuitem]').length:0;})()`,
  );
  ok("U12a2 the open menu has items to walk", itemCount >= 2, String(itemCount));
  for (let i = 1; i < itemCount; i++) {
    await key("ArrowDown");
    await settle(120);
  }
  await key("Enter");
  await settle(700);
  eq("U12b keyboard selection clears the scope", (await scopeState())?.label, "Unassigned");

  // ── §5 handoff: suggestion at submission writes the project through ─────────
  const keysBefore = await s.ev(`Object.keys(localStorage).sort().join(',')`);
  await typePrompt(P_SUGGEST);
  const routed = await submitHome();
  eq("U13a the routed chat stores the suggested project id", routed?.projectId, zephyrId);
  eq("U13b and the denormalised project name", routed?.project, ZEPHYR);
  eq("U13c the title comes from the shared derivation", routed?.title, deriveExpected(P_SUGGEST));
  ok("U13d the prompt is the first message, unsent-typed", routed?.messages?.[0]?.content === P_SUGGEST, JSON.stringify(routed?.messages?.[0]?.content ?? "").slice(0, 160));
  const path = await s.ev(`location.pathname`);
  eq("U13e it navigates into that project's Workspace", path, `/projects/${zephyrId}/workspace`);
  const hash = await s.ev(`location.hash`);
  eq("U13f and deep-links the exact chat", hash, `#${routed?.id}`);
  // Polled, not sampled: the route has already committed by U13e/f, so the only
  // question is whether the thread reaches the handed-off prompt. If it does not,
  // the detail carries what was actually on screen instead of a bare failure.
  ok(
    "U13g the thread really shows the handed-off prompt",
    await s
      .wait(
        `(()=>{const t=document.querySelector('main');return !!t&&t.innerText.includes(${JSON.stringify("builder architecture")});})()`,
        6000,
      )
      .catch(() => false),
    await s.ev(`(()=>{const t=document.querySelector('main');return (t?t.innerText:'no main').replace(/\\s+/g,' ').slice(0,150);})()`),
  );

  // ── §7 context isolation from the Home side ────────────────────────────────
  await s.goto(`${BASE}/projects/${nimbusId}/workspace`);
  await settle(1800);
  const nimbusHas = await s.ev(`(()=>{const t=document.querySelector('main');return !!t&&t.innerText.includes(${JSON.stringify(deriveExpected(P_SUGGEST))});})()`);
  eq("U14 another project's Workspace never shows the routed chat", nimbusHas, false);
  await s.goto(`${BASE}/projects/${zephyrId}/workspace`);
  await settle(1600);
  ok(
    "U15 its own project's Workspace lists it",
    !!(await s.ev(`(()=>{const t=document.querySelector('main');return !!t&&t.innerText.includes(${JSON.stringify(deriveExpected(P_SUGGEST))});})()`)),
    "",
  );

  // ── §5 manual pick is what persists, not the suggestion ─────────────────────
  await typePrompt(P_SUGGEST);
  await pickScope(NIMBUS);
  const picked = await submitHome();
  eq("U16 a manual pick is what gets stored", picked?.projectId, nimbusId);
  eq("U16b with its own project name", picked?.project, NIMBUS);

  // ── §4 behaviour 8 + default: an unassigned submission is a normal chat ─────
  await typePrompt(P_GENERAL);
  const plain = await submitHome();
  eq("U17a an Unassigned submission stores no project id", plain?.projectId ?? null, null);
  eq("U17b and lands in the global Workspace", await s.ev(`location.pathname`), "/workspace");
  eq("U17c deep-linked to that chat", await s.ev(`location.hash`), `#${plain?.id}`);

  // ── §5 a long prompt is titled by the shared rule, not a Home copy ──────────
  await typePrompt(`${P_LONG} Build it for QA Route Zephyr.`);
  const long = await submitHome();
  eq("U18 the long prompt title matches deriveTitle", long?.title, deriveExpected(`${P_LONG} Build it for QA Route Zephyr.`));
  ok("U18b and is not left as the whole message", long?.title.length <= 48, String(long?.title?.length));

  // ── §3/§4 the fake affordance is gone ──────────────────────────────────────
  await s.goto(`${BASE}/home`);
  await settle(1600);
  eq(
    "U19 the obsolete @ mention affordance is removed",
    await s.ev(`(()=>[...document.querySelectorAll('button')].filter(b=>/Mention a project/i.test(b.getAttribute('aria-label')||'')).length)()`),
    0,
  );
  ok(
    "U19b nothing prefills a bare @ into the prompt",
    !(await s.ev(`(()=>{const el=document.querySelector('textarea[placeholder^="What do you want"]');return el?.value==='@';})()`)),
    "",
  );

  // ── §4 locality: routing state never becomes a storage key ──────────────────
  const keysAfter = await s.ev(`Object.keys(localStorage).sort().join(',')`);
  const extra = keysAfter.split(",").filter((k) => !keysBefore.split(",").includes(k));
  ok(
    "U20 routing adds no persistent storage key of its own",
    extra.every((k) => k === CONV || k === REG),
    `new keys: ${extra.join("|")}`,
  );

  // ── §6/§8 the routed chat survives a reload in its category ─────────────────
  await s.goto(`${BASE}/workspace`);
  await settle(2200);
  const shown = await s
    .ev(`(()=>{const i=document.querySelector('input[placeholder="Search conversations"]');return !!i&&i.getBoundingClientRect().width>0;})()`)
    .catch(() => false);
  if (!shown) {
    await clickWhere(
      `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/Show conversations|Show chats/i.test((b.getAttribute('aria-label')||'')+' '+b.textContent+(b.getAttribute('title')||'')))`,
      "rail toggle",
    );
    await settle(800);
  }
  const stillThere = await s.ev(
    `(()=>{const rail=document.querySelector('input[placeholder="Search conversations"]')?.closest('div.flex.h-full.w-full.flex-col');
      if(!rail)return null;return [...rail.querySelectorAll('[data-ownership]')].map(g=>({
        label:g.querySelector('[data-slot="rail-category"]')?.getAttribute('data-category'),
        rows:[...g.querySelectorAll('div.group button')].map(b=>b.innerText.replace(/\\s+/g,' ').trim())}));})()`,
  );
  ok(
    "U21 the routed chat is filed under its project after a reload",
    !!stillThere?.find((g) => g.label === ZEPHYR && g.rows.some((r) => r.includes(deriveExpected(P_SUGGEST)))),
    JSON.stringify(stillThere).slice(0, 200),
  );
  const persisted = await convs();
  eq("U22 the reload did not re-scope it", persisted.find((c) => c.id === routed.id)?.projectId, zephyrId);

  // ── §5 the control is usable on a phone, not only on a desktop ─────────────
  await s.mobile(true);
  await typePrompt(P_SUGGEST);
  const mob = await scopeState();
  eq("U23a the suggestion renders at 390px too", mob?.label, ZEPHYR);
  const mobBox = await s.ev(
    `(()=>{const b=(${scopeTrigger});if(!b)return null;const r=b.getBoundingClientRect();
      return {w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),right:Math.round(r.right)};})()`,
  );
  ok("U23b the control is inside the screen at a tappable size", !!mobBox && mobBox.h >= 32 && mobBox.x >= 0 && mobBox.right <= 390, JSON.stringify(mobBox));
  await pickScope(NIMBUS);
  eq("U23c a menu item is reachable by touch at 390px", (await scopeState())?.label, NIMBUS);
  await s.mobile(false);

  eq("U99 no app console error across the routing passes", s.appErrors(), []);
} catch (e) {
  ok("SUITE-EXEC", false, String(e?.message ?? e));
} finally {
  const pass = results.filter(([, p]) => p).length;
  for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
  console.log(`SUITE-U: ${pass}/${results.length} pass`);
  await s.close();
  process.exit(pass === results.length ? 0 : 1);
}
