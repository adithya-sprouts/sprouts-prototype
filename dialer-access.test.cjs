const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const model=require('./dialer-model.js');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');

test('the live queue prioritizes working hours after applying ownership, completion and calling restrictions',()=>{
  const source=read('campaigns-v2.js');
  const method=source.slice(source.indexOf('  function dueLiveContacts(ctx,stored,bdrId=\'\')'),source.indexOf('  function ensureSampleCallQueue()'));
  const now=Date.parse('2026-11-26T06:00:00Z');
  const context={window:{SproutsDialerModel:{prioritizeWorkingHours:(people,schedule)=>model.prioritizeWorkingHours(people,schedule,now)}}};
  vm.createContext(context);vm.runInContext(method,context);
  const person=(id,timezone,extra={})=>({id,timezone,due:true,assigneeId:'you',...extra});
  const ctx={mode:'Live Assist',assignmentOnly:true,schedule:{},people:[person('off','America/New_York'),person('on','Asia/Kolkata'),person('other','Asia/Kolkata',{assigneeId:'ananya'}),person('done','Asia/Kolkata'),person('blocked','Asia/Kolkata',{restriction:'dnc'})]};
  assert.deepEqual(Array.from(context.dueLiveContacts(ctx,{records:[{id:'done'}]},'you'),p=>p.id),['on','off']);
});

test('Autopilot fallback contacts reach only their assigned BDRs after the shared setup is saved',()=>{
  const source=read('campaigns-v2.js');
  const methods=source.slice(source.indexOf('  function callingContext(c,s,rules)'),source.indexOf('  function ensureSampleCallQueue()'));
  const people=[
    {id:'ai',name:'AI contact',phone:'+1 415 555 0100'},
    {id:'live-1',name:'Moved one',phone:'+91 98450 22190',restriction:'region'},
    {id:'live-2',name:'Moved two',phone:'+49 30 5550 0105',restriction:'region'},
    {id:'blocked',name:'Blocked',phone:'+1 415 555 0101',restriction:'dnc'}
  ];
  const panel={liveSetupVersion:2,countryAction:'live',assigneeIds:['ananya','marcus'],assignments:{'live-1':'ananya','live-2':'marcus'}};
  const step={id:'call',options:{callMode:'Autopilot',callPanel:panel}};
  const campaign={id:'fallback',status:'Running',settings:{},contactPositions:Object.fromEntries(people.map(p=>[p.id,'call']))};
  const context={key:'test',db:{},storageBlocked:false,audience:()=>people,M:{eligible:(_,rows)=>rows},isAutopilotStep:()=>true,historicalCallContacts:()=>({}),callRestriction:person=>person.restriction||'',window:{SproutsDialerModel:model,SproutsCallPanel:{effectivePeople:(_,rows)=>rows},SproutsAutopilot:{agent:()=>({name:'Ridge'})}}};
  vm.createContext(context);vm.runInContext(methods,context);
  const ctx=context.callingContext(campaign,step,{numbers:[],calling:{}});
  assert.equal(ctx.assignmentOnly,true);
  const stored={auto:{saved:true,routedIds:['live-1','live-2']},records:[]};
  assert.deepEqual(Array.from(context.dueLiveContacts(ctx,stored,'ananya'),p=>p.id),['live-1']);
  assert.deepEqual(Array.from(context.dueLiveContacts(ctx,stored,'marcus'),p=>p.id),['live-2']);
  assert.deepEqual(Array.from(context.dueLiveContacts(ctx,stored,'you'),p=>p.id),[]);
  stored.records=[{id:'live-1'}];
  assert.equal(context.dueLiveContacts(ctx,stored,'ananya').length,0);
});

test('BDR phone numbers render as text and stale purchase, release or edit events cannot mutate them',()=>{
  const events={},updates=[],notices=[];
  const root={isConnected:true,dataset:{},innerHTML:'',addEventListener:(name,fn)=>events[name]=fn};
  const settings={numbers:[{id:'line',number:'+1 415 555 0100',location:'San Francisco',country:'United States',status:'Connected',usedFor:'Live Assist only',agent:'Rep dialer pool',capabilities:'Voice',acquired:'25 Nov'}]};
  const host={SproutsDialerModel:model,SproutsDialerHome:{role:'bdr'},SproutsCampaigns:{dialerSettings:()=>settings,updateDialerSettings(...args){updates.push(args);return {saved:true};}}};
  const context={window:host,ic:()=>'',goModule(){},toast:text=>notices.push(text),document:{getElementById:()=>({firstElementChild:root}),createElement(){throw Error('BDRs must not open number edit dialogs');}}};
  vm.runInNewContext(read('dialer-settings.js'),context);
  host.SproutsDialerSettings.open('phone');
  assert.match(root.innerHTML,/Live Assist only/);
  assert.match(root.innerHTML,/Rep dialer pool/);
  assert.doesNotMatch(root.innerHTML,/data-ds="buy"|data-ds="release"|data-ds-number-use|<select/);
  for(const action of ['buy','release']){
    const target={disabled:false,dataset:{ds:action,id:'line'},hasAttribute:()=>false};
    events.click({target:{closest:()=>target}});
  }
  events.change({target:{value:'Autopilot only',dataset:{dsNumberUse:'line'},matches:selector=>selector==='[data-ds-number-use]'}});
  assert.equal(updates.length,0);
  assert.match(notices[0],/Only managers/);
  host.SproutsDialerHome.role='manager';host.SproutsDialerSettings.open('phone');
  assert.match(root.innerHTML,/data-ds="buy"/);
  assert.match(root.innerHTML,/data-ds-number-use="line"/);
  assert.match(root.innerHTML,/data-ds="release"/);
});

test('phone number mutation API rejects BDR writes before loading or saving state; manager controls still work',()=>{
  const source=read('campaigns-v2.js');
  const method=source.slice(source.indexOf('    updateDialerSettings(action,payload){'),source.indexOf('    openStudioCampaign(cid,sid)'));
  const numbers=[{id:'line',number:'+1 415 555 0100',usedFor:'Live Assist only'}];
  const db={campaigns:[],channelSettings:{numbers,audit:[]}};
  const host={SproutsDialerModel:model,SproutsDialerHome:{role:'bdr'}};
  let loads=0,saves=0;
  const context={window:host,db,load:()=>loads++,storageBlocked:false,channelControls:()=>({getState(){}}),save:()=>{saves++;return true;},M:{uid:()=> 'new-line'}};
  const api=vm.runInNewContext('({'+method+'})',context);
  const before=JSON.stringify(db);
  for(const action of ['buy-number','number-use','release-number'])assert.match(api.updateDialerSettings(action,{id:'line',number:'+1 415 555 0101',value:'Autopilot only'}).error,/Only managers/);
  assert.equal(loads,0);assert.equal(saves,0);assert.equal(JSON.stringify(db),before);
  host.SproutsDialerHome.role='manager';
  assert.equal(api.updateDialerSettings('number-use',{id:'line',value:'Autopilot only'}).saved,true);
  assert.equal(numbers[0].usedFor,'Autopilot only');
  assert.equal(api.updateDialerSettings('buy-number',{number:'+1 415 555 0101',usedFor:'Live Assist only',country:'United States',location:'San Francisco'}).saved,true);
  assert.equal(db.channelSettings.numbers.length,2);
  assert.equal(api.updateDialerSettings('release-number',{id:'new-line'}).saved,true);
  assert.equal(db.channelSettings.numbers.length,1);
});

test('recording retention is a shared manager policy and BDR writes are rejected before state access',()=>{
  const db={};
  const host={SproutsDialerModel:model,SproutsDialerHome:{role:'manager'}};
  vm.runInNewContext(read('campaigns-channels.js'),{window:host});
  const channels=host.SproutsCampaignChannels.create({getDb:()=>db});
  assert.equal(channels.getState().calling.recordingRetention,'90 days');
  assert.ok(model.defaultAgents().every(agent=>agent.record===true&&!Object.hasOwn(agent,'retention')));
  const source=read('campaigns-v2.js');
  const method=source.slice(source.indexOf('    updateDialerSettings(action,payload){'),source.indexOf('    openStudioCampaign(cid,sid)'));
  let loads=0,saves=0;
  const api=vm.runInNewContext('({'+method+'})',{window:host,db,load:()=>loads++,storageBlocked:false,channelControls:()=>channels,save:()=>{saves++;return true;},M:{uid:()=> 'policy'}});
  for(const value of ['30 days','90 days','1 year']){
    assert.equal(api.updateDialerSettings('recording-retention',{value}).saved,true);
    assert.equal(channels.getState().calling.recordingRetention,value);
  }
  assert.match(api.updateDialerSettings('recording-retention',{value:'forever'}).error,/Choose/);
  assert.equal(channels.getState().calling.recordingRetention,'1 year');
  host.SproutsDialerHome.role='bdr';loads=0;saves=0;
  assert.match(api.updateDialerSettings('recording-retention',{value:'30 days'}).error,/Only managers/);
  assert.equal(loads,0);assert.equal(saves,0);
  assert.equal(channels.getState().calling.recordingRetention,'1 year');
});

test('campaign history uses team scope for managers including the personal call queue, and stays personal for BDRs',()=>{
  const source=read('studio/app.js');
  const scope=source.slice(source.indexOf('function historyRecords(){'),source.indexOf('function hero('));
  const records=[{key:'mine',id:'p1',bdrId:'you'},{key:'team',id:'p2',bdrId:'ananya'}];
  const host={SproutsDialerModel:model,SproutsDialerHome:{role:'manager'}};
  const context={parent:host,ctx:{mode:'Live Assist'},studio:{records},people:[],entry:{bdrId:'you',view:'manager-queue'},recordKey:''};
  vm.createContext(context);vm.runInContext(scope,context);
  assert.deepEqual(Array.from(context.historyRecords(),r=>r.key),['mine','team']);
  context.recordKey='team';assert.equal(context.selectedRecord().key,'team');
  host.SproutsDialerHome.role='bdr';
  assert.deepEqual(Array.from(context.historyRecords(),r=>r.key),['mine']);
  assert.equal(context.selectedRecord(),undefined);
});

test('returning from a call record with an active session stays in that campaign history',()=>{
  const source=read('studio/app.js');
  const route=source.slice(source.indexOf("    case 'history':"),source.indexOf("    case 'openauto':"));
  for(const mode of ['Live Assist','Autopilot']){
    const destinations=[],session={id:'active-contact',phase:'connected'};
    const context={parent:{SproutsDialerHome:{open:entry=>destinations.push(entry)}},ctx:{id:'campaign-a',step:'call-step',mode},entry:{bdrId:'ananya'},studio:{session,tab:'Call history'},recordKey:'record-1',resumedHere:false};
    vm.createContext(context);vm.runInContext(`function routeHistory(){switch('history'){${route}}}routeHistory();`,context);
    assert.equal(destinations.length,1);
    assert.equal(destinations[0].id,'campaign-a');assert.equal(destinations[0].step,'call-step');
    assert.equal(destinations[0].bdrId,'ananya');assert.equal(destinations[0].mode,'Call history');
    assert.equal(destinations[0].view,mode==='Autopilot'?'autopilot-history':undefined);
    assert.equal(destinations[0].readOnly,true);assert.equal(context.studio.session,session);
  }
});


test('BDRs can review agent calls while other BDR call records stay private',()=>{
  const source=read('studio/app.js'),scope=source.slice(source.indexOf('function historyRecords(){'),source.indexOf('function hero('));
  const records=[{key:'agent',id:'p1',mode:'Autopilot',bdrId:'agent'},{key:'mine',id:'p2',mode:'Live Assist',bdrId:'you'},{key:'team',id:'p3',mode:'Live Assist',bdrId:'ananya'}];
  const context={parent:{SproutsDialerModel:model,SproutsDialerHome:{role:'bdr'}},ctx:{mode:'Autopilot'},studio:{records},people:[],entry:{bdrId:'you'},recordKey:'agent'};
  vm.createContext(context);vm.runInContext(scope,context);
  assert.deepEqual(Array.from(context.historyRecords(),r=>r.key),['agent','mine']);
  assert.equal(context.selectedRecord().key,'agent');
  context.ctx.mode='Live Assist';
  assert.deepEqual(Array.from(context.historyRecords(),r=>r.key),['mine']);
});


test('read-only Autopilot histories preserve list and record destinations across reload',()=>{
  const source=read('studio/app.js'),method=source.slice(source.indexOf('function syncRecordRoute(){'),source.indexOf('function paint(){'));
  for(const view of ['autopilot-history','bdr-autopilot-history']){
    const parent={location:{href:'http://localhost/?outreach=dialer&dialerCampaign=c1&dialerStep=s1&dialerView='+view,search:'?dialerCampaign=c1'},history:{state:{},replaceState(state,_,href){this.state=state;parent.location.href=href;}}};
    const context={URL,URLSearchParams,parent,ctx:{id:'c1',step:'s1'},entry:{view,bdrId:'ananya'},studio:{tab:'Call history'},readOnlyEntry:true,recordKey:'record-a'};
    vm.createContext(context);vm.runInContext(method,context);context.syncRecordRoute();
    assert.equal(new URL(parent.location.href).searchParams.get('callRecord'),'record-a');
    assert.equal(parent.history.state.callingEntry.view,view);assert.equal(parent.history.state.callingEntry.bdrId,'ananya');
    context.recordKey='';context.syncRecordRoute();
    assert.equal(new URL(parent.location.href).searchParams.has('callRecord'),false);
    assert.equal(parent.history.state.callingEntry.record,'');
    assert.equal(parent.history.state.callingEntry.readOnly,true);
  }
  assert.match(source.slice(source.indexOf('  if(readOnlyEntry){'),source.indexOf('  if(ctx.assignmentOnly')),/syncRecordRoute\(\);/);
});
