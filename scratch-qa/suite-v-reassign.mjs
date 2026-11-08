// Suite V — authorised §2 of the Workspace V1 finalisation: browser-level
// reassignment acceptance.
//
// `reassignConversation` is unit-proven and suite T drives one move through the
// UI, but the workflow the product promises has never been walked end to end in
// a real browser: pick a chat, open its scope control, send it to another
// project, watch it leave one category and appear in that project's own
// Workspace, navigate away, reload, and still find the same chat with the same
// messages. Every check below reads the DOM *and* the stored registry, because a
// rail that merely re-labels a chat while the registry disagrees would pass a
// DOM-only test — and the reverse would pass a registry-only one.
//
// Origin: 127.0.0.1:8080 — the same partition as suites S/T/U. Pages are reaped
// between suites and the fixture wipes its own keys before creating real projects.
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
  ok(
    id,
    JSON.stringify(actual) === JSON.stringify(expected),
    `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`,
  );
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

const s = await Session.create(`${BASE}/projects`);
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
const setInput = async (selector, val) => {
  const sel = JSON.stringify(selector);
  await s.wait(`(()=>!!document.querySelector(${sel}))()`, 8000);
  await s.ev(`(()=>{const el=document.querySelector(${sel});el?.focus();return true;})()`);
  await s.ev(`window.__qa.setInput(document.querySelector(${sel}),${JSON.stringify(val)})`);
  await settle(320);
};
const hasText = (text) => s.ev(`document.body.innerText.includes(${JSON.stringify(text)})`);
const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;
const menuItem = (text) =>
  `[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width>0 && e.textContent.trim().includes(${JSON.stringify(text)})).pop()`;

const convs = async () => JSON.parse((await s.ev(`localStorage.getItem(${JSON.stringify(CONV)})`)) || "[]");
const chatById = async (id) => (await convs()).find((c) => c.id === id);
const registryProjects = async () =>
  JSON.parse((await s.ev(`localStorage.getItem(${JSON.stringify(REG)})`)) || "{}").projects || [];
const storageKeys = async () => JSON.parse(await s.ev(`JSON.stringify(Object.keys(localStorage))`));

// ── rail readers ─────────────────────────────────────────────────────────────
const RAIL = `(document.querySelector('input[placeholder="Search conversations"]')?.closest('div.flex.h-full.w-full.flex-col'))`;
const rowTitles = (root) => `[...${root}.querySelectorAll('div.group')]
  .filter(r=>!r.closest('[data-section="archived"]')).map(r=>{const b=r.querySelector('button');if(!b)return '';
  const leaf=[...b.querySelectorAll('span')].find(x=>x.childElementCount===0);
  return leaf?leaf.textContent.trim():'';}).filter(t=>t.indexOf('QA Move')===0)`;
const groupRows = () =>
  s.ev(`(()=>{const rail=${RAIL};if(!rail)return null;return [...rail.querySelectorAll('[data-ownership]')]
    .filter(g=>g.getBoundingClientRect().width>0).map(g=>({
      label:g.querySelector('[data-slot="rail-category"]')?.getAttribute('data-category')||'',
      rows:(${rowTitles("g")}),
    }));})()`);
const railTitles = () => s.ev(`(()=>{const rail=${RAIL};return rail?(${rowTitles("rail")}):null;})()`);
const setRailQ = (v) =>
  s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search conversations"]'),${JSON.stringify(v)})`);
const ensureRail = async () => {
  const shown = await s
    .ev(`(()=>{const i=document.querySelector('input[placeholder="Search conversations"]');return !!i&&i.getBoundingClientRect().width>0;})()`)
    .catch(() => false);
  if (shown) return;
  await clickWhere(
    `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/Show conversations|Show chats/i.test((b.getAttribute('aria-label')||'')+' '+b.textContent+(b.getAttribute('title')||'')))`,
    "rail toggle",
  );
  await settle(800);
};
const openRow = async (title) => {
  await clickWhere(
    `[...document.querySelectorAll('div.group button')].find(b=>(b.textContent||'').includes(${JSON.stringify(title)}))`,
    `${title} row`,
  );
  await settle(900);
};

// ── the two project-scope surfaces ───────────────────────────────────────────
// The composer control and the context-rail control are the same component, so
// they are located positionally: the thread comes first in the DOM, the context
// column last. Whether they are distinguishable at all is then asserted, not
// assumed — one accessible name shared by two controls is an a11y defect.
const allScopeTriggers =
  `[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0&&/^Project scope /.test(b.getAttribute('aria-label')||''))`;
const scopeNames = () =>
  s.ev(`(()=>{const a=${allScopeTriggers};return a.map(b=>b.getAttribute('aria-label'));})()`);
const scopeLabels = () =>
  s.ev(`(()=>{const a=${allScopeTriggers};return a.map(b=>(b.getAttribute('aria-label')||'').replace(/^Project scope[^:]*: /,''));})()`);
const composerTrigger =
  `[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0&&/^Project scope for this chat: /.test(b.getAttribute('aria-label')||''))[0]`;
const contextTrigger =
  `[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0&&/^Project scope /.test(b.getAttribute('aria-label')||'')).slice(-1)[0]`;
const openScopeMenu = async (which, what) => {
  for (let i = 0; i < 2; i++) {
    await clickWhere(which, what);
    await settle(500);
    const shown = await s
      .ev(`(()=>{const m=[...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0);return !!m&&/Unassigned/.test(m.innerText);})()`)
      .catch(() => false);
    if (shown) return true;
  }
  return false;
};
const scopeMenuItems = async (which, what) => {
  if (!(await openScopeMenu(which, what))) throw new Error(`${what} menu never opened`);
  const items = await s.ev(
    `(()=>{const m=[...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0);
      return m?[...m.querySelectorAll('[role=menuitem]')].map(i=>i.innerText.replace(/\\s+/g,' ').trim()):null;})()`,
  );
  await s.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape" });
  await settle(400);
  return items ?? [];
};
const pickScope = async (which, what, name) => {
  if (!(await openScopeMenu(which, what))) throw new Error(`${what} menu never opened`);
  await clickWhere(menuItem(name), `scope item ${name}`);
  await settle(900);
};
const toastText = () =>
  s.ev(`(()=>{const t=document.querySelector('[data-sonner-toaster]');return t?t.innerText.replace(/\\s+/g,' ').trim():'';})()`);

// ── fixtures ─────────────────────────────────────────────────────────────────
const ALPHA = "QA Move Alpha";
const BETA = "QA Move Beta";
const VAULT = "QA Move Vault";
const TOKEN = "moveabletoken";

const createProject = async (name) => {
  await s.goto(`${BASE}/projects`);
  await settle(900);
  await clickWhere(btn("New project"), "New project button");
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]');return !!d&&!!d.querySelector('#name');})()`, 8000);
  await setInput("[role=dialog] #name", name);
  await clickWhere(btn("Create with Arvo"), "Create button");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 8000);
  await s.wait(`(()=>(JSON.parse(localStorage.getItem(${JSON.stringify(REG)})||'{}').projects||[]).some(p=>p.name===${JSON.stringify(name)}))()`, 8000);
};
const findProj = async (name) => (await registryProjects()).find((p) => p.name === name);

let alphaId = "";
let betaId = "";
let vaultId = "";

const seedChats = async () => {
  const day = (n) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - n);
    return d.toISOString();
  };
  const chat = (id, title, projectId, project, n) => ({
    id,
    title,
    pinned: false,
    archived: false,
    createdAt: day(n),
    updatedAt: day(n),
    projectId,
    project,
    messages: [
      { id: `${id}-u`, role: "user", content: `${title} body ${TOKEN}`, createdAt: day(n) },
      { id: `${id}-a`, role: "assistant", content: "canned demo reply", createdAt: day(n) },
    ],
  });
  const list = [
    chat("qa-move-free", "QA Move Free", undefined, undefined, 1),
    chat("qa-move-alpha", "QA Move Alpha Chat", alphaId, ALPHA, 2),
    chat("qa-move-vault", "QA Move Vault Chat", vaultId, VAULT, 3),
  ];
  await s.ev(`localStorage.setItem(${JSON.stringify(CONV)}, ${JSON.stringify(JSON.stringify(list))});true`);
};

// The claim under test is not "only these keys exist" but "reassignment writes
// nothing new": every storage key present before the first move must be the only
// one present after the last.
let baselineKeys = [];
const newKeysSinceBaseline = async () => {
  const now = (await storageKeys()).sort();
  return now.filter((k) => !baselineKeys.includes(k));
};

try {
  await s.goto(`${BASE}/projects`);
  await s.ev(`localStorage.removeItem(${JSON.stringify(REG)});localStorage.removeItem(${JSON.stringify(CONV)});true`);
  await s.reload();
  await settle(1500);
  s.consoleErrors.length = 0;
  await createProject(ALPHA);
  await createProject(BETA);
  await createProject(VAULT);
  alphaId = (await findProj(ALPHA))?.id ?? "";
  betaId = (await findProj(BETA))?.id ?? "";
  vaultId = (await findProj(VAULT))?.id ?? "";
  ok(
    "V00a fixture: three distinct project ids",
    !!alphaId && !!betaId && !!vaultId && new Set([alphaId, betaId, vaultId]).size === 3,
    `${alphaId}|${betaId}|${vaultId}`,
  );

  // Archive the vault through its own settings screen, the way a user does.
  await s.goto(`${BASE}/projects/${vaultId}/settings`);
  await settle(1800);
  await clickWhere(btn("Archive", true), "Archive (settings)");
  await s.wait(
    `(()=>(JSON.parse(localStorage.getItem(${JSON.stringify(REG)})||'{}').projects||[]).find(p=>p.id===${JSON.stringify(vaultId)})?.archived===true)()`,
    8000,
  );
  ok("V00b the third project is archived", true, vaultId);

  await seedChats();
  await s.goto(`${BASE}/workspace`);
  await settle(2400);
  await ensureRail();
  // Captured after the Workspace has mounted and written whatever it writes: the
  // baseline is "state before the first move", so only a move can break it.
  baselineKeys = (await storageKeys()).sort();

  // ── the library opens as three owners, one chat each ────────────────────────
  const opening = await groupRows();
  eq(
    "V01a the global rail groups each chat under its own owner",
    [...(opening ?? [])].map((g) => `${g.label}=${g.rows.join("|")}`).sort(),
    [`Normal Chats=QA Move Free`, `${ALPHA}=QA Move Alpha Chat`, `${VAULT}=QA Move Vault Chat`].sort(),
  );
  eq("V01b exactly three conversations are registered", (await convs()).length, 3);

  // ── §2 steps 1-3: open a chat and reach its scope control ──────────────────
  await openRow("QA Move Free");
  const names = await scopeNames();
  eq("V02a the composer control names the chat's current scope", names?.[0], "Project scope for this chat: Unassigned");
  ok("V02b both scope surfaces are present at desktop width", names?.length === 2, JSON.stringify(names));
  eq("V02c and each has its own accessible name", new Set(names ?? []).size, names?.length);

  // ── §2 "archived projects are not offered as new destinations" ─────────────
  const items = await scopeMenuItems(composerTrigger, "composer scope");
  ok("V03a both live projects are offered", items.some((t) => t.includes(ALPHA)) && items.some((t) => t.includes(BETA)), items.join(" | "));
  ok("V03b the archived project is not offered as a destination", !items.some((t) => t.includes(VAULT)), items.join(" | "));
  ok("V03c Unassigned stays selectable", items.some((t) => /Unassigned/.test(t)), items.join(" | "));

  // ── §2 steps 4-6: Unassigned → Beta, seen from both stores and both rails ───
  await pickScope(composerTrigger, "composer scope", BETA);
  const moved = await chatById("qa-move-free");
  eq("V04a the registry records the destination id", moved?.projectId, betaId);
  eq("V04b and the denormalised destination name", moved?.project, BETA);
  eq("V04c the same conversation id still holds both messages", moved?.messages?.map((m) => m.id), [
    "qa-move-free-u",
    "qa-move-free-a",
  ]);
  eq("V04d no second conversation appeared", (await convs()).length, 3);
  eq("V04e no new persistence key was invented", await newKeysSinceBaseline(), []);
  const afterMove = await groupRows();
  // An empty category is not rendered at all, so "left Normal Chats" is proven by
  // no group still holding the row — not by a group that may be absent.
  eq(
    "V05a it left Normal Chats",
    (afterMove ?? []).some((g) => g.label === "Normal Chats" && g.rows.includes("QA Move Free")),
    false,
  );
  eq("V05b and appears under its new heading", afterMove?.find((g) => g.label === BETA)?.rows.includes("QA Move Free"), true);
  eq("V05c both scope controls now report the destination", [...new Set(await scopeLabels())], [BETA]);

  // §2 step 7: navigate away and return — the destination's own Workspace.
  await s.goto(`${BASE}/projects/${betaId}/workspace`);
  await settle(2200);
  await ensureRail();
  const betaRail = await railTitles();
  ok("V06 the destination project Workspace lists the moved chat", betaRail?.includes("QA Move Free"), betaRail?.join("|"));
  // The scoped rail must be exactly the registry's Beta-owned chats: one row too
  // many is a leak from another project, one too few is a lost conversation.
  const betaOwned = (await convs())
    .filter((c) => c.projectId === betaId)
    .map((c) => c.title)
    .sort();
  eq("V06b and shows exactly that project's chats", [...(betaRail ?? [])].sort(), betaOwned);
  await s.goto(`${BASE}/projects/${alphaId}/workspace`);
  await settle(2200);
  await ensureRail();
  const alphaRail = await railTitles();
  eq("V07 the previous project's Workspace holds no foreign chat", alphaRail, ["QA Move Alpha Chat"]);

  // ── §2 steps 8-9: reload and the association is still correct ───────────────
  await s.goto(`${BASE}/workspace`);
  await settle(2000);
  await ensureRail();
  await s.reload();
  await settle(2400);
  await ensureRail();
  eq("V08a the registry survives the reload", (await chatById("qa-move-free"))?.projectId, betaId);
  eq(
    "V08b the rail groups it under the same heading after the reload",
    (await groupRows())?.find((g) => g.label === BETA)?.rows.includes("QA Move Free"),
    true,
  );
  await openRow("QA Move Free");
  eq("V08c the composer control reads the same scope", (await scopeNames())?.[0], `Project scope for this chat: ${BETA}`);

  // ── §2 search and counts follow the new association ─────────────────────────
  await setRailQ(TOKEN);
  await settle(900);
  const searched = await groupRows();
  eq(
    "V12a search spans the library and keeps each hit with its owner",
    [...(searched ?? [])].map((g) => `${g.label}=${g.rows.length}`).sort(),
    [`Normal Chats=0`, `${ALPHA}=1`, `${BETA}=1`, `${VAULT}=1`]
      .filter((x) => !x.endsWith("=0"))
      .sort(),
  );
  eq("V12b the moved chat is found under its new owner", searched?.find((g) => g.label === BETA)?.rows.includes("QA Move Free"), true);
  const betaCount = (await convs()).filter((c) => c.projectId === betaId).length;
  eq("V12c the rail count for that project equals the registry count", searched?.find((g) => g.label === BETA)?.rows.length, betaCount);
  await setRailQ("");
  await settle(900);

  // ── §2 project → project ───────────────────────────────────────────────────
  await openRow("QA Move Alpha Chat");
  await pickScope(composerTrigger, "composer scope", BETA);
  const alphaMoved = await chatById("qa-move-alpha");
  eq("V09a a project chat moves to another project", alphaMoved?.projectId, betaId);
  eq("V09b with its name denormalised too", alphaMoved?.project, BETA);
  eq("V09c still exactly three conversations", (await convs()).length, 3);
  eq("V09d its old category is gone", (await groupRows())?.some((g) => g.label === ALPHA), false);
  eq("V09e and both its chats sit under the destination", (await groupRows())?.find((g) => g.label === BETA)?.rows.length, 2);

  // ── §2 the context rail is the same write, not a second mechanism ──────────
  if (!(await openScopeMenu(contextTrigger, "context scope"))) throw new Error("context scope menu never opened");
  await clickWhere(menuItem(ALPHA), "scope item alpha from context rail");
  await settle(900);
  const backToAlpha = await chatById("qa-move-alpha");
  eq("V13a the context-rail control writes the same registry record", backToAlpha?.projectId, alphaId);
  const toast = await toastText();
  ok("V13b and says so out loud", /Moved to QA Move Alpha/.test(toast), toast);
  const afterContext = await scopeNames();
  ok("V13c the two surfaces stay distinctly named after the write", afterContext.length === 2 && new Set(afterContext).size === 2, JSON.stringify(afterContext));
  eq("V13d with no new storage key behind it", await newKeysSinceBaseline(), []);

  // ── §2 project → Unassigned ────────────────────────────────────────────────
  await openRow("QA Move Alpha Chat");
  await pickScope(composerTrigger, "composer scope", "Unassigned");
  const unassigned = await chatById("qa-move-alpha");
  eq("V10a clearing the scope clears the id", unassigned?.projectId, undefined);
  eq("V10b and the stored name", unassigned?.project, undefined);
  eq(
    "V10c it returns to Normal Chats",
    (await groupRows())?.find((g) => g.label === "Normal Chats")?.rows.includes("QA Move Alpha Chat"),
    true,
  );
  eq("V10d with both messages intact", unassigned?.messages?.map((m) => m.id), ["qa-move-alpha-u", "qa-move-alpha-a"]);

  // ── §2 an archived project's history stays readable and where it was ───────
  const vaultChat = await chatById("qa-move-vault");
  eq("V11a the archived project's chat keeps its association", vaultChat?.projectId, vaultId);
  eq(
    "V11b and is still grouped under that project, not Normal Chats",
    (await groupRows())?.find((g) => g.label === VAULT)?.rows.includes("QA Move Vault Chat"),
    true,
  );
  await openRow("QA Move Vault Chat");
  ok("V11c its messages still render", (await hasText(`QA Move Vault Chat body ${TOKEN}`)) === true, "");
  eq("V11d the scope control reports the archived owner by name", (await scopeNames())?.[0], `Project scope for this chat: ${VAULT}`);

  // ── §2 on a project Workspace the scope is a fact, not a menu ──────────────
  await s.goto(`${BASE}/projects/${betaId}/workspace`);
  await settle(2200);
  const projectScopedNames = await scopeNames();
  eq("V15a no reassignment menu is offered inside a project Workspace", projectScopedNames.length, 0);
  ok("V15b the scope is still stated as a fact", (await hasText(`Project scope: ${BETA}`)) === true, "");

  eq("V14 nothing outside the baseline keys was written all run", (await storageKeys()).sort(), baselineKeys);
  eq("V99 no app console error across the reassignment passes", s.appErrors(), []);
} catch (e) {
  ok("SUITE-EXEC", false, String(e?.message ?? e));
}

console.log(results.map(([id, pass, detail]) => `${pass ? "PASS" : "FAIL"} ${id}${detail ? ` — ${detail}` : ""}`).join("\n"));
const failed = results.filter((r) => !r[1]).length;
console.log(`SUITE-V: ${results.length - failed}/${results.length} pass`);
await s.close();
process.exit(failed ? 1 : 0);
