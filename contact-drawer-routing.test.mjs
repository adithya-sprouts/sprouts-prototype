import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('function openUnifiedContactDrawer('),html.indexOf('function openRosterContactDrawer('));
test('Global Search and Prospects rows share the approved contact drawer',()=>{
  assert.match(html,/onclick="openUnifiedContactDrawer\(\$\{c.id\}\)"/);
  assert.match(html,/onclick="openUnifiedContactDrawer\(\$\{cn.id\}\)"/);
  assert.match(html,/function openContactOverview\(contactId\)\{ return openUnifiedContactDrawer\(contactId\); \}/);
  assert.doesNotMatch(html,/class="drawer contact-overview"/);
});
test('ID-based routing preserves the selected company even for duplicate names',()=>{
  const calls=[],state={CONTACTS:[{id:1,acct:10,name:'Same Name',title:'Director',email:'s***@one.test',verified:false},{id:2,acct:20,name:'Same Name',title:'VP',email:'s***@two.test',verified:false}],PAPER_AI:{},acctById:id=>({name:id===10?'One':'Two'}),personaOf:()=> 'Champion',phoneOf:()=> 'Not available',lastActivityOf:()=> 'No recent activity',pLocationOf:()=> 'Not available',openPaperPersonDrawer:(...args)=>calls.push(args)};
  runInNewContext(source+';openUnifiedContactDrawer(1);openUnifiedContactDrawer(2);',state);
  assert.equal(state.PAPER_AI.externalContact.accountName,'Two');
  assert.equal(state.PAPER_AI.externalContact.sourceContactId,2);
  assert.equal(state.PAPER_AI.externalContact.email,'s***@two.test');
  assert.equal(state.PAPER_AI.externalContact.phone,'Not enriched');
  assert.equal(state.PAPER_AI.externalContact.limitedProfile,true);
  assert.equal(calls.length,2);
  runInNewContext('openUnifiedContactDrawer(999)',state);assert.equal(calls.length,2);
});
test('list contacts never inherit a same-name demo profile',()=>{
  const profileSource=html.slice(html.indexOf('function paperAIProfileFor('),html.indexOf('Object.assign(PAI_BRAND_DOMAINS',html.indexOf('function paperAIProfileFor(')));
  const state={paperAICurrentRoleDates:()=> 'Dates unavailable',PAI_CONTACT_PROFILE:{'Same Name':{opportunities:['wrong company']}},person:{sourceContactId:2,limitedProfile:true,name:'Same Name',title:'VP',accountName:'Two',dept:'Sales'}};
  const profile=runInNewContext(profileSource+';paperAIProfileFor(person)',state);
  assert.match(profile.about,/at Two/);assert.equal(profile.opportunities.length,0);assert.equal(profile.history[0].company,'Two');
});
test('segment names open profiles while journey-status controls keep their workflow',()=>{
  const jsx=readFileSync(new URL('./unified-system/segments.jsx',import.meta.url),'utf8');
  assert.match(jsx,/className="sx-record-link" onClick=\{\(\)=>bridge.openRecord\(r.id,kind\)\}/);
  assert.match(jsx,/className="sx-journey-status-link"[^\n]+onClick=\{\(\)=>setJourneyId\(r.id\)\}/);
  assert.match(html,/openRecord:\(id,kind\)=>kind==='people'\?openUnifiedContactDrawer\(id\):openDrawer\(id\)/);
});
test('account People links use the shared drawer without replacing row actions',()=>{
  assert.match(html,/class="ppl-contact-open" onclick="openUnifiedContactDrawer/);
  assert.match(html,/onclick="openRosterContactDrawer\(\$\{aid\},\$\{inlineArg\(x.name\)\}\)"/);
  assert.match(html,/class="people-contact-actions" onclick="event.stopPropagation\(\)"/);
});
test('roster contacts preserve identity and missing portraits instead of borrowing a demo person',()=>{
  const rosterSource=html.slice(html.indexOf('function openRosterContactDrawer('),html.indexOf('function paiContactProfileHeader('));
  const state={PAPER_AI:{},acctById:id=>({id,name:'Example',hq:'London'}),rosterFor:()=>[{name:"Sam O'Brien",title:'VP Sales',contactPersona:'Champion',icp:88}],peopleProfileHoverHide:()=>{},openPaperPersonDrawer:(name)=>{state.opened=name;}};
  runInNewContext(rosterSource+`;openRosterContactDrawer(42,"Sam O'Brien")`,state);
  assert.equal(state.opened,"Sam O'Brien");assert.equal(state.PAPER_AI.externalContact.accountName,'Example');assert.equal(state.PAPER_AI.externalContact.photo,'');assert.equal(state.PAPER_AI.externalContact.email,'—');
});
test('shared drawer follow-through uses source company and original module',()=>{
  assert.match(html,/Prototype draft based on the contact’s role and company/);
  assert.match(html,/esc\(listContact.accountName\)/);
  assert.match(html,/function paiBackFromContactRecord\(\)\{if\(S.module==='discover'\)return renderResults\(\);if\(S.module==='prospects'\)return renderProspects\(\);renderPaperAIPage\(\);\}/);
});

test('AI portfolio contacts route by both name and company, not a placeholder toast',()=>{
  const source=html.slice(html.indexOf('function paiOpenPortfolioContact('),html.indexOf('function paiAI4ContactRows('));
  const calls=[],state={PAPER_AI:{},PAI_AI4_CONTACTS:[{name:'Priya',account:'Atlassian',title:'Director',fit:'91%',email:'priya@atlassian.com'}],PAI_CONTACTS:[{name:'Priya',accountName:'Philips'}],openPaperPersonDrawer:(...args)=>calls.push(args)};
  runInNewContext(source+`;paiOpenPortfolioContact('Priya','Atlassian');paiOpenPortfolioContact('Priya','Wrong');`,state);
  assert.equal(calls.length,1);assert.equal(calls[0][2],'portfolio');
  assert.equal(state.PAPER_AI.externalContact.accountName,'Atlassian');
  assert.equal(state.PAPER_AI.externalContact.limitedProfile,true);
  assert.equal(state.PAPER_AI.externalContact.verified,false);
  assert.match(html,/onclick="paiOpenPortfolioContact/);
  assert.doesNotMatch(html,/contact profile opened\./);
});

test('AI fixture identity cannot be shadowed by a stale list record',()=>{
  const source=html.slice(html.indexOf('function paperAIContactPerson('),html.indexOf('function openUnifiedContactDrawer('));
  const fixture={name:'Priya',title:'Philips role'},external={name:'Priya',title:'Atlassian role'};
  const state={PAPER_AI:{externalContact:external},PAI_CONTACTS:[fixture],PAI_SUGGESTED:[],PAI_ORG_CONTACTS:[],PAI_ORG_MORE_CONTACTS:[],PAI_REL_NETWORK_CONTACTS:[],PAI_REL_NETWORK_MORE:[],PAI_REL_LEADERSHIP:[]};
  const lookup=runInNewContext(source+';paperAIContactPerson',state);
  assert.equal(lookup('Priya').title,'Philips role');
  assert.equal(lookup('Priya','portfolio').title,'Atlassian role');
  assert.equal(lookup('Priya','external').title,'Atlassian role');
  assert.equal(lookup('Unknown').photo,'');
});

test('opportunity contact profiles reuse the approved header while mapping remains explicit',()=>{
  const opportunity=readFileSync(new URL('./opportunity-contacts-v2.js',import.meta.url),'utf8');
  const opener=opportunity.slice(opportunity.indexOf('window.paiCrmOpenContact ='),opportunity.indexOf('const standardContactSetView'));
  assert.match(opener,/openPaperPersonDrawer\(name, 'overview', 'opportunity'\)/);
  assert.doesNotMatch(opener,/actions\.innerHTML|pai-contact-profile-actions/);
  assert.match(opener,/PAPER_AI.externalContact = null/);
  const cards=html.slice(html.indexOf('function paiCrmContactCards('),html.indexOf('function paiCrmContactSearch('));
  assert.match(cards,/onclick="paiCrmOpenContact/);
  assert.match(cards,/onclick="paiCrmAdd/);
  assert.match(cards,/onclick="paiCrmCheck/);
  assert.match(html,/if\(name\)paiCrmOpenContact\(name\)/);
  assert.match(html,/onclick="paiOpenFormerColleague/);
  assert.match(html,/class="pai-suggested-profile" onclick="openPaperPersonDrawer/);
});
