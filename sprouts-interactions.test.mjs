import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('./sprouts-interactions.js',import.meta.url),'utf8');
function setup(reduce=false){
  const media={matches:reduce,addEventListener(){}};
  const window={addEventListener(){}};let click;
  const context={window,matchMedia:()=>media,document:{body:{},querySelectorAll:()=>[],addEventListener(type,fn,capture){if(type==='click'&&capture===true)click=fn}},MutationObserver:class{observe(){}},requestAnimationFrame:()=>1,getComputedStyle:()=>({opacity:'1',translate:'none',scale:'none'})};
  vm.runInNewContext(source,context);
  return {...window.SproutsMotion,click};
}
function element(){
  let finish;const finished=new Promise(resolve=>finish=resolve);
  return {dataset:{},classList:{add(){}},attributes:{},removed:false,animations:0,inert:false,
    setAttribute(k,v){this.attributes[k]=v},querySelector(){return null},remove(){this.removed=true},
    animate(){this.animations++;return {finished,cancel:finish}},getAnimations(){return []},finish};
}
test('closing disables interaction immediately, then removes only after the exit',async()=>{
  const motion=setup(),old=element();motion.leave(old);
  assert.equal(old.inert,true);assert.equal(old.attributes['aria-hidden'],'true');assert.equal(old.removed,false);
  old.finish();await new Promise(r=>setImmediate(r));assert.equal(old.removed,true);
});
test('rapid reopen removes the old exiting surface without touching the new one',async()=>{
  const motion=setup(),old=element(),fresh=element();motion.leave(old);motion.clear({children:[old]},true);
  assert.equal(old.removed,true);old.finish();await new Promise(r=>setImmediate(r));assert.equal(fresh.removed,false);
});
test('repeated dismissal is idempotent',()=>{const motion=setup(),el=element();motion.leave(el);motion.leave(el);assert.equal(el.animations,1)});
test('reduced motion removes synchronously without starting animation',()=>{const motion=setup(true),el=element();motion.leave(el);assert.equal(el.removed,true);assert.equal(el.animations,0)});

function performanceCard(scope='.dm-report'){
  let filledHeight,contentHeight=164;const animations=[];
  const summary={parentElement:null,getBoundingClientRect:()=>({height:44})};
  const details={open:false,style:{height:'',overflow:''},classList:{add(){},remove(){}},
    matches:selector=>selector==='details',
    closest:selector=>selector.includes(scope)?details:null,
    getBoundingClientRect:()=>({height:filledHeight??(parseFloat(details.style.height)|| (details.open?contentHeight:44))}),
    animate(frames){
      let resolve;const animation={finished:new Promise(r=>resolve=r),cancelled:false,
        finish(){filledHeight=parseFloat(frames.at(-1).height);resolve();},
        cancel(){this.cancelled=true;filledHeight=undefined;resolve();}};
      animations.push(animation);return animation;
    }
  };summary.parentElement=details;
  return {details,animations,setContentHeight(height){contentHeight=height;},event:{target:{closest:selector=>selector==='summary'?summary:null},defaultPrevented:false,preventDefault(){}}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('Dialer performance expands to full content after every close and reopen',async()=>{
  const motion=setup(),card=performanceCard();
  for(let cycle=0;cycle<4;cycle++){
    motion.click(card.event);card.animations.at(-1).finish();await settle();
    assert.equal(card.details.open,true);assert.equal(card.details.getBoundingClientRect().height,164);
    assert.equal(card.animations.at(-1).cancelled,true);assert.equal(card.details.style.height,'');
    motion.click(card.event);card.animations.at(-1).finish();await settle();
    assert.equal(card.details.open,false);assert.equal(card.details.getBoundingClientRect().height,44);
  }
});
test('rapid Dialer report reversal cannot let an older transition collapse the new state',async()=>{
  const motion=setup(),card=performanceCard();
  motion.click(card.event);const first=card.animations.at(-1);
  motion.click(card.event);assert.equal(first.cancelled,true);
  motion.click(card.event);card.animations.at(-1).finish();await settle();
  assert.equal(card.details.open,true);assert.equal(card.details.getBoundingClientRect().height,164);
});
test('Dialer report remains repeatable with reduced motion and creates no animations',()=>{
  const motion=setup(true),card=performanceCard();
  for(let cycle=0;cycle<4;cycle++){motion.click(card.event);assert.equal(card.details.open,true);motion.click(card.event);assert.equal(card.details.open,false);}
  assert.equal(card.animations.length,0);
});
test('contact campaign accordions release their height for nested journeys and remain correct after rapid reversals',async()=>{
  const motion=setup(),card=performanceCard('.pc-campaigns');
  for(let cycle=0;cycle<3;cycle++){
    motion.click(card.event);card.animations.at(-1).finish();await settle();
    assert.equal(card.details.open,true);assert.equal(card.details.getBoundingClientRect().height,164);
    card.setContentHeight(520);assert.equal(card.details.getBoundingClientRect().height,520);
    motion.click(card.event);card.animations.at(-1).finish();await settle();
    assert.equal(card.details.open,false);card.setContentHeight(164);
  }
  motion.click(card.event);const first=card.animations.at(-1);
  motion.click(card.event);assert.equal(first.cancelled,true);
  motion.click(card.event);card.animations.at(-1).finish();await settle();
  assert.equal(card.details.open,true);assert.equal(card.details.getBoundingClientRect().height,164);
});
