const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=require('./dialer-model.js');
const people=Array.from({length:54},(_,i)=>({id:i+1,name:'Contact '+(i+1),company:'Example',phone:'+1 202 555 '+String(i).padStart(4,'0')}));

test('working hours use each recipient’s zone, weekdays and exclusive closing boundary',()=>{
  const person={timezone:'America/New_York'};
  const hours=stamp=>model.workingHours(person,{},Date.parse(stamp)).state;
  assert.equal(hours('2026-11-26T13:59:00Z'),'off');
  assert.equal(hours('2026-11-26T14:00:00Z'),'working');
  assert.equal(hours('2026-11-26T21:59:00Z'),'working');
  assert.equal(hours('2026-11-26T22:00:00Z'),'off');
  assert.equal(hours('2026-11-28T15:00:00Z'),'off');
  assert.equal(model.workingHours({timezone:'Asia/Kolkata'},{},Date.parse('2026-11-26T06:00:00Z')).state,'working');
  assert.equal(hours('2026-11-26T06:00:00Z'),'off');
});
test('working hours follow daylight saving, custom schedules and overnight windows',()=>{
  const person={timezone:'America/New_York'};
  assert.equal(model.workingHours(person,{},Date.parse('2026-07-15T13:00:00Z')).state,'working');
  assert.equal(model.workingHours(person,{},Date.parse('2026-11-26T13:00:00Z')).state,'off');
  const schedule={days:['Fri'],start:'22:00',end:'02:00'};
  assert.equal(model.workingHours(person,schedule,Date.parse('2026-11-28T04:00:00Z')).state,'working');
  assert.equal(model.workingHours(person,schedule,Date.parse('2026-11-28T06:59:00Z')).state,'working');
  assert.equal(model.workingHours(person,schedule,Date.parse('2026-11-28T07:00:00Z')).state,'off');
  assert.equal(model.workingHours(person,schedule,Date.parse('2026-11-29T06:00:00Z')).state,'off');
});
test('unknown timezone or invalid hours stay unknown instead of suggesting availability',()=>{
  for(const person of [{},{timezone:'Invalid/Timezone'}])assert.equal(model.workingHours(person).state,'unknown');
  assert.equal(model.workingHours({timezone:'UTC'},{start:'invalid'}).state,'unknown');
});
test('working contacts precede unknown and off-hours contacts without changing stable order or source data',()=>{
  const list=[{id:'off',timezone:'America/New_York'},{id:'unknown'},{id:'on-1',timezone:'Asia/Kolkata'},{id:'on-2',timezone:'Asia/Singapore'}];
  const now=Date.parse('2026-11-26T06:00:00Z');
  assert.deepEqual(model.prioritizeWorkingHours(list,{},now).map(p=>p.id),['on-1','on-2','unknown','off']);
  assert.deepEqual(list.map(p=>p.id),['off','unknown','on-1','on-2']);
});
test('manager history includes all callers and self; BDR history uses who actually made the call',()=>{
  const records=[{key:'self',id:'a',bdrId:'you'},{key:'team',id:'b',bdrId:'ananya'},{key:'legacy',id:'c'}];
  assert.deepEqual(model.visibleCallRecords(records,{role:'manager'}),records);
  assert.deepEqual(model.visibleCallRecords(records,{role:'bdr',viewer:'you',assignments:{a:'marcus',c:'marcus'}}).map(r=>r.key),['self']);
  assert.deepEqual(model.visibleCallRecords(records,{role:'bdr',viewer:'marcus',assignments:{a:'marcus',c:'marcus'}}).map(r=>r.key),['legacy']);
});

test('54 contacts are distributed evenly and stay with their BDR after audience reordering',()=>{
  const assigned=model.assignments(people,['you','ananya','marcus'],{},'campaign-4');
  for(const id of ['you','ananya','marcus'])assert.equal(Object.values(assigned).filter(v=>v===id).length,18);
  assert.deepEqual(model.assignments([...people].reverse(),['you','ananya','marcus'],{},'campaign-4'),assigned);
  assert.deepEqual(model.assignments(people,['you','ananya','marcus'],assigned,'different-seed'),assigned);
});
test('manual contact reassignment survives refresh and new contacts go to the least-loaded BDR',()=>{
  const assigned=model.assignments(people.slice(0,6),['you','ananya'],{},1);
  assigned[1]='you';
  const next=model.assignments(people.slice(0,7),['you','ananya'],assigned,1);
  assert.equal(next[1],'you');
  for(const p of people.slice(0,6))assert.equal(next[p.id],assigned[p.id]);
  assert.equal(Object.keys(next).length,7);
});
test('unknown BDRs, DNC entries and missing numbers never receive a calling assignment',()=>{
  const rows=[...people.slice(0,2),{id:'dnc',phone:'123',restriction:'dnc'},{id:'missing',phone:''},{id:'excluded',phone:'123',restriction:'excluded'}];
  const map=model.assignments(rows,['you','unknown'],{},1);
  assert.deepEqual(map,{1:'you',2:'you'});
  assert.deepEqual(model.assignments(rows,['unknown']),{});
  assert.deepEqual(model.validTeam(['you','you','unknown']).map(p=>p.id),['you']);
});
test('country restrictions can be called by a BDR and removing a BDR reroutes their pending contacts',()=>{
  const rows=[...people.slice(0,3),{id:4,phone:'123',restriction:'region'}];
  assert.equal(model.assignments(rows,['you','marcus'],{1:'ananya',2:'you',3:'marcus'},1)[4]!==undefined,true);
  const map=model.assignments(rows,['you'],{1:'ananya',2:'you',3:'marcus'},1);
  assert.deepEqual(Object.values(map),['you','you','you','you']);
});
test('historical performance is credited to the BDR who called, despite reassignment',()=>{
  const metrics=model.progress(people.slice(0,2),[{id:1,bdrId:'ananya',outcome:'Meeting booked'},{id:2,bdrId:'ananya',outcome:'Not answered'}],{1:'you',2:'you'});
  const ananya=metrics.find(p=>p.id==='ananya');
  assert.equal(ananya.assigned,0);assert.equal(ananya.called,2);assert.equal(ananya.answered,1);assert.equal(ananya.unanswered,1);assert.equal(ananya.meetings,1);
  assert.equal(metrics.find(p=>p.id==='you').called,0);
});
test('latest call and outcome classification preserve meaningful manager statuses',()=>{
  const records=[{id:1,time:'2026-11-24',outcome:'Not answered'},{id:1,time:'2026-11-25',outcome:'Not interested'}];
  assert.equal(model.callStatus(model.latestRecord(records,1)),'Not interested');
  assert.equal(model.callStatus({outcome:'Interested, follow up'}),'Interested');
  assert.equal(model.callStatus(), 'Yet to call');
});
test('brief drafts and published agent defaults do not share mutable arrays',()=>{
  const first=model.brief(people[0],'Existing campaign script');first.points[0].text='Edited';
  assert.equal(first.script,'Existing campaign script');assert.notEqual(model.brief(people[1]).points[0].text,'Edited');
  const agents=model.defaultAgents();agents[0].instructions[0]='Edited';agents[0].outcomes.push('Custom');
  assert.notEqual(model.defaultAgents()[0].instructions[0],'Edited');assert.equal(model.defaultAgents()[0].outcomes.includes('Custom'),false);
});
test('script editing retains all generated sections and multi-paragraph content',()=>{
  const script='### Opening\nHi Alex.\n\nA second opening paragraph.\n\n### Reason for calling\nReason.\n\n### Discovery question\nQuestion?\n\n### If there’s interest\nOffer a meeting.\n\n### Voicemail\nLeave a message.';
  const sections=model.scriptSections(script);
  assert.equal(sections.length,5);
  assert.equal(sections[0].body,'Hi Alex.\n\nA second opening paragraph.');
  assert.equal(sections.at(-1).title,'Voicemail');
  assert.equal(model.scriptSections(sections.map(s=>'### '+s.title+'\n'+s.body).join('\n\n')).at(-1).body,'Leave a message.');
});
const guideSections=model.scriptSections('### Opening\nHi Alex, this is Sprouts.\n\n### Reason for calling\nWe help teams find the right accounts.\n\n### Discovery question\nWhich CRM holds the lists today?\n\n### If there’s interest\nWould a short follow-up help?\n\n### Voicemail\nI will send a note.');
test('live script begins at Opening and moves only after rep speech, not buyer questions or a timer',()=>{
  assert.equal(model.scriptProgress(guideSections,[],90).active,0);
  assert.equal(model.scriptProgress(guideSections,[{role:'contact',text:'Which CRM? Would a meeting help?',at:0,duration:1}],90).active,0);
  const rep={role:'rep',text:'Hi Alex, this is Sprouts.',at:1,duration:4};
  assert.equal(model.scriptProgress(guideSections,[rep],2).active,0);
  const next=model.scriptProgress(guideSections,[rep],5);
  assert.equal(next.active,1);assert.deepEqual(next.completed,[0]);
});
test('live script follows discovery and next-step speech, collapsing completed sections and skipping Voicemail',()=>{
  const opening={role:'rep',text:'Hi Alex, this is Sprouts.',at:1,duration:4};
  const discovery={role:'rep',text:'Which CRM holds the lists today?',at:10,duration:5};
  const during=model.scriptProgress(guideSections,[opening,discovery],12);
  assert.equal(during.active,2);assert.deepEqual(during.completed,[0,1]);
  assert.equal(model.scriptProgress(guideSections,[opening,discovery],16,during).active,3);
  const close={role:'rep',text:'Would a short follow-up help?',at:20,duration:5};
  const done=model.scriptProgress(guideSections,[opening,discovery,close],26,during);
  assert.equal(done.active,null);assert.equal(done.total,4);assert.deepEqual(done.completed,[0,1,2,3]);
  assert.equal(done.completed.includes(4),false);
});
test('live script preserves progress across resume and ignores unfinished muted speech',()=>{
  const saved={rank:2,active:2,completed:[0,1]};
  assert.equal(model.scriptProgress(guideSections,[],0,saved).active,2);
  const partial={role:'rep',text:'Hi Alex',at:0,duration:3,complete:false};
  assert.equal(model.scriptProgress(guideSections,[partial],90).active,0);
  assert.equal(model.scriptProgress(guideSections,[{...partial,text:''}],90).active,0);
  assert.equal(model.scriptProgress([],[],90).total,0);
  const firstSpoken={role:'rep',text:'How is your team identifying the right accounts today?',at:10,duration:5};
  assert.equal(model.scriptProgress(guideSections,[firstSpoken],12).active,2);
  assert.equal(model.scriptProgress(guideSections,[firstSpoken],16).active,2);
});
test('the prototype follows the spoken phases without inventing a separate reason-for-calling turn',()=>{
  const fs=require('node:fs'),vm=require('node:vm'),scope={window:{}};
  vm.runInNewContext(fs.readFileSync(__dirname+'/studio/audio/live-dialogue.js','utf8'),scope);
  const timeline=scope.window.SproutsLiveDialogue.generic,stages=new Set();let previous={};
  for(const until of [0,2,6,12,16,26,30]){
    const turns=timeline.filter(t=>t.at<=until).map(t=>({...t,complete:until>=t.at+t.duration}));
    previous=model.scriptProgress(guideSections,turns,until,previous);stages.add(previous.active);
  }
  assert.deepEqual([...stages],[0,2,3,null]);
});

test('a greeting followed by a question highlights discovery as that question is spoken',()=>{
  const opening={role:'rep',text:'Hi, I’m calling from Sprouts.',at:0,duration:5,complete:false};
  assert.equal(model.scriptProgress(guideSections,[opening],1).active,0);
  const question={...opening,text:'Hi, I’m calling from Sprouts. How does your team pick which accounts to call?'};
  assert.equal(model.scriptProgress(guideSections,[question],3).active,2);
  assert.equal(model.scriptProgress(guideSections,[{...question,complete:true}],6).active,2);
});

test('script targets match job roles without confusing VP and CEO or sales companies',()=>{
  for(const role of ['CEO','Founder & CEO','Chief Executive Officer'])assert.equal(model.matchesScriptTarget({role},'ceo'),true);
  for(const title of ['VP Finance','SVP, Operations','EVP Sales','Senior Vice President of Sales'])assert.equal(model.matchesScriptTarget({title},'vp'),true);
  assert.equal(model.matchesScriptTarget({role:'Director of Sales'},'sales'),true);
  assert.equal(model.matchesScriptTarget({role:'Business Development Manager'},'sales'),true);
  assert.equal(model.matchesScriptTarget({role:'VP Finance'},'ceo'),false);
  assert.equal(model.matchesScriptTarget({role:'Chief of Staff',company:'Salesforce'},'sales'),false);
  assert.equal(model.matchesScriptTarget({role:''},'vp'),false);
});
test('personal contact scope stays separate from manager filters and generation targets',()=>{
  const people=[{id:'a',assigneeId:'you',role:'VP Sales'},{id:'b',assigneeId:'marcus',role:'VP Sales'},{id:'c',assigneeId:'you',role:'CEO'}];
  const own=model.ownedContacts(people,'you',true);
  assert.deepEqual(own.filter(p=>model.matchesScriptTarget(p,'vp')).map(p=>p.id),['a']);
  assert.deepEqual(model.ownedContacts(people,'unknown',true),[]);
  assert.equal(model.ownedContacts(people,'you',false).length,3);
  assert.equal(model.ownedContacts(people,'marcus',false).length,0);
});
test('compact metrics count contacts and their latest outcomes within the supplied scope',()=>{
  const people=[{record:{},callStatus:'Interested'},{record:{},callStatus:'Meeting booked'},{record:{},callStatus:'Not answered'},{callStatus:'Yet to call'}];
  assert.deepEqual(model.contactMetrics(people),{contacts:4,called:3,interested:1,meetings:1});
});

test('recipient local time honors explicit timezone, DST and unavailable location data',()=>{
  const winter=Date.parse('2026-11-25T12:00:00Z'),summer=Date.parse('2026-07-01T12:00:00Z');
  assert.match(model.recipientTime({timezone:'America/New_York',phone:'+91 99999 00000'},winter).time,/7:00 AM EST/);
  assert.match(model.recipientTime({timezone:'America/New_York'},summer).time,/8:00 AM EDT/);
  assert.equal(model.recipientTime({phone:'+1 (202) 555-0152'},winter).timezone,'America/New_York');
  assert.equal(model.recipientTime({phone:'',country:'United States'},winter).time,'Time zone unavailable');
  assert.equal(model.recipientTime({timezone:'not-a-zone'},winter).timezone,'');
});
test('known recipient location takes precedence over the phone area code',()=>{
  const time=model.recipientTime({location:'Seattle, United States',phone:'+1 (202) 555-0104'},Date.parse('2026-11-25T12:00:00Z'));
  assert.equal(time.timezone,'America/Los_Angeles');
  assert.match(time.time,/4:00 AM PST/);
});

test('Dialer step scope excludes the rest of the campaign audience and retains its call receipts',()=>{
  const audience=Array.from({length:59},(_,i)=>({id:String(i),phone:'+1 202 555 0100',atStep:i===0}));
  assert.deepEqual(model.stepContacts(audience).map(p=>p.id),['0']);
  assert.deepEqual(model.stepContacts(audience,[{id:'1'}]).map(p=>p.id),['0','1']);
  assert.deepEqual(model.stepContacts([{id:'blocked',phone:'+1',atStep:true,restriction:'dnc'}]),[]);
});

test('manual Live Assist remains callable when the campaign is paused',()=>{
  const pending={status:'Paused',atStep:true,eligible:true};
  assert.equal(model.callStepReady(pending),true);
  assert.equal(model.callStepReady({...pending,status:'Running'}),true);
  assert.equal(model.callStepReady({...pending,autopilot:true}),false);
  assert.equal(model.callStepReady({...pending,status:'Draft'}),false);
  assert.equal(model.callStepReady({...pending,status:'Completed'}),false);
});
test('manual queues still exclude held, suppressed, completed and blocked contacts',()=>{
  const pending={status:'Paused',atStep:true,eligible:true};
  for(const state of ['Paused','Finished','Excluded','Replied'])assert.equal(model.callStepReady({...pending,state}),false);
  for(const restriction of ['dnc','unavailable','excluded'])assert.equal(model.callStepReady({...pending,restriction}),false);
  assert.equal(model.callStepReady({...pending,eligible:false}),false);
  assert.equal(model.callStepReady({...pending,archived:true}),false);
  assert.equal(model.callStepReady({...pending,atStep:false}),false);
});
