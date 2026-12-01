import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const errorLine=file=>readFileSync(new URL(file,import.meta.url),'utf8').split('\n').find(line=>line.startsWith("document.addEventListener('error'"));
test('Company logo fallback does not crash after the first error listener replaces the image',()=>{
 const handlers=[];const context={document:{addEventListener:(_name,fn)=>handlers.push(fn)},icon:()=>'<svg></svg>'};
 vm.runInNewContext(errorLine('intelligence-lab/visual-assets.js'),context);
 vm.runInNewContext(errorLine('intelligence-lab/intelligence.js'),context);
 let fallback='';const img={tagName:'IMG',parentElement:null,closest:selector=>selector==='.logo-tile'?tile:null};
 const tile={classList:{add(){}},set innerHTML(value){fallback=value;img.parentElement=null;}};img.parentElement=tile;
 assert.doesNotThrow(()=>handlers.forEach(handler=>handler({target:img})));
 assert.equal(fallback,'<svg></svg>');assert.equal(tile.title,'Logo unavailable');
});
test('ordinary failed images still receive the existing unavailable state',()=>{
 let listener,added;const context={document:{addEventListener:(_name,fn)=>listener=fn}};
 vm.runInNewContext(errorLine('intelligence-lab/intelligence.js'),context);
 const img={tagName:'IMG',parentElement:{classList:{add:name=>added=name}}};
 listener({target:img});assert.equal(img.hidden,true);assert.equal(added,'image-unavailable');
 assert.doesNotThrow(()=>listener({target:{tagName:'DIV'}}));
});
