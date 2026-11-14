// Suite K — programme Batch 2: demo-mode honesty + context consolidation.
// Defects this pins:
//   #122 ContextPanel renders fabricated completion %, token/latency metrics,
//        health scores, goals, resources, timeline and memory rows that exist in
//        no store, and its rows only toast ("Opening X") because no destination
//        exists; #123 message like/dislike lives in component state and is gone
//        on reload; #112 three agent rosters compete (registry, the legacy
//        arvo:agents flat key, and the BASE_AGENTS chat personas) while the
//        Workspace panel and live strip invent agent work that never happened.
// Every expectation is derived page-side from arvo:project-registry, so the
// suite asserts "matches the store" rather than "matches a number typed here".
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };

const s = await Session.create(`${BASE}/workspace`);

const settle = (ms = 1500) => new Promise((r) => setTimeout(r, ms));
const cleanErrs = () => s.appErrors();
const REG = `JSON.parse(localStorage.getItem('arvo:project-registry')||'null')`;
const convs = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);
const byId = async (id) => (await convs()).find((c) => c.id === id);
const toastText = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
const noToasts = () => s.wait(`(()=>document.querySelectorAll('[data-sonner-toast]').length===0)()`, 9000).catch(() => false);
/** Toasts stack and live ~4s, so a "this action must not claim X" check is only
 *  sound against the toasts that action added — otherwise a leftover from the
 *  previous step produces a spurious failure. Snapshot, act, read the delta. */
const toastSet = () => s.ev(`(()=>[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.trim()))()`);
const freshToasts = async (before, ms = 4000) => {
  const deadline = Date.now() + ms;
  for (;;) {
    const fresh = (await toastSet().catch(() => [])).filter((t) => !before.includes(t));
    if (fresh.length || Date.now() > deadline) return fresh;
    await new Promise((r) => setTimeout(r, 120));
  }
};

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
    await new Promise((r) => setTimeout(r, 150));
  }
};

const clickWhere = async (predicate, what, waitMs = 8000) => {
  const pt = await at(predicate, what, waitMs);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};

const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;

const setInput = async (sel, val) => {
  await s.wait(`(()=>!!(${sel}))()`, 6000);
  await s.ev(`window.__qa.setInput(${sel},${JSON.stringify(val)})`);
};

const sendInComposer = async (text) => {
  await settle(900);
  await setInput("document.querySelector('textarea')", text);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send') && !b.disabled && b.getBoundingClientRect().width>0)`, "Send button");
};

const awaitReply = async (chatId, waitMs = 30000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const c = await byId(chatId);
    const msgs = c?.messages ?? [];
    const last = msgs[msgs.length - 1];
    if (last && last.role === "assistant" && last.pending !== true && last.content.length > 5) return last.content;
    if (Date.now() > deadline) return null;
    await new Promise((r) => setTimeout(r, 300));
  }
};

// Like/Dislike of the visible chat, in message order: [0]=Like1 [1]=Dislike1 …
const FB = `[...document.querySelectorAll('button')].filter(b=>/^(like|dislike)$/i.test(((b.getAttribute('aria-label')||'')+' '+(b.title||'')).trim()) && b.getBoundingClientRect().width>0)`;

/** The Workspace selects a chat from the URL hash, which is the only
 *  deterministic way to prove which conversation a control belongs to. */
const showChat = async (chatId) => {
  await s.ev(`location.hash = ${JSON.stringify(`#${chatId}`)}`);
  await s.wait(`(()=>!!(${FB})[0])()`, 8000).catch(() => false);
  await settle(600);
};

/** Page-side probe kit: the panel is located by its own header, so the suite
 *  reads the same sections before and after the panel gains data hooks. */
const installK = () => s.ev(`(() => {
  const K = {
    panel() {
      const byAttr = document.querySelector('[data-slot=context-panel]');
      if (byAttr) return byAttr;
      const head = [...document.querySelectorAll('p,span,div,h2,h3')].find(e => e.childElementCount === 0 && e.textContent.trim() === 'Project Context');
      return head ? (head.closest('.flex.h-full') || (head.parentElement ? head.parentElement.parentElement : null)) : null;
    },
    panelText() { const p = K.panel(); return p ? p.innerText : ''; },
    section(key, label) {
      const p = K.panel(); if (!p) return null;
      const byAttr = p.querySelector('[data-section=' + key + ']');
      if (byAttr) return byAttr;
      const t = [...p.querySelectorAll('button')].find(b => b.textContent.toUpperCase().includes(label.toUpperCase()));
      return t ? (t.closest('.border-b') || t.parentElement) : null;
    },
    sectionText(key, label) { const r = K.section(key, label); return r ? r.innerText : ''; },
    open(key, label) {
      const r = K.section(key, label); if (!r) return 'no-section';
      const t = [...r.querySelectorAll('button')].find(b => b.hasAttribute('aria-expanded'));
      if (!t) return 'no-trigger';
      if (t.getAttribute('aria-expanded') !== 'true') t.click();
      return t.getAttribute('aria-expanded');
    },
    hasPct(text, n) { return new RegExp('(^|[^0-9])' + n + '%').test(text); },
    expect(pid) {
      const R = ${REG};
      if (!R) return { ok: false, why: 'no registry', agentNames: [], docTitles: [], memoryTexts: [], taskTitles: [], activityTexts: [] };
      const p = R.projects.find(x => x.id === pid);
      if (!p) return { ok: false, why: 'no project ' + pid, agentNames: [], docTitles: [], memoryTexts: [], taskTitles: [], activityTexts: [] };
      const total = (p.tasks || []).length;
      const done = (p.tasks || []).filter(t => t.status === 'DONE').length;
      const agents = (p.agents || []).concat(R.universalAgents || []);
      return {
        ok: true, total, done, pct: total ? Math.round(done / total * 100) : null,
        agentNames: agents.map(a => a.name),
        docTitles: (p.documents || []).map(d => d.title),
        memoryTitles: (p.memories || []).filter(m => m.status !== 'ARCHIVED').map(m => m.title),
        memoryTexts: (p.memories || []).filter(m => m.status !== 'ARCHIVED').map(m => m.content || m.summary || ''),
        taskTitles: (p.tasks || []).map(t => t.title),
        activityTexts: agents.flatMap(a => (a.activity || []).map(e => e.text)),
      };
    },
    registryTotal() {
      const R = ${REG};
      return R ? R.projects.flatMap(x => x.agents || []).concat(R.universalAgents || []).length : 0;
    },
    msgFeedback(chatId) {
      const cs = JSON.parse(localStorage.getItem('arvo:conversations') || '[]');
      return (cs.find(x => x.id === chatId)?.messages || []).filter(m => m.role === 'assistant')
        .map(m => (m.feedback === undefined ? null : m.feedback));
    },
    msgIds(chatId) {
      const cs = JSON.parse(localStorage.getItem('arvo:conversations') || '[]');
      return (cs.find(x => x.id === chatId)?.messages || []).map(m => m.id).join(',');
    },
  };
  window.__k = K;
  return true;
})()`);

/** `Session.reload()` navigates to the identical URL, but a URL already carrying
 *  a chat hash is a same-document navigation, so no load event ever fires and the
 *  60s event wait times out. Page.reload always reloads. Readiness is proven by a
 *  window marker that only the old document can have — window globals die with it —
 *  followed by the shared hydration gate, rather than by any fixed sleep. */
const hardReload = async () => {
  await s.ev(`window.__qaBootMarker = 1; true`).catch(() => false);
  await s.send("Page.reload", {});
  await s.wait(`(()=>typeof window.__qaBootMarker === 'undefined')()`, 45000).catch(() => false);
  await s.hydrated();
  await s.injectHelpers();
};

const LABELS = [
  ["runtime", "Runtime"], ["health", "Project Health"], ["goals", "Goals"],
  ["knowledge", "Knowledge"], ["activity", "Activity"], ["memory", "Memory"],
];
/** Collapsed sections keep their text out of innerText, so every section is
 *  opened before the absence checks run — otherwise a fabrication could hide. */
const openAll = async () => {
  for (const [key, label] of LABELS) {
    await s.ev(`window.__k.open(${JSON.stringify(key)},${JSON.stringify(label)})`).catch(() => "throw");
  }
  await s.wait(`(()=>{const p=window.__k.panel(); return !!p && p.innerText.length>0;})()`, 4000).catch(() => false);
};

const check = async (expr, id) => {
  const r = await s.ev(expr).catch((e) => ({ pass: false, detail: `threw: ${String(e.message || e).slice(0, 90)}` }));
  ok(id, r?.pass, r?.detail ?? "");
  return r;
};

const PERSONAS = ["UI Designer", "Backend Engineer", "QA Reviewer", "Frontend Engineer", "Product Manager"];
const FAKE_RESOURCES = ["dashboard.fig", "logos.zip", "budgets.sql", "arvo-core", "Design Brief v0.2"];
const FAKE_TIMELINE = ["Generated PRD", "Completed Design Brief", "Generating Components", "Queued audit pass", "Compiled competitor scan", "Wired Plaid sandbox"];
const FAKE_MEMORY = ["Founder & full-stack", "Direct, concise", "Shipping Arvo v1", "TanStack, Tailwind, Supabase"];
const FAKE_GOALS = ["Ship Forge Workspace v1", "Reduce onboarding to", "Hit 100 active builders"];
const DECOR = FAKE_RESOURCES.concat(FAKE_GOALS, FAKE_MEMORY, FAKE_TIMELINE);

const join = (arr) => (arr || []).join(", ");
const lit = (arr) => JSON.stringify(arr);

async function panelOnProject(pid) {
  await s.goto(`${BASE}/projects/${pid}/workspace`);
  await installK();
  await s.wait(`(()=>!!window.__k.panel())()`, 25000);
  await settle();
  await openAll();
}

/** Real mouse click on the node a page-side expression points at (it returns
 *  "x,y" once visible), so icon-only controls and links are clickable. */
async function clickAtPoint(expr, what) {
  const pt = await s.wait(`(()=>{const v=(${expr}); if(!v) return null;
    const parts=String(v).split(','); if(parts.length!==2) return null;
    const x=Number(parts[0]), y=Number(parts[1]);
    if(!(x>0 && y>0)) return null;
    return {x:x, y:y};})()`, 8000).catch(() => null);
  if (!pt) return false;
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
  await settle(1300);
  return true;
}

try {
  // ── Fresh profile, then bootstrap the registry through a normal page load ──
  await s.ev(`["arvo:project-registry","arvo:project-registry:rev","arvo:conversations","arvo:conversations:rev","arvo:agents","arvo:tasks","arvo:knowledge","arvo:memory"].forEach(k=>localStorage.removeItem(k)); true`);
  await panelOnProject("p1");
  s.consoleErrors.length = 0;

  // ── K0: controls — the fixture and the panel are where we think they are ───
  await check(`(()=>{const e=window.__k.expect('p1');
    return {pass: e.ok && e.total>0 && e.done>0 && e.docTitles.length>0 && e.memoryTexts.length>0 && e.agentNames.length>0,
      detail: JSON.stringify({total:e.total, done:e.done, pct:e.pct, docs:e.docTitles.length, mem:e.memoryTexts.length, agents:e.agentNames.length, why:e.why})};})()`,
    "K0a registry fixture has tasks, docs, memory and agents");
  await check(`(()=>({pass: !!window.__k.panel(), detail: window.__k.panel() ? 'panel found' : 'NO PANEL'}))()`,
    "K0b ContextPanel is present on a project workspace");
  await check(`(()=>{const h=window.__k.sectionText('runtime','Runtime');
    return {pass: /canned text/i.test(h) && /none connected/i.test(h)
        && !/claude|sonnet|gpt|gemini/i.test(h) && !/Mode\\b/.test(h),
      detail: h.replace(/\\s+/g,' ').slice(0,120)};})()`,
    "K0c Runtime states canned text and names no model or mode");
  await check(`(()=>{const t=window.__k.panelText();
    return {pass: !t.includes('undefined') && !t.includes('NaN'), detail: t.replace(/\\s+/g,' ').slice(0,90)};})()`,
    "K0d panel renders no undefined or NaN leakage");

  // ── K1 (#122): the fabricated numbers and lists are gone ───────────────────
  await check(`(()=>{const e=window.__k.expect('p1'); const t=window.__k.panelText();
    return {pass: window.__k.hasPct(t, e.pct) && !t.includes('68%'),
      detail: 'derived=' + e.pct + 'pct shown=' + window.__k.hasPct(t, e.pct) + ' has68=' + t.includes('68%')};})()`,
    "K1a completion is derived from this project tasks, not a fixed 68 percent");
  await check(`(()=>{const t=window.__k.panelText(); const has=t.includes('12.4k')||t.includes('200k');
    return {pass: !has, detail: has ? 'fabricated token metric shown' : 'no token claim'};})()`,
    "K1b no invented token usage, an unavailable state instead of a number");
  await check(`(()=>{const t=window.__k.panelText();
    return {pass: !t.includes('1.2s'), detail: t.includes('1.2s') ? 'fabricated latency shown' : 'no latency claim'};})()`,
    "K1c no invented model latency");
  await check(`(()=>{const t=window.__k.panelText(); const hits=['Build Readiness','82%','91%'].filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: hits.join(", ")};})()`,
    "K1d fabricated health scores Build Readiness 82 and Project Health 91 removed");
  await check(`(()=>{const t=window.__k.panelText();
    const chip=/missing/i.test(t) && t.includes('Testing') && t.includes('Deployment');
    return {pass: !chip, detail: chip ? 'Missing Testing/Deployment coverage claim still made' : 'no missing-coverage claim'};})()`,
    "K1e no fabricated missing-coverage claim");
  await check(`(()=>{const t=window.__k.panelText(); const hits=${lit(FAKE_GOALS)}.filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: hits.join(", ")};})()`,
    "K1f invented Goals list removed");
  await check(`(()=>{const t=window.__k.panelText(); const hits=${lit(FAKE_RESOURCES)}.filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: hits.join(", ")};})()`,
    "K1g invented resource filenames removed");
  await check(`(()=>{const t=window.__k.panelText(); const hits=${lit(FAKE_TIMELINE)}.filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: hits.join(", ")};})()`,
    "K1h invented timeline events removed");
  await check(`(()=>{const t=window.__k.panelText(); const hits=${lit(FAKE_MEMORY)}.filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: hits.join(", ")};})()`,
    "K1i invented memory rows removed");

  // Panel rows must do something real, not toast about a destination that never opens.
  const rowBaseline = await toastSet();
  const rowBefore = await s.ev("location.pathname");
  const rowClicked = await clickAtPoint(`(()=>{const r=window.__k.section('knowledge','Resources'); if(!r) return null;
    const el=[...r.querySelectorAll('a,button')].find(e=>!e.hasAttribute('aria-expanded') && e.getBoundingClientRect().width>0);
    if(!el) return null; el.scrollIntoView({block:'center',behavior:'instant'});
    const x=el.getBoundingClientRect(); if(x.width===0) return null;
    return Math.round(x.x+x.width/2)+','+Math.round(x.y+x.height/2);})()`, "panel knowledge row");
  const rowAfter = await s.ev("location.pathname");
  const rowToast = (await freshToasts(rowBaseline, 1500)).join(" | ");
  ok("K1j a panel row navigates for real and never fakes an Opening toast",
    !!rowClicked && rowAfter !== rowBefore && !/opening/i.test(rowToast),
    `clicked=${rowClicked} path ${rowBefore} -> ${rowAfter} toast="${rowToast.slice(0, 70)}"`);
  // A real navigation leaves the workspace, so the panel is re-opened before the
  // next assertion instead of probing a page that no longer has one.
  await panelOnProject("p1");

  const cardBaseline = await toastSet();
  const cardBefore = await s.ev("location.pathname");
  const composerBefore = await s.ev(`(document.querySelector('textarea')?.value ?? '')`);
  const cardClicked = await clickAtPoint(`(()=>{const p=window.__k.panel(); if(!p) return null;
    const b=[...p.querySelectorAll('button,a')].find(x=>/Suggested next|Run action/i.test(x.innerText) && x.getBoundingClientRect().width>0);
    if(!b) return null; b.scrollIntoView({block:'center',behavior:'instant'});
    const x=b.getBoundingClientRect(); if(x.width===0) return null;
    return Math.round(x.x+x.width/2)+','+Math.round(x.y+x.height/2);})()`, "suggested action card");
  if (cardClicked) {
    const cardAfter = await s.ev("location.pathname");
    const composerAfter = await s.ev(`(document.querySelector('textarea')?.value ?? '')`);
    const cardToast = (await freshToasts(cardBaseline, 1500)).join(" | ");
    ok("K1k the suggested-action card performs a real action",
      (cardAfter !== cardBefore || composerAfter !== composerBefore) && !/opening/i.test(cardToast),
      `path ${cardBefore} -> ${cardAfter} composer "${composerBefore.slice(0, 20)}" -> "${composerAfter.slice(0, 20)}" toast="${cardToast.slice(0, 60)}"`);
  } else {
    ok("K1k the suggested-action card performs a real action", true, "card omitted, nothing to fake");
  }
  await panelOnProject("p1");

  // ── K2 (#122): the real store data is actually on screen ───────────────────
  await check(`(()=>{const e=window.__k.expect('p1'); const sec=window.__k.sectionText('knowledge','Knowledge');
    const hits=e.docTitles.filter(x=>sec.includes(x));
    return {pass: hits.length>=2, detail: 'real docs shown=[' + hits.join(", ") + '] of ' + e.docTitles.length};})()`,
    "K2a the panel lists this project knowledge entries");
  // Feature 003 D1/D4: the rail reports project state, it does not staff a
  // fictional crew. The Agents section is gone, so the section set is asserted
  // exactly and no BASE_AGENTS persona may appear anywhere in the rail.
  await check(`(()=>{const p=document.querySelector('[data-slot=context-panel]');
    const secs=p?[...p.querySelectorAll('[data-section]')].map(x=>x.getAttribute('data-section')):[];
    const t=window.__k.panelText(); const persona=${lit(PERSONAS)}.filter(x=>t.includes(x));
    return {pass: JSON.stringify(secs)===JSON.stringify(['runtime','knowledge','memory','activity'])
        && !/active agents/i.test(t) && persona.length===0,
      detail: 'sections=' + JSON.stringify(secs) + ' persona=' + persona.join(", ")};})()`,
    "K2b the rail is the four real sections with no agents and no personas");
  await check(`(()=>{const e=window.__k.expect('p1'); const sec=window.__k.sectionText('memory','Memory');
    const hits=e.memoryTitles.filter(x=>x && sec.includes(x));
    return {pass: hits.length>=1, detail: 'real memories shown=[' + hits.join(", ") + '] of ' + e.memoryTitles.length};})()`,
    "K2c the memory section shows this project stored memories");
  await check(`(()=>{const e=window.__k.expect('p1'); const sec=window.__k.sectionText('activity','Activity');
    const pool=e.taskTitles.concat(e.activityTexts);
    const hits=pool.filter(x=>x && sec.includes(x));
    return {pass: hits.length>=1, detail: 'derived events=[' + hits.join(", ").slice(0,80) + '] section=' + sec.replace(/\\s+/g,' ').slice(0,60)};})()`,
    "K2d the activity feed is derived from real task and agent events");

  // Scoping: another project must show its own numbers, not p1's. The product
  // ships one seeded demo project, so the "other project" is injected here as a
  // fixture with its own entities rather than borrowed from a second seed.
  await s.ev(`(()=>{const R=${REG}; if(!R) return false;
    if(R.projects.some(x=>x.id==='qa-k-scoped')) return true;
    const stamp=new Date().toISOString();
    const task=(id,status)=>({id,projectId:'qa-k-scoped',title:'QA Scoped Task '+id,description:'',status,
      priority:'MEDIUM',createdAt:stamp,updatedAt:stamp,completedAt:status==='DONE'?stamp:null,order:0});
    const agent={id:'qa-k-scoped-agent',name:'Scoped QA Agent',scope:'project',projectId:'qa-k-scoped',
      role:'QA',description:'fixture',specialization:'fixture',status:'active',icon:'shield',
      capabilities:[],skills:[],assignedTaskIds:[],knowledgeAccess:['qa-k-scoped-doc'],memoryAccess:['qa-k-scoped-mem'],
      activity:[{id:'qa-k-scoped-av1',kind:'config',text:'Scoped agent config event',at:stamp}],
      createdAt:stamp,updatedAt:stamp,lastActiveAt:stamp};
    const blank=Object.assign({},R.projects.find(x=>x.id==='p1'),{id:'qa-k-scoped',name:'QA Scoped Project',
      tasks:[task('qa-k-sc-t1','DONE'),task('qa-k-sc-t2','TODO'),task('qa-k-sc-t3','TODO')],
      documents:[{id:'qa-k-scoped-doc',projectId:'qa-k-scoped',type:'NOTE',title:'QA Scoped Document',
        content:'fixture',description:'',tags:[],pinned:false,createdAt:stamp,updatedAt:stamp}],
      memories:[{id:'qa-k-scoped-mem',projectId:'qa-k-scoped',type:'FACT',title:'QA Scoped Memory',
        content:'scoped fixture memory',importance:'MEDIUM',status:'ACTIVE',confidence:'MEDIUM',
        pinned:false,source:'USER',tags:[],createdAt:stamp,updatedAt:stamp,lastConfirmedAt:stamp}],
      agents:[agent],sprints:[],milestones:[],integrations:[]});
    R.projects.push(blank);
    localStorage.setItem('arvo:project-registry', JSON.stringify(R));
    const rev=Number(localStorage.getItem('arvo:project-registry:rev')||'0');
    localStorage.setItem('arvo:project-registry:rev', JSON.stringify(rev+1));
    return true;})()`);
  await panelOnProject("qa-k-scoped");
  await check(`(()=>{const e=window.__k.expect('qa-k-scoped'); const t=window.__k.panelText();
    return {pass: window.__k.hasPct(t, e.pct) && !t.includes('68%'),
      detail: 'scoped derived=' + e.pct + 'pct (' + e.done + ' of ' + e.total + ') has68=' + t.includes('68%')};})()`,
    "K2e completion is re-derived per project, not a constant");
  // The rail has no agents section any more, so the per-project guarantee moves
  // to what it does show: this project's own knowledge, and none of p1's events.
  await check(`(()=>{const R=${REG}; const U=(R.universalAgents||[]).flatMap(a=>(a.activity||[]).map(x=>x.text));
    const own=(R.projects.find(x=>x.id==='p1').agents||[]).flatMap(a=>(a.activity||[]).map(x=>x.text)).filter(x=>U.indexOf(x)<0);
    const t=window.__k.panelText(); const sec=window.__k.sectionText('knowledge','Knowledge');
    const leaked=own.filter(x=>t.includes(x));
    return {pass: leaked.length===0 && sec.includes('QA Scoped Document')
        && !document.querySelector('[data-slot=context-panel] [data-section="agents"]'),
      detail: 'p1-only events leaked=[' + leaked.join(", ").slice(0, 60) + '] scoped doc shown='
        + sec.includes('QA Scoped Document')};})()`,
    "K2f the rail is scoped to the opened project and leaks no other project events");
  await check(`(()=>{const t=window.__k.panelText(); const leaked=${lit(["Architecture Overview", "Product Requirements v2"])}.filter(x=>t.includes(x));
    return {pass: leaked.length===0, detail: leaked.join(", ")};})()`,
    "K2g the scoped project panel leaks no p1 documents");

  // A project with no tasks must not invent progress or decoration.
  await s.ev(`(()=>{const R=${REG}; if(!R) return false;
    const src=R.projects.find(x=>x.id==='p1'); if(!src) return false;
    if(R.projects.some(x=>x.id==='qa-k-empty')) return true;
    const blank=Object.assign({}, src, {id:'qa-k-empty', name:'QA Empty Project', tasks:[], documents:[], memories:[], agents:[], sprints:[], milestones:[], integrations:[]});
    R.projects.push(blank);
    localStorage.setItem('arvo:project-registry', JSON.stringify(R));
    const rev=Number(localStorage.getItem('arvo:project-registry:rev')||'0');
    localStorage.setItem('arvo:project-registry:rev', JSON.stringify(rev+1));
    return true;})()`);
  await panelOnProject("qa-k-empty");
  await check(`(()=>{const t=window.__k.panelText();
    return {pass: !t.includes('68%') && !window.__k.hasPct(t, 29),
      detail: 'has68=' + t.includes('68%') + ' has29=' + window.__k.hasPct(t, 29) + ' text=' + t.replace(/\\s+/g,' ').slice(0,80)};})()`,
    "K2h a task-less project shows no fabricated completion");
  await check(`(()=>{const t=window.__k.panelText(); const hits=${lit(DECOR)}.filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: hits.join(", ").slice(0, 130)};})()`,
    "K2i a task-less project shows no seeded decoration at all");

  // The global workspace has no project, so it must not claim one's progress.
  await s.goto(`${BASE}/workspace`);
  await installK();
  await s.wait(`(()=>!!window.__k.panel())()`, 25000).catch(() => false);
  await settle();
  await openAll();
  await check(`(()=>{const t=window.__k.panelText();
    return {pass: !!t && !t.includes('68%'), detail: 'len=' + t.length + ' has68=' + t.includes('68%')};})()`,
    "K2j the global workspace panel claims no project completion");

  // ── K3 (#123): message feedback is durable ─────────────────────────────────
  await panelOnProject("p1");
  await clickWhere(btn("New chat", true), "New chat");
  await sendInComposer("QA K feedback thread one");
  const fbChat = (await convs()).find((c) => (c.messages ?? []).some((m) => m.content === "QA K feedback thread one"));
  ok("K3f1 feedback fixture chat created", !!fbChat?.id, fbChat?.id ?? "none");
  await awaitReply(fbChat.id);
  await showChat(fbChat.id);

  await check(`(()=>{const b=${FB}; const named=b.filter(x=>x.getAttribute('aria-pressed')!==null);
    return {pass: b.length>0 && named.length===b.length, detail: named.length + '/' + b.length + ' feedback buttons expose aria-pressed'};})()`,
    "K3a feedback buttons expose an accessible pressed state");

  const idsBefore = await s.ev(`window.__k.msgIds(${JSON.stringify(fbChat.id)})`);
  await clickWhere(`(${FB})[0]`, "Like on reply 1");
  await settle(700);
  await check(`(()=>{const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)});
    return {pass: f[0]==='up', detail: 'stored=' + JSON.stringify(f)};})()`,
    "K3b liking a reply writes it into the conversation store");
  await check(`(()=>{const b=${FB}; const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)});
    return {pass: b[0]?.getAttribute('aria-pressed')==='true' && b[1]?.getAttribute('aria-pressed')==='false' && f[0]==='up',
      detail: 'like=' + b[0]?.getAttribute('aria-pressed') + ' dislike=' + b[1]?.getAttribute('aria-pressed') + ' stored=' + JSON.stringify(f)};})()`,
    "K3c the pressed state reflects the stored value");

  await hardReload();
  await installK();
  await s.wait(`(()=>${FB}[0])()`, 25000).catch(() => false);
  await settle(600);
  await check(`(()=>{const b=${FB}[0]; const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)});
    return {pass: b?.getAttribute('aria-pressed')==='true' && f[0]==='up',
      detail: 'after reload pressed=' + b?.getAttribute('aria-pressed') + ' stored=' + JSON.stringify(f)};})()`,
    "K3d feedback survives a reload");

  await clickWhere(`(${FB})[1]`, "Dislike on reply 1");
  await settle(700);
  await check(`(()=>{const b=${FB}; const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)});
    return {pass: f[0]==='down' && b[0]?.getAttribute('aria-pressed')==='false' && b[1]?.getAttribute('aria-pressed')==='true',
      detail: 'stored=' + JSON.stringify(f) + ' like=' + b[0]?.getAttribute('aria-pressed') + ' dislike=' + b[1]?.getAttribute('aria-pressed')};})()`,
    "K3e like and dislike are mutually exclusive and both persist");

  await clickWhere(`(${FB})[1]`, "Dislike again (toggle off)");
  await settle(700);
  await check(`(()=>{const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)}); const b=${FB};
    return {pass: (f[0]===null||f[0]===undefined) && b.every(x=>x.getAttribute('aria-pressed')==='false'),
      detail: 'stored=' + JSON.stringify(f) + ' pressed=' + b.map(x=>x.getAttribute('aria-pressed')).join('/')};})()`,
    "K3f re-clicking the active button clears the stored feedback");

  await sendInComposer("QA K feedback thread two");
  await awaitReply(fbChat.id);
  await settle(700);
  const replyCount = await s.ev(`window.__k.msgFeedback(${JSON.stringify(fbChat.id)}).length`);
  ok("K3f2 second reply fixture ready", replyCount >= 2, `assistant replies=${replyCount}`);
  await clickWhere(`(${FB})[0]`, "Like on reply 1 only");
  await settle(700);
  await check(`(()=>{const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)});
    return {pass: f[0]==='up' && (f[1]===null||f[1]===undefined), detail: JSON.stringify(f)};})()`,
    "K3g feedback is per message not per conversation");

  await clickWhere(btn("New chat", true), "New chat");
  await sendInComposer("QA K other chat");
  const otherChat = (await convs()).find((c) => (c.messages ?? []).some((m) => m.content === "QA K other chat"));
  await awaitReply(otherChat?.id);
  await settle(600);
  await check(`(()=>{const f=window.__k.msgFeedback(${JSON.stringify(otherChat?.id ?? '')});
    return {pass: f.length>0 && f.every(x=>x===null||x===undefined), detail: JSON.stringify(f)};})()`,
    "K3h a different chat starts with no inherited feedback");

  await showChat(fbChat.id);
  await s.wait(`(()=>${FB}[0]?.getAttribute('aria-pressed')==='true')()`, 6000).catch(() => false);
  await check(`(()=>{const b=${FB}[0];
    return {pass: b?.getAttribute('aria-pressed')==='true', detail: 'pressed=' + b?.getAttribute('aria-pressed')};})()`,
    "K3i switching back restores the stored pressed state");

  // A blocked write must never look like a durable success.
  await s.ev(`(()=>{ window.__kRestore = Storage.prototype.setItem;
    Storage.prototype.setItem = function(){ throw new DOMException('exceeded the quota','QuotaExceededError'); }; return true;})()`);
  const feedbackBaseline = await toastSet();
  await clickWhere(`(${FB})[1]`, "Dislike while storage is blocked");
  const blockedToast = (await freshToasts(feedbackBaseline)).join(" | ");
  await s.ev(`(()=>{ if(window.__kRestore) Storage.prototype.setItem = window.__kRestore; return true;})()`);
  ok("K3j a failed feedback write never claims success",
    !!blockedToast && /couldn|failed|blocked|not saved|not stored/i.test(blockedToast) && !/thanks|saved|recorded|added/i.test(blockedToast),
    `toast="${blockedToast.slice(0, 90)}"`);
  await check(`(()=>{const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)});
    return {pass: f[0]==='up' && (f[1]===null||f[1]===undefined), detail: JSON.stringify(f)};})()`,
    "K3k the blocked write left the stored document untouched");

  await noToasts();
  await clickWhere(`(${FB})[1]`, "Dislike after storage recovered");
  await settle(800);
  await check(`(()=>{const f=window.__k.msgFeedback(${JSON.stringify(fbChat.id)});
    return {pass: f[0]==='down', detail: JSON.stringify(f)};})()`,
    "K3l after recovery the action persists instead of staying component-only");

  const idsAfter = await s.ev(`window.__k.msgIds(${JSON.stringify(fbChat.id)})`);
  ok("K3m message order and ids are untouched by feedback writes", String(idsAfter).startsWith(String(idsBefore)),
    `${String(idsBefore).slice(0, 30)}... -> ${String(idsAfter).slice(0, 30)}...`);

  // ── K4 (#112): one agent roster ────────────────────────────────────────────
  await panelOnProject("p1");
  // With no Agents section, the persona guard widens from one section to the
  // whole rail: a BASE_AGENTS persona must not surface anywhere in the panel.
  await check(`(()=>{const t=window.__k.panelText(); const hits=${lit(PERSONAS)}.filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: 'invented personas in panel: ' + hits.join(", ")};})()`,
    "K4a the rail shows no BASE_AGENTS chat personas anywhere");
  await check(`(()=>{const t=window.__k.panelText();
    const hits=['Generating interface','Waiting on design','Requirements captured'].filter(x=>t.includes(x));
    return {pass: hits.length===0, detail: hits.join(", ")};})()`,
    "K4b no invented per-agent task strings while idle");

  // While a reply streams, no simulated agent may be presented as working.
  await clickWhere(btn("New chat", true), "New chat");
  await sendInComposer("QA K stream probe");
  const streamChat = (await convs()).find((c) => (c.messages ?? []).some((m) => m.content === "QA K stream probe"));
  let probe = null;
  const probeDeadline = Date.now() + 9000;
  while (Date.now() < probeDeadline && !probe) {
    probe = await s.ev(`(()=>{const cs=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
      const c=cs.find(x=>x.id===${JSON.stringify(streamChat?.id ?? "")});
      const m=(c?.messages||[]).slice(-1)[0];
      if(!(m && m.role==='assistant' && m.pending===true)) return null;
      const main=document.querySelector('main')||document.body; const txt=main.innerText;
      return {strip:/Agents at work/i.test(txt),
        fake:(txt.match(/working|thinking|queued/gi)||[]).map(x=>x.toLowerCase()).filter((v,i,a)=>a.indexOf(v)===i),
        personas:${lit(PERSONAS)}.filter(x=>txt.includes(x))};})()`).catch(() => null);
    if (!probe) await new Promise((r) => setTimeout(r, 60));
  }
  ok("K4f1 streaming window observed", !!probe, JSON.stringify(probe ?? null).slice(0, 90));
  ok("K4c no simulated agents-at-work strip during a reply", !probe?.strip, probe ? `strip=${probe.strip}` : "no sample taken");
  ok("K4d no fabricated agent statuses during a reply",
    !!probe && probe.fake.length === 0 && probe.personas.length === 0,
    probe ? `statuses=[${join(probe.fake)}] personas=[${join(probe.personas)}]` : "no sample");
  await awaitReply(streamChat?.id);

  // The registry is the roster: an agent added there must reach every consumer.
  await s.goto(`${BASE}/agents`);
  await installK();
  await s.wait(`(()=>/Agent/i.test(document.body.innerText))()`, 25000).catch(() => false);
  const beforeAdd = await s.ev(`window.__k.registryTotal()`);
  await s.ev(`(()=>{const R=${REG}; const p=R.projects.find(x=>x.id==='p1');
    if(p && !p.agents.some(a=>a.id==='qa-k-agent')){
      p.agents.push({id:'qa-k-agent', name:'QA Added Agent', description:'Added by suite K to prove one roster.',
        scope:'project', projectId:'p1', role:'QA', specialization:'Regression', status:'active', icon:'shield',
        capabilities:[], skills:[], assignedTaskIds:[], knowledgeAccess:[], memoryAccess:[], activity:[],
        createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()});
      localStorage.setItem('arvo:project-registry', JSON.stringify(R));
      const rev=Number(localStorage.getItem('arvo:project-registry:rev')||'0');
      localStorage.setItem('arvo:project-registry:rev', JSON.stringify(rev+1));
    }
    return true;})()`);
  await hardReload();
  await settle(800);
  const agentsShows = await s.wait(`(()=>/QA Added Agent/.test(document.body.innerText))()`, 25000).catch(() => false);
  ok("K4f2 the registry-backed Agent Center shows the added agent", !!agentsShows, `roster before add=${beforeAdd}`);

  await s.ev(`localStorage.removeItem('arvo:agents'); true`);
  await s.goto(`${BASE}/forge`);
  await installK();
  await settle(1500);
  const forgeShows = await s.wait(`(()=>/QA Added Agent/.test(document.body.innerText))()`, 20000).catch(() => false);
  ok("K4e Forge orchestra reads the same roster as the Agent Center", !!forgeShows,
    `QA Added Agent visible on /forge = ${!!forgeShows}`);
  await check(`(()=>{const total=window.__k.registryTotal();
    const m=document.body.innerText.match(/(\\d+)\\s+of\\s+(\\d+)\\s+active/);
    return {pass: !!m && Number(m[2])===total, detail: m ? ('orchestra says ' + m[1] + ' of ' + m[2] + ' active, registry total ' + total) : 'no orchestra counter rendered'};})()`,
    "K4f3 the Forge agent count equals the registry count");
  const legacyWritten = await s.ev(`localStorage.getItem('arvo:agents')`);
  ok("K4g visiting Forge never writes the legacy arvo:agents key", legacyWritten === null,
    legacyWritten === null ? "key absent" : `key re-written (${String(legacyWritten).length} bytes)`);

  // Seeds must apply once, never re-append on every boot.
  await s.ev(`["arvo:project-registry","arvo:project-registry:rev","arvo:conversations","arvo:conversations:rev","arvo:agents"].forEach(k=>localStorage.removeItem(k)); true`);
  await s.goto(`${BASE}/agents`);
  await installK();
  await s.wait(`(()=>!!${REG})()`, 25000).catch(() => false);
  const first = await s.ev(`(()=>{const R=${REG}; const a=R?R.projects.flatMap(x=>x.agents||[]).concat(R.universalAgents||[]):[];
    return {n:a.length, uniq:new Set(a.map(x=>x.id)).size};})()`);
  await hardReload();
  await s.wait(`(()=>!!${REG})()`, 25000).catch(() => false);
  const second = await s.ev(`(()=>{const R=${REG}; const a=R?R.projects.flatMap(x=>x.agents||[]).concat(R.universalAgents||[]):[];
    return {n:a.length, uniq:new Set(a.map(x=>x.id)).size};})()`);
  ok("K4h agent seeds are idempotent across reloads",
    first.n === second.n && first.n === first.uniq && second.n === second.uniq,
    `first=${JSON.stringify(first)} second=${JSON.stringify(second)}`);

  ok("K9 zero console errors", cleanErrs().length === 0, cleanErrs().slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 300));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errs=", JSON.stringify(cleanErrs().slice(0, 2)).slice(0, 400));
  console.log("DEBUG body=", (await s.ev("document.body.innerText").catch(() => "")).slice(0, 400));
}

for (const [id, pass, detail] of results) console.log(`${pass ? "PASS" : "FAIL"} ${id}${detail ? ` :: ${String(detail).replace(/\s+/g, " ").slice(0, 170)}` : ""}`);
const failed = results.filter(([, p]) => !p).length;
console.log(`SUITE-K: ${results.length - failed}/${results.length} pass`);
await s.close();
process.exit(failed ? 1 : 0);
