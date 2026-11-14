// Focused RED/GREEN probe for the S11e/S11f attribution cases only.
import { Session } from "./cdp.mjs";

const BASE = "http://127.0.0.1:8080";
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const sendButton = `[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send') && !b.disabled && b.getBoundingClientRect().width>0)`;
const setInput = async (val) => {
  await s.wait(`(()=>!!document.querySelector('textarea'))()`, 6000);
  await s.ev(`(()=>{document.querySelector('textarea')?.focus();return true;})()`);
  await s.ev(`window.__qa.setInput(document.querySelector('textarea'),${JSON.stringify(val)})`);
  await settle(350);
};
const convs = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);
const clickWhere = async (predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await s.ev(`(()=>{const el=(${predicate}); if(!el||el.getBoundingClientRect().width===0) return null;
      el.scrollIntoView({block:'center', behavior:'instant'}); const r=el.getBoundingClientRect();
      return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"])
        await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      return;
    }
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await settle(150);
  }
};
const P = "QA honesty model attribution probe";
const out = [];
const run = async (label, keyExpr, title) => {
  await s.ev(`(()=>{${keyExpr};return true;})()`);
  await s.goto(`${BASE}/workspace#new`);
  await settle(1600);
  await s.wait(`(()=>{const ta=document.querySelector('textarea');return !!ta&&ta.getBoundingClientRect().width>0;})()`, 10000);
  await setInput(title);
  await clickWhere(sendButton, `send ${label}`);
  await settle(1400);
  const chat = (await convs()).find((c) => c.title === title);
  out.push([label, JSON.stringify(chat?.model), chat ? "found" : "MISSING CHAT"]);
};
await run("no-pref", `localStorage.setItem('arvo:conversations','[]');localStorage.removeItem('arvo:settings:defaultModel')`, P);
await run("with-pref", `localStorage.setItem('arvo:settings:defaultModel',JSON.stringify('QA Settings Preference'))`, `${P} B`);
for (const [a, b, c] of out) console.log(`${a}: model=${b} ${c}`);
await s.close();
