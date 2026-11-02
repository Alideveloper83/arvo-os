// Assertion-free diagnostic: dumps what the live DOM actually looks like for the
// probes suite Q reads, so each failing probe can be repaired against fact.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/home`);
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));
const show = (label, v) => console.log(`\n=== ${label} ===\n${typeof v === "string" ? v : JSON.stringify(v, null, 1)}`);

/* ---------- stylesheet walk (Q4f) ---------- */
await s.goto(`${BASE}/home`);
await settle();
show("css: -webkit-scrollbar rules (recursive walk)", await s.ev(`(()=>{
  const hits=[]; const groups=[];
  const walk=(rules,ctx)=>{ for (const r of rules) {
    if (r.selectorText && r.selectorText.includes('-webkit-scrollbar')) hits.push(ctx+' :: '+r.selectorText+' {'+r.style.cssText+'}');
    if (r.cssRules) { if(r.conditionText||r.type===4||r.type===12) groups.push(ctx+' @'+(r.conditionText||r.name||r.type)); walk(r.cssRules, ctx+'>'+ (r.conditionText||r.name||('type'+r.type))); }
  }};
  let broken=0;
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules, sheet.href? sheet.href.split('/').pop() : 'inline'); } catch(e) { broken++; } }
  return { sheets: document.styleSheets.length, inaccessible: broken, groups: groups.slice(0,12), count: hits.length, hits: hits.slice(0,14) };
})()`));

/* ---------- scrollbar-color tokenizing (Q4c/Q4d/Q4h, Q4r) ---------- */
show("scrollbar-color first token, paren-aware", await s.ev(`(()=>{
  const cs=getComputedStyle(document.documentElement);
  const raw=cs.scrollbarColor;
  const naive=raw.split(' ')[0];
  const cut=raw.indexOf('('); const sp=raw.indexOf(' ', cut);
  const good = cut<0 ? raw : raw.slice(0, sp<0 ? raw.length : sp);
  const probe=(c)=>{const p=document.createElement('div');p.style.display='none';p.style.color=String(c);
    if(!p.style.color) return 'REJECTED(=>null)';document.body.appendChild(p);const o=getComputedStyle(p).color;p.remove();return o;};
  return { raw, scheme: cs.colorScheme, width: cs.scrollbarWidth,
           naiveFragment: naive, naiveResolved: probe(naive), goodToken: good, goodResolved: probe(good) };
})()`));

/* ---------- scroller census on /home (Q4e0/Q4e) ---------- */
show("home scrollers", await s.ev(`(()=>{
  const ref=getComputedStyle(document.documentElement).scrollbarColor;
  const out=[];
  for (const el of document.querySelectorAll('*')) {
    const cs=getComputedStyle(el); const r=el.getBoundingClientRect();
    const canY=(cs.overflowY==='auto'||cs.overflowY==='scroll')&&el.scrollHeight-el.clientHeight>8;
    const canX=(cs.overflowX==='auto'||cs.overflowX==='scroll')&&el.scrollWidth-el.clientWidth>8;
    if((!canY&&!canX)||r.width<24||r.height<20) continue;
    out.push({tag:el.tagName.toLowerCase(), cls:(el.className||'').toString().slice(0,60), color:cs.scrollbarColor, width:cs.scrollbarWidth, dir:canY?'y':'x'});
  }
  // Radix scroll areas regardless of overflow
  const radix=[...document.querySelectorAll('[data-radix-scroll-area-viewport]')].map(vp=>{
    const root=vp.parentElement; const bar=root?root.querySelector('[class*="touch-none"]'):null;
    const thumb=bar?bar.firstElementChild:null;
    return { rootCls:(root&&root.className||'').toString().slice(0,50), bar: !!bar, barCls:(bar&&bar.className||'').toString().slice(0,90),
             thumb: !!thumb, thumbCls:(thumb&&thumb.className||'').toString(), thumbBg: thumb?getComputedStyle(thumb).backgroundColor:null };
  });
  return { ref, scrollerCount: out.length, scrollers: out, radixCount: radix.length, radix };
})()`));

/* ---------- agents directory DOM (Q7b/Q7i/Q7j/Q7k) ---------- */
await s.goto(`${BASE}/agents`);
await settle();
show("agents: registry census", await s.ev(`(()=>{const R=JSON.parse(localStorage.getItem('arvo:project-registry')||'null');
  const inProjects=[]; for(const p of (R&&R.projects)||[]) for(const a of p.agents||[]) inProjects.push({id:a.id,name:a.name,role:a.role,icon:a.icon,status:a.status});
  const univ=((R&&R.universalAgents)||[]).map(a=>({id:a.id,name:a.name,role:a.role,icon:a.icon,status:a.status}));
  return { projectAgents: inProjects, universal: univ, total: inProjects.length+univ.length };
})()`));
show("agents: every button[aria-label] with a comma", await s.ev(`(()=>{
  const out=[];
  for (const b of document.querySelectorAll('button[aria-label]')) {
    const al=b.getAttribute('aria-label')||''; if(!al.includes(',')) continue;
    const svgs=[...b.querySelectorAll('svg')].map(svg=>({cls:(svg.getAttribute('class')||''), tile: (svg.closest('[aria-hidden="true"]')||{}).className ? (svg.closest('[aria-hidden="true"]').className||'').toString().slice(0,120) : null }));
    out.push({ al, identity: (window.__q&&window.__q.identity(b))||null, svgCount: svgs.length, svgs: svgs.slice(0,3),
               idBlock: (()=>{const t=b.querySelector('[aria-hidden="true"]'); return t? t.outerHTML.slice(0,420):'NO aria-hidden node';})() });
  }
  return { n: out.length, rows: out.slice(0,3) };
})()`));
show("agents: status marks per row (dot vs word)", await s.ev(`(()=>{
  const out=[];
  for (const b of document.querySelectorAll('button[aria-label]')) {
    const al=b.getAttribute('aria-label')||''; if(!al.includes(',')) continue;
    const li=b.closest('li')||b.parentElement;
    const chip=li?[...li.querySelectorAll('span')].find(x=>/Active|Idle|Paused|Draft/.test(x.textContent)&&x.getBoundingClientRect().width>0):null;
    const tile=b.querySelector('[aria-hidden="true"]');
    const dot=tile?[...tile.querySelectorAll('span')].map(x=>(x.className||'').toString()).join(' // '):'no tile';
    out.push({ name: al.split(',')[0].trim(), role:(al.split(',')[1]||'').split(':')[0].trim(), status:(al.split(': ')[1]||'').trim(),
               wordText: chip? chip.textContent.trim():null, dotClass: dot.slice(0,160) });
  }
  return { n: out.length, sample: out.slice(0,10) };
})()`));

/* ---------- project overview roster + mission owner (Q7c/Q7d) ---------- */
await s.goto(`${BASE}/projects/p1`);
await settle();
show("overview: li rows with identity", await s.ev(`(()=>{
  const out=[];
  for (const li of document.querySelectorAll('li')) {
    const id=window.__q.identity(li); if(!id) continue;
    const nm=[...li.querySelectorAll('span')].find(x=>x.getBoundingClientRect().width>0&&(x.className||'').toString().includes('truncate'));
    out.push({ name: nm? nm.textContent.trim():'(no truncate span)', id, liCls:(li.className||'').toString().slice(0,40) });
  }
  return { n: out.length, rows: out.slice(0,12) };
})()`));
show("overview: Owner block", await s.ev(`(()=>{const label=[...document.querySelectorAll('p')].find(e=>e.textContent.trim()==='Owner');
  if(!label) return { found:false, ps: [...document.querySelectorAll('p')].map(x=>x.textContent.trim()).filter(Boolean).slice(0,30) };
  const owner=label.parentElement;
  return { found:true, identity: window.__q.identity(owner), ownerHtml: owner.outerHTML.slice(0,700) };
})()`));

/* ---------- home activity feed rows (Q7e) ---------- */
await s.goto(`${BASE}/home`);
await settle();
show("home: agent activity row shape", await s.ev(`(()=>{
  // Find any node whose text mentions an agent name from the registry.
  const R=JSON.parse(localStorage.getItem('arvo:project-registry')||'null');
  const names=[]; for(const p of (R&&R.projects)||[]) for(const a of (p.agents||[])) names.push(a.name);
  for(const a of (R&&R.universalAgents)||[]) names.push(a.name);
  const hits=[];
  for (const el of document.querySelectorAll('*')) {
    if (el.childElementCount>0) continue;
    const t=el.textContent.trim();
    if (names.includes(t)) hits.push({ text:t, tag:el.tagName.toLowerCase(), cls:(el.className||'').toString().slice(0,60),
      outer:(el.closest('div,li')||{}).outerHTML ? el.closest('div,li').outerHTML.slice(0,500) : null });
  }
  return { names, hits: hits.slice(0,3) };
})()`));

/* ---------- mobile chat-sheet trigger + Enter (Q8d/Q8f) ---------- */
await s.mobile(true);
await settle(1600);
await s.goto(`${BASE}/workspace`);
await settle(1800);
show("mobile workspace: sheet triggers", await s.ev(`(()=>{
  const out=[];
  for (const b of document.querySelectorAll('button')) {
    const al=(b.getAttribute('aria-label')||''); const r=b.getBoundingClientRect();
    if (r.width===0) continue;
    if (/conversation|context/i.test(al)) out.push({ al, text:b.textContent.trim(), tag:b.tagName, rect: window.__q.rect(b),
      hasHandler: Object.keys(b).some(k=>k.startsWith('__reactProps')) });
  }
  return { vw: document.documentElement.clientWidth, triggers: out };
})()`));
const trig = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/conversation/i.test(x.getAttribute('aria-label')||'')); if(!b) return false; b.focus(); return document.activeElement===b;})()`);
show("mobile: focus landed on conversation trigger", trig);
const dispatchReport = [];
s.on((e) => e.method === "Runtime.consoleAPICalled", (e) => dispatchReport.push((e.params.args||[]).map(a=>a.value??a.description).join(' ')));
await s.ev(`window.__evLog=[]; for (const t of ['keydown','keyup','keypress','click']) document.addEventListener(t, e=>window.__evLog.push(t+':'+e.key+'/'+e.type)); true`);
// Current key() implementation as suite Q has it today.
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter" });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter" });
await settle(1500);
show("Enter (bare key/keyUp, no windowsVirtualKeyCode)", await s.ev(`({ log: window.__evLog, dialogs: [...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length })`));
// Fixed variant: Enter needs a text payload or Chrome never synthesises a click.
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
await settle(1500);
show("Enter (with windowsVirtualKeyCode + text)", await s.ev(`({ log: window.__evLog, dialogs: [...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).length })`));

/* ---------- Radix drawer thumb on the notifications rail (Q4r/Q4l) ---------- */
await s.mobile(false);
await settle(1200);
await s.goto(`${BASE}/tasks`);
await settle();
const opened = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>0&&e.textContent.trim().includes('New Task')); if(!b) return false; b.click(); return true;})()`);
await settle(1500);
show("tasks dialog: scrollers + radix thumbs", await s.ev(`((open)=>{
  const el=[...document.querySelectorAll('[role=dialog]')].filter(d=>d.getBoundingClientRect().width>0).pop();
  if(!el) return { opened: open, dialog: false };
  const ref=getComputedStyle(document.documentElement).scrollbarColor;
  const sc=[]; for (const e of el.querySelectorAll('*')) { const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
     const canY=(cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight-e.clientHeight>8;
     const canX=(cs.overflowX==='auto'||cs.overflowX==='scroll')&&e.scrollWidth-e.clientWidth>8;
     if((!canY&&!canX)||r.width<24||r.height<20) continue; sc.push(e.tagName+'.'+(e.className||'').toString().slice(0,40)+'='+cs.scrollbarColor+'/'+cs.scrollbarWidth); }
  const radix=[...el.querySelectorAll('[data-radix-scroll-area-viewport]')].map(vp=>{const root=vp.parentElement;const bar=root?root.querySelector('[class*="touch-none"]'):null;const th=bar?bar.firstElementChild:null;
     return { barCls:(bar&&bar.className||'').toString().slice(0,80), thumbCls:(th&&th.className||'').toString().slice(0,140), thumbBg: th?getComputedStyle(th).backgroundColor:null, thumbDisplay: th? getComputedStyle(th).display+'/'+getComputedStyle(th).opacity : null };});
  return { dialog: true, title:(el.querySelector('h2')||{}).textContent, ref, scrollerCount: sc.length, scrollers: sc.slice(0,6), radixCount: radix.length, radix };
})(${JSON.stringify(opened)})`));
await s.ev(`(()=>{const b=[...document.querySelectorAll('[role=dialog] button')].find(x=>/cancel|close/i.test(x.textContent)); if(b) b.click(); return !!b;})()`);
await settle(900);

/* ---------- hygiene ---------- */
show("console errors during diag", s.appErrors());
await s.close();
