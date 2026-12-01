import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('./intelligence-lab/'+name,import.meta.url),'utf8');
const css=read('global-search-components.css');
test('outer and embedded research use the same component stylesheet',()=>{
  const adapter=read('account-content.js');
  assert.equal((adapter.match(/global-search-components\.css/g)||[]).length,1);
  const entry=read('index.html');
  assert.match(entry, /<link id="global-search-components-style" rel="stylesheet" href="global-search-components\.css/);
  assert.ok(entry.indexOf('global-search-components-style')<entry.indexOf('<body>'));
  assert.equal((adapter.match(/classList\.add\('gs-ui'\)/g)||[]).length,2);
});
test('all tab families share the measured Global Search geometry',()=>{
  assert.match(css,/--gs-control-font:700 11\.5px\/1\.45/);
  assert.match(css,/padding:4px 11px!important/);
  for(const family of ['ai02-primary','ai02-research','pai-ai-stacked-subnav','pai-subnav','pai-v4-priority-control'])assert.ok(css.includes('.'+family));
  assert.doesNotMatch(read('people-native.js'),/\.pai-ai-stacked-subnav button/);
  const navigationRules=[...read('ai-02-navigation.css').matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([,selector])=>/ai02-primary|ai02-research|#navigation/.test(selector));
  assert.ok(navigationRules.length>0);
  for(const [,selector,declarations] of navigationRules)assert.doesNotMatch(declarations,/font:|font-size:|padding:6px 12px/,selector);
});
test('table and semantic tokens reproduce the live reference without changing data',()=>{
  assert.match(css,/--gs-cell-font:600 12\.75px\/1\.45/);
  assert.match(css,/800 10\.75px\/1\.45/);
  assert.match(css,/--accent:#2E63E7/);
  assert.match(css,/--pos:#17966A/);
  assert.match(css,/--warn:#B97E14/);
  assert.match(css,/--neg:#D5455F/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
