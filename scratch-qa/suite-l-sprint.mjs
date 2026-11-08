// Suite L — FINAL CORE COMPLETION SPRINT, Group A (correctness & data safety).
// Written FIRST (TDD RED): every assertion below is expected to FAIL on the
// pre-sprint tree and must pass after the matching fix. Assertions target
// behaviour read from the page and from arvo:project-registry — never a number
// typed into this file.
//   L1 (#141/A1) the Agents read model resolves assigned tasks, knowledge and
//      memory against the canonical registry instead of the retired legacy
//      flat keys, and stops writing those keys back on mount.
//   L2 (#142/A2) an entity write that cannot persist surfaces the honest
//      storage-failure notice and leaves the document untouched — today the
//      registry commit's error branch returns false in silence.
//   L3 (#143/A3) project-scoped Activity shows only this project's records; a
//      record with no project must not leak into every project, while a
//      universal agent's own events stay legitimately project-less.
//   L4 (#144/A4) the notifications feed makes no claim that Arvo deployed,
//      built, researched or drafted anything, and says the feed is illustrative.
//   L5 (#145/A5) the assessments a project surface prints — health verdict,
//      stage, resume line, recency — are derived from the board, not read from
//      the static mock fields every project is created with and no code ever
//      updates. The skills screen declares its figures sample data.
//   L6 (#146/A6) everywhere this build speaks with a "model", the reader is
//      told the reply is canned local text: the Workspace thread, the command
//      palette's chat preview, and the /assistant screen and its metadata.
//   L7 (#147/A7) the destructive contract is the same from every surface: the
//      Settings danger zone states where the project's data goes, archive
//      really keeps it, and a completed delete reports as a success.
//   L8 (#153/C1) no control claims a result it cannot produce: the shell
//      context menu and the sidebar create menu either perform their write or
//      are gone, the palette lists no deploy/PRD/upload action the build lacks,
//      the sample screens render no control that goes nowhere, and the Forge
//      clipboard button reports the real clipboard outcome.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
const cleanErrs = () => s.appErrors();

const FAIL_COPY = "Couldn't save";

const s = await Session.create(`${BASE}/projects`);

const REG = `JSON.parse(localStorage.getItem('arvo:project-registry')||'null')`;
const reg = async () => (await s.ev(REG));
const toastText = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
const bodyText = () => s.ev(`document.body.innerText`);

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el || el.getBoundingClientRect().width===0) return null;
  el.scrollIntoView({block:'center', behavior:'instant'});
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);

const at = async (predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) return pt;
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await settle(150);
  }
};

const clickWhere = async (predicate, what, waitMs = 8000) => {
  const pt = await at(predicate, what, waitMs);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
  await settle(450);
};

const btnByLabel = (label) =>
  `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && (b.getAttribute('aria-label')||'')===${JSON.stringify(label)})`;

const menuEntry = (text) =>
  `[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')].filter(e=>e.getBoundingClientRect().width>0 && e.textContent.trim()===${JSON.stringify(text)}).pop()`;

/** One dialog = the open sheet; portal zombies keep detached nodes around. */
const dialogText = () => s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].filter(x=>x.getBoundingClientRect().width>0);
  return d.length ? d[d.length-1].innerText : ''})()`);

const DAY = 86400000;
const iso = (daysAgo = 0) => new Date(Date.now() - daysAgo * DAY).toISOString();
/** Task due dates are date-only strings (`YYYY-MM-DD`), the shape the board writes. */
const dueYesterday = new Date(Date.now() - DAY).toISOString().slice(0, 10);

/** Canonical-registry fixture: everything the Agents surface must resolve lives
 *  in arvo:project-registry only. Legacy flat keys are deliberately absent. */
const seedFixture = () => s.ev(`(() => {
  const stamp = ${JSON.stringify(iso())};
  const old = ${JSON.stringify(iso(3))};
  const task = (id, projectId, title, status, at = stamp, dueDate) => ({ id, projectId, title, description: "", status,
    priority: "MEDIUM", dueDate, createdAt: at, updatedAt: at, completedAt: status === "DONE" ? at : null, order: 0 });
  const doc = (id, projectId, title) => ({ id, projectId, title, content: "body", type: "DOCUMENT",
    description: "", createdAt: stamp, updatedAt: stamp, pinned: false, tags: [] });
  const mem = (id, projectId, title) => ({ id, projectId, title, content: "remembered", type: "FACT",
    importance: "MEDIUM", status: "ACTIVE", confidence: "MEDIUM", pinned: false, source: "USER",
    tags: [], createdAt: stamp, updatedAt: stamp, lastConfirmedAt: stamp });
  const agent = (o) => ({ id: o.id, name: o.name, description: o.desc || "", scope: o.scope, projectId: o.projectId,
    role: "Development", specialization: "sprint", status: o.status || "active", icon: "code",
    capabilities: [], skills: [], assignedTaskIds: o.tasks || [], knowledgeAccess: o.docs || [],
    memoryAccess: o.mems || [], activity: [{ id: o.id + "-av1", kind: "config", text: o.event, at: stamp }],
    createdAt: stamp, updatedAt: stamp, lastActiveAt: stamp });
  const meta = (id, name, extra) => Object.assign({ id, name, description: name + " description", progress: 0, status: "active",
    health: "healthy", updatedAt: "today", lastOpened: "just now", lastAiActivity: "—", aiActive: false,
    icon: "🧪", pinned: false, category: "product", visibility: "private", createdAt: stamp,
    velocity: 0, stage: "Build", currentTask: "n/a", resumeAction: "Continue", eta: "—" }, extra || {});
  const project = (id, name, entities, extra) => Object.assign(meta(id, name, extra), {
    tasks: entities.tasks, documents: entities.docs, memories: entities.mems,
    agents: entities.agents, sprints: [], milestones: [], integrations: [] });
  localStorage.clear();
  const registry = {
    version: 1,
    projects: [
      project("qa-L1", "QA Sprint One", {
        tasks: [task("lt1", "qa-L1", "Registry-only task", "TODO")],
        docs: [doc("ld1", "qa-L1", "Registry-only doc")],
        mems: [mem("lm1", "qa-L1", "Registry-only memory")],
        agents: [agent({ id: "lagent1", name: "Sprint Agent QAL", scope: "project", projectId: "qa-L1",
          event: "Sprint agent config event", tasks: ["lt1"], docs: ["ld1"], mems: ["lm1"] })],
      }),
      project("qa-L2", "QA Sprint Two", {
        // DONE so it carries a completedAt: only completed tasks emit activity.
        tasks: [task("lt2", "qa-L2", "Other project task", "DONE")],
        docs: [], mems: [],
        agents: [agent({ id: "lagent2", name: "Second Sprint Agent", scope: "project", projectId: "qa-L2",
          event: "Second agent config event" })],
      }),
      // L5 fixtures. Every stored assessment field is deliberately loud and
      // wrong for its own board, so a surface that reads the field instead of
      // deriving from the data cannot pass.
      project("qa-L5a", "QAL Risk Project", {
        tasks: [task("lt5a", "qa-L5a", "Overdue risk task", "TODO", old, ${JSON.stringify(dueYesterday)})],
        docs: [], mems: [], agents: [],
      }, { createdAt: old, health: "healthy", stage: "Discovery", resumeAction: "Continue", eta: "—" }),
      project("qa-L5b", "QAL Clear Project", {
        tasks: [task("lt5b", "qa-L5b", "Finished clear task", "DONE")],
        docs: [], mems: [], agents: [],
      }, { createdAt: old, health: "risk", stage: "Discovery", resumeAction: "Deploy Project" }),
      project("qa-L5c", "QAL Empty Project", {
        tasks: [], docs: [], mems: [], agents: [],
      }, { pinned: true, health: "healthy", stage: "Reviewing", resumeAction: "Deploy Project", eta: "45m" }),
    ],
    universalAgents: [agent({ id: "luniv", name: "Universal QA Agent", scope: "universal",
      event: "Universal agent config event" })],
    orphans: {
      // A record whose project was deleted keeps its dead id; a record with no
      // project id at all must never claim a place in every project's feed.
      tasks: [task("lt3", "qa-ghost", "Ghost project task", "DONE")],
      documents: [doc("lo1", "", "Project-less doc")],
      memories: [],
      agents: [],
    },
  };
  localStorage.setItem("arvo:project-registry", JSON.stringify(registry));
  return true;
})()`);

const openAgentSheet = async (name = "Sprint Agent QAL") => {
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && (b.getAttribute('aria-label')||'').indexOf(${JSON.stringify(name)})===0)`, `agent row ${name}`);
  await s.wait(`(()=>{const t=[...document.querySelectorAll('[role=dialog]')].filter(x=>x.getBoundingClientRect().width>0).map(x=>x.innerText).join('');return t.indexOf(${JSON.stringify(name)})>=0})()`, 8000).catch(() => false);
  return dialogText();
};

try {
  const mainText = async () => (await s.ev(`(()=>{const m=document.querySelector('main');return (m||document.body).innerText})()`)).toLowerCase();
  const key = async (k, code, vk, modifiers = 0, text) => {
    await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
    if (text) await s.send("Input.dispatchKeyEvent", { type: "char", key: k, code, windowsVirtualKeyCode: vk, modifiers, text });
    await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers });
  };
  const btnText = (label) => clickWhere(`[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>0 && e.textContent.trim()===${JSON.stringify(label)})`, label);
  if (!process.argv.includes('--closure')) {
  // ─────────────────────────── L1 · A1 registry-backed agent links ─────────
  await seedFixture();
  await s.goto(`${BASE}/agents`);
  await settle();

  const roster = await reg();
  ok("L1a fixture registry readable", !!roster && roster.projects.length === 5, `projects=${roster?.projects?.length}`);

  const directory = await bodyText();
  ok("L1b Sprint Agent QAL listed", directory.includes("Sprint Agent QAL"), directory.slice(0, 80));
  const rowText = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>0 && (x.getAttribute('aria-label')||'').indexOf('Sprint Agent QAL')===0);return b?b.innerText:''})()`).then((t) => t.toLowerCase());
  ok("L1c directory row counts the registry task", rowText.includes("1 open") && rowText.includes("0 done"), rowText.replace(/\n/g, " | "));
  ok("L1d legacy flat keys stay unwritten", !(await s.ev(`!!localStorage.getItem('arvo:tasks') || !!localStorage.getItem('arvo:knowledge') || !!localStorage.getItem('arvo:memory')`)), `tasks=${await s.ev(`!!localStorage.getItem('arvo:tasks')`)} knowledge=${await s.ev(`!!localStorage.getItem('arvo:knowledge')`)} memory=${await s.ev(`!!localStorage.getItem('arvo:memory')`)}`);

  const sheet = await openAgentSheet();
  ok("L1e detail sheet Current work shows the registry task", sheet.includes("Registry-only task"), sheet.slice(0, 120));
  ok("L1f detail sheet lists the registry knowledge", sheet.includes("Registry-only doc"), "");
  ok("L1g detail sheet lists the registry memory", sheet.includes("Registry-only memory"), "");
  ok("L1h linked-task count is exactly the assigned one", (sheet.match(/Registry-only task/g) || []).length === 1, `count=${(sheet.match(/Registry-only task/g) || []).length}`);
  ok("L1i assignment copy unchanged", sheet.includes("the agent is assigned by reference"), "");

  // close the sheet without touching data
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await settle(500);

  // ─────────────────────── L2 · A2 honest write-failure path ───────────────
  const beforePause = await reg();
  const statusBefore = beforePause.projects[0].agents[0].status;
  await s.ev(`window.__qaLset = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v) {
      if (k === 'arvo:project-registry') { throw new DOMException('quota exceeded', 'QuotaExceededPath'); }
      return window.__qaLset.call(this, k, v);
    }; true`);
  await clickWhere(btnByLabel(`Pause ${"Sprint Agent QAL"}`), "Pause agent");
  const failToast = await toastText();
  ok("L2a blocked registry write surfaces the storage notice", failToast.includes(FAIL_COPY), `toast="${failToast}"`);
  ok("L2b failure is not reported as a success", !/agent paused|paused agent|updated/i.test(failToast), `toast="${failToast}"`);
  const afterFail = await reg();
  ok("L2c document unchanged (write-first)", afterFail.projects[0].agents[0].status === statusBefore, `status=${afterFail.projects[0].agents[0].status}`);
  ok("L2d no console error from the guarded write", cleanErrs().length === 0, cleanErrs().join(" | ").slice(0, 200));

  await s.ev(`Storage.prototype.setItem = window.__qaLset; true`);
  await s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].forEach(t=>t.remove()); true`);
  await clickWhere(btnByLabel(`Pause ${"Sprint Agent QAL"}`), "Pause agent (unpatched)");
  const afterOk = await reg();
  ok("L2e same write succeeds once storage works (positive control)", afterOk.projects[0].agents[0].status === "paused", `status=${afterOk.projects[0].agents[0].status}`);
  ok("L2f success path shows no failure notice", !(await toastText()).includes(FAIL_COPY), `toast="${await toastText()}"`);

  // ─────────────────── L3 · A3 project scoping of activity feed ────────────
  await s.goto(`${BASE}/projects/qa-L2/activity`);
  await settle();
  const l2Text = await bodyText();
  ok("L3a own project task visible", l2Text.includes("Other project task"), l2Text.slice(0, 80));
  ok("L3b dead-project task stays out of this project", !l2Text.includes("Ghost project task"), "");
  ok("L3c project-less record does not leak into every project", !l2Text.includes("Project-less doc"), "");
  ok("L3d universal agent event stays visible", l2Text.includes("Universal agent config event"), "");

  await s.goto(`${BASE}/inbox`);
  await settle();
  const inboxText = await bodyText();
  ok("L3e global feed still shows the project-less record", inboxText.includes("Project-less doc"), inboxText.slice(0, 80));
  ok("L3f global feed shows the dead-project record", inboxText.includes("Ghost project task"), "");

  // ─────────────────── L4 · A4 notifications make no false claims ──────────
  await s.ev(`localStorage.clear(); true`);
  await s.goto(`${BASE}/notifications`);
  await settle();
  const feedText = (await s.ev(`(()=>{const m=document.querySelector('main');return (m||document.body).innerText})()`)).toLowerCase();
  const claims = ["deployment succeeded", "shipped to production", "prd", "research completed", "preview built", "documentation generated", "workspace is live"];
  const hitClaims = claims.filter((c) => feedText.includes(c));
  ok("L4a no fabricated completion claim in the feed", hitClaims.length === 0, `claims="${hitClaims.join(", ")}"`);
  ok("L4b feed declares itself illustrative", /illustrative|sample|example|demo/.test(feedText), feedText.slice(0, 120));
  ok("L4c feed still functional (rows render)", (await s.ev(`document.querySelectorAll('main button, main a').length`)) > 3, `controls=${await s.ev(`document.querySelectorAll('main button, main a').length`)}`);

  // ──────────────── L5 · A5 assessments derive from the board ──────────────
  await seedFixture();

  const mainText = async () => (await s.ev(`(()=>{const m=document.querySelector('main');return (m||document.body).innerText})()`)).toLowerCase();
  /** The verdict badge is the only node whose whole text is a health label. */
  const healthBadge = () => s.ev(`(()=>{const want=['Healthy','Attention','At risk'];
    return [...document.querySelectorAll('main span,main div,main p')]
      .filter(e=>e.getBoundingClientRect().width>0 && want.indexOf(e.textContent.trim())>=0)
      .map(e=>e.textContent.trim()).join(',')})()`);

  await s.goto(`${BASE}/projects/qa-L5a`);
  await settle();
  const riskBadge = await healthBadge();
  ok("L5a overdue open task reads At risk", riskBadge.includes("At risk"), `badge="${riskBadge}"`);

  await s.goto(`${BASE}/projects/qa-L5b`);
  await settle();
  const clearBadge = await healthBadge();
  ok("L5b closed board with nothing pending reads Healthy", clearBadge.includes("Healthy"), `badge="${clearBadge}"`);

  await s.goto(`${BASE}/projects/qa-L5c`);
  await settle();
  const emptyBadge = await healthBadge();
  ok("L5c a board with no tracked work carries no verdict", emptyBadge === "", `badge="${emptyBadge}"`);
  const emptyText = await mainText();
  ok("L5d stage derives from the board, not the stored label", !/reviewing/.test(emptyText) && /discovery/.test(emptyText), `reviewing=${/reviewing/.test(emptyText)} discovery=${/discovery/.test(emptyText)}`);

  await s.goto(`${BASE}/home`);
  await settle();
  const homeText = await mainText();
  ok("L5e no card claims a deploy action the product lacks", !/deploy/.test(homeText), `deploy=${/deploy/.test(homeText)}`);
  ok("L5f no card repeats the frozen recency literal", !/opened just now/.test(homeText), `opened=${/opened just now/.test(homeText)}`);

  await s.goto(`${BASE}/projects`);
  await settle();
  const galleryText = await mainText();
  /** One card's own recency line — the page-wide read cannot tell which project leaked. */
  const updatedLine = (name) => s.ev(`(() => {
    const cards=[...document.querySelectorAll('a,div,button')].filter(e=>e.getBoundingClientRect().width>0
      && (e.innerText||'').indexOf(${JSON.stringify(name)})>=0 && /Updated/.test(e.innerText||''));
    cards.sort((a,b)=>a.innerText.length-b.innerText.length);
    if(!cards.length) return 'NO CARD';
    const m=cards[0].innerText.match(/Updated[^\\n]*/);
    return m ? m[0].toLowerCase() : 'NO UPDATED LINE';
  })()`);
  const riskLine = await updatedLine("QAL Risk Project");
  ok("L5g gallery recency reads only this project's changes", riskLine.includes("3d ago"), `risk="${riskLine}" clear="${await updatedLine("QAL Clear Project")}"`);
  const clearLine = await updatedLine("QAL Clear Project");
  // qa-L5b was created 3 days ago but its board changed after that, so the card
  // must have left the creation stamp behind. Deliberately not "== just now":
  // the suite's own navigations can cross the minute boundary.
  ok("L5g2 recency follows a change newer than creation", /updated/.test(clearLine) && !/3d ago/.test(clearLine), `clear="${clearLine}"`);
  const names = ["QA Sprint One", "QA Sprint Two", "QAL Risk Project", "QAL Clear Project", "QAL Empty Project"];
  ok("L5h every project still renders in the gallery", names.every((n) => galleryText.includes(n.toLowerCase())), names.filter((n) => !galleryText.includes(n.toLowerCase())).join(","));

  await s.goto(`${BASE}/skills`);
  await settle();
  const skillsText = await mainText();
  ok("L5i skills screen declares its figures are sample data", /sample|illustrative/.test(skillsText), skillsText.slice(0, 100));

  // ──────────────── L6 · A6 mock AI says so where it speaks ─────────────────
  await seedFixture();
  const chatStamp = iso();
  await s.ev(`(() => { localStorage.setItem('arvo:conversations', JSON.stringify([{
    id: 'qa-l6', title: 'QAL L6 Chat', pinned: false, updatedAt: ${JSON.stringify(chatStamp)},
    createdAt: ${JSON.stringify(chatStamp)}, model: 'arvo-1.0', preview: 'Drafting a PRD now.',
    messages: [
      { id: 'ql6u', role: 'user', content: 'Draft a PRD', createdAt: ${JSON.stringify(chatStamp)} },
      { id: 'ql6a', role: 'assistant', content: 'Drafting a PRD now. I will cover problem, users and goals.',
        createdAt: ${JSON.stringify(chatStamp)} }]}])); return true })()`);

  const MOCK_AI = /canned|local mock|not connected to a model|no model is connected|generated locally/i;
  await s.goto(`${BASE}/workspace#qa-l6`);
  await settle();
  const threadText = await mainText();
  ok("L6a a workspace reply states it came from canned local text", MOCK_AI.test(threadText), threadText.match(/[^.\n]{0,90}(canned|mock|no model)[^.\n]{0,60}/)?.[0] ?? "no such sentence");
  ok("L6b the workspace claims no live model behind the reply", !/powered by|connected to your workspace/i.test(threadText), `powered=${/powered by/i.test(threadText)}`);

  const key = async (k, code, vk, modifiers = 0, text) => {
    await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
    if (text) await s.send("Input.dispatchKeyEvent", { type: "char", key: k, code, windowsVirtualKeyCode: vk, modifiers, text });
    await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers });
  };
  await key("k", "KeyK", 75, 2);
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('input[placeholder^="Search anything"]');})()`, 8000);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input[placeholder^="Search anything"]'),'QAL L6 Chat')`);
  await s.wait(`(()=>{const a=document.querySelector('[role=dialog] aside'); return !!a && (a.innerText||'').indexOf('QAL L6 Chat')>=0})()`, 6000).catch(() => false);
  const previewText = (await s.ev(`(()=>{const a=[...document.querySelectorAll('[role=dialog] aside')].find(x=>(x.innerText||'').indexOf('QAL L6 Chat')>=0);return a?a.innerText:''})()`)).toLowerCase();
  ok("L6c palette chat preview names no model that never ran", !/model:/.test(previewText), `preview="${previewText.replace(/\n/g, " | ").slice(0, 160)}"`);
  ok("L6d palette chat preview marks the reply as mock", MOCK_AI.test(previewText), `preview="${previewText.replace(/\n/g, " | ").slice(0, 160)}"`);
  await key("Escape", "Escape", 27);
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 4000).catch(() => {});

  await s.goto(`${BASE}/assistant`);
  await settle();
  const assistantText = await mainText();
  ok("L6e the assistant screen declares its thread is a sample", MOCK_AI.test(assistantText) || /sample conversation|illustrative/.test(assistantText), assistantText.match(/[^.\n]{0,90}(sample|canned|mock|illustrative)[^.\n]{0,60}/)?.[0] ?? "no such sentence");
  ok("L6f no online/connected badge implies a live agent", !/powered by|connected to your workspace/i.test(assistantText) && !/\bonline\b/.test(assistantText), `online=${/\bonline\b/.test(assistantText)} connected=${/connected to your workspace/i.test(assistantText)}`);
  const assistantMeta = await s.ev(`[document.title, document.querySelector('meta[name=description]')?.content||''].join(' | ')`);
  ok("L6g route metadata promises no agent chat", !/chat with the arvo agent/i.test(assistantMeta), assistantMeta.toLowerCase().slice(0, 140));

  // ──────────────── L7 · A7 one honest destructive contract ─────────────────
  await seedFixture();
  const btnText = (label) => clickWhere(`[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>0 && e.textContent.trim()===${JSON.stringify(label)})`, label);
  const alertText = () => s.ev(`(()=>{const d=[...document.querySelectorAll('[role=alertdialog]')].filter(x=>x.getBoundingClientRect().width>0);
    return (d.length?d[d.length-1].innerText:'').toLowerCase()})()`);
  const toastKinds = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>(t.getAttribute('data-type')||'?')+':'+t.textContent.trim()).join(' | ')`);

  await s.goto(`${BASE}/projects/qa-L1/settings`);
  await settle();
  await btnText("Delete project");
  await s.wait(`(()=>[...document.querySelectorAll('[role=alertdialog]')].some(x=>x.getBoundingClientRect().width>0))()`, 6000).catch(() => false);
  const deleteAlert = await alertText();
  ok("L7a Settings delete dialog says where the project's data goes", /unassigned|nothing else is stored/.test(deleteAlert), deleteAlert.slice(0, 180));
  await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>b.textContent.trim()==='Cancel')`, "cancel delete");
  await s.wait(`(()=>!document.querySelector('[role=alertdialog]'))()`, 5000).catch(() => {});

  await btnText("Archive");
  await s.wait(`(()=>{const p=((${REG}).projects||[]).find(x=>x.id==='qa-L1'); return !!p && p.archived===true})()`, 6000).catch(() => false);
  const archivedRecord = await s.ev(`(()=>{const p=((${REG}).projects||[]).find(x=>x.id==='qa-L1');
    return p ? 'archived='+p.archived+' tasks='+p.tasks.length : 'gone'})()`);
  ok("L7b archive really keeps the project and its data", archivedRecord === "archived=true tasks=1", archivedRecord);
  await s.goto(`${BASE}/projects`);
  await settle();
  // The hero tile above the toolbar carries the same label; the toolbar tab is last.
  await clickWhere(`[...document.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().width>0 && e.textContent.trim().indexOf('Archived')===0).pop()`, "Archived filter tab");
  const archivedGallery = await mainText();
  ok("L7c an archived project stays findable under Archived", archivedGallery.includes("qa sprint one"), archivedGallery.slice(-140).replace(/\n/g, " · "));
  await s.goto(`${BASE}/projects/qa-L1/settings`);
  await settle();
  await btnText("Unarchive");
  await s.wait(`(()=>{const p=((${REG}).projects||[]).find(x=>x.id==='qa-L1'); return !!p && p.archived!==true})()`, 6000).catch(() => false);
  ok("L7d unarchive restores the project", await s.ev(`(()=>{const p=((${REG}).projects||[]).find(x=>x.id==='qa-L1'); return !!p && p.archived!==true})()`), "flag back");

  await s.goto(`${BASE}/projects/qa-L5c/settings`);
  await settle();
  await btnText("Delete project");
  await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/Delete project/.test(b.textContent))`, "confirm delete (settings)");
  await s.wait(`(()=>!((${REG}).projects||[]).some(p=>p.id==='qa-L5c'))()`, 6000).catch(() => false);
  const kinds = (await toastKinds()).toLowerCase();
  ok("L7e a successful delete is not announced as an error", kinds.includes("success") && kinds.includes("deleted"), kinds);

  } else {
    console.log('SCOPE: closure only (L8–L11); L1–L7 not run');
    await seedFixture();
  }
  // ──────── L8 · #153/C1 no control claims a result it cannot produce ────────
  const installStubs = () => s.ev(`(()=>{
    window.__qa.clip = [];
    window.__qa.clipFail = false;
    const realWrite = navigator.clipboard ? navigator.clipboard.writeText.bind(navigator.clipboard) : null;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: (t) => {
        if (window.__qa.clipFail) return Promise.reject(new Error('blocked'));
        window.__qa.clip.push(t);
        return realWrite ? realWrite(t).catch(() => {}) : Promise.resolve();
      },
    }});
    return true;})()`);
  const toastSet = () => s.ev(`(()=>[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.trim()))()`);
  /** Toasts stack and live ~4s: assert against what this action added, not the pile. */
  const freshToasts = async (before, ms = 4000) => {
    const deadline = Date.now() + ms;
    for (;;) {
      const fresh = (await toastSet().catch(() => [])).filter((t) => !before.includes(t));
      if (fresh.length || Date.now() > deadline) return fresh;
      await new Promise((r) => setTimeout(r, 120));
    }
  };
  const dismissMenus = async () => {
    for (const type of ["keyDown", "keyUp"]) {
      await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    }
    await s.wait(`(()=>![...document.querySelectorAll('[role=menu]')].some(x=>x.getBoundingClientRect().width>0))()`, 4000).catch(() => false);
    await settle(300);
  };
  const visibleMenuText = () => s.ev(`(()=>{const m=[...document.querySelectorAll('[role=menu]')].filter(x=>x.getBoundingClientRect().width>0);
    return m.length ? m[m.length-1].innerText : ''})()`);
  /** Every enabled control inside the page body: a sample screen must have none. */
  const liveButtons = () => s.ev(`[...document.querySelectorAll('main button')].filter(b=>!b.disabled && b.getBoundingClientRect().width>0).map(b=>b.textContent.trim())`);

  /** Open the shell context menu over <main> and pick one of its entries. */
  const shellItem = async (label) => {
    await dismissMenus();
    if (!(await s.ev(`window.__qa.openCtx('main')`))) return "no main to open";
    const shown = await s.wait(`(()=>{const m=[...document.querySelectorAll('[role=menu]')].filter(x=>x.getBoundingClientRect().width>0);
      return m.length>0 && m.map(x=>x.innerText).join(' ').indexOf(${JSON.stringify(label)})>=0})()`, 6000).catch(() => false);
    if (!shown) return "menu did not show the entry";
    await clickWhere(`[...document.querySelectorAll('[role=menuitem]')].find(e=>e.getBoundingClientRect().width>0 && e.textContent.trim().indexOf(${JSON.stringify(label)})===0)`, `shell item ${label}`);
    return true;
  };

  await s.goto(`${BASE}/projects`);
  await settle();
  const projBefore = (await reg()).projects.length;
  const chatsBefore = await s.ev(`(()=>(JSON.parse(localStorage.getItem('arvo:conversations')||'[]')).length)()`);

  const newProjectStep = await shellItem("New project");
  await s.wait(`(()=>(((${REG}).projects)||[]).length>${projBefore})()`, 6000).catch(() => false);
  const projAfter = (await reg()).projects.length;
  ok("L8a the shell menu's New project writes a project", projAfter > projBefore,
    `projects=${projBefore}->${projAfter} step="${newProjectStep === true ? "ok" : newProjectStep}"`);

  const newChatStep = await shellItem("New chat");
  // Contract change (Workspace V1): the shell entry reaches the draft through the
  // address instead of writing a record on the user's behalf, so the registry is
  // asserted unchanged and the fragment is asserted to be the reserved token.
  const draftLanded = await s.wait(`(()=>location.pathname==='/workspace'&&location.hash==='#new')()`, 6000).catch(() => false);
  const chatsAfter = await s.ev(`(()=>(JSON.parse(localStorage.getItem('arvo:conversations')||'[]')).length)()`);
  ok("L8b the shell menu's New chat opens the draft and writes no conversation", !!draftLanded && chatsAfter === chatsBefore,
    `chats=${chatsBefore}->${chatsAfter} workspace#new=${!!draftLanded} step="${newChatStep === true ? "ok" : newChatStep}"`);

  // A refresh entry either reloads the document or must not pretend it did.
  await s.ev(`window.__qaMark = 1; true`);
  const refreshStep = await shellItem("Refresh workspace");
  let reloaded = true;
  if (refreshStep === true) {
    reloaded = !!(await s.wait(`(()=>window.__qaMark === undefined)()`, 8000).catch(() => false));
  }
  ok("L8c the shell menu performs a refresh it announces, or offers none", reloaded,
    `step="${refreshStep === true ? "entry clicked" : refreshStep}" document reloaded=${reloaded}`);

  await s.goto(`${BASE}/projects`);
  await settle();
  await key("k", "KeyK", 75, 2);
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('input[placeholder^="Search anything"]');})()`, 8000);
  const paletteText = await s.ev(`(()=>{const d=document.querySelector('[role=dialog]'); return d?d.innerText:''})()`);
  const deadPalette = ["Deploy build", "Export PRD", "Upload document"].filter((l) => paletteText.includes(l));
  ok("L8d the palette lists no action whose result it cannot produce", deadPalette.length === 0,
    `present="${deadPalette.join(", ")}"`);
  ok("L8d2 the palette keeps the actions that really write",
    paletteText.includes("New chat") && paletteText.includes("New project"),
    paletteText.replace(/\n/g, " | ").slice(0, 160));
  await key("Escape", "Escape", 27);
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 4000).catch(() => {});

  await dismissMenus();
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && b.textContent.trim()==='New')`, "sidebar New trigger");
  const sideShown = await s.wait(`(()=>{const m=[...document.querySelectorAll('[role=menu]')].filter(x=>x.getBoundingClientRect().width>0);return m.length>0})()`, 6000).catch(() => false);
  const sideText = await visibleMenuText();
  const deadSidebar = ["New workspace", "Upload document"].filter((l) => sideText.includes(l));
  ok("L8e the sidebar create menu offers no item that goes nowhere",
    !!sideShown && deadSidebar.length === 0, `shown=${!!sideShown} present="${deadSidebar.join(", ")}" items="${sideText.replace(/\n/g, " | ")}"`);
  ok("L8e2 it still offers the project it can create", sideText.includes("New project"), sideText.replace(/\n/g, " | "));
  await dismissMenus();

  await s.goto(`${BASE}/skills`);
  await settle();
  const skillsBtns = await liveButtons();
  ok("L8f the sample skills screen renders no control it cannot serve",
    skillsBtns.length === 0, skillsBtns.join(" | ").slice(0, 140));

  await s.goto(`${BASE}/assistant`);
  await settle();
  const assistantBtns = await liveButtons();
  ok("L8g the sample assistant screen renders no control it cannot serve",
    assistantBtns.length === 0, assistantBtns.join(" | ").slice(0, 140));

  await s.goto(`${BASE}/forge`);
  await settle();
  await installStubs();
  const artifactCopy = `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && b.querySelector('svg.lucide-copy') && b.closest('.group'))`;
  await s.ev(`window.__qa.clipFail = true; window.__qa.clip = []; true`);
  const forgeBaseline = await toastSet();
  await clickWhere(artifactCopy, "artifact card Copy (blocked)");
  const blockedForge = (await freshToasts(forgeBaseline)).join(" | ");
  ok("L8h a blocked Forge copy never claims success",
    !!blockedForge && !/copied/i.test(blockedForge) && /couldn|failed|blocked|not available/i.test(blockedForge),
    blockedForge.slice(0, 140));

  await s.ev(`window.__qa.clipFail = false; window.__qa.clip = []; true`);
  const okBaseline = await toastSet();
  await clickWhere(artifactCopy, "artifact card Copy (allowed)");
  const okForge = (await freshToasts(okBaseline)).join(" | ");
  const clipWritten = await s.ev(`(()=>window.__qa.clip.length)()`);
  ok("L8h2 the same button copies when the clipboard allows it",
    /copied/i.test(okForge) && clipWritten > 0, `toast="${okForge.slice(0, 80)}" writes=${clipWritten}`);

  const forgeCopyCount = await s.ev(`[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0 && b.querySelector('svg.lucide-copy') && b.closest('.group')).length`);
  ok("L8h3 the artifact grid still renders its copy affordance", forgeCopyCount > 0, `copy buttons=${forgeCopyCount}`);

  await s.goto(`${BASE}/forge`);
  await installStubs();
  await clickWhere(`document.querySelector('main button[aria-label="Preview"]')`, "open artifact preview");
  await s.wait(`!!document.querySelector('[role=dialog] pre')`);
  const previewBody = await s.ev(`document.querySelector('[role=dialog] pre').textContent`);
  const dialogCopy = `[...document.querySelectorAll('[role=dialog] button')].find(b=>b.textContent.trim()==='Copy')`;
  await s.ev(`window.__qa.clipFail=true; true`);
  const previewBaseline = await toastSet();
  await clickWhere(dialogCopy, "preview Copy blocked");
  const previewBlocked = (await freshToasts(previewBaseline)).join(' | ');
  ok("L8i preview clipboard rejection is reported honestly", /couldn|blocked|failed/i.test(previewBlocked) && !/copied/i.test(previewBlocked), previewBlocked);
  await s.ev(`window.__qa.clipFail=false; true`);
  const previewAllowedBaseline = await toastSet();
  await clickWhere(dialogCopy, "preview Copy allowed");
  const previewAllowed = (await freshToasts(previewAllowedBaseline)).join(' | ');
  const previewPayload = await s.ev(`window.__qa.clip.at(-1)`);
  ok("L8j preview copies the displayed content on success", previewPayload === previewBody && /copied/i.test(previewAllowed), `payload=${previewPayload?.length} toast=${previewAllowed}`);
  await key('Escape', 'Escape', 27);
  await s.wait(`!document.querySelector('[role=dialog]')`);
  const exportHit = `(()=>{const b=[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Export');if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {ready:b.contains(hit),hit:hit?.outerHTML.slice(0,300)}})()`;
  console.log('Export click target', await s.ev(exportHit));
  await s.wait(`(${exportHit})?.ready`, 12000);
  await btnText('Export');
  await s.wait(`!!document.querySelector('[role=dialog]')`);
  const exportText = await dialogText();
  const exportEnabled = await s.ev(`[...document.querySelectorAll('[role=dialog] button')].some(b=>!b.disabled && b.textContent.trim()==='Export')`);
  ok("L8k unsupported export is explicit and cannot claim a download", /unavailable|not available|not supported/i.test(exportText) && !exportEnabled, exportText.replace(/\n/g, ' | '));

  await s.goto(`${BASE}/home`);
  const homeChips = await s.ev(`[...document.querySelectorAll('main button')].filter(b=>!b.disabled && /Build mode|Claude Sonnet 4/.test(b.textContent)).map(b=>b.textContent.trim())`);
  ok("L8l Home does not offer inert mode or model selectors", homeChips.length === 0, homeChips.join(' | '));
  ok("L8m Home composer makes its local reply mode explicit", /canned|no model|local demo/i.test(await mainText()), (await mainText()).slice(0, 240));

  await s.goto(`${BASE}/projects`);
  const registryBeforeBlock = await s.ev(`localStorage.getItem('arvo:project-registry')`);
  await s.ev(`window.__qa.setItem=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){if(k==='arvo:project-registry'||k==='arvo:conversations')throw new DOMException('blocked','QuotaExceededError');return window.__qa.setItem.call(this,k,v)}; true`);
  let blockedBaseline = await toastSet();
  await shellItem('New project');
  const blockedProjectToast = (await freshToasts(blockedBaseline)).join(' | ');
  ok("L8n failed shell project write leaves data unchanged and reports failure", (await s.ev(`localStorage.getItem('arvo:project-registry')`)) === registryBeforeBlock && /couldn|failed|blocked/i.test(blockedProjectToast) && !/created/i.test(blockedProjectToast), blockedProjectToast);
  const conversationsBeforeBlock = await s.ev(`localStorage.getItem('arvo:conversations')`);
  await s.goto(`${BASE}/projects`);
  await s.ev(`window.__qa.setItem=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){if(k==='arvo:conversations')throw new DOMException('blocked','QuotaExceededError');return window.__qa.setItem.call(this,k,v)}; true`);
  blockedBaseline = await toastSet();
  await shellItem('New chat');
  const blockedChatToast = (await freshToasts(blockedBaseline)).join(' | ');
  const blockedDraft = await s.wait(`(()=>location.hash==='#new')()`, 6000).catch(() => false);
  // The draft path costs no write, so a blocked store cannot make it fail: the
  // honest behaviour to prove is that it navigates, leaves the document byte
  // identical and claims nothing was saved.
  ok("L8o the shell chat path writes nothing and claims nothing while storage is blocked", !!blockedDraft
    && (await s.ev(`localStorage.getItem('arvo:conversations')`)) === conversationsBeforeBlock
    && !/created|saved/i.test(blockedChatToast), `hash=${blockedDraft ? '#new' : 'other'} toast="${blockedChatToast}"`);

  await seedFixture();
  await s.goto(`${BASE}/projects`);
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search or jump to..."]'),'QA Sprint One')`);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && b.textContent.includes('QA Sprint One') && b.textContent.includes('Project'))`, 'global project search result');
  await settle();
  ok("L9a global search opens the matched project", (await s.ev(`location.pathname`)) === '/projects/qa-L1', await s.ev(`location.pathname`));

  await s.goto(`${BASE}/projects`);
  await s.ev(`(()=>{const r=${REG};for(let i=0;i<10;i++)r.projects.push({...r.projects[4],id:'ql9-'+i,name:'QAL Search Extra '+i});localStorage.setItem('arvo:project-registry',JSON.stringify(r)); const stamp=new Date().toISOString();localStorage.setItem('arvo:conversations',JSON.stringify(Array.from({length:10},(_,i)=>({id:'ql9chat-'+i,title:'QAL Older Chat '+i,pinned:false,archived:false,createdAt:stamp,updatedAt:stamp,model:'sample',messages:[]}))));return true})()`);
  await s.reload();
  await key('k','KeyK',75,2);
  await s.wait(`!!document.querySelector('[role=dialog] input[placeholder^="Search anything"]')`);
  const allPaletteText = await dialogText();
  ok("L9b palette advertises no unregistered action shortcuts", !/⌘N|⌘⇧P|⌘,|G H|G W|G P|G I|G B/.test(allPaletteText), allPaletteText.slice(0, 250).replace(/\n/g,' | '));
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input'),'QAL Search Extra 9')`);
  await settle();
  ok("L9c palette searches projects beyond its recent slice", await s.ev(`[...document.querySelectorAll('[role=dialog] [data-idx]')].some(e=>e.textContent.includes('QAL Search Extra 9'))`), (await dialogText()).slice(0, 200));
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input'),'QAL Older Chat 9')`);
  await settle();
  ok("L9d palette searches chats beyond its recent slice", await s.ev(`[...document.querySelectorAll('[role=dialog] [data-idx]')].some(e=>e.textContent.includes('QAL Older Chat 9'))`), (await dialogText()).slice(0, 200));
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input'),'New chat')`);
  await key('Enter','Enter',13);
  await settle();
  const newChatTarget = await s.ev(`(()=>({hash:location.hash,path:location.pathname}))()`);
  ok("L9e palette New chat opens the draft instead of a record", newChatTarget.path === '/workspace' && newChatTarget.hash === '#new', JSON.stringify(newChatTarget));
  await s.ev(`localStorage.setItem('arvo:settings:keyboard:enabled','false'); true`);
  await s.goto(`${BASE}/projects`);
  await key('k','KeyK',75,2);
  ok("L9f disabled global shortcut stays disabled", !(await s.ev(`!!document.querySelector('[role=dialog] input')`)), 'keyboard preference off');
  await shellItem('Command palette');
  const openedByMenu = await s.wait(`!!document.querySelector('[role=dialog] input[placeholder^="Search anything"]')`, 2500).catch(()=>false);
  ok("L9g mouse menu can open palette with keyboard shortcuts disabled", !!openedByMenu, `opened=${!!openedByMenu}`);
  await s.ev(`localStorage.setItem('arvo:settings:keyboard:enabled','true'); true`);

  await seedFixture();
  await s.goto(`${BASE}/home`);
  await clickWhere(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='QA Sprint One')`, 'Home agent activity project link');
  await settle();
  ok("L9h Home activity project link opens the actual Overview", (await s.ev(`location.pathname`)) === '/projects/qa-L1' && !/reserved for/.test(await mainText()), await s.ev(`location.pathname`));

  await s.goto(`${BASE}/signup`);
  await s.ev(`(()=>{for(const [id,value] of Object.entries({name:'QA Local Account',email:'qa-sprint@example.test',password:'LocalTest123!',confirm:'LocalTest123!'}))window.__qa.setInput(document.getElementById(id),value);return true})()`);
  await s.clickAt('#terms');
  await clickWhere(`document.querySelector('button[type=submit]')`, 'create local demo account');
  await s.wait(`location.pathname==='/verify-email' && [...document.querySelectorAll('button')].some(b=>/I clicked the link|Simulate verification/.test(b.textContent))`);
  const signupFeedback = await toastText();
  const verifyInitial = await bodyText();
  ok("L10a signup and verification never promise an email", !/check your email|we sent|verification email sent/i.test(signupFeedback+' '+verifyInitial) && /demo|simulat|no email/i.test(verifyInitial), (signupFeedback+' '+verifyInitial).slice(-450));
  const resendEnabled = await s.ev(`[...document.querySelectorAll('button')].some(b=>!b.disabled && /Resend/.test(b.textContent))`);
  ok("L10b unavailable verification mail cannot be sent", !resendEnabled, `resend enabled=${resendEnabled}`);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>!b.disabled && /I clicked the link|Simulate verification/.test(b.textContent))`, 'simulate verification');
  await s.wait(`[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Continue to onboarding'))`);
  const verifiedText = await bodyText();
  ok("L10c verification simulation remains usable and labelled", /demo|simulat/i.test(verifiedText) && !/Email verified|You're verified/.test(verifiedText), verifiedText.slice(-300));
  await s.goto(`${BASE}/forgot-password`);
  const forgotInitial = await bodyText();
  await s.ev(`window.__qa.setInput(document.getElementById('email'),'qa-sprint@example.test')`);
  await clickWhere(`document.querySelector('button[type=submit]')`, 'password reset demo');
  await settle(1800);
  const forgotResult = await bodyText();
  ok("L10d password reset explicitly sends no email", !/we sent|we'll send|Reset link sent|Check your inbox/i.test(forgotInitial+' '+forgotResult) && /no email|not sent|unavailable/i.test(forgotResult), forgotResult.slice(-380));

  ok("L11 no application errors across the interaction checks", cleanErrs().length === 0, cleanErrs().join(' | ').slice(0,500) + s.noiseNote());
  // ───────────────────────────────── summary ───────────────────────────────
  await s.goto(`${BASE}/projects`);
  await s.close();
  const passed = results.filter((r) => r[1]).length;  for (const [id, cond, detail] of results) console.log(`${cond ? "PASS" : "FAIL"} ${id}${detail ? ` — ${detail}` : ""}`);
  console.log(`SUITE-L: ${passed}/${results.length} pass`);
  process.exit(results.length && passed === results.length ? 0 : 1);
} catch (err) {
  for (const [id, cond, detail] of results) console.log(`${cond ? "PASS" : "FAIL"} ${id}${detail ? ` — ${detail}` : ""}`);
  console.log(`SUITE-EXEC FAIL — ${err.message}`);
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errs=", cleanErrs().join(" | ").slice(0, 400));
  console.log("DEBUG body=", (await bodyText()).slice(0, 500));
  console.log(`SUITE-L: ${results.filter((r) => r[1]).length}/${results.length} pass (aborted)`);
  await s.close().catch(() => {});
  process.exit(1);
}
