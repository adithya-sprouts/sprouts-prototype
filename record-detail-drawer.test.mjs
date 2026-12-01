import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('./record-detail-drawer.js',import.meta.url),'utf8');
function setup(){
  const access=new Map(), calls=[], listeners={};
  const overlay={innerHTML:'',addEventListener:(type,fn)=>listeners[type]=fn,querySelector:()=>null};
  const accounts=[{id:1,name:'Example',domain:'example.test',fit:85,techs:['CRM'],desc:'Sample company',eng:'Medium'},{id:2,name:'Other',domain:'other.test',fit:73,techs:[]}];
  const contacts=[{id:1,acct:1,name:'Same Name',title:'Director',email:'s***@example.test'},{id:2,acct:2,name:'Same Name',title:'VP',email:'s***@other.test'}];
  const context={S:{module:'discover'},CONTACTS:contacts,PAI_AI4_ACCOUNTS:[],acctById:id=>accounts.find(a=>a.id===id),esc:value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),ic:name=>`<svg data-icon="${name}"></svg>`,paiAccessForAccountRecord:a=>access.get(a.id)||false,paiAccessSetAccountPreview:(name,value)=>access.set(accounts.find(a=>a.name===name).id,value),requestAnimationFrame:fn=>fn(),document:{getElementById:()=>overlay,querySelector:()=>null,addEventListener:()=>{},body:{children:[]},activeElement:null}};
  for(const name of ['openDrawer','openPDrawer','openUnifiedContactDrawer','openContactOverview']) context[name]=(...args)=>calls.push([name,...args]);
  context.window=context; vm.createContext(context); vm.runInContext(source,context);
  return {...context,api:context.SproutsRecordDrawer,access,calls,overlay,listeners};
}
for(const kind of ['account','contact']){
  test(`${kind}: only Overview is available before company intelligence`,()=>{
    const {api}=setup(),record=api.resolve(kind,1);
    assert.equal(api.canView(record,'overview'),true);
    for(const tab of ['people','engagement','opportunities','warm']) assert.equal(api.canView(record,tab),false);
    assert.match(api.markup(record),/data-access="locked"/);
  });
  test(`${kind}: company intelligence unlocks every supported tab`,()=>{
    const {api,access}=setup();access.set(1,true);const record=api.resolve(kind,1);
    for(const tab of ['overview','engagement','opportunities','warm'])assert.equal(api.canView(record,tab),true);
    assert.equal(api.canView(record,'people'),kind==='account');
    assert.doesNotMatch(api.markup(record),/ · Locked/);
  });
  test(`${kind}: forced non-overview render cannot expose gated content`,()=>{
    const {api}=setup(),record=api.resolve(kind,1); record.tab='engagement';
    const html=api.markup(record);
    assert.match(html,/Unlock engagement/);assert.doesNotMatch(html,/Last account activity/);
  });
}
test('contact access belongs to its company, not its name',()=>{
  const {api,access}=setup();access.set(1,true);
  assert.equal(api.canView(api.resolve('contact',1),'warm'),true);
  assert.equal(api.canView(api.resolve('contact',2),'warm'),false);
});
test('unknown records and tabs fail closed',()=>{
  const {api,overlay}=setup();assert.equal(api.resolve('contact',99),null);assert.equal(api.resolve('other',1),null);
  assert.equal(api.open('account',99),false);assert.equal(overlay.innerHTML,'');
  assert.equal(api.canView(api.resolve('account',1),'unknown'),false);
});
test('masked contact values are not guessed after unlocking',()=>{
  const {api,access}=setup();access.set(1,true);const html=api.markup(api.resolve('contact',1));
  assert.match(html,/s\*\*\*@example.test/);assert.match(html,/Not available/);
});
for(const module of ['discover','prospects'])test(`${module}: all four list detail handlers use the new surface`,()=>{
  const env=setup();env.S.module=module;
  for(const name of ['openDrawer','openPDrawer','openUnifiedContactDrawer','openContactOverview']){
    env[name](1);assert.match(env.overlay.innerHTML,/class="drawer rd-drawer"/);env.api.close();
  }
  assert.equal(env.calls.length,0);
});
test('other modules keep original entry points and full-page renderers',()=>{
  const env=setup();env.S.module='account-intelligence';env.openDrawer(1);env.openUnifiedContactDrawer(1);
  assert.deepEqual(env.calls,[['openDrawer',1],['openUnifiedContactDrawer',1]]);
  assert.equal(env.overlay.innerHTML,'');
  assert.doesNotMatch(source,/renderPaperAIPage\s*=|paperAICompanyProfile\s*=|renderPaperAIGenericPage\s*=/);
});
test('empty warm paths do not invent relationship evidence',()=>{
  const {api,access}=setup();access.set(1,true);const record=api.resolve('contact',1);record.tab='warm';
  assert.match(api.markup(record),/No verified introduction paths yet/);
  assert.doesNotMatch(api.markup(record),/Ask Ben|Philips|David Gruber/);
});
test('confirmation is explicit about local preview and costs',()=>{
  const {api}=setup(),record=api.resolve('account',1);record.confirm=true;
  assert.match(api.markup(record),/No live research is run, no credits are used/);
  assert.match(api.markup(record),/Unlock preview/);
});
test('rollback disconnects experimental drawers and all new entitlement layers',()=>{
  const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
  assert.doesNotMatch(html,/record-detail-drawer\.(js|css)|account-intel-access\.(js|css)|rd-record-link|paiAI01|pai-ai01/);
  assert.match(html,/function openPDrawer\(id\)\{ S.pDrawer=id; S.drawer=id; S.drawerTab='company'; renderPDrawer\(\)/);
  assert.match(html,/function openUnifiedContactDrawer\(contactId\)/);
});
test('tab updates keep the dialog shell mounted and keyboard focus local',()=>{
  assert.match(source,/existing.innerHTML = next.innerHTML/);
  assert.match(source,/render\('#rdTab-'\+tab\)/);
  assert.match(source,/\['ArrowLeft','ArrowRight','Home','End'\]/);
});
