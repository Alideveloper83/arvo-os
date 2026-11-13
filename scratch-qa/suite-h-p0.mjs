// Suite H — MASTER PROGRAMME Batch A (P0 safeguards + state integrity),
// written FIRST (TDD RED). Asserts the desired contract, not current behavior:
// H0 MCP honesty (no fake write success, fixture data labelled),
// H1 cross-tab writes must not clobber a newer document,
// H2 other tabs converge live (storage-event reconciliation),
// H5 the notification document gets the same cross-tab treatment,
// H3 Workspace request lifecycle (cancel + interrupted recovery + retry),
// H4 Home composer hands its prompt to a real conversation.
// Harness recipes proven in suites B–G: CDP coordinate clicks, __qa helpers,
// no backslash escapes inside page-side template literals.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };
const settle = (ms = 1800) => new Promise((r) => setTimeout(r, ms));

const A = await Session.create(`${BASE}/projects`);
await A.injectHelpers();
await A.ev(`localStorage.clear(); true`);
await A.goto(`${BASE}/projects`);
await settle();

const rectOf = (s, predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el) return null;
  el.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
  const r=el.getBoundingClientRect();
  if(r.width===0) return null;
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
const clickIn = async (s, predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(s, predicate).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"]) {
        await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      }
      await settle(400);
      return pt;
    }
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await settle(150);
  }
};
const registryNames = (s) => s.ev(`(()=>{try{const raw=JSON.parse(localStorage.getItem('arvo:project-registry:v2'));return (raw.projects||[]).map(p=>p.name);}catch(e){return [];}})()`);
const createProject = async (s, name) => {
  await clickIn(s, `(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('New project')))()`, "New project button");
  await clickIn(s, `document.querySelector('[role=dialog] #name')`, "name input");
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] #name'),${JSON.stringify(name)})`);
  await settle(200);
  await clickIn(s, `(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Create with Arvo')))()`, "create button");
  await s.wait(`(()=>JSON.stringify(localStorage.getItem('arvo:project-registry:v2')||'').includes(${JSON.stringify(name)}))()`, 8000).catch(() => false);
};

try {
  /* ---------------- H0 — MCP honesty ---------------- */
  const note = await A.ev(`(async()=>{const r=await fetch('/.mcp/invoke-tool/create_note',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:'suite h probe'})});return await r.json();})()`);
  ok("H0a create_note never claims a write it did not perform", note?.isError === true && !/created note/i.test(JSON.stringify(note)), JSON.stringify(note).slice(0, 140));
  const listed = await A.ev(`(async()=>{const r=await fetch('/.mcp/invoke-tool/list_projects',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});return await r.json();})()`);
  ok("H0b list_projects labels its fixture data", /demo|fixture/i.test(String(listed?.content?.[0]?.text ?? "")), String(listed?.content?.[0]?.text ?? "").slice(0, 90));
  const gate = await A.ev(`(async()=>{const r=await fetch('/.mcp/list-tools');return r.status;})()`);
  ok("H0c MCP reachable in dev mode (gate is production-only)", gate === 200, `status=${gate}`);

  /* ---------------- H2 — live cross-tab reconciliation ---------------- */
  const B = await Session.create(`${BASE}/projects`);
  await B.injectHelpers();
  await settle();

  await createProject(A, "CrossTab Alpha");
  ok("H2a tab A's project persisted", (await registryNames(A)).includes("CrossTab Alpha"));
  ok("H2b tab B shows it without reload (storage event)", await B.wait(`(()=>[...document.querySelectorAll('*')].some(e=>e.childElementCount===0&&e.textContent.trim()==='CrossTab Alpha'))()`, 3000).catch(() => false),
    "other tab converged on the new registry");

  /* ---------------- H1 — no silent clobber of newer state ---------------- */
  await createProject(B, "CrossTab Beta");
  const after = await registryNames(A);
  ok("H1a newer tab B write kept tab A's project", after.includes("CrossTab Alpha") && after.includes("CrossTab Beta"), after.join(" | ").slice(0, 200));

  await A.reload();
  const afterReload = await registryNames(A);
  ok("H1b both survive a reload", afterReload.includes("CrossTab Alpha") && afterReload.includes("CrossTab Beta"), afterReload.join(" | ").slice(0, 200));

  await B.close();

  /* ---------------- H5 — notification store cross-tab ---------------- */
  const nBadge = (s) => s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Mark all read/.test(x.textContent));return b?!b.disabled:null;})()`);
  const N1 = await Session.create(`${BASE}/notifications`);
  await N1.injectHelpers();
  const N2 = await Session.create(`${BASE}/notifications`);
  await N2.injectHelpers();
  await settle();

  await clickIn(N1, `(()=>[...document.querySelectorAll('button')].find(b=>/Mark all read/.test(b.textContent)))()`, "Mark all read");
  ok("H5a tab A's mark-all-read landed in storage", await N1.wait(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:notifications')).every(n=>n.read)}catch(e){return false}})()`, 5000).catch(() => false));
  ok("H5b tab B converges live (its mark-all-read goes inert)", await N2.wait(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Mark all read/.test(x.textContent));return !!b&&b.disabled;})()`, 4000).catch(() => false),
    `N1=${await nBadge(N1).catch(() => "?")} N2=${await nBadge(N2).catch(() => "?")}`);

  // Distinct rows from two tabs: both dismissals must survive, in either order.
  await N1.ev(`localStorage.removeItem('arvo:notifications'); true`);
  await N1.reload();
  await N2.reload();
  await settle();
  await clickIn(N1, `(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Sample: deploy alert')))()`, "row n1");
  await settle(600);
  await clickIn(N2, `(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Sample: overdue task')))()`, "row n2");
  const notifState = await A.ev(`(()=>{try{const l=JSON.parse(localStorage.getItem('arvo:notifications'));
    return { n1: !!l.find(n=>n.id==='n1')?.read, n2: !!l.find(n=>n.id==='n2')?.read, count: l.length };}catch(e){return null;}})()`);
  ok("H5c two tabs' dismissals both persist (no whole-document clobber)", notifState?.n1 && notifState?.n2 && notifState.count === 7, JSON.stringify(notifState));

  await N1.close();
  await N2.close();

  /* ---------------- H3 — Workspace request lifecycle ---------------- */
  const W = await Session.create(`${BASE}/workspace`);
  await W.injectHelpers();
  await settle();
  await clickIn(W, `document.querySelector('textarea')`, "composer textarea");
  await W.ev(`window.__qa.setInput(document.querySelector('textarea'),'Explain the Arvo architecture')`);
  await settle(200);
  await W.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await W.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });

  const streaming = await W.wait(`(()=>[...document.querySelectorAll('*')].some(e=>e.childElementCount===0&&/thinking|streaming|generating/i.test(e.textContent)))()`, 6000).catch(() => false);
  ok("H3a reply shows an in-flight state", !!streaming);
  ok("H3b a cancel control exists while in flight", await W.ev(`(()=>!!document.querySelector('[aria-label*="Stop" i],[aria-label*="Cancel" i]'))()`).catch(() => false),
    "expected Stop/Cancel affordance mid-stream");
  await settle(300);
  await W.reload();
  ok("H3c interrupted reply is identified, not silently dropped", await W.wait(`(()=>[...document.querySelectorAll('*')].some(e=>e.childElementCount===0&&/interrupted/i.test(e.textContent)))()`, 5000).catch(() => false),
    "expected an 'Interrupted' marker on the reloaded thread");
  ok("H3d recovery action offered", await W.ev(`(()=>[...document.querySelectorAll('button')].some(b=>/retry|resume|regenerate/i.test(b.textContent)))()`).catch(() => false),
    "expected Retry/Resume on the interrupted reply");

  // Recovery must actually recover: Retry re-runs the request into the same slot.
  const h3Target = await W.ev(`(()=>{try{for(const c of JSON.parse(localStorage.getItem('arvo:conversations')))
    {const m=(c.messages||[]).find(x=>x.role==='assistant'&&x.interrupted===true);if(m)return{convId:c.id,replyId:m.id};}return null;}catch(e){return null;}})()`);
  await clickIn(W, `(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Retry'))()`, "Retry button");
  ok("H3e Retry completes the reply in place", await W.wait(`(()=>{try{const c=JSON.parse(localStorage.getItem('arvo:conversations')).find(x=>x.id===${JSON.stringify(h3Target?.convId ?? "")});
    const m=(c?.messages||[]).find(x=>x.id===${JSON.stringify(h3Target?.replyId ?? "")});
    return !!m&&m.pending!==true&&m.interrupted!==true&&m.content.length>50;}catch(e){return false;}})()`, 25000).catch(() => false),
    JSON.stringify(h3Target));

  // And cancellation must actually cancel: Stop keeps the partial, flagged, no phantom in-flight.
  await clickIn(W, `document.querySelector('textarea')`, "composer textarea 2");
  await W.ev(`window.__qa.setInput(document.querySelector('textarea'),'Explain the Arvo architecture once more')`);
  await settle(200);
  // Baseline the assistant bubbles already on screen; only a *new* bubble with text
  // counts as this request's first token (the retried reply above is already complete).
  const bubbles = `(()=>{const ns=[...document.querySelectorAll('main div.space-y-3')];return{n:ns.length,t:ns.length?(ns[ns.length-1].innerText||''):''};})()`;
  const baseBubbles = await W.ev(bubbles).catch(() => ({ n: 0, t: "" }));
  await W.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await W.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  // H3f is specifically the *partial* case, so the Stop press waits for the first
  // observable character of this reply instead of racing the 200 ms first tick.
  // Stopping before that tick keeps an empty interrupted record and is covered by R1.
  ok("H3e2 this reply put its first character on screen before Stop", await W.wait(`(()=>{const ns=[...document.querySelectorAll('main div.space-y-3')];
    if(ns.length<=${baseBubbles?.n ?? 0}) return false;const t=ns[ns.length-1].innerText||'';
    return t.length>0 && t!==${JSON.stringify(baseBubbles?.t ?? "")};})()`, 8000).catch(() => false),
    `baseline=${JSON.stringify(baseBubbles)}`);
  await clickIn(W, `document.querySelector('[aria-label*="Stop" i]')`, "Stop control", 4000);
  ok("H3f Stop persists the partial as interrupted", await W.wait(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:conversations')).some(c=>(c.messages||[])
    .some(m=>m.role==='assistant'&&m.interrupted===true&&m.pending!==true&&m.content.length>0));}catch(e){return false;}})()`, 6000).catch(() => false));
  ok("H3g stopped thread has no in-flight reply left", await W.wait(`(()=>{try{return !JSON.parse(localStorage.getItem('arvo:conversations')).some(c=>(c.messages||[])
    .some(m=>m.pending===true));}catch(e){return false;}})()`, 3000).catch(() => false));

  await W.close();

  /* ---------------- H4 — Home composer handoff ---------------- */
  const H = await Session.create(`${BASE}/home`);
  await H.injectHelpers();
  await settle();
  const composer = await H.ev(`(()=>!!document.querySelector('[placeholder="What do you want to build, research, or ship today?"]'))()`).catch(() => false);
  ok("H4a Home composer present", composer, `url=${await H.ev("location.href").catch(() => "?")}`);
  await clickIn(H, `document.querySelector('[placeholder="What do you want to build, research, or ship today?"]')`, "home textarea");
  await H.ev(`window.__qa.setInput(document.querySelector('[placeholder="What do you want to build, research, or ship today?"]'),'Handoff probe prompt for suite H')`);
  await settle(200);
  await clickIn(H, `(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Ask Arvo')))()`, "Ask Arvo");
  await settle(2500);
  const url = await H.ev("location.href");
  const conv = await H.ev(`(()=>{try{return JSON.stringify(localStorage.getItem('arvo:conversations')||'');}catch(e){return '';}})()`);
  ok("H4b lands in Workspace", /\/workspace/.test(url), url);
  ok("H4c prompt actually became a stored user message", conv.includes("Handoff probe prompt for suite H"), conv.slice(0, 120));

  const h4conv = await H.ev(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:conversations')).find(c=>(c.messages||[]).some(m=>m.content==='Handoff probe prompt for suite H'))||null;}catch(e){return null;}})()`);
  ok("H4d handoff owns its own chat, titled from the prompt", h4conv?.title === "Handoff probe prompt for suite H" && h4conv?.projectId === undefined, JSON.stringify(h4conv?.title ?? null));
  ok("H4e Workspace thread opens on the handed-off chat", await H.wait(`(()=>location.href.includes(${JSON.stringify("#" + (h4conv?.id ?? "none"))}))()`, 5000).catch(() => false),
    await H.ev("location.href").catch(() => "?"));
  ok("H4f handed-off reply runs to completion in that chat", await H.wait(`(()=>{try{const c=JSON.parse(localStorage.getItem('arvo:conversations')).find(x=>x.id===${JSON.stringify(h4conv?.id ?? "")});const m=(c?.messages||[])[1];return !!m&&m.role==='assistant'&&m.pending!==true&&m.interrupted!==true&&m.content.length>20;}catch(e){return false;}})()`, 25000).catch(() => false));

  const errs = [...A.appErrors()].filter((e) => !/voice|ResizeObserver/i.test(e));
  ok("H9 zero console errors (whole suite)", errs.length === 0, errs.slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 260));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-H: ${pass}/${results.length} pass`);
await A.close();
process.exit(pass === results.length ? 0 : 1);
