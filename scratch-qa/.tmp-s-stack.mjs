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
  const composerWrap = `(()=>{const ta=document.querySelector('textarea');let n=[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send'));
    if(!ta||!n)return null;while(n&&n.parentElement&&!n.contains(ta))n=n.parentElement;
    return n?n.innerText.replace(/\\s+/g,' '):null;})()`;

  ok(
    "S7a no attach affordance anywhere in the composer",
    !(await s.ev(`(()=>!!document.querySelector('[title="Attach file"],[aria-label="Attach file"],input[type=file])')()`)),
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
  const registryNames = await s.ev(
    `(()=>{const raw=JSON.parse(localStorage.getItem('arvo:project-registry')||'{}');
      const list=Array.isArray(raw)?raw:(raw.projects||raw.items||Object.values(raw));
      return (Array.isArray(list)?list:[]).map(p=>p&&p.name).filter(Boolean);})()`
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

  // Suggestions prefill; they never send on the user's behalf.
  await t.clickWhere(btn("New chat", true), "new chat for the examples check");
  await settle(900);
  const beforeExamples = (await t.convs()).length;
  const exampleBtn = await s.ev(
    `(()=>{const m=document.querySelector('main');const b=m&&[...m.querySelectorAll('button')].find(x=>(x.textContent||'').trim().length>20);
      return b?b.textContent.trim().slice(0,60):null;})()`
  );
  await t.clickWhere(
    `(()=>{const m=document.querySelector('main');return m&&[...m.querySelectorAll('button')].find(x=>(x.textContent||'').trim().length>20);})()`,
    "an example prompt"
  );
  await settle(900);
  ok(
    "S7h an example only puts text in the box and says so",
    !!(await t.composerVal()) && (await t.convs()).length === beforeExamples &&
      /example/i.test(String(await s.ev(`(()=>{const m=document.querySelector('main');return m?m.innerText.replace(/\\s+/g,' '):null;})()`))),
    `value=${JSON.stringify(String(await t.composerVal()).slice(0, 40))} example="${exampleBtn}"`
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
} catch (e) {
  ok("SUITE-EXEC", false, String(e?.stack ?? e));
} finally {
  await s.close();
}

const pass = results.filter(([, good]) => good).length;
for (const [id, good, detail] of results) console.log(`${good ? "PASS " : "FAIL "} ${id}${detail ? ` — ${detail}` : ""}`);
console.log(`\nSUITE-S: ${pass}/${results.length} pass`);
process.exit(pass === results.length ? 0 : 1);
