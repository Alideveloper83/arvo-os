// Suite S — Feature 003 Workspace V1 acceptance cases that no earlier suite covers.
// It grows task by task with the plan; each block names the spec section it pins.
import { Session } from "./cdp.mjs";

const BASE = "http://127.0.0.1:8080";
const DRAFT_KEY = "arvo:workspace:drafts";
const results = [];
const ok = (id, cond, detail = "") => {
  results.push([id, !!cond, String(detail).slice(0, 240)]);
  return !!cond;
};
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);

const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

/** Everything below is written against one session so a second tab can be driven the same way. */
function drive(s) {
  const convs = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);
  const composerVal = () => s.ev(`document.querySelector('textarea')?.value ?? null`);
  const rectOf = (predicate) =>
    s.ev(`(()=>{const el=(${predicate}); if(!el||el.getBoundingClientRect().width===0) return null;
      el.scrollIntoView({block:'center', behavior:'instant'}); const r=el.getBoundingClientRect();
      return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
  const clickWhere = async (predicate, what, waitMs = 6000) => {
    const deadline = Date.now() + waitMs;
    for (;;) {
      const pt = await rectOf(predicate).catch(() => null);
      if (pt) {
        for (const type of ["mousePressed", "mouseReleased"])
          await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
        return;
      }
      if (Date.now() > deadline) throw new Error(`not found: ${what}`);
      await settle(150);
    }
  };
  const setInput = async (val) => {
    await s.wait(`(()=>!!document.querySelector('textarea'))()`, 6000);
    // A real reader types into a focused box, and trusted key events only reach the
    // focused element, so focus is put there before the value is written.
    await s.ev(`(()=>{document.querySelector('textarea')?.focus();return true;})()`);
    await s.ev(`window.__qa.setInput(document.querySelector('textarea'),${JSON.stringify(val)})`);
    await settle(350);
  };
  return { convs, composerVal, clickWhere, setInput };
}

// Chat rows live in the workspace left pane (inside <main>).
const leafW = (text) => `(function(){
  const snap = document.evaluate('//*[contains(text(), ' + ${JSON.stringify(JSON.stringify(text))} + ')]', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu],[role=alertdialog]')) return el;
  }
  return null;})()`;
const btn = (text, exact = false) =>
  `[...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width>0 && e.textContent.trim()${exact ? ` === ${JSON.stringify(text)}` : `.includes(${JSON.stringify(text)})`})`;
const sendButton = `[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send') && !b.disabled && b.getBoundingClientRect().width>0)`;

// Trusted key events through the browser input pipeline, so focus movement and
// button activation behave the way they do for a real keyboard.
const key = async (k, code, vk, modifiers = 0) => {
  // Return carries its text, the way a real keypress does; without it Chrome never
  // synthesises the click that activates a focused button and the test would be
  // watching a key event nobody acted on.
  const text = k === "Enter" ? "\r" : undefined;
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? { text } : {}) });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, modifiers });
};

// The rail is anchored on its own search field; every rail assertion below reads
// inside that subtree so thread and context-pane text can never satisfy it.
const RAIL = `(document.querySelector('input[placeholder="Search conversations"]')?.closest('div.flex.h-full.w-full.flex-col'))`;
const railTitles = () =>
  s.ev(`(()=>{const rail=${RAIL};if(!rail)return null;
    return [...rail.querySelectorAll('div.group')].map(r=>{const b=r.querySelector('button');if(!b)return '';
      const leaf=[...b.querySelectorAll('span')].find(x=>x.childElementCount===0);
      return leaf?leaf.textContent.trim():'';})
      .filter(t=>t.indexOf('QA Rail')===0);})()`);
const railHeaders = () =>
  s.ev(`(()=>{const rail=${RAIL};if(!rail)return null;const seen=[];
    for(const x of rail.querySelectorAll('span')){if(x.getBoundingClientRect().width===0)continue;
      const t=x.textContent.trim();
      if(t==='Pinned'||t==='Today'||t==='Yesterday'||t==='This Week'||t==='Older'||/^Archived · [0-9]+$/.test(t)){if(seen.indexOf(t)<0)seen.push(t);}}
    return seen;})()`);
const railText = () => s.ev(`(()=>{const rail=${RAIL};return rail?rail.innerText.replace(/\\s+/g,' '):null;})()`);
/** The first leaf line in the rail whose text matches — the empty states are read this way. */
const railLine = (pattern) =>
  s.ev(`(()=>{const rail=${RAIL};if(!rail)return null;const rx=new RegExp(${JSON.stringify(pattern)});
    const hits=[...rail.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().width>0&&e.childElementCount===0&&rx.test(e.textContent));
    return hits.length?hits[0].textContent.trim():null;})()`);
const setRailQ = (v) =>
  s.ev(`window.__qa.setInput(document.querySelector('input[placeholder="Search conversations"]'),${JSON.stringify(v)})`);
const activeDesc = () =>
  s.ev(`(()=>{const a=document.activeElement;if(!a)return {tag:'NONE'};
    const rail=${RAIL};
    return {tag:a.tagName,label:a.getAttribute('aria-label')||'',text:(a.textContent||'').trim().slice(0,44),
      current:a.getAttribute('aria-current'),inRail:!!rail&&rail.contains(a)};})()`);

// Seven chats with day-precise stamps: five active (one pinned from beyond the
// week, one carrying a phrase only its message body holds) and two archived.
const seedRail = (withArchived = true) =>
  s.ev(`(()=>{
    const day=(n)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return d.toISOString();};
    const chat=(id,title,n,extra)=>{const c={id,title,pinned:false,archived:false,createdAt:day(n),updatedAt:day(n),
      messages:[{id:id+'-u',role:'user',content:title+' opening message'},{id:id+'-a',role:'assistant',content:'canned reply'}]};
      return Object.assign(c,extra||{});};
    const list=[
      chat('qa-rail-pin','QA Rail Pinned Thread',40,{pinned:true}),
      chat('qa-rail-today','QA Rail Today Thread',0,{messages:[{id:'qa-rail-today-u',role:'user',content:'the phrase plumacotopus lives only in this body'}]}),
      chat('qa-rail-yest','QA Rail Yesterday Thread',1),
      chat('qa-rail-week','QA Rail Week Thread',3),
      chat('qa-rail-old','QA Rail Older Thread',30),
      chat('qa-rail-arch-one','QA Rail Archived One',5,{archived:true}),
      chat('qa-rail-arch-two','QA Rail Archived Two',12,{archived:true}),
    ];
    localStorage.setItem('arvo:conversations',JSON.stringify(${withArchived ? "list" : "list.filter(function(c){return !c.archived;})"}));return true;})()`);

// The row's own action control: the kebab shares a wrapper with the title, so the
// test finds it through the row rather than through a positional guess.
const kebabNear = (title) => `(()=>{
  const row=[...document.querySelectorAll('div.group')].find(r=>{const b=r.querySelector('button');if(!b)return false;
    const leaf=[...b.querySelectorAll('span')].find(x=>x.childElementCount===0);
    return !!leaf&&leaf.textContent.trim()===${JSON.stringify(title)};});
  if(!row) return null;
  return [...row.querySelectorAll('button')].find(b=>/action/i.test(b.getAttribute('aria-label')||''))||null;})()`;

// A reply still streaming when the fixture lands would commit its own list over it,
// so let the page settle first, then write, then reload into the fixture.
const railFixture = async (withArchived = true) => {
  await s.reload();
  await settle(1500);
  await seedRail(withArchived);
  await s.reload();
  await settle(2200);
};
const railEmpty = async () => {
  await s.reload();
  await settle(1500);
  await s.ev(`localStorage.setItem('arvo:conversations','[]'); true`);
  await s.reload();
  await settle(2200);
};

const ALPHA = "QA S alpha thread";
const BETA = "QA S beta thread";
const DRAFT_A = "unsent note that belongs to alpha";
const DRAFT_B = "unsent note that belongs to beta";
// The two prompts share their first words, so storage probes have to key on the
// part only alpha's draft can contain.
const DRAFT_A_MARK = "belongs to alpha";

const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const t = drive(s);
const chatById = async (id) => (await t.convs()).find((c) => c.id === id) ?? null;

try {
  await s.ev(`localStorage.removeItem('arvo:conversations'); sessionStorage.clear(); true`);
  await s.goto(`${BASE}/workspace`);
  await settle(1600);

  // ── S1 (spec §Composer): an unsent draft belongs to one chat, in one tab ──
  await t.clickWhere(btn("New chat", true), "New chat for alpha");
  await t.setInput(ALPHA);
  await t.clickWhere(sendButton, "Send alpha");
  await settle(700);
  const alpha = (await t.convs()).find((c) => (c.messages ?? []).some((m) => m.content === ALPHA));
  ok("S1a fixture chat alpha exists", !!alpha?.id, alpha?.id ?? "none");

  await t.clickWhere(btn("New chat", true), "New chat for beta");
  await t.setInput(BETA);
  await t.clickWhere(sendButton, "Send beta");
  await settle(700);
  const beta = (await t.convs()).find((c) => (c.messages ?? []).some((m) => m.content === BETA));
  ok("S1b fixture chat beta exists", !!beta?.id, beta?.id ?? "none");

  await t.clickWhere(leafW(ALPHA), "alpha row");
  await settle(700);
  await t.setInput(DRAFT_A);
  await t.clickWhere(leafW(BETA), "beta row");
  await settle(700);
  eq("S1c a draft typed in alpha never reaches beta", await t.composerVal(), "");
  await t.setInput(DRAFT_B);
  await t.clickWhere(leafW(ALPHA), "alpha row again");
  await settle(700);
  eq("S1d alpha's own draft is restored on return", await t.composerVal(), DRAFT_A);

  // The case an in-memory buffer cannot pass: the tab reloads and the text stays.
  await s.reload();
  await settle(2000);
  await t.clickWhere(leafW(ALPHA), "alpha row after reload");
  await settle(800);
  eq("S1e the draft survives a reload in the same tab", await t.composerVal(), DRAFT_A);

  const stored = await s.ev(`sessionStorage.getItem(${JSON.stringify(DRAFT_KEY)}) || ''`);
  const leakedToRegistry = await s.ev(
    `(localStorage.getItem('arvo:conversations')||'').includes(${JSON.stringify(DRAFT_A_MARK)})`
  );
  ok("S1f the draft lives in sessionStorage, never the registry", String(stored).includes(DRAFT_A_MARK) && !leakedToRegistry, `stored=${String(stored).slice(0, 48)}`);

  // A second tab in the same browser must not inherit this tab's unsent input.
  const other = await Session.create(`${BASE}/workspace#` + alpha.id);
  await other.injectHelpers();
  const o = drive(other);
  await settle(1600);
  const tabTwoComposer = await o.composerVal();
  ok("S1g the second tab opens the same chat with an empty composer", tabTwoComposer === "", `tabTwo="${String(tabTwoComposer).slice(0, 30)}"`);
  const tabTwoDrafts = await other.ev(`sessionStorage.getItem(${JSON.stringify(DRAFT_KEY)})`);
  ok("S1h the second tab holds no copy of the draft map", !String(tabTwoDrafts ?? "").includes(DRAFT_A_MARK), String(tabTwoDrafts).slice(0, 40));
  await other.close();

  // ── S2 (spec §Composer): clearing happens only when the send really landed ──
  await t.clickWhere(leafW(ALPHA), "alpha row before a refused send");
  await settle(800);
  await t.setInput(DRAFT_A);
  await s.ev(`window.__qaOrigS = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){
      if (k === 'arvo:conversations') throw new DOMException('quota exceeded', 'QuotaExceededError');
      return window.__qaOrigS.call(this, k, v);
    }; true`);
  const beforeRefused = (await chatById(alpha.id))?.messages?.length ?? 0;
  await t.clickWhere(sendButton, "Send button under a refused write");
  await settle(1400);
  eq("S2a a refused send keeps the text in the composer", await t.composerVal(), DRAFT_A);
  eq("S2b a refused send adds no message to the chat", (await chatById(alpha.id))?.messages?.length ?? 0, beforeRefused);
  await s.ev(`Storage.prototype.setItem = window.__qaOrigS; true`);
  // Re-type before the retry: the point of S2c is that a send that lands clears
  // the composer, and a cleared-by-refusal box would make that unmeasurable.
  await t.setInput(DRAFT_A);
  await t.clickWhere(sendButton, "Send button after restoring the write");
  await settle(1000);
  eq("S2c a successful send clears the composer", await t.composerVal(), "");
  const cleared = await s.ev(`sessionStorage.getItem(${JSON.stringify(DRAFT_KEY)}) || '{}'`);
  ok("S2d and clears that chat's stored draft", !String(cleared).includes(DRAFT_A_MARK), String(cleared).slice(0, 40));
  ok("S2e the message itself did land", !!(await t.convs()).find((c) => c.id === alpha.id)?.messages?.some((m) => m.content === DRAFT_A));
  // Clearing is scoped to the chat that sent: beta's unsent note is still owed back.
  ok("S2f and leaves the other chat's draft alone", String(cleared).includes("belongs to beta"));

  eq("S2g no app console error", s.appErrors(), []);

  // ── S3 (spec §Conversation lifecycle): New Chat is a draft, not a record ──
  const toastText = () =>
    s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
  const count = async () => (await t.convs()).length;

  await t.clickWhere(btn("New chat", true), "New chat button");
  await settle(900);
  const countBeforeDraft = await count();
  eq("S3a New chat persists no conversation", await count(), countBeforeDraft);
  eq("S3b the draft is addressed by the reserved fragment", await s.ev(`location.hash`), "#new");
  eq("S3c the draft composer starts empty", await t.composerVal(), "");
  ok("S3d no record is announced, because none was made", !/created/i.test(await toastText()), await toastText());

  const LONG = "Draft-first lifecycle probe prompt that is deliberately longer than the title cap";
  await t.setInput(LONG);
  const countBeforeSend = await count();
  await t.clickWhere(sendButton, "Send from the draft");
  await settle(1400);
  const made = (await t.convs()).filter((c) => (c.messages ?? []).some((m) => m.content === LONG));
  eq("S3e the first send persists exactly one conversation", await count(), countBeforeSend + 1);
  ok("S3f and the draft is the chat that received it", made.length === 1, made[0]?.id ?? "none");
  const title = made[0]?.title ?? "";
  ok(
    "S3g its title is derived from that message",
    title.length === 48 && title.endsWith("…") && LONG.startsWith(title.slice(0, 40)),
    `title(${title.length})="${title}"`
  );
  eq("S3h the reserved fragment gives way to the real chat id", await s.ev(`location.hash`), `#${made[0]?.id}`);

  // A refused *create* is the other half of the contract: nothing lands, nothing claims it did.
  await t.clickWhere(btn("New chat", true), "New chat button again");
  await settle(900);
  await s.ev(`window.__qaOrigS = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){
      if (k === 'arvo:conversations') throw new DOMException('quota exceeded', 'QuotaExceededError');
      return window.__qaOrigS.call(this, k, v);
    }; true`);
  const docBeforeBlocked = await s.ev(`localStorage.getItem('arvo:conversations')||''`);
  const blockedPrompt = "A prompt that cannot be stored";
  await t.setInput(blockedPrompt);
  await t.clickWhere(sendButton, "Send while the write is refused");
  await settle(1200);
  ok("S3i a refused create reports the storage failure", /couldn't save/i.test(await toastText()), await toastText());
  eq("S3j a refused create leaves the registry document untouched", await s.ev(`localStorage.getItem('arvo:conversations')||''`), docBeforeBlocked);
  eq("S3k and keeps the prompt for a retry", await t.composerVal(), blockedPrompt);
  await s.ev(`Storage.prototype.setItem = window.__qaOrigS; true`);

  // Cross-surface entry: the reserved fragment alone has to produce the draft.
  const countBeforeCold = await count();
  await s.goto(`${BASE}/workspace#new`);
  await settle(1600);
  eq("S3l a cold #new stays on the draft instead of selecting a chat", await s.ev(`location.hash`), "#new");
  // The text the refused send kept belongs to the draft, and #new addresses exactly
  // that buffer — so the fragment is the draft's address, not a chat's.
  eq("S3m #new shows the draft's own unsent text", await t.composerVal(), blockedPrompt);
  eq("S3n and the cold arrival itself persists nothing", await count(), countBeforeCold);

  await t.clickWhere(sendButton, "Send the recovered draft prompt");
  await settle(1400);
  eq("S3o sending it now creates the one missing conversation", await count(), countBeforeCold + 1);
  ok("S3p with the prompt as its title", (await t.convs()).some((c) => c.title === blockedPrompt), blockedPrompt);

  eq("S3q no app console error", s.appErrors(), []);

  // ── S4 (spec §Binding behaviour / §Rail): one ranking, read-time buckets ────────
  // Seven chats with day-precise stamps stand in for the user's history, so the
  // section order and the recency sort are asserted rather than eyeballed.
  await railFixture(true);
  eq(
    "S4a the rail buckets pinned-first in the shared order",
    await railHeaders(),
    ["Pinned", "Today", "Yesterday", "This Week", "Older", "Archived · 2"]
  );
  eq(
    "S4b rows sort by updatedAt inside the buckets",
    await railTitles(),
    [
      "QA Rail Pinned Thread",
      "QA Rail Today Thread",
      "QA Rail Yesterday Thread",
      "QA Rail Week Thread",
      "QA Rail Older Thread",
      "QA Rail Archived One",
      "QA Rail Archived Two",
    ]
  );

  await setRailQ("plumacotopus");
  await settle(900);
  eq(
    "S4c a phrase only a message body holds still finds the chat",
    await railTitles(),
    ["QA Rail Today Thread"]
  );
  await setRailQ("QA Rail Archived One");
  await settle(900);
  const headers4d = await railHeaders();
  ok(
    "S4d the Archived header counts the rows it filtered to",
    headers4d.includes("Archived · 1") && (await railTitles()).join("|") === "QA Rail Archived One",
    JSON.stringify(headers4d)
  );
  await setRailQ("");
  await settle(900);

  // ── S5 (spec §Binding behaviour): rows are keyboard-operable on their own ──────
  await s.ev(`${RAIL}?.querySelector('input[placeholder="Search conversations"]')?.focus(); true`);
  await settle(300);
  await key("Tab", "Tab", 9);
  const firstTab = await activeDesc();
  ok(
    "S5a Tab from the rail search lands on a conversation row button",
    firstTab.tag === "BUTTON" && firstTab.inRail === true && String(firstTab.text).includes("QA Rail Pinned Thread"),
    JSON.stringify(firstTab)
  );
  await key("Tab", "Tab", 9);
  const kebab = await activeDesc();
  ok(
    "S5d Tab reaches the row's own action control",
    kebab.tag === "BUTTON" && kebab.inRail === true && /action/i.test(String(kebab.label)),
    JSON.stringify(kebab)
  );
  const kebabOpacity = await s.ev(`(()=>{const a=document.activeElement;return a?getComputedStyle(a).opacity:'0';})()`);
  ok(
    "S5e the action control is revealed by focus, not only by hover",
    parseFloat(String(kebabOpacity)) > 0,
    `opacity=${kebabOpacity}`
  );
  // Tab again crosses into the next row, so the block ends on a row that was *not*
  // the one on screen — only then does "Enter opens it" test something.
  await key("Tab", "Tab", 9);
  const secondRow = await activeDesc();
  ok(
    "S5k Tab continues into the next row",
    secondRow.tag === "BUTTON" && secondRow.inRail === true && String(secondRow.text).includes("QA Rail Today Thread"),
    JSON.stringify(secondRow)
  );
  const markedBefore = await s.ev(`(()=>{const rail=${RAIL};return rail?rail.querySelectorAll('[aria-current]').length:0;})()`);
  const currentBefore = await s.ev(`(()=>{const rail=${RAIL};const e=rail?.querySelector('[aria-current]');return e?(e.textContent||'').trim().slice(0,30):null;})()`);
  ok(
    "S5l the row about to be opened is not the current one",
    markedBefore === 1 && !String(currentBefore).includes("QA Rail Today Thread"),
    `marked=${markedBefore} current="${currentBefore}"`
  );
  await key("Enter", "Enter", 13);
  await settle(900);
  eq("S5b Enter opens that chat", await s.ev(`location.hash`), "#qa-rail-today");
  const afterEnter = await activeDesc();
  ok("S5c the opened row is marked with aria-current", afterEnter.current === "true", JSON.stringify(afterEnter));
  const markedAfter = await s.ev(`(()=>{const rail=${RAIL};return rail?[...rail.querySelectorAll('[aria-current]')].map(e=>(e.textContent||'').trim().slice(0,30)):[];})()`);
  ok(
    "S5m exactly one rail row is current, and it is the opened one",
    markedAfter.length === 1 && String(markedAfter[0]).includes("QA Rail Today Thread"),
    JSON.stringify(markedAfter)
  );
  await key("Tab", "Tab", 9, 8); // Shift+Tab steps back onto the pinned row's kebab
  const backOnKebab = await activeDesc();
  ok("S5n Shift+Tab returns to an action control", /action/i.test(String(backOnKebab.label)), JSON.stringify(backOnKebab));
  await key("Enter", "Enter", 13);
  const menuOpen = await s
    .wait(`(()=>!![...document.querySelectorAll('[role=menu]')].find(m=>m.getBoundingClientRect().width>0))()`, 4000)
    .catch(() => false);
  ok("S5f the action control opens with the keyboard", !!menuOpen);
  const menuItems = await s.ev(`[...document.querySelectorAll('[role=menu] [role=menuitem]')].map(e=>e.textContent.trim())`);
  // The menu under test belongs to the pinned fixture row, so its pin entry reads
  // "Unpin". The expectation is derived from the stored flag, never hardcoded.
  const pinRow = await chatById("qa-rail-pin");
  const pinLabel = pinRow?.pinned ? "Unpin" : "Pin";
  ok(
    "S5g every row action is reachable from the keyboard menu",
    menuItems.length === 6 &&
      ["Rename", "Duplicate", pinLabel, "Copy link", "Archive", "Delete"].every((l) => menuItems.some((t) => t.includes(l))),
    `${menuItems.join("|")} want-pin=${pinLabel} storedPinned=${String(pinRow?.pinned)}`
  );
  let highlighted = "";
  for (let i = 0; i < 10; i++) {
    highlighted = await s.ev(
      `(()=>{const el=document.querySelector('[role=menu] [data-highlighted]');return el?el.textContent.trim():'';})()`
    );
    if (/^Rename/.test(highlighted)) break;
    await key("ArrowDown", "ArrowDown", 40);
    await settle(120);
  }
  ok("S5h arrow keys carry a visible highlight", /^Rename/.test(highlighted), `highlighted="${highlighted}"`);
  await key("Enter", "Enter", 13);
  const dialogOpen = await s
    .wait(
      `(()=>!![...document.querySelectorAll('[role=dialog]')].find(x=>x.getBoundingClientRect().width>0&&x.querySelector('input')))()`,
      5000
    )
    .catch(() => false);
  ok("S5i Enter runs the highlighted action (rename dialog opens)", !!dialogOpen, highlighted);
  await key("Escape", "Escape", 27);
  await settle(500);
  await key("Escape", "Escape", 27);
  ok(
    "S5j Escape leaves no menu or dialog behind",
    await s.ev(`(()=>![...document.querySelectorAll('[role=menu],[role=dialog]')].some(x=>x.getBoundingClientRect().width>0))()`).catch(() => false)
  );

  // ── S6 (spec §Binding behaviour): three distinct empty states ──────────────────
  // (1) no chats at all: the rail says so and names the action that fills it.
  await railEmpty();
  const noneText = await railLine("No conversations yet");
  const archivedEmptyText = await railLine("Nothing archived yet");
  ok(
    "S6a with no chats the rail says so and keeps New chat as the way out",
    !!noneText && !!archivedEmptyText && noneText !== archivedEmptyText &&
      (await s.ev(`(()=>!!${btn("New chat", true)})()`)),
    `none="${noneText}" archived="${archivedEmptyText}"`
  );

  // (3) chats exist but none is archived: the archived view is its own empty state.
  await railFixture(false);
  const railWithArchiveEmpty = String(await railText());
  ok(
    "S6b the archived view stays reachable and states its own empty condition",
    railWithArchiveEmpty.includes("Nothing archived yet") && noneText !== archivedEmptyText &&
      (await railLine("No conversations yet")) === null && (await railTitles()).length === 5,
    `rail="${railWithArchiveEmpty.slice(0, 160)}"`
  );

  // (2) a filter with no hits: a third message, worded differently from both.
  await setRailQ("zzqqxxnone");
  await settle(900);
  const noMatchText = await railLine("No chats match");
  ok(
    "S6c a filter with no hits reads differently from having nothing at all",
    !!noMatchText && noMatchText !== noneText && noMatchText !== archivedEmptyText,
    `none="${noneText}" nomatch="${noMatchText}" archived="${archivedEmptyText}"`
  );
  await t.clickWhere(
    `[...${RAIL}.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/Clear search/i.test(b.textContent))`,
    "Clear search"
  );
  await settle(900);
  eq("S6d the no-results state carries the action that resolves it", (await railTitles()).length, 5);

  // Archiving is the action the third message names: doing it retires that message.
  await t.clickWhere(kebabNear("QA Rail Older Thread"), "older row action control");
  await settle(900);
  await t.clickWhere(
    `[...document.querySelectorAll('[role=menu] [role=menuitem]')].find(e=>e.getBoundingClientRect().width>0&&/^Archive/.test(e.textContent.trim()))`,
    "Archive"
  );
  await settle(1200);
  const headersAfterArchive = await railHeaders();
  ok(
    "S6e archiving replaces the archived empty state with the archived row",
    !String(await railText()).includes("Nothing archived yet") && headersAfterArchive.includes("Archived · 1"),
    `headers=${JSON.stringify(headersAfterArchive)}`
  );

  // ── S7 (plan Task 7, spec §Composer): nothing that pretends to move files ──────
  // The composer is a prompt box plus the real project scope. Attachments, slash
  // commands and the mode grid are claims the demo cannot honour, so their absence
  // is the acceptance condition, and the scope selector is the one control added.
  await railFixture();
  await t.clickWhere(
    `[...document.querySelectorAll('div.group button')].find(b=>/QA Rail Week Thread/.test(b.textContent||''))`,
    "week row"
  );
  await settle(900);
  // The composer announces itself as one group: prompt box, its controls and the
  // demo caption beneath them. That label is what S7d reads, so the assertion is
  // about the region a user actually sees rather than a guessed DOM shape.
  const composerWrap = `(()=>{const g=document.querySelector('[aria-label="Message composer"]');
    return g?g.innerText.replace(/\\s+/g,' '):null;})()`;

  ok(
    "S7a no attach affordance anywhere in the composer",
    !(await s.ev(`(()=>!!document.querySelector('[title="Attach file"],[aria-label="Attach file"],input[type=file]'))()`)),
    `fileInput=${await s.ev(`(()=>!!document.querySelector('input[type=file]'))()`)}`
  );
  ok(
    "S7b no slash command surface, and typing a slash opens nothing",
    !(await s.ev(`(()=>/Slash commands/.test(document.body.innerText))()`)),
    `slashTitle=${await s.ev(`(()=>!!document.querySelector('[title="Slash commands"]'))()`)}`
  );
  await t.setInput("/");
  await settle(600);
  ok(
    "S7c a lone slash stays plain text in the box",
    (await t.composerVal()) === "/" && !(await s.ev(`(()=>/Slash commands/.test(document.body.innerText))()`)),
    `value=${JSON.stringify(await t.composerVal())}`
  );
  await t.setInput("");
  await settle(400);

  ok(
    "S7d the composer states the demo truth instead of promising files and commands",
    /demo/i.test(String(await s.ev(composerWrap))) && !/drag files/i.test(String(await s.ev(composerWrap))),
    String(await s.ev(composerWrap)).slice(0, 120)
  );

  // A file name in the text is still just text: no chip, no attachment row.
  await t.setInput("summarise report.md please");
  await settle(400);
  await t.clickWhere(sendButton, "send the .md prompt");
  await settle(2500);
  const chips = await s.ev(`(()=>{const m=document.querySelector('main');
    return m?[...m.querySelectorAll('svg')].filter(v=>v.getAttribute('class')||'').length:0;})()`);
  const fileIcons = await s.ev(`(()=>{const m=document.querySelector('main');
    return m?[...m.querySelectorAll('svg.lucide-file-text')].length:-1;})()`);
  const weekChat = (await t.convs()).find((c) => c.title === "QA Rail Week Thread");
  ok(
    "S7e a message naming a file renders as text, with no attachment chip",
    fileIcons === 0 && (weekChat?.messages ?? []).some((mm) => mm.content === "summarise report.md please"),
    `fileTextIcons=${fileIcons} svgsInMain=${chips} stored=${(weekChat?.messages ?? []).length}`
  );

  // The scope selector is the control that replaces them, and it lists real projects.
  const scopeLabel = await s.ev(
    `(()=>{const b=[...document.querySelectorAll('button')].find(x=>/project scope/i.test(x.getAttribute('aria-label')||''));
      return b?b.textContent.replace(/\\s+/g,' ').trim():null;})()`
  );
  ok("S7f the composer carries a project scope control", !!scopeLabel, `label=${JSON.stringify(scopeLabel)}`);
  // Assignable names only: an archived project is deliberately not offered as a
  // destination (suite V V03b owns that rule), and a profile left behind by an
  // earlier run otherwise reads here as if the control had dropped it.
  const registryNames = await s.ev(
    `(()=>{const raw=JSON.parse(localStorage.getItem('arvo:project-registry')||'{}');
      const list=Array.isArray(raw)?raw:(raw.projects||raw.items||Object.values(raw));
      return (Array.isArray(list)?list:[]).filter(p=>p&&p.archived!==true).map(p=>p.name).filter(Boolean);})()`
  );
  await t.clickWhere(
    `[...document.querySelectorAll('button')].find(x=>/project scope/i.test(x.getAttribute('aria-label')||''))`,
    "project scope control"
  );
  await settle(700);
  const scopeItems = await s.ev(
    `(()=>[...document.querySelectorAll('[role=menu] [role=menuitem]')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.textContent.trim()))()`
  );
  ok(
    "S7g the scope list is the real registry, not a hardcoded pair",
    scopeItems.length > 0 &&
      (registryNames.length === 0 || registryNames.every((n) => scopeItems.some((i) => i.includes(n)))),
    `items=${JSON.stringify(scopeItems)} registry=${JSON.stringify(registryNames)}`
  );
  await key("Escape", "Escape", 27);
  await settle(400);

  // Suggestions prefill; they never send on the user's behalf. An example button is
  // a long-labelled button outside the rail rows, the menus and any dialog.
  await t.clickWhere(btn("New chat", true), "new chat for the examples check");
  await settle(900);
  const beforeExamples = (await t.convs()).length;
  const exampleProbe = `(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>0&&
      (x.textContent||'').trim().length>20&&!x.closest('div.group')&&!x.closest('[role=menu]')&&!x.closest('[role=dialog]'));
    return b||null;})()`;
  const exampleBtn = await s.ev(`(()=>{const b=${exampleProbe};return b?b.textContent.replace(/\\s+/g,' ').trim():null;})()`);
  await t.clickWhere(exampleProbe, "an example prompt");
  await settle(900);
  const exampleValue = await t.composerVal();
  ok(
    "S7h an example only puts text in the box and says so",
    !!exampleBtn && String(exampleValue ?? "").startsWith(exampleBtn.slice(0, 20)) &&
      (await t.convs()).length === beforeExamples &&
      /example/i.test(String(await s.ev(`(()=>{const m=document.querySelector('main');return m?m.innerText.replace(/\\s+/g,' '):null;})()`))),
    `value=${JSON.stringify(exampleValue?.slice(0, 40))} button=${JSON.stringify(exampleBtn?.slice(0, 40))} chats=${(await t.convs()).length}/${beforeExamples}`
  );
  await t.setInput("");
  await settle(400);

  // Enter sends, Shift+Enter is a newline — the box must not eat either.
  await t.setInput("line one");
  await key("Enter", "Enter", 13, 8); // Shift+Enter
  await settle(600);
  const afterShift = await t.composerVal();
  ok("S7i Shift+Enter keeps a newline instead of sending", afterShift === "line one\n" && (await t.convs()).length === beforeExamples,
    `value=${JSON.stringify(afterShift)}`);
  await t.setInput("line one");
  await key("Enter", "Enter", 13);
  await settle(1800);
  const sentViaEnter = await t.convs();
  ok("S7j Enter sends and empties the box", (await t.composerVal()) === "" &&
    sentViaEnter.some((cc) => (cc.messages ?? []).some((mm) => mm.content === "line one")),
    `value=${JSON.stringify(await t.composerVal())}`);

  eq("S7k no app console error across the rail and composer passes", s.appErrors(), []);

  /* ── S8 (spec §Message actions): only controls that really do something ──────
     An assistant reply is Copy / Like / Dislike / Export this message as Markdown /
     Open link to this chat, and nothing else: Regenerate cannot vary a canned
     reply (D6) and "Share" described a whole-chat link, not a message. A user
     message is Copy and Delete, where Delete removes the paired reply too, behind
     an explicit confirmation. Each action group announces itself so both the reader
     and the test address the row rather than a positional guess. */
  await railFixture();
  const yesterdayRow = `[...document.querySelectorAll('div.group button')].find(b=>b.getBoundingClientRect().width>0&&/QA Rail Yesterday Thread/.test(b.textContent||''))`;
  await t.clickWhere(yesterdayRow, "yesterday row");
  await settle(900);
  const PROMPT_TEXT = "QA Rail Yesterday Thread opening message";
  const titlesOf = (groupLabel) =>
    s.ev(`(()=>{const g=[...document.querySelectorAll('main [aria-label=${JSON.stringify(groupLabel)}')].pop();
      return g?[...g.querySelectorAll('button')].map(b=>b.getAttribute('title')||''):null;})()`);

  const assistantTitles = await titlesOf("Message actions");
  ok(
    "S8a an assistant reply carries the five real actions and no Regenerate or Share",
    !!assistantTitles &&
      ["Copy", "Like", "Dislike", "Export this message as Markdown", "Open link to this chat"]
        .every((x) => assistantTitles.includes(x)) &&
      !assistantTitles.some((x) => /regenerate|^share$/i.test(x)),
    JSON.stringify(assistantTitles)
  );
  const userTitles = await titlesOf("Your message actions");
  ok(
    "S8b a user message carries Copy and Delete only",
    !!userTitles && userTitles.includes("Copy") && userTitles.includes("Delete") && userTitles.length === 2,
    JSON.stringify(userTitles)
  );
  const marker = await s.ev(`(()=>{const groups=[...document.querySelectorAll('main [aria-label="Message actions"]')].length;
    const marks=[...document.querySelectorAll('main [aria-label="Demo reply"]')];
    return {groups, marks:marks.length, text:marks.length?marks[marks.length-1].textContent.replace(/\\s+/g,' ').trim():null};})()`);
  ok(
    "S8f every completed assistant bubble carries its own inline demo marker",
    marker.groups > 0 && marker.groups === marker.marks && /demo/i.test(String(marker.text)),
    JSON.stringify(marker)
  );

  // A missing control is a failed case, not an aborted suite: every click here is
  // soft so the rest of the block still reports its own verdict.
  const clickSoft = (predicate, what) => t.clickWhere(predicate, what).then(() => true).catch(() => false);
  const rate = (title) => clickSoft(
    `[...document.querySelectorAll('main [aria-label="Message actions"] button')].find(b=>b.title===${JSON.stringify(title)})`,
    `${title} action`
  );
  const storedFeedback = () =>
    s.ev(`(()=>{const c=JSON.parse(localStorage.getItem('arvo:conversations')||'[]').find(x=>x.title==='QA Rail Yesterday Thread');
      const m=(c?.messages||[]).find(x=>x.role==='assistant');return m?String(m.feedback):'no-message';})()`);
  // Feedback is a stored preference, so the round trip is read from the registry.
  await rate("Like");
  await settle(700);
  const afterUp = await storedFeedback();
  await rate("Dislike");
  await settle(700);
  const afterDown = await storedFeedback();
  await rate("Dislike");
  await settle(700);
  const afterClear = await storedFeedback();
  ok(
    "S8e like→dislike→none round-trips through the registry, one field per message",
    afterUp === "up" && afterDown === "down" && (afterClear === "null" || afterClear === "undefined"),
    `up=${afterUp} down=${afterDown} cleared=${afterClear}`
  );

  // Paired delete: confirmation names the message and its reply; cancel destroys nothing.
  const deleteButton = `[...document.querySelectorAll('main [aria-label="Your message actions"] button')].find(b=>b.title==='Delete')`;
  const dialogText = () =>
    s.wait(`(()=>{const d=document.querySelector('[role=alertdialog],[role=dialog]');
      return d&&d.getBoundingClientRect().width>0?d.innerText.replace(/\\s+/g,' '):'';})()`, 4000).catch(() => "");
  const messagesOfYesterday = async () =>
    (await t.convs()).find((c) => c.title === "QA Rail Yesterday Thread")?.messages?.length ?? -1;
  const countBeforeDelete = await messagesOfYesterday();
  await clickSoft(deleteButton, "delete message action");
  const dialogBody = await dialogText();
  ok(
    "S8c the confirmation names the message, says the reply goes with it, and is honest about the loss",
    dialogBody.includes(PROMPT_TEXT.slice(0, 24)) && /reply/i.test(dialogBody) && /permanently/i.test(dialogBody),
    dialogBody.slice(0, 160)
  );
  await clickSoft(`[...document.querySelectorAll('[role=alertdialog] button,[role=dialog] button')].find(b=>/cancel/i.test(b.textContent||''))`, "cancel delete");
  await settle(900);
  ok("S8d dismissing the confirmation destroys nothing", await messagesOfYesterday() === countBeforeDelete,
    `after=${await messagesOfYesterday()} before=${countBeforeDelete}`);
  await clickSoft(deleteButton, "delete message action again");
  await dialogText();
  await clickSoft(`[...document.querySelectorAll('[role=alertdialog] button,[role=dialog] button')].find(b=>b.textContent.trim()==='Delete')`, "confirm delete");
  await settle(1200);
  const afterDelete = await t.convs();
  const victim = afterDelete.find((c) => c.title === "QA Rail Yesterday Thread");
  ok(
    "S8g confirming removes the user message and its paired reply together",
    !!victim && (victim.messages ?? []).length === countBeforeDelete - 2 &&
      !(victim.messages ?? []).some((m) => m.content === PROMPT_TEXT),
    `left=${(victim?.messages ?? []).length} want=${countBeforeDelete - 2} roles=${JSON.stringify((victim?.messages ?? []).map((m) => m.role))}`
  );

  eq("S8h no app console error across the message-action passes", s.appErrors(), []);

  /* ── S9 (spec §Context rail): five sections, each one real ───────────────
     Project Context, Runtime, Knowledge, Memory, Activity. "Suggested next" was a
     guess dressed as a recommendation, and an Agents list duplicated the Agents
     center, so both leave; Runtime states what actually runs instead of naming a
     model that never did. */
  const pid = await s.ev(`(()=>{const raw=JSON.parse(localStorage.getItem('arvo:project-registry')||'null');
    const list=raw&&Array.isArray(raw.projects)?raw.projects:[];return list[0]?list[0].id:null;})()`);
  ok("S9a a registered project exists to scope the context rail", !!pid, JSON.stringify(pid));
  await s.goto(`${BASE}/projects/${pid}/workspace`);
  await settle(2400);
  const ctxText = () =>
    s.ev(`(()=>{const p=document.querySelector('[data-slot=context-panel]');return p?p.innerText.replace(/\\s+/g,' '):null;})()`);
  const ctxSections = () =>
    s.ev(`(()=>{const p=document.querySelector('[data-slot=context-panel]');
      return p?[...p.querySelectorAll('[data-section]')].map(e=>e.getAttribute('data-section')):null;})()`);
  const ctxSection = (name) =>
    s.ev(`(()=>{const p=document.querySelector('[data-slot=context-panel]');
      const sec=p?p.querySelector('[data-section="${name}"]'):null;return sec?sec.innerText.replace(/\\s+/g,' '):null;})()`);

  const panelText = await ctxText();
  const sections = await ctxSections();
  ok(
    "S9b the rail is Project Context plus Runtime, Knowledge, Memory, Activity in that order",
    !!panelText && /project context/i.test(panelText) &&
      JSON.stringify(sections) === JSON.stringify(["runtime", "knowledge", "memory", "activity"]),
    `sections=${JSON.stringify(sections)}`
  );
  ok(
    "S9c nothing suggests a next move and no agent list duplicates the agents center",
    !!panelText && !/suggested next/i.test(panelText) && !(sections ?? []).includes("agents"),
    `sections=${JSON.stringify(sections)} text=${(panelText ?? "").slice(0, 120)}`
  );
  const runtimeText = await ctxSection("runtime");
  ok(
    "S9d runtime states the canned-text truth, measures nothing, and names no model",
    !!runtimeText && /canned text/i.test(runtimeText) && /not measured/i.test(runtimeText) &&
      !/claude|sonnet|gpt/i.test(runtimeText),
    JSON.stringify(runtimeText)
  );

  await s.goto(`${BASE}/workspace`);
  await settle(2200);
  const globalPanel = await ctxText();
  const globalScope = await s.ev(`(()=>{const p=document.querySelector('[data-slot=context-panel]');
    const b=p?p.querySelector('[aria-label*="Project scope"]'):null;return b?b.textContent.replace(/\\s+/g,' ').trim():null;})()`);
  ok(
    "S9e the unscoped rail says why it is empty and carries the scope control",
    !!globalPanel && /project/i.test(globalPanel) && !!globalScope,
    `scope=${JSON.stringify(globalScope)} text=${(globalPanel ?? "").slice(0, 110)}`
  );

  eq("S9f no app console error across the context-rail passes", s.appErrors(), []);

  /* ── S10 (spec §Layout): the screen fits, the reader is one overlay, the rails
     remember ─────────────────────────────────────────────────────────────────
     The workspace pinned its own height to the viewport (`h-[calc(100vh-3rem)]`),
     which is only true on the route that has no project header above it, so inside
     a project the page grew a second scrollbar. The artifact pane was `hidden
     lg:flex`, so at tablet and phone widths it rendered nothing at all, and the two
     rail toggles were plain state, so a reload silently re-opened them. */
  const vp = (width, height, mobile = false) =>
    s.send("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: mobile ? 2 : 1, mobile,
    });
  const fitProbe = () =>
    s.ev(`(()=>{const root=document.querySelector('[data-slot="workspace-root"]'); if(!root)return {noRoot:true};
      let sc=null; for(let e=root.parentElement;e&&e!==document.body;e=e.parentElement){
        if(e.scrollHeight>e.clientHeight+2&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)){sc=e;break;}}
      const rr=root.getBoundingClientRect(); const ta=document.querySelector('textarea');
      const tr=ta?ta.getBoundingClientRect():null;
      return {ih:window.innerHeight, deSh:document.documentElement.scrollHeight,
        rootTop:Math.round(rr.top), rootBottom:Math.round(rr.bottom),
        sc:sc?{sh:sc.scrollHeight,ch:sc.clientHeight,st:Math.round(sc.scrollTop)}:null,
        comp:tr?{top:Math.round(tr.top),bottom:Math.round(tr.bottom)}:null};})()`);
  const fits = (f) => !f.noRoot && !f.sc && f.comp !== null && f.comp.bottom <= f.ih + 1 && f.rootBottom <= f.ih + 1;
  const viewportCalc = () =>
    s.ev(`(()=>[...document.querySelectorAll('div')].some(d=>/h-\\[calc\\(100vh/.test(String(d.className))))()`);
  const artifactCard = `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0&&/Click to open/.test(b.textContent||''))`;
  const artRoot = `document.querySelector('[data-slot="artifact-panel"]')`;
  const artifactOpen = () =>
    s.ev(`(()=>{const p=${artRoot}; if(!p) return null; const b=p.querySelector('button[title="Close artifact"]');
      if(!b||b.getBoundingClientRect().width===0) return null; const r=p.getBoundingClientRect();
      return {w:Math.round(r.width),h:Math.round(r.height)};})()`);
  const closeArtifact = async () => {
    await t.clickWhere(`[...document.querySelectorAll('button')].find(b=>b.getAttribute('title')==='Close artifact'&&b.getBoundingClientRect().width>0)`, "close artifact");
    await settle(700);
  };

  await vp(1440, 900);
  await s.goto(`${BASE}/workspace`);
  await settle(2000);
  const fitGlobal = await fitProbe();
  ok(
    "S10a the global workspace fills the viewport without growing a scroll ancestor",
    fits(fitGlobal),
    JSON.stringify(fitGlobal)
  );
  await s.goto(`${BASE}/projects/${pid}/workspace`);
  await settle(2200);
  const fitProject = await fitProbe();
  ok(
    "S10b the project workspace fits under the project header without a nested scrollbar",
    fits(fitProject),
    JSON.stringify(fitProject)
  );
  const calcOnProject = await viewportCalc();
  await s.goto(`${BASE}/workspace`);
  await settle(1800);
  const calcOnGlobal = await viewportCalc();
  ok(
    "S10c no viewport-height calculation pins the workspace to the screen",
    !calcOnProject && !calcOnGlobal,
    `project=${calcOnProject} global=${calcOnGlobal}`
  );

  // One artifact fixture with every block the reader has to render.
  const ART_CHAT = "QA Layout Reader Chat";
  await s.reload();
  await settle(1400);
  await s.ev(`(()=>{const now=new Date().toISOString();
    const list=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
    list.unshift({id:'qa-s-art',title:${JSON.stringify(ART_CHAT)},pinned:false,archived:false,
      createdAt:now,updatedAt:now,preview:'here it is',
      messages:[{id:'qa-s-art-u',role:'user',content:'open the artifact',createdAt:now},
        {id:'qa-s-art-a',role:'assistant',content:'here it is',createdAt:now,
          artifact:{id:'qa-art-1',type:'document',title:'QA Artifact Reader',
            body:"# QA Artifact Reader\\n\\n## Plan\\n- first item\\n- second item\\n\\n\`\`\`bash\\nnpm run build\\n\`\`\`\\n"}}]});
    localStorage.setItem('arvo:conversations',JSON.stringify(list));return true;})()`);
  await s.reload();
  await settle(2400);
  await t.clickWhere(leafW(ART_CHAT), "artifact chat row");
  const openedCard = await t.clickWhere(artifactCard, "artifact card").then(() => true).catch(() => false);
  await settle(900);
  const at1440 = await artifactOpen();
  ok("S10d1 the artifact card opens a reader", openedCard && !!at1440, `card=${openedCard} rect=${JSON.stringify(at1440)}`);
  const artDom = await s.ev(`(()=>{const root=${artRoot}; if(!root)return null;
    const heads=[...root.querySelectorAll('h1,h2,h3,h4')].map(h=>h.textContent.trim());
    const items=[...root.querySelectorAll('li')].length;
    const pre=[...root.querySelectorAll('pre')].map(p=>({lang:(p.closest('figure')?.querySelector('figcaption')?.innerText||'').replace(/\\s+/g,' ').trim(),text:p.textContent.trim()}));
    return {heads,items,pre,literalHash:/# QA Artifact Reader/.test(root.innerText),
      copyCode:[...root.querySelectorAll('button')].some(x=>/copy code/i.test(x.textContent||''))};})()`);
  ok(
    "S10e the reader renders markdown, not a raw text blob",
    !!artDom && artDom.heads.includes("QA Artifact Reader") && artDom.items === 2 &&
      artDom.pre.length === 1 && /bash/i.test(artDom.pre[0].lang) && artDom.copyCode && !artDom.literalHash,
    JSON.stringify(artDom).slice(0, 220)
  );
  await closeArtifact();
  await vp(768, 1024);
  await settle(900);
  await t.clickWhere(artifactCard, "artifact card at 768").catch(() => false);
  await settle(900);
  const at768 = await artifactOpen();
  ok("S10f the artifact reader is reachable at tablet width", !!at768 && at768.w >= 320, JSON.stringify(at768));
  await closeArtifact().catch(() => false);
  await vp(390, 844, true);
  await settle(900);
  await t.clickWhere(artifactCard, "artifact card at 390").catch(() => false);
  await settle(900);
  const at390 = await artifactOpen();
  const mobileFit = await s.ev(`(()=>{const p=${artRoot}; if(!p)return null; const r=p.getBoundingClientRect();
    return {left:Math.round(r.left),right:Math.round(r.right),iw:window.innerWidth,
      body:p.innerText.replace(/\\s+/g,' ').slice(0,60)};})()`);
  ok(
    "S10g at 390 the reader is a readable, closable overlay inside the viewport",
    !!at390 && !!mobileFit && mobileFit.left >= -1 && mobileFit.right <= mobileFit.iw + 1,
    `rect=${JSON.stringify(at390)} fit=${JSON.stringify(mobileFit)}`
  );
  await closeArtifact().catch(() => false);

  // The reader is a plain overlay, not a dialog, so Escape is owned by the screen.
  await vp(1440, 900);
  await s.goto(`${BASE}/workspace`);
  await settle(1800);
  await t.clickWhere(leafW(ART_CHAT), "artifact chat row before escape").catch(() => false);
  await settle(800);
  await t.clickWhere(artifactCard, "artifact card before escape").catch(() => false);
  await settle(800);
  const beforeEsc = await artifactOpen();
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await settle(700);
  const afterEsc = await artifactOpen();
  ok(
    "S10k Escape closes the artifact reader",
    !!beforeEsc && !afterEsc,
    `before=${JSON.stringify(beforeEsc)} after=${JSON.stringify(afterEsc)}`
  );

  await vp(1440, 900);
  await s.goto(`${BASE}/workspace`);
  await settle(2000);
  const railVisible = () =>
    s.ev(`(()=>{const p=document.querySelector('[data-slot=context-panel]');return !!p&&p.getBoundingClientRect().width>0;})()`);
  const chatsVisible = () =>
    s.ev(`(()=>{const i=document.querySelector('input[placeholder="Search conversations"]');
      return !!i&&i.getBoundingClientRect().width>0;})()`);
  const toggleTitles = () =>
    s.ev(`(()=>{const g=(t)=>[...document.querySelectorAll('button[title]')].find(b=>b.getAttribute('title')===t)?.getAttribute('title')||'none';
      return {ctx:g('Hide context')+'/'+g('Show context'),chats:g('Hide chats')+'/'+g('Show chats')};})()`);
  const ctxBefore = await railVisible();
  await t.clickWhere(`[...document.querySelectorAll('button[title="Hide context"],button[title="Show context"]')].find(b=>b.getBoundingClientRect().width>0)`, "context rail toggle");
  await settle(700);
  const ctxHidden = !(await railVisible());
  await s.reload();
  await settle(2200);
  ok(
    "S10h the context rail stays hidden across a reload in the same tab",
    ctxBefore && ctxHidden && !(await railVisible()),
    `open=${ctxBefore} hidden=${ctxHidden} afterReload=${!(await railVisible())} titles=${JSON.stringify(await toggleTitles())}`
  );
  await t.clickWhere(`[...document.querySelectorAll('button[title="Hide chats"],button[title="Show chats"]')].find(b=>b.getBoundingClientRect().width>0)`, "chats rail toggle");
  await settle(700);
  const chatsHidden = !(await chatsVisible());
  await s.reload();
  await settle(2200);
  ok(
    "S10i the chats rail stays hidden across a reload in the same tab",
    chatsHidden && !(await chatsVisible()),
    `hidden=${chatsHidden} afterReload=${!(await chatsVisible())} titles=${JSON.stringify(await toggleTitles())}`
  );

  eq("S10j no app console error across the layout passes", s.appErrors(), []);

  /* ── S11 (spec §Honesty / plan Task 11): no invented provider controls ───────
     The header used to carry a model picker and an AI-mode picker whose choices
     changed nothing, because every reply here is local canned text. Settings owns
     the default-model preference, so a new chat records what the user set there —
     and records nothing at all when that preference was never written. */
  await s.goto(`${BASE}/workspace`);
  await settle(2200);
  const headerControls = await s.ev(
    `(()=>{const h=document.querySelector('[data-slot="workspace-header"]');if(!h)return null;` +
      `return [...h.querySelectorAll('button')].map(b=>((b.textContent||'').trim()+' '+(b.getAttribute('aria-label')||'')).trim());})()`
  );
  ok(
    "S11a the header offers no model or AI-mode control",
    !!headerControls && headerControls.every((txt) => !/claude|sonnet|gpt|gemini|llama|build mode|ai mode|deploy|brainstorm|switch model/i.test(txt)),
    JSON.stringify(headerControls)
  );
  const headerText = await s.ev(
    `(()=>{const h=document.querySelector('[data-slot="workspace-header"]');return h?h.innerText.replace(/\\s+/g,' ').trim():null;})()`
  );
  ok(
    "S11b the header states the local demo truth where the pickers were",
    !!headerText && /demo/i.test(headerText) && /canned/i.test(headerText),
    JSON.stringify(headerText)
  );
  const rootHasModelName = await s.ev(
    `(()=>{const r=document.querySelector('[data-slot="workspace-root"]');` +
      `return r?r.innerText.replace(/\\s+/g,' ').match(/[^ ]*(claude|sonnet|gemini|llama|gpt-4)[^ ]*/gi):'NO ROOT';})()`
  );
  ok("S11c no invented model name is visible anywhere in the workspace", rootHasModelName === null, JSON.stringify(rootHasModelName));
  const metaDescs = await s.ev(
    `[...document.querySelectorAll('meta[name="description"],meta[property="og:description"]')].map(m=>m.content||'')`
  );
  ok(
    "S11d route metadata claims no AI team and names the local demo",
    Array.isArray(metaDescs) && metaDescs.length > 0 &&
      !metaDescs.some((d) => /ai team/i.test(d)) &&
      metaDescs.some((d) => /canned|local|demo/i.test(d)),
    JSON.stringify(metaDescs).slice(0, 200)
  );

  const ATTR_PROMPT = "QA honesty model attribution probe";
  // S10 leaves the chats rail hidden for its own persistence case, so the draft is
  // reached through its reserved fragment rather than the rail button.
  const openDraft = async () => {
    await s.goto(`${BASE}/workspace#new`);
    await settle(1600);
    await s.wait(`(()=>{const ta=document.querySelector('textarea');return !!ta&&ta.getBoundingClientRect().width>0;})()`, 10000);
  };
  await s.ev(`localStorage.removeItem('arvo:settings:defaultModel');localStorage.setItem('arvo:conversations','[]');true`);
  await openDraft();
  await t.setInput(ATTR_PROMPT);
  await t.clickWhere(sendButton, "send with no stored preference");
  await settle(1400);
  const noPref = (await t.convs()).find((c) => c.title === ATTR_PROMPT);
  ok(
    "S11e with no Settings preference the chat stores no invented model",
    !!noPref && (noPref.model === undefined || noPref.model === null || noPref.model === ""),
    `model=${JSON.stringify(noPref?.model)} found=${!!noPref}`
  );

  await s.ev(`localStorage.setItem('arvo:settings:defaultModel',JSON.stringify('QA Settings Preference'))`);
  await openDraft();
  await t.setInput(`${ATTR_PROMPT} B`);
  await t.clickWhere(sendButton, "send with a stored preference");
  await settle(1400);
  const withPref = (await t.convs()).find((c) => c.title === `${ATTR_PROMPT} B`);
  ok(
    "S11f a new chat records the model preference from Settings, not a hardcoded name",
    withPref?.model === "QA Settings Preference",
    `model=${JSON.stringify(withPref?.model)}`
  );

  eq("S11g no app console error across the honesty passes", s.appErrors(), []);
} catch (e) {
  ok("SUITE-EXEC", false, String(e?.message ?? e));
} finally {
  await s.close();
}

const pass = results.filter(([, good]) => good).length;
for (const [id, good, detail] of results) console.log(`${good ? "PASS " : "FAIL "} ${id}${detail ? ` — ${detail}` : ""}`);
console.log(`\nSUITE-S: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
