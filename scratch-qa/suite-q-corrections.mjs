// Suite Q — correction-pass verification against the live app:
//   Q1  one demo project, prune survives reload (Correction 1)
//   Q4  theme-aware scrollbars      (Correction 4)
//   Q5  Current Mission owner column (Correction 5)
//   Q7  one role identity map everywhere (Correction 7)
//   Q8  the three defects task #165 deferred (Correction 8)
// Screenshots land in scratch-qa/shots/q-*.png.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };
mkdirSync(new URL("./shots", import.meta.url), { recursive: true });

const s = await Session.create(`${BASE}/home`);
await s.injectHelpers();
// Q asserts against the freshly seeded demo project, so it must start clean
// rather than inherit a prior suite's mutations (e.g. a deleted Arvo Platform).
await s.ev(`localStorage.clear(); true`);
await s.goto(`${BASE}/home`);
const settle = (ms = 2200) => new Promise((r) => setTimeout(r, ms));
await settle();
const cleanErrs = () => s.appErrors();
const shot = async (name) => {
  const { data } = await s.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(new URL(`./shots/${name}.png`, import.meta.url), Buffer.from(data, "base64"));
  return name;
};
const key = async (k, modifiers = 0) => {
  // rawKeyDown never reaches DOM listeners — send keyDown with modifiers, then keyUp.
  // Enter additionally has to carry its text payload: dispatched without it the page
  // sees only keydown/keyup and a focused button never gets its click, so a
  // keyboard-opened sheet would silently never open.
  const press = k === "Enter" ? { text: "\r", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 } : {};
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, modifiers, ...press });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, modifiers });
};
const rgba = (str) => {
  const m = /rgba?\(([^)]+)\)/.exec(String(str || ""));
  if (!m) return null;
  const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
};
const lum = (c) => (c ? c.r * 0.299 + c.g * 0.587 + c.b * 0.114 : -1);
/** Two colours the browser paints identically, allowing for canvas rounding. */
const samePaint = (a, b) => !!a && !!b && Math.abs(a.r - b.r) <= 2 && Math.abs(a.g - b.g) <= 2 &&
  Math.abs(a.b - b.b) <= 2 && Math.abs(a.a - b.a) <= 0.02;

// Page helpers must survive every goto(), so they are installed at document
// start rather than once on the first page.
const Q_SRC = `window.__q = {
  // First colour token of a value such as "oklab(0.97 0 -0.005 / 0.22) rgba(0,0,0,0)".
  // A naive split on the first space cuts inside the parentheses and yields the
  // invalid fragment "oklab(0.97", so the boundary is the first space at depth 0.
  token(col) { const c = String(col || '').trim(); if (!c) return null; let d = 0;
    for (let i = 0; i < c.length; i++) { const ch = c[i];
      if (ch === '(') d++; else if (ch === ')') d--; else if (ch === ' ' && d === 0) return c.slice(0, i); }
    return c; },
  // Paint the colour for real and read the pixel back. getComputedStyle hands
  // modern values (oklab, color-mix) straight back as authored, so a string
  // comparison alone cannot prove a rail is a visible tint rather than white.
  resolve(col) {
    const c = document.createElement('canvas'); c.width = 1; c.height = 1;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.clearRect(0, 0, 1, 1);
    g.fillStyle = String(col);
    g.fillRect(0, 0, 1, 1);
    const p = g.getImageData(0, 0, 1, 1).data;
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (p[3] / 255) + ')';
  },
  ref() { const cs = getComputedStyle(document.documentElement);
    return { color: cs.scrollbarColor, width: cs.scrollbarWidth, scheme: cs.colorScheme,
             thumb: cs.getPropertyValue('--scrollbar-thumb').trim(), border: cs.getPropertyValue('--border').trim() }; },
  // Every visible element that can actually scroll, with what it paints.
  scrollers(root) {
    const host = (root && root.querySelectorAll) ? root : document;
    const out = [];
    for (const el of host.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const canY = (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight - el.clientHeight > 8;
      const canX = (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth - el.clientWidth > 8;
      if ((!canY && !canX) || r.width < 24 || r.height < 20) continue;
      out.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 44),
                 color: cs.scrollbarColor, width: cs.scrollbarWidth, dir: canY ? 'y' : 'x' });
    }
    return out;
  },
  // The rails Radix actually paints. A hover-type ScrollArea hides its native bar
  // (the viewport rule sets scrollbar-width:none) and mounts
  // its own scrollbar only while its state machine is visible, so a rail at
  // rest is legitimately absent. Only a trusted pointer entering the root makes
  // it appear — a programmatic scrollTop goes visible for 100ms and is gone
  // again before any round-trip can read it, which is what made the first
  // version of this probe report "0 thumbs" on a page that clearly has rails.
  railBoxes(root) {
    const host = (root && root.querySelectorAll) ? root : document;
    const out = [];
    [...host.querySelectorAll('[data-radix-scroll-area-viewport]')].forEach((vp, i) => {
      const room = vp.scrollHeight - vp.clientHeight;
      const r = vp.getBoundingClientRect();
      if (room <= 8 || r.width < 24 || r.height < 20) return;
      out.push({ i, room, x: Math.round(r.x + r.width - 12), y: Math.round(r.y + Math.min(r.height / 2, 160)) });
    });
    return out;
  },
  railAt(root, i) {
    const host = (root && root.querySelectorAll) ? root : document;
    const vp = [...host.querySelectorAll('[data-radix-scroll-area-viewport]')][i];
    if (!vp) return null;
    vp.scrollTop = Math.min(48, vp.scrollHeight);
    const rt = vp.parentElement;
    const bar = rt ? rt.querySelector('[class*="touch-none"]') : null;
    const thumb = bar ? bar.firstElementChild : null;
    const bg = thumb ? getComputedStyle(thumb).backgroundColor : null;
    const rec = { mounted: !!bar, state: bar ? (bar.getAttribute('data-state') || '') : '',
                  thumb: !!thumb, thumbCls: thumb ? (thumb.getAttribute('class') || '') : null,
                  thumbBg: bg, painted: thumb ? this.resolve(bg) : null };
    vp.scrollTop = 0;
    return rec;
  },
  // Identity of an agent block: the role glyph inside its tinted container.
  // The container is found by the tint it carries, not by aria-hidden — the
  // lucide svg is itself aria-hidden, so climbing to the first aria-hidden
  // ancestor lands on the svg, whose className is an SVGAnimatedString rather
  // than a string, and every row then reads as "no identity".
  identity(container) {
    if (!container) return null;
    for (const svg of container.querySelectorAll('svg[class*="lucide"]')) {
      let tile = svg.parentElement, hops = 0;
      while (tile && hops < 5) {
        const toks = (tile.getAttribute('class') || '').split(/\\s+/).filter((x) => /^(bg-|text-)/.test(x));
        if (toks.some((x) => x.startsWith('bg-'))) {
          // Only a box the markup marks as decorative is an identity tile. A tinted
          // panel, the sheet's own background or a ghost button is chrome, and
          // letting those match is how "the detail sheet shows lucide-x" happens.
          if (tile.getAttribute('aria-hidden') !== 'true') break;
          const glyph = (svg.getAttribute('class') || '').split(/\\s+/).find((x) => x.startsWith('lucide-')) || '?';
          return { glyph, tile: toks.join(' '), hidden: tile.getAttribute('aria-hidden'),
                   tag: tile.tagName.toLowerCase(),
                   dots: [...tile.querySelectorAll('span')].map((s) => s.getAttribute('class') || '').filter((c) => c.includes('bg-')) };
        }
        tile = tile.parentElement; hops++;
      }
    }
    return null;
  },
  rect(el) { if (!el) return null; const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width),
             b: Math.round(r.bottom), r: Math.round(r.right) }; },
  // Current Mission card: the Owner column names the grid, so both sides are found
  // from one anchor instead of by text order.
  mission() {
    const label = [...document.querySelectorAll('p')].find(e => e.textContent.trim() === 'Owner' && e.getBoundingClientRect().width > 0);
    if (!label) return null;
    const owner = label.parentElement;
    const grid = owner.parentElement;
    const left = grid.firstElementChild;
    if (!left) return null;
    const t = document.documentElement;
    const clip = [...owner.querySelectorAll('*')]
      .filter(e => e.scrollWidth - e.clientWidth > 2 && e.getBoundingClientRect().width > 0)
      .map(e => e.tagName + '+' + (e.scrollWidth - e.clientWidth));
    return { owner: this.rect(owner), left: this.rect(left),
             h2: (left.querySelector('h2') || {}).textContent || '',
             pct: /tasks done/.test(left.textContent),
             buttons: [...left.querySelectorAll('button')].map(b => b.textContent.trim()).filter(Boolean),
             overflow: t.scrollWidth - t.clientWidth, clipped: clip.slice(0, 3),
             ownerText: owner.textContent.replace(/\\s+/g, ' ').trim().slice(0, 130) };
  },
};`;
await s.send("Page.addScriptToEvaluateOnNewDocument", { source: Q_SRC });
await s.ev(Q_SRC + " true");
await s.injectHelpers();

/* ==================================================================== */
/* Q1 — one demo project, and the removal survives a reload             */
/* ==================================================================== */
const mockSrc = readFileSync(new URL("../src/domains/projects/data/projects.mock.ts", import.meta.url), "utf8");
const regSrc = readFileSync(new URL("../src/domains/projects/state/project-registry.ts", import.meta.url), "utf8");
const seedStart = mockSrc.indexOf("export const initialProjects");
const seedIds = [...mockSrc.slice(seedStart, mockSrc.indexOf("\n];", seedStart)).matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
const retiredBlock = mockSrc.slice(mockSrc.indexOf("RETIRED_DEMO_SEEDS = {"));
ok("Q1a the demo seed ships exactly one project, Arvo Platform",
  seedIds.length === 1 && seedIds[0] === "p1" && mockSrc.includes("Arvo Platform"),
  `seeded ids: ${seedIds.join(",") || "none"}`);
ok("Q1b every other demo project is recorded as retired, with its name for old records",
  ["p2", "p3", "p4", "Student Budget Tracker", "ExamReady", "GradeMate"].every((x) => retiredBlock.includes(`"${x}"`)),
  retiredBlock.slice(0, retiredBlock.indexOf("} as const")).replace(/\s+/g, " ").slice(0, 200));
ok("Q1c a created project gets a generated uuid, so an id-listed prune can never reach it",
  regSrc.includes("id: crypto.randomUUID()"), "newProjectDraft() assigns crypto.randomUUID()");

// Live part: the removal has to survive a reload of a browser that persisted the
// old seeds, without touching Arvo Platform's data or anything a user created.
const REG_KEY = "arvo:project-registry:v2";
const CHAT_KEY = "arvo:conversations";
const regSummary = () => s.ev(`(()=>{const R=JSON.parse(localStorage.getItem('${REG_KEY}')||'null');if(!R)return null;
  const p=R.projects||[]; const one=p.find(x=>x.id==='p1')||{}; const o=R.orphans||{};
  return { ids:p.map(x=>x.id).sort(), seed:p.filter(x=>/^p[0-9]+$/.test(x.id)).map(x=>x.id).sort(),
    pinned:p.filter(x=>x.pinned).map(x=>x.id).sort(),
    ent:{ tasks:(one.tasks||[]).length, documents:(one.documents||[]).length, memories:(one.memories||[]).length, agents:(one.agents||[]).length },
    orphanOwners:(o.tasks||[]).map(x=>String(x.projectId||'')) };})()`);
const chatSummary = () => s.ev(`(()=>{const L=JSON.parse(localStorage.getItem('${CHAT_KEY}')||'null');
  if(!Array.isArray(L))return null;
  return { ids:L.map(c=>c.id).sort(),
    byRetiredId:L.filter(c=>['p2','p3','p4'].indexOf(c.projectId)>-1).map(c=>c.id),
    byRetiredName:L.filter(c=>!c.projectId&&['Student Budget Tracker','ExamReady','GradeMate'].indexOf(c.project)>-1).map(c=>c.id) };})()`);

await s.goto(`${BASE}/home`);
await settle();
const before = await regSummary();
const beforeChats = await chatSummary();
const rawSnap = await s.ev(`[localStorage.getItem('${REG_KEY}'), localStorage.getItem('${CHAT_KEY}')]`);
ok("Q1d the running session starts from one seeded demo project and no retired id",
  !!before && before.seed.join() === "p1" && before.ids.indexOf("p2") < 0 && beforeChats.byRetiredId.length === 0,
  before ? `seed=${before.seed.join(",")} total=${before.ids.length} chats=${beforeChats.ids.length}` : "no registry document");

const injected = await s.ev(`(()=>{
  const R=JSON.parse(localStorage.getItem('${REG_KEY}')||'null'); if(!R||!R.projects) return null;
  const stamp='2026-01-01T00:00:00.000Z';
  const rec=(id,name)=>({ id, name, description:'QA fixture', progress:10, status:'active',
    tasks:[{ id:id+'-t1', title:id+' task', projectId:id, status:'todo', priority:'MEDIUM' }],
    documents:[{ id:id+'-d1', title:id+' doc', projectId:id, type:'note' }],
    memories:[{ id:id+'-m1', content:id+' memory', projectId:id, type:'decision' }],
    agents:[], sprints:[], milestones:[], integrations:[] });
  const user=rec('qa-q-user-keep','QA Keep Me Project'); user.pinned=true;
  R.projects.push(rec('p2','Student Budget Tracker'), user);
  R.orphans=R.orphans||{ tasks:[], documents:[], memories:[], agents:[] };
  R.orphans.tasks.push({ id:'qa-q-orphan-p2', title:'orphan of a retired demo', projectId:'p2', status:'todo', priority:'MEDIUM' });
  R.orphans.tasks.push({ id:'qa-q-orphan-user', title:'orphan of a created project', projectId:'qa-q-user-keep', status:'todo', priority:'MEDIUM' });
  localStorage.setItem('${REG_KEY}', JSON.stringify(R));
  const L=JSON.parse(localStorage.getItem('${CHAT_KEY}')||'[]');
  const chat=(id,title,project,projectId)=>{ const c={ id, title, project,
      messages:[{ id:id+'-m1', role:'user', content:'fixture', createdAt:stamp }], createdAt:stamp, updatedAt:stamp };
    if(projectId) c.projectId=projectId; return c; };
  L.push(chat('qa-q-chat-retired','Old budget chat','Student Budget Tracker','p2'));
  L.push(chat('qa-q-chat-named','Unresolved demo chat','ExamReady',null));
  L.push(chat('qa-q-chat-user','QA Keep My Chat','QA Keep Me Project','qa-q-user-keep'));
  localStorage.setItem('${CHAT_KEY}', JSON.stringify(L));
  for (const k of ['${REG_KEY}','${CHAT_KEY}']) {
    const rev=Number(localStorage.getItem(k+':rev')||'0');
    localStorage.setItem(k+':rev', JSON.stringify(rev+1));
  }
  return R.projects.map(p=>p.id).sort();})()`);
// A fresh document load is what runs the prune, so navigate rather than mutate.
await s.goto(`${BASE}/home`);
await settle();
const after = await regSummary();
const afterChats = await chatSummary();
ok("Q1e a persisted document that still carries the retired demo project is pruned on load",
  !!after && after.ids.indexOf("p2") < 0 && after.seed.join() === "p1" && after.ids.includes("qa-q-user-keep"),
  `injected=[${(injected || []).join(",")}] after=[${(after?.ids || []).join(",")}]`);
ok("Q1f the retired record's embedded entities go with it and Arvo Platform's are untouched",
  !!after && !!before && JSON.stringify(after.ent) === JSON.stringify(before.ent) && after.orphanOwners.indexOf("p2") < 0,
  after ? `p1 entities ${JSON.stringify(after.ent)} (was ${JSON.stringify(before.ent)}), orphan owners=${after.orphanOwners.join("|")}` : "no doc");
ok("Q1g a project the user created survives the prune, with its own orphan intact",
  !!after && after.ids.includes("qa-q-user-keep") && after.orphanOwners.includes("qa-q-user-keep"),
  after ? `kept=${after.ids.filter((x) => x.startsWith("qa-q")).join(",")} orphans kept=${after.orphanOwners.filter((x) => x.startsWith("qa-q")).length}` : "no doc");
ok("Q1h chats seeded for a retired demo project are pruned, by id and by unresolved name",
  !!afterChats && afterChats.byRetiredId.length === 0 && afterChats.byRetiredName.length === 0 &&
    afterChats.ids.indexOf("qa-q-chat-retired") < 0 && afterChats.ids.indexOf("qa-q-chat-named") < 0,
  afterChats ? `byId=${afterChats.byRetiredId.length} byName=${afterChats.byRetiredName.length}` : "no chat doc");
ok("Q1i a created project's chat is never caught by the retired-name match, and no earlier chat is lost",
  !!afterChats && afterChats.ids.includes("qa-q-chat-user") && beforeChats.ids.every((id) => afterChats.ids.includes(id)),
  afterChats ? `kept ${afterChats.ids.length} of ${beforeChats.ids.length + 3} seeded plus fixture chats` : "no chat doc");
ok("Q1j pinned state follows the prune: nothing still pinned points at a retired seed",
  !!after && after.pinned.every((id) => ["p2", "p3", "p4"].indexOf(id) < 0), `pinned=${after ? after.pinned.join(",") : "?"}`);

const snap1 = await s.ev(`[localStorage.getItem('${REG_KEY}'), localStorage.getItem('${CHAT_KEY}')]`);
await s.goto(`${BASE}/home`);
await settle();
const snap2 = await s.ev(`[localStorage.getItem('${REG_KEY}'), localStorage.getItem('${CHAT_KEY}')]`);
ok("Q1k the prune is idempotent: a second load rewrites nothing, so removed seeds cannot return",
  JSON.stringify(snap1) === JSON.stringify(snap2),
  `stored bytes ${String(snap1[0] || "").length}+${String(snap1[1] || "").length} -> ${String(snap2[0] || "").length}+${String(snap2[1] || "").length}`);

await s.goto(`${BASE}/projects`);
await settle();
const ui = await s.ev(`(()=>{const t=document.body.innerText;
  const hrefs=[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')||'');
  return { ghosts:['Student Budget Tracker','ExamReady','GradeMate'].filter(n=>t.includes(n)),
    deadLinks:hrefs.filter(h=>['/projects/p2','/projects/p3','/projects/p4'].some(x=>h.indexOf(x)>-1)),
    hasArvo:t.includes('Arvo Platform'), hasUser:t.includes('QA Keep Me Project') };})()`);
ok("Q1l no screen still lists a retired demo project or deep-links into one",
  !!ui && ui.ghosts.length === 0 && ui.deadLinks.length === 0 && ui.hasArvo && ui.hasUser,
  ui ? `ghosts=${ui.ghosts.join(",") || "none"} deadLinks=${ui.deadLinks.join(",") || "none"} Arvo=${ui.hasArvo} created=${ui.hasUser}` : "no /projects");
await shot("q1-single-demo-project");

await s.ev(`(()=>{const snap=${JSON.stringify(rawSnap)};
  for (let i=0;i<2;i++) { const k = i===0 ? '${REG_KEY}' : '${CHAT_KEY}';
    if (snap[i]===null) localStorage.removeItem(k); else localStorage.setItem(k, snap[i]);
    const rev=Number(localStorage.getItem(k+':rev')||'0'); localStorage.setItem(k+':rev', JSON.stringify(rev+1)); }
  return true;})()`);
await s.goto(`${BASE}/home`);
await settle();
const back = await regSummary();
const backChats = await chatSummary();
ok("Q1m the fixture leaves no residue behind, registry and chats back to the pre-test document",
  JSON.stringify(back) === JSON.stringify(before) && JSON.stringify(backChats) === JSON.stringify(beforeChats),
  back ? `ids=${back.ids.join(",")} chats=${backChats.ids.length}` : "doc lost");

/* ==================================================================== */
/* Q4 — theme-aware scrollbars                                          */
/* ==================================================================== */
// Static guard first: one scrollbar tint token, no surface re-deriving its own.
const tintUsers = ["src/app/layouts/components/ShellContextMenu.tsx", "src/domains/tasks/components/TasksScreen.tsx",
  "src/domains/tasks/components/TaskColumn.tsx", "src/domains/projects/components/ProjectShell.tsx"]
  .filter((f) => readFileSync(new URL("../" + f, import.meta.url), "utf8").includes("scrollbar-color:var(--color-input"));
const areaSrc = readFileSync(new URL("../src/shared/ui/scroll-area.tsx", import.meta.url), "utf8");
const thumbLines = areaSrc.split("\n").filter((l) => l.includes("ScrollAreaThumb"));
ok("Q4a0 one scrollbar tint token drives every rail",
  tintUsers.length === 0 && thumbLines.length === 1 && thumbLines[0].includes("var(--scrollbar-thumb)") && !thumbLines[0].includes("bg-border"),
  tintUsers.length ? `off-token rails: ${tintUsers.join(", ")}` : `Radix thumb line: ${thumbLines[0].trim()}`);

await s.goto(`${BASE}/home`);
await settle();
const theme0 = await s.ev(`(()=>{const d=document.documentElement;
  return { dark: d.classList.contains('dark'), ref: window.__q.ref(), scrollers: window.__q.scrollers(document) };})()`);
ok("Q4b the document declares a color-scheme per theme",
  theme0.ref.scheme === "dark" || theme0.ref.scheme === "light",
  `dark=${theme0.dark} color-scheme=${theme0.ref.scheme}`);
const c0 = rgba(await s.ev(`window.__q.resolve(window.__q.token(${JSON.stringify(theme0.ref.color)}))`));
ok("Q4c the thumb comes from the theme token, not the browser default",
  theme0.ref.color !== "auto" && theme0.ref.width === "thin" && !!c0 && c0.a > 0 && c0.a < 1,
  `scrollbar-color=${theme0.ref.color} width=${theme0.ref.width} painted=${JSON.stringify(c0)}`);
ok("Q4d the tint has the right polarity for its theme (no white rail in dark)",
  !!c0 && (theme0.ref.scheme === "light" ? lum(c0) < 140 : lum(c0) > 110),
  `${theme0.ref.scheme} painted thumb rgb=(${c0 ? [c0.r, c0.g, c0.b].join(",") : "?"}) luminance=${Math.round(lum(c0))}`);
const shellRail = theme0.scrollers.find((x) => x.tag === "main");
const visible0 = theme0.scrollers.filter((x) => x.width !== "none");
ok("Q4e0 the shell's scrolling region is a real, on-token rail",
  !!shellRail && shellRail.width === "thin" && shellRail.color === theme0.ref.color,
  shellRail ? `<main> width=${shellRail.width} colour=${String(shellRail.color).slice(0, 46)} of ${theme0.scrollers.length} overflowing rail(s) on /home`
            : `scrollers: ${theme0.scrollers.map((x) => x.tag).join(",") || "none"}`);
ok("Q4e every scroll area paints the same tint and width",
  visible0.length > 0 && visible0.every((x) => x.color === theme0.ref.color && x.width === "thin"),
  visible0.length ? `${visible0.length} on-token (${visible0.map((x) => x.tag).slice(0, 4).join(",")})` : "none found");
// Paired evidence for the report: the same screen before and after the toggle.
await shot("q4-theme-before-toggle");

// Tailwind v4 emits the pseudo-rules inside @layer base / @media groups, so the
// walk has to descend into group rules; a top-level scan sees none of them. A
// sheet whose rules throw is reported rather than swallowed.
const webkit = await s.ev(`(()=>{const out=[]; const blocked=[];
  const walk=(rules)=>{ for (const r of rules) {
    if (r.selectorText && r.selectorText.includes('-webkit-scrollbar')) out.push(r.selectorText + ' {' + r.style.cssText + '}');
    if (r.cssRules) walk(r.cssRules); } };
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules); }
    catch (e) { blocked.push((sheet.href || 'inline') + ': ' + e.name); }
  }
  return { rules: out, blocked };})()`);
const webkitRules = webkit.rules;
ok("Q4f WebKit pseudo-rules paint the same token",
  webkitRules.some((r) => r.includes("scrollbar-thumb") && r.includes("var(--scrollbar-thumb)")) &&
  webkitRules.some((r) => r.includes("scrollbar-track")) &&
  webkitRules.some((r) => r.includes("scrollbar-corner")),
  `${webkitRules.length} rules (${webkit.blocked.length} sheet(s) unreadable: ${webkit.blocked.join(" | ") || "none"}); thumb: ${(webkitRules.find((r) => r.includes("scrollbar-thumb {")) || "").slice(0, 100)}`);

// Theme switch must retint in place, with no reload.
await s.ev(`window.__qMarker = 'alive'; true`);
await s.ev(`(()=>{const b=document.querySelector('button[aria-label="Toggle theme"]'); if(b) b.click(); return !!b;})()`);
await settle(1400);
const theme1 = await s.ev(`(()=>{const d=document.documentElement;
  return { dark: d.classList.contains('dark'), ref: window.__q.ref(), marker: window.__qMarker || null,
           scrollers: window.__q.scrollers(document) };})()`);
ok("Q4g the theme flips without a reload",
  theme1.marker === "alive" && theme1.ref.scheme !== theme0.ref.scheme && theme1.dark !== theme0.dark,
  `${theme0.ref.scheme} -> ${theme1.ref.scheme}; page marker survived=${theme1.marker === "alive"}`);
const c1 = rgba(await s.ev(`window.__q.resolve(window.__q.token(${JSON.stringify(theme1.ref.color)}))`));
ok("Q4h the thumb re-tints with the theme",
  theme1.ref.color !== theme0.ref.color && !!c1 && c1.a > 0 && c1.a < 1 &&
  (theme1.ref.scheme === "light" ? lum(c1) < 140 : lum(c1) > 110),
  `${theme1.ref.color} painted=${JSON.stringify(c1)}`);
const visible1 = theme1.scrollers.filter((x) => x.width !== "none");
ok("Q4i every scroll area re-tints too",
  visible1.length > 0 && visible1.every((x) => x.color === theme1.ref.color && x.width === "thin"),
  visible1.length ? `${visible1.length} scrollers all ${visible1[0].width}` : "none found");
await shot("q4-theme-after-toggle");

// Overlay surfaces: command palette, dialog, drawer.
await key("k", 2);
await settle(1400);
const palScroll = await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return null; const sc=window.__q.scrollers(el);
  return { n: sc.length, ref: window.__q.ref(), list: sc.map(x => x.color + '/' + x.width) };})()`);
ok("Q4j the command palette scroll area is themed",
  !!palScroll && (palScroll.n === 0 || palScroll.list.every((c) => c === `${palScroll.ref.color}/thin`)),
  palScroll ? `dialog open, ${palScroll.n} scrollers, first=${palScroll.list[0] || "-"}` : "palette did not open");
await key("Escape");
await settle(900);

await s.goto(`${BASE}/tasks`);
await settle();
await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>0&&e.textContent.trim().includes('New Task')); if(b) b.click(); return !!b;})()`);
await settle(1500);
const dlgScroll = await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return null; const sc=window.__q.scrollers(el);
  return { n: sc.length, ref: window.__q.ref(), list: sc.map(x => x.color + '/' + x.width), title: (el.querySelector('h2')||{}).textContent||'' };})()`);
ok("Q4k an open dialog is themed",
  !!dlgScroll && dlgScroll.list.every((c) => c === `${dlgScroll.ref.color}/thin` || c === `${dlgScroll.ref.color}/auto`),
  dlgScroll ? `"${dlgScroll.title}" ${dlgScroll.n} scrollers first=${dlgScroll.list[0] || "-"}` : "create-task dialog did not open");
await key("Escape");
await settle(900);

// Drawer: the task detail sheet, opened by a real click on a card. The card's
// own box is a drag handle, not the control — the title button inside it is what
// opens the sheet, so that is the node the click has to land on.
const card = await s.ev(`(()=>{const el=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>80&&/Draft public API spec/.test(e.textContent));
  if(!el) return null; el.scrollIntoView({behavior:'instant',block:'center'});
  const r=el.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
if (card) {
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: card.x, y: card.y, button: "left", clickCount: 1 });
  }
}
await settle(1800);
const drawerScroll = await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return null; const sc=window.__q.scrollers(el);
  return { n: sc.length, ref: window.__q.ref(), list: sc.map(x => x.color + '/' + x.width), title: (el.querySelector('h2')||{}).textContent||'' };})()`);
ok("Q4l the detail drawer is themed",
  !!drawerScroll && (drawerScroll.n === 0 || drawerScroll.list.every((c) => c === `${drawerScroll.ref.color}/thin`)),
  drawerScroll ? `"${drawerScroll.title}" ${drawerScroll.n} scrollers first=${drawerScroll.list[0] || "-"}` : (card ? "drawer did not open after clicking the card" : "task card not found"));
await key("Escape");
await settle(900);

// A Radix hover scrollbar only exists under a real pointer, so each rail is
// aimed at with a trusted mouseMoved, then read while it is still mounted.
const hoverRails = async (rootExpr) => {
  const boxes = await s.ev(`window.__q.railBoxes(${rootExpr})`);
  const rails = [];
  for (const b of boxes) {
    await s.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b.x, y: b.y });
    await settle(200);
    const r = await s.ev(`window.__q.railAt(${rootExpr},${b.i})`);
    if (r) rails.push({ ...r, room: b.room, at: `${b.x},${b.y}` });
  }
  const ref = await s.ev(`({ want: window.__q.resolve(window.__q.token(window.__q.ref().color)),
     border: window.__q.resolve(window.__q.token(window.__q.ref().border)) })`);
  return { found: boxes.length, rails, want: ref.want, border: ref.border };
};

// The shell's notifications drawer is the other Radix ScrollArea surface: it
// hides the native bar, so its own rail has to carry the token.
await s.goto(`${BASE}/home`);
await settle();
await s.ev(`(()=>{const b=[...document.querySelectorAll('button[aria-label]')].find(x=>/Notifications/i.test(x.getAttribute('aria-label')||'')); if(b) b.click(); return !!b;})()`);
await settle(1600);
const notifOpen = await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  window.__qdrawer = el || null; return !!el;})()`);
const drawerRails = notifOpen ? await hoverRails("window.__qdrawer") : { found: 0, rails: [], want: null, border: null };
const drawerWant = rgba(drawerRails.want);
ok("Q4p the notifications drawer's own rail paints the token",
  notifOpen && drawerRails.rails.length >= 1 && drawerRails.rails.every((r) => r.mounted && r.thumb && samePaint(rgba(r.painted), drawerWant)),
  notifOpen ? `${drawerRails.rails.length}/${drawerRails.found} rail(s): ${drawerRails.rails.map((r) => `${r.painted || r.thumbBg || "unmounted"} state=${r.state}`).join(" | ")} vs token ${drawerRails.want}` : "drawer did not open");
await key("Escape");
await settle(900);

// Workspace: the two side rails and the thread scroll independently.
await s.goto(`${BASE}/workspace`);
await settle();
const wsScroll = await s.ev(`(()=>{const sc=window.__q.scrollers(document); const ref=window.__q.ref();
  return { n: sc.length, off: sc.filter(x=>x.width!=='none'&&x.color!==ref.color).map(x=>x.tag+'.'+x.cls+'='+x.color), ref: ref.color };})()`);
ok("Q4m the workspace panes are themed",
  wsScroll.n >= 1 && wsScroll.off.length === 0,
  `${wsScroll.n} scrollers, off-token: ${wsScroll.off.join(" | ") || "none"}`);

// Q4r needs two independent scroll surfaces overflowing at once — the chat
// thread and the conversation list — and how tall either one is stays a property
// of whatever the ambient profile happens to hold. Suite P clears localStorage
// shortly before this suite runs, so what survives is the re-seeded short chats:
// measured on exactly that profile (diag-q4r-rails.mjs) 12 chats overflow one
// viewport by 311px, 26 chats still overflow only that one (1051px, the list
// growing), and only a long thread adds the second (4717px). So the fixture puts
// real Conversation records through the product's own key and lets its own panes
// overflow — no CSS and no synthetic scroller, and the long thread is the chat the
// screen opens because useConversations falls back to conversations[0] and these
// are placed in front. The profile is restored after the measurement.
const q4rSnap = await s.ev(`localStorage.getItem('${CHAT_KEY}')`);
const q4rChats = await s.ev(`(()=>{
  const stamp = '2026-01-01T00:00:00.000Z';
  const prose = (n) => ('Review the brief, split it into tasks, assign owners, then report the blockers found along the way. ').repeat(n);
  const chat = (i) => { const id = 'qa-q4r-chat-' + i;
    const turns = [];
    for (let t = 0; t < 4; t++) {
      turns.push({ id: id + '-u' + t, role: 'user', content: 'Rail fixture prompt ' + t + ': plan the agent runtime rollout across the team workspace.', createdAt: stamp });
      turns.push({ id: id + '-a' + t, role: 'assistant',
        content: '## Plan ' + t + '\\n\\n' + prose(14) + '\\n\\n- Owner: platform\\n- Risk: ' + prose(6), createdAt: stamp });
    }
    return { id, title: 'QA rail fixture ' + i, project: 'Arvo Platform', messages: turns, createdAt: stamp, updatedAt: stamp }; };
  const fixture = []; for (let i = 0; i < 16; i++) fixture.push(chat(i));
  const L = JSON.parse(localStorage.getItem('${CHAT_KEY}') || '[]');
  localStorage.setItem('${CHAT_KEY}', JSON.stringify(fixture.concat(L)));
  const rev = Number(localStorage.getItem('${CHAT_KEY}:rev') || '0');
  localStorage.setItem('${CHAT_KEY}:rev', JSON.stringify(rev + 1));
  return fixture.length + L.length;})()`);
await s.goto(`${BASE}/workspace`);
await settle();
const q4rBoxes = await s.ev(`window.__q.railBoxes(document)`);
ok("Q4r0 the fixture leaves at least two scroll areas with real overflow",
  q4rChats >= 16 && q4rBoxes.length >= 2 && q4rBoxes.every((b) => b.room > 8),
  `${q4rChats} chat(s) loaded; overflowing viewports: ${q4rBoxes.map((b) => `#${b.i} room=${b.room}px`).join(" | ") || "none"}`);

// Radix ScrollArea hides the native bar (`[data-radix-scroll-area-viewport]`
// gets scrollbar-width:none) and mounts its own scrollbar only under a pointer,
// so the rail the chat thread, the conversation list and the context panel
// actually show has to be provoked before it can be measured.
const thumbsWs = await hoverRails("document");
ok("Q4r the workspace provokes real Radix rails into view",
  thumbsWs.rails.length >= 2 && thumbsWs.rails.every((r) => r.mounted && r.thumb),
  `${thumbsWs.rails.length}/${thumbsWs.found} overflowing rail(s) mounted: ${thumbsWs.rails.map((r) => `state=${r.state} @${r.at} room=${r.room}px`).join(" | ") || "none"}; token=${thumbsWs.want}`);
const thumbWant = rgba(thumbsWs.want);
ok("Q4r2 every Radix thumb paints the theme's scrollbar token",
  thumbsWs.rails.length > 0 && thumbsWs.rails.every((r) => r.thumb && samePaint(rgba(r.painted), thumbWant)),
  `thumbs=${[...new Set(thumbsWs.rails.map((r) => r.painted || r.thumbBg))].join(" | ")} vs token=${thumbsWs.want}`);
const borderPix = rgba(thumbsWs.border);
ok("Q4r3 no thumb is painted with the border token (the white rail in dark mode)",
  thumbsWs.rails.length > 0 && !!borderPix && thumbsWs.rails.every((r) => !samePaint(rgba(r.painted), borderPix)),
  `border token paints ${thumbsWs.border} (alpha ${borderPix ? borderPix.a : "?"}) vs thumb ${thumbsWs.rails[0] ? thumbsWs.rails[0].painted : "none"}`);

// The rail fixture has done its job: the disposable profile goes back exactly as
// it was found, revision bumped so the next document load re-reads it.
await s.ev(`(()=>{const snap=${JSON.stringify(q4rSnap)};
  if (snap === null) localStorage.removeItem('${CHAT_KEY}'); else localStorage.setItem('${CHAT_KEY}', snap);
  const rev = Number(localStorage.getItem('${CHAT_KEY}:rev') || '0');
  localStorage.setItem('${CHAT_KEY}:rev', JSON.stringify(rev + 1)); return true;})()`);
const q4rRestored = await s.ev(`(()=>{const L=JSON.parse(localStorage.getItem('${CHAT_KEY}')||'[]');
  return { n: L.length, fixture: L.filter((c) => String(c.id).indexOf('qa-q4r-') === 0).length };})()`);
ok("Q4r4 the disposable chat fixture is removed again", q4rRestored.fixture === 0, JSON.stringify(q4rRestored));

// Scrolling still works after the restyle: a real wheel event, then focus
// visibility (a keyboard user must never be left outside the scroll box).
await s.goto(`${BASE}/projects/p1`);
await settle();
const handled = await s.ev(`(()=>{const el=[...document.querySelectorAll('*')].find(e=>{const cs=getComputedStyle(e);
  return (cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight-e.clientHeight>60&&e.getBoundingClientRect().width>220;});
  if(!el) return false; window.__qt=el; el.scrollTop=0; return true;})()`);
if (handled) {
  const pt = await s.ev(`(()=>{const r=window.__qt.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+Math.min(r.height/2,200))};})()`);
  await s.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: pt.x, y: pt.y, deltaX: 0, deltaY: 260 });
  await settle(800);
  const after = await s.ev(`window.__qt.scrollTop`);
  ok("Q4n wheel scrolling still works on the themed rail", typeof after === "number" && after > 0, `scrollTop 0 -> ${after}`);
  const focusScroll = await s.ev(`(()=>{const el=window.__qt; el.scrollTop=0;
    const cands=[...el.querySelectorAll('button,a')].filter(b=>b.getBoundingClientRect().width>0);
    const last=cands[cands.length-1]; if(!last) return null;
    const box=el.getBoundingClientRect();
    const pre=last.getBoundingClientRect();
    const belowFold = pre.bottom > box.bottom + 4;
    last.focus();
    const r=last.getBoundingClientRect();
    return { belowFold, inside: r.top>=box.top-2&&r.bottom<=box.bottom+2, focused: document.activeElement===last };})()`);
  ok("Q4o focus moves an off-screen row into view (keyboard never strands)",
    !focusScroll || (focusScroll.inside && focusScroll.focused),
    focusScroll ? JSON.stringify(focusScroll) : "no focusable rows in that scroller");
  await s.ev(`(()=>{window.__qt.scrollTop=0; return true;})()`);
  await shot("q4-project-top-scrolled");
} else {
  ok("Q4n wheel scrolling still works on the themed rail", false, "no overflowing scroller on the project overview");
  ok("Q4o focus moves an off-screen row into view (keyboard never strands)", false, "no overflowing scroller");
}

/* ==================================================================== */
/* Q5 — Current Mission owner column                                    */
/* ==================================================================== */
await s.goto(`${BASE}/projects/p1`);
await settle();
const q5d = await s.ev(`window.__q.mission()`);
ok("Q5a the Current Mission card renders an Owner column", !!q5d, q5d ? `"${q5d.h2}" -> ${q5d.ownerText}` : "no Owner block found");
if (q5d) {
  ok("Q5b on desktop the owner sits in a right-hand column",
    q5d.owner.x > q5d.left.x + q5d.left.w / 2, `left x=${q5d.left.x} w=${q5d.left.w} | owner x=${q5d.owner.x} w=${q5d.owner.w}`);
  ok("Q5c the owner column is aligned with the mission content, not floated below",
    Math.abs(q5d.owner.y - q5d.left.y) <= 40, `owner y=${q5d.owner.y} vs mission y=${q5d.left.y}`);
  ok("Q5d title, progress, next task and primary actions all stay on the left",
    q5d.pct && q5d.buttons.some((a) => /Workspace/i.test(a)) && q5d.buttons.length >= 2,
    `buttons=${q5d.buttons.join("/")} progress=${q5d.pct}`);
  ok("Q5e no horizontal overflow at 1440", q5d.overflow <= 0, `scrollWidth-clientWidth=${q5d.overflow}`);
  await shot("q5-desktop-mission");
}
await s.mobile(true);
await settle(1600);
const q5m = await s.ev(`window.__q.mission()`);
if (q5m) {
  ok("Q5f at 390px the owner stacks below the mission instead of squeezing",
    q5m.owner.y >= q5m.left.b - 2 && Math.abs(q5m.owner.x - q5m.left.x) <= 8,
    `owner y=${q5m.owner.y} after mission bottom=${q5m.left.b}; x ${q5m.left.x} -> ${q5m.owner.x}`);
  ok("Q5g the stacked card clips nothing and the page never scrolls sideways",
    q5m.overflow <= 0 && q5m.clipped.length === 0, `overflow=${q5m.overflow} clipped=${q5m.clipped.join(",") || "none"}`);
  await shot("q5-mobile-mission");
} else {
  ok("Q5f at 390px the owner stacks below the mission instead of squeezing", false, "owner block missing at 390px");
  ok("Q5g the stacked card clips nothing and the page never scrolls sideways", false, "owner block missing at 390px");
}
await s.mobile(false);
await settle(1200);

/* ==================================================================== */
/* Q7 — one role identity map everywhere                                */
/* ==================================================================== */
const roster = await s.ev(`(()=>{const R=JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'null');
  // The registry splits the roster in two columns — per-project agents plus the
  // universal ones — and the directory renders their union. Reading only
  // projects[].agents sees 3 of 9, so every "the whole registry" claim below
  // would be measuring a third of the population.
  const seen = [];
  const add = (a, where) => { if (a && a.id && !seen.some((x) => x.id === a.id)) seen.push({ id: a.id, name: a.name, role: a.role, icon: a.icon, status: a.status, scope: a.scope || where, project: where }); };
  for (const p of (R && R.projects) || []) for (const a of p.agents || []) add(a, p.name);
  for (const a of (R && R.universalAgents) || []) add(a, "universal");
  return { seen, projects: ((R && R.projects) || []).map((p) => p.name) };})()`);
ok("Q7a0 the registry seeds one demo project with a role-diverse roster",
  roster.projects.length >= 1 && roster.seen.length >= 9 && new Set(roster.seen.map((a) => a.role)).size >= 6,
  `projects=[${roster.projects.join(",")}] agents=${roster.seen.length} roles=${[...new Set(roster.seen.map((a) => a.role))].join(",")}`);

await s.goto(`${BASE}/agents`);
await settle();
const dirIdentity = await s.ev(`(()=>{const out={};
  for (const b of document.querySelectorAll('button[aria-label]')) {
    const al = b.getAttribute('aria-label') || '';
    if (!al.includes(',')) continue;
    const id = window.__q.identity(b); if (!id) continue;
    // A decorative panel icon and an agent identity tile are both tinted boxes;
    // the identity tile is the one the markup marks as presentational.
    if (id.hidden !== "true") continue;
    out[al.split(',')[0].trim()] = id;
  }
  return out;})()`);
const dirRows = await s.ev(`[...document.querySelectorAll('button[aria-label]')]
  .filter(b => (b.getAttribute('aria-label') || '').includes(',') && window.__q.identity(b)).length`);
const dirNames = Object.keys(dirIdentity);
// The registry legitimately holds two agents called "Research Agent" (one
// universal, one project-scoped), so a name-keyed map is not a row count.
ok("Q7b the directory paints an identity tile for the whole registry",
  dirRows >= roster.seen.length && dirNames.length >= 6,
  `${dirRows} rows for ${roster.seen.length} registry agents, ${dirNames.length} distinct names`);

await s.goto(`${BASE}/projects/p1`);
await settle();
const ovIdentity = await s.ev(`(()=>{const out={};
  for (const li of document.querySelectorAll('li')) {
    const id = window.__q.identity(li); if (!id) continue;
    if (id.hidden !== "true" || id.tag !== "span") continue;
    const nm = [...li.querySelectorAll('span')].find(x => x.getBoundingClientRect().width > 0 && (x.className || '').toString().includes('truncate'));
    if (!nm) continue;
    const name = nm.textContent.trim(); if (!name) continue;
    out[name] = id;
  }
  return out;})()`);
const ovNames = Object.keys(ovIdentity).filter((n) => dirIdentity[n]);
const ovMismatch = ovNames.filter((n) => dirIdentity[n].tile !== ovIdentity[n].tile || dirIdentity[n].glyph !== ovIdentity[n].glyph);
ok("Q7c the project Overview roster reads the same map as the directory",
  ovNames.length >= 2 && ovMismatch.length === 0,
  ovMismatch.length ? ovMismatch.map((n) => `${n}: dir ${dirIdentity[n].glyph}/${dirIdentity[n].tile} vs overview ${ovIdentity[n].glyph}/${ovIdentity[n].tile}`).join(" | ")
                    : `${ovNames.length} rows agree: ${ovNames.map((n) => n + "=" + ovIdentity[n].glyph).join(", ")}`);
const ownerTile = await s.ev(`(()=>{const label=[...document.querySelectorAll('p')].find(e=>e.textContent.trim()==='Owner');
  if(!label) return null; const id=window.__q.identity(label.parentElement);
  if(!id||id.hidden!=='true') return null;
  return { ...id, text: label.parentElement.textContent.replace(/\\s+/g,' ').trim().slice(0,90) };})()`);
// The owner tile must be one of the map's role tints — the Overview is allowed to
// render an identity, but not to invent one.
const knownTints = new Set(Object.values(dirIdentity).map((x) => x.tile));
ok("Q7d the mission owner tile is one of the shared role identities",
  !!ownerTile && knownTints.has(ownerTile.tile),
  ownerTile ? `"${ownerTile.text}" tile=${ownerTile.tile} map=${[...knownTints].join(" | ")}` : "no owner tile");

await s.goto(`${BASE}/home`);
await settle();
const homeIdentity = await s.ev(`(()=>{const out={};
  for (const row of document.querySelectorAll('div')) {
    const tile = row.querySelector(':scope > div[aria-hidden="true"]');
    if (!tile) continue;
    const id = window.__q.identity(tile); if (!id) continue;
    const chip = row.querySelector('span[class*="rounded-full"]'); if (!chip) continue;
    const name = chip.textContent.replace(/\\s+/g, ' ').trim().split('·')[0].trim();
    if (name) out[name] = id;
  }
  return out;})()`);
const homeNames = Object.keys(homeIdentity).filter((n) => dirIdentity[n]);
const homeMismatch = homeNames.filter((n) => homeIdentity[n].glyph !== dirIdentity[n].glyph || homeIdentity[n].tile !== dirIdentity[n].tile);
ok("Q7e Home's agent activity centre uses the same identity per agent",
  homeNames.length >= 2 && homeMismatch.length === 0,
  homeMismatch.length ? homeMismatch.map((n) => `${n}: home ${homeIdentity[n].glyph}/${homeIdentity[n].tile} vs dir ${dirIdentity[n].glyph}/${dirIdentity[n].tile}`).join(" | ")
                      : `${homeNames.length} feed rows match: ${homeNames.join(", ")}`);

// Detail sheet, opened by a real click.
await s.goto(`${BASE}/agents`);
await settle();
const pickName = dirNames.find((n) => ovNames.includes(n)) || dirNames[0];
const picked = await s.ev(`(()=>{const b=[...document.querySelectorAll('button[aria-label]')].find(x=>(x.getAttribute('aria-label')||'').startsWith(${JSON.stringify(pickName + ",")}));
  if(!b) return null; b.scrollIntoView({behavior:'instant',block:'center'});
  const r=b.getBoundingClientRect(); return {x:Math.round(r.x+Math.min(r.width/2,140)), y:Math.round(r.y+r.height/2)};})()`);
if (picked) {
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: picked.x, y: picked.y, button: "left", clickCount: 1 });
  }
}
await settle(1800);
const sheetIdentity = await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return null; const id=window.__q.identity(el);
  return id ? { ...id, head: el.textContent.replace(/\\s+/g,' ').trim().slice(0,70) } : null;})()`);
ok("Q7f the agent detail sheet shows the directory's identity for the same agent",
  !!sheetIdentity && !!dirIdentity[pickName] && sheetIdentity.glyph === dirIdentity[pickName].glyph && sheetIdentity.tile === dirIdentity[pickName].tile,
  sheetIdentity ? `${pickName}: sheet ${sheetIdentity.glyph}/${sheetIdentity.tile} | dir ${dirIdentity[pickName] ? dirIdentity[pickName].glyph + "/" + dirIdentity[pickName].tile : "?"}` : "detail sheet did not open");
await shot("q7-agent-directory");
await key("Escape");
await settle(900);

// Distinguishability: no two roles may read the same, and status must not leak in.
const byRole = {};
for (const a of roster.seen) if (dirIdentity[a.name]) (byRole[a.role] = byRole[a.role] || []).push(dirIdentity[a.name]);
const roleTiles = Object.entries(byRole).map(([r, v]) => [r, v[0].tile]);
const roleGlyphs = Object.entries(byRole).map(([r, v]) => [r, v[0].glyph]);
ok("Q7g each of the roles gets its own tint",
  roleTiles.length >= 5 && new Set(roleTiles.map(([, t]) => t)).size === roleTiles.length,
  roleTiles.map(([r, t]) => `${r}=${t}`).join(" | "));
ok("Q7h each of the roles gets its own glyph",
  new Set(roleGlyphs.map(([, g]) => g)).size === roleGlyphs.length,
  roleGlyphs.map(([r, g]) => `${r}=${g}`).join(" | "));

const statusMarks = await s.ev(`(()=>{const out=[];
  for (const b of document.querySelectorAll('button[aria-label]')) {
    const al=b.getAttribute('aria-label')||''; if(!al.includes(',')) continue;
    // svg.closest('[aria-hidden]') would land on the lucide svg itself — it is
    // aria-hidden too — and an SVGAnimatedString class name reads as nothing.
    const id=window.__q.identity(b); if(!id||id.hidden!=='true') continue;
    const row=b.closest('li')||b;
    out.push({ name: al.split(',')[0].trim(), role: (al.split(',')[1]||'').split(':')[0].trim(),
               status: (al.split(': ')[1]||'').trim(),
               dots: id.dots, tile: id.tile,
               word: /Active|Idle|Paused|Draft/i.test(row.textContent) });
  }
  return out;})()`);
const pairs = {};
for (const m of statusMarks) if (m.role) (pairs[m.role] = pairs[m.role] || []).push(m);
const mixed = Object.entries(pairs).filter(([, v]) => new Set(v.map((x) => x.status)).size > 1);
ok("Q7i identity is role-only: same role with different status keeps the same tint and only the dot moves",
  mixed.length > 0 && mixed.every(([, v]) => new Set(v.map((x) => x.tile)).size === 1
    && new Set(v.map((x) => x.dots.join(" "))).size > 1),
  mixed.length ? mixed.map(([r, v]) => `${r}: ${v.length} agents, tints=${new Set(v.map((x) => x.tile)).size}, dots=${[...new Set(v.map((x) => x.dots.join(" ")))].join(" / ")}`).join(" | ")
              : `no role with mixed status among ${statusMarks.length} rows`);
ok("Q7j status is carried by a word as well as a hue (colour is never the only signal)",
  statusMarks.length >= 6 && statusMarks.every((m) => m.word),
  `${statusMarks.filter((m) => m.word).length}/${statusMarks.length} rows name their status`);
ok("Q7k status vocabulary matches the agent model",
  statusMarks.length >= 6 && statusMarks.every((m) => ["active", "idle", "paused", "draft"].includes(m.status)),
  `${statusMarks.length} rows: ` + ([...new Set(statusMarks.map((m) => m.status))].join(",") || "none"));

// Unknown role: the map must fall back to neutral rather than guess a colour.
await s.ev(`(()=>{const R=JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'null');
  if(!R) return false; const p=R.projects.find(x=>x.id==='p1'); if(!p) return false;
  if(p.agents.some(a=>a.id==='qa-q-unknown')) return true;
  const stamp=new Date().toISOString();
  p.agents.push({ id:'qa-q-unknown', name:'QA Unknown Role Agent', scope:'project', projectId:'p1',
    role:'Astronaut', description:'fixture', specialization:'fixture', status:'active', icon:'moon',
    capabilities:[], skills:[], assignedTaskIds:[], knowledgeAccess:[], memoryAccess:[], activity:[],
    createdAt:stamp, updatedAt:stamp, lastActiveAt:stamp });
  localStorage.setItem('arvo:project-registry:v2', JSON.stringify(R));
  const rev=Number(localStorage.getItem('arvo:project-registry:v2:rev')||'0');
  localStorage.setItem('arvo:project-registry:v2:rev', JSON.stringify(rev+1));
  return true;})()`);
await s.goto(`${BASE}/agents`);
await settle();
const unknownId = await s.ev(`(()=>{const b=[...document.querySelectorAll('button[aria-label]')].find(x=>(x.getAttribute('aria-label')||'').startsWith('QA Unknown Role Agent,'));
  if(!b) return null; const id=window.__q.identity(b);
  return id ? { ...id, label: b.getAttribute('aria-label') } : { tile: 'no tile', label: b.getAttribute('aria-label') };})()`);
ok("Q7l an unmapped role and icon fall back to the neutral mark, never a guess",
  !!unknownId && /bg-muted\b/.test(unknownId.tile) && /text-muted-foreground/.test(unknownId.tile)
    && !knownTints.has(unknownId.tile) && unknownId.glyph === "lucide-clipboard-list",
  unknownId ? `${unknownId.label}: glyph=${unknownId.glyph} tile=${unknownId.tile} | role tiles in map=${[...knownTints].join(" / ")}` : "fixture agent not rendered at all");
await s.ev(`(()=>{const R=JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'null');
  if(!R) return false; let n=0;
  for (const p of R.projects||[]) { const before=(p.agents||[]).length; p.agents=(p.agents||[]).filter(a=>a.id!=='qa-q-unknown'); n+=before-(p.agents||[]).length; }
  localStorage.setItem('arvo:project-registry:v2', JSON.stringify(R));
  const rev=Number(localStorage.getItem('arvo:project-registry:v2:rev')||'0');
  localStorage.setItem('arvo:project-registry:v2:rev', JSON.stringify(rev+1));
  return n;})()`);
await s.goto(`${BASE}/agents`);
await settle();
ok("Q7m the identity fixture is removed again, roster back to the seeded one",
  !(await s.ev(`[...document.querySelectorAll('button[aria-label]')].some(x=>(x.getAttribute('aria-label')||'').includes('QA Unknown Role Agent'))`)) &&
  (await s.ev(`(()=>{const R=JSON.parse(localStorage.getItem('arvo:project-registry:v2')||'null'); const ids=new Set();
     for(const p of (R&&R.projects)||[]) for(const a of p.agents||[]) ids.add(a.id);
     for(const a of (R&&R.universalAgents)||[]) ids.add(a.id); return ids.size;})()`)) === roster.seen.length,
  "fixture gone, agent count restored");

/* ==================================================================== */
/* Q8 — the three defects task #165 deferred                            */
/* ==================================================================== */
await s.mobile(true);
await settle(1400);
await s.goto(`${BASE}/tasks`);
await settle(1600);
// (1) page-header squeeze
const hdr = await s.ev(`(()=>{const h=document.querySelector('h1'); if(!h) return null;
  const bar=h.closest('div[class*="border-b"]'); if(!bar) return null;
  const kids=[...bar.children]; const rects=kids.map(k=>window.__q.rect(k));
  let overlap=0;
  for(let i=0;i<rects.length;i++) for(let j=i+1;j<rects.length;j++){
    const a=rects[i], b=rects[j]; if(!a||!b) continue;
    const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x), oy=Math.min(a.b,b.b)-Math.max(a.y,b.y);
    if(ox>2&&oy>2) overlap++;
  }
  const t=document.documentElement;
  const clipped=[...bar.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect();
      return (r.width>0&&(r.right>t.clientWidth+1||r.left<-1)) ? e.tagName+'@'+Math.round(r.right) : null;}).filter(Boolean);
  const h1=window.__q.rect(h);
  return { title:h.textContent.trim(), count:kids.length, overlap,
           stacked: rects.length>1 ? (rects[1].y>=rects[0].b-2) : true,
           overflow: t.scrollWidth-t.clientWidth, h1w: h1?h1.w:0, clipped: clipped.slice(0,3),
           vw: t.clientWidth, barW: (window.__q.rect(bar)||{}).w };})()`);
ok("Q8a the 390px page header stacks instead of squeezing",
  !!hdr && hdr.stacked && hdr.overlap === 0 && hdr.count >= 2,
  hdr ? `"${hdr.title}" children=${hdr.count} stacked=${hdr.stacked} overlaps=${hdr.overlap} vw=${hdr.vw}` : "no PageHeader h1 at /tasks");
ok("Q8b nothing in the header is cut off and the page does not scroll sideways at 390px",
  !!hdr && hdr.overflow <= 0 && hdr.clipped.length === 0 && hdr.h1w >= 180,
  hdr ? `overflow=${hdr.overflow} clipped=${hdr.clipped.join(",") || "none"} h1 width=${hdr.h1w}` : "no header");
await shot("q8-mobile-tasks-header");

// (2) + (3) conversation sheet: accessible name, clipping, keyboard
await s.goto(`${BASE}/workspace`);
await settle(1800);
const trig = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>0&&/conversation/i.test(x.getAttribute('aria-label')||''));
  if(!b) return null;
  const named = (b.getAttribute('aria-label')||'').trim();
  return { label: named, visible: b.getBoundingClientRect().width>0, text: b.textContent.trim() };})()`);
ok("Q8c the mobile chat-sheet trigger carries an accessible name",
  !!trig && trig.label.length > 3, trig ? `aria-label="${trig.label}" (icon-only, text="${trig.text}")` : "no chat trigger visible at 390px");

await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/conversation/i.test(x.getAttribute('aria-label')||'')); if(b) b.focus(); return document.activeElement===b;})()`);
await key("Enter");
await settle(1800);
const sheet = await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return null;
  const box=window.__q.rect(el);
  const wide=[...el.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect();
    return (r.width>0 && r.right > box.r + 1) ? e.tagName+'+'+Math.round(r.right-box.r) : null;}).filter(Boolean);
  const rows=[...el.querySelectorAll('[class*="rounded-lg"]')].filter(r=>r.getBoundingClientRect().width>80&&r.textContent.trim());
  const last=rows[rows.length-1];
  return { box, wide: wide.slice(0,4), rows: rows.length, sheetW: box.w,
           lastRight: last ? window.__q.rect(last).r : null,
           head: el.textContent.replace(/\\s+/g,' ').trim().slice(0,80) };})()`);
ok("Q8d the keyboard opens the conversation sheet from the named trigger",
  !!sheet && sheet.rows >= 2, sheet ? `${sheet.rows} rows in a ${sheet.sheetW}px sheet, "${sheet.head}"` : "sheet did not open on Enter");
ok("Q8e the conversation list is never clipped past the sheet edge at 390px",
  !!sheet && sheet.wide.length === 0 && (sheet.lastRight === null || sheet.lastRight <= sheet.box.r),
  sheet ? `sheet right=${sheet.box.r}, widest row right=${sheet.lastRight}, overflowing nodes=${sheet.wide.join(",") || "none"}` : "sheet not open");
await shot("q8-mobile-chat-sheet-open");
await key("Escape");
await settle(1400);
const afterEsc = await s.ev(`(()=>{const open=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length;
  const b=[...document.querySelectorAll('button')].find(x=>/conversation/i.test(x.getAttribute('aria-label')||''));
  return { open, backOnTrigger: document.activeElement===b, active: document.activeElement ? (document.activeElement.tagName + '/' + (document.activeElement.getAttribute('aria-label')||document.activeElement.textContent||'').trim().slice(0,24)) : '?' };})()`);
ok("Q8f Escape closes the sheet and puts focus back on the trigger",
  afterEsc.open === 0 && afterEsc.backOnTrigger, JSON.stringify(afterEsc));

// The other named trigger (context panel) too, since the same defect class applies.
const ctxTrig = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>0&&/context/i.test(x.getAttribute('aria-label')||''));
  return b ? b.getAttribute('aria-label') : null;})()`);
ok("Q8g the context-sheet trigger is named as well", !!ctxTrig && ctxTrig.trim().length > 3, `aria-label="${ctxTrig}"`);
await s.mobile(false);
await settle(1200);

/* ==================================================================== */
/* Hygiene                                                              */
/* ==================================================================== */
ok("Q9 zero console errors across the correction checks", cleanErrs().length === 0,
  cleanErrs()[0]?.replace(/\s+/g, " ").slice(0, 220) ?? "");

const failed = results.filter(([, p]) => !p);
for (const [id, pass, detail] of results) console.log(`${pass ? "PASS" : "FAIL"} ${id}${detail ? ` — ${detail}` : ""}`);
console.log(`SUITE-Q: ${results.length - failed.length}/${results.length} pass`);
await s.close();
process.exit(failed.length ? 1 : 0);
