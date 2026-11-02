import { Session } from './cdp.mjs';

const BASE='http://localhost:8080';
const s=await Session.create(`${BASE}/projects`);
const results=[];
let delayedTab;
const pause=(ms=400)=>new Promise(r=>setTimeout(r,ms));
const ok=(name,pass,detail='')=>{results.push([name,!!pass]);console.log(`${pass?'PASS':'FAIL'} ${name} ${detail}`)};
const reg=()=>s.ev(`JSON.parse(localStorage.getItem('arvo:project-registry'))`);
const notifications=()=>s.ev(`JSON.parse(localStorage.getItem('arvo:notifications')||'[]')`);
const body=()=>s.ev('document.body.innerText');
const click=async expr=>{
  await s.wait(`!!(${expr})`);
  const pt=await s.ev(`(()=>{const e=(${expr});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  for(const type of ['mousePressed','mouseReleased'])await s.send('Input.dispatchMouseEvent',{type,...pt,button:'left',clickCount:1});
  await pause();
};
const complete=`document.querySelector('main button[aria-label="Complete task"]')`;
const block=key=>s.ev(`window.__qa.write=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===${JSON.stringify(key)})throw new DOMException('QA blocked','QuotaExceededError');return window.__qa.write.call(this,k,v)};true`);
const unblock=()=>s.ev('Storage.prototype.setItem=window.__qa.write;true');
// Chrome's own console error when the driver freezes a tab: the dev-server HMR
// socket is dropped because the page entered Back-Forward Cache. This suite's
// freeze step produces it, not Arvo. Only that exact entry is set aside, and it
// is still printed beside the hygiene assertion so nothing drops silently.
const FREEZE_HMR=/^network: WebSocket connection to 'ws:\/\/localhost:8080\/\?token=[\w-]+' failed: Page entered Back-Forward Cache\./;
const productErrors=t=>t.appErrors().filter(e=>!FREEZE_HMR.test(e));
try{
  await s.ev(`localStorage.clear();true`);await s.reload();
  const initial=await reg();
  const p={...initial.projects[0],id:'qa-o-project',name:'QA Local Notifications',tasks:[{id:'qa-o-task',projectId:'qa-o-project',title:'QA completed locally',description:'',status:'TODO',priority:'MEDIUM',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),order:0}],documents:[],memories:[],agents:[]};
  const fixture={...initial,projects:[p],universalAgents:[],orphans:{tasks:[],documents:[],memories:[],agents:[]}};
  await s.ev(`localStorage.setItem('arvo:project-registry',${JSON.stringify(JSON.stringify(fixture))});localStorage.setItem('arvo:notifications','[]');true`);
  await s.goto(`${BASE}/projects/qa-o-project/tasks`);
  ok('O1 baseline does not backfill samples as real notifications',(await notifications()).length===0);
  await block('arvo:project-registry');await click(complete);
  ok('O2 failed completion changes neither task nor notification',(await reg()).projects[0].tasks[0].status==='TODO' && (await notifications()).length===0);
  await unblock();
  await s.goto(`${BASE}/inbox`);
  ok('O3 failed completion does not enter Inbox',!(await body()).includes('QA completed locally'));
  await s.goto(`${BASE}/projects/qa-o-project/tasks`);await click(complete);
  await s.wait(`JSON.parse(localStorage.getItem('arvo:notifications')||'[]').length===1`,3500).catch(()=>false);
  const items=await notifications();
  ok('O4 successful completion creates exactly one real notification',items.length===1 && items[0].title.includes('QA completed locally'),JSON.stringify(items));
  ok('O5 completed task remains canonical',(await reg()).projects[0].tasks[0].status==='DONE');
  await s.goto(`${BASE}/inbox`);
  ok('O6 successful completion appears in Inbox',(await body()).includes('QA completed locally'));
  await s.goto(`${BASE}/notifications`);
  ok('O7 notification survives reload and is labelled local',(await notifications()).length===1 && /local/i.test(await body()) && (await body()).includes('QA completed locally'));
  const target=`[...document.querySelectorAll('main button')].find(b=>b.textContent.includes('QA completed locally'))`;
  if(await s.ev(`!!(${target})`))await click(target);
  ok('O8 notification opens its project task board',(await s.ev('location.pathname'))==='/projects/qa-o-project/tasks',await s.ev('location.pathname'));
  ok('O9 opening notification persists read state',(await notifications()).length===1 && (await notifications())[0].read===true);
  await s.goto(`${BASE}/projects/qa-o-project/tasks`);
  await click(`document.querySelector('button[aria-label="Notifications"]')`);
  ok('O10 drawer links to the actual notification feed',await s.ev(`[...document.querySelectorAll('[role=dialog] a')].some(a=>a.getAttribute('href')==='/notifications' && /View all/i.test(a.textContent))`));
  const remove=`[...document.querySelectorAll('[role=dialog] button')].find(b=>b.textContent.trim()==='Remove')`;
  if(await s.ev(`!!(${remove})`))await click(remove);
  await s.goto(`${BASE}/projects/qa-o-project/tasks`);
  ok('O11 removed notification does not resurrect on remount',(await notifications()).length===0);
  await click(`document.querySelector('main button[aria-label="Reopen task"]')`);
  await block('arvo:notifications');await click(complete);
  const feedback=await s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);
  ok('O12 notification-write failure does not roll back a saved task',(await reg()).projects[0].tasks[0].status==='DONE' && (await notifications()).length===0);
  ok('O13 notification-write failure is disclosed',/notification/i.test(feedback)&&/couldn|failed|blocked/i.test(feedback),feedback);
  await unblock();
  await click(`document.querySelector('main button[aria-label="Reopen task"]')`);
  delayedTab=await Session.create(`${BASE}/projects/qa-o-project/tasks`);
  await delayedTab.send('Page.setWebLifecycleState',{state:'frozen'});
  await s.send('Page.bringToFront');
  await click(complete);
  await s.wait(`JSON.parse(localStorage.getItem('arvo:notifications')||'[]').length===1`);
  await s.ev(`(async()=>{const {clearAll}=await import('/src/domains/notifications/state/notification-store.ts');return clearAll()})()`);
  await delayedTab.send('Page.setWebLifecycleState',{state:'active'});
  await delayedTab.send('Page.bringToFront');
  await delayedTab.wait(`!!document.querySelector('main button[aria-label="Reopen task"]')`);
  await pause();
  // O15 only means something if the delayed tab actually took the newer
  // document into its own memory; otherwise nothing tried to resurrect.
  const adopted=await delayedTab.ev(`(async()=>{const m=await import('/src/domains/projects/state/project-registry.ts');return m.getRegistry().projects[0].tasks[0].status})()`);
  ok('O15a the delayed tab really did adopt the newer registry',adopted==='DONE',`adopted=${adopted}`);
  ok('O15 delayed tab cannot resurrect a removed completion',(await notifications()).length===0,JSON.stringify(await notifications()));
  const freezeNoise=[...s.appErrors(),...delayedTab.appErrors()].filter(e=>FREEZE_HMR.test(e));
  ok('O14 no app errors',productErrors(s).length===0&&productErrors(delayedTab).length===0,
    [...productErrors(s),...productErrors(delayedTab)].join(' | ')
    + s.noiseNote()
    + (freezeNoise.length?` (harness freeze: ${freezeNoise.join(' / ')})`:''));
}catch(e){ok('EXECUTION',false,e.message);console.log((await body().catch(()=>'')).slice(-1200));}
finally{if(delayedTab)await delayedTab.close();await s.close();}
console.log(`SUITE-O: ${results.filter(r=>r[1]).length}/${results.length} pass`);
process.exitCode=results.length>0&&results.every(r=>r[1])?0:1;
