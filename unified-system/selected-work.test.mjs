import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {seed,emptyData,normalizeSaved,records,connectedDomains,scoreBreakdown,classifyPage,BUYING_STAGES} from './visitors-model.mjs';
const accounts=Array.from({length:24},(_,i)=>({id:i+1,name:'Account '+i,domain:'account'+i+'.com',fit:80}));
const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
const ui=readFileSync(new URL('./website-visitors.jsx',import.meta.url),'utf8');
test('first-time use starts disconnected, not with fabricated connected domains',()=>{
 const data=normalizeSaved(null,accounts);assert.equal(connectedDomains(data).length,0);assert.deepEqual(records(data),[]);assert.equal(data.pages.length,0);
});
test('archived or unverified domains do not leak visitor history; paused verified sites retain history',()=>{
 const data=seed(accounts);data.domains.forEach(d=>d.verified=false);assert.equal(records(data).length,0);
 data.domains[0].verified=true;data.domains[0].tracking=false;assert.ok(records(data).length>0);
 data.domains[0].archived=true;assert.equal(records(data).length,0);
});
test('scores explain the exact existing formula, including cap, rounding and suppression',()=>{
 assert.deepEqual(scoreBreakdown(2,3,90),{behavior:14,intent:9,fit:22.5,raw:45.5,blocked:false,total:46,pages:3,sessions:2});
 assert.equal(scoreBreakdown(20,20,100).total,100);
 assert.equal(scoreBreakdown(3,0,100).total,0);assert.equal(scoreBreakdown(3,4,100,true).total,0);
});
test('recommendations stay out of intent until classification and persist after reload',()=>{
 const data=seed(accounts),page=data.pages.find(p=>p.recommendedStage==='Decide');
 data.visitors=[{...data.visitors[0],events:[{...data.visitors[0].events[0],pageIds:[page.id]}]}];
 let row=records(data)[0];assert.equal(row.score,0);assert.equal(row.stage,'Unclassified');
 assert.ok(classifyPage(page,'Decide'));row=records(data)[0];assert.equal(row.stage,'Decide');assert.ok(row.score>0);
 const restored=normalizeSaved(JSON.parse(JSON.stringify(data)),accounts);assert.equal(restored.pages.find(p=>p.id===page.id).recommendedStage,null);assert.equal(records(restored)[0].score,row.score);
 assert.equal(classifyPage(page,'Not a stage'),false);page.archived=true;assert.equal(classifyPage(page,'Discover'),false);
});
test('legacy confirmed classifications are retained',()=>{
 const data=seed(accounts);data.pages.forEach(p=>{p.stage='Evaluate';delete p.recommendedStage});
 assert.ok(normalizeSaved(data,accounts).pages.every(p=>p.stage==='Evaluate'&&!p.recommendedStage));
});
test('three boards retain a separate unclassified review list and keyboard equivalent',()=>{
 assert.equal(BUYING_STAGES.length,3);assert.match(ui,/BUYING_STAGES.map\(stage/);assert.match(ui,/onDrop=/);assert.match(ui,/stageMenu/);assert.match(ui,/wv-unclassified-list/);
});
test('all dependent Visitors screens are gated on a connection',()=>{
 for(const name of ['Overview','Visitors','Pages','Automations'])assert.ok(ui.includes("hasConnectedSite && tab === '"+name+"'"));
 assert.ok(ui.includes("hasConnectedSite && ['Topics', 'Products'].includes(tab)"));
 assert.match(ui,/Connect website/);assert.match(ui,/Explain score/);
});
test('owner reuses the organization roster picker, preserving legacy saved owners',()=>{
 const segments=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
 assert.match(segments,/bridge.owners/);assert.match(segments,/<Field label="Owner"><OwnerPicker value={draft.owner} owners={owners}/);assert.match(html,/owners:\(\)=>OWNERS.map/);
});
const fn=name=>html.split('\n').find(l=>l.startsWith('function '+name+'('));
function searchContext(){
 let current={accounts:[{id:1}],people:[{id:10,acct:1}]},active=true;
 const context={S:{chips:[{dim:'segment',v:'s'}],persona:null},window:{SproutsSegments:{list:()=>active?[{id:'s',name:'Live audience'}]:[],members:()=>current}},DIMS:{country:{test:(a,v)=>a.country===v}},CONTACTS:[{id:10,acct:1},{id:11,acct:1},{id:20,acct:2}],personaMatchesContact:()=>true,nlTest:()=>true};
 runInNewContext(['globalSegmentMembers','globalSegmentName','applyChips','contactsFor','personaContacts'].map(fn).join('\n'),context);
 return {context,setMembers:v=>current=v,archive:()=>active=false};
}
test('segment search recalculates current members, composes and never includes blocklisted accounts',()=>{
 const {context:c,setMembers}=searchContext(),list=[{id:1,country:'US'},{id:2,country:'UK'},{id:3,excluded:true}];
 assert.equal(c.applyChips(list)[0].id,1);setMembers({accounts:[{id:2},{id:3}],people:[]});assert.deepEqual(Array.from(c.applyChips(list),x=>x.id),[2]);
 c.S.chips.push({dim:'country',v:'US'});assert.equal(c.applyChips(list).length,0);c.S.chips=[];assert.equal(c.applyChips(list).length,2);
});
test('contacts are exact segment members; archived or missing segment fails closed',()=>{
 const {context:c,archive}=searchContext();
 assert.deepEqual(Array.from(c.personaContacts([{id:1}]),x=>x.id),[10]);
 archive();assert.equal(c.applyChips([{id:1}]).length,0);assert.equal(c.personaContacts([{id:1}]).length,0);assert.equal(c.globalSegmentName('s'),'Unavailable segment');
});
test('View as search stores a live ID, not a captured member list',()=>{
 const line=html.split('\n').find(l=>l.trim().startsWith('openSearch:seg=>'));
 assert.match(line,/dim:'segment',v:seg.id/);assert.doesNotMatch(line,/memberIds|snapshot/);
});
test('prototype has no accidental executable text after its HTML document',()=>{
 assert.equal(html.slice(html.lastIndexOf('</html>')+7).trim(),'');
 const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
 assert.match(scripts,/segment:\{label:'Segment'/);assert.match(scripts,/function openGlobalSegmentFilter/);
});
test('sessions containing only pending recommendations do not boost Behavior',()=>{
 const data=seed(accounts),pending=data.pages.find(p=>p.recommendedStage),confirmed=data.pages.find(p=>!p.recommendedStage&&p.stage==='Decide');
 const event=data.visitors[0].events[0];
 data.visitors=[{...data.visitors[0],events:[{...event,pageIds:[confirmed.id]}]}];
 const before=records(data)[0].score;
 data.visitors[0].events.push({...event,id:'pending-only',pageIds:[pending.id]});
 const after=records(data)[0];assert.equal(after.sessions,2);assert.equal(after.score,before);assert.equal(after.scoreDetails.sessions,1);
});
