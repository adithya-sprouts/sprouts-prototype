const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const model=require('./dialer-model.js');

function harness(people,view='manager',extra={},bdrId='you'){
  const events={},generated=[],notices=[],destinations=[],drawers=[],agentsOpened=[],input={focus(){},setSelectionRange(){}};
  const root={isConnected:true,innerHTML:'',addEventListener(name,fn){events[name]=fn;},querySelector(){return input;},querySelectorAll(){return [];}};
  const data={people,records:[],session:null,assignmentOnly:true,name:'Review campaign',status:'Running',members:model.team,progress:model.progress(people,people.filter(p=>p.record).map(p=>({...p.record,id:p.id,bdrId:p.assigneeId})),Object.fromEntries(people.map(p=>[p.id,p.assigneeId]))),readyIds:people.filter(p=>!p.record).map(p=>p.id),...extra};
  const host={
    addEventListener(){},SproutsDialerModel:model,SproutsAutopilot:require('./dialer-autopilot.js'),
    SproutsDialerHome:{viewer:bdrId,role:view==='bdr-autopilot'||view==='bdr'?'bdr':'manager',syncRole(role){this.role=role;},renderRoleSwitch(){},open:next=>destinations.push(next)},
    SproutsCallRecordDrawer:{open:next=>drawers.push(next)},
    SproutsDialerSettings:{openAgent:id=>agentsOpened.push(id)},
    SproutsDialerIdentity:{company:name=>name},
    SproutsCheckbox:{render:(label,on,partial,attrs)=>`<button role="checkbox" aria-label="${label}" aria-checked="${partial?'mixed':!!on}" ${attrs}></button>`},
    ProspectMessageLibrary:{messageButton:(person,index,attrs,label)=>`<button ${attrs}>${label}</button>`},
    SproutsCampaigns:{callManager:()=>data,generateCallBrief(id,step,personId){generated.push(personId);people.find(p=>p.id===personId).callBrief={approved:false,script:'New script'};return true;}}
  };
  vm.runInNewContext(fs.readFileSync(__dirname+'/studio/call-history.js','utf8'),{window:host,URL,document:{currentScript:{src:'http://localhost/studio/call-history.js'}}});
  vm.runInNewContext(fs.readFileSync(__dirname+'/dialer-manager.js','utf8'),{window:host,SproutsDialerModel:model,SproutsDialerIdentity:host.SproutsDialerIdentity,document:{getElementById:()=>({set innerHTML(v){},firstElementChild:root})},ic:n=>`<svg data-icon="${n}"></svg>`,CSS:{escape:v=>v},toast:t=>notices.push(t),requestAnimationFrame:fn=>fn(),setTimeout:fn=>queueMicrotask(fn)});
  host.SproutsDialerManager.mount({id:'campaign',step:'call',view,bdrId});
  function click(attrs){const target={disabled:false,dataset:{},getAttribute:k=>attrs[k],hasAttribute:k=>k in attrs,closest:()=>target};for(const [k,v] of Object.entries(attrs))if(k.startsWith('data-'))target.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;events.click({target,stopPropagation(){}});}
  return {host,root,generated,notices,destinations,drawers,agentsOpened,click,
    role:label=>host.SproutsDialerManager.columnAdapter('Role').actions.find(a=>a.label===label).run(),
    sort:dir=>host.SproutsDialerManager.columnAdapter('Role').sortBy(dir),
    all:()=>click({'data-dm-all':'','aria-label':'Select all filtered contacts','aria-checked':'false'}),
    change(selector,value){events.change({target:{value,matches:query=>query===selector}});},
    search(value){events.input({target:{value,matches:selector=>selector==='[data-dm-search]'}});}
  };
}
const person=(id,role='VP Finance',extra={})=>({id:String(id),name:'Contact '+id,role,company:'Example',phone:'+1 202 555 0100',atStep:true,assigneeId:'you',callStatus:'Yet to call',...extra});
const selectedCount=h=>Number(h.root.innerHTML.match(/<strong>(\d+) selected<\/strong>/)?.[1]||0);
const roleCells=h=>[...h.root.innerHTML.matchAll(/class="dm-role-cell">([^<]*)/g)].map(m=>m[1]);

test('both views place Role between Contact and Assigned BDR and remove the old bulk controls above the table',()=>{
  for(const view of ['manager','bdr']){
    const h=harness([person(1)],view),html=h.root.innerHTML;
    assert.match(html,/>CONTACT<\/span>.*>ROLE<\/span>.*>ASSIGNED BDR<\/span>/s);
    assert.deepEqual(roleCells(h),['VP Finance']);
    assert.doesNotMatch(html,/data-dm-target|data-dm="generate-filtered"/);
    assert.match(html,/data-dm="queue"/);
  }
});
test('VP select all spans filtered pages and generation preserves existing briefs and called contacts',async()=>{
  const people=Array.from({length:20},(_,i)=>person(i));
  people[0].brief='Existing default';people[1].callBrief={approved:true,script:'Custom approved'};
  people[2].record={time:'2026-11-25',outcome:'Called'};
  people.push(person('ceo','CEO'),person('sales','Director of Sales'));
  const h=harness(people);h.role('VPs');h.all();
  assert.equal(roleCells(h).length,12);assert.equal(selectedCount(h),19);
  h.click({'data-dm':'next'});assert.equal(selectedCount(h),19);
  h.click({'data-dm':'generate-selected'});await new Promise(setImmediate);
  assert.equal(h.generated.length,17);
  assert.deepEqual(new Set(h.generated),new Set(people.slice(3,20).map(p=>p.id)));
  assert.equal(people[0].brief,'Existing default');assert.equal(people[1].callBrief.script,'Custom approved');
});
test('switching role filters drops hidden selections before generation',async()=>{
  const h=harness([person('vp'),person('ceo','Founder & CEO')]);
  h.role('VPs');h.all();assert.equal(selectedCount(h),1);
  h.role('CEOs');assert.equal(selectedCount(h),0);h.all();
  h.click({'data-dm':'generate-selected'});await new Promise(setImmediate);
  assert.deepEqual(h.generated,['ceo']);
});
test('BDR role filtering, selection and generation remain scoped to their own assigned contacts',async()=>{
  const h=harness([person('mine'),person('other','VP Finance',{assigneeId:'ananya'}),person('ceo','CEO')],'bdr');
  h.role('VPs');h.all();assert.equal(selectedCount(h),1);
  h.click({'data-dm':'generate-selected'});await new Promise(setImmediate);
  assert.deepEqual(h.generated,['mine']);assert.doesNotMatch(h.root.innerHTML,/data-dm-bulk-assign/);
});
test('role sort is alphabetical in both directions and clearing sort restores source order',()=>{
  const h=harness([person(1,'VP Sales'),person(2,'CEO'),person(3,'Director of Finance')]);
  h.sort('asc');assert.deepEqual(roleCells(h),['CEO','Director of Finance','VP Sales']);
  h.all();h.sort('desc');assert.equal(selectedCount(h),3);assert.deepEqual(roleCells(h),['VP Sales','Director of Finance','CEO']);
  h.sort(null);assert.deepEqual(roleCells(h),['VP Sales','CEO','Director of Finance']);
});
test('role combines with owner, status and search; hidden selection never survives',async()=>{
  const h=harness([person('a','VP Sales',{name:'Alex'}),person('b','VP Sales',{name:'Bea',assigneeId:'ananya'}),person('c','VP Finance',{name:'Chris',callStatus:'Follow up'})]);
  h.role('VPs');h.all();h.change('[data-dm-owner]','you');assert.equal(selectedCount(h),0);
  h.all();h.change('[data-dm-status]','Yet to call');assert.equal(selectedCount(h),1);
  h.search('Alex');assert.equal(selectedCount(h),1);
  h.click({'data-dm':'generate-selected'});await new Promise(setImmediate);assert.deepEqual(h.generated,['a']);
});
test('empty role results use the full table width and offer a removable native filter chip',()=>{
  const h=harness([person(1)]);h.role('CEOs');
  assert.match(h.root.innerHTML,/colspan="10"/);assert.match(h.root.innerHTML,/No contacts found/);
  assert.match(h.root.innerHTML,/aria-label="Clear role filter"/);
  h.click({'data-dm':'clear-role'});assert.deepEqual(roleCells(h),['VP Finance']);
});

test('manager performance stays hidden until a campaign has a recorded call',()=>{
  const pending=harness([person(1),person(2)]);
  assert.doesNotMatch(pending.root.innerHTML,/class="dm-report"/);
  const called=person(1,'VP Finance',{record:{time:'2026-11-25',outcome:'Interested'},callStatus:'Interested'});
  assert.match(harness([called,person(2)]).root.innerHTML,/class="dm-report"/);
  assert.doesNotMatch(harness([called,person(2)],'bdr').root.innerHTML,/class="dm-report"/);
});

test('Live Assist shares the progress summary and scopes attempts, durations and outcomes to the selected BDR contacts',()=>{
  const records=[
    {key:'mine',id:'a',bdrId:'you',outcome:'Interested',duration:65},
    {key:'retry',id:'a',bdrId:'you',outcome:'Not answered',duration:10},
    {key:'meeting',id:'c',bdrId:'ananya',outcome:'Meeting booked',duration:120},
    {key:'voicemail',id:'d',bdrId:'ananya',outcome:'Voicemail',duration:50},
    {key:'outside',id:'outside',outcome:'Not interested',duration:900}
  ];
  const people=[person('a','VP Sales',{record:records[0]}),person('b'),person('c','CEO',{assigneeId:'ananya',record:records[2]}),person('d','VP Finance',{assigneeId:'ananya',record:records[3]})];
  const summary=h=>h.root.innerHTML.match(/<section class="dm-auto-summary"[\s\S]*?<\/section>/)[0];
  const manager=harness(people,'manager',{mode:'Live Assist',records});
  assert.match(summary(manager),/aria-label="Campaign calling overview"/);
  assert.match(summary(manager),/aria-valuemax="4" aria-valuenow="3"/);
  assert.match(summary(manager),/<strong>75%<\/strong>/);
  assert.match(summary(manager),/<strong>3m 5s<\/strong>/);
  assert.match(summary(manager),/<strong>1m 33s<\/strong>/);
  assert.match(summary(manager),/4 calls placed/);
  assert.match(summary(manager),/aria-label="Stats for"/);
  assert.doesNotMatch(manager.root.innerHTML,/cpo-operation-band dm-metrics/);
  manager.change('[data-dm-owner]','you');
  assert.match(summary(manager),/aria-label="Selected BDR calling overview"/);
  assert.match(summary(manager),/aria-valuemax="2" aria-valuenow="1"/);
  assert.match(summary(manager),/<strong>50%<\/strong>/);
  assert.match(summary(manager),/Interested: 1, Not answered: 1/);
  assert.doesNotMatch(summary(manager),/Meeting booked|Voicemail|Not interested/);
  const bdr=harness(people,'bdr',{mode:'Live Assist',records},'ananya');
  assert.match(summary(bdr),/aria-label="Your calling overview"/);
  assert.match(summary(bdr),/aria-valuemax="2" aria-valuenow="2"/);
  assert.match(summary(bdr),/Meeting booked: 1, Voicemail: 1/);
  assert.doesNotMatch(summary(bdr),/Stats for|Interested|Not answered/);
});

test('Live Assist shows zero progress and an outcome empty state before any calls',()=>{
  const h=harness([person('pending')],'manager',{mode:'Live Assist'});
  assert.match(h.root.innerHTML,/aria-valuemax="1" aria-valuenow="0"/);
  assert.match(h.root.innerHTML,/<strong>0%<\/strong>/);
  assert.match(h.root.innerHTML,/Average call time/);
  assert.match(h.root.innerHTML,/Call outcomes will appear here after the first call/);
  assert.doesNotMatch(h.root.innerHTML,/NaN|Infinity/);
});

test('Autopilot contact details reuse status and hours but replace BDR and script actions with the assigned agent',()=>{
  const h=harness([person('done','VP Finance',{record:{time:'2026-11-26',outcome:'Meeting booked'},callStatus:'Meeting booked'}),person('next')],'manager',{mode:'Autopilot',voiceAgent:{id:'ridge-outbound',name:'Ridge · Outbound qualifier',version:4},records:[{id:'done'}]});
  assert.match(h.root.innerHTML,/AUTOPILOT/);
  assert.doesNotMatch(h.root.innerHTML,/>VOICE AGENT<\/span>/);
  assert.match(h.root.innerHTML,/Edit agent Ridge/);
  assert.match(h.root.innerHTML,/class="dm-agent-summary"/);
  assert.match(h.root.innerHTML,/class="dm-agent-switch"[^>]*aria-haspopup="menu"[^>]*><strong>Ridge · Outbound qualifier<\/strong><svg data-icon="chevD"/);
  assert.match(h.root.innerHTML,/data-dm="history"/);
  assert.match(h.root.innerHTML,/2 contacts<\/span>/);
  assert.doesNotMatch(h.root.innerHTML,/remaining to call/);
  assert.doesNotMatch(h.root.innerHTML,/data-dm-owner|data-dm-script-column|data-dm-generate|data-dm="queue"/);
  h.click({'data-dm':'edit-agent'});assert.deepEqual(h.agentsOpened,['ridge-outbound']);
  h.click({'data-dm':'history'});assert.equal(h.destinations[0].view,'autopilot-history');assert.equal(h.destinations[0].id,'campaign');assert.equal(h.destinations[0].step,'call');assert.equal(h.destinations[0].readOnly,true);
  h.search('Contact next');
  assert.match(h.root.innerHTML,/Contact next/);assert.doesNotMatch(h.root.innerHTML,/Contact done/);
  h.change('[data-dm-status]','Meeting booked');assert.match(h.root.innerHTML,/No contacts found/);
});

test('Autopilot renders accessible calling progress and the saved outcome breakdown, including an empty state',()=>{
  const records=[{key:'one',id:'a',outcome:'Interested',duration:65},{key:'two',id:'b',outcome:'Voicemail',duration:20}];
  const h=harness([person('a','VP Finance',{record:records[0]}),person('b','VP Finance',{record:records[1]}),person('c')],'manager',{mode:'Autopilot',records});
  assert.match(h.root.innerHTML,/role="progressbar" aria-label="Contacts called" aria-valuemin="0" aria-valuemax="3" aria-valuenow="2"/);
  assert.match(h.root.innerHTML,/<strong>67%<\/strong>/);
  assert.match(h.root.innerHTML,/Reached a person/);assert.doesNotMatch(h.root.innerHTML,/Didn’t reach a person|When connected/);
  assert.match(h.root.innerHTML,/Average call time/);
  assert.match(h.root.innerHTML,/<strong>1m 5s<\/strong>/);
  assert.match(h.root.innerHTML,/studio\/icons\/handshake.svg/);
  assert.match(h.root.innerHTML,/role="img" aria-label="Interested: 1, Voicemail: 1"/);
  const empty=harness([],'manager',{mode:'Autopilot'});
  assert.match(empty.root.innerHTML,/aria-valuemax="1" aria-valuenow="0"/);
  assert.match(empty.root.innerHTML,/after the first call/);
  assert.doesNotMatch(empty.root.innerHTML,/NaN|Infinity/);
});

test('contact call facts link to the same latest recording in manager, BDR and Autopilot views',()=>{
  const record={key:'last-record',time:'2026-11-25T10:00:00Z',outcome:'Interested',duration:252,nextAction:'Email pricing for 40 seats'};
  for(const [view,extra] of [['manager',{}],['bdr',{}],['manager',{mode:'Autopilot',voiceAgent:{id:'ridge',name:'Ridge'}}]]){
    const h=harness([person('done','VP Finance',{record,callStatus:'Interested'})],view,extra);
    assert.match(h.root.innerHTML,/4:12/);assert.match(h.root.innerHTML,/Email pricing for 40 seats/);
    assert.match(h.root.innerHTML,/datetime="2026-11-25T10:00:00.000Z"/);
    h.click({'data-dm-record':'done'});
    assert.equal(h.drawers[0].record,'last-record');assert.equal(h.drawers[0].id,'campaign');assert.equal(h.destinations.length,0);
  }
});


test('BDRs can edit the assigned Autopilot agent while keeping campaign management separate',()=>{
  const h=harness([person('mine'),person('other','CEO',{assigneeId:'ananya'})],'bdr-autopilot',{mode:'Autopilot',voiceAgent:{id:'ridge',name:'Ridge'}});
  assert.equal(h.host.SproutsDialerHome.role,'bdr');
  assert.match(h.root.innerHTML,/Contact mine/);assert.match(h.root.innerHTML,/Contact other/);
  assert.match(h.root.innerHTML,/data-dm="history"/);
  assert.doesNotMatch(h.root.innerHTML,/data-dm="(?:campaign|queue)"|data-dm-owner|data-dm-generate/);
  assert.match(h.root.innerHTML,/aria-label="Edit agent Ridge"/);
  h.click({'data-dm':'edit-agent'});assert.deepEqual(h.agentsOpened,['ridge']);
  h.click({'data-dm':'campaign'});
  h.click({'data-dm':'history'});
  assert.equal(h.destinations[0].view,'bdr-autopilot-history');assert.equal(h.destinations[0].readOnly,true);
  assert.equal(h.host.SproutsDialerHome.role,'bdr');
  h.host.SproutsDialerManager.open({id:'campaign',step:'call',view:'bdr-autopilot'});
  assert.equal(h.destinations[1].view,'bdr-autopilot');
});


test('Autopilot record links retain the selected BDR identity',()=>{
  const record={key:'agent-call',time:'2026-11-27T10:00:00Z',mode:'Autopilot',outcome:'Interested'};
  const h=harness([person('done','VP Finance',{record,callStatus:'Interested'})],'bdr-autopilot',{mode:'Autopilot',voiceAgent:{id:'ridge',name:'Ridge'}},'ananya');
  h.click({'data-dm-record':'done'});
  assert.equal(h.drawers[0].record,'agent-call');
  assert.equal(h.host.SproutsDialerHome.viewer,'ananya');assert.equal(h.destinations.length,0);
});

test('Live Assist and Autopilot names open the latest campaign call record for managers and BDRs; uncalled names stay plain',()=>{
  const record={key:'latest-call',time:'2026-11-30T09:00:00Z',mode:'Autopilot',outcome:'Interested'};
  for(const view of ['manager','bdr','autopilot','bdr-autopilot']){
    const autopilot=view.includes('autopilot');
    const h=harness([person('called','VP Sales',{record,name:'Priya Sharma',assigneeId:'ananya'}),person('pending','CEO',{name:'Waiting contact',assigneeId:'ananya'})],view,{mode:autopilot?'Autopilot':'Live Assist'},'ananya');
    assert.match(h.root.innerHTML,/<button[^>]*class="co-nm dm-contact-record"[^>]*data-dm-record="called"[^>]*aria-label="View call record for Priya Sharma">Priya Sharma<\/button>/);
    assert.match(h.root.innerHTML,/<strong class="co-nm">Waiting contact<\/strong>/);
    assert.doesNotMatch(h.root.innerHTML,/data-dm-record="pending"/);
    h.click({'data-dm-record':'called'});
    assert.equal(h.drawers[0].record,'latest-call');assert.equal(h.drawers[0].id,'campaign');assert.equal(h.drawers[0].step,'call');
    assert.equal(h.destinations.length,0);assert.equal(h.host.SproutsDialerHome.viewer,'ananya');
  }
});
