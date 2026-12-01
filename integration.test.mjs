import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const html=read('discover-prototype-v2.html');
test('each independently bundled React root has a unique prefix',()=>{
  const ui=read('unified-system/ui-system.jsx'),sx=read('unified-system/segments.jsx'),wv=read('unified-system/website-visitors.jsx');
  assert.equal((ui.match(/identifierPrefix: `us-root-/g)||[]).length,2);
  assert.ok(sx.includes("identifierPrefix: 'sx-workspace-'"));
  assert.ok(sx.includes("identifierPrefix: 'sx-picker-'"));
  assert.ok(wv.includes("identifierPrefix: 'wv-workspace-'"));
});
test('Visitors route exit clears automation composer scope before disposing its root',()=>{
  assert.match(read('unified-system/website-visitors.jsx'),/unmount\(\)\s*\{\s*bridge\.clearAutomationScope\?\.\(\);/);
  const route=html.slice(html.indexOf('function goModule('),html.indexOf('function goModule(')+2000);
  assert.ok(route.indexOf('guardNavigation')<route.indexOf('SproutsVisitors?.unmount'));
  assert.ok(route.includes('restoreAccountIntelligenceNav()'));
});
test('native focus handling defers to React-owned surfaces',()=>{
  const trap=html.slice(html.indexOf('const trap=e=>'),html.indexOf('const trap=e=>')+400);
  assert.ok(trap.includes("if(e.target.closest?.('[data-us-root],.source-persona-menu'))return;"));
  assert.ok(trap.includes("if(document.querySelector('.s04-modal,.pc-modal'))return;"));
  assert.ok(html.includes('window.SproutsUI?.closePopover()'));
  assert.ok(html.includes('window.SproutsUI?.closeDialog()'));
});
test('both entry pages provide the contact bridge required by Segment detail',()=>{
  const segment=read('unified-system/segments.jsx');
  const methods=['contactColumnValue','contactOwner','openOwner','addToSegments','addContactsToSegments','messageCount','openMessages','openMessageGeneration'];
  for(const method of methods){
    assert.ok(segment.includes(`bridge.${method}`),`Segment detail uses ${method}`);
    for(const page of ['index.html','discover-prototype-v2.html']){
      const adapter=read(page).split('window.SproutsSegments.configure({')[1]?.split('currentRules:')[0];
      assert.match(adapter||'',new RegExp(`\\b${method}:`),`${page} supplies ${method}`);
    }
  }
});
