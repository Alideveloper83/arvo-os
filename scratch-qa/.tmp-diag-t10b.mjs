import { Session } from "./cdp.mjs";
const BASE = "http://127.0.0.1:8080";
const settle = (ms = 1200) => new Promise((r) => setTimeout(r, ms));
const s = await Session.create(`${BASE}/workspace`);
await s.injectHelpers();
const fitProbe = () => s.ev(`(()=>{const ta=document.querySelector('textarea'); const r=ta?ta.getBoundingClientRect():null;
  return {sh:document.documentElement.scrollHeight, ih:window.innerHeight,
    compBottom:r?Math.round(r.bottom):null, compTop:r?Math.round(r.top):null};})()`);
const probe = async (url, wait) => { await s.goto(url); await settle(wait); return fitProbe(); };
console.log("global", JSON.stringify(await probe(`${BASE}/workspace`, 2000)));
console.log("project", JSON.stringify(await probe(`${BASE}/projects/p1/workspace`, 2200)));
await s.close();
