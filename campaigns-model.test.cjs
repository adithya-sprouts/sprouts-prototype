const {
  test
} = require('node:test');
const assert = require('node:assert/strict');
const modelModule = {
  exports: {}
};
new Function('module', require('node:fs').readFileSync(__dirname + '/campaigns-model.js', 'utf8'))(modelModule);
const M = modelModule.exports;
test('verification quotes only unchecked supplied addresses once, including older imports',()=>{
  const imported={importedFromCampaign:true,verified:false,emailStatus:'unverified'};
  const people=[
    {...imported,id:1,email:'Person@example.com',campaignSuppliedEmail:'Person@example.com'},
    {...imported,id:2,email:'person@example.com'},
    {...imported,id:3,email:'other@example.com',campaignSuppliedEmail:''},
    {...imported,id:4,email:'masked***@example.com'},
    {...imported,id:5,email:'vendor@example.com',sampleFields:{email:true}},
    {...imported,id:6,email:'catchall@example.com',emailStatus:'catch-all'},
    {...imported,id:7,email:'checked@example.com',verified:true},
    {...imported,id:8,email:'bad@example.invalid',emailStatus:'verification-failed'},
    {id:9,email:'prospect@example.com',verified:false}
  ];
  assert.deepEqual(M.emailVerificationQuote([...people,people[0]]),[{email:'person@example.com',ids:[1,2]}]);
});
test('sample verification keeps failed addresses ineligible even when email verification is optional',()=>{
  const c=M.create('Email verification','email');
  const email='contact@example.invalid';
  const good={id:1,email:'contact@example.com',verified:true,emailStatus:M.sampleEmailVerification('contact@example.com')};
  const failed={id:2,email,verified:false,emailStatus:M.sampleEmailVerification(email)};
  const unchecked={id:3,email:'unchecked@example.com',verified:false};
  assert.equal(failed.emailStatus,'verification-failed');
  assert.deepEqual(M.eligible(c,[good,failed,unchecked]),[good]);
  c.settings.verify=false;
  assert.deepEqual(M.eligible(c,[good,failed,unchecked]),[good,unchecked]);
});
test('calling rules cover company email domains, linked accounts, subdomains and direct contact blocks',()=>{
  const rules=[{key:'domain:acme-health.com'}];
  assert.equal(M.isCallBlocked({email:' person@Acme-Health.com '},rules),true);
  assert.equal(M.isCallBlocked({email:'person@eu.acme-health.com'},rules),true);
  assert.equal(M.isCallBlocked({email:'person@different.test'},rules,'acme-health.com'),true);
  assert.equal(M.isCallBlocked({companyDomain:'https://WWW.ACME-HEALTH.COM/team'},rules),true);
  assert.equal(M.isCallBlocked({email:'person@notacme-health.com'},rules),false);
  assert.equal(M.isCallBlocked({email:'person@acme-health.com.other.test'},rules),false);
  assert.equal(M.isCallBlocked({email:'USER@EXAMPLE.COM'},[{key:'email:user@example.com'}]),true);
  assert.equal(M.isCallBlocked({phone:'+1 (615) 555-0142'},[{key:'phone:16155550142'}]),true);
  assert.equal(M.isCallBlocked({id:42},[{key:'contact:42'}]),true);
  assert.equal(M.isCallBlocked({id:42},[{contactId:'42',key:'phone:+1555'}]),true);
  assert.equal(M.isCallBlocked({optedOut:true},[]),true);
});
const senderBoxes = () => [
  {id:'google-a',email:'alex@one.test',owner:'Alex Doe',provider:'Google Workspace',status:'Healthy',dns:true,cap:100},
  {id:'microsoft-b',email:'sam@two.test',owner:'Sam Doe',provider:'Microsoft 365',status:'Healthy',dns:true,cap:100},
  {id:'google-c',email:'jo@one.test',owner:'Jo Smith',status:'Healthy',dns:true,cap:100}
];
const senderCampaign = () => {
  const c=M.create('Allocation','email');
  c.settings.pool=['google-a','microsoft-b','google-c'];
  c.contactIds=Array.from({length:20},(_,i)=>i+1);
  return c;
};
test('new sender settings preserve existing allocation defaults',()=>{
  assert.equal(M.settings().providerMatch,false);
  assert.equal(M.settings().domainShare,'No limit');
});
test('round-robin advances from every reserved sender without mutation',()=>{
  const c=senderCampaign(),boxes=senderBoxes(),before=JSON.stringify(c);
  assert.equal(M.senderForContact(c,{id:1},boxes),'google-a');
  assert.equal(JSON.stringify(c),before);
  const assigned=[];
  for(let id=1;id<=6;id++){const sender=M.senderForContact(c,{id},boxes);c.senders[id]=sender;assigned.push(sender);}
  assert.deepEqual(assigned,['google-a','microsoft-b','google-c','google-a','microsoft-b','google-c']);
  assert.equal(c.approvals,undefined);
});
test('healthy explicit sender stays locked despite automatic provider and share preferences',()=>{
  const c=senderCampaign();c.senders[1]='microsoft-b';c.settings.providerMatch=true;c.settings.domainShare='35%';
  c.senders[2]='microsoft-b';
  assert.equal(M.senderForContact(c,{id:1,email:'person@gmail.com'},senderBoxes(),[1,2]),'microsoft-b');
});
test('paused, unhealthy DNS and removed mailboxes cannot supply new or stale explicit senders',()=>{
  const c=senderCampaign(),boxes=senderBoxes();c.senders[1]='google-a';boxes[0].status='Paused';boxes[1].dns=false;
  assert.equal(M.senderForContact(c,{id:1},boxes),'google-c');
  c.settings.pool=['google-a','microsoft-b'];assert.equal(M.senderForContact(c,{id:1},boxes),null);
});
test('weighted allocation follows positive weights and counts draft reservations',()=>{
  const c=senderCampaign(),boxes=senderBoxes();c.settings.pool=['google-a','microsoft-b'];c.settings.rotation='Weighted by health';c.settings.weights={'google-a':3,'microsoft-b':1};
  for(let id=1;id<=12;id++)c.senders[id]=M.senderForContact(c,{id},boxes);
  assert.equal(Object.values(c.senders).filter(id=>id==='google-a').length,9);
  assert.equal(Object.values(c.senders).filter(id=>id==='microsoft-b').length,3);
  c.settings.weights={'google-a':Infinity,'microsoft-b':0};assert.equal(M.senderForContact(c,{id:13},boxes),null);
});
test('account-owner routing uses known owner or mailbox local part, then rotates',()=>{
  const c=senderCampaign(),boxes=senderBoxes();c.settings.rotation='Account owner';
  assert.equal(M.senderForContact(c,{id:1,owner:'Sam Doe'},boxes),'microsoft-b');
  assert.equal(M.senderForContact(c,{id:1,owner:'SAM'},boxes),'microsoft-b');
  assert.equal(M.senderForContact(c,{id:1,owner:{name:'Jo Smith'}},boxes),'google-c');
  c.senders[1]='google-a';assert.equal(M.senderForContact(c,{id:2,owner:'Unknown'},boxes),'microsoft-b');
});
test('provider matching uses known providers and consumer domains without guessing corporate MX',()=>{
  const c=senderCampaign(),boxes=senderBoxes();c.settings.providerMatch=true;
  assert.equal(M.senderForContact(c,{id:1,email:'person@hotmail.com'},boxes),'microsoft-b');
  assert.equal(M.senderForContact(c,{id:1,email:'person@enterprise.test',emailProvider:'Office 365'},boxes),'microsoft-b');
  assert.equal(M.senderForContact(c,{id:1,email:'person@enterprise.test'},boxes),'google-a');
  c.settings.pool=['google-a','google-c'];assert.equal(M.senderForContact(c,{id:1,email:'person@outlook.com'},boxes),null);
  c.settings.pool=['google-c'];assert.equal(M.senderForContact(c,{id:1,email:'person@gmail.com'},boxes),'google-c');
});
test('domain shares combine mailboxes on one domain and stop at the audience-wide cap',()=>{
  const c=senderCampaign(),boxes=senderBoxes();c.settings.domainShare='50%';c.contactIds=[1];
  const audience=[1,2,3,4];c.senders={1:'google-a',2:'google-c'};
  assert.equal(M.senderForContact(c,{id:3},boxes,audience),'microsoft-b');
  c.senders[3]='microsoft-b';assert.equal(M.senderForContact(c,{id:4},boxes,audience),'microsoft-b');
  c.senders[4]='microsoft-b';assert.equal(M.senderForContact(c,{id:5},boxes,[1,2,3,4,5]),null);
  c.settings.domainShare='35%';c.senders={1:'google-a'};assert.equal(M.senderForContact(c,{id:2},boxes,[1,2,3]),'microsoft-b');
  c.senders[2]='microsoft-b';assert.equal(M.senderForContact(c,{id:3},boxes,[1,2,3]),null);
});
test('domain allocation ignores obsolete reservations outside a supplied audience',()=>{
  const c=senderCampaign(),boxes=senderBoxes();c.settings.domainShare='50%';c.senders={999:'google-a',998:'google-c'};
  assert.equal(M.senderForContact(c,{id:1},boxes,[1,2]),'google-a');
  c.settings.domainShare='20%';assert.equal(M.senderForContact(c,{id:1},boxes,[1,2]),null);
  assert.ok(M.checks(c,[{id:1,name:'Person',email:'person@test.example',verified:true}],boxes).some(e=>e.text.includes('domain share')));
});
test('new seed flows match the reference history while user templates remain independent', () => {
  const seeded = M.seed();
  assert.deepEqual(seeded.map(c => c.steps.length), [4, 5, 5, 3]);
  for (const c of seeded.slice(0, 3)) {
    assert.deepEqual(c.steps.map(s => [s.channel, s.name]), M.resultsSnapshot(c).steps.map(s => [s.channel, s.name]));
    assert.equal(new Set(c.steps.map(s => s.id)).size, c.steps.length);
    assert.ok(c.steps.filter(s => s.name === 'Connection request').every(s => s.options.type === 'Connection request'));
  }
  assert.deepEqual(seeded[1].steps.map(s => s.channel), ['LinkedIn', 'Email', 'LinkedIn', 'Email', 'Call']);
  assert.equal(M.create('Custom signal campaign', 'signal').steps.length, 6);
  seeded[1].steps[0].name = 'My saved sequence';
  seeded[1].owner = 'My owner';
  M.seed();
  assert.equal(seeded[1].steps[0].name, 'My saved sequence');
  assert.equal(seeded[1].owner, 'My owner');
});
test('new campaigns and copies belong to the current user while seeds have named owners', () => {
  assert.equal(M.create('New').owner, 'You');
  assert.deepEqual(M.seed().map(c => c.owner), ['Priya Natarajan', 'You', 'Marcus Hale', 'You']);
  const original = M.create('Original');
  original.owner = 'Priya';
  assert.equal(M.duplicate(original).owner, 'You');
  assert.equal(original.owner, 'Priya');
});
test('email eligibility requires an address even when verification is disabled or consent exists', () => {
  const c = M.create('Review', 'email');
  c.settings.verify = false;
  c.catchAllApproved = [1, 2];
  const rows = [
    {id: 1, email: '', emailStatus: 'catch-all', verified: true},
    {id: 2, email: 'not-an-address', emailStatus: 'catch-all', verified: true},
    {id: 3, email: 'person@example.com', verified: false}
  ];
  assert.deepEqual(M.eligible(c, rows).map(p => p.id), [3]);
  c.steps = [M.step('LinkedIn')];
  assert.equal(M.eligible(c, rows).length, 3);
});
test('copying a campaign does not copy campaign-specific catch-all consent', () => {
  const c = M.create('Original', 'email');
  c.catchAllApproved = [77];
  const copy = M.duplicate(c);
  assert.deepEqual(copy.catchAllApproved, []);
  assert.deepEqual(c.catchAllApproved, [77]);
  assert.equal(M.eligible(copy, [{id: 77, email: 'person@example.com', emailStatus: 'catch-all', verified: true}]).length, 0);
});
test('catch-all requires campaign-specific consent and never overrides suppression or opt-out',()=>{
  const c=M.create('Review','email'),p={id:77,email:'person@example.com',emailStatus:'catch-all',verified:true};
  c.settings.verify=false;
  assert.equal(M.eligible(c,[p]).length,0);
  c.catchAllApproved=[77];assert.equal(M.eligible(c,[p]).length,1);
  assert.equal(M.eligible(c,[{...p,optedOut:true}]).length,0);
  c.settings.suppression='example.com';assert.equal(M.eligible(c,[p]).length,0);
});
test('Results matches the reference Champion snapshot and per-channel calculations',()=>{
  const r=M.resultsSnapshot(M.seed()[0]);
  assert.deepEqual([r.enrolled,r.replyRate,r.meetings,r.response],[38,21,3,'1.4d']);
  assert.deepEqual(r.funnel.map(f=>[f.value,f.percent]),[[38,100],[38,100],[27,71],[8,21],[3,8]]);
  assert.deepEqual(r.channels,[{channel:'Email',sent:68,open:'71%',reply:'12%'},{channel:'LinkedIn',sent:33,open:'—',reply:'0%'},{channel:'Call',sent:9,open:'—',reply:'—'}]);
  assert.deepEqual(r.steps.map(s=>[s.reached,s.drop,s.reply]),[[38,0,13],[33,13,0],[30,9,10],[9,70,0]]);
});
test('Results history remains read-only and does not invent data for drafts or copies',()=>{
  const c=M.seed()[0],before=JSON.stringify(c),r=M.resultsSnapshot(c);
  assert.equal(JSON.stringify(c),before);
  c.steps=[];c.metrics.sent=999;r.steps[0].reached=999;
  assert.equal(M.resultsSnapshot(c).steps[0].reached,38);
  assert.equal(M.resultsSnapshot(M.create('New','signal')),null);
  assert.equal(M.resultsSnapshot(M.seed()[3]),null);
  assert.equal(M.resultsSnapshot(M.duplicate(c)),null);
  assert.equal(M.resultsSnapshot({...c,demo:false}),null);
});
test('Other reference histories aggregate their actual steps, without impossible drop-off',()=>{
  for(const c of M.seed().slice(0,3)){
    const r=M.resultsSnapshot(c);
    assert.equal(r.channels.reduce((n,ch)=>n+ch.sent,0),r.steps.reduce((n,s)=>n+s.reached,0));
    assert.ok(r.steps.every(s=>s.drop>=0&&s.drop<=100&&s.reach>=0&&s.reach<=100));
  }
});
test('text round-trip preserves step IDs, messages and channel configuration',()=>{
  const c=M.create('Text round trip','signal');
  const steps=M.parseFlowText(M.flowText(c.steps),c.steps);
  assert.deepEqual(steps.map(s=>s.id),c.steps.map(s=>s.id));
  assert.deepEqual(steps.map(s=>s.body),c.steps.map(s=>s.body));
  assert.deepEqual(steps.map(s=>s.options),c.steps.map(s=>s.options));
});
test('text supports reorder and adding a channel without duplicate IDs',()=>{
  const c=M.create('Text reorder','email');
  const lines=M.flowText(c.steps).split('\n').reverse();lines.push('4. SMS — Follow up @You');
  const steps=M.parseFlowText(lines.join('\n'),c.steps);
  assert.equal(steps[0].id,c.steps[2].id);assert.equal(steps.at(-1).channel,'SMS');
  assert.equal(new Set(steps.map(s=>s.id)).size,steps.length);
});
test('unknown text steps fail explicitly without mutating the original',()=>{
  const c=M.create('Unchanged','email'),before=JSON.stringify(c.steps);
  assert.throws(()=>M.parseFlowText('1. Unsupported channel',c.steps),/Unknown step/);
  assert.equal(JSON.stringify(c.steps),before);
});
test('attached branch actions stay with their condition through the text editor and campaign duplication',()=>{
  const c=M.create('Attached branches','signal');
  const condition=c.steps.find(s=>s.channel==='Condition');
  const ifAction={...M.step('Email'),branchOf:condition.id,branchPath:'yes'};
  const elseAction={...M.step('Call'),branchOf:condition.id,branchPath:'no'};
  c.steps.splice(c.steps.indexOf(condition)+1,0,ifAction,elseAction);

  const text=M.flowText(c.steps);
  assert.equal(text.split('\n').length,c.steps.length-2);
  const roundTrip=M.parseFlowText(text,c.steps);
  assert.deepEqual(roundTrip.filter(s=>s.branchOf),[ifAction,elseAction]);
  const withoutCondition=M.parseFlowText(text.split('\n').filter(line=>!line.includes(condition.name)).join('\n'),c.steps);
  assert.equal(withoutCondition.some(s=>s.branchOf),false);
  assert.throws(()=>M.parseFlowText('Condition',c.steps),/from the canvas/);

  const copy=M.duplicate(c);
  const copiedCondition=copy.steps.find(s=>s.channel==='Condition');
  const copiedActions=copy.steps.filter(s=>s.branchOf===copiedCondition.id);
  assert.deepEqual(copiedActions.map(s=>[s.branchPath,s.channel]),[['yes','Email'],['no','Call']]);
  assert.ok(copiedActions.every(s=>s.id!==ifAction.id&&s.id!==elseAction.id));
  assert.notEqual(copiedCondition.yes,condition.yes);
  assert.notEqual(copiedCondition.no,condition.no);
});
const people = [{
  id: 1,
  name: 'Alex Doe',
  email: 'alex@acme.test',
  company: 'Acme',
  verified: true
}, {
  id: 2,
  name: 'Sam Doe',
  email: 'sam@acme.test',
  company: 'Acme',
  verified: false
}];
test('seven step families leave legacy Wait and Action readable and keep defaults independent', () => {
  const a = M.create('A', 'signal'),
    b = M.create('B', 'blank');
  assert.deepEqual(M.stepFamilies,['Email','Call','SMS','WhatsApp','LinkedIn','Task','Condition']);
  assert.ok(['Wait','Action'].every(channel=>M.channels.includes(channel)));
  assert.equal(a.steps.length, 6);
  assert.equal(b.steps.length, 0);
  a.settings.pool.pop();
  assert.equal(b.settings.pool.length, 2);
});
test('condition rules use typed comparisons and distinguish preview, recorded and missing outcomes',()=>{
  const campaign=M.create('Condition split');
  const step=M.step('Condition');
  step.conditionRules=[{property:'domain',operator:'starts',value:'acme'},M.conditionRule('emailOpened')];
  step.monitorHours=2;
  campaign.steps=[step];
  const people=[{id:1,email:'a@acme.com'},{id:2,email:'b@sprouts.ai'},{id:3,email:'c@acme.com'}];
  campaign.contactFacts={1:{emailOpened:true}};
  assert.deepEqual(M.previewConditionSplit(campaign,step,people),{yes:1,no:1,pending:1});
  assert.deepEqual(M.conditionSplit(campaign,step,people),{yes:0,no:0,pending:3});
  campaign.conditionEvaluations={[step.id]:{1:'yes',2:'no'}};
  assert.deepEqual(M.conditionSplit(campaign,step,people),{yes:1,no:1,pending:1});
  assert.equal(M.validConditionRule({property:'lastTouch',operator:'is',value:'2026-02-30'},campaign.steps),false);
  assert.equal(M.validConditionRule({property:'icpScore',operator:'contains',value:'40'},campaign.steps),false);
});
test('new step waits are in hours and old day-based durations keep their meaning',()=>{
  const campaign=M.create('Timing','signal');
  const legacy=campaign.steps[1];
  assert.equal(M.stepWaitHours(legacy),48);
  const [task]=M.parseFlowText('1. Task',[]);
  assert.equal(M.stepWaitHours(task),0);
  task.waitHours=25;
  assert.equal(M.stepWaitHours(task),25);
  assert.equal(M.stepAuthorsMessage(task),false);
  const linkedin=M.step('LinkedIn');
  linkedin.options.type='Connection request';
  linkedin.options.connectionNote=false;
  assert.equal(M.stepAuthorsMessage(linkedin),false);
  linkedin.options.connectionNote=true;
  assert.equal(M.stepAuthorsMessage(linkedin),true);
  linkedin.options.type='View profile';
  assert.equal(M.stepAuthorsMessage(linkedin),false);
});
test('readiness checks an enabled variant subject and its per-contact override',()=>{
  const campaign=M.create('Variant subject','email'),step=campaign.steps[0];
  step.options.ab=true;
  step.variant='Plain variant copy';
  step.options.variantSubject='{missing}';
  const unresolved=()=>M.checks(campaign,people).some(issue=>issue.text.startsWith('Resolve message variables'));
  assert.equal(unresolved(),true);
  campaign.variantSubjects={1:{[step.id]:'{first} and your team'}};
  assert.equal(unresolved(),false);
  assert.deepEqual(M.duplicate(campaign).variantSubjects,{});
});
test('audience unions segments and individuals and respects exclusions', () => {
  const c = M.create('A');
  c.contactIds = [1];
  c.segmentIds = ['a', 'b'];
  const ss = [{
    id: 'a',
    contactIds: [1, 2]
  }, {
    id: 'b',
    contactIds: [3]
  }];
  assert.deepEqual(M.recipientIds(c, ss), [1, 2, 3]);
  c.pausedSegments = ['b'];
  c.excluded = [2];
  assert.deepEqual(M.recipientIds(c, ss), [1]);
});
test('verification, opt-out and suppression take precedence', () => {
  const c = M.create('A', 'email');
  assert.deepEqual(M.eligible(c, people).map(x => x.id), [1]);
  c.settings.verify = false;
  assert.equal(M.eligible(c, people).length, 2);
  c.settings.suppression = 'Acme';
  assert.equal(M.eligible(c, people).length, 0);
  c.settings.suppression = '';
  assert.equal(M.eligible(c, [{
    ...people[0],
    optedOut: true
  }]).length, 0);
});
test('complete fixture campaign passes review', () => {
  const c = M.create('A', 'signal');
  assert.deepEqual(M.checks(c, people), []);
});
test('legacy approvals do not block sender allocation and an unavailable assignment still flags delivery', () => {
  const c = M.create('Assigned sender', 'email');
  c.approvals = {1:'legacy'};
  c.senders[1] = 'missing-mailbox';
  const boxes = M.clone(M.mailboxes);
  const assignmentIssue = () => M.checks(c, people, boxes).find(issue => /assigned sending mailbox/.test(issue.text));

  assert.equal(M.senderForContact(c, people[0], boxes), 'kartikay');
  assert.equal(assignmentIssue().tab, 'audience');
  c.senders[1] = 'kartikay';
  assert.equal(assignmentIssue(), undefined);
  delete c.senders[1];
  assert.equal(assignmentIssue(), undefined);
});
test('assignment checks apply to eligible contacts and matching channel steps', () => {
  const c = M.create('Assignment scope', 'email');
  c.senders = {1:'missing-mailbox'};
  const hasIssue = rows => M.checks(c, rows).some(issue => /assigned sending mailbox/.test(issue.text));
  assert.equal(hasIssue([people[0]]), true);
  assert.equal(hasIssue([{...people[0], optedOut:true}]), false);
  assert.equal(hasIssue([{...people[0], id:3}]), false);
  c.steps = [M.step('LinkedIn')];
  assert.equal(hasIssue([people[0]]), false);
});
test('review blocks empty audience, copy, missing sender and unsafe settings', () => {
  const c = M.create('A', 'email');
  c.steps[0].body = '';
  c.settings.pool = [];
  c.settings.days = [];
  c.settings.unsubscribe = false;
  const issues = M.checks(c, []).map(x => x.text).join(' ');
  for (const text of ['Add at least', 'Complete every', 'healthy sending mailbox', 'valid delivery window', 'unsubscribe']) assert.ok(issues.includes(text));
});
test('wait, variants, limits and forward routing are validated', () => {
  const c = M.create('A', 'signal');
  c.steps[0].wait = -1;
  c.steps[0].options.ab = true;
  c.steps[2].yes = c.steps[0].id;
  c.settings.gap = 0;
  c.settings.invites = 0;
  const issues = M.checks(c, people).map(issue => issue.text).join(' ');
  for (const expected of ['Wait times', 'variant B', 'condition', 'email gap', 'invitations per seat']) assert.ok(issues.includes(expected));
});
test('a move-campaign action cannot point back to its own campaign', () => {
  const c = M.create('Self route', 'email'), s = M.step('Action');
  s.action = 'Move to another campaign';
  s.target = c.id;
  c.steps.push(s);
  assert.ok(M.checks(c, people).some(issue => issue.text.includes('different campaign')));
  s.target = 'another-campaign';
  assert.deepEqual(M.checks(c, people), []);
});
test('duplicate remaps branch IDs and removes approvals and historical metrics', () => {
  const c = M.create('A', 'signal');
  c.approvals = {1:'legacy'};
  c.metrics.sent = 10;
  c.status = 'Running';
  c.contactStates = {1:'Finished',2:'Paused'};
  c.addedAt = {1:'2026-01-01'};
  const d = M.duplicate(c);
  assert.equal(d.status, 'Draft');
  assert.notEqual(c.id, d.id);
  assert.equal(d.steps[2].yes, d.steps[3].id);
  assert.equal(d.steps[2].no, d.steps[4].id);
  assert.equal(d.metrics.sent, 0);
  assert.equal(d.approvals, undefined);
  assert.deepEqual(d.contactStates, {});
  assert.deepEqual(d.addedAt, {});
  assert.deepEqual(c.contactStates, {1:'Finished',2:'Paused'});
});
test('lifecycle supports launch, pause, resume and terminal state', () => {
  const c = M.create('A');
  M.transition(c, 'Running');
  M.transition(c, 'Paused');
  M.transition(c, 'Running');
  M.transition(c, 'Completed');
  assert.throws(() => M.transition(c, 'Running'));
});
test('schedule can return to draft; invalid transitions rejected', () => {
  const c = M.create('A');
  M.transition(c, 'Scheduled');
  M.transition(c, 'Draft');
  assert.throws(() => M.transition(c, 'Completed'));
});
test('variables render values, fallbacks and signature without destroying unknown variables', () => {
  const c = M.create('A');
  assert.equal(M.personalize('{first} at {company}: {missing|fallback} {unknown}', people[0], c), 'Alex at Acme: fallback {unknown}');
});
test('custom message parts recursively resolve variables and nested fallback values',()=>{
  const c=M.create('Parts','email'),s=c.steps[0];s.mode='Message parts';
  s.parts={opener:'Hello {first}, {proof}',proof:'A thought for {company}',why_now:'{signal|{company} is growing}',ask:'{custom}',custom:'Open to a call, {first}?'};
  assert.equal(M.personalize('{opener}\n{why_now}\n{ask}',people[0],c,s),'Hello Alex, A thought for Acme\nAcme is growing\nOpen to a call, Alex?');
  assert.equal(M.personalize('{missing|A | B}',people[0],c,s),'A | B');
});
test('cyclic parts remain visible for validation or resolve an explicit fallback',()=>{
  const c=M.create('Cycle','email'),s=c.steps[0];s.mode='Message parts';s.parts={opener:'{proof}',proof:'{opener}'};
  assert.match(M.personalize('{opener}',people[0],c,s),/\{opener\}/);
  assert.equal(M.personalize('{opener|Hello {first}}',people[0],c,s),'Hello Alex');
  s.body='{opener}';assert.ok(M.checks(c,people).some(e=>e.text.includes('Resolve message variables')));
});
test('unresolved saved recipient copy and enabled variant B block launch checks',()=>{
  const c=M.create('Personal edits','email'),s=c.steps[0];
  c.messages[1]={[s.id]:'Hi {missing}'};
  assert.ok(M.checks(c,people).some(e=>e.text.includes('Resolve message variables')));
  c.messages[1][s.id]='Hi Alex';s.options.ab=true;s.variant='Hello {missing}';
  assert.ok(M.checks(c,people).some(e=>e.text.includes('Resolve message variables')));
  s.variant='Hello {first|there}';assert.deepEqual(M.checks(c,people),[]);
});
test('empty rendered parts, recipient copy, subjects and variants cannot pass launch checks',()=>{
  const c=M.create('Empty rendered copy','email'),s=c.steps[0];
  s.mode='Message parts';s.parts={opener:''};s.body='{opener|}';
  assert.ok(M.checks(c,people).some(e=>e.text.includes('rendered message')));
  s.body='Hello {first}';c.messages[1]={[s.id]:'   '};
  assert.ok(M.checks(c,people).some(e=>e.text.includes('rendered message')));
  c.messages[1][s.id]='Hello Alex';c.subjects[1]={[s.id]:'{missing|}'};
  assert.ok(M.checks(c,people).some(e=>e.text.includes('rendered message')));
  c.subjects[1][s.id]='A useful thought';s.options.ab=true;s.variant='{missing|}';
  assert.ok(M.checks(c,people).some(e=>e.text.includes('rendered message')));
  s.variant='Another thought';assert.deepEqual(M.checks(c,people),[]);
});
test('incomplete message variable syntax remains blocked',()=>{
  const c=M.create('Malformed variable','email');c.steps[0].body='Hi {first';
  assert.ok(M.checks(c,people).some(e=>e.text.includes('Resolve message variables')));
});
test('message draft import preserves subjects, edited copy and known recipient identity', () => {
  const draft = {
    createdAt: 'test',
    recipients: [{
      id: 'Acme:Alex Doe',
      name: 'Alex Doe',
      account: 'Acme'
    }],
    stepIds: ['email-1', 'linkedin-1'],
    content: {
      'Acme:Alex Doe': {
        'email-1': {
          subject: 'Personal subject',
          body: 'Edited email'
        },
        'linkedin-1': {
          body: 'Edited LinkedIn'
        }
      }
    }
  };
  const c = M.fromMessageDraft(draft, people);
  assert.deepEqual(c.contactIds, [1]);
  assert.equal(c.messages[1][c.steps[0].id], 'Edited email');
  assert.equal(c.subjects[1][c.steps[0].id], 'Personal subject');
  assert.equal(c.steps[1].channel, 'LinkedIn');
  assert.equal(c.status, 'Draft');
  assert.equal(c.approvals, undefined);
});
test('message import retains recipients outside the main contact fixtures without inventing verification', () => {
  const c = M.fromMessageDraft({
    recipients: [{
      id: 'outside',
      name: 'Jo Smith',
      account: 'Other'
    }],
    stepIds: ['email-1'],
    content: {}
  }, people);
  assert.equal(c.sourcePeople.length, 1);
  assert.equal(c.sourcePeople[0].verified, false);
  assert.equal(c.contactIds[0], c.sourcePeople[0].id);
});


test('an unavailable assigned LinkedIn seat blocks readiness',()=>{
  const c=M.create('Social','email');c.steps=[M.step('LinkedIn')];c.contactIds=[7];c.linkedinSenders={7:'Kartikay'};
  const rows=[{id:7,name:'Ada',company:'Example'}];
  const issue=()=>M.checks(c,rows).some(x=>x.tab==='audience'&&/LinkedIn seat/.test(x.text));
  assert.equal(issue(),false);c.settings.linkedinSeats=['Priya'];assert.equal(issue(),true);assert.equal(c.linkedinSenders[7],'Kartikay');
  delete c.linkedinSenders[7];assert.equal(issue(),false);assert.equal(M.eligible(c,rows).length,1);
});
test('contact variant readiness checks the reviewed variant without replacing the shared template',()=>{
  const c=M.create('Variants','email'),step=c.steps[0];step.options.ab=true;step.variant='Shared valid variant';
  const rows=[{id:1,name:'Ada',email:'ada@example.test',verified:true,company:'Example'}];c.contactIds=[1];
  c.messageVariants={1:{[step.id]:''}};assert.ok(M.checks(c,rows).some(x=>/enabled variant/.test(x.text)));
  c.messageVariants[1][step.id]='Reviewed variant for Ada';assert.ok(!M.checks(c,rows).some(x=>/enabled variant/.test(x.text)));assert.equal(step.variant,'Shared valid variant');
});
test('duplicate clears person-specific variant copy and LinkedIn sender assignments',()=>{
  const c=M.create('Duplicate','email');c.messageVariants={1:{[c.steps[0].id]:'Private reviewed variant'}};c.linkedinSenders={1:'Kartikay'};
  const copy=M.duplicate(c);assert.deepEqual(copy.messageVariants,{});assert.deepEqual(copy.linkedinSenders,{});assert.equal(c.linkedinSenders[1],'Kartikay');
});
