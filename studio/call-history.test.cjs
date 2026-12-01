const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const host={};
vm.runInNewContext(fs.readFileSync(__dirname+'/call-history.js','utf8'),{window:host,URL,document:{currentScript:{src:'http://localhost/studio/call-history.js'}}});
const history=host.SproutsCallHistory;

test('last call uses relative times, falls back to dates, and keeps the exact timestamp',()=>{
  const now=Date.parse('2026-11-26T12:00:00Z');
  assert.equal(history.lastCallLabel('2026-11-26T11:59:50Z',now),'Just now');
  assert.equal(history.lastCallLabel('2026-11-26T11:50:00Z',now),'10 min ago');
  assert.equal(history.lastCallLabel('2026-11-26T10:00:00Z',now),'2 hr ago');
  assert.equal(history.lastCallLabel('2026-11-25T12:00:00Z',now),'1 day ago');
  assert.equal(history.lastCallLabel('2026-11-23T12:00:00Z',now),'3 days ago');
  assert.match(history.lastCallLabel('2025-11-20T12:00:00Z',now),/2025/);
  assert.doesNotMatch(history.lastCallLabel('2026-11-27T12:00:00Z',now),/ago|Just now/);
  assert.match(history.lastCall('2026-11-26T11:50:00Z',now),/datetime="2026-11-26T11:50:00.000Z" title="[^"]+">10 min ago/);
  for(const value of [undefined,null,'invalid'])assert.equal(history.lastCall(value,now),'—');
});

test('duration keeps unanswered and missing calls empty and handles minute and hour boundaries',()=>{
  for(const value of [undefined,null,0,-1,Infinity,'invalid'])assert.equal(history.duration(value),'—');
  assert.equal(history.duration(41),'0:41');
  assert.equal(history.duration(252),'4:12');
  assert.equal(history.duration(3601),'1:00:01');
});

test('next steps use saved meeting or follow-up details, escape text and preserve missing data',()=>{
  assert.equal(history.nextStep(), '—');
  assert.equal(history.nextStep({outcome:'Not answered'}),'—');
  assert.equal(history.nextStep({outcome:'Interested'}),'—');
  const record={outcome:'Meeting booked',nextAction:'Send details',nextDate:'invalid',meeting:{title:'Discovery <team>',startsAt:'2026-11-27T18:30:00Z',timezone:'America/Los_Angeles'}};
  assert.equal(history.followup(record).label,'Discovery <team>');
  assert.match(history.nextStep(record),/Discovery &lt;team&gt;/);
  assert.match(history.nextStep(record),/datetime="2026-11-27T18:30:00.000Z"/);
  assert.match(history.nextStep(record),/10:30/);
  assert.doesNotMatch(history.nextStep(record),/Invalid Date/);
  assert.match(history.nextStep({nextAction:'Email pricing for 40 seats'}),/Email pricing for 40 seats/);
  assert.match(history.nextStep({outcome:'Do not call again'}),/Do Not Call list/);
});

test('meeting details show only date, time, duration and calendar, including older demo bookings',()=>{
  const record={outcome:'Meeting booked',time:'2026-11-26T12:00:00Z',meeting:{title:'Discovery call',startsAt:'2026-11-27T18:30:00Z',timezone:'America/Los_Angeles',durationMinutes:30,calendar:'Demo calendar',attendeeName:'Alex Chen',attendee:'alex@example.test',bookedAt:'2026-11-26T12:00:00Z'}};
  const before=JSON.stringify(record);
  const facts=Object.fromEntries(history.meetingFacts(record).map(fact=>[fact.label,fact.value]));
  assert.match(facts['Meeting date'],/Nov 27, 2026/);
  assert.match(facts.Time,/10:30.*11:00.*PST/);
  assert.equal(facts.Duration,'30 minutes');
  assert.equal(facts.Calendar,'dharam@sprouts.ai');
  assert.deepEqual(Object.keys(facts),['Meeting date','Time','Duration','Calendar']);
  assert.equal(JSON.stringify(record),before);
  assert.equal(history.meetingFacts({...record,meeting:{...record.meeting,calendar:'team@example.test'}}).find(fact=>fact.label==='Calendar').value,'team@example.test');
  assert.equal(history.meetingFacts({outcome:'Not answered'}).length,0);
  assert.equal(history.meetingFacts({outcome:'Meeting booked',meeting:{startsAt:'invalid'}}).length,0);
  assert.doesNotMatch(JSON.stringify(history.meetingFacts({...record,meeting:{...record.meeting,timezone:'Invalid/Timezone'}})),/Invalid Date/);
});

test('legacy Autopilot samples show the named agent and contact portraits with elapsed timestamps',()=>{
  const record={mode:'Autopilot',sample:true,agentName:'Ridge · Outbound qualifier',transcript:'AI assistant: Hi Hana.\nHana Sato: Let’s book a call.'};
  const before=JSON.stringify(record);
  const rows=history.transcriptRows(record,{agent:{name:record.agentName,initials:'R',color:'#7066EF'},contact:{name:'Hana Sato',photo:'../assets/avatars/hana-sato.png'}});
  assert.match(rows,/data-speaker-kind="agent"[^]*<strong>Ridge<\/strong><time datetime="PT0S">0:00<\/time>/);
  assert.match(rows,/--speaker-color:#7066EF/);
  assert.match(rows,/src="\.\.\/assets\/avatars\/hana-sato.png"/);
  assert.match(rows,/<strong>Hana Sato<\/strong><time datetime="PT5S">0:05<\/time>/);
  assert.doesNotMatch(rows,/<strong>AI assistant<\/strong>/);
  assert.equal(JSON.stringify(record),before);
});

test('Live Assist transcripts retain captured times and show each speaker’s own photo',()=>{
  const record={mode:'Live Assist',transcript:'0:00 Diego Patel: Hello?\n0:00 You: Hi, I’m calling from Sprouts.\n0:05 Diego Patel: How can you help?\n0:10 You: Let’s start with your CRM.'};
  const rows=history.transcriptRows(record,{caller:{name:'Dharam C.',displayName:'You',photo:'https://example.test/profile.png'},contact:{name:'Diego Patel',photo:'../assets/avatars/diego-patel.png'}});
  assert.deepEqual(Array.from(history.transcriptTurns(record),turn=>turn.time),['0:00','0:00','0:05','0:10']);
  assert.equal((rows.match(/profile.png/g)||[]).length,2);
  assert.equal((rows.match(/diego-patel.png/g)||[]).length,2);
  assert.match(rows,/data-speaker-kind="caller"[^]*<strong>You<\/strong><time datetime="PT10S">0:10<\/time>/);
  const other=history.transcriptRows(record,{caller:{name:'Ananya R.',color:'#7066EF'},contact:{name:'Diego Patel'}});
  assert.match(other,/<strong>Ananya R\.<\/strong>/);
  assert.doesNotMatch(other,/profile.png|<strong>You<\/strong>/);
});

test('transcript rendering preserves real timing, unknown speakers and escaped dialogue',()=>{
  const record={mode:'Autopilot',transcript:'1:02:03 Ava: Details: <script>alert(1)</script>\nUnknown person: A & B\nA continuation without a speaker'};
  const rows=history.transcriptRows(record,{agent:{name:'Ava · Event follow-up',initials:'A'},contact:{name:'Hana Sato',photo:'../hana.png'}});
  assert.match(rows,/<strong>Ava<\/strong><time datetime="PT3723S">1:02:03<\/time>/);
  assert.match(rows,/Details: &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(rows,/<strong>Unknown person<\/strong>/);
  assert.match(rows,/A &amp; B/);
  assert.match(rows,/call-transcript-note/);
  assert.equal((rows.match(/<time/g)||[]).length,1);
  assert.doesNotMatch(rows,/<script>|src="\.\.\/hana.png"/);
  assert.equal(history.transcriptRows({transcript:''}), '');
});

test('the call record uses the saved agent identity, contact snapshot and workspace profile photo',()=>{
  const model=require('../dialer-model.js');
  const source=fs.readFileSync(__dirname+'/app.js','utf8');
  const methods=source.slice(source.indexOf('function transcriptRows(r){'),source.indexOf('function recordDetail(r){'));
  const context={parent:{SproutsDialerModel:model,document:{querySelector:()=>({querySelector:()=>({currentSrc:'https://example.test/my-photo.png'})})}},ctx:{voiceAgent:{id:'ava-events',name:'Ava · Event follow-up'},recordContacts:{old:{name:'Hana Sato',photo:'../assets/avatars/hana-sato.png'}}},people:[],SproutsCallHistory:history};
  vm.createContext(context);vm.runInContext(methods,context);
  const auto=context.transcriptRows({key:'old',mode:'Autopilot',sample:true,agentId:'ridge-outbound',agentName:'Ridge · Outbound qualifier',transcript:'AI assistant: Hello.\nHana Sato: Hello.'});
  assert.match(auto,/<strong>Ridge<\/strong>/);assert.doesNotMatch(auto,/<strong>Ava<\/strong>/);
  assert.match(auto,/hana-sato.png/);
  const live=context.transcriptRows({key:'old',mode:'Live Assist',bdrId:'you',transcript:'0:03 You: Hello.'});
  assert.match(live,/my-photo.png/);assert.match(live,/<strong>You<\/strong>/);
});
