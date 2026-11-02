// Suite I — MASTER PROGRAMME Batch B / B1: destructive-action consequences.
// Written FIRST (TDD RED): it asserts the contract the programme demands —
// deleting a project must keep its data reachable, honestly labelled, and
// recoverable. Assertions target behaviour, not implementation:
//   I1 the real delete op orphans the project's entities (storage truth)
//   I2 global Knowledge lists those orphans as "Unassigned" (today: invisible)
//   I3 an orphan task card labels its project "Unassigned" (today: raw id)
//   I4 an orphan memory row stays readable (today: dead-ends on "Project not found")
//   I5/I9/I10/I12 an orphan of every kind can be moved into a live project
//   I6 an orphan chat row stops naming the deleted project
//   I7 the delete confirmation tells the truth about where data goes
//   I11 an orphan agent labels "Unassigned" (today: raw project id)
// Harness rules proven in suites B–H: CDP coordinate clicks, __qa helpers,
// no backslash escapes inside page-side template literals, clear storage first.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };
const settle = (ms = 1500) => new Promise((r) => setTimeout(r, ms));

const s = await Session.create(`${BASE}/projects`);
await s.injectHelpers();
await s.ev(`localStorage.clear(); true`);
await s.goto(`${BASE}/projects`);
await settle();

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el) return null;
  el.scrollIntoView({behavior:'instant',block:'center'});
  const r=el.getBoundingClientRect();
  if(r.width===0) return null;
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);

const at = async (predicate, what, waitMs = 6000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) return pt;
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await settle(150);
  }
};

const clickWhere = async (predicate, what, waitMs = 6000) => {
  const pt = await at(predicate, what, waitMs);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
  await settle(400);
};

const btn = (text) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim().includes(${JSON.stringify(text)}))`;

const menuItem = (text) =>
  `[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim().includes(${JSON.stringify(text)}))`;

// Visible leaf inside the main content area (sidebar/topbar render the same names).
const leafEl = (text) => `(function(){
  const snap = document.evaluate('//*[normalize-space(text())=' + ${JSON.stringify(JSON.stringify(text))} + ']', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster]')) return el;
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

const clickMenu = async (text) => {
  await clickWhere(menuItem(text), `menu "${text}"`);
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
};

/** A visible control inside the open sheet/dialog whose text matches this regex source. */
const dialogBtn = (src) => `(()=>{const d=document.querySelector('[role=dialog]');
  if(!d) return null;
  return [...d.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 &&
    new RegExp(${JSON.stringify(src)}).test(b.textContent.trim()));})()`;

const reg = () => s.ev(`JSON.parse(localStorage.getItem('arvo:project-registry')||'null')`);
const cleanErrs = () => s.appErrors();

/** The Move control inside the row that shows this exact title. */
const moveBtnIn = (title) => `(()=>{const leaf=${leafEl(title)};
  if(!leaf) return null;
  const row=leaf.closest('li')||leaf.closest('[class*=rounded]');
  if(!row) return null;
  return [...row.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && /move/i.test(b.textContent));})()`;

try {
  /* A live second project to move orphans into. The product seeds exactly one
     demo project, so the counterpart is injected here and the page is reloaded
     to pick it up (a same-document localStorage write fires no storage event). */
  await s.ev(`(() => {
    const R = JSON.parse(localStorage.getItem('arvo:project-registry') || 'null');
    if (!R || !R.projects) return false;
    if (R.projects.some(p => p.name === 'QA Orphan Target')) return true;
    const blank = Object.assign({}, R.projects[0], {
      id: 'qa-i-target', name: 'QA Orphan Target', description: 'live move target',
      pinned: false, tasks: [], documents: [], memories: [], agents: [],
      sprints: [], milestones: [], integrations: [] });
    R.projects.push(blank);
    localStorage.setItem('arvo:project-registry', JSON.stringify(R));
    const rev = Number(localStorage.getItem('arvo:project-registry:rev') || '0');
    localStorage.setItem('arvo:project-registry:rev', JSON.stringify(rev + 1));
    return true; })()`);
  await s.goto(`${BASE}/projects`);
  await settle();

  /* ---------------- I1 — the real delete orphans its entities ----------------
     "Arvo Platform" (p1) seeds tasks, knowledge, memories and chats. */
  const before = await reg();
  const p1 = before.projects.find((p) => p.name === "Arvo Platform");
  const targetName = "QA Orphan Target";
  ok("I1a seed project with entities exists", !!p1 && p1.documents.length > 0 && p1.tasks.length > 0,
    p1 ? `docs=${p1.documents.length} tasks=${p1.tasks.length} mem=${p1.memories.length}` : "none");

  await openCtxOn("Arvo Platform");
  await clickMenu("Delete");
  await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 6000);
  const alertTxt = await s.ev(`document.querySelector('[role=alertdialog]').innerText`);
  // I7: the promise the rest of this suite then verifies.
  ok("I7a confirm names the kept data + where it goes",
    /kept, not destroyed/i.test(alertTxt) && /Unassigned/i.test(alertTxt), alertTxt.replace(/\s+/g, " ").slice(0, 200));
  ok("I7b confirm promises a way back", /\bmove\b|reassign/i.test(alertTxt),
    alertTxt.replace(/\s+/g, " ").slice(0, 160));

  await clickWhere(btn("Delete project"), "confirm delete");
  await s.wait(`(()=>!(JSON.parse(localStorage.getItem('arvo:project-registry')||'{}').projects||[]).some(p=>p.name==='Arvo Platform'))()`, 6000);
  const after = await reg();
  const orphanCounts = {
    tasks: after.orphans.tasks.length,
    documents: after.orphans.documents.length,
    memories: after.orphans.memories.length,
  };
  ok("I1b entities moved to the orphan bag",
    orphanCounts.documents === p1.documents.length && orphanCounts.tasks === p1.tasks.length &&
    orphanCounts.memories === p1.memories.length, JSON.stringify(orphanCounts));

  const orphanDocTitle = p1.documents[0]?.title;
  const orphanTaskTitle = p1.tasks.find((t) => !t.parentTaskId)?.title;
  const orphanMemoryTitle = p1.memories[0]?.title;

  /* ---------------- I2 — orphan knowledge is reachable ---------------- */
  await s.goto(`${BASE}/knowledge`);
  await settle();
  ok("I2a global Knowledge shows an Unassigned group", await s.wait(`(${leafEl("Unassigned")}) !== null`, 5000).catch(() => false));
  const unassignedCount = await s.ev(`(()=>{const leaf=${leafEl("Unassigned")};
    if(!leaf) return null; const card=leaf.closest('[class*=rounded]');
    return card ? card.innerText : null;})()`);
  ok("I2b group lists the orphan items", new RegExp(String(orphanCounts.documents)).test(unassignedCount ?? "") &&
    !!unassignedCount && unassignedCount.includes(orphanDocTitle ?? "___"),
    (unassignedCount ?? "").replace(/\s+/g, " ").slice(0, 140));

  /* ---------------- I5 — move an orphan back into a live project ------- */
  const movedTo = targetName;
  await clickWhere(moveBtnIn(orphanDocTitle), `move button for "${orphanDocTitle}"`).catch(() => {});
  const moveMenuOk = await s.wait(`!!(${menuItem(movedTo)})`, 5000).catch(() => false);
  ok("I5a move affordance offers live projects", !!moveMenuOk, moveMenuOk ? "" : "no project menu");
  if (moveMenuOk) {
    await clickMenu(movedTo);
    const mid = await reg();
    const target = mid.projects.find((p) => p.name === movedTo);
    ok("I5b move persisted into the target project",
      !!target?.documents.some((d) => d.title === orphanDocTitle) &&
      !mid.orphans.documents.some((d) => d.title === orphanDocTitle),
      `in target=${!!target?.documents.some((d) => d.title === orphanDocTitle)} still orphan=${mid.orphans.documents.some((d) => d.title === orphanDocTitle)}`);
    await s.reload();
    ok("I5c survives reload", await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('arvo:project-registry')||'{}');
      const t=(r.projects||[]).find(p=>p.name===${JSON.stringify(movedTo)});
      return !!(t&&t.documents.some(d=>d.title===${JSON.stringify(orphanDocTitle)}))&&!(r.orphans?.documents||[]).some(d=>d.title===${JSON.stringify(orphanDocTitle)});})()`, 6000).catch(() => false));
    const p2 = (await reg()).projects.find((p) => p.name === movedTo);
    await s.goto(`${BASE}/projects/${p2.id}/knowledge`);
    await settle();
    ok("I5d reassigned item now shows in that project", await s.wait(`(${leafEl(orphanDocTitle)}) !== null`, 6000).catch(() => false));
  } else {
    ok("I5b move persisted into the target project", false, "skipped: no menu");
    ok("I5c survives reload", false, "skipped");
    ok("I5d reassigned item now shows in that project", false, "skipped");
  }

  /* ---------------- I3 — orphan task label ---------------- */
  await s.goto(`${BASE}/tasks`);
  await settle();
  const taskCardText = await s.ev(`(()=>{const leaf=${leafEl(orphanTaskTitle)};
    if(!leaf) return null; const card=leaf.closest('[class*=rounded]');
    return card ? card.innerText : null;})()`);
  ok("I3a orphan task still on the global board", !!taskCardText, (taskCardText ?? "").replace(/\s+/g, " ").slice(0, 90));
  ok("I3b labelled Unassigned, never a raw id",
    !!taskCardText && /Unassigned/.test(taskCardText) && !/\bp1\b/.test(taskCardText),
    (taskCardText ?? "").replace(/\s+/g, " ").slice(0, 120));

  /* ---------------- I10 — an orphan task can be moved back ---------------- */
  await clickWhere(leafEl(orphanTaskTitle), `orphan task card`).catch(() => {});
  const taskSheet = await s.wait(`!!document.querySelector('[role=dialog]')`, 5000).catch(() => false);
  ok("I10a orphan task detail opens", !!taskSheet);
  if (taskSheet) {
    await clickWhere(dialogBtn("^Move"), "move control in task sheet").catch(() => {});
    const taskMenu = await s.wait(`!!(${menuItem(movedTo)})`, 5000).catch(() => false);
    ok("I10b task detail offers a project picker", !!taskMenu);
    if (taskMenu) {
      await clickMenu(movedTo);
      const r = await reg();
      const target = r.projects.find((p) => p.name === movedTo);
      ok("I10c task moved into that project",
        !!target?.tasks.some((x) => x.title === orphanTaskTitle) &&
        !r.orphans.tasks.some((x) => x.title === orphanTaskTitle),
        `in=${!!target?.tasks.some((x) => x.title === orphanTaskTitle)} orphan=${r.orphans.tasks.some((x) => x.title === orphanTaskTitle)}`);
    } else {
      ok("I10c task moved into that project", false, "skipped: no picker");
    }
  } else {
    ok("I10b task detail offers a project picker", false, "skipped");
    ok("I10c task moved into that project", false, "skipped");
  }

  /* ---------------- I4 — orphan memory stays readable ---------------- */
  await s.goto(`${BASE}/memory`);
  await settle();
  await clickWhere(leafEl(orphanMemoryTitle), `orphan memory row`).catch(() => {});
  await settle(900);
  const here = await s.ev("location.href");
  const pageTxt = await s.ev(`document.body.innerText`);
  const memContent = p1.memories[0]?.content ?? "";
  ok("I4a clicking an orphan does not dead-end",
    here.includes("/memory") && !/Project not found/i.test(pageTxt), `${here} | ${/Project not found/i.test(pageTxt)}`);
  ok("I4b its content is readable here",
    pageTxt.includes(memContent.slice(0, Math.min(40, memContent.length))),
    memContent.slice(0, 60));

  /* ---------------- I9 — an orphan memory can be moved back ---------------- */
  await clickWhere(moveBtnIn(orphanMemoryTitle), `move for "${orphanMemoryTitle}"`).catch(() => {});
  const memMenu = await s.wait(`!!(${menuItem(movedTo)})`, 5000).catch(() => false);
  ok("I9a memory row offers a project picker", !!memMenu);
  if (memMenu) {
    await clickMenu(movedTo);
    const r = await reg();
    const target = r.projects.find((p) => p.name === movedTo);
    ok("I9b memory moved into that project",
      !!target?.memories.some((m) => m.title === orphanMemoryTitle) &&
      !r.orphans.memories.some((m) => m.title === orphanMemoryTitle));
  } else {
    ok("I9b memory moved into that project", false, "skipped: no picker");
  }

  /* ---------------- I11/I12 — orphan agents ---------------- */
  const orphanAgentName = p1.agents.find((a) => a.scope === "project")?.name;
  await s.goto(`${BASE}/agents`);
  await settle();
  const agentRowTxt = await s.ev(`(()=>{const leaf=${leafEl(orphanAgentName)};
    if(!leaf) return null; const row=leaf.closest('li');
    return row ? row.innerText : null;})()`);
  ok("I11a orphan agent still in the roster", !!agentRowTxt, orphanAgentName ?? "none");
  ok("I11b labelled Unassigned, never a raw id or dead name",
    !!agentRowTxt && /unassigned/i.test(agentRowTxt) && !/\bp1\b/.test(agentRowTxt) &&
    !agentRowTxt.includes("Arvo Platform"),
    (agentRowTxt ?? "").replace(/\s+/g, " ").slice(0, 120));

  await clickWhere(leafEl(orphanAgentName), `agent row`).catch(() => {});
  const agentSheet = await s.wait(`!!document.querySelector('[role=dialog]')`, 5000).catch(() => false);
  if (agentSheet) {
    await clickWhere(dialogBtn("^Move"), "move control in agent sheet").catch(() => {});
    const agentMenu = await s.wait(`!!(${menuItem(movedTo)})`, 5000).catch(() => false);
    ok("I12a agent detail offers a project picker", !!agentMenu);
    if (agentMenu) {
      await clickMenu(movedTo);
      const r = await reg();
      const target = r.projects.find((p) => p.name === movedTo);
      ok("I12b agent moved into that project",
        !!target?.agents.some((a) => a.name === orphanAgentName) &&
        !r.orphans.agents.some((a) => a.name === orphanAgentName));
    } else {
      ok("I12b agent moved into that project", false, "skipped: no picker");
    }
  } else {
    ok("I12a agent detail offers a project picker", false, "skipped: sheet did not open");
    ok("I12b agent moved into that project", false, "skipped");
  }

  /* ---------------- I6 — orphan chat label ---------------- */
  const convs = await s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);
  const orphanChat = convs.find((c) => c.projectId === p1.id);
  await s.goto(`${BASE}/workspace`);
  await settle();
  const chatRowTxt = await s.ev(`(()=>{const leaf=${leafEl(orphanChat?.title ?? "___")};
    if(!leaf) return null; const row=leaf.closest('[class*=rounded-lg]');
    return row ? row.innerText : null;})()`);
  // The project label is its own element in the row footer. Reading it directly
  // matters now that the surviving demo project appears in a chat *title*: the
  // title is allowed to name the project, the label is not allowed to name a
  // deleted one.
  const chatRowLabel = await s.ev(`(()=>{const leaf=${leafEl(orphanChat?.title ?? "___")};
    if(!leaf) return null; const row=leaf.closest('[class*=rounded-lg]');
    const span=row && row.querySelector('span[class*="text-primary"]');
    return span ? span.textContent.trim() : null;})()`);
  ok("I6a deleted project's chat is still reachable", !!chatRowTxt, orphanChat?.title ?? "none");
  ok("I6b row labels it Unassigned, not the dead project",
    !!chatRowLabel && !chatRowLabel.includes(p1.name) && /Unassigned/.test(chatRowLabel),
    `label="${chatRowLabel ?? "none"}" row=${(chatRowTxt ?? "").replace(/\s+/g, " ").slice(0, 90)}`);

  /* ---------------- I8 — hygiene ---------------- */
  ok("I8a zero console errors across the destructive flow", cleanErrs().length === 0, cleanErrs()[0]?.replace(/\s+/g, " ").slice(0, 200) ?? "");
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errs=", JSON.stringify(cleanErrs().slice(0, 2)).slice(0, 400));
}

const failed = results.filter(([, p]) => !p);
for (const [id, pass, detail] of results) console.log(`${pass ? "PASS" : "FAIL"} ${id}${detail ? ` — ${detail}` : ""}`);
console.log(`SUITE-I: ${results.length - failed.length}/${results.length} pass`);
await s.close();
process.exit(failed.length ? 1 : 0);
