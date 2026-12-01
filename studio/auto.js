// The prototype previews an agent locally. Queuing and sample outcomes never place external calls.
const autoStudio = (() => {
  const voices = { Samantha:'American English', Daniel:'British English' };
  const opener = 'Hi, this is the AI assistant for Sprouts. Is now a good time for a quick question?';
  const directory = new URL('.', document.currentScript.src);
  let player, audioButton, mounted;
  const button = (id,text,primary=false,disabled=false) => `<button type="button" class="button${primary?' primary':''}" data-as="${id}"${id==='listen'?' aria-pressed="false"':''} ${disabled?'disabled':''}>${text}</button>`;
  const audioFile = voice => new URL('audio/voice-'+voice.toLowerCase()+'.wav', directory).href;
  function state() {
    const a=studio.auto ||= {};
    a.phase ||= 'setup';
    const goal=campaignContext().goal?.trim();
    a.prompt ??= 'Introduce yourself as the AI assistant for Sprouts. '+(goal?'Campaign goal — '+goal:'Ask how the team prioritizes outreach.')+' If there is interest, offer a 20-minute discovery call and confirm the date, time and email.';
    a.voice ||= 'Samantha';
    const configuredNumber=campaignContext().callerNumber;
    a.from ??= studio.numbers?.includes(configuredNumber)?configuredNumber:studio.numbers?.[0]||'';
    a.decisions ||= {}; a.routedIds ||= []; a.runIds ||= []; a.resultKeys ||= [];
    return a;
  }
  const decision = (a,p) => a.decisions[p.id]?.reason===p.restriction ? a.decisions[p.id].action : '';
  function pendingAudience() {
    const completed = new Set(studio.records.filter(r=>r.mode==='Autopilot' || r.mode==='Live Assist').map(r=>String(r.id)));
    return people.filter(p=>!completed.has(String(p.id)));
  }
  const campaignContext = () => typeof ctx === 'undefined' ? {} : ctx || {};
  const beforeLaunch = () => ['Draft','Paused','Scheduled'].includes(campaignContext().status);
  const atStep = p => p.atStep ?? p.due;
  const eligible = () => pendingAudience().filter(p=>p.due && atStep(p) && !p.restriction && p.phone);
  const reviewPool = () => beforeLaunch() ? pendingAudience() : pendingAudience().filter(atStep);
  const candidates = () => beforeLaunch() ? reviewPool().filter(p=>!p.restriction && p.phone) : eligible();
  const exceptions = () => reviewPool().filter(p=>p.restriction || !p.phone);
  const reason = p => p.restriction==='region'?'AI calling restricted':p.restriction==='dnc'?'Do not call':'Missing number';
  const routed = a => exceptions().filter(p=>(beforeLaunch() || p.due) && p.restriction==='region' && p.phone && decision(a,p)==='live').map(p=>p.id);
  const skipped = a => exceptions().filter(p=>atStep(p) && decision(a,p)==='skip').map(p=>p.id);
  const canTest = a => !!(a.prompt.trim() && voices[a.voice] && studio.numbers?.includes(a.from));
  const canCheck = a => canTest(a) && !!a.calendar;
  const reviewed = a => exceptions().every(p=>decision(a,p)==='skip' || (p.restriction==='region' && !!p.phone && decision(a,p)==='live'));
  function stopAudio() {
    if(player) {player.onended=null;player.pause();player=null;}
    audioButton?.closest('.as-voice')?.classList.remove('as-playing');
    if(audioButton?.isConnected) {audioButton.innerHTML=ic('play',15)+' Listen'; audioButton.setAttribute('aria-pressed','false');}
    audioButton=null;
  }
  function listen(voice,btn) {
    const toggle=player && !player.paused;stopAudio();
    if(toggle)return;
    player=new Audio(audioFile(voice)); audioButton=btn;
    btn.innerHTML=ic('square',15)+' Stop';btn.setAttribute('aria-pressed','true');
    const playing=player;
    playing.onplaying=()=>btn.closest('.as-voice')?.classList.add('as-playing');
    playing.onended=stopAudio;
    playing.play().catch(()=>{if(playing!==player)return;stopAudio();const msg=mounted?.querySelector('[data-as-message]');if(msg)msg.textContent='Audio playback is unavailable. The voice sample transcript is shown below.';});
  }
  function setup(a) {
    const numbers=studio.numbers||[];
    const placeholder=numbers.includes(a.from)?'':`<option value="" selected disabled>${numbers.length?'Choose a connected number':'No connected numbers'}</option>`;
    return `<div class="as-grid"><section class="sheet as-sheet"><header class="as-head"><span class="as-icon">${ic('bot',20)}</span><div><h2>Calling agent</h2><p>Prepare the voice and instructions for this call step.</p></div></header>
      <div class="as-body"><label class="as-field"><strong>Agent instructions</strong><textarea data-as-input="prompt" rows="4" placeholder="What should the agent say and do?">${h(a.prompt)}</textarea></label>
      <div class="as-controls"><label class="as-field"><strong id="as-voice-label">Voice</strong><span class="as-select"><select aria-labelledby="as-voice-label" data-as-input="voice">${Object.entries(voices).map(([v,locale])=>`<option ${v===a.voice?'selected':''} value="${v}">${v} · ${locale}</option>`).join('')}</select>${ic('chevron-down',13)}</span></label>
      <label class="as-field"><strong id="as-from-label">Call from</strong><span class="as-select"><select aria-labelledby="as-from-label" data-as-input="from" ${numbers.length?'':'disabled'}>${placeholder}${numbers.map(n=>`<option ${a.from===n?'selected':''}>${h(n)}</option>`).join('')}</select>${ic('chevron-down',13)}</span></label></div>
      <div class="as-inline" data-connected="${!!a.calendar}"><span class="as-icon">${ic(a.calendar?'check':'calendar-days',18)}</span><div><strong>Booking calendar</strong><small>${a.calendar?'Demo calendar connected':'Required for meeting bookings'}</small></div>${button('calendar',a.calendar?'Disconnect':'Connect demo calendar',!a.calendar)}</div></div>
      <footer class="as-foot"><span class="as-hint" data-setup-hint>${setupHint(a)}</span>${button('check','Check numbers '+ic('arrow-right',15),canCheck(a),!canCheck(a))}</footer></section>
      <aside class="sheet as-side"><section class="as-voice">
        <header class="as-voice-head"><div><h3>Voice sample</h3><p>${h(a.voice)} · ${h(voices[a.voice])}</p></div>${button('listen',ic('play',14)+' Listen')}</header>
        <div class="as-wave" aria-hidden="true">${[8,15,25,18,33,46,28,21,39,54,32,16,25,38,20,12,23,13,7].map((n,index)=>`<i style="--bar:${n}px;--delay:-${index%5*95}ms"></i>`).join('')}</div>
        <blockquote>“${opener}”</blockquote></section>
        <div class="as-test"><span>Preview with your instructions</span>${button('test',ic('phone',14)+' Test call',false,!canTest(a))}</div></aside></div>`;
  }
  function setupHint(a){
    if(!a.prompt.trim())return 'Add instructions for the calling agent.';
    if(!studio.numbers?.length)return 'Connect a caller number in Settings to continue.';
    if(!studio.numbers.includes(a.from))return 'Choose a connected caller number to continue.';
    return !a.calendar?'Connect a calendar to continue.':'';
  }
  function test(a) {
    return `<section class="sheet as-sheet"><header class="as-head"><span class="as-icon">${ic('phone',20)}</span><div><h2>Test call</h2><p>Local preview · ${h(a.from)}</p></div></header><div class="as-body"><div class="as-voice-head"><div><h3>${h(a.voice)}</h3><p>${h(voices[a.voice])}</p></div>${button('listen',ic('play',15)+' Listen')}</div><blockquote>“${opener}”</blockquote>
      <details><summary>Instructions for this call</summary><p class="as-prompt">${h(a.prompt)}</p></details><p class="as-hint">The sample plays the opening line. Live prompt execution requires a connected voice agent.</p></div><footer class="as-foot">${button('setup','Back to setup',true)}</footer></section>`;
  }
  function check(a) {
    const blocked=exceptions(); const allowed=candidates();
    const unresolved=blocked.filter(p=>!decision(a,p)).length;
    const hasWork=allowed.length+routed(a).length>0;
    const hasOptOut=blocked.some(person=>person.restriction==='dnc');
    const regionBlocked=blocked.filter(person=>person.restriction==='region');
    return `<section class="sheet as-sheet as-check"><header class="as-head"><span class="as-icon">${ic('shield-check',20)}</span><div><h2>Number check</h2><p>${allowed.length} eligible for Autopilot · ${unresolved?unresolved+' awaiting a decision':'All numbers reviewed'}</p></div></header><div class="as-body">
      ${regionBlocked.length?'<div class="as-notice">'+ic('globe',18)+'<div><strong>We cannot call these numbers via AI because of country restrictions.</strong><p>Choose Live Assist for a rep to call, or skip this Call step.</p></div></div>':''}
      ${blocked.map(p=>{const selected=decision(a,p);return `<div class="as-exception" data-restriction="${h(p.restriction || 'unavailable')}">
        <div class="as-exception-person">${avatar(p)}<div><div class="as-number-identity"><strong>${h(p.name)}</strong>${SproutsDialerIdentity.company(p.company)}</div>
          <small>${h([p.phone,p.country].filter(Boolean).join(' · '))}</small>
          <span class="as-reason">${h(reason(p))}</span></div></div><div class="as-actions">
        ${selected?`<span class="as-decision" data-action="${h(selected)}">${selected==='live'?'Routed to Live Assist':'Skipped'}</span>${button('undo-'+h(p.id),'Change')}`
          :(p.restriction==='region'&&p.phone?button('live-'+h(p.id),'Route to Live Assist'):'')+button('skip-'+h(p.id),'Skip call step')}</div></div>`;}).join('')}
      <details><summary>Eligible numbers (${allowed.length})</summary>${allowed.map(p=>`<div class="as-mini"><span>${h(p.name)}</span><small>${h(p.phone)}</small></div>`).join('')}</details>
      ${blocked.length?'<p class="as-hint">Skipping omits this call step. The contact stays in the campaign.'+(hasOptOut?' Do Not Call blocks apply to both modes.':'')+'</p>':''}${!hasWork&&!unresolved&&!skipped(a).length?'<p class="as-hint">There are no pending calls for this step.</p>':''}</div><footer class="as-foot">${button('setup','Back')}<span class="as-hint">${unresolved?unresolved+' to review':''}</span>${button('save','Save call step',true,!canCheck(a)||!reviewed(a))}</footer></section>`;
  }
  function ready(a) {
    const context=campaignContext();
    const nextWindow=context.windowLabel||'Next campaign calling window';
    const countPeople=count=>count+' '+(count===1?'contact':'contacts');
    const noWork=!eligible().length && !routed(a).length && !skipped(a).length;
    const nextState={Draft:['Ready for campaign launch','Return to the campaign to review and launch. Eligible calls will start during its calling hours.'],Scheduled:['Campaign launch scheduled','Eligible calls will start during calling hours after the campaign launches.'],Paused:['Campaign paused','Resume the campaign to continue calling during its delivery window.']}[context.status];
    const [title,description]=nextState||(noWork?['Waiting for contacts','Calls enter this queue when a contact reaches the Call step.']:['Ready to schedule',nextWindow]);
    return `<section class="sheet as-sheet"><header class="as-head"><span class="as-icon">${ic(context.status==='Draft'?'check':'clock',20)}</span><div><h2>${title}</h2><p>${h(description)}</p></div></header>
    <div class="as-body"><dl class="as-facts"><div><dt>Agent</dt><dd>${h(a.voice)} · ${h(a.from)}</dd></div><div><dt>Booking calendar</dt><dd>Demo calendar</dd></div><div><dt>Autopilot</dt><dd>${countPeople(candidates().length)}</dd></div><div><dt>Live Assist</dt><dd>${countPeople(routed(a).length)}</dd></div><div><dt>Skip call step</dt><dd>${countPeople(exceptions().filter(p=>decision(a,p)==='skip').length)}</dd></div></dl></div>
    <footer class="as-foot">${context.status==='Scheduled'?'':button('edit','Edit call step')}${beforeLaunch()&&context.id?button('campaign','Return to campaign',true):button('schedule','Schedule sample run',true,beforeLaunch()||noWork)}</footer></section>`;
  }
  function resultRows(a) {
    return studio.records.filter(record=>a.resultKeys.includes(record.key));
  }
  function recordList(rows) {
    return `<div class="as-results">${rows.map(record=>{
      const person=recordPerson(record);
      return `<button class="as-result-row" data-as="record" data-key="${h(record.key)}">
        ${person?avatar(person):ic('circle-user-round',24)}<span><strong>${h(person?.name||'Contact')}</strong><small>${SproutsDialerIdentity.company(person?.company)}</small></span>
        ${SproutsCallHistory.outcome(record.outcome)}${ic('chevron-right',16)}
      </button>`;
    }).join('')}</div>`;
  }
  function report(a) {
    const rows=resultRows(a);
    const routedRemaining=due().filter(p=>a.routedIds.includes(p.id));
    const routeCount=a.routedIds.length;
    const skipCount=(a.consumedSkipIds||[]).length;
    const blocked=(a.excludedDncIds||[]).length;
    const totals=[rows.length+' '+(rows.length===1?'call':'calls')+' logged',routeCount?routeCount+' routed to Live Assist':'',
      skipCount?skipCount+' skipped':'',blocked?blocked+' excluded by Do Not Call':''].filter(Boolean);
    return `<section class="sheet as-sheet as-report"><header class="as-head"><span class="as-icon as-success">${ic('check',20)}</span><div><h2>Run finished</h2>
      <p>${h(totals.join(' · '))}</p></div></header>
      <div class="as-body"><div class="as-metrics">${[['Meeting booked','Meetings booked'],['Follow-up requested','Follow-ups requested'],['Call not answered','Unanswered calls']].map(([outcome,label])=>`<div><strong>${rows.filter(r=>r.outcome===outcome).length}</strong><small>${label}</small></div>`).join('')}</div>
      ${rows.length?`<section><h3>Call records</h3>${recordList(rows)}</section>`:'<p class="as-hint">There were no AI calls to log for this audience.</p>'}
      ${routedRemaining.length?`<div class="as-inline"><span class="as-icon">${ic('phone',18)}</span><div><strong>${routedRemaining.length} ${routedRemaining.length===1?'contact is':'contacts are'} ready for a rep</strong><small>${h(routedRemaining.map(person=>person.name).join(', '))}</small></div>${parent.SproutsDialerHome?.role==='manager'?'':button('routed','Open Live Assist '+ic('arrow-right',14))}</div>`:''}</div></section>`;
  }
  function runStatus(a) {
    if(campaignContext().status==='Paused')return `<section class="sheet as-sheet"><header class="as-head"><span class="as-icon">${ic('clock',20)}</span><div><h2>Campaign paused</h2><p>Resume the campaign to continue this call step during its delivery window.</p></div></header><footer class="as-foot">${button('campaign','Return to campaign',true)}</footer></section>`;
    const waiting=a.phase==='scheduled';
    const active=people.find(person=>person.id===a.activeCall?.id);
    const pausing=!!(a.pauseRequested && active);
    const status=waiting?'Waiting for calling hours':a.runIssue?'Needs review':pausing?'Pausing after this call':a.phase==='paused'?'Paused':'Running';
    const logged=resultRows(a);
    const done=new Set(logged.map(record=>record.id));
    const pending=a.runIds.map(id=>people.find(person=>person.id===id)).filter(p=>p && p.id!==active?.id && !done.has(p.id) && p.due && !p.restriction);
    const finished=logged.length,total=a.runIds.length;
    const next=pending[0];
    const control=waiting?button('open-window','Open demo calling window',true):
      a.runIssue?(ctx.requiresReload?'':button('review-run',canCheck(a)?'Review numbers':'Review setup',true)):
      pausing || a.phase==='paused'?button('resume','Resume',true):button('pause','Pause');
    const detail=a.runIssue || (waiting?'Calls start automatically during the campaign’s calling hours. To play the sample now, advance the demo clock.':
      pausing?'This call will finish before Autopilot pauses.':a.phase==='paused'?'Resume to continue with the remaining contacts.':'One call at a time. You can leave the Dialer while it runs.');
    const focus=active||next;
    return `<div class="as-grid as-monitor"><section class="sheet as-sheet as-run">
      <header class="as-head"><span class="as-icon">${ic(waiting?'clock':a.phase==='paused'?'phone':'activity',20)}</span><div>
        <h2 aria-live="polite">${status}</h2><p>${h(campaignContext().windowLabel||'Campaign calling hours')}</p>
      </div></header>
      <div class="as-body">
        ${focus?`<div class="as-current" data-active="${!!active}" data-person="${h(focus.id)}">
          <div class="as-current-avatar">${avatar(focus,true)}</div>
          <div class="as-current-copy"><small>${active?'Call in progress':'Next contact'}</small>
          <strong>${h(focus.name)}</strong><p>${SproutsDialerIdentity.company(focus.company)}${focus.company&&focus.phone?' · ':''}${h(focus.phone||'')}</p></div>
          ${active?'<div class="as-onair" aria-label="Active call"><i></i><i></i><i></i><i></i></div>':''}
        </div>`:''}
        <div class="as-run-progress"><strong>${finished} of ${total} calls logged</strong>${total?`<progress aria-label="Calls logged" value="${finished}" max="${total}"></progress>`:''}</div>
        <p class="as-hint">${h(detail)}</p>
      </div>
      <footer class="as-foot">${waiting?button('edit','Cancel sample run'):''}${control}</footer>
      </section><aside class="sheet as-sheet as-upcoming"><header><h3>Call queue</h3><span class="counter">${pending.length} waiting</span></header>
        ${pending.length?`<ol>${pending.slice(0,4).map(p=>`<li>${avatar(p)}<div><strong>${h(p.name)}</strong><small>${SproutsDialerIdentity.company(p.company)}</small></div></li>`).join('')}</ol>`:'<p class="as-hint">No more contacts are waiting.</p>'}
        ${pending.length>4?`<details><summary>${pending.length-4} more</summary><ol>${pending.slice(4).map(p=>`<li>${avatar(p)}<div><strong>${h(p.name)}</strong><small>${SproutsDialerIdentity.company(p.company)}</small></div></li>`).join('')}</ol></details>`:''}
      </aside>${logged.length?`<section class="sheet as-sheet as-recent"><h3>Recent calls</h3>${recordList(logged.slice(0,3))}</section>`:''}</div>`;
  }
  function restoreRun() {
    if(!ctx || !['running','scheduled','paused'].includes(studio.auto?.phase))return;
    parent.SproutsAutoScheduler?.watch(ctx.id,ctx.step);
  }
  function syncRun(event) {
    if(event.detail.key!==cacheKey)return;
    let updated;try{updated=JSON.parse(localStorage.getItem(cacheKey));}catch{return;}
    if(!updated?.auto)return;
    studio.auto=updated.auto;
    studio.records=updated.records||[];
    refreshCallingEligibility();
    if(studio.tab==='Autopilot' && mounted?.isConnected){
      const prior=document.activeElement;
      const inside=mounted.contains(prior);
      const action=prior?.dataset.as;
      show(mounted);
      if(inside){
        const target=[...mounted.querySelectorAll('[data-as]')].find(el=>el.dataset.as===action) || mounted.querySelector('h2');
        if(target?.tagName==='H2')target.tabIndex=-1;
        target?.focus({preventScroll:true});
      }
    } else if(!studio.session && studio.tab==='Call history' && !recordKey)paint();
  }
  parent.addEventListener('sprouts-autopilot-update',syncRun);
  window.addEventListener('pagehide',()=>parent.removeEventListener('sprouts-autopilot-update',syncRun),{once:true});
  function show(root) {
    mounted=root;stopAudio();const a=state();
    if (a.saved && a.phase==='ready' && (!canCheck(a) || !reviewed(a))) {
      a.saved=false;
      a.routedIds=[];
      a.phase=canCheck(a)?'check':'setup';
      persist();
    }
    const previousCall=root.querySelector('.as-current[data-active=true]')?.dataset.person;
    const phase=a.phase;
    const previousPhase=root.querySelector('.as-root')?.dataset.phase;
    const changedPhase=previousPhase!==phase;
    const views={setup,test,check,ready,scheduled:runStatus,running:runStatus,paused:runStatus,results:report};
    root.innerHTML=`<div class="as-root" data-phase="${phase}"><header class="hero as-page"><div><h1>Autopilot</h1><p>${h(studio.campaign)}</p></div></header><div ${changedPhase?'data-enter':''}>${(views[phase]||setup)(a)}</div><div class="as-hint" data-as-message role="status"></div></div>`;
    if(previousPhase&&changedPhase)window.scrollTo(0,0);
    const current=root.querySelector('.as-current[data-active=true]');
    if(previousCall && current && previousCall!==current.dataset.person)current.setAttribute('data-enter','');
    const panel=root.querySelector('.as-root');
    panel.oninput=event=>{if(event.target.dataset.asInput!=='prompt')return;a.prompt=event.target.value;persist();panel.querySelector('[data-setup-hint]').textContent=setupHint(a);panel.querySelector('[data-as="check"]').disabled=!canCheck(a);panel.querySelector('[data-as="check"]').classList.toggle('primary',canCheck(a));panel.querySelector('[data-as="test"]').disabled=!canTest(a);};
    panel.onchange=event=>{const k=event.target.dataset.asInput;if(k==='voice'||k==='from'){a[k]=event.target.value;persist();show(root);root.querySelector('[data-as-input="'+k+'"]').focus();}};
    panel.onclick=event=>{
      const btn=event.target.closest('[data-as]');if(!btn)return;const id=btn.dataset.as;
      if(id==='listen')return listen(a.voice,btn);
      if(['test','check','save','schedule','open-window','resume','pause'].includes(id)){
        refreshCallingEligibility();
        if(ctx.requiresReload){notify('The workspace changed in another tab. Reload to continue.');return;}
        if((id==='test'&&!canTest(a)) || (['check','save'].includes(id)&&!canCheck(a))){a.saved=false;a.phase='setup';persist();show(root);root.querySelector('[data-as-input="from"]')?.focus();return;}
        if(id==='save' && !reviewed(a)){show(root);notify('Calling eligibility changed. Review the affected contacts.');return;}
      }
      if(id==='campaign'){const context=campaignContext();parent.SproutsCampaigns?.openStudioCampaign(context.id,context.step);return;}
      if(id==='test')a.phase='test';
      else if(id==='calendar')a.calendar=!a.calendar;
      else if(id==='setup'||id==='edit'){a.phase='setup';a.saved=false;a.routedIds=[];}
      else if(id==='check'&&canCheck(a))a.phase='check';
      else if(id==='save'&&reviewed(a)&&canCheck(a)){a.saved=true;a.routedIds=routed(a);a.phase='ready';}
      else if(id==='record'){
        recordKey=btn.dataset.key;studio.tab='Call history';persist();paint();focusStage();return;
      }
      else if(id==='routed'){
        if(parent.SproutsDialerHome?.role==='manager')return;studio.tab='Live Assist';studio.summary=false;const person=due().find(p=>a.routedIds.includes(p.id));if(person)setPerson(person);
        persist();paint();focusStage();return;
      }
      else if(['schedule','open-window','pause','resume','review-run'].includes(id)){
        const command=({'open-window':'window','review-run':'review'})[id]||id;
        Promise.resolve(parent.SproutsAutoScheduler.watch(ctx.id,ctx.step,command)).then(()=>{
          if(id==='schedule'&&studio.auto.phase==='ready'&&panel.isConnected)panel.querySelector('[data-as-message]').textContent='No eligible contacts are due for this call step.';
        });
        return;
      }
      else {
        const match=/^(live|skip|undo)-(.+)$/.exec(id);
        if(!match)return;
        const p=exceptions().find(person=>String(person.id)===match[2]);if(!p)return;
        if(match[1]==='undo')delete a.decisions[p.id];
        else if(match[1]==='skip'||(p.restriction==='region'&&p.phone))a.decisions[p.id]={action:match[1],reason:p.restriction};
      }
      if(!persist())return;
      if(id==='save' && !beforeLaunch() && (ctx.mode==='Autopilot'||a.reviewingRun)){
        parent.SproutsAutoScheduler.watch(ctx.id,ctx.step);
      }
      show(root);
      const row=btn.closest('.as-exception');
      const contactAction=/^(live|skip|undo)-(.+)$/.exec(id);
      const focus=contactAction&&row ? [...root.querySelectorAll('.as-exception [data-as]')].find(el=>el.dataset.as.endsWith('-'+contactAction[2]))
        : Array.from(root.querySelectorAll('[data-as]')).find(el=>el.dataset.as===id);
      if(focus)focus.focus({preventScroll:true});else {const heading=root.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});}
    };
  }
  return {show,stopAudio,restoreRun};
})();
function paintAuto(root){autoStudio.show(root);}
