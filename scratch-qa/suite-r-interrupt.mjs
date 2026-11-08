// Suite R — interrupted-response lifecycle (follow-up correction to H3f).
//
// Contract under test: pressing Stop always keeps the assistant reply. Whatever
// characters had reached the user are persisted, and a reply stopped before its
// first character is persisted as an empty reply with an explicit interrupted
// state — never dropped, never invented. Retry has to work from both states.
//
// Determinism: the mock stream writes its first character 200ms after the send,
// so "Stop before the first token" cannot be raced with CDP round-trips. The
// click is made by a page-side MutationObserver that fires on the very commit
// that mounts the Stop control, and it records how many characters the reply
// bubble actually held at that instant — R1a asserts that recorded count is 0,
// so this case can never silently degrade into a post-token stop.
//
// Every case owns a unique prompt, so reading a reply out of the shared registry
// is never ambiguous; they all hit mockAIReply()'s default branch, which gives
// one reference text that a partial must be a prefix of and a retry must equal.
//
// Screenshots land in scratch-qa/shots/r-*.png.
import { mkdirSync, writeFileSync } from "node:fs";
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };
const settle = (ms = 1800) => new Promise((r) => setTimeout(r, ms));
const lit = (v) => JSON.stringify(String(v));
mkdirSync(new URL("./shots", import.meta.url), { recursive: true });

const P_DONE = "Explain the Arvo architecture";
const P_EARLY = "Walk me through the Arvo request lifecycle";
const P_PARTIAL = "Walk me through the Arvo storage layer";
const P_REPEAT = "Walk me through the Arvo queue model";
const P_SWITCH = "Walk me through the Arvo registry";
// None of the five contains prd/roadmap/research/design/ui, so all five produce
// the identical default reply — that text is captured once and reused as `full`.

// The streaming reply bubble: ChatMessage's assistant block and the parsed
// response inside it are the only `space-y-3` divs in the Workspace, so the last
// one in document order is the newest assistant message's text.
const BUBBLES = "main div.space-y-3";

const W = await Session.create(`${BASE}/workspace`);
await W.injectHelpers();
await W.ev(`localStorage.clear(); true`);
await W.goto(`${BASE}/workspace`);
await settle();

const shot = async (name) => {
  const { data } = await W.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(new URL(`./shots/${name}.png`, import.meta.url), Buffer.from(data, "base64"));
  return name;
};

const rectOf = (predicate) => W.ev(`(()=>{const el=(${predicate});
  if(!el) return null;
  el.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
  const r=el.getBoundingClientRect();
  if(r.width===0) return null;
  return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
const clickAt = async (predicate, what, waitMs = 8000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) {
      for (const type of ["mousePressed", "mouseReleased"]) {
        await W.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      }
      await settle(400);
      return pt;
    }
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await settle(150);
  }
};
// A control that never appears is the product failing the contract, not a reason
// to abandon the rest of the suite: every later case still reports its own verdict.
const tryClick = async (predicate, what, waitMs = 8000) => {
  try { return !!(await clickAt(predicate, what, waitMs)); } catch { return false; }
};
const btnExact = (label) => `(()=>[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&b.textContent.trim()===${lit(label)}))()`;
const btnText = (label) => `(()=>[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&b.textContent.includes(${lit(label)})))()`;
const hasRetry = () => W.ev(`(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Retry'&&b.getBoundingClientRect().width>0))()`).catch(() => false);
const streamingVisible = () => `(()=>!!document.querySelector('button[aria-label="Stop generating"]'))()`;

const convs = () => W.ev(`(()=>{try{return JSON.parse(localStorage.getItem('arvo:conversations')||'[]');}catch(e){return [];}})()`);
const chatByPrompt = async (text) => (await convs()).find((c) => (c.messages || []).some((m) => m.role === "user" && m.content === text)) ?? null;
/** The assistant reply stored right after `text`, with a readable flag trail. */
const replyOf = async (text) => {
  const c = await chatByPrompt(text);
  if (!c) return null;
  const idx = c.messages.findIndex((m) => m.role === "user" && m.content === text);
  return {
    convId: c.id,
    count: c.messages.length,
    user: c.messages[idx] ?? null,
    msg: c.messages[idx + 1] ?? null,
    roles: c.messages.map((m) => m.role),
    msgs: c.messages.map((m) => `${m.role}${m.pending ? "*" : ""}${m.interrupted ? "!" : ""}`),
  };
};

/** Page-side poll on one chat's reply; never throws, so a miss is an assertion, not an abort. */
const waitReply = (text, cond, ms) => W.wait(`(()=>{try{const c=(JSON.parse(localStorage.getItem('arvo:conversations')||'[]')).find(x=>(x.messages||[]).some(m=>m.role==='user'&&m.content===${lit(text)}));
  if(!c) return false;const i=c.messages.findIndex(m=>m.role==='user'&&m.content===${lit(text)});const m=c.messages[i+1];
  return !!m&&(${cond});}catch(e){return false;}})()`, ms).catch(() => false);
const waitStopped = (text) => waitReply(text, "m.pending!==true", 15000);
const waitCompleted = (text) => waitReply(text, "m.pending!==true&&m.interrupted!==true&&m.content.length>0", 60000);
const waitInterrupted = (text) => waitReply(text, "m.pending!==true&&m.interrupted===true", 15000);

/** Characters rendered in the live reply bubble — the only visible token signal (stream text is memory-only). */
const bubbleChars = () => W.ev(`(()=>{const ns=[...document.querySelectorAll(${lit(BUBBLES)})];
  return ns.length ? (ns[ns.length-1].innerText||'').length : -1;})()`).catch(() => -1);
const threadText = () => W.ev(`(()=>{const m=document.querySelector('main');return (m?m.innerText:document.body.innerText)||'';})()`).catch(() => "");

const newChat = async () => { await tryClick(btnText("New chat"), "New chat button"); await settle(300); };
const send = async (text) => {
  await tryClick(`document.querySelector('textarea')`, "composer textarea");
  await W.ev(`window.__qa.setInput(document.querySelector('textarea'),${lit(text)})`);
  await settle(200);
  await W.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await W.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
};

/** Click Stop the instant it mounts, recording how much had reached the screen. */
const armStopOnMount = (times) => W.ev(`(()=>{
  window.__qa.stop = { clicks: 0, ms: -1, chars: -1 };
  const t0 = performance.now();
  const mo = new MutationObserver(() => {
    const b = [...document.querySelectorAll('button[aria-label="Stop generating"]')].pop();
    if (!b) return;
    mo.disconnect();
    const ns = [...document.querySelectorAll(${lit(BUBBLES)})];
    window.__qa.stop.ms = Math.round(performance.now() - t0);
    window.__qa.stop.chars = ns.length ? (ns[ns.length-1].innerText||'').length : -1;
    for (let i = 0; i < ${times}; i++) { b.click(); window.__qa.stop.clicks++; }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  return true;})()`);
const stopLog = () => W.ev(`window.__qa.stop || null`).catch(() => null);

try {
  /* ============ R8 normal completion is unchanged (and yields the reference text) ============ */
  const t8 = Date.now();
  await newChat();
  await send(P_DONE);
  ok("R8a a plain request shows an in-flight reply", await W.wait(streamingVisible(), 15000).catch(() => false));
  ok("R8b the normal reply completes", await waitCompleted(P_DONE), `after ${Date.now() - t8}ms`);
  const r8 = await replyOf(P_DONE);
  const full = r8?.msg?.content ?? "";
  ok("R8c a completed reply is a success, not an interruption", r8?.msg?.pending !== true && r8?.msg?.interrupted !== true && full.length > 50, `len=${full.length} flags=${JSON.stringify(r8?.msgs ?? [])}`);
  ok("R8d completion leaves exactly one assistant reply", r8?.count === 2 && r8?.msgs?.join(",") === "user,assistant", JSON.stringify(r8?.msgs ?? []));

  /* ================== R1 Stop before the first token ================== */
  await newChat();
  await armStopOnMount(1);
  await send(P_EARLY);
  await settle(900);
  const log1 = await stopLog();
  ok("R1a the Stop landed with no token on screen yet", !!log1 && log1.chars === 0 && log1.clicks === 1, JSON.stringify(log1));
  ok("R1b a pre-token Stop keeps the assistant reply", await waitInterrupted(P_EARLY), JSON.stringify((await replyOf(P_EARLY))?.msgs ?? []));
  const r1 = await replyOf(P_EARLY);
  ok("R1c nothing is invented for it: the kept reply is empty", r1?.msg?.content === "", `len=${r1?.msg?.content?.length ?? -1} flags=${JSON.stringify(r1?.msgs ?? [])}`);
  ok("R1d it stays paired with its own user prompt", r1?.count === 2 && r1?.user?.content === P_EARLY && r1?.roles?.[0] === "user" && r1?.roles?.[1] === "assistant", JSON.stringify(r1?.msgs ?? []));
  const r1chat = await chatByPrompt(P_EARLY);
  ok("R1e it is stored in the chat that asked", !!r1chat && r1chat.messages.some((m) => m.id === r1?.msg?.id), `conv=${String(r1chat?.id).slice(0, 8)}`);
  await shot("r1-empty-interrupted");

  /* ============ R2 the UI is honest about an empty interruption ============ */
  const t1 = await threadText();
  ok("R2a the thread marks the reply as interrupted", /interrupted/i.test(t1), t1.slice(-150).replace(/\s+/g, " "));
  ok("R2b an empty reply is not claimed as a kept partial", !/partial reply kept/i.test(t1), t1.slice(-150).replace(/\s+/g, " "));
  ok("R2c a Retry action is offered on it", await hasRetry());

  /* ================ R3 the interruption survives a reload ================ */
  const r3id = r1?.msg?.id;
  await W.reload();
  await settle();
  const r3 = await replyOf(P_EARLY);
  ok("R3a the empty interrupted reply is still stored after reload", !!r3?.msg && r3.msg.id === r3id && r3.msg.interrupted === true && r3.msg.pending !== true, `id=${String(r3id).slice(0, 8)} flags=${JSON.stringify(r3?.msgs ?? [])}`);
  ok("R3b the reloaded thread still marks it interrupted", await W.wait(`(()=>[...document.querySelectorAll('*')].some(e=>e.childElementCount===0&&/interrupted/i.test(e.textContent)))()`, 10000).catch(() => false));
  ok("R3c and still offers Retry", await hasRetry());

  /* =============== R4 Retry from an empty interrupted reply =============== */
  ok("R4a Retry re-answers an empty interrupted reply", await tryClick(btnExact("Retry"), "Retry button") && await waitCompleted(P_EARLY), `id=${String(r3id).slice(0, 8)}`);
  const r4 = await replyOf(P_EARLY);
  ok("R4b the retry fills the same slot with the real text", r4?.msg?.id === r3id && r4?.msg?.content === full && r4?.msg?.interrupted !== true && r4?.msg?.pending !== true, `len=${r4?.msg?.content?.length ?? -1} expected=${full.length}`);
  ok("R4c the retry adds no duplicate message", r4?.count === 2, JSON.stringify(r4?.msgs ?? []));

  /* ============== R5 Stop after one or more tokens keeps the partial ============== */
  await newChat();
  await send(P_PARTIAL);
  ok("R5a the stream is observably producing text", await W.wait(`(()=>{const ns=[...document.querySelectorAll(${lit(BUBBLES)})];return ns.length&&(ns[ns.length-1].innerText||'').length>0;})()`, 20000).catch(() => false), `chars=${await bubbleChars()}`);
  await tryClick(`document.querySelector('button[aria-label="Stop generating"]')`, "Stop control", 6000);
  await waitStopped(P_PARTIAL);
  const r5 = await replyOf(P_PARTIAL);
  ok("R5b the partial is flagged interrupted and no longer in flight", r5?.msg?.interrupted === true && r5?.msg?.pending !== true, JSON.stringify(r5?.msgs ?? []));
  ok("R5c it keeps exactly the text that streamed, nothing more", !!r5?.msg?.content && r5.msg.content.length > 0 && r5.msg.content.length < full.length && full.startsWith(r5.msg.content), `kept=${r5?.msg?.content?.length ?? -1}/${full.length}`);
  ok("R5d the thread marks a partial honestly", /interrupted/i.test(await threadText()));
  await shot("r5-partial-interrupted");

  /* ======== R7 a late stream callback cannot overwrite the interruption ======== */
  const snap7 = JSON.stringify(await replyOf(P_PARTIAL));
  const drift = [];
  for (let i = 0; i < 25; i++) {
    await settle(400);
    const now = JSON.stringify(await replyOf(P_PARTIAL));
    if (now !== snap7) drift.push(`t=${(i + 1) * 400}ms ${now.slice(0, 140)}`);
  }
  ok("R7 no late stream callback rewrites the interrupted reply", drift.length === 0, drift[0] ?? `stable for 10s (${(await replyOf(P_PARTIAL))?.msg?.content?.length ?? 0} chars kept)`);

  /* ============== R6 Retry from a partial interrupted reply ============== */
  const r6id = r5?.msg?.id;
  ok("R6a Retry re-answers a partial interrupted reply", await tryClick(btnExact("Retry"), "Retry button 2") && await waitCompleted(P_PARTIAL), `id=${String(r6id).slice(0, 8)}`);
  const r6 = await replyOf(P_PARTIAL);
  ok("R6b the retry reuses the interrupted slot", r6?.msg?.id === r6id && r6?.msg?.content === full && r6?.msg?.interrupted !== true, `len=${r6?.msg?.content?.length ?? -1}`);
  ok("R6c and leaves the chat at two messages", r6?.count === 2, JSON.stringify(r6?.msgs ?? []));

  /* ================= R9 repeated Stop presses stay idempotent ================= */
  await newChat();
  await armStopOnMount(3);
  await send(P_REPEAT);
  await settle(900);
  const log9 = await stopLog();
  await waitStopped(P_REPEAT);
  const r9chat = await chatByPrompt(P_REPEAT);
  const r9 = await replyOf(P_REPEAT);
  ok("R9a Stop was really pressed again while it was live", !!log9 && log9.clicks >= 3, JSON.stringify(log9));
  ok("R9b repeated Stop creates no duplicate reply", r9?.count === 2 && (r9chat?.messages ?? []).filter((m) => m.role === "assistant").length === 1 && new Set((r9chat?.messages ?? []).map((m) => m.id)).size === 2, JSON.stringify(r9?.msgs ?? []));
  ok("R9c one interrupted record is what remains", !!r9?.msg && r9.msg.pending !== true && r9.msg.interrupted === true, `len=${r9?.msg?.content?.length ?? -1}`);

  /* ============ R10 switching chats mid-stream corrupts nothing ============ */
  // A fresh chat is the virtual draft: it exists as a selection, not a record, so
  // the corruption this case guards against is now checked as "the switch writes no
  // second conversation anywhere, and chat A's stream still lands in chat A".
  await newChat();
  await send(P_SWITCH);
  const registryBefore = await convs();
  const before = new Set(registryBefore.map((c) => c.id));
  const beforeCounts = new Map(registryBefore.map((c) => [c.id, (c.messages ?? []).length]));
  ok("R10a chat A's reply is observably streaming", await W.wait(streamingVisible(), 15000).catch(() => false), `A=${String((await chatByPrompt(P_SWITCH))?.id).slice(0, 8)}`);
  await newChat();
  const createdOnSwitch = (await convs()).filter((c) => !before.has(c.id));
  ok("R10b switching to a fresh chat persists no record and leaves chat A intact",
    createdOnSwitch.length === 0 && ((await chatByPrompt(P_SWITCH))?.messages.length ?? 0) === 2,
    `created=${JSON.stringify(createdOnSwitch.map((c) => c.title.slice(0, 20)))}`);
  ok("R10c chat A still runs to completion", await waitCompleted(P_SWITCH));
  const a10 = await chatByPrompt(P_SWITCH);
  const aReply = a10?.messages?.[1];
  ok("R10d chat A completes cleanly, not interrupted", aReply?.content === full && aReply?.interrupted !== true && aReply?.pending !== true && a10?.messages?.length === 2, `len=${aReply?.content?.length ?? -1} flags=${JSON.stringify((a10?.messages ?? []).map((m) => m.role + (m.interrupted ? "!" : "")))}`);
  const after10 = await convs();
  const touched = after10
    .filter((c) => c.id !== a10?.id)
    .filter((c) => !before.has(c.id) || (c.messages ?? []).length !== beforeCounts.get(c.id));
  ok("R10e no other conversation gained a message from that stream",
    touched.length === 0, JSON.stringify(touched.map((c) => `${c.title.slice(0, 18)}=${(c.messages ?? []).length}`)));
  await tryClick(`(()=>[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&(b.textContent||'').includes(${lit(P_SWITCH.slice(0, 20))})))()`, "chat A row");
  ok("R10f returning to chat A renders the persisted reply", await W.wait(`(()=>{const m=document.querySelector('main')||document.body;return m.innerText.includes(${lit(full.split("\n")[0])});})()`, 10000).catch(() => false));
  ok("R10g no chat is left with a phantom in-flight reply", await W.ev(`(()=>{try{return !JSON.parse(localStorage.getItem('arvo:conversations')||'[]').some(c=>(c.messages||[]).some(m=>m.pending===true));}catch(e){return false;}})()`));

  const errs = [...W.appErrors()].filter((e) => !/voice|ResizeObserver/i.test(e));
  ok("R11 zero console errors (whole suite)", errs.length === 0, errs.slice(0, 1).join("").replace(/\s+/g, " ") + W.noiseNote());
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-R: ${pass}/${results.length} pass`);
await W.close();
process.exit(pass === results.length ? 0 : 1);
