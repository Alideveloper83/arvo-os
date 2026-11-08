// Quick GREEN probe for the S11 honesty cases (a-f) without the whole suite-S run.
import { Session } from "./cdp.mjs";

const BASE = "http://127.0.0.1:8080";
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const sendButton = `[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send') && !b.disabled && b.getBoundingClientRect().width>0)`;
const results = [];
const ok = (id, cond, detail = "") => results.push([id, !!cond, String(detail).slice(0, 200)]);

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

await s.ev(`localStorage.removeItem('arvo:settings:defaultModel'); sessionStorage.clear(); true`);
await s.goto(`${BASE}/workspace`);
await settle(2400);

const headerControls = await s.ev(
  `(()=>{const h=document.querySelector('[data-slot="workspace-header"]');if(!h)return null;` +
    `return [...h.querySelectorAll('button')].map(b=>((b.textContent||'').trim()+' '+(b.getAttribute('aria-label')||'')).trim());})()`
);
ok("S11a no model or AI-mode control in the header",
  !!headerControls && headerControls.every((t) => !/claude|sonnet|gpt|gemini|llama|build mode|ai mode|deploy|brainstorm|switch model/i.test(t)),
  JSON.stringify(headerControls));
const headerText = await s.ev(
  `(()=>{const h=document.querySelector('[data-slot="workspace-header"]');return h?h.innerText.replace(/\\s+/g,' ').trim():null;})()`
);
ok("S11b header states the local demo truth", !!headerText && /demo/i.test(headerText) && /canned/i.test(headerText), JSON.stringify(headerText));
const names = await s.ev(
  `(()=>{const r=document.querySelector('[data-slot="workspace-root"]');` +
    `return r?r.innerText.replace(/\\s+/g,' ').match(/[^ ]*(claude|sonnet|gemini|llama|gpt-4)[^ ]*/gi):'NO ROOT';})()`
);
ok("S11c no invented model name visible in the workspace", names === null, JSON.stringify(names));
const metaDescs = await s.ev(`[...document.querySelectorAll('meta[name="description"],meta[property="og:description"]')].map(m=>m.content||'')`);
ok("S11d route metadata claims no AI team and names the local demo",
  Array.isArray(metaDescs) && metaDescs.length > 0 && !metaDescs.some((d) => /ai team/i.test(d)) && metaDescs.some((d) => /canned|local|demo/i.test(d)),
  JSON.stringify(metaDescs).slice(0, 160));

const P = "QA honesty model attribution probe";
const run = async (label, keyExpr, title) => {
  await s.ev(`(()=>{${keyExpr};return true;})()`);
  await s.goto(`${BASE}/workspace#new`);
  await settle(1600);
  await s.wait(`(()=>{const ta=document.querySelector('textarea');return !!ta&&ta.getBoundingClientRect().width>0;})()`, 10000);
  await setInput(title);
  await clickWhere(sendButton, `send ${label}`);
  await settle(1400);
  const chat = (await convs()).find((c) => c.title === title);
  return chat;
};
const noPref = await run("no-pref", `localStorage.setItem('arvo:conversations','[]');localStorage.removeItem('arvo:settings:defaultModel')`, P);
ok("S11e no Settings preference stores no invented model",
  !!noPref && (noPref.model === undefined || noPref.model === null || noPref.model === ""), `model=${JSON.stringify(noPref?.model)}`);
const withPref = await run("with-pref", `localStorage.setItem('arvo:settings:defaultModel',JSON.stringify('QA Settings Preference'))`, `${P} B`);
ok("S11f a new chat records the Settings preference", withPref?.model === "QA Settings Preference", `model=${JSON.stringify(withPref?.model)}`);
ok("S11g no app console error", s.appErrors().length === 0, s.appErrors().join(" / ").slice(0, 200));

for (const [id, good, detail] of results) console.log(`${good ? "PASS " : "FAIL "} ${id}${detail ? ` — ${detail}` : ""}`);
const pass = results.filter(([, g]) => g).length;
console.log(`\nS11-FOCUS: ${pass}/${results.length} pass`);
await s.close();
process.exit(pass === results.length ? 0 : 1);
