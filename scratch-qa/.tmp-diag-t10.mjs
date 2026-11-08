import { Session } from "./cdp.mjs";
const s = await Session.create("http://127.0.0.1:8080/projects/p1/workspace");
await s.injectHelpers();
const out = await s.ev(`(()=>{const ta=document.querySelector('textarea');const r=ta?ta.getBoundingClientRect():null;
  const scrollers=[...document.querySelectorAll('body *')].filter(e=>e.scrollHeight>e.clientHeight+4).slice(0,10)
    .map(e=>({cls:String(e.className).slice(0,50),sh:e.scrollHeight,ch:e.clientHeight,ov:getComputedStyle(e).overflowY}));
  const ws=[...document.querySelectorAll('div')].filter(d=>String(d.className).includes('h-[calc(100vh'));
  return {ih:window.innerHeight, deSh:document.documentElement.scrollHeight, bodySh:document.body.scrollHeight,
    comp:r?{top:Math.round(r.top),bottom:Math.round(r.bottom)}:null,
    ws:ws.map(w=>({cls:String(w.className).slice(0,60),top:Math.round(w.getBoundingClientRect().top),h:Math.round(w.getBoundingClientRect().height)})),
    scrollers};})()`);
console.log(JSON.stringify(out,null,1));
await s.close();
