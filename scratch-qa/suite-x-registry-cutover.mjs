import { Session } from "./cdp.mjs";

// Task 001B — whole-registry versioned storage cutover. Real browser contexts:
// the gate, failure-safe migration, coordinated concurrent writers, legacy
// isolation, recovery states and fail-closed behavior are exercised against the
// running app, not a simulation. Two Sessions in one process share localStorage
// and are both tracked as owned, so multi-tab groups keep both tabs open.
const APP = "http://localhost:8080";
const AUTH = "arvo:project-registry:v2";
const LEGACY = "arvo:project-registry";
const MARKER = "arvo:project-registry:v2:cutover";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };

const reg = (s) => s.ev(`JSON.parse(localStorage.getItem('${AUTH}')||'null')`);
const legacy = (s) => s.ev(`localStorage.getItem('${LEGACY}')`);
const marker = (s) => s.ev(`localStorage.getItem('${MARKER}')`);
const bodyText = (s) => s.ev(`document.body.innerText`);
const clearAll = (s) => s.ev(`localStorage.clear(); true`);
const gateVisible = (s) => s.ev(`!!document.querySelector('input[type="checkbox"]') || /Upgrade project storage|Storage upgraded|Recovery required|could not be read|newer format|missing|damaged|blocked|can't save safely|Upgrading|couldn't finish/i.test(document.body.innerText)`);

const v1Fixture = () => ({
  version: 1,
  futureRoot: { keep: true },
  projects: [{
    id: "qa-p1", name: "QA Legacy Project", description: "d", progress: 10, status: "active",
    tasks: [{ id: "qa-t1", projectId: "qa-p1", title: "legacy task", status: "TODO", priority: "MEDIUM" }],
    documents: [{ id: "qa-d1", projectId: "qa-p1", title: "legacy doc" }],
    memories: [{ id: "qa-m1", projectId: "qa-p1", title: "legacy memory", content: "x", type: "FACT", status: "ACTIVE", importance: "MEDIUM", confidence: "MEDIUM", pinned: false, source: "USER", tags: [], createdAt: "2026-01-01", updatedAt: "2026-01-01" }],
    agents: [], sprints: [], milestones: [], integrations: [], futureProject: 7,
  }],
  universalAgents: [{ id: "qa-u1", name: "Universal", scope: "universal", role: "Research", status: "idle", capabilities: [], skills: [], assignedTaskIds: [], knowledgeAccess: [], memoryAccess: [], activity: [] }],
  orphans: { tasks: [{ id: "qa-o1", projectId: "gone", title: "orphan", status: "TODO", priority: "LOW" }], documents: [], memories: [], agents: [] },
});

const v2Fixture = (origin = "migration") => ({
  ...v1Fixture(), version: 2, revision: 0, origin,
  ...(origin === "migration" ? { migratedAt: "2026-11-08T00:00:00.000Z" } : {}),
});

const setLegacy = (s, doc) => s.ev(`localStorage.setItem('${LEGACY}', ${JSON.stringify(JSON.stringify(doc))}); true`);
const confirmGate = async (s) => {
  await s.wait(`!!document.querySelector('input[type="checkbox"]')`, 8000);
  await s.ev(`document.querySelector('input[type="checkbox"]').click(); true`);
  await s.clickAt(`button`);
};

const s = await Session.create(APP);
try {
  await s.injectHelpers();

  // ── X1: fresh install seeds the new key only ───────────────────────────
  await clearAll(s);
  await s.goto(`${APP}/projects`);
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}')||'null');return !!r&&r.version===2;})()`, 12000);
  const fresh = await reg(s);
  ok("X1a fresh install writes the versioned authoritative key", fresh?.version === 2 && fresh?.origin === "fresh", `version=${fresh?.version} origin=${fresh?.origin}`);
  ok("X1b fresh install does not write the legacy key", (await legacy(s)) === null);
  ok("X1c fresh install needs no cutover marker", (await marker(s)) === null);
  ok("X1d the app renders past the gate", await s.wait(`!document.querySelector('input[type="checkbox"]') && document.body.innerText.includes('Projects')`, 8000).catch(() => false));

  // ── X2: gated, lossless migration from the unified v1 key ──────────────
  await clearAll(s);
  await setLegacy(s, v1Fixture());
  const legacyBefore = await legacy(s);
  await s.goto(`${APP}/projects`);
  ok("X2a reconciliation gate appears for legacy data", await s.wait(`!!document.querySelector('input[type="checkbox"]')`, 10000).catch(() => false));
  const gateCopy = await bodyText(s);
  ok("X2b gate explains closing/reloading other tabs", /every other ArVO tab|Close or reload/i.test(gateCopy));
  ok("X2c gate is honest that closure cannot be verified", /can't detect or verify|cannot|can't/i.test(gateCopy));
  ok("X2d no authoritative key before confirmation", (await reg(s)) === null);
  // Start upgrade is disabled until the checkbox is ticked.
  await s.wait(`!!document.querySelector('input[type="checkbox"]')`, 4000);
  await s.ev(`document.querySelector('input[type="checkbox"]').click(); true`);
  await s.wait(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Start upgrade'));return b&&!b.disabled;})()`, 4000);
  await s.clickAt(`button`);
  ok("X2e migration success screen appears", await s.wait(`document.body.innerText.includes('Storage upgraded')`, 10000).catch(() => false));
  await s.clickAt(`button`); // Continue
  await s.wait(`!document.body.innerText.includes('Storage upgraded')`, 6000).catch(() => false);
  const migrated = await reg(s);
  ok("X2f destination is version 2, migration origin", migrated?.version === 2 && migrated?.origin === "migration", `version=${migrated?.version} origin=${migrated?.origin}`);
  ok("X2g cutover marker written", (await marker(s)) !== null);
  ok("X2h legacy source preserved byte-for-byte", (await legacy(s)) === legacyBefore);
  ok("X2i project + unknown fields survive", migrated?.projects?.[0]?.id === "qa-p1" && migrated?.projects?.[0]?.futureProject === 7 && migrated?.futureRoot?.keep === true);
  ok("X2j every collection survives", migrated?.projects?.[0]?.tasks?.[0]?.id === "qa-t1" && migrated?.projects?.[0]?.documents?.[0]?.id === "qa-d1" && migrated?.projects?.[0]?.memories?.[0]?.id === "qa-m1" && migrated?.universalAgents?.[0]?.id === "qa-u1" && migrated?.orphans?.tasks?.[0]?.id === "qa-o1");

  // ── X3: successful cutover never re-imports legacy edits ───────────────
  await s.ev(`(()=>{const r=JSON.parse(localStorage.getItem('${LEGACY}'));r.projects.push({id:'qa-post',name:'Post-cutover edit',description:'d',tasks:[],documents:[],memories:[],agents:[],sprints:[],milestones:[],integrations:[]});localStorage.setItem('${LEGACY}',JSON.stringify(r));return true;})()`);
  await s.reload();
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}')||'null');return !!r&&r.version===2;})()`, 10000);
  const afterReload = await reg(s);
  ok("X3a post-cutover legacy edit is not re-imported", !afterReload?.projects?.some((p) => p.id === "qa-post"));
  ok("X3b the authoritative project set is unchanged", afterReload?.projects?.some((p) => p.id === "qa-p1"));

  // ── X4: concurrent writers from the same revision lose nothing ─────────
  const sB = await Session.create(`${APP}/projects`);
  await sB.injectHelpers();
  await sB.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}')||'null');return !!r&&r.version===2;})()`, 10000);
  const beforeConcurrent = await reg(s);
  const revBefore = beforeConcurrent.revision;
  const [idA, idB] = await Promise.all([
    s.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');const d=m.newProjectDraft({name:'QA Concurrent A'});const r=await m.saveProject(d);return r.ok?d.id:null;})()`),
    sB.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');const d=m.newProjectDraft({name:'QA Concurrent B'});const r=await m.saveProject(d);return r.ok?d.id:null;})()`),
  ]);
  ok("X4a both concurrent writers report success", !!idA && !!idB, `A=${idA} B=${idB}`);
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}'));return r.projects.some(p=>p.id===${JSON.stringify(idA)})&&r.projects.some(p=>p.id===${JSON.stringify(idB)});})()`, 8000);
  const concurrent = await reg(s);
  ok("X4b both accepted writes persisted (no lost update)", concurrent.projects.some((p) => p.id === idA) && concurrent.projects.some((p) => p.id === idB));
  ok("X4c revision advanced past the shared base", concurrent.revision >= revBefore + 2, `rev ${revBefore} -> ${concurrent.revision}`);

  // ── X5: cross-tab adoption without reload ──────────────────────────────
  const adoptId = await s.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');const d=m.newProjectDraft({name:'QA Adopt Me'});const r=await m.saveProject(d);return r.ok?d.id:null;})()`);
  ok("X5a tab B adopts tab A's write live", await sB.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}'));return r.projects.some(p=>p.id===${JSON.stringify(adoptId)});})()`, 8000).catch(() => false));
  const adoptedInB = await sB.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');return m.getRegistry().projects.some(p=>p.id===${JSON.stringify(adoptId)});})()`);
  ok("X5b tab B in-memory registry converged", adoptedInB === true);
  await sB.close();

  // ── X6: obsolete-tab legacy writes cannot touch the new registry ───────
  const authBeforeLegacyWrite = await s.ev(`localStorage.getItem('${AUTH}')`);
  await s.ev(`localStorage.setItem('${LEGACY}', JSON.stringify({version:1,projects:[{id:'qa-obsolete',name:'Obsolete',description:'d',tasks:[],documents:[],memories:[],agents:[],sprints:[],milestones:[],integrations:[]}],universalAgents:[],orphans:{tasks:[],documents:[],memories:[],agents:[]}})); true`);
  ok("X6a legacy write leaves the authoritative bytes unchanged", (await s.ev(`localStorage.getItem('${AUTH}')`)) === authBeforeLegacyWrite);
  ok("X6b obsolete project never enters the registry", !(await reg(s)).projects.some((p) => p.id === "qa-obsolete"));

  // ── X7: quota failure is an honest no-op ───────────────────────────────
  const beforeQuota = await s.ev(`localStorage.getItem('${AUTH}')`);
  await s.ev(`window.__qaSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='${AUTH}')throw new DOMException('quota','QuotaExceededError');return window.__qaSet.call(this,k,v);};true`);
  const quotaResult = await s.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');const r=await m.saveProject(m.newProjectDraft({name:'QA Should Fail'}));return r;})()`);
  ok("X7a blocked write reports failure, not success", quotaResult?.ok === false && quotaResult?.reason === "storage", JSON.stringify(quotaResult));
  ok("X7b blocked write leaves stored bytes unchanged", (await s.ev(`localStorage.getItem('${AUTH}')`)) === beforeQuota);
  ok("X7c no phantom project in memory", !(await s.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');return m.getRegistry().projects.some(p=>p.name==='QA Should Fail');})()`)));
  await s.ev(`Storage.prototype.setItem=window.__qaSet;true`);

  // ── X7d/X7e: marker persistence is verified and retry is idempotent ────
  await clearAll(s);
  await setLegacy(s, v1Fixture());
  const legacyBeforeMarkerFailure = await legacy(s);
  await s.ev(`window.__qaSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='${MARKER}')throw new DOMException('quota','QuotaExceededError');return window.__qaSet.call(this,k,v);};true`);
  await s.goto(`${APP}/projects`);
  await s.wait(`!!document.querySelector('input[type="checkbox"]')`, 8000);
  await s.ev(`document.querySelector('input[type="checkbox"]').click(); true`);
  await s.clickAt(`button`);
  ok("X7d marker write failure reports upgrade failure", await s.wait(`/couldn't finish|full or blocked/i.test(document.body.innerText)`, 8000).catch(() => false));
  ok("X7e marker write failure preserves destination and legacy", (await reg(s))?.version === 2 && (await legacy(s)) === legacyBeforeMarkerFailure && (await marker(s)) === null);
  await s.ev(`Storage.prototype.setItem=window.__qaSet;true`);
  await s.clickAt(`button`);
  ok("X7f marker write failure retries without duplicate import", await s.wait(`document.body.innerText.includes('Storage upgraded')`, 8000).catch(() => false));
  ok("X7g retry persists a marker", (await marker(s)) !== null && (await reg(s)).projects.filter((p) => p.id === "qa-p1").length === 1);
  await s.clickAt(`button`);

  await clearAll(s);
  await setLegacy(s, v1Fixture());
  await s.ev(`window.__qaSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){const r=window.__qaSet.call(this,k,v);if(k==='${MARKER}')window.__qaSet.call(this,k,JSON.stringify({version:1,at:'2026-11-08T00:00:00.000Z'}));return r;};true`);
  await s.goto(`${APP}/projects`);
  await s.wait(`!!document.querySelector('input[type="checkbox"]')`, 8000);
  await s.ev(`document.querySelector('input[type="checkbox"]').click(); true`);
  await s.clickAt(`button`);
  ok("X7h marker read-back mismatch reports upgrade failure", await s.wait(`/couldn't finish|full or blocked/i.test(document.body.innerText)`, 8000).catch(() => false));
  ok("X7i marker read-back mismatch preserves the destination", (await reg(s))?.version === 2);
  await s.ev(`Storage.prototype.setItem=window.__qaSet;true`);
  await s.clickAt(`button`);
  ok("X7j read-back mismatch retry adopts the existing destination", await s.wait(`document.body.innerText.includes('Storage upgraded')`, 8000).catch(() => false));
  await s.clickAt(`button`);

  // ── X7k/X7l: marker validity is checked around an existing destination ─
  await clearAll(s);
  const validDestinationRaw = JSON.stringify(v2Fixture());
  await s.ev(`localStorage.setItem('${AUTH}',${JSON.stringify(validDestinationRaw)});localStorage.setItem('${MARKER}','not-json');true`);
  await s.goto(`${APP}/projects`);
  ok("X7k corrupt marker with valid destination shows recovery", await s.wait(`/upgrade record|damaged|Recovery/i.test(document.body.innerText)`, 8000).catch(() => false));
  ok("X7l corrupt marker and destination bytes are preserved", (await s.ev(`localStorage.getItem('${AUTH}')`)) === validDestinationRaw && (await marker(s)) === "not-json");

  await clearAll(s);
  await s.ev(`localStorage.setItem('${AUTH}',${JSON.stringify(validDestinationRaw)});true`);
  await s.goto(`${APP}/projects`);
  ok("X7m missing marker with valid destination is completed safely", await s.wait(`localStorage.getItem('${MARKER}')!==null`, 8000).catch(() => false));
  ok("X7n completing a missing marker does not rewrite the destination", (await s.ev(`localStorage.getItem('${AUTH}')`)) === validDestinationRaw);

  await clearAll(s);
  await s.ev(`localStorage.setItem('${AUTH}',${JSON.stringify(validDestinationRaw)});localStorage.setItem('${MARKER}',JSON.stringify({version:1,at:'2026-11-08T00:00:00.000Z'}));true`);
  await s.goto(`${APP}/projects`);
  ok("X7o valid marker and destination are adopted", await s.wait(`document.body.innerText.includes('Projects')`, 8000).catch(() => false));

  // ── X8: interrupted migration (destination persisted, marker absent) ───
  await clearAll(s);
  await setLegacy(s, v1Fixture());
  // Simulate a crash after the destination landed but before the marker.
  await s.ev(`(async()=>{const legacy=JSON.parse(localStorage.getItem('${LEGACY}'));const doc={...legacy,version:2,revision:0,origin:'migration',migratedAt:'2026-11-08T00:00:00.000Z'};localStorage.setItem('${AUTH}',JSON.stringify(doc));return true;})()`);
  await s.goto(`${APP}/projects`);
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}')||'null');return !!r&&r.version===2;})()`, 10000);
  ok("X8a a valid destination is adopted without re-migrating", (await reg(s))?.projects?.[0]?.id === "qa-p1");
  ok("X8b the missing marker is completed on adoption", await s.wait(`localStorage.getItem('${MARKER}')!==null`, 6000).catch(() => false));
  ok("X8c no duplicate project from the retry", (await reg(s)).projects.filter((p) => p.id === "qa-p1").length === 1);

  // ── X9: a valid destination is never overwritten by legacy ─────────────
  await clearAll(s);
  await s.ev(`localStorage.setItem('${AUTH}', JSON.stringify({version:2,revision:3,origin:'fresh',projects:[{id:'qa-dest',name:'Destination',description:'d',tasks:[],documents:[],memories:[],agents:[],sprints:[],milestones:[],integrations:[]}],universalAgents:[],orphans:{tasks:[],documents:[],memories:[],agents:[]}})); true`);
  await setLegacy(s, v1Fixture());
  await s.goto(`${APP}/projects`);
  await s.wait(`document.body.innerText.includes('Projects') || !!document.querySelector('input[type="checkbox"]')`, 8000).catch(() => false);
  const destKept = await reg(s);
  ok("X9a existing destination wins over legacy", destKept?.projects?.some((p) => p.id === "qa-dest") && !destKept?.projects?.some((p) => p.id === "qa-p1"));
  ok("X9b destination revision is not reset", destKept?.revision === 3);

  // ── X10: corrupt destination → recovery, never seeded over ─────────────
  await clearAll(s);
  await s.ev(`localStorage.setItem('${AUTH}', '{{{ not json'); true`);
  await setLegacy(s, v1Fixture());
  await s.goto(`${APP}/projects`);
  ok("X10a corrupt destination shows recovery", await s.wait(`/damaged|could not be read|Recovery/i.test(document.body.innerText)`, 8000).catch(() => false));
  ok("X10b corrupt destination is preserved", (await s.ev(`localStorage.getItem('${AUTH}')`)) === "{{{ not json");
  ok("X10c no seeding over corrupt destination", !(await s.ev(`localStorage.getItem('${AUTH}')`)).includes('"version":2'));

  // ── X11: unsupported destination schema is refused ─────────────────────
  await clearAll(s);
  await s.ev(`localStorage.setItem('${AUTH}', JSON.stringify({version:99,revision:0,origin:'fresh',projects:[],universalAgents:[],orphans:{tasks:[],documents:[],memories:[],agents:[]}})); true`);
  await s.goto(`${APP}/projects`);
  ok("X11a newer schema shows recovery, not coercion", await s.wait(`/newer format|Update ArVO/i.test(document.body.innerText)`, 8000).catch(() => false));
  ok("X11b unsupported document left intact", (await reg(s))?.version === 99);

  // ── X12: corrupt legacy → recovery, no seeding ─────────────────────────
  await clearAll(s);
  await s.ev(`localStorage.setItem('${LEGACY}', '~~~ broken ~~~'); true`);
  await s.goto(`${APP}/projects`);
  ok("X12a corrupt legacy shows recovery", await s.wait(`/legacy data could not be read|damaged|Recovery/i.test(document.body.innerText)`, 8000).catch(() => false));
  ok("X12b no authoritative key seeded over corrupt legacy", (await reg(s)) === null);
  ok("X12c corrupt legacy preserved", (await legacy(s)) === "~~~ broken ~~~");

  // ── X13: removed-after-cutover blocks re-import ────────────────────────
  await clearAll(s);
  await setLegacy(s, v1Fixture());
  await s.ev(`localStorage.setItem('${MARKER}', JSON.stringify({version:1,at:'2026-11-08T00:00:00.000Z'})); true`);
  await s.goto(`${APP}/projects`);
  ok("X13a missing destination after cutover shows recovery", await s.wait(`/missing|removed|cleared|Recovery/i.test(document.body.innerText)`, 8000).catch(() => false));
  ok("X13b legacy is not auto re-imported", (await reg(s)) === null);

  // ── X14: unsupported coordination fails closed ─────────────────────────
  // Strip Web Locks before any page script runs so the registry boots without it.
  const { identifier } = await s.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `Object.defineProperty(Navigator.prototype,'locks',{configurable:true,get:()=>undefined});`,
  });
  await clearAll(s);
  await s.goto(`${APP}/projects`);
  ok("X14a no Web Locks shows the fail-closed screen", await s.wait(`/can't save safely|Web Locks|supported browser/i.test(document.body.innerText)`, 8000).catch(() => false));
  const closedResult = await s.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');return await m.saveProject(m.newProjectDraft({name:'QA No Lock'}));})()`);
  ok("X14b mutation refuses without coordination", closedResult?.ok === false && closedResult?.reason === "unsupported", JSON.stringify(closedResult));
  ok("X14c nothing written without a lock", (await reg(s)) === null);
  await s.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });

  // ── X15: every collection persists through the coordinated path ────────
  await clearAll(s);
  await s.goto(`${APP}/projects`);
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}')||'null');return !!r&&r.version===2;})()`, 12000);
  const pid = (await reg(s)).projects[0].id;
  const written = await s.ev(`(async()=>{
    const m=await import('/src/domains/projects/state/project-registry.ts');
    const stamp=new Date().toISOString();
    const t=await m.setCollection('tasks',prev=>[...prev,{id:'qa-x-t',projectId:${JSON.stringify(pid)},title:'X task',status:'TODO',priority:'MEDIUM',description:'',createdAt:stamp,updatedAt:stamp}]);
    const d=await m.setCollection('documents',prev=>[...prev,{id:'qa-x-d',projectId:${JSON.stringify(pid)},title:'X doc',type:'note',tags:[],summary:'',body:'',updatedAt:stamp,pinned:false,createdAt:stamp}]);
    const mem=await m.setCollection('memories',prev=>[...prev,{id:'qa-x-m',projectId:${JSON.stringify(pid)},title:'X memory',content:'c',type:'FACT',status:'ACTIVE',importance:'MEDIUM',confidence:'MEDIUM',pinned:false,source:'USER',tags:[],createdAt:stamp,updatedAt:stamp}]);
    const a=await m.setCollection('agents',prev=>[...prev,{id:'qa-x-a',projectId:${JSON.stringify(pid)},name:'X agent',scope:'project',role:'Development',specialization:'',status:'draft',icon:'code',description:'',capabilities:[],skills:[],assignedTaskIds:[],knowledgeAccess:[],memoryAccess:[],activity:[],createdAt:stamp,updatedAt:stamp}]);
    return [t.ok,d.ok,mem.ok,a.ok];
  })()`);
  ok("X15a all four collection writes succeed", Array.isArray(written) && written.every(Boolean), JSON.stringify(written));
  await s.reload();
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}')||'null');return !!r&&r.version===2;})()`, 10000);
  const persisted = await reg(s);
  const flat = (col) => [...persisted.projects.flatMap((p) => p[col] || []), ...(persisted.orphans[col] || []), ...(col === "agents" ? persisted.universalAgents : [])];
  ok("X15b task survives reload", flat("tasks").some((x) => x.id === "qa-x-t"));
  ok("X15c knowledge survives reload", flat("documents").some((x) => x.id === "qa-x-d"));
  ok("X15d memory survives reload", flat("memories").some((x) => x.id === "qa-x-m"));
  ok("X15e agent survives reload", flat("agents").some((x) => x.id === "qa-x-a"));

  // ── X16: project delete keep → orphan recovery survives reload ─────────
  const del = await s.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');const d=m.newProjectDraft({name:'QA Delete Keep'});await m.saveProject(d);await m.setCollection('tasks',prev=>[...prev,{id:'qa-del-t',projectId:d.id,title:'kept task',status:'TODO',priority:'MEDIUM',description:'',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}]);const r=await m.removeProject(d.id,'keep');return {id:d.id,ok:r.ok};})()`);
  ok("X16a delete-keep succeeds", del?.ok === true);
  await s.reload();
  await s.wait(`(()=>{const r=JSON.parse(localStorage.getItem('${AUTH}')||'null');return !!r&&r.version===2;})()`, 10000);
  const afterDel = await reg(s);
  ok("X16b deleted project gone after reload", !afterDel.projects.some((p) => p.id === del.id));
  ok("X16c its task recovered as an orphan", afterDel.orphans.tasks.some((t) => t.id === "qa-del-t"));

  ok("X17 run stayed console-clean", s.appErrors().length === 0, s.appErrors()[0]?.slice(0, 200) ?? "");
} finally {
  await s.close();
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, detail] of results) console.log(`${p ? "PASS" : "FAIL"}  ${id}${p ? "" : "  -> " + detail}`);
console.log(`\nSUITEX: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
