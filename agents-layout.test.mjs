import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
const start=source.indexOf('  function positionEditorDropdown(');
const end=source.indexOf('  function renderContact()',start);
const {positionEditorDropdown,revealEditorPanel}=vm.runInNewContext(source.slice(start,end)+'\n({positionEditorDropdown,revealEditorPanel})');

function dropdown(anchor,pane={top:100,bottom:600},grid=pane){
  const menu={style:{},dataset:{},scrollHeight:248,parentElement:{getBoundingClientRect:()=>anchor},closest:selector=>({getBoundingClientRect:()=>selector==='.ag-contact-pane'?pane:grid})};
  return {menu,editor:{querySelectorAll:()=>[menu]}};
}

test('a dropdown near the footer opens above and stays inside the form',()=>{
  const {menu,editor}=dropdown({top:510,bottom:546});
  positionEditorDropdown(editor);
  assert.equal(menu.dataset.placement,'above');
  assert.equal(menu.style.top,'auto');
  assert.ok(510-4-Number.parseFloat(menu.style.maxHeight)>=100);
});

test('a menu near the top stays below and respects the visible grid boundary',()=>{
  const {menu,editor}=dropdown({top:110,bottom:146},{top:100,bottom:1000},{top:100,bottom:300});
  positionEditorDropdown(editor);
  assert.equal(menu.dataset.placement,'below');
  assert.equal(menu.style.bottom,'auto');
  assert.ok(146+4+Number.parseFloat(menu.style.maxHeight)<=300);
});

test('opening an inline picker reveals it without moving an already visible picker',()=>{
  const pane={scrollTop:200,getBoundingClientRect:()=>({top:100,bottom:600,height:500})};
  const panel={closest:()=>pane,getBoundingClientRect:()=>({top:520,bottom:800,height:280})};
  revealEditorPanel(panel);
  assert.equal(pane.scrollTop,408);
  panel.getBoundingClientRect=()=>({top:200,bottom:480,height:280});
  revealEditorPanel(panel);
  assert.equal(pane.scrollTop,408);
});
