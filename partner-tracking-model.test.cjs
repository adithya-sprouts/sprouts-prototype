const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('./partners-model.js');
const T=require('./partner-tracking-model.js');
const date=new Date('2026-12-01T12:00:00Z');
const seed=()=>M.createSeed(date);

test('tracking contains exactly the current partner allocations and leaves source data intact',()=>{
  const s=seed(),before=M.copy(s),rows=T.accounts(s,'capio',date);
  assert.equal(rows.length,M.stats(s,'capio').allocated);
  assert(rows.every(a=>a.partnerId==='capio'));
  assert.deepEqual(s,before);
  assert.equal(T.accounts(s,'dori',date).length,0);
});
test('headcount boundaries and missing values use the correct company-size band',()=>{
  assert.deepEqual([0,199,200,999,1000,4999,5000,19999,20000,null,undefined].map(T.band),[T.BANDS[0],T.BANDS[0],T.BANDS[1],T.BANDS[1],T.BANDS[2],T.BANDS[2],T.BANDS[3],T.BANDS[3],T.BANDS[4],'Unknown','Unknown']);
});
test('industry, headquarters and headcount intersect and scope every metric',()=>{
  const s=seed(),source=T.accounts(s,'capio',date),a=source[0];
  const rows=T.cohort(source,{industry:a.industry,country:a.country,size:a.size});
  assert(rows.length>0);
  assert(rows.every(r=>r.industry===a.industry&&r.country===a.country&&r.size===a.size));
  assert.equal(T.summary(rows).allocated,rows.length);
  assert.equal(T.cohort(source,{country:'Does not exist'}).length,0);
});
test('reported activity is read-only and pipeline excludes lost, untouched and won values',()=>{
  const s=seed(),a=s.accounts[0];
  const rows=T.STATUSES.map((status,i)=>T.report({...a,pipeline:(i+1)*20000,partnerUpdate:{status,product:'Workstations',deal:(i+1)*10000}},date));
  const stats=T.summary(rows);
  assert.equal(stats.allocated,6);assert.equal(stats.touched,5);assert.equal(stats.meetings,3);
  assert.equal(stats.pipeline,140000);assert.equal(stats.won,1);assert.equal(stats.wonValue,50000);
  assert.equal(rows[3].product,'Workstations');assert.equal(rows[3].expectedPipeline,80000);assert.equal(rows[3].deal,0);
});
test('30-day eligibility respects allocation date and a recorded partner touch',()=>{
  const base={id:'test',stage:'Assigned',assignedAt:'2026-11-01T12:00:00Z'};
  assert.equal(T.report(base,date).stale,true);
  assert.equal(T.report({...base,assignedAt:'2026-11-02T12:00:00Z'},date).stale,false);
  assert.equal(T.report({...base,stage:'Working'},date).stale,false);
  assert.equal(T.report({...base,assignedAt:null},date).stale,false);
});
test('follow-up status, stale cohort and case-insensitive account or domain searches combine',()=>{
  const s=seed(),rows=T.accounts(s,'capio',date),won=rows.find(a=>a.status==='Won');
  assert(won);
  assert.equal(T.followups(rows,'Won',won.domain.toUpperCase())[0].id,won.id);
  assert(T.followups(rows,'Won').every(a=>a.status==='Won'));
  assert.equal(T.followups(rows,'All','No such company').length,0);
  assert.equal(T.followups(rows,'Untouched 30+ days').length,rows.filter(a=>a.stale).length);
});
test('size breakdown totals reconcile with the headline metrics',()=>{
  const rows=T.accounts(seed(),'capio',date),total=T.summary(rows);
  for(const key of ['allocated','touched','meetings','won','pipeline','wonValue','stale']){
    assert.equal(T.BANDS.map(b=>T.summary(rows.filter(a=>a.size===b))[key]).reduce((a,b)=>a+b,0),total[key]);
  }
});
test('replies persist through serialization without changing partner-reported data',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='capio'),before=M.copy(s.accounts);
  const note=T.addNote(s,'capio',a.id,'  Please share the meeting outcome.  ',date);
  const saved=JSON.parse(JSON.stringify(s)),thread=T.thread(saved,'capio',a.id,date);
  assert.equal(thread.length,2);assert.equal(thread[0].author,'partner');assert.equal(thread[0].name,'Sarah Lim');
  assert.equal(thread[1].text,'Please share the meeting outcome.');assert.equal(thread[1].author,'you');
  assert.equal(thread[1].id,note.id);assert.deepEqual(s.accounts,before);
});
test('each company and partner has an isolated conversation including after reassignment',()=>{
  const s=seed(),[a,b]=s.accounts.filter(a=>a.partnerId==='capio');
  T.addNote(s,'capio',a.id,'Private to this company and partner.',date);
  assert.equal(T.thread(s,'capio',b.id,date).length,1);
  a.partnerId='jk';
  assert.throws(()=>T.thread(s,'capio',a.id,date),/no longer allocated/);
  assert.equal(T.thread(s,'jk',a.id,date).length,1);
  assert.equal(T.thread(s,'jk',a.id,date)[0].partnerName,'JK Technology');
  assert.equal(s.partnerConversations[T.key('capio',a.id)].length,2);
});
test('empty, oversized and unauthorized replies cannot create or change a conversation',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='capio'),before=M.copy(s);
  assert.throws(()=>T.addNote(s,'capio',a.id,' \n ',date),/Write a note/);
  assert.throws(()=>T.addNote(s,'capio',a.id,'x'.repeat(4001),date),/4,000/);
  assert.throws(()=>T.addNote(s,'jk',a.id,'Wrong partner',date),/no longer allocated/);
  assert.deepEqual(s,before);
});
test('empty allocations produce safe zero metrics',()=>{
  assert.deepEqual(T.summary([]),{allocated:0,touched:0,touchedPct:0,meetings:0,meetingsPct:0,pipeline:0,won:0,wonValue:0,stale:0});
});

test('reallocation updates both partner views while retaining the old conversation privately',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='capio');
  T.addNote(s,'capio',a.id,'Keep this note in the Capio conversation.',date);
  const capio=T.accounts(s,'capio',date).length,jk=T.accounts(s,'jk',date).length,total=s.accounts.length;
  M.assign(s,[a.id],'jk',{priority:'suggested',pipeline:'',confirmReassignment:true,date:date.toISOString()});
  assert.equal(T.accounts(s,'capio',date).length,capio-1);
  assert.equal(T.accounts(s,'jk',date).length,jk+1);
  assert.equal(s.accounts.length,total);
  assert.equal(T.accounts(s,'jk',date).find(row=>row.id===a.id).status,'Untouched');
  assert.equal(T.thread(s,'jk',a.id,date).length,1);
  assert.equal(s.partnerConversations[T.key('capio',a.id)][1].text,'Keep this note in the Capio conversation.');
  assert.throws(()=>T.thread(s,'capio',a.id,date),/no longer allocated/);
});

test('saved Accounts notes are readable in the shared conversation without changing stored data',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='capio');
  M.addAccountNote(s,a.id,'capio','An existing Accounts note.',{date:date.toISOString()});
  const before=M.copy(s),notes=T.thread(s,'capio',a.id,date);
  assert.equal(notes.length,3);
  assert.equal(notes.at(-1).text,'An existing Accounts note.');
  assert.equal(notes.at(-1).author,'you');
  assert.equal(notes.find(n=>n.author==='partner').name,'Sarah Lim');
  assert.deepEqual(s,before);
});

test('replies from both previous entry points merge once and remain stable after saving and reload',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='capio');
  T.addNote(s,'capio',a.id,'Partner detail reply.',date);
  M.addAccountNote(s,a.id,'capio','Accounts reply.',{date:date.toISOString()});
  let notes=T.thread(s,'capio',a.id,date);
  assert.equal(notes.length,3);
  assert.deepEqual(notes.filter(n=>n.author==='you').map(n=>n.text),['Partner detail reply.','Accounts reply.']);
  T.addNote(s,'capio',a.id,'Shared conversation reply.',date);
  const restored=M.copy(s);
  notes=T.thread(restored,'capio',a.id,date);
  assert.equal(notes.length,4);
  assert.equal(new Set(notes.map(n=>n.id)).size,4);
  assert.deepEqual(T.thread(restored,'capio',a.id,date),notes);
});

test('legacy Accounts notes stay scoped to their original partner after reallocation',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='capio');
  M.addAccountNote(s,a.id,'capio','Capio-only discussion.',{date:date.toISOString()});
  M.assign(s,[a.id],'jk',{priority:'suggested',confirmReassignment:true});
  assert.equal(T.thread(s,'jk',a.id,date).length,1);
  assert(!T.thread(s,'jk',a.id,date).some(n=>n.text==='Capio-only discussion.'));
  assert(s.accountThreads[a.id].capio.some(n=>n.text==='Capio-only discussion.'));
});

test('sample partner reporting varies products and deal values consistently without changing allocations',()=>{
  const s=seed(),before=M.copy(s),rows=T.accounts(s,'capio',date).filter(a=>a.fieldValues);
  assert.equal(new Set(rows.map(a=>a.product)).size,4);
  assert(new Set(rows.filter(a=>a.status==='Won').map(a=>a.deal)).size>=3);
  assert(rows.filter(a=>a.status!=='Won').every(a=>a.deal===0));
  for(const row of rows){const same=T.report(s.accounts.find(a=>a.id===row.id),date);assert.equal(same.product,row.product);assert.equal(same.deal,row.deal);}
  assert.deepEqual(s,before);
});

test('explicit reported values and newly imported accounts retain their supplied data',()=>{
  const s=seed(),a=s.accounts.find(a=>a.fieldValues);
  const explicit=T.report({...a,partnerUpdate:{product:'Custom devices',deal:81234}},date);
  assert.equal(explicit.product,'Custom devices');assert.equal(explicit.deal,81234);
  const imported=T.report({...a,id:'prospect-custom_com'},date);
  assert.equal(imported.product,a.fieldValues.product);assert.equal(imported.deal,a.fieldValues.deal);
  const changed=T.report({...a,fieldValues:{...a.fieldValues,product:'Printers',deal:12345}},date);
  assert.equal(changed.product,'Printers');assert.equal(changed.deal,12345);
  const changedLaptopDeal=T.report({...a,pipeline:12345,fieldValues:{...a.fieldValues,product:'Laptops',deal:12345}},date);
  assert.equal(changedLaptopDeal.product,'Laptops');assert.equal(changedLaptopDeal.deal,12345);
});


test('expected estimates never become actual deal values before a won closure',()=>{
  const base={id:'custom',name:'Example',pipeline:90000,fieldValues:{deal:72000}};
  for(const status of ['Untouched','Contacted','Meeting set','Interested','Lost']){
    const row=T.report({...base,partnerUpdate:{status,deal:65000}},date);
    assert.equal(row.expectedPipeline,90000);assert.equal(row.deal,0);
  }
  assert.equal(T.report({...base,partnerUpdate:{status:'Won',deal:65000}},date).deal,65000);
  assert.equal(T.report({...base,stage:'Won',fieldValues:{}},date).deal,0);
});
test('enrichment activity is scoped, searchable, filterable and remains historical after reassignment',()=>{
  const s=seed();M.syncPartnerProductRequirements(s,date);
  const before=M.copy(s),rows=T.enrichmentActivity(s,'capio');
  assert(rows.length);assert(rows.every(e=>e.type==='enrichment'&&e.partnerId==='capio'));
  const first=rows[0];assert(T.enrichmentActivity(s,'capio',{},first.account.domain.toUpperCase()).some(e=>e.id===first.id));
  assert(T.enrichmentActivity(s,'capio',{country:'No such country'}).length===0);
  assert.deepEqual(s,before);
  s.accounts.find(a=>a.id===first.accountId).partnerId='jk';
  assert(T.enrichmentActivity(s,'capio').some(e=>e.id===first.id));
  assert(!T.enrichmentActivity(s,'jk').some(e=>e.id===first.id));
});
