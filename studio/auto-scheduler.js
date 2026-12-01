// Local simulation. The campaign owns the clock so its run continues outside the Dialer.
(() => {
  'use strict';
  const tickets = new Map();
  const ticketStore = 'sprouts.autopilot.active.v1';
  const callLength = 5600;
  const voices = ['Samantha','Daniel'];
  const opener = 'Hi, this is the AI assistant for Sprouts. Is now a good time for a quick question?';
  const clockCache = new Map();

  function zoneFor(number) {
    const digits = String(number || '').replace(/\D/g,'');
    return [['1415','America/Los_Angeles'],['1212','America/New_York'],['1646','America/New_York'],
      ['1615','America/Chicago'],['65','Asia/Singapore'],['44','Europe/London'],
      ['49','Europe/Berlin'],['91','Asia/Kolkata'],['971','Asia/Dubai']].find(([prefix])=>digits.startsWith(prefix))?.[1];
  }
  function isOpen(schedule,person,from) {
    if (!schedule?.days?.length || !schedule.start || !schedule.end) return false;
    const zone = schedule.timezone==='Recipient timezone' ? person.timezone || zoneFor(person.phone)
      : schedule.timezone==='Sender timezone' ? zoneFor(from) : schedule.timezone;
    if(!zone)return false;
    try {
      if(!clockCache.has(zone))clockCache.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
      const parts=Object.fromEntries(clockCache.get(zone).formatToParts(new Date()).map(part=>[part.type,part.value]));
      const time=parts.hour+':'+parts.minute;
      return schedule.days.includes(parts.weekday) && time>=schedule.start && time<schedule.end;
    } catch { return false; }
  }
  function decision(auto,person) {
    const choice=auto.decisions?.[person.id];
    return choice?.reason===person.restriction ? choice.action : '';
  }
  function pool(ctx,store) {
    const done = new Set((store.records||[]).map(record=>String(record.id)));
    return ctx.people.filter(person=>person.atStep && !done.has(String(person.id)));
  }
  function agentReady(auto,ctx) {
    return !!(auto.prompt?.trim() && voices.includes(auto.voice) && auto.calendar && ctx.numbers.includes(auto.from));
  }
  function reviewIssue(auto,ctx,people) {
    if(!auto.saved || !agentReady(auto,ctx))
      return 'Review the agent, calendar and caller number before the next call.';
    const unresolved=people.some(person=>{
      if(!person.restriction && person.phone)return false;
      const choice=decision(auto,person);
      return choice!=='skip' && !(person.restriction==='region' && person.phone && choice==='live');
    });
    return unresolved?'Calling eligibility changed. Review the affected contacts before the next call.':'';
  }

  function sampleRecord(auto,person,index,agent) {
    const outcome=['Meeting booked','Call not answered','Follow-up requested'][index%3];
    const answered=outcome!=='Call not answered';
    const meeting=outcome==='Meeting booked';
    const nextDate=answered?new Date(Date.now()+86400000).toISOString():'';
    const reply=meeting?'Yes, let’s schedule a discovery call.':'Please send me a follow-up by email.';
    return {id:person.id,key:'autopilot-'+auto.scheduledAt+'-'+person.id,time:new Date().toISOString(),
      mode:'Autopilot',outcome,nextDate,nextAction:meeting?'Discovery call':answered?'Send follow-up email':'',
      notes:meeting?'Discovery call booked on the demo calendar.':answered?'Requested a follow-up by email.':'No pickup.',
      meeting:meeting?{title:'Discovery call',startsAt:nextDate,calendar:'Demo calendar',attendee:person.email||'',durationMinutes:20}:null,
      transcript:answered?'0:00 '+(agent?.name?.split(' · ')[0]||'AI assistant')+': '+opener+'\n0:05 '+person.name+': '+reply:'',
      duration:answered?8:0,recording:answered?'audio/call-'+auto.voice.toLowerCase()+'-'+(meeting?'meeting':'followup')+'.wav':'',
      sample:true,agentId:agent?.id||'',agentName:agent?.name||'',agentPrompt:auto.prompt,voice:auto.voice,from:auto.from};
  }
  const readyPeople=people=>people.filter(person=>person.due && person.phone && !person.restriction);
  function startRun(auto,people,manual,ctx) {
    const allowed=readyPeople(people);
    const skipIds=people.filter(person=>decision(auto,person)==='skip').map(p=>p.id);
    const routed=people.filter(person=>person.due && person.restriction==='region' && decision(auto,person)==='live').map(p=>p.id);
    if(auto.reviewingRun){
      const contacted=auto.runIds.filter(id=>auto.resultKeys.includes('autopilot-'+auto.scheduledAt+'-'+id));
      auto.runIds=[...contacted,...allowed.map(p=>p.id)];
      auto.cursor=contacted.length;
      auto.routedIds=routed;
      auto.skipIds=[...new Set([...(auto.consumedSkipIds||[]),...skipIds])];
      auto.phase='scheduled';auto.runIssue='';delete auto.reviewingRun;
      return true;
    }
    if(!allowed.length&&!skipIds.length&&!routed.length)return false;
    const excludedDncIds=ctx.people.filter(p=>p.restriction==='dnc'&&!p.atStep).map(p=>p.id);
    Object.assign(auto,{excludedDncIds,runIds:allowed.map(p=>p.id),routedIds:routed,skipIds,consumedSkipIds:[],scheduledAt:new Date().toISOString(),
      cursor:0,activeCall:null,pauseRequested:false,runIssue:'',resultKeys:[],phase:'scheduled',demoWindow:false,manualClock:manual});
    return true;
  }
  function dispatch(ctx,store,command) {
    const auto=store.auto;
    let recorded=false;
    store.records||=[];
    if(!auto||ctx.status!=='Running')return false;
    const people=pool(ctx,store);
    if(command==='review'){
      auto.reviewingRun=!!auto.scheduledAt;auto.runIssue='';auto.saved=false;auto.activeCall=null;auto.routedIds=[];
      auto.phase=agentReady(auto,ctx)?'check':'setup';
      return false;
    }
    if(command==='cancel' && auto.phase==='scheduled'){
      auto.saved=false;auto.activeCall=null;auto.routedIds=[];auto.phase='setup';
      return false;
    }
    if(command==='pause' && auto.phase==='running' && auto.activeCall)auto.pauseRequested=true;
    if(command==='resume' && !auto.runIssue){
      auto.pauseRequested=false;
      if(auto.phase==='paused')auto.phase='running';
    }
    if(command==='window' && auto.phase==='scheduled')auto.demoWindow=true;
    if(auto.activeCall && auto.phase==='running'){
      if(auto.activeCall.endsAt>Date.now())return false;
      const person=ctx.people.find(p=>p.id===auto.activeCall.id);
      if(person){
        const result=sampleRecord(auto,person,auto.activeCall.index,ctx.voiceAgent);
        if(!store.records.some(r=>r.key===result.key)){store.records.unshift(result);recorded=true;}
        if(!auto.resultKeys.includes(result.key))auto.resultKeys.push(result.key);
        window.SproutsCampaigns.logStudioCalls(ctx.id,ctx.step,[result]);
      }
      auto.activeCall=null;
      if(auto.pauseRequested){
        auto.pauseRequested=false;
        auto.phase=auto.resultKeys.length>=auto.runIds.length?'results':'paused';
      }
    }
    if(['setup','test','check','paused'].includes(auto.phase))return recorded;
    // Legacy runs stored the completed prefix in cursor. Detect logged calls by id.
    const remaining=pool(ctx,store);
    if(auto.phase==='results'){
      const arrivals=remaining.some(person=>{
        if(!person.restriction && person.phone)return person.due;
        const action=decision(auto,person);
        if(action==='skip')return !auto.consumedSkipIds?.includes(person.id);
        if(action==='live')return person.due && !auto.routedIds.includes(person.id);
        return true;
      });
      if(!arrivals)return recorded;
      auto.phase='ready';
    }
    const issue=reviewIssue(auto,ctx,remaining);
    if(issue){auto.phase='paused';auto.runIssue=issue;return recorded;}
    if(auto.phase==='ready'&&!startRun(auto,remaining,command==='schedule',ctx))return recorded;
    if(!['scheduled','running'].includes(auto.phase))return recorded;
    const outstanding=readyPeople(remaining).filter(p=>auto.runIds.includes(p.id));
    const next=outstanding.find(p=>auto.demoWindow || !auto.manualClock && isOpen(ctx.schedule,p,auto.from));
    if(outstanding.length&&!next){auto.phase='scheduled';return recorded;}
    const skips=(auto.skipIds||[]).filter(id=>!(auto.consumedSkipIds||[]).includes(id));
    if(skips.length){
      if(!window.SproutsCampaigns.skipStudioContacts(ctx.id,ctx.step,skips)){
        auto.phase='paused';auto.runIssue='Skipped contacts could not be saved. Review the step and try again.';return recorded;
      }
      auto.consumedSkipIds=[...(auto.consumedSkipIds||[]),...skips];recorded=true;
    }
    if(!next){auto.phase='results';return recorded;}
    const index=auto.runIds.indexOf(next.id);
    auto.phase='running';auto.cursor=index+1;auto.activeCall={id:next.id,index,endsAt:Date.now()+callLength};
    return recorded;
  }
  function remember() {
    try{sessionStorage.setItem(ticketStore,JSON.stringify([...tickets.values()].map(({id,step})=>({id,step}))));}catch{}
  }
  function update(ticket,command) {
    clearTimeout(ticket.timer);
    const api=window.SproutsCampaigns;
    if(!api)return;
    const ctx=api.callingStudio(ticket.id,ticket.step);
    if(!ctx || ctx.id!==ticket.id || ctx.step!==ticket.step || ctx.requiresReload)return;
    const key='calling-studio.v1.'+ctx.key;
    const raw=localStorage.getItem(key);
    if(!raw)return;
    const store=JSON.parse(raw);
    const oldAuto=JSON.stringify(store.auto);
    const recorded=dispatch(ctx,store,command);
    if(oldAuto!==JSON.stringify(store.auto)){
      localStorage.setItem(key,JSON.stringify(store));
      window.dispatchEvent(new CustomEvent('sprouts-autopilot-update',{detail:{id:ticket.id,step:ticket.step,key,recorded:recorded===true}}));
    }
    if(ctx.status!=='Running')return;
    const auto=store.auto;
    if(auto?.phase==='running'&&auto.activeCall)ticket.timer=setTimeout(()=>advance(ticket),Math.max(1,auto.activeCall.endsAt-Date.now()));
    else if(auto?.phase==='scheduled')ticket.timer=setTimeout(()=>advance(ticket),15000);
    else if(auto?.saved && ['ready','results'].includes(auto.phase)){
      const called=new Set(store.records.map(record=>String(record.id)));
      if(ctx.people.some(person=>person.phone && !person.restriction && !called.has(String(person.id)))){
        ticket.timer=setTimeout(()=>advance(ticket),15000);
      }
    }
  }
  function advance(ticket,command) {
    const locks=window.navigator?.locks;
    // A duplicated preview tab can wake for the same call. Reload the persisted cursor inside the lock.
    if(locks)return locks.request('sprouts.autopilot.'+ticket.id+'.'+ticket.step,()=>update(ticket,command));
    update(ticket,command);
  }
  function watch(id,step,command) {
    if(!id||!step)return;
    const key=id+'|'+step;
    if(!tickets.has(key)){tickets.set(key,{id,step});remember();}
    return advance(tickets.get(key),command);
  }
  window.SproutsAutoScheduler={watch};
  window.addEventListener('load',()=>{
    let saved=[];try{saved=JSON.parse(sessionStorage.getItem(ticketStore)||'[]');}catch{}
    for(const {id,step} of saved)watch(id,step);
  },{once:true});
})();
