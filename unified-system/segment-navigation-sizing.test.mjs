import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('./segments.css',import.meta.url),'utf8');
test('Segments index uses native compact Prospects breadcrumb and tab metrics',()=>{
  assert.match(css,/\.sx-app:has\(>\.sx-index-main\)>\.sx-top \.crumb button\.ent\{min-height:0\}/);
  assert.match(css,/\.sx-app:has\(>\.sx-index-main\)>\.sx-top\{[^}]*line-height:1\.45/);
  assert.match(css,/\.sx-app:has\(>\.sx-index-main\)>\.sx-top-nav\{[^}]*line-height:1\.45/);
});
test('segment detail navigation has stable geometry independent of compact filters',()=>{
  assert.match(css,/\.sx-toolbar:not\(\.sx-member-tools\)>\.sx-toggle\{height:30px/);
  assert.doesNotMatch(css,/\.sx-toolbar>\.sx-toggle\{height:30px/);
  assert.match(css,/:is\(\.sx-workspace-tabs,\.sx-member-tools>\.sx-toggle\)\{height:36px;min-height:36px/);
  assert.match(css,/:is\(\.sx-workspace-tabs,\.sx-member-tools>\.sx-toggle\)>button\{height:28px;min-height:28px/);
  assert.match(css,/font-size:13px;line-height:20px;font-weight:700;white-space:nowrap/);
  assert.match(css,/\.sx-icon\{width:14px;height:14px;flex:0 0 14px\}/);
});
