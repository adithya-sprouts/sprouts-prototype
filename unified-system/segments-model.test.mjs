import test from 'node:test';
import assert from 'node:assert/strict';
import {blankSegment,manualSegment,rule,validRule,membership,matchesRule,matchesRules,addMembers,removeMembers,statusFor,enrollmentGate,csvText,draftMessages,DEFAULT_CAMPAIGNS,sampleRecency,sourceContactsDemo,websiteVisitorLifecycleDemo} from './segments-model.mjs';
const accounts=[{id:1,name:'A',fit:90,eng:'High',industry:'FinTech',source:'Global Search'},{id:2,name:'B',fit:70,eng:'Low',industry:'Software',source:'Uploaded list'},{id:3,name:'C',fit:95,eng:'High',excluded:true},{id:4,name:'D',fit:96,eng:'High'}];
const contacts=[{id:11,acct:1,name:'Ada One',dept:'Finance',verified:true},{id:12,acct:1,name:'Ben Two',dept:'Sales',verified:false},{id:21,acct:2,name:'Cia Three',dept:'Finance',verified:true}];
const dynamic=()=>({...blankSegment(),accountRules:[rule('fit',85,'gte')]});
test('sample segments receive distinct, stable update times for visible recency sorting',()=>{
  const rows=sampleRecency([{id:'a'},{id:'b'},{id:'c'}],1_000_000);
  assert.deepEqual(rows.map(row=>row.updatedAt),[100_000, -9_800_000, -31_400_000]);
});
test('source-contacts demo has account context but intentionally contains no people',()=>{
  const segment=sourceContactsDemo(accounts,1_000_000),members=membership(segment,accounts,contacts);
  assert.equal(segment.id,'source-contacts-demo');assert.equal(segment.mode,'static');assert.equal(segment.autoPeople,false);
  assert.ok(members.accounts.length>0);assert.equal(members.people.length,0);
});
test('Website visitors has a local-only lifecycle mix for campaign-state review',()=>{
  const manyContacts=Array.from({length:128},(_,index)=>({id:index+1,acct:1,name:`Person ${index+1}`,email:`person${index+1}@example.com`,verified:true}));
  const visitor={...blankSegment(),id:'website-visitors',mode:'static',autoPeople:false,accountIds:[1],contactIds:manyContacts.map(person=>person.id)};
  const [segment]=websiteVisitorLifecycleDemo([visitor],[accounts[0]],manyContacts,DEFAULT_CAMPAIGNS);
  assert.equal(segment.campaignId,'visitor');
  assert.equal(statusFor(segment,1),'No drafts');
  assert.equal(statusFor(segment,17),'Awaiting approval');
  assert.equal(statusFor(segment,33),'Ready to enroll');
  assert.equal(statusFor(segment,49),'Queued (demo)');
  assert.equal(statusFor(segment,57),'In sequence');
  assert.equal(statusFor(segment,73),'Replied');
  assert.equal(statusFor(segment,105),'Paused (demo)');
});
test('new segment sources are explicit, unique and do not populate description',()=>{const s=blankSegment(['CRM','Global Search','CRM',null]);assert.deepEqual(s.sources,['CRM','Global Search']);assert.equal(s.description,'');assert.deepEqual(s.exclusions,{blocklist:true,customers:true,opportunities:true,campaigns:false});});
test('static conversion freezes current accounts and contacts without mutating the original',()=>{const s=dynamic(),before=JSON.stringify(s),fixed=manualSegment(s,accounts,contacts);assert.equal(JSON.stringify(s),before);assert.equal(fixed.autoPeople,false);assert.deepEqual(fixed.accountIds,[1,4]);assert.deepEqual(fixed.contactIds,[11,12]);const extra=[...contacts,{id:99,acct:1,name:'New contact'}];assert.deepEqual(membership(fixed,accounts,extra).people.map(c=>c.id),[11,12]);});
test('new static audience is manual and exclusions still protect additions',()=>{const fixed=manualSegment(blankSegment(),accounts,contacts);const next=addMembers(fixed,'accounts',[1,3],accounts,contacts);assert.deepEqual(membership(next,accounts,contacts).accounts.map(a=>a.id),[1]);assert.deepEqual(membership(next,accounts,contacts).people,[]);});
test('dynamic counts include zero-contact accounts, not fabricated aggregates',()=>{const m=membership(dynamic(),accounts,contacts);assert.deepEqual(m.accounts.map(a=>a.id),[1,4]);assert.equal(m.people.length,2);});
test('all and any rules evaluate actual fields',()=>{const rules=[rule('fit',85,'gte'),rule('eng','Low')];assert.equal(matchesRules(accounts[1],rules,'all'),false);assert.equal(matchesRules(accounts[1],rules,'any'),true);});
test('empty dynamic rule set admits no accounts',()=>assert.equal(membership(blankSegment(),accounts,contacts).accounts.length,0));
test('static membership does not follow account rules',()=>{const s={...dynamic(),mode:'static',accountIds:[2]};assert.deepEqual(membership(s,accounts,contacts).accounts.map(a=>a.id),[2]);});
test('manual additions respect hard exclusions and undo manual removal',()=>{let s=addMembers(dynamic(),'accounts',[2,3],accounts,contacts);assert.deepEqual(membership(s,accounts,contacts).accounts.map(a=>a.id),[1,2,4]);s=removeMembers(s,'accounts',[1],contacts);assert.equal(membership(s,accounts,contacts).accounts.some(a=>a.id===1),false);s=addMembers(s,'accounts',[1],accounts,contacts);assert.equal(membership(s,accounts,contacts).accounts.some(a=>a.id===1),true);});
test('people pinning adds their parent and retains selected contact identity',()=>{const s=addMembers({...blankSegment(),mode:'static',autoPeople:false},'people',[21],accounts,contacts);assert.deepEqual(membership(s,accounts,contacts).people.map(c=>c.id),[21]);assert.deepEqual(membership(s,accounts,contacts).accounts.map(a=>a.id),[2]);});
test('persona ICP is evaluated separately from buying role',()=>{const s={...dynamic(),persona:'Finance model'};assert.deepEqual(membership(s,accounts,contacts,(c,p)=>p==='Finance model'&&c.dept==='Finance').people.map(c=>c.id),[11]);});
test('source and verified-person conditions apply together',()=>{const s={...dynamic(),sources:['Uploaded list'],accountRules:[rule('fit',0,'gte')],peopleRules:[rule('verified',true)]};assert.deepEqual(membership(s,accounts,contacts).people.map(c=>c.id),[21]);});
test('campaign status is derived, reading it never approves drafts',()=>{const s=dynamic();assert.equal(statusFor(s,11),'Not enrolled');s.campaignId='pricing';s.drafts[11]=draftMessages(DEFAULT_CAMPAIGNS[0],contacts[0],accounts[0]);const before=JSON.stringify(s);assert.equal(statusFor(s,11),'Awaiting approval');assert.equal(JSON.stringify(s),before);s.drafts[11].forEach(d=>d.approved=true);assert.equal(statusFor(s,11),'Ready to enroll');s.enrollment[11]='Queued (demo)';assert.equal(statusFor(s,11),'Queued (demo)');});
test('removing account also removes associated drafts and queue state',()=>{const s=dynamic();s.drafts[11]=[{body:'test',approved:true}];s.enrollment[11]='Queued (demo)';const n=removeMembers(s,'accounts',[1],contacts);assert.equal(n.drafts[11],undefined);assert.equal(n.enrollment[11],undefined);assert.ok(s.drafts[11]);});
test('CSV escapes quotes, multiline data, and spreadsheet formulas',()=>{const csv=csvText([{label:'Name',get:x=>x.name}],[{name:'=1+1'},{name:'A,"B"\nC'}]);assert.equal(csv,'\uFEFF"Name"\r\n"\'=1+1"\r\n"A,""B""\nC"');});
test('state survives JSON persistence without Sets or lost membership',()=>{const s=addMembers(dynamic(),'people',[21],accounts,contacts),restored=JSON.parse(JSON.stringify(s));assert.deepEqual(membership(restored,accounts,contacts),membership(s,accounts,contacts));});

test('numeric conditions reject invalid ranges while preserving zero and decimal revenue',()=>{
  for(const field of ['fit','empCount','revenue']) {
    for(const value of ['', ' ', -1, Infinity, 'not a number']) assert.equal(validRule(rule(field,value,'gte')),false,`${field}: ${value}`);
    assert.equal(validRule(rule(field,0,'gte')),true,`${field}: zero`);
  }
  assert.equal(validRule(rule('fit',100,'lte')),true);
  assert.equal(validRule(rule('fit',101,'lte')),false);
  assert.equal(validRule(rule('empCount',1.5,'gte')),false);
  assert.equal(validRule(rule('empCount',150,'gte')),true);
  assert.equal(validRule(rule('revenue',1.5,'gte')),true);
});

test('boolean rules accept explicit yes or no only',()=>{
  for(const field of ['spiked','verified']) {
    for(const value of [true,false,'true','false']) assert.equal(validRule({field,op:'eq',value}),true);
    for(const value of ['yes','no',1,0,[],{},null]) assert.equal(validRule({field,op:'eq',value}),false);
    assert.equal(matchesRule({[field]:false},rule(field,false)),true);
    assert.equal(matchesRule({[field]:true},rule(field,false)),false);
  }
});

test('malformed conditions fail closed rather than throwing or coercing objects',()=>{
  for(const value of [undefined,null,{}, {field:'unknown',op:'eq',value:1}, {field:'fit',op:'contains',value:1}, {field:'fit',op:'eq',value:[]}, {field:'fit',op:'eq',value:true}]) {
    assert.equal(validRule(value),false);
    assert.equal(matchesRule(accounts[0],value),false);
  }
});

test('missing numeric record values never become zero-valued matches',()=>{
  for(const value of [undefined,null,'',' ',false,[],{},'Infinity','not a number']) {
    assert.equal(matchesRule({revenue:value},rule('revenue',0)),false);
    assert.equal(matchesRule({revenue:value},rule('revenue',100,'lte')),false);
  }
  assert.equal(matchesRule({revenue:0},rule('revenue',0)),true);
  assert.equal(matchesRule({revenue:'0'},rule('revenue',0)),true);
});

test('every hard exclusion takes precedence over manual accounts and pinned people',()=>{
  for(const [setting,flag] of [['blocklist','excluded'],['customers','customer'],['opportunities','openOpportunity'],['campaigns','otherCampaign']]) {
    const blocked=[{...accounts[0],[flag]:true}],s={...blankSegment(),mode:'static',autoPeople:false,exclusions:{[setting]:true}};
    const added=addMembers(addMembers(s,'accounts',[1],blocked,contacts),'people',[11],blocked,contacts);
    assert.deepEqual(membership(added,blocked,contacts),{accounts:[],people:[]},setting);
    added.exclusions[setting]=false;
    assert.deepEqual(membership(added,blocked,contacts).accounts.map(a=>a.id),[1]);
    assert.deepEqual(membership(added,blocked,contacts).people.map(c=>c.id),[11]);
  }
});

test('removing and readding a person preserves peers and clears stale campaign work',()=>{
  const s=dynamic();s.campaignId='pricing';s.drafts[11]=[{body:'old',approved:true}];s.enrollment[11]='Queued (demo)';
  const removed=removeMembers(s,'people',[11],contacts);
  assert.deepEqual(membership(removed,accounts,contacts).people.map(c=>c.id),[12]);
  assert.equal(removed.drafts[11],undefined);assert.equal(removed.enrollment[11],undefined);
  const restored=addMembers(removed,'people',[11],accounts,contacts);
  assert.deepEqual(membership(restored,accounts,contacts).people.map(c=>c.id),[11,12]);
  assert.equal(statusFor(restored,11),'No drafts');
  assert.equal(s.enrollment[11],'Queued (demo)');
});

test('membership evaluation is pure and duplicate manual additions remain idempotent',()=>{
  const s=addMembers(dynamic(),'people',[21,21],accounts,contacts),before=JSON.stringify(s);
  assert.equal(s.contactIds.filter(id=>id===21).length,1);
  assert.equal(s.manualAccountIds.filter(id=>id===2).length,1);
  membership(s,accounts,contacts);membership(s,accounts,contacts);
  assert.equal(JSON.stringify(s),before);
  const again=addMembers(s,'people',[21],accounts,contacts);
  assert.deepEqual(membership(again,accounts,contacts),membership(s,accounts,contacts));
});

const approvedSequence=(campaign=DEFAULT_CAMPAIGNS[0])=>{
  const contact={...contacts[0],email:'ada@example.com',verified:true},segment={...dynamic(),campaignId:campaign.id};
  segment.drafts[contact.id]=draftMessages(campaign,contact,accounts[0]).map(draft=>({...draft,approved:true}));
  return {segment,contact,campaign};
};

test('queue gate allows complete approved current sequences without mutating state',()=>{
  const {segment,contact,campaign}=approvedSequence(),before=JSON.stringify({segment,contact,campaign});
  assert.deepEqual(enrollmentGate(segment,contact,campaign),{ready:true,code:'ready',reason:''});
  assert.equal(JSON.stringify({segment,contact,campaign}),before);
  assert.equal(statusFor(segment,contact.id),'Ready to enroll');
});

test('email campaigns hold approved people who lack a recorded verified email',()=>{
  const {segment,contact,campaign}=approvedSequence();
  for(const email of [undefined,null,'','  ','Not available','—','invalid@']) assert.equal(enrollmentGate(segment,{...contact,email},campaign).code,'missing-email');
  for(const verified of [undefined,false,'true',1]) assert.equal(enrollmentGate(segment,{...contact,verified},campaign).code,'unverified-email');
  assert.equal(enrollmentGate(segment,{...contact,email:'a***@example.com'},campaign).ready,true,'masked prototype addresses are still recorded addresses');
  assert.equal(statusFor(segment,contact.id),'Ready to enroll','approval status stays separate from eligibility');
});

test('LinkedIn and call sequences do not require email eligibility',()=>{
  const campaign={id:'social-call',steps:[{channel:'LinkedIn',name:'Connect'},{channel:'Call',name:'Owner task'}]};
  const {segment,contact}=approvedSequence(campaign);
  assert.equal(enrollmentGate(segment,{...contact,email:'',verified:false},campaign).ready,true);
});

test('queue gate prevents duplicate enrollment and archived segment enrollment',()=>{
  const {segment,contact,campaign}=approvedSequence();
  assert.equal(enrollmentGate({...segment,archived:true},contact,campaign).code,'archived');
  for(const status of ['Queued (demo)','Paused (demo)']) assert.equal(enrollmentGate({...segment,enrollment:{[contact.id]:status}},contact,campaign).code,'already-enrolled');
});

test('queue gate requires every current campaign step and never trusts truthy approval',()=>{
  const {segment,contact,campaign}=approvedSequence(),drafts=segment.drafts[contact.id];
  const withDrafts=value=>({...segment,drafts:{[contact.id]:value}});
  assert.equal(enrollmentGate(withDrafts([]),contact,campaign).code,'no-drafts');
  assert.equal(enrollmentGate(withDrafts(drafts.slice(1)),contact,campaign).code,'stale-drafts');
  assert.equal(enrollmentGate(withDrafts(drafts.map((d,i)=>i?d:{...d,approved:'true'})),contact,campaign).code,'unapproved');
  assert.equal(enrollmentGate(withDrafts(drafts.map((d,i)=>i?d:{...d,body:' '})),contact,campaign).code,'incomplete-copy');
  assert.equal(enrollmentGate(withDrafts(drafts.map((d,i)=>i?d:{...d,subject:''})),contact,campaign).code,'incomplete-copy');
});

test('queue gate detects changed campaigns and step identities while retaining legacy drafts',()=>{
  const {segment,contact,campaign}=approvedSequence(),drafts=segment.drafts[contact.id];
  assert.equal(enrollmentGate(segment,contact,DEFAULT_CAMPAIGNS[1]).code,'campaign-mismatch');
  assert.equal(enrollmentGate(segment,contact,null).code,'no-campaign');
  assert.equal(enrollmentGate({...segment,campaignId:null},contact,campaign).code,'no-campaign');
  for(const patch of [{campaignId:'another-campaign'},{channel:'Call'},{name:'Changed step'}]) {
    const changed={...segment,drafts:{[contact.id]:drafts.map((d,i)=>i?d:{...d,...patch})}};
    assert.equal(enrollmentGate(changed,contact,campaign).code,'stale-drafts');
  }
  const legacy={...segment,drafts:{[contact.id]:drafts.map(({campaignId,...draft})=>draft)}};
  assert.equal(enrollmentGate(legacy,contact,campaign).ready,true);
});
