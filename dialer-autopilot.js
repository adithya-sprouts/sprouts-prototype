/* Shared Autopilot campaign data and local sample campaigns. */
(function(host){
  'use strict';
  const base=value=>String(value||'').replace(/ · v\d+$/,'');
  function agent(step,agents){
    const panel=step.options?.callPanel||{};
    const configured=panel.agent||'Ridge · Outbound qualifier';
    return agents.find(a=>a.id===panel.agentId)||agents.find(a=>base(a.name)===base(configured))||null;
  }
  function sampleMeeting(campaign,stepId,record){
    if(record.meeting||record.sample!==true||record.mode!=='Autopilot'||record.outcome!=='Meeting booked')return record;
    const booked=new Date(record.time);if(!Number.isFinite(+booked))return record;
    const person=record.contact||campaign.sourcePeople?.find(person=>String(person.id)===String(record.person??record.id))||{};
    const panel=campaign.steps?.find(step=>step.id===stepId)?.options?.callPanel||{};
    const startsAt=new Date(record.nextDate||'');
    if(!Number.isFinite(+startsAt)){
      startsAt.setTime(+booked);startsAt.setUTCDate(startsAt.getUTCDate()+1);startsAt.setUTCHours(16,0,0,0);
      while([0,6].includes(startsAt.getUTCDay()))startsAt.setUTCDate(startsAt.getUTCDate()+1);
    }
    const calendar=panel.calendar&&!/^demo calendar$/i.test(String(panel.calendar).trim())?panel.calendar:'dharam@sprouts.ai';
    return {...record,meeting:{title:'Meeting booked',startsAt:startsAt.toISOString(),bookedAt:record.time,timezone:person.timezone||'America/New_York',durationMinutes:Number(panel.duration)||30,calendar,attendeeName:person.name||'',attendee:person.email||''}};
  }
  function records(campaign,stepId,saved={}){
    const result=[...(saved.records||[])];
    for(const [key,record] of Object.entries(campaign.dialerRecords||{})){
      if(record.step===stepId&&!result.some(r=>r.key===key))result.push({...record,key,id:String(record.person??record.id)});
    }
    return result.map(record=>sampleMeeting(campaign,stepId,record));
  }
  function recording(record){
    if(record?.recording)return record.recording;
    if(record?.recordingPlan?.length||record?.mode!=='Autopilot'||!record.transcript&&!(Number(record.duration)>0))return '';
    if(/not answered|no answer|unanswered/i.test(record.outcome||''))return '';
    const voice=/daniel/i.test(record.voice||'')?'daniel':'samantha';
    return 'audio/call-'+voice+'-'+(/meeting|booked/i.test(record.outcome||'')?'meeting':'followup')+'.wav';
  }
  function metrics(people,records){
    const ids=new Set(people.map(p=>String(p.id)));
    return {contacts:people.length,contacted:people.filter(p=>p.record).length,calls:records.filter(r=>ids.has(String(r.id))).length,
      interested:people.filter(p=>p.callStatus==='Interested').length,meetings:people.filter(p=>p.callStatus==='Meeting booked').length,
      rejected:people.filter(p=>p.callStatus==='Not interested').length};
  }
  const outcomeDefinitions=[
    {id:'meeting',label:'Meeting booked',group:'reached',tone:'blue',match:/meeting|booked/i},
    {id:'interested',label:'Interested',group:'reached',tone:'green',match:/^(?:interested|qualified)/i},
    {id:'callback',label:'Callback later',group:'reached',tone:'amber',match:/call[ -]?back/i},
    {id:'followup',label:'Follow up',group:'reached',tone:'amber',match:/follow[ -]?up/i},
    {id:'not-interested',label:'Not interested',group:'reached',tone:'pink',match:/not interested|rejected|declined/i},
    {id:'wrong-person',label:'Wrong person',group:'reached',tone:'muted',match:/wrong person/i},
    {id:'optout',label:'Do not call again',group:'reached',tone:'pink',match:/do not call|asked not to be called|asks? to stop|asked to stop/i},
    {id:'customer',label:'Existing customer',group:'reached',tone:'green',match:/existing customer/i},
    {id:'not-answered',label:'Not answered',group:'not-reached',tone:'muted',match:/not answered|no answer|unanswered|couldn.t reach|no pickup|no response/i},
    {id:'voicemail',label:'Voicemail',group:'not-reached',tone:'neutral',match:/voicemail/i},
    {id:'phone-menu',label:'Phone menu',group:'not-reached',tone:'quiet',match:/phone menu|\bivr\b/i},
    {id:'busy',label:'Busy',group:'not-reached',tone:'neutral',match:/\bbusy\b/i},
    {id:'wrong-number',label:'Wrong number',group:'not-reached',tone:'quiet',match:/wrong number/i},
    {id:'stopped',label:'Stopped',group:'not-reached',tone:'quiet',match:/cancelled|canceled|stopped by/i},
    {id:'failed',label:'Call failed',group:'not-reached',tone:'quiet',match:/failed|unreachable|invalid number|disconnected/i}
  ];
  function summary(people=[],records=[]){
    const scope=new Map(people.filter(person=>person.id!=null).map(person=>[String(person.id),person]));
    const calls=[],seen=new Set(),called=new Set();
    const add=record=>{
      const id=String(record.id??record.person),key=record.key||record;
      if(!scope.has(id)||seen.has(key))return;
      seen.add(key);called.add(id);calls.push(record);
    };
    records.forEach(add);
    // A saved latest record can exist before its full history is available.
    for(const [id,person] of scope)if(person.record&&!called.has(id))add({...person.record,id});
    const buckets=new Map();
    let talkSeconds=0,timedCalls=0;
    for(const record of calls){
      const label=String(record.outcome||'').trim();
      const definition=outcomeDefinitions.find(item=>item.match.test(label))||{id:'other:'+label,label:label||'No outcome saved',group:'other',tone:'quiet'};
      if(!buckets.has(definition.id))buckets.set(definition.id,{id:definition.id,label:definition.label,group:definition.group,tone:definition.tone,count:0});
      buckets.get(definition.id).count++;
      const seconds=Number(record.duration);
      if(definition.group==='reached'&&Number.isFinite(seconds)&&seconds>0){talkSeconds+=seconds;timedCalls++;}
    }
    const rate=count=>calls.length?Math.round(count/calls.length*100):0;
    const groups=[['reached','Reached a person'],['not-reached','Didn’t reach a person'],['other','Other outcomes']].map(([id,label])=>{
      const rows=[...buckets.values()].filter(row=>row.group===id).sort((a,b)=>{
        const order=value=>{const index=outcomeDefinitions.findIndex(item=>item.id===value);return index<0?outcomeDefinitions.length:index;};
        return order(a.id)-order(b.id)||a.label.localeCompare(b.label);
      }).map(row=>({...row,percent:rate(row.count)}));
      const count=rows.reduce((sum,row)=>sum+row.count,0);
      return {id,label,count,percent:rate(count),rows};
    });
    return {contacts:scope.size,called:called.size,remaining:scope.size-called.size,calls:calls.length,percent:scope.size?Math.round(called.size/scope.size*100):0,
      reached:groups[0].count,reachedPercent:groups[0].percent,talkSeconds:Math.round(talkSeconds),averageSeconds:timedCalls?Math.round(talkSeconds/timedCalls):null,groups};
  }
  function seed(db,M){
    if(db.autopilotSamplesVersion)return false;
    const agents=host.SproutsDialerModel.defaultAgents();
    const contacts=[
      ['Priya Sharma','Razorpay','VP of Revenue Operations','priya-sharma'],['Kenji Watanabe','Ramp','Director of Sales','kenji-watanabe'],
      ['Sofia Duarte','Brex','Head of Growth','sofia-duarte'],['Sam Whitfield','Linear','Revenue Operations Lead','sam-whitfield'],
      ['Claire Donovan','Notion','Sales Operations Lead','claire-donovan'],['Mark Sullivan','Carta','Chief Financial Officer','mark-sullivan'],
      ['Aria Novak','Navan','VP of Sales','aria-novak'],['Hana Sato','Gusto','Director of Operations','hana-sato'],
      ['Ryan Mitchell','Chargebee','Head of Revenue','ryan-mitchell'],['Tom Fletcher','Loom','Sales Operations Manager','tom-fletcher'],
      ['Marco Ferrari','Vercel','Director of Partnerships','marco-ferrari'],['Arun Nair','Stripe','VP of Growth','arun-nair'],
      ['Elena Vasquez','Miro','Chief Revenue Officer','elena-vasquez'],['Hannah Berg','Monzo','Director of Sales','hannah-berg'],
      ['Rebecca Hall','Figma','VP of Marketing','rebecca-hall'],['Meera Krishnan','Klarna','Head of Operations','meera-krishnan'],
      ['Divya Menon','Brex','VP of Finance','divya-menon'],['Chris Dalton','Ramp','Director of Revenue','chris-dalton']
    ];
    const specs=[
      ['inbound','Inbound demo qualification',agents[0],18,12,'Running','Qualify demo requests and book a discovery call.'],
      ['events','Webinar follow-up',agents[2],16,8,'Paused','Follow up with webinar attendees and identify their next priority.'],
      ['renewals','Renewal check-in',agents[1],14,5,'Running','Check renewal plans and connect interested customers with the team.']
    ];
    specs.forEach(([slug,name,voice,count,called,status,goal],campaignIndex)=>{
      const id='sample-autopilot-'+slug;
      if(db.campaigns.some(c=>c.id===id))return;
      const campaign=M.create(name),step=M.step('Call','Agent follow-up');
      Object.assign(campaign,{id,name,status,goal,autopilotSample:true,callingJourney:true,sampleCallingAudience:true,steps:[step]});
      step.id=id+'-call';step.options.callMode='AI agent';
      step.options.callPanel={mode:'Autopilot',agent:voice.name+' · v'+voice.version,agentId:voice.id,from:'+1 (415) 555 0126',brief:goal,calendar:'',ready:true};
      campaign.settings.days=['Mon','Tue','Wed','Thu','Fri'];campaign.settings.start='09:00';campaign.settings.end='18:00';
      campaign.sourcePeople=contacts.slice(0,count).map(([name,company,title,photo],i)=>({id:964100+campaignIndex*100+i,name,company,title,photo:'assets/avatars/'+photo+'.png',verified:true,email:'contact'+i+'@example.test',country:'United States',location:i%2?'New York, United States':'San Francisco, United States',timezone:i%2?'America/New_York':'America/Los_Angeles',phone:'+1 (202) 555-'+String(100+i+campaignIndex*100).padStart(4,'0')}));
      campaign.contactIds=campaign.sourcePeople.map(p=>p.id);
      campaign.contactPositions=Object.fromEntries(campaign.contactIds.map(id=>[id,step.id]));
      campaign.dialerRecords={};
      const outcomes=['Interested','Meeting booked','Not interested','Voicemail','Interested','Not answered','Callback later','Meeting booked'];
      campaign.sourcePeople.slice(0,called).forEach((person,i)=>{
        const outcome=outcomes[i%outcomes.length],key=id+'-record-'+i;
        const answered=!['Voicemail','Not answered'].includes(outcome);
        campaign.dialerRecords[key]={person:String(person.id),step:step.id,key,time:new Date(Date.now()-(i+1)*3600000).toISOString(),mode:'Autopilot',outcome,agentId:voice.id,agentName:voice.name,
          duration:answered?86+i*7:0,notes:'Sample call for this campaign.',sample:true,from:step.options.callPanel.from,voice:'Samantha',
          transcript:answered?'0:00 '+voice.name.split(' · ')[0]+': Hi '+person.name.split(' ')[0]+', this is an AI assistant calling for Sprouts. Do you have a minute?\n0:05 '+person.name+': '+(outcome==='Not interested'?'Thanks, but this is not a priority right now.':outcome==='Meeting booked'?'Yes, let’s book a discovery call.':'Please send me the details by email.'):'',contact:{...person,role:person.title,photo:'../'+person.photo}};
        campaign.dialerRecords[key]=sampleMeeting(campaign,step.id,campaign.dialerRecords[key]);
      });
      db.campaigns.push(campaign);
    });
    db.autopilotSamplesVersion=1;
    return true;
  }
  // Refill this presentation once after earlier demo resets. Later resets stay empty.
  function restorePresentation(db,contexts,now=Date.now()){
    if(db.autopilotPresentationVersion>=1)return false;
    const examples={
      'sample-autopilot-inbound':{status:'Running',calls:12},
      'sample-autopilot-events':{status:'Paused',calls:8},
      'sample-autopilot-renewals':{status:'Running',calls:5}
    };
    const outcomes=['Interested','Meeting booked','Not interested','Voicemail','Not answered','Callback later','Interested','Meeting booked'];
    for(const [index,ctx] of contexts.entries()){
      const campaign=db.campaigns.find(c=>c.id===ctx.id),step=campaign?.steps.find(s=>s.id===ctx.step);
      if(ctx.mode!=='Autopilot'||!campaign||!step||campaign.archived||!ctx.voiceAgent)continue;
      const example=examples[campaign.id];
      if(example)campaign.status=example.status;
      if(!['Running','Paused'].includes(campaign.status))continue;
      if(ctx.history?.length||Object.values(campaign.dialerRecords||{}).some(record=>record.step===ctx.step))continue;
      const people=ctx.people.filter(person=>person.atStep&&person.presentationEligible!==false&&String(person.id)!==String(ctx.activeId||'')&&!person.restriction&&host.SproutsDialerModel.callable([person]).length);
      const count=Math.min(people.length,example?.calls||8),voice=ctx.voiceAgent;
      campaign.dialerRecords||={};
      people.slice(0,count).forEach((person,i)=>{
        const outcome=outcomes[i%outcomes.length],answered=!['Voicemail','Not answered'].includes(outcome);
        const key=campaign.id+'-presentation-'+ctx.step+'-'+person.id;
        const time=new Date(now-((i+1)*12+index*3)*60000).toISOString();
        const name=voice.name.split(' · ')[0],first=person.name.split(' ')[0];
        const answer=outcome==='Meeting booked'?'Yes, let’s book a discovery call.':outcome==='Not interested'?'Thanks, but this is not a priority right now.':outcome==='Callback later'?'Could you call me tomorrow afternoon?':'Please send me the details by email.';
        const from=step.options?.callPanel?.from||ctx.numbers?.[0]||'+1 (415) 555 0126';
        const contact=Object.fromEntries(['id','name','company','role','photo','email','timezone','phone','country','location'].map(field=>[field,person[field]||'']));
        const record={key,person:String(person.id),step:ctx.step,time,mode:'Autopilot',outcome,agentId:voice.id,agentName:voice.name,voice:'Samantha',from,sample:true,
          duration:answered?86+i*19:outcome==='Voicemail'?18:0,
          transcript:answered?'0:00 '+name+': Hi '+first+', this is an AI assistant calling for Sprouts. Do you have a minute?\n0:05 '+person.name+': '+answer:'',
          notes:outcome==='Meeting booked'?'Discovery meeting confirmed with the contact.':outcome==='Interested'?'Interested in learning more. Send a product overview and pricing.':outcome==='Callback later'?'Requested a follow-up call tomorrow afternoon.':outcome==='Not interested'?'No current need. No follow-up requested.':outcome==='Voicemail'?'Reached voicemail.':'The call was not answered.',
          nextAction:outcome==='Interested'?'Email product overview and pricing':outcome==='Callback later'?'Call back tomorrow afternoon':'',contact};
        if(outcome==='Callback later')record.nextDate=new Date(now+86400000).toISOString();
        campaign.dialerRecords[key]=sampleMeeting(campaign,ctx.step,record);
      });
    }
    db.autopilotPresentationVersion=1;
    return true;
  }
  const api={agent,records,metrics,summary,seed,recording,restorePresentation};
  host.SproutsAutopilot=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
