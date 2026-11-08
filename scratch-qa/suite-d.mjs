// Suite D — spec §5 (Workspace persistence: global + project scoping/isolation)
// and §6 (search & command palette against persisted state, keyboard-driven).
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };

const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();

const rectOf = (predicate) => s.ev(`(()=>{const el=(${predicate});
  if(!el || el.getBoundingClientRect().width===0) return null;
  el.scrollIntoView({block:'center', behavior:'instant'});
  const r=el.getBoundingClientRect();
  return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);

const at = async (predicate, what, waitMs = 6000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const pt = await rectOf(predicate).catch(() => null);
    if (pt) return pt;
    if (Date.now() > deadline) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};

const clickWhere = async (predicate, what, waitMs = 6000) => {
  const pt = await at(predicate, what, waitMs);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};

const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;

const menuItem = (exact) =>
  `[...document.querySelectorAll('[role=menuitem],[role=menuitemcheckbox]')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim().toUpperCase()===${JSON.stringify(exact.toUpperCase())})`;

// Chat rows live in the workspace left pane (inside <main>); titles are unique per test.
const leafW = (text) => `(function(){
  const snap = document.evaluate('//*[contains(text(), ' + ${JSON.stringify(JSON.stringify(text))} + ')]', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu]')) return el;
  }
  return null;})()`;

const menuReady = () => s.ev(`(()=>{const els=[...document.querySelectorAll('[role=menuitem]')]
  .filter(e=>e.getBoundingClientRect().width>0);
  return els.length>=3 && /Rename/.test(els.map(e=>e.textContent).join(' '));})()`);

const openCtxOn = async (text) => {
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
  const pt = await at(leafW(text), `leaf "${text}"`);
  // Dispatch-and-verify loop: an early synthetic right-click can land before
  // client takeover wires React listeners (dev-mode hydration lag) — retry.
  for (let attempt = 0; attempt < 5; attempt++) {
    await s.ev(`(function(){const el=document.elementFromPoint(${pt.x},${pt.y});
      if(!el) return false;
      el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:2,buttons:2,clientX:${pt.x},clientY:${pt.y},pointerType:'mouse'}));
      el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:${pt.x},clientY:${pt.y}}));
      return true;})()`);
    await new Promise((r) => setTimeout(r, 1500));
    if (await menuReady().catch(() => false)) return;
  }
  throw new Error(`context menu never opened on "${text}"`);
};

const clickMenu = async (exact) => {
  await clickWhere(menuItem(exact), `menu "${exact}"`);
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
};

const key = async (k, code, vk, modifiers = 0, text) => {
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
  if (text) await s.send("Input.dispatchKeyEvent", { type: "char", key: k, code, windowsVirtualKeyCode: vk, modifiers, text });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers });
};

const toastText = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
// Dev-mode hydration: the SSR shell renders seed snapshots and client takeover
// (store sync + event wiring) lands ~1-2s later. Settle before DOM interactions.
const settle = (ms = 2000) => new Promise((r) => setTimeout(r, ms));
const cleanErrs = () => s.appErrors();
const convs = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);
const byId = async (id) => (await convs()).find((c) => c.id === id);
const ids = async () => new Set((await convs()).map((c) => c.id));

/** Chat deletion asks for confirmation; drive that dialog and wait for the write. */
const confirmChatDelete = async (id) => {
  const gone = `(()=>!(JSON.parse(localStorage.getItem('arvo:conversations')||'[]').some(c=>c.id===${JSON.stringify(id)})))()`;
  await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 5000);
  await settle(600); // entrance animation moves the button between the rect read and the click
  for (let i = 0; i < 3; i++) {
    const open = await s.ev(`(()=>!!document.querySelector('[role=alertdialog]'))()`);
    if (open) {
      await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/^Delete$/.test(b.textContent.trim()))`, "confirm delete chat");
    }
    if (await s.wait(gone, 3000).catch(() => false)) return true;
  }
  return false;
};

const createProject = async (name) => {
  await s.goto(`${BASE}/projects`);
  await settle();
  await clickWhere(btn("New project"), "New project button");
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('#name');})()`, 6000);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] #name'),${JSON.stringify(name)})`);
  await clickWhere(btn("Create with Arvo"), "Create button");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 6000);
};

const projId = async (name) => (JSON.parse(await s.ev(`localStorage.getItem('arvo:project-registry')||'null'`) ?? 'null')?.projects ?? []).find((p) => p.name === name)?.id;

const sendInComposer = async (text) => {
  await settle();
  await clickWhere(`document.querySelector('textarea')`, "composer textarea");
  await s.ev(`window.__qa.setInput(document.querySelector('textarea'),${JSON.stringify(text)})`);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send') && !b.disabled)`, "Send button");
};

const awaitReply = async (chatId, waitMs = 20000) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const c = await byId(chatId);
    const msgs = c?.messages ?? [];
    const last = msgs[msgs.length - 1];
    if (last && last.role === "assistant" && last.pending !== true && last.content.length > 5) return last.content;
    if (Date.now() > deadline) return null;
    await new Promise((r) => setTimeout(r, 300));
  }
};

try {
  // Deterministic start: reseed registry + conversations from app seeds.
  await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
  await s.goto(`${BASE}/workspace`);
  await settle();
  s.consoleErrors.length = 0;

  // ── D1: New chat selects a draft and writes nothing ───────────────
  // Contract change (Workspace V1, Conversation lifecycle): the pre-V1 build
  // persisted a "New chat" row on the click and toasted about it. The chat now
  // reaches the registry only once a send lands, so D1 asserts the absence of a
  // record and D2 asserts the create that replaces it.
  const before1 = await ids();
  await clickWhere(btn("New chat", true), "New chat button");
  ok("D1a the click persists no conversation", await s.wait(`(()=>JSON.parse(localStorage.getItem('arvo:conversations')||'[]').length===${before1.size})()`, 3000).catch(() => false),
    `want ${before1.size} got ${(await convs()).length} hash=${await s.ev("location.hash")}`);
  ok("D1b the draft is addressed by the reserved fragment", (await s.ev("location.hash")) === "#new", await s.ev("location.hash"));
  ok("D1c nothing is announced as created", !/created/i.test((await toastText()) ?? ""), (await toastText()) ?? "");

  // ── D2: the first send creates the chat → user msg persisted → reply completes
  await sendInComposer("QA probe message");
  ok("D2a the first send persists exactly one chat", await s.wait(`(()=>JSON.parse(localStorage.getItem('arvo:conversations')||'[]').length===${before1.size + 1})()`, 8000).catch(() => false),
    `want ${before1.size + 1} got ${(await convs()).length}`);
  const created = (await convs()).filter((c) => !before1.has(c.id));
  ok("D2b the new chat belongs to this scope", created.length === 1 && created[0].projectId == null, created[0]?.id ?? "none");
  const chat1 = created[0]?.id;
  ok("D2c its title is derived from the message", created[0]?.title === "QA probe message", created[0]?.title ?? "none");
  ok("D2d row visible in sidebar (Today)", await s.wait(`(${leafW("QA probe message")}) !== null`, 5000).catch(() => false));
  ok("D2e user message persisted", await s.wait(`(()=>(JSON.parse(localStorage.getItem('arvo:conversations')||'[]').find(c=>c.id===${JSON.stringify(chat1)}).messages||[])
    .some(m=>m.role==='user'&&m.content==='QA probe message'))()`, 6000).catch(() => false));
  const reply = await awaitReply(chat1);
  ok("D2f mock reply completed + persisted", !!reply && /Got it|approach/i.test(reply), (reply ?? "").slice(0, 40));

  // ── D3: reload keeps the whole exchange ──────────────────────────
  await s.reload();
  const c3 = await byId(chat1);
  ok("D3 both messages survive reload", (c3?.messages ?? []).length === 2 &&
    c3.messages[0].content === "QA probe message" && c3.messages[1].pending !== true && c3.messages[1].content.length > 5);
  ok("D3b console clean across stream + reload", cleanErrs().length === 0, cleanErrs()[0]?.slice(0, 200) ?? "");

  // ── D4: rename via row context menu → real dialog ────────────────
  await openCtxOn("QA probe message"); // unique row preview text, not the generic title
  const items4 = await s.ev(`[...document.querySelectorAll('[role=menuitem]')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.textContent.trim())`);
  // "Continue" is gone: a row already open is not a destination, and the draft
  // owns the new-chat path. The list is asserted both ways.
  ok("D4a chat menu surface", ["Rename", "Duplicate", "Pin", "Copy link", "Archive", "Delete"].every((l) => items4.includes(l)) && !items4.includes("Continue"), items4.join("|"));
  await clickMenu("Rename");
  await s.wait(`(()=>!!document.querySelector('[role=dialog] input'))()`, 5000);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input'),'QA Durable Chat')`);
  await clickWhere(btn("Save"), "Save (rename chat)");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 5000);
  ok("D4b renamed in storage", (await byId(chat1))?.title === "QA Durable Chat");
  ok("D4c sidebar shows new title", await s.wait(`(${leafW("QA Durable Chat")}) !== null`, 5000).catch(() => false));

  // ── D5: pin ──────────────────────────────────────────────────────
  await openCtxOn("QA Durable Chat");
  await clickMenu("Pin");
  ok("D5 pinned in storage", (await byId(chat1))?.pinned === true);
  ok("D5b Pinned section renders it", await s.ev(`(()=>{
    const pin=[...document.querySelectorAll('span')].find(x=>x.textContent.trim()==='Pinned'&&x.getBoundingClientRect().width>0);
    return !!pin && (pin.parentElement?.parentElement?.innerText ?? '').includes('QA Durable Chat');})()`));

  // ── D6: duplicate carries messages ───────────────────────────────
  const before6 = await ids();
  await openCtxOn("QA Durable Chat");
  await clickMenu("Duplicate");
  const dup = (await convs()).find((c) => !before6.has(c.id));
  ok("D6a copy created with same messages", !!dup && dup.title === "QA Durable Chat (copy)" && dup.messages.length === 2, dup?.title ?? "none");

  // ── D7: archive → Archived section → unarchive ──────────────────
  await openCtxOn("QA Durable Chat (copy)");
  await clickMenu("Archive");
  ok("D7a archived flag", (await byId(dup.id))?.archived === true);
  ok("D7b Archived section header appears", await s.wait(`(()=>[...document.querySelectorAll('span')].some(x=>x.getBoundingClientRect().width>0&&/^Archived · \\d+$/.test(x.textContent.trim())))()`, 5000).catch(() => false));
  await openCtxOn("QA Durable Chat (copy)");
  await clickMenu("Unarchive");
  ok("D7c unarchived", (await byId(dup.id))?.archived === false);

  // ── D8: delete removes for good (after the confirmation) ─────────
  await openCtxOn("QA Durable Chat (copy)");
  await clickMenu("Delete");
  const gone8 = await confirmChatDelete(dup.id);
  ok("D8a deleted from storage", gone8 && !(await ids()).has(dup.id));
  await s.reload();
  ok("D8b stays deleted after reload", !(await ids()).has(dup.id));
  await settle();

  // ── D8s: sidebar search filter ───────────────────────────────────
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search conversations"]'),'zzz-no-such')`);
  // Feature 003 gives the rail three distinct empty states, so the no-results line
  // reads "No chats match “…”" (pinned by suite S, case S6c) rather than the old
  // "No matching chats". The intent is unchanged: a filter with no hits says so.
  ok("D8s empty-result message", await s.wait(`(()=>document.body.innerText.includes('No chats match'))()`, 4000).catch(() => false));
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search conversations"]'),'QA Durable')`);
  ok("D8s2 filters to the chat", await s.wait(`(()=>document.body.innerText.includes('QA Durable Chat'))()`, 4000).catch(() => false));
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search conversations"]'),'')`);

  // ── D9: project scoping fixtures ─────────────────────────────────
  await createProject("QA Scope A");
  const aId = await projId("QA Scope A");
  await createProject("QA Scope B");
  const bId = await projId("QA Scope B");
  ok("D9 scope projects exist", !!aId && !!bId);

  // Draft send inside project A's workspace must create the chat with projectId A.
  await s.goto(`${BASE}/projects/${aId}/workspace`);
  await s.wait(`(()=>!!document.querySelector('textarea'))()`, 8000);
  await sendInComposer("Scoped message A");
  const scopedChat = (await convs()).find((c) => c.projectId === aId);
  ok("D10a project chat carries projectId", !!scopedChat, scopedChat?.id ?? "none");
  ok("D10b A's sidebar shows its chat", await s.wait(`(()=>document.body.innerText.includes('Scoped message A'))()`, 8000).catch(() => false));

  await s.goto(`${BASE}/projects/${bId}/workspace`);
  await settle();
  const bodyB = await s.ev(`document.body.innerText`);
  ok("D11 scope isolation (B doesn't see A's chat)",
    !bodyB.includes("Scoped message A") && bodyB.includes("No conversations in this project yet"));

  // ── D12: global workspace lists both scopes with project label ───
  await s.goto(`${BASE}/workspace`);
  const d12 = await s.wait(`(()=>{const t=document.body.innerText;return t.includes('QA Durable Chat')&&t.includes('QA Scope A');})()`, 9000).catch(() => false);
  ok("D12 global shows project chat + project label", d12, (await s.ev(`document.body.innerText`)).includes("QA Durable Chat") ? "label missing" : "title missing");

  // ── D13: project rename propagates to chat row label live ────────
  await s.goto(`${BASE}/projects`);
  await settle();
  await openCtxOn("QA Scope A");
  await clickMenu("Rename");
  await s.wait(`(()=>!!document.querySelector('[role=dialog] input'))()`, 5000);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input'),'QA Scope A2')`);
  await clickWhere(btn("Save"), "Save rename");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 5000);
  await s.goto(`${BASE}/workspace`);
  ok("D13 row label follows renamed project", await s.wait(`(()=>document.body.innerText.includes('QA Scope A2'))()`, 6000).catch(() => false));

  // ── D14: delete project → chats orphan into global, route dead ───
  const projConvsBefore = (await convs()).filter((c) => c.projectId === aId).length;
  await s.goto(`${BASE}/projects`);
  await settle();
  await openCtxOn("QA Scope A2");
  await clickMenu("Delete");
  await s.wait(`(()=>!!document.querySelector('[role=alertdialog]'))()`, 5000);
  // Re-click until the confirm actually lands (dialog entrance animation can shift coords).
  for (let i = 0; i < 4; i++) {
    await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/Delete project/.test(b.textContent))`, "confirm delete A");
    const gone = await s.wait(`(()=>!(JSON.parse(localStorage.getItem('arvo:project-registry')||'{}').projects||[]).some(p=>p.id===${JSON.stringify(aId)}))()`, 2500).catch(() => false);
    if (gone) break;
    await new Promise((r) => setTimeout(r, 700));
  }
  await s.goto(`${BASE}/workspace`);
  const orphans = (await convs()).filter((c) => c.projectId === aId);
  ok("D14a chats deliberately kept (no cascade)", orphans.length === projConvsBefore && projConvsBefore >= 1, `${orphans.length}/${projConvsBefore}`);
  ok("D14b orphan still listed globally", await s.wait(`(()=>document.body.innerText.includes('Scoped message A'))()`, 6000).catch(() => false));
  await s.goto(`${BASE}/projects/${aId}/workspace`);
  ok("D14c deleted project workspace is inert", await s.wait(`(()=>document.body.innerText.includes('Project not found'))()`, 6000).catch(() => false));

  // ── D15: GlobalSearch finds chats by title and deep-links ────────
  await s.goto(`${BASE}/workspace`);
  await settle();
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search or jump to..."]'),'QA Durable')`);
  await s.wait(`(()=>[...document.querySelectorAll('button')].some(b=>b.getBoundingClientRect().width>0&&b.textContent.includes('QA Durable Chat')&&b.textContent.includes('Chat')))()`, 5000);
  ok("D15a search finds persisted chat", true);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&b.textContent.includes('QA Durable Chat')&&b.textContent.includes('Chat'))`, "search result");
  ok("D15b deep-link selects chat", await s.wait(`(()=>location.hash.slice(1)===${JSON.stringify(chat1)})()`, 6000).catch(() => false),
    await s.ev("location.href"));

  // Renamed chat is found under new title, not old.
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input, input[placeholder="Search or jump to..."]'),'QA Durable Chat')`);
  await s.wait(`(()=>[...document.querySelectorAll('[role=dialog] button')].some(b=>b.textContent.includes('QA Durable Chat')&&b.getBoundingClientRect().width>0))()`, 4000).catch(() => {});
  ok("D15c search reflects rename", await s.ev(`(()=>[...document.querySelectorAll('[role=dialog]')].some(d=>d.innerText.includes('QA Durable Chat')))`));
  // Close the search popover (its Radix portal is also role=dialog) before palette tests.
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search or jump to..."]'),''); document.activeElement?.blur(); true`);
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 4000).catch(() => {});

  // ── D16: palette opens on Ctrl+K, keyboard nav, real new-chat ────
  await key("k", "KeyK", 75, 2);
  await s.wait(`(()=>{const d=document.querySelector('[role=dialog]'); return !!d && !!d.querySelector('input[placeholder^="Search anything"]');})()`, 5000);
  ok("D16a Ctrl+K opens palette", true);
  await s.ev(`window.__qa.setInput(document.querySelector('[role=dialog] input[placeholder^="Search anything"]'),'New chat')`);
  await s.wait(`(()=>[...document.querySelectorAll('[role=dialog] button[data-idx]')].length>0)()`, 5000);
  const actionIdx = await s.ev(`(()=>{
    const header=[...document.querySelectorAll('[role=dialog] div')].find(d=>d.childElementCount===0&&d.textContent.trim()==='Quick Actions');
    const group=header?header.parentElement:null;
    const r=group&&[...group.querySelectorAll('button[data-idx]')].find(b=>b.textContent.trim()==='New chat');
    return r?Number(r.getAttribute('data-idx')):-1;})()`);
  ok("D16b Quick Action row present", actionIdx >= 0, `idx=${actionIdx}`);
  // Honesty invariant: a palette row may not show a key chip for a binding the
  // build never registers (⌘N only exists inside Workspace, ⌘, nowhere).
  const chips = await s.ev(`(()=>{const rows=[...document.querySelectorAll('[role=dialog] button[data-idx]')];
    return {rows:rows.length, chips:rows.filter(r=>r.querySelector('kbd')).length};})()`);
  ok("D16b2 rows advertise no unregistered shortcut", chips.rows > 0 && chips.chips === 0, JSON.stringify(chips));
  for (let i = 0; i <= actionIdx; i++) await key("ArrowDown", "ArrowDown", 40);
  ok("D16c ArrowDown moves highlight", await s.ev(`(()=>{
    const r=document.querySelector('[role=dialog] button[data-idx="${actionIdx}"]');
    return !!r && getComputedStyle(r).backgroundColor!=='rgba(0, 0, 0, 0)';})()`));
  await key("ArrowUp", "ArrowUp", 38);
  ok("D16d ArrowUp moves back", await s.ev(`(()=>{
    const r=document.querySelector('[role=dialog] button[data-idx="${Math.max(0, actionIdx - 1)}"]');
    return !!r && getComputedStyle(r).backgroundColor!=='rgba(0, 0, 0, 0)';})()`));
  await key("ArrowDown", "ArrowDown", 40);
  const before16 = await ids();
  await key("Enter", "Enter", 13, 0, "\r");
  // The palette reaches the same draft the rail button does: it navigates with
  // the reserved fragment instead of writing a record on the user's behalf.
  ok("D16e Enter runs action → the draft, not a record", await s.wait(`(()=>location.hash==='#new')()`, 6000).catch(() => false),
    await s.ev("location.href"));
  ok("D16f nothing new persisted by the palette", (await ids()).size === before16.size);
  ok("D16g navigated to /workspace", await s.wait(`(()=>location.pathname==='/workspace')()`, 5000).catch(() => false));

  // ── D17: palette Escape closes ───────────────────────────────────
  await key("k", "KeyK", 75, 2);
  await s.wait(`(()=>!!document.querySelector('[role=dialog]'))()`, 4000);
  await key("Escape", "Escape", 27);
  ok("D17 Escape closes palette", await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 4000).catch(() => false));

  // ── D18: conversation store survives quota failure honestly ──────
  await s.ev(`window.__qaOrig2 = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){
      if (k === 'arvo:conversations') throw new DOMException('quota exceeded', 'QuotaExceededError');
      return window.__qaOrig2.call(this, k, v);
    }; true`);
  const before18 = await ids();
  await clickWhere(btn("New chat"), "New chat under quota");
  // Under the draft contract a click cannot fail: it writes nothing. The failure
  // belongs to the send, so that is where the honest toast has to appear.
  ok("D18a selecting a draft costs no write", (await ids()).size === before18.size);
  ok("D18b no failure is claimed for a write never attempted", !/Couldn't save/.test((await toastText()) ?? ""), (await toastText()) ?? "");
  await sendInComposer("A prompt the quota blocks");
  ok("D18c the refused send reports the storage failure", await s.wait(`(()=>/Couldn't save/.test([...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' ')))()`, 6000).catch(() => false));
  ok("D18d the registry document never advanced", (await ids()).size === before18.size);
  ok("D18e the refused prompt stays in the composer", (await s.ev(`document.querySelector('textarea')?.value`)) === "A prompt the quota blocks");
  await s.reload();
  ok("D18f storage untouched after quota abort", (await ids()).size === before18.size);
  ok("D18g console clean", cleanErrs().length === 0, cleanErrs()[0]?.slice(0, 250) ?? "");

  // ── D19: deleted chat leaves the search index ────────────────────
  await s.goto(`${BASE}/workspace`);
  await settle();
  await openCtxOn("QA probe message");
  await clickMenu("Delete");
  await confirmChatDelete(chat1);
  await s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search or jump to..."]'),'QA Durable')`);
  ok("D19 deleted chat leaves search index", await s.wait(`(()=>document.body.innerText.includes('No results for'))()`, 4000).catch(() => false));

  ok("D20 zero console errors", cleanErrs().length === 0, cleanErrs().slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 400));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errors=", cleanErrs().slice(0, 3).map((x) => x.slice(0, 140)));
  console.log("DEBUG sidebar=", (await s.ev(`document.body.innerText`).catch(() => "")).slice(0, 600));
}

const pass = results.filter(([, p]) => p).length;
for (const [id, p, d] of results) console.log(`${p ? "PASS" : "FAIL"} ${id}${d ? ` — ${d}` : ""}`);
console.log(`SUITE-D: ${pass}/${results.length} pass`);
await s.close();
process.exit(pass === results.length ? 0 : 1);
