import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('./intelligence-lab/account-surface-policy.js',import.meta.url),'utf8');
function load(query=''){const ctx={URL,location:{href:'http://localhost/intelligence-lab/index.html'+query},document:{documentElement:{dataset:{}}}};ctx.window=ctx;vm.runInNewContext(code,ctx);return ctx;}
const api=load().AccountSurfacePolicy;
const expected={
 signals:[1,1,0],icp:[1,1,1],potentialOpportunities:[1,0,0],crmOpportunities:[1,0,0],intent:[1,1,1],competitors:[1,0,0],activities:[1,1,0],technologies:[1,1,1],workforce:[1,1,0],enrichment:[1,1,0],personalize:[1,1,0],websiteVisitors:[1,1,0],similarCompanies:[1,1,1],relationships:[1,0,0],orgChart:[1,0,0],financials:[1,1,1],ecosystem:[1,0,0],hierarchy:[1,0,0],trends:[1,1,0],patents:[1,0,0],news:[1,0,0],owner:[1,1,0],contactSuggestions:[1,0,0]
};
for(const [feature,values] of Object.entries(expected))test(`${feature}: all three surfaces match product chart`,()=>{
 ['full','prospect','search'].forEach((surface,i)=>assert.equal(api.forSurface(surface).allows(feature),!!values[i]));
});
test('special modes preserve the chart distinctions',()=>{
 assert.equal(api.forSurface('search').mode('icp'),'band');
 assert.equal(api.forSurface('prospect').mode('workforce'),'growth');
 for(const surface of ['prospect','search']){assert.equal(api.forSurface(surface).mode('financials'),'summary');assert.equal(api.forSurface(surface).mode('technologies'),'summary');}
 assert.equal(api.forSurface('full').mode('intent'),'confidence');
});
test('search fit bands follow existing thresholds and preserve missing values',()=>{
 for(const [value,label] of [['92%','High'],[85,'High'],[84,'Medium'],[70,'Medium'],[69,'Low'],[0,'Low'],['Not assessed','Not assessed'],[undefined,'Not assessed']])assert.equal(api.forSurface('search').fit(value),label);
 assert.equal(api.forSurface('full').fit('92%'),'92%');
});
test('excluded routes and custom tabs resolve to the preview profile',()=>{
 for(const surface of ['search','prospect'])for(const route of ['opportunities','competition','org','hierarchy','ecosystem','patents','news','custom-test','accounts','briefing'])assert.equal(api.forSurface(surface).route(route),'dna');
 assert.equal(api.forSurface('search').route('signals'),'dna');assert.equal(api.forSurface('prospect').route('signals'),'signals');
 assert.equal(api.forSurface('full').route('opportunities'),'opportunities');
});
test('full record cannot inherit a restricted surface without drawer context',()=>{
 assert.equal(load('?surface=search').accountSurface.surface,'full');
 assert.equal(load('?drawer=1&surface=prospect').accountSurface.surface,'prospect');
 assert.equal(load('?drawer=1').accountSurface.surface,'search');
});
