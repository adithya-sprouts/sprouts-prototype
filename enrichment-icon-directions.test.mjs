import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const source=readFileSync(new URL('./enrichment-icon-directions.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./enrichment-icon-directions.html',import.meta.url),'utf8');
const css=readFileSync(new URL('./enrichment-icon-directions.css',import.meta.url),'utf8');
const icons=readFileSync(new URL('./enrichment-icons.js',import.meta.url),'utf8');
const keys=['signals','tech','revenue','funding','headcount','department','score','smart'];
test('eight unique glass assets are transparent PNGs',()=>{
  for(const key of keys){const bytes=readFileSync(new URL('./assets/enrichment-directions/glass-v1/'+key+'.png',import.meta.url));assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(bytes[25],6,'RGBA '+key);assert.ok(bytes.readUInt32BE(16)>128);}
});
test('eight corresponding options share the same data source',()=>{
  for(const key of keys)assert.match(source,new RegExp("\\['"+key+"','"));
  assert.match(source,/entries\.map\(e=>/);
  assert.match(source,/section\('glass','A'/);assert.match(source,/section\('colored','B'/);
});
test('colored direction reuses agent component and Central assets',()=>{
  assert.match(html,/href="agents.css\?v=/);assert.match(html,/href="column-studio.css"/);
  assert.match(source,/window.EnrichmentIcons.render/);assert.match(icons,/class="ag-colored-glyph enrichment-icon"/);
  for(const file of ['electrocardiogram-pulse.svg','filters/chip.svg','filters/money.svg','enrichment/money-hand.svg','group-2.svg','enrichment/organization-chart.svg','enrichment/gauge.svg','kanban-view-columns.svg'])assert.ok(existsSync(new URL('./assets/central-icons/'+file,import.meta.url)));
  assert.doesNotMatch(source,/layers\.svg|layers-two|stacked-diamonds/);
});
test('preview adopts actual shared styles without executing app scripts',()=>{
  assert.match(source,/source\.querySelectorAll\('head style'\)/);
  assert.doesNotMatch(source,/eval\(|new Function|createElement\('script'\)/);
  assert.doesNotMatch(css,/\.seg\s*\{|\.seg button|\.btn\s*\{/);
});
test('preview cannot persist a design decision or alter product records',()=>{
  assert.doesNotMatch(source,/localStorage|sessionStorage|ColumnStudio\.|EnrichmentStudio\.|POST|PUT|DELETE/);
  assert.match(html,/B selected · applied to enrichment/);
});
test('detail supports keyboard containment, dismissal and focus return',()=>{
  assert.match(source,/dialog\.showModal\(\)/);assert.match(source,/event.key!=='Tab'/);
  assert.match(source,/event.preventDefault\(\);first.focus\(\)/);
  assert.match(source,/dialog.addEventListener\('close',\(\)=>opener\?\.focus\(\)\)/);
});
test('responsive and reduced-motion layouts are included',()=>{
  assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/@media\(max-width:480px\)/);assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
