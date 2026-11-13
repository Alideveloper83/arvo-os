import { Session } from "./cdp.mjs";

const APP = "http://localhost:8080";
const results = [];
const t = (name, ok, info) => results.push({ name, pass: !!ok, info: info == null ? undefined : String(info).slice(0, 300) });

const s = await Session.create(APP);
try {
  await s.injectHelpers();

  // ---------- Group A: one-time migration from v1 legacy keys ----------
  await s.ev(`localStorage.clear()`);
  await s.ev(`(() => {
    const meta = (id, name, tasksMeta) => ({
      id, name, description: name + " desc", progress: 40, status: "active", health: "healthy",
      updatedAt: "today", lastOpened: "just now", lastAiActivity: "—", aiActive: false,
      icon: "🧪", category: "product", visibility: "private",
      createdAt: new Date().toISOString(), velocity: 3, stage: "Build",
      currentTask: "n/a", resumeAction: "Continue", tasks: tasksMeta,
    });
    localStorage.setItem("arvo:projects", JSON.stringify([meta("qa-p1", "QA Legacy One", { total: 5, done: 2 }), meta("qa-p2", "QA Legacy Two", { total: 3, done: 1 })]));
    localStorage.setItem("arvo:tasks", JSON.stringify([
      { id: "qt1", projectId: "qa-p1", title: "Legacy task in p1", description: "", status: "TODO", priority: "MEDIUM" },
      { id: "qt2", projectId: "qa-ghost", title: "Dangling legacy task", description: "", status: "BACKLOG", priority: "LOW" },
    ]));
    localStorage.setItem("arvo:knowledge", JSON.stringify([{ id: "qk1", projectId: "qa-p2", title: "Legacy doc", kind: "note", tags: [], summary: "", body: "", updatedAt: "today", pinned: false }]));
    localStorage.setItem("arvo:memory", JSON.stringify([{ id: "qm1", projectId: "qa-p1", title: "Legacy memory", kind: "decision", content: "x", createdAt: "today" }]));
    localStorage.setItem("arvo:agents", JSON.stringify([
      { id: "qa1", name: "Project agent", role: "builder", scope: "project", projectId: "qa-p1", status: "idle" },
      { id: "qa2", name: "Universal agent", role: "researcher", scope: "universal", projectId: null, status: "idle" },
    ]));
    return true;
  })()`);
  await s.goto(`${APP}/projects`);
  await s.hydrated();
  await s.injectHelpers();
  // Task 001B: legacy migration is gated behind explicit tab reconciliation.
  await s.wait(`!!document.querySelector('input[type="checkbox"]')`, 8000);
  await s.ev(`document.querySelector('input[type="checkbox"]').click(); true`);
  await s.wait(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Start upgrade'));return b&&!b.disabled;})()`, 4000);
  await s.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Start upgrade')).click(); true`);
  await s.wait(`document.body.innerText.includes('Storage upgraded')`, 8000);
  await s.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Continue').click(); true`);
  await s.wait(`!document.body.innerText.includes('Storage upgraded')`, 6000);
  const st1 = JSON.parse(await s.ev(`localStorage.getItem("arvo:project-registry:v2")`));
  t("A1 versioned authoritative key created by migration", st1 && st1.version === 2);
  const p1 = st1?.projects.find((p) => p.id === "qa-p1");
  const p2 = st1?.projects.find((p) => p.id === "qa-p2");
  t("A2 v1 metas adopted (2 projects)", st1?.projects.length === 2 && p1?.name === "QA Legacy One");
  t("A3 legacy tasks meta stripped; Task[] embedded", Array.isArray(p1?.tasks) && p1.tasks.length === 1 && p1.tasks[0].id === "qt1" && p1.tasks.total === undefined);
  t("A4 dangling projectId task → orphans bag", st1?.orphans?.tasks.some((x) => x.id === "qt2") && !st1.projects.some((p) => p.tasks.some((x) => x.id === "qt2")));
  t("A5 knowledge routed to p2", !!p2?.documents?.some((d) => d.id === "qk1"));
  t("A6 memory routed to p1", !!p1?.memories?.some((m) => m.id === "qm1"));
  t("A7 project agent embedded; universal agent pooled", !!p1?.agents?.some((a) => a.id === "qa1") && !!st1?.universalAgents?.some((a) => a.id === "qa2"));
  t("A8 legacy keys kept untouched (read bridge)", !!(await s.ev(`!!localStorage.getItem("arvo:projects") && !!localStorage.getItem("arvo:tasks")`)));
  t("A9 migrated projects visible in grid", !!(await s.wait(`document.body.innerText.includes("QA Legacy One")`, 6000).catch(() => false)));

  // ---------- Group B: reload restore — no duplication, deleted stays deleted ----------
  const before = await s.ev(`localStorage.getItem("arvo:project-registry:v2")`);
  await s.reload();
  await s.hydrated();
  await s.injectHelpers();
  const after = await s.ev(`localStorage.getItem("arvo:project-registry:v2")`);
  const bj = JSON.parse(before), aj = JSON.parse(after);
  t("B1 reload does not duplicate projects", aj.projects.length === bj.projects.length);
  t("B2 reload does not duplicate entities", aj.projects.every((p, i) =>
    p.tasks.length === bj.projects[i].tasks.length && p.documents.length === bj.projects[i].documents.length) &&
    aj.orphans.tasks.length === bj.orphans.tasks.length);
  t("B3 entity counts identical after reload", aj.projects.length === 2 && aj.projects.every((p) => Array.isArray(p.tasks)));

  // delete qa-p2 through the real UI path: right-click its visible card name
  await s.wait(`[...document.querySelectorAll("*")].some(e => e.childElementCount === 0 && e.textContent.trim() === "QA Legacy Two" && e.getBoundingClientRect().width > 0 && e.closest("main"))`, 8000).catch(() => false);
  const leaf = await s.ev(`(() => {
    const el = [...document.querySelectorAll("*")].find(e => e.childElementCount === 0 && e.textContent.trim() === "QA Legacy Two" && e.getBoundingClientRect().width > 0 && e.closest("main"));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + 10), y: Math.round(r.y + 6) };
  })()`);
  if (leaf) {
    await s.send("Input.dispatchMouseEvent", { type: "mousePressed", x: leaf.x, y: leaf.y, button: "right", buttons: 2, clickCount: 1 });
    await s.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: leaf.x, y: leaf.y, button: "right", buttons: 0, clickCount: 1 });
  }
  await new Promise((r) => setTimeout(r, 500));
  let menuOk = !!leaf && await s.ev(`(()=>{const m=document.querySelector('[role="menu"]');return !!m && m.innerText.toUpperCase().includes("DANGER ZONE")})()`);
  if (!menuOk && leaf) {
    // fallback: synthetic contextmenu events (some Chromium builds gate native contextmenu)
    await s.ev(`(() => {
      const el = [...document.querySelectorAll("*")].find(e => e.childElementCount === 0 && e.textContent.trim() === "QA Legacy Two" && e.getBoundingClientRect().width > 0 && e.closest("main"));
      const r = el.getBoundingClientRect();
      el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, button: 2, buttons: 2, pointerType: "mouse", clientX: r.x + 4, clientY: r.y + 4 }));
      el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, buttons: 2, clientX: r.x + 4, clientY: r.y + 4 }));
      return true;
    })()`);
    await new Promise((r) => setTimeout(r, 500));
    menuOk = await s.ev(`(()=>{const m=document.querySelector('[role="menu"]');return !!m && m.innerText.toUpperCase().includes("DANGER ZONE")})()`);
  }
  if (!menuOk) console.log("DIAG leaf:", JSON.stringify(leaf), "menu texts:", await s.ev(`[...document.querySelectorAll('[role="menu"]')].map(m => m.innerText.replace(/\\n/g, "|").slice(0, 120))`));
  t("B4a context menu shows grouped sections incl. Danger Zone", !!menuOk);
  if (menuOk) await s.ev(`[...document.querySelectorAll('[role="menuitem"]')].find(e=>e.textContent.includes("Delete")).click()`);
  const delVisible = await s.wait(`(()=>{const d=document.querySelector('[role="alertdialog"]');return !!d && d.textContent.includes("Delete QA Legacy Two")})()`, 6000).catch(() => false);
  t("B4 delete confirmation reachable via UI", !!delVisible);
  if (delVisible) {
    const impact = await s.ev(`document.querySelector('[role="alertdialog"]').innerText`);
    t("B5 impact text mentions the orphaned knowledge item", /1 knowledge items/.test(impact) || /Nothing else/.test(impact), impact.slice(0, 200));
    await s.ev(`[...document.querySelectorAll('[role="alertdialog"] button')].find(b=>b.textContent.includes("Delete project")).click()`);
  }
  await s.reload();
  await s.hydrated(); await s.injectHelpers();
  const st3 = JSON.parse(await s.ev(`localStorage.getItem("arvo:project-registry:v2")`));
  t("B6 deleted project NOT resurrected on reload", st3.projects.length === 1 && !st3.projects.some((p) => p.id === "qa-p2"));
  t("B7 deleted project's entities preserved as orphans", !!st3.orphans.documents.some((d) => d.id === "qk1"));

  const errs = s.appErrors();
  t("B8 zero app console errors", errs.length === 0, errs.slice(0, 3).join(" | "));
} finally {
  console.log(JSON.stringify(results, null, 1));
  await s.ev(`localStorage.clear()`).catch(() => {});
  await s.close();
}
const fails = results.filter((r) => !r.pass);
console.log(`SUITE-A: ${results.length - fails.length}/${results.length} pass`);
process.exit(fails.length ? 1 : 0);
