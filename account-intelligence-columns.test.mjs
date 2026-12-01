import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Bridge tests execute the real shared ColumnStudio and Intelligence adapter.
// They verify data/state contracts, not rendered UI parity or keyboard behavior.
const studioSource=readFileSync(new URL('./column-studio.js',import.meta.url),'utf8');
const bridgeSource=readFileSync(new URL('./account-intelligence-columns.js',import.meta.url),'utf8');
const preferenceKey='sprouts:intelligence:column-preferences:v1';
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');

function boot(storage=new Map(),restoredTable=false){
  const accounts=[{name:'Philips',domain:'philips.com',fit:'94%'},{name:'Unknown company',domain:'unknown.example',fit:'82%'}];
  const contacts=[{name:'Alex Smith',account:'Philips',fit:'94%'},{name:'Alex Smith',account:'Other company',fit:'80%'}];
  const selected={accounts:[],contacts:[]};
  const adapters=new Map();
  const badge={textContent:''};
  const restored={renders:0,ownerVisible:true};
  const table={querySelector:()=>null,querySelectorAll:()=>[]};
  const c={Set,Map,console,
    S:{module:'intelligence',entity:'accounts',pView:'accounts',selection:new Set(),contactSelection:new Set(),pSel:new Set(),pContactSel:new Set()},
    PAPER_AI:{ai4View:'accounts',ai4HiddenAccounts:new Set(),ai4HiddenContacts:new Set()},
    PAI_AI4_ACCOUNT_COLUMNS:[['fit','ICP fit','target'],['owner','Owner','users'],['intel','Deep Intel','sparkle']],
    PAI_AI4_CONTACT_COLUMNS:[['fit','ICP fit','target'],['email','Email','mail']],
    PAI_AI4_ACCOUNTS:accounts,PAI_AI4_CONTACTS:contacts,
    PHILIPS_ACCOUNT:{id:700,name:'Philips',tech:['CRM']},ACCTS:[{id:701,name:'Other company'}],
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},
    document:{getElementById:id=>restoredTable&&id==='paiAI4Table'?table:null,querySelector:selector=>selector==='#paiAI4Columns .badge'?badge:null,addEventListener(){}},
    addEventListener(){},paperAI4RenderTable(){restored.renders++;restored.ownerVisible=!c.PAPER_AI.ai4HiddenAccounts.has('owner');},
    paiAI4Visible:()=>c.PAPER_AI.ai4View==='contacts'?contacts:accounts,
    AccountPortfolioActions:{selected:view=>selected[view]},
    contactAva:row=>row.name,paiAI4Logo:row=>row.name,esc:escape,ic:key=>`<svg data-icon="${key}"></svg>`,
  };
  c.window=c;
  vm.createContext(c);vm.runInContext(studioSource,c);
  const register=c.ColumnStudio.registerContext;
  c.ColumnStudio.registerContext=(name,adapter)=>{adapters.set(name,adapter);register(name,adapter);};
  vm.runInContext(bridgeSource,c);
  return {c,api:c.AccountIntelColumns,studio:c.ColumnStudio,adapter:adapters.get('intelligence'),storage,accounts,contacts,selected,badge,restored};
}

function addColumn(f,{module='intelligence',entity='accounts',key='custom1',name='Notes'}={}){
  const column={module,entity,key,name,mode:'manual',type:'Text',values:{}};
  f.studio.columns.push(column);return column;
}

test('row IDs remain stable across filtering, ordering, reload and names needing escaping',()=>{
  const f=boot(),before=f.api.rows(),ids=Array.from(before,row=>row.id);
  assert.ok(ids.every(id=>Number.isSafeInteger(id)&&id>0));
  assert.equal(new Set(ids).size,2);
  assert.equal(before[0].sourceId,700);
  assert.equal(before[0].tech[0],'CRM');
  assert.equal(before[0].fit,94);
  assert.equal(before[1].sourceId,undefined,'Unmatched rows must not impersonate a known account');
  f.c.paiAI4Visible=()=>[f.accounts[1],f.accounts[0]];
  assert.deepEqual(Array.from(f.api.rows(),row=>row.id),[ids[1],ids[0]]);
  f.c.paiAI4Visible=()=>[f.accounts[0]];
  assert.equal(f.api.rows()[0].id,ids[0]);
  const unusual={name:"O'Reilly <Research>",domain:'oreilly.example',fit:'90%'};
  const unusualId=f.api.record(unusual).id;
  const restored=boot(f.storage);
  assert.equal(restored.api.record(unusual).id,unusualId);
  assert.deepEqual(Array.from(restored.api.rows(),row=>row.id),ids);
  assert.notEqual(restored.api.record({...unusual,domain:'different.example'}).id,unusualId);
});

test('same-name contacts in different accounts and entity scopes never share row IDs',()=>{
  const f=boot();
  const account=f.api.record({name:'Alex Smith',domain:'alex.example'},'accounts');
  const first=f.api.record(f.contacts[0],'contacts'),second=f.api.record(f.contacts[1],'contacts');
  assert.equal(new Set([account.id,first.id,second.id]).size,3);
  assert.equal(first.acct,700);assert.equal(second.acct,701);
  assert.equal(f.api.record({...f.contacts[0],fit:'95%'},'contacts').id,first.id);
});

test('column count includes required lanes and visible custom fields, ignoring stale hidden keys',()=>{
  const f=boot();
  addColumn(f);addColumn(f,{key:'custom2',name:'Other notes'});
  f.c.PAPER_AI.ai4HiddenAccounts=new Set(['fit','custom2','retired-field']);
  assert.equal(f.api.count(),5); // 2 optional base + 2 required + 1 custom
  f.api.syncCount();assert.equal(f.badge.textContent,5);
  f.c.PAPER_AI.ai4View='contacts';
  addColumn(f,{entity:'contacts',key:'custom3'});
  f.c.PAPER_AI.ai4HiddenContacts=new Set(['email','unknown-contact-field']);
  assert.equal(f.api.count(),4);
  assert.equal(f.c.PAPER_AI.ai4HiddenAccounts.has('email'),false);
});

test('base/custom visibility preferences and row identity persist independently per entity',()=>{
  const f=boot();
  addColumn(f);addColumn(f,{entity:'contacts',key:'custom2'});
  f.c.PAPER_AI.ai4HiddenAccounts.add('fit');f.c.PAPER_AI.ai4HiddenAccounts.add('custom1');
  f.c.PAPER_AI.ai4HiddenContacts.add('email');
  const id=f.api.record(f.contacts[0],'contacts').id;
  f.api.persist();assert.equal(f.studio.persist(),true);
  const restored=boot(f.storage);
  assert.deepEqual([...restored.c.PAPER_AI.ai4HiddenAccounts],['fit','custom1']);
  assert.deepEqual([...restored.c.PAPER_AI.ai4HiddenContacts],['email']);
  assert.equal(restored.studio.list().length,1);assert.equal(restored.studio.visible().length,0);
  restored.c.PAPER_AI.ai4View='contacts';
  assert.equal(restored.studio.visible()[0].key,'custom2');
  assert.equal(restored.api.record(restored.contacts[0],'contacts').id,id);
});

test('real ColumnStudio isolates Intelligence, Global Search and Prospects account/contact columns',()=>{
  const f=boot();let number=0;
  for(const module of ['intelligence','discover','prospects'])for(const entity of ['accounts','contacts']){
    addColumn(f,{module,entity,key:`custom${++number}`});
  }
  for(const module of ['intelligence','discover','prospects'])for(const entity of ['accounts','contacts']){
    Object.assign(f.c.S,{module,entity,pView:entity});f.c.PAPER_AI.ai4View=entity;
    const list=f.studio.visible();assert.equal(list.length,1);
    assert.equal(list[0].module,module);assert.equal(list[0].entity,entity);
  }
  f.c.S.module='intelligence';f.adapter.setEntity('accounts');
  assert.equal(f.c.PAPER_AI.ai4View,'accounts');
  assert.equal(f.c.S.pView,'contacts','Adapter navigation must not alter Prospects');
  assert.equal(f.c.S.entity,'contacts','Adapter navigation must not alter Global Search');
});

test('selected account/contact records map to the exact stable row IDs used by ColumnStudio',()=>{
  const f=boot();
  f.selected.accounts=[f.accounts[1]];f.selected.contacts=[f.contacts[0]];
  const accountId=f.api.record(f.accounts[1],'accounts').id;
  const contactId=f.api.record(f.contacts[0],'contacts').id;
  assert.deepEqual([...f.adapter.selection('accounts')],[accountId]);
  assert.deepEqual([...f.adapter.selection('contacts')],[contactId]);
  const scope=f.studio.scopeRows({module:'intelligence',entity:'accounts'});
  assert.deepEqual(Array.from(scope,row=>[row.id,row.selected]),[[f.api.record(f.accounts[0]).id,false],[accountId,true]]);
  f.c.PAPER_AI.ai4View='contacts';
  const contactScope=f.studio.scopeRows({module:'intelligence',entity:'contacts'});
  assert.deepEqual(Array.from(contactScope,row=>row.selected),[true,false]);
  f.selected.contacts=[];assert.equal(f.adapter.selection('contacts').size,0);
  assert.deepEqual([...f.adapter.selection('accounts')],[accountId]);
});

test('invalid saved IDs and malformed preference JSON cannot enter inline numeric cell handlers',()=>{
  const identity=JSON.stringify(['accounts','','philips.com','Philips']);
  for(const value of ['not-json',JSON.stringify({ids:{[identity]:'1);alert(1)'},accounts:['fit',null,3]})]){
    const f=boot(new Map([[preferenceKey,value]]));
    const row=f.api.rows()[0];assert.ok(Number.isSafeInteger(row.id)&&row.id>0);
    const column=addColumn(f);
    assert.match(f.studio.cell(column,row),new RegExp(`ColumnStudio.edit\\('custom1',${row.id},this\\)`));
    assert.doesNotMatch(f.studio.cell(column,row),/alert\(1\)/);
    assert.equal(f.c.PAPER_AI.ai4HiddenAccounts.has(null),false);
  }
});

test('Intelligence bridge does not append columns into another active module',()=>{
  const f=boot();addColumn(f);let touched=false;
  f.c.document.getElementById=id=>id==='paiAI4Table'?{querySelector(){touched=true;throw Error('Wrong table touched');}}:null;
  f.c.S.module='discover';assert.doesNotThrow(()=>f.c.paperAI4RenderTable());assert.equal(touched,false);
  f.c.S.module='prospects';assert.doesNotThrow(()=>f.c.paperAI4RenderTable());assert.equal(touched,false);
});

test('enrichment task View restores its Intelligence entity without changing Search or Prospects',()=>{
  const f=boot(),task={};
  f.c.PAPER_AI.ai4View='contacts';
  const column=addColumn(f,{entity:'contacts'});column.mode='ai';column.prompt='Research';
  const contact=f.api.rows()[0];
  f.c.popover=()=>{};f.c.closePop=()=>{};
  f.c.enqueueTask=()=>task;
  f.c.requestAnimationFrame=()=>0;
  const navigations=[];f.c.goModule=module=>navigations.push(module);
  f.studio.enrich(column.key,contact.id,{});f.studio.confirmEnrichment();
  assert.equal(typeof task.onView,'function');
  f.c.PAPER_AI.ai4View='accounts';f.c.S.module='prospects';
  task.onView();
  assert.equal(f.c.PAPER_AI.ai4View,'contacts');
  assert.deepEqual(navigations,['intelligence']);
  assert.equal(f.c.S.entity,'accounts');assert.equal(f.c.S.pView,'accounts');
});

test('restored Intelligence route renders saved hidden columns before showing its table',()=>{
  const f=boot(new Map([[preferenceKey,JSON.stringify({accounts:['owner']})]]),true);
  assert.equal(f.restored.renders,1);
  assert.equal(f.restored.ownerVisible,false);
  assert.equal(f.badge.textContent,4);
  const unrelated=boot();assert.equal(unrelated.restored.renders,0);
});
