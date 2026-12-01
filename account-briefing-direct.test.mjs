import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const source=read('./account-briefing-direct.js');
const html=read('./discover-prototype-v2.html');
test('inner legacy runtimes do not install a second direct-briefing provider',()=>{
  const window={top:{},self:{}};runInNewContext(source,{window});assert.equal(window.SproutsDirectBriefing,undefined);
});
test('direct surface reuses the final renderer, filter logic and source drawer callbacks',()=>{
  for(const dependency of ['paperAIWhatsNew()','paiApplyWhatsFilters(content)','paiOpenWhatsNewChange(Number(change[1]))','paiOpenWhatsNewEngagement(Number(engagement[1]))','paiOpenWhatsNewReply']){assert.ok(source.includes(dependency),dependency);}
  assert.doesNotMatch(source,/fetch\(|createElement\(['"]iframe|new Function|eval\(/);
  assert.match(source,/attachShadow\(\{mode:'open'\}\)/);
  assert.match(source,/themeObserver\.disconnect\(\)/);
  assert.match(source,/overlayObserver\.disconnect\(\)/);
});
test('relevance menu preserves the original markup for both presentation owners',()=>{
  const start=html.indexOf('function paiWhatsWindowMenu('),end=html.indexOf('function paiSetWhatsWindow(',start);
  let shown;const context={PAPER_AI:{whatsWindowDays:7},ic:()=>'',popover:(...args)=>shown=args};
  runInNewContext(html.slice(start,end),context);
  const anchor={};context.paiWhatsWindowMenu({currentTarget:anchor});const original=shown;
  context.paiWhatsWindowMenu({currentTarget:anchor},(...args)=>shown=args);
  assert.deepEqual(shown,original);assert.equal(shown[0],anchor);
  assert.equal((shown[1].match(/role="menuitemradio"/g)||[]).length,4);
  assert.match(shown[1],/aria-checked="true"/);
});
test('route exit and account close explicitly release direct-surface resources',()=>{
  assert.match(read('./account-intelligence-integration.js'),/disposeIntelligenceBriefing\?\.\(\);\s*frame\.remove/);
  assert.match(source,/frame\.inert=priorInert/);
  assert.match(source,/overlayTrigger\.focus\(\{preventScroll:true\}\)/);
  assert.match(source,/event\.key==='Escape'/);
  assert.match(source,/event\.key!=='Tab'/);
});

test('parked account brief has no direct-surface action binding',()=>{assert.doesNotMatch(source,/paiOpenAccountBrief|paiToggleBriefMotion/);});
