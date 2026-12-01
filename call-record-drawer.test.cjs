const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const model=require('./dialer-model.js');
function harness({role='manager',viewer='you',mode='Live Assist',records=[],people=[],recordContacts={},captureAudio=async()=>new Blob()}={}){
  const dialogs=[],revoked=[],created=[],events={},classes=new Set();let focus=0;
  const opener={isConnected:true,focus(){focus++;}};
  const context={name:'Pricing follow-up',mode,records,people,recordContacts,assignments:{other:'ananya'}};
  const document={activeElement:opener,currentScript:{src:'http://localhost/studio/call-history.js'},querySelector:()=>null,
    documentElement:{classList:{add:v=>classes.add(v),remove:v=>classes.delete(v)}},
    body:{append:dialog=>dialogs.push(dialog)},createElement(){
      const listeners={},error={hidden:true};
      const audio={pauseCount:0,loadCount:0,addEventListener(){},pause(){this.pauseCount++;},load(){this.loadCount++;},removeAttribute(){this.src='';}};
      return {innerHTML:'',listeners,audio,error,removed:false,setAttribute(){},
        addEventListener:(event,fn)=>listeners[event]=fn,showModal(){this.open=true;},close(){this.open=false;listeners.close();},remove(){this.removed=true;},
        querySelector(selector){return selector==='audio'?(this.innerHTML.includes('<audio')?audio:null):error;},
        querySelectorAll(){return this.innerHTML.includes('<audio')?[audio]:[];}};
    }};
  const host={document,URL:{createObjectURL(blob){created.push(blob);return 'blob:recording';},revokeObjectURL:url=>revoked.push(url)},
    addEventListener:(name,fn)=>events[name]=fn,SproutsDialerHome:{role,viewer},SproutsDialerModel:model,
    SproutsCampaigns:{callManager:(id,step)=>id==='campaign'&&step==='call'?context:null},
    SproutsCampaignPeople:{mediaUrl:value=>/^(audio\/|https:\/\/)/.test(value||'')?'./studio/'+value:'',captureAudio},SproutsAutopilot:{recording:()=>''},
    SproutsDialerIdentity:{roleCompany:(role,company)=>[role,company].filter(Boolean).join(' · ')}
  };
  const sandbox={window:host,document,URL,ic:()=>'<svg></svg>'};
  vm.runInNewContext(fs.readFileSync(__dirname+'/studio/call-history.js','utf8'),sandbox);
  vm.runInNewContext(fs.readFileSync(__dirname+'/call-record-drawer.js','utf8'),sandbox);
  return {host,context,dialogs,opener,events,revoked,created,classes,focus:()=>focus,open:(record,entry={})=>host.SproutsCallRecordDrawer.open({id:'campaign',step:'call',record,...entry})};
}
const record=(key,extra={})=>({key,id:key,bdrId:'you',mode:'Live Assist',outcome:'Interested',time:'2026-11-30T10:00:00Z',duration:60,transcript:'0:00 You: Hello\n0:05 Priya: Hello there',...extra});
test('opens the exact saved call with historical identity, conversation and meeting facts without changing navigation',()=>{
  const h=harness({records:[record('first'),record('second',{outcome:'Meeting booked',notes:'Discuss onboarding.',recording:'audio/test.wav',meeting:{startsAt:'2026-12-01T10:00:00Z',durationMinutes:30,calendar:'Demo calendar'}})],people:[{id:'second',name:'New contact name'}],recordContacts:{second:{name:'Priya Sharma',role:'VP Sales',company:'Example',photo:'../assets/priya.png'}}});
  h.host.callStudioEntry={id:'campaign',view:'manager'};
  const entry=h.host.callStudioEntry;
  assert.equal(h.open('second'),true);const dialog=h.dialogs[0];
  assert.equal(h.host.callStudioEntry,entry);assert.equal(dialog.open,true);
  assert.match(dialog.innerHTML,/Priya Sharma/);assert.doesNotMatch(dialog.innerHTML,/New contact name/);
  assert.match(dialog.innerHTML,/src="assets\/priya.png"/);assert.match(dialog.innerHTML,/src="\.\/studio\/audio\/test.wav"/);
  for(const text of ['Call recording','Transcript','0:00','Discuss onboarding.','Meeting date','Duration','30 minutes','dharam@sprouts.ai'])assert.ok(dialog.innerHTML.includes(text),text);
  assert.doesNotMatch(dialog.innerHTML,/Demo calendar|Attendee|Booked on/);
});
test('BDR access uses the active viewer, rejects another BDR and other campaigns, and managers retain team records',()=>{
  const records=[record('mine'),record('other',{bdrId:'ananya'})];
  const h=harness({role:'bdr',records});
  assert.equal(h.open('other',{bdrId:'ananya',readOnly:true}),false);
  assert.equal(h.open('mine',{id:'other-campaign'}),false);
  assert.equal(h.dialogs.length,0);assert.equal(h.open('mine'),true);
  const manager=harness({records});assert.equal(manager.open('other'),true);
});
test('Autopilot BDRs retain agent-call access while transferred Live Assist calls remain private',()=>{
  const h=harness({role:'bdr',mode:'Autopilot',records:[record('agent',{mode:'Autopilot',agentName:'Ridge',agentId:'ridge',bdrId:'ananya',transcript:'0:00 AI assistant: Hello'}),record('other',{bdrId:'ananya'})]});
  assert.equal(h.open('agent'),true);assert.match(h.dialogs[0].innerHTML,/>Ridge<\/strong>/);
  assert.equal(h.open('other'),false);assert.equal(h.dialogs[0].open,true);
});
test('Escape and Done stop audio, release recording URLs and restore focus',async()=>{
  const h=harness({records:[record('mine',{recordingPlan:[{file:'audio/test.wav'}]})]});
  h.open('mine');await new Promise(setImmediate);
  const dialog=h.dialogs[0];assert.equal(dialog.audio.src,'blob:recording');assert.ok(h.classes.has('crd-open'));
  let prevented=false;dialog.listeners.cancel({preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.equal(dialog.removed,true);assert.equal(dialog.audio.pauseCount,1);assert.deepEqual(h.revoked,['blob:recording']);assert.equal(h.classes.size,0);assert.equal(h.focus(),1);
  h.open('mine');h.dialogs[1].listeners.click({target:{closest:()=>true}});assert.equal(h.dialogs[1].removed,true);
});
test('closing before audio assembly finishes cannot attach or leak a recording',async()=>{
  let finish;const h=harness({records:[record('mine',{recordingPlan:[{}]})],captureAudio:()=>new Promise(resolve=>finish=resolve)});
  h.open('mine');h.host.SproutsCallRecordDrawer.close();finish(new Blob());await new Promise(setImmediate);
  assert.equal(h.created.length,0);assert.equal(h.dialogs[0].audio.src,'');
});
test('unanswered calls and missing recordings have readable empty states',async()=>{
  const h=harness({records:[record('quiet',{outcome:'Call not answered',transcript:''}),record('broken',{recordingPlan:[{}]})],captureAudio:async()=>{throw Error('Missing clip');}});
  h.open('quiet');assert.match(h.dialogs[0].innerHTML,/contact didn’t answer/);assert.doesNotMatch(h.dialogs[0].innerHTML,/<audio/);
  h.open('broken');await new Promise(setImmediate);assert.equal(h.dialogs[1].audio.hidden,true);assert.equal(h.dialogs[1].error.hidden,false);
});
