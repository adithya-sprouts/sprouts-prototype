import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('./intelligence-lab/intelligence.js',import.meta.url),'utf8');
test('financial metric tables stay independent of the formerly selected metric',()=>{
 const ctx={state:{financial:'EBITDA'},snapshot:{ebitda:[{date:'E date',amount:'$3B'}],marketCap:[{date:'M date',amount:'$21B'}]},tableMarkup:(head,rows)=>({head,rows})};
 vm.runInNewContext(app.match(/function financialTable[^\n]+/)[0],ctx);
 assert.equal(ctx.financialTable('Market cap').rows[0][1],'$21B');
 ctx.state.financial='Market cap';
 assert.equal(ctx.financialTable('EBITDA').rows[0][1],'$3B');
 assert.equal(ctx.financialTable('Market cap').head[1],'Market capitalization (USD)');
});
test('News preserves query filtering and pagination without permanent category controls',()=>{
 const ctx={head:t=>`<h2>${t}</h2>`,search:p=>`<input placeholder="${p}">`};
 vm.runInNewContext(app.match(/function newsroom[^\n]+/)[0],ctx);
 assert.match(ctx.newsroom(),/Search headlines or publishers/);
 assert.match(ctx.newsroom(),/id="list-results"/);
 assert.doesNotMatch(ctx.newsroom(),/button|All/);
});
