const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('./campaigns-workspace-results.js');
const campaign=(id,name='Campaign '+id)=>({id,name,status:'Running',steps:[{id:'email',channel:'Email'},{id:'linkedin',channel:'LinkedIn',name:'Connection request'},{id:'call',channel:'Call'}],metrics:{sent:0},peopleActivity:{},dialerRecords:{}});
const db=()=>{const a=campaign('a','Same name'),b=campaign('b','Same name');a.peopleActivity={1:{email:[{type:'sent'},{type:'delivered'},{type:'opened'},{type:'replied',direction:'inbound'}],linkedin:{type:'connected'}}};a.dialerRecords={one:{step:'call',person:'1',outcome:'Interested'},two:{step:'call',person:'2',outcome:'Not answered'}};b.dialerRecords={three:{step:'call',person:'3',outcome:'Meeting booked'}};return {campaigns:[a,b,{...campaign('archived'),archived:true}]};};
test('selection uses stable campaign IDs, with All and empty kept distinct',()=>{
  assert.equal(R.snapshot(db()).campaigns.length,2);
  const one=R.snapshot(db(),{campaignIds:['b'],channel:'Call'});assert.equal(one.campaigns.length,1);assert.equal(one.totals.activities,1);assert.equal(one.totals.meetings,1);
  assert.equal(R.snapshot(db(),{campaignIds:[]}).campaigns.length,0);
  assert.equal(R.snapshot(db(),{campaignIds:['archived']}).campaigns.length,0);
});
test('channel scopes never carry unrelated delivery or call outcomes',()=>{
  const data=db(),email=R.snapshot(data,{channel:'Email'}),calls=R.snapshot(data,{channel:'Call'}),li=R.snapshot(data,{channel:'LinkedIn'}),all=R.snapshot(data);
  assert.equal(email.totals.activities,1);assert.equal(email.facts.email.delivered,1);assert.equal(email.totals.meetings,0);
  assert.equal(calls.totals.activities,3);assert.equal(calls.totals.engagements,2);assert.equal(calls.facts.calls.notAnswered,1);assert.equal(calls.totals.meetings,1);
  assert.equal(li.totals.activities,1);assert.equal(li.facts.linkedin.accepted,1);
  assert.equal(all.totals.activities,email.totals.activities+calls.totals.activities+li.totals.activities);
  assert.equal(all.totals.engagements,email.totals.engagements+calls.totals.engagements+li.totals.engagements);
  assert.ok(!calls.kpis.some(k=>/bounce|delivered/i.test(k.label)));
});
test('merged call receipts count each stable record once, including repeat attempts',()=>{
  const c=campaign('a'),one={key:'r1',step:'call',person:'1',outcome:'Voicemail'},two={key:'r2',step:'call',person:'1',outcome:'Meeting booked'};
  const f=R.campaignFacts(c,[one,one,two]);assert.equal(f.calls.attempts,2);assert.equal(f.calls.voicemail,1);assert.equal(f.calls.meetings,1);assert.equal(f.calls.connected,1);
});
test('original demo channel examples reconcile, and copies never inherit them',()=>{
  const d={campaigns:[1,2,3].map(n=>({...campaign('campaign-'+n),demo:true}))};
  const all=R.snapshot(d);assert.equal(all.totals.activities,518);assert.equal(all.totals.engagements,51);assert.equal(all.totals.meetings,17);
  assert.equal(R.snapshot(d,{channel:'Email'}).totals.activities,416);
  assert.equal(R.snapshot(d,{channel:'LinkedIn'}).totals.activities,102);
  d.campaigns=d.campaigns.map(c=>({...c,id:'copy-'+c.id}));assert.equal(R.snapshot(d).totals.activities,0);
});
test('sample journey events are not added again on top of their historical examples',()=>{
  const c={...campaign('campaign-1'),demo:true,peopleActivity:{1:{email:[{type:'sent',sample:true},{type:'opened',sample:true}]}}};
  assert.equal(R.snapshot({campaigns:[c]},{channel:'Email'}).totals.activities,131);
});
test('older unattributed totals are available only in All channels',()=>{
  const c={...campaign('legacy'),metrics:{sent:10,replies:2,meetings:1}};
  assert.equal(R.snapshot({campaigns:[c]}).totals.activities,10);
  assert.equal(R.snapshot({campaigns:[c]},{channel:'Email'}).totals.activities,0);
  assert.equal(R.snapshot({campaigns:[c]},{channel:'Call'}).totals.meetings,0);
});
test('partial channel evidence preserves the unattributed remainder of older totals',()=>{
  const c={...campaign('legacy'),metrics:{sent:100,replies:20,meetings:4},peopleActivity:{1:{email:[{type:'sent'},{type:'replied'}]}}};
  const all=R.snapshot({campaigns:[c]}),email=R.snapshot({campaigns:[c]},{channel:'Email'});
  assert.equal(all.totals.activities,100);assert.equal(all.totals.engagements,20);assert.equal(all.totals.meetings,4);
  assert.equal(all.facts.other.sent,99);assert.equal(all.facts.other.replies,19);assert.equal(email.totals.activities,1);
  c.channelMetrics={Email:{sent:60,replies:12,meetings:2}};
  assert.equal(R.snapshot({campaigns:[c]}).facts.other.sent,40);
});
test('filters prune archived campaigns and reset on workspace replacement without writing data',()=>{
  let data=db();const before=JSON.stringify(data);const api=R.create({getDb:()=>data,E:String,icon:()=>'',render:()=>{}});
  api.setState({campaignIds:['a','missing'],channel:'Call'});assert.deepEqual(api.getState(),{campaignIds:['a'],channels:['Call']});
  assert.equal(JSON.stringify(data),before);
  data.campaigns[0].archived=true;assert.deepEqual(api.getState().campaignIds,[]);
  data=db();assert.deepEqual(api.getState(),{campaignIds:null,channels:null});
});
test('a captured report remains tied to the selected campaigns after the filters change',()=>{
  const data=db(),api=R.create({getDb:()=>data,E:String,icon:()=>'',render:()=>{}});
  api.setState({campaignIds:['a'],channels:['Call']});const report=api.snapshot();
  api.setState({campaignIds:['b'],channel:'Email'});
  assert.equal(report.channel,'Call');assert.equal(report.campaigns[0].id,'a');assert.equal(report.totals.activities,2);
});
test('Email and Calls combine only their selected facts and outcomes',()=>{
  const data=db(),mixed=R.snapshot(data,{channels:['Call','Email','Email']}),email=R.snapshot(data,{channel:'Email'}),calls=R.snapshot(data,{channel:'Call'});
  assert.equal(mixed.channel,'mixed');assert.deepEqual(mixed.channels,['Email','Call']);assert.equal(mixed.channelLabel,'Email + Calls');
  assert.equal(mixed.totals.activities,email.totals.activities+calls.totals.activities);
  assert.equal(mixed.totals.engagements,email.totals.engagements+calls.totals.engagements);
  assert.equal(mixed.totals.meetings,email.totals.meetings+calls.totals.meetings);
  assert.equal(mixed.facts.linkedin.requests,0);assert.deepEqual(mixed.channelRows.map(row=>row.name),['Email','Calls']);
  assert.ok(!mixed.outcomes.some(([name])=>/LinkedIn/.test(name)));assert.equal(mixed.hasSelection,true);
});
test('all three channels normalize to All; no channels is an explicit empty selection',()=>{
  const data=db(),all=R.snapshot(data),three=R.snapshot(data,{channels:['Call','Email','LinkedIn']}),none=R.snapshot(data,{channels:[]});
  assert.equal(three.channels,null);assert.equal(three.channel,'all');assert.deepEqual(three.totals,all.totals);
  assert.equal(none.hasSelection,false);assert.equal(none.totals.activities,0);assert.equal(none.channelRows.length,0);
});
test('combined-channel state restores independently and the captured PDF retains its scope',()=>{
  const data=db(),api=R.create({getDb:()=>data,E:String,icon:()=>'',render:()=>{}});
  api.setState({campaignIds:['a'],channels:['Email','Call']});const restored=api.getState(),report=api.snapshot();
  api.setState({campaignIds:['b'],channels:['LinkedIn']});api.setState(restored);
  assert.deepEqual(api.getState(),restored);assert.deepEqual(report.channels,['Email','Call']);assert.equal(report.channelLabel,'Email + Calls');
});
test('multiple messaging channels use replies rather than call connects',()=>{
  const data=R.snapshot(db(),{channels:['Email','LinkedIn']});
  assert.equal(data.engagementLabel,'Replies');assert.equal(data.kpis[1].label,'Replies');assert.equal(data.facts.calls.attempts,0);
});
