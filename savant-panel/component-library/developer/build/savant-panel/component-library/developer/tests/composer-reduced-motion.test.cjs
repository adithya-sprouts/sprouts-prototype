const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.resolve(__dirname,'../../../savant-composer-motion.js'),'utf8');
function setup(reduced=false){
 const animations=[],listeners={};let height=44;
 const preference={matches:reduced,addEventListener(type,fn){listeners[type]=fn;}};
 const animate=()=>{const a={cancelled:false,cancel(){this.cancelled=true;this.oncancel?.();}};animations.push(a);return a;};
 const composer={getClientRects:()=>[1],getBoundingClientRect:()=>({width:384,height,left:0,top:0}),offsetWidth:384,children:[],querySelectorAll:()=>[],closest:()=>null,animate};
 const context={window:{addEventListener(){}},document:{addEventListener(){}},matchMedia:()=>preference,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 vm.runInNewContext(source,context);
 return {controller:context.window.SavantComposerMotion.create(composer),animations,setHeight(n){height=n;},reduce(){preference.matches=true;listeners.change({matches:true});},node:{dataset:{},animate,querySelector:()=>null}};
}
test('reduced motion applies composer layout changes without WAAPI transitions',()=>{
 const s=setup(true);s.controller.change(()=>s.setHeight(104));s.controller.enter(s.node);let removed=false;s.controller.exit(s.node,()=>removed=true);
 assert.equal(s.animations.length,0);assert.equal(removed,true);
});
test('ordinary motion keeps its approved transitions',()=>{
 const s=setup();s.controller.change(()=>s.setHeight(104));s.controller.enter(s.node);assert.equal(s.animations.length,3);assert.equal(s.animations.some(a=>a.cancelled),false);
});
test('turning reduced motion on cancels in-flight composer animation',()=>{
 const s=setup();s.controller.change(()=>s.setHeight(104));s.reduce();assert.equal(s.animations.every(a=>a.cancelled),true);s.controller.change(()=>s.setHeight(44));assert.equal(s.animations.length,1);
});
