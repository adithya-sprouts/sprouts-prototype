const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../discover-feedback.js'),'utf8');
function fixture(entity='accounts'){
  const S={entity,cols:['revenue','industry'],hidden:new Set(['revenue']),contactHidden:new Set(['city'])};
  let redraws=0;const timers=[];
  const context={setTimeout:fn=>timers.push(fn),S,COLS:{industry:['Industry'],revenue:['Revenue'],founded:['Founded']},CCOLS:{title:['Job title'],city:['City']},document:{querySelector:()=>null},requestAnimationFrame:()=>{},closePop:()=>{},renderTable:()=>redraws++,renderToolbar:()=>{}};
  vm.createContext(context);vm.runInContext(source.slice(source.indexOf('  let columnTrigger='),source.indexOf('  // Keep the contact')),context);
  return {S,flush:()=>{while(timers.length)timers.shift()();},defs:context.COLS,offered:()=>Array.from(vm.runInContext('offeredFields()',context)),missing:()=>Array.from(vm.runInContext('missingFields()',context)),add:context.addField,redraws:()=>redraws};
}
test('Accounts offers hidden and absent fields, excluding visible fields',()=>{assert.deepEqual(fixture().missing(),['revenue','founded']);});
test('Restoring a hidden field retains ordering and removes it from available fields',()=>{const f=fixture();f.add('revenue');f.flush();assert.deepEqual(f.S.cols,['revenue','industry']);assert.deepEqual(f.missing(),['founded']);assert.equal(f.redraws(),1);});
test('Absent fields append once; duplicate and invalid selections do nothing',()=>{const f=fixture();f.add('founded');f.flush();f.add('founded');f.flush();f.add('not-a-field');f.flush();assert.deepEqual(f.S.cols,['revenue','industry','founded']);assert.equal(f.redraws(),1);});
test('Contact restoration is isolated from account visibility',()=>{const f=fixture('contacts');assert.deepEqual(f.missing(),['city']);f.add('city');f.flush();assert.deepEqual(f.missing(),[]);assert.equal(f.S.hidden.has('revenue'),true);});

test('Catalogue excludes visible fields and removes each newly added field',()=>{const f=fixture();Object.assign(f.defs,{sub:['Sub Industry'],presence:['Global Presence'],naics:['NAICS Code'],sic:['SIC Code'],keyword:['Company Keyword']});f.S.cols.push('sub','presence');assert.deepEqual(f.offered().slice(0,3),['naics','sic','keyword']);f.add('naics');f.flush();assert.equal(f.offered().includes('naics'),false);assert.deepEqual(f.offered().slice(0,2),['sic','keyword']);});

test('One pending addition blocks repeated activation until completion',()=>{const f=fixture();f.add('revenue');f.add('founded');assert.equal(f.redraws(),0);assert.equal(f.S.hidden.has('revenue'),true);f.flush();assert.equal(f.redraws(),1);assert.equal(f.S.hidden.has('revenue'),false);assert.equal(f.S.cols.includes('founded'),false);});
test('Changing entity while adding does not modify the new table',()=>{const f=fixture();f.add('revenue');f.S.entity='contacts';f.flush();assert.equal(f.redraws(),0);assert.equal(f.S.hidden.has('revenue'),true);});
