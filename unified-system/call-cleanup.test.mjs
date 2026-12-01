import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seed,normalizeSaved} from './visitors-model.mjs';
const visitors=readFileSync(new URL('./website-visitors.jsx',import.meta.url),'utf8');
const segments=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
test('Website Visitors removes Auto-add setup and routing controls, not automation actions',()=>{
  assert.doesNotMatch(visitors,/setup === 'Auto-add'|s.type === 'autoAdd'|routingRun|'rules', 'autoAdd'/);
  assert.match(visitors,/s.item.action === 'Add to segment'/);
  assert.match(visitors,/values=\{\['Sites', 'Qualification', 'Traffic rules', 'Exclusions', 'Data health', 'Archived'\]\}/);
});
test('legacy routing data remains recoverable and is not erased by normalization',()=>{
  const data=seed([]);data.autoAdd=[{id:'legacy',active:true,segmentId:'saved'}];
  assert.deepEqual(normalizeSaved(data,[]).autoAdd,data.autoAdd);
});
test('Data Health reports sample counts without inventing total-traffic coverage',()=>{
  assert.match(visitors,/Resolved sessions/);
  assert.match(visitors,/Identifiable-company coverage: not available/);
  assert.doesNotMatch(visitors,/m.sessions\?'100%'|Signal coverage and items that need your attention/);
  const health=visitors.slice(visitors.indexOf('const health ='),visitors.indexOf('function aggregates'));
  assert.doesNotMatch(health,/<Btn|<button/);
});
test('static editor removes dynamic sections and Segment export reuses upward icon',()=>{
  assert.doesNotMatch(segments,/title="Add members after creating"/);
  assert.match(segments,/draft.mode==='dynamic'&&<section className="sx-section"><SectionHeading icon="users"/);
  assert.match(segments,/name==='export'\?'upload':name/);
});
