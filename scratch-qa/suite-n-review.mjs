import { Session } from './cdp.mjs';

const BASE = 'http://localhost:8080';
const s = await Session.create(`${BASE}/projects`);
const results = [];
const ok = (name, pass, detail = '') => { results.push([name, !!pass, detail]); console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${detail}`); };
const pause = (ms = 350) => new Promise(r => setTimeout(r, ms));
const registry = () => s.ev(`JSON.parse(localStorage.getItem('arvo:project-registry'))`);
const click = async (expr) => {
  await s.wait(`!!(${expr})`);
  await s.wait(`(()=>{const e=(${expr});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`,12000);
  const pt = await s.ev(`(()=>{const r=(${expr}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  for (const type of ['mousePressed','mouseReleased']) await s.send('Input.dispatchMouseEvent',{type,...pt,button:'left',clickCount:1});
  await pause();
};
const button = (text, root = 'document') => `[...${root}.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width>0 && b.textContent.trim()===${JSON.stringify(text)})`;
const input = async (id, value) => {
  await s.wait(`!!document.getElementById(${JSON.stringify(id)})`);
  await s.ev(`window.__qa.setInput(document.getElementById(${JSON.stringify(id)}),${JSON.stringify(value)})`);
};
const block = () => s.ev(`window.__qa.write=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='arvo:project-registry')throw new DOMException('QA blocked','QuotaExceededError');return window.__qa.write.call(this,k,v)};true`);
const unblock = () => s.ev(`Storage.prototype.setItem=window.__qa.write;true`);
const toasts = () => s.ev(`[...document.querySelectorAll('[data-sonner-toast]')].map(t=>t.textContent).join(' | ')`);

try {
  await s.ev(`localStorage.clear();localStorage.setItem('arvo:projects','[]');true`);
  await s.reload();
  ok('N1a explicitly empty legacy project list remains empty', (await registry()).projects.length === 0, `count=${(await registry()).projects.length}`);
  await s.reload();
  ok('N1b empty migration survives reload', (await registry()).projects.length === 0);
  await s.ev(`localStorage.clear();true`);
  await s.reload();
  const seed = await registry();
  ok('N1c missing legacy list still seeds first-run projects', seed.projects.length > 0);

  await s.goto(`${BASE}/agents`);
  await click(button('New Agent'));
  await input('agent-name','QA retained create');
  await input('agent-desc','Keep this draft after a failed write');
  const beforeCreate = JSON.stringify(await registry());
  await block();
  await click(button('Create'));
  ok('N2a blocked create keeps name and brief in the open dialog', await s.ev(`document.getElementById('agent-name')?.value==='QA retained create' && document.getElementById('agent-desc')?.value==='Keep this draft after a failed write'`));
  ok('N2b blocked create leaves registry unchanged and reports failure', JSON.stringify(await registry()) === beforeCreate && /Couldn't save/.test(await toasts()));
  await unblock();
  if (await s.ev(`!!document.getElementById('agent-name')`)) {
    await click(button('Create'));
  } else {
    await click(button('New Agent'));
    await input('agent-name','QA retained create');
    await click(button('Create'));
  }
  await s.wait(`!document.getElementById('agent-name')`);
  let created = (await registry()).universalAgents.find(a=>a.name==='QA retained create');
  ok('N2c create works when storage recovers', !!created);
  await click(`document.querySelector('main button[aria-label^="QA retained create,"]')`);
  await click(button('Edit'));
  await input('agent-name','QA retained edit');
  const beforeEdit = JSON.stringify(await registry());
  await block();
  await click(button('Save'));
  ok('N2d blocked edit preserves changed input', await s.ev(`document.getElementById('agent-name')?.value==='QA retained edit'`));
  ok('N2e blocked edit leaves persisted agent unchanged', JSON.stringify(await registry()) === beforeEdit);
  await unblock();
  if (await s.ev(`!!document.getElementById('agent-name')`)) {
    await click(button('Save'));
  } else {
    await click(button('Edit'));
    await input('agent-name','QA retained edit');
    await click(button('Save'));
  }
  await s.wait(`!document.getElementById('agent-name')`);
  ok('N2f retry edit persists', (await registry()).universalAgents.some(a=>a.id===created.id && a.name==='QA retained edit'));

  await block();
  const beforeDelete = JSON.stringify(await registry());
  await click(button('Delete'));
  ok('N2g failed delete retains the agent detail',await s.ev(`!![...document.querySelectorAll('[role=dialog]')].find(d=>d.textContent.includes('QA retained edit'))`));
  ok('N2h failed delete leaves registry unchanged',JSON.stringify(await registry())===beforeDelete);
  await unblock();
  if(!await s.ev(`!![...document.querySelectorAll('[role=dialog]')].find(d=>d.textContent.includes('QA retained edit'))`))await click(`document.querySelector('main button[aria-label^="QA retained edit,"]')`);
  await click(button('Delete'));
  ok('N2i successful delete removes the agent',(await registry()).universalAgents.every(a=>a.id!==created.id));

  const moveFixture=await registry();
  moveFixture.orphans.agents.push({...created,name:'QA orphan retry',scope:'project',projectId:'qa-deleted-project'});
  await s.ev(`localStorage.setItem('arvo:project-registry',${JSON.stringify(JSON.stringify(moveFixture))});true`);
  await s.reload();
  await click(`document.querySelector('main button[aria-label^="QA orphan retry,"]')`);
  const moveButton=`document.querySelector('button[aria-label="Move QA orphan retry to a project"]')`;
  const destination=`[...document.querySelectorAll('[role=menuitem]')].find(e=>e.textContent.trim()===${JSON.stringify(moveFixture.projects[0].name)})`;
  await click(moveButton);await block();await click(destination);
  ok('N2j failed move retains agent detail and retry control',await s.ev(`!!(${moveButton})`));
  ok('N2k failed move leaves orphan canonical',(await registry()).orphans.agents.some(a=>a.id===created.id));
  await unblock();
  if(!await s.ev(`!!(${moveButton})`))await click(`document.querySelector('main button[aria-label^="QA orphan retry,"]')`);
  await click(moveButton);await click(destination);
  ok('N2l retry move persists and closes detail',(await registry()).projects[0].agents.some(a=>a.id===created.id)&&!await s.ev(`!!(${moveButton})`));

  const homeFixture=await registry();
  homeFixture.projects=homeFixture.projects.map(p=>({...p,tasks:[],documents:[],memories:[],agents:[]}));
  homeFixture.universalAgents=[];homeFixture.orphans={tasks:[],documents:[],memories:[],agents:[]};
  homeFixture.projects[0].memories=[{id:'qa-home-due',projectId:homeFixture.projects[0].id,title:'QA memory due',status:'ACTIVE',reviewAfter:new Date().toISOString().slice(0,10),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}];
  await s.ev(`localStorage.setItem('arvo:project-registry',${JSON.stringify(JSON.stringify(homeFixture))});true`);
  await s.goto(`${BASE}/home`);
  ok('N3a Home shows the due memory review count',await s.ev(`document.querySelector('main').innerText.includes('1 memories to confirm')`));

  const cases = [
    ['due','ACTIVE',new Date(Date.now()-86400000).toISOString().slice(0,10),'attention',1],
    ['today','ACTIVE',new Date().toISOString().slice(0,10),'attention',1],
    ['future','ACTIVE',new Date(Date.now()+86400000).toISOString().slice(0,10),'healthy',0],
    ['archived','ARCHIVED',new Date(Date.now()-86400000).toISOString().slice(0,10),'healthy',0],
    ['flagged','NEEDS_REVIEW',undefined,'attention',1],
  ];
  for (const [label,status,reviewAfter,health,count] of cases) {
    const result = await s.ev(`(async()=>{const {buildProjectSnapshot}=await import('/src/app/read-models/projects.read-model.ts');const r=JSON.parse(localStorage.getItem('arvo:project-registry'));const p=r.projects[0];const memory={id:'n-review',projectId:p.id,title:'Review fixture',status:${JSON.stringify(status)},reviewAfter:${JSON.stringify(reviewAfter) ?? 'undefined'},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};const snap=buildProjectSnapshot(p,{tasks:[],knowledge:[],memory:[memory],agents:[]});return {health:snap.health,count:snap.memoryNeedsReview}})()`);
    ok(`N3 ${label} memory health and count agree`, result.health===health && result.count===count, JSON.stringify(result));
  }
  ok('N4 no application console errors', s.appErrors().length===0, s.appErrors().join(' | ')+s.noiseNote());
} catch (e) {
  ok('EXECUTION', false, e.message);
  console.log('URL',await s.ev('location.href').catch(()=>''));
  console.log('BODY',(await s.ev('document.body.innerText').catch(()=>'')).slice(-1800));
} finally {
  await s.close();
}
console.log(`SUITE-N: ${results.filter(r=>r[1]).length}/${results.length} pass`);
process.exitCode=results.length>0 && results.every(r=>r[1]) ? 0 : 1;
