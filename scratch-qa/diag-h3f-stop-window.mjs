// Diagnostic (assertion-free): why does suite H's H3f fail?
// It presses Stop as soon as the control mounts; the mock stream only writes its
// first character 200ms after send (useConversations.ts startStream timer).
// This probe measures the Enter -> Stop latency and reads the persisted message
// flags for three cases: click now, click at 150ms, click at 500ms.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));
const show = (label, v) =>
  console.log(`\n=== ${label} ===\n${typeof v === "string" ? v : JSON.stringify(v, null, 1)}`);

const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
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

const lastAssistant = () => s.ev(`(()=>{try{
  const all=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
  const out=[];
  for(const c of all) for(const m of (c.messages||[])) if(m.role==='assistant')
    out.push({conv:c.id.slice(0,8), id:m.id.slice(0,8), len:(m.content||'').length,
              pending:!!m.pending, interrupted:!!m.interrupted});
  return { total: out.length, tail: out.slice(-3) };
}catch(e){ return { error:String(e) }; }})()`);

const userMessages = () => s.ev(`(()=>{try{
  const all=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
  let n=0; for(const c of all) for(const m of (c.messages||[])) if(m.role==='user') n++;
  return n; }catch(e){ return -1; }})()`);

const prompt = (i) => `Explain the Arvo architecture once more ${i}`;

// How quickly does the Stop control actually exist after Enter?
const stopProbe = `document.querySelector('[aria-label*="Stop" i]')`;

for (const delay of [0, 150, 500]) {
  const before = await userMessages();
  await clickInTextarea();
  await s.ev(`window.__qa.setInput(document.querySelector('textarea'),${JSON.stringify(prompt(delay))})`);
  await settle(200);
  const t0 = Date.now();
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  if (delay > 0) await settle(delay);
  const pt = await rectOf(stopProbe).catch(() => null);
  const tClick = Date.now() - t0;
  if (pt) await clickAt(pt);
  await settle(700);
  const state = await lastAssistant();
  show(`delay=${delay}ms  stop-control-found=${!!pt}  Enter->click=${tClick}ms`, {
    userMessagesBefore: before, userMessagesAfter: await userMessages(), ...state,
  });
}

// Is the empty-partial drop the documented branch? Watch the reply appear at all.
await clickInTextarea();
await s.ev(`window.__qa.setInput(document.querySelector('textarea'),${JSON.stringify(prompt("tick"))})`);
await settle(200);
const marks = [];
const t0 = Date.now();
await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
for (let i = 0; i < 14; i++) {
  const snap = await s.ev(`(()=>{const t=document.querySelector('textarea');
    const stop=!!document.querySelector('[aria-label*="Stop" i]');
    const body=document.body.innerText;
    return { stop, thinking:/thinking|streaming|generating/i.test(body),
             interruptedUi:/interrupted/i.test(body) };})()`);
  marks.push(`${Date.now() - t0}ms stop=${snap.stop} thinking=${snap.thinking} interruptedUi=${snap.interruptedUi}`);
  await settle(100);
}
show("first-token window: control vs text appearance after Enter", marks.join("\n"));

async function clickInTextarea() {
  const pt = await rectOf(`document.querySelector('textarea')`);
  if (pt) await clickAt(pt);
  await settle(250);
}

await s.close();
