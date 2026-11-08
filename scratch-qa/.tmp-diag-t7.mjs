// Diagnostic (assertion-free): what does a trusted Shift+Enter / Enter actually do
// to the composer, and which buttons does an empty thread offer? Prints, asserts nothing.
import { Session } from "./cdp.mjs";

const BASE = "http://127.0.0.1:8080";
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
const show = (label, v) =>
  console.log(`\n=== ${label} ===\n${typeof v === "string" ? v : JSON.stringify(v, null, 1)}`);

const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
await settle();
await s.ev(`localStorage.clear(); sessionStorage.clear(); true`);
await s.goto(`${BASE}/workspace`);
await settle();

const composerVal = () => s.ev(`document.querySelector('textarea')?.value ?? null`);
const focused = () => s.ev(`(()=>{const a=document.activeElement;return a?{tag:a.tagName,label:a.getAttribute('aria-label'),ph:a.getAttribute('placeholder')}:null;})()`);
const convCount = () => s.ev(`JSON.parse(localStorage.getItem('arvo:conversations')||'[]').length`);

const key = async (modifiers, withText = true) => {
  const text = withText ? "\r" : undefined;
  await s.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, modifiers, ...(text ? { text } : {}) });
  await s.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, modifiers });
};

show("new chat button present", await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>0&&x.textContent.trim()==='New chat');return !!b;})()`));
await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>0&&x.textContent.trim()==='New chat');b?.click();return true;})()`);
await settle(900);
show("chats after New chat", await convCount());
show("buttons inside main after New chat", await s.ev(
  `(()=>{const m=document.querySelector('main');if(!m)return null;
    return [...m.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0)
      .map(b=>b.textContent.replace(/\\s+/g,' ').trim().slice(0,70)).slice(0,40);})()`
));
show("main text (first 400)", await s.ev(`(()=>{const m=document.querySelector('main');return m?m.innerText.replace(/\\s+/g,' ').slice(0,400):null;})()`));

// example click
await s.ev(`(()=>{const m=document.querySelector('main');
  const b=[...m.querySelectorAll('button')].find(x=>x.getBoundingClientRect().width>0&&/milestone/i.test(x.textContent||''));
  b?.click();return !!b;})()`);
await settle(700);
show("composer after example click", await composerVal());
show("chats after example click", await convCount());

// keyboard: focus the textarea, then Shift+Enter
await s.ev(`document.querySelector('textarea')?.focus()`);
show("focus before keys", await focused());
await s.ev(`window.__qa.setInput(document.querySelector('textarea'),'line one')`);
await settle(400);
show("value after setInput", await composerVal());
await key(8);
await settle(600);
show("value after Shift+Enter (modifiers=8)", await s.ev(`JSON.stringify(document.querySelector('textarea')?.value)`));
show("focus after Shift+Enter", await focused());
// plain Enter
await s.ev(`window.__qa.setInput(document.querySelector('textarea'),'line one')`);
await settle(300);
await key(0);
await settle(2000);
show("value after Enter", await composerVal());
show("chats after Enter", await convCount());
show("messages after Enter", await s.ev(`(()=>{const c=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
  return c.map(x=>({t:x.title.slice(0,20),m:(x.messages||[]).map(q=>q.role[0]+':'+JSON.stringify((q.content||'').slice(0,24)))}));})()`));
show("app console errors", s.appErrors());
await s.close();
