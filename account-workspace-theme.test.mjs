import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('./intelligence-lab/account-workspace.css',import.meta.url),'utf8');
const adapter=readFileSync(new URL('./intelligence-lab/account-content.js',import.meta.url),'utf8');

test('shared theme remains opt-in to the account workspace and preserves reduced motion',()=>{
  assert.match(adapter,/classList\.add\('account-workspace'\)/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\.account-workspace :is\(button,a,input,summary\):focus-visible/);
});
test('approved compact panel anatomy maps whole headers, not title fragments',()=>{
  assert.match(css,/\.pai-eco-hierarchy-head\)\{padding:18px 20px!important/);
  assert.match(css,/\.pai-v3-timeline>header h2/);
  assert.match(css,/\.pai-crm-rich-panel>header h2/);
  assert.match(css,/\.pai-comp-v7-card strong\{[^}]*font-size:12px!important/);
});
test('duplicate embedded Company headings remain suppressed through native rerenders',()=>{
  assert.match(css,/data-workspace=news\] \.pai-news-heading h1/);
  assert.match(css,/data-workspace=ecosystem\] \.pai-v3-title h1/);
});
