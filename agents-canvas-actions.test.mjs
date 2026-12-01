import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
const plain=value=>JSON.parse(JSON.stringify(value));

function setup(){
  const saved=new Map();
  const context={URL,Intl,structuredClone,window:{},document:{addEventListener(){}},localStorage:{getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)},setTimeout,clearTimeout};
  const hook=`draw=()=>{};window.qa={
    setAgents(value){agents=value;s.view='builder';s.tab='canvas';s.id=value[0].id;root={querySelector:()=>null};canvasHistory(agent());},
    open(id){s.id=id;s.canvasSelected=[];canvasHistory(agent());},
    select(ids){s.canvasSelected=ids;},
    copy(){return copyCanvasSelection(agent());},
    paste(){pasteCanvasSelection(agent());},
    undo(){restoreCanvasHistory('undo');},
    redo(){restoreCanvasHistory('redo');},
    layout:graphLayout,
    get current(){return agent();}
  };window.SproutsAgents={`;
  vm.runInNewContext(source.replace('window.SproutsAgents={',hook),context);
  return {q:context.window.qa,saved};
}

function agent(id){
  return {id,name:id,description:'',status:'Draft',trigger:'Manual start',triggerConfig:{},triggerConfigured:true,
    steps:[
      {id:id+'-one',type:'Filter',name:'Filter',config:{rules:[{field:'account.country',operator:'Equals',value:'US'}]}},
      {id:id+'-two',type:'Wait',name:'Wait',config:{duration:3}}
    ],
    graph:{enabled:true,positions:{trigger:{x:0,y:0},[id+'-one']:{x:0,y:230},[id+'-two']:{x:0,y:460}},edges:[
      {from:'trigger',port:'Next',to:id+'-one'},
      {from:id+'-one',port:'Next',to:id+'-two'}
    ]},guards:[],model:'Workspace default'};
}

test('copy/paste into another agent preserves configuration and internal wiring; undo and redo restore the graph',()=>{
  const {q,saved}=setup(),first=agent('first'),second=agent('second');
  q.setAgents([first,second]);q.select(first.steps.map(step=>step.id));assert.equal(q.copy(),true);
  q.open(second.id);const original=plain(second);q.paste();
  assert.equal(second.steps.length,4);
  const added=second.steps.slice(2),newIds=new Set(added.map(step=>step.id));
  assert.equal(newIds.size,2);assert.ok(added.every(step=>!first.steps.some(source=>source.id===step.id)));
  assert.deepEqual(plain(added.map(step=>step.config)),plain(first.steps.map(step=>step.config)));
  assert.equal(second.graph.edges.filter(edge=>newIds.has(edge.from)&&newIds.has(edge.to)).length,1);
  assert.equal(second.graph.edges.filter(edge=>edge.from==='trigger'&&newIds.has(edge.to)).length,0);
  assert.ok(added.every(step=>second.graph.positions[step.id].x>=0&&second.graph.positions[step.id].y>=0));
  added[0].config.rules[0].value='CA';assert.equal(first.steps[0].config.rules[0].value,'US');
  q.undo();assert.deepEqual(plain(second),original);
  q.redo();assert.equal(second.steps.length,4);assert.equal(second.graph.edges.length,3);
  assert.ok(saved.get('sprouts-agents-v1'));
});

test('tidy layout gives branches stable columns and leaves room for tall cards',()=>{
  const {q}=setup(),a=agent('branch');
  a.steps.push({id:'note',type:'Note',name:'Note',config:{markdown:'Long note'}});
  a.graph.positions.note={x:500,y:230};
  a.graph.edges=[{from:'trigger',port:'Next',to:a.steps[0].id},{from:'trigger',port:'Next',to:'note'},{from:a.steps[0].id,port:'Next',to:a.steps[1].id}];
  const heights={[a.steps[0].id]:300,note:180};
  const layout=plain(q.layout(a,Object.fromEntries(Object.entries(heights).map(([id,h])=>[id,{h}]))));
  assert.equal(layout[a.steps[0].id].y,layout.note.y);
  assert.notEqual(layout[a.steps[0].id].x,layout.note.x);
  assert.ok(layout[a.steps[1].id].y>=layout[a.steps[0].id].y+300+80);
  assert.deepEqual(plain(q.layout(a,Object.fromEntries(Object.entries(heights).map(([id,h])=>[id,{h}])))),layout);
});

test('paste leaves the target unchanged when the available placement grid is occupied',()=>{
  const {q}=setup(),sourceAgent=agent('source'),targetAgent=agent('target');
  for(let index=0;index<40;index++){
    const id='occupied-'+index;
    targetAgent.steps.push({id,type:'Note',name:id,config:{markdown:id}});
    targetAgent.graph.positions[id]={x:420+(index%5)*440,y:160+Math.floor(index/5)*230};
  }
  q.setAgents([sourceAgent,targetAgent]);q.select([sourceAgent.steps[0].id]);q.copy();q.open(targetAgent.id);
  const before=plain(targetAgent);q.paste();
  assert.deepEqual(plain(targetAgent),before);
});
