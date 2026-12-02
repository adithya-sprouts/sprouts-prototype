const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const S = require('./campaigns-settings-model.js');
const M = require('./campaigns-model.js');

test('connection-request limits follow the reviewed plan caps and never replace configured limits',()=>{
  for(const [plan,max] of [['Free',25],['Free · ramp week 2 of 3',25],['Premium',40],['Business',40],['Sales Navigator',50]]) {
    assert.equal(S.linkedinPolicy(plan).inviteMax,max);
    assert.equal(S.seatLimits({plan}).inviteCap,max);
    assert.equal(S.seatLimits({plan,inviteCap:8}).inviteCap,8);
    assert.equal(S.seatLimits({plan,inviteCap:100}).inviteCap,max);
  }
});
test('old combined post limits split without losing the configured daily budget',()=>{
  const seat={plan:'Free',postCap:21};
  assert.equal(S.seatLimits(seat).likeCap+S.seatLimits(seat).commentCap,21);
  assert.equal(S.seatLimits({...seat,likeCap:7,commentCap:4}).likeCap,7);
  assert.equal(seat.likeCap,undefined);
});
const campaign=(id,status,seat='Kartikay')=>({id,status,settings:{linkedinSeats:[seat]},steps:[{channel:'LinkedIn'}],log:[]});
test('disconnect stops live and scheduled campaigns across sender aliases while preserving unrelated campaigns',()=>{
  const seat={id:'seat-1',name:'Kartikay Dhar',owner:'Kartikay',status:'Healthy'};
  const running=campaign('running','Running'),scheduled=campaign('scheduled','Scheduled','seat-1');scheduled.scheduledAt='2027-01-01';
  const pinned={...campaign('pinned','Running','another'),steps:[{channel:'LinkedIn',options:{linkedinSeat:'Kartikay Dhar'}}]};
  const assigned={...campaign('assigned','Running','another'),linkedinSenders:{person:'seat-1'}};
  const unrelated=campaign('other','Running','Meera'),draft=campaign('draft','Draft'),archived={...campaign('archived','Running'),archived:true};
  const email={...campaign('email','Running'),steps:[{channel:'Email'}]};
  const db={campaigns:[running,scheduled,pinned,assigned,unrelated,draft,archived,email]};
  assert.equal(S.disconnectSeat(db,seat,'2026-12-02').length,4);
  assert.equal(seat.status,'Needs reconnect');assert.equal(seat.active,false);
  assert.equal(running.status,'Paused');assert.equal(scheduled.status,'Draft');assert.equal(scheduled.scheduledAt,undefined);
  assert.equal(pinned.status,'Paused');assert.equal(assigned.status,'Paused');
  for(const c of [unrelated,archived,email])assert.equal(c.status,'Running');
  assert.equal(draft.channelNotice,undefined);
  assert.equal(running.channelNotice.text,'Campaign stopped: the LinkedIn account was disconnected.');
  assert.equal(running.log[0].text,running.channelNotice.text);
  assert.equal(M.duplicate({...M.create('Copy','email'),channelNotice:running.channelNotice}).channelNotice,undefined);
});
const schedule=()=>({...S.newSchedule(),name:'My US schedule'});
test('weekly schedule validation requires a name, country-specific time zone and an enabled day',()=>{
  assert.equal(S.validateSchedule(schedule()),null);
  assert.equal(S.validateSchedule({...schedule(),name:' '} ).field,'name');
  assert.equal(S.validateSchedule({...schedule(),country:'INVALID'}).field,'country');
  assert.equal(S.validateSchedule({...schedule(),timezone:'Asia/Kolkata'}).field,'timezone');
  assert.equal(S.validateSchedule({...schedule(),windows:schedule().windows.map(w=>({...w,enabled:false}))}).field,'windows');
  const duplicate={...schedule(),id:'old'};
  assert.equal(S.validateSchedule({...schedule(),name:' my US SCHEDULE '},[duplicate]).field,'name');
  assert.equal(S.validateSchedule(duplicate,[duplicate]),null);
});
test('daily ranges use strict 24-hour times and reject inverted or empty enabled ranges',()=>{
  for(const [from,to] of [['9:00','17:00'],['24:00','25:00'],['18:00','09:00'],['09:00','09:00'],['','17:00']]) {
    const s=schedule();s.windows[0]={...s.windows[0],from,to};
    assert.equal(S.validateSchedule(s).field,'Mon');
  }
  const s=schedule();s.windows[6].from='invalid';assert.equal(S.validateSchedule(s),null);
  s.windows.reverse();assert.equal(S.validateSchedule(s).field,'windows');
});
test('schedules preserve individual day windows and advanced settings through serialization',()=>{
  const s=schedule();s.windows[2].from='11:00';s.windows[2].to='15:00';s.contactTimezone=true;s.skipHolidays=true;
  const restored=JSON.parse(JSON.stringify(s));
  assert.equal(S.validateSchedule(restored),null);
  assert.match(S.scheduleSummary(restored),/Mon–Tue · 09:00–17:00 · Wed · 11:00–15:00 · Thu–Fri · 09:00–17:00/);
  assert.equal(restored.contactTimezone,true);assert.equal(restored.skipHolidays,true);
});
test('time zone data covers country-specific choices, including countries with multiple zones',()=>{
  assert.ok(S.countries.length>200);
  assert.ok(S.countries.find(c=>c.code==='US').zones.length>1);
  assert.ok(S.countries.find(c=>c.code==='IN').zones.includes('Asia/Kolkata'));
});
test('time zone labels include signed UTC offsets with fractional hours and zero',()=>{
  const at=new Date('2026-12-02T12:00:00Z');
  assert.equal(S.timezoneLabel('Asia/Kolkata',at),'Asia/Kolkata (UTC+05:30)');
  assert.equal(S.timezoneLabel('Asia/Kathmandu',at),'Asia/Kathmandu (UTC+05:45)');
  assert.equal(S.timezoneLabel('UTC',at),'UTC (UTC+00:00)');
  assert.equal(S.timezoneLabel('America/New_York',at),'America/New York (UTC-05:00)');
  assert.equal(S.timezoneLabel('Invalid/Zone',at),'Invalid/Zone');
});
test('time zone offsets follow daylight saving while preserving the stored zone ID',()=>{
  const zone='America/New_York';
  assert.equal(S.timezoneLabel(zone,new Date('2026-07-02T12:00:00Z')),'America/New York (UTC-04:00)');
  assert.equal(S.timezoneLabel(zone,new Date('2026-12-02T12:00:00Z')),'America/New York (UTC-05:00)');
  assert.equal(zone,'America/New_York');
});
function channelsFixture(canSave=true) {
  const seat={id:'seat-1',name:'Kartikay Dhar',owner:'Kartikay',plan:'Free',status:'Healthy'};
  const db={campaigns:[campaign('live','Running')],mailboxes:[],channelSettings:{seats:[seat]}};
  const messages=[];
  const doc={querySelector:()=>({textContent:''}),querySelectorAll:()=>[]};
  const host={SproutsCampaignSettingsModel:S};
  vm.runInNewContext(fs.readFileSync(__dirname+'/campaigns-channels.js','utf8'),{window:host,document:doc});
  const api=host.SproutsCampaignChannels.create({getDb:()=>db,E:String,icon:()=>'',campaignEmoji:()=> '📣',btn:()=>'',status:value=>`<span>${value}</span>`,
    dialog:()=>null,save:()=>canSave,closeDialog(){},render(){},notify:text=>messages.push(text)});
  return {api,db,seat,messages};
}
test('disconnect confirmation leaves all state untouched when save fails',()=>{
  const {api,db}=channelsFixture(false);api.getState();const before=JSON.stringify(db);
  api.click('channel-seat-disconnect',{dataset:{id:'seat-1'}});
  api.click('channel-linkedin-disconnect-confirm',{dataset:{id:'seat-1'}});
  assert.equal(JSON.stringify(db),before);
});
test('disconnect cancellation preserves live campaigns, and confirmation persists the stopped state',()=>{
  const {api,db}=channelsFixture();
  api.click('channel-seat-disconnect',{dataset:{id:'seat-1'}});
  api.click('channel-cancel',{dataset:{}});
  assert.equal(db.campaigns[0].status,'Running');
  api.click('channel-seat-disconnect',{dataset:{id:'seat-1'}});
  api.click('channel-linkedin-disconnect-confirm',{dataset:{id:'seat-1'}});
  assert.equal(db.campaigns[0].status,'Paused');
  assert.equal(api.getState().seats[0].status,'Needs reconnect');
});
test('fresh mailboxes use 20 daily sends and the expired Microsoft sample preserves ramp-up',()=>{
  assert.ok(M.mailboxes.every(box=>box.cap===20));
  assert.equal(M.mailboxes.find(box=>box.provider==='Microsoft 365').status,'Needs reconnect');
});
test('redirect completion preserves reconnect limits and campaign state without saving authentication input',()=>{
  const seat={id:'old',name:'Kartikay Dhar',owner:'Kartikay',plan:'Sales Navigator',status:'Needs reconnect',inviteCap:18,likeCap:9};
  const db={campaigns:[campaign('paused','Paused')],channelSettings:{seats:[seat],setupDrafts:[{id:'draft'},{id:'keep'}]}};
  const connected=S.completeLinkedinConnection(db,{seatId:'old',reconnect:true,draftId:'draft',password:'sample-password',li_at:'sample-cookie'});
  assert.equal(connected,seat);assert.equal(seat.status,'Healthy');assert.equal(seat.active,true);
  assert.equal(seat.plan,'Sales Navigator');assert.equal(seat.inviteCap,18);assert.equal(seat.likeCap,9);
  assert.equal(db.campaigns[0].status,'Paused');assert.deepEqual(db.channelSettings.setupDrafts,[{id:'keep'}]);
  assert.doesNotMatch(JSON.stringify(db),/sample-password|sample-cookie/);
});
test('redirect completion is idempotent and cannot recreate an account removed during reconnect',()=>{
  const db={channelSettings:{seats:[]}};
  assert.throws(()=>S.completeLinkedinConnection(db,{seatId:'removed',reconnect:true}),/removed/);
  assert.equal(db.channelSettings.seats.length,0);
  const context={seatId:'new-account',owner:'You'};
  S.completeLinkedinConnection(db,context);S.completeLinkedinConnection(db,context);
  assert.equal(db.channelSettings.seats.length,1);
  assert.equal(db.channelSettings.seats[0].name,'Alex Morgan');
  assert.equal(db.channelSettings.seats[0].inviteCap,25);
});
