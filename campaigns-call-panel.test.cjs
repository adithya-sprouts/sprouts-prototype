const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
global.SproutsDialerModel=require('./dialer-model.js');
const panel=require('./campaigns-call-panel.js');
const modelModule={exports:{}};
new Function('module',fs.readFileSync(__dirname+'/campaigns-model.js','utf8'))(modelModule);
const M=modelModule.exports;
const rules={numbers:[{number:'+1 615 555 0142',status:'Connected'},{number:'+1 415 555 0168',status:'Connected'},{number:'+65 6011 2240',status:'Not connected'}],calling:{countries:['United States','Singapore']}};
const contacts=[
  {id:1,name:'Alex Chen',company:'Acme',phone:'+1 415 555 0100',country:'United States',restriction:''},
  {id:2,name:'Priya Rao',company:'Example',phone:'+91 98450 22190',country:'India',restriction:'region'},
  {id:3,name:'Wei Tan',phone:'+65 9123 4567',country:'Singapore',restriction:'dnc'},
  {id:4,name:'No Number',phone:'',restriction:'unavailable'},
  {id:5,name:'Excluded Contact',phone:'+1 415 555 0101',restriction:'excluded'}
];
function ready(mode='Autopilot',people=contacts){
  const state=panel.initial({options:{callMode:mode},body:''},{},rules);
  state.assigneeIds=['you','ananya'];state.calendar='owner@example.test';state.ready=true;state.countryAction='skip';state.dncReviewed=true;state.checkedAgainst=panel.fingerprint(people,rules);
  return state;
}
test('new Call steps use the product script while existing custom scripts survive',()=>{
  const fresh=panel.initial(M.step('Call'),{},rules);
  assert.match(fresh.opener,/Do you have two minutes/);
  assert.equal(panel.initial({options:{},body:'My existing custom opener'}, {}, rules).opener,'My existing custom opener');
});
test('calendar setup defaults to disconnected and ignores old demo connections while preserving saved accounts',()=>{
  assert.equal(panel.initial({options:{callMode:'Autopilot'}},{},rules).calendar,'');
  for(const calendar of ['Demo calendar',true]){
    const step={options:{callPanel:{mode:'Autopilot',calendar}}};
    assert.equal(panel.initial(step,{},rules).calendar,'');
    assert.equal(step.options.callPanel.calendar,calendar);
    assert.equal(panel.initial({options:{}},{calendar},rules).calendar,'');
  }
  const step={options:{callPanel:{mode:'Autopilot',calendar:'owner@example.test',provider:'Google Calendar'}}};
  assert.equal(panel.initial(step,{},rules).calendar,'owner@example.test');
});
test('Autopilot routes country-restricted contacts without routing DNC or missing numbers',()=>{
  const state=ready();state.countryAction='live';
  const split=panel.split(state,contacts);
  assert.deepEqual(split.ai.map(p=>p.id),[1]);
  assert.deepEqual(split.live.map(p=>p.id),[2]);
  assert.deepEqual(split.removed.map(p=>p.id),[3,4,5]);
  assert.deepEqual(panel.readiness(state,contacts,rules),[]);
});
test('remove decision skips only the restricted Call step recipients',()=>{
  const split=panel.split(ready(),contacts);
  assert.deepEqual(split.removed.map(p=>p.id),[2,3,4,5]);
  assert.equal(contacts.length,5);
  assert.equal(contacts[1].restriction,'region');
});
test('Live Assist accepts country-restricted numbers and keeps DNC blocked',()=>{
  const state=ready('Live Assist'),split=panel.split(state,contacts);
  assert.deepEqual(split.live.map(p=>p.id),[1,2]);
  assert.deepEqual(split.dnc.map(p=>p.id),[3]);
  assert.deepEqual(panel.readiness(state,contacts,rules),[]);
});
test('saved Live Assist is launch ready without an Autopilot number check',()=>{
  const state=ready('Live Assist');state.checkedAgainst='';state.checkedAt='';state.dncReviewed=false;state.countryAction='';
  assert.deepEqual(panel.readiness(state,contacts,rules),[]);
  state.ready=false;
  assert.deepEqual(panel.readiness(state,contacts,rules),['Save the Call step setup.']);
});
test('Live Assist opens active step three with a direct launch button and a compact setup summary',()=>{
  const saved=ready('Live Assist');saved.checkedAgainst='';
  const step={id:'live-summary',options:{callPanel:saved,callMode:'Live Assist'},body:''};
  const campaign={id:'live-summary-campaign',status:'Draft',steps:[step],settings:{days:['Mon','Tue'],start:'09:00',end:'17:00',timezone:'Recipient timezone'}};
  const html=panel.render({campaign,step,people:contacts,rules,editable:true,E:v=>String(v??''),icon:n=>'<svg data-icon="'+n+'"></svg>',identity:'',label:'Step 1 · Day 1',checks:()=>[]});
  assert.match(html,/aria-current="step"><span>3<\/span>Launch/);
  assert.match(html,/Live Assist is ready/);
  assert.match(html,/Assigned BDRs/);
  assert.match(html,/class="cp-icon"[^>]*data-cp="call-schedule"[^>]*aria-haspopup="dialog"[^>]*aria-label="Open campaign schedule"/);
  assert.doesNotMatch(html,/What happens next|cp-call-next/);
  assert.match(html,/Ananya R\./);
  assert.match(html,/<button[^>]*data-call-action="launch"[^>]*>Launch campaign<\/button>/);
  assert.doesNotMatch(html,/<button[^>]*data-call-action="launch"[^>]*disabled/);
  assert.doesNotMatch(html,/data-call-ack|Number check|Removed from Call|Checks needing attention/);
});
test('Autopilot sample flags never reject callers in a standalone Live Assist queue',()=>{
  const people=Array.from({length:10},(_,i)=>({...contacts[0],id:i+10}));
  const state=ready('Live Assist',people);state.sampleFlags=panel.sampleCheckFlags(people);
  assert.equal(panel.split(state,people).live.length,people.length);
  assert.equal(panel.split(state,people).removed.length,0);
  const realBlocked=[...people,{...contacts[2],id:100}];
  assert.equal(panel.split(state,realBlocked).dnc.length,1);
});
test('Dialer receives the saved script, talking points and objections personalized for its selected contact',()=>{
  const state=ready('Live Assist');state.opener='Hi {first name} from {company}.';state.customPoints=['Discuss {company} priorities.'];state.objections=[{trigger:'Busy, No time',answer:'When can I call you, {first name}?'}];
  const brief=panel.liveBrief(state,contacts[0]);
  assert.match(brief.brief,/### Opening\nHi Alex from Acme\./);
  assert.match(brief.brief,/### Discovery\n/);
  assert.match(brief.brief,/### Next step\n/);
  assert.equal(brief.talkingPoints.at(-1),'Discuss Acme priorities.');
  assert.deepEqual(brief.objections,[{trigger:'Busy, No time',answer:'When can I call you, Alex?'}]);
  assert.equal(brief.close,state.close);
});
test('Autopilot cannot launch without a connected calendar or with an unhealthy number',()=>{
  const state=ready();state.calendar='';state.from=rules.numbers[2].number;
  assert.ok(panel.readiness(state,contacts,rules).includes('Connect a calendar to continue.'));
  assert.ok(panel.readiness(state,contacts,rules).includes('Choose a connected calling number.'));
});
test('a country decision and assigned fallback BDRs are required',()=>{
  const state=ready();state.countryAction='';
  assert.ok(panel.readiness(state,contacts,rules).some(v=>v.startsWith('Decide what happens')));
  state.countryAction='live';state.assigneeIds=[];
  assert.ok(panel.readiness(state,contacts,rules).includes('Choose at least one BDR for this Call step.'));
  state.assigneeIds=['invalid'];
  assert.deepEqual(panel.setupIssues(state,rules,true),['Choose at least one BDR for this Call step.']);
  state.assigneeIds=['ananya'];state.queue='';state.liveFrom='';state.opener='';state.ask='';state.close='';state.objections=[{trigger:'Busy',answer:''}];state.customPoints=[''];
  assert.deepEqual(panel.setupIssues(state,{...rules,numbers:[]},true),[]);
  assert.deepEqual(panel.readiness(state,contacts,rules),[]);
});
test('Live Assist setup requires only BDR assignment; scripts and caller number are optional here',()=>{
  const state=ready('Live Assist');state.liveFrom='';state.opener='';state.ask='';state.close='';state.objections=[{trigger:'Busy',answer:''}];state.customPoints=[''];
  assert.deepEqual(panel.setupIssues(state,{...rules,numbers:[]}),[]);
  assert.deepEqual(panel.readiness(state,contacts,rules),[]);
  state.assigneeIds=[];assert.deepEqual(panel.setupIssues(state,rules),['Choose at least one BDR for this Call step.']);
});
test('changing audience, phone, country, rules or DNC invalidates the previous number check',()=>{
  const state=ready();
  for(const people of [contacts.slice(1),contacts.concat({id:6}),contacts.map(p=>p.id===1?{...p,phone:'+44 1234567890'}:p),contacts.map(p=>p.id===1?{...p,country:'United Kingdom'}:p),contacts.map(p=>p.id===1?{...p,restriction:'dnc'}:p)]){
    assert.ok(panel.readiness(state,people,rules).some(v=>v.startsWith('Check the current audience')));
  }
  assert.notEqual(state.checkedAgainst,panel.fingerprint(contacts,{...rules,calling:{countries:['United States']}}));
});
test('number check remains valid when the same audience is reordered',()=>{
  assert.equal(panel.fingerprint(contacts,rules),panel.fingerprint([...contacts].reverse(),rules));
});
test('empty and fully blocked audiences cannot launch',()=>{
  for(const mode of ['Autopilot','Live Assist'])for(const people of [[],contacts.slice(2)]){
    assert.ok(panel.readiness(ready(mode,people),people,rules).includes('Add at least one contact with a callable number.'));
  }
});
test('product variables work in both Whisper and the existing campaign model',()=>{
  const script="Hi {first name}, it's {your name}. {company}: {title}. I noticed {recent signal}.";
  const person={name:'Alex Chen',company:'Acme',title:'VP Sales',signal:'pricing visit'};
  assert.equal(panel.personalize(script,person),"Hi Alex, it's Dharam. Acme: VP Sales. I noticed pricing visit.");
  const campaign=M.create('Call test');
  assert.equal(M.personalize(panel.campaignBody(script),person,campaign),panel.personalize(script,person));
  assert.equal(panel.personalize('Hi {first|there}. {signal|your recent activity}. {signature}',{}),'Hi there. your recent activity. Dharam');
});
test('saving a draft is required even after a successful number check',()=>{
  const state=ready();state.ready=false;
  assert.ok(panel.readiness(state,contacts,rules).includes('Save the Call step setup.'));
});
test('Do Not Call removal must be acknowledged for Autopilot and never routes to Live Assist',()=>{
  const state=ready();state.countryAction='live';state.dncReviewed=false;
  assert.ok(panel.readiness(state,contacts,rules).includes('Remove Do Not Call contacts from this Call step.'));
  assert.deepEqual(panel.split(state,contacts).live.map(p=>p.id),[2]);
  state.dncReviewed=true;
  assert.deepEqual(panel.readiness(state,contacts,rules),[]);
});
const demoAudience=()=>Array.from({length:54},(_,i)=>({id:i+1,name:'Contact '+(i+1),company:'Example',phone:'+1 415 555 '+String(1000+i),country:'United States',restriction:''}));
test('a 54-contact sample check creates four country flags and two DNC flags without changing contact records',()=>{
  const people=demoAudience(),before=JSON.stringify(people),state=ready('Autopilot',people);
  state.sampleFlags=panel.sampleCheckFlags(people);state.countryAction='';state.dncReviewed=false;
  const counts=panel.split(state,people);
  assert.equal(counts.ai.length,48);assert.equal(counts.country.length,4);assert.equal(counts.dnc.length,2);
  assert.equal(counts.ai.length+counts.country.length+counts.dnc.length,people.length);
  assert.equal(JSON.stringify(people),before);
  assert.deepEqual(state.sampleFlags,panel.sampleCheckFlags([...people].reverse()));
  assert.ok(panel.effectivePeople(state,people).filter(p=>p.sampleCheck).every(p=>p.restrictionLabel&&p.phone));
  state.countryAction='live';state.dncReviewed=true;
  assert.deepEqual(panel.readiness(state,people,rules),[]);
  assert.equal(panel.split(state,people).live.length,4);assert.equal(panel.split(state,people).removed.length,2);
  state.countryAction='skip';
  assert.equal(panel.split(state,people).live.length,0);assert.equal(panel.split(state,people).removed.length,6);
});
test('sample flags preserve actual restrictions and leave one healthy contact in small audiences',()=>{
  const people=demoAudience();people[0].restriction='dnc';people[1].restriction='region';people[2].restriction='excluded';
  const flags=panel.sampleCheckFlags(people);
  assert.ok(!flags[1]&&!flags[2]&&!flags[3]);
  const state={mode:'Autopilot',sampleFlags:flags};
  assert.equal(panel.effectivePeople(state,people)[0],people[0]);
  const small=demoAudience().slice(0,3),smallState={mode:'Autopilot',sampleFlags:panel.sampleCheckFlags(small)};
  const counts=panel.split(smallState,small);
  assert.equal(counts.ai.length,1);assert.equal(counts.country.length,1);assert.equal(counts.dnc.length,1);
  assert.deepEqual(panel.sampleCheckFlags(small.slice(0,1)),{});
});
test('sample flags stop applying if a source phone changes or a real DNC restriction is added',()=>{
  const people=demoAudience(),state=ready('Autopilot',people);state.sampleFlags=panel.sampleCheckFlags(people);
  const id=Number(Object.keys(state.sampleFlags)[0]);
  const changed=people.map(p=>p.id===id?{...p,phone:'+44 20 5555 0100',restriction:'region'}:p);
  const effective=panel.effectivePeople(state,changed).find(p=>p.id===id);
  assert.equal(effective.phone,'+44 20 5555 0100');assert.equal(effective.sampleCheck,undefined);
  assert.ok(panel.readiness(state,changed,rules).some(issue=>issue.startsWith('Check the current audience')));
  const blocked=people.map(p=>p.id===id?{...p,restriction:'dnc'}:p);
  assert.equal(panel.effectivePeople(state,blocked).find(p=>p.id===id).restriction,'dnc');
});
function fakeClock(){
  let time=0,seq=0;const timers=new Map();
  return {now:()=>time,setTimer(fn,ms){const id=++seq;timers.set(id,{fn,at:time+ms});return id;},clearTimer(id){timers.delete(id);},advance(ms){const target=time+ms;for(;;){const next=[...timers.entries()].filter(([,t])=>t.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);time=next[1].at;next[1].fn();}time=target;}};
}
test('number-check progress reviews every number, completes all three checks and finishes once',()=>{
  const clock=fakeClock(),progress=[];let completed=0;
  panel.createNumberCheck({total:54,duration:3600,...clock,onProgress:p=>progress.push(p),onComplete:()=>completed++});
  assert.equal(progress[0].checked,0);assert.equal(completed,0);
  clock.advance(1800);
  assert.ok(progress.at(-1).checked>0&&progress.at(-1).checked<54);
  assert.deepEqual(progress.at(-1).states,['done','running','waiting']);
  clock.advance(1800);
  assert.equal(progress.at(-1).checked,54);assert.equal(progress.at(-1).percent,100);
  assert.deepEqual(progress.at(-1).states,['done','done','done']);assert.equal(completed,0);
  clock.advance(299);assert.equal(completed,0);
  clock.advance(1);assert.equal(completed,1);
  clock.advance(10000);assert.equal(completed,1);
  assert.ok(progress.every((p,i)=>p.checked<=54&&(!i||p.checked>=progress[i-1].checked)));
});
test('the default number check adds half a second before its completion hold',()=>{
  const clock=fakeClock(),progress=[];let completed=0;
  panel.createNumberCheck({total:54,...clock,onProgress:p=>progress.push(p),onComplete:()=>completed++});
  clock.advance(3600);assert.ok(progress.at(-1).percent<100);assert.equal(completed,0);
  clock.advance(500);assert.equal(progress.at(-1).percent,100);assert.equal(completed,0);
  clock.advance(299);assert.equal(completed,0);
  clock.advance(1);assert.equal(completed,1);
});
test('progress ticks keep the spinner intact until its check changes phase',()=>{
  const fields={'[data-scan-progress]':{value:0},'[data-scan-count]':{textContent:0},'[data-scan-percent]':{textContent:'0%'}};
  const rows=['running','waiting','waiting'].map(phase=>{
    const status={textContent:phase==='running'?'Checking…':'Waiting'},icon={writes:0,set innerHTML(value){this.writes++;this.value=value;}};
    return {dataset:{state:phase},status,icon,querySelector:key=>key==='[data-scan-status]'?status:icon};
  });
  const pane={querySelector:key=>fields[key],querySelectorAll:()=>rows};
  const update=progress=>panel.updateNumberCheckProgress(pane,progress,name=>'<svg>'+name+'</svg>');
  update({percent:0,checked:0,states:['running','waiting','waiting']});
  update({percent:20,checked:11,states:['running','waiting','waiting']});
  assert.deepEqual(rows.map(row=>row.icon.writes),[0,0,0]);
  update({percent:40,checked:22,states:['done','running','waiting']});
  assert.deepEqual(rows.map(row=>row.icon.writes),[1,1,0]);
  const runningIcon=rows[1].icon.value;
  update({percent:50,checked:27,states:['done','running','waiting']});
  assert.deepEqual(rows.map(row=>row.icon.writes),[1,1,0]);assert.equal(rows[1].icon.value,runningIcon);
  update({percent:100,checked:54,states:['done','done','done']});
  assert.deepEqual(rows.map(row=>row.status.textContent),['Done','Done','Done']);
  assert.equal(fields['[data-scan-count]'].textContent,54);assert.equal(fields['[data-scan-progress]'].value,100);
});
test('cancelling a number check prevents later progress and completion',()=>{
  const clock=fakeClock(),progress=[];let completed=0;
  const job=panel.createNumberCheck({total:54,...clock,onProgress:p=>progress.push(p),onComplete:()=>completed++});
  clock.advance(800);job.cancel();const count=progress.length;
  clock.advance(10000);assert.equal(progress.length,count);assert.equal(completed,0);
});
test('a detached or superseded panel cannot finish an old number check',()=>{
  const clock=fakeClock();let active=true,first=0,second=0;
  panel.createNumberCheck({total:54,...clock,isActive:()=>active,onComplete:()=>first++});
  clock.advance(500);active=false;
  panel.createNumberCheck({total:7,...clock,onComplete:()=>second++});
  clock.advance(5000);assert.equal(first,0);assert.equal(second,1);
});

test('Autopilot launch offers the schedule dialog and omits next-step instructions even read-only',()=>{
  const saved=ready('Autopilot');
  const step={id:'auto-schedule-settings',options:{callPanel:saved,callMode:'Autopilot'},body:''};
  const campaign={id:'auto-schedule-campaign',status:'Running',steps:[step],settings:{days:['Mon','Tue'],start:'09:00',end:'17:00',timezone:'Recipient timezone',daily:40}};
  const html=panel.render({campaign,step,people:contacts,rules,editable:false,E:v=>String(v??''),icon:n=>'<svg data-icon="'+n+'"></svg>',identity:'',label:'Step 1 · Day 1',checks:()=>[]});
  assert.match(html,/data-cp="call-schedule" aria-haspopup="dialog"/);
  assert.match(html,/Open campaign schedule/);
  assert.doesNotMatch(html,/What happens next|cp-call-next/);
  assert.match(html,/Mon, Tue · 9 AM – 5 PM/);
});
