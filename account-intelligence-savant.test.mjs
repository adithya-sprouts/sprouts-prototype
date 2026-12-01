import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./account-intelligence-integration.js',import.meta.url),'utf8');
function setup(){
  const shell={},frame={isConnected:true,contentWindow:shell};const calls=[],doc={body:{}},native={isConnected:true,hidden:false,closest(){return this.hidden?{}:null;},ownerDocument:doc};
  const win={setCtx(){},routeSavant:q=>calls.push(['native',q]),intelligenceSavantHasScope:()=>true,paiConfirmTest:()=>calls.push(['confirm']),pushSavant(){},pushUser(){},retireSavantActions(){},resetComposerPlaceholder(){},pushEvt(){}};
  native.contentWindow=win;
  frame.contentDocument=doc;const window={openPane(){},nudgeComposer(){},routeSavant:q=>calls.push(['outer',q]),queueSavantContextPrompt:(...args)=>calls.push(['prompt',...args]),setCtx:(...args)=>calls.push(['context',...args]),renderSuggest(){},pushSavant:(...args)=>calls.push(['answer',...args]),pushUser(){},retireSavantActions(){},resetComposerPlaceholder(){},pushEvt(){}};
  runInNewContext(source.slice(source.indexOf('  let savantRuntime='),source.indexOf("  const host = document.getElementById('content');")),{window,frame,MutationObserver:class{observe(){}disconnect(){}}});
  window.connectIntelligenceSavant(native);return {calls,window,win,native,shell,frame};
}
test('account prompts and replies use visible Savant while retaining native workflow state',()=>{
  const {calls,window,win}=setup();win.setCtx('Philips · Competition','');
  win.queueSavantContextPrompt('Review competitor',{},'Name a competitor');window.routeSavant('ZoomInfo');win.pushSavant('Already added');
  assert.ok(calls.some(c=>c[0]==='context'&&c[1]==='Philips · Competition'));
  assert.ok(calls.some(c=>c[0]==='prompt'));assert.ok(calls.some(c=>c[0]==='native'&&c[1]==='ZoomInfo'));assert.ok(calls.some(c=>c[0]==='answer'));
});
test('review buttons execute against the native account, not an unrelated shell account',()=>{
  const {calls,window,win}=setup();win.queueSavantContextPrompt('<button onclick="paiConfirmTest()">Confirm</button>');window.paiConfirmTest();assert.ok(calls.some(c=>c[0]==='confirm'));
});
test('detached records and finished scopes do not intercept unrelated composer requests',()=>{
  const {calls,window,win,native}=setup();win.queueSavantContextPrompt('Start');win.intelligenceSavantHasScope=()=>false;window.routeSavant('Other task');
  native.isConnected=false;window.routeSavant('Next task');assert.deepEqual(calls.filter(c=>c[0]==='outer').map(c=>c[1]),['Other task','Next task']);
});

test('inactive cached records cannot capture the composer or dispatch stale review actions',()=>{
  const {calls,window,win,native}=setup();
  win.queueSavantContextPrompt('<button onclick="paiConfirmTest()">Confirm</button>');
  native.hidden=true;window.routeSavant('Visible workspace request');window.paiConfirmTest();win.queueSavantContextPrompt('Stale request');win.pushSavant('Stale reply');
  assert.ok(calls.some(c=>c[0]==='outer'&&c[1]==='Visible workspace request'));
  assert.equal(calls.filter(c=>c[0]==='confirm').length,0);
  assert.equal(calls.filter(c=>c[0]==='prompt').length,1);
  assert.equal(calls.filter(c=>c[0]==='answer').length,0);
});


test('account tab conversation uses visible composer, rejects foreign owners and expires actions',()=>{
 const {window,shell,calls}=setup();let current=true,messages=[],cancelled=0;
 assert.equal(window.beginAccountTabConversation({owner:{},isCurrent:()=>true}),false);
 assert.equal(window.beginAccountTabConversation({owner:shell,company:'Philips',isCurrent:()=>current,onMessage:q=>messages.push(q),onCancel:()=>cancelled++,intro:'Describe your tab'}),true);
 window.routeSavant('Product news');assert.deepEqual(messages,['Product news']);
 window.accountTabConversationAction(999,'create');assert.equal(messages.length,1);
 window.accountTabConversationAction(1,'create');assert.equal(messages[1],'create');
 current=false;window.routeSavant('Other workspace');assert.equal(cancelled,1);assert.ok(calls.some(c=>c[0]==='outer'&&c[1]==='Other workspace'));
 window.accountTabConversationAction(1,'create');assert.equal(messages.length,2);
});
test('ending account tab conversation releases input and ignores old confirmation',()=>{
 const {window,shell,calls}=setup();let saved=0;
 window.beginAccountTabConversation({owner:shell,company:'Philips',isCurrent:()=>true,onMessage:()=>saved++,intro:'Describe your tab'});
 window.endAccountTabConversation(shell);window.accountTabConversationAction(1,'create');window.routeSavant('Normal request');
 assert.equal(saved,0);assert.ok(calls.some(c=>c[0]==='outer'&&c[1]==='Normal request'));
});
