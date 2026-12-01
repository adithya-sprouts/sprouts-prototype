/* Shared data for Campaigns Call assignment and the Dialer. */
(function(host){
  'use strict';
  const team=[
    {id:'you',name:'You',fullName:'Dharam C.',initials:'D',color:'#DB5B93'},
    {id:'ananya',name:'Ananya R.',fullName:'Ananya R.',initials:'A',color:'#7066EF'},
    {id:'marcus',name:'Marcus L.',fullName:'Marcus L.',initials:'M',color:'#38B58A'},
    {id:'priya',name:'Priya S.',fullName:'Priya S.',initials:'P',color:'#D9A026'}
  ];
  const validTeam=ids=>team.filter(p=>(ids||[]).includes(p.id));
  function agentIdentity(agent){
    const name=String(agent?.name||'Unassigned'),key=String(agent?.id||name);
    let hash=0;for(const letter of key)hash=(hash*31+letter.codePointAt(0))>>>0;
    hash=(hash^(hash>>>16))>>>0;
    return {name,initials:Array.from(name.trim())[0]?.toUpperCase()||'?',color:agent?team[hash%team.length].color:'var(--text3)'};
  }
  const callable=people=>people.filter(p=>!['dnc','unavailable','excluded'].includes(p.restriction)&&p.phone);
  const scriptTargets=[['all','All contacts'],['ceo','CEOs'],['vp','VPs'],['sales','Sales']];
  function matchesScriptTarget(person,target='all'){
    const role=String(person.role||person.title||'');
    if(target==='ceo')return /\bCEO\b|\bchief executive(?: officer)?\b/i.test(role);
    if(target==='vp')return /\b(?:[ES]VP|VP)\b|\bvice[ -]president\b/i.test(role);
    if(target==='sales')return /\bsales\b|\bbusiness development\b|\b[BS]DR\b/i.test(role);
    return target==='all';
  }
  function ownedContacts(people,bdrId='you',assignmentOnly=true){return people.filter(p=>assignmentOnly?p.assigneeId===bdrId:bdrId==='you');}
  function stepContacts(people,records=[],session=null){
    const called=new Set(records.map(r=>String(r.id??r.person)));
    return people.filter(p=>p.record||called.has(String(p.id))||(p.atStep||session?.id===p.id)&&callable([p]).length);
  }
  function callStepReady({status,autopilot=false,archived=false,atStep=false,state='',eligible=true,restriction=''}){
    const available=autopilot?status==='Running':['Running','Paused'].includes(status);
    return available&&!archived&&atStep&&eligible&&!['dnc','unavailable','excluded'].includes(restriction)&&!['Excluded','Finished','Paused','Replied'].includes(state);
  }
  function contactMetrics(people){
    return {contacts:people.length,called:people.filter(p=>p.record).length,interested:people.filter(p=>p.callStatus==='Interested').length,meetings:people.filter(p=>p.callStatus==='Meeting booked').length};
  }
  function recipientTime(person,now=Date.now()){
    const digits=String(person.phone||'').replace(/\D/g,'');
    const inferred=[['1202','America/New_York'],['1212','America/New_York'],['1646','America/New_York'],['1415','America/Los_Angeles'],['1615','America/Chicago'],['65','Asia/Singapore'],['44','Europe/London'],['49','Europe/Berlin'],['91','Asia/Kolkata'],['971','Asia/Dubai']].find(([prefix])=>digits.startsWith(prefix))?.[1];
    const location=person.location||person.country||'';
    const located=[[/\b(?:Seattle|San Francisco|Los Angeles|San Diego|Portland)\b/i,'America/Los_Angeles'],[/\b(?:New York|Boston|Miami|Atlanta|Washington|Philadelphia)\b/i,'America/New_York'],[/\b(?:Chicago|Austin|Dallas|Houston|Nashville|Minneapolis)\b/i,'America/Chicago'],[/\bDenver\b/i,'America/Denver'],[/\bPhoenix\b/i,'America/Phoenix'],[/\bToronto\b/i,'America/Toronto'],[/\bVancouver\b/i,'America/Vancouver'],[/\b(?:India|Bangalore|Bengaluru|Mumbai|Delhi)\b/i,'Asia/Kolkata'],[/\bSingapore\b/i,'Asia/Singapore'],[/\b(?:London|United Kingdom)\b/i,'Europe/London'],[/\b(?:Germany|Berlin|Munich)\b/i,'Europe/Berlin'],[/\b(?:France|Paris)\b/i,'Europe/Paris'],[/\bDubai\b/i,'Asia/Dubai']].find(([pattern])=>pattern.test(location))?.[1];
    const timezone=person.timezone||located||inferred;
    if(!timezone)return {location,time:'Time zone unavailable',timezone:''};
    try{return {location,timezone,time:new Intl.DateTimeFormat('en-US',{timeZone:timezone,hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(now)};}
    catch{return {location,time:'Time zone unavailable',timezone:''};}
  }
  // The campaign's day/time window is evaluated in the recipient's local zone.
  // This describes working hours, not presence or permission to place a call.
  function workingHours(person,schedule={},now=Date.now()){
    const local=recipientTime(person,now);
    const days=Array.isArray(schedule.days)?schedule.days:['Mon','Tue','Wed','Thu','Fri'];
    const clock=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(value||'')?Number(value.slice(0,2))*60+Number(value.slice(3)):null;
    const start=clock(schedule.start??'09:00'),end=clock(schedule.end??'17:00');
    const windowLabel=days.join(', ')+' · '+(schedule.start??'09:00')+'–'+(schedule.end??'17:00');
    if(!local.timezone||start===null||end===null)return {...local,state:'unknown',label:'Time unknown',rank:1,hint:!local.timezone?'Contact timezone is unavailable.':'Working-hours window is unavailable.'};
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:local.timezone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(part=>[part.type,part.value]));
    const minute=Number(parts.hour)*60+Number(parts.minute);
    const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const previous=weekdays[(weekdays.indexOf(parts.weekday)+6)%7];
    const within=start<end?days.includes(parts.weekday)&&minute>=start&&minute<end:
      start>end?(days.includes(parts.weekday)&&minute>=start||days.includes(previous)&&minute<end):false;
    return {...local,state:within?'working':'off',label:within?'Working hours':'Off hours',rank:within?0:2,hint:local.time+' · '+windowLabel+' in '+local.timezone};
  }
  function prioritizeWorkingHours(people,schedule,now=Date.now()){
    return people.map((person,index)=>({person,index,rank:workingHours(person,schedule,now).rank}))
      .sort((a,b)=>a.rank-b.rank||a.index-b.index).map(row=>row.person);
  }
  function visibleCallRecords(records,{role='bdr',viewer='you',assignments={}}={}){
    return role==='manager'?[...records]:records.filter(record=>(record.bdrId||assignments[record.id??record.person]||'you')===viewer);
  }
  const canManageNumbers=role=>role==='manager';
  function assignments(people,ids,previous={},seed=1){
    const members=validTeam(ids).map(p=>p.id),rows=callable(people),result={},counts=Object.fromEntries(members.map(id=>[id,0]));
    if(!members.length)return result;
    for(const p of rows)if(members.includes(previous[p.id])){result[p.id]=previous[p.id];counts[previous[p.id]]++;}
    let state=Array.from(String(seed)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,2166136261);
    const pending=rows.filter(p=>!result[p.id]).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    for(let i=pending.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[pending[i],pending[j]]=[pending[j],pending[i]];}
    for(const p of pending){const next=members.reduce((a,b)=>counts[a]<=counts[b]?a:b);result[p.id]=next;counts[next]++;}
    return result;
  }
  function latestRecord(records,id){return records.filter(r=>String(r.id??r.person)===String(id)).sort((a,b)=>String(b.time).localeCompare(String(a.time)))[0];}
  function callStatus(record){
    if(!record)return 'Yet to call';
    const outcome=record.outcome||'';
    if(/meeting|booked/i.test(outcome))return 'Meeting booked';
    if(/not interested/i.test(outcome))return 'Not interested';
    if(/interested|qualified/i.test(outcome))return 'Interested';
    if(/not answered|no answer|unanswered/i.test(outcome))return 'Not answered';
    if(/voicemail/i.test(outcome))return 'Voicemail';
    if(/^callback later$/i.test(outcome.trim()))return 'Callback later';
    if(/call.?back|follow.up/i.test(outcome))return 'Follow up';
    return outcome.trim()||'Called';
  }
  function progress(people,records,map){
    return team.map(member=>{
      const assigned=people.filter(p=>map[p.id]===member.id).length;
      const calls=records.filter(r=>(r.bdrId||map[r.id??r.person])===member.id);
      const unanswered=calls.filter(r=>/not answered|no answer|unanswered/i.test(r.outcome||'')).length;
      return {...member,assigned,called:calls.length,answered:calls.length-unanswered,unanswered,meetings:calls.filter(r=>/meeting|booked/i.test(r.outcome||'')).length};
    });
  }
function scriptSections(script) {
  if(typeof script==='string'&&/^#{1,6}\s+/.test(script.trim())){
    const text=script.trim(),headings=[...text.matchAll(/^#{1,6}[ \t]+(.+?)[ \t]*$/gm)];
    return headings.map((match,i)=>({title:match[1],body:text.slice(match.index+match[0].length,headings[i+1]?.index??text.length).trim()})).filter(section=>section.body);
  }
  const named=/^(Opening|Reason for calling|Discovery question|If there[’']s interest|Voicemail)$/i;
  const native=[
    [/^Hi [^\n]+, this is Dharam from Sprouts\. Is now a good time for a quick question\?$/i,'Opening'],
    [/^How does your team at [^\n]+ decide which accounts to reach out to\? What takes the most time today\?$/i,'Discovery'],
    [/^If there[’']s interest, suggest a 15-minute follow-up about the priority they shared\.$/i,'Next step']
  ];
  if(typeof script!=='string')return [];
  return script.trim().split(/\n\s*\n/).filter(Boolean).map((paragraph,index)=>{
    const lines=paragraph.split(/\r?\n/);
    const first=lines[0].trim();
    const markdown=first.match(/^#{1,6}\s+(.+?)\s*$/);
    const hasTitle=lines.length>1 && (named.test(first) || markdown);
    const title=hasTitle ? (markdown?markdown[1]:first) : native.find(([pattern])=>pattern.test(paragraph.trim()))?.[1];
    return {title:title || 'Section '+(index+1),body:hasTitle?lines.slice(1).join('\n').trim():paragraph.trim()};
  });
}

  function scriptProgress(sections,turns,until=0,previous={}){
    const kind=title=>/voicemail/i.test(title)?'voicemail':/opening|greeting|introduc/i.test(title)?'opening':/reason|purpose|why/i.test(title)?'reason':/discovery|question|qualif/i.test(title)?'discovery':/next step|interest|clos|follow.up/i.test(title)?'close':'custom';
    const path=sections.map((section,index)=>({...section,index,kind:kind(section.title)})).filter(section=>section.kind!=='voicemail');
    let rank=Math.min(path.length,Math.max(0,Number(previous.rank)||0));
    const reps=turns.filter(turn=>turn.role==='rep'&&turn.text?.trim());
    const words=text=>String(text).toLowerCase().match(/[a-z]{4,}/g)?.filter(word=>!['your','this','that','with','from','have','does','would','there','their','they','what','when','which','about','sprouts'].includes(word))||[];
    for(let n=0;n<reps.length;n++){
      const turn=reps[n],text=turn.text.trim(),complete=turn.complete===true||turn.complete!==false&&until>=turn.at+(turn.duration||Infinity);
      const semantic=/\b(?:would (?:a |it help|you like)|shall (?:we|i)|schedule|book (?:a|some)|next (?:step|week)|send (?:you |a |an |that|the)|follow.up|walkthrough|working session)\b/i.test(text)?'close':/\b(?:how|what|which|who|where|tell me|walk me through)\b/i.test(text)?'discovery':/\b(?:calling because|reaching out|we help|we can start|reason for)\b/i.test(text)?'reason':'';
      if(n===0&&!semantic&&/^(?:[“"']\s*)?(?:hi\b|hello\b|hey\b|thanks for (?:taking|making)|thank you for (?:taking|making))/i.test(text)){rank=Math.max(rank,complete?Math.min(1,path.length):0);continue;}
      let match=-1;
      const spoken=new Set(words(text));let best=0;
      path.forEach((section,i)=>{const tokens=new Set(words(section.body)),overlap=[...tokens].filter(word=>spoken.has(word)).length,score=overlap/Math.max(3,Math.min(tokens.size,spoken.size));if(overlap>=3&&score>best){best=score;match=i;}});
      if(semantic){const semanticIndex=path.findIndex(section=>section.kind===semantic);if(semanticIndex>=0)match=semanticIndex;}
      if(match>=0){
        const bodyWords=new Set(words(path[match].body));
        const covered=[...bodyWords].filter(word=>spoken.has(word)).length/Math.max(1,bodyWords.size);
        const finished=complete&&(path[match].kind!=='discovery'||covered>=.8);
        rank=Math.max(rank,Math.min(path.length,match+(finished?1:0)));
      }
    }
    return {rank,active:path[rank]?.index??null,completed:path.slice(0,rank).map(section=>section.index),position:Math.min(rank+1,path.length),total:path.length};
  }
  const defaultPoints=[
    {text:'Access verified data from 20+ integrated data sources without individual provider contracts.',kind:'Feature'},
    {text:'In its CloudSEK case study, Sprouts reports a 30% increase in SDR/BDR efficiency.',kind:'Outcome'},
    {text:'In its Clinion case study, Sprouts reports a 4x quarter-over-quarter increase in meetings booked.',kind:'Outcome'}
  ];
  function brief(person,script=''){
    const first=person.name?.split(' ')[0]||'there',company=person.company||'your team';
    return {script:script||`### Opening\nHi ${first}, it’s Dharam from Sprouts. Do you have two minutes?\n\n### Discovery\nHow does ${company} choose which accounts to contact, and what takes the most time today?\n\n### Next step\nWould a short walkthrough with your team be useful?`,
      points:defaultPoints.map(p=>({...p})),objections:[{trigger:'ZoomInfo, Zoom Info, ZI',answer:'Most teams keep it. ZoomInfo gives you the data export. Sprouts keeps the data enriched and runs outreach on top of it.'}],
      close:'Would a 30-minute walkthrough on Thursday or Friday work?',approved:false,reviewStage:0};
  }
  function defaultPersonalization(){return ['prospect_name','prospect_metadata'].map(name=>({name,source:'automatic',defaultValue:''}));}
  function defaultAgents(){return [['ridge-outbound','Ridge · Outbound qualifier',4],['ridge-renewal','Ridge · Renewal check-in',2],['ava-events','Ava · Event follow-up',7]].map(([id,name,version])=>({id,name,version,published:true,voice:id.startsWith('ava')?'Ava · bright':'Maya · warm',language:'English',speed:'1.05×',pace:'Balanced',silence:'20 s',filler:'One moment.',greeting:true,expressive:true,ambience:'Off',ambienceVolume:18,noisy:false,stages:'None',opening:`Hi {first name}, this is ${name.split(' · ')[0]}, an AI assistant calling for Sprouts. Do you have a minute?`,
    personalization:defaultPersonalization(),instructions:['You are an AI assistant calling for Sprouts. Introduce yourself and explain why you are calling.','Keep answers short, clear and conversational.','Qualify interest and book a walkthrough with a Sprouts specialist.','Ask one question at a time, listen, then suggest a useful next step.','Use approved company information. Say when you do not know. End the call when asked.','Use talking points, testimonials and the company knowledge base.'],talking:true,testimonials:true,knowledge:true,lookup:true,citations:true,ending:'End when the caller asks to stop or the goal is reached. Save the outcome, then say a short goodbye.',voicemail:true,stop:true,keyStop:false,maxLength:'8 min',guardrails:'Standard',onTopic:true,injection:true,record:true,redact:false,model:'Sprouts default',temperature:'Sprouts default',outcomes:['Meeting booked','Interested, follow up','Call back later','Not interested','Wrong person','Do not call again']}));}
  const api={team,validTeam,agentIdentity,callable,assignments,latestRecord,callStatus,progress,brief,defaultAgents,defaultPersonalization,scriptSections,scriptProgress,scriptTargets,matchesScriptTarget,ownedContacts,stepContacts,callStepReady,contactMetrics,recipientTime,workingHours,prioritizeWorkingHours,visibleCallRecords,canManageNumbers};
  host.SproutsDialerModel=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
