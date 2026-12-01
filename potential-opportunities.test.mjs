import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';

const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('function paiPotentialCatalog(){'),html.indexOf('/* Personalization feedback implementation.'));
function setup(state={}){
  const app={PAPER_AI:state,esc:value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'),ic:()=>'',paiBadge:label=>label,paiIconButton:()=>'<button>Opportunity actions</button>',document:{querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null}};
  app.PAI_FINAL_SIGNALS=Array.from({length:5},()=>({}));
  app.PAI_CONTACTS=Array.from({length:8},()=>({}));
  runInNewContext(source,app);
  return app;
}
test('all inline scripts remain syntactically valid',()=>{
  for(const [,attributes,body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!/src=|type="(?:application\/json|module)"/.test(attributes))new Script(body);
});
test('initial view uses product groups, with only the first expanded and original cards retained',()=>{
  const app=setup(),markup=app.paperAIPotential();
  assert.equal(app.paiPotentialGroups().length,4);
  assert.equal((markup.match(/aria-expanded="true"/g)||[]).length,1);
  assert.equal((markup.match(/role="region"/g)||[]).length,1);
  assert.equal((markup.match(/class="pai-potential pai-card/g)||[]).length,3);
  assert.doesNotMatch(markup,/pai2-product-list|onclick="paperAISetPotentialProduct/);
  assert.match(markup,/openPaperOpportunityDetail\('potential'/);
  assert.match(markup,/Expand all/);assert.match(markup,/Collapse all/);
});
test('multi-select includes any selected product, opens selections, and clear restores all',()=>{
  const app=setup();app.paiPotentialSelectProduct(1,true);app.paiPotentialSelectProduct(2,true);
  assert.deepEqual(Array.from(app.paiPotentialGroups(),product=>product.name),['Integrations','Signal Intelligence']);
  assert.equal(app.paiPotentialSelectionLabel(),'Products: 2 selected');
  assert.equal(app.PAPER_AI.potentialExpanded[1],true);
  assert.equal(app.PAPER_AI.potentialExpanded[2],true);
  app.paiPotentialSelectProduct(1,false);
  assert.equal(app.paiPotentialGroups().length,1);
  app.paiPotentialClearProducts();assert.equal(app.paiPotentialGroups().length,4);
});
test('legacy single-product scope migrates without losing selection',()=>{
  const app=setup({potentialProductScope:'Data Enrichment'});
  assert.deepEqual(Array.from(app.paiPotentialSelection()),[3]);
});
test('priority and text filters compose and update actual modeled counts',()=>{
  const app=setup({potentialFilter:'Act now',potentialQuery:'lead scoring'});
  assert.equal(app.paiPotentialGroups().length,1);
  assert.equal(app.paiPotentialGroups()[0].opportunities.length,1);
  assert.match(app.paiPotentialContent(),/1 opportunity/);
  app.paperAISetPotentialFilter('Investigate');assert.equal(app.paiPotentialGroups().length,0);
  assert.match(app.paiPotentialContent(),/No products or opportunities match/);
  app.paperAIClearPotentialFilters();assert.equal(app.paiPotentialGroups()[0].opportunities.length,3);
});
test('products without detailed opportunities offer a recoverable empty state',()=>{
  const app=setup({potentialProducts:[1]});
  assert.match(app.paiPotentialContent(),/No detailed opportunities for this selection/);
  assert.match(app.paiPotentialContent(),/paperAIClearPotentialFilters/);
  assert.doesNotMatch(app.paiPotentialContent(),/Other product coverage/);
  assert.doesNotMatch(app.paiPotentialContent(),/aria-expanded|role="region"|not modeled here/);
  assert.doesNotMatch(app.paiPotentialContent(),/class="pai-potential pai-card/);
});
test('expand and collapse affect current groups and preserve selection',()=>{
  const app=setup({potentialProducts:[0,3]});
  app.paiPotentialSetAllGroups(false);
  assert.equal((app.paiPotentialContent().match(/aria-expanded="true"/g)||[]).length,0);
  app.paiPotentialSetAllGroups(true);
  assert.equal((app.paiPotentialContent().match(/aria-expanded="true"/g)||[]).length,1);
  assert.equal(app.paiPotentialSelection().length,2);
});
test('24 products, long names and zero results use the same data-driven controls',()=>{
  const app=setup(),catalog=app.paiPotentialCatalog();
  for(let id=4;id<24;id++)catalog.push({id,name:'QA product '+id+' — a very long enterprise product name',count:0,urgency:'none urgent',opportunities:[]});
  app.paiPotentialCatalog=()=>catalog;
  assert.equal(app.paiPotentialGroups().length,24);
  assert.equal((app.paiPotentialContent().match(/class="pai-product-group"/g)||[]).length,21);
  app.paiPotentialSelectProduct(23,true);assert.equal(app.paiPotentialGroups()[0].id,23);
  app.paperAISetPotentialQuery('no such product');assert.equal(app.paiPotentialGroups().length,0);
});
test('product menu has searchable checkboxes, bounded scrolling, live selection and no fabricated products',()=>{
  const app=setup();let menu;
  app.popover=(anchor,markup)=>menu=markup;
  app.paiPotentialProductMenu({currentTarget:{}});
  assert.match(menu,/role="dialog" aria-label="Filter products"/);
  assert.equal((menu.match(/type="checkbox"/g)||[]).length,4);
  assert.match(menu,/Search products/);assert.match(menu,/Clear selection/);
  assert.match(html,/#popRoot \.pai-product-menu-list\{overflow:auto;min-height:0;max-height:300px/);
});
test('opportunity navigation is stacked and keyboard-operable, without changing CRM controls',()=>{
  assert.match(html,/\.pai-ai-stacked-section\.opportunities:not\(\.no-subnav\)\{display:block/);
  assert.doesNotMatch(html,/\.pai-ai-stacked-section\.opportunities:not\(\.no-subnav\) \.pai-ai-stacked-subnav button.on::after\{display:none/);
  assert.match(html,/onkeydown="paiOpportunityTabKey\(event\)"/);
  assert.match(html,/aria-label="Opportunity board view"/);
  assert.match(html,/onclick="paperAIOppBoardView\('closed'\)"/);
});

test('product accordions use a bordered shell, trailing count lane and full-width lone card',()=>{
  const markup=setup().paiPotentialContent();
  const header=markup.slice(markup.indexOf('pai-product-group-toggle'),markup.indexOf('</button>'));
  assert.ok(header.indexOf('pai-badge green')<header.indexOf('pai-product-group-count'));
  assert.match(html,/\.pai-product-group\{min-width:0;border:1px solid var\(--border\);border-radius:var\(--r-ctl\);background:var\(--surface\)/);
  assert.match(html,/\.pai-product-group-count\{grid-column:4;min-width:100px;text-align:right/);
  assert.match(html,/\.pai-potential-grid:has\(>\.pai-potential:only-child\)\{grid-template-columns:minmax\(0,1fr\)/);
});
