const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./partners-model.js');
const seed = () => M.createSeed(new Date('2026-12-01T12:00:00Z'));
const sourceAccounts = (count=1) => Array.from({length:count},(_,i)=>({id:10000+i,name:`Prospect ${i+1}`,domain:`prospect-${i+1}.example`,industry:'Software',empCount:250,fit:92,tier:'P1',signals:3,signalTotal:12}));
const pendingAccounts = (s,count=1) => {const rows=M.prospectAccounts(s,sourceAccounts(count));s.accounts.push(...rows);return rows;};
const draft = s => ({name:'Test Partner',contact:'Alex',email:'alex@example.com',region:'APAC',discovery:'off',enrichment:true,campaigning:true,shareSignals:false,quota:{accounts:200,emails:600,phones:200},requiredFields:s.fields.map(f=>f.id)});

test('the default portfolio contains assigned accounts only and partner totals reconcile',()=>{
  const s=seed(), total=M.stats(s);
  assert.equal(s.accounts.filter(a=>!a.partnerId).length,0);
  assert.equal(total.allocated,s.accounts.length);
  assert.equal(total.pipeline,1575000);
  assert.equal(total.allocated,s.partners.reduce((n,p)=>n+M.stats(s,p.id).allocated,0));
  assert.equal(new Set(s.accounts.map(a=>a.domain)).size,s.accounts.length);
  assert(s.accounts.every(a=>M.partnerById(s,a.partnerId)?.status==='Active'));
});
test('onboarding validates details and creates an invited partner with defaults',()=>{
  const s=seed(), d=draft(s);
  assert.throws(()=>M.savePartner(s,{...d,email:'bad'}),/valid contact email/);
  const p=M.savePartner(s,d);
  assert.equal(p.status,'Invited');assert.equal(p.discovery,'off');assert.equal(p.shareSignals,false);
  assert.throws(()=>M.savePartner(s,d),/already exists/);
  assert.equal(s.partners.length,8);
});
test('quotas cannot be blank, fractional, negative, or less than usage',()=>{
  const s=seed(), p=s.partners[0], d={...draft(s),email:p.email};
  for(const accounts of ['',-1,1.2,163])assert.throws(()=>M.savePartner(s,{...d,quota:{...p.quota,accounts}},p.id),/whole number/);
  assert.equal(p.quota.accounts,240);
});
test('personalization saves independent feature access and restores it when editing',()=>{
  const s=seed(), data={...draft(s),personalization:true,personalizationFeatures:{website:true,scoring:false,savant:true}};
  const p=M.savePartner(s,data);
  assert.equal(p.personalization,true);
  assert.deepEqual(p.personalizationFeatures,{website:true,scoring:false,savant:true});
  const restored=M.copy(s), saved=M.partnerById(restored,p.id);
  M.savePartner(restored,{...saved,personalizationFeatures:{website:false,scoring:true,savant:false}},saved.id);
  assert.deepEqual(saved.personalizationFeatures,{website:false,scoring:true,savant:false});
  assert.deepEqual(p.personalizationFeatures,{website:true,scoring:false,savant:true});
});
test('personalization is off for older drafts and its parent gates every child permission',()=>{
  const s=seed(),p=M.savePartner(s,draft(s));
  assert.equal(p.personalization,false);
  assert.deepEqual(p.personalizationFeatures,{website:false,scoring:false,savant:false});
  M.savePartner(s,{...p,personalization:false,personalizationFeatures:{website:true,scoring:true,savant:true}},p.id);
  assert.deepEqual(p.personalizationFeatures,{website:false,scoring:false,savant:false});
});
test('bulk allocation is atomic on owner conflicts and requires explicit reassignment',()=>{
  const s=seed(), queue=pendingAccounts(s)[0], owned=s.accounts.find(a=>a.partnerId==='capio'), capioBefore=M.stats(s,'capio').allocated, jkBefore=M.stats(s,'jk').allocated;
  const before=M.copy(s);
  assert.throws(()=>M.assign(s,[queue.id,owned.id],'jk',{priority:'P0',pipeline:50000}),/conflict/);
  assert.deepEqual(s,before);
  M.assign(s,[queue.id,owned.id],'jk',{priority:'P0',pipeline:50000,confirmReassignment:true});
  assert.equal(queue.partnerId,'jk');assert.equal(owned.partnerId,'jk');assert.equal(queue.pipeline,50000);
  assert.equal(M.stats(s,'capio').allocated,capioBefore-1);assert.equal(M.stats(s,'jk').allocated,jkBefore+2);
});
test('invited partners cannot receive allocations and suggested priorities preserve account tiers',()=>{
  const s=seed(), a=pendingAccounts(s)[0];
  assert.throws(()=>M.assign(s,[a.id],'dori',{priority:'P0'}),/active partner/);
  M.assign(s,[a.id],'nemo',{priority:'suggested',pipeline:''});
  assert.equal(a.priority,a.tier);assert.equal(a.stage,'Assigned');assert.equal(a.pipeline,0);
});
test('credit approvals top up separate quotas exactly once and leave usage unchanged',()=>{
  const s=seed(), p=M.partnerById(s,'nanyang'), used=M.copy(p.used), old=p.quota.accounts;
  M.decide(s,'req-2','Approved');assert.equal(p.quota.accounts,old+100);assert.deepEqual(p.used,used);
  assert.throws(()=>M.decide(s,'req-2','Approved'),/already been reviewed/);
  assert.equal(p.quota.accounts,old+100);
});
test('account approvals cannot steal ownership, and exclusions approve only clear accounts',()=>{
  const s=seed(), r=s.requests.find(r=>r.id==='req-3'), old=M.copy(s);
  assert.equal(M.conflicts(s,r).length,1);
  assert.throws(()=>M.decide(s,r.id,'Approved'),/already belongs/);assert.deepEqual(s,old);
  M.decide(s,r.id,'Approved',{skipConflicts:true});
  assert.equal(s.accounts.find(a=>a.domain==='micron.com').partnerId,'capio');
  assert.equal(s.accounts.find(a=>a.domain==='cloudflare.com').partnerId,'jk');
  assert.equal(r.approvedCount,1);assert.equal(r.excludedCount,1);
});
test('rejections require a reason and preserve allocations and quotas',()=>{
  const s=seed(), partners=M.copy(s.partners),accounts=M.copy(s.accounts);
  assert.throws(()=>M.decide(s,'req-4','Rejected'),/reason/);
  M.decide(s,'req-4','Rejected',{reason:'Use the available phone credits first.'});
  assert.deepEqual(s.partners,partners);assert.deepEqual(s.accounts,accounts);
  assert.equal(s.requests.find(r=>r.id==='req-4').decisionReason,'Use the available phone credits first.');
});
test('quarter rollover resets usage and prevents previous-quarter top-ups',()=>{
  const s=seed(), quota=M.copy(s.partners[0].quota);
  M.syncQuarter(s,new Date('2027-01-01T12:00:00Z'));
  assert.equal(s.quarter,'2027-Q1');assert.equal(s.partners[0].used.accounts,0);assert.deepEqual(s.partners[0].quota,quota);
  assert.throws(()=>M.decide(s,'req-2','Approved'),/previous quarter/);
});
test('field validation rejects duplicate names and unusable select options',()=>{
  const s=seed();
  assert.throws(()=>M.saveField(s,{name:'Status',type:'Text'}),/already exists/);
  assert.throws(()=>M.saveField(s,{name:'Outcome',type:'Single select',options:['Won','Won']}),/two unique options/);
  const f=M.saveField(s,{name:'Outcome',type:'Single select',options:['Won','Lost','Won']});
  assert.deepEqual(f.options,['Won','Lost']);
});
test('saved Status naming upgrades without changing field IDs, added options or account values',()=>{
  const s=seed(),field=s.fields.find(f=>f.id==='meeting');
  field.name='Meeting status';field.options.push('Follow-up needed');
  const accounts=M.copy(s.accounts),requirements=s.partners.map(p=>M.copy(p.requiredFields));
  M.syncSetupFields(s);
  assert.equal(field.name,'Status');assert.equal(field.id,'meeting');
  assert.deepEqual(field.options,['Not started','Scheduled','Held','No-show','Follow-up needed']);
  assert.deepEqual(s.accounts,accounts);assert.deepEqual(s.partners.map(p=>p.requiredFields),requirements);
  const restored=M.copy(s);M.syncSetupFields(restored);assert.deepEqual(restored,s);
});
test('reusable custom fields are selected independently and are not auto-added to new partners',()=>{
  const s=seed(),field=M.saveField(s,{name:'Expected close date',type:'Date'});
  const p=s.partners[0],other=s.partners[1],otherBefore=M.copy(other.requiredFields);
  assert.deepEqual(M.partnerRequiredFields(s),['meeting','deal']);
  M.savePartner(s,{...M.copy(p),requiredFields:[...M.partnerRequiredFields(s,p),field.id]},p.id);
  const restored=JSON.parse(JSON.stringify(s)),saved=M.partnerById(restored,p.id);
  assert(restored.fields.some(f=>f.id===field.id));
  assert(M.partnerRequiredFields(restored,saved).includes(field.id));
  assert.deepEqual(M.partnerRequiredFields(restored,restored.partners[1]),otherBefore);
  const next=M.savePartner(restored,{...draft(restored),requiredFields:M.partnerRequiredFields(restored)});
  assert.deepEqual(next.requiredFields,['meeting','deal']);
  M.savePartner(restored,{...M.copy(saved),requiredFields:saved.requiredFields.filter(id=>id!==field.id)},saved.id);
  assert(!M.partnerRequiredFields(restored,saved).includes(field.id));
  assert(restored.fields.some(f=>f.id===field.id));
});
test('all three discovery modes persist without changing independent feature switches',()=>{
  const s=seed();
  for(const discovery of ['off','notify','approval']){
    const p=M.savePartner(s,{...draft(s),email:`${discovery}@example.com`,discovery,enrichment:false,campaigning:true,shareSignals:true,personalization:false});
    const saved=M.partnerById(JSON.parse(JSON.stringify(s)),p.id);
    assert.equal(saved.discovery,discovery);assert.equal(saved.enrichment,false);
    assert.equal(saved.campaigning,true);assert.equal(saved.shareSignals,true);assert.equal(saved.personalization,false);
  }
});
test('assigning the current owner keeps completed work and assignment date',()=>{
  const s=seed(),a=s.accounts.find(a=>a.stage==='Won'),date=a.assignedAt;
  M.assign(s,[a.id],a.partnerId,{priority:'P1',pipeline:''});assert.equal(a.stage,'Won');assert.equal(a.assignedAt,date);
});
test('automatic distribution respects active partners, capacity and a review before mutation',()=>{
  const s=seed(),allocatedBefore=M.stats(s).allocated,ids=pendingAccounts(s,12).map(a=>a.id),before=M.copy(s);
  const plan=M.planDistribution(s,ids);assert.deepEqual(s,before);assert.equal(plan.length,12);
  assert(plan.every(row=>M.partnerById(s,row.partnerId).status==='Active'));
  M.applyDistribution(s,plan,{priority:'suggested',pipeline:25000});
  assert.equal(M.stats(s).allocated,allocatedBefore+12);
  assert(s.partners.every(p=>M.stats(s,p.id).allocated<=p.capacity));
});
test('automatic distribution refuses an insufficient or stale plan without partial changes',()=>{
  const s=seed(),ids=pendingAccounts(s,2).map(a=>a.id);
  const plan=M.planDistribution(s,ids);M.assign(s,[ids[1]],'nemo',{priority:'P1'});
  const before=M.copy(s);assert.throws(()=>M.applyDistribution(s,plan,{priority:'suggested'}),/already allocated/);assert.deepEqual(s,before);
  s.partners.forEach(p=>p.capacity=M.stats(s,p.id).allocated);
  assert.throws(()=>M.planDistribution(s,[ids[0]]),/not enough partner capacity/);
});
test('removing a shared field clears partner requirements and preserves recorded account values',()=>{
  const s=seed(),a=s.accounts.find(a=>a.fieldValues),old=M.copy(a.fieldValues);
  M.removeField(s,'meeting');
  assert(!s.fields.some(f=>f.id==='meeting'));assert(s.partners.every(p=>!p.requiredFields.includes('meeting')));assert.deepEqual(a.fieldValues,old);
});

test('signal coverage upgrade varies legacy totals without changing account ownership or pipeline',()=>{
  const s=seed();
  delete s.signalCoverageVersion;
  s.accounts.forEach(a=>a.signalTotal=9);
  const allocations=s.accounts.map(({id,partnerId,priority,stage,pipeline,assignedAt})=>({id,partnerId,priority,stage,pipeline,assignedAt}));
  M.syncSignalCoverage(s);
  assert(new Set(s.accounts.map(a=>a.signalTotal)).size>6);
  assert(s.accounts.some(a=>a.signalTotal===25));
  assert(s.accounts.every(a=>a.signals>=0&&a.signals<=a.signalTotal));
  assert.deepEqual(s.accounts.map(({id,partnerId,priority,stage,pipeline,assignedAt})=>({id,partnerId,priority,stage,pipeline,assignedAt})),allocations);
  const upgraded=M.copy(s);M.syncSignalCoverage(s);assert.deepEqual(s,upgraded);
});


test('legacy unassigned accounts are allocated while existing ownership and commercial data are preserved',()=>{
  const s=seed();delete s.allocationWorkflowVersion;
  const cleared=new Set(s.accounts.slice(0,6).map(a=>a.id));
  s.accounts.filter(a=>cleared.has(a.id)).forEach(a=>{a.partnerId=null;a.stage='Unallocated';a.assignedAt=null;});
  const retained=M.copy(s.accounts.filter(a=>!cleared.has(a.id))),quotas=s.partners.map(p=>M.copy(p.quota));
  M.syncAssignedPortfolio(s,new Date('2026-12-01T12:00:00Z'));
  assert(s.accounts.every(a=>M.partnerById(s,a.partnerId)?.status==='Active'));
  assert.deepEqual(s.accounts.filter(a=>!cleared.has(a.id)),retained);
  assert.deepEqual(s.partners.map(p=>p.quota),quotas);
  const upgraded=M.copy(s);M.syncAssignedPortfolio(s);assert.deepEqual(s,upgraded);
});
test('preparing selected Prospects is read-only and matches companies by normalized domain',()=>{
  const s=seed(),before=M.copy(s),existing=s.accounts.find(a=>a.domain==='stripe.com');
  const rows=M.prospectAccounts(s,[{id:1,name:'Stripe',domain:'https://www.STRIPE.com/payments'},...sourceAccounts(),{name:'Same prospect',domain:'HTTPS://PROSPECT-1.EXAMPLE/'}]);
  assert.equal(rows.length,2);assert.equal(rows[0].id,existing.id);assert.equal(rows[1].domain,'prospect-1.example');
  assert.deepEqual(s,before);
});
test('assigning new Prospects imports each company once with its chosen partner, priority and pipeline',()=>{
  const s=seed(),before=s.accounts.length,records=sourceAccounts(2);
  const count=M.assignProspects(s,records,'nemo',{priority:'P0',pipeline:500000});
  assert.equal(count,2);assert.equal(s.accounts.length,before+2);
  records.forEach(r=>{const a=s.accounts.find(a=>a.domain===r.domain);assert.equal(a.partnerId,'nemo');assert.equal(a.priority,'P0');assert.equal(a.pipeline,500000);assert.equal(a.employees,250);});
  M.assignProspects(s,records,'nemo',{priority:'suggested',pipeline:''});
  assert.equal(s.accounts.length,before+2);assert(s.accounts.every(a=>a.partnerId));
  const restored=M.copy(s);M.syncAssignedPortfolio(restored);assert.deepEqual(restored,s);
});
test('failed Prospects assignment leaves neither new rows nor partial reassignment',()=>{
  const s=seed(),existing=s.accounts.find(a=>a.partnerId==='capio'),records=[...sourceAccounts(),{name:existing.name,domain:existing.domain}],before=M.copy(s);
  assert.throws(()=>M.assignProspects(s,records,'dori',{priority:'P0'}),/active partner/);assert.deepEqual(s,before);
  assert.throws(()=>M.assignProspects(s,records,'jk',{priority:'P0'}),/conflict/);assert.deepEqual(s,before);
  M.assignProspects(s,records,'jk',{priority:'P0',confirmReassignment:true});
  assert.equal(s.accounts.length,before.accounts.length+1);
  assert.equal(s.accounts.find(a=>a.id===existing.id).partnerId,'jk');
});
test('invalid selected company data cannot create an account',()=>{
  const s=seed(),before=M.copy(s);
  assert.throws(()=>M.assignProspects(s,[{name:'Missing website'}],'nemo',{priority:'P1'}),/valid website/);assert.deepEqual(s,before);
});
test('Prospects automatic distribution is read-only until apply and imports assigned rows atomically',()=>{
  const s=seed(),records=sourceAccounts(3),before=M.copy(s),plan=M.planProspectDistribution(s,records);
  assert.deepEqual(s,before);assert.equal(plan.length,3);
  M.applyProspectDistribution(s,records,plan,{priority:'suggested',pipeline:250000});
  assert.equal(s.accounts.length,before.accounts.length+3);assert(s.accounts.every(a=>a.partnerId));
});
test('a stale Prospects distribution plan cannot leave imported accounts behind',()=>{
  const s=seed(),records=sourceAccounts(2),plan=M.planProspectDistribution(s,records);
  s.partners.forEach(p=>p.capacity=M.stats(s,p.id).allocated);
  const before=M.copy(s);
  assert.throws(()=>M.applyProspectDistribution(s,records,plan,{priority:'P0'}),/capacity/);assert.deepEqual(s,before);
});


test('assignment state preselects the current partner for one account or a shared partner selection',()=>{
  assert.deepEqual(M.assignmentState([{partnerId:'nemo'}]),{reassign:true,partnerId:'nemo',multiplePartners:false});
  assert.deepEqual(M.assignmentState([{partnerId:'nemo'},{partnerId:'nemo'}]),{reassign:true,partnerId:'nemo',multiplePartners:false});
});
test('new, mixed and different-partner selections never prefill an arbitrary partner',()=>{
  assert.deepEqual(M.assignmentState([{partnerId:null}]),{reassign:false,partnerId:'',multiplePartners:false});
  assert.deepEqual(M.assignmentState([{partnerId:'nemo'},{partnerId:null}]),{reassign:false,partnerId:'',multiplePartners:false});
  assert.deepEqual(M.assignmentState([{partnerId:'nemo'},{partnerId:'jk'}]),{reassign:true,partnerId:'',multiplePartners:true});
});
test('viewing an account notes thread is read-only and contains both HP and partner participants',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='nemo'),before=M.copy(s),notes=M.accountNotes(s,a.id);
  assert.equal(notes.length,2);assert.deepEqual(notes.map(n=>n.side),['hp','partner']);
  assert(notes.every(n=>n.partnerId==='nemo'));assert.deepEqual(s,before);
});
test('new account notes persist and remain isolated from other accounts',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='nemo');
  const note=M.addAccountNote(s,a.id,'nemo','  Please share the next outreach update.  ');
  assert.equal(note.text,'Please share the next outreach update.');assert.equal(note.author,'You');
  assert.equal(M.accountNotes(s,a.id).length,3);
  const unrelated=s.accounts.find(row=>row.id!==a.id);
  assert(!M.accountNotes(s,unrelated.id).some(n=>n.id===note.id));
  const restored=M.copy(s);assert.deepEqual(M.accountNotes(restored,a.id),M.accountNotes(s,a.id));
});
test('reassignment retains earlier notes without exposing them in the new partner thread',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='nemo');
  M.addAccountNote(s,a.id,'nemo','Nemo outreach update.');
  M.assign(s,[a.id],'jk',{priority:'suggested',confirmReassignment:true});
  assert(!M.accountNotes(s,a.id).some(n=>n.text==='Nemo outreach update.'));
  assert(s.accountThreads[a.id].nemo.some(n=>n.text==='Nemo outreach update.'));
  const before=M.copy(s);assert.throws(()=>M.addAccountNote(s,a.id,'nemo','Stale reply.'),/partner changed/);assert.deepEqual(s,before);
});
test('blank or oversized notes do not change stored discussions',()=>{
  const s=seed(),a=s.accounts.find(a=>a.partnerId==='nemo'),before=M.copy(s);
  assert.throws(()=>M.addAccountNote(s,a.id,'nemo','   '),/Write a note/);
  assert.throws(()=>M.addAccountNote(s,a.id,'nemo','x'.repeat(4001)),/4,000/);
  assert.deepEqual(s,before);
});


test('company-size reporting counts each employee-size boundary and unknown once',()=>{
  const values=[0,199,200,999,1000,4999,5000,19999,20000,null,undefined,-1,NaN];
  const result=M.companySizeSummary(values.map(employees=>({employees})));
  assert.deepEqual(result.map(row=>row.count),[2,2,2,2,1,4]);
  assert.equal(result.reduce((n,row)=>n+row.count,0),values.length);
  assert(M.companySizeSummary([]).every(row=>row.count===0));
});
test('report and enrichment history migration preserves settings and does not re-add removed widgets',()=>{
  const s=seed(),before=M.copy(s.accounts);M.syncPartnerProductRequirements(s);
  assert(s.widgets.includes('company-size'));assert(s.partnerActivity.length>0);assert.deepEqual(s.accounts,before);
  const count=s.partnerActivity.length;s.widgets=s.widgets.filter(id=>id!=='company-size');
  M.syncPartnerProductRequirements(s);assert(!s.widgets.includes('company-size'));assert.equal(s.partnerActivity.length,count);
});
test('recording enrichment keeps ownership and quotas intact and rejects invalid counts',()=>{
  const s=seed(),account=s.accounts.find(a=>a.partnerId==='capio'),partners=M.copy(s.partners),accounts=M.copy(s.accounts);
  const event=M.recordPartnerEnrichment(s,account.id,{emails:4,phones:2});
  assert.equal(event.partnerId,'capio');assert.equal(event.emails,4);assert.equal(event.phones,2);
  assert.deepEqual(s.accounts,accounts);assert.deepEqual(s.partners,partners);
  const before=M.copy(s);assert.throws(()=>M.recordPartnerEnrichment(s,account.id,{emails:-1}),/valid enriched/);assert.deepEqual(s,before);
});
test('edited top-up amounts preserve the original request and only change quotas on approval',()=>{
  const s=seed(),p=M.partnerById(s,'nanyang'),quota=M.copy(p.quota),used=M.copy(p.used),request=s.requests.find(r=>r.id==='req-2'),original=M.copy(request.credits);
  M.updateCreditRequest(s,'req-2',{accounts:'20',emails:'50',phones:'10'});
  assert.deepEqual(p.quota,quota);assert.deepEqual(request.credits,original);
  M.decide(s,'req-2','Approved');
  assert.deepEqual(request.approvedCredits,{accounts:20,emails:50,phones:10});
  assert.deepEqual(p.quota,{accounts:quota.accounts+20,emails:quota.emails+50,phones:quota.phones+10});assert.deepEqual(p.used,used);
  assert.deepEqual(request.credits,original);assert.throws(()=>M.updateCreditRequest(s,'req-2',{accounts:1,emails:1,phones:1}),/pending/);
});
test('invalid edits and rejected adjusted top-ups never mutate quotas',()=>{
  const s=seed(),before=M.copy(s);
  for(const amounts of [{accounts:'',emails:2,phones:1},{accounts:-1,emails:2,phones:1},{accounts:1.2,emails:2,phones:1},{accounts:0,emails:0,phones:0}]){
    assert.throws(()=>M.updateCreditRequest(s,'req-2',amounts));assert.deepEqual(s,before);
  }
  M.updateCreditRequest(s,'req-2',{accounts:1,emails:2,phones:3});const quotas=s.partners.map(p=>M.copy(p.quota));
  M.decide(s,'req-2','Rejected',{reason:'Use current allocation first.'});assert.deepEqual(s.partners.map(p=>p.quota),quotas);
});
