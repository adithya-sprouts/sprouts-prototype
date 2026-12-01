import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
const start=source.indexOf('  function bindCanvasHover('),end=source.indexOf('  function bindGraph(',start);
function setup(){
  const events={},frames=new Map(),classes=new Set(),props=new Map();let id=0;
  const layer={isConnected:true,style:{setProperty:(k,v)=>props.set(k,v)},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
  const canvas={isConnected:true,querySelector:()=>layer,getBoundingClientRect:()=>({left:502,top:104,width:778,height:616}),contains:node=>node===target};
  const target={closest:s=>s==='#agCanvas'?canvas:null};
  const listen=scope=>(type,fn)=>(events[scope+type]??=[]).push(fn);
  const root={addEventListener:listen('root:')},document={hidden:false,addEventListener:listen('document:')};
  const controller=new AbortController();
  const bind=vm.runInNewContext(source.slice(start,end)+'\nbindCanvasHover',{root,document,window:{addEventListener:listen('window:')},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id)});
  bind({signal:controller.signal});
  return {canvas,layer,classes,props,frames,controller,document,target,emit(type,extra={}){for(const fn of events[type]||[])fn({target,pointerType:'mouse',clientX:900,clientY:500,...extra});},flush(){const jobs=[...frames.values()];frames.clear();jobs.forEach(fn=>fn());}};
}
test('hover uses canvas-relative coordinates and coalesces input into one frame',()=>{
  const t=setup();assert.equal(t.frames.size,0);
  t.emit('root:pointermove');t.emit('root:pointermove',{clientX:1000,clientY:550});assert.equal(t.frames.size,1);t.flush();
  assert.equal(t.props.get('--ag-hover-x'),'498px');assert.equal(t.props.get('--ag-hover-y'),'446px');assert.ok(t.classes.has('is-active'));assert.equal(t.frames.size,0,'no idle animation loop');
});
test('moving between canvas children keeps illumination; leaving cancels pending work',()=>{
  const t=setup();t.emit('root:pointermove');t.flush();t.emit('root:pointerout',{relatedTarget:t.target});assert.ok(t.classes.has('is-active'));
  t.emit('root:pointermove');t.emit('root:pointerout',{relatedTarget:null});t.flush();assert.equal(t.classes.size,0);assert.equal(t.frames.size,0);
});
test('touch input and canvas controls do not leave a hover effect behind',()=>{
  const t=setup();t.emit('root:pointermove',{pointerType:'touch'});assert.equal(t.frames.size,0);
  t.emit('root:pointermove');t.flush();t.emit('root:pointermove',{target:{closest:s=>s==='#agCanvas'?t.canvas:{}}});assert.equal(t.classes.size,0);
});
test('blur, hidden pages, and module disposal clear active or scheduled work',()=>{
  const t=setup();t.emit('root:pointermove');t.flush();t.emit('window:blur');assert.equal(t.classes.size,0);
  t.emit('root:pointermove');t.document.hidden=true;t.emit('document:visibilitychange');assert.equal(t.frames.size,0);
  t.emit('root:pointermove');t.controller.abort();t.flush();assert.equal(t.classes.size,0);assert.equal(t.frames.size,0);
});
test('a rerendered canvas cannot receive a stale animation frame',()=>{
  const t=setup();t.emit('root:pointermove');t.canvas.isConnected=false;t.flush();assert.equal(t.classes.size,0);assert.equal(t.props.size,0);
});
