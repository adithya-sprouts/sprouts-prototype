const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const model=require('./model-loader.cjs');
const source=readFileSync(require.resolve('../../connectors.js'),'utf8');
function fixture(saved={}){
  const storage=new Map(Object.entries(saved)),tasks=[],nodes={},modals=[];
  const document={getElementById:id=>nodes[id]||(nodes[id]={innerHTML:'',textContent:''}),querySelector:()=>null,addEventListener(){},querySelectorAll:()=>[]};
  let menu;
  const context={window:{},S04Model:model,esc:String,ic:()=>'',structuredClone,document,S:{module:'sources'},requestAnimationFrame:fn=>fn(),setCtx(){},openPane(){},toast(){},goModule(m){context.S.module=m;},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},enqueueTask:(name,fn)=>tasks.push({name,fn}),S04UI:{modal:x=>modals.push(x),close(){},select:(id,label,value)=>`<button id="${id}">${label}: ${value}</button>`,check:(name,on)=>`${name}:${on}`,field:()=>'',menu:(e,options,selected,callback)=>{menu={options,selected,callback};}}};
  runInNewContext(readFileSync(require.resolve('../../connector-capabilities.js'),'utf8'),context);
  context.window.SproutsConnectorCapabilities=context.SproutsConnectorCapabilities;
  runInNewContext(source,context);
  const api=context.window.SproutsConnectors;
  return {api,tasks,storage,nodes,modals,context,choose:value=>menu.callback(value),menuOptions:()=>menu.options,row:id=>api.get().find(x=>x.id===id)};
}
test('interrupted sync becomes retryable after reload and preserves its configuration',()=>{
  const f=fixture();f.api.manage('salesforce');f.api.sync('salesforce');
  const r=fixture(Object.fromEntries(f.storage));
  assert.equal(r.row('salesforce').status,'attention');assert.match(r.row('salesforce').syncIssue,/interrupted/);
  assert.equal(r.row('salesforce').objects.length,3);r.api.sync('salesforce');assert.equal(r.tasks.length,1);
});
test('sync completion preserves unsaved object and cadence edits until explicitly saved',async()=>{
  const f=fixture();f.api.manage('salesforce');f.api.sync('salesforce');f.api.object('Contacts');
  f.api.setting({},'cadence');f.choose('Daily');await f.tasks[0].fn();
  assert.equal(f.row('salesforce').cadence,'Every 15 minutes');
  f.api.saveConfig();assert.equal(f.row('salesforce').cadence,'Daily');assert.deepEqual(Array.from(f.row('salesforce').objects),['Accounts','Opportunities']);
});
test('pause during a running sync survives completion and reload',async()=>{
  const f=fixture();f.api.manage('salesforce');f.api.sync('salesforce');f.api.pause();
  assert.equal(f.row('salesforce').automaticPaused,true);await f.tasks[0].fn();
  assert.equal(f.row('salesforce').status,'paused');
  const r=fixture(Object.fromEntries(f.storage));assert.equal(r.row('salesforce').status,'paused');assert.equal(r.row('salesforce').automaticPaused,true);
});
test('manual sync does not silently enable previously paused automatic sync',async()=>{
  const f=fixture();f.api.manage('salesforce');f.api.pause();f.api.sync('salesforce');await f.tasks[0].fn();assert.equal(f.row('salesforce').status,'paused');
});
test('disconnect ignores completion from an already queued sync',async()=>{
  const f=fixture();f.api.manage('salesforce');const count=f.row('salesforce').records;f.api.sync('salesforce');f.api.confirmDisconnect();await f.tasks[0].fn();
  assert.equal(f.row('salesforce').connected,false);assert.equal(f.row('salesforce').records,count);
});
test('an old sync cannot mutate a connection after it is reconnected',async()=>{
  const f=fixture();f.api.manage('salesforce');const count=f.row('salesforce').records;f.api.sync('salesforce');f.api.confirmDisconnect();f.api.connect('salesforce');f.api.finish();
  assert.equal(f.tasks.length,2);await f.tasks[0].fn();assert.equal(f.row('salesforce').records,count);assert.equal(f.row('salesforce').status,'syncing');
  await f.tasks[1].fn();assert.equal(f.row('salesforce').records,count+24);
});
test('sync completion cannot navigate away from another module',async()=>{
  const f=fixture();f.api.manage('salesforce');f.api.sync('salesforce');f.context.S.module='discover';f.nodes.content.innerHTML='Global search';await f.tasks[0].fn();assert.equal(f.nodes.content.innerHTML,'Global search');assert.equal(f.context.S.module,'discover');
});
test('repeated sync requests enqueue only one operation',()=>{
  const f=fixture();f.api.manage('salesforce');f.api.sync('salesforce');f.api.sync('salesforce');assert.equal(f.tasks.length,1);
});
test('cancel configuration discards object changes and empty object scope cannot be saved',()=>{
  const f=fixture();f.api.manage('salesforce');f.api.object('Contacts');f.api.cancelConfig();f.api.saveConfig();assert.equal(f.row('salesforce').objects.length,3);
  for(const name of ['Accounts','Contacts','Opportunities'])f.api.object(name);f.api.saveConfig();assert.equal(f.row('salesforce').objects.length,3);assert.match(f.nodes['cn-error'].textContent,/at least one/);
});
test('invalid duplicate mapping remains a draft and cancel restores the prior mapping',()=>{
  const f=fixture();f.api.manage('salesforce');f.api.mapping();f.api.mapSelect({},1);f.choose('Company name');f.api.mapSave();assert.match(f.nodes['cn-map-error'].textContent,/only once/);f.api.mapCancel();f.api.saveConfig();assert.equal(f.row('salesforce').mappings[1].target,'Website');
});
test('saved mapping stays unsaved at connection level until Save configuration',()=>{
  const f=fixture();f.api.manage('salesforce');f.api.mapping();f.api.mapSelect({},1);f.choose('Skip field');f.api.mapSave();assert.equal(f.row('salesforce').mappings[1].target,'Website');f.api.saveConfig();assert.equal(f.row('salesforce').mappings[1].target,'Skip field');
});
test('saved configuration cannot overwrite current provider names, capabilities, or brand logos',()=>{
  const stale={hubspot:{name:'Old provider',category:'Developer',description:'Old description',method:'Unknown',logo:'assets/obsolete.png',id:'old-id',connected:true,instance:'East region CRM',direction:'Two-way sync',cadence:'Daily',objects:['Accounts']}};
  const f=fixture({'sprouts-connectors-v1':JSON.stringify(stale)}),row=f.row('hubspot');
  assert.equal(row.name,'HubSpot');assert.equal(row.category,'CRM & sales');assert.equal(row.method,'OAuth 2.0');assert.equal(row.logo,'assets/connectors/hubspot.svg');assert.notEqual(row.description,'Old description');assert.equal(row.instance,'East region CRM');assert.equal(row.direction,'Two-way sync');
});
test('legacy nonrecord connection settings migrate to their actual supported objects and cadence',()=>{
  const f=fixture({'sprouts-connectors-v1':JSON.stringify({gmail:{objects:['Accounts','Opportunities'],direction:'Two-way sync',cadence:'Every 15 minutes'}})});
  assert.deepEqual(Array.from(f.row('gmail').objects),['Mailbox']);assert.equal(f.row('gmail').direction,'Use connected mailbox');assert.equal(f.row('gmail').cadence,'As activity occurs');
});
test('CRM Workspace URL persists after setup and is retained when reopening connection setup',()=>{
  const f=fixture(),url='https://sales.example.com';f.api.connect('hubspot');
  f.nodes['cn-connect-form']={reportValidity:()=>true,elements:{instance:{value:'Sales workspace'},url:{value:url}}};
  f.api.next();f.api.next();f.api.finish();
  const r=fixture(Object.fromEntries(f.storage));assert.equal(r.row('hubspot').url,url);
  const fields={};r.context.S04UI.field=(name,label,value)=>{fields[name]=value;return '';};r.api.connect('hubspot');
  assert.equal(fields.url,url);
});
test('Sources counts displayed data streams and supports object and category searches',()=>{
  const f=fixture();f.api.view('sources');
  const expected=f.api.get().filter(x=>x.connected).reduce((n,x)=>n+x.objects.length,0);
  assert.match(f.nodes['cn-count'].textContent,new RegExp(`^${expected} sources`));
  assert.equal((f.nodes['cn-results'].innerHTML.match(/aria-label="Manage /g)||[]).length,expected);
  f.api.search('Contacts');assert.match(f.nodes['cn-count'].textContent,/^1 source/);assert.match(f.nodes['cn-results'].innerHTML,/Manage Salesforce Contacts/);assert.doesNotMatch(f.nodes['cn-results'].innerHTML,/Manage Salesforce Accounts/);
  f.api.search('CRM');assert.match(f.nodes['cn-count'].textContent,/^3 sources/);assert.equal((f.nodes['cn-results'].innerHTML.match(/aria-label="Manage /g)||[]).length,3);
});
test('Sources search with no matching data displays a real empty state and clear restores results',()=>{
  const f=fixture();f.api.view('sources');f.api.search('No such data stream');assert.match(f.nodes['cn-count'].textContent,/^0 sources/);assert.match(f.nodes['cn-results'].innerHTML,/No sources match/);assert.doesNotMatch(f.nodes['cn-results'].innerHTML,/<table/);
  f.api.clear();assert.match(f.nodes['cn-results'].innerHTML,/<table/);assert.doesNotMatch(f.nodes['cn-count'].textContent,/^0 sources/);
});
test('Sources searches the configured resource shown beneath a source name',()=>{
  const f=fixture({'sprouts-connectors-v1':JSON.stringify({slack:{resource:'#customer-success'}})});f.api.view('sources');f.api.search('#customer-success');
  const expected=f.row('slack').objects.length;
  assert.match(f.nodes['cn-count'].textContent,new RegExp(`^${expected} source`));assert.match(f.nodes['cn-results'].innerHTML,/Manage Slack/);assert.match(f.nodes['cn-results'].innerHTML,/#customer-success/);assert.doesNotMatch(f.nodes['cn-results'].innerHTML,/Manage Salesforce/);
});
test('Sources with no connected providers has zero sources and a useful empty state',()=>{
  const defaults=fixture().api.get();const saved=Object.fromEntries(defaults.map(x=>[x.id,{connected:false}]));
  const f=fixture({'sprouts-connectors-v1':JSON.stringify(saved)});f.api.view('sources');
  assert.match(f.nodes['cn-count'].textContent,/^0 sources/);assert.doesNotMatch(f.nodes['cn-results'].innerHTML,/<table/);assert.match(f.nodes['cn-results'].innerHTML,/Connect|Browse|source/i);
});
test('mapping edits survive object switching and persist for Contacts only after configuration save',()=>{
  const f=fixture();f.api.manage('salesforce');f.api.mapping();f.api.mapSelect({},1);f.choose('Skip field');
  f.api.mappingObject('Contacts');f.api.mapSelect({},2);assert.ok(f.menuOptions().includes('Last name'));assert.ok(!f.menuOptions().includes('Annual revenue'));f.choose('Skip field');
  f.api.mappingObject('Accounts');assert.match(f.modals.at(-1).body,/Map Website to: Skip field/);
  f.api.mappingObject('Contacts');assert.match(f.modals.at(-1).body,/Map Last name to: Skip field/);f.api.mapSave();
  assert.equal(f.row('salesforce').mappingsByObject.Contacts,undefined);f.api.saveConfig();
  assert.equal(f.row('salesforce').mappingsByObject.Contacts[2].target,'Skip field');assert.equal(f.row('salesforce').mappings[1].target,'Skip field');
  const r=fixture(Object.fromEntries(f.storage));assert.equal(r.row('salesforce').mappingsByObject.Contacts[2].target,'Skip field');assert.equal(r.row('salesforce').mappings[1].target,'Skip field');
});
test('contact-only configuration has only its relevant mapping tab and enforces contact identity',()=>{
  const f=fixture();f.api.manage('salesforce');f.api.object('Accounts');f.api.object('Opportunities');f.api.mapping();
  assert.match(f.modals.at(-1).body,/mappingObject\('Contacts'\)/);assert.doesNotMatch(f.modals.at(-1).body,/mappingObject\('Accounts'\)|mappingObject\('Opportunities'\)/);
  f.api.mapSelect({},0);f.choose('Skip field');f.api.mapSave();assert.match(f.nodes['cn-map-error'].textContent,/Email/);assert.equal(f.row('salesforce').mappingsByObject.Contacts,undefined);
});
test('mailbox, calendar, and Slack connection checks do not create imported record counts',async()=>{
  for(const id of ['gmail','calendar','slack']){
    const f=fixture();f.api.manage(id);const before=f.row(id).records;assert.match(f.nodes.content.innerHTML,/Check connection/);assert.doesNotMatch(f.nodes.content.innerHTML,/Edit mapping/);
    f.api.sync(id);await f.tasks[0].fn();assert.equal(f.row(id).records,before);assert.equal(f.row(id).history[0].title,'Connection checked');assert.equal(f.row(id).lastSync,'Just now');
  }
});
