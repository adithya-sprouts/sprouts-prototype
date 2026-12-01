import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const source=read('./enrichment-icons.js'),ctx={window:{}};
vm.runInNewContext(source,ctx);
const {definitions,render}=ctx.window.EnrichmentIcons;
const expected={signals:'electrocardiogram-pulse.svg',tech:'filters/chip.svg',revenue:'filters/money.svg',funding:'enrichment/money-hand.svg',headcount:'group-2.svg',department:'enrichment/organization-chart.svg',score:'enrichment/gauge.svg',question:'kanban-view-columns.svg'};
test('each enrichment has a distinct semantically chosen Central vector',()=>{
 assert.deepEqual(Object.keys(definitions),Object.keys(expected));
 for(const [key,file] of Object.entries(expected)){
  assert.equal(definitions[key].source,'assets/central-icons/'+file);
  const original=read('./'+definitions[key].source);
  const body=svg=>svg.replace(/<svg[^>]*>/,'').replace('</svg>','').replace(/stroke="#171717"/g,'stroke="currentColor"').trim();
  assert.equal(body(definitions[key].svg),body(original),'preserve exact geometry for '+key);
 }
});
test('approved agent tiles retain native vector, color and accessibility anatomy',()=>{
 for(const key of Object.keys(expected)){
  const markup=render(key);
  assert.match(markup,/class="ag-colored-glyph enrichment-icon"/);
  assert.match(markup,/data-tone="/);
  assert.match(markup,/aria-hidden="true"/);
  assert.match(markup,/focusable="false"/);
  assert.match(markup,/viewBox="0 0 24 24"/);
  assert.doesNotMatch(markup,/<img|layers|stacked|tabindex/i);
 }
 assert.equal(render('calculated'),'');
});
test('preview and live catalogue share the icon renderer without routing changes',()=>{
 const column=read('./column-studio.js'),html=read('./discover-prototype-v2.html');
 assert.match(column,/window.EnrichmentIcons\?\.render\(key\)\|\|ic\(fallback,'ic sm'\)/);
 assert.match(read('./enrichment-icon-directions.js'),/window.EnrichmentIcons.render/);
 assert.ok(html.indexOf('./enrichment-icons.js?')<html.indexOf('./column-studio.js?'));
 assert.doesNotMatch(source,/localStorage|sessionStorage|fetch\(|ColumnStudio|EnrichmentStudio/);
 assert.match(read('./agents.css'),/#campaigns,\.enrichment-icon\{--ag-discovery-bg:/);
});
