import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';
const source=readFileSync(new URL('./account-intel-access.js',import.meta.url),'utf8');
test('relationship banner uses light semantic roles with explicit and system dark variants',()=>{
  const css=readFileSync(new URL('./account-intel-access.css',import.meta.url),'utf8');
  assert.match(css,/--intel-canvas:var\(--surface\);--intel-indigo:var\(--accent-soft\);--intel-ink:var\(--ink\)/);
  assert.match(css,/:root\[data-theme="dark"\] \.pai-intel-banner/);
  assert.match(css,/@media\(prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\) \.pai-intel-banner/);
  assert.match(css,/color:var\(--intel-action-ink\)/);
  assert.match(css,/background:var\(--intel-action-hover\)/);
});
function app(storage=new Map()){
  const c={PAPER_AI:{open:false,ai4Selected:new Set()},PAI_AI4_ACCOUNTS:[{name:'Philips',intel:'Ready'},{name:'HighRadius',intel:'Review'}],PAI_AI4_CONTACTS:[{name:'Anita Rao',account:'Philips',intel:'Ready'},{name:'Marije van Dijk',account:'HighRadius',intel:'Review'}],PAI_AI4_ENABLE:[{name:'Zomato',domain:'zomato.com'}],localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},document:{querySelector:()=>null,getElementById:()=>null},esc:String,ic:()=>'',closePaperAIOverlay:()=>{},closeModal:()=>{},paiToast:()=>{},renderPaperAIPage:()=>{},renderPaperAccountIntelligence:()=>{},paperAI4RenderTable:()=>{},paiAI01GenericRenderBase:()=>{},paiAI01CompanyProfileBase:()=>'',paiAI4ContactRows:()=>'',paperAIContactPerson:name=>({name,limitedProfile:false}),paperAIProfileFor:()=>({engagement:[],history:['Philips fixture']}),openPaperPersonDrawer:()=>{},paperAIContactSetView:()=>{},paiOpenFullContactRecord:()=>{},paiFullContactTab:()=>{},paiAI01Unlocked:()=>{},paiAI01OpenLock:()=>{},paperAICompanyProfile:()=>{},renderPaperAIGenericPage:()=>{},paiAI4CommitEnable:()=>{},paiOpenDrawer:d=>c.drawer=d};c.window=c;runInNewContext(source,c);return c;
}
test('access module parses',()=>assert.doesNotThrow(()=>new Script(source)));
test('account basic and unlocked states persist independently and strategic section can unlock',()=>{const storage=new Map(),c=app(storage);assert.equal(c.paiAccessAllowed('Philips'),true);assert.equal(c.paiAccessAllowed('Philips','strategic'),false);assert.equal(c.paiAccessAllowed('HighRadius'),false);c.paiAccessSet('strategic','Philips',true);assert.equal(c.paiAccessAllowed('Philips','strategic'),true);c.paiAccessSet('account','HighRadius',true);assert.equal(c.PAI_AI4_ACCOUNTS[1].intel,'Ready');assert.equal(app(storage).paiAccessAllowed('HighRadius'),true);c.paiAccessSet('account','Philips',false);assert.equal(c.paiAccessAllowed('Philips','strategic'),false)});
test('contacts have actual basic/unlocked states, independently previewable',()=>{const c=app();assert.equal(c.paiContactAccessAllowed({name:'Anita Rao',accountName:'Philips'}),true);assert.equal(c.paiContactAccessAllowed({name:'Marije van Dijk',accountName:'HighRadius'}),false);c.paiAccessSet('contact','HighRadius|Marije van Dijk',true);assert.equal(c.paiContactAccessAllowed({name:'Marije van Dijk',accountName:'HighRadius'}),true)});
test('enable selected accounts changes the demo record instead of only toasting',()=>{const c=app();c.PAPER_AI.ai4Selected=new Set(['HighRadius','Zomato']);c.paiAI4CommitEnable();assert.equal(c.paiAccessAllowed('HighRadius'),true);assert.equal(c.paiAccessAllowed('Zomato'),true);assert.equal(c.PAI_AI4_ACCOUNTS.length,3);assert.equal(c.PAPER_AI.ai4Selected.size,0)});
test('enabled additions and account status chips restore consistently after reload',()=>{const storage=new Map(),c=app(storage);c.PAPER_AI.ai4Selected.add('Zomato');c.paiAI4CommitEnable();c.paiAccessSet('account','Philips',false);const next=app(storage);assert.equal(next.PAI_AI4_ACCOUNTS.find(a=>a.name==='Philips').intel,'Review');assert.equal(next.PAI_AI4_ACCOUNTS.find(a=>a.name==='Zomato').intel,'Ready');assert.equal(next.PAI_AI4_ACCOUNTS.length,3)});
test('access layer leaves frozen page bodies, profiles, and tab catalogues untouched',()=>{
  assert.doesNotMatch(source,/body\.innerHTML|priorities\.innerHTML|paperAIProfileFor\s*=|paperAIContactPerson\s*=|genericEngagement|lockMarkup/);
  assert.doesNotMatch(source,/querySelector\('\.pai-tabs'\)\.innerHTML/);
  assert.match(source,/paperAICompanyProfile = paiAI01CompanyProfileBase/);
});
test('locked tabs open an access preview without replacing page contents',()=>{
  assert.match(source,/function guardTab/);
  assert.match(source,/event\.preventDefault\(\); event\.stopPropagation\(\)/);
  assert.match(source,/paiAccessPreview\(key, kind\)/);
  assert.match(source,/\^\(Signals\|Potential opportunities\|Warm intro paths\)/);
});
test('Paper hero has distinct locked and unlocked states without invented counts or credit costs',()=>{
  const c=app(), locked=c.paiAccessHero('HighRadius'), ready=c.paiAccessHero('Philips');
  assert.match(locked,/Reveal the people and paths behind HighRadius/);
  assert.match(locked,/Run Deep Intelligence/);
  assert.match(ready,/Deep Intelligence for Philips is unlocked/);
  assert.match(ready,/Refresh intelligence/);
  assert.match(locked,/Illustrative relationship map/);
  assert.match(ready,/no credits used/);
  assert.doesNotMatch(ready,/12 people|1K credits|Last run 2h/);
});
test('run and refresh are explicit local previews; only confirmed action enables the record',()=>{
  const storage=new Map(),c=app(storage);
  c.paiAccessPreview('HighRadius');
  assert.equal(c.paiAccessAllowed('HighRadius'),false);
  assert.match(c.drawer.body,/No credits are deducted/);
  assert.match(c.drawer.footer,/Unlock preview/);
  c.paiAccessRunPreview('HighRadius');
  assert.equal(c.paiAccessAllowed('HighRadius'),true);
  assert.match(app(storage).paiAccessHero('HighRadius'),/Preview refreshed/);
  c.paiAccessPreview('HighRadius','account',true);
  assert.match(c.drawer.body,/does not generate new research/);
  assert.match(c.drawer.footer,/Refresh preview/);
});
test('contact hero scopes access to the account and does not disclose locked portraits',()=>{
  const c=app(),html=c.paiAccessHero('Marije van Dijk','contact',false,'HighRadius|Marije van Dijk');
  assert.match(html,/See the context behind Marije van Dijk/);
  assert.match(html,/HighRadius%7CMarije%20van%20Dijk/);
  assert.doesNotMatch(html,/<img|pai-intel-art/);
});
test('lock navigation uses a hidden icon and explicit accessible state, not a pseudo-element label',()=>{
  assert.match(source,/aria-label', label \+ \(locked \? ' · Locked'/);
  assert.match(source,/pai-access-tab-lock" aria-hidden="true/);
});
test('cancelling an access preview returns to the same contact without changing access',()=>{
  const c=app();let returned;
  c.openPaperPersonDrawer=(...args)=>{returned=args};
  c.document.querySelector=selector=>selector==='.pai-access-dialog'?{}:null;
  c.PAPER_AI.accessContact={name:'Marije van Dijk',view:'warm',context:'intelligence-list',full:false};
  c.closePaperAIOverlay();
  assert.deepEqual(Array.from(returned),['Marije van Dijk','warm','intelligence-list']);
  assert.equal(c.PAPER_AI.accessContact,null);
  assert.equal(c.paiContactAccessAllowed({name:'Marije van Dijk',accountName:'HighRadius'}),false);
});
test('section unlock reconciles account list status with account access',()=>{
  const c=app();c.paiAccessSet('account','Philips',false);c.paiAccessSet('strategic','Philips',true);
  assert.equal(c.PAI_AI4_ACCOUNTS[0].intel,'Ready');assert.equal(c.paiAccessAllowed('Philips'),true);
});
test('list drawer access honors existing runs, persists, and never rerenders full pages',()=>{
  const storage=new Map(),c=app(storage);c.S={diDone:new Set([19])};
  let renders=0;c.renderPaperAIPage=()=>renders++;c.closePaperAIOverlay=()=>renders++;
  const account={id:19,name:'HighRadius'};
  assert.equal(c.paiAccessForAccountRecord(account),true);
  c.paiAccessSetAccountPreview(account.name,false);
  assert.equal(c.paiAccessForAccountRecord(account),false);
  c.paiAccessSetAccountPreview(account.name,true);
  const next=app(storage);next.S={diDone:new Set()};
  assert.equal(next.paiAccessForAccountRecord(account),true);
  assert.equal(renders,0);
});
