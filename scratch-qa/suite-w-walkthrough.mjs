// Suite W — spec §5 (Task 14) real-browser walkthrough of the Workspace at the
// three widths the acceptance checklist names: 1440 desktop, 768 tablet, 390
// mobile. Suites J/Q/S/T/V already prove the workflows themselves; this suite
// proves the same screen is usable, dismissible, non-overflowing, keyboard
// operable and correctly announced at each width, and it writes a screenshot per
// viewport so the layout claim can be inspected rather than trusted.
import { mkdirSync, writeFileSync } from "node:fs";
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail).slice(0, 220)]); return !!cond; };
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
mkdirSync(new URL("./shots", import.meta.url), { recursive: true });

const DESKTOP = [1440, 900];
const TABLET = [768, 1024];
const MOBILE = [390, 844];

const s = await Session.create(`${BASE}/workspace`);
const shot = async (name) => {
  const { data } = await s.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(new URL(`./shots/${name}.png`, import.meta.url), Buffer.from(data, "base64"));
};
const vp = async ([w, h]) => {
  await s.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await settle(700);
};

// Real mouse events: synthetic .click() does not drive Radix triggers reliably.
const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el) return null;
  el.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
  const r=el.getBoundingClientRect();
  if(r.width===0||r.height===0) return null;
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),left:Math.round(r.left),top:Math.round(r.top),right:Math.round(r.right),bottom:Math.round(r.bottom),w:Math.round(r.width)};})()`);
const clickWhere = async (predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"])
        await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      return pt;
    }
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await settle(150);
  }
};
const key = async (k, code, vk, modifiers = 0, text) => {
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
  if (text) await s.send("Input.dispatchKeyEvent", { type: "char", key: k, code, windowsVirtualKeyCode: vk, modifiers, text });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers });
};
const press = (k, code, vk, text) => key(k, code, vk, 0, text);
const tab = () => key("Tab", "Tab", 9);
// CDP key modifiers are Alt 1, Ctrl 2, Meta 4, Shift 8 — a wrong bit here sends a
// plain Tab and the reverse-walk assertion silently tests the forward walk.
const shiftTab = () => key("Tab", "Tab", 9, 8);
const escape = () => press("Escape", "Escape", 27);

const focusInfo = () => s.ev(`(()=>{const el=document.activeElement;if(!el||el===document.body)return null;
  const dlg=el.closest('[role=dialog],[role=alertdialog]');
  return {tag:el.tagName.toLowerCase(),
    name:(el.getAttribute('aria-label')||el.getAttribute('title')||el.textContent||el.getAttribute('placeholder')||'').trim().slice(0,44),
    inDialog:!!dlg};})()`);

const convs = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);
const chatsRailVisible = () => s.ev(`(()=>{const i=document.querySelector('input[placeholder="Search conversations"]');return !!i&&i.getBoundingClientRect().width>0;})()`);
const ctxRailVisible = () => s.ev(`(()=>{const p=document.querySelector('[data-slot=context-panel]');
  if(!p)return false;const r=p.getBoundingClientRect();return r.width>0&&!p.closest('[role=dialog]');})()`);
/** An open sheet/overlay holding the given surface, with its box for the fit check. */
const overlayWith = (sel) => s.ev(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&x.querySelector(${JSON.stringify(sel)}));
  if(!d)return null;const r=d.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),w:Math.round(r.width)};})()`);
const composerRect = () => s.ev(`(()=>{const box=document.querySelector('[role=group][aria-label="Message composer"] textarea');if(!box)return null;
  const r=box.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),left:Math.round(r.left),right:Math.round(r.right)};})()`);
/** What element receives a touch at the composer's own surface — the overlap test. */
const coveringComposer = () => s.ev(`(()=>{const box=document.querySelector('[role=group][aria-label="Message composer"] textarea');
  if(!box)return 'no textarea';const r=box.getBoundingClientRect();if(r.width===0||r.height===0)return 'zero size';
  const hit=document.elementFromPoint(Math.round(r.x+Math.min(60,r.width/2)),Math.round(r.y+Math.min(18,r.height/2)));
  if(!hit)return 'nothing';
  return hit===box||box.contains(hit)||hit.contains(box)?null:(hit.tagName.toLowerCase()+'.'+String(hit.className).slice(0,40));})()`);
const hOverflow = () => s.ev(`document.documentElement.scrollWidth-document.documentElement.clientWidth`);
/** Visible workspace descendants past the right edge that are not inside a scroll box. */
const clipped = () => s.ev(`(()=>{const vw=window.innerWidth;
  return [...document.querySelectorAll('[data-slot="workspace-root"] *')]
    .filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.right>vw+1&&!el.closest('[class*="overflow"]');})
    .slice(0,6).map(el=>el.tagName.toLowerCase()+'.'+String(el.className).slice(0,28));})()`);
const unnamed = () => s.ev(`(()=>{
  const name=(el)=>(el.getAttribute('aria-label')||'').trim()
    ||(el.getAttribute('aria-labelledby')?(document.getElementById(el.getAttribute('aria-labelledby').trim().split(/\\s+/)[0])?.textContent||'').trim():'')
    ||(el.getAttribute('title')||'').trim()||el.textContent.trim()
    ||((el.tagName==='INPUT'||el.tagName==='TEXTAREA')?(el.getAttribute('placeholder')||'').trim():'');
  const controls=[...document.querySelectorAll('[data-slot="workspace-root"] button,[data-slot="workspace-root"] a[href],[data-slot="workspace-root"] [role=menuitem],[data-slot="workspace-root"] [role=combobox],[data-slot="workspace-root"] input,[data-slot="workspace-root"] textarea')]
    .filter((el)=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0;});
  return {total:controls.length,unnamed:controls.filter((el)=>!name(el)).map((el)=>el.tagName.toLowerCase()+':'+String(el.className).slice(0,26))};})()`);
const artifactCard = `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/Click to open/.test(b.textContent||''))`;
const artifactOpen = () => s.ev(`(()=>{const p=document.querySelector('[data-slot="artifact-panel"]');if(!p)return null;
  const r=p.getBoundingClientRect();if(r.width===0)return null;
  return {left:Math.round(r.left),right:Math.round(r.right),w:Math.round(r.width),h:Math.round(r.height)};})()`);
const closeArtifact = () => s.ev(`(()=>{const b=[...document.querySelectorAll('button[title="Close artifact"]')].find(x=>x.getBoundingClientRect().width>0);if(b){b.click();return true;}return false;})()`);
const kebab = (title) => `[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label')||'').startsWith('Chat actions for ${title}'))`;

const WALK_CHAT = "QA Walkthrough";
const ART_CHAT = "QA Walk Artifact";

try {
  await settle(1500);
  await s.ev(`localStorage.clear(); sessionStorage.clear(); true`);
  await s.reload();
  await settle(2000);
  s.consoleErrors.length = 0;

  // Two fixtures in the registry the app itself reads: one ordinary chat with two
  // exchanges, one carrying an artifact so the reader overlay is exercised at every
  // width rather than assumed. Written the way suite S writes them — through the
  // document, then reloaded, so the store adopts them on its normal load path.
  await s.ev(`(()=>{const now=new Date().toISOString();
    const list=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
    list.unshift({id:'qa-walk-art',title:${JSON.stringify(ART_CHAT)},pinned:false,archived:false,createdAt:now,updatedAt:now,preview:'Here is the artifact.',
      messages:[{id:'qa-walk-art-u',role:'user',content:'draft the artifact',createdAt:now},
        {id:'qa-walk-art-a',role:'assistant',content:'Here is the artifact.',createdAt:now,
          artifact:{id:'qa-walk-art-1',type:'document',title:'QA Walk Artifact',
            body:"# QA Walk Artifact\\n\\n- first item\\n- second item\\n"}}]});
    list.unshift({id:'qa-walk-main',title:${JSON.stringify(WALK_CHAT)},pinned:false,archived:false,createdAt:now,updatedAt:now,preview:'Second reply.',
      messages:[{id:'qa-walk-main-u',role:'user',content:'first question',createdAt:now},
        {id:'qa-walk-main-a',role:'assistant',content:'First reply.',createdAt:now},
        {id:'qa-walk-main-u2',role:'user',content:'second question',createdAt:now},
        {id:'qa-walk-main-a2',role:'assistant',content:'Second reply.',createdAt:now}]});
    localStorage.setItem('arvo:conversations',JSON.stringify(list));return list.length;})()`);
  await s.reload();
  await settle(2400);

  /* ── A. Desktop 1440 (§5-A: rail, main area, context rail, search, scope,
        menus, message actions, composer, artifact reader, keyboard, overflow) ─ */
  await vp(DESKTOP);
  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(2000);
  ok("A01 the workspace root renders", await s.ev(`(()=>!!document.querySelector('[data-slot="workspace-root"]'))()`));
  ok("A02 the chat rail is present", await chatsRailVisible());
  ok("A03 the main area renders header and composer", await s.ev(`(()=>{const h=document.querySelector('[data-slot="workspace-header"]');
    const g=document.querySelector('[role=group][aria-label="Message composer"]');
    return !!h&&h.getBoundingClientRect().width>0&&!!g&&g.getBoundingClientRect().width>0;})()`));
  ok("A04 the context rail is present", await ctxRailVisible());
  ok("A05 the conversation from the link is the one on screen", (await s.ev(`location.hash`)) === "#qa-walk-main"
    && (await s.ev(`(()=>{const h=document.querySelector('[data-slot="workspace-header"] h2');return h?h.textContent.trim():null;})()`)) === WALK_CHAT,
    await s.ev(`(()=>({hash:location.hash,header:document.querySelector('[data-slot="workspace-header"] h2')?.textContent}))()`));

  await key("k", "KeyK", 75, 2);
  const palette = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    if(!d)return null;const r=d.getBoundingClientRect();return {search:!!d.querySelector('input'),fits:r.left>=-1&&r.right<=1440+1&&r.bottom<=900+1};})()`, 6000).catch(() => null);
  ok("A06 command search opens from the keyboard and fits the viewport", !!palette?.search && !!palette?.fits, JSON.stringify(palette));
  await escape();
  await settle(600);

  ok("A07 the composer carries a project scope control", await s.ev(`(()=>!![...document.querySelectorAll('button')].find(x=>/^Project scope for this chat/.test(x.getAttribute('aria-label')||'')&&x.getBoundingClientRect().width>0))()`));
  await clickWhere(kebab(WALK_CHAT), "row kebab");
  const menu = await s.wait(`(()=>{const m=document.querySelector('[role=menu]');if(!m)return null;const r=m.getBoundingClientRect();
    return {items:[...m.querySelectorAll('[role=menuitem]')].map(i=>i.textContent.trim()),fits:r.right<=1441&&r.bottom<=901};})()`, 5000).catch(() => null);
  const wanted = ["Rename", "Duplicate", "Pin", "Copy link", "Archive", "Delete"];
  ok("A08 the conversation menu offers the six real actions", !!menu && wanted.every((w) => (menu.items || []).some((t) => t.includes(w))), JSON.stringify(menu?.items));
  ok("A09 the menu fits inside the 1440 viewport", !!menu?.fits);
  // Radix opens a menu with nothing highlighted, so the property is "each ArrowDown
  // advances the highlight", not "the highlight exists before the first press".
  // Sampled after a short settle: reading the DOM in the same tick as the key press
  // intermittently catches the previous highlight and reports a stuck arrow key.
  const highlighted = () => s.ev(`(()=>document.querySelector('[role=menu] [data-highlighted]')?.textContent.trim()||null)()`);
  const hl0 = await highlighted();
  await press("ArrowDown", "ArrowDown", 40);
  await settle(250);
  const hl1 = await highlighted();
  await press("ArrowDown", "ArrowDown", 40);
  await settle(250);
  const hl2 = await highlighted();
  ok("A10 Arrow keys move the menu highlight", !!hl1 && !!hl2 && hl1 !== hl2, `open=${hl0} ${hl1} -> ${hl2}`);
  await escape();
  ok("A11 Escape closes the conversation menu", await s.wait(`(()=>!document.querySelector('[role=menu]'))()`, 4000).catch(() => false));

  const msgActions = await s.ev(`(()=>{const t=[...document.querySelectorAll('button[title]')].map(b=>b.getAttribute('title'));
    return {copy:t.some(x=>/copy/i.test(x)),like:t.some(x=>/good response|helpful|like/i.test(x)),dislike:t.some(x=>/bad response|not helpful|dislike/i.test(x)),markdown:t.some(x=>/markdown|export/i.test(x))};})()`);
  ok("A12 message actions are present (copy / like / dislike / markdown)", !!msgActions.copy && !!msgActions.like && !!msgActions.dislike && !!msgActions.markdown, JSON.stringify(msgActions));
  ok("A13 no attachment or slash-command affordance came back", await s.ev(`(()=>{const g=document.querySelector('[role=group][aria-label="Message composer"]');
    return !!g&&![...g.querySelectorAll('button')].some(b=>/attach|upload|slash|command/i.test((b.getAttribute('aria-label')||'')+b.textContent));})()`));

  await s.ev(`(()=>{const t=document.querySelector('textarea');t.focus();
    const d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');d.set.call(t,'Walkthrough send check');
    t.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`);
  await settle(400);
  const countBefore = (await convs()).find((c) => c.id === "qa-walk-main")?.messages.length;
  await press("Enter", "Enter", 13, "\r");
  await settle(5000);
  const countAfter = (await convs()).find((c) => c.id === "qa-walk-main")?.messages.length;
  ok("A14 typing and Enter really sends (both turns land in the registry)", countAfter >= (countBefore || 0) + 2, `${countBefore} -> ${countAfter}`);
  ok("A15 the composer empties once the send persisted", await s.ev(`(()=>!(document.querySelector('textarea')?.value||'').trim())()`));

  await s.goto(`${BASE}/workspace#qa-walk-art`);
  await settle(1800);
  await clickWhere(artifactCard, "artifact card in the fixture chat");
  await settle(900);
  const art = await artifactOpen();
  ok("A16 the artifact reader overlay opens at desktop", !!art && art.w >= 300, JSON.stringify(art));
  await escape();
  await settle(700);
  ok("A17 Escape closes the artifact reader", !(await artifactOpen()));

  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(1600);
  await s.ev(`(()=>{const el=document.querySelector('input[placeholder="Search conversations"]');el.focus();return true;})()`);
  let reachedComposer = false;
  for (let i = 0; i < 40 && !reachedComposer; i++) {
    await tab();
    reachedComposer = await s.ev(`(()=>document.activeElement?.tagName==='TEXTAREA')()`);
  }
  ok("A18 Tab from the rail search reaches the composer", reachedComposer);
  ok("A19 the layout does not overflow horizontally at 1440", (await hOverflow()) === 0, `overflow=${await hOverflow()}`);
  const clipped1440 = await clipped();
  ok("A20 nothing is clipped past the right edge at 1440", clipped1440.length === 0, JSON.stringify(clipped1440));
  await shot("walk-1440-desktop");

  /* ── B. Tablet 768 (§5-B: both rails dismissible, composer not overlapped,
        menus/dialogs fit, no horizontal scrolling) ─ */
  await vp(TABLET);
  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(2000);
  ok("B01 the chats rail is inline at 768", await chatsRailVisible());
  const ctxColumn = await ctxRailVisible();
  const ctxTrigger = await rectOf(`[...document.querySelectorAll('button[aria-label="Show context"]')].find(b=>b.getBoundingClientRect().width>0)`);
  ok("B02 at 768 the context rail is an inline column or a reachable trigger", !!ctxColumn || !!ctxTrigger, `column=${ctxColumn} trigger=${!!ctxTrigger}`);
  await clickWhere(`[...document.querySelectorAll('button[aria-label="Chats rail"],button[title="Hide chats"]')].find(b=>b.getBoundingClientRect().width>0)`, "chats toggle");
  await settle(800);
  ok("B03 the chats rail dismisses at 768", (await chatsRailVisible()) === false);
  await clickWhere(`[...document.querySelectorAll('button[aria-label="Chats rail"],button[title="Show chats"]')].find(b=>b.getBoundingClientRect().width>0)`, "chats toggle back");
  await settle(800);
  ok("B04 and restores", await chatsRailVisible());
  if (!ctxColumn && ctxTrigger) {
    await clickWhere(`document.querySelector('button[aria-label="Show context"]')`, "context sheet trigger");
    const sheet = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&x.querySelector('[data-slot=context-panel]'));
      if(!d)return null;const r=d.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),w:Math.round(r.width)};})()`, 5000).catch(() => null);
    ok("B05 the context rail opens as a dismissible overlay at 768", !!sheet && sheet.w <= 769, JSON.stringify(sheet));
    await escape();
    await settle(800);
    ok("B06 and the overlay dismisses", !(await s.ev(`(()=>[...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0&&d.querySelector('[data-slot=context-panel]')))()`)));
  } else {
    await clickWhere(`[...document.querySelectorAll('button[aria-label="Context rail"],button[title="Hide context"]')].find(b=>b.getBoundingClientRect().width>0)`, "context toggle");
    await settle(800);
    ok("B05 the context rail dismisses at 768", (await ctxRailVisible()) === false);
    await clickWhere(`[...document.querySelectorAll('button[aria-label="Context rail"],button[title="Show context"]')].find(b=>b.getBoundingClientRect().width>0)`, "context toggle back");
    await settle(800);
    ok("B06 and restores", await ctxRailVisible());
  }
  const comp = await composerRect();
  const covered = await coveringComposer();
  ok("B07 the composer sits inside the 768 viewport", !!comp && comp.top >= 0 && comp.bottom <= 1025, JSON.stringify(comp));
  ok("B08 nothing overlays the composer at 768", covered === null, String(covered));
  await clickWhere(kebab(WALK_CHAT), "row kebab at 768");
  const menu768 = await s.wait(`(()=>{const m=document.querySelector('[role=menu]');if(!m)return null;const r=m.getBoundingClientRect();
    return {fits:r.left>=-1&&r.right<=769&&r.top>=-1&&r.bottom<=1025};})()`, 5000).catch(() => null);
  ok("B09 the conversation menu fits the 768 viewport", !!menu768?.fits, JSON.stringify(menu768));
  await escape();
  await settle(500);
  await clickWhere(kebab(WALK_CHAT), "row kebab for rename");
  await clickWhere(`[...document.querySelectorAll('[role=menuitem]')].find(i=>i.textContent.includes('Rename'))`, "Rename item");
  const dlg768 = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0);
    if(!d)return null;const r=d.getBoundingClientRect();return {fits:r.left>=-1&&r.right<=769&&r.top>=-1&&r.bottom<=1025};})()`, 5000).catch(() => null);
  ok("B10 the rename dialog fits the 768 viewport", !!dlg768?.fits, JSON.stringify(dlg768));
  await escape();
  await settle(600);
  await s.goto(`${BASE}/workspace#qa-walk-art`);
  await settle(1600);
  await clickWhere(artifactCard, "artifact card at 768");
  await settle(900);
  const art768 = await artifactOpen();
  ok("B11 the artifact reader is reachable at 768", !!art768 && art768.w >= 320, JSON.stringify(art768));
  ok("B12 and stays inside the 768 viewport", !!art768 && art768.right <= 769, JSON.stringify(art768));
  await closeArtifact();
  await settle(600);
  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(1400);
  ok("B13 no horizontal scrolling at 768", (await hOverflow()) === 0, `overflow=${await hOverflow()}`);
  const clipped768 = await clipped();
  ok("B14 nothing is clipped past the right edge at 768", clipped768.length === 0, JSON.stringify(clipped768));
  await shot("walk-768-tablet");

  /* ── C. Mobile 390 (§5-C: rails as sheets/overlays, composer usable, keyboard,
        scope control, no clipped content/overflow/overlap) ─ */
  await vp(MOBILE);
  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(2000);
  ok("C01 both inline rails are hidden at 390", (await chatsRailVisible()) === false && (await ctxRailVisible()) === false);
  const triggers = await s.ev(`(()=>({chats:!!document.querySelector('button[aria-label="Show conversations"]')?.getBoundingClientRect().width,
    ctx:!!document.querySelector('button[aria-label="Show context"]')?.getBoundingClientRect().width}))()`);
  ok("C02 both surfaces are reachable as sheets at 390", !!triggers.chats && !!triggers.ctx, JSON.stringify(triggers));
  await clickWhere(`document.querySelector('button[aria-label="Show conversations"]')`, "chats sheet trigger");
  // Polled until the box stops moving: Radix's open animation runs 500ms, so a fixed
  // wait can sample the panel at left:-2 and read a finished sheet as an off-screen one.
  const chatsIn = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&x.querySelector('input[placeholder="Search conversations"]'));
    if(!d)return false;const r=d.getBoundingClientRect();return r.left>=-1&&r.right<=window.innerWidth+1;})()`, 2500).catch(() => false);
  const chatsSheet = await overlayWith('input[placeholder="Search conversations"]');
  ok("C03 the chats sheet opens as an overlay inside the viewport",
    !!chatsIn && !!chatsSheet && chatsSheet.left >= -1 && chatsSheet.right <= 391, JSON.stringify(chatsSheet));
  await escape();
  await settle(900);
  ok("C04 the chats sheet dismisses", !(await overlayWith('input[placeholder="Search conversations"]')));
  await clickWhere(`document.querySelector('button[aria-label="Show context"]')`, "context sheet trigger");
  const ctxIn = await s.wait(`(()=>{const d=[...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&x.querySelector('[data-slot=context-panel]'));
    if(!d)return false;const r=d.getBoundingClientRect();return r.left>=-1&&r.right<=window.innerWidth+1;})()`, 2500).catch(() => false);
  const ctxSheet = await overlayWith('[data-slot=context-panel]');
  ok("C05 the context sheet opens as an overlay inside the viewport",
    !!ctxIn && !!ctxSheet && ctxSheet.left >= -1 && ctxSheet.right <= 391, JSON.stringify(ctxSheet));
  await escape();
  await settle(900);
  const comp390 = await composerRect();
  ok("C06 the composer is visible and wide enough to use at 390", !!comp390 && comp390.top >= 0 && comp390.bottom <= 845 && (comp390.right - comp390.left) > 180, JSON.stringify(comp390));
  await s.ev(`(()=>{document.querySelector('textarea').focus();return true;})()`);
  await settle(400);
  const hit = await coveringComposer();
  ok("C07 a focused composer is not covered at 390", hit === null, String(hit));
  await s.ev(`(()=>{const t=document.querySelector('textarea');t.focus();
    const d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');d.set.call(t,'Mobile send check');
    t.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`);
  await settle(400);
  ok("C08 the send control is enabled and on screen at 390", await s.ev(`(()=>!![...document.querySelectorAll('button[aria-label="Send message"]')].find(x=>x.getBoundingClientRect().width>0&&!x.disabled))()`));
  // A soft keyboard cannot be summoned in headless Chrome, so the space it takes is
  // simulated by shrinking the visual viewport: the composer must stay reachable.
  await s.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 444, deviceScaleFactor: 2, mobile: true });
  await settle(800);
  const kbHit = await coveringComposer();
  const kbRect = await composerRect();
  ok("C09 a keyboard-height viewport does not permanently cover the composer", kbHit === null && !!kbRect && kbRect.bottom <= 445, `${kbHit} rect=${JSON.stringify(kbRect)}`);
  await s.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await settle(800);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>/^Project scope for this chat/.test(b.getAttribute('aria-label')||''))`, "composer scope control at 390");
  const scopeMenu = await s.wait(`(()=>{const m=document.querySelector('[role=menu]');if(!m)return null;const r=m.getBoundingClientRect();
    return {items:m.querySelectorAll('[role=menuitem]').length,fits:r.left>=-1&&r.right<=391&&r.bottom<=845};})()`, 5000).catch(() => null);
  ok("C10 the project scope control opens a usable menu at 390", !!scopeMenu && scopeMenu.items > 0 && scopeMenu.fits, JSON.stringify(scopeMenu));
  await escape();
  await settle(600);
  await s.goto(`${BASE}/workspace#qa-walk-art`);
  await settle(1600);
  await clickWhere(artifactCard, "artifact card at 390");
  await settle(900);
  const art390 = await artifactOpen();
  ok("C11 the artifact reader is full-width on mobile", !!art390 && art390.w >= 380 && art390.left <= 1, JSON.stringify(art390));
  await closeArtifact();
  await settle(600);
  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(1400);
  ok("C12 no horizontal overflow at 390", (await hOverflow()) === 0, `overflow=${await hOverflow()}`);
  const clipped390 = await clipped();
  ok("C13 nothing is clipped or overlapping past the edge at 390", clipped390.length === 0, JSON.stringify(clipped390));
  await shot("walk-390-mobile");

  /* ── D. Keyboard and accessibility (§5-D) ─ */
  await vp(DESKTOP);
  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(2000);
  const names = await unnamed();
  ok("D01 every visible workspace control has an accessible name", names.total > 0 && names.unnamed.length === 0,
    `${names.total - names.unnamed.length}/${names.total}${names.unnamed.length ? ` — ${names.unnamed.slice(0, 5).join(", ")}` : ""}`);
  // Screen chrome — header, rail, composer — must name each control uniquely. The
  // per-message action rows deliberately repeat ("Copy" in every reply), which is
  // correct only while each row is an announced group, so that half is asserted
  // separately rather than folded into a uniqueness rule the design breaks.
  const dupes = await s.ev(`(()=>{const els=[...document.querySelectorAll('[data-slot="workspace-root"] button')].filter(b=>b.getBoundingClientRect().width>0
      &&!b.closest('[role=group][aria-label="Message actions"],[role=group][aria-label="Your message actions"]'));
    const seen={};els.forEach(b=>{const n=(b.getAttribute('aria-label')||b.getAttribute('title')||b.textContent||'').trim().slice(0,60);if(!n)return;seen[n]=(seen[n]||0)+1;});
    return Object.entries(seen).filter(([,c])=>c>1).map(([n,c])=>n+' x'+c);})()`);
  ok("D02 no two chrome buttons share an accessible name", dupes.length === 0, JSON.stringify(dupes));
  const actionGroups = await s.ev(`(()=>{const groups=[...document.querySelectorAll('[role=group]')].filter(g=>/message actions/i.test(g.getAttribute('aria-label')||''));
    const labelled=groups.filter(g=>g.getAttribute('aria-label')).length;return {groups:groups.length,labelled};})()`);
  ok("D02b repeated message-action labels are disambiguated by their group",
    actionGroups.groups > 0 && actionGroups.groups === actionGroups.labelled, JSON.stringify(actionGroups));
  const ariaCurrent = await s.ev(`(()=>{const rows=[...document.querySelectorAll('[aria-current="true"]')].filter(r=>r.getBoundingClientRect().width>0);
    return {count:rows.length,title:rows[0]?.innerText.replace(/\\s+/g,' ').trim().slice(0,40),hash:location.hash};})()`);
  ok("D03 exactly one rail row carries aria-current and it is the open chat", ariaCurrent.count === 1 && /QA Walkthrough/.test(ariaCurrent.title || ""), JSON.stringify(ariaCurrent));
  const pressed = await s.ev(`(()=>{const l=document.querySelector('button[aria-label="Chats rail"]'),r=document.querySelector('button[aria-label="Context rail"]');
    const railOpen=!!document.querySelector('input[placeholder="Search conversations"]')?.getBoundingClientRect().width;
    const ctxOpen=!!document.querySelector('[data-slot=context-panel]')?.getBoundingClientRect().width;
    return {lPressed:l?.getAttribute('aria-pressed'),railOpen,rPressed:r?.getAttribute('aria-pressed'),ctxOpen};})()`);
  ok("D04 aria-pressed on the rail toggles matches the rendered rails",
    pressed.lPressed === String(pressed.railOpen) && pressed.rPressed === String(pressed.ctxOpen), JSON.stringify(pressed));
  await clickWhere(`document.querySelector('button[aria-label="Chats rail"]')`, "chats rail toggle");
  await settle(800);
  const pressed2 = await s.ev(`(()=>{const l=document.querySelector('button[aria-label="Chats rail"]');
    return {p:l?.getAttribute('aria-pressed'),open:!!document.querySelector('input[placeholder="Search conversations"]')?.getBoundingClientRect().width};})()`);
  ok("D05 aria-pressed flips with the rail", pressed2.p === "false" && pressed2.open === false, JSON.stringify(pressed2));
  await clickWhere(`document.querySelector('button[aria-label="Chats rail"]')`, "chats rail toggle restore");
  await settle(800);
  const likeBtn = `[...document.querySelectorAll('button[aria-pressed]')].find(b=>/good response|helpful|like/i.test(b.getAttribute('title')||b.getAttribute('aria-label')||'')&&b.getBoundingClientRect().width>0)`;
  const fbBefore = await s.ev(`(()=>{const b=${likeBtn};return b?b.getAttribute('aria-pressed'):null;})()`);
  await clickWhere(likeBtn, "like button").catch(() => false);
  await settle(1000);
  const fbAfter = await s.ev(`(()=>{const b=${likeBtn};return b?b.getAttribute('aria-pressed'):null;})()`);
  const fbStored = await s.ev(`(()=>{const c=JSON.parse(localStorage.getItem('arvo:conversations')||'[]').find(x=>x.id==='qa-walk-main');
    return (c?.messages||[]).filter(m=>m.feedback).map(m=>m.feedback);})()`);
  ok("D06 the feedback toggle reports its pressed state and persists it", fbBefore === "false" && fbAfter === "true" && fbStored.length > 0,
    `${fbBefore} -> ${fbAfter} stored=${JSON.stringify(fbStored)}`);
  const ring = await s.ev(`(()=>{const el=document.querySelector('button[aria-label="Chats rail"]');el.focus();
    const c=getComputedStyle(el);return {outline:c.outlineWidth,shadow:c.boxShadow!=='none'};})()`);
  ok("D07 focus is visible on a workspace control", ring.outline !== "0px" || ring.shadow, JSON.stringify(ring));
  const f0 = await focusInfo();
  await tab();
  const f1 = await focusInfo();
  ok("D08 Tab moves focus to a different control", !!f0 && !!f1 && `${f0.tag}|${f0.name}` !== `${f1.tag}|${f1.name}`, `${JSON.stringify(f0?.name)} -> ${JSON.stringify(f1?.name)}`);
  await shiftTab();
  const f2 = await focusInfo();
  ok("D09 Shift+Tab returns to the previous control", !!f2 && `${f2.tag}|${f2.name}` === `${f0.tag}|${f0.name}`, `${JSON.stringify(f1?.name)} -> ${JSON.stringify(f2?.name)}`);
  const visited = new Set();
  let stuckAt = -1;
  for (let i = 0; i < 40; i++) {
    await tab();
    const f = await focusInfo();
    if (!f) { stuckAt = i; break; }
    visited.add(`${f.tag}:${f.name}`);
  }
  ok("D10 no keyboard trap: 40 Tab presses keep walking the screen", stuckAt === -1 && visited.size >= 10, `distinct=${visited.size} stuck=${stuckAt}`);
  await clickWhere(kebab(WALK_CHAT), "kebab for the escape check");
  await escape();
  await settle(500);
  const noTrapMenu = await s.ev(`(()=>!document.querySelector('[role=menu]'))()`);
  await clickWhere(kebab(WALK_CHAT), "kebab for rename dialog");
  await clickWhere(`[...document.querySelectorAll('[role=menuitem]')].find(i=>i.textContent.includes('Rename'))`, "Rename item");
  await s.wait(`(()=>[...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0))()`, 5000).catch(() => false);
  await escape();
  const dialogGone = await s.wait(`(()=>![...document.querySelectorAll('[role=dialog]')].some(d=>d.getBoundingClientRect().width>0))()`, 4000).catch(() => false);
  ok("D11 Escape closes a menu and a dialog, leaving focus on the page", !!noTrapMenu && dialogGone && !(await focusInfo())?.inDialog, `menu=${noTrapMenu} dialogGone=${dialogGone}`);
  await s.goto(`${BASE}/workspace#qa-walk-art`);
  await settle(1600);
  await clickWhere(artifactCard, "artifact card for the escape check");
  await settle(700);
  await escape();
  await settle(700);
  ok("D12 Escape closes the artifact reader", !(await artifactOpen()));
  const labels = await s.ev(`(()=>{const badge=document.querySelector('[data-slot=demo-badge]');
    return {badge:badge?badge.innerText.replace(/\\s+/g,' ').trim():null,badgeVisible:!!badge&&badge.getBoundingClientRect().width>0,
      note:[...document.querySelectorAll('[role=note]')].some(n=>/Demo/i.test(n.textContent)),
      foot:[...document.querySelectorAll('p')].some(p=>/local canned text/.test(p.textContent))};})()`);
  ok("D13 the demo labels are visible at 1440", labels.badgeVisible && /Demo/i.test(labels.badge || "") && labels.foot, JSON.stringify(labels));
  await s.goto(`${BASE}/workspace#qa-walk-main`);
  await settle(1500);
  const noteVisible = await s.ev(`(()=>[...document.querySelectorAll('[role=note]')].some(n=>n.getBoundingClientRect().width>0&&/Demo/i.test(n.textContent)))()`);
  ok("D14 and an open reply says so inline", noteVisible);
  await vp(MOBILE);
  await settle(800);
  const labels390 = await s.ev(`(()=>{const badge=document.querySelector('[data-slot=demo-badge]');
    return {visible:!!badge&&badge.getBoundingClientRect().width>0,text:badge?badge.innerText.replace(/\\s+/g,' ').trim():null,
      foot:[...document.querySelectorAll('p')].some(p=>/local canned text/.test(p.textContent)&&p.getBoundingClientRect().width>0)};})()`);
  ok("D15 the demo label survives at 390", labels390.visible && /Demo/i.test(labels390.text || "") && labels390.foot, JSON.stringify(labels390));
  await vp(TABLET);
  await settle(800);
  ok("D16 and at 768", await s.ev(`(()=>{const b=document.querySelector('[data-slot=demo-badge]');return !!b&&b.getBoundingClientRect().width>0;})()`));

  eq("W99 no app console error across the walkthrough", s.appErrors(), []);
} catch (e) {
  ok("SUITE-EXEC", false, String(e?.message ?? e).slice(0, 200));
} finally {
  await s.ev(`localStorage.removeItem('arvo:conversations'); sessionStorage.clear(); true`).catch(() => false);
  await s.close();
}

const failed = results.filter(([, p]) => !p);
for (const [id, pass, detail] of results) console.log(`${pass ? "PASS" : "FAIL"} ${id}${detail ? ` — ${detail}` : ""}`);
console.log(`\nSUITE-W: ${results.length - failed.length}/${results.length} pass`);
process.exit(failed.length ? 1 : 0);
