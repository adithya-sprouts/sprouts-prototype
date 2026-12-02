const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('./campaigns-people.js');
const person={id:42,name:'Maya Rao',email:'maya@example.com'};
test('contact membership resolves source ids first and never borrows a same-name contact',()=>{
  const directory=[{id:1,name:'Maya Rao',company:'One',email:'maya@one.test'},{id:2,name:'Maya Rao',company:'Two',email:'maya@two.test'}];
  assert.equal(P.resolveContact({sourceContactId:'2',name:'Maya Rao',accountName:'One'},directory),directory[1]);
  assert.equal(P.resolveContact({sourceContactId:99,name:'Maya Rao',accountName:'One'},directory),null);
  assert.equal(P.resolveContact({email:' MAYA@TWO.TEST '},directory),directory[1]);
  assert.equal(P.resolveContact({name:'Maya Rao',accountName:'Two'},directory),directory[1]);
  assert.equal(P.resolveContact({name:'Maya Rao'},directory),null);
  assert.equal(P.resolveContact({name:'Maya Rao',accountName:'One'},[...directory,{id:3,name:'Maya Rao',company:'One'}]),null);
  assert.equal(P.resolveContact({email:'maya@one.test'},[...directory,{id:3,email:'maya@one.test'}]),null);
});
const make=()=>({id:'local-campaign',status:'Running',created:'2026-11-20T09:00:00Z',steps:[
  {id:'intro',channel:'Email',name:'Introduction',subject:'A quick hello',body:'Hello Maya'},
  {id:'followup',channel:'Email',name:'Follow up',body:'Following up'},
  {id:'linkedin',channel:'LinkedIn',name:'Connection request',options:{type:'Connection request'}},
  {id:'call',channel:'Call',name:'Call Maya'}],messages:{42:{intro:'Draft introduction'}},contactPositions:{42:'call'}});
test('a generated draft alone never becomes sent, and repeated email steps stay separate',()=>{
  const c=make();c.contactPositions={42:'intro'};
  const rows=P.journey(c,person,{state:'Active'});
  assert.equal(rows[0].label,'Draft ready');assert.equal(rows[0].phase,'current');
  assert.equal(rows[1].label,'Not reached');assert.equal(rows[1].body,'');
  assert.equal(rows[3].label,'Not reached');assert.equal(P.summary(rows).total,4);
});
test('step-scoped email delivery and reply retain their own outbound and inbound text',()=>{
  const c=make();c.peopleActivity={42:{intro:[{type:'sent',time:'2026-11-20T09:00:00Z',subject:'Sent subject',body:'The sent email'},
    {type:'replied',time:'2026-11-20T10:00:00Z',body:'Yes, tell me more.'}]}};
  const rows=P.journey(c,person,{state:'Replied'});
  assert.equal(rows[0].label,'Replied');assert.equal(rows[0].body,'The sent email');assert.equal(rows[0].subject,'Sent subject');
  assert.equal(rows[0].replies[0].body,'Yes, tell me more.');assert.equal(rows[1].body,'');
});
test('call outcomes stay scoped to person and exact call step after the person advances',()=>{
  const c=make();c.steps.push({id:'second-call',channel:'Call',name:'Final call'});c.contactPositions={42:'second-call'};
  const calls=[{key:'r1',person:'42',step:'call',outcome:'Interested',transcript:'0:00 Maya: Hi',recording:'audio/test.wav',time:'2026-11-26T09:00:00Z'},
    {key:'r2',person:'999',step:'second-call',outcome:'Meeting booked',time:'2026-11-26T10:00:00Z'}];
  const rows=P.journey(c,person,{state:'Active',calls});
  assert.equal(rows[3].label,'Interested');assert.equal(rows[3].records.length,1);assert.equal(rows[3].call.recording,'audio/test.wav');
  assert.equal(rows[4].label,'Yet to call');assert.equal(rows[4].records.length,0);
});
test('multiple call attempts use the latest outcome and keep every attempt available',()=>{
  const c=make(),calls=[{person:'42',step:'call',outcome:'Not answered',time:'2026-11-25T09:00:00Z'},
    {person:'42',step:'call',outcome:'Meeting booked',time:'2026-11-26T09:00:00Z'}];
  const row=P.journey(c,person,{state:'Finished',calls})[3];
  assert.equal(row.label,'Meeting booked');assert.equal(row.tone,'positive');assert.equal(row.records.length,2);
});
test('branch steps are beside their parent and an unvisited branch never becomes completed',()=>{
  const c=make();c.steps=[{id:'condition',channel:'Condition'},...c.steps,{id:'yes',branchOf:'condition',branchPath:'yes',channel:'Email'},
    {id:'no',branchOf:'condition',branchPath:'no',channel:'Call'}];
  assert.deepEqual(P.orderedSteps(c).slice(0,3).map(step=>[step.id,step.number]),[['condition','1'],['yes','1.1.1'],['no','1.2.1']]);
  const rows=P.journey(c,person,{state:'Active'});
  assert.equal(rows.find(row=>row.step.id==='no').phase,'upcoming');
});
test('historical illustrative delivery is limited to original demo campaigns and stays in the past',()=>{
  const c=make();c.id='campaign-1';c.demo=true;c.sampleContactPositions=true;
  const rows=P.journey(c,person,{state:'Active'});
  assert.equal(rows[0].label,'Sent');assert.equal(rows[2].label,'Connected');
  assert.ok(new Date(rows[2].at)<new Date(c.created));
  c.id='copied-campaign';assert.equal(P.journey(c,person,{state:'Active'})[0].label,'Step completed');
  c.id='campaign-1';c.status='Draft';assert.equal(P.journey(c,person,{state:'Ready'})[0].label,'Step completed');
});
test('media sources resolve studio-relative recordings and reject script URLs',()=>{
  assert.equal(P.mediaUrl('audio/live-generic-2.wav'),'./studio/audio/live-generic-2.wav');
  assert.equal(P.mediaUrl('studio/audio/demo.wav'),'./studio/audio/demo.wav');
  assert.equal(P.mediaUrl('javascript:alert(1)'),'');
  assert.equal(P.mediaUrl('blob:http://127.0.0.1/test'),'blob:http://127.0.0.1/test');
});
test('empty and single-step campaigns retain a usable journey summary',()=>{
  assert.deepEqual(P.summary([]),{current:undefined,latest:undefined,completed:0,total:0});
  const c=make();c.steps=[c.steps[3]];
  const row=P.journey(c,person,{state:'Active'})[0];assert.equal(row.label,'Yet to call');assert.equal(row.number,'1');
});

test('skipping remaining steps does not fabricate completed calls or sent emails',()=>{
  const c=make();c.contactPositions={};
  const rows=P.journey(c,person,{state:'Finished'});
  assert.ok(rows.every(row=>row.label==='Skipped'&&row.phase==='upcoming'));
  assert.equal(P.summary(rows).completed,0);
});
test('branch numbers remain Yes .1.1 and No .2.1 even when No was inserted first',()=>{
  const c={steps:[{id:'gate',channel:'Condition'},{id:'no',branchOf:'gate',branchPath:'no'},{id:'yes',branchOf:'gate',branchPath:'yes'}]};
  assert.deepEqual(P.orderedSteps(c).map(step=>[step.id,step.number]),[['gate','1'],['yes','1.1.1'],['no','1.2.1']]);
});

for(const type of ['opened','delivered'])test('later '+type+' metadata keeps original sent content separate from edited drafts',()=>{
  const c=make();c.peopleActivity={42:{intro:[{type:'sent',time:'2026-11-20T09:00:00Z',subject:'Original subject',body:'Original sent email'},
    {type,time:'2026-11-20T10:00:00Z'}]}};
  c.messages[42].intro='New draft';c.subjects={42:{intro:'New draft subject'}};
  const row=P.journey(c,person,{state:'Active'})[0];
  assert.equal(row.label,type==='opened'?'Opened':'Delivered');assert.equal(row.body,'Original sent email');assert.equal(row.subject,'Original subject');
});
test('delivery without stored message content never shows an edited draft as sent',()=>{
  const c=make();c.peopleActivity={42:{intro:{type:'delivered',time:'2026-11-20T09:00:00Z'}}};
  const row=P.journey(c,person,{state:'Active'})[0];assert.equal(row.body,'');assert.equal(row.subject,'');
});
function reviewFixture(){
  const c=make();c.id='campaign-2';c.demo=true;c.status='Paused';c.contactIds=Array.from({length:12},(_,i)=>i+100);
  c.steps=[{id:'invite',channel:'LinkedIn',name:'Connection request',options:{type:'Connection request'}},
    {id:'intro',channel:'Email',name:'Intro email'},
    {id:'social',channel:'LinkedIn',name:'Follow-up message',options:{type:'Message'}},
    {id:'follow',channel:'Email',name:'Value follow-up'},
    {id:'call',channel:'Call',name:'Call',options:{callMode:'Live Assist'}}];
  c.messages={100:{intro:'My carefully edited draft'}};c.contactPositions={};
  return {c,people:c.contactIds.map(id=>({id,name:'Person '+id,company:'Brex',email:id+'@brex.example',phone:'+1 (202) 555-0100'}))};
}
test('the pricing review example contains completed, replied, current and untouched journeys',()=>{
  const {c,people}=reviewFixture();assert.equal(P.seedReview(c,people,{now:Date.UTC(2026,10,27,9)}),true);
  const journeys=people.map(p=>P.journey(c,p,{state:c.contactStates?.[p.id]||'Active',calls:Object.values(c.dialerRecords)}));
  assert.equal(c.status,'Running');assert.equal(P.summary(journeys[0]).completed,4);assert.equal(journeys[0][4].label,'Yet to call');
  assert.equal(P.summary(journeys[1]).completed,5);assert.equal(journeys[1][4].label,'Meeting booked');assert.ok(journeys[1][4].call.recording);
  assert.equal(journeys[2][3].label,'Replied');assert.equal(journeys[2][3].replies.length,1);assert.equal(journeys[2][4].label,'Stopped after reply');
  assert.equal(journeys[3][4].label,'Not answered');assert.equal(journeys[3][4].call.recording,undefined);
  assert.equal(P.summary(journeys[7]).completed,0);assert.equal(c.messages[100].intro,'My carefully edited draft');
});
test('review examples initialise once and stay cleared after a deliberate call reset',()=>{
  const {c,people}=reviewFixture();P.seedReview(c,people);
  const previous=JSON.stringify(c);assert.equal(P.seedReview(c,people),false);assert.equal(JSON.stringify(c),previous);
  c.dialerRecords={};assert.equal(P.seedReview(c,people),false);assert.deepEqual(c.dialerRecords,{});assert.ok(c.peopleActivity[100].intro);
});
test('review data protects existing activity, contact holds, receipts and active/saved callers',()=>{
  const {c,people}=reviewFixture();c.peopleActivity={100:{intro:[{type:'sent',body:'Existing sent message'}]}};
  c.contactStates={101:'Paused',102:'Replied'};c.excluded=[103];c.dialerRecords={real:{person:'104',step:'call',outcome:'Interested',time:'2026-11-26T09:00:00Z'}};
  const saved=JSON.parse(JSON.stringify({activity:c.peopleActivity,states:c.contactStates,record:c.dialerRecords.real}));
  P.seedReview(c,people,{protectedIds:['105','106']});
  assert.deepEqual(c.peopleActivity[100],saved.activity[100]);assert.equal(c.contactStates[101],'Paused');assert.equal(c.contactStates[102],'Replied');
  assert.equal(c.peopleActivity[103],undefined);assert.equal(c.peopleActivity[104],undefined);assert.deepEqual(c.dialerRecords.real,saved.record);
  assert.equal(c.peopleActivity[105],undefined);assert.equal(c.peopleActivity[106],undefined);
});
test('review data never adds activity to new, copied, archived, draft or completed campaigns',()=>{
  for(const override of [{id:'copy-2'},{demo:false},{archived:true},{status:'Draft'},{status:'Completed'}]){
    const {c,people}=reviewFixture();Object.assign(c,override);const before=JSON.stringify(c);
    assert.equal(P.seedReview(c,people),false);assert.equal(JSON.stringify(c),before);
  }
});
test('company names resolve their existing logo without an account ID or with a stale ID',()=>{
  const accounts=[{id:1,name:'Philips',logo:'philips.svg'},{id:2,name:'Brex',logo:'brex.png'},{id:3,name:'Brex'}];
  assert.equal(P.companyAccount({company:' brex '},accounts).logo,'brex.png');
  assert.equal(P.companyAccount({acct:1,company:'Brex'},accounts).logo,'brex.png');
  assert.equal(P.companyAccount({acct:3,company:'BREX'},accounts).logo,'brex.png');
  assert.equal(P.companyAccount({company:'Unknown company'},accounts),null);
});

test('review fixtures never record calls for people rejected by calling rules',()=>{
  const {c,people}=reviewFixture();P.seedReview(c,people,{callable:()=>false});
  assert.deepEqual(c.dialerRecords,{});assert.equal(c.contactStates[101],undefined);assert.equal(c.contactPositions[101],'call');
});
test('edited sequences with later steps after Call are not marked finished by the review seed',()=>{
  const {c,people}=reviewFixture();c.steps.push({id:'later',channel:'Email',name:'After the call'});const before=JSON.stringify(c);
  assert.equal(P.seedReview(c,people),false);assert.equal(JSON.stringify(c),before);
});

test('the remaining Loom review company resolves its official local mark',()=>{
  assert.equal(P.companyAccount({company:'Loom'},[]).logo,'assets/company-logos/loom.png');
});
