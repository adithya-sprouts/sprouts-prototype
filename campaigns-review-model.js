/* Shared campaign review rules. Pure helpers also run in Node tests. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SproutsCampaignReview=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  function customSchedule(settings){return settings.customSchedule||{name:'Campaign schedule',country:'US',timezone:settings.timezone==='UTC'?'UTC':'America/New_York',contactTimezone:settings.timezone==='Recipient timezone',skipHolidays:false,windows:days.map(day=>({day,enabled:settings.days.includes(day),from:settings.start,to:settings.end}))};}
  function resolveSchedule(settings,saved=[]){return saved.find(s=>s.id===settings.scheduleId)||customSchedule(settings);}
  function syncSchedule(settings,saved=[]){
    const s=resolveSchedule(settings,saved),active=s.windows.filter(w=>w.enabled);
    if(!active.length)return s;
    settings.days=active.map(w=>w.day);settings.start=active.reduce((v,w)=>w.from<v?w.from:v,'24:00');settings.end=active.reduce((v,w)=>w.to>v?w.to:v,'00:00');
    settings.timezone=s.contactTimezone?'Recipient timezone':s.timezone;settings.skipHolidays=!!s.skipHolidays;
    return s;
  }
  function flowLabels(steps,waitHours){
    const labels=new Map();let elapsed=0,index=0;
    for(const step of steps.filter(s=>!s.branchOf)){
      elapsed+=waitHours(step);index++;labels.set(step.id,`Step ${index} · Day ${Math.floor(elapsed/24)+1}`);
      if(step.channel!=='Condition')continue;
      const monitor=Number(step.monitorHours)||0;
      for(const [branch,path] of ['yes','no'].entries()){
        let branchElapsed=elapsed+monitor,childIndex=0;
        for(const child of steps.filter(s=>s.branchOf===step.id&&s.branchPath===path)){
          branchElapsed+=waitHours(child);labels.set(child.id,`Step ${index}.${branch+1}.${++childIndex} · Day ${Math.floor(branchElapsed/24)+1}`);
        }
      }
      elapsed+=monitor;
    }
    return labels;
  }
  const standardStatuses=[
    ['interested','Interested','Positive'],['meeting-request','Meeting request','Positive'],['information-request','Information request','Positive'],
    ['not-now','Not now','Neutral'],['wrong-person','Wrong person / Referral','Neutral'],['out-of-office','Out of office','Neutral'],
    ['not-interested','Not interested','Negative'],['do-not-contact','Do not contact','Negative']
  ].map(([id,name,group])=>({id,name,group,standard:true}));
  const groups=['Positive','Neutral','Negative'];
  function validateStatus(value,custom=[]){
    if(!value.name?.trim())return 'Enter a status name.';
    if(value.name.trim().length>40)return 'Use 40 characters or fewer.';
    if(!groups.includes(value.group))return 'Choose a group.';
    if(!value.instructions?.trim())return 'Add AI instructions to describe matching replies.';
    if(value.instructions.length>1000)return 'Use 1,000 characters or fewer for AI instructions.';
    if(!value.id&&custom.length>=10)return 'You can create up to 10 custom statuses.';
    if([...standardStatuses,...custom].some(s=>s.id!==value.id&&s.name.toLowerCase()===value.name.trim().toLowerCase()))return 'A status with this name already exists.';
    return '';
  }
  const legacy={'Question':'information-request','Wrong person':'wrong-person','Unsubscribe':'do-not-contact'};
  function statusId(value){return legacy[value]||standardStatuses.find(s=>s.name===value||s.id===value)?.id||value||'needs-review';}
  function classify(text,custom=[]){
    const t=String(text||'').toLowerCase();
    if(!t.trim())return 'needs-review';
    const rules=[['do-not-contact',/unsubscribe|remove me|do not contact|stop (email|contact)/],['out-of-office',/out of (the )?office|on (annual )?leave|auto.?reply/],['not-interested',/not interested|no thanks|not a fit/],['wrong-person',/wrong person|contact .+ instead|owns .+ now|moved to/],['not-now',/not now|not a priority|circle back|next quarter/],['meeting-request',/thursday|send me times|schedule|meet next|book a|calendar/],['information-request',/does it|can you share|send.+(pricing|details|information)|how does/],['interested',/interested|looks relevant|sounds good|this is timely/]];
    if(rules[0][1].test(t))return rules[0][0];
    for(const s of custom){const phrases=s.instructions.toLowerCase().split(/[,;\n]+/).map(p=>p.trim()).filter(p=>p.length>2);if(phrases.some(p=>t.includes(p)))return s.id;}
    return rules.slice(1).find(([,r])=>r.test(t))?.[0]||'needs-review';
  }
  function contactKey(person){return 'person:'+String(person.name||'').trim().toLowerCase().replace(/\s+/g,' ')+'|'+String(person.company||'').trim().toLowerCase();}
  function statusCounts(assignments,campaignId,channel,catalog){return catalog.map(s=>({...s,count:Object.values(assignments).filter(a=>(a.contexts?.some(x=>x.campaignId===campaignId&&x.channel===channel)||a.campaignId===campaignId&&a.channel===channel)&&a.status===s.id).length}));}
  const ideas=[['Mention recent funding','Ask about hiring plans','Share a quick win','Reference their post'],['Offer a useful resource','Revisit their priorities','Invite a quick conversation','Share a customer example']];
  function generateDraft({channel='Email',firstEmail=true,instruction='',tone='Professional',length='Short',goal='Start a conversation',language='English',campaignGoal=''}){
    const hello={English:'Hi {first|there},',Spanish:'Hola {first|hola},',French:'Bonjour {first|bonjour},',German:'Hallo {first|hallo},'}[language]||'Hi {first|there},';
    const ask={English:{'Book a meeting':'Would you be open to a 15-minute conversation next week?','Start a conversation':'Is this something your team is thinking about?','Share a resource':'Would it be useful if I sent a short resource?','Follow up':'Would now be a useful time to pick this up?','Re-engage':'Has this moved up your priority list?'},Spanish:{'Book a meeting':'¿Tendrías 15 minutos la próxima semana?','Start a conversation':'¿Es algo que tu equipo está considerando?','Share a resource':'¿Te serviría un breve recurso?','Follow up':'¿Sería un buen momento para retomar esto?','Re-engage':'¿Ha cambiado tu prioridad sobre este tema?'},French:{'Book a meeting':'Auriez-vous 15 minutes la semaine prochaine ?','Start a conversation':'Est-ce un sujet pour votre équipe ?','Share a resource':'Une courte ressource vous serait-elle utile ?','Follow up':'Serait-ce le bon moment pour en reparler ?','Re-engage':'Ce sujet est-il devenu une priorité ?'},German:{'Book a meeting':'Hätten Sie nächste Woche 15 Minuten Zeit?','Start a conversation':'Ist das ein Thema für Ihr Team?','Share a resource':'Wäre eine kurze Ressource hilfreich?','Follow up':'Wäre jetzt ein guter Zeitpunkt, daran anzuknüpfen?','Re-engage':'Ist dieses Thema inzwischen wichtiger geworden?'}}[language];
    const context=language==='English'?(instruction.trim()?(/^invite them to /i.test(instruction.trim())?'I’d like to invite you to '+instruction.trim().replace(/^invite them to /i,'').replace(/[.!?]+$/,'')+'.':`I thought this would be a useful topic for {company|your team}: ${instruction.trim().replace(/[.!?]+$/,'')}.`):`I noticed {company|your team} is growing. ${campaignGoal?'I thought it would be useful to compare approaches to '+campaignGoal.toLowerCase()+'.':'I thought a short conversation about your outreach priorities might be useful.'}`):{Spanish:'Me gustaría compartir una idea para {company|tu equipo}.',French:'Je souhaite partager une idée pour {company|votre équipe}.',German:'Ich möchte eine Idee für {company|Ihr Team} teilen.'}[language];
    const detail=length==='Long'?'\n\nWe bring prospect research and outreach together so your team can spend more time on relevant conversations. I can share a practical example based on your priorities.':length==='Medium'?'\n\nI can share a practical example of how teams bring research and outreach together.':'';
    const opening=tone==='Direct'&&language==='English'?'Quick question for {company|your team}.':tone==='Casual'&&language==='English'?'Hope your week is going well.':tone==='Friendly'&&language==='English'?'Hope you’re having a good week.':'';
    return {subject:channel==='Email'&&firstEmail?(instruction.trim()?instruction.trim().replace(/^invite them to /i,'Join us for ').slice(0,72):'A thought for {company|your team}'):channel==='LinkedIn'?'':'',body:[hello,opening,context+(language==='English'?detail:''),ask?.[goal]||ask?.['Start a conversation'],...(channel==='Email'?['{signature}']:[])].filter(Boolean).join('\n\n')};
  }
  function improve(text,action){
    const clean=String(text||'').replace(/[ \t]+/g,' ').replace(/\bi\b/g,'I').replace(/\s+([,.!?])/g,'$1');
    const notes={'Improve writing':'Smoothed the wording and removed extra spacing.','Make shorter':'Shortened the draft while keeping its main question.','More personal':'Added a company reference with a fallback.','Stronger call to action':'Added a clear next-step question.','Change tone':'Changed the opening to a friendlier tone.','Fix grammar only':'Fixed capitalization and punctuation spacing.'};
    let body=clean;
    if(action==='Make shorter'){const paragraphs=clean.split(/\n\n+/);body=paragraphs.length>3?[paragraphs[0],paragraphs[1],paragraphs.at(-1)].join('\n\n'):clean.replace(/\b(just|really|very|actually)\s+/gi,'');}
    if(action==='More personal')body=clean.replace(/your team/i,'{company|your team}');
    if(action==='More personal'&&body===clean)body=clean+'\n\nWould this be relevant for {company|your team}?';
    if(action==='Stronger call to action')body=clean+'\n\nWould Tuesday or Thursday work for a 15-minute conversation?';
    if(action==='Change tone')body=clean.replace(/^Hi /,'Hello ')+'\n\nHappy to work around your schedule.';
    return {body,note:notes[action]||notes['Improve writing']};
  }
  return {clone,days,customSchedule,resolveSchedule,syncSchedule,flowLabels,standardStatuses,groups,validateStatus,statusId,classify,contactKey,statusCounts,ideas,generateDraft,improve};
});
