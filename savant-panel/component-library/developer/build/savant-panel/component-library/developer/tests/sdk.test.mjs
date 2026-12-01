import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createSavantController, attachSavant, SavantError } from '../sdk/index.js';
import { createFrameClient } from '../sdk/frame-client.js';
import { createLiveVoiceSessionFactory } from '../sdk/voice-session.js';
import { envelope } from '../sdk/protocol.js';
const context = {workspaceId:'workspace-1',pageId:'global-search',revision:'filters-1'};
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve; return {promise:new Promise(r=>{resolve=r;}),resolve:value=>resolve(value)}; };
const plan = {id:'plan-1',revision:1,title:'Find the right people',steps:[{id:'first',text:'Find companies'},{id:'second',text:'Find people'}]};

test('submit preserves message context, streams ordered output and completes once', async () => {
  const events=[],request={text:'Find buyers',files:[{id:'file-1',name:'ICP.pdf',size:20,mimeType:'application/pdf'}],reply:{messageId:'message-0'},plan:true};let captured;
  const c=createSavantController({context,provider:{submit(payload,call){captured={payload,call};call.emit({type:'activity',label:'Searching…'});call.emit({type:'text-delta',messageId:'answer-1',text:'Found '});call.emit({type:'text-delta',messageId:'answer-1',text:'buyers.'});}},onEvent:e=>events.push(e)});
  await c.submit('chat-1',request);
  assert.deepEqual(captured.payload,request);assert.deepEqual(captured.call.context,context);
  assert.deepEqual(events.map(e=>e.sequence),[1,2,3,4,5]);assert.equal(events.at(-1).type,'complete');assert.ok(events.every(e=>e.chatId==='chat-1'));
});
test('provider async iterators are consumed without fabricated timing', async () => {
  const events=[];const c=createSavantController({context,provider:{async *submit(){yield {type:'text-delta',messageId:'m',text:'One'};yield {type:'text-delta',messageId:'m',text:' two'};}},onEvent:e=>events.push(e)});
  await c.submit('c',{text:'Go'});assert.equal(events.filter(e=>e.type==='text-delta').map(e=>e.text).join(''),'One two');
});
test('replaced requests abort and late events cannot contaminate the next answer', async () => {
  const first=deferred(),events=[],calls=[];const c=createSavantController({context,provider:{submit(_,call){calls.push(call);return calls.length===1?first.promise:undefined;}},onEvent:e=>events.push(e)});
  const a=c.submit('c',{text:'First'});await c.submit('c',{text:'Second'});
  assert.equal(calls[0].signal.aborted,true);assert.equal(calls[0].emit({type:'message',message:{id:'old',text:'Stale'}}),false);first.resolve({text:'Old'});assert.equal((await a).cancelled,true);assert.equal(events.some(e=>e.message?.text==='Old'),false);
});
test('context changes and chat activation cancel task owners and pending plans', async () => {
  const work=deferred();let call;const c=createSavantController({context,provider:{submit(_,ctx){call=ctx;ctx.emit({type:'plan',plan});return work.promise;},approvePlan(){}}});
  const pending=c.submit('a',{text:'Plan it'});c.setContext({...context,revision:'filters-2'});assert.equal(call.signal.aborted,true);assert.throws(()=>c.approvePlan('a',plan),e=>e.code==='STALE_PLAN');work.resolve();await pending;
  c.activate('b');assert.equal(c.getActiveChat(),'b');
});
test('plan approval preserves edits and order, and cannot be replayed', async () => {
  let approved;const c=createSavantController({context,provider:{submit(_,call){call.emit({type:'plan',plan});},approvePlan(value){approved=value;}}});
  await c.submit('a',{text:'Plan it',plan:true});const edited={...plan,steps:[{id:'second',text:'Find VP+ people'},{id:'first',text:'Find AI companies'}]};
  await c.approvePlan('a',edited);assert.deepEqual(approved,edited);assert.throws(()=>c.approvePlan('a',edited),e=>e.code==='STALE_PLAN');
});
test('unknown step IDs, duplicate steps and stale revisions are rejected before execution', async () => {
  let executions=0;const c=createSavantController({context,provider:{submit(_,call){call.emit({type:'plan',plan});},approvePlan(){executions++;}}});
  await c.submit('a',{text:'Plan'});
  assert.throws(()=>c.approvePlan('a',{...plan,steps:[{id:'foreign',text:'Do something else'}]}));
  assert.throws(()=>c.approvePlan('a',{...plan,steps:[plan.steps[0],plan.steps[0]]}));
  assert.throws(()=>c.approvePlan('a',{...plan,revision:0}));assert.equal(executions,0);
});
test('a newer user message retires earlier pending plans', async () => {
  let n=0;const c=createSavantController({context,provider:{submit(_,call){if(n++===0)call.emit({type:'plan',plan});},approvePlan(){}}});await c.submit('a',{text:'Plan'});await c.submit('a',{text:'Different request'});assert.throws(()=>c.approvePlan('a',plan),e=>e.code==='STALE_PLAN');
});
test('missing adapters are explicit, capabilities do not pretend action() implements memory', async () => {
  const c=createSavantController({context,provider:{submit(){},action(){}}});assert.equal(c.capabilities.memory,false);assert.equal(c.capabilities.voice,false);await assert.rejects(c.voice('a',{command:'start'}),e=>e.code==='NOT_CONFIGURED');
  const configured=createSavantController({context,provider:{submit(){},action(){},capabilities:{memory:true}}});assert.equal(configured.capabilities.memory,true);
});
test('action returns real data, background actions do not cancel an answer', async () => {
  const wait=deferred();let signal;const c=createSavantController({context,provider:{submit(_,call){signal=call.signal;return wait.promise;},action(){return {items:[{id:'memory-1'}],revision:3};}}});
  const answer=c.submit('a',{text:'Find buyers'});const result=await c.action('a',{name:'memory.list',background:true});assert.deepEqual(result.result,{items:[{id:'memory-1'}],revision:3});assert.equal(signal.aborted,false);wait.resolve();await answer;
});
test('upload passes the real File and validates the returned attachment', async () => {
  const file=new File(['ICP'],'icp.txt',{type:'text/plain'});let uploaded;const c=createSavantController({context,provider:{submit(){},upload(payload){uploaded=payload.file;return{id:'attachment-1',name:file.name,size:file.size,mimeType:file.type};}}});
  const result=await c.upload('a',{file});assert.equal(uploaded,file);assert.equal(result.result.id,'attachment-1');
  const bad=createSavantController({context,provider:{submit(){},upload(){return{url:'https://example.com'};}}});await assert.rejects(bad.upload('a',{file}),e=>e.code==='INVALID_UPLOAD');
});
test('voice session is explicit, final utterances deduplicate and route changes abort capture', async () => {
  const commands=[],events=[];let live;const c=createSavantController({context,provider:{submit(){},voice(payload,call){commands.push(payload.command);live=call;}},onEvent:e=>events.push(e)});
  await c.voice('a',{command:'start'});live.emit({type:'transcript',utteranceId:'u-1',text:'Find buyers',final:true});live.emit({type:'transcript',utteranceId:'u-1',text:'Find buyers',final:true});
  await c.voice('a',{command:'mute'});assert.deepEqual(commands,['start','mute']);assert.equal(events.filter(e=>e.type==='transcript').length,1);
  c.setContext({...context,pageId:'prospects'});assert.equal(live.signal.aborted,true);assert.equal(live.emit({type:'voice-state',state:'listening'}),false);
});
test('dispose aborts upload and voice resources and blocks new requests', async () => {
  const wait=deferred(),signals=[];const c=createSavantController({context,provider:{submit(){},upload(_,call){signals.push(call.signal);return wait.promise;},voice(_,call){signals.push(call.signal);}}});
  const upload=c.upload('a',{file:new File(['x'],'x.txt')});await c.voice('a',{command:'start'});c.dispose();assert.ok(signals.every(s=>s.aborted));wait.resolve();assert.equal((await upload).cancelled,true);await assert.rejects(c.submit('a',{text:'Later'}),e=>e.code==='DISPOSED');
});
test('raw provider errors do not leak into the visible UI', async () => {
  const events=[];let logged;const c=createSavantController({context,provider:{submit(){throw new Error('secret database URL');}},onEvent:e=>events.push(e),onError:e=>{logged=e;}});
  await assert.rejects(c.submit('a',{text:'Go'}),/could not finish/);assert.match(logged.message,/secret/);assert.equal(JSON.stringify(events).includes('secret'),false);
});
function hostHarness(provider={submit(){return{text:'Hi'};}}) {
  const listeners=new Map(),posts=[],loadListeners=new Set(),target={postMessage(data,origin){posts.push({data,origin});}};
  const hostWindow={location:{href:'https://qa.example.test/app',origin:'https://qa.example.test'},crypto:{randomUUID},addEventListener(type,fn){listeners.set(type,fn);},removeEventListener(type){listeners.delete(type);}};
  const frame={contentWindow:target,setAttribute(){},addEventListener(_,fn){loadListeners.add(fn);},removeEventListener(_,fn){loadListeners.delete(fn);}};
  const api=attachSavant(frame,{window:hostWindow,panelUrl:'/savant/live-panel.html',provider,context});
  const nonce=new URL(frame.src).searchParams.get('savantChannel');
  const receive=(data,extra={})=>listeners.get('message')?.({origin:hostWindow.location.origin,source:target,data,...extra});
  return{api,frame,nonce,posts,receive,load(){for(const fn of loadListeners)fn();}};
}
test('transport checks source, origin, version, nonce and duplicate request IDs', async () => {
  let count=0;const h=hostHarness({submit(){count++;}});const ready=envelope(h.nonce,'ready');h.receive(ready,{origin:'https://attacker.test'});assert.equal(h.posts.length,0);h.receive(ready,{source:{}});assert.equal(h.posts.length,0);h.receive({...ready,version:2});assert.equal(h.posts.length,0);h.receive({...ready,nonce:'wrong'});assert.equal(h.posts.length,0);
  h.receive(ready);const request=envelope(h.nonce,'request',{requestId:'r-1',chatId:'c',method:'submit',payload:{text:'Hello'}});await h.receive(request);await h.receive(request);assert.equal(count,1);assert.ok(h.posts.every(p=>p.origin==='https://qa.example.test'));
});
test('transport rejects cross-origin live panel URLs',()=>{const h=hostHarness();assert.throws(()=>attachSavant(h.frame,{window:{location:{href:'https://qa.example.test',origin:'https://qa.example.test'}},panelUrl:'https://other.test/live-panel.html',provider:{submit(){}},context}),/same origin/);});
test('cancellation replies immediately even if a provider ignores its aborted promise', async () => {
  const wait=deferred();const h=hostHarness({submit(){return wait.promise;}});h.receive(envelope(h.nonce,'ready'));const pending=h.receive(envelope(h.nonce,'request',{requestId:'r1',chatId:'c',method:'submit',payload:{text:'Run'}}));
  await h.receive(envelope(h.nonce,'request',{requestId:'r2',chatId:'c',method:'cancel'}));assert.equal(h.posts.find(p=>p.data.type==='response'&&p.data.requestId==='r1')?.data.error.code,'CANCELLED');wait.resolve();await pending;
});
test('ready/load race is repaired with a fresh handshake probe', async () => {
  const h=hostHarness();h.receive(envelope(h.nonce,'ready'));h.load();assert.equal(h.posts.at(-1).data.type,'probe');h.receive(envelope(h.nonce,'ready'));await h.receive(envelope(h.nonce,'request',{requestId:'r',chatId:'c',method:'submit',payload:{text:'Go'}}));assert.ok(h.posts.some(p=>p.data.type==='response'&&p.data.requestId==='r'));
});
test('a terminal stream event does not strand the pending provider response on cancellation', async () => {
  const wait=deferred();const h=hostHarness({submit(_,ctx){ctx.emit({type:'complete'});return wait.promise;}});
  h.receive(envelope(h.nonce,'ready'));
  const pending=h.receive(envelope(h.nonce,'request',{requestId:'terminal',chatId:'c',method:'submit',payload:{text:'Run'}}));
  await h.receive(envelope(h.nonce,'request',{requestId:'stop',chatId:'c',method:'cancel'}));
  assert.equal(h.posts.find(p=>p.data.type==='response'&&p.data.requestId==='terminal')?.data.error.code,'CANCELLED');
  wait.resolve();await pending;
});
test('frame client ignores stale events, resolves action data and rejects cancellation', async () => {
  const posts=[],parent={postMessage(data){posts.push(data);}},listeners=new Map(),nonce=randomUUID();
  const win={location:{href:`https://qa.example.test/live?savantChannel=${nonce}&savantParentOrigin=https%3A%2F%2Fqa.example.test`,origin:'https://qa.example.test'},parent,crypto:{randomUUID},addEventListener(k,fn){listeners.set(k,fn);},removeEventListener(k){listeners.delete(k);}};
  const events=[],client=createFrameClient({window:win,onEvent:e=>events.push(e)});const receive=data=>listeners.get('message')({origin:win.location.origin,source:parent,data});receive(envelope(nonce,'init',{context,theme:'light',capabilities:{}}));
  const result=client.request('action','c',{name:'memory.list'}),request=posts.at(-1);receive(envelope(nonce,'response',{requestId:request.requestId,result:{items:[]}}));assert.deepEqual(await result,{items:[]});
  for(const sequence of [2,1,2,3])receive(envelope(nonce,'event',{event:{type:'activity',taskId:'t',chatId:'c',sequence,label:'Working'}}));assert.deepEqual(events.map(e=>e.sequence),[2,3]);
  const cancelled=client.request('submit','c',{text:'Go'}),id=posts.at(-1).requestId;receive(envelope(nonce,'response',{requestId:id,error:{code:'CANCELLED',message:'Stopped'}}));await assert.rejects(cancelled,e=>e.name==='AbortError');client.dispose();
});
test('live voice controls wait for mute acknowledgement before entering Type and never invent speech', async () => {
  const requests=[],changes=[],transcripts=[],mute=deferred();let owner='c';const factory=createLiveVoiceSessionFactory({getChatId:()=>owner,request(payload){requests.push(payload.command);return payload.command==='mute'?mute.promise:Promise.resolve();}});
  const voice=factory.create({onChange:s=>changes.push(s),onTranscript:(text,detail)=>transcripts.push({text,...detail}),onReply(){throw Error('A canned reply must never be generated');}});
  await voice.start();assert.equal(voice.getState().phase,'listening');const typing=voice.type();assert.equal(voice.getState().typing,false);mute.resolve();await typing;assert.equal(voice.getState().typing,true);await voice.resume();factory.accept({type:'transcript',chatId:'c',utteranceId:'u',text:'Hello',final:true});assert.equal(transcripts.at(-1).text,'Hello');factory.accept({type:'transcript',chatId:'c',utteranceId:'u',text:'Hello',final:true});assert.equal(transcripts.filter(t=>t.final).length,1);owner='other';factory.accept({type:'transcript',chatId:'c',utteranceId:'u2',text:'Late',final:true});assert.equal(transcripts.some(t=>t.text==='Late'),false);await voice.end();assert.deepEqual(requests,['start','mute','unmute','end']);
});
test('voice busy synchronization is idempotent when the UI callback synchronizes again', async () => {
  let session, changes=0;
  const factory=createLiveVoiceSessionFactory({request:async()=>({}),getChatId:()=> 'c'});
  session=factory.create({onChange(){changes++;session.setBusy(false);}});
  await session.start();assert.equal(session.getState().active,true);assert.ok(changes<=3);
  session.setBusy(false);assert.ok(changes<=3);factory.dispose();
});
test('voice turn context stays on the same session and rejects unknown or repeated turns', async () => {
  const calls=[];
  const c=createSavantController({provider:{submit(){},voice(request,call){calls.push({request,call});}},context});
  await c.voice('c',{command:'start'});
  calls[0].call.emit({type:'transcript',utteranceId:'u1',text:'Use this file',final:true});
  const payload={command:'context',utteranceId:'u1',context:{files:[{id:'file1',name:'brief.txt',size:12,mimeType:'text/plain'}],reply:{messageId:'answer1',text:'Earlier answer'},plan:false}};
  await c.voice('c',payload);
  assert.equal(calls[0].call.taskId,calls[1].call.taskId);assert.deepEqual(calls[1].request,payload);
  await assert.rejects(c.voice('c',payload),e=>e.code==='INVALID_VOICE_CONTEXT');
  await assert.rejects(c.voice('c',{...payload,utteranceId:'other'}),e=>e.code==='INVALID_VOICE_CONTEXT');
  calls[0].call.emit({type:'complete'});
  assert.equal(calls[0].call.emit({type:'transcript',utteranceId:'u2',text:'Another turn',final:true}),true);
  await c.voice('c',{command:'context',utteranceId:'u2',context:{files:[]}});
  c.dispose();assert.equal(calls[0].call.signal.aborted,true);
});
