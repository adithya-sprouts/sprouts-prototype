/* Campaign-scoped, channel-aware People activity. Drafts remain distinct from delivery. */
(function(host){
  'use strict';
  const id=value=>String(value??'');
  const time=value=>Number.isFinite(+new Date(value))?+new Date(value):0;
  const newest=rows=>[...rows].sort((a,b)=>time(b.time||b.at)-time(a.time||a.at))[0];
  function orderedSteps(campaign){
    const result=[],seen=new Set();
    function add(step,label){
      if(seen.has(step.id))return;
      seen.add(step.id);result.push({...step,number:label});
      (campaign.steps||[]).filter(child=>child.branchOf===step.id)
        .sort((a,b)=>(a.branchPath==='yes'?0:1)-(b.branchPath==='yes'?0:1))
        .forEach((child,i)=>add(child,label+'.'+(child.branchPath==='yes'?1:child.branchPath==='no'?2:i+1)+'.1'));
    }
    (campaign.steps||[]).filter(step=>!step.branchOf).forEach((step,i)=>add(step,String(i+1)));
    (campaign.steps||[]).filter(step=>!seen.has(step.id)).forEach(step=>add(step,String(result.length+1)));
    return result;
  }
  function authored(campaign,person,step){return campaign.messages?.[person.id]?.[step.id]||'';}
  const companyKey=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
  function companyAccount(person,accounts=[]){
    const matches=accounts.filter(account=>companyKey(account.name)===companyKey(person.company));
    const linked=matches.find(account=>id(account.id)===id(person.acct));
    const account=linked?.logo?linked:matches.find(account=>account.logo)||linked||matches[0]||null;
    if(!account?.logo&&companyKey(person.company)==='loom')return {...account,name:person.company,logo:'assets/company-logos/loom.png'};
    return account;
  }
  function seedReview(campaign,people,{now=Date.now(),protectedIds=[],callable=person=>!!person.phone}={}){
    if(campaign.id!=='campaign-2'||!campaign.demo||campaign.peopleReviewVersion||campaign.archived||!['Running','Paused'].includes(campaign.status))return false;
    const steps=orderedSteps(campaign);
    if(steps.some(step=>step.branchOf)||steps.length<4||!steps.some(step=>step.channel==='Email')||!steps.some(step=>step.channel==='LinkedIn')||steps.at(-1)?.channel!=='Call'||steps.filter(step=>step.channel==='Call').length!==1)return false;
    const protectedPeople=new Set(protectedIds.map(id)),excluded=new Set((campaign.excluded||[]).map(id));
    const hasRecord=person=>Object.values(campaign.dialerRecords||{}).some(record=>id(record.person??record.id)===id(person.id));
    const candidates=people.filter(person=>!protectedPeople.has(id(person.id))&&!excluded.has(id(person.id))&&!hasRecord(person)&&
      !['Paused','Replied','Excluded','Finished'].includes(campaign.contactStates?.[person.id])&&!Object.keys(campaign.peopleActivity?.[person.id]||{}).length).slice(0,12);
    if(!candidates.length)return false;
    const callIndex=steps.findIndex(step=>step.channel==='Call');
    const emailIndexes=steps.flatMap((step,index)=>step.channel==='Email'?[index]:[]);
    const replyIndex=emailIndexes.filter(index=>index<callIndex).at(-1)??emailIndexes[0];
    let elapsed=0;
    const stepOffsets=steps.map(step=>{elapsed+=(step.waitHours!==undefined?Number(step.waitHours):Number(step.wait||0)*24)||0;return elapsed*3600000;});
    const base=Number(now)-elapsed*3600000-2*86400000;
    campaign.peopleActivity||={};campaign.contactPositions||={};campaign.contactStates||={};campaign.dialerRecords||={};
    candidates.forEach((person,slot)=>{
      const kind=slot%8,first=person.name.split(' ')[0],company=person.company||'your team';
      const outcome=kind===1?'Meeting booked':kind===3?'Not answered':kind===6?'Interested':'';
      const called=!!outcome&&callable(person),replied=kind===2;
      const atIndex=called?callIndex+1:replied?replyIndex+1:kind===4?Math.max(1,callIndex-1):kind===5?Math.max(1,callIndex-2):kind===7?0:callIndex;
      const events=campaign.peopleActivity[person.id]={};
      steps.forEach((step,index)=>{
        if(index>=atIndex||step.channel==='Call')return;
        const at=new Date(base+stepOffsets[index]+slot*180000).toISOString();
        const connection=step.channel==='LinkedIn'&&/connection|invite/i.test(step.name+' '+step.options?.type);
        if(!['Email','LinkedIn','SMS','WhatsApp'].includes(step.channel))return;
        const subject=index===emailIndexes[0]?'Following up on your interest in Sprouts':'A few ideas for '+company;
        const body=connection?'':step.channel==='LinkedIn'?`Hi ${first}, thanks for connecting. I noticed your team is exploring ways to improve outbound. Happy to share how Sprouts brings account signals and contact data together.`:
          index===emailIndexes[0]?`Hi ${first},\n\nThanks for taking a look at Sprouts. Teams use us to find the right accounts, enrich contact data and coordinate outreach across email, LinkedIn and calls.\n\nWould it be useful to walk through how this could fit ${company}’s workflow?\n\nBest,\nThe Sprouts team`:
          `Hi ${first},\n\nA quick follow-up with a little more context. Sprouts helps teams prioritise buying signals and keep their prospect data current, so reps can focus on the next conversation.\n\nHappy to put together a short walkthrough for ${company}. Is next week a good time?\n\nBest,\nThe Sprouts team`;
        events[step.id]=[{type:connection?'connected':'sent',status:connection?'Connected':'Sent',time:at,subject:step.channel==='Email'?subject:'',body,sample:true}];
        if(step.channel==='Email')events[step.id].push({type:'opened',status:'Opened',time:new Date(+new Date(at)+1800000).toISOString(),sample:true});
        if(replied&&index===replyIndex)events[step.id].push({type:'replied',direction:'inbound',status:'Replied',time:new Date(+new Date(at)+7200000).toISOString(),body:`Hi, this looks relevant for ${company}. We’re reviewing how we build and enrich our outbound lists. Could you send a short overview and a few times for next week?`,sample:true});
      });
      if(called){
        const step=steps[callIndex],auto=['Autopilot','AI agent'].includes(step.options?.callMode)||step.options?.callPanel?.mode==='Autopilot';
        const recordTime=new Date(Number(now)-(slot+1)*3600000).toISOString(),recordKey='people-review-'+person.id+'-'+step.id;
        const answered=outcome!=='Not answered',speaker=auto?'Ridge':'You';
        campaign.dialerRecords[recordKey]={key:recordKey,id:id(person.id),person:id(person.id),step:step.id,mode:auto?'Autopilot':'Live Assist',outcome,time:recordTime,duration:answered?12:0,
          sample:true,from:step.options?.callPanel?.from||step.options?.callFrom||'+1 (415) 555 0168',
          transcript:answered?`0:00 ${speaker}: Hi ${first}, I’m following up on the note about Sprouts. Is this a good time?\n0:04 ${person.name}: Yes, we’re looking at how to improve our outbound lists.\n0:08 ${speaker}: Let’s set up a short walkthrough for your team.\n0:11 ${person.name}: ${outcome==='Meeting booked'?'Sounds good. Please send a calendar invite.':'Please send me the details by email.'}`:'',
          ...(answered?{recording:'audio/live-generic-3.wav'}:{}),
          nextAction:outcome==='Meeting booked'?'Send calendar invite and product overview':outcome==='Interested'?'Send product overview and follow up next week':'Try again during the next calling window',
          notes:answered?'Discussed outbound workflow and agreed on a follow-up.':'No answer. No conversation recorded.',
          contact:{name:person.name,company:person.company,role:person.title||'',photo:person.photo&&!/^(?:\.\.\/|https?:|data:)/i.test(person.photo)?'../'+person.photo:person.photo||''}};
        campaign.contactStates[person.id]='Finished';delete campaign.contactPositions[person.id];
      }else if(replied){campaign.contactStates[person.id]='Replied';delete campaign.contactPositions[person.id];}
      else campaign.contactPositions[person.id]=steps[Math.min(atIndex,steps.length-1)].id;
    });
    campaign.status='Running';campaign.peopleReviewVersion=1;
    return true;
  }
  function recordedEvents(campaign,person,step){
    const entries=campaign.peopleActivity?.[person.id]?.[step.id];
    return entries?(Array.isArray(entries)?entries:[entries]):[];
  }
  // Only the original historical demo campaigns have illustrative delivery events.
  // New, copied and draft campaigns never gain delivery from authored message text.
  function demoEvent(campaign,person,step,index,currentIndex,personalize){
    if(!campaign.demo||!campaign.sampleContactPositions||!/^campaign-[123]$/.test(campaign.id)||campaign.status==='Draft'||step.branchOf||index>=currentIndex||!['Email','LinkedIn','SMS','WhatsApp'].includes(step.channel))return null;
    const first=person.name?.split(' ')[0]||'there',company=person.company||'your team';
    const demoBody=step.channel==='LinkedIn'?`Hi ${first}, thanks for connecting. I’d love to hear how ${company} is finding and prioritizing the right accounts today.`:index===0?`Hi ${first},\n\nI’m reaching out to learn how ${company} finds the right accounts and keeps prospect data up to date. Sprouts brings account signals and verified contact data into one place.\n\nWould you be open to a quick conversation?`:`Hi ${first},\n\nFollowing up on my earlier note. Teams use Sprouts to spend less time building lists and more time having relevant conversations.\n\nWould a short walkthrough be useful for ${company}?`;
    const base=(time(campaign.created)||Date.UTC(2026,10,23,9))-(campaign.steps.length+1)*86400000;
    const at=new Date(base+index*86400000+((Number(person.id)||0)%120)*60000).toISOString();
    const connection=step.channel==='LinkedIn'&&/connection|invite/i.test(step.name+' '+step.options?.type);
    return {type:connection?'connected':'sent',status:connection?'Connected':'Sent',time:at,
      subject:step.channel==='Email'?(index===0?'A quick question for '+company:'Following up on my earlier note'):'',
      body:connection?'':demoBody,sample:true};
  }
  function journey(campaign,person,{calls=[],state='',personalize=value=>value}={}){
    const steps=orderedSteps(campaign),position=campaign.contactPositions?.[person.id];
    const positionIndex=steps.findIndex(step=>step.id===position);
    const lastCallIndex=Math.max(-1,...calls.filter(call=>id(call.person??call.id)===id(person.id)).map(call=>steps.findIndex(step=>step.id===call.step)));
    const currentIndex=positionIndex>=0?positionIndex:lastCallIndex>=0?Math.min(lastCallIndex+1,steps.length):state==='Finished'?-1:0;
    return steps.map((step,index)=>{
      const records=calls.filter(call=>call.step===step.id&&id(call.person??call.id)===id(person.id));
      const call=newest(records);
      const events=recordedEvents(campaign,person,step);
      const illustrative=!events.length?demoEvent(campaign,person,step,index,currentIndex,personalize):null;
      const event=newest(illustrative?[illustrative]:events);
      const outboundEvents=events.filter(entry=>entry.type!=='replied'&&entry.direction!=='inbound');
      const outbound=newest(outboundEvents.filter(entry=>['sent','message'].includes(entry.type)||entry.body||entry.text))||illustrative;
      const hasDelivery=!!illustrative||outboundEvents.some(entry=>['sent','delivered','opened','message'].includes(entry.type));
      const draft=authored(campaign,person,step);
      let label='',tone='quiet',phase=index<currentIndex?'done':index===currentIndex?'current':'upcoming';
      if(step.branchOf&&position!==step.id&&!event&&!call)phase='upcoming';
      if(call){
        label=call.outcome||'Called';phase=/pending|in progress|on call/i.test(label)?'current':'done';
        tone=/not interested|do not|wrong number/i.test(label)?'negative':/meeting|interested/i.test(label)?'positive':/callback/i.test(label)?'warning':'quiet';
      }else if(event){
        label=event.status||({replied:'Replied',sent:'Sent',delivered:'Delivered',opened:'Opened',connected:'Connected',invited:'Request sent',failed:'Failed'})[event.type]||'Completed';
        tone=/failed|bounced/i.test(label)?'negative':/replied|connected|accepted/i.test(label)?'positive':'blue';phase='done';
      }else if(state==='Excluded') {label='Excluded';phase='upcoming';}
      else if(phase==='done')label='Step completed';
      else if(state==='Finished'){label='Skipped';phase='upcoming';}
      else if(state==='Replied'){label='Stopped after reply';phase='upcoming';}
      else if(state==='Paused'&&phase==='current'){label='Paused';tone='warning';}
      else if(step.channel==='Call')label=phase==='current'?'Yet to call':'Not reached';
      else if(draft)label='Draft ready';
      else if(step.channel==='Wait')label=phase==='current'?'Waiting':'Not reached';
      else label=phase==='current'?'Next step':'Not reached';
      const replies=events.filter(entry=>entry.type==='replied'||entry.direction==='inbound');
      return {step,index,number:step.number,label,tone,phase,call,records,outbound,events:event?[event,...events.filter(item=>item!==event)]:events,event,draft,replies,
        at:call?.time||event?.time||event?.at||'',
        subject:outbound?.subject||(hasDelivery?'':campaign.subjects?.[person.id]?.[step.id]||personalize(step.subject||'',person,campaign,step)),
        body:outbound?.body||outbound?.text||(hasDelivery?'':draft)||'',
        detail:call?(call.nextAction||call.notes||''):event?.detail||''};
    });
  }
  function summary(rows){
    const current=rows.find(row=>row.phase==='current')||[...rows].reverse().find(row=>row.phase==='done')||rows[0];
    const latest=[...rows].filter(row=>row.at).sort((a,b)=>time(b.at)-time(a.at))[0];
    return {current,latest,completed:rows.filter(row=>row.phase==='done').length,total:rows.length};
  }
  function relative(value,now=Date.now()){
    const at=time(value);if(!at)return '—';
    const minutes=Math.max(0,Math.floor((now-at)/60000));
    return minutes<1?'Just now':minutes<60?minutes+' min ago':minutes<1440?Math.floor(minutes/60)+' hr ago':minutes<10080?Math.floor(minutes/1440)+'d ago':new Date(at).toLocaleDateString(undefined,{month:'short',day:'numeric'});
  }
  function absolute(value){return time(value)?new Date(value).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';}
  function mediaUrl(value){
    if(!value)return '';
    const text=String(value);
    if(/^(?:data:audio\/|blob:|https?:\/\/)/i.test(text))return text;
    if(/^\/?studio\//.test(text))return './'+text.replace(/^\//,'');
    if(/^(?:\.\/)?audio\//.test(text))return './studio/'+text.replace(/^\.\//,'');
    return '';
  }
  async function captureAudio(parts){
    const Audio=host.AudioContext||host.webkitAudioContext;
    if(!Audio||!parts.length||parts.length>64)throw new Error('Invalid recording');
    const context=new Audio({sampleRate:24000});
    try{
      const clips=await Promise.all(parts.map(async part=>{
        const url=mediaUrl(part.file);if(!url)throw new Error('Invalid recording clip');
        const response=await fetch(url);if(!response.ok)throw new Error('Missing clip');
        return context.decodeAudioData(await response.arrayBuffer());
      }));
      const rate=24000,duration=Math.max(...parts.map(part=>part.at+part.duration));
      if(!Number.isFinite(duration)||duration<=0||duration>180)throw new Error('Invalid recording duration');
      const frames=Math.ceil(duration*rate),wav=new ArrayBuffer(44+frames*2),view=new DataView(wav);
      const label=(at,text)=>{for(let i=0;i<text.length;i++)view.setUint8(at+i,text.charCodeAt(i));};
      label(0,'RIFF');view.setUint32(4,36+frames*2,true);label(8,'WAVE');label(12,'fmt ');
      view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
      view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
      label(36,'data');view.setUint32(40,frames*2,true);
      parts.forEach((part,i)=>{
        const source=clips[i].getChannelData(0),start=Math.round(part.at*rate),offset=Math.round(part.offset*rate);
        const length=Math.min(Math.round(part.duration*rate),frames-start,source.length-offset);
        if(start<0||offset<0)return;
        for(let n=0;n<length;n++)view.setInt16(44+(start+n)*2,Math.round(Math.max(-1,Math.min(1,source[n+offset]))*32767),true);
      });
      return new Blob([wav],{type:'audio/wav'});
    }finally{await context.close();}
  }
  function resolveContact(contact,directory=[]){
    const sourceId=contact?.sourceContactId??contact?.id;
    if(sourceId!=null&&String(sourceId)!=='')return directory.find(person=>String(person.id)===String(sourceId))||null;
    const normalize=value=>String(value||'').trim().toLowerCase();
    const email=normalize(contact?.email);
    if(/^[^\s@*•]+@[^\s@]+\.[^\s@]+$/.test(email)){
      const matches=directory.filter(person=>normalize(person.email)===email);
      if(matches.length)return matches.length===1?matches[0]:null;
    }
    const name=normalize(contact?.name),company=normalize(contact?.company||contact?.accountName);
    if(!name||!company)return null;
    const matches=directory.filter(person=>normalize(person.name)===name&&normalize(person.company||person.accountName)===company);
    return matches.length===1?matches[0]:null;
  }
  const api={orderedSteps,journey,summary,relative,absolute,mediaUrl,captureAudio,companyAccount,seedReview,resolveContact};
  host.SproutsCampaignPeople=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
