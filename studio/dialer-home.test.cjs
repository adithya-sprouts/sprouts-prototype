const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function harness(role='bdr',steps=null){
  const events={},destinations=[],storage=new Map([['sprouts-dialer-role',role]]);
  const root={isConnected:true,innerHTML:'',addEventListener:(name,fn)=>events[name]=fn,querySelector:()=>({focus(){}})};
  const control={innerHTML:'',setAttribute(){}};
  const model=require('../dialer-model.js');
  const context={URL,location:{href:'http://localhost/?outreach=dialer'},history:{state:{},replaceState(s,_,url){this.state=s;context.location.href=String(url);},pushState(s,_,url){this.state=s;context.location.href=String(url);}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},document:{querySelector:()=>root,getElementById:id=>id==='content'?{set innerHTML(v){},firstElementChild:root}:id==='dialerRoleSwitch'?control:{classList:{remove(){}}},addEventListener(){}},MutationObserver:class{observe(){}},SproutsDialerModel:model,SproutsCallHistory:{outcome:status=>status},ic:()=>'',goModule(){},addEventListener(){}};
  let seeds=0;
  context.window=context;
  context.SproutsCampaigns={ensureAutopilotSamples:()=>seeds++,dialerOverview:()=>({steps:steps||['Inbound demo qualification','Webinar follow-up','Renewal check-in'].map((campaign,i)=>({id:'sample-'+i,step:'call',campaign,mode:'Autopilot',status:i===1?'Paused':'Running',assigned:18,called:5,voiceAgent:{name:'Ridge'}}))})};
  context.SproutsDialerManager={open:entry=>destinations.push(entry)};
  vm.runInNewContext(fs.readFileSync(__dirname+'/dialer-home.js','utf8'),context);
  context.SproutsDialerHome.mount();
  const choose=i=>events.click({target:{closest:()=>({dataset:{dhTab:String(i)},hasAttribute:name=>name==='data-dh-tab'})}});
  return {context,root,events,destinations,choose,seeds:()=>seeds};
}
test('BDR Autopilot uses the existing campaign table, seeded examples and view-only destinations',()=>{
  const h=harness();
  assert.match(h.root.innerHTML,/role="tab"[^>]*data-dh-tab="1"/);
  h.choose(1);
  assert.equal(h.seeds(),1);
  for(const name of ['Inbound demo qualification','Webinar follow-up','Renewal check-in'])assert.match(h.root.innerHTML,new RegExp(name));
  assert.match(h.root.innerHTML,/id="dialerAutopilotGrid"/);
  assert.match(h.root.innerHTML,/View summary/);assert.doesNotMatch(h.root.innerHTML,/Manage campaign|New calling campaign/);
  h.events.click({target:{closest:()=>({dataset:{dhRow:'0'},hasAttribute:name=>name==='data-dh-row'})}});
  assert.equal(h.destinations[0].view,'bdr-autopilot');
  assert.equal(h.context.SproutsDialerHome.role,'bdr');
});
test('keyboard tabs include Autopilot for BDRs and role-specific deep links never switch BDR to manager',()=>{
  const h=harness();let prevented=false;
  h.events.keydown({key:'End',preventDefault:()=>prevented=true,target:{closest:()=>({dataset:{dhTab:'0'}})}});
  assert.equal(prevented,true);assert.equal(h.context.SproutsDialerHome.tab,'Autopilot');
  for(const view of ['bdr-autopilot','bdr-autopilot-history']){
    h.context.SproutsDialerHome.open({id:'sample',step:'call',view,bdrId:'you'});
    assert.equal(h.context.SproutsDialerHome.role,'bdr');
    assert.equal(new URL(h.context.location.href).searchParams.get('dialerView'),view);
    assert.equal(h.context.history.state.callingEntry.view,view);
  }
  h.context.SproutsDialerHome.open({id:'sample',step:'call',view:'autopilot'});
  assert.equal(h.context.SproutsDialerHome.role,'manager');
});


const pendingCampaign=(phase='wrap',due=1,extra={})=>({id:'champion',step:'call',campaign:'Champion job-change win-back',name:'Call task · champion',mode:'Live Assist',status:'Running',assignmentOnly:true,session:phase,sessionBdr:'you',due,first:due?{name:'Kenji Watanabe',company:'Mercury'}:null,bdrQueues:[{id:'you',due,first:due?{name:'Kenji Watanabe',company:'Mercury'}:null}],draft:{contact:{name:'Kenji Watanabe',company:'Mercury'},duration:25,outcome:''},...extra});
const personalTable=h=>h.root.innerHTML.split('<table id="dialerQueueGrid"')[1]?.split('</table>')[0]||'';
test('opening a saved call overlays the current home without changing role, route or calling entry',()=>{
  const h=harness('manager'),opened=[];
  h.context.SproutsCallRecordDrawer={open:entry=>opened.push(entry)};
  h.context.callStudioEntry={id:'current',view:'manager'};
  const entry=h.context.callStudioEntry,url=h.context.location.href;
  h.context.SproutsDialerHome.open({id:'campaign',step:'call',record:'saved-call',mode:'Live Assist'});
  assert.equal(opened[0].record,'saved-call');assert.equal(h.context.callStudioEntry,entry);
  assert.equal(h.context.location.href,url);assert.equal(h.context.SproutsDialerHome.role,'manager');assert.equal(h.destinations.length,0);
});
test('active and unwrapped calls stay in both In progress and the personal campaign table',()=>{
  for(const phase of ['ringing','connected','wrap']){
    const h=harness('bdr',[pendingCampaign(phase)]);
    assert.match(h.root.innerHTML,/In progress/);
    assert.match(personalTable(h),/Champion job-change win-back/);
    assert.match(personalTable(h),/View contacts/);
    assert.match(h.root.innerHTML,phase==='wrap'?/Finish wrap-up/:/Resume call/);
    h.events.click({target:{closest:()=>({dataset:{dhRow:'1'},hasAttribute:name=>name==='data-dh-row'})}});
    assert.equal(h.destinations[0].id,'champion');assert.equal(h.destinations[0].view,'bdr');
  }
});
test('pending wrap-up remains visible with zero further contacts, without showing a fake next person',()=>{
  const h=harness('bdr',[pendingCampaign('wrap',0)]);
  assert.match(h.root.innerHTML,/Finish wrap-up/);assert.match(personalTable(h),/Champion job-change win-back/);
  assert.match(personalTable(h),/No contacts due/);
  assert.doesNotMatch(personalTable(h),/dh-portrait/);
});
test('another BDR’s unfinished call stays private and does not hide my remaining campaign queue',()=>{
  const h=harness('bdr',[pendingCampaign('wrap',2,{sessionBdr:'ananya'})]);
  assert.doesNotMatch(h.root.innerHTML,/In progress|Finish wrap-up/);
  assert.match(personalTable(h),/Champion job-change win-back/);
});
test('an empty completed queue does not gain a pending campaign row',()=>{
  const h=harness('bdr',[pendingCampaign('',0)]);
  assert.doesNotMatch(h.root.innerHTML,/In progress/);assert.equal(personalTable(h),'');
});
