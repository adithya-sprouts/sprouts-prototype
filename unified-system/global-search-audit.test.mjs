import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('function interpret(q){'),html.indexOf('/* ════ state ════ */'));
function boot(){const ctx={QUERIES:[],ACCTS:[{id:1,name:'Ramp',domain:'ramp.com'},{id:2,name:'Gusto',domain:'gusto.com'},...Array.from({length:58},(_,i)=>({id:i+3,name:`Company ${i}`,domain:`company${i}.com`}))],CONTACTS:[{id:11,name:'Alan Prescott',acct:1},{id:12,name:'Aria Novak',acct:1}],DIMS:{industry:{values:['FinTech','Software'],test:()=>true},country:{values:['United States','Singapore'],test:()=>true},tech:{values:['Salesforce','AWS'],test:()=>true},keyword:{values:['payments'],test:()=>true}}};vm.createContext(ctx);vm.runInContext(code,ctx);return ctx;}
test('company and domain searches use matching account IDs without unrelated filters',()=>{
 const ctx=boot();for(const q of ['Ramp','RAMP.COM']){const result=ctx.interpret(q);assert.equal(result.entity,'accounts');assert.equal(result.chips[0].memberIds[0],1);assert.equal(result.chips[0].memberIds.length,50);assert.equal(result.chips.length,1);assert.match(result.chips[0].label,/sample results/);}
});
test('contact-name lookup restricts contact IDs rather than returning every colleague',()=>{
 const result=boot().interpret('Alan Prescott');assert.equal(result.entity,'contacts');assert.deepEqual(Array.from(result.chips[0].contactIds),[11]);assert.match(html,/chip\.contactIds\.includes\(c.id\)/);
});
test('only explicitly mentioned supported filters are applied',()=>{
 const ctx=boot();const result=ctx.interpret('Software companies in Singapore');assert.deepEqual(Array.from(result.chips,c=>[c.dim,c.v]),[['industry','Software'],['country','Singapore']]);
 assert.deepEqual(Array.from(ctx.interpret('companies in the US').chips,c=>c.v),['United States']);
});
test('free-text demo searches have 50 sample accounts and defined labels',()=>{
 for(const q of ['unmatched company','companies whose website mentions SOC 2','not fintech companies']){const result=boot().interpret(q);assert.equal(result.unsupported,undefined);assert.equal(result.chips[0].memberIds.length,50);assert.match(result.chips[0].label,/sample results/);}
 assert.equal((html.match(/if\(queryVersion!==discoverQueryVersion\)return;/g)||[]).length,2);
});
test('existing RevOps preset keeps its filters and fills sparse demo results',()=>{
 const ctx=boot();ctx.QUERIES=[{re:/fintech.*revops/i,entity:'accounts',chips:[{dim:'industry',v:'FinTech'}]}];
 assert.equal(ctx.interpret('FinTech companies hiring RevOps').chips[0].dim,'industry');
 ctx.DIMS.industry.test=()=>false;assert.equal(ctx.interpret('FinTech companies hiring RevOps').chips[0].memberIds.length,50);
});
test('Global Search columns exclude built-in fit and engagement while retaining email and custom columns',()=>{
 const cols=html.match(/\n  cols:\[([^\]]+)\]/)[1];assert.doesNotMatch(cols,/'fit'|'eng'/);
 assert.match(html,/email:\['Email','mail'/);assert.match(html,/customColumns.map\(c=>ColumnStudio.header\(c\)\)/);
 assert.match(html,/#grid thead th\{position:sticky!important/);assert.match(html,/#grid \.gs-actions\{min-width:112px/);
});
