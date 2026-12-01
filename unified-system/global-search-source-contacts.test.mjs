import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
const between=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const source=between('const PERSONAS=','function openProspectsJustAdded(');
function harness(){
  const nodes=new Map(),accounts=[{id:1,_p:{contactsN:0,verified:0,priority:'Nurture'}},{id:2,_p:{contactsN:0,verified:0,priority:'Monitor'}}];
  const ctx={S:{selection:new Set(),contactSelection:new Set(),pSel:new Set(),qualifiedNow:new Set(),chips:[],module:'discover',entity:'accounts'},CONTACTS:[{id:11,acct:1},{id:12,acct:1},{id:21,acct:2}],nodes,accounts,tasks:[],toasts:[],
    document:{getElementById:id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',focus(){}});return nodes.get(id);}},
    ic:()=>'',closePop(){},toast(message){ctx.toasts.push(message);},
    acctById:id=>accounts.find(a=>a.id===id),prospectize:a=>a._p,
    closeModal(){ctx.S.modal=null;nodes.get('overlays').innerHTML='';},clearSelection(){ctx.S.selection.clear();},
    clearContactSelection(){ctx.S.contactSelection.clear();},
    pClearSel(){ctx.S.pSel.clear();},renderPToolbar(){},renderPTable(){},renderProspects(){},
    enqueueTask(name,done,dur,ids){ctx.tasks.push({name,done,ids});},
    renderStrip(){},renderTable(){},renderToolbar(){},renderNav(){},pushEvt(){},setPinned(){},resultsStateId(){return 'results';}
  };
  vm.createContext(ctx);vm.runInContext(source,ctx);return ctx;
}
test('Global Search omits the header sourcing CTA; selection bar does not add one',()=>{
  const header=between('function renderResults(){','function renderToolbar(){');
  assert.match(header,/id="trkBtn"/);
  assert.doesNotMatch(header,/sourceContactsBtn|onclick="openSource\(\)"/);
  assert.doesNotMatch(between('function renderBulkBar(){','function openDiscoverBulkActions('),/openSource|Source contacts/);
});
test('empty selection does not open a modal or show a toast',()=>{
  const ctx=harness();ctx.openSource();assert.deepEqual(ctx.toasts,[]);assert.equal(ctx.S.modal,undefined);
});
test('contact selection resolves unique accounts and ignores inactive account selection',()=>{
  const ctx=harness();ctx.S.selection.add(2);ctx.S.entity='contacts';
  assert.equal(ctx.sourceSelectedAccountIds().length,0);
  ctx.S.contactSelection.add(11);ctx.S.contactSelection.add(12);
  assert.equal(JSON.stringify(ctx.sourceSelectedAccountIds()),'[1]');
  ctx.openSource();assert.match(ctx.nodes.get('overlays').innerHTML,/selected company/);
  ctx.proceedSource(true);assert.equal(ctx.accounts[0].inProspects,true);
  assert.equal(ctx.accounts[1].inProspects,undefined);assert.equal(ctx.S.contactSelection.size,0);assert.equal(ctx.S.selection.size,1);
});
test('modal defaults and persona selection enable Proceed without replacing controls',()=>{
  const ctx=harness();ctx.S.selection.add(1);ctx.openSource();
  const markup=ctx.nodes.get('overlays').innerHTML;
  assert.match(markup,/aria-modal="true"/);assert.match(markup,/id="sourceProceed" disabled/);
  assert.match(markup,/aria-label="Enrich email" checked/);assert.match(markup,/aria-label="Enrich phone"  onchange/);
  assert.match(markup,/Skip and qualify/);assert.match(markup,/Cancel/);
  ctx.chooseSourcePersona(1);assert.equal(ctx.nodes.get('sourceProceed').disabled,false);
  assert.match(ctx.nodes.get('sourcePersona').innerHTML,/CFO office/);
  assert.equal(ctx.nodes.get('overlays').innerHTML,markup);
});
test('stepper clamps to 1–10',()=>{
  const ctx=harness();ctx.adjustSourceCount(-20);assert.equal(ctx.nodes.get('sourcePerAccount').textContent,1);
  ctx.adjustSourceCount(20);assert.equal(ctx.nodes.get('sourcePerAccount').textContent,10);
});
test('enrichment keeps native checkbox behavior with shared visual styling',()=>{
  const ctx=harness();ctx.S.selection.add(1);ctx.openSource();
  const markup=ctx.nodes.get('overlays').innerHTML;
  assert.equal((markup.match(/class="us-checkbox" aria-hidden="true"/g)||[]).length,2);
  assert.equal((markup.match(/toggleAttribute\('data-checked',this.checked\)/g)||[]).length,2);
  assert.match(html,/input:focus-visible\+\.us-checkbox/);
  assert.match(html,/\.source-contacts-dialog \.field>\.lbl\{font-size:12px;font-weight:600;letter-spacing:normal;text-transform:none\}/);
});
test('Proceed validates persona, snapshots options and only qualifies selected accounts',()=>{
  const ctx=harness();ctx.S.selection.add(1);ctx.openSource();ctx.proceedSource(false);assert.equal(ctx.tasks.length,0);
  ctx.chooseSourcePersona(0);vm.runInContext('srcPer=4;srcEmail=false;srcPhone=true;',ctx);ctx.proceedSource(false);
  assert.equal(ctx.accounts[0].inProspects,true);assert.equal(ctx.accounts[1].inProspects,undefined);
  assert.equal(ctx.accounts[0]._p.sourcingRequest.enrichPhone,true);
  assert.match(ctx.tasks[0].name,/up to 4 contacts each · enrich phone/);assert.doesNotMatch(ctx.tasks[0].name,/enrich email/);
  vm.runInContext('srcPer=9;srcEmail=true;',ctx);ctx.tasks[0].done();
  assert.equal(ctx.accounts[0]._p.contactsN,4);assert.equal(ctx.accounts[0]._p.verified,0);
  assert.equal(ctx.S.selection.size,0);
});
test('Skip qualifies without a persona or sourcing task',()=>{
  const ctx=harness();ctx.S.selection.add(2);ctx.openSource();ctx.proceedSource(true);
  assert.equal(ctx.tasks.length,0);assert.equal(ctx.accounts[1].inProspects,true);
  assert.equal(ctx.accounts[1]._p.sourcingRequest,undefined);
});
test('all inline scripts parse',()=>{
  for(const [,script] of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(script.trim())new vm.Script(script);
});
test('Prospects reuses sourcing without resetting account metadata or Global Search selection',()=>{
  const ctx=harness();ctx.S.module='prospects';ctx.S.pSel.add(1);ctx.S.selection.add(2);
  ctx.accounts[0].inProspects=true;ctx.accounts[0].inSegment=true;ctx.accounts[0]._p.stage='Working';
  ctx.openSource();ctx.chooseSourcePersona(0);ctx.proceedSource(false);
  assert.equal(JSON.stringify(ctx.tasks[0].ids),'[1]');assert.equal(ctx.accounts[0]._p.stage,'Working');
  assert.equal(ctx.accounts[0].inSegment,true);assert.equal(ctx.S.pJustAdded,undefined);
  assert.equal(ctx.S.selection.size,1);assert.equal(ctx.S.pSel.size,0);
});
test('Prospects account actions mirror Global Search with sourcing only in header',()=>{
  const rows=between('function renderPTable(){','function pSegmentContacts(');
  assert.match(rows,/title="LinkedIn"/);assert.match(rows,/title="Website"/);assert.match(rows,/title="Add to segments"/);
  assert.doesNotMatch(rows,/openSourceContacts|title="Source contacts"/);
  const header=between('function renderProspectsHeader(){','function openProspectsHeaderActions(');
  assert.match(header,/Import<\/button><button[^\n]+id="pSourceContactsBtn"/);
  assert.match(header,/onclick="openSource\(\)"/);
  assert.doesNotMatch(between('function renderPBulk(){','function openProspectBulkActions('),/bulkSource/);
  assert.match(between('function openProspectRowSegment(','function openProspectSegments('),/ids:\[id\]/);
});
