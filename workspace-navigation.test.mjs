import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('./workspace-navigation.js',import.meta.url),'utf8');
function boot(store,state,signedIn=true,search='',readyState='complete'){
  const listeners={},content={scrollTop:24};let route,agent;
  const document={readyState,getElementById:id=>id==='authGate'?{hidden:signedIn}:content,addEventListener:(name,fn)=>listeners[name]=fn};
  const ctx={S:state,Set,console,URLSearchParams,location:{search},
    sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    document,
    addEventListener:(name,fn)=>listeners[name]=fn,requestAnimationFrame:fn=>fn(),
    goModule:m=>route=m,
    window:{SproutsAgents:{getViewState:()=>({view:'builder',id:'pricing',tab:'text'}),restoreViewState:s=>agent=s}}};
  vm.runInNewContext(code,ctx);
  return {listeners,document,get route(){return route},get agent(){return agent}};
}
test('reload restores module, filters, selections and agent subpage',()=>{
  const store=new Map();
  boot(store,{module:'agents',view:'results',chips:['US'],selection:new Set(['a']),modal:'temporary'}).listeners.pagehide();
  const state={module:'discover',view:'landing',chips:[],selection:new Set(),modal:null};
  const restored=boot(store,state);
  assert.equal(restored.route,'agents');assert.equal(restored.agent.tab,'text');
  assert.equal(restored.agent.id,'pricing');assert.equal(state.view,'results');
  assert.ok(state.selection.has('a'));assert.equal(state.modal,null);
});
test('signed-out pages neither restore nor overwrite workspace state',()=>{
  const store=new Map();boot(store,{module:'prospects',view:'results'}).listeners.pagehide();
  const before=store.get('sprouts-prototype-view-v1');
  const signedOut=boot(store,{module:'discover'},false);signedOut.listeners.pagehide();
  assert.equal(signedOut.route,undefined);assert.equal(store.get('sprouts-prototype-view-v1'),before);
});
test('unknown modules are ignored safely',()=>{
  const store=new Map([['sprouts-prototype-view-v1',JSON.stringify({version:1,state:{module:'unknown'}})]]);
  assert.equal(boot(store,{module:'discover'}).route,undefined);
});

test('Inbox, Dialer and Account Intelligence survive reload as workspace destinations',()=>{
  for(const module of ['inbox','dialer','intelligence']){
    const store=new Map();boot(store,{module}).listeners.pagehide();
    assert.equal(boot(store,{module:'get-started'}).route,module);
  }
});

test('explicit Dialer URLs keep control of their destination when the tab last showed Campaigns',()=>{
  const store=new Map();
  boot(store,{module:'campaigns'}).listeners.pagehide();
  for(const search of ['?outreach=dialer','?outreach=dialer&dialerCampaign=cp-demo&dialerStep=call&callRecord=r1']){
    const state={module:'discover'};
    assert.equal(boot(store,state,true,search).route,undefined);
    assert.equal(state.module,'discover');
  }
});

test('a saved Dialer returns after host startup unless a different explicit preview owns navigation',()=>{
  const store=new Map();boot(store,{module:'dialer'}).listeners.pagehide();
  const restored=boot(store,{module:'home'},true,'?skipAuth=1','loading');
  assert.equal(restored.route,undefined);
  restored.document.readyState='interactive';restored.listeners.DOMContentLoaded();
  assert.equal(restored.route,'dialer');
  for(const search of ['?callingJourney=1','?callingStudio=1','?campaigns=1','?outreach=inbox']){
    const booted=boot(store,{module:'home'},true,search,'loading');
    assert.equal(booted.route,undefined);assert.equal(booted.listeners.DOMContentLoaded,undefined);
  }
});
