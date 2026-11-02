// Suite G — TASK 004.9D identity / settings / nav / icons / toast cleanup,
// written FIRST (TDD RED). Asserts the desired contract:
// single identity source, one authoritative theme store, real reduce-motion,
// notification prefs that gate the feed, honest save/connection UX, live user
// menu, distinct Knowledge/Memory icons, and toasts that never cover the bell.
// Harness recipes proven in suites B–F: settle after goto, CDP coordinate
// clicks, block-body predicates (wait() swallows thrown predicates),
// no backslash escapes in page-side template literals.
import { writeFileSync } from "node:fs";
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };

const s = await Session.create(`${BASE}/dashboard`);
await s.injectHelpers();
const settle = (ms = 2200) => new Promise((r) => setTimeout(r, ms));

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
const bell = `document.querySelector('button[aria-label="Notifications"]')`;
const bellText = () => s.ev(`(${bell}||{innerText:''}).innerText.trim()`);
const clearToasts = async () => {
  const gone = await s
    .wait(`(()=>![...document.querySelectorAll('[data-sonner-toast]')].some(t=>t.getBoundingClientRect().width>0))()`, 6000)
    .catch(() => null);
  if (!gone) await s.ev(`document.querySelectorAll('[data-sonner-toast]').forEach(t=>t.remove()); true`);
  await settle(300);
};
const openDrawer = async () => {
  await clearToasts();
  for (let attempt = 0; attempt < 3; attempt++) {
    await clickWhere(bell, "bell button");
    const up = await s
      .wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&/Notifications/.test(x.innerText));return !!d;})()`, 4000)
      .then(() => true).catch(() => false);
    if (up) { await settle(400); return; }
    await settle(900);
  }
  throw new Error("drawer never opened");
};
const closeDrawer = async () => {
  for (const type of ["keyDown", "keyUp"]) {
    await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  }
  await s.wait(`(()=>![...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0))()`, 5000);
  await settle(500);
};
const toastText = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
const cleanErrs = () => s.appErrors();
const shot = async (name) => {
  const { data } = await s.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(new URL(`./shots/${name}.png`, import.meta.url), Buffer.from(data, "base64"));
};
const pressEscape = async () => {
  for (const type of ["keyDown", "keyUp"]) {
    await s.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  }
  await settle(400);
};
/**
 * The project kebab is a Radix menu, and a click on an already-open trigger
 * closes it — the recorded flake in this suite's menu test. Dismiss first, then
 * open and confirm the menu really rendered, retrying once. The assertions below
 * are unchanged; only the setup became deterministic.
 */
const kebabSel = `document.querySelector('button[aria-label$=" project configuration"]')`;
const kebabShown = () => s.wait(`(()=>{const m=[...document.querySelectorAll('[role=menu]')]
  .find(x=>x.getBoundingClientRect().width>0); return !!m && m.innerText.includes('Project Settings');})()`, 5000).catch(() => false);
const openKebab = async () => {
  for (let attempt = 0; attempt < 2; attempt++) {
    await pressEscape();
    await s.wait(`(()=>![...document.querySelectorAll('[role=menu]')].some(x=>x.getBoundingClientRect().width>0))()`, 4000).catch(() => false);
    await clickWhere(kebabSel, "project kebab");
    if (await kebabShown()) return true;
  }
  return false;
};
const sectionBtn = (label) => `[...document.querySelectorAll('aside button')].find(b=>b.innerText.trim().startsWith(${JSON.stringify(label)}))`;
const nameInput = `[...document.querySelectorAll('section input')].find(i=>i.type==='text'&&i.getBoundingClientRect().width>0)`;
const menuItems = () => s.ev(`[...document.querySelectorAll('[role=menuitem]')].map(m=>m.innerText.trim())`);
const userName = "Zoe Tester";

const hasDark = () => s.ev(`document.documentElement.classList.contains('dark')`);
const themeCard = (label) => `[...document.querySelectorAll('section button')].find(b=>b.innerText.trim().toLowerCase().startsWith(${JSON.stringify(label.toLowerCase())}))`;
const avatarInitials = () => s.ev(`(()=>{const el=[...document.querySelectorAll('header div[class*="ml-auto"] > span')].pop();return el?el.innerText.trim():null})()`);
const menuTrigger = `[...document.querySelectorAll('button')].find(b=>b.innerText.includes('alex@arvo.dev'))`;

try {
  // ── G0 routing pins ──────────────────────────────────────────────
  ok("G0a /dashboard redirects to /home", await s.ev(`location.pathname`).then((p) => p === "/home"), await s.ev("location.pathname"));

  await s.goto(`${BASE}/projects/p1`); await settle();
  ok("G0b project nav has exactly 8 tabs", await s.ev(`document.querySelectorAll('nav[aria-label$="project navigation"] a').length === 8`),
    await s.ev(`[...document.querySelectorAll('nav[aria-label$="project navigation"] a')].map(a=>a.innerText.trim()).join(',')`));

  // ── G7 Knowledge/Memory icon distinction ─────────────────────────
  const tabIcon = (label) => s.ev(`(()=>{const a=[...document.querySelectorAll('nav[aria-label$="project navigation"] a')].find(x=>x.innerText.trim()===${JSON.stringify(label)});
    const svg=a&&a.querySelector('svg');return svg?[...svg.classList].join(' '):''})()`);
  const kIcon = await tabIcon("Knowledge");
  const mIcon = await tabIcon("Memory");
  ok("G7a Knowledge tab uses book-open-text", /lucide-book-open-text/.test(kIcon), kIcon);
  ok("G7b Memory tab uses brain-circuit", /lucide-brain-circuit/.test(mIcon), mIcon);
  ok("G7c Knowledge and Memory icons distinct", kIcon !== mIcon, `k=${kIcon} m=${mIcon}`);

  // ── G8 project three-dot menu reachable and keyboard-operable ────
  const kebab = kebabSel;
  const kebabUp = await openKebab();
  ok("G8a kebab opens with Project Settings item", kebabUp);
  if (kebabUp) {
    ok("G8b kebab items include honest delete affordance", (await menuItems()).some((t) => /Delete/i.test(t)), (await menuItems()).join("|"));
    await pressEscape();
    ok("G8c Escape closes kebab", await s.wait(`(()=>![...document.querySelectorAll('[role=menu]')].some(x=>x.getBoundingClientRect().width>0))()`, 4000).catch(() => false));
  } else {
    ok("G8b kebab items include honest delete affordance", false, "menu never opened");
    ok("G8c Escape closes kebab", false, "menu never opened");
  }
  ok("G8d kebab trigger has visible keyboard focus style", await s.ev(`(${kebab}||{className:''}).className.includes('focus-visible:ring')`));
  ok("G8z kebab reopens deterministically", await openKebab());
  await clickWhere(`[...document.querySelectorAll('[role=menuitem]')].find(m=>m.innerText.includes('Project Settings'))`, "Project Settings item");
  ok("G8e Project Settings routes to section", await s.wait(`(()=>location.pathname.includes('/settings'))()`, 5000).catch(() => false), await s.ev("location.pathname"));

  // ── G1 identity single source ────────────────────────────────────
  await s.goto(`${BASE}/settings`); await settle();
  await clickWhere(sectionBtn("General"), "General nav");
  await settle(500);
  const el = await rectOf(nameInput);
  await s.send("Input.dispatchMouseEvent", { type: "mousePressed", x: el.x, y: el.y, button: "left", clickCount: 3 });
  await s.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: el.x, y: el.y, button: "left", clickCount: 3 });
  await s.ev(`(()=>{const i=(${nameInput});window.__qa.setInput(i,${JSON.stringify(userName)});return true})()`);
  await settle(600);
  ok("G1a name persisted to identity key", await s.ev(`(function(){try{return JSON.parse(localStorage.getItem('arvo:settings:name'))===${JSON.stringify(userName)}}catch(e){return false}})()`));
  ok("G1b sidebar user menu reflects new name", await s.ev(`(()=>{const b=(${menuTrigger}||{innerText:''});return b.innerText.includes(${JSON.stringify(userName)})})()`));
  ok("G1c TopBar avatar initials follow identity", (await avatarInitials()) === "ZT", `initials=${await avatarInitials()}`);
  await s.goto(`${BASE}/home`); await settle();
  ok("G1d Home greeting uses identity first name", await s.ev(`/[, ]Zoe\\b/.test(document.querySelector('main').innerText)`));
  await s.reload(); await settle();
  ok("G1e name survives refresh", await s.ev(`(()=>{const b=(${menuTrigger}||{innerText:''});return b.innerText.includes(${JSON.stringify(userName)})})()`));

  // ── G2 theme authority (one store, honest indicators) ────────────
  await s.goto(`${BASE}/settings`); await settle();
  await clickWhere(sectionBtn("Appearance"), "Appearance nav");
  await settle(500);
  await clickWhere(themeCard("Light"), "Light theme card");
  ok("G2a Light card removes dark class", await s.wait(`(()=>!document.documentElement.classList.contains('dark'))()`, 4000).catch(() => false));
  await s.reload(); await settle();
  ok("G2b light survives refresh", !(await hasDark()));
  await clickWhere(themeCard("System"), "System theme card");
  await settle(600);
  const sysExpect = await s.ev(`window.matchMedia('(prefers-color-scheme: dark)').matches`);
  ok("G2c System card resolves to OS preference", (await hasDark()) === sysExpect, `dark=${await hasDark()} expect=${sysExpect}`);
  await s.reload(); await settle();
  ok("G2d System selection survives refresh", await s.ev(`(()=>{const b=[...document.querySelectorAll('section button')].find(x=>x.innerText.trim().toLowerCase().startsWith('system')&&x.querySelector('svg[class*="check"]'));return !!b})()`));
  // TopBar toggle must keep the Appearance indicator honest (single store).
  const darkBefore = await hasDark();
  await clickWhere(`document.querySelector('header button[aria-label="Toggle theme"]')`, "TopBar theme toggle");
  await settle(600);
  const nowDark = await hasDark();
  ok("G2e TopBar toggle flips applied theme", nowDark === !darkBefore, `before=${darkBefore} after=${nowDark}`);
  const checkedLabel = await s.ev(`(()=>{const b=[...document.querySelectorAll('section button')].find(x=>/^(dark|light|system)/i.test(x.innerText.trim())&&x.querySelector('svg[class*="check"]'));return b?b.innerText.trim().split('\\n')[0]:null})()`);
  const expectedIndicator = nowDark ? /^dark/i : /^light/i;
  ok("G2f Appearance indicator matches applied theme", expectedIndicator.test(checkedLabel || ""), `indicator=${checkedLabel} htmlDark=${nowDark}`);

  // ── G3 reduce motion actually applies ────────────────────────────
  await clickWhere(`[...document.querySelectorAll('section [role=switch]')][0]`, "Reduce motion switch");
  ok("G3a reduce-motion class applied live", await s.wait(`(()=>document.documentElement.classList.contains('reduce-motion'))()`, 4000).catch(() => false));
  await s.reload(); await settle();
  ok("G3b reduce-motion persists across refresh", await s.ev(`document.documentElement.classList.contains('reduce-motion')`));
  await clickWhere(`[...document.querySelectorAll('section [role=switch]')][0]`, "Reduce motion switch off");
  await settle(500);

  // ── G4 notification prefs gate the feed ──────────────────────────
  await s.ev(`localStorage.removeItem('arvo:notifications');localStorage.removeItem('arvo:settings:notifications'); true`);
  await s.reload(); await settle();
  await clickWhere(sectionBtn("Notifications"), "Notifications nav");
  await settle(500);
  await clickWhere(`[...document.querySelectorAll('section [role=switch]')][3]`, "Deployments switch");
  ok("G4a deploys pref persisted false", await s.wait(`(()=>{const v=JSON.parse(localStorage.getItem('arvo:settings:notifications')||'{}');return v.deploys===false})()`, 4000).catch(() => false));
  await openDrawer();
  ok("G4b drawer hides deploy-kind items when pref off", await s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d&&!d.innerText.includes('Sample: deploy alert')&&!d.innerText.includes('Sample: preview build')})()`));
  await closeDrawer();
  ok("G4c bell unread count matches visible items", (await bellText()).includes("2"), `bell=${await bellText()}`);
  await s.goto(`${BASE}/notifications`); await settle();
  ok("G4d /notifications screen hides deploys", await s.ev(`(()=>{const m=document.querySelector('main').innerText;return !m.includes('Sample: preview build')})()`));
  await s.goto(`${BASE}/settings`); await settle();
  await clickWhere(`[...document.querySelectorAll('section [role=switch]')][3]`, "Deployments switch back on");
  await settle(600);
  await openDrawer();
  ok("G4e turning pref back on restores deploy rows", await s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    return !!d&&d.innerText.includes('Sample: deploy alert')})()`));
  await closeDrawer();

  // ── G5 honest saves: no fake confirmations, real failure path ────
  await clickWhere(sectionBtn("General"), "General nav (G5)");
  await settle(500);
  ok("G5a no fake 'Save changes' button in General", await s.ev(`(()=>![...document.querySelectorAll('section button')].some(b=>/Save changes/i.test(b.innerText)))()`));
  await s.ev(`(()=>{window.__origSI=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){ if(k==='arvo:settings:name'){ throw new DOMException('quota exceeded','QuotaExceededError'); } return window.__origSI.apply(this,arguments); };return true})()`);
  const nameEl = await rectOf(nameInput);
  await s.send("Input.dispatchMouseEvent", { type: "mousePressed", x: nameEl.x, y: nameEl.y, button: "left", clickCount: 3 });
  await s.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: nameEl.x, y: nameEl.y, button: "left", clickCount: 3 });
  await s.ev(`(()=>{window.__qa.setInput(${nameInput},'Fail Probe');return true})()`);
  await s.wait(`(()=>[...document.querySelectorAll('[data-sonner-toast]')].some(t=>/Couldn.t save/.test(t.textContent)))()`, 5000).catch(() => {});
  ok("G5b storage failure surfaces honest error toast", /Couldn.t save/.test(await toastText()), (await toastText()).slice(0, 120));
  ok("G5c failed write leaves storage untouched", await s.ev(`(function(){return JSON.parse(localStorage.getItem('arvo:settings:name'))===${JSON.stringify(userName)}})()`));
  await s.ev(`(()=>{Storage.prototype.setItem=window.__origSI;return true})()`);
  await clearToasts();

  // ── G6 user menu: no dead entries, correct routes ────────────────
  await s.goto(`${BASE}/home`); await settle();
  await clickWhere(menuTrigger, "user menu trigger");
  const menuOpen = await s.wait(`(()=>!![...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0))()`, 4000).catch(() => false);
  const items = menuOpen ? await menuItems() : [];
  ok("G6a no dead Help item in user menu", menuOpen && !items.some((t) => /Help/i.test(t)), items.join("|"));
  ok("G6b user menu shows identity name", items.join("|").includes(userName) || await s.ev(`(()=>{const m=[...document.querySelectorAll('[role=menu]')].find(x=>x.getBoundingClientRect().width>0);return !!m&&m.innerText.includes(${JSON.stringify(userName)})})()`));
  const profileHit = await s.ev(`(()=>{const m=[...document.querySelectorAll('[role=menuitem]')].find(x=>x.innerText.trim()==='Profile');if(m){m.click();return true}return false})()`);
  ok("G6c Profile item navigates to /profile", profileHit && await s.wait(`(()=>location.pathname.startsWith('/profile'))()`, 5000).catch(() => false), await s.ev("location.pathname"));
  await s.goto(`${BASE}/home`); await settle();
  await clickWhere(menuTrigger, "user menu trigger (2)");
  await s.wait(`(()=>!![...document.querySelectorAll('[role=menuitem]')].find(x=>x.innerText.trim()==='Settings'))()`, 4000);
  await clickWhere(`[...document.querySelectorAll('[role=menuitem]')].find(x=>x.innerText.trim()==='Settings')`, "Settings menuitem");
  ok("G6d Settings item navigates to /settings", await s.wait(`(()=>location.pathname.startsWith('/settings'))()`, 5000).catch(() => false), await s.ev("location.pathname"));

  // ── G9 toast must never cover the bell (1440) ────────────────────
  await clickWhere(sectionBtn("Appearance"), "Appearance nav (G9)");
  await settle(500);
  await clickWhere(themeCard("Dark"), "Dark card (toast trigger)");
  await s.wait(`(()=>!![...document.querySelectorAll('[data-sonner-toast]')].find(t=>t.getBoundingClientRect().width>0))()`, 4000);
  await settle(400);
  const geom1440 = await s.ev(`(()=>{
    const b=document.querySelector('button[aria-label="Notifications"]');
    const t=[...document.querySelectorAll('[data-sonner-toast]')].find(x=>x.getBoundingClientRect().width>0);
    if(!b||!t) return null;
    const rb=b.getBoundingClientRect(), rt=t.getBoundingClientRect();
    const overlap=!(rb.x+rb.width<rt.x||rt.x+rt.width<rb.x||rb.y+rb.height<rt.y||rt.y+rt.height<rb.y);
    const top=document.elementFromPoint(rb.x+rb.width/2, rb.y+rb.height/2);
    return {overlap, bellHit: !!top&&(top===b||b.contains(top))};})()`);
  ok("G9a toast does not overlap bell at 1440", geom1440 && !geom1440.overlap, JSON.stringify(geom1440));
  ok("G9b bell hit-testable while toast visible", !!geom1440 && geom1440.bellHit, JSON.stringify(geom1440));
  await shot("after-toast-bell-1440");
  await clickWhere(bell, "bell while toast visible");
  const drawerWhileToast = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&/Notifications/.test(x.innerText));return !!d})()`, 4000).then(() => true).catch(() => false);
  ok("G9c bell click opens drawer with toast on screen", drawerWhileToast);
  if (drawerWhileToast) await closeDrawer();
  await clearToasts();

  // ── G10 same at 390×844 ──────────────────────────────────────────
  await s.mobile(true);
  await s.reload(); await settle();
  await clickWhere(themeCard("Light"), "Light card (mobile toast trigger)");
  await s.wait(`(()=>!![...document.querySelectorAll('[data-sonner-toast]')].find(t=>t.getBoundingClientRect().width>0))()`, 4000).catch(() => {});
  await settle(400);
  const geom390 = await s.ev(`(()=>{
    const b=document.querySelector('button[aria-label="Notifications"]');
    const t=[...document.querySelectorAll('[data-sonner-toast]')].find(x=>x.getBoundingClientRect().width>0);
    if(!b||!t) return null;
    const rb=b.getBoundingClientRect(), rt=t.getBoundingClientRect();
    const overlap=!(rb.x+rb.width<rt.x||rt.x+rt.width<rb.x||rb.y+rb.height<rt.y||rt.y+rt.height<rb.y);
    const top=document.elementFromPoint(rb.x+rb.width/2, rb.y+rb.height/2);
    return {overlap, bellHit: !!top&&(top===b||b.contains(top))};})()`);
  ok("G10a toast does not overlap bell at 390", geom390 && !geom390.overlap, JSON.stringify(geom390));
  ok("G10b bell hit-testable at 390", !!geom390 && geom390.bellHit, JSON.stringify(geom390));
  await shot("after-toast-bell-390");
  await clearToasts();
  await s.mobile(false);

  // ── G11 connections honesty (no fabricated provider state) ───────
  await s.goto(`${BASE}/settings`); await settle();
  await clickWhere(sectionBtn("Connections"), "Connections nav");
  await settle(500);
  await clickWhere(`[...document.querySelectorAll('section button')].find(b=>/^(Enable \\(demo\\)|Connect)$/.test(b.innerText.trim()))`, "GitHub enable button");
  await settle(600);
  ok("G11a enabled connection is marked demo", await s.ev(`(()=>{const card=[...document.querySelectorAll('section div')].find(d=>d.querySelector('p')&&d.innerText.includes('GitHub')&&/Enabled|Connected|demo/i.test(d.innerText));
    return !!card&&/demo/i.test(card.innerText)})()`));
  ok("G11b no bare 'Connected' provider badge", await s.ev(`(()=>![...document.querySelectorAll('section *')].some(e=>(e.innerText||'').trim()==='Connected'))()`));

  ok("G12 zero console errors (whole suite)", cleanErrs().length === 0, cleanErrs().slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 300));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errors=", cleanErrs().slice(0, 3).map((x) => x.slice(0, 140)));
}

// Leave the QA profile tidy for suites B–F reruns.
await s.ev(`['arvo:settings:name','arvo:settings:avatar','arvo:settings:notifications','arvo:settings:reduceMotion','arvo:settings:connections','arvo:settings:tab','arvo:notifications','xos-theme']
  .forEach(k=>localStorage.removeItem(k)); true`).catch(() => {});

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-G: ${pass}/${results.length} pass`);
await s.close();
process.exit(pass === results.length ? 0 : 1);
