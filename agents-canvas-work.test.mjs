import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
function setup(){
  const store=new Map(),jobs=new Map();let timerId=0,html='';
  const label={textContent:''},canvas={dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;},querySelector:()=>label};
  const root={isConnected:true,addEventListener(){},querySelector:s=>s==='#agCanvas'&&html.includes('id="agCanvas"')?canvas:null,querySelectorAll:()=>[],get innerHTML(){return html;},set innerHTML(v){html=v;canvas.dataset.work=v.match(/data-work="([^"]*)"/)?.[1];canvas.attrs['aria-busy']=v.match(/id="agCanvas"[^>]*aria-busy="([^"]*)"/)?.[1];}};
  const ctx={URL,Intl,window:{},document:{addEventListener(){},getElementById:()=>root},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},AbortController,setTimeout:fn=>{jobs.set(++timerId,fn);return timerId;},clearTimeout:id=>jobs.delete(id)};
  vm.runInNewContext(source.replace('window.SproutsAgents={','window.qa={get agents(){return agents},get state(){return s},draw,action};window.SproutsAgents={'),ctx);
  const api=ctx.window.SproutsAgents,q=ctx.window.qa;api.render(root);
  const click=(ag,data={})=>q.action({dataset:{ag,...data}});
  return {api,q,click,root,canvas,label,store,jobs,flush(){const ready=[...jobs.values()];jobs.clear();ready.forEach(fn=>fn());}};
}

test('canvas work is ephemeral, scoped to an editable workflow, and completion clears busy state',()=>{
  const {api,q,click,canvas,store,flush}=setup();
  assert.equal(api.beginCanvasWork(),null);
  click('blank');const saved=store.get('sprouts-agents-v1');
  const token=api.beginCanvasWork();assert.ok(token);assert.equal(canvas.dataset.work,'working');assert.equal(canvas.attrs['aria-busy'],'true');
  assert.equal(store.get('sprouts-agents-v1'),saved);
  api.endCanvasWork(token);assert.equal(canvas.dataset.work,'settling');assert.equal(canvas.attrs['aria-busy'],'false');
  flush();assert.equal(canvas.dataset.work,'idle');
  q.agents[0].status='Live';assert.equal(api.beginCanvasWork(),null);
});

test('a stale completion or fade cannot stop the next request',()=>{
  const {api,click,canvas,jobs,flush}=setup();click('blank');
  const first=api.beginCanvasWork();api.endCanvasWork(first);const staleFade=[...jobs.values()][0];
  const second=api.beginCanvasWork('Building your workflow');api.endCanvasWork(first);staleFade();
  assert.equal(canvas.dataset.work,'working');assert.equal(canvas.attrs['aria-busy'],'true');
  api.endCanvasWork(second);flush();assert.equal(canvas.dataset.work,'idle');
});

test('redraw retains work and a clear request directly builds editable nodes',()=>{
  const {api,q,click,canvas,root}=setup();click('blank');
  const token=api.beginCanvasWork();q.draw();assert.match(root.innerHTML,/data-work="working"/);
  api.handlePrompt('Webhook, enrich contacts');assert.equal(q.agents[0].pendingPlan,undefined);assert.ok(q.agents[0].steps.length);
  assert.match(root.innerHTML,/id="agWorld"/);assert.doesNotMatch(root.innerHTML,/Review workflow plan|ag-plan-review/);assert.equal(canvas.dataset.work,'working');api.endCanvasWork(token);
});

test('leaving the canvas cancels the pending work callback and clears animation timers',()=>{
  const {api,q,click,canvas,jobs}=setup();click('blank');let cancelled=0;api.onCancelWork=()=>cancelled++;
  api.beginCanvasWork();q.state.tab='text';q.draw();assert.equal(cancelled,1);assert.equal(jobs.size,0);
  q.state.tab='canvas';q.draw();assert.equal(canvas.dataset.work,'idle');
  api.beginCanvasWork();api.destroy();assert.equal(jobs.size,0);api.render();assert.equal(canvas.dataset.work,'idle');
});

test('direct draft arrival is bounded and uses the same cancellation lifecycle',()=>{
  const {api,q,click,canvas,flush}=setup();click('blank');api.handlePrompt('Webhook, enrich contacts');
  assert.ok(q.agents[0].steps.length);assert.equal(q.agents[0].pendingPlan,undefined);
  assert.equal(canvas.dataset.work,'working');assert.equal(canvas.dataset.workStage,'arranging');
  flush();assert.equal(canvas.dataset.work,'settling');flush();assert.equal(canvas.dataset.work,'idle');
});

const integrationSource=readFileSync(new URL('./savant-host-agents.js',import.meta.url),'utf8');
function integration(){
  const calls=[],jobs=new Map();let id=0;
  const messages={querySelectorAll:()=>[],insertAdjacentHTML(){this.lastElementChild={remove(){}};}};
  const SproutsAgents={beginCanvasWork:label=>{calls.push(['start',label]);return 1;},endCanvasWork:token=>calls.push(['end',token]),cancelCanvasWork:()=>calls.push(['cancel'])};
  const context={SproutsAgents,document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},$msgs:()=>messages,streamJobs:new Map(),orbLive(){},renderSuggest(){},retireSavantActions(){},savantPixelLoader:()=>'',scrollSv(){},esc:String,S:{module:'agents'},setTimeout:fn=>{jobs.set(++id,fn);return id;},clearTimeout:id=>jobs.delete(id)};
  context.window={SproutsAgents};context.resetComposerPlaceholder=()=>{};
  vm.runInNewContext(integrationSource,context);
  return {api:SproutsAgents,calls,jobs,finish(){const work=[...jobs.values()];jobs.clear();work.forEach(fn=>fn());}};
}
test('Savant integration ends canvas work even when planning throws; sample runs do not start it',()=>{
  const {api,calls,finish}=integration();
  api.onPerform(()=>{throw Error('planning failed');},'Updating your agent…');assert.throws(finish,/planning failed/);assert.deepEqual(calls.at(-1),['end',1]);
  calls.length=0;api.onPerform(()=>{},'Checking the sample accounts…');finish();assert.equal(calls.some(call=>call[0]==='start'),false);
});
test('leaving Agents cancels the deferred planner callback as well as the canvas effect',()=>{
  const {api,calls,jobs,finish}=integration();let applied=false;
  api.onPerform(()=>{applied=true;},'Updating your agent…');api.onLeave();finish();
  assert.equal(applied,false);assert.equal(jobs.size,0);assert.deepEqual(calls.at(-1),['cancel']);
});
