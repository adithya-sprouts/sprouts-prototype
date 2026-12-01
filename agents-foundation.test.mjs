import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
const plain=value=>JSON.parse(JSON.stringify(value));
function setup(saved){
  const store=new Map(saved?[['sprouts-agents-v1',JSON.stringify(saved)]]:[]);
  const nameInput={value:'',focus(){},setAttribute(){}};
  const root={innerHTML:'',isConnected:true,addEventListener(){},querySelector:selector=>selector==='#agAgentName'?nameInput:null,querySelectorAll:()=>[]};
  const ctx={URL,Intl,window:{},document:{addEventListener(){},getElementById:()=>root},localStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)},AbortController,setTimeout,clearTimeout};
  vm.runInNewContext(source.replace('window.SproutsAgents={','window.qa={get agents(){return agents},get state(){return s},setup(){root=arguments[0]},create,action,graphDefinition,graphProblem,connectGraph,sampleRun,editorInput};window.SproutsAgents={'),ctx);
  ctx.window.qa.setup(root);
  return {q:ctx.window.qa,root,nameInput,store};
}

test('a new draft opens its name control and a saved name survives reopening',()=>{
  const {q,root,nameInput,store}=setup();
  q.create('',true);const a=q.agents[0];
  assert.equal(a.name,'Untitled agent');
  assert.match(root.innerHTML,/id="agAgentName"/);
  nameInput.value='Lead routing';q.action({dataset:{ag:'save-agent-name'}});
  q.action({dataset:{ag:'choose-trigger',value:'Webhook'}});
  assert.equal(a.trigger,'Webhook');
  assert.equal(a.name,'Lead routing');
  assert.equal(JSON.parse(store.get('sprouts-agents-v1'))[0].name,'Lead routing');
  assert.equal(setup(JSON.parse(store.get('sprouts-agents-v1'))).q.agents[0].name,'Lead routing');
});

test('one output fans out to two branches and joins their local sample records',()=>{
  const {q,store}=setup(),a=q.agents[0];
  a.trigger='Manual start';a.triggerConfig={};a.triggerConfigured=true;
  a.steps=['a','b','c','join'].map((id,index)=>({id,name:index===3?'Merge':'Enrich contact',type:index===3?'Merge':'Enrich contact',config:{}}));
  a.graph={enabled:true,positions:{trigger:{x:0,y:0},a:{x:0,y:230},b:{x:0,y:460},c:{x:420,y:460},join:{x:210,y:690}},edges:[{from:'trigger',port:'Next',to:'a'},{from:'a',port:'Next',to:'b'},{from:'b',port:'Next',to:'join'}]};
  assert.equal(q.connectGraph(a,'a','Next','c'),'');
  assert.equal(q.connectGraph(a,'c','Next','join'),'');
  assert.equal(q.graphProblem(a),'');
  assert.equal(q.connectGraph(a,'a','Next','c'),'This connection already exists.');
  assert.equal(a.graph.edges.length,5);
  assert.equal(q.connectGraph(a,'join','Next','a'),'Circular connections are unsupported. Use For each for iteration.');
  assert.equal(a.graph.edges.length,5);
  q.state.selected='c';assert.deepEqual(plain(q.editorInput(a).map(group=>group.source.label)),['Enrich Contact','Manual start']);
  q.state.selected='join';assert.equal(q.editorInput(a).length,4);
  const run=q.sampleRun(a);
  assert.equal(run.status,'Completed');
  assert.equal(run.trace.find(row=>row[4]==='b')[3],5);
  assert.equal(run.trace.find(row=>row[4]==='c')[3],5);
  assert.equal(run.trace.find(row=>row[4]==='join')[3],10);
  assert.equal(run.definition.graph.edges.length,5);
  const reopened=setup(JSON.parse(store.get('sprouts-agents-v1')));
  assert.equal(reopened.q.agents[0].graph.edges.length,5);
  assert.equal(reopened.q.sampleRun(reopened.q.agents[0]).status,'Completed');
});

test('replacing a trigger retains step connections and mappings',()=>{
  const {q,root,store}=setup(),a=q.agents[0];
  a.trigger='Manual start';a.triggerConfig={};a.triggerConfigured=true;
  a.steps=[{id:'first',name:'Enrich contact',type:'Enrich contact',config:{}},{id:'second',name:'Save account',type:'Save account',config:{domain:'{{ account.domain }}'}}];
  a.graph={enabled:true,positions:{trigger:{x:0,y:0},first:{x:0,y:230},second:{x:0,y:460}},edges:[{from:'trigger',port:'Next',to:'first'},{from:'first',port:'Next',to:'second'}]};
  q.state.id=a.id;q.state.view='builder';
  q.action({dataset:{ag:'delete-trigger'}});
  assert.match(root.innerHTML,/Your steps and their connections stay saved/);
  q.action({dataset:{ag:'confirm-delete'}});
  assert.equal(a.triggerPending,true);
  assert.deepEqual(plain(a.graph.edges),[{from:'first',port:'Next',to:'second'}]);
  assert.equal(a.steps[1].config.domain,'{{ account.domain }}');
  q.action({dataset:{ag:'choose-trigger',value:'Webhook'}});
  assert.equal(a.trigger,'Webhook');
  assert.equal(q.graphProblem(a),'');
  assert.deepEqual(plain(a.graph.edges),[{from:'first',port:'Next',to:'second'},{from:'trigger',port:'Next',to:'first'}]);
  assert.deepEqual(JSON.parse(store.get('sprouts-agents-v1'))[0].graph.edges,plain(a.graph.edges));
  const reopened=setup(JSON.parse(store.get('sprouts-agents-v1'))).q.agents[0];
  assert.equal(reopened.steps[1].config.domain,'{{ account.domain }}');
  assert.deepEqual(plain(reopened.graph.edges),plain(a.graph.edges));
});

test('adding a step from a connected output creates another path without moving the existing one',()=>{
  const {q}=setup(),a=q.agents[0];
  a.trigger='Manual start';a.triggerConfig={};a.triggerConfigured=true;
  a.steps=[{id:'first',name:'Enrich contact',type:'Enrich contact',config:{}},{id:'second',name:'Enrich contact',type:'Enrich contact',config:{}}];
  a.graph={enabled:true,positions:{trigger:{x:0,y:0},first:{x:0,y:230},second:{x:0,y:460}},edges:[{from:'trigger',port:'Next',to:'first'},{from:'first',port:'Next',to:'second'}]};
  q.state.id=a.id;q.state.view='builder';q.state.graphInsert={from:'first',port:'Next'};q.state.insert=2;
  q.action({dataset:{ag:'add-step',name:'Enrich contact'}});
  const added=a.steps.find(st=>!['first','second'].includes(st.id));
  assert.ok(added);
  assert.ok(a.graph.edges.some(edge=>edge.from==='first'&&edge.to==='second'));
  assert.ok(a.graph.edges.some(edge=>edge.from==='first'&&edge.to===added.id));
  assert.equal(q.graphProblem(a),'');
  assert.equal(q.sampleRun(a).status,'Completed');
});
