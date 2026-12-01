import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL('./intelligence-lab/' + name, import.meta.url), 'utf8');
const script = read('people-checkpoint.js');
const css = read('people-checkpoint.css');

test('AI-P01 is reversible and installed only in the People workspace', () => {
  assert.match(script, /searchParams\.get\('peopleCheckpoint'\) === '0'/);
  assert.match(script, /dataset\.workspace !== 'people'/);
  assert.match(script, /const contacts = doc\.querySelector\('\.pai2-contacts-page'\)/);
  assert.match(script, /if \(!contacts\) return/);
  assert.match(read('account-content.js'), /installPeopleCheckpoint\?\.\(frame\)/);
});

test('contact drawers reuse existing segments and compact buttons without replacing actions', () => {
  assert.match(script, /tabs\?\.classList\.add\('pai-subnav'\)/);
  assert.match(script, /button\.classList\.add\('sm'\)/);
  assert.doesNotMatch(script, /innerHTML|outerHTML|onclick|PAI_CONTACTS|PAPER_AI|localStorage|fetch\(/);
  assert.doesNotMatch(css, /pai-contact-sheet-tabs[^}]*font:/);
});

test('every composition rule stays inside the approved contact roots', () => {
  for (const line of css.split('\n').filter(line => line.includes('.gs-ui'))) {
    assert.match(line, /\.ai-contact(?:s)?-checkpoint/);
  }
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|linear-gradient|box-shadow:[^n]/);
});

test('suggestion banner reserves a readable copy lane and places CTA below on narrow screens', () => {
  assert.match(css, /grid-template-columns:20px minmax\(0,1fr\) auto/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /pai2-suggest-strip>\.btn \{ grid-column:2; justify-self:start/);
});

test('observers clean up when the workspace is unmounted', () => {
  assert.match(script, /if \(frame\.isConnected\) return/);
  assert.match(script, /observer\.disconnect\(\)/);
  assert.match(script, /lifetime\.disconnect\(\)/);
});

test('coverage summary retains one panel boundary and a grouped action row', () => {
  const coverage = css.match(/\.pai2-people-coverage \{([^}]+)\}/)[1];
  assert.match(coverage, /background:var\(--surface\)/);
  assert.match(coverage, /border:1px solid var\(--border\)/);
  assert.match(coverage, /grid-template-columns:minmax\(0,1fr\); gap:0/);
  const actions = css.match(/\.pai-coverage-next \{([^}]+)\}/)[1];
  assert.match(actions, /flex-direction:row/);
  assert.match(actions, /border-top:1px solid var\(--hair\)/);
});
