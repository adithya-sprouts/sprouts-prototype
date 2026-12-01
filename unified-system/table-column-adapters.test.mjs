import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('./table-column-adapters.js',import.meta.url),'utf8');
function fixture(){
  const accounts=[{id:1,name:'Zeta',fit:95,revenue:140},{id:2,name:'Alpha',fit:52,revenue:15},{id:3,name:'Beta',fit:83,revenue:70}];
  const contacts=[{id:1,name:'Zoe',acct:1,title:'VP'},{id:2,name:'Amy',acct:2,title:'Director'},{id:3,name:'Ben',acct:3,title:'Manager'}];
  const c={window:{},Set,Map,Intl,Date,document:{querySelector:()=>null},S:{entity:'accounts',pView:'accounts',hidden:new Set(),pHidden:new Set(),pContactHidden:new Set(),sort:{col:'fit',dir:'desc'},pSort:{col:'fit',dir:'desc'}},PAPER_AI:{ai4View:'accounts',ai4HiddenAccounts:new Set(),ai4HiddenContacts:new Set()},COLS:{fit:['ICP fit'],revenue:['Revenue']},CCOLS:{title:['Job Title']},P_ACCOUNT_COLS:[['fit','ICP fit'],['contacts','Contacts']],P_CONTACT_COLS:[['account','Account']],PAI_AI4_ACCOUNT_COLUMNS:[['fit','ICP fit'],['pipeline','Pipeline']],PAI_AI4_CONTACT_COLUMNS:[['fit','ICP fit']],NL_FIELDS:{},acctById:id=>accounts.find(a=>a.id===id),prospectize:()=>({owner:['You']}),personaOf:()=>'',pLocationOf:()=>'',personaFitOf:()=>'',changedJobsOf:()=>'',liActivityOf:()=>'',lastActivityOf:()=>'',phoneOf:()=>'',scopedResults:()=>accounts,sortedResults:()=>accounts,personaContacts:()=>contacts,prospectFiltered:()=>accounts.map(a=>({a,p:{owner:['You'],contactsN:a.id}})),pContactList:()=>contacts,paiAI4Visible:()=>[{name:'A',fit:'94%',pipeline:'Proposal · $140K'},{name:'B',fit:'82%',pipeline:'Negotiation · $2M'},{name:'C',fit:'90%',pipeline:'Discovery · $85K'}]};
  for(const key of ['renderTable','renderToolbar','renderPTable','renderPToolbar','paperAI4RenderTable','openColumns','openPColumns','paiAI4Columns','openBulkMenu','askSavantFilter'])c[key]=()=>{};
  vm.createContext(c);vm.runInContext(source,c);return c;
}
const names=rows=>Array.from(rows,r=>r.name);
test('React visitor headers preserve required columns and use the shared anatomy',()=>{
  const ui=readFileSync(new URL('./website-visitors.jsx',import.meta.url),'utf8');
  assert.match(ui,/<DataColumnHead/);assert.match(ui,/required=\{c.required\}/);
  assert.match(ui,/if\(!COLUMNS.find\(c=>c.key===key\)\?\.required\)/);
});
test('account sorting uses all filtered records and clear restores source order',()=>{
  const c=fixture(),a=c.window.SproutsTableColumnAdapter({id:'grid'},null,'COMPANY');a.sortBy('asc');assert.deepEqual(names(c.sortedResults()),['Alpha','Beta','Zeta']);assert.equal(c.S.page,1);a.sortBy(null);assert.deepEqual(names(c.sortedResults()),['Zeta','Alpha','Beta']);
});
test('contact order is shared by rendering and page selection, independently of accounts',()=>{
  const c=fixture();c.S.entity='contacts';c.window.SproutsTableColumnAdapter({id:'grid'},null,'CONTACT NAME').sortBy('asc');assert.deepEqual(names(c.personaContacts()),['Amy','Ben','Zoe']);assert.deepEqual(names(c.sortedResults()),['Zeta','Alpha','Beta']);
});
test('prospect contact sort runs before pagination without changing records',()=>{
  const c=fixture();c.S.pView='contacts';c.window.SproutsTableColumnAdapter({id:'pgrid'},null,'CONTACT').sortBy('desc');assert.deepEqual(names(c.pContactList()),['Zoe','Ben','Amy']);assert.equal(c.S.pPage,1);
});
test('intelligence sorts percentages and currency by numeric values',()=>{
  const c=fixture();c.window.SproutsTableColumnAdapter({id:'paiAI4Table'},null,'ICP FIT').sortBy('asc');assert.deepEqual(names(c.paiAI4Visible()),['B','C','A']);c.window.SproutsTableColumnAdapter({id:'paiAI4Table'},null,'PIPELINE').sortBy('desc');assert.deepEqual(names(c.paiAI4Visible()),['B','A','C']);
});
test('hide uses native visibility state; identity stays required',()=>{
  const c=fixture();c.window.SproutsTableColumnAdapter({id:'pgrid'},null,'ICP FIT').hide();assert.ok(c.S.pHidden.has('fit'));assert.equal(c.window.SproutsTableColumnAdapter({id:'grid'},null,'COMPANY').required,true);c.S.entity='contacts';c.window.SproutsTableColumnAdapter({id:'grid'},null,'JOB TITLE').hide();assert.ok(c.S.contactHidden.has('title'));assert.equal(c.window.SproutsTableColumnAdapter({id:'grid'},null,'ACCOUNT NAME').required,true);
});
