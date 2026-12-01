import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('./table-column-dnd.js',import.meta.url),'utf8');
const css=readFileSync(new URL('./segments.css',import.meta.url),'utf8');
test('edge scrolling moves both ways and refreshes the drop target while held',()=>{
 const fn=source.slice(source.indexOf('      const autoScroll='),source.indexOf('      const move=pointer=>'));
 const ctx={scroller:{scrollLeft:100,scrollWidth:1400,clientWidth:600,getBoundingClientRect:()=>({left:0,right:600,top:0,bottom:500})},lastPointer:{clientX:598,clientY:25},source:{isConnected:true},scrollFrame:0,updates:0,updateTarget:()=>ctx.updates++,requestAnimationFrame:()=>1};
 vm.createContext(ctx);vm.runInContext(fn+'\nautoScroll();',ctx);assert.ok(ctx.scroller.scrollLeft>100);assert.equal(ctx.updates,1);
 ctx.lastPointer.clientX=2;vm.runInContext('autoScroll()',ctx);assert.equal(ctx.scroller.scrollLeft,100);
 ctx.scroller.scrollLeft=800;ctx.lastPointer.clientX=598;vm.runInContext('autoScroll()',ctx);assert.equal(ctx.scroller.scrollLeft,800);
 assert.match(source,/cancelAnimationFrame\(scrollFrame\)/);
});

test('shared column drag enhances standard tables but leaves the native member table single-owned',()=>{
  assert.match(source,/querySelectorAll\('table'\)/);
  assert.match(source,/\.sx-member-table,\[data-column-dnd="off"\]/);
  assert.match(source,/MutationObserver\(schedule\)/);
});

test('selection, sticky identity and action columns remain pinned',()=>{
  assert.match(source,/\.col-check,\.col-company,\.sx-select-cell/);
  assert.match(source,/\^\(actions\?\|select\|details\?\)\$/);
});

test('drag preview, destination highlight, keyboard movement and persistence share one pattern',()=>{
  assert.match(source,/sx-column-drag-preview/);
  assert.match(source,/sx-column-drop-target/);
  assert.match(source,/Alt \+ arrow keys/);
  assert.match(source,/localStorage\.setItem/);
  assert.match(css,/th\.sx-column-drop-target/);
  assert.doesNotMatch(css,/sx-column-drop-hint/);
});

test('reused tables reinitialize when their rendered schema changes',()=>{
  assert.match(source,/schemaIntact/);
  assert.match(source,/initialized\.delete\(table\);enhanceTable\(table\)/);
});
