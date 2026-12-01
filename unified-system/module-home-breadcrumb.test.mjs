import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('discover-prototype-v2.html', root), 'utf8');
const segments = readFileSync(new URL('unified-system/segments.jsx', root), 'utf8');
const visitors = readFileSync(new URL('unified-system/website-visitors.jsx', root), 'utf8');

test('module home reset covers every module with nested breadcrumb states', () => {
  for (const route of ['discover', 'prospects', 'intelligence', 'opportunities', 'personalization']) {
    assert.match(html, new RegExp(`m==='${route}'`));
  }
  assert.match(html, /function goModuleHome\(m\)/);
});

test('module breadcrumb enhancer maps every navigable product module', () => {
  for (const label of ['global search', 'website visitors', 'prospects', 'sources', 'partners', 'campaigns', 'account intelligence', 'opportunities', 'personalization']) {
    assert.ok(html.includes(`['${label}'`), `missing ${label} module-home route`);
  }
  assert.match(html, /button\.onclick=\(\)=>goModuleHome\(route\)/);
});

test('React-owned module breadcrumbs are semantic buttons', () => {
  assert.match(segments, /className="ent" onClick=\{\(\)=>bridge\.home\?\.\(\)\}/);
  assert.match(visitors, /className="ent" onClick=\{\(\)=>go\('Overview'\)\}/);
});
