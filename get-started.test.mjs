import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={};vm.runInNewContext(readFileSync(new URL('./get-started-model.js',import.meta.url),'utf8'),context);
const M=context.SproutsGetStartedModel;
test('existing setup baseline keeps two completed tasks and the source credit total',()=>{
  const s=M.normalize();assert.equal(s.selected,'domains');assert.equal(M.progress(s).done,2);assert.equal(M.progress(s).credits,48818);assert.equal(M.progress(s).earned,50);
});
test('completion rewards each task once across repeated events and reload',()=>{
  let s=M.complete(M.normalize(),'voice');s=M.complete(JSON.parse(JSON.stringify(s)),'voice');assert.equal(M.progress(s).done,3);assert.equal(M.progress(s).earned,75);assert.equal(M.progress(s).credits,48843);
});
test('Later retains the task, advances to pending work and never earns credit',()=>{
  const s=M.defer(M.normalize(),'domains');assert.equal(s.selected,'linkedin');assert.ok(s.deferred.includes('domains'));assert.equal(M.progress(s).done,2);assert.equal(M.tasks.length,7);
});
test('all deferred tasks remain reachable without a false completed state',()=>{
  let s=M.normalize();for(const t of M.tasks)s=M.defer(s,t.id);assert.equal(s.deferred.length,5);assert.ok(M.tasks.some(t=>t.id===s.selected));assert.equal(M.progress(s).done,2);
});
test('completion clears deferred state and reaches the exact reward ceiling',()=>{
  let s=M.defer(M.normalize(),'domains');for(const t of M.tasks)s=M.complete(s,t.id);assert.equal(s.deferred.length,0);assert.equal(M.progress(s).done,7);assert.equal(M.progress(s).earned,175);assert.equal(M.progress(s).credits,48943);
});
test('corrupt stored values cannot add tasks or inflate credits',()=>{
  const s=M.normalize({completed:['voice','voice','fake'],deferred:['voice','fake','crm','crm'],selected:'fake'});assert.equal(M.progress(s).done,3);assert.equal(s.deferred.length,1);assert.equal(s.selected,'domains');
});
test('state updates do not mutate prior saved snapshots',()=>{
  const before=M.normalize(),json=JSON.stringify(before);M.complete(before,'voice');M.defer(before,'domains');assert.equal(JSON.stringify(before),json);
});
test('both standalone entry points stay identical and their embedded scripts parse',()=>{
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');assert.equal(html,readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8'));
  for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(/\bsrc\s*=|type=["'](?:application\/|importmap)/i.test(match[1]))continue;new vm.Script(match[2]);}
});
