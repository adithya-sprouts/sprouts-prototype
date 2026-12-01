import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';
import test from 'node:test';

const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const historySource=html.slice(html.indexOf('function paiCompanyChangeCategories('),html.indexOf('paiOpenCompanyChangeLog=function(selectedIndex=-1){paiOpenCompanyRecord'));
const records=runInNewContext(html.match(/const PAI_COMPANY_CHANGELOG=(\[[^\n]+\]);/)[1]);
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
test('competitor modal adapter retains the selected contact for message generation',()=>{
  const source=html.split('\n').find(line=>line.startsWith('openPaperModal=function('));
  const calls=[];
  const modal=runInNewContext(`${source};openPaperModal`,{paiOpenModalBeforeCompetitor:(...args)=>calls.push(args)});
  for(const name of ['Marcus Chen','Anita Rao',"Alex O’Neil"])modal('generate',name);
  assert.deepEqual(calls,[['generate','Marcus Chen'],['generate','Anita Rao'],['generate','Alex O’Neil']]);
});

test('CRM detail: back navigation stays outside the header and actions retain their handlers',()=>{
  const source=html.split('\n').find(line=>line.startsWith('function paiCrmDetailView()'));
  const render=runInNewContext(`${source};paiCrmDetailView`,{
    PAPER_AI:{opportunityDetail:{title:'Health Systems APAC expansion',stage:'Qualification',owner:'Anita Rao',closeDate:'Aug 15'}},
    esc,ic:()=>'',paiBadge:()=>'',paperAICRMOpportunityOverview:()=>'',paiCrmContactsView:()=>''
  });
  const markup=render();
  assert.match(markup,/<div class="pai-crm-detail"><button class="pai-opp-detail-back pai-crm-detail-back" onclick="paperAICloseOpportunityDetail\(\)">.*?<\/button><header class="pai-crm-detail-head">/);
  const header=markup.slice(markup.indexOf('<header'),markup.indexOf('</header>'));
  assert.doesNotMatch(header,/pai-opp-detail-back/);
  assert.match(header,/onclick="paiCrmAdvance\(\)"/);
  assert.match(header,/PAPER_AI\.tab='company';renderPaperAIPage\(\)/);
  assert.match(markup,/<nav class="seg pai-crm-detail-tabs"/);
});

test('Relationship paths: remove leadership cluster even when its previous state was expanded',()=>{
  const start=html.indexOf('paperAIRelationship=function(){\n');
  const source=html.slice(start,html.indexOf('\nfunction paperAIRelRefresh()',start));
  const render=runInNewContext(`${source};paperAIRelationship`,{
    PAPER_AI:{relationshipFilters:{department:'All',seniority:'All',connection:'All',champion:'All 3'},relationshipView:'all',relationshipQuery:'',relationshipLeadershipOpen:true},
    PAI_REL_NETWORK_CONTACTS:Array(20),PAI_REL_NETWORK_MORE:Array(10),
    esc,ic:()=>'',paperAIRelResults:()=>'<section>Existing results</section>'
  });
  const markup=render();
  assert.doesNotMatch(markup,/Leadership changes|6 moves|18 months|pai-rel-lead-summary|pai-rel-leadership/);
  assert.match(markup,/30 available profiles/);
  assert.match(markup,/onclick="openPaperModal\('expandNetwork'\)"/);
  assert.match(markup,/Add to network/);
  assert.match(markup,/Search relationship contacts/);
  assert.match(markup,/Department/);
  assert.match(markup,/Former colleagues/);
  assert.match(markup,/Existing results/);
});

test('Activities: engagement history owns the full row without upcoming sidebar',()=>{
  const start=html.indexOf('paperAIActivities=function(){\n');
  const source=html.slice(start,html.indexOf('\nfunction paperAISetAEView(',start));
  const events=[['Today','email','Email','4m ago','Test email','Existing content'],['May 29','meeting','Meeting','45 min','Test meeting','Meeting content']];
  const render=runInNewContext(`${source};paperAIActivities`,{
    paiV3ActivityRows:()=>events,ic:()=>'',paiBadge:text=>text,paiV3Title:()=>''
  });
  const markup=render();
  assert.doesNotMatch(markup,/Coming up next|pai-activity-next|pai-v3-upcoming|2 scheduled/);
  assert.match(markup,/Engagement history/);
  assert.equal((markup.match(/class="pai-v3-event"/g)||[]).length,events.length);
  assert.match(markup,/openPaperActivityDrawer\('Test meeting'\)/);
  assert.match(markup,/Search activity/);
  assert.match(markup,/Log activity/);
  assert.match(html,/:is\(#app, :where\(#overlays \.pai-record-sheet\)\) \.pai-activity-workgrid\{display:grid;grid-template-columns:minmax\(0,1fr\);/);
});

test('Company products: directory and product back action stay in side drawers',()=>{
  const products=[['Lumify Portable Ultrasound','App-based portable ultrasound system'],['HealthSuite Platform','Cloud-based health data']];
  const source=html.split('\n').filter(line=>/^paiOpenCompanyProducts=function|^paiOpenCompanyProduct=function/.test(line)).join('\n');
  let drawer,record;
  const app=runInNewContext(`${source};({paiOpenCompanyProducts,paiOpenCompanyProduct})`,{
    PAI_COMPANY_PRODUCTS:products,esc,ic:()=>'',paiOpenDrawer:options=>drawer=options,
    paiOpenCompanyRecord:options=>record=options,paiCompanyRecordSection:(title,content)=>content
  });
  app.paiOpenCompanyProducts();
  assert.equal(drawer.title,'Philips products');
  assert.equal(drawer.subtitle,'2 products in the account profile');
  assert.equal((drawer.body.match(/onclick="paiOpenCompanyProduct\(/g)||[]).length,2);
  products.forEach(([name,description])=>{assert.ok(drawer.body.includes(name));assert.ok(drawer.body.includes(description))});
  assert.match(drawer.footer,/closePaperAIOverlay\(\)/);
  app.paiOpenCompanyProduct(0);
  assert.equal(record.title,products[0][0]);
  assert.match(record.back,/onclick="paiOpenCompanyProducts\(\)"/);
  assert.doesNotMatch(source,/S\.module|PZ2|renderPersonalization|renderNav|setCtx/);
});

test('call AI-01: company briefing precedes priorities, then intent topics',()=>{
  const start=html.indexOf('return `<section class="pai-panel pai2-company-hero">');
  const profile=html.slice(start,html.indexOf('\n}\n',start));
  assert.ok(start>0);
  assert.ok(profile.indexOf('Company briefing')<profile.indexOf('<h2>Strategic priorities</h2>'));
  assert.ok(profile.indexOf('pai2-priorities')<profile.indexOf('pai2-intent-panel'));
  assert.ok(profile.indexOf('pai2-intent-panel')<profile.indexOf('<h2>Who matters</h2>'));
});

test('call AI-02: chips come from actual change categories and retain every record',()=>{
  const api=runInNewContext(`${historySource};({paiCompanyChangeCategories,paiCompanyChangeHistory})`,{PAI_COMPANY_CHANGELOG:records,esc});
  assert.deepEqual(Array.from(api.paiCompanyChangeCategories()),['All','Milestone','Leadership','Program','Funding round']);
  const markup=api.paiCompanyChangeHistory(2);
  assert.equal((markup.match(/data-company-change-kind=/g)||[]).length,7);
  assert.match(markup,/aria-pressed="true" aria-controls="paiCompanyChangeRecords"/);
  assert.match(markup,/data-company-change-kind="Leadership" class="pai-company-record-row on"/);
  assert.match(markup,/role="status" aria-live="polite"/);
  records.forEach(([,title])=>assert.ok(markup.includes(esc(title))));
});

test('call AI-02: filtering changes existing rows, preserves order, and All restores them',()=>{
  const buttons=['All','Milestone','Leadership','Program','Funding round'].map(category=>({dataset:{companyChangeFilter:category},classList:{toggle(){}},setAttribute(name,value){this[name]=value}}));
  const rows=records.map(record=>({dataset:{companyChangeKind:record[2]},hidden:false}));
  const status={},empty={hidden:true};
  const history={querySelectorAll(selector){return selector==='[data-company-change-filter]'?buttons:rows},querySelector(selector){return selector==='[role="status"]'?status:empty}};
  const api=runInNewContext(`${historySource};({paiFilterCompanyChanges})`,{PAI_COMPANY_CHANGELOG:records,document:{querySelector(){return history}}});
  for(const [category,count] of [['Leadership',3],['Funding round',1],['Program',2],['Milestone',1],['All',7]]){
    api.paiFilterCompanyChanges(category);
    assert.equal(rows.filter(row=>!row.hidden).length,count);
    assert.equal(buttons.filter(button=>button['aria-pressed']==='true').length,1);
    assert.equal(buttons.find(button=>button['aria-pressed']==='true').dataset.companyChangeFilter,category);
    assert.equal(empty.hidden,true);
  }
  assert.equal(status.textContent,'7 changes');
  api.paiFilterCompanyChanges('Unknown');
  assert.equal(status.textContent,'7 changes');
  assert.doesNotMatch(historySource,/renderPaperAIPage\(|innerHTML\s*=|scrollTo\(|location\./);
});

test('call AI-02: empty history has an accessible All control and no invented categories',()=>{
  const api=runInNewContext(`${historySource};({paiCompanyChangeCategories,paiCompanyChangeHistory})`,{PAI_COMPANY_CHANGELOG:[],esc});
  assert.deepEqual(Array.from(api.paiCompanyChangeCategories()),['All']);
  assert.match(api.paiCompanyChangeHistory(),/>0 changes</);
  assert.doesNotMatch(api.paiCompanyChangeHistory(),/data-company-change-empty hidden/);
});

test('call AI-03: overflow counts only contacts hidden after four avatars',()=>{
  const start=html.lastIndexOf('paperAIMatrix=function(){\n');
  const source=html.slice(start,html.indexOf('\npaiMatrixToggleDepartment=',start));
  for(const count of [0,1,2,4,5,14]){
    const people=Array.from({length:count},(_,i)=>({name:`Test ${i+1}`,title:'Director',dept:'Sales',sen:'Director',photo:'test.png'}));
    const render=runInNewContext(`${source};paperAIMatrix`,{PAPER_AI:{aiMatrixDepartments:['Sales'],aiMatrixHiddenDepartments:new Set(),aiMatrixHiddenLevels:new Set()},paperAIMatrixPeople:()=>people,paiMatrixGaps:()=>[],paperAIMatrixColumn:value=>value,esc,ic:()=>''});
    const markup=render();
    assert.equal((markup.match(/class="pai-ai-matrix-avatar"/g)||[]).length,count>1?Math.min(4,count):0);
    assert.equal(markup.includes('class="pai-ai-matrix-avatar-more"'),count>4);
    if(count>4){assert.ok(markup.includes(`>+${count-4}</button>`));assert.ok(markup.includes(`View all ${count} people in Sales, Director`));}
  }
});

test('call AI-03: overflow drawer lists the exact filtered cell without invented suggestions',()=>{
  const source=html.split('\n').find(line=>line.startsWith('function paiMatrixCellDetails('));
  let drawer;
  const people=Array.from({length:14},(_,i)=>({name:`Test ${i+1}`,title:'Director',dept:'Sales',sen:'Director',photo:'test.png'}));
  people.push({name:'Outside cell',dept:'Legal',sen:'Director'});
  const open=runInNewContext(`${source};paiMatrixCellDetails`,{paperAIMatrixPeople:()=>people,paperAIMatrixColumn:value=>value,paiOpenDrawer:options=>drawer=options,esc});
  open('Sales','Director');
  assert.equal(drawer.subtitle,'14 known profiles in this cell');
  assert.equal((drawer.body.match(/class="pai-matrix-drawer-person"/g)||[]).length,14);
  assert.doesNotMatch(drawer.body,/Outside cell|Suggested|buying committee/);
});

test('call AI-04: relationship entry points use the full warm-tab contact drawer',()=>{
  const start=html.indexOf('function openPaperPathDrawer(');
  const source=html.slice(start,html.indexOf('\nfunction openPaperSignalDrawer',start));
  let args;
  runInNewContext(`${source};openPaperPathDrawer('David Gruber')`,{openPaperPersonDrawer:(...value)=>args=value});
  assert.deepEqual(args,['David Gruber','warm','relationship']);
  const renderer=html.slice(html.indexOf('function paiContextContactCard('),html.indexOf('function paperAIRelResults('));
  const api=runInNewContext(`${renderer};({paiContextContactCard,paperAIRelCard})`,{esc,ic:()=>'',paiIconButton:()=>''});
  const person={name:'Test Contact',title:'Director',location:'Netherlands',photo:'test.png',viaPhotos:[],strength:'Strong',paths:'1 path',via:'Known Colleague'};
  assert.match(api.paperAIRelCard(person),/onclick="openPaperPathDrawer\('Test Contact'\)"/);
  assert.doesNotMatch(api.paperAIRelCard(person),/onclick="openPaperPersonDrawer/);
  assert.match(api.paiContextContactCard(person),/onclick="openPaperPersonDrawer\('Test Contact'\)"/);
  assert.match(api.paperAIRelCard({...person,strength:'No path'}),/openPaperModal\('expandNetwork'\)/);
});

test('call AI-04: relationship identity wins over a same-name matrix contact only in its context',()=>{
  const start=html.indexOf('function paperAIContactPerson(');
  const source=html.slice(start,html.indexOf('\nfunction openUnifiedContactDrawer',start));
  const matrix={name:'Maya Patel',title:'Director Growth Operations',dept:'Demand Generation',sen:'Director'};
  const network={name:'Maya Patel',title:'VP Revenue Programs',via:'Ben Grant',location:'United States',department:'Sales',seniority:'VP'};
  const find=runInNewContext(`${source};paperAIContactPerson`,{PAPER_AI:{},paperAIMatrixPeople:()=>[matrix],paperAIMatrixPeopleUnfiltered:()=>[matrix],PAI_SUGGESTED:[],PAI_CONTACTS:[],PAI_ORG_CONTACTS:[],PAI_ORG_MORE_CONTACTS:[],PAI_REL_NETWORK_CONTACTS:[],PAI_REL_NETWORK_MORE:[network],PAI_REL_LEADERSHIP:[]});
  assert.equal(find('Maya Patel').title,matrix.title);
  assert.equal(find('Maya Patel','relationship').title,network.title);
  assert.equal(find('Maya Patel','relationship').via,'Ben Grant');
  assert.equal(find('Maya Patel','relationship').score,null);
  assert.equal(find('Unknown','relationship').name,'Unknown');
  assert.equal(find('Unknown','relationship').limitedProfile,true);
  assert.match(html,/paperAIContactPerson\(name,body.dataset.context\)/);
  assert.match(html,/paiPersonDrawerBeforeGaps\(name,view,context\)/);
  assert.match(html,/paiOpenFullContactRecord\(name,context\)/);
});

const signalRefreshSource=html.slice(html.indexOf('const PAI_SIGNAL_DEMO_REFRESH_DAYS='),html.indexOf('openPaperSignalDrawer=function(title){',html.indexOf('const PAI_SIGNAL_DEMO_REFRESH_DAYS=')));

test('call SIG-01: demo cadence and last refresh are distinct, without duplicate Sources or Act on signal',()=>{
  const footer=runInNewContext(`${signalRefreshSource};paiSignalRefreshFooter`,{esc,ic:()=>''});
  for(const [updated,age] of [['Updated 1d ago','1 day ago'],['Updated 3w ago','3 weeks ago'],['Updated 1mo ago','1 month ago']]){
    const markup=footer({updated});
    assert.match(markup,/data-refresh-days="14"/);
    assert.match(markup,/aria-label="Refresh frequency: Every 2 weeks"/);
    assert.doesNotMatch(markup,/Demo schedule|<select|<option/);
    assert.match(markup,/aria-haspopup="menu" aria-expanded="false"/);
    assert.ok(markup.includes(`Last refreshed ${age}`));
    assert.doesNotMatch(markup,/Sources|sources|Act on signal/);
    assert.match(markup,/>Refresh now<\/button>/);
    assert.match(markup,/<strong>Refresh schedule<\/strong>/);
    assert.match(markup,/class="pai-signal-refresh-icon" aria-hidden="true"/);
    assert.match(markup,/class="pai-signal-detail-foot-actions pai-signal-refresh-control"><button[^>]*class="pai-control"/);
    assert.equal((markup.match(/<button /g)||[]).length,2);
    assert.match(markup,/last-refresh time has not changed/);
  }
  assert.doesNotMatch(signalRefreshSource,/updated\s*=|setTimeout|renderPaperAIPage|openPaperModal/);
});

test('call SIG-01: explicit schedules, missing timestamps and escaped values are supported',()=>{
  const footer=runInNewContext(`${signalRefreshSource};paiSignalRefreshFooter`,{esc,ic:()=>''});
  for(const [days,label] of [[1,'Daily'],[7,'Weekly'],[14,'Every 2 weeks'],[28,'Every 4 weeks'],[3,'Every 3 days']]){
    const markup=footer({refreshEveryDays:days,updated:'Updated 2h ago'});
    assert.ok(markup.includes(`data-refresh-days="${days}"`));
    assert.ok(markup.includes(`<span data-refresh-label>${label}</span>`));
    assert.match(markup,/Last refreshed 2 hours ago/);
  }
  assert.match(footer({refreshEveryDays:0}),/>Not configured<\/span>/);
  assert.match(footer({}),/Last refresh not available/);
  assert.match(footer({updated:'<untrusted>'}),/&lt;untrusted&gt;/);
});

function refreshControl(key){const label={textContent:''};return {dataset:{signalRefreshKey:key},querySelector:()=>label,setAttribute(name,value){this[name]=value}}}

test('call SIG-02: selected refresh frequency is editable, persisted and isolated per company and signal',()=>{
  const store=new Map(),notes=[];
  const context={esc,ic:()=>'',PAPER_AI:{selectedCompany:'Philips'},paiToast:message=>notes.push(message),localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)}};
  const app=runInNewContext(`${signalRefreshSource};({paiSignalRefreshKey,paiSignalRefreshDays,paiSignalSetRefresh,paiSignalRefreshFooter})`,context);
  const signal={title:'Funding',updated:'Updated 1d ago'},key=app.paiSignalRefreshKey(signal);
  for(const days of [1,7,28,14]){
    const control=refreshControl(key);
    app.paiSignalSetRefresh(control,String(days));
    assert.equal(control.dataset.refreshDays,String(days));
    assert.match(control['aria-label'],/^Refresh frequency: /);
    assert.equal(app.paiSignalRefreshDays(signal),days);
    assert.match(app.paiSignalRefreshFooter(signal),/Last refreshed 1 day ago/);
    assert.equal(app.paiSignalRefreshDays({title:'Hiring'}),14);
  }
  app.paiSignalSetRefresh(refreshControl(key),'7');
  const reload=runInNewContext(`${signalRefreshSource};paiSignalRefreshDays`,{...context});
  assert.equal(reload(signal),7);
  context.PAPER_AI.selectedCompany='Stripe';
  assert.equal(reload(signal),14);
  assert.match(notes.at(-1),/in this browser.*no live refresh schedule/);
  assert.equal(signal.updated,'Updated 1d ago');
});

test('call SIG-02: unavailable or malformed storage falls back safely without faking persistence',()=>{
  for(const stored of ['null','[]','bad json','{"bad":0}']){
    const api=runInNewContext(`${signalRefreshSource};paiSignalRefreshDays`,{localStorage:{getItem:()=>stored}});
    assert.equal(api({title:'Funding'}),14);
  }
  const notes=[];
  const api=runInNewContext(`${signalRefreshSource};({paiSignalRefreshKey,paiSignalRefreshDays,paiSignalSetRefresh})`,{paiToast:message=>notes.push(message)});
  const signal={title:'Funding'},key=api.paiSignalRefreshKey(signal);
  api.paiSignalSetRefresh(refreshControl(key),'28');
  assert.equal(api.paiSignalRefreshDays(signal),28);
  assert.match(notes[0],/session only/);
  for(const value of ['0','-1','NaN','1.5'])api.paiSignalSetRefresh(refreshControl(key),value);
  assert.equal(api.paiSignalRefreshDays(signal),28);
});

test('call SIG-02: frequency menu reuses the shared popover and exposes checked options',()=>{
  let markup='',width=0;
  const menu=runInNewContext(`${signalRefreshSource};paiSignalRefreshMenu`,{ic:()=>'',popover:(control,html,w)=>{markup=html;width=w},document:{getElementById:()=>null}});
  menu({dataset:{refreshDays:'14'}});
  assert.equal(width,180);
  assert.equal((markup.match(/role="menuitemradio"/g)||[]).length,4);
  assert.equal((markup.match(/aria-checked="true"/g)||[]).length,1);
  assert.match(markup,/aria-checked="true"[^>]+data-refresh-choice="14"/);
  for(const label of ['Daily','Weekly','Every 2 weeks','Every 4 weeks'])assert.ok(markup.includes(label));
  menu({dataset:{refreshDays:'3'}});
  assert.match(markup,/aria-checked="true"[^>]+data-refresh-choice="3"/);
});

test('call SIG-01: all five signal variants retain evidence and history with the new footer',()=>{
  const start=html.indexOf('openPaperSignalDrawer=function(title){',html.indexOf('const PAI_SIGNAL_DEMO_REFRESH_DAYS='));
  const drawerSource=html.slice(start,html.indexOf('\n}',start)+2);
  const signals=runInNewContext(html.match(/const PAI_FINAL_SIGNALS=(\[[\s\S]*?\n\]);/)[1]);
  const details=Object.fromEntries(signals.map(signal=>[signal.title,{sources:[['Evidence source','Reviewed']],facts:[['Confidence','High']],prompt:'Tracking question',note:'Evidence note',headline:'Finding',findings:['Supporting fact'],related:'Related context',synthesis:'Commercial interpretation'}]));
  const overlay={innerHTML:''};
  const open=runInNewContext(`${signalRefreshSource};${drawerSource};openPaperSignalDrawer`,{PAI_FINAL_SIGNALS:signals,PAI_SIGNAL_DETAILS:details,esc,ic:()=>'',paiBadge:()=>'',paiIconButton:()=>'',paperAISignalSourceLogo:()=>'',requestAnimationFrame:()=>{},document:{getElementById:()=>overlay}});
  for(const signal of signals){
    open(signal.title);
    assert.ok(overlay.innerHTML.includes(esc(signal.title)));
    assert.match(overlay.innerHTML,/<h3>Sources<\/h3>/);
    assert.match(overlay.innerHTML,/Evidence source/);
    assert.match(overlay.innerHTML,/<h3>Signal history<\/h3>/);
    assert.match(overlay.innerHTML,/Signal refresh information/);
    assert.doesNotMatch(overlay.innerHTML,/Act on signal|pai-signal-detail-foot-source/);
  }
});

test('all inline classic scripts remain syntactically valid',()=>{
  for(const [,attributes,source] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(/\bsrc=|type=["'](?:module|application\/)/i.test(attributes))continue;
    new Script(source);
  }
});
