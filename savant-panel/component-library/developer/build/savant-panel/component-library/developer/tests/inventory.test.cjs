const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const developer = path.resolve(__dirname, '..');
const library = path.resolve(developer, '..');
const panel = path.resolve(library, '..');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const manifest = read(path.join(library, 'manifest.json'));
const contracts = read(path.join(developer, 'component-contracts.json'));

test('every catalog state has a matching developer contract', () => {
 assert.deepEqual(contracts.components.map(c=>c.id), manifest.components.map(c=>c.id));
 for (const component of manifest.components) {
  const contract = contracts.components.find(c=>c.id===component.id);
  assert.deepEqual(contract.states, component.states, component.id);
  for (const field of ['behavior','keyboard','events','productionNeeds']) assert.ok(contract[field]?.length, `${component.id}: ${field}`);
  for (const source of contract.sources) assert.ok(fs.existsSync(path.join(panel, source.file)), `${component.id}: ${source.file}`);
 }
 assert.equal(contracts.stateCount, contracts.components.reduce((sum,c)=>sum+c.states.length,0));
});

test('motion recipes cite real source lines and declared component IDs', () => {
 const ids = new Set(contracts.components.map(c=>c.id));
 const motions = read(path.join(developer,'motion-contracts.json'));
 for (const recipe of motions.recipes) {
  assert.ok(recipe.duration && recipe.easing && recipe.reducedMotion && recipe.interrupt, recipe.id);
  for (const id of recipe.components) assert.ok(ids.has(id), `${recipe.id}: ${id}`);
  for (const source of recipe.sources) {
   const lines = fs.readFileSync(path.join(panel,source.file),'utf8').split('\n');
   assert.ok(source.line>=1 && source.line<=lines.length,`${recipe.id}: ${source.file}:${source.line}`);
  }
 }
});

test('guide navigation resolves to substantive local documents', () => {
 const entries = read(path.join(developer,'docs/index.json'));
 assert.equal(new Set(entries.map(entry=>entry.id)).size,entries.length);
 for (const entry of entries) {
  const body = fs.readFileSync(path.join(developer,'docs',entry.file),'utf8');
  assert.ok(body.startsWith('# ') && body.length>500, entry.id);
 }
});

test('host computer-use markup and native CSS match the approved visual source', async () => {
 const crypto=require('node:crypto');
 const live=path.join(developer,'live');
 const source=fs.readFileSync(path.join(panel,'savant-takeover.js'),'utf8');
 const expected=source.match(/root\.innerHTML=`([\s\S]*?)`;\n/)[1];
 const {takeoverMarkup}=await import(require('node:url').pathToFileURL(path.join(live,'computer-use-markup.js')).href);
 assert.equal(takeoverMarkup,expected);
 const provenance=read(path.join(live,'computer-use-sources.json'));
 const expectedCssHash=provenance.files.find(file=>file.source==='savant-workspace-takeover.css').sha256;
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(live,'computer-use-native.css'))).digest('hex'),expectedCssHash);
 const adapter=fs.readFileSync(path.join(live,'computer-use.js'),'utf8');
 assert.ok(!/\.click\s*\(|dispatchEvent\s*\(/.test(adapter),'Visualization must not synthesize product actions.');
});
