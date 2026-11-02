// Assertion-free diagnostic round 2: proves the fixed locators and the Enter-key
// semantics against the live DOM before suite Q's probes are rewritten.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/home`);
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));
const show = (label, v) => console.log(`\n=== ${label} ===\n${typeof v === "string" ? v : JSON.stringify(v, null, 1)}`);

const Q_SRC = `window.__q2 = {
  token(col) { const c = String(col || '').trim(); if (!c) return null; let depth = 0;
    for (let i = 0; i < c.length; i++) { const ch = c[i];
      if (ch === '(') depth++; else if (ch === ')') depth--; else if (ch === ' ' && depth === 0) return c.slice(0, i); }
    return c; },
  resolve(col) { const p = document.createElement('div'); p.style.display = 'none'; p.style.color = String(col);
    if (!p.style.color) return null; document.body.appendChild(p); const o = getComputedStyle(p).color; p.remove(); return o; },
  cls(el) { return (el && el.getAttribute && el.getAttribute('class') || '').trim(); },
  // Fixed identity: nearest ancestor that actually carries a tint token.
  identity(container) {
    if (!container) return null;
    for (const svg of container.querySelectorAll('svg[class*="lucide"]')) {
      let tile = svg.parentElement, hops = 0;
      while (tile && hops < 5) {
        const toks = this.cls(tile).split(/\\s+/).filter(x => /^(bg-|text-)/.test(x));
        if (toks.some(x => x.startsWith('bg-'))) {
          const glyph = (this.cls(svg).split(/\\s+/).find(x => x.startsWith('lucide-')) || '?');
          return { glyph, tile: toks.join(' '), hidden: tile.getAttribute('aria-hidden'), tag: tile.tagName.toLowerCase(),
                   dots: [...tile.querySelectorAll('span')].map(x => this.cls(x)).filter(x => x.includes('bg-') || x.includes('ring-')) };
        }
        tile = tile.parentElement; hops++;
      }
    }
    return null;
  },
  radix(root) {
    const out = [];
    for (const vp of (root || document).querySelectorAll('[data-radix-scroll-area-viewport]')) {
      const root2 = vp.parentElement; if (!root2) continue;
      const bar = root2.querySelector('[class*="touch-none"]'); if (!bar) { out.push({ bar: false, rootCls: this.cls(root2).slice(0, 70) }); continue; }
      const thumb = bar.firstElementChild;
      out.push({ bar: true, barCls: this.cls(bar).slice(0, 110), barDir: bar.getAttribute('data-orientation'),
                 thumb: !!thumb, thumbCls: thumb ? this.cls(thumb) : null,
                 thumbBg: thumb ? getComputedStyle(thumb).backgroundColor : null,
                 thumbOpacity: thumb ? getComputedStyle(thumb).opacity : null,
                 thumbDisplay: thumb ? getComputedStyle(thumb).display : null,
                 barVisible: bar.getBoundingClientRect().width > 0 });
    }
    return out;
  }
};`;
await s.send("Page.addScriptToEvaluateOnNewDocument", { source: Q_SRC });
await s.ev(Q_SRC + " true");

/* ---- token + resolve ---- */
show("token/resolve", await s.ev(`(()=>{const ref=getComputedStyle(document.documentElement).scrollbarColor;
  const t=window.__q2.token(ref); return { ref, token: t, resolved: window.__q2.resolve(t), naive: ref.split(' ')[0] };})()`));

/* ---- fixed identity on /agents ---- */
await s.goto(`${BASE}/agents`);
await settle();
show("agents rows via fixed identity()", await s.ev(`(()=>{const out=[];
  for (const b of document.querySelectorAll('button[aria-label]')) { const al=b.getAttribute('aria-label')||''; if(!al.includes(',')) continue;
    const id=window.__q2.identity(b); const li=b.closest('li');
    out.push({ al, id, wordInLi: li? /Active|Idle|Paused|Draft/.test(li.textContent): null,
               wordInButton: /Active|Idle|Paused|Draft/.test(b.textContent) }); }
  return { n: out.length, rows: out };})()`));

/* ---- overview roster + owner tile ---- */
await s.goto(`${BASE}/projects/p1`);
await settle();
show("overview: roster li rows", await s.ev(`(()=>{const out=[];
  for (const li of document.querySelectorAll('li')) { const id=window.__q2.identity(li); if(!id) continue;
    const nm=[...li.querySelectorAll('span')].find(x=>x.getBoundingClientRect().width>0&&window.__q2.cls(x).includes('truncate'));
    out.push({ name: nm? nm.textContent.trim():'(none)', id }); }
  return { n: out.length, rows: out };})()`));
show("overview: owner block identity", await s.ev(`(()=>{const label=[...document.querySelectorAll('p')].find(e=>e.textContent.trim()==='Owner');
  if(!label) return {found:false}; const col=label.parentElement;
  return { found:true, identity: window.__q2.identity(col), text: col.textContent.replace(/\\s+/g,' ').trim().slice(0,80) };})()`));

/* ---- home activity feed ---- */
await s.goto(`${BASE}/home`);
await settle();
show("home: feed rows identity + chip name", await s.ev(`(()=>{const out=[];
  for (const row of document.querySelectorAll('div')) { const tile=row.querySelector(':scope > div[aria-hidden="true"]'); if(!tile) continue;
    const id=window.__q2.identity(tile); if(!id) continue;
    const chip=row.querySelector('span[class*="rounded-full"]'); if(!chip) continue;
    out.push({ name: chip.textContent.replace(/\\s+/g,' ').trim().split('·')[0].trim(), id }); }
  return { n: out.length, rows: out.slice(0,8) };})()`));

/* ---- radix thumbs: workspace, dialog, notifications drawer ---- */
await s.goto(`${BASE}/workspace`);
await settle();
show("workspace radix scroll areas", await s.ev(`({ count: window.__q2.radix(document).length, list: window.__q2.radix(document) })`));

await s.goto(`${BASE}/tasks`);
await settle();
await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>0&&e.textContent.trim().includes('New Task')); if(b) b.click(); return !!b;})()`);
await settle(1500);
show("tasks dialog: scrollers + thumbs", await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return { dialog:false }; const ref=getComputedStyle(document.documentElement).scrollbarColor;
  const sc=[]; for (const e of el.querySelectorAll('*')) { const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
    const canY=(cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight-e.clientHeight>8;
    const canX=(cs.overflowX==='auto'||cs.overflowX==='scroll')&&e.scrollWidth-e.clientWidth>8;
    if((!canY&&!canX)||r.width<24||r.height<20) continue; sc.push(e.tagName+'.'+window.__q2.cls(e).slice(0,50)+'='+cs.scrollbarColor+'/'+cs.scrollbarWidth); }
  return { dialog:true, title:(el.querySelector('h2')||{}).textContent, ref, scrollers: sc, thumbs: window.__q2.radix(el),
           closeBtn: [...el.querySelectorAll('button')].map(b=>b.textContent.trim()||b.getAttribute('aria-label')).slice(0,8) };})()`));
await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].pop(); if(!el) return false;
  const b=[...el.querySelectorAll('button')].find(x=>/cancel|close/i.test(x.textContent||x.getAttribute('aria-label')||'')); if(b) b.click(); return !!b;})()`);
await settle(1000);

/* ---- notifications drawer via the shell ---- */
show("shell: notification trigger", await s.ev(`(()=>{const b=[...document.querySelectorAll('button[aria-label]')].map(x=>x.getAttribute('aria-label')).filter(a=>/notif|inbox|bell/i.test(a)); return b.slice(0,6);})()`));

/* ---- Enter key A/B on the mobile chat-sheet trigger ---- */
await s.mobile(true);
await settle(1500);
await s.goto(`${BASE}/workspace`);
await settle(1800);
show("mobile workspace triggers", await s.ev(`(()=>{const out=[];
  for (const b of document.querySelectorAll('button')) { const al=b.getAttribute('aria-label')||''; const r=b.getBoundingClientRect();
    if (r.width===0) continue; if (/conversation|context/i.test(al)) out.push({ al, text:b.textContent.trim(), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) } }); }
  return { vw: document.documentElement.clientWidth, triggers: out };})()`));
await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/conversation/i.test(x.getAttribute('aria-label')||'')); if(!b) return false; b.focus(); return document.activeElement===b;})()`);
await s.ev(`window.__evLog=[]; for (const t of ['keydown','keyup','click']) document.addEventListener(t, e=>window.__evLog.push(t+':'+(e.key||'')+'/'+e.type)); true`);
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter" });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter" });
await settle(1600);
show("A: Enter without text/VK", await s.ev(`({ log: window.__evLog, dialogs: [...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length })`));
await s.ev(`window.__evLog=[]; true`);
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await settle(1600);
show("B: Enter with text + windowsVirtualKeyCode", await s.ev(`({ log: window.__evLog, dialogs: [...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length })`));
show("B: sheet contents", await s.ev(`(()=>{const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return null; const box=el.getBoundingClientRect();
  const rows=[...el.querySelectorAll('[class*="rounded-lg"]')].filter(r=>r.getBoundingClientRect().width>80&&r.textContent.trim());
  const wide=[...el.querySelectorAll('*')].map(e=>{const r=e.getBoundingClientRect(); return (r.width>0&&r.right>box.right+1)? e.tagName+'+'+Math.round(r.right-box.right):null;}).filter(Boolean);
  return { rows: rows.length, sheetW: Math.round(box.width), right: Math.round(box.right), overflowNodes: wide.slice(0,5),
           head: el.textContent.replace(/\\s+/g,' ').trim().slice(0,90) };})()`));
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape" });
await settle(1200);
show("after Escape", await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/conversation/i.test(x.getAttribute('aria-label')||''));
  return { open: [...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length,
           backOnTrigger: document.activeElement===b, active: document.activeElement ? document.activeElement.tagName+'/'+((document.activeElement.getAttribute&&document.activeElement.getAttribute('aria-label'))||'').slice(0,30) : '?' };})()`));
await s.mobile(false);
await settle(1000);

show("console errors during diag", s.appErrors());
await s.close();
