import { Session } from "./cdp.mjs";
const BASE = "http://127.0.0.1:8080";
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
const probe = (s) => s.ev(`(()=>{const ta=document.querySelector('textarea');const r=ta?ta.getBoundingClientRect():null;
  const ws=[...document.querySelectorAll('div')].find(d=>String(d.className).includes('h-[calc(100vh'));
  const chain=[]; let e=ws; while(e&&e!==document.body){const st=getComputedStyle(e);chain.push({cls:String(e.className).slice(0,34),oy:st.overflowY,h:e.clientHeight,sh:e.scrollHeight});e=e.parentElement;}
  return {scrollY:Math.round(window.scrollY), deSh:document.documentElement.scrollHeight, ih:window.innerHeight,
    wsRect:ws?{top:Math.round(ws.getBoundingClientRect().top),bottom:Math.round(ws.getBoundingClientRect().bottom)}:null,
    comp:r?{top:Math.round(r.top),bottom:Math.round(r.bottom)}:null, chain};})()`);
const a = await Session.create(`${BASE}/projects/p1/workspace`);
await a.injectHelpers();
console.log("ENTRY_DIRECT", JSON.stringify(await probe(a), null, 1));
await a.close();
const b = await Session.create(`${BASE}/workspace`);
await b.injectHelpers();
await b.goto(`${BASE}/projects/p1/workspace`); await settle(2600);
console.log("ENTRY_VIA_GLOBAL", JSON.stringify(await probe(b), null, 1));
await b.close();
