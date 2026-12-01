import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const start=source.indexOf("document.addEventListener('error',event=>{");
const handlerSource=source.slice(start,source.indexOf('},true);',start)+8);
function harness(className='pai-avatar',name='Anita Rao',inline=false){
 let handler;const parent={style:{},children:[]};
 const copy={className:'pai-contact-copy',textContent:'Anita Rao VP RevOps ICP94%'};
 const actions={className:'pai-contact-actions'};
 class Image{
  constructor(){this.className=className;this.alt=name;this.src='original-photo.png';this.classList={add:value=>this.className+=' '+value};}
  matches(selector){return selector.split(',').some(part=>part==='.'+className);}
  hasAttribute(key){return key==='onerror'&&inline;}
  replaceWith(node){parent.children[parent.children.indexOf(this)]=node;}
 }
 const image=new Image();parent.children=[image,copy,actions];
 const context={HTMLImageElement:Image,document:{addEventListener:(_type,fn)=>handler=fn,createElement:()=>({attributes:{},setAttribute(key,value){this.attributes[key]=value;}})}};
 vm.runInNewContext(handlerSource,context);
 return {parent,copy,actions,image,fail:()=>handler({target:image}),ignore:()=>handler({target:{tagName:'DIV'}})};
}
test('failed Account Intelligence portrait keeps the exact avatar slot and existing text/action nodes',()=>{
 for(const cls of ['pai-avatar','pai-context-avatar','pai-contact-sheet-avatar']){
  const h=harness(cls);h.fail();const avatar=h.parent.children[0];
  assert.equal(h.parent.children.length,3);assert.equal(h.parent.children[1],h.copy);assert.equal(h.parent.children[2],h.actions);
  assert.equal(h.copy.textContent,'Anita Rao VP RevOps ICP94%');assert.deepEqual(h.parent.style,{});
  assert.equal(avatar.textContent,'AR');assert.ok(avatar.className.includes(cls));assert.ok(avatar.className.includes('pai-person-initials'));
  assert.equal(avatar.attributes['aria-label'],'Anita Rao · photo unavailable');assert.equal(h.image.src,'original-photo.png');
 }
});
test('fallback derives initials only from the existing identity and does not alter normal images',()=>{
 const h=harness('pai-avatar','  Aminata   Ndiaye ');assert.equal(h.parent.children[0],h.image);h.fail();assert.equal(h.parent.children[0].textContent,'AN');
 const missing=harness('pai-avatar','');missing.fail();assert.equal(missing.parent.children[0].textContent,'?');
});
test('unrelated imagery and existing per-image fallbacks retain the original safety net',()=>{
 for(const h of [harness('unrelated-photo'),harness('pai-avatar','Anita Rao',true)]){
  h.fail();assert.equal(h.parent.children[0],h.image);assert.ok(h.image.className.includes('asset-load-failed'));assert.equal(h.image.alt,'');
  assert.doesNotThrow(h.ignore);
 }
 assert.match(source,/\.pai-person-initials\{display:inline-grid;place-items:center;flex:none/);
});
