// Diagnostic (not a suite): replay suite C's exact C4 sequence — open the header menu on a
// project page, select Integrations (which navigates), then try to open the menu again — and
// print the trigger's aria-expanded/data-state plus live portal counts at every step. This is
// what tells us whether the second click toggles a menu the router already left "open".
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/projects/p1`);
await s.injectHelpers();

const rectOf = (pred) => s.ev(`(()=>{const el=(${pred}); if(!el||el.getBoundingClientRect().width===0) return null;
  const r=el.getBoundingClientRect(); return {x:Math.round(r.x+r.width/2), y:Math.round(r.y+r.height/2)};})()`);
const at = async (pred, what, ms = 8000) => {
  const end = Date.now() + ms;
  for (;;) {
    const pt = await rectOf(pred).catch(() => null);
    if (pt) return pt;
    if (Date.now() > end) throw new Error(`not found: ${what}`);
    await new Promise((r) => setTimeout(r, 150));
  }
};
const clickWhere = async (pred, what, ms = 8000) => {
  const pt = await at(pred, what, ms);
  for (const t of ["mousePressed", "mouseReleased"]) {
    await s.send("Input.dispatchMouseEvent", { type: t, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  }
  return pt;
};
const trig = `document.querySelector('button[aria-label$="project configuration"]')`;
const item = (exact) => `[...document.querySelectorAll('[role=menuitem]')].filter(e=>e.getBoundingClientRect().width>0 && e.textContent.trim().toUpperCase()===${JSON.stringify(exact.toUpperCase())}).pop()`;
const state = (label) => s.ev(`(()=>({
  label: ${JSON.stringify(label)},
  path: location.pathname,
  trigExists: !!(${trig}),
  ariaExpanded: (${trig})?.getAttribute('aria-expanded'),
  trigDataState: (${trig})?.getAttribute('data-state'),
  menuitemNodes: document.querySelectorAll('[role=menuitem]').length,
  menuitemVisible: [...document.querySelectorAll('[role=menuitem]')].filter(e=>e.getBoundingClientRect().width>0).length,
  menuPortals: document.querySelectorAll('[role=menu]').length,
  portalStates: [...document.querySelectorAll('[role=menu]')].map(m=>m.getAttribute('data-state')),
  bodyLen: document.body.innerText.length
}))()`).then((v) => console.log(JSON.stringify(v)));

await s.wait(`(()=>document.querySelectorAll('nav[aria-label$="project navigation"] a').length>0)()`, 8000).catch(() => false);
await state("A: on project overview");

await clickWhere(trig, "trigger 1");
await s.wait(`(()=>[...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000).catch(() => false);
await state("B: menu opened");

await clickWhere(item("Integrations"), "Integrations item");
await s.wait(`(()=>/integrations/.test(location.pathname))()`, 6000).catch(() => false);
await new Promise((r) => setTimeout(r, 700));
await state("C: after selecting Integrations (navigated)");

// This is the step suite C's run aborts on.
const opened2 = await (async () => {
  await clickWhere(trig, "trigger 2");
  return s.wait(`(()=>[...document.querySelectorAll('[role=menuitem]')].some(e=>e.getBoundingClientRect().width>0))()`, 5000).catch(() => "TIMEOUT");
})();
console.log(JSON.stringify({ label: "D: after clicking trigger a 2nd time", menuOpened: opened2 }));
await state("E: state right after that result");

// Does a second trigger click (a toggle) open it?
await clickWhere(trig, "trigger 3").catch((e) => console.log("trigger3 click threw", String(e)));
await new Promise((r) => setTimeout(r, 800));
const third = await s.ev(`(()=>[...document.querySelectorAll('[role=menuitem]')].filter(e=>e.getBoundingClientRect().width>0).length)()`);
await state("F: after a 3rd trigger click");
console.log("visible menuitems after 3rd click =", third);

await s.close();
process.exit(0);
