// Diagnostic round 4: (a) why the task detail drawer never opens for Q4l, and
// (b) what it actually takes to mount a Radix hover scrollbar so its thumb can
// be measured.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/tasks`);
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));
const show = (label, v) => console.log(`\n=== ${label} ===\n${typeof v === "string" ? v : JSON.stringify(v, null, 1)}`);

await settle();

/* ---------------- A: the tasks card ---------------- */
show("candidates carrying the seed title", await s.ev(`(()=>{
  const out = [];
  for (const e of document.querySelectorAll('*')) {
    const t = (e.textContent || '').trim();
    if (!t.includes('Draft public API spec')) continue;
    const r = e.getBoundingClientRect();
    out.push({ tag: e.tagName.toLowerCase(), cls: String(e.getAttribute('class') || '').slice(0, 70),
      w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y),
      ownText: [...e.children].some((c) => (c.textContent || '').includes('Draft public API spec')),
      role: e.getAttribute('role') || '', clickable: !!e.onclick });
  }
  return out.slice(-8);
})()`));

const inpage = await s.ev(`(()=>{
  const el = [...document.querySelectorAll('*')].filter(e => (e.textContent||'').includes('Draft public API spec')
    && ![...e.children].some(c => (c.textContent||'').includes('Draft public API spec'))).pop();
  if (!el) return null;
  const path = []; let n = el;
  for (let i = 0; i < 5 && n; i++) { path.push(n.tagName.toLowerCase() + '.' + String(n.getAttribute('class')||'').slice(0,44)); n = n.parentElement; }
  el.click();
  return { path };
})()`);
await settle(1500);
show("A1: in-page click on the innermost title node", { probe: inpage,
  dialogs: await s.ev(`[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).map(d=>({t:(d.querySelector('h2')||{}).textContent||'',w:Math.round(d.getBoundingClientRect().width)}))`) });
await key("Escape");
async function key(k) {
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k });
}
await settle(900);

/* ---------------- B: mounting a Radix hover rail ---------------- */
const PROBE = `(()=>{
  const vp = window.__vp; if (!vp) return null;
  const root = vp.parentElement;
  const bar = root.querySelector('[class*="touch-none"]');
  const thumb = bar ? bar.firstElementChild : null;
  const canvas = (col) => { const c=document.createElement('canvas'); c.width=1;c.height=1;
    const g=c.getContext('2d',{willReadFrequently:true}); g.clearRect(0,0,1,1); g.fillStyle=String(col); g.fillRect(0,0,1,1);
    const p=g.getImageData(0,0,1,1).data; return 'rgba('+p[0]+','+p[1]+','+p[2]+','+(p[3]/255)+')'; };
  const bg = thumb ? getComputedStyle(thumb).backgroundColor : null;
  return { bar: !!bar, state: bar ? (bar.getAttribute('data-state')||'') : '', roleScrollbar: root.querySelectorAll('[role="scrollbar"]').length,
    thumb: !!thumb, thumbCls: thumb ? String(thumb.getAttribute('class')||'') : null, bg, painted: thumb ? canvas(bg) : null,
    rootCls: String(root.getAttribute('class')||'').slice(0,70) };
})()`;
await s.goto(`${BASE}/workspace`);
await settle();
const boxes = await s.ev(`(()=>{
  const out = []; let i = 0;
  for (const vp of document.querySelectorAll('[data-radix-scroll-area-viewport]')) {
    const r = vp.getBoundingClientRect();
    out.push({ i, room: vp.scrollHeight - vp.clientHeight, w: Math.round(r.width), h: Math.round(r.height),
      x: Math.round(r.x + Math.min(r.width - 10, 150)), y: Math.round(r.y + Math.min(r.height / 2, 150)),
      cls: String((vp.parentElement||{}).className||'').slice(0,50) });
    i++;
  }
  return out;
})()`);
show("B0: radix viewports on /workspace", boxes);
for (const b of boxes) {
  await s.ev(`(()=>{const vps=[...document.querySelectorAll('[data-radix-scroll-area-viewport]')]; window.__vp=vps[${b.i}]; window.__vp.scrollTop=Math.min(48, window.__vp.scrollHeight); return window.__vp.scrollHeight-window.__vp.clientHeight;})()`);
  show(`B1 scroll only, vp#${b.i} (room=${b.room})`, await s.ev(PROBE));
  await s.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b.x, y: b.y });
  await settle(250);
  show(`B2 after trusted mouseMoved at ${b.x},${b.y}`, await s.ev(PROBE));
  await s.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: b.x, y: b.y, deltaX: 0, deltaY: 60 });
  await settle(250);
  show(`B3 after wheel too`, await s.ev(PROBE));
  await s.ev(`(()=>{window.__vp.scrollTop=0; return true;})()`);
}
show("console errors", s.appErrors());
await s.close();
