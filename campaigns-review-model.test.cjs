const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const R=require('./campaigns-review-model.js'),S=require('./campaigns-settings-model.js'),M=require('./campaigns-model.js');
test('saved schedule edits propagate to every linked campaign without sharing a custom draft',()=>{
 const us={...S.newSchedule(),id:'us',name:'US hours'},a=M.create('A'),b=M.create('B');a.settings.scheduleId=b.settings.scheduleId='us';
 us.windows[1].enabled=false;us.windows[2].from='10:15';us.windows[2].to='18:45';
 for(const c of [a,b]){R.syncSchedule(c.settings,[us]);assert.deepEqual(c.settings.days,['Mon','Wed','Thu','Fri']);assert.equal(c.settings.end,'18:45');}
 a.settings.scheduleId='custom';a.settings.customSchedule=R.clone(us);a.settings.customSchedule.windows[0].from='11:00';assert.equal(us.windows[0].from,'09:00');assert.equal(R.resolveSchedule(b.settings,[us]).windows[0].from,'09:00');
});
test('legacy recipient-timezone schedules retain their custom meaning',()=>{const c=M.create('A'),before=R.clone(c.settings);const custom=R.customSchedule(c.settings);assert.equal(custom.contactTimezone,true);R.syncSchedule(c.settings,[]);assert.deepEqual(c.settings.days,before.days);assert.equal(c.settings.start,before.start);assert.equal(c.settings.timezone,before.timezone);});
test('branch labels include branch and child numbers independently of array insertion order',()=>{
 const steps=[{id:'a',channel:'Email',wait:0},{id:'c',channel:'Condition',wait:0,monitorHours:24},{id:'n',branchOf:'c',branchPath:'no',wait:24},{id:'y',branchOf:'c',branchPath:'yes',wait:24},{id:'y2',branchOf:'c',branchPath:'yes',wait:24}];
 const labels=R.flowLabels(steps,s=>s.wait);assert.equal(labels.get('n'),'Step 2.2.1 · Day 3');assert.equal(labels.get('y'),'Step 2.1.1 · Day 3');assert.equal(labels.get('y2'),'Step 2.1.2 · Day 4');
});
test('the eight immutable standard statuses have the specified groups',()=>{assert.equal(R.standardStatuses.length,8);assert.equal(R.standardStatuses.filter(s=>s.group==='Positive').length,3);assert.equal(R.standardStatuses.filter(s=>s.group==='Neutral').length,3);assert.equal(R.standardStatuses.filter(s=>s.group==='Negative').length,2);assert.ok(R.standardStatuses.every(s=>s.standard));});
test('custom status validation enforces unique names, instructions, and a ten-status cap',()=>{
 const value={name:'Partnership interest',group:'Positive',instructions:'wants to partner, reseller, white-label'};
 assert.equal(R.validateStatus(value), '');assert.match(R.validateStatus({...value,name:'Interested'}),/already exists/);assert.match(R.validateStatus({...value,instructions:''}),/AI instructions/);assert.match(R.validateStatus(value,Array.from({length:10},(_,i)=>({...value,id:'x'+i,name:'Custom '+i}))),/up to 10/);assert.equal(R.validateStatus({...value,id:'edit'},Array.from({length:10},(_,i)=>({...value,id:'x'+i,name:'Custom '+i}))), '');
});
test('local sample classification handles uncertain, custom, and negative replies with opt-out precedence',()=>{
 const custom=[{id:'partner',instructions:'wants to partner, reseller, white-label'}];assert.equal(R.classify('We need a white-label option',custom),'partner');assert.equal(R.classify('Please remove me; I am a reseller',custom),'do-not-contact');assert.equal(R.classify('Perhaps we can see.',custom),'needs-review');assert.equal(R.classify('Not interested, no thanks'),'not-interested');assert.equal(R.statusId('Question'),'information-request');
});
test('status persistence keeps actor history shared across contacts with normalized identity',()=>{
 const storage=new Map(),window={SproutsCampaignReview:R,WorkspaceFlow:{active:()=>({id:'test'})},addEventListener(){}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/campaigns-reply-statuses.js','utf8'),{window,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},document:{addEventListener(){}},Date,Map,CustomEvent:class{}});
 const api=window.SproutsReplyStatuses,p={name:'Aditi Rao',company:'Razorpay'};api.ensure(p,'Email','campaign-2','Could you send times for next week?');assert.equal(api.set(p,'not-now',{actor:'Dharam Chauhan',campaignId:'campaign-2'}),true);
 const result=api.assignment({name:'  ADITI RAO ',company:'razorpay'});assert.equal(result.status,'not-now');assert.equal(result.history.length,2);assert.equal(result.history[0].actor,'AI');assert.equal(result.history[1].actor,'Dharam Chauhan');assert.equal(api.counts('campaign-2','Email').find(s=>s.id==='not-now').count,1);assert.ok(storage.size);
});
test('draft generation separates first-email subject, channel, length, goal and instructions',()=>{
 const first=R.generateDraft({instruction:'Invite them to our webinar on 12 Dec',goal:'Book a meeting',length:'Long'});assert.match(first.subject,/webinar/);assert.match(first.body,/15-minute/);assert.match(first.body,/12 Dec/);assert.match(first.body,/practical example/);
 assert.equal(R.generateDraft({firstEmail:false}).subject,'');assert.doesNotMatch(R.generateDraft({channel:'LinkedIn'}).body,/signature/);
 for(const language of ['Spanish','French','German'])assert.equal(R.generateDraft({language}).body,R.generateDraft({}).body);
});
test('improvement returns a specific change note and grammar-only leaves the content intact',()=>{const before='Hi there,\n\ni would  like to connect .';const after=R.improve(before,'Fix grammar only');assert.equal(after.body,'Hi there,\n\nI would like to connect.');assert.match(after.note,/capitalization/);assert.match(R.improve('A useful idea for your team.','More personal').body,/\{company\|your team\}/);});
test('new LinkedIn steps default to connection requests and whole-message fields preview independently',()=>{assert.equal(M.step('LinkedIn').options.type,'Connection request');const c=M.create('C'),s=M.step('Email');assert.equal(M.personalize('{last}',{name:'Aditi Rao'},c,s),'Rao');assert.match(M.personalize('{email_1}',{name:'Aditi Rao',company:'Razorpay'},c,s),/Aditi/);});
test('reports deduplicate contacts across repeated steps and keep email and LinkedIn outcomes separate',()=>{
 const assignments=new Map(),window={SproutsCampaignReview:R, SproutsReplyStatuses:{entries:()=>[],assignment:p=>assignments.get(p.id),ensure(p,channel,campaignId){assignments.set(p.id,{status:'interested',channel,campaignId});},find:()=>({group:'Positive'})}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/campaigns-review-reports.js','utf8'),{window,Map,Set,Date});
 const person={id:1,name:'Aditi Rao',company:'Razorpay'},c={id:'c',owner:'Kartikay Dhar',steps:[{id:'e1',channel:'Email'},{id:'e2',channel:'Email'},{id:'li',channel:'LinkedIn'}],peopleActivity:{1:{e1:[{type:'sent'},{type:'replied',body:'Interested'}],e2:[{type:'sent'}],li:[{type:'connected'}]}}};
 const [row]=window.SproutsCampaignReports.rows(c,[person]);assert.equal(row.Email.contacted,1);assert.equal(row.Email.replies,1);assert.equal(row.Email.interested,1);assert.equal(row.LinkedIn.contacted,1);assert.equal(row.LinkedIn.accepted,1);assert.equal(row.LinkedIn.replies,0);assert.equal(row.Email.statuses.interested,1);
 const [filtered]=window.SproutsCampaignReports.rows(c,[person],{owner:'all',step:'li',period:'all'});assert.equal(filtered.Email.contacted,0);assert.equal(filtered.LinkedIn.contacted,1);
});
