// Diagnostic: locate the component behind "Maximum update depth exceeded" in the
// Workspace chat-selection seam. Captures the JS stack at the moment React logs
// the rate-limit error, then replays the K3 chat-switch flow.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/projects/p1/workspace`);

await s.send("Page.addScriptToEvaluateOnNewDocument", {
  source: `(() => {
    window.__stk = [];
    const o = console.error;
    console.error = (...a) => {
      try { if (String(a[0]).includes('Maximum update depth')) window.__stk.push(new Error().stack); } catch {}
      return o.apply(console, a);
    };
  })()`,
});

const settle = (ms = 500) => new Promise((r) => setTimeout(r, ms));
const FB = `[...document.querySelectorAll('button')].filter(b=>/^(like|dislike)$/i.test(((b.getAttribute('aria-label')||'')+' '+(b.title||'')).trim()) && b.getBoundingClientRect().width>0)`;
const convs = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);

const dbg = () => s.ev(`(()=>{const d=window.__dbg;return d?{mount:d.mount,cleanup:d.cleanup,mirror:d.mirror,sets:d.sets.slice(0,20)}:null})()`);

await s.goto(`${BASE}/projects/p1/workspace`);
await settle(1200);
console.log("after load stacks=", await s.ev("window.__stk.length"), JSON.stringify(await dbg()));

// replay: create a fresh chat, then jump back to an older one by fragment
const before = await convs();
await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/New chat/i.test(x.textContent)&&x.getBoundingClientRect().width>0);b&&b.click();return !!b;})()`);
await settle(600);
console.log("after New chat stacks=", await s.ev("window.__stk.length"), "hash=", await s.ev("location.hash"));
console.log("  dbg=", JSON.stringify(await dbg()));

await s.ev(`(()=>{const t=document.querySelector('textarea');if(!t)return false;
  const p=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
  p.call(t,'QA diag switch'); t.dispatchEvent(new Event('input',{bubbles:true}));
  t.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true})); return true;})()`);
await settle(1500);
console.log("after send stacks=", await s.ev("window.__stk.length"), "hash=", await s.ev("location.hash"));

const older = before.find((c) => c.projectId === "p1" && !c.archived);
if (older?.id) {
  await s.ev(`location.hash = ${JSON.stringify(`#${older.id}`)}`);
  await settle(1500);
  console.log("after hash jump stacks=", await s.ev("window.__stk.length"), "hash=", await s.ev("location.hash"));
  console.log("fb pressed=", await s.ev(`(()=>{const b=${FB};return b.map(x=>x.getAttribute('aria-pressed')).join('/')})()`).catch((e) => String(e)));
}

const n = await s.ev("window.__stk.length");
if (n > 0) {
  const first = await s.ev("window.__stk[0]");
  console.log("=== STACK (first) ===\n" + String(first).split("\n").slice(0, 28).join("\n"));
  if (n > 1) {
    const last = await s.ev("window.__stk[window.__stk.length-1]");
    console.log("=== STACK (last) ===\n" + String(last).split("\n").slice(0, 28).join("\n"));
  }
}
console.log("=== CONSOLE ERRORS ===", String(s.consoleErrors[0] ?? "none").split("\n").slice(0, 22).join("\n"));
await s.close();
