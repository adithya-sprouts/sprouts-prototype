import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('const NAV = ['),html.indexOf('function openProfileMenu('));
function render(module,count=3){
  const target={innerHTML:''};
  const context={S:{module},window:{SproutsOutreach:{pendingCount:()=>count}},document:{getElementById:()=>target},GET_STARTED_NAV_ICON:'rocket',ic:x=>x,navIcon:x=>x};
  vm.runInNewContext(source+';renderNav();',context);
  return target.innerHTML;
}
test('sidebar keeps the approved order and a single selected destination',()=>{
  const markup=render('inbox');
  const labels=[...markup.matchAll(/title="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(labels,['Get started','Global Search','Website Visitors','Prospects','Partners','Campaigns','Inbox','Dialer','Account Intelligence','Opportunities','Agents','Personalization','Connectors']);
  assert.equal((markup.match(/nv-item active/g)||[]).length,1);
  assert.match(markup,/nv-item active[^>]+goModule\('inbox'\)/);
  assert.doesNotMatch(markup,/title="Prospects"[^<]*<[^>]*nv-count/);
});
test('Account Intelligence uses its existing route and is the only selected item',()=>{
  const markup=render('intelligence');
  assert.equal((markup.match(/nv-item active/g)||[]).length,1);
  assert.match(markup,/nv-item active[^>]+goModule\('intelligence'\)[^>]+title="Account Intelligence"/);
  assert.match(html,/else if\(m==='intelligence'\)\{S.module='intelligence';renderAccountIntelligence\(\);\}/);
});
test('Inbox count is dynamic, including a hidden zero state',()=>{
  assert.match(render('dialer',0),/nv-count nv-label num" hidden>0<\/span>/);
  assert.match(render('inbox',7),/nv-count nv-label num" >7<\/span>/);
});
test('Get started imports the existing component and every required illustration',()=>{
  for(const file of ['get-started.css','get-started-model.js','get-started.js'])assert.ok(html.includes(file));
  for(const task of ['mailbox','domains','linkedin','icp','voice','team','crm'])assert.ok(existsSync(new URL('./assets/get-started/'+task+'-glass-v2.png',import.meta.url)));
  assert.ok(existsSync(new URL('./assets/lucide-navigation/rocket.svg',import.meta.url)));
  assert.ok(html.includes("else if(m==='intelligence')"));
});
