import {statusFor, enrollmentGate} from './segments-model.mjs';

// Preview fixtures are presentation-only. They never enter segment storage.
export const JOURNEY_STATES = Object.freeze(['Not enrolled', 'Awaiting approval', 'Queued', 'In sequence', 'Engaged', 'Replied', 'Meeting booked', 'Bounced', 'Exited']);
export const isDemoEnrollment = status => status === 'Queued (demo)' || status === 'Paused (demo)';
export const canEditJourneyDrafts = (segment, contactId) => !!segment && contactId !== undefined && contactId !== null && !segment.archived && !segment.enrollment?.[contactId];
const TERMINAL = new Set(['Replied', 'Meeting booked', 'Bounced', 'Exited']);
const METRICS = ['Last touch', 'Opens', 'Clicks', 'LinkedIn'];
const TONES = { 'Awaiting approval':'warning', Queued:'accent', 'In sequence':'accent', Engaged:'accent', Replied:'success', 'Meeting booked':'success', Bounced:'danger', Exited:'neutral', 'Ready to enroll':'success', 'Approved · held':'warning', 'Queued (demo)':'accent', 'Paused (demo)':'warning' };
const text = value => typeof value === 'string' ? value : '';
const SEQUENCE = [
  {channel:'LinkedIn', name:'Connection request'},
  {channel:'Email', name:'Intro email'},
  {channel:'Email', name:'Value follow-up'},
  {channel:'Call', name:'Call task'},
];
const PREVIEW_HELPERS = {'Not enrolled':'no campaign attached', 'Awaiting approval':'draft ready', Queued:'approved · ready to start', 'In sequence':'step 2 of 4 · email', Engaged:'opened · clicked', Replied:'owner notified', 'Meeting booked':'Thu 10:00', Bounced:'email undeliverable', Exited:'no reply · 30d'};

function previewJourney(status) {
  const hasCampaign = status !== 'Not enrolled';
  const sentCount = ['Replied','Meeting booked','Exited'].includes(status) ? 4 : status === 'Engaged' ? 2 : ['In sequence','Bounced'].includes(status) ? 1 : 0;
  const activeIndex = status === 'In sequence' ? 1 : status === 'Engaged' ? 2 : -1;
  const steps = hasCampaign ? SEQUENCE.map((step, index) => {
    const completed = index < sentCount, active = index === activeIndex;
    const nextQueued = status === 'Queued' && index === 0;
    return {...step,
      state:status === 'Bounced' && index === 1 ? 'failed' : completed ? 'complete' : active ? 'active' : ['Awaiting approval','Bounced'].includes(status) ? 'pending' : 'ready',
      detail:status === 'Bounced' && index === 1 ? 'Delivery failed · address unavailable' : completed ? ['Sent · accepted',status === 'Engaged'?'Sent · opened 2× · clicked':'Sent · opened 2× · no reply','Sent · clicked','Task completed'][index] : status === 'Awaiting approval' ? 'Draft ready · awaiting review' : active || nextQueued ? 'Scheduled · next in sequence' : status === 'Bounced' ? 'Stopped · email delivery failed' : 'Approved · not sent',
      time:completed ? ['3 Sep','4 Sep','6 Sep','7 Sep'][index] : active || nextQueued ? 'Today · 14:00' : status === 'Bounced' && index === 1 ? '4 Sep' : '—',
    };
  }) : [];
  const outcomes = {
    Replied:{title:'Replied · handed to owner',body:'Sequence paused for human takeover.',tone:'success'},
    'Meeting booked':{title:'Meeting booked · Thu 10:00',body:'Outreach stopped. Handed off to Opportunities for the owner to prepare for the conversation.',tone:'success'},
    Bounced:{title:'Email bounced',body:'Sequence stopped. Review the address before any new outreach.',tone:'danger'},
    Exited:{title:'Exited · no reply after 30 days',body:'This sequence has ended. No further steps are scheduled.',tone:'neutral'},
    Engaged:{title:'Engagement detected',body:'Email opened and a link clicked. The sequence is still active.',tone:'accent'},
  };
  const touched = sentCount > 0;
  const campaignDetail = {Replied:'Earlier play · finished 7 Sep · replied', 'Meeting booked':'Earlier play · meeting booked', Bounced:'Earlier play · stopped 4 Sep', Exited:'Earlier play · ended after 30 days'}[status] || 'Current play · 4 steps';
  return {status,tone:TONES[status] || 'neutral',helper:PREVIEW_HELPERS[status],campaignName:hasCampaign?'Pricing-intent fast follow':'',
    campaignDetail:hasCampaign?campaignDetail:'No campaign attached',steps,
    metrics:METRICS.map((label,i)=>({label,value:touched?[sentCount>1?'4 Sep · email':'3 Sep · LinkedIn',sentCount>1?'2':'0',sentCount>2 || status === 'Engaged'?'1':'0','Accepted'][i]:'—'})),
    outcome:outcomes[status] || null,reply:status === 'Replied'?'Interesting timing — we’re looking at this for Q4. Who would I talk to?':status === 'Meeting booked'?'Thursday at 10 works for me. Looking forward to speaking with your team.':null,
    action:null,preview:true};
}

/**
 * Optional recorded evidence: segment.journeys[contact.id] may contain
 * {campaignId, helper, campaignDetail, steps:[{channel,name,detail,time,state}],
 * metrics:[{label,value}], outcome:{title,body,tone}, reply}.
 * No evidence is inferred from a contact's row position or numeric ID.
 */
export function journeyFor(segment, contact, campaign, {previewState} = {}) {
  if (JOURNEY_STATES.includes(previewState)) return previewJourney(previewState);
  const seg = {...segment, drafts:segment?.drafts || {}, enrollment:segment?.enrollment || {}};
  const id = contact?.id;
  const attached = !!seg.campaignId;
  const matchingCampaign = campaign?.id === seg.campaignId ? campaign : null;
  let status = statusFor(seg, id);
  const canonical = JOURNEY_STATES.find(state=>state.toLowerCase() === String(status).trim().toLowerCase());
  if (canonical) status = canonical;
  const gate = enrollmentGate(seg, contact, matchingCampaign);
  if (status === 'Ready to enroll' && !gate.ready) status = 'Approved · held';
  const rawEvidence = attached ? seg.journeys?.[id] : null;
  const evidence = rawEvidence && rawEvidence.campaignId === seg.campaignId ? rawEvidence : {};
  const drafts = Array.isArray(seg.drafts[id]) ? seg.drafts[id] : [];
  const helpers = {
    'Not enrolled':'no campaign attached', 'No drafts':'drafts not generated',
    'Awaiting approval':'drafts need review', 'Ready to enroll':'approved · ready to queue',
    'Approved · held':gate.reason || 'review required before queuing',
    'Queued (demo)':'queued locally · no outreach sent', 'Paused (demo)':'paused locally · no outreach sent',
    Queued:'queued', 'In sequence':'sequence active', Engaged:'engagement recorded',
    Replied:'reply recorded', 'Meeting booked':'meeting recorded', Bounced:'delivery failed', Exited:'sequence ended',
  };
  let steps = Array.isArray(matchingCampaign?.steps) ? matchingCampaign.steps.map((step,index)=>{
    const draft = drafts[index];
    const matches = draft?.channel === step.channel && draft?.name === step.name && (!draft.campaignId || draft.campaignId === seg.campaignId);
    return {channel:text(step.channel),name:text(step.name),detail:TERMINAL.has(status)?'Historical step details unavailable':matches?draft.approved?'Draft approved · delivery not recorded':'Draft awaiting approval':'No draft generated',time:'—',state:!TERMINAL.has(status) && matches && draft.approved?'ready':'pending'};
  }) : [];
  if (Array.isArray(evidence.steps)) steps = evidence.steps.map(step=>({channel:text(step.channel),name:text(step.name),detail:text(step.detail) || 'No delivery details recorded',time:text(step.time) || '—',state:['pending','ready','active','complete','failed'].includes(step.state)?step.state:'pending'}));
  const metrics = METRICS.map(label=>{
    const metric = Array.isArray(evidence.metrics) ? evidence.metrics.find(item=>item.label === label) : null;
    return {label,value:typeof metric?.value === 'number' && Number.isFinite(metric.value)?String(metric.value):text(metric?.value) || '—'};
  });
  const outcome = evidence.outcome && text(evidence.outcome.title) ? {title:text(evidence.outcome.title),body:text(evidence.outcome.body),tone:['neutral','warning','accent','success','danger'].includes(evidence.outcome.tone)?evidence.outcome.tone:'neutral'} : TERMINAL.has(status) ? {title:status,body:'No further outcome details are recorded.',tone:TONES[status] || 'neutral'} : null;
  // Terminal and existing enrollments are never offered generate/review/attach.
  const action = seg.archived || TERMINAL.has(status) || (attached && seg.enrollment[id]) ? null : !attached?'attach':!matchingCampaign?null:status === 'No drafts'?'generate':['Awaiting approval','Ready to enroll','Approved · held'].includes(status)?'review':null;
  return {status,tone:TONES[status] || 'neutral',helper:text(evidence.helper) || helpers[status] || 'status recorded',
    campaignName:text(matchingCampaign?.name),campaignDetail:text(evidence.campaignDetail) || (attached?matchingCampaign?`${matchingCampaign.steps?.length || 0} campaign steps`:'Campaign details unavailable':'No campaign attached'),
    steps,metrics,outcome,reply:text(evidence.reply) || null,action,preview:false};
}
