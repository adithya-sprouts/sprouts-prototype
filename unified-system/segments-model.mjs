// Segment state is independent of the legacy view state. All IDs refer to the
// prototype's actual account/contact fixtures; no aggregate counts are invented.
export const STORAGE_KEY = 'sprouts:unified:segments:v1';
const DEMO_RECENCY_HOURS = [0.25, 3, 9, 27, 52, 84, 130, 188, 260, 356, 490, 650, 820, 1030, 1290, 1580, 1900, 2260, 2660, 3100];
export const uid = () => 'seg-' + (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
export const copy = value => JSON.parse(JSON.stringify(value));
export const unique = values => [...new Set(values)];
export function sampleRecency(segments, now=Date.now()) {
  return segments.map((segment,index) => ({...segment,updatedAt:now-(DEMO_RECENCY_HOURS[index%DEMO_RECENCY_HOURS.length]*36e5)}));
}
export function sourceContactsDemo(accounts, now=Date.now()) {
  const accountIds=accounts.filter(account=>!account.excluded&&!account.customer&&!account.openOpportunity).slice(0,3).map(account=>account.id);
  return {...blankSegment(),id:'source-contacts-demo',name:'Accounts ready for sourcing',description:'Target accounts are ready. Source their contacts to begin outreach.',owner:'You',mode:'static',autoPeople:false,sources:[],accountIds,updatedAt:now-(1.5*36e5)};
}
function visitorJourneyEvidence(status,campaign) {
  const first=campaign.steps[0],second=campaign.steps[1];
  const step=(source,state,detail,time='—')=>({channel:source.channel,name:source.name,state,detail,time});
  const evidence={campaignId:campaign.id,helper:'status recorded',campaignDetail:`${campaign.steps.length} campaign steps`,steps:campaign.steps.map(source=>step(source,'ready','Approved · not sent')),metrics:[]};
  if(status==='Queued (demo)') return {...evidence,helper:'queued locally · no outreach sent',campaignDetail:'Queued locally · awaiting start'};
  if(status==='Paused (demo)') return {...evidence,helper:'paused locally · no outreach sent',campaignDetail:'Paused locally · nothing scheduled',steps:campaign.steps.map(source=>step(source,'pending','Paused locally · not sent'))};
  if(status==='In sequence') return {...evidence,helper:'step 2 of 2 · scheduled',campaignDetail:'Active · next step tomorrow',steps:[step(first,'complete','Sent · delivered','18 Sep · 09:10'),step(second,'active','Scheduled · next in sequence','Tomorrow · 10:00')],metrics:[{label:'Last touch',value:'18 Sep · email'},{label:'Opens',value:'0'},{label:'Clicks',value:'0'},{label:'LinkedIn',value:'—'}]};
  if(status==='Engaged') return {...evidence,helper:'opened · clicked',campaignDetail:'Active · engagement detected',steps:[step(first,'complete','Sent · opened 2× · clicked','18 Sep · 09:10'),step(second,'active','Scheduled · next in sequence','Tomorrow · 10:00')],metrics:[{label:'Last touch',value:'Today · email'},{label:'Opens',value:'2'},{label:'Clicks',value:'1'},{label:'LinkedIn',value:'—'}],outcome:{title:'Engagement detected',body:'The first email was opened twice and its link was clicked. The follow-up remains scheduled.',tone:'accent'}};
  if(status==='Replied') return {...evidence,helper:'reply recorded',campaignDetail:'Stopped after reply',steps:[step(first,'complete','Sent · reply received','17 Sep · 11:24'),step(second,'pending','Stopped · contact replied')],metrics:[{label:'Last touch',value:'17 Sep · reply'},{label:'Opens',value:'2'},{label:'Clicks',value:'1'},{label:'LinkedIn',value:'—'}],outcome:{title:'Reply received',body:'The sequence stopped automatically and the account owner was notified.',tone:'success'},reply:'Interesting timing — we’re looking at this for Q4. Who would I talk to?'};
  if(status==='Meeting booked') return {...evidence,helper:'meeting recorded',campaignDetail:'Completed · meeting booked',steps:[step(first,'complete','Sent · opened 2×','15 Sep · 09:15'),step(second,'complete','Sent · reply received','17 Sep · 14:08')],metrics:[{label:'Last touch',value:'17 Sep · reply'},{label:'Opens',value:'3'},{label:'Clicks',value:'1'},{label:'LinkedIn',value:'—'}],outcome:{title:'Meeting booked · Thu 10:00',body:'Outreach stopped. The owner can prepare for the conversation.',tone:'success'},reply:'Thursday at 10 works for me. Looking forward to speaking with your team.'};
  if(status==='Bounced') return {...evidence,helper:'delivery failed',campaignDetail:'Stopped · email bounced',steps:[step(first,'failed','Delivery failed · address rejected','16 Sep · 08:42'),step(second,'pending','Stopped · email delivery failed')],metrics:[{label:'Last touch',value:'16 Sep · bounce'},{label:'Opens',value:'0'},{label:'Clicks',value:'0'},{label:'LinkedIn',value:'—'}],outcome:{title:'Email bounced',body:'The sequence stopped. Verify or replace the email address before restarting outreach.',tone:'danger'}};
  if(status==='Exited') return {...evidence,helper:'sequence ended',campaignDetail:'Completed · no reply',steps:[step(first,'complete','Sent · no reply','19 Aug'),step(second,'complete','Sent · no reply','22 Aug')],metrics:[{label:'Last touch',value:'22 Aug · email'},{label:'Opens',value:'1'},{label:'Clicks',value:'0'},{label:'LinkedIn',value:'—'}],outcome:{title:'Sequence completed · no reply',body:'The campaign ended after its final step. No further outreach is scheduled.',tone:'neutral'}};
  return evidence;
}
export function hydrateWebsiteVisitorJourneys(segments,campaigns) {
  const campaign=campaigns.find(item=>item.id==='visitor');
  if(!campaign)return segments;
  return segments.map(segment=>{
    if(segment.id!=='website-visitors')return segment;
    const next=copy(segment);next.journeys={...next.journeys};
    Object.entries(next.enrollment||{}).forEach(([id,status])=>{if(!next.journeys[id])next.journeys[id]=visitorJourneyEvidence(status,campaign);});
    return next;
  });
}
// A local-only review fixture makes the Website visitors segment useful for
// demonstrating the campaign lifecycle without representing a live send.
export function websiteVisitorLifecycleDemo(segments, accounts, contacts, campaigns) {
  const campaign=campaigns.find(item=>item.id==='visitor');
  if(!campaign)return segments;
  return segments.map(segment=>{
    if(segment.id!=='website-visitors')return segment;
    const next={...copy(segment),campaignId:campaign.id,drafts:{},enrollment:{},journeys:{}};
    const people=membership(next,accounts,contacts).people;
    const draftsFor=(person,approved=false)=>draftMessages(campaign,person,accounts.find(account=>account.id===person.acct)||{name:'the account'}).map(draft=>({...draft,approved}));
    people.slice(16,32).forEach(person=>{next.drafts[person.id]=draftsFor(person);});
    people.slice(32,48).forEach(person=>{next.drafts[person.id]=draftsFor(person,true);});
    const recorded=['Queued (demo)','In sequence','Engaged','Replied','Meeting booked','Bounced','Exited','Paused (demo)'];
    people.slice(48,112).forEach((person,index)=>{
      next.drafts[person.id]=draftsFor(person,true);
      next.enrollment[person.id]=recorded[Math.floor(index/8)];
      next.journeys[person.id]=visitorJourneyEvidence(next.enrollment[person.id],campaign);
    });
    return next;
  });
}
export const FIELDS = {
  fit: { label: 'ICP fit', type: 'number', scope: 'account' },
  eng: { label: 'Engagement', type: 'choice', scope: 'account', values: ['High','Medium','Low'] },
  industry: { label: 'Industry', type: 'choice', scope: 'account' },
  country: { label: 'HQ country', type: 'choice', scope: 'account' },
  empCount: { label: 'Employees', type: 'number', scope: 'account' },
  revenue: { label: 'Revenue ($M)', type: 'number', scope: 'account' },
  stage: { label: 'Funding stage', type: 'choice', scope: 'account' },
  techs: { label: 'Technology', type: 'choice', scope: 'account' },
  hiring: { label: 'Hiring department', type: 'choice', scope: 'account' },
  spiked: { label: 'Recent intent spike', type: 'boolean', scope: 'account' },
  title: { label: 'Job title', type: 'text', scope: 'person' },
  dept: { label: 'Department', type: 'choice', scope: 'person' },
  seniority: { label: 'Seniority', type: 'choice', scope: 'person' },
  verified: { label: 'Verified email', type: 'boolean', scope: 'person' },
};
export const OPERATORS = { number: ['gte','lte','eq'], text: ['contains','eq','not'], choice: ['eq','not'], boolean: ['eq'] };
export const OP_LABEL = {gte:'at least',lte:'at most',eq:'is',not:'is not',contains:'contains'};
export const rule = (field, value, op='eq') => ({id:uid(),field,op,value:String(value)});
export function validRule(r) {
  const f=FIELDS[r?.field],value=r?.value;
  if(!f || !OPERATORS[f.type]?.includes(r.op) || !['string','number','boolean'].includes(typeof value) || String(value).trim()==='') return false;
  if(f.type==='boolean') return value===true || value===false || value==='true' || value==='false';
  if(f.type==='number') {
    const number=Number(value);
    return typeof value!=='boolean' && Number.isFinite(number) && number>=0 && (r.field!=='fit'||number<=100) && (r.field!=='empCount'||Number.isInteger(number));
  }
  return true;
}
export function matchesRule(record,r) {
  if(!validRule(r)) return false;
  const v=record[r.field]; if(v===undefined||v===null) return false;
  if(FIELDS[r.field].type==='number') {
    if(!['number','string'].includes(typeof v) || String(v).trim()==='' || !Number.isFinite(Number(v))) return false;
    return r.op==='gte'?Number(v)>=Number(r.value):r.op==='lte'?Number(v)<=Number(r.value):Number(v)===Number(r.value);
  }
  const values=(Array.isArray(v)?v:[v]).map(x=>String(x).toLowerCase()),needle=String(r.value).toLowerCase();
  if(r.op==='not') return !values.includes(needle);
  return values.some(x=>r.op==='contains'?x.includes(needle):x===needle);
}
export function matchesRules(record,rules,logic='all') { return !rules.length || (logic==='any'?rules.some(r=>matchesRule(record,r)):rules.every(r=>matchesRule(record,r))); }
export function blankSegment(sources=[]) {
  return {id:uid(),name:'',description:'',mode:'dynamic',owner:'You',createdAt:Date.now(),updatedAt:Date.now(),archived:false,
    accountIds:[],contactIds:[],manualAccountIds:[],excludedAccountIds:[],excludedContactIds:[],autoPeople:true,
    accountRules:[],peopleRules:[],logic:'all',peopleLogic:'all',persona:'',sources:unique(sources.filter(Boolean)),
    exclusions:{blocklist:true,customers:true,opportunities:true,campaigns:false},campaignId:null,drafts:{},enrollment:{},history:[],events:[]};
}
export function manualSegment(seg,accounts,contacts,personaMatch=()=>true) {
  const current=membership(seg,accounts,contacts,personaMatch);
  return {...copy(seg),mode:'static',autoPeople:false,accountIds:current.accounts.map(a=>a.id),contactIds:current.people.map(c=>c.id),manualAccountIds:[]};
}
export function membership(seg,accounts,contacts,personaMatch=()=>true) {
  const excluded=new Set(seg.excludedAccountIds||[]),manual=new Set(seg.manualAccountIds||[]),fixed=new Set(seg.accountIds||[]);
  const pinned=new Set(seg.contactIds||[]),personExcluded=new Set(seg.excludedContactIds||[]);
  contacts.filter(c=>pinned.has(c.id)).forEach(c=>manual.add(c.acct));
  const allowed=a=>!(seg.exclusions?.blocklist&&a.excluded)&&!(seg.exclusions?.customers&&a.customer)&&!(seg.exclusions?.opportunities&&a.openOpportunity)&&!(seg.exclusions?.campaigns&&a.otherCampaign);
  const memberAccounts=accounts.filter(a=>!excluded.has(a.id)&&allowed(a)&&(manual.has(a.id)||(seg.mode==='static'?fixed.has(a.id):
    seg.accountRules.length>0&&(!seg.sources.length||seg.sources.includes(a.source))&&matchesRules(a,seg.accountRules,seg.logic))));
  const ids=new Set(memberAccounts.map(a=>a.id));
  const people=contacts.filter(c=>ids.has(c.acct)&&!personExcluded.has(c.id)&&(pinned.has(c.id)||(seg.autoPeople&&matchesRules(c,seg.peopleRules,seg.peopleLogic)&&(!seg.persona||personaMatch(c,seg.persona)))));
  return {accounts:memberAccounts,people};
}
export function addMembers(seg,kind,ids,accounts,contacts) {
  const next=copy(seg),target=new Set(ids);
  if(kind==='people') {
    next.contactIds=unique([...next.contactIds,...ids]);next.excludedContactIds=next.excludedContactIds.filter(id=>!target.has(id));
    const parents=contacts.filter(c=>target.has(c.id)).map(c=>c.acct);
    next.manualAccountIds=unique([...next.manualAccountIds,...parents]);next.excludedAccountIds=next.excludedAccountIds.filter(id=>!parents.includes(id));
  } else {
    const key=next.mode==='static'?'accountIds':'manualAccountIds';next[key]=unique([...next[key],...ids]);next.excludedAccountIds=next.excludedAccountIds.filter(id=>!target.has(id));
  }
  next.updatedAt=Date.now(); return next;
}
export function removeMembers(seg,kind,ids,contacts) {
  const next=copy(seg),target=new Set(ids);
  if(kind==='accounts') {
    next.accountIds=next.accountIds.filter(id=>!target.has(id));next.manualAccountIds=next.manualAccountIds.filter(id=>!target.has(id));
    next.excludedAccountIds=unique([...next.excludedAccountIds,...ids]);
    contacts.filter(c=>target.has(c.acct)).forEach(c=>{delete next.drafts[c.id];delete next.enrollment[c.id];});
  } else {
    next.contactIds=next.contactIds.filter(id=>!target.has(id));next.excludedContactIds=unique([...next.excludedContactIds,...ids]);
    ids.forEach(id=>{delete next.drafts[id];delete next.enrollment[id];});
  }
  next.updatedAt=Date.now();return next;
}
export function statusFor(seg,id) {
  if(!seg.campaignId) return 'Not enrolled';
  if(seg.enrollment[id]) return seg.enrollment[id];
  const drafts=seg.drafts[id];
  return !drafts?.length?'No drafts':drafts.every(d=>d.approved)?'Ready to enroll':'Awaiting approval';
}
// Approval and queue eligibility are deliberately separate: approved copy can
// still be held for missing contact data or a changed campaign sequence.
export function enrollmentGate(seg,contact,campaign) {
  const blocked=(code,reason)=>({ready:false,code,reason});
  if(seg?.archived) return blocked('archived','Restore this segment before queuing people.');
  if(!seg?.campaignId || !campaign) return blocked('no-campaign','Attach a campaign before queuing people.');
  if(campaign.id!==seg.campaignId) return blocked('campaign-mismatch','Review drafts for the currently attached campaign.');
  if(contact?.id===undefined || contact?.id===null) return blocked('missing-contact','Select a recorded contact before queuing.');
  if(seg.enrollment?.[contact.id]) return blocked('already-enrolled','This person already has an enrollment. Manage or resume it instead.');
  const steps=campaign.steps,drafts=seg.drafts?.[contact.id];
  if(!Array.isArray(steps) || !steps.length) return blocked('no-steps','Add campaign steps before preparing this sequence.');
  if(!Array.isArray(drafts) || !drafts.length) return blocked('no-drafts','Generate and review this person’s campaign drafts first.');
  if(drafts.length!==steps.length || drafts.some((draft,i)=>!draft || draft.channel!==steps[i]?.channel || draft.name!==steps[i]?.name || (draft.campaignId!==undefined && draft.campaignId!==campaign.id))) {
    return blocked('stale-drafts','The sequence has changed. Regenerate and review every current campaign step.');
  }
  if(steps.some(step=>!['Email','LinkedIn','Call'].includes(step.channel))) return blocked('unsupported-channel','Review the campaign’s unsupported channel before queuing.');
  if(drafts.some(draft=>typeof draft.body!=='string' || !draft.body.trim() || (draft.channel==='Email' && (typeof draft.subject!=='string' || !draft.subject.trim())))) {
    return blocked('incomplete-copy','Complete the message copy and email subjects before queuing.');
  }
  if(drafts.some(draft=>draft.approved!==true)) return blocked('unapproved','Review and approve every campaign step before queuing.');
  if(steps.some(step=>step.channel==='Email')) {
    if(typeof contact.email!=='string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) return blocked('missing-email','A recorded email address is required for this campaign.');
    if(contact.verified!==true) return blocked('unverified-email','Verify the recorded email address before queuing this person.');
  }
  return {ready:true,code:'ready',reason:''};
}
export function csvText(columns,rows) {
  const cell=v=>{let str=String(v??'');if(/^[=+\-@\t\r]/.test(str))str="'"+str;return '"'+str.replace(/"/g,'""')+'"';};
  return '\uFEFF'+[columns.map(c=>cell(c.label)).join(','),...rows.map(r=>columns.map(c=>cell(c.get(r))).join(','))].join('\r\n');
}
export const DEFAULT_CAMPAIGNS = [
  {id:'pricing',name:'Pricing follow-up',status:'Draft',steps:[{channel:'Email',name:'Relevant introduction'},{channel:'Email',name:'Useful follow-up'},{channel:'LinkedIn',name:'Connection request'}]},
  {id:'enterprise',name:'Enterprise nurture',status:'Draft',steps:[{channel:'LinkedIn',name:'Connection request'},{channel:'Email',name:'Executive introduction'},{channel:'Email',name:'Relevant proof'},{channel:'Call',name:'Owner call task'}]},
  {id:'visitor',name:'Visitor follow-up',status:'Draft',steps:[{channel:'Email',name:'Visit follow-up'},{channel:'Email',name:'Use-case follow-up'}]},
];
export function clarifySampleCopy(s) {
  const next={...s};
  if(s.id==='pricing-intent'&&s.description==='Strong-fit accounts with recent pricing activity.') next.description='Demo audience: ICP fit ≥ 85. Live pricing-page signals are not connected.';
  if(s.id==='website-visitors'&&s.description==='Known people at target accounts after a qualified visit.') next.description='Demo audience: high engagement. Live visitor events are not connected.';
  if(s.name==='RevOps leaders · Series B+ fintech'&&s.description==='A rule-based audience from your account and contact data.') next.name='RevOps leaders · high-fit fintech';
  return next;
}
export function seedSegments(accounts,contacts,legacy,legacyMembers) {
  const seededAt=Date.now();
  const existing=legacy.map((s,index)=>{
    const x={...blankSegment(),id:s.id,name:s.name,description:s.description,owner:s.owner||'You',mode:s.type.toLowerCase()};
    const old=legacyMembers(s);x.accountIds=unique(old.map(c=>c.acct));
    if(s.id==='pricing-intent')x.accountRules=[rule('fit',85,'gte')];
    else if(s.id==='website-visitors')x.accountRules=[rule('eng','High')];
    else if(x.mode==='dynamic')x.accountRules=[rule('fit',70,'gte')];
    return {...clarifySampleCopy(x),updatedAt:seededAt-(DEMO_RECENCY_HOURS[index%DEMO_RECENCY_HOURS.length]*36e5)};
  });
  const seeds=[
    ['RevOps leaders · high-fit fintech',[rule('industry','FinTech'),rule('fit',70,'gte')],[rule('dept','Revenue Operations')]],
    ['Finance leaders · verified email',[rule('fit',70,'gte')],[rule('dept','Finance'),rule('verified',true)]],
    ['High-fit accounts · high engagement',[rule('fit',85,'gte'),rule('eng','High')],[]],
    ['Salesforce accounts',[rule('techs','Salesforce')],[]],
    ['Singapore expansion',[rule('country','Singapore')],[]],
    ['Growth-stage fintech',[rule('industry','FinTech'),rule('stage','Series B')],[]],
    ['Recent intent spikes',[rule('spiked',true)],[]],
    ['ABM Tier 1',[],[]],
  ];
  for(const [index,[name,accountRules,peopleRules]] of seeds.entries()) {
    const x={...blankSegment(),name,description:accountRules.length?'A rule-based audience from your account and contact data.':'A curated named-account list.',accountRules,peopleRules};
    if(!accountRules.length){x.mode='static';x.accountIds=accounts.filter(a=>a.inProspects).slice(0,8).map(a=>a.id);}
    x.updatedAt=seededAt-(DEMO_RECENCY_HOURS[(existing.length+index)%DEMO_RECENCY_HOURS.length]*36e5);
    existing.push(x);
  }
  existing.push(sourceContactsDemo(accounts,seededAt));
  return existing;
}
export function draftMessages(campaign,contact,account,revision=0) {
  const first=contact.name.split(' ')[0];
  return campaign.steps.map((step,i)=>({id:uid(),campaignId:campaign.id,channel:step.channel,name:step.name,approved:false,revision,
    subject:step.channel==='Email'?`${account.name} · a quick question`:'',
    body:step.channel==='Call'?`Ask ${first} about the team's current priorities. Confirm the challenge before offering a next step. Log the outcome.`:
      step.channel==='LinkedIn'?`Hi ${first}, I'd welcome a conversation about your work at ${account.name}. Would you be open to connecting?`:
      `${first},\n\n${revision?'A different starting point: what would make the biggest difference for your team this quarter?':i?'Following up in case this is relevant to your team.':'I wanted to understand how your team approaches '+(contact.dept||'its current priorities')+'.'}\n\nWould a brief conversation be useful?\n\nBest,\nYour team` }));
}
