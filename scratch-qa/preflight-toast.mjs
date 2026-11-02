// Scratch: prove the toast/bell overlap at 1440 and 390 BEFORE the fix.
// Uses the fake "Save changes" button (pure toast, no state change) as trigger.
import { writeFileSync } from "node:fs";
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/settings`);
await s.injectHelpers();
const settle = (ms = 2200) => new Promise((r) => setTimeout(r, ms));

const shot = async (name) => {
  const { data } = await s.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(new URL(`./shots/${name}.png`, import.meta.url), Buffer.from(data, "base64"));
  console.log("shot:", name);
};
const rects = () => s.ev(`(()=>{
  const bell=document.querySelector('button[aria-label="Notifications"]');
  const toast=document.querySelector('[data-sonner-toast]');
  const r=(e)=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)};};
  const hit=(a,b)=>a&&b&&!(a.x+a.w<b.x||b.x+b.w<a.x||a.y+a.h<b.y||b.y+b.h<a.y);
  const br=r(bell),tr=r(toast);
  return {bell:br,toast:tr,overlap:hit(br,tr)};})()`);
const clickSave = async () => {
  const pt = await s.ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Save changes/i.test(x.textContent)&&x.getBoundingClientRect().width>0);
    if(!b)return null;const r=b.getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};})()`);
  if (!pt) throw new Error("no Save changes button");
  for (const type of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
};

await settle();
// Desktop
await clickSave();
await s.wait(`(()=>!!document.querySelector('[data-sonner-toast]'))()`, 4000).catch(() => {});
await settle(400);
console.log("1440:", JSON.stringify(await rects()));
await shot("before-toast-bell-1440");

// Mobile 390
await s.mobile(true);
await s.goto(`${BASE}/settings`); await settle();
await clickSave();
await s.wait(`(()=>!!document.querySelector('[data-sonner-toast]'))()`, 4000).catch(() => {});
await settle(400);
console.log("390:", JSON.stringify(await rects()));
await shot("before-toast-bell-390");

await s.close();
