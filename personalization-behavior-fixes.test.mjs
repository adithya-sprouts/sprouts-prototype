import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./discover-prototype-v2.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('./personalization-behavior-fixes.css', import.meta.url), 'utf8');
const behavior = readFileSync(new URL('./personalization-gap-fixes.js', import.meta.url), 'utf8');

test('product changes mutate the shared catalog and rerender the workspace', () => {
  assert.match(html, /Object\.assign\(PZ_PRODUCTS\[index\],\{name,category,url,pitch,proof\}\)/);
  assert.match(html, /PZ_PRODUCTS\.push\(\{name,category,source:'Manual',url,pitch,proof,personas:\[\]\}\)/);
  assert.match(html, /PZ_PRODUCTS\.splice\(index,1\)/);
  assert.match(html, /function renderPzeProducts\(\)[\s\S]*?data-search=/);
});

test('re-enrichment exposes a staged visible lifecycle', () => {
  assert.match(html, /\.pze-head-buttons/);
  assert.match(html, /Reading website pages/);
  assert.match(html, /Reviewing connected knowledge/);
  assert.match(html, /Updating the company model/);
  assert.match(css, /\.pze-reenrich-status/);
});

test('quick intent-topic additions mutate tracked topics and prevent duplicates', () => {
  assert.match(html, /function pzeAddSuggestedIntentTopic[\s\S]*?PZ_INTENT_TOPICS\.some\(item=>item\.name===name\)/);
  assert.match(html, /PZ_INTENT_TOPICS\.push\(\{name,source:definition\[2\],surging:0,delta:0,active:true\}\)/);
  assert.match(html, /PZ_SCORE_MODELS\.intent\.some\(item=>item\[0\]===name\)/);
});

test('all three reported searches provide filtering, result counts, and empty states', () => {
  assert.match(html, /pzeProductSearchStatus/);
  assert.match(html, /pzeProductEmpty/);
  assert.match(html, /pzeIcpSearchStatus/);
  assert.match(html, /pze-icp-empty-row/);
  assert.match(html, /pzeKnowledgeCount/);
  assert.match(html, /pzeKnowledgeEmpty/);
});

test('behavior polish is scoped through its own stylesheet', () => {
  assert.match(html, /personalization-behavior-fixes\.css\?v=20260929/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}/i);
});

test('connected knowledge sources open real settings with sync and disconnect paths', () => {
  assert.match(html, /function openPzeKnowledgeSettings\(id\)/);
  assert.match(html, /function pzeSyncKnowledgeSource\(id\)/);
  assert.match(html, /function pzeSaveKnowledgeSettings\(id\)/);
  assert.match(html, /function pzeConfirmKnowledgeDisconnect\(id\)/);
});

test('product identity is a required non-hideable table column', () => {
  assert.match(html, /<th data-column-dnd-fixed title="Required identity column">Product<\/th>/);
});

test('skills surface missing required sources and link back to Knowledge', () => {
  assert.match(html, /function pzeSkillMissingSources\(skill\)/);
  assert.match(html, /Required source disconnected/);
  assert.match(html, /pzeSetSection\('knowledge'\)/);
});

test('ICP activation exposes pending and confirmed state in Personalisation and Prospects', () => {
  assert.match(html, /function pzeStartIcpPropagation\(name\)/);
  assert.match(html, /Current scores remain visible/);
  assert.match(html, /Prospects scores refreshed/);
  assert.match(html, /pze-icp-sync-art/);
  assert.match(html, /function pzeDismissIcpSync\(\)/);
  assert.match(behavior, /pzeRenderProspectsSyncStatus\(\)/);
});
