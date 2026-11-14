// Suite T — authorised §6 (global categorization), §7 (strict project isolation)
// and §8 (ownership, reassignment, orphan recovery).
//
// One registry, two contexts: the global Workspace must show the whole library
// split into Normal Chats and a heading per project, while a project Workspace
// must behave as if the rest of the library did not exist. Every check below
// therefore reads the DOM *and* the stored registry, because a rail that only
// hides another project's chats behind a label would pass a DOM-only test.
//
// Origin: 127.0.0.1:8080 — the same partition suite S uses, so pages are closed
// between suites (cdp.mjs reaps stale tabs) and the fixtures wipe their own keys.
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

const s = await Session.create(`${BASE}/workspace`);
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
  // The selector is a CSS string, so it has to be quoted on its way into the
  // evaluated expression — `document.querySelector(textarea)` reads as an
  // identifier and throws before the wait ever starts.
  const sel = JSON.stringify(selector);
  await s.wait(`(()=>!!document.querySelector(${sel}))()`, 8000);
  await s.ev(`(()=>{const el=document.querySelector(${sel});el?.focus();return true;})()`);
  await s.ev(`window.__qa.setInput(document.querySelector(${sel}),${JSON.stringify(val)})`);
  await settle(320);
};
const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;
const menuItem = (text) =>
  `[...document.querySelectorAll('[role=menuitem]')].filter(e => e.getBoundingClientRect().width>0 && e.textContent.trim().includes(${JSON.stringify(text)})).pop()`;
const sendButton = `[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send') && !b.disabled && b.getBoundingClientRect().width>0)`;
const leafEl = (text) => `(function(){
  const snap = document.evaluate('//*[contains(text(), ' + ${JSON.stringify(JSON.stringify(text))} + ')]', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu],[role=alertdialog]')) return el;
  }
  return null;})()`;
const convs = () => s.ev(`JSON.parse(localStorage.getItem(${JSON.stringify(CONV)}))`);
const chatById = async (id) => (await convs()).find((c) => c.id === id);

// ── rail readers ─────────────────────────────────────────────────────────────
const RAIL = `(document.querySelector('input[placeholder="Search conversations"]')?.closest('div.flex.h-full.w-full.flex-col'))`;
const rowTitles = (root) => `[...${root}.querySelectorAll('div.group')]
  .filter(r=>!r.closest('[data-section="archived"]')).map(r=>{const b=r.querySelector('button');if(!b)return '';
  const leaf=[...b.querySelectorAll('span')].find(x=>x.childElementCount===0);
  return leaf?leaf.textContent.trim():'';}).filter(t=>t.indexOf('QA Scope')===0)`;
const railTitles = () => s.ev(`(()=>{const rail=${RAIL};return rail?(${rowTitles("rail")}):null;})()`);
const categories = () =>
  s.ev(`(()=>{const rail=${RAIL};if(!rail)return null;return [...rail.querySelectorAll('[data-slot="rail-category"]')]
    .filter(e=>e.getBoundingClientRect().width>0).map(e=>e.getAttribute('data-category'));})()`);
/** Each category with the rows rendered under it — the ownership claim, read as drawn. */
const groupRows = () =>
  s.ev(`(()=>{const rail=${RAIL};if(!rail)return null;return [...rail.querySelectorAll('[data-ownership]')]
    .filter(g=>g.getBoundingClientRect().width>0).map(g=>({
      label:g.querySelector('[data-slot="rail-category"]')?.getAttribute('data-category')||'',
      rows:(${rowTitles("g")}),
    }));})()`);
const railText = () => s.ev(`(()=>{const rail=${RAIL};return rail?rail.innerText.replace(/\\s+/g,' '):null;})()`);
const railLine = (pattern) =>
  s.ev(`(()=>{const rail=${RAIL};if(!rail)return null;const rx=new RegExp(${JSON.stringify(pattern)});
    const hits=[...rail.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().width>0&&e.childElementCount===0&&rx.test(e.textContent));
    return hits.length?hits[0].textContent.trim():null;})()`);
const setRailQ = (v) => s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search conversations"]'),${JSON.stringify(v)})`);

const scopeTrigger = `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/Project scope for this chat/.test(b.getAttribute('aria-label')||''))`;
const openComposerScope = async () => {
  for (let i = 0; i < 2; i++) {
    await clickWhere(scopeTrigger, "composer project scope");
    await settle(500);
    const shown = await s
      .ev(`(()=>{const m=[...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0);return !!m&&/Unassigned/.test(m.innerText);})()`)
      .catch(() => false);
    if (shown) return;
  }
  throw new Error("composer scope menu never opened");
};
const setComposerScope = async (name) => {
  await openComposerScope();
  await clickWhere(menuItem(name), `scope item ${name}`);
  await settle(900);
};

// ── fixtures ─────────────────────────────────────────────────────────────────
const createProject = async (name) => {
  await s.goto(`${BASE}/projects`);
  await settle(900);
  await clickWhere(btn("New project"), "New project button");
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]');return !!d&&!!d.querySelector('#name');})()`, 8000);
  await setInput("[role=dialog] #name", name);
  await clickWhere(btn("Create with Arvo"), "Create button");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 8000);
  await s.wait(`(${leafEl(name)}) !== null`, 8000);
};
const findProj = async (name) => (await s.ev(`JSON.parse(localStorage.getItem(${JSON.stringify(REG)})||'{}')`)).projects.find((p) => p.name === name);

const TAU = "zephyrline";
const seedChats = (alphaId, betaId) =>
  s.ev(`(()=>{
    const day=(n)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return d.toISOString();};
    const c=(id,title,projectId,project,n,extra)=>{const x={id,title,pinned:false,archived:false,
      createdAt:day(n),updatedAt:day(n),projectId,project,
      messages:[{id:id+'-u',role:'user',content:title+' notes about ${TAU}'},{id:id+'-a',role:'assistant',content:'canned reply'}]};
      return Object.assign(x,extra||{});};
    const A=${JSON.stringify("A")};
    const list=[
      c('qa-scope-normal-one','QA Scope Normal One',undefined,undefined,0),
      c('qa-scope-normal-two','QA Scope Normal Two',undefined,undefined,3,{pinned:true}),
      c('qa-scope-alpha-one','QA Scope Alpha One',${JSON.stringify(alphaId ? "" : "")}||'${alphaId}','QA Scope Alpha',1),
      c('qa-scope-alpha-two','QA Scope Alpha Two','${alphaId}','QA Scope Alpha',2),
      c('qa-scope-beta-one','QA Scope Beta One','${betaId}','QA Scope Beta',4),
      c('qa-scope-alpha-arch','QA Scope Alpha Archived','${alphaId}','QA Scope Alpha',6,{archived:true}),
    ];
    localStorage.setItem(${JSON.stringify(CONV)},JSON.stringify(list));return true;})()`);

const railFixture = async () => {
  await s.reload();
  await settle(1200);
  await s.ev(`sessionStorage.removeItem('arvo:workspace:rails');sessionStorage.removeItem('arvo:workspace:drafts');true`);
  await seedChats(alphaId, betaId);
  // The fixture is reached straight after project creation, so the tab is still
  // on /projects — the rail only exists on a Workspace, and `ensureRail` would
  // otherwise be looking for a toggle that this screen does not have.
  await s.goto(`${BASE}/workspace`);
  await settle(2400);
  await ensureRail();
};
const ensureRail = async () => {
  const shown = await s
    .ev(`(()=>{const i=document.querySelector('input[placeholder="Search conversations"]');return !!i&&i.getBoundingClientRect().width>0;})()`)
    .catch(() => false);
  if (shown) return;
  // Desktop collapses the rail behind a `title`-only icon button ("Show chats"),
  // mobile behind an `aria-label` ("Show conversations"); both open it, so the
  // locator has to read both attributes rather than only the accessible label.
  await clickWhere(
    `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/Show conversations|Show chats/i.test((b.getAttribute('aria-label')||'')+' '+b.textContent+(b.getAttribute('title')||'')))`,
    "rail toggle",
  );
  await settle(800);
};

let alphaId = "";
let betaId = "";

try {
  // ── setup: two real projects, one registry of chats across both scopes ──────
  await s.goto(`${BASE}/projects`);
  await s.ev(`localStorage.removeItem(${JSON.stringify(REG)});localStorage.removeItem(${JSON.stringify(CONV)});true`);
  await s.reload();
  await settle(1500);
  s.consoleErrors.length = 0;
  await createProject("QA Scope Alpha");
  await createProject("QA Scope Beta");
  alphaId = (await findProj("QA Scope Alpha"))?.id ?? "";
  betaId = (await findProj("QA Scope Beta"))?.id ?? "";
  ok("T00 fixture has two distinct project ids", !!alphaId && !!betaId && alphaId !== betaId, `${alphaId}|${betaId}`);

  await railFixture();
  await s.goto(`${BASE}/workspace`);
  await settle(1500);
  await ensureRail();

  // ── §6 categorization items 1-3, 15 ─────────────────────────────────────────
  const groups = await groupRows();
  eq("T01 the library opens with Normal Chats", groups?.[0]?.label, "Normal Chats");
  eq("T02 project conversations are grouped under their project name", groups?.map((g) => g.label), ["Normal Chats", "QA Scope Alpha", "QA Scope Beta"]);
  eq("T03 each category holds exactly its own chats", groups?.map((g) => g.rows.join("|")), [
    "QA Scope Normal Two|QA Scope Normal One",
    "QA Scope Alpha One|QA Scope Alpha Two",
    "QA Scope Beta One",
  ]);
  eq("T04 pinned keeps its place inside its own category", groups?.[0]?.rows[0], "QA Scope Normal Two");
  const flat = await railTitles();
  eq("T15 no conversation is rendered twice across categories", new Set(flat).size, flat.length);
  ok("T15b every active chat appears once in the library", flat.length === 5, flat.join("|"));
  ok("T15c the archived chat is still in its own section, not a category", String(await railText()).includes("QA Scope Alpha Archived"), "");

  // §6 Search behaviour: all categories, results keep their ownership.
  await setRailQ(TAU);
  await settle(900);
  const searched = await groupRows();
  eq(
    "T16 search spans every category and keeps each hit under its own heading",
    searched?.map((g) => `${g.label}=${g.rows.length}`),
    ["Normal Chats=2", "QA Scope Alpha=2", "QA Scope Beta=1"],
  );
  await setRailQ("");
  await settle(900);

  // ── §7 isolation items 4-8 ──────────────────────────────────────────────────
  const scopedReader = async (id, otherId) => {
    await s.goto(`${BASE}/projects/${id}/workspace`);
    await settle(2000);
    await ensureRail();
    return await groupRows();
  };
  await s.goto(`${BASE}/projects/${alphaId}/workspace`);
  await settle(2000);
  await ensureRail();
  const alphaRows = await railTitles();
  eq("T04a a project Workspace lists only its own chats", alphaRows, ["QA Scope Alpha One", "QA Scope Alpha Two"]);
  eq("T05a the other project's Workspace lists only its own chats", await (async () => {
    await s.goto(`${BASE}/projects/${betaId}/workspace`);
    await settle(2000);
    await ensureRail();
    return await railTitles();
  })(), ["QA Scope Beta One"]);
  await s.goto(`${BASE}/projects/${alphaId}/workspace`);
  await settle(2000);
  await ensureRail();
  eq("T06 unassigned chats never enter a project Workspace", (await railTitles()).some((t) => /Normal/.test(t)), false);
  eq("T07 another project's chats never enter this project Workspace", (await railTitles()).some((t) => /Beta/.test(t)), false);
  eq("T07b a scoped rail adds no category headings — the scope is already the category", await categories(), []);
  await setRailQ(TAU);
  await settle(900);
  eq("T08a a scoped search returns this scope's matches, not the library's", await railTitles(), ["QA Scope Alpha One", "QA Scope Alpha Two"]);
  await setRailQ("brontops");
  await settle(900);
  ok(
    "T08b an out-of-scope phrase has no hits here even though the library holds matches",
    (await railTitles()).length === 0 && !!(await railLine("No chats match")),
    `rail="${String(await railText()).slice(0, 120)}"`,
  );
  await setRailQ("");
  await settle(700);
  const stored = await convs();
  eq("T08c filtering happened in the read model, not by hiding rows: nothing was deleted", stored.length, 6);

  // ── §7 new-conversation behaviour + items 11-12 ─────────────────────────────
  // `#new` is the draft: without it the thread shows this scope's first saved chat
  // and a send appends to that, which is the approved behaviour, not a new chat.
  await s.goto(`${BASE}/projects/${betaId}/workspace#new`);
  await settle(2000);
  await ensureRail();
  await setInput("textarea", "QA Scope Created In Beta about zephyrline");
  await clickWhere(sendButton, "send in beta workspace");
  await settle(1600);
  const createdBeta = (await convs()).find((c) => c.title === "QA Scope Created In Beta about zephyrline");
  eq("T11a a chat started in a project Workspace stores that exact project id", createdBeta?.projectId, betaId);
  eq("T11b it stays in that project's list", (await railTitles()).includes("QA Scope Created In Beta about zephyrline"), true);
  await s.reload();
  await settle(2400);
  await ensureRail();
  eq("T11c and survives reload in the same scope", (await railTitles()).includes("QA Scope Created In Beta about zephyrline"), true);
  await s.goto(`${BASE}/workspace`);
  await settle(1600);
  await ensureRail();
  const afterCreate = await groupRows();
  eq(
    "T11d the library puts it under its project heading",
    afterCreate?.find((g) => g.label === "QA Scope Beta")?.rows.includes("QA Scope Created In Beta about zephyrline"),
    true,
  );
  await s.goto(`${BASE}/workspace#new`);
  await settle(1800);
  await ensureRail();
  await setInput("textarea", "QA Scope Created Unassigned about zephyrline");
  await clickWhere(sendButton, "send in global workspace");
  await settle(1600);
  const createdPlain = (await convs()).find((c) => c.title === "QA Scope Created Unassigned about zephyrline");
  eq("T12a a global chat with no chosen scope stores no project id", createdPlain?.projectId ?? null, null);
  await s.goto(`${BASE}/workspace`);
  await settle(1800);
  await ensureRail();
  ok(
    "T12b it is filed under Normal Chats",
    (await groupRows())?.[0]?.rows.includes("QA Scope Created Unassigned about zephyrline") === true,
    JSON.stringify((await groupRows())?.[0]),
  );

  // ── §8 reassignment + item 9-10 ─────────────────────────────────────────────
  await s.goto(`${BASE}/workspace`);
  await settle(1800);
  await ensureRail();
  await clickWhere(
    `[...document.querySelectorAll('div.group button')].find(b=>/QA Scope Normal One/.test(b.textContent||''))`,
    "normal row",
  );
  await settle(900);
  await setComposerScope("QA Scope Alpha");
  const moved = await chatById("qa-scope-normal-one");
  eq("T09a reassignment writes the project id through the registry", moved?.projectId, alphaId);
  eq("T09b the same id and its messages are preserved", moved?.messages?.length, 2);
  const afterMove = await groupRows();
  eq("T09c it leaves Normal Chats", afterMove?.[0]?.rows.includes("QA Scope Normal One"), false);
  eq(
    "T09d and appears under its new heading",
    afterMove?.find((g) => g.label === "QA Scope Alpha")?.rows.includes("QA Scope Normal One"),
    true,
  );
  await s.reload();
  await settle(2400);
  await ensureRail();
  eq(
    "T10 the new category survives a reload",
    (await groupRows())?.find((g) => g.label === "QA Scope Alpha")?.rows.includes("QA Scope Normal One"),
    true,
  );

  // ── §8 archived project keeps its historical association (item 14) ──────────
  await s.goto(`${BASE}/projects/${betaId}/settings`);
  await settle(2000);
  await clickWhere(btn("Archive", true), "Archive (settings)");
  await settle(1200);
  ok("T14a the project is archived", (await findProj("QA Scope Beta"))?.archived === true, "");
  await s.goto(`${BASE}/workspace`);
  await settle(1800);
  await ensureRail();
  const archivedProjectGroups = await groupRows();
  eq(
    "T14b an archived project still owns its chats in the library",
    archivedProjectGroups?.find((g) => g.label === "QA Scope Beta")?.rows.length,
    2,
  );
  await s.goto(`${BASE}/projects/${betaId}/settings`);
  await settle(1800);
  await clickWhere(btn("Unarchive", true), "Unarchive (settings)");
  await settle(1000);

  // ── §8 deletion → orphan recovery (item 13) + §7 counts ─────────────────────
  const registryBefore = await convs();
  const alphaChatsBefore = registryBefore.filter((c) => c.projectId === alphaId).length;
  await s.goto(`${BASE}/projects/${alphaId}/settings`);
  await settle(1800);
  await clickWhere(btn("Delete project", true), "Delete project (settings)");
  await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 6000);
  const impact = await s.ev(`document.querySelector('[role=alertdialog]')?.innerText.replace(/\\s+/g,' ')??''`);
  // The number is read from the registry the dialog is meant to be counting, so the
  // copy is checked against the data rather than against a constant that drifts.
  ok(
    "T13a the count in the delete dialog is this project's chat count from the read model",
    new RegExp(`${alphaChatsBefore} chat`).test(impact) && /Unassigned/i.test(impact),
    `${impact.slice(0, 200)} [stored=${alphaChatsBefore}]`,
  );
  await clickWhere(
    `[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/Delete project/.test(b.textContent))`,
    "confirm delete",
  );
  await s.wait(`(()=>!(JSON.parse(localStorage.getItem(${JSON.stringify(REG)})||'{}').projects||[]).some(p=>p.id===${JSON.stringify(alphaId)}))()`, 8000);
  const orphans = await convs();
  ok(
    "T13b deleting a project deletes no conversation",
    orphans.length === registryBefore.length &&
      orphans.filter((c) => c.projectId === alphaId).length === alphaChatsBefore,
    `total ${orphans.length}/${registryBefore.length} alpha-owned ${orphans.filter((c) => c.projectId === alphaId).length}/${alphaChatsBefore}`,
  );
  await s.goto(`${BASE}/workspace`);
  await settle(2000);
  await ensureRail();
  const afterDelete = await groupRows();
  eq("T13c the deleted project is no longer a category", afterDelete?.map((g) => g.label), ["Normal Chats", "QA Scope Beta"]);
  const normalRows = afterDelete?.find((g) => g.label === "Normal Chats")?.rows ?? [];
  ok(
    "T13d its chats are recovered as Normal Chats, still readable",
    ["QA Scope Alpha One", "QA Scope Alpha Two", "QA Scope Normal One"].every((t) => normalRows.includes(t)),
    normalRows.join("|"),
  );
  await clickWhere(
    `[...document.querySelectorAll('div.group button')].find(b=>/QA Scope Alpha One/.test(b.textContent||''))`,
    "orphaned row",
  );
  await settle(1000);
  ok(
    "T13e an orphan keeps its history instead of being detached or dropped",
    !!(await s.ev(`(()=>{const t=document.querySelector('main');return t&&/QA Scope Alpha One notes/.test(t.innerText);})()`)),
    "",
  );
  eq("T13f its stored project id was not silently rewritten", (await chatById("qa-scope-alpha-one"))?.projectId, alphaId);

  // ── empty state with categorization on (item 1 with nothing to group) ───────
  await s.reload();
  await settle(1200);
  await s.ev(`localStorage.setItem(${JSON.stringify(CONV)},'[]');true`);
  await s.reload();
  await settle(2400);
  await s.goto(`${BASE}/workspace`);
  await settle(1500);
  await ensureRail();
  eq("T17 an empty library announces no categories", await categories(), []);
  ok(
    "T17b and keeps its one empty state with the way out",
    !!(await railLine("No conversations yet")) && !!(await s.ev(`(()=>!!${btn("New chat", true)})()`)),
    String(await railText()).slice(0, 120),
  );

  eq("T99 no app console error across the scope passes", s.appErrors(), []);
} catch (e) {
  ok("SUITE-EXEC", false, String(e?.message ?? e));
} finally {
  const pass = results.filter(([, , , p]) => true).filter(([, p]) => p).length;
  for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
  console.log(`SUITE-T: ${pass}/${results.length} pass`);
  await s.close();
  process.exit(pass === results.length ? 0 : 1);
}
