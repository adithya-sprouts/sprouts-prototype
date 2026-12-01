import test from 'node:test';
import assert from 'node:assert/strict';
import {JOURNEY_STATES, journeyFor, isDemoEnrollment, canEditJourneyDrafts} from './segments-journey.mjs';

const contact = {id:'person-1',email:'person@example.com',verified:true};
const campaign = {id:'campaign-1',name:'Recorded campaign',steps:[{channel:'Email',name:'Intro'}]};
const segment = {campaignId:campaign.id,drafts:{},enrollment:{}};
const approved = {channel:'Email',name:'Intro',subject:'Hello',body:'A real recorded draft.',approved:true,campaignId:campaign.id};

test('nine reference states have isolated read-only previews',()=>{
  assert.equal(JOURNEY_STATES.length,9);
  for(const state of JOURNEY_STATES){
    const result = journeyFor(segment,contact,campaign,{previewState:state});
    assert.equal(result.status,state);
    assert.equal(result.preview,true);
    assert.equal(result.action,null);
    assert.equal(result.steps.length,state === 'Not enrolled'?0:4);
    assert.equal(result.metrics.length,4);
  }
});

test('no campaign means no fabricated outreach, metrics, or reply',()=>{
  const result = journeyFor({...segment,campaignId:null,enrollment:{[contact.id]:'Replied'}},contact,campaign);
  assert.equal(result.status,'Not enrolled');
  assert.equal(result.preview,false);
  assert.equal(result.action,'attach');
  assert.equal(result.reply,null);
  assert.deepEqual(result.steps,[]);
  assert.ok(result.metrics.every(metric=>metric.value === '—'));
});

test('actual draft lifecycle and enrollment gates remain authoritative',()=>{
  assert.equal(journeyFor(segment,contact,campaign).status,'No drafts');
  assert.equal(journeyFor(segment,contact,campaign).action,'generate');
  const withDrafts = {...segment,drafts:{[contact.id]:[{...approved,approved:false}]}};
  assert.equal(journeyFor(withDrafts,contact,campaign).status,'Awaiting approval');
  assert.equal(journeyFor(withDrafts,contact,campaign).action,'review');
  const ready = {...segment,drafts:{[contact.id]:[approved]}};
  assert.equal(journeyFor(ready,contact,campaign).status,'Ready to enroll');
  const held = journeyFor(ready,{...contact,verified:false},campaign);
  assert.equal(held.status,'Approved · held');
  assert.match(held.helper,/Verify/);
  assert.equal(held.steps[0].detail,'Draft approved · delivery not recorded');
});

test('all recorded enrollment states are preserved without fictional sends',()=>{
  for(const state of [...JOURNEY_STATES.filter(state=>state!=='Not enrolled'),'Queued (demo)','Paused (demo)','Approved · held']){
    const result = journeyFor({...segment,enrollment:{[contact.id]:state}},contact,campaign);
    assert.equal(result.status,state);
    assert.equal(result.action,null);
    assert.equal(result.reply,null);
    assert.ok(result.metrics.every(metric=>metric.value==='—'));
    assert.ok(result.steps.every(step=>step.state==='pending'));
  }
});

test('explicit evidence is copied, campaign-scoped, and not mutated',()=>{
  const original = {...segment,enrollment:{[contact.id]:'replied'},journeys:{[contact.id]:{
    campaignId:campaign.id,helper:'owner notified',steps:[{channel:'Email',name:'Intro',detail:'Sent · replied',time:'7 Sep',state:'complete'}],
    metrics:[{label:'Opens',value:2}],outcome:{title:'Replied',body:'Handed to owner',tone:'success'},reply:'Please call next week.'
  }}};
  const saved = JSON.stringify(original);
  const result = journeyFor(original,contact,campaign);
  assert.equal(result.status,'Replied');
  assert.equal(result.reply,'Please call next week.');
  assert.equal(result.metrics[1].value,'2');
  result.steps[0].detail='changed'; result.outcome.body='changed';
  assert.equal(JSON.stringify(original),saved);
  const stale = journeyFor({...original,journeys:{[contact.id]:{...original.journeys[contact.id],campaignId:'old'}}},contact,campaign);
  assert.equal(stale.reply,null);
  assert.ok(stale.metrics.every(metric=>metric.value==='—'));
});

test('terminal states cannot offer enrollment-related actions',()=>{
  for(const state of ['Replied','Meeting booked','Bounced','Exited']){
    const result = journeyFor({...segment,enrollment:{[contact.id]:state},drafts:{[contact.id]:[approved]}},contact,campaign);
    assert.equal(result.action,null);
    assert.equal(result.outcome.title,state);
  }
  assert.equal(journeyFor({...segment,archived:true,campaignId:null},contact,campaign).action,null);
});

test('invalid previews use actual records, preview objects are independent',()=>{
  assert.equal(journeyFor(segment,contact,campaign,{previewState:'unknown'}).preview,false);
  const first = journeyFor(segment,contact,campaign,{previewState:'Replied'});
  first.steps[0].name='modified';
  assert.equal(journeyFor(segment,contact,campaign,{previewState:'Replied'}).steps[0].name,'Connection request');
  assert.equal(journeyFor(segment,contact,{...campaign,id:'wrong'}).action,null);
});

test('preview timelines agree with their state and show the next scheduled touch',()=>{
  const preview = state=>journeyFor(segment,contact,campaign,{previewState:state});
  const engaged = preview('Engaged');
  assert.deepEqual(engaged.steps.map(step=>step.state),['complete','complete','active','ready']);
  assert.match(engaged.steps[1].detail,/clicked/);
  assert.equal(engaged.metrics.find(metric=>metric.label==='Clicks').value,'1');
  assert.notEqual(engaged.steps[2].time,'—');
  assert.match(preview('Queued').steps[0].detail,/Scheduled/);
  assert.notEqual(preview('Queued').steps[0].time,'—');
  assert.notEqual(preview('In sequence').steps[1].time,'—');
  assert.deepEqual(preview('Bounced').steps.map(step=>step.state),['complete','failed','pending','pending']);
  assert.match(preview('Bounced').steps[2].detail,/Stopped/);
  assert.ok(!/[“”]/.test(preview('Replied').reply));
  assert.match(preview('Meeting booked').outcome.body,/Opportunities/);
  assert.ok(preview('Meeting booked').reply);
});

test('terminal statuses without evidence do not imply scheduled or ready steps',()=>{
  for(const status of ['Replied','Meeting booked','Bounced','Exited']){
    const result = journeyFor({...segment,enrollment:{[contact.id]:status},drafts:{[contact.id]:[approved]}},contact,campaign);
    assert.ok(result.steps.every(step=>step.state==='pending'));
    assert.ok(result.steps.every(step=>step.detail==='Historical step details unavailable'));
  }
});

test('draft edits cannot reset existing enrollments, only exact demo states can pause or resume',()=>{
  assert.equal(canEditJourneyDrafts(segment,contact.id),true);
  assert.equal(canEditJourneyDrafts({...segment,archived:true},contact.id),false);
  assert.equal(canEditJourneyDrafts(segment,undefined),false);
  assert.equal(canEditJourneyDrafts(undefined,contact.id),false);
  for(const status of [...JOURNEY_STATES,'Queued (demo)','Paused (demo)','unrecognized']){
    assert.equal(canEditJourneyDrafts({...segment,enrollment:{[contact.id]:status}},contact.id),false);
    assert.equal(isDemoEnrollment(status),status==='Queued (demo)' || status==='Paused (demo)');
  }
  assert.equal(isDemoEnrollment('queued (demo)'),false);
});
