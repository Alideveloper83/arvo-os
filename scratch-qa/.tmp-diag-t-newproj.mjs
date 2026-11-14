// Diag: why suite T's createProject fixture never sees the dialog.
import { Session } from "./cdp.mjs";
const BASE = "http://127.0.0.1:8080";
const s = await Session.create(`${BASE}/projects`);
await s.injectHelpers();
const settle = (ms = 1000) => new Promise((r) => setTimeout(r, ms));
const ev = (x) => s.ev(x);

console.log("url:", await ev("location.href"));
console.log("hydrated (react props present):", await ev(`(()=>{const k=Object.keys(document.body);return k.some(x=>x.startsWith('__react'))||!!document.querySelector('[data-reactroot]')||Object.keys(document.querySelector('#root')||{}).some(x=>x.startsWith('__react'));})()`));
await settle(2500);
console.log("buttons:", await ev(`[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>t&&t.length<24).slice(0,20)`));
console.log("console errors:", s.appErrors ? s.appErrors() : "n/a");

const rect = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width>0&&e.textContent.trim().includes('New project'));if(!b)return null;const r=b.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),w:r.width};})()`);
console.log("New project rect:", JSON.stringify(rect));
if (rect) {
  for (const type of ["mousePressed", "mouseReleased"])
    await s.send("Input.dispatchMouseEvent", { type, x: rect.x, y: rect.y, button: "left", clickCount: 1 });
  await settle(2000);
  console.log("dialog count:", await ev(`document.querySelectorAll('[role=dialog]').length`));
  console.log("dialog visible:", await ev(`[...document.querySelectorAll('[role=dialog]')].map(d=>({w:d.getBoundingClientRect().width,name:!!d.querySelector('#name')}))`));
  console.log("body dialogs html head:", await ev(`(()=>{const d=document.querySelector('[role=dialog]');return d?d.outerHTML.slice(0,200):'none';})()`));
}
console.log("console errors after:", s.appErrors ? s.appErrors() : "n/a");
await s.close();
