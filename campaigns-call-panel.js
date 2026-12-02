/* Campaign Call setup. Its state is saved with the step; it never leaves Flow. */
(function (host) {
  'use strict';
  const agents = ['Ridge · Outbound qualifier · v4','Ridge · Renewal check-in · v2','Ava · Event follow-up · v7'];
  const agentChoices=rules=>rules.publishedAgents?.length?rules.publishedAgents:agents;
  const agentBase=value=>String(value).replace(/ · v\d+$/,'');
  const knownAgent=(value,rules)=>agentChoices(rules).some(label=>agentBase(label)===agentBase(value));
  const points = [
    ['Verified data from 20+ integrated data sources','Access verified data from 20+ integrated data sources without individual provider contracts.','Feature'],
    ['AI-powered ICP analysis and filters for account lists','Build account lists with AI-powered ICP analysis and filters.','Feature'],
    ['Identify website visitors at contact and account level','Identify website visitors at contact and account level.','Feature'],
    ['Score accounts and leads by conversion potential','Score accounts and leads by conversion potential.','Feature'],
    ['CloudSEK: data on 60,000 contacts and 30,000 accounts','CloudSEK: data on 60,000 contacts and 30,000 accounts.','Outcome'],
    ['Clinion: 4x increase in meetings booked','In its Clinion case study, Sprouts reports a 4x quarter-over-quarter increase in meetings booked.','Outcome'],
    ['CloudSEK: 30% increase in SDR/BDR efficiency','In its CloudSEK case study, Sprouts reports a 30% increase in SDR/BDR efficiency.','Outcome'],
    ['Finsire: 4x increase in response rates','In its Finsire case study, Sprouts reports a 4x increase in response rates.','Outcome']
  ];
  const groups = [
    ['Behavior','12 settings','Opening line, instructions and placeholders',[
      ['Opening line',"Hi {first name}, this is Ridge, an AI assistant calling for Sprouts. Do you have a minute?"],
      ['Instructions','6 of 6 topics written · 6 of 6 prompt guidelines covered'],['Placeholders','4, filled from the contact record'],['Keep the agent on topic','On'],['Wait for the person to say hello','On'],['Sprouts defaults','1 more setting']]],
    ['Voice and engine','1 changed','Maya · warm · English · speed 1.05×',[
      ['Voice','Maya · warm'],['Conversation language','English'],['Speaking speed','1.05×',true],['Expressive speech','On'],['Background ambience','Off'],['Background ambience volume','18'],['Language model','Sprouts default'],['Temperature','Sprouts default'],['Sprouts defaults','31 more settings']]],
    ['Knowledge','9 settings','27 talking points · 9 testimonials · 44 files',[
      ['Sources','Personalization › Company model'],['Look up answers during the call','On'],['Save the source of each answer','On'],['Sprouts defaults','6 more settings']]],
    ['Ending and outcomes','1 changed','6 outcomes · voicemail hang-up · 8 min limit',[
      ['Call outcomes','6 the agent picks · 4 detected automatically'],['Hang up on voicemail','On'],['End the call when the caller says stop','On'],['End call after silence','20 s',true],['Maximum call length','8 min',true],['Sprouts defaults','7 more settings']]],
  ];
  function initial(step, legacy = {}, rules = {}) {
    const connected = (rules.numbers || []).filter(n=>n.status==='Connected');
    const existing = step.options?.callPanel;
    const value={...{
      mode:['AI agent','Autopilot'].includes(step.options?.callMode)?'Autopilot':'Live Assist',
      agent:agents[0],brief:legacy.prompt || 'These contacts looked at our pricing page in the last two weeks.\nMention the visit once, then ask what {first name} was hoping to find.\nGoal for this campaign: a 30-minute walkthrough with a Sprouts specialist.',
      from:legacy.from || connected[0]?.number || '',liveFrom:step.options?.callFrom || connected[1]?.number || connected[0]?.number || '',
      calendar:legacy.calendar || '',provider:'Google Calendar',duration:'30',slots:'5',queue:'Outbound team · 3 BDRs',
      opener:step.body?.trim()&&!step.body.includes('I noticed {signal|your recent activity}. Would a short conversation about your team’s priorities be useful?')?step.body:"Hi {first name}, it's {your name} from Sprouts. I'll be quick: your team looked at our pricing page last week. Do you have two minutes?",
      ask:'How many tools feed your CRM today, and who fixes it when they disagree?',close:'Would a 30-minute walkthrough on Thursday or Friday work?',
      points:[0,6,5],customPoints:[],objections:[{trigger:'ZoomInfo, Zoom Info, ZI',answer:'Most teams keep it. ZoomInfo gives you the data export. We keep that data enriched and run the outreach on top of it.',source:'Personalization · Competitors · ZoomInfo'}],
      countryAction:'',dncReviewed:false,sampleFlags:{},checkedAgainst:'',checkedAt:'',decisions:{},assigneeIds:[],assignments:{},liveSetupVersion:2,ready:false
    },...existing};
    if(value.calendar===true||/^demo calendar$/i.test(String(value.calendar||'').trim()))value.calendar='';
    const published=rules.publishedAgents?.find(label=>agentBase(label)===agentBase(value.agent));if(published)value.agent=published;
    return value;
  }
  const fingerprint = (people,rules) => JSON.stringify({people:people.map(p=>[String(p.id),p.phone,p.country,p.restriction]).sort((a,b)=>a[0].localeCompare(b[0])),countries:rules.calling?.countries||[]});
  function effectivePeople(state,people){
    if(state?.mode==='Live Assist')return people;
    return people.map(p=>{
      const flag=state?.sampleFlags?.[p.id];
      if(!flag||p.restriction||flag.basePhone!==String(p.phone||'')||flag.baseCountry!==String(p.country||''))return p;
      return {...p,restriction:flag.restriction,phone:flag.phone,country:flag.country,restrictionLabel:flag.label,sampleCheck:true};
    });
  }
  function sampleCheckFlags(people){
    const available=people.filter(p=>!p.restriction&&p.phone).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const counts={region:people.filter(p=>p.restriction==='region').length,dnc:people.filter(p=>p.restriction==='dnc').length};
    const samples={region:[['India','+91 98450 22190','Number in India'],['India','+91 99001 45872','Number in India'],['Germany','+49 89 4410 2275','Number in Germany'],['United Kingdom','+1 (917) 555 0182','Contact located in the UK']],dnc:[['Singapore','+65 9123 4567','Singapore DNC Registry'],['United States','+1 (312) 555 0147','Asked not to be called · Sprouts list']]};
    const flags={};let cursor=0;
    for(const kind of ['region','dnc','region','region','region','dnc']){
      if(cursor>=available.length-1||counts[kind]>=samples[kind].length)continue;
      const p=available[cursor++],[country,phone,label]=samples[kind][counts[kind]++];
      flags[p.id]={restriction:kind,country,phone,label,basePhone:String(p.phone||''),baseCountry:String(p.country||'')};
    }
    return flags;
  }
  function createNumberCheck({total,duration=4100,hold=300,onProgress=()=>{},onComplete=()=>{},onCancel=()=>{},isActive=()=>true,now=()=>Date.now(),setTimer=(fn,ms)=>setTimeout(fn,ms),clearTimer=id=>clearTimeout(id)}){
    let timer=null,stopped=false;const started=now();
    const cancel=(reason='cancelled')=>{if(stopped)return;stopped=true;if(timer!==null)clearTimer(timer);onCancel(reason);};
    const tick=()=>{
      if(stopped)return;
      if(!isActive()){cancel('inactive');return;}
      const percent=Math.min(100,Math.floor((now()-started)/duration*100));
      onProgress({percent,checked:Math.round(total*percent/100),states:[0,1,2].map(i=>percent>=(i+1)*100/3?'done':percent>=i*100/3?'running':'waiting')});
      if(percent===100){timer=setTimer(()=>{if(stopped)return;if(!isActive()){cancel('inactive');return;}stopped=true;onComplete();},hold);}
      else timer=setTimer(tick,100);
    };
    tick();return {cancel};
  }
  function split(state,people) {
    const result={ai:[],live:[],country:[],dnc:[],missing:[],excluded:[],removed:[]};
    for(const p of effectivePeople(state,people)){
      if(p.restriction==='excluded'){result.excluded.push(p);result.removed.push(p);}
      else if(p.restriction==='dnc'){result.dnc.push(p);result.removed.push(p);}
      else if(p.restriction==='unavailable'){result.missing.push(p);result.removed.push(p);}
      else if(state.mode==='Live Assist')result.live.push(p);
      else if(p.restriction==='region'){
        result.country.push(p);
        if(state.countryAction==='live')result.live.push(p);
        if(state.countryAction==='skip')result.removed.push(p);
      }else result.ai.push(p);
    }
    return result;
  }
  function setupIssues(state,rules,fallback=false) {
    const issues=[];
    if(state.mode==='Live Assist'||fallback){
      if(!host.SproutsDialerModel?.validTeam(state.assigneeIds).length)issues.push('Choose at least one BDR for this Call step.');
      return issues;
    }
    const healthy=number=>(rules.numbers||[]).some(n=>n.status==='Connected'&&n.number===number&&(state.mode==='Autopilot'&&!fallback?n.usedFor!=='Live Assist only':n.usedFor!=='Autopilot only'));
    if(state.mode==='Autopilot'&&!fallback){
      if(!knownAgent(state.agent,rules))issues.push('Choose a published agent.');
      if(!state.brief?.trim())issues.push('Add a brief for this campaign.');
      if(!healthy(state.from))issues.push('Choose a connected calling number.');
      if(!state.calendar)issues.push('Connect a calendar to continue.');
    }
    return issues;
  }
  function readiness(state,people,rules) {
    const issues=setupIssues(state,rules),counts=split(state,people);
    if(!state.ready)issues.push('Save the Call step setup.');
    if(state.mode==='Autopilot'&&state.checkedAgainst!==fingerprint(people,rules))issues.push('Check the current audience’s numbers before launch.');
    if(state.mode==='Autopilot'&&counts.country.length&&!['live','skip'].includes(state.countryAction))issues.push('Decide what happens to contacts restricted by country.');
    if(state.mode==='Autopilot'&&counts.dnc.length&&!state.dncReviewed)issues.push('Remove Do Not Call contacts from this Call step.');
    if(state.mode==='Autopilot'&&counts.live.length)issues.push(...setupIssues(state,rules,true));
    if(!counts.ai.length&&!counts.live.length)issues.push('Add at least one contact with a callable number.');
    return [...new Set(issues)];
  }
  let context,state,current,scanSequence=0;
  const views=new Map();
  const esc=v=>context.E(v);
  const glyph=name=>name==='whisper'?'<img class="cp-call-whisper-mark" src="./studio/icons/whisper.svg" alt="" aria-hidden="true">':name==='headphones'?'<svg class="ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-3a8 8 0 0 1 16 0v7a3 3 0 0 1-3 3h-4"/><rect x="3" y="11" width="4" height="7" rx="2"/><rect x="17" y="11" width="4" height="7" rx="2"/></svg>':context.icon(name==='sparkles'?'sparkle':name);
  const headingIcons={'Assigned BDRs':'users','Who calls':'users','Call script':'text','Preview in Whisper':'whisper','Agent':'chip','Brief for this campaign':'sources','Brief for the campaign':'sources','Calling from':'phone','Calling number':'phone','Calendar':'cal','Calendar connected':'cal','Talking points':'list','Objections':'message','Answers to questions':'help','Before the number check':'roleShield','What the agent answers from':'building','What this agent is set to':'settings','Says and does':'message','Behavior':'message','Voice and engine':'mic','Knowledge':'sources','Ending and outcomes':'target','Safety and privacy':'roleShield','Engine':'chip','Checks completed':'roleShield','Checks needing attention':'warning'};
  const action=(text,name,kind='ghost',attrs='')=>`<button type="button" class="btn ${kind} sm" data-call-action="${name}" ${attrs}>${text}</button>`;
  const hint=text=>`<p class="cp-call-hint">${text}</p>`;
  const intro=(title,text,live=false)=>`<div class="cp-call-intro"><h3 class="cp-call-stage-heading${live?' cp-call-live-heading':''}" tabindex="-1">${title}${live?'<span class="cp-call-live-dot" aria-hidden="true"></span>':''}</h3>${text?`<p>${text}</p>`:''}</div>`;
  function field(label,key,value,options,hideLabel=false) {
    const attrs=`data-call-field="${key}" ${context.editable?'':'disabled'}`;
    return `<label class="cp-field cp-call-field"><span${hideLabel?' class="sr-only"':''}>${esc(label)}</span>${options?`<span class="cp-call-select"><select class="cp-input" ${attrs}>${options.map(o=>{const [v,t,disabled]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(value)?'selected':''} ${disabled?'disabled':''}>${esc(t)}</option>`;}).join('')}</select>${glyph('chevD')}</span>`:`<textarea class="cp-input" rows="${key==='brief'?5:3}" ${attrs}>${esc(value)}</textarea>`}</label>`;
  }
  function numberField(label,key,hideLabel=false){return field(label,key,state[key],[['','Choose a calling number'],...context.rules.numbers.map(n=>{const incompatible=key==='from'?n.usedFor==='Live Assist only':n.usedFor==='Autopilot only';return [n.number,n.number+' · '+n.location.split(' · ')[0]+(n.status!=='Connected'?' · not connected':incompatible?' · '+n.usedFor:''),n.status!=='Connected'||incompatible];})],hideLabel);}
  function disclosure(title,summary,body,open=false,attrs=''){
    return `<details class="cp-call-disclosure" ${open?'open':''} ${attrs}><summary data-detail-key="call-${esc(title)}"><span class="cp-call-disclosure-label">${headingIcons[title]?glyph(headingIcons[title]):''}<span class="cp-call-disclosure-copy"><strong>${title}</strong>${summary?`<small>${summary}</small>`:''}</span></span>${glyph('chevD')}</summary><div class="cp-call-disclosure-body">${body}</div></details>`;
  }
  function section(title,body,extra=''){return `<section class="cp-call-section"><div class="cp-call-section-head"><h4>${headingIcons[title]?glyph(headingIcons[title]):''}${title}</h4>${extra}</div>${body}</section>`;}
  function variableChips(keys){return `<div class="cp-call-variables"><span>Insert</span>${keys.map(k=>action(esc('{'+k+'}'),'variable','ghost',`data-value="${esc('{'+k+'}')}"`)).join('')}</div>`;}
  function modeVisual(auto){
    const phone=`<span class="cp-call-path-chip">${context.visualIcon?.('phone')||glyph('phone')}</span>`;
    const wave=`<span class="cp-call-wave">${[5,10,16,12,22,14,8,16,7].map(height=>`<b style="--bar:${height}px"></b>`).join('')}</span>`;
    const speaker=auto?`<span class="cp-call-path-chip cp-call-savant-chip">${context.savantIcon?.()||'<img src="assets/savant-orb-paused.png" alt="">'}</span>`:
      `<span class="cp-call-mode-people">${['priya-sharma','alan-prescott','claire-donovan'].map(name=>`<img src="assets/avatars/${name}.png" alt="">`).join('')}</span>`;
    return `<span class="cp-call-mode-visual" data-mode="${auto?'auto':'live'}" aria-hidden="true"><span class="cp-call-mode-path">${speaker}<i></i>${wave}<i></i>${phone}</span></span>`;
  }
  function modeView(){
    const index=context.campaign.steps.indexOf(context.step),previous=context.campaign.steps[index-1];
    const modes=[['Live Assist','Rep-led calling','Your BDRs call with a script and private Whisper.','Your BDRs make the calls',['Contacts wait in a call queue, one call at a time','Script, live transcript and answers on screen','Works for every contact']],['Autopilot','AI-led calling','AI calls eligible contacts and books meetings.','The AI makes the calls',['Runs on the campaign schedule, no BDR needed','Uses the agent you pick and books meetings on your calendar','Only numbers allowed to receive AI calls']]];
    return intro('Who should make the calls?','Choose who speaks to the contact. You can change this before launch.')+
      `<fieldset class="cp-call-modes"><legend class="sr-only">Call mode</legend>${modes.map(([name,eyebrow,description])=>`<div class="cp-call-mode" data-selected="${state.mode===name}">${modeVisual(name==='Autopilot')}<div class="cp-call-mode-copy"><small>${eyebrow}</small><div class="cp-call-mode-title"><span class="cp-call-mode-name"><label><input type="radio" name="call-mode" data-call-field="mode" value="${name}" aria-label="${name} · ${eyebrow}" ${state.mode===name?'checked':''} ${context.editable?'':'disabled'}><strong>${name}</strong></label><button type="button" class="cp-call-mode-info" data-call-mode-info="${name}" aria-label="About ${name}" aria-describedby="cpCallModeHelp">${glyph('info')}</button></span><span class="cp-call-radio" aria-hidden="true"></span></div><span class="cp-call-mode-description">${description}</span></div></div>`).join('')}</fieldset>`+
      (context.timing?'':`<section class="cp-call-timing"><div>${glyph('clock')}${field(previous?'Wait after the '+previous.channel+' step':'Wait before calling','delay',context.step.waitHours!==undefined?context.step.waitHours/24:context.step.wait||0,[[0,'No wait'],[1,'1 day'],[2,'2 days'],[3,'3 days'],[5,'5 days'],...(![0,1,2,3,5].includes(context.step.waitHours!==undefined?context.step.waitHours/24:context.step.wait||0)?[[context.step.waitHours!==undefined?context.step.waitHours/24:context.step.wait,context.step.waitHours!==undefined?context.step.waitHours+' hours':context.step.wait+' days']]:[])])}</div><p>Calls go out on <strong>${esc(context.label?.match(/Day \d+/)?.[0]?.toLowerCase()||'the step’s day')}</strong>, inside the campaign schedule.</p></section>`);
  }
  function teamAvatar(person){return `<span class="cp-call-team-avatar" style="--member-color:${esc(person.color)}" aria-hidden="true">${esc(person.initials)}</span>`;}
  function agentOptions(){
    return agentChoices(context.rules).map(label=>{
      const record=context.rules.publishedAgentRecords?.find(agent=>agent.name===agentBase(label))||{name:agentBase(label)};
      return {...host.SproutsDialerModel.agentIdentity(record),id:record.id||'',label,version:record.version||label.match(/ · v(\d+)$/)?.[1]||''};
    });
  }
  function agentPicker(){
    const options=agentOptions(),selected=options.find(agent=>agentBase(agent.label)===agentBase(state.agent));
    const optionCopy=agent=>`<span class="cp-call-agent-copy"><strong>${esc(agent.name)}</strong>${agent.version?`<small>Published v${esc(agent.version)}</small>`:''}</span>`;
    return `<div class="cp-field cp-call-field"><span id="cpCallAgentLabel">Published agent</span><div class="cp-call-agent-picker"><button type="button" class="cp-call-team-trigger cp-call-agent-trigger" data-call-action="agent-picker" role="combobox" aria-labelledby="cpCallAgentLabel" aria-haspopup="listbox" aria-expanded="${!!current.agentOpen}" aria-controls="cpCallAgentOptions" ${context.editable?'':'disabled'}><span>${selected?teamAvatar(selected)+optionCopy(selected):'<span class="cp-call-team-placeholder">Choose an agent</span>'}</span>${glyph('chevD')}</button><div class="cp-call-team-menu cp-call-agent-menu" id="cpCallAgentMenu" ${current.agentOpen?'':'hidden'}><label class="cp-call-team-search">${glyph('search')}<input type="search" data-call-agent-search placeholder="Search agents" aria-label="Search agents" value="${esc(current.agentSearch||'')}"></label><small>VOICE AGENTS</small><div id="cpCallAgentOptions" role="listbox" aria-label="Voice agents">${options.map(agent=>`<button type="button" role="option" aria-selected="${agentBase(agent.label)===agentBase(state.agent)}" data-call-action="agent-choice" data-value="${esc(agent.label)}" data-agent-name="${esc(agent.label.toLowerCase())}">${teamAvatar(agent)}${optionCopy(agent)}${agentBase(agent.label)===agentBase(state.agent)?glyph('check'):''}</button>`).join('')}</div><p class="cp-call-team-empty" hidden>No agents found.</p></div></div></div>`;
  }
  const calendarProviderIcon=provider=>`<img class="cp-call-provider-icon" src="${provider==='Outlook'?'assets/connectors/outlook.svg':'assets/settings/providers/google.png'}" alt="" aria-hidden="true">`;
  function liveSetupView(){
    const members=host.SproutsDialerModel.team,selected=host.SproutsDialerModel.validTeam(state.assigneeIds);
    return intro('Set up your Live Assist','Choose the BDRs who will call these contacts. You can change individual assignments in Dialer.')+
      section('Who calls',`<div class="cp-call-team-picker"><button type="button" class="cp-call-team-trigger" data-call-action="team-picker" aria-expanded="${!!current.teamOpen}" aria-controls="cpCallTeamMenu" ${context.editable?'':'disabled'}><span>${selected.length?selected.map(p=>`<span class="cp-call-team-chip">${teamAvatar(p)}${esc(p.name)}</span>`).join(''):'<span class="cp-call-team-placeholder">Select team members</span>'}</span>${glyph('chevD')}</button><div class="cp-call-team-menu" id="cpCallTeamMenu" ${current.teamOpen?'':'hidden'}><label class="cp-call-team-search">${glyph('search')}<input type="search" data-call-team-search placeholder="Search team members" aria-label="Search team members" value="${esc(current.teamSearch||'')}"></label><small>TEAM MEMBERS</small><div role="listbox" aria-label="BDRs" aria-multiselectable="true">${members.map(p=>`<button type="button" role="option" aria-selected="${selected.some(s=>s.id===p.id)}" data-call-action="assignee" data-id="${p.id}" data-team-name="${p.name.toLowerCase()}">${teamAvatar(p)}<span>${esc(p.name)}</span>${selected.some(s=>s.id===p.id)?glyph('check'):''}</button>`).join('')}</div><p class="cp-call-team-empty" hidden>No team members found.</p></div></div>`+hint(selected.length?`${selected.length} ${selected.length===1?'BDR selected':'BDRs selected'}. Contacts are shared evenly between them.`:'Select one or more people from your team.'))+
      `<div class="cp-call-assignment-note">${glyph('users')}<p>BDRs prepare their scripts and start calling from Dialer. This step assigns the contacts to them.</p></div>`;
  }
  function agentSettings(){
    const agent=context.rules.publishedAgentRecords?.find(a=>agentBase(state.agent)===a.name),on=value=>value?'On':'Off';
    const values=agent?{'Opening line':agent.opening,'Placeholders':(agent.personalization||host.SproutsDialerModel.defaultPersonalization()).length+' configured','Instructions':agent.instructions?.filter(text=>text.trim()).length+' of 6 topics written','Voice':agent.voice,'Conversation language':agent.language,'Speaking speed':agent.speed,'Expressive speech':on(agent.expressive),'Background ambience':agent.ambience,'End call after silence':agent.silence,'Wait for the person to say hello':on(agent.greeting),'Look up answers during the call':on(agent.lookup),'Save the source of each answer':on(agent.citations),'Hang up on voicemail':on(agent.voicemail),'End the call when the caller says stop':on(agent.stop),'Maximum call length':agent.maxLength,'Keep the agent on topic':on(agent.onTopic),'Language model':agent.model,'Temperature':agent.temperature,'Background ambience volume':String(agent.ambienceVolume??18)}:{};
    const baseline={'Speaking speed':'1.0×','End call after silence':'15 s','Maximum call length':'5 min'};
    const visibleGroups=groups.map(([title,count,summary,rows])=>{
      const updated=rows.filter(([label])=>label!=='Background ambience volume'||agent&&agent.ambience&&agent.ambience!=='Off').map(([label,value,changed])=>{const next=values[label]??value,base=baseline[label]??value;return [label,next,agent?next!==base:changed];});
      if(agent&&title==='Voice and engine')summary=agent.voice+' · '+agent.language+' · speed '+agent.speed;
      if(agent&&title==='Ending and outcomes')summary=agent.outcomes.length+' outcomes · '+agent.maxLength+' limit';
      if(agent&&count.includes('changed'))count=updated.filter(row=>row[2]).length+' changed';
      return [title,count,summary,updated];
    });
    return disclosure('What this agent is set to',groups.length+' groups',
      `<div class="cp-call-settings-tools"><label class="cp-call-search">${glyph('search')}<input type="search" data-call-search placeholder="Find a setting on this agent" aria-label="Find a setting on this agent"></label><label class="cp-call-check"><input type="checkbox" data-call-filter> Only changed settings</label></div>`+
      visibleGroups.map(([title,count,summary,rows])=>disclosure(title,`${esc(count)} · ${esc(summary)}`,`<dl class="cp-call-agent-facts">${rows.map(([label,value,changed])=>`<div data-agent-row data-changed="${!!changed}" data-search="${esc((label+' '+value).toLowerCase())}"><dt>${esc(label)}${changed?'<span class="cp-call-tag">Changed</span>':''}</dt><dd>${esc(label==='Opening line'?value.replace('Ridge',state.agent.split(' · ')[0]):value)}</dd></div>`).join('')}</dl>`,false,'data-agent-group')).join('')+
      '<p class="cp-call-hint" data-agent-empty hidden>No settings match your search.</p>');
  }
  function calendarView(){
    if(state.calendar)return section('Calendar connected',`<div class="cp-call-connected"><span class="cp-call-calendar-brand">${calendarProviderIcon(state.provider)}</span><strong class="cp-call-calendar-account">${esc(state.calendar)}</strong></div><div class="cp-call-two">${field('Meeting length','duration',state.duration,[['15','15 minutes'],['30','30 minutes'],['45','45 minutes'],['60','60 minutes']])}${field('Offer slots in','slots',state.slots,[['3','Next 3 working days'],['5','Next 5 working days'],['10','Next 10 working days']])}</div>`,action('Disconnect','disconnect','ghost',context.editable?'':'disabled'));
    return section('Calendar',hint('The AI books meetings using your free slots.')+`<div class="cp-call-connect-actions">${action(calendarProviderIcon('Google Calendar')+'Connect Google Calendar','calendar','ghost','data-provider="Google Calendar" '+(context.editable?'':'disabled'))}${action(calendarProviderIcon('Outlook')+'Connect Outlook','calendar','ghost','data-provider="Outlook" '+(context.editable?'':'disabled'))}</div>`);
  }
  function checkLine(ready,label,value){return `<li data-ready="${ready}">${glyph(ready?'check':'clock')}<span><strong>${label}</strong>${value?`<small>${value}</small>`:''}</span></li>`;}
  function knowledge(){return `<div class="cp-call-knowledge-counts">${[[27,'Talking points','Each with a proof link'],[9,'Testimonials','Reviewed or source-linked'],[44,'Knowledge base files','Indexed, cited by Savant']].map(([n,t,s])=>`<span><strong>${n}</strong><b>${t}</b><small>${s}</small></span>`).join('')}</div>${hint('Personalization › Company model. If the answer isn’t there, the agent says so and offers a follow-up.')}${hint('Last enriched 26 days ago · no refresh scheduled')}`;}
  function autoView(){
    const issues=setupIssues(state,context.rules);
    return intro('Set up Autopilot','Choose an agent, add a brief, and connect a calendar.')+
      section('Agent',agentPicker()+hint('Published agent · managed in Dialer › Voice agents')+agentSettings())+
      section('Brief for the campaign',field('Campaign brief','brief',state.brief)+variableChips(['first name','company','title','recent signal']))+
      section('Calling number',numberField('Calling number','from',true))+
      calendarView()+
      disclosure('Before the number check',`${5-issues.length} of 5 ready`,`<ul class="cp-call-checklist">${checkLine(knownAgent(state.agent,context.rules),'Agent is published',esc(state.agent))}${checkLine(true,'Prompt guidelines','6 of 6 covered in the agent’s instructions')}${checkLine(!!state.brief.trim(),'Campaign brief','Added to the agent’s instructions for this campaign')}${checkLine(context.rules.numbers.some(n=>n.status==='Connected'&&n.number===state.from),'Calling number',esc(state.from||'Choose a connected number'))}${checkLine(!!state.calendar,'Calendar',state.calendar?esc(state.calendar)+' · '+esc(state.duration)+'-minute meetings':'Not connected. Required to continue.')}</ul>`)+
      disclosure('What the agent answers from','Personalization › Company model',knowledge())+
      `<section class="cp-call-try-card"><div class="cp-call-try-heading"><h4>${glyph('phone')}Hear it before launch</h4><p>Hear ${esc(state.agent.split(' · ')[0])} with this brief before publishing the campaign.</p></div>${action(glyph('phone')+' Test call','test','ghost',`aria-expanded="${!!current.test}" aria-controls="cpCallTestPreview"`)}${current.test?`<div class="cp-call-test" id="cpCallTestPreview"><strong>Test call preview</strong>${hint('Sample audio · no contacts are called in this prototype.')}<audio controls preload="none" src="./studio/audio/call-daniel-followup.wav"></audio>${hint(esc(state.brief))}</div>`:''}</section>`;
  }
  function talkingPoints(){
    const remove=(name,id,label)=>`<button type="button" class="cp-icon cp-call-point-remove" data-call-action="${name}" data-id="${id}" aria-label="${label}" title="Remove" ${context.editable?'':'disabled'}>${glyph('x')}</button>`;
    return `<div class="cp-call-point-list">${state.points.map(id=>`<article><div class="cp-call-point-copy"><p>${esc(points[id][1])}</p><div class="cp-call-point-meta"><span class="cp-call-point-kind">${esc(points[id][2])}</span><small>Personalization · Website · proof linked</small></div></div>${remove('remove-point',id,'Remove this talking point')}</article>`).join('')}${state.customPoints.map((text,i)=>`<article><div class="cp-call-point-copy">${field('Your talking point','customPoint:'+i,text)}</div>${remove('remove-custom',i,'Remove custom talking point')}</article>`).join('')}</div>`+
      `<div class="cp-call-point-actions"><span class="cp-call-point-picker"><select class="cp-input" data-call-field="addPoint" data-call-point-picker aria-label="Add from Personalization" ${context.editable&&state.points.length<points.length?'':'disabled'}><option value="">Add from Personalization</option>${points.map((p,id)=>`<option value="${id}" ${state.points.includes(id)?'disabled':''}>${esc(p[2]+' · '+p[0])}</option>`).join('')}</select></span>${action('Write your own','add-custom','ghost',context.editable?'':'disabled')}</div>`+
      '<p class="cp-call-hint cp-call-point-note">Whisper shows these when they fit. A point from Personalization is edited there, so every campaign gets the change.</p>';
  }
  function objections(){
    return hint('Shown when the prospect names a competitor.')+state.objections.map((o,i)=>`<div class="cp-call-objection"><label class="cp-field cp-call-field"><span>When they say</span><input class="cp-input" data-call-field="trigger:${i}" value="${esc(o.trigger)}" aria-label="Trigger words, separated by commas" ${context.editable?'':'disabled'}></label>${field('Answer','answer:'+i,o.answer)}${hint(esc(o.source||'Custom objection'))}${action('Remove','remove-objection','ghost',`data-id="${i}"`)}</div>`).join('')+
      hint('Separate words with commas. Include the ways speech-to-text might spell a name so the answer still shows.')+`<div class="cp-call-inline-actions">${action('Add Rox from Competitors','rox','ghost',state.objections.some(o=>o.source?.endsWith('Rox'))?'disabled':'')}${action('Write your own','add-objection')}</div>`;
  }
  function campaignBody(text){return String(text||'').replace(/\{first name\}/g,'{first|there}').replace(/\{recent signal\}/g,'{signal|your recent activity}').replace(/\{your name\}/g,'Dharam');}
  function personalize(text,person){
    const values={first:person?.name?.split(' ')[0],name:person?.name,company:person?.company,title:person?.title,signal:person?.signal,signature:'Dharam'};
    return campaignBody(text).replace(/\{([^{}|]+)(?:\|([^{}]*))?\}/g,(match,key,fallback)=>values[key]||fallback||({'first':'there','company':'your company','title':'your role','signal':'your recent activity'}[key])||match);
  }
  function liveBrief(saved,person){
    return {brief:[['Opening',saved.opener],['Discovery',saved.ask],['Next step',saved.close]].map(([title,text])=>'### '+title+'\n'+personalize(text,person)).join('\n\n'),
      talkingPoints:(saved.points||[]).filter(id=>points[id]).map(id=>points[id][1]).concat(saved.customPoints||[]).map(text=>personalize(text,person)),
      objections:(saved.objections||[]).map(o=>({trigger:o.trigger,answer:personalize(o.answer,person)})),close:personalize(saved.close,person)};
  }
  function previewBody(){
    const person=context.people.find(p=>String(p.id)===String(current.person))||context.people[0];
    return `<div class="cp-call-whisper-title"><span>${glyph('whisper')} Whisper</span><small>Only the BDR sees this</small></div><div class="cp-call-whisper-lines">${[['Opener',state.opener],['Ask',state.ask],...state.objections.slice(0,1).map(o=>['If they say “'+o.trigger.split(',')[0]+'”',o.answer]),['Talking points',state.points.map(id=>points[id][0]).concat(state.customPoints).join('\n')],['Close',state.close]].map(([label,text])=>`<div><small>${esc(label)}</small><p>${esc(personalize(text,person))}</p></div>`).join('')}</div>`;
  }
  function liveView(fallback=false){
    const previewPeople=split(state,context.people).live,count=previewPeople.length;
    if(!previewPeople.some(p=>String(p.id)===String(current.person)))current.person=previewPeople[0]?.id||'';
    return intro(fallback?`Live Assist for ${count} moved ${count===1?'contact':'contacts'}`:'Set up Live Assist',`${fallback?'These contacts can’t get AI calls, so your BDRs call them.':'Your BDRs make these calls.'} Whisper shows this script during the call; the prospect never hears it. Talking points, objections and answers come from Personalization › Company model.`)+
      section('Who calls',field('BDR queue','queue',state.queue,['Outbound team · 3 BDRs','Enterprise team · 5 BDRs','Only me · Dharam C.'])+numberField('Calling from','liveFrom')+hint('Healthy · 22% connect today'))+
      section('Call script',hint('Said in this order.')+field('Opener','opener',state.opener)+`<div class="cp-call-persona">${hint('Persona line for Revenue operations leaders, from Personalization: “Connect your revenue data and execution in one system.”')}${action('Add to opener','persona')}</div>`+field('Ask','ask',state.ask)+field('Close','close',state.close)+variableChips(['first name','company','your name','recent signal']))+
      disclosure('Talking points',`${state.points.length+state.customPoints.length} selected · 27 in Personalization`,talkingPoints())+
      disclosure('Objections',`${state.objections.length} ${state.objections.length===1?'answer':'answers'} · shown at the right moment`,objections())+
      disclosure('Answers to questions','Facts and proof from Personalization',hint('When a prospect asks a question, Whisper shows matching facts with their proof. When nothing matches, it says so and shows no answer.')+knowledge()+hint('Refresh the company model in Personalization so reps don’t read out stale facts.'))+
      section('Preview in Whisper',field('Preview as this contact','person',current.person,previewPeople.length?previewPeople.map(p=>[p.id,'as '+p.name]):[['','No callable contacts']])+`<div class="cp-call-whisper" data-whisper-preview>${previewBody()}</div>`+hint('Filled in for this contact and updates as you type. During a call, Whisper marks the next line and adds the live transcript and answers.'));
  }
  function contactList(list,reason){
    return `<ul class="cp-call-contacts">${list.map(p=>`<li><div class="cp-call-contact-person"><span class="cp-call-contact-avatar">${context.avatar?context.avatar(p):`<span class="co-ava round">${esc((p.name||'?').split(' ').map(s=>s[0]).slice(0,2).join(''))}</span>`}</span><span class="cp-call-contact-copy"><strong>${esc(p.name)}</strong><small>${esc([p.title||p.role,p.company].filter(Boolean).join(' · '))}</small></span></div><div class="cp-call-contact-meta"><span class="cp-call-contact-phone">${esc(p.phone||'No phone number')}</span><span class="cp-call-contact-reason">${esc(p.restrictionLabel||(typeof reason==='function'?reason(p):reason))}</span></div></li>`).join('')}</ul>`;
  }
  const scanLabels=[['Country of each phone number','AI calls are allowed in the United States and Singapore'],['Each contact’s location','Taken from the contact record'],['Do Not Call lists','Connected registers and your Sprouts list']];
  function checkingView(){
    const progress=current.scanProgress||{percent:0,checked:0,states:['running','waiting','waiting']};
    return intro('Checking '+context.people.length+' numbers','We’re reviewing country rules, contact locations and Do Not Call lists. Autopilot can launch once the flagged contacts are resolved.')+
      `<section class="cp-call-scan" aria-label="Number check in progress"><div class="cp-call-scan-count"><strong><span data-scan-count>${progress.checked}</span> of ${context.people.length} checked</strong><span data-scan-percent>${progress.percent}%</span></div><progress data-scan-progress max="100" value="${progress.percent}" aria-label="Numbers checked"></progress><ul class="cp-call-scan-checks">${scanLabels.map(([title,description],i)=>`<li data-scan-row="${i}" data-state="${progress.states[i]}"><span class="cp-call-scan-icon" data-scan-icon>${progress.states[i]==='done'?glyph('check'):progress.states[i]==='running'?'<span class="cp-call-spinner"></span>':glyph('clock')}</span><span><strong>${title}</strong><small>${i===0?'AI calls are allowed in '+esc((context.rules.calling?.countries||[]).join(' and ')):description}</small></span><em data-scan-status>${progress.states[i]==='done'?'Done':progress.states[i]==='running'?'Checking…':'Waiting'}</em></li>`).join('')}</ul></section>`+
      `<p class="cp-call-hint cp-call-scan-note">${glyph('roleShield')} Nothing is called during the check.</p>`;
  }
  function restrictionGroup(title,glyphName,description,list,actions){
    return `<section class="cp-call-review-group"><header><h4 class="cp-call-restriction-tag">${glyph(glyphName)}${title}</h4><p>${description}</p></header>${list}<footer>${actions}</footer></section>`;
  }
  function numbersView(){
    const count=split(state,context.people),countries=context.rules.calling?.countries||[];
    const flagged=count.country.length+count.dnc.length,unresolved=!!(count.country.length&&!state.countryAction||count.dnc.length&&!state.dncReviewed);
    return intro(unresolved?'Review flagged contacts':'Number check is ready',unresolved?'Choose what happens to the flagged contacts below. Nothing is called until the campaign launches.':'The number check is complete. Your decisions are saved for this Call step.')+
      `<section class="cp-call-launch-counts cp-call-number-metrics" aria-label="Number check results">${[[context.people.length,'Numbers checked','neutral'],[count.ai.length,'Cleared for Autopilot','positive'],[flagged,'Flagged','negative']].map(([value,label,tone])=>`<span data-tone="${tone}"><strong>${value}</strong><small>${label}</small></span>`).join('')}</section>`+
      (count.country.length?restrictionGroup('Country restrictions','globe',`AI calls are allowed in ${esc(countries.join(' and '))}. These contacts need a person to call them, or they can leave this Call step.`,contactList(count.country,p=>'Number or contact in '+(p.country||'an unapproved country')),
        `<fieldset class="cp-call-routing"><legend>What should happen to these ${count.country.length} contacts?</legend>${[['live','Run them in Live Assist','Choose the BDRs who will call them in the next step.'],['skip','Remove them','They leave this Call step. The rest of the campaign stays unchanged.']].map(([v,t,d])=>`<label><span class="cp-call-routing-copy"><strong>${t}</strong><small>${d}</small></span><input type="radio" name="country-action" data-call-field="countryAction" value="${v}" ${state.countryAction===v?'checked':''}><span class="cp-call-radio" aria-hidden="true"></span></label>`).join('')}</fieldset>`):'')+
      (count.dnc.length?restrictionGroup('Do Not Call lists','roleShield','Do Not Call restrictions also apply to calls made by people. These contacts can’t move to Live Assist.',contactList(count.dnc,'On a Do Not Call list'),state.dncReviewed?`<div class="cp-call-resolved-note">${glyph('check')} Removed from this Call step</div>`:action(glyph('minusCircle')+' Remove from this Call step','remove-dnc')):'')+
      (count.missing.length?disclosure(`Missing numbers · ${count.missing.length}`,'Removed from this Call step',contactList(count.missing,'No callable number')):'')+
      (count.excluded.length?hint(`${count.excluded.length} ineligible contacts are held back from this Call step.`):'')+
      `<p class="cp-call-number-summary" role="status">${count.ai.length} on Autopilot${count.country.length&&state.countryAction==='live'?' · '+count.live.length+' to Live Assist':''} · ${count.removed.length+(!state.countryAction?count.country.length:0)} ${unresolved?'held from calling':'removed from Call'}</p>`;
  }
  function facts(rows){return `<dl class="cp-call-facts">${rows.map(([label,value,tool])=>`<div><dt>${label}</dt><dd>${tool?`<div class="cp-call-fact-value"><span>${value}</span>${tool}</div>`:value}</dd></div>`).join('')}</dl>`;}
  const scheduleButton=()=>`<button type="button" class="cp-icon" data-cp="call-schedule" aria-haspopup="dialog" aria-label="Open campaign schedule" title="Schedule & delivery">${glyph('settings')}</button>`;
  function liveLaunchView(){
    const count=split(state,context.people),c=context.campaign;
    const issues=[...new Set([...readiness(state,context.people,context.rules),...context.checks().map(i=>i.text)])];
    const running=['Running','Scheduled','Completed'].includes(c.status);
    const timing=esc(c.settings.days.join(', '))+' · '+esc(context.time(c.settings.start))+' – '+esc(context.time(c.settings.end));
    const members=host.SproutsDialerModel.validTeam(state.assigneeIds);
    return intro(running?'Live Assist is live':issues.length?'Review before launch':'Live Assist is ready',running?'Your team’s assignments are saved with this campaign.':'Your team is assigned. Launch to review their contacts and progress in Dialer.',c.status==='Running')+
      `<div class="cp-call-launch-counts"><span><strong>${count.live.length}</strong><small>Contacts in the Live Assist queue</small></span></div>`+
      section('Assigned BDRs',`<div class="cp-call-assignee-summary">${members.map(p=>`<div>${teamAvatar(p)}<span>${esc(p.name)}</span><small>${Object.values(state.assignments||{}).filter(id=>id===p.id).length} contacts</small></div>`).join('')}</div>`+hint('Shared evenly. Individual contacts can be reassigned in Dialer.'))+
      facts([['Campaign schedule',timing+'<small>'+esc(c.settings.timezone)+'</small>',scheduleButton()]])+
      (issues.length&&!running?section('Checks needing attention',`<ul class="cp-call-launch-issues">${issues.map(issue=>`<li>${glyph('clock')}<span>${esc(issue)}</span></li>`).join('')}</ul>`):'');
  }
  function launchView(){
    if(state.mode==='Live Assist')return liveLaunchView();
    const count=split(state,context.people),auto=state.mode==='Autopilot',c=context.campaign;
    const issues=[...new Set([...readiness(state,context.people,context.rules),...context.checks().map(i=>i.text)])];
    const running=['Running','Scheduled','Completed'].includes(c.status);
    const timing=esc(c.settings.days.join(', '))+' · '+esc(context.time(c.settings.start))+' – '+esc(context.time(c.settings.end));
    return intro(running?'Call step is '+(c.status==='Running'?'live':c.status.toLowerCase()):issues.length?'Review before launch':state.mode+' is ready',running?'Your call settings are saved as part of this campaign.':`Review this call step and what happens when the campaign launches.`,c.status==='Running')+
      `<div class="cp-call-launch-counts">${[[auto?count.ai.length:count.live.length,auto?'Autopilot calls':'Live Assist queue'],...(auto&&count.live.length?[[count.live.length,'Live Assist queue']]:[]),[count.removed.length,'Removed from Call']].map(([n,t])=>`<span><strong>${n}</strong><small>${t}</small></span>`).join('')}</div>`+
      facts([['Mode',esc(state.mode)],...(auto?[['Agent',esc(state.agent)+'<small>'+esc(context.rules.publishedAgentRecords?.find(a=>a.name===agentBase(state.agent))?.voice||'Maya')+' · '+esc(context.rules.publishedAgentRecords?.find(a=>a.name===agentBase(state.agent))?.language||'English')+'</small>'],['Calendar',esc(state.calendar)+`<small>${esc(state.provider)} · ${esc(state.duration)}-minute meetings · next ${esc(state.slots)} working days</small>`]]:[['BDR queue',esc(state.queue)]]),['Calling from',esc(auto?state.from:state.liveFrom)],...(auto&&count.live.length?[['Live Assist',host.SproutsDialerModel.validTeam(state.assigneeIds).map(p=>esc(p.name)).join(', ')+'<small>'+count.live.length+' contacts assigned</small>']]:[]),['Number check',`${count.ai.length+count.live.length} cleared · ${count.dnc.length} DNC · ${count.missing.length} missing`],['Campaign schedule',timing+'<small>'+esc(c.settings.timezone)+'</small>',scheduleButton()]])+
      (issues.length&&!running?section('Checks needing attention',`<ul class="cp-call-launch-issues">${issues.map(issue=>`<li>${glyph('clock')}<span>${esc(issue)}</span></li>`).join('')}</ul>`):'')+
      hint('You can pause the campaign at any time. Call activity is available in Dialer.')+
      (!running&&!issues.length?`<label class="cp-call-check cp-call-ack"><input type="checkbox" data-call-ack ${current.ack?'checked':''}> I have reviewed the audience, copy and delivery settings.</label>`:'');
  }
  function footer(){
    if(!context.editable)return action('Done','done','primary');
    const stage=current.stage,auto=state.mode==='Autopilot',count=split(state,context.people);
    if(stage==='checking')return action('Cancel check','cancel-check');
    let back=!context.editable||stage==='mode'?'':stage==='launch'?(auto&&count.live.length?'fallback':auto?'numbers':'setup'):stage==='numbers'?'setup':stage==='fallback'?'numbers':'mode';
    let label,next,disabled=false;
    if(stage==='mode'){label='Set up '+state.mode;next='setup';}
    if(stage==='setup'){label=auto?'Check numbers':'Save';next=auto?'check':'save-live';disabled=!!setupIssues(state,context.rules).length;}
    if(stage==='numbers'){label=count.country.length&&state.countryAction==='live'?'Set up Live Assist':'Apply and continue';next='apply';disabled=!!(count.country.length&&!state.countryAction||count.dnc.length&&!state.dncReviewed||!count.ai.length&&!count.live.length);}
    if(stage==='fallback'){label='Save and continue';next='save-fallback';disabled=!!setupIssues(state,context.rules,true).length;}
    if(stage==='launch'){label=['Running','Scheduled','Completed'].includes(context.campaign.status)?'Done':'Launch campaign';next=label==='Done'?'done':'launch';disabled=next==='launch'&&(auto&&!current.ack||readiness(state,context.people,context.rules).length||context.checks().length);}
    return `${back?action('Back','back','ghost',`data-stage="${back}"`):'<button type="button" class="btn ghost sm" data-cp="close-editor">Close</button>'}${stage==='launch'&&context.editable?action('Edit setup','edit'):''}${action(label,next,'primary',disabled||!context.editable&&next!=='done'?'disabled':'')}`;
  }
  function render(ctx){
    if(typeof document!=='undefined')document.querySelector('body>.cp-call-team-menu')?.remove();
    context={...ctx,time:ctx.time||(v=>{const [h,m]=v.split(':').map(Number);return (h%12||12)+(m?':'+String(m).padStart(2,'0'):'')+(h>=12?' PM':' AM');})};
    state=initial(ctx.step,ctx.legacy,ctx.rules);
    const key=ctx.campaign.id+':'+ctx.step.id;
    if(!views.has(key))views.set(key,{stage:state.ready?'launch':'mode',person:ctx.people[0]?.id,lastField:'opener',ack:false});
    current=views.get(key);
    if(typeof document!=='undefined'&&current.teamOpen)queueMicrotask(placeTeamMenu);
    if(typeof document!=='undefined'&&current.agentOpen)queueMicrotask(placeAgentMenu);
    current.key=key;
    if(current.stage==='checking'&&!current.scanCancel&&!current.scanStarting)current.stage='setup';
    if(!ctx.editable){cancelNumberCheck();current.stage='launch';}
    const auto=state.mode==='Autopilot',withFallback=auto&&state.countryAction==='live'&&split(state,ctx.people).country.length;
    const steps=auto?[['mode','Mode'],['setup','Set up'],['numbers','Numbers'],...(withFallback?[['fallback','Live Assist']]:[]),['launch','Launch']]:[['mode','Mode'],['setup','Set up'],['launch','Launch']];
    const activeStage=current.stage==='checking'?'numbers':current.stage,stageIndex=steps.findIndex(([id])=>id===activeStage);
    const body=current.stage==='mode'?modeView():current.stage==='setup'?(auto?autoView():liveSetupView()):current.stage==='checking'?checkingView():current.stage==='numbers'?numbersView():current.stage==='fallback'?liveSetupView():launchView();
    return `<aside class="cp-editor cp-step-inspector cp-call-panel" aria-label="Call step settings" data-call-panel-key="${esc(key)}"><header class="cp-editor-head">${ctx.identity}<div class="cp-grow cp-inspector-identity"><h2>Call</h2><span>Step ${ctx.campaign.steps.indexOf(ctx.step)+1} of ${ctx.campaign.steps.length} · ${esc(ctx.label?.match(/Day \d+/)?.[0]||'')}</span></div><button type="button" class="cp-icon" data-cp="close-editor" aria-label="Close step editor">${glyph('x')}</button></header><nav class="cp-call-progress" aria-label="Call step progress">${steps.map(([id,label],i)=>`<button type="button" data-call-action="navigate" data-stage="${id}" ${i<stageIndex?'data-complete="true"':''} ${i>stageIndex||!ctx.editable||current.stage==='checking'&&id==='numbers'?'disabled':''} ${id===activeStage?'aria-current="step"':''}><span>${i<stageIndex?glyph('check'):i+1}</span>${label}</button>`).join('')}</nav><div class="cp-editor-body cp-call-scroll" data-stage="${current.stage}">${ctx.nameField||''}${ctx.timing||''}${body}<p class="cp-call-error" role="alert">${esc(current.error||'')}</p></div><footer class="cp-inspector-footer cp-call-footer">${footer()}</footer></aside>`;
  }
  function commit(redraw=false,reset=false){
    if(!context.persist(state)){current.error='Changes could not be saved. Keep this tab open and try again.';const error=document.querySelector('.cp-call-error');if(error)error.textContent=current.error;return false;}
    current.error='';
    if(redraw){context.refresh();if(reset){const pane=document.querySelector('.cp-call-scroll');if(pane)pane.scrollTop=0;document.querySelector('.cp-call-stage-heading')?.focus({preventScroll:true});}}
    return true;
  }
  function placeTeamMenu(){
    const menu=document.getElementById('cpCallTeamMenu'),trigger=document.querySelector('.cp-call-team-trigger');
    if(!menu||!trigger||!current?.teamOpen)return;
    document.body.append(menu);menu.hidden=false;const r=trigger.getBoundingClientRect();
    Object.assign(menu.style,{position:'fixed',zIndex:'2200',width:r.width+'px',right:'auto',left:r.left+'px',top:Math.max(10,Math.min(innerHeight-menu.offsetHeight-12,r.bottom+6))+'px'});
    let any=false;menu.querySelectorAll('[data-team-name]').forEach(row=>{row.hidden=!row.dataset.teamName.includes((current.teamSearch||'').toLowerCase());any||=!row.hidden;});menu.querySelector('.cp-call-team-empty').hidden=any;
  }
  function filterAgentMenu(){
    const menu=document.getElementById('cpCallAgentMenu');if(!menu)return;
    let any=false;menu.querySelectorAll('[data-agent-name]').forEach(row=>{row.hidden=!row.dataset.agentName.includes((current.agentSearch||'').toLowerCase());any||=!row.hidden;});menu.querySelector('.cp-call-team-empty').hidden=any;
  }
  function placeAgentMenu(){
    const menu=document.getElementById('cpCallAgentMenu'),trigger=document.querySelector('.cp-call-agent-trigger');
    if(!menu||!trigger||!current?.agentOpen)return;
    document.body.append(menu);menu.hidden=false;filterAgentMenu();const r=trigger.getBoundingClientRect();
    Object.assign(menu.style,{position:'fixed',zIndex:'2200',width:r.width+'px',right:'auto',left:r.left+'px',top:Math.max(10,Math.min(innerHeight-menu.offsetHeight-12,r.bottom+6))+'px'});
  }
  function cancelNumberCheck(view=current){if(!view)return;view.scanCancel?.();view.scanCancel=null;view.scanStarting=false;view.scanId=null;}
  function go(stage){if(stage!=='checking')cancelNumberCheck();current.teamOpen=false;current.agentOpen=false;current.stage=stage;current.ack=false;current.error='';context.refresh();const pane=document.querySelector('.cp-call-scroll');if(pane)pane.scrollTop=0;document.querySelector('.cp-call-stage-heading')?.focus({preventScroll:true});}
  function updateNumberCheckProgress(pane,progress,icon=glyph){
    const bar=pane?.querySelector('[data-scan-progress]');if(!bar)return;
    bar.value=progress.percent;
    pane.querySelector('[data-scan-count]').textContent=progress.checked;
    pane.querySelector('[data-scan-percent]').textContent=progress.percent+'%';
    pane.querySelectorAll('[data-scan-row]').forEach((row,i)=>{
      const phase=progress.states[i];if(row.dataset.state===phase)return;
      row.dataset.state=phase;
      row.querySelector('[data-scan-status]').textContent=phase==='done'?'Done':phase==='running'?'Checking…':'Waiting';
      row.querySelector('[data-scan-icon]').innerHTML=phase==='done'?icon('check'):phase==='running'?'<span class="cp-call-spinner"></span>':icon('clock');
    });
  }
  function beginNumberCheck(){
    if(setupIssues(state,context.rules).length)return;
    cancelNumberCheck();
    state.sampleFlags=context.sampleChecks?sampleCheckFlags(context.people):{};
    Object.assign(state,{countryAction:'',dncReviewed:false,checkedAgainst:'',checkedAt:'',decisions:{},ready:false});
    if(!commit())return;
    const view=current,id=++scanSequence,key=view.key,signature=fingerprint(context.people,context.rules);
    view.scanId=id;view.scanStarting=true;view.scanProgress={percent:0,checked:0,states:['running','waiting','waiting']};
    go('checking');
    const mounted=()=>document.querySelector('.cp-call-panel')?.dataset.callPanelKey===key;
    const active=()=>current===view&&view.scanId===id&&view.stage==='checking'&&context.editable&&mounted()&&fingerprint(context.people,context.rules)===signature;
    const job=createNumberCheck({total:context.people.length,isActive:active,onProgress:progress=>{
      view.scanProgress=progress;
      updateNumberCheckProgress(document.querySelector('.cp-call-panel'),progress);
    },onComplete:()=>{
      view.scanCancel=null;view.scanId=null;view.scanStarting=false;
      applyChecks();if(commit())go('numbers');else go('setup');
    },onCancel:reason=>{
      if(view.scanId!==id)return;
      view.scanCancel=null;view.scanId=null;view.scanStarting=false;
      if(view.stage==='checking')view.stage='setup';
      if(reason==='inactive'&&current===view&&mounted())context.refresh();
    }});
    view.scanCancel=job.cancel;view.scanStarting=false;
  }
  function applyChecks(){
    state.checkedAgainst=fingerprint(context.people,context.rules);state.checkedAt=new Date().toISOString();state.decisions={};
    for(const p of effectivePeople(state,context.people)){if(p.restriction)state.decisions[p.id]={reason:p.restriction,action:p.restriction==='region'&&state.countryAction==='live'?'live':'skip'};}
  }
  function finish(){
    if(state.mode==='Autopilot')applyChecks();
    else {
      Object.assign(state,{sampleFlags:{},countryAction:'',dncReviewed:false,checkedAgainst:'',checkedAt:'',decisions:{},liveSetupVersion:2});
    }
    if(state.mode==='Live Assist'||split(state,context.people).live.length){
      state.liveSetupVersion=2;
      state.assignmentSeed||=Date.now().toString(36);
      const teamKey=[...state.assigneeIds].sort().join(',');
      const priorTeam=state.assignmentTeam||[...new Set(Object.values(state.assignments||{}))].sort().join(',');
      state.assignments=host.SproutsDialerModel.assignments(split(state,context.people).live,state.assigneeIds,priorTeam&&priorTeam!==teamKey?{}:state.assignments,state.assignmentSeed);
      state.assignmentTeam=teamKey;
    }
    state.ready=true;
    if(readiness(state,context.people,context.rules).length){current.error=readiness(state,context.people,context.rules)[0];commit(true);return;}
    if(!commit()||!context.syncStudio(state))return;
    go('launch');
  }
  function updatePreview(){const preview=document.querySelector('[data-whisper-preview]');if(preview)preview.innerHTML=previewBody();}
  function changed(el){
    const key=el.dataset.callField;if(!key||!context.editable)return;
    if(key==='person'){current.person=el.value;updatePreview();return;}
    if(key==='addPoint'){const id=Number(el.value);if(el.value!==''&&Number.isInteger(id)&&points[id]&&!state.points.includes(id)){state.points.push(id);state.ready=false;commit(true);}return;}
    if(key==='delay'){context.step.wait=Number(el.value);delete context.step.waitHours;state.ready=false;commit(true);return;}
    if(key.includes(':')){
      const [name,index]=key.split(':');if(name==='customPoint')state.customPoints[Number(index)]=el.value;else state.objections[Number(index)][name]=el.value;
    }else state[key]=el.value;
    state.ready=false;current.ack=false;
    if(key==='mode'){state.checkedAgainst='';if(state.mode==='Live Assist')Object.assign(state,{sampleFlags:{},countryAction:'',dncReviewed:false,checkedAt:'',decisions:{}});if(commit(true))document.querySelector(`.cp-call-panel [data-call-field="mode"][value="${state.mode}"]`)?.focus({preventScroll:true});return;}
    if(key==='countryAction'){commit(true);return;}
    commit();updatePreview();
    const next=document.querySelector('.cp-call-footer .primary');
    if(next&&['setup','fallback'].includes(current.stage))next.disabled=!!setupIssues(state,context.rules,current.stage==='fallback').length;
  }
  function filterSettings(){
    const panel=document.querySelector('.cp-call-panel'),query=panel.querySelector('[data-call-search]')?.value.toLowerCase()||'',changedOnly=panel.querySelector('[data-call-filter]')?.checked;
    let found=false;
    panel.querySelectorAll('[data-agent-group]').forEach(group=>{let any=false;group.querySelectorAll('[data-agent-row]').forEach(row=>{row.hidden=(!row.dataset.search.includes(query))||(changedOnly&&row.dataset.changed!=='true');if(!row.hidden)any=true;});group.hidden=!any;found||=any;if(query||changedOnly)group.open=any;});
    const empty=panel.querySelector('[data-agent-empty]');if(empty)empty.hidden=found;
  }
  if(typeof document!=='undefined'){
    const hideModeHelp=()=>document.getElementById('cpCallModeHelp')?.remove();
    function showModeHelp(button){
      hideModeHelp();const auto=button.dataset.callModeInfo==='Autopilot',tip=document.createElement('div');tip.id='cpCallModeHelp';tip.className='cp-call-mode-help';tip.setAttribute('role','tooltip');
      tip.innerHTML=auto?'<strong>The AI makes the calls</strong><ul><li>Runs on the campaign schedule, no BDR needed</li><li>Uses your chosen agent and books meetings on your calendar</li><li>Calls only eligible numbers</li></ul>':'<strong>Your BDRs make the calls</strong><ul><li>Each BDR works through their assigned contact queue</li><li>Prepare a script, then call one contact at a time</li><li>Private Whisper suggestions and a live transcript stay on screen</li></ul>';
      document.body.append(tip);const r=button.getBoundingClientRect(),width=Math.min(282,innerWidth-24);Object.assign(tip.style,{width:width+'px',left:Math.max(12,Math.min(innerWidth-width-12,r.left-80))+'px',top:Math.min(innerHeight-tip.offsetHeight-12,r.bottom+8)+'px'});
    }
    document.addEventListener('pointerover',e=>{const button=e.target.closest('[data-call-mode-info]');if(button)showModeHelp(button);});
    document.addEventListener('pointerout',e=>{if(e.target.closest('[data-call-mode-info]')&&!e.relatedTarget?.closest('#cpCallModeHelp'))hideModeHelp();});
    document.addEventListener('focusin',e=>{const button=e.target.closest('[data-call-mode-info]');if(button)showModeHelp(button);});
    document.addEventListener('focusout',e=>{if(e.target.closest('[data-call-mode-info]'))hideModeHelp();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideModeHelp();if(current?.agentOpen){current.agentOpen=false;context.refresh();document.querySelector('[data-call-action="agent-picker"]')?.focus();}if(current?.teamOpen){current.teamOpen=false;context.refresh();document.querySelector('[data-call-action="team-picker"]')?.focus();}}});
    document.addEventListener('click',e=>{const button=e.target.closest('[data-call-mode-info]');if(button){e.preventDefault();showModeHelp(button);}if(current?.teamOpen&&!e.target.closest('.cp-call-team-picker,.cp-call-team-menu')){current.teamOpen=false;document.querySelector('body>.cp-call-team-menu')?.remove();if(document.querySelector('.cp-call-team-picker'))context.refresh();}});
    document.addEventListener('click',e=>{if(current?.agentOpen&&!e.target.closest('.cp-call-agent-picker,.cp-call-agent-menu')){current.agentOpen=false;document.getElementById('cpCallAgentMenu')?.remove();if(document.querySelector('.cp-call-agent-picker'))context.refresh();}});
    document.addEventListener('input',e=>{if(e.target.matches('[data-call-agent-search]')){current.agentSearch=e.target.value;filterAgentMenu();}});
    document.addEventListener('keydown',e=>{
      if(!current?.agentOpen||!e.target.closest('.cp-call-agent-menu'))return;
      const options=[...document.querySelectorAll('#cpCallAgentOptions [role=option]:not([hidden])')];
      if(!options.length||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
      e.preventDefault();const index=options.indexOf(e.target.closest('[role=option]'));
      const next=e.key==='Home'?0:e.key==='End'?options.length-1:e.key==='ArrowDown'?(index+1)%options.length:(index<=0?options.length:index)-1;
      options[next]?.focus();
    });
    document.addEventListener('scroll',hideModeHelp,true);
    document.addEventListener('input',e=>{if(!e.target.matches('[data-call-team-search]'))return;current.teamSearch=e.target.value;let any=false;document.querySelectorAll('[data-team-name]').forEach(row=>{row.hidden=!row.dataset.teamName.includes(e.target.value.toLowerCase());any||=!row.hidden;});document.querySelector('.cp-call-team-empty').hidden=any;});
    document.addEventListener('click',e=>{if(e.target.closest('.cp-call-panel [data-cp="close-editor"]')){cancelNumberCheck();if(current?.stage==='checking')current.stage='setup';if(current)current.agentOpen=false;document.getElementById('cpCallAgentMenu')?.remove();}},true);
    host.addEventListener('pagehide',()=>cancelNumberCheck());
    document.addEventListener('focusin',e=>{if(e.target.closest('.cp-call-panel')&&['brief','opener','ask','close'].includes(e.target.dataset.callField))current.lastField=e.target.dataset.callField;});
    document.addEventListener('input',e=>{if(!e.target.closest('.cp-call-panel'))return;if(e.target.matches('[data-call-search]')){filterSettings();return;}if(e.target.matches('textarea,input:not([type=radio]):not([type=checkbox])'))changed(e.target);});
    document.addEventListener('change',e=>{
      if(!e.target.closest('.cp-call-panel'))return;
      if(e.target.matches('[data-call-filter]')){filterSettings();return;}
      if(e.target.matches('[data-call-ack]')){current.ack=e.target.checked;const launch=document.querySelector('[data-call-action="launch"]');if(launch)launch.disabled=!current.ack||readiness(state,context.people,context.rules).length||context.checks().length;return;}
      if(e.target.matches('select,input[type=radio]'))changed(e.target);
    });
    document.addEventListener('click',e=>{
      const el=e.target.closest('[data-call-action]');if(!el||!el.closest('.cp-call-panel,.cp-call-team-menu')||el.disabled)return;
      const a=el.dataset.callAction;
      if(a==='done'){el.closest('aside').querySelector('[data-cp="close-editor"]').click();return;}
      if(!context.editable)return;
      if(a==='team-picker'){current.agentOpen=false;current.teamOpen=!current.teamOpen;context.refresh();if(current.teamOpen){placeTeamMenu();document.querySelector('[data-call-team-search]')?.focus({preventScroll:true});}return;}
      if(a==='agent-picker'){current.teamOpen=false;current.agentOpen=!current.agentOpen;context.refresh();if(current.agentOpen){placeAgentMenu();document.querySelector('[data-call-agent-search]')?.focus({preventScroll:true});}return;}
      if(a==='agent-choice'){
        const choice=agentOptions().find(agent=>agent.label===el.dataset.value);if(!choice)return;
        state.agent=choice.label;state.agentId=choice.id;state.ready=false;current.ack=false;current.agentOpen=false;current.agentSearch='';
        if(commit(true))document.querySelector('[data-call-action="agent-picker"]')?.focus({preventScroll:true});return;
      }
      if(a==='assignee'){state.assigneeIds=state.assigneeIds.includes(el.dataset.id)?state.assigneeIds.filter(id=>id!==el.dataset.id):[...state.assigneeIds,el.dataset.id];state.ready=false;commit(true);return;}
      if(a==='navigate'||a==='back'){go(el.dataset.stage);return;}
      if(a==='setup'){if(commit())go('setup');return;}
      if(a==='edit'){go('setup');return;}
      if(a==='check'){beginNumberCheck();return;}
      if(a==='cancel-check'){cancelNumberCheck();go('setup');return;}
      if(a==='remove-dnc'){state.dncReviewed=true;state.ready=false;commit(true);return;}
      if(a==='apply'){const count=split(state,context.people);if(count.country.length&&!state.countryAction||count.dnc.length&&!state.dncReviewed||!count.ai.length&&!count.live.length)return;applyChecks();if(!commit())return;if(state.countryAction==='live'&&count.live.length)go('fallback');else finish();return;}
      if(a==='save-live'||a==='save-fallback'){if(setupIssues(state,context.rules,a==='save-fallback').length)return;finish();return;}
      if(a==='launch'){if(state.mode==='Autopilot'&&!current.ack||readiness(state,context.people,context.rules).length||context.checks().length)return;context.launch();return;}
      if(a==='calendar'){const profile=host.SproutsProfile?.get?.();state.provider=el.dataset.provider;state.calendar=profile?.email||'dharam@sprouts.ai';state.ready=false;commit(true);return;}
      if(a==='disconnect'){state.calendar='';state.ready=false;commit(true);return;}
      if(a==='test'){current.test=!current.test;context.refresh();return;}
      if(a==='variable'){
        const targetKey=current.stage==='setup'&&state.mode==='Autopilot'?'brief':['opener','ask','close'].includes(current.lastField)?current.lastField:'opener';
        const target=document.querySelector(`[data-call-field="${targetKey}"]`);
        if(target){const start=target.selectionStart,end=target.selectionEnd;target.value=target.value.slice(0,start)+el.dataset.value+target.value.slice(end);changed(target);target.focus();target.setSelectionRange(start+el.dataset.value.length,start+el.dataset.value.length);}return;
      }
      if(a==='persona')state.opener+=' Connect your revenue data and execution in one system.';
      if(a==='remove-point')state.points=state.points.filter(id=>id!==Number(el.dataset.id));
      if(a==='add-custom')state.customPoints.push('');
      if(a==='remove-custom')state.customPoints.splice(Number(el.dataset.id),1);
      if(a==='remove-objection')state.objections.splice(Number(el.dataset.id),1);
      if(a==='add-objection')state.objections.push({trigger:'',answer:'',source:'Custom objection'});
      if(a==='rox')state.objections.push({trigger:'Rox',answer:'',source:'Personalization · Competitors · Rox'});
      state.ready=false;if(commit(true)&&a==='add-custom')document.querySelector(`[data-call-field="customPoint:${state.customPoints.length-1}"]`)?.focus();
    });
  }
  const api={render,initial,split,fingerprint,setupIssues,readiness,personalize,campaignBody,liveBrief,effectivePeople,sampleCheckFlags,createNumberCheck,updateNumberCheckProgress};
  host.SproutsCallPanel=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
