const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/campaigns-navigation.js','utf8');
function restore(url,state={}){
  const listeners={},renders=[],context={URL,S:{module:'home'},location:{href:url},history:{state,pushState(next,_,href){this.state=next;context.location.href=String(href);},replaceState(next,_,href){this.state=next;context.location.href=String(href);}},document:{readyState:'loading',querySelector:()=>null,addEventListener(name,callback){(listeners[name]||=[]).push(callback);}},performance:{getEntriesByType:()=>[{type:'reload'}]},addEventListener(){},queueMicrotask:callback=>callback(),requestAnimationFrame:callback=>callback()};
  context.window=context;context.SproutsDialerHome={tab:'Call queues',restoreTab(){}};
  context.goModule=module=>{context.S.module=module;renders.push({module,entry:context.callStudioEntry&&{...context.callStudioEntry}});};
  vm.runInNewContext(source,context);
  for(const callback of listeners.DOMContentLoaded||[])callback();
  return {context,renders};
}
const base='http://127.0.0.1:4173/?skipAuth=1&outreach=dialer&dialerCampaign=c1&dialerStep=s1';
test('manager queue URLs retain their management destination after reload',()=>{
  const {context,renders}=restore(base+'&dialerView=manager');
  assert.equal(renders.at(-1).entry.view,'manager');
  assert.equal(context.history.state.callingEntry.view,'manager');
  assert.equal(new URL(context.location.href).searchParams.get('dialerView'),'manager');
});
test('BDR queue URLs retain the assigned team member after reload',()=>{
  const {context,renders}=restore(base+'&dialerBdr=ananya');
  assert.equal(renders.at(-1).entry.bdrId,'ananya');
  assert.equal(context.history.state.callingEntry.bdrId,'ananya');
});
test('a manager call record retains read-only ownership without importing another queue’s state',()=>{
  const own=restore(base+'&callRecord=r1',{callingEntry:{id:'c1',step:'s1',readOnly:true}});
  assert.equal(own.renders.at(-1).entry.readOnly,true);
  const other=restore(base+'&callRecord=r1',{callingEntry:{id:'other',step:'s1',readOnly:true}});
  assert.equal(other.renders.at(-1).entry.readOnly,false);
});
test('Inbox restore does not create a Dialer entry',()=>{
  const {context,renders}=restore('http://127.0.0.1:4173/?skipAuth=1&outreach=inbox');
  assert.equal(renders.at(-1).module,'inbox');
  assert.equal(context.callStudioEntry,undefined);
});
test('shared personal details and a manager’s own queue remain distinct destinations on reload',()=>{
  for(const view of ['bdr','manager-queue','bdr-queue']){
    const {renders}=restore(base+'&dialerView='+view+'&dialerBdr=you');
    assert.equal(renders.at(-1).entry.view,view);
    assert.equal(renders.at(-1).entry.bdrId,'you');
  }
});

test('Autopilot campaign details and campaign-scoped histories remain distinct after reload',()=>{
  for(const view of ['autopilot','autopilot-history','bdr-autopilot','bdr-autopilot-history']){
    const {context,renders}=restore(base+'&dialerView='+view);
    assert.equal(renders.at(-1).entry.view,view);
    assert.equal(renders.at(-1).entry.id,'c1');
    assert.equal(renders.at(-1).entry.step,'s1');
    assert.equal(context.history.state.callingEntry.view,view);
  }
});
