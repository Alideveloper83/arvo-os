import { Session } from "./cdp.mjs";
const BASE = "http://127.0.0.1:8080";
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const probe = async () => s.ev(`(()=>{const ta=document.querySelector('textarea');const r=ta?ta.getBoundingClientRect():null;
  const ws=[...document.querySelectorAll('div')].filter(d=>String(d.className).includes('h-[calc(100vh'))
    .map(w=>({top:Math.round(w.getBoundingClientRect().top),h:Math.round(w.getBoundingClientRect().height)}));
  return {path:location.pathname, ih:window.innerHeight, sh:document.documentElement.scrollHeight,
    comp:r?{top:Math.round(r.top),bottom:Math.round(r.bottom)}:null, ws,
    shell:!!document.querySelector('nav[aria-label*="project navigation"]')};})()`);
await s.goto(`${BASE}/projects/p1/workspace`); await settle(2400);
console.log("A", JSON.stringify(await probe()));
await settle(2500);
console.log("B", JSON.stringify(await probe()));
await s.reload(); await settle(3000);
console.log("C", JSON.stringify(await probe()));
await s.close();
