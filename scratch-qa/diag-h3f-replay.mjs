// Diagnostic (assertion-free): replay suite H's H3 sequence step by step and
// print the persisted assistant messages after each action, to find the exact
// step where the "Stop keeps the partial" invariant stops holding.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));
const show = (label, v) =>
  console.log(`\n=== ${label} ===\n${typeof v === "string" ? v : JSON.stringify(v, null, 1)}`);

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
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
const clickAt = async (pt) => {
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};
const clickIn = async (predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) { await clickAt(pt); await settle(400); return pt; }
    if (Date.now() > deadline) { console.log(`  !! not found: ${what}`); return null; }
    await settle(150);
  }
};
const enter = async () => {
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
};
const snapshot = (tag) => s.ev(`(()=>{try{
  const all=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
  return { tag:${JSON.stringify(tag)}, url:location.href.replace('http://localhost:8080',''),
    convs: all.map(c=>({ id:String(c.id).slice(0,10), msgs:(c.messages||[]).map(m=>({
      role:m.role[0], id:String(m.id).slice(0,6), len:(m.content||'').length,
      pending:!!m.pending, interrupted:!!m.interrupted })) })) };
}catch(e){ return { tag:${JSON.stringify(tag)}, error:String(e) }; }})()`);

const print = async (tag) => {
  const snap = await snapshot(tag);
  console.log(`\n--- ${tag} ---`);
  console.log(`url=${snap.url}`);
  for (const c of snap.convs || []) {
    const interesting = c.msgs.filter((m) => m.pending || m.interrupted || m.role === "a");
    console.log(`  conv ${c.id}: ${c.msgs.length} msgs | ${interesting.map((m) => `${m.role}:${m.id} len=${m.len}${m.pending ? " PENDING" : ""}${m.interrupted ? " INTERRUPTED" : ""}`).join(", ")}`);
  }
};

// Step 1: send in whatever chat is open, then reload mid-stream (H3a-c).
await clickIn(`document.querySelector('textarea')`, "textarea");
await s.ev(`window.__qa.setInput(document.querySelector('textarea'),'Explain the Arvo architecture')`);
await settle(200);
await enter();
await settle(600);
await print("after Enter (streaming)");
await s.reload();
await settle();
await print("after reload");

// Step 2: click Retry and let it finish (H3e).
await clickIn(`(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Retry'))()`, "Retry");
await s.wait(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:conversations')).every(c=>!(c.messages||[]).some(m=>m.pending===true));}catch(e){return false;}})()`, 25000).catch(() => false);
await print("after Retry completed");

// Step 3: the H3f sequence — new prompt, then Stop as fast as clickIn can.
const t0 = Date.now();
await clickIn(`document.querySelector('textarea')`, "composer textarea 2");
await s.ev(`window.__qa.setInput(document.querySelector('textarea'),'Explain the Arvo architecture once more')`);
await settle(200);
await enter();
await clickIn(`document.querySelector('[aria-label*="Stop" i]')`, "Stop control", 4000);
console.log(`\n  Enter->Stop landed at ${Date.now() - t0}ms from clickIn(textarea)`);
await print("after Stop (H3f position)");
const h3f = await s.ev(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:conversations')).some(c=>(c.messages||[])
  .some(m=>m.role==='assistant'&&m.interrupted===true&&m.pending!==true&&m.content.length>0));}catch(e){return false;}})()`);
console.log(`\nH3f predicate would now report: ${h3f}`);

await s.close();
