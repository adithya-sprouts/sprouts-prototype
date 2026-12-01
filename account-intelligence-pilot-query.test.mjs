import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('./account-intelligence-integration.js',import.meta.url),'utf8');
const adapter=source.slice(source.indexOf('  const interpretQuery='),source.indexOf('  let frame, returnFocus'));
function setup(){
  const fallback=[],accounts=[{id:671,name:'Philips',domain:'philips.com'}];
  const window={interpret:query=>{fallback.push(query);return {original:true}}};
  runInNewContext(adapter,{window,ACCTS:accounts});
  return {query:window.interpret,fallback,accounts};
}
test('exact pilot queries contain only the existing Philips record',()=>{
  for(const query of ['Philips',' philips.com ','ROYAL PHILIPS']){
    const ctx=setup(),result=ctx.query(query);
    assert.equal(result.entity,'accounts');
    assert.deepEqual(Array.from(result.chips[0].memberIds),[671]);
    assert.equal(result.chips[0].label,'Company · Philips');
    assert.equal(ctx.fallback.length,0);
    assert.equal(ctx.accounts.length,1);
  }
});
test('other searches retain the existing interpreter',()=>{
  const ctx=setup();
  assert.equal(ctx.query('FinTech in the US').original,true);
  assert.deepEqual(ctx.fallback,['FinTech in the US']);
});
