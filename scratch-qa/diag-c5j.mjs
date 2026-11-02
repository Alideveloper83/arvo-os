// Diagnostic for the suite-C SUITE-EXEC at C5j: after a cold reload of /projects,
// does the renamed project render as a visible leaf inside <main>?
// Uses whatever state the aborted suite left in the shared profile.
import { Session } from "./cdp.mjs";

const BASE = "http://localhost:8080";
const s = await Session.create(`${BASE}/home`);
await s.injectHelpers();

const leafEl = (text) => `(function(){
  const snap = document.evaluate('//*[normalize-space(text())=' + ${JSON.stringify(JSON.stringify(text))} + ']', document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
  for (let i = 0; i < snap.snapshotLength; i++) {
    const el = snap.snapshotItem(i);
    if (el.getBoundingClientRect().width > 0 && el.closest('main') && !el.closest('[data-sonner-toaster],[role=dialog],[role=listbox],[role=menu]')) return el;
  }
  return null;})()`;

const reg = await s.ev(`JSON.parse(localStorage.getItem('arvo:project-registry')||'null')`);
console.log("registry names =", JSON.stringify((reg?.projects ?? []).map((p) => `${p.name}${p.archived ? "(arch)" : ""}`)));
console.log("registry revision =", reg?.revision, "keys =", reg ? Object.keys(reg).join(",") : "null");

const t0 = Date.now();
await s.goto(`${BASE}/projects`);
console.log(`goto+hydrated took ${Date.now() - t0}ms`);

// Poll the exact predicate the suite used, reporting the first hit and the DOM truth meanwhile.
let firstHit = null;
for (let i = 0; i < 120 && firstHit === null; i++) {
  firstHit = await s.ev(`(${leafEl("QA Nav Alpha Ed")}) !== null`).catch(() => false);
  if (!firstHit) await new Promise((r) => setTimeout(r, 250));
}
console.log(`leaf "QA Nav Alpha Ed" visible=${!!firstHit} after ${Date.now() - t0}ms (suite allowed 8000ms after goto)`);

// What is actually on the page?
const dump = await s.ev(`(() => {
  const main = document.querySelector('main');
  const names = main ? [...main.querySelectorAll('*')]
      .filter(e => e.childElementCount === 0 && e.textContent.trim().length > 0)
      .map(e => e.textContent.trim()) : [];
  return {
    path: location.pathname,
    ready: document.readyState,
    mainCount: document.querySelectorAll('main').length,
    mainLen: main ? main.innerText.length : -1,
    bodyLen: document.body.innerText.length,
    cardLinks: [...document.querySelectorAll('a[href^="/projects/"]')].map(a => a.getAttribute('href')),
    leafish: names.slice(0, 40),
  };})()`);
console.log("page dump =", JSON.stringify(dump, null, 2));
console.log("consoleErrors =", JSON.stringify(s.consoleErrors.filter((e) => !/favicon|DevTools|Download the React/i.test(e))));
await s.close();
