import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const css=read('./account-drawer-headers.css');
const scoped=css.slice(css.indexOf('/* What\'s new record sheets'));
test('brief and change drawers have one typography owner with explicit header separation',()=>{
  assert.match(scoped,/\.pai-whats-record-head\{display:grid;gap:16px/);
  assert.match(scoped,/font:600 20px\/28px "Manrope"/);
  assert.match(scoped,/\.pai-whats-record-label\{font-size:14px;line-height:20px;font-weight:600/);
  assert.match(scoped,/font-size:13px;line-height:20px;font-weight:500/);
  assert.match(scoped,/grid-template-columns:36px minmax\(0,1fr\) 32px/);
  assert.match(scoped,/overflow-wrap:anywhere/);
  assert.doesNotMatch(scoped,/!important/);
});
test('dashboard variants cannot reintroduce competing record typography',()=>{
  const dashboard=read('./intelligence-lab/briefing-dashboard.css');
  assert.doesNotMatch(dashboard,/#overlays \.sd-brief-sheet/);
  const workspace=read('./intelligence-lab/account-workspace.css');
  assert.doesNotMatch(workspace,/:is\(\.pai-drawer-head,\.pai-whats-record-head\)/);
  assert.doesNotMatch(css,/html body \.pai-whats-record-drawer \.pai-whats-record-head h2/);
});
test('drawer changes stay scoped and retain small-screen fact separation',()=>{
  assert.match(scoped,/:not\(\.pai-company-record-drawer\)/);
  assert.match(scoped,/@media\(max-width:520px\)/);
  assert.match(scoped,/nth-child\(even\)\{border-left:0\}/);
  assert.match(scoped,/>div\+div\{border-top:1px solid var\(--border\)\}/);
});
