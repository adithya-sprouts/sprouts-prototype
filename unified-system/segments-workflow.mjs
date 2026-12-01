// Shared, pure behavior for the September 18 Segments checkpoints.
import {copy, enrollmentGate, draftMessages} from './segments-model.mjs';
const ENDED = new Set(['exited','completed','cancelled','canceled','replied','meeting booked','bounced']);
export const isActiveEnrollment = status => !!status && !ENDED.has(String(status).toLowerCase());

// Workspace-owned: segment edits/removal/archive must not release a sequence lock.
export function enrollmentRegistry(store) {
  const registry=copy(store.sequenceEnrollments || {});
  for(const segment of store.segments || []) for(const [id,status] of Object.entries(segment.enrollment || {})) {
    if(segment.campaignId && isActiveEnrollment(status) && !registry[id]) registry[id]={campaignId:segment.campaignId,segmentId:segment.id,status};
  }
  return registry;
}
export function activeEnrollmentFor(store, contact) {
  const entry=store.sequenceEnrollments?.[contact?.id];
  if(entry && isActiveEnrollment(entry.status)) return entry;
  for(const segment of store.segments || []) {
    const status=segment.enrollment?.[contact?.id];
    if(segment.campaignId && isActiveEnrollment(status))return {campaignId:segment.campaignId,segmentId:segment.id,status};
  }
  if(contact?.activeSequenceId) return {campaignId:contact.activeSequenceId,status:'In sequence'};
  return null;
}
export function sequenceGate(store, segment, contact, campaign) {
  const active=activeEnrollmentFor(store,contact);
  if(active) {
    const name=store.campaigns?.find(c=>c.id===active.campaignId)?.name || 'another sequence';
    return {ready:false,code:'active-sequence',reason:`Already in ${name}. End the existing sequence before adding this contact to another.`,active};
  }
  return enrollmentGate(segment,contact,campaign);
}
export function editableContact(store,segment,contact) {
  return !!contact && !segment.archived && !segment.enrollment?.[contact.id] && !activeEnrollmentFor(store,contact);
}
export function completeDrafts(segment,id,campaign) {
  const drafts=segment.drafts?.[id];
  return !!campaign?.steps?.length && drafts?.length===campaign.steps.length && drafts.every((d,i)=>
    d.channel===campaign.steps[i].channel && d.name===campaign.steps[i].name && (!d.campaignId || d.campaignId===campaign.id) &&
    typeof d.body==='string' && d.body.trim() && (d.channel!=='Email' || typeof d.subject==='string' && d.subject.trim()));
}
export function bulkPlan(store,segment,people,campaign) {
  const editable=people.filter(c=>editableContact(store,segment,c));
  return {
    missing:campaign?editable.filter(c=>!segment.drafts?.[c.id]?.length):[],
    existing:campaign?editable.filter(c=>segment.drafts?.[c.id]?.length):[],
    pending:editable.filter(c=>completeDrafts(segment,c.id,campaign)&&segment.drafts[c.id].some(d=>!d.approved)),
    ready:people.filter(c=>sequenceGate(store,segment,c,campaign).ready),
    sequenced:people.filter(c=>activeEnrollmentFor(store,c)),
  };
}
export function approveSelected(store,segment,people,campaign) {
  const next=copy(segment), ids=bulkPlan(store,segment,people,campaign).pending.map(c=>c.id);
  for(const id of ids)next.drafts[id]=next.drafts[id].map(d=>({...d,approved:true}));
  return {segment:next,ids};
}
export function queueSelected(store,segment,people,campaign) {
  const next=copy(segment), registry=enrollmentRegistry(store), ids=[], blocked=[];
  for(const contact of people) {
    const gate=sequenceGate({...store,sequenceEnrollments:registry},next,contact,campaign);
    if(!gate.ready){blocked.push({id:contact.id,reason:gate.reason});continue;}
    next.enrollment[contact.id]='Queued (demo)';
    registry[contact.id]={campaignId:campaign.id,segmentId:segment.id,status:'Queued (demo)',at:Date.now()};
    ids.push(contact.id);
  }
  return {segment:next,registry,ids,blocked};
}

export function composeDrafts(campaign, contact, account, brief, revision=0) {
  const context=String(brief.context || '').trim(), first=contact.name.split(' ')[0];
  return draftMessages(campaign,contact,account,revision).map((draft,i)=>({...draft,
    body:draft.channel==='Call'?`Discuss ${context || "the team's priorities"} with ${first}. Confirm the challenge and agree on a next step.`:
      `${brief.tone==='formal'?'Hello':'Hi'} ${first},\n\n${i?`I wanted to follow up on what may be most useful for ${account.name} right now.`:context || `I’d like to understand your team's priorities at ${account.name}.`}${brief.length==='short'?'':`\n\nWould it help to explore what this could mean for your ${contact.dept || 'team'} priorities?`}\n\n${brief.tone==='direct'?'Open to a brief call?':'Would a brief conversation be useful?'}${draft.channel==='Email'?'\n\nBest,\nYour team':''}`,
  }));
}
export const REQUIRED_PEOPLE_COLUMNS = ['name', 'title', 'email', 'phone', 'status'];

export function nextSort(current, key) {
  return {key, direction:current.key === key && current.direction === 'asc' ? 'desc' : 'asc'};
}

export function sortRecords(records, sort, value = (record, key) => record[key]) {
  if (!sort?.key) return [...records];
  const direction = sort.direction === 'desc' ? -1 : 1;
  return [...records].sort((a, b) => {
    const av = value(a, sort.key), bv = value(b, sort.key);
    const compared = typeof av === 'number' && typeof bv === 'number'
      ? av - bv : String(av ?? '').localeCompare(String(bv ?? ''), undefined, {numeric:true, sensitivity:'base'});
    return direction * compared;
  });
}

export function contactFieldState(contact, field) {
  const raw = typeof contact[field] === 'string' ? contact[field].trim() : '';
  const value = /^(?:—|-|not enriched|not available|unavailable)$/i.test(raw) ? '' : raw;
  const state = contact.enrichment?.[field];
  if (state === 'pending') return {value:'', label:'Enrichment pending', tone:'warning'};
  if (state === 'failed') return {value:'', label:'Enrichment failed', tone:'danger'};
  if (!value || state === 'not-enriched') return {value:'', label:'Not enriched', tone:''};
  // Legacy masked emails are shown only when their existing verified flag is set.
  if (value.includes('*') && !contact.verified) return {value:'', label:'Not enriched', tone:''};
  return {value, label:'Enriched', tone:'positive'};
}

export function creationModeDraft(draft, mode, availableSources = []) {
  // Switching a NEW segment's creation path never snapshots dynamic matches.
  return {...draft, mode, accountIds:[], contactIds:[], manualAccountIds:[],
    excludedAccountIds:[], excludedContactIds:[], accountRules:[], peopleRules:[],
    persona:'', autoPeople:mode === 'dynamic', sources:mode === 'dynamic' ? [...new Set(availableSources.filter(Boolean))] : []};
}
