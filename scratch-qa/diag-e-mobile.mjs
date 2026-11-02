// Diagnostic: does a cleared profile re-adopt the seed content the mobile suite
// needs (a seeded project card, an illustrative notification row, agent rows)?
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/agents`);
await s.injectHelpers();
const settle = (ms = 2500) => new Promise((r) => setTimeout(r, ms));

await s.ev(`localStorage.clear(); true`);
await s.reload(); await settle();
await s.mobile(true);

await s.goto(`${BASE}/projects`); await settle();
console.log("registry after clear:", await s.ev(`(()=>{
  const reg=JSON.parse(localStorage.getItem('arvo:project-registry')||'{}');
  return {projects:(reg.projects||[]).map(p=>({name:p.name,agents:(p.agents||[]).length,tasks:(p.tasks||[]).length})), universal:(reg.universalAgents||[]).length};})()`));
console.log("E1b card visible:", await s.ev(`(()=>[...document.querySelectorAll('main [class*=rounded]')].some(e=>e.getBoundingClientRect().width>0&&e.innerText.includes('Arvo Platform')))()`));

await s.goto(`${BASE}/agents`); await settle();
console.log("agents DOM:", await s.ev(`(()=>({
  sections:[...document.querySelectorAll('section[aria-label]')].map(x=>({label:x.getAttribute('aria-label'),rowButtons:[...x.querySelectorAll('button[aria-label]')].filter(b=>!/^(Pause|Activate|More actions|Edit|Delete)/.test(b.getAttribute('aria-label'))).length})),
  width0:document.documentElement.scrollWidth-document.documentElement.clientWidth,
}))()`));
const rowSel = `[...document.querySelectorAll('section[aria-label] button[aria-label]')].find(b=>!/^(Pause|Activate|More actions|Edit|Delete)/.test(b.getAttribute('aria-label'))&&b.getBoundingClientRect().width>0)`;
console.log("row found:", await s.ev(`(()=>{const el=(${rowSel});return el?el.getAttribute('aria-label'):null;})()`));

await s.goto(`${BASE}/notifications`); await settle();
console.log("notifications:", await s.ev(`(()=>({
  stored:(JSON.parse(localStorage.getItem('arvo:notifications')||'[]')||[]).length,
  labels:[...document.querySelectorAll('p')].filter(p=>/Illustrative sample|Local activity/.test(p.textContent)&&p.getBoundingClientRect().width>0).map(p=>p.textContent.trim()),
}))()`));

await s.close();
