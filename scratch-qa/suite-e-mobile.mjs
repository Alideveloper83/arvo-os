// Suite E — spec §8 responsive pass: 1440x900 screenshots + 390x844 mobile
// assertions (no horizontal page overflow, sheet drawers, touch-visible controls).
import { mkdirSync } from "node:fs";
import { writeFileSync } from "node:fs";
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };
mkdirSync(new URL("./shots", import.meta.url), { recursive: true });

const s = await Session.create(`${BASE}/projects`);
await s.injectHelpers();
const settle = (ms = 2200) => new Promise((r) => setTimeout(r, ms));
const cleanErrs = () => s.appErrors();

const shot = async (name) => {
  const { data } = await s.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(new URL(`./shots/${name}.png`, import.meta.url), Buffer.from(data, "base64"));
};

const noHScroll = () => s.ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`);
const btnP = (label) => `[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>0&&e.textContent.trim().includes(${JSON.stringify(label)}))`;

// Synthetic el.click() does not navigate TanStack <a> links — dispatch real mouse events at the centre.
const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el) return null;
  el.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
  const r=el.getBoundingClientRect();
  if(r.width===0) return null;
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
const clickWhere = async (predicate, what, waitMs = 6000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"]) {
        await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      }
      return pt;
    }
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};

try {
  await settle();
  // Deterministic fixtures. The profile is shared with every other suite, so it
  // holds whatever the previous run left behind — an emptied feed or a deleted
  // project is honest persisted state, not a defect, and a layout assertion that
  // depends on content cannot be judged against it. Clear and reload so this
  // pass starts from the same first-run seeds every other suite uses.
  await s.ev(`localStorage.clear(); true`);
  await s.reload();
  await settle();
  s.consoleErrors.length = 0;

  // ── Desktop 1440x900 screenshots ─────────────────────────────────
  const pid = await s.ev(`(JSON.parse(localStorage.getItem('arvo:project-registry')||'{}').projects||[]).find(p=>p.name==='Arvo Platform')?.id ?? (JSON.parse(localStorage.getItem('arvo:project-registry')||'{}').projects||[])[0]?.id`);
  await s.goto(`${BASE}/`);          await settle(); await shot("home-1440"); ok("D-1440 home shot", true);
  await s.goto(`${BASE}/projects`);  await settle(); await shot("projects-1440");
  await s.goto(`${BASE}/projects/${pid}`); await settle(); await shot("project-shell-1440");
  await s.goto(`${BASE}/workspace`); await settle(); await shot("workspace-1440");
  await s.goto(`${BASE}/inbox`);     await settle(); await shot("inbox-1440");
  ok("D1 desktop screenshots written", true, "home/projects/project-shell/workspace/inbox");

  // ── Switch to 390x844 mobile emulation ───────────────────────────
  await s.mobile(true);

  await s.goto(`${BASE}/projects`); await settle();
  ok("E1a projects: no horizontal overflow", (await noHScroll()) <= 2, `overflow=${await noHScroll()}px`);
  ok("E1b grid cards visible on mobile", await s.wait(`(()=>{const c=[...document.querySelectorAll('main [class*=rounded]')].some(e=>e.getBoundingClientRect().width>0&&e.innerText.includes('Arvo Platform'));return c;})()`, 6000).catch(() => false));
  ok("E1c New project button reachable", await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.includes('New project'));if(!b)return false;const r=b.getBoundingClientRect();return r.width>=0&&r.top>=0&&r.bottom<=window.innerHeight+1;})()`));
  await shot("projects-390");

  await s.goto(`${BASE}/projects/${pid}`); await settle();
  const navFit = await s.ev(`(()=>{const n=document.querySelector('nav[aria-label$="project navigation"]');
    return !!n && n.scrollWidth > n.clientWidth;})()`);
  ok("E2a section nav scrolls horizontally (page itself does not)", (await noHScroll()) <= 2 && navFit, `overflow=${await noHScroll()}`);
  await clickWhere(`[...document.querySelectorAll('nav[aria-label$="project navigation"] a')].find(a=>a.textContent.trim()==='Tasks')`, "Tasks nav link");
  let e2b = await s.wait(`(()=>location.pathname.endsWith('/tasks'))()`, 3000).catch(() => false);
  if (!e2b) {
    console.log("E2b retry, pathname was:", await s.ev("location.pathname"));
    await clickWhere(`[...document.querySelectorAll('nav[aria-label$="project navigation"] a')].find(a=>a.textContent.trim()==='Tasks')`, "Tasks nav link (retry)");
    e2b = await s.wait(`(()=>location.pathname.endsWith('/tasks'))()`, 4000).catch(() => false);
  }
  ok("E2b mobile nav to Tasks", e2b, await s.ev("location.pathname"));
  await shot("project-tasks-390");

  await s.goto(`${BASE}/workspace`); await settle();
  ok("E3a composer visible on mobile", await s.wait(`(()=>{const t=document.querySelector('textarea');return !!t&&t.getBoundingClientRect().width>0;})()`, 6000).catch(() => false));
  ok("E3b desktop sidebar hidden at 390", await s.ev(`(()=>{const h=[...document.querySelectorAll('p')].find(x=>x.textContent.trim()==='Conversations');return !h||h.getBoundingClientRect().width===0;})()`));
  // At 390px the panel-left toggle is display:none (md:inline-flex); the chat-list
  // drawer trigger is the message-square SheetTrigger inside the workspace header.
  await clickWhere(`(()=>{const cands=[...document.querySelectorAll('main button')].filter(e=>e.querySelector('svg.lucide-message-square')&&e.getBoundingClientRect().width>0);return cands[0]??null;})()`, "chat drawer trigger");
  ok("E3c mobile drawer trigger present + tapped", true);
  let e3d = await s.wait(`(()=>[...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0&&/conversations/i.test(d.innerText)))()`, 4000).catch(() => false);
  if (!e3d) console.log("E3d dialogs open:", JSON.stringify(await s.ev(`(()=>[...document.querySelectorAll('[role=dialog]')].map(d=>d.innerText.slice(0,60)))()`)));
  ok("E3d chat list opens in sheet", e3d);
  await shot("workspace-390");
  for (const type of ["keyDown", "keyUp"]) {
    await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  }
  await s.wait(`(()=>![...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0))()`, 5000).catch(() => {});

  // Mobile send still persists (one live mutation at 390px).
  await s.ev(`window.__qa.setInput(document.querySelector('textarea'),'QA mobile send'); true`);
  await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.querySelector('svg.lucide-send')&&!x.disabled);if(b)b.click();return !!b;})()`);
  ok("E3e mobile send persisted", await s.wait(`(()=>(JSON.parse(localStorage.getItem('arvo:conversations')||'[]').some(c=>(c.messages||[]).some(m=>m.content==='QA mobile send'))))()`, 6000).catch(() => false));

  await s.goto(`${BASE}/`); await settle();
  ok("E4 landing: no horizontal overflow", (await noHScroll()) <= 2, `overflow=${await noHScroll()}px`);
  await shot("home-390");

  await s.goto(`${BASE}/inbox`); await settle();
  ok("E5 inbox: no horizontal overflow", (await noHScroll()) <= 2, `overflow=${await noHScroll()}px`);
  await shot("inbox-390");

  // ── Surfaces changed in the completion sprint, re-checked at 390x844 ──
  const esc = async () => {
    for (const type of ["keyDown", "keyUp"]) {
      await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    }
    await s.wait(`(()=>![...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0))()`, 5000).catch(() => {});
  };
  // A modal is only "mobile-safe" when the page itself stops scrolling: an
  // overflowing dialog makes documentElement wider than the viewport.
  const modalFits = () => s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].filter(x=>x.getBoundingClientRect().width>0);
    if(!d.length) return 'no dialog';
    return {left:Math.round(Math.min(...d.map(x=>x.getBoundingClientRect().left))),
            right:Math.round(Math.max(...d.map(x=>x.getBoundingClientRect().right))),
            vw:window.innerWidth,
            hscroll:document.documentElement.scrollWidth - document.documentElement.clientWidth};})()`);

  await s.goto(`${BASE}/notifications`); await settle();
  ok("E7a notifications: no horizontal overflow", (await noHScroll()) <= 2, `overflow=${await noHScroll()}px`);
  ok("E7b local-vs-illustrative labelling readable at 390", await s.wait(`(()=>{
    const hdr=[...document.querySelectorAll('p')].some(p=>p.getBoundingClientRect().width>0&&p.innerText.includes('No autonomous AI or deployment runs occur here'));
    const tag=[...document.querySelectorAll('p')].some(p=>p.getBoundingClientRect().width>0&&p.textContent.trim()==='Illustrative sample');
    return hdr&&tag;})()`, 6000).catch(() => false), await s.ev(`(()=>[...document.querySelectorAll('p')].filter(p=>p.getBoundingClientRect().width>0&&/Illustrative sample|Local activity/.test(p.textContent)).length+' labelled rows visible')()`));
  await shot("notifications-390");

  await s.goto(`${BASE}/agents`); await settle();
  ok("E8a agents: no horizontal overflow", (await noHScroll()) <= 2, `overflow=${await noHScroll()}px`);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='New Agent'&&b.getBoundingClientRect().width>0)`, "New Agent button");
  ok("E8b New Agent dialog opens at 390", await s.wait(`(()=>[...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0&&d.innerText.includes('New Agent')))()`, 6000).catch(() => false));
  const e8c = await modalFits();
  ok("E8c New Agent dialog stays inside 390 viewport", typeof e8c === "object" && e8c.left >= -1 && e8c.right <= e8c.vw + 1 && e8c.hscroll <= 2, JSON.stringify(e8c));
  await shot("agent-new-390");
  await esc();

  const rowPredicate = `[...document.querySelectorAll('section[aria-label] button[aria-label]')].find(b=>!/^(Pause|Activate|More actions|Edit|Delete)/.test(b.getAttribute('aria-label'))&&b.getBoundingClientRect().width>0)`;
  const agentName = await s.ev(`(()=>{const el=(${rowPredicate});return el?el.getAttribute('aria-label').split(',')[0]:null;})()`);
  await clickWhere(rowPredicate, "agent detail row");
  ok("E8d agent detail sheet opens at 390", await s.wait(`(()=>{const n=${JSON.stringify(agentName ?? "")};
    return !!n&&[...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0&&d.innerText.includes(n));})()`, 6000).catch(() => false), `agent=${agentName}`);
  // The sheet slides in from the right over 500ms, so the node is on-screen only
  // once that transform has run: wait for it to land instead of measuring frame 0.
  const sheetLanded = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].filter(x=>x.getBoundingClientRect().width>0);
    return d.length>0&&Math.min(...d.map(x=>x.getBoundingClientRect().left))<=2;})()`, 4000).catch(() => false);
  const e8e = await modalFits();
  ok("E8e detail sheet fits 390 without page overflow", !!sheetLanded && typeof e8e === "object" && e8e.left >= -1 && e8e.right <= e8e.vw + 1 && e8e.hscroll <= 2, JSON.stringify(e8e));
  await shot("agent-detail-390");
  await esc();

  // Command palette and Home composer. Both live on the app-shell Home screen
  // (`/home`); `/` is the public splash page and mounts neither.
  await s.goto(`${BASE}/home`); await settle();
  ok("E9a home: no horizontal overflow", (await noHScroll()) <= 2, `overflow=${await noHScroll()}px`);
  ok("E9b composer carries its local-demo label at 390", await s.wait(`(()=>[...document.querySelectorAll('span')].some(e=>e.textContent.trim()==='Local demo'&&e.getBoundingClientRect().width>0))()`, 6000).catch(() => false));
  await shot("home-screen-390");
  await s.ev(`window.dispatchEvent(new Event('command-palette:open')); true`);
  ok("E9c palette opens at 390", await s.wait(`(()=>[...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0&&!!d.querySelector('input[placeholder^="Search anything"]')))()`, 6000).catch(() => false));
  const e9d = await modalFits();
  ok("E9d palette fits 390 without page overflow", typeof e9d === "object" && e9d.left >= -1 && e9d.right <= e9d.vw + 1 && e9d.hscroll <= 2, JSON.stringify(e9d));
  await shot("palette-390");
  await esc();

  for (const [path, marker, id] of [["/signup", "Create local demo account", "E10"], ["/verify-email", "Local demo only", "E11"]]) {
    await s.goto(`${BASE}${path}`); await settle();
    ok(`${id}a ${path.slice(1)}: no horizontal overflow`, (await noHScroll()) <= 2, `overflow=${await noHScroll()}px`);
    ok(`${id}b ${path.slice(1)}: demo copy visible`, await s.wait(`(()=>document.body.innerText.includes(${JSON.stringify(marker)}))()`, 6000).catch(() => false));
    await shot(`${path.slice(1)}-390`);
  }

  ok("E6 zero console errors (mobile pass)", cleanErrs().length === 0, cleanErrs()[0]?.replace(/\s+/g, " ").slice(0, 300) ?? "");
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errors=", cleanErrs().slice(0, 3).map((x) => x.slice(0, 140)));
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-E: ${pass}/${results.length} pass`);
await s.close();
process.exit(pass === results.length ? 0 : 1);
