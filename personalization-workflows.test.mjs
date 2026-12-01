import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';
const source=readFileSync(new URL('./personalization-workflows.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
function fixture(storage=new Map()){
  const messages=[], elements={overlays:{innerHTML:'',dataset:{}}};
  const state={icpKind:'account',icpCustoms:{account:[],persona:[]},icpDraftRules:[],icpDraftName:'',selectedVoice:'nia',intentDraft:[]};
  const ctx={PZ2:state,PZ_ICP_DATA:{account:{name:'Sprouts Recommended ICP',custom:[['North America enterprise','4.6K','3 days ago'],['Payments expansion','2.1K','12 days ago']]},persona:{custom:[]}},PZ_VOICES:[{id:'nia',name:'Nia',sub:'Operators',summary:'Plain language',sample:'Hello, team.'}],PZ_ENGAGEMENT_MODEL:[{id:'website',active:true,weight:100}],PZ_INTENT_TOPICS:[],localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},document:{getElementById:id=>elements[id],querySelector:()=>null},S:{},goModule:name=>ctx.route=name,esc:v=>String(v),ic:()=>'',toast:msg=>messages.push(msg),pzeRefreshWorkspace:()=>{},pzeOpenIcpCreate:()=>{},pzeStartTunedIcpCopy:()=>{},pzeRecommendedIsActive:()=>true,renderPzeIcpCreate:()=> 'Create Account ICP Save &amp; activate',pzeIcpManagedStatus:(kind,name,index)=>state.icpStatuses?.[`${kind}:${name}`]||(index===1?'Inactive':'Active'),openPzeIntentLibrary:()=>{},pzeToggleIntentTopic:()=>ctx.topicToggled=true,pzeAddSuggestedIntentTopic:()=>ctx.topicAdded=true,pzeSetEngagementWeight:()=>{},renderPzeEngagement:()=>'',requestAnimationFrame:()=>{}};
  state.icpWeights={Industry:'High'};
  ctx.pzeStartIcpPropagation=name=>ctx.propagated=name;
  ctx.pzeSetIcpView=view=>state.icpView=view;
  ctx.pzeSetIcpWeight=(rule,weight)=>state.icpWeights[rule]=weight;
  ctx.PZ_ICP_TUNE={account:{Recommended:[['Industry','B2B']],Company:[['Funding','Series B+']]},persona:{Recommended:[['Function','Finance']]}};
  ctx.PZ_ICP_DATA.account.label='Account ICP';
  ctx.window=ctx;runInNewContext(source,ctx);return {ctx,state,messages,elements};
}
test('workflow module parses and full-width shell uses reference controls',()=>{
  new Script(source);assert.match(html,/class="res-head pze-page-head"/);assert.match(html,/class="res-tools pze-topbar"/);assert.match(html,/class="seg pze-primary-tabs"/);
  const area=html.slice(html.indexOf('function renderPzeAreaTabs()'),html.indexOf('function pzeAreaKeydown('));
  assert.doesNotMatch(area,/pze-area-tab/);
});
test('Personalization sections use horizontal reference tabs with keyboard navigation',()=>{
  const nav=html.slice(html.indexOf('function renderPzeNav()'),html.indexOf('function renderPzeContent()'));
  assert.match(nav,/res-tools pze-section-bar/);assert.match(nav,/seg pze-section-tabs/);
  assert.doesNotMatch(nav,/product-vertical-subtabs/);assert.match(nav,/role="tablist"/);assert.match(nav,/aria-controls="pze-panel"/);
  assert.match(nav,/ArrowLeft.*ArrowRight.*Home.*End/);
  assert.match(html,/#app \.pze-workspace \.pze-shell\{display:flex;flex-direction:column/);
});
test('Duplicate retains a custom ICP definition and leaves original intact',()=>{
  const {ctx,state}=fixture();state.icpCustoms.account=[['Custom target','2 criteria','Today',[['Industry','Commerce','Required']]]];
  ctx.pzeEditManagedIcp('account','Custom target',true);assert.equal(state.icpDraftName,'Custom target copy');assert.equal(state.icpDraftRules[0].value,'Commerce');assert.equal(state.icpDraftRules[0].weight,'mandatory-high');assert.equal(state.icpDraftFilter,'');assert.equal(state.icpEditingName,null);
  ctx.pzeCreateIcp();assert.equal(state.icpCustoms.account.length,2);assert.equal(state.icpStatuses['account:Custom target copy'],'Active');
});
test('Edit updates one ICP, preserving its inactive status',()=>{
  const {ctx,state}=fixture();ctx.pzeEditManagedIcp('account','Payments expansion',false);state.icpDraftName='Payments focus';ctx.pzeCreateIcp();
  assert.equal(ctx.PZ_ICP_DATA.account.custom[1][0],'Payments focus');assert.equal(state.icpStatuses['account:Payments focus'],'Inactive');assert.equal(state.icpCustoms.account.length,0);
});
test('Tuned copies retain additional criteria and cancel does not alter the recommendation',()=>{
  const {ctx,state}=fixture();ctx.pzeSetIcpView('tune');ctx.pzeSetIcpWeight('Funding','Required');ctx.pzeStartTunedIcpCopy();
  assert.equal(state.icpDraftRules.length,2);assert.equal(state.icpDraftRules.find(item=>item.rule==='Funding').weight,'Required');
  ctx.pzeSetIcpView('overview');ctx.pzeSetIcpView('tune');ctx.pzeStartTunedIcpCopy();assert.equal(state.icpDraftRules.length,1);
});
test('tuning saves priorities on the same recommended ICP and Cancel discards drafts',()=>{
  const storage=new Map(),{ctx,state,messages}=fixture(storage);
  ctx.pzeSetIcpView('tune');ctx.pzeSetIcpWeight('Industry','Low');
  ctx.pzeSetIcpView('overview');assert.equal(state.icpWeights.Industry,'High');
  ctx.pzeSetIcpView('tune');ctx.pzeSetIcpWeight('Industry','Medium');
  ctx.pzeSaveRecommendedIcpWeights();
  assert.equal(state.icpView,'overview');assert.equal(state.icpWeights.Industry,'Medium');
  assert.equal(state.icpCustoms.account.length,0);assert.equal(ctx.propagated,'Sprouts Recommended ICP');
  assert.match(messages.at(-1),/weights saved/);
  ctx.pzeSetIcpView('tune');assert.equal(state.icpWeights.Industry,'Medium');
  assert.equal(fixture(storage).state.icpWeights.Industry,'Medium');
});
test('recommended and manual ICP controls retain their distinct actions',()=>{
  const actions=html.slice(html.lastIndexOf('function pzeOpenIcpActions('),html.indexOf('function pzeIcpStatusKey('));
  assert.match(actions,/Create duplicate/i);assert.doesNotMatch(actions,/Tune a copy|Create from recommendation/);
  const managed=html.slice(html.indexOf('function pzeOpenManagedIcpActions('),html.indexOf('function pzeFilterManagedIcps('));
  assert.match(managed,/Edit ICP/);assert.match(managed,/Duplicate/i);assert.doesNotMatch(managed,/Tune definition/);
  const tune=html.slice(html.indexOf('function pzeUnifiedIcpTune('),html.indexOf('function pzeStartTunedIcpCopy('));
  assert.match(tune,/pzeSaveRecommendedIcpWeights\(\)\">Save changes/);
  assert.doesNotMatch(tune,/Continue as new ICP|tuned copy/);
});
test('Mandatory Low keeps an account at Low fit and wins over Mandatory High',()=>{
  const scoring=html.slice(html.indexOf('function icpFitTier('),html.indexOf('function personaIcpScore('));
  const ctx={PZ2:{icpCustoms:{account:[['Target','','',[]]]},icpDefinitionEdits:{'account:Target':[['Location','United States','mandatory-high'],['Industry','FinTech','mandatory-low']]}},PZ_ICP_DATA:{account:{name:'Recommended'}}};
  runInNewContext(`${scoring};this.score=accountIcpScore;this.tier=icpFitTier`,ctx);
  const account={fit:80,country:'United States',industry:'FinTech',sub:'',name:'Example',empCount:1000,revenue:100,techs:[]};
  assert.equal(ctx.score(account,'Target'),55);
  assert.equal(ctx.tier(ctx.score(account,'Target')),'Low');
  ctx.PZ2.icpDefinitionEdits['account:Target']=[['Location','United States','mandatory-high']];
  assert.equal(ctx.score(account,'Target'),90);
});
test('Duplicate names and empty definitions cannot be saved',()=>{
  const {ctx,state,messages}=fixture();state.icpDraftName='North America enterprise';state.icpDraftRules=[{rule:'Industry',value:'Commerce',weight:'High'}];ctx.pzeCreateIcp();assert.match(messages.at(-1),/already exists/);assert.equal(state.icpCustoms.account.length,0);
  state.icpDraftName='New';state.icpDraftRules=[];ctx.pzeCreateIcp();assert.match(messages.at(-1),/at least one criterion/);
});
test('Creating several ICPs never marks the second one inactive by list index',()=>{
  const {ctx,state}=fixture();for(const name of ['One','Two']){state.icpDraftName=name;state.icpDraftRules=[{rule:'Industry',value:'Commerce',weight:'High'}];ctx.pzeCreateIcp();}
  assert.equal(state.icpStatuses['account:One'],'Active');assert.equal(state.icpStatuses['account:Two'],'Active');
});
test('Writing Style Preview shows the actual selected principles and sample',()=>{
  const {ctx,elements}=fixture();ctx.pzePreviewWritingStyle();assert.match(elements.overlays.innerHTML,/Plain language/);assert.match(elements.overlays.innerHTML,/Hello, team/);assert.match(elements.overlays.innerHTML,/role="dialog"/);
});
test('Intent topic selection and suggested additions enforce 50 slots',()=>{
  const {ctx,state}=fixture();state.intentDraft=Array.from({length:50},(_,i)=>'Topic '+i);ctx.pzeToggleIntentTopic('Extra',{});assert.equal(ctx.topicToggled,undefined);
  ctx.pzeToggleIntentTopic('Topic 0',{});assert.equal(ctx.topicToggled,true);ctx.PZ_INTENT_TOPICS=Array(50).fill({});ctx.pzeAddSuggestedIntentTopic('Extra');assert.equal(ctx.topicAdded,undefined);
});
test('The only enabled engagement source retains the full 100% weight',()=>{
  const {ctx}=fixture();ctx.pzeSetEngagementWeight('website',40);assert.equal(ctx.PZ_ENGAGEMENT_MODEL[0].weight,100);
});
test('Engagement downstream action navigates to actual Prospects',()=>{
  const {ctx}=fixture();ctx.S.pView='segments';ctx.pzeGoToProspects();assert.equal(ctx.S.pView,'accounts');assert.equal(ctx.route,'prospects');
});
test('ICP builder does not fabricate multi-million match estimates from rule count',()=>{
  const create=html.slice(html.indexOf('function renderPzeIcpCreate'),html.indexOf('const PZ_ICP_SIGNAL_ICONS'));
  assert.doesNotMatch(create,/2\.7-PZ2|Math\.max\(\.3/);assert.match(create,/criteria.*selected/);
});
test('saving an active ICP starts propagation, while inactive edits do not',()=>{
  const {ctx,state}=fixture();ctx.pzeEditManagedIcp('account','North America enterprise',false);ctx.pzeCreateIcp();assert.equal(ctx.propagated,'North America enterprise');
  ctx.propagated=null;ctx.pzeEditManagedIcp('account','Payments expansion',false);ctx.pzeCreateIcp();assert.equal(ctx.propagated,null);
});
