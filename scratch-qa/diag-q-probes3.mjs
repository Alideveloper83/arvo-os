// Diagnostic round 3: the two remaining unknowns — where a real Radix thumb
// renders, and whether Enter needs a text payload to activate a focused button.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/workspace`);
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));
const show = (label, v) => console.log(`\n=== ${label} ===\n${typeof v === "string" ? v : JSON.stringify(v, null, 1)}`);
// Page-side class reader that also works on SVG nodes.
const CLS = "(e)=>String((e&&e.getAttribute&&e.getAttribute('class'))||'')";

await settle();
show("workspace: radix tree shape", await s.ev(`(()=>{
  const cls=${CLS};
  const out=[];
  for (const vp of document.querySelectorAll('[data-radix-scroll-area-viewport]')) {
    const root=vp.parentElement;
    out.push({ rootTag: root.tagName.toLowerCase(), rootCls: cls(root).slice(0,80),
      childTags: [...root.children].map(c=>c.tagName.toLowerCase()+'['+(c.getAttribute('data-orientation')||'')+'].'+cls(c).slice(0,60)),
      roleScrollbar: [...root.querySelectorAll('[role="scrollbar"]')].map(e=>cls(e)),
      touchNone: [...root.querySelectorAll('[class*="touch-none"]')].map(e=>cls(e).slice(0,90)),
      thumbBg: [...root.querySelectorAll('[class*="rounded-full"]')].map(e=>cls(e).slice(0,90)+' => '+getComputedStyle(e).backgroundColor).slice(0,4),
      vpScroll: { sh: vp.scrollHeight, ch: vp.clientHeight } });
  }
  return { count: out.length, out, globalTouchNone: document.querySelectorAll('[class*="touch-none"]').length,
           globalRoleScrollbar: document.querySelectorAll('[role="scrollbar"]').length };
})()`));

/* Notifications drawer: does it carry a ScrollArea with a thumb? */
await s.goto(`${BASE}/home`);
await settle();
const notif = await s.ev(`(()=>{const b=[...document.querySelectorAll('button[aria-label]')].find(x=>/Notifications/i.test(x.getAttribute('aria-label')||'')); if(!b) return false; b.click(); return true;})()`);
await settle(1600);
show("notifications drawer opened", notif);
show("drawer: scrollers + thumbs", await s.ev(`(()=>{
  const cls=${CLS};
  const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return { dialog:false };
  const ref=getComputedStyle(document.documentElement).scrollbarColor;
  const thumbs=[...el.querySelectorAll('[data-radix-scroll-area-viewport]')].map(vp=>{const root=vp.parentElement;const bar=root.querySelector('[class*="touch-none"]');const th=bar?bar.firstElementChild:null;
    return { bar: !!bar, barCls: bar?cls(bar).slice(0,90):null, thumbCls: th?cls(th):null, thumbBg: th?getComputedStyle(th).backgroundColor:null };});
  const sc=[]; for (const e of el.querySelectorAll('*')) { const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
    const canY=(cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight-e.clientHeight>8;
    if(!canY||r.width<24) continue; sc.push(e.tagName+'='+cs.scrollbarColor+'/'+cs.scrollbarWidth); }
  return { dialog:true, ref, thumbs, nativeScrollers: sc.slice(0,5) };
})()`));
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape" });
await settle(900);

/* Tasks board: which rails actually overflow, and what do they paint? */
await s.goto(`${BASE}/tasks`);
await settle();
show("tasks: page-level scrollers", await s.ev(`(()=>{
  const cls=${CLS};
  const ref=getComputedStyle(document.documentElement).scrollbarColor; const out=[];
  for (const e of document.querySelectorAll('*')) { const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
    const canY=(cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight-e.clientHeight>8;
    const canX=(cs.overflowX==='auto'||cs.overflowX==='scroll')&&e.scrollWidth-e.clientWidth>8;
    if((!canY&&!canX)||r.width<24||r.height<20) continue;
    out.push({ tag:e.tagName.toLowerCase(), cls:cls(e).slice(0,70), color:cs.scrollbarColor, width:cs.scrollbarWidth, dir:canY?'y':'x' }); }
  return { ref, n: out.length, out, radixOnPage: document.querySelectorAll('[data-radix-scroll-area-viewport]').length };
})()`));

/* Enter A/B on the mobile conversation-sheet trigger. */
await s.mobile(true);
await settle(1500);
await s.goto(`${BASE}/workspace`);
await settle(1800);
const focused = await s.ev(`(()=>{window.__evLog=[]; for (const t of ['keydown','keyup','click']) document.addEventListener(t, e=>window.__evLog.push(t+':'+(e.key||'')+'/'+e.type));
  const b=[...document.querySelectorAll('button')].find(x=>/conversation/i.test(x.getAttribute('aria-label')||'')); if(!b) return false; b.focus(); return document.activeElement===b;})()`);
show("focus landed on conversation trigger", focused);
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter" });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter" });
await settle(1800);
show("A: Enter with key/code only", await s.ev(`({ log: window.__evLog, dialogs: [...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length })`));
await s.ev(`window.__evLog=[]; true`);
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await settle(1800);
show("B: Enter with text + virtual key codes", await s.ev(`({ log: window.__evLog, dialogs: [...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length })`));
show("B: sheet geometry", await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return null; const box=el.getBoundingClientRect();
  const rows=[...el.querySelectorAll('[class*="rounded-lg"]')].filter(r=>r.getBoundingClientRect().width>80&&r.textContent.trim());
  const wide=[...el.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect(); return (r.width>0&&r.right>box.right+1)? e.tagName+'+'+Math.round(r.right-box.right):null;}).filter(Boolean);
  const first=rows[0];
  return { rows: rows.length, sheetW: Math.round(box.width), right: Math.round(box.right), firstRowRight: first? Math.round(first.getBoundingClientRect().right):null,
           overflowNodes: wide.slice(0,6), head: el.textContent.replace(/\\s+/g,' ').trim().slice(0,140) };})()`));
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape" });
await settle(1400);
show("after Escape", await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/conversation/i.test(x.getAttribute('aria-label')||''));
  return { open:[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length, backOnTrigger: document.activeElement===b,
           active: document.activeElement? document.activeElement.tagName+'/'+((document.activeElement.getAttribute&&document.activeElement.getAttribute('aria-label'))||'').slice(0,30):'?' };})()`));
await s.mobile(false);
await settle(1000);
show("console errors", s.appErrors());
await s.close();
