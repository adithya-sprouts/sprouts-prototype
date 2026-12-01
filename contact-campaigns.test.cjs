const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const M=require('./campaigns-model.js');
const P=require('./campaigns-people.js');
const source=fs.readFileSync(__dirname+'/campaigns-v2.js','utf8');
const method=source.slice(source.indexOf('    contactCampaignJourneys('),source.indexOf('    audiencePeople:'));

function setup(){
  const person={id:42,name:'Maya Rao',company:'One',email:'maya@one.test'},other={id:43,name:'Maya Rao',company:'Two'};
  const campaign=(id,channels)=>({...M.create(id),id,status:'Running',contactIds:[42],steps:channels.map((channel,index)=>({...M.step(channel),id:id+'-'+index})),contactStates:{42:'Active'}});
  const first=campaign('first',['Email','Call','Email','Call']),second=campaign('second',['LinkedIn','Call']),archived=campaign('archived',[]),excluded=campaign('removed',['Email']),unrelated=campaign('other',['Call']);
  archived.archived=true;second.contactIds=[];second.segmentIds=['segment'];excluded.excluded=[42];unrelated.contactIds=[43];
  first.dialerRecords={a:{key:'a',person:42,step:'first-1',outcome:'Interested',time:'2026-11-26T10:00:00Z',recordingPlan:[{file:'audio/test.wav',at:0,offset:0,duration:1}]},foreign:{key:'foreign',person:43,step:'first-1',outcome:'Meeting booked'}};
  first.contactPositions={42:'first-2'};
  const db={campaigns:[first,second,archived,excluded,unrelated]},seen=[];
  const calls=campaign=>Object.values(campaign.dialerRecords||{});
  const context={load(){},db,M,people:()=>[person,other],peopleCallCache:new Map([['stale',[]]]),window:{SproutsCampaignPeople:P},
    audience:campaign=>M.recipientIds(campaign,[{id:'segment',contactIds:[42]}]).map(id=>[person,other].find(p=>p.id===id)).filter(Boolean),
    contactState:(campaign,p)=>campaign.contactStates?.[p.id]||'Ready',
    campaignPeopleCalls:calls,peopleJourney:(campaign,p)=>P.journey(campaign,p,{calls:calls(campaign),state:campaign.contactStates?.[p.id]}),
    profileJourneyBody(campaign,p,state,selected,options){seen.push({id:campaign.id,person:p.id,state,selected,options});return 'Shared journey for '+campaign.id;}};
  const api=vm.runInNewContext('({'+method+'})',context);
  return {db,person,seen,context,read:contact=>api.contactCampaignJourneys(contact||{sourceContactId:42})};
}

test('a contact sees every enrolled campaign, including segment membership and archived campaigns, without excluded or unrelated memberships',()=>{
  const view=setup(),before=JSON.stringify(view.db),results=view.read();
  assert.deepEqual(Array.from(results,row=>row.id),['first','second','archived']);
  assert.deepEqual(Array.from(results,row=>row.total),[4,2,0]);
  assert.equal(results[0].completed,2);assert.equal(results[1].completed,0);assert.equal(results[2].status,'Archived');
  assert.equal(results[0].lastAt,'2026-11-26T10:00:00Z');assert.equal(results[1].lastAt,'');
  assert.equal(JSON.stringify(view.db),before);
  assert.equal(view.context.peopleCallCache.size,0);
  assert.ok(view.seen.every(call=>call.options.heading===false&&call.options.showDates===true));
});

test('missing contacts stay empty and call-recording plans remain scoped to the selected contact and campaign',()=>{
  const view=setup();assert.equal(view.read({sourceContactId:999,name:'Maya Rao',accountName:'One'}).length,0);
  const results=view.read();assert.deepEqual(Array.from(results[0].recordings,row=>row.key),['a']);
  assert.equal(results[1].recordings.length,0);results[0].recordings[0].plan[0].duration=999;
  assert.equal(view.db.campaigns[0].dialerRecords.a.recordingPlan[0].duration,1);
});

test('the contact tab supplies the displayed company when a profile fixture has no account field',()=>{
  const html=fs.readFileSync(__dirname+'/index.html','utf8');
  const renderer=html.slice(html.indexOf('function paiProspectContactViewMarkup('),html.indexOf('function paiProspectEnrichPhone('));
  let supplied;
  const render=vm.runInNewContext(renderer+';paiProspectContactViewMarkup',{window:{SproutsContactCampaigns:{render(person){supplied=person;return '<section>Linked campaigns</section>';}}},paiContactLucide:()=>''});
  const markup=render({name:'Anita Rao',email:'anita.r@philips.com'},{},'campaigns','Philips');
  assert.equal(supplied.accountName,'Philips');assert.equal(supplied.name,'Anita Rao');
  assert.match(markup,/<h3>Campaigns<\/h3>/);assert.match(markup,/Linked campaigns/);
});
