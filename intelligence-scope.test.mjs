import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
function extract(start,end){return html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));}
test('org contacts respect department, seniority, zero totals and location',()=>{
  const app={PAPER_AI:{orgSelection:{department:'General Mgmt',designation:'C-Suite'},orgLocation:'All',orgQuery:'',orgPeopleFilter:'all'},PAI_ORG_CONTACTS:[{name:'Executive',dept:'General Mgmt',sen:'C-Suite',country:'Netherlands'}],PAI_ORG_MORE_CONTACTS:[{name:'Ops',dept:'Revenue Operations',sen:'VP',country:'United States'}],paperAIOrgSelectedData:()=>[89]};
  runInNewContext(extract('function paperAIOrgFilteredPeople(){','function paperAIOrgContactCard('),app);
  assert.equal(app.paperAIOrgFilteredPeople()[0].name,'Executive');
  app.PAPER_AI.orgSelection={department:'Revenue Ops',designation:'VP'};
  assert.equal(app.paperAIOrgFilteredPeople()[0].name,'Ops');
  app.PAPER_AI.orgLocation='Netherlands';assert.equal(app.paperAIOrgFilteredPeople().length,0);
  app.PAPER_AI.orgLocation='All';app.paperAIOrgSelectedData=()=>[0];assert.equal(app.paperAIOrgFilteredPeople().length,0);
});
test('CRM maps are isolated per opportunity',()=>{
  const app={PAPER_AI:{opportunityDetail:{title:'Health Systems APAC expansion'}}};
  runInNewContext(extract('function paiCrmState(){','function paiCrmPerson('),app);
  assert.equal(app.paiCrmState().mapped['1-1'],'Marcus Chen');
  app.PAPER_AI.opportunityDetail.title='Other deal';assert.equal(Object.keys(app.paiCrmState().mapped).length,0);
  app.PAPER_AI.opportunityDetail.title='Health Systems APAC expansion';assert.equal(app.paiCrmState().mapped['1-1'],'Marcus Chen');
});
test('opportunity counts derive from displayed collections and disclose account-wide signals',()=>{
  assert.match(html,/Account signals <span class="n">\$\{PAI_FINAL_SIGNALS.length\}/);
  assert.match(html,/Buyer committee <span class="n">\$\{PAI_CONTACTS.slice\(0,7\).length\}/);
  assert.match(html,/reported paths available in this prototype/);
});
test('CRM role read, change and clear share the visible matrix',()=>{
  const source=readFileSync(new URL('./opportunity-contacts-v2.js',import.meta.url),'utf8');
  const state={mapped:{'1-1':'Marcus Chen'},pool:[]};
  const app={PAPER_AI:{crmRoleConfig:['Decision Maker','Champion'],crmOpportunityRoles:{}},opportunityKey:()=> 'deal',isPotential:()=>false,paiCrmState:()=>state,personByName:()=>({sen:'VP'}),saveOpportunityPeople:()=>{},paiCrmRefresh:()=>{},paiToast:()=>{},document:{querySelector:()=>null}};
  app.window=app;app.storedMaps={};app.MAP_STORAGE='test-maps';app.localStorage={setItem(){}};
  runInNewContext(source.slice(source.indexOf('  function roleAssignments()'),source.indexOf('  function saveOpportunityPeople()')),app);
  runInNewContext(source.slice(source.indexOf('  window.paiCrmSetRole ='),source.indexOf('  window.paiCrmContactAction =')),app);
  assert.equal(app.roleAssignments()['Marcus Chen'],'Decision Maker');
  app.paiCrmSetRole('Marcus Chen','Champion');assert.equal(state.mapped['1-2'],'Marcus Chen');assert.equal(app.roleAssignments()['Marcus Chen'],'Champion');
  app.paiCrmSetRole('Marcus Chen','');assert.equal(Object.keys(state.mapped).length,0);assert.deepEqual(state.pool,['Marcus Chen']);
});
