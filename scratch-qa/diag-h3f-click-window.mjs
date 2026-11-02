// Diagnostic (assertion-free): measure the reply text that is actually on screen
// at the moment the Stop click lands, then read what got persisted. This decides
// whether H3f fails because Stop arrives inside the 200ms pre-first-token window
// (empty partial -> documented drop) or because the partial exists and is lost.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));

const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
await settle();
await s.ev(`localStorage.clear(); true`);
await s.goto(`${BASE}/workspace`);
await settle();

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el) return null;
  el.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
  const r=el.getBoundingClientRect();
  if(r.width===0) return null;
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),
          label:(el.getAttribute('aria-label')||el.textContent||'').trim().slice(0,40)};})()`);
const clickAt = async (pt) => {
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};
const clickIn = async (predicate, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) { await clickAt(pt); return pt; }
    if (Date.now() > deadline) return null;
    await settle(150);
  }
};
const enter = async () => {
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
};
// Longest assistant-ish text block currently rendered in the thread.
const threadLen = () => s.ev(`(()=>{const els=[...document.querySelectorAll('div,p')].filter(e=>e.childElementCount<=2&&e.textContent.length>3);
  let best=0; for(const e of els){const t=e.textContent.trim(); if(t.length>best&&best<400) best=t.length;}
  const pending=/thinking|streaming|generating|Interrupted/i.test(document.body.innerText);
  return {best, pending};})()`);
const storeTail = () => s.ev(`(()=>{try{const all=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
  const c=all.find(x=>(x.messages||[]).some(m=>m.role==='assistant'));
  const msgs=(all.find(x=>x.id==='c1')||c||{messages:[]}).messages||[];
  return msgs.filter(m=>m.role==='assistant').map(m=>({id:String(m.id).slice(0,6),len:(m.content||'').length,
    pending:!!m.pending,interrupted:!!m.interrupted}));}catch(e){return [{error:String(e)}];}})()`);

// --- reach the exact H3f position: send, reload, retry to completion ---
await clickIn(`document.querySelector('textarea')`);
await s.ev(`window.__qa.setInput(document.querySelector('textarea'),'Explain the Arvo architecture')`);
await settle(200);
await enter();
await settle(600);
await s.reload();
await settle();
await clickIn(`(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Retry'))()`, 8000);
await s.wait(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:conversations')).every(c=>!(c.messages||[]).some(m=>m.pending===true));}catch(e){return false;}})()`, 25000).catch(() => false);
console.log("retry done, assistants:", JSON.stringify(await storeTail()));

// --- the measured Stop attempt ---
// MODE=fast reproduces suite H's clickIn exactly: one rectOf round trip after
// Enter, click immediately, no extra probes in the loop.
// MODE=polled waits for a real first token before clicking (the diag above).
const MODE = process.env.MODE === "fast" ? "fast" : "polled";
await clickIn(`document.querySelector('textarea')`);
await s.ev(`window.__qa.setInput(document.querySelector('textarea'),'Explain the Arvo architecture once more')`);
await settle(200);
const t0 = Date.now();
await enter();
const samples = [];
let clicked = null;
if (MODE === "fast") {
  const pt = await rectOf(`document.querySelector('[aria-label*="Stop" i]')`).catch(() => null);
  clicked = { at: Date.now() - t0, ...(pt || {}) };
  if (pt) await clickAt(pt);
} else {
  for (;;) {
    const pt = await rectOf(`document.querySelector('[aria-label*="Stop" i]')`).catch(() => null);
    const len = await threadLen().catch(() => ({}));
    samples.push(`${Date.now() - t0}ms stop=${!!pt} domTextLen=${len.best} pendingUi=${len.pending}`);
    if (pt) { await clickAt(pt); clicked = { at: Date.now() - t0, ...pt }; break; }
    if (Date.now() - t0 > 5000) break;
    await settle(60);
  }
}
console.log(`MODE=${MODE}`);
const after = await threadLen();
console.log(`\nclicked Stop at ${clicked ? clicked.at + "ms (" + clicked.label + ")" : "NEVER"}`);
console.log(`dom right after click: textLen=${after.best} pendingUi=${after.pending}`);
console.log(`samples:\n  ${samples.join("\n  ")}`);
for (const wait of [200, 1000, 3000]) {
  await settle(wait);
  console.log(`+${wait}ms assistants:`, JSON.stringify(await storeTail()));
}
const h3f = await s.ev(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:conversations')).some(c=>(c.messages||[])
  .some(m=>m.role==='assistant'&&m.interrupted===true&&m.pending!==true&&m.content.length>0));}catch(e){return false;}})()`);
console.log(`\nH3f predicate: ${h3f}`);
console.log(`user messages now: ` + (await s.ev(`(()=>{try{let n=0;for(const c of JSON.parse(localStorage.getItem('arvo:conversations')||'[]'))for(const m of (c.messages||[]))if(m.role==='user')n++;return n;}catch(e){return -1;}})()`)));

await s.close();
