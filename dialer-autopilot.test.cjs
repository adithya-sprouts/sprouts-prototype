const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const model=require('./dialer-model.js');
const M=require('./campaigns-model.js');
const host={SproutsDialerModel:model};
vm.runInNewContext(fs.readFileSync(__dirname+'/dialer-autopilot.js','utf8'),{window:host,Date});
const auto=host.SproutsAutopilot;

function agentAssignment({failSave=false,blocked=false}={}){
  const agents=model.defaultAgents();agents.push({id:'draft-only',name:'Unpublished',published:false});
  const step={id:'call',channel:'Call',options:{callMode:'Autopilot',callPanel:{agentId:agents[0].id,agent:agents[0].name+' · v4',brief:'Keep this brief',from:'+14155550126',calendar:'dharam@sprouts.ai',ready:true}}};
  const campaign={id:'campaign',updated:'original',steps:[step],dialerRecords:{old:{agentId:agents[0].id,agentName:agents[0].name}}};
  const other={id:'other',steps:[structuredClone(step)]};let saves=0;
  const source=fs.readFileSync(__dirname+'/campaigns-v2.js','utf8');
  const method=source.slice(source.indexOf('    assignVoiceAgent('),source.indexOf('    reassignCallContacts('));
  const api=vm.runInNewContext('({'+method+'})',{load(){},db:{campaigns:[campaign,other],dialerAgents:agents},window:{SproutsDialerModel:model},M,isAutopilotStep:s=>s.options.callMode==='Autopilot',storageBlocked:blocked,save(){saves++;return !failSave;}});
  return {agents,step,campaign,other,choose:id=>api.assignVoiceAgent('campaign','call',id),get saves(){return saves;}};
}

test('changing an Autopilot agent preserves setup, past calls and other campaigns',()=>{
  const view=agentAssignment(),original=structuredClone(view.step.options.callPanel),history=JSON.stringify(view.campaign.dialerRecords),other=JSON.stringify(view.other);
  assert.equal(view.choose('ava-events').saved,true);
  assert.equal(view.step.options.callPanel.agentId,'ava-events');
  assert.equal(view.step.options.callPanel.agent,'Ava · Event follow-up · v7');
  for(const field of ['brief','from','calendar','ready'])assert.equal(view.step.options.callPanel[field],original[field]);
  assert.equal(auto.agent(view.step,view.agents).id,'ava-events');
  assert.equal(JSON.stringify(view.campaign.dialerRecords),history);assert.equal(JSON.stringify(view.other),other);
  assert.equal(view.saves,1);
});

test('unpublished agents and failed saves leave the previous campaign agent intact',()=>{
  for(const options of [{},{failSave:true},{blocked:true}]){
    const view=agentAssignment(options),before=JSON.stringify(view.campaign);
    for(const id of ['draft-only','missing'])assert.ok(view.choose(id).error);
    assert.equal(view.saves,0);assert.equal(JSON.stringify(view.campaign),before);
    if(options.failSave||options.blocked){assert.ok(view.choose('ava-events').error);assert.equal(JSON.stringify(view.campaign),before);}
  }
});

test('sample campaigns are added once without changing existing campaigns or agent drafts',()=>{
  const existing={id:'existing',name:'Keep my changes'},agents=[{id:'draft',draft:{name:'My agent draft'}}];
  const db={campaigns:[existing],dialerAgents:agents};
  assert.equal(auto.seed(db,M),true);
  assert.equal(db.campaigns.length,4);
  assert.equal(db.campaigns[0],existing);assert.equal(db.dialerAgents,agents);
  assert.equal(auto.seed(db,M),false);assert.equal(db.campaigns.length,4);
  for(const campaign of db.campaigns.slice(1)){
    assert.equal(campaign.steps[0].options.callMode,'AI agent');
    assert.equal(campaign.contactIds.length,campaign.sourcePeople.length);
    assert.ok(campaign.sourcePeople.every(p=>campaign.contactPositions[p.id]===campaign.steps[0].id));
    assert.ok(Object.values(campaign.dialerRecords).every(r=>r.step===campaign.steps[0].id&&r.mode==='Autopilot'&&r.agentId));
    for(const record of Object.values(campaign.dialerRecords).filter(record=>record.transcript)){
      assert.ok(record.transcript.startsWith('0:00 '+record.agentName.split(' · ')[0]+': '));
      assert.match(record.transcript,/\n0:05 /);
    }
  }
});
test('agent identity follows the assigned id and current published version, preserving draft separation',()=>{
  const agents=model.defaultAgents();agents[0].name='Updated qualifier';agents[0].version=5;agents[0].draft={name:'Unpublished name'};
  const step={options:{callPanel:{agentId:'ridge-outbound',agent:'Old agent name · v4'}}};
  assert.equal(auto.agent(step,agents).name,'Updated qualifier');
  assert.equal(auto.agent(step,agents).version,5);
  assert.equal(auto.agent({options:{callPanel:{agent:'Ava · Event follow-up · v6'}}},agents).id,'ava-events');
  assert.equal(auto.agent({options:{callPanel:{agent:'Removed agent'}}},agents),null);
});
test('campaign receipts merge with stored calls once and keep histories scoped to the selected call step',()=>{
  const campaign={dialerRecords:{a:{person:'p1',step:'one',outcome:'Interested'},b:{person:'p2',step:'two',outcome:'Not interested'}}};
  const saved={records:[{key:'a',id:'p1',outcome:'Meeting booked',transcript:'Saved transcript'}]};
  const result=auto.records(campaign,'one',saved);
  assert.equal(result.length,1);assert.equal(result[0].transcript,'Saved transcript');
  assert.equal(auto.records(campaign,'two')[0].id,'p2');
  assert.equal(saved.records.length,1);
});

test('sample booked meetings include a schedule without changing stored records or real bookings',()=>{
  const sample={key:'sample',id:'person',sample:true,mode:'Autopilot',outcome:'Meeting booked',time:'2026-11-27T12:00:00Z',contact:{name:'Alex Chen',email:'alex@example.test',timezone:'America/New_York'}};
  const campaign={steps:[{id:'call',options:{callPanel:{calendar:'Team calendar',duration:'45'}}}]};
  const saved={records:[sample]},before=JSON.stringify(saved);
  const record=auto.records(campaign,'call',saved)[0];
  assert.equal(record.meeting.startsAt,'2026-11-30T16:00:00.000Z');
  assert.equal(record.meeting.durationMinutes,45);
  assert.equal(record.meeting.timezone,'America/New_York');
  assert.equal(record.meeting.calendar,'Team calendar');
  assert.equal(record.meeting.attendeeName,'Alex Chen');
  assert.equal(record.meeting.bookedAt,sample.time);
  assert.equal(JSON.stringify(saved),before);
  for(const calendar of ['', 'Demo calendar']){
    const legacy={steps:[{id:'call',options:{callPanel:{calendar}}}]};
    assert.equal(auto.records(legacy,'call',saved)[0].meeting.calendar,'dharam@sprouts.ai');
  }
  const actual={...sample,sample:false},provided={...sample,meeting:{title:'Existing meeting',startsAt:'2026-12-01T18:00:00Z'}};
  assert.equal(auto.records(campaign,'call',{records:[actual]})[0].meeting,undefined);
  assert.equal(auto.records(campaign,'call',{records:[provided]})[0].meeting,provided.meeting);
});
test('campaign metrics distinguish contact progress from repeated call attempts and use latest outcomes',()=>{
  const people=[{id:'a',record:{},callStatus:'Meeting booked'},{id:'b',record:{},callStatus:'Not interested'},{id:'c',callStatus:'Yet to call'}];
  const records=[{id:'a'},{id:'a'},{id:'b'},{id:'other-campaign'}];
  assert.deepEqual(JSON.parse(JSON.stringify(auto.metrics(people,records))),{contacts:3,contacted:2,calls:3,interested:0,meetings:1,rejected:1});
});

test('the overview separates unique contacts from call attempts and reconciles every outcome segment',()=>{
  const people=[{id:'a'},{id:'b'},{id:'c'}];
  const records=[{key:'a-1',id:'a',outcome:'Not answered',duration:0},{key:'a-2',id:'a',outcome:'Interested',duration:60},
    {key:'b-1',id:'b',outcome:'Meeting booked',duration:120},{key:'b-1',id:'b',outcome:'Meeting booked',duration:120},
    {key:'other',id:'outside',outcome:'Interested',duration:500}];
  const before=JSON.stringify({people,records}),stats=auto.summary(people,records);
  assert.equal(stats.contacts,3);assert.equal(stats.called,2);assert.equal(stats.remaining,1);assert.equal(stats.percent,67);
  assert.equal(stats.calls,3);assert.equal(stats.reached,2);assert.equal(stats.reachedPercent,67);
  assert.equal(stats.talkSeconds,180);assert.equal(stats.averageSeconds,90);
  assert.equal(stats.groups.reduce((sum,group)=>sum+group.count,0),stats.calls);
  assert.equal(stats.groups.flatMap(group=>group.rows).reduce((sum,row)=>sum+row.count,0),stats.calls);
  assert.equal(stats.groups[1].rows[0].label,'Not answered');
  assert.equal(JSON.stringify({people,records}),before);
});

test('voicemail and phone-menu duration never inflates human talk time, and unknown outcomes stay separate',()=>{
  const records=[{id:'a',outcome:'Voicemail',duration:32},{id:'b',outcome:'Phone menu',duration:40},
    {id:'c',outcome:'Call not answered',duration:0},{id:'d',outcome:'Call failed',duration:5},
    {id:'e',outcome:'Custom outcome',duration:80},{id:'f',duration:20}];
  const stats=auto.summary(records.map(record=>({id:record.id})),records);
  assert.equal(stats.reached,0);assert.equal(stats.talkSeconds,0);assert.equal(stats.averageSeconds,null);
  assert.equal(stats.groups[1].count,4);assert.equal(stats.groups[2].count,2);
  assert.deepEqual(Array.from(stats.groups[2].rows,row=>row.label),['Custom outcome','No outcome saved']);
  const connected=auto.summary([{id:'a'},{id:'b'}],[{id:'a',outcome:'Not interested',duration:10},{id:'b',outcome:'Interested',duration:'invalid'}]);
  assert.equal(connected.reached,2);assert.equal(connected.averageSeconds,10);
});

test('an empty overview stays finite and a saved latest call remains available without its full history',()=>{
  const empty=auto.summary();
  for(const key of ['contacts','called','remaining','calls','percent','reached','reachedPercent','talkSeconds'])assert.equal(empty[key],0);
  assert.equal(empty.averageSeconds,null);assert.ok(empty.groups.every(group=>group.count===0&&group.percent===0));
  const record={key:'saved',id:'a',outcome:'Callback later',duration:45};
  const people=[{id:'a',record},{id:'a',record}];
  const snapshot=auto.summary(people,[]),full=auto.summary(people,[record]);
  assert.equal(snapshot.contacts,1);assert.equal(snapshot.called,1);assert.equal(snapshot.calls,1);assert.equal(snapshot.percent,100);
  assert.equal(snapshot.groups[0].rows[0].label,'Callback later');assert.equal(full.calls,1);
});

test('the sample campaign overview reports its actual reached, unanswered and remaining contacts',()=>{
  const db={campaigns:[]};auto.seed(db,M);
  const campaign=db.campaigns.find(c=>c.id==='sample-autopilot-inbound');
  const stats=auto.summary(campaign.sourcePeople,auto.records(campaign,campaign.steps[0].id));
  assert.equal(stats.contacts,18);assert.equal(stats.called,12);assert.equal(stats.remaining,6);assert.equal(stats.percent,67);
  assert.equal(stats.reached,9);assert.equal(stats.groups[1].count,3);assert.equal(stats.reachedPercent,75);
  assert.equal(stats.groups[0].rows.find(row=>row.label==='Meeting booked').count,3);
  assert.equal(stats.groups[0].rows.find(row=>row.label==='Interested').count,3);
  assert.equal(stats.groups[0].rows.find(row=>row.label==='Not interested').count,2);
});

test('Autopilot call records have playable mock audio while saved recordings and no-answer calls keep their behavior',()=>{
  const record={mode:'Autopilot',outcome:'Interested',duration:86,voice:'Samantha'};
  assert.equal(auto.recording(record),'audio/call-samantha-followup.wav');
  assert.equal(auto.recording({...record,outcome:'Meeting booked',voice:'Daniel'}),'audio/call-daniel-meeting.wav');
  assert.equal(auto.recording({...record,recording:'custom.wav'}),'custom.wav');
  assert.equal(auto.recording({...record,recordingPlan:[{file:'recorded.wav'}]}),'');
  assert.equal(auto.recording({...record,outcome:'Not answered',duration:0}),'');
  assert.equal(auto.recording({...record,mode:'Live Assist'}),'');
  assert.equal(auto.recording({mode:'Autopilot'}),'');
  for(const voice of ['Samantha','Daniel'])for(const outcome of ['Interested','Meeting booked']){
    const path=auto.recording({...record,voice,outcome});
    const file=fs.readFileSync(__dirname+'/studio/'+path);
    assert.equal(file.toString('ascii',0,4),'RIFF');assert.ok(file.length>10000);
  }
});

test('presentation refresh restores reset histories, varied outcomes and running/paused demo campaigns once',()=>{
  const db={campaigns:[]};auto.seed(db,M);
  for(const campaign of db.campaigns){campaign.dialerRecords={};campaign.status='Paused';}
  const contexts=db.campaigns.map(c=>({id:c.id,step:c.steps[0].id,mode:'Autopilot',voiceAgent:auto.agent(c.steps[0],model.defaultAgents()),people:c.sourcePeople.map(p=>({...p,id:String(p.id),role:p.title,atStep:true,restriction:''}))}));
  const now=Date.parse('2026-11-27T06:00:00Z');
  assert.equal(auto.restorePresentation(db,contexts,now),true);
  assert.deepEqual(db.campaigns.map(c=>c.status),['Running','Paused','Running']);
  assert.deepEqual(db.campaigns.map(c=>Object.keys(c.dialerRecords).length),[12,8,5]);
  for(const c of db.campaigns){
    const calls=Object.values(c.dialerRecords);
    assert.ok(calls.some(r=>r.outcome==='Meeting booked'&&r.meeting?.startsAt));
    assert.ok(calls.some(r=>r.outcome==='Interested'&&r.nextAction));
    assert.ok(calls.some(r=>r.duration>0&&r.transcript&&auto.recording(r)));
    assert.ok(calls.every(r=>r.step===c.steps[0].id&&r.mode==='Autopilot'&&r.agentId));
    assert.ok(calls.every(r=>now-Date.parse(r.time)<86400000));
    assert.equal(new Set(calls.map(r=>r.person)).size,calls.length);
  }
  const before=JSON.stringify(db);assert.equal(auto.restorePresentation(db,contexts,now),false);assert.equal(JSON.stringify(db),before);
  for(const c of db.campaigns)c.dialerRecords={};
  assert.equal(auto.restorePresentation(db,contexts,now),false);
  assert.ok(db.campaigns.every(c=>Object.keys(c.dialerRecords).length===0));
});

test('presentation refresh fills empty eligible Autopilot campaigns without changing drafts, Live Assist or existing calls',()=>{
  const create=(id,status='Paused')=>({id,status,steps:[{id:'call',options:{callPanel:{from:'+1 415 555 0100'}}}],dialerRecords:{},settings:{days:['Mon']}});
  const empty=create('empty'),existing=create('existing'),draft=create('draft','Draft'),live=create('live','Running'),archived={...create('archived'),archived:true};
  const actual={person:'already',step:'call',sample:false,outcome:'Interested',notes:'Keep this real demo call'};existing.dialerRecords.actual=actual;
  const agentDraft={name:'Keep unpublished behavior'},agents=[{id:'ridge',draft:agentDraft}];
  const db={campaigns:[empty,existing,draft,live,archived],dialerAgents:agents};
  const people=Array.from({length:12},(_,i)=>({id:'p'+i,name:'Person '+i,phone:'+1 202 555 0100',atStep:true,restriction:''}));
  people[1].restriction='dnc';people[2].restriction='region';people[3].atStep=false;people[4].phone='';
  const contexts=db.campaigns.map(c=>({id:c.id,step:'call',mode:c===live?'Live Assist':'Autopilot',voiceAgent:{id:'ridge',name:'Ridge'},people}));
  auto.restorePresentation(db,contexts);
  const calls=Object.values(empty.dialerRecords);assert.equal(calls.length,8);
  assert.ok(calls.every(r=>!['p1','p2','p3','p4'].includes(r.person)));
  assert.equal(existing.dialerRecords.actual,actual);assert.equal(Object.keys(existing.dialerRecords).length,1);
  assert.equal(Object.keys(draft.dialerRecords).length,0);assert.equal(draft.status,'Draft');
  assert.equal(Object.keys(live.dialerRecords).length,0);assert.equal(Object.keys(archived.dialerRecords).length,0);
  assert.equal(db.dialerAgents,agents);assert.equal(db.dialerAgents[0].draft,agentDraft);assert.equal(empty.status,'Paused');
});

test('presentation refresh preserves saved histories, held contacts and an unfinished caller',()=>{
  const step={id:'call',options:{callPanel:{}}};
  const existing={id:'stored',status:'Paused',steps:[step],dialerRecords:{}},empty={id:'empty',status:'Paused',steps:[step],dialerRecords:{}};
  const people=Array.from({length:6},(_,i)=>({id:'p'+i,name:'Person '+i,phone:'+1 202 555 0100',atStep:true,presentationEligible:i!==1}));
  const context=c=>({id:c.id,step:'call',mode:'Autopilot',voiceAgent:{id:'ridge',name:'Ridge'},people});
  const db={campaigns:[existing,empty]};
  auto.restorePresentation(db,[{...context(existing),history:[{id:'p1',notes:'Saved call, no receipt yet'}]},{...context(empty),activeId:'p2'}]);
  assert.equal(Object.keys(existing.dialerRecords).length,0);
  assert.ok(Object.values(empty.dialerRecords).every(r=>!['p1','p2'].includes(r.person)));
});

test('Live Assist and Autopilot campaign receipts reach the matching call-history step with their saved details',()=>{
  const source=fs.readFileSync(__dirname+'/campaigns-v2.js','utf8');
  const method=source.slice(source.indexOf('    callingStudio(requested,step){'),source.indexOf('    openSampleCallingQueue(){'));
  for(const mode of ['Live Assist','Autopilot']){
    const c={id:'regular-campaign',steps:[{id:'call',channel:'Call',options:{callMode:mode}}],dialerRecords:{saved:{person:'p1',step:'call',mode,sample:false,outcome:'Interested',transcript:'Saved conversation',recording:'audio/saved.wav',bdrId:'ananya'},other:{person:'p1',step:'other-call',mode,outcome:'Not answered'}}};
    const context={window:{SproutsAutopilot:auto},load(){},db:{campaigns:[c]},callingContext:()=>({mode}),channelControls:()=>({getState:()=>({})})};
    const api=vm.runInNewContext('({'+method+'})',context),result=api.callingStudio('regular-campaign','call');
    assert.equal(result.sampleRecords.length,1);assert.equal(result.sampleRecords[0].key,'saved');assert.equal(result.sampleRecords[0].transcript,'Saved conversation');
    assert.equal(result.sampleRecords[0].recording,'audio/saved.wav');assert.equal(result.sampleRecords[0].bdrId,'ananya');assert.equal(result.sampleRecords[0].mode,mode);
  }
});

test('presentation preparation respects campaign exclusions and individual holds before generating calls',()=>{
  const source=fs.readFileSync(__dirname+'/campaigns-v2.js','utf8');
  const method=source.slice(source.indexOf('    ensureAutopilotSamples(){'),source.indexOf('    dialerOverview(){'));
  const c=M.create('Demo'),step=M.step('Call');c.id='eligible-demo';c.status='Paused';step.id='call';step.options.callMode='Autopilot';c.steps=[step];
  const people=Array.from({length:6},(_,i)=>({id:'p'+i,name:'Person '+i,phone:'+1 202 555 0100',atStep:true}));
  c.contactStates={p1:'Paused',p2:'Replied'};c.excluded=['p3'];
  const db={campaigns:[c],autopilotSamplesVersion:1};
  const context={window:{SproutsAutopilot:auto},load(){},save:()=>true,storageBlocked:false,db,M:{eligible:(_,rows)=>rows.filter(p=>p.id!=='p4')},audience:()=>people,channelControls:()=>({getState:()=>({})}),localStorage:{getItem:()=>null},isAutopilotStep:()=>true,callingContext:()=>({id:c.id,step:'call',key:'demo:call',mode:'Autopilot',voiceAgent:{id:'ridge',name:'Ridge'},people})};
  const api=vm.runInNewContext('({'+method+'})',context);assert.equal(api.ensureAutopilotSamples(),true);
  assert.deepEqual(Object.values(c.dialerRecords).map(r=>r.person),['p0','p5']);
});
