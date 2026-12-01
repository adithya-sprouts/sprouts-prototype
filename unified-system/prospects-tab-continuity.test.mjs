import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const root=new URL('../',import.meta.url);
const html=readFileSync(new URL('discover-prototype-v2.html',root),'utf8');
const segments=readFileSync(new URL('unified-system/segments.jsx',root),'utf8');

test('Prospects keeps both list surfaces mounted while switching tabs',()=>{
  assert.match(html,/function ensureProspectsSwitchboard\(\)/);
  assert.match(html,/id="pNativeProspectsPanel"/);
  assert.match(html,/id="pSegmentsProspectsPanel"/);
  assert.match(html,/window\.SproutsSegments\?\.indexIn\?\.\(segmentPanel\)/);
  const makePanel=()=>({active:false,inert:true,style:{},classList:{toggle(_,active){this.owner.active=active}},setAttribute(name,value){this[name]=value},getAnimations:()=>[]});
  const panels=[makePanel(),makePanel()];panels.forEach(panel=>panel.classList.owner=panel);
  const board={querySelector:()=>panels.find(panel=>panel.active),querySelectorAll:()=>panels};
  const ctx={window:{matchMedia:()=>({matches:true})}};
  runInNewContext(html.slice(html.indexOf('function setProspectsPanel('),html.indexOf('function snapshotProspectsSurface(')),ctx);
  for(const target of [panels[0],panels[1],panels[0]]){
    ctx.showProspectsPanel(board,target);
    assert.equal(panels.filter(panel=>panel.active).length,1);
    assert.equal(target.inert,false);
    assert.equal(target['aria-hidden'],'false');
    assert.equal(panels.find(panel=>panel!==target).inert,true);
  }
  assert.doesNotMatch(html,/function renderProspects\(\)\{\s*if\(window\.SproutsSegments\?\.ready/);
});

test('Native tab controls survive content updates and inactive panel is non-interactive',()=>{
  assert.match(html,/tb\.querySelectorAll\('\[data-p-view\]'\)/);
  assert.match(html,/panel\.inert=!active/);
  assert.match(html,/aria-hidden/);
  assert.match(html,/requestAnimationFrame\(\(\)=>\{const target=view==='segments'/);
  assert.match(html,/\.prospects-switch-panel\{position:absolute;inset:0;visibility:hidden/);
  assert.match(html,/#pToolbar\{flex-wrap:nowrap;min-height:48px;overflow:hidden\}/);
  assert.match(html,/class="psearch".*aria-label="Search Prospects"/);
});

test('React index mounts synchronously into the sibling panel without preparing a new module',()=>{
  assert.match(segments,/function mount\(route, target = null, options = \{\}\)/);
  assert.match(segments,/indexIn\(target\)/);
  assert.match(segments,/mount\(\{ kind: "index" \}, target, \{ prepare: false, activate: false \}\)/);
  assert.match(segments,/flushSync\(\(\) => root\.render/);
  assert.match(segments,/r\.kind === "index" && !document\.getElementById\("pProspectsSwitchboard"\)/);
});
