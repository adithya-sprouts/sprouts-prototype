import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
function setup(){
  const events={},frames=new Map();let frameId=0;
  const classList=()=>{const values=new Set();return {add:v=>values.add(v),remove:v=>values.delete(v),contains:v=>values.has(v),toggle(){}}};
  const a={id:'drag-test',trigger:'Manual start',steps:[{id:'one',type:'Account criteria'},{id:'two',type:'Account criteria'}],graph:{enabled:true,positions:{trigger:{x:0,y:0},one:{x:0,y:230},two:{x:0,y:460}},edges:[{from:'trigger',port:'Next',to:'one'},{from:'one',port:'Next',to:'two'}]}};
  const nodes=Object.keys(a.graph.positions).map(id=>({dataset:{node:id},style:{},offsetWidth:360,offsetHeight:140,classList:classList(),setPointerCapture(){},closest(q){return q==='.ag-graph-node,.ag-ai-subnode'?this:null;}}));
  const root={classList:classList(),addEventListener:(type,fn)=>(events['root:'+type]??=[]).push(fn),querySelector(q){if(q==='.is-dragging')return nodes.find(n=>n.classList.contains('is-dragging'));return nodes.find(n=>q===`[data-node="${n.dataset.node}"]`)||null;},querySelectorAll:q=>q==='.ag-graph-node,.ag-ai-subnode'?nodes:[]};
  const sandbox={window:{addEventListener:(type,fn)=>(events[type]??=[]).push(fn)},document:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},URL,AbortController,setTimeout,clearTimeout,requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id)};
  vm.runInNewContext(source.replace('window.SproutsAgents={','window.qa={graphMovePosition,aiSubnodes,bindGraph,setup(a,r){agents=[a];s.id=a.id;s.zoom=1;s.x=70;s.y=90;root=r;},get view(){return {x:s.x,y:s.y}},get current(){return agent()}};window.SproutsAgents={'),sandbox);
  const q=sandbox.window.qa;q.setup(a,root);q.bindGraph({});
  const emit=(name,extra={})=>{const e={button:0,pointerId:1,clientX:1000,clientY:1000,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){},target:nodes[1],...extra};for(const fn of events[name]||[])fn(e);};
  return {q,a,nodes,root,emit,frames,flush(){const work=[...frames.values()];frames.clear();work.forEach(fn=>fn());}};
}
test('dropping on another card finds nearby space without mutating any graph data',()=>{
  const {q,a}=setup(),before=JSON.stringify(a);
  const p=q.graphMovePosition(a,'two',{x:0,y:230});
  assert.ok(p.x>=400||p.y>=434,'card clears occupied neighbours and their controls');
  assert.equal(JSON.stringify(a),before);
});
test('free drops snap gently to ten pixels; canvas boundaries never shift other cards',()=>{
  const {q,a}=setup();
  assert.deepEqual(plain(q.graphMovePosition(a,'two',{x:503,y:257})),{x:500,y:260});
  assert.deepEqual(plain(q.graphMovePosition(a,'trigger',{x:-200,y:-200})),{x:0,y:0});
});
test('placement respects measured tall notes and leaves room for hover controls',()=>{
  const {q,a}=setup();a.steps[0].type='Note';a.graph.positions.two={x:500,y:700};
  const p=q.graphMovePosition(a,'two',{x:0,y:420},{sizes:{one:{w:360,h:360}}});
  assert.ok(p.x>=400||p.y>=654,'measured note height is respected');
});
test('automatic AI attachments travel with their parent and avoid other cards',()=>{
  const {q,a}=setup();a.steps[0]={id:'one',type:'AI step',config:{model:'Workspace default',fallback:'None',memory:'None'}};
  a.graph.positions.two={x:500,y:600};
  const p=q.graphMovePosition(a,'one',{x:0,y:600});
  const child={x:p.x+470,y:p.y,w:250,h:96},other=a.graph.positions.two;
  assert.ok(child.x+child.w+40<=other.x||child.x>=other.x+400||child.y+child.h+64<=other.y||child.y>=other.y+204);
});
test('many repeated drops leave stable, separated cards and identical connections',()=>{
  const {q,a}=setup(),edges=JSON.stringify(a.graph.edges);
  for(let i=0;i<60;i++){
    const id=i%2?'one':'two',other=id==='one'?'two':'one',fixed={...a.graph.positions[other]};
    a.graph.positions[id]=q.graphMovePosition(a,id,{x:i%3*17,y:i%4*120});
    const p=a.graph.positions[id];
    assert.ok(p.x+400<=fixed.x||p.x>=fixed.x+400||p.y+204<=fixed.y||p.y>=fixed.y+204);
    assert.deepEqual(plain(a.graph.positions[other]),fixed);
  }
  assert.equal(JSON.stringify(a.graph.edges),edges);
});
test('pointer drag paints once per frame, keeps neighbours and viewport fixed, and settles on release',()=>{
  const {q,a,emit,frames,flush,root}=setup(),edges=JSON.stringify(a.graph.edges),fixed=plain(a.graph.positions.two);
  emit('root:pointerdown');emit('pointermove',{clientX:1010,clientY:970});emit('pointermove',{clientX:1020,clientY:800});
  assert.equal(frames.size,1);assert.deepEqual(plain(a.graph.positions.one),{x:0,y:230});flush();
  assert.deepEqual(plain(a.graph.positions.one),{x:20,y:30});assert.deepEqual(plain(a.graph.positions.two),fixed);
  emit('pointerup',{clientX:1020,clientY:800});
  assert.ok(a.graph.positions.one.x>=400||a.graph.positions.one.y>=204);
  assert.deepEqual(plain(q.view),{x:70,y:90});assert.equal(JSON.stringify(a.graph.edges),edges);
  assert.equal(root.classList.contains('ag-card-dragging'),false);
});
test('cancelled drag restores the exact graph and cancels pending paint',()=>{
  const {q,a,emit,flush,frames}=setup(),before=plain(a.graph);
  emit('root:pointerdown');emit('pointermove',{clientX:1450});flush();emit('pointermove',{clientX:1600});
  emit('pointercancel');assert.equal(frames.size,0);assert.deepEqual(plain(q.current.graph),before);
});
test('keyboard movement preserves the existing UI and stops at occupied space',()=>{
  const {a,emit,root}=setup();root.innerHTML='preserve expanded library';
  const handle={dataset:{graphDrag:'one'},closest:q=>q==='[data-graph-drag],[data-sub-drag]'?handle:null};
  emit('root:keydown',{key:'ArrowDown',target:handle});
  assert.deepEqual(plain(a.graph.positions.one),{x:0,y:250});
  emit('root:keydown',{key:'ArrowDown',target:handle});
  assert.deepEqual(plain(a.graph.positions.one),{x:0,y:250},'does not overlap the next step');
  assert.equal(root.innerHTML,'preserve expanded library');
});
test('Escape rolls back an in-progress drag before it is persisted',()=>{
  const {q,a,emit,flush}=setup(),before=plain(a.graph);
  emit('root:pointerdown');emit('pointermove',{clientX:1500});flush();emit('root:keydown',{key:'Escape'});
  assert.deepEqual(plain(q.current.graph),before);
});
