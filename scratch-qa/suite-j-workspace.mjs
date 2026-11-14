// Suite J — programme B2: Workspace dialogs, unsent-input safety, honest message actions.
// Defects this pins:
//   rename used window.prompt; delete destroyed a chat with no confirmation;
//   one composer buffer shared across chats (a draft typed in chat A could be
//   sent into chat B); Copy/Share/Export claimed success without doing the work;
//   Regenerate appended a duplicate user message; unsupported voice input was an
//   enabled button.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };

const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();

const settle = (ms = 1800) => new Promise((r) => setTimeout(r, ms));
const cleanErrs = () => s.appErrors();
const convs = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]')`);
const byId = async (id) => (await convs()).find((c) => c.id === id);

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

// Chat rows live in the workspace left pane (inside <main>).
const leafW = (text) => `(function(){
  const snap = document.evaluate('//*[contains(text(), ' + ${JSON.stringify(JSON.stringify(text))} + ')]', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu],[role=alertdialog]')) return el;
  }
  return null;})()`;

const menuReady = () => s.ev(`(()=>{const els=[...document.querySelectorAll('[role=menuitem]')]
  .filter(e=>e.getBoundingClientRect().width>0);
  return els.length>=3 && /Rename/.test(els.map(e=>e.textContent).join(' '));})()`);

const openCtxOn = async (text) => {
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
  const pt = await at(leafW(text), `leaf "${text}"`);
  for (let attempt = 0; attempt < 5; attempt++) {
    await s.ev(`(function(){const el=document.elementFromPoint(${pt.x},${pt.y});
      if(!el) return false;
      el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:2,buttons:2,clientX:${pt.x},clientY:${pt.y},pointerType:'mouse'}));
      el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:${pt.x},clientY:${pt.y}}));
      return true;})()`);
    await new Promise((r) => setTimeout(r, 1200));
    if (await menuReady().catch(() => false)) return;
  }
  throw new Error(`context menu never opened on "${text}"`);
};

const clickMenu = async (exact) => {
  await clickWhere(menuItem(exact), `menu "${exact}"`);
  await s.wait(`(()=>![...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000);
};

const roleEl = (role) => `document.querySelector('[role=${JSON.stringify(role)}]')`;
const sheet = (role = "dialog") => roleEl(role);
const sheetText = (role = "dialog") => s.ev(`(${roleEl(role)})?.innerText ?? ''`);
const composerVal = () => s.ev(`document.querySelector('textarea')?.value ?? null`);
/** The text field inside the open dialog (rename uses a Dialog, delete an AlertDialog). */
const dlgInput = () => `(${roleEl("dialog")})?.querySelector('input,textarea') ?? null`;
/** Sonner toasts stack and live ~4s, so an assertion about one action's toast is
 *  only sound against what that action added: snapshot the visible texts, then
 *  read the difference. A leftover from the previous step can neither satisfy it
 *  nor hide a genuine second toast. */
const toastSet = () => s.ev(`(()=>[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent.trim()))()`);
const freshToasts = async (before, ms = 4000) => {
  const deadline = Date.now() + ms;
  for (;;) {
    const fresh = (await toastSet().catch(() => [])).filter((t) => !before.includes(t));
    if (fresh.length) return fresh;
    if (Date.now() > deadline) return [];
    await new Promise((r) => setTimeout(r, 120));
  }
};

const setInput = async (sel, val) => {
  await s.wait(`(()=>!!(${sel}))()`, 6000);
  await s.ev(`window.__qa.setInput(${sel},${JSON.stringify(val)})`);
};

const sendInComposer = async (text) => {
  await settle();
  await setInput("document.querySelector('textarea')", text);
  await clickWhere(`[...document.querySelectorAll('button')].find(b=>b.querySelector('svg.lucide-send') && !b.disabled && b.getBoundingClientRect().width>0)`, "Send button");
};

const awaitReply = async (chatId, waitMs = 25000) => {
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

/** Real clipboard + download capture, so "copied"/"exported" claims can be verified.
 *  The MutationObserver matters for the clipboard checks: sonner mounts a toast only
 *  when the action's promise settles, so a text seen in the region is evidence the
 *  toast really rendered, while an empty region alone cannot tell a finished toast
 *  from one that has not mounted yet. */
const installStubs = () => s.ev(`(()=>{
  window.__qa.clip = [];
  window.__qa.clipFail = false;
  window.__qa.toastSeen = [];
  if (!window.__qaToastWatch) {
    window.__qaToastWatch = new MutationObserver(() => {
      [...document.querySelectorAll('[data-sonner-toast]')].forEach((t) => {
        const txt = (t.textContent || '').trim();
        if (txt && window.__qa.toastSeen.indexOf(txt) < 0) window.__qa.toastSeen.push(txt);
      });
    });
    window.__qaToastWatch.observe(document.body, { childList: true, subtree: true });
  }
  const realWrite = navigator.clipboard ? navigator.clipboard.writeText.bind(navigator.clipboard) : null;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: (t) => {
      if (window.__qa.clipFail) return Promise.reject(new Error('blocked'));
      window.__qa.clip.push(t);
      return realWrite ? realWrite(t).catch(() => {}) : Promise.resolve();
    },
  }});
  window.__qa.dl = { blobs: [], clicks: [] };
  URL.createObjectURL = (b) => { window.__qa.dl.blobs.push(b); return 'blob:qa/' + window.__qa.dl.blobs.length; };
  URL.revokeObjectURL = () => {};
  const realClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) window.__qa.dl.clicks.push({ href: this.href, name: this.download });
    else realClick.call(this);
  };
  window.prompt = () => { window.__qa.promptUsed = true; return null; };
  return true;})()`);

const ALPHA = "QA J Alpha thread";
const BETA = "QA J Beta thread";
const DRAFT = "unsent draft that belongs to Alpha";

try {
  await s.ev(`localStorage.removeItem('arvo:project-registry'); localStorage.removeItem('arvo:conversations'); true`);
  await s.goto(`${BASE}/workspace`);
  await settle();
  s.consoleErrors.length = 0;
  await installStubs();

  // ── J11: the artifact panel's Copy/Download really do the thing ──
  // The roadmap sample chat owns the seed document artifact, and the rail opens
  // on the pinned sample, so the chat carrying it is selected first.
  await clickWhere(`(()=>{const el=${leafW("Turn this quarter into a six-week roadmap")}; return el?.closest('button') ?? el;})()`, "roadmap sample chat");
  await clickWhere(`(()=>{const el=${leafW("Six-week roadmap")}; return el?.closest('button') ?? el;})()`, "artifact card");
  const panelOpen = await s.wait(`(()=>[...document.querySelectorAll('h3')].some(x=>/Six-week roadmap/.test(x.textContent)&&x.getBoundingClientRect().width>0))()`, 5000).catch(() => false);
  ok("J11a artifact card opens the panel", !!panelOpen);
  ok("J11a artifact card opens the panel", !!panelOpen);
  await s.ev(`window.__qa.clip = []; window.__qa.dl = { blobs: [], clicks: [] }; true`);
  // Icon-only controls need accessible names before they can be driven at all.
  const panelCopySel = `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && /^copy artifact$/i.test(b.title||''))`;
  const panelDlSel = `[...document.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && /^(download|export) artifact$/i.test(b.title||''))`;
  const namedActions = await s.ev(`!!(${panelCopySel}) && !!(${panelDlSel})`);
  ok("J11b artifact actions are named controls", namedActions, `copy=${await s.ev(`!!(${panelCopySel})`)} download=${await s.ev(`!!(${panelDlSel})`)}`);
  if (namedActions) {
    await clickWhere(panelCopySel, "panel Copy");
    ok("J11c panel copy writes the artifact body", await s.wait(`(()=>window.__qa.clip[0]?.includes('Five interviews with teams running the workflow') ?? false)()`, 4000).catch(() => false));
    await clickWhere(panelDlSel, "panel Download");
    const dlName = await s.ev(`window.__qa.dl.clicks[0]?.name ?? ''`);
    const panelBody = await s.ev(`(async()=>{const b=window.__qa.dl.blobs[0]; return b? await b.text() : '';})()`);
    ok("J11d panel download emits a real markdown file", /.*\.md$/.test(dlName) && panelBody.includes("## Discovery"), `name=${dlName}`);
  } else {
    ok("J11c panel copy writes the artifact body", false, "no named copy control");
    ok("J11d panel download emits a real markdown file", false, "no named download control");
  }
  // Fresh mount so the artifact panel can't overlap the chat-level checks;
  // a navigation drops the stubs, so they go back in.
  await s.goto(`${BASE}/workspace`);
  await settle();
  await installStubs();

  // ── Fixture: two chats, each with a completed exchange ───────────
  await clickWhere(btn("New chat", true), "New chat button");
  await sendInComposer(ALPHA);
  const alpha = (await convs()).find((c) => (c.messages ?? []).some((m) => m.content === ALPHA));
  ok("J0a alpha chat created", !!alpha?.id, alpha?.id ?? "none");
  await awaitReply(alpha.id);

  await clickWhere(btn("New chat", true), "New chat button");
  await sendInComposer(BETA);
  const beta = (await convs()).find((c) => (c.messages ?? []).some((m) => m.content === BETA));
  ok("J0b beta chat created", !!beta?.id, beta?.id ?? "none");
  await awaitReply(beta.id);

  // ── J1: unsent input belongs to one conversation ─────────────────
  await clickWhere(leafW(ALPHA), "alpha row");
  await settle(800);
  await setInput("document.querySelector('textarea')", DRAFT);
  await clickWhere(leafW(BETA), "beta row");
  await settle(800);
  const leakVal = await composerVal();
  ok("J1a draft does not leak into another chat", leakVal === "", `composer="${leakVal}"`);
  await clickWhere(leafW(ALPHA), "alpha row again");
  await settle(800);
  ok("J1b own draft restored when returning", (await composerVal()) === DRAFT, `composer="${await composerVal()}"`);
  await clickWhere(leafW(BETA), "beta row");
  await settle(800);
  await sendInComposer("beta-only message");
  const betaAfter = await byId(beta.id);
  ok("J1c other chat's draft never sent", !(betaAfter?.messages ?? []).some((m) => m.content.includes(DRAFT)),
    JSON.stringify((betaAfter?.messages ?? []).map((m) => m.content.slice(0, 30))));
  await awaitReply(beta.id);
  await clickWhere(leafW(ALPHA), "alpha row");
  await settle(800);
  ok("J1d draft survives another send", (await composerVal()) === DRAFT, `composer="${await composerVal()}"`);
  await setInput("document.querySelector('textarea')", "");

  // ── J2: rename is a real dialog ──────────────────────────────────
  await openCtxOn(ALPHA);
  await clickMenu("Rename");
  const renamedOpen = await s.wait(`(()=>!!(${sheet("dialog")}))()`, 3000).catch(() => false);
  ok("J2a rename opens a dialog, not a native prompt", renamedOpen && !(await s.ev("!!window.__qa.promptUsed")));
  // The fixture chat's title is derived from its first prompt (Workspace V1), so
  // the prefill is asserted against that stored title rather than the old fixed
  // "New chat" record the click used to write.
  ok("J2b dialog prefills the current title",
    await s.wait(`(()=>{const i=${dlgInput()}; return !!i && i.value===${JSON.stringify(alpha.title)};})()`, 3000).catch(() => false),
    `${await s.ev(`(${dlgInput()})?.value ?? 'no input'`)} (title: ${alpha.title})`);
  await setInput(dlgInput(), "QA Alpha Renamed");
  await clickWhere(btn("Save"), "Save (rename)");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 5000);
  ok("J2c rename persisted", (await byId(alpha.id))?.title === "QA Alpha Renamed", (await byId(alpha.id))?.title ?? "?");

  await openCtxOn("QA Alpha Renamed");
  await clickMenu("Rename");
  await s.wait(`(()=>!!(${sheet("dialog")}))()`, 4000);
  await setInput(dlgInput(), "Should Not Stick");
  await clickWhere(btn("Cancel"), "Cancel (rename)");
  await s.wait(`(()=>!document.querySelector('[role=dialog]'))()`, 5000);
  ok("J2d cancel leaves the title alone", (await byId(alpha.id))?.title === "QA Alpha Renamed", (await byId(alpha.id))?.title ?? "?");

  // ── J3: delete asks first, then really deletes ───────────────────
  await openCtxOn("QA Alpha Renamed");
  await clickMenu("Delete");
  const confirmOpen = await s.wait(`(()=>!!(${sheet("alertdialog")}))()`, 3000).catch(() => false);
  const cText = await sheetText("alertdialog");
  ok("J3a delete asks for confirmation", confirmOpen, cText.slice(0, 120));
  ok("J3b nothing destroyed on cancel", await (async () => {
    await clickWhere(btn("Cancel"), "Cancel (delete)");
    await s.wait(`(()=>!document.querySelector('[role=alertdialog]'))()`, 5000);
    return !!(await byId(alpha.id));
  })());
  await openCtxOn("QA Alpha Renamed");
  await clickMenu("Delete");
  await s.wait(`(()=>!!(${sheet("alertdialog")}))()`, 4000);
  await clickWhere(`[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/delete/i.test(b.textContent))`, "confirm delete chat");
  const gone = await s.wait(`(()=>!(JSON.parse(localStorage.getItem('arvo:conversations')||'[]').some(c=>c.id===${JSON.stringify(alpha.id)})))()`, 6000).catch(() => false);
  ok("J3c confirm deletes the chat", !!gone);
  await s.reload();
  ok("J3d stays deleted after reload", !(await byId(alpha.id)));
  await installStubs();

  // ── J4: copy tells the truth about the clipboard ─────────────────
  // Beta's row preview is now its latest message.
  await clickWhere(leafW("beta-only message"), "beta row");
  await settle(1200);
  await s.ev(`window.__qa.clip = []; window.__qa.clipFail = false; window.__qa.toastSeen = []; true`);
  await clickWhere(`[...document.querySelectorAll('button[title="Copy"]')].find(b=>b.getBoundingClientRect().width>0)`, "Copy action");
  ok("J4a copy writes the reply text", await s.wait(`(()=>window.__qa.clip.length>0 && window.__qa.clip[0].length>5)()`, 4000).catch(() => false),
    (await s.ev("window.__qa.clip[0] ?? ''")).slice(0, 60));
  // J4a's success toast is emitted after writeText() settles, so it can mount
  // seconds after the stub has already recorded the write — i.e. after a baseline
  // snapshotted right here. Diffing against such a baseline files the previous
  // click's "Copied to clipboard" as a toast the blocked click produced, which is
  // the false failure J4b used to report under load. So the measurement waits for
  // an observable precondition instead: the success toast has been seen by the
  // recorder (proof it came and not merely has not arrived yet) and the region is
  // now empty. Only then is the baseline taken, and the precondition is part of
  // what the assertion claims rather than an unverified assumption.
  await s.ev(`window.__qa.clipFail = true; window.__qa.clip = []; true`);
  const stubArmed = await s.ev(`(()=>window.__qa.clipFail === true)()`);
  const drained = await s.wait(`(()=>window.__qa.toastSeen.indexOf('Copied to clipboard') > -1
    && document.querySelectorAll('[data-sonner-toast]').length === 0)()`, 15000, 100).catch(() => false);
  const toastBaseline = await toastSet();
  await clickWhere(`[...document.querySelectorAll('button[title="Copy"]')].find(b=>b.getBoundingClientRect().width>0)`, "Copy action (blocked)");
  const copyToast = (await freshToasts(toastBaseline)).join(" | ");
  ok("J4b blocked clipboard never claims success",
    !!copyToast && !/Copied/i.test(copyToast) && /couldn|failed|blocked|not available/i.test(copyToast) &&
      !!drained && toastBaseline.length === 0 && !!stubArmed,
    `fresh="${copyToast.slice(0, 52)}" | measured against a drained region: ` +
      `saw prior success=${drained === true} baseline empty=${toastBaseline.length === 0} stub armed=${stubArmed === true}`);
  await s.ev(`window.__qa.clipFail = false; true`);

  // ── J5: export really downloads a file ───────────────────────────
  await s.ev(`window.__qa.dl = { blobs: [], clicks: [] }; true`);
  await clickWhere(`[...document.querySelectorAll('button[title="Export this message as Markdown"]')].find(b=>b.getBoundingClientRect().width>0)`, "Export action");
  const exported = await s.wait(`(()=>window.__qa.dl.blobs.length>0 && window.__qa.dl.clicks.length>0)()`, 4000).catch(() => false);
  const dlName = await s.ev(`window.__qa.dl.clicks[0]?.name ?? ''`);
  const dlBody = await s.ev(`(async()=>{const b=window.__qa.dl.blobs[0]; return b? await b.text() : '';})()`);
  const replyBody = (await byId(beta.id))?.messages?.find((m) => m.role === "assistant")?.content ?? "";
  ok("J5a export produces a real markdown download", !!exported && /\.md$/.test(dlName), dlName);
  ok("J5b download body is the reply text", dlBody.includes(replyBody.slice(0, 40)), `${dlBody.slice(0, 50)} / ${replyBody.slice(0, 50)}`);

  // ── J6: the chat link really selects this chat ───────────────────
  // Renamed from "Share": the control copies a deep link to the whole chat, so the
  // label has to say that rather than imply the message itself is shareable.
  await s.ev(`window.__qa.clip = []; true`);
  await clickWhere(`[...document.querySelectorAll('button[title="Open link to this chat"]')].find(b=>b.getBoundingClientRect().width>0)`, "Chat link action");
  const shareLink = await s.wait(`(()=>window.__qa.clip[0] ?? '')()`, 4000).catch(() => "");
  ok("J6a the chat-link action copies a deep link to this chat", new RegExp(`#${beta.id.slice(0, 8)}`).test(shareLink), shareLink.slice(0, 120));

  // ── J7: Regenerate is retired, not merely hidden (Feature 003 D6) ─
  // A canned reply cannot vary, so the button would be a control that pretends.
  // What replaces it is the row the spec does keep: five actions that each do
  // something real, plus attribution printed next to the text they belong to.
  const regen = await s.ev(`(()=>[...document.querySelectorAll('button')]
    .filter(b=>/regenerate/i.test(b.title||'')||/regenerate/i.test(b.textContent||'')).length)()`);
  ok("J7a no regenerate control survives on the thread", regen === 0, `count=${regen}`);
  const row = await s.ev(`(()=>{const g=[...document.querySelectorAll('main [aria-label="Message actions"]')].pop();
    return g?[...g.querySelectorAll('button')].map(b=>b.title):null;})()`);
  ok("J7b the reply row is exactly the five real actions",
    !!row && row.join(",") === "Copy,Like,Dislike,Export this message as Markdown,Open link to this chat",
    JSON.stringify(row));
  const attribution = await s.ev(`(()=>{const m=[...document.querySelectorAll('main [aria-label="Demo reply"]')].pop();
    return m?m.textContent.replace(/\\s+/g,' ').trim():null;})()`);
  ok("J7c each reply carries its own inline demo attribution", /demo/i.test(String(attribution)) &&
    /canned|no model/i.test(String(attribution)), JSON.stringify(attribution));

  // ── J8: attachments are removed, not merely hidden ───────────────
  // Feature 003 D2 retires the paperclip, the dropzone and the chips, because
  // Knowledge ingestion cannot yet read a stored file. These three replace the old
  // attach-then-send pair: the contract being tested is now that nothing pretends.
  const dropped = await s.ev(`(()=>{const el=document.querySelector('textarea')?.closest('div');
    if(!el) return false;
    const dt=new DataTransfer(); dt.items.add(new File(['qa attachment'],'notes.txt',{type:'text/plain'}));
    el.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));
    return true;})()`);
  await settle(300);
  ok("J8a a dropped file is inert — no chip reaches the screen",
    dropped && !(await s.ev(`(()=>/notes\\.txt/.test(document.body.innerText))()`)));
  ok("J8b no file input or attach control remains",
    !(await s.ev(`(()=>!!document.querySelector('input[type=file],[title*="ttach" i],[aria-label*="ttach" i]'))()`)));
  ok("J8c no stored message carries an attachments field",
    !(await s.ev(`(()=>JSON.parse(localStorage.getItem('arvo:conversations')||'[]').some(c=>(c.messages||[]).some(m=>m.attachments)))()`)));

  // ── J9: unsupported actions are marked unavailable ───────────────
  const voice = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/voice/i.test(x.title||''));
    return b?{disabled:b.disabled,title:b.title}:null;})()`);
  ok("J9a voice input marked unavailable, not enabled", !!voice && voice.disabled === true && /not available|unavailable/i.test(voice.title), JSON.stringify(voice));

  // The sidebar promises ⌘N; the shortcut has to actually exist. Under the draft
  // contract "exist" means it lands on the reserved fragment — writing a record
  // on a shortcut press is exactly what Workspace V1 removed.
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "n", code: "KeyN", windowsVirtualKeyCode: 78, modifiers: 2, text: "n" });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "n", code: "KeyN", windowsVirtualKeyCode: 78, modifiers: 2 });
  ok("J9b the advertised New chat shortcut reaches the draft", await s.wait(`(()=>location.hash==='#new')()`, 5000).catch(() => false),
    await s.ev("location.hash"));

  // ── J11: the delete confirmation states exactly what it destroys ──
  // Three fixture chats differing only in message count, so the copy is checked
  // at the singular/plural boundary. Nothing is deleted here: every dialog is
  // cancelled, and the wording — not the DOM shape — is what is asserted.
  const DEL = [["qa-del-0", "QA Delete Zero", 0], ["qa-del-1", "QA Delete One", 1], ["qa-del-3", "QA Delete Three", 3]];
  const delMsgs = (n) => Array.from({ length: n }, (_, i) => ({
    id: `qa-del-m${i}`,
    role: i % 2 === 0 ? "user" : "assistant",
    content: `QA delete fixture message ${i + 1}`,
    createdAt: new Date().toISOString(),
  }));
  const delFixtures = DEL.map(([id, title, n]) => ({
    id, title, pinned: false, archived: false, bucket: "today",
    updatedAt: new Date().toISOString(), createdAt: new Date().toISOString(),
    project: "Arvo Platform", messages: delMsgs(n),
  }));
  await s.ev(`(()=>{const cs=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
    for(const f of ${JSON.stringify(delFixtures)}) if(!cs.some(c=>c.id===f.id)) cs.unshift(f);
    localStorage.setItem('arvo:conversations', JSON.stringify(cs));
    const rev=Number(localStorage.getItem('arvo:conversations:rev')||'0');
    localStorage.setItem('arvo:conversations:rev', JSON.stringify(rev+1));
    return cs.length;})()`);
  await s.reload();
  await s.wait(`(()=>/QA Delete Zero/.test(document.body.innerText))()`, 25000).catch(() => false);

  for (const [id, title, n] of DEL) {
    await openCtxOn(title);
    await clickMenu("Delete");
    const opened = await s.wait(`(()=>!!(${sheet("alertdialog")}))()`, 4000).catch(() => false);
    const txt = (await sheetText("alertdialog")).replace(/\s+/g, " ");
    // The singular form must not carry an "s" and the plural must, so the count
    // and the noun are checked together — `3 message\b` never matches "3 messages".
    const countClaim = n === 0
      ? !/\d+ message/.test(txt)
      : new RegExp(`(^|[^0-9])${n} message${n === 1 ? "(?!s)" : "s\\b"}`).test(txt);
    ok(`J11a${n} the dialog names this chat and its real message count`,
      opened && txt.includes(title) && countClaim, `open=${opened} text="${txt.slice(0, 150)}"`);
    const sentence = n === 0
      ? "This chat is removed permanently from this browser. This cannot be undone."
      : `This chat and its ${n} message${n === 1 ? "" : "s"} ${n === 1 ? "is" : "are"} removed permanently from this browser. This cannot be undone.`;
    ok(`J11b${n} the copy agrees with the count and states permanent, local-only loss`,
      txt.includes(sentence), `expected="${sentence}"`);
    await clickWhere(btn("Cancel"), `Cancel (delete ${title})`);
    await s.wait(`(()=>!document.querySelector('[role=alertdialog]'))()`, 5000).catch(() => false);
    ok(`J11c${n} cancelling leaves the chat and its ${n} message(s) intact`, !!(await byId(id)),
      (await byId(id))?.title ?? "chat missing");
  }

  await s.ev(`(()=>{const cs=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
    const kept=cs.filter(c=>!/^qa-del-/.test(c.id));
    localStorage.setItem('arvo:conversations', JSON.stringify(kept));
    const rev=Number(localStorage.getItem('arvo:conversations:rev')||'0');
    localStorage.setItem('arvo:conversations:rev', JSON.stringify(rev+1));
    return kept.length;})()`);

  ok("J10 zero console errors", cleanErrs().length === 0, cleanErrs().slice(0, 1).join("").replace(/\s+/g, " ").slice(0, 300));
} catch (e) {
  ok("SUITE-EXEC", false, String(e).slice(0, 300));
  console.log("DEBUG url=", await s.ev("location.href").catch(() => "?"));
  console.log("DEBUG errs=", JSON.stringify(cleanErrs().slice(0, 2)).slice(0, 400));
  console.log("DEBUG body=", (await s.ev("document.body.innerText").catch(() => "")).slice(0, 400));
}

for (const [id, pass, detail] of results) console.log(`${pass ? "PASS" : "FAIL"} ${id}${detail ? ` :: ${String(detail).replace(/\s+/g, " ").slice(0, 160)}` : ""}`);
const failed = results.filter(([, p]) => !p).length;
console.log(`SUITE-J: ${results.length - failed}/${results.length} pass`);
await s.close();
process.exit(failed ? 1 : 0);
