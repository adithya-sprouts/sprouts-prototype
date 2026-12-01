import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const css=readFileSync(new URL('./personalization-behavior-fixes.css',import.meta.url),'utf8');
const body=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
test('profile icon tiles reuse Agents palette without changing card content',()=>{
  const agentsCss=readFileSync(new URL('./agents.css',import.meta.url),'utf8');
  const paletteRule=[...agentsCss.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([,selectors])=>{
    const scopes=selectors.trim().split(',').map(s=>s.trim());
    return scopes.includes('.ag-root')&&scopes.includes('.pze-profile-grid');
  });
  assert.ok(paletteRule,'Agents and company profile must share the same palette rule');
  for(const role of ['ai','discovery','enrichment','logic','outreach','approval']){
    assert.ok(paletteRule[2].includes('--ag-'+role+'-ink:'),'Missing shared '+role+' ink token');
    assert.ok(css.includes('.pze-profile-grid .profile-'+role));
    assert.ok(css.includes('var(--ag-'+role+'-ink)'));
  }
  assert.match(body('renderPzeProfile=function(){','function openPzeProfileWidgetEditor('),/profile-/);
});
test('file refresh waits three seconds, ignores duplicates, and retains completion on rerender',()=>{
  const timers=[],c={PZ2:{},document:{querySelectorAll:()=>[]},ic:()=>'',esc:x=>x,setTimeout:(fn,ms)=>timers.push({fn,ms})};
  runInNewContext(body('function pzeKnowledgeFileRefreshMarkup(','function pzeFilterKnowledgeFiles('),c);
  const button={closest:()=>({dataset:{refreshFile:'Product overview.pdf'}})};
  c.pzeRefreshKnowledgeFile(button);c.pzeRefreshKnowledgeFile(button);
  assert.equal(timers.length,1);assert.equal(timers[0].ms,3000);
  assert.match(c.pzeKnowledgeFileRefreshMarkup('Product overview.pdf'),/Refreshing…/);
  assert.match(c.pzeKnowledgeFileRefreshMarkup('Product overview.pdf'),/disabled/);
  assert.match(c.pzeKnowledgeFileRefreshMarkup('Other.pdf'),/Indexed/);
  timers[0].fn();
  assert.match(c.pzeKnowledgeFileRefreshMarkup('Product overview.pdf'),/Refreshed/);
  assert.doesNotMatch(c.pzeKnowledgeFileRefreshMarkup('Product overview.pdf'),/disabled/);
});
test('every inline script parses',()=>{
  for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim())new Script(match[1]);
});
test('plain ICP values remove inherited shadow as well as chip borders',()=>{
  const rule=css.match(/#app \.pze-icp-controls \.pze-icp-rule \.pze-tag \{([^}]+)\}/)[1];
  assert.match(rule,/box-shadow: none/);assert.match(rule,/border: 0/);
});
test('hidden search results remain hidden despite grid styles',()=>assert.match(css,/#pze-panel \[hidden\],[\s\S]*?display: none !important/));
test('skill save retains the actual instruction body and scope on reopen',()=>{
  const skill={id:'signal',name:'Before',desc:'Before'},values={pzeSkillEditorName:{value:'After'},pzeSkillEditorBody:{value:'Custom instruction body'}};
  const c={PZ_ENGINE:{skills:[skill]},PZ2:{skillScope:'Team'},document:{getElementById:id=>values[id]},pzeRefreshWorkspace(){},toast(){}};
  runInNewContext(body('function pzeSkillInstructions(','function pzeOpenSkillEditor(')+body('function pzeSaveSkillEditor(','function renderPzeSkillEditor('),c);
  c.pzeSaveSkillEditor('signal');assert.equal(c.pzeSkillInstructions(skill),'Custom instruction body');assert.equal(skill.scope,'Team');
});
test('cadence change updates the control without remounting or saving scope',()=>{
  const label={},button={dataset:{},querySelector:()=>label,setAttribute(){},focus(){}};
  const c={document:{querySelector:()=>button},closePop(){}};
  runInNewContext(body('function pzeSetKnowledgeCadence(','function pzeSaveKnowledgeSettings('),c);
  c.pzeSetKnowledgeCadence('drive','Weekly');assert.equal(button.dataset.cadence,'Weekly');assert.equal(label.textContent,'Weekly');
});
test('completed sync never reopens a dismissed dialog or overwrites draft inputs',()=>{
  let finish,opened=0;const source={id:'drive',on:true};
  const c={PZ_ENGINE:{knowledge:[source]},document:{querySelector:()=>null},setTimeout:fn=>{finish=fn;return 1},clearTimeout(){},toast(){},openPzeKnowledgeSettings(){opened++}};
  runInNewContext(body('function pzeSyncKnowledgeSource(','function pzeConfirmKnowledgeDisconnect('),c);
  c.pzeSyncKnowledgeSource('drive');finish();assert.equal(opened,0);assert.equal(source.syncing,false);assert.equal(source.lastSynced,'Just now');
});
test('buyer personas have an empty-catalog recovery instead of dereferencing missing product',()=>{
  const c={PZ2:{},PZ_PRODUCTS:[],pzeSectionHead:()=>''};
  runInNewContext(body('renderPzePersonas=function(){','function pzeProductPersonaSheet('),c);
  assert.match(c.renderPzePersonas(),/No products yet/);
});
test('background ICP refresh does not remount unrelated editors',()=>{
  let refreshes=0;const c={PZ2:{section:'skills',icpView:'create'},S:{module:'personalization'},document:{querySelector:()=>({})},pzeRefreshWorkspace:()=>refreshes++};
  runInNewContext(body('function pzeRefreshIcpSyncSurfaces(','function pzeStartIcpPropagation('),c);
  c.pzeRefreshIcpSyncSurfaces();assert.equal(refreshes,0);c.PZ2.section='fit';c.PZ2.icpView='overview';c.pzeRefreshIcpSyncSurfaces();assert.equal(refreshes,1);
});
test('product validation rejects duplicate names while editing and malformed URLs',()=>{
  const fields={pzeProductName:{value:'Two',focus(){}},pzeProductCategory:{value:'Category'},pzeProductUrl:{value:'example.com'},pzeProductPitch:{value:'Pitch'},pzeProductProof:{value:''}};
  fields.pzeProductUrl.focus=()=>{};
  const messages=[];const c={URL,PZ2:{productEditor:0},PZ_PRODUCTS:[{name:'One'},{name:'Two'}],document:{getElementById:id=>fields[id]},toast:m=>messages.push(m)};
  runInNewContext(body('function savePzeProduct(){','function removePzeProduct('),c);
  c.savePzeProduct();assert.match(messages.pop(),/already exists/);fields.pzeProductName.value='One';fields.pzeProductUrl.value='bad url';c.savePzeProduct();assert.match(messages.pop(),/valid product website/);
});
