'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'auto-scheduler.js'),'utf8');

function preview(people,time='2026-11-24T19:00:00Z') {
  let now=Date.parse(time), timer=0;
  const due=people.map((overrides,index)=>Object.assign({id:String(index+1),name:'Contact '+(index+1),atStep:true,due:true,phone:'+14155550100',restriction:''},overrides));
  const ctx={id:'c',step:'s',key:'c:s',status:'Running',numbers:['+16155550142'],schedule:{start:'09:00',end:'17:00',days:['Tue'],timezone:'Recipient timezone'},people:due};
  const store={records:[],auto:{phase:'ready',saved:true,calendar:true,voice:'Daniel',prompt:'Qualify interest',from:ctx.numbers[0],decisions:{}}};
  let raw=JSON.stringify(store);
  const callbacks=new Map(),logged=[],skipped=[];
  const host={
    callingStudio:()=>ctx,
    logStudioCalls:(_c,_s,rows)=>{for(const row of rows){logged.push(row);ctx.people.find(p=>p.id===row.id).atStep=false;}},
    skipStudioContacts:(_c,_s,ids)=>{for(const id of ids){skipped.push(id);ctx.people.find(p=>p.id===id).atStep=false;}return true;}
  };
  const window={SproutsCampaigns:host,dispatchEvent(){},addEventListener(){}};
  vm.runInNewContext(source,{
    window,localStorage:{getItem:()=>raw,setItem:(_key,value)=>{raw=value;}},
    sessionStorage:{getItem:()=>null,setItem(){}},CustomEvent:class{},Intl,
    Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}},
    setTimeout:(fn,delay)=>{callbacks.set(++timer,{fn,at:now+delay});return timer;},
    clearTimeout:id=>callbacks.delete(id)
  });
  return {ctx,logged,skipped,state:()=>JSON.parse(raw),save:value=>{raw=JSON.stringify(value);},
    act:command=>window.SproutsAutoScheduler.watch(ctx.id,ctx.step,command),
    next(){const next=[...callbacks.entries()].sort((a,b)=>a[1].at-b[1].at)[0];assert(next,'a timer is scheduled');callbacks.delete(next[0]);now=next[1].at;next[1].fn();}
  };
}

test('in-hours launch logs each contact once and honors pause after the current contact',()=>{
  const flow=preview([{},{}]);flow.act();assert.equal(flow.state().auto.activeCall.id,'1');
  flow.act('pause');flow.act('pause');flow.next();assert.equal(flow.state().auto.phase,'paused');
  assert.equal(flow.logged.length,1);flow.act('resume');flow.next();flow.act();
  assert.equal(flow.state().auto.phase,'results');assert.deepEqual(flow.logged.map(r=>r.id),['1','2']);
  assert.equal(flow.logged[0].meeting.calendar,'Demo calendar');
  assert.equal(flow.logged[1].outcome,'Call not answered');assert.equal(flow.logged[1].recording,'');
});
test('new Autopilot records retain the assigned agent and a timestamp for every dialogue turn',()=>{
  const flow=preview([{}]);
  flow.ctx.voiceAgent={id:'ridge-outbound',name:'Ridge · Outbound qualifier'};
  flow.act();flow.next();
  assert.equal(flow.logged[0].agentId,'ridge-outbound');
  assert.equal(flow.logged[0].agentName,'Ridge · Outbound qualifier');
  assert.match(flow.logged[0].transcript,/^0:00 Ridge: /);
  assert.match(flow.logged[0].transcript,/\n0:05 Contact 1: /);
});
test('outside recipient hours a run waits until the window opens or demo time advances',()=>{
  const flow=preview([{}],'2026-11-24T16:59:50Z');flow.act();
  assert.equal(flow.state().auto.phase,'scheduled');flow.next();assert.equal(flow.state().auto.phase,'running');
  const unknown=preview([{phone:'+18005550100'}]);
  unknown.act();assert.equal(unknown.state().auto.phase,'scheduled');unknown.act('window');assert.equal(unknown.state().auto.phase,'running');
});
test('a new DNC invalidates an earlier decision and pauses before the next call',()=>{
  const flow=preview([{},{}]);flow.act();
  flow.ctx.people[1].restriction='dnc';flow.ctx.people[1].due=false;flow.next();
  assert.equal(flow.state().auto.phase,'paused');assert.match(flow.state().auto.runIssue,/eligibility/);
  assert.equal(flow.logged.length,1);flow.act('resume');assert.equal(flow.state().auto.phase,'paused');
  flow.act('review');
  const reviewed=flow.state();reviewed.auto.decisions['2']={action:'skip',reason:'dnc'};reviewed.auto.phase='ready';reviewed.auto.saved=true;flow.save(reviewed);
  flow.act();assert.equal(flow.state().auto.phase,'results');assert.equal(flow.state().auto.resultKeys.length,1);
  assert.deepEqual(flow.skipped,['2']);assert.equal(flow.logged.length,1);
});
test('a fully skipped audience completes without a call while routed contacts stay available',()=>{
  const flow=preview([{restriction:'dnc',due:false},{restriction:'region',phone:'+49305550100'}]);
  const data=flow.state();data.auto.decisions={'1':{action:'skip',reason:'dnc'},'2':{action:'live',reason:'region'}};flow.save(data);
  flow.act();assert.equal(flow.state().auto.phase,'results');assert.deepEqual(flow.skipped,['1']);assert.equal(flow.logged.length,0);
  assert.equal(flow.ctx.people[1].atStep,true);flow.act();assert.deepEqual(flow.skipped,['1']);assert.deepEqual(flow.state().auto.routedIds,['2']);
});
test('newly eligible contacts can start another run without replaying saved calls',()=>{
  const flow=preview([{}, {atStep:false,due:false}]);flow.act();flow.next();assert.equal(flow.state().auto.phase,'results');
  flow.ctx.people[1].atStep=flow.ctx.people[1].due=true;flow.next();assert.equal(flow.state().auto.activeCall.id,'2');flow.next();
  assert.deepEqual(flow.logged.map(r=>r.id),['1','2']);assert.equal(flow.state().records.length,2);
});
test('a paused contact becoming due again and an initially empty queue wake without reopening the dialer',()=>{
  const flow=preview([{},{}]);flow.act();flow.ctx.people[1].due=false;flow.next();
  assert.equal(flow.state().auto.phase,'results');flow.ctx.people[1].due=true;flow.next();
  assert.equal(flow.state().auto.activeCall.id,'2');flow.next();assert.deepEqual(flow.logged.map(r=>r.id),['1','2']);
  const pending=preview([{atStep:false,due:false}]);pending.act();assert.equal(pending.state().auto.phase,'ready');
  pending.ctx.people[0].atStep=pending.ctx.people[0].due=true;pending.next();assert.equal(pending.state().auto.phase,'running');
});
test('a disconnected sender holds remaining calls and reopens agent setup without erasing logged results',()=>{
  const flow=preview([{},{}]);flow.act();flow.ctx.numbers=['+14155550142'];flow.next();
  assert.equal(flow.state().auto.phase,'paused');assert.match(flow.state().auto.runIssue,/caller number/);
  flow.act('review');let data=flow.state();assert.equal(data.auto.phase,'setup');assert.equal(data.records.length,1);
  data.auto.from=flow.ctx.numbers[0];data.auto.phase='ready';data.auto.saved=true;flow.save(data);
  flow.act();flow.next();assert.equal(flow.state().auto.resultKeys.length,2);assert.equal(flow.logged[1].from,flow.ctx.numbers[0]);
  flow.ctx.numbers=[];flow.act();assert.equal(flow.state().auto.phase,'results');
});
test('sender, recipient and explicit local clocks use the named weekday and a half-open window across DST',()=>{
  function phase(time,timezone,from){
    const flow=preview([{phone:'+919990000000',timezone:'Asia/Kolkata'}],time);
    flow.ctx.schedule={days:['Tue'],start:'09:00',end:'10:00',timezone};
    if(from){flow.ctx.numbers=[from];const data=flow.state();data.auto.from=from;flow.save(data);}
    flow.act();return flow.state().auto.phase;
  }
  assert.equal(phase('2026-11-24T03:30:00Z','Recipient timezone'),'running');
  assert.equal(phase('2026-11-24T04:30:00Z','Recipient timezone'),'scheduled');
  assert.equal(phase('2026-11-24T15:00:00Z','Sender timezone','+16155550142'),'running');
  assert.equal(phase('2026-07-07T14:00:00Z','Sender timezone','+16155550142'),'running');
  assert.equal(phase('2026-11-24T15:00:00Z','America/Los_Angeles'),'scheduled');
  assert.equal(phase('2026-11-24T17:00:00Z','America/Los_Angeles'),'running');
  assert.equal(phase('2026-11-25T17:00:00Z','America/Los_Angeles'),'scheduled');
});
