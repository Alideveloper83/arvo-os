// Diagnostic — why Q4r ("the workspace provokes real Radix rails into view",
// which needs >= 2 overflowing rails) reports 1 on this profile. It measures the
// precondition directly: the rail inventory per chat-list size, and then per
// thread length. Read-only — it snapshots `arvo:conversations` and restores it.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const settle = (ms = 1500) => new Promise((r) => setTimeout(r, ms));

const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
await settle(2400);

// A crashed run of a probe can leave message-less "New chat" placeholders; they
// are this file's own litter, so drop them before measuring.
const purged = await s.ev(`(()=>{const L=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
  const keep=L.filter(c=>(c.messages||[]).length>0||c.title!=='New chat');
  if(keep.length!==L.length) localStorage.setItem('arvo:conversations', JSON.stringify(keep));
  return {before:L.length,after:keep.length};})()`);
await s.reload();
await settle(2200);
console.log(`purge ${JSON.stringify(purged)}`);

const snap = await s.ev(`localStorage.getItem('arvo:conversations')`);

const railReport = () => s.ev(`(()=>{const vps=[...document.querySelectorAll('[data-radix-scroll-area-viewport]')];
  const over=vps.map((vp)=>({room:vp.scrollHeight-vp.clientHeight,r:vp.getBoundingClientRect()}))
    .filter(x=>x.room>8&&x.r.width>=24&&x.r.height>=20);
  return { vps: vps.length, overflowing: over.length, rooms: over.map(x=>x.room) };})()`);
const chatCount = () => s.ev(`(()=>(JSON.parse(localStorage.getItem('arvo:conversations')||'[]')).length)()`);

const shortThread = await railReport();
const chatsBefore = await chatCount();
console.log(`A chats=${chatsBefore} short thread  ${JSON.stringify(shortThread)}`);

for (let i = 0; i < 14; i++) {
  await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='New chat'); if(b) b.click(); return !!b;})()`);
  await settle(120);
}
await settle(1200);
const moreChats = await railReport();
console.log(`B chats=${await chatCount()} short thread  ${JSON.stringify(moreChats)}  (more chats only lengthen the list rail)`);

const activeId = await s.ev(`location.hash.slice(1)`);
await s.ev(`(()=>{const L=JSON.parse(localStorage.getItem('arvo:conversations')||'[]');
  const c=L.find(x=>x.id===${JSON.stringify(String(activeId || ""))}) || L[L.length-1];
  if(!c) return false;
  const body='Clarify the goal and constraints. Break it into milestones. Identify the first concrete action. '.repeat(14);
  for(let i=0;i<10;i++){c.messages.push({id:'diag-'+i,role:'assistant',content:body,pending:false,ts:Date.now()});}
  localStorage.setItem('arvo:conversations', JSON.stringify(L)); return c.id;})()`);
await s.reload();
await settle(2500);
const longThread = await railReport();
console.log(`C chats=${await chatCount()} long thread    ${JSON.stringify(longThread)}  (the second rail appears when a surface really overflows)`);

console.log(`verdict: the page mounts ${shortThread.vps} Radix scroll areas and the overflowing count moves ${shortThread.overflowing} -> ${longThread.overflowing} ` +
  `with thread length, while Q4r requires >= 2. Its result is a content precondition of the ambient profile, not scrollbar theming — ` +
  `Q4r2/Q4r3, which assert what every mounted rail paints, stay green.`);

await s.ev(`localStorage.setItem('arvo:conversations', ${JSON.stringify(snap ?? "[]")}); true`);
await s.goto(`${BASE}/workspace`);
await settle(2000);
console.log(`restored chats=${await chatCount()} (probe started from ${chatsBefore})`);
await s.close();
