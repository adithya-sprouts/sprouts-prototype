'use strict';
const api = parent.SproutsCampaigns;
if(parent!==window)parent.openPane?.(false);
const shellWidth=parent.matchMedia('(max-width:760px)');
function syncShellWidth(){document.documentElement.classList.toggle('compact-shell',shellWidth.matches);}
syncShellWidth();shellWidth.addEventListener('change',syncShellWidth);
window.addEventListener('pagehide',()=>shellWidth.removeEventListener('change',syncShellWidth));
const entry = {...parent.callStudioEntry};
const ctx = api?.callingStudio(entry.id, entry.step);
const readOnlyEntry=entry.view?.endsWith('autopilot-history')||!!entry.readOnly||!!entry.record&&parent.SproutsDialerHome?.role==='manager';
if(entry.view?.endsWith('autopilot-history'))parent.SproutsDialerHome?.syncRole(entry.view.startsWith('bdr-')?'bdr':'manager',entry.bdrId||'you');
if(entry.view==='manager-queue'){entry.bdrId=parent.SproutsDialerHome?.viewer||'you';parent.SproutsDialerHome?.syncRole('manager');}
else if(ctx?.mode==='Live Assist'&&!readOnlyEntry)parent.SproutsDialerHome?.syncRole('bdr',entry.bdrId||'you');
const managerEntry=parent.SproutsDialerHome?.role==='manager'&&entry.view!=='manager-queue';
const people = ctx?.people || [];
const cacheKey = 'calling-studio.v1.' + (ctx?.key || 'empty');
let saved = {}, savedSnapshot=null;
try { savedSnapshot=localStorage.getItem(cacheKey); saved=JSON.parse(savedSnapshot)||{}; } catch {}
const studio = Object.assign({tab:'Live Assist',index:0,records:[],auto:{},session:null,batch:null,summary:false,number:'',dispositions:['Qualified opportunity','Existing customer']},saved);
for(const record of ctx?.sampleRecords||[]){
  const index=studio.records.findIndex(r=>r.key===record.key),existing=studio.records[index];
  if(index<0)studio.records.push(record);
  else if(existing.sample&&existing.outcome==='Meeting booked'&&!existing.meeting&&record.meeting)studio.records[index]={...existing,meeting:{...record.meeting,...(existing.nextDate?{startsAt:existing.nextDate}:{})}};
}
const viewKey=cacheKey+'.view';
try {Object.assign(studio,JSON.parse(sessionStorage.getItem(viewKey))||{});} catch {}
const dispositionKey='calling-studio.outcomes.'+(parent.WorkspaceFlow?.active?.()?.id||'default');
try{studio.dispositions=JSON.parse(localStorage.getItem(dispositionKey))||studio.dispositions;}catch{}
function saveWorkspaceDispositions(){localStorage.setItem(dispositionKey,JSON.stringify(studio.dispositions));}
if(entry.mode && !studio.session){
  studio.tab=entry.mode;
  if(entry.mode==='Live Assist')studio.summary=false;
}
if(studio.session&&!managerEntry)studio.tab='Live Assist';
if(entry.view?.endsWith('autopilot-history'))studio.tab='Call history';
studio.campaign = ctx?.name || 'Campaign';
studio.numbers = ctx?.numbers || [];
if (!studio.numbers.includes(studio.number)) studio.number = studio.numbers.includes(ctx?.callerNumber) ? ctx.callerNumber : studio.numbers[0] || '';
const root = document.getElementById('studio');
const returningToCall=entry.restoreOngoing &&
  new URLSearchParams(parent.location.search).get('dialerCampaign')===ctx?.id &&
  sessionStorage.getItem(cacheKey+'.opened')===studio.session?.id;
let resumedHere=!!entry.resume || !!returningToCall;

const initialRecordKey=entry.record;
let mobileContact = false, recordKey = '', noticeTimer;
let selectFirstOnOpen=!!entry.selectFirst&&!studio.session;
let selectPersonOnOpen=entry.personId&&!studio.session?entry.personId:'';
let briefBusy=false,scriptTarget='all';
let view, tabs;
const compact = matchMedia('(max-width: 660px)');
const markerObserver = new ResizeObserver(refreshQueueMarker);
if(initialRecordKey && !studio.session)studio.tab='Call history';
const synced=new Set();
const liveLockKey='sprouts.live-call.'+(parent.WorkspaceFlow?.active?.()?.id||'default');
let releaseLiveLock, acquiringLiveLock=false, liveOwnedElsewhere=false, staleStudio=false;
function sharedState(value){
  const {tab,index,number,summary,campaign,numbers,...shared}=value;
  return JSON.stringify(shared);
}
let sharedSnapshot=sharedState(studio);
function stopStaleStudio(){
  if(staleStudio)return;
  staleStudio=true;
  clearInterval(sessionTick);
  stopLiveSound();
  releaseLiveLock?.();
  queueMicrotask(paint);
}
window.addEventListener('storage',event=>{
  if(event.key===cacheKey && localStorage.getItem(cacheKey)!==savedSnapshot)stopStaleStudio();
});
function syncHostSnapshot(event){
  if(event.detail?.key!==cacheKey)return;
  savedSnapshot=localStorage.getItem(cacheKey);
  if(savedSnapshot)sharedSnapshot=sharedState(JSON.parse(savedSnapshot));
}
parent.addEventListener('sprouts-autopilot-update',syncHostSnapshot);
window.addEventListener('pagehide',()=>parent.removeEventListener('sprouts-autopilot-update',syncHostSnapshot),{once:true});
function withLiveLock(ready){
  if(staleStudio)return;
  if(releaseLiveLock){ready();return;}
  if(acquiringLiveLock)return;
  if(!navigator.locks){liveOwnedElsewhere=true;paint();return;}
  acquiringLiveLock=true;
  navigator.locks.request(liveLockKey,{ifAvailable:true},async lock=>{
    acquiringLiveLock=false;
    if(!lock){liveOwnedElsewhere=true;paint();focusStage();return;}
    if(localStorage.getItem(cacheKey)!==savedSnapshot){stopStaleStudio();return;}
    liveOwnedElsewhere=false;
    let unlock;
    const held=new Promise(resolve=>{unlock=resolve;});
    releaseLiveLock=()=>{releaseLiveLock=null;unlock();};
    try{ready();await held;}finally{releaseLiveLock=null;}
  }).catch(()=>{acquiringLiveLock=false;liveOwnedElsewhere=true;paint();});
}
window.addEventListener('pagehide',()=>{parent.document.body.dataset.dialerCallActive='false';if(!readOnlyEntry&&!managerEntry)suspendLiveSession();releaseRecordAudio();releaseLiveLock?.();});
const h = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const aliases = {'shield-check':'check','square':'panel-top'};
function ic(name,size=16){return '<span aria-hidden="true" class="ic" style="--size:'+Number(size)+'px;--icon:url(icons/'+h(aliases[name]||name)+'.svg)"></span>';}
function persist(){
  if(readOnlyEntry)return true;
  try{
    if(staleStudio)return false;
    if(localStorage.getItem(cacheKey)!==savedSnapshot){stopStaleStudio();return false;}
    const {tab,index,number,summary}=studio;
    sessionStorage.setItem(viewKey,JSON.stringify({tab,index,number,summary}));
    const shared=sharedState(studio);
    if(shared!==sharedSnapshot){
      const serialized=JSON.stringify(studio);
      localStorage.setItem(cacheKey,serialized);
      savedSnapshot=serialized;
      sharedSnapshot=shared;
    }
    const fresh=studio.records.filter(r=>!synced.has(r.key));
    if(fresh.length){api.logStudioCalls(ctx.id,ctx.step,fresh);fresh.forEach(r=>synced.add(r.key));}
    return true;
  }catch{notify('Browser storage is full. This session will last until you close the tab.');return false;}
}
function notify(message){const n=document.getElementById('notice');n.textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.textContent='',3800);}
function avatar(p,big=false){return '<span aria-hidden="true" class="avatar '+(big?'big':'')+'">'+h(p.name.split(' ').slice(0,2).map(n=>n[0]).join(''))+(p.photo?'<img alt="" src="'+h(p.photo)+'" onerror="this.remove()">':'')+'</span>';}
function action(key,label,icon='',primary=false,disabled=false){return '<button type="button" data-act="'+h(key)+'" class="button'+(primary?' primary':'')+'" '+(disabled?'disabled':'')+'>'+(icon?ic(icon,15):'')+h(label)+'</button>';}
function refreshCallingEligibility(){
  const updated = api?.callingStudio(ctx?.id, ctx?.step);
  if(!updated || updated.id!==ctx.id || updated.step!==ctx.step)return;
  ctx.status = updated.status;
  ctx.requiresReload = updated.requiresReload;
  ctx.windowLabel = updated.windowLabel;
  ctx.team=updated.team;ctx.assignmentOnly=updated.assignmentOnly;
  studio.numbers = updated.numbers;
  const current = new Map(updated.people.map(person=>[person.id,person]));
  for(const person of people){
    const fresh=current.get(person.id);
    if(fresh)Object.assign(person,fresh);
    else{person.due=false;person.atStep=false;}
  }
  for(const person of updated.people){
    if(!people.some(existing=>existing.id===person.id))people.push(person);
  }
}
function due(){
  return api.dueLiveContacts(ctx,studio,entry.bdrId||'you');
}
function allowedView(name){
  if(readOnlyEntry)return name==='Call history';
  if(name==='Live Assist'&&managerEntry)return false;
  if(!ctx?.mode||name==='Call history'||name===ctx.mode)return true;
  return name==='Live Assist'&&ctx.mode==='Autopilot'&&ctx.status==='Running'&&!!studio.auto?.saved&&!!studio.auto?.routedIds?.length;
}
function selected(){return people[studio.index];}
function setPerson(p){studio.index=people.indexOf(p);}
function localDate(value,options){return new Intl.DateTimeFormat(undefined,options).format(new Date(value));}
function openSession(person, handoff = ''){
  preparePickupCue();
  withLiveLock(()=>startOwnedCall(person,handoff));
}
let portraitTravel;
function visiblePortrait(...selectors){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
  for(const selector of selectors){
    const bounds=root.querySelector(selector)?.getBoundingClientRect();
    if(bounds?.width && bounds.bottom>0 && bounds.top<innerHeight)return bounds;
  }
  return null;
}
function carryPortrait(from,target){
  if(!from||!target?.animate)return;
  const to=target.getBoundingClientRect();
  if(!to.width||to.top>innerHeight||to.bottom<0)return;
  portraitTravel?.cancel();
  const portrait=target.cloneNode(true);
  portrait.setAttribute('aria-hidden','true');portrait.inert=true;
  Object.assign(portrait.style,{position:'fixed',left:to.x+'px',top:to.y+'px',width:to.width+'px',height:to.height+'px',
    zIndex:'8',visibility:'visible',pointerEvents:'none',transformOrigin:'top left',borderRadius:'50%',overflow:'hidden'});
  document.body.append(portrait);
  target.style.visibility='hidden';
  const travel=portrait.animate([
    {transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px) scale('+from.width/to.width+')'},
    {transform:'translate(0,0) scale(1)'}
  ],{duration:340,easing:getComputedStyle(root).getPropertyValue('--settle').trim()});
  portraitTravel=travel;
  const finish=()=>{
    portrait.remove();target.style.removeProperty('visibility');
    if(portraitTravel===travel)portraitTravel=null;
    window.removeEventListener('scroll',interrupt);
  };
  const interrupt=()=>travel.cancel();
  window.addEventListener('scroll',interrupt,{passive:true});
  travel.onfinish=finish;travel.oncancel=finish;
}
function startOwnedCall(person,handoff){
  if(readOnlyEntry||managerEntry){releaseLiveLock?.();return;}
  refreshCallingEligibility();
  if(ctx.requiresReload){
    releaseLiveLock?.();
    notify('This workspace changed in another tab. Reload the Dialer to continue.');
    return;
  }
  if(!person || !studio.numbers.includes(studio.number) || !due().includes(person)){
    releaseLiveLock?.();
    persist();
    paint();
    notify('This call is no longer available. Check the queue and caller number.');
    return;
  }
  const portrait=handoff?visiblePortrait('.cw-contact>.cs-portrait','.ring-orbit>.cs-portrait'):visiblePortrait('.prep-focus .identity>.avatar');
  setPerson(person);
  studio.tab='Live Assist';
  studio.summary=false;
  studio.batch ||= {id:crypto.randomUUID(),startedAt:Date.now()};
  resumedHere=true;sessionStorage.setItem(cacheKey+'.opened',person.id);
  studio.session={id:person.id,bdrId:entry.bdrId||'you',dialogueVersion:2,phase:'ringing',startedAt:Date.now(),from:studio.number,handoff};
  persist();
  paint();
  focusStage();
  carryPortrait(portrait,view.querySelector(handoff?'.cw-handoff-person .cs-portrait':'.ring-orbit>.cs-portrait'));
}
function completeCall(outcome,notes,nextDate,continueCalling){
  const s=studio.session,p=people.find(p=>p.id===s?.id);if(!p)return;
  const optedOut=outcome===callOptOutOutcome;
  if(optedOut && !api.recordStudioOptOut(ctx.id,ctx.step,p.id)){
    notify('The Do Not Call rule could not be saved. Try again before continuing.');
    return;
  }
  const key=studio.batch.id+'-'+p.id;
  const before=studio.records;
  if(!before.some(r=>r.key===key)){
    const record={key,id:p.id,bdrId:s.bdrId||entry.bdrId||'you',time:new Date().toISOString(),batch:studio.batch.id,mode:'Live Assist',
      outcome,notes,nextDate,nextAction:optedOut?'':s.nextAction||'',transcript:s.transcript||'',
      duration:s.duration||0,from:s.from||studio.number,...liveRecording(p,s)};
    studio.records=[record,...before];
  }
  studio.session=null;
  studio.summary=true;
  if(!persist()){
    studio.records=before;
    studio.session=s;
    studio.summary=false;
    return;
  }
  if(optedOut)refreshCallingEligibility();
  const next=due()[0];if(next)setPerson(next);
  if(continueCalling && next){
    openSession(next,{key,name:p.name,outcome});
    return;
  }
  const portrait=visiblePortrait('.cw-contact>.cs-portrait');
  releaseLiveLock?.();persist();paint();focusStage();
  carryPortrait(portrait,view.querySelector('.cw-saved .avatar'));
}
function cancelCall(){releaseLiveLock?.();studio.session=null;studio.summary=true;persist();paint();focusStage();}
function historyRecords(){const own=parent.SproutsDialerModel.visibleCallRecords(studio.records,{role:parent.SproutsDialerHome?.role||'bdr',viewer:entry.bdrId||'you',assignments:Object.fromEntries(people.map(person=>[person.id,person.assigneeId]))});return ctx.mode==='Autopilot'?studio.records.filter(record=>record.mode==='Autopilot'||record.agentId||own.includes(record)):own;}
function selectedRecord(){return historyRecords().find(r=>r.key===recordKey);}
function hero(title,subtitle,actionHtml=''){
  return '<header class="hero"><div><h1>'+h(title)+'</h1>'+(subtitle?'<p>'+h(subtitle)+'</p>':'')+'</div>'+
    (actionHtml?'<div class="right-actions">'+actionHtml+'</div>':'')+'</header>';
}
const prepTabs=[['script','Call script','square-pen'],['points','Talking points','list'],['objections','Objections & close','handshake']];
function prepBriefBody(person,key){
  if(key==='points'){
    const points=talkingPoints(person);
    return '<ol class="prep-agenda">'+points.map((point,i)=>`<li><span aria-hidden="true">${String(i+1).padStart(2,'0')}</span><p>${h(point)}</p></li>`).join('')+'</ol>';
  }
  if(key==='objections'){
    const responses=person.objections?.length?person.objections.map(o=>['If they mention “'+o.trigger.split(',')[0]+'”',o.answer,'handshake']):[
      ['If they already use a tool','What still takes manual effort with the tool you use today?','plug'],
      ['If now isn’t a good time','When would be a better time for me to call back?','clock']
    ];
    const rows=[...responses,['When there’s interest',person.close||'Agree on one next step and the date you’ll follow up.','flag']];
    return '<ol class="prep-script prep-responses">'+rows.map(([scenario,response,icon])=>`<li><div class="prep-script-stage"><span class="prep-glyph" data-tone="${icon==='flag'||icon==='plug'?'green':'blue'}">${ic(icon,14)}</span><h4>${h(scenario)}</h4></div><p>${h(response)}</p></li>`).join('')+'</ol>';
  }
  const sections=callScriptSections(person.brief);
  if(!sections.length)return `<div class="prep-no-script"><span class="prep-glyph" data-tone="blue">${ic('square-pen',17)}</span><div><h4>No script for this contact yet</h4><p>Generate a script for ${h(person.name.split(/\s+/)[0])} using this campaign’s call step.</p></div>${parent.ProspectMessageLibrary.messageButton(person,0,'data-act="generate"','Generate Script')}</div>`;
  const marks={'Opening':['mic','blue'],'Discovery':['search','green'],'Discovery question':['search','green'],'Next step':['flag','amber'],'Reason for calling':['activity','green'],'Voicemail':['phone','blue']};
  return `<ol class="prep-script" data-single="${sections.length===1}">${sections.map(({title,body},i)=>{
    const named=!/^Section \d+$/.test(title);
    const marker=Object.hasOwn(marks,title)?marks[title]:null;
    const mark=marker?`<span class="prep-glyph" data-tone="${marker[1]}">${ic(marker[0],14)}</span>`:sections.length>1?`<span class="prep-script-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>`:'';
    return `<li><div class="prep-script-stage">${mark}${named?`<h4>${h(title)}</h4>`:''}</div><p>${h(body)}</p></li>`;
  }).join('')}</ol>`;
}
function contactBrief(person,key='script'){
  return `<section class="prep-brief" aria-labelledby="brief-title"><div class="prep-brief-heading"><h3 id="brief-title">Call brief <small>Optional</small></h3>${person.brief?`<button type="button" class="button" data-act="edit-brief">${ic('square-pen',14)}${person.callBrief?.approved?'Edit brief':'Review brief'}</button>`:''}</div>
    <div class="prep-brief-tabs" role="tablist" aria-labelledby="brief-title">${prepTabs.map(([id,label,icon])=>
      `<button type="button" role="tab" aria-label="${label}" id="prep-tab-${id}" aria-controls="prep-panel" aria-selected="${key===id}" tabindex="${key===id?0:-1}" data-prep-tab="${id}">${ic(icon,14)}<span>${id==='objections'?'Objections<span class="prep-tab-extra"> &amp; close</span>':label}</span></button>`).join('')}</div>
    <div id="prep-panel" role="tabpanel" aria-labelledby="prep-tab-${key}" data-prep-view="${key}" tabindex="0">${prepBriefBody(person,key)}</div></section>`;
}
function selectPrepTab(key){
  const tab=view.querySelector('[data-prep-tab="'+key+'"]');
  if(!tab)return;
  for(const button of view.querySelectorAll('[data-prep-tab]')){
    button.setAttribute('aria-selected',String(button===tab));
    button.tabIndex=button===tab?0:-1;
  }
  const panel=view.querySelector('#prep-panel');
  panel.setAttribute('aria-labelledby',tab.id);
  panel.dataset.prepView=key;
  panel.innerHTML=prepBriefBody(selected(),key);
  tab.focus({preventScroll:true});
}

function callerPicker(){
  const hasLines=studio.numbers.length>0;
  const options=studio.numbers.map(number=>`<button type="button" role="option" aria-selected="${number===studio.number}" tabindex="-1" data-caller-line="${h(number)}">${ic('check',14)}<span>${h(number)}</span></button>`).join('');
  return `<div class="prep-caller"><label id="caller-label" for="caller">Call from</label>
    <button type="button" id="caller" class="button prep-line" aria-labelledby="caller-label caller-value" aria-haspopup="listbox" aria-controls="caller-menu" aria-expanded="false" ${hasLines?'':'disabled'}>
      ${ic('phone',14)}<span id="caller-value">${h(studio.number||'No connected number')}</span>${ic('chevron-down',14)}</button>
    <div id="caller-menu" role="listbox" aria-labelledby="caller-label" hidden>${options}</div></div>`;
}
function prepContent(person) {
  const reason=String(person.why||'').trim();
  const specific=reason&&!/^(recent account activity|campaign follow-up)[.!]?$/i.test(reason)&&reason!==ctx.goal;
  const context=[ctx.name,ctx.stepName].filter(Boolean).map(text=>'<span>'+h(text)+'</span>').join(ic('chevron-right',12));
  const fullReason=specific?reason:ctx.goal||'';
  const excerpt=fullReason.length>180?fullReason.slice(0,180).replace(/\s+\S*$/,'').trimEnd()+'…':'';
  return `<div class="prep-focus" data-enter>
      <header class="identity">${avatar(person,true)}<div class="identity-copy">
        <h2 id="prepared-contact" tabindex="-1">${h(person.name)}</h2><p>${SproutsDialerIdentity.roleCompany(person.role,person.company)}</p>
        <span class="numberline">${ic('phone',13)}${h(person.phone)}</span></div>
      </header>
      <section class="signal" aria-labelledby="prep-reason"><span class="prep-glyph" data-tone="blue">${ic(specific?'activity':'megaphone',16)}</span><div>
        <h3 id="prep-reason">${specific?'Reason to call':'Campaign follow-up'}</h3>
        ${excerpt?`<p class="prep-excerpt">${h(excerpt)}</p><details class="prep-more"><summary><span>Read more</span><span>Show less</span>${ic('chevron-down',12)}</summary><p>${h(fullReason)}</p></details>`:fullReason?`<p>${h(fullReason)}</p>`:''}
        <div class="prep-origin">${context}</div></div></section>
    </div>
    <div class="prep-actions" role="group" aria-label="Call controls">${callerPicker()}
      <div class="prep-launch">${action('start',studio.batch?'Resume session':'Start session','phone',true,!studio.number)}</div>
      ${studio.numbers.length?'':'<div class="prep-no-line"><p>Connect a caller number to start this session.</p>'+action('manage-lines','Manage numbers','settings')+'</div>'}
    </div>${contactBrief(person)}`;
}

function queueHours(person){const hours=parent.SproutsDialerModel.workingHours(person,ctx.schedule);return SproutsCallHistory.hours(hours);}
function refreshQueueHours(){
  const queue=root.querySelector('.qrows');if(!queue)return;
  const scroll=queue.scrollTop,focused=document.activeElement,buttons=new Map([...queue.querySelectorAll('[data-person]')].map(button=>[button.dataset.person,button]));
  const ordered=due(),changed=[...buttons.keys()].join('|')!==ordered.map(person=>person.id).join('|');
  for(const person of ordered){const button=buttons.get(person.id);if(!button)continue;const hours=parent.SproutsDialerModel.workingHours(person,ctx.schedule),badge=button.querySelector('.dialer-hours-status');badge.outerHTML=SproutsCallHistory.hours(hours);if(changed)queue.append(button);}
  if(changed&&queue.contains(focused))focused.focus({preventScroll:true});
  queue.scrollTop=scroll;refreshQueueMarker();
}
const hoursTimer=setInterval(refreshQueueHours,60000);
window.addEventListener('pagehide',()=>clearInterval(hoursTimer),{once:true});
function queue(){
  const items=due();
  const assigned=ctx.team?.find(p=>p.id===(entry.bdrId||'you'));
  const heading=hero("Today’s calls",[assigned?.name,localDate(Date.now(),{weekday:'long',month:'long',day:'numeric'})].filter(Boolean).join(' · '),items.length?`<div class="queue-script-actions dialer-script-group"><select data-script-target aria-label="Generate scripts for">${parent.SproutsDialerModel.scriptTargets.map(([value,label])=>`<option value="${value}" ${value===scriptTarget?'selected':''}>${h(label)}</option>`).join('')}</select>${parent.ProspectMessageLibrary.messageButton({name:items.filter(p=>!p.brief&&!p.callBrief&&parent.SproutsDialerModel.matchesScriptTarget(p,scriptTarget)).length+' matching contacts'},0,`data-act="generate-all" ${briefBusy||!items.some(p=>!p.brief&&!p.callBrief&&parent.SproutsDialerModel.matchesScriptTarget(p,scriptTarget))?'disabled':''}`,briefBusy?'Generating…':'Generate Scripts')}</div>`:'');
  if(!items.length){
    return heading+'<section class="sheet empty" data-enter><h2>No calls due</h2><p>Contacts appear here when they reach this campaign’s Call step and are eligible to call.</p>'+action('history','View call history','history')+'</section>';
  }
  if(selectPersonOnOpen){setPerson(items.find(p=>p.id===selectPersonOnOpen)||items[0]);selectPersonOnOpen='';persist();}
  else if(selectFirstOnOpen||!items.includes(selected()))setPerson(items[0]);
  selectFirstOnOpen=false;
  return heading+`<div class="queue-grid ${mobileContact?'show-contact':''}">
    <section class="queue" aria-labelledby="queue-title">
      <div class="cardhead"><h2 id="queue-title">Call queue</h2><span class="counter">${items.length} due</span></div>
      <div class="qrows" tabindex="0" role="region" aria-label="Queued contacts"><i class="queue-marker" aria-hidden="true"></i>
        ${items.map(p=>`<button class="qrow" type="button" aria-pressed="${selected()===p}" data-person="${h(p.id)}">
          ${avatar(p)}<span class="qrow-copy"><span class="qrow-title"><b>${h(p.name)}</b>${queueHours(p)}</span><small>${SproutsDialerIdentity.company(p.company)}</small></span>
          <span class="chev">${ic('chevron-right',14)}</span>
        </button>`).join('')}
      </div>
    </section>
    <article class="contact" aria-labelledby="prepared-contact">
      <button class="button mobileback" data-act="queue">${ic('chevron-left',14)}Queue</button>
      <div data-prep-content>${prepContent(selected())}</div>
    </article>
  </div>`;
}

function positionMarker(parent, target, axis) {
  if(!parent || !target)return;
  parent.style.setProperty('--marker-start', (axis==='x'?target.offsetLeft:target.offsetTop)+'px');
  parent.style.setProperty('--marker-size', axis==='x'?target.offsetWidth:target.offsetHeight);
}

function refreshQueueMarker() {
  const rows=view?.querySelector('.qrows');
  if(rows?.offsetWidth)positionMarker(rows,rows.querySelector('[aria-pressed="true"]'),'y');
}

function focusStage() {
  const heading=view.querySelector('h1');
  if(!heading)return;
  heading.tabIndex=-1;
  window.scrollTo({top:0,behavior:'instant'});
  heading.focus({preventScroll:true});
}

function chooseContact(button, person) {
  setPerson(person);
  mobileContact=true;
  persist();
  const grid=view.querySelector('.queue-grid');
  grid.querySelector('.qrow[aria-pressed=true]')?.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');
  refreshQueueMarker();
  grid.classList.add('show-contact');
  grid.querySelector('[data-prep-content]').innerHTML=prepContent(person);
  grid.querySelector('.contact').scrollTop=0;
  if(compact.matches)grid.querySelector('#prepared-contact').focus({preventScroll:true});
}
function summary(){
  const rows=studio.records.filter(r=>r.batch===studio.batch?.id);
  const remaining=due(),next=remaining.includes(selected())?selected():remaining[0],last=rows[0];
  const person=last && recordPerson(last);
  const stats=[['Calls logged',rows.length],['Connected',rows.filter(r=>r.outcome!=='Call not answered').length],['Dated next steps',rows.filter(r=>r.nextDate||r.meeting?.startsAt).length]];
  const when=last?.meeting?.startsAt||last?.nextDate;
  const nextStep=[last?.nextAction,when&&Number.isFinite(+new Date(when))?localDate(when,{dateStyle:'medium',timeStyle:'short'}):''].filter(Boolean).join(' · ');
  return hero('Session summary',studio.campaign)+`<section class="sheet summary cw-summary">
    <header class="cw-session-head"><span class="cw-session-mark" data-state="${next?'paused':'complete'}">${ic(next?'clock':'check',17)}</span>
      <div><h2>${next?'Session paused':'Queue complete'}</h2></div>
      ${next?`<span class="cw-remaining">${remaining.length} ${remaining.length===1?'contact':'contacts'} left</span>`:''}</header>
    ${next?`<section class="cw-next-person"><h3 class="cw-summary-label">Next in queue</h3>
      <div class="cw-next-identity">${avatar(next,true)}<div><strong>${h(next.name)}</strong><small>${SproutsDialerIdentity.roleCompany(next.role,next.company)}</small></div>
      ${action('backqueue','Return to queue','arrow-right',true)}</div></section>`:''}
    ${last?`<section class="cw-saved"><h3 class="cw-summary-label">Last saved call</h3>
      <button type="button" class="cw-saved-link" data-record="${h(last.key)}" aria-label="${h('View call record for '+(person?.name||'contact')+', '+last.outcome)}">
        ${person?avatar(person):''}<span class="cw-saved-person"><strong>${h(person?.name||'Contact')}</strong><small>${SproutsDialerIdentity.company(person?.company)}</small></span>
        ${SproutsCallHistory.outcome(last.outcome)}${ic('chevron-right',15)}</button>
      ${nextStep?`<p class="cw-saved-step">${ic('calendar-days',14)}${h(nextStep)}</p>`:''}</section>`:''}
    <dl class="cw-session-metrics">${stats.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <footer>${next?'':action('backqueue','Back to Live Assist','chevron-left')}${action('history','View call history','history',!next)}</footer>
  </section>`;
}
function recordTime(r){
  return localDate(r.time,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
}
function callDuration(seconds){
  const total=Math.max(0,Math.round(Number(seconds)||0));
  return Math.floor(total/60)+':'+String(total%60).padStart(2,'0');
}
function transcriptRows(r){
  const model=parent.SproutsDialerModel,account=parent.document.querySelector('.nv-user'),photo=account?.querySelector('.nv-avatar img');
  const member=model?.team.find(person=>person.id===(r.bdrId||'you'));
  const caller={...member,name:member?.fullName||r.bdrName||'Caller',displayName:!r.bdrId||r.bdrId==='you'?'You':member?.name||r.bdrName||'Caller',photo:!r.bdrId||r.bdrId==='you'?photo?.currentSrc||photo?.src||'../assets/avatars/arun-nair.png':member?.photo};
  const agentRecord={id:r.agentId||ctx.voiceAgent?.id,name:r.agentName||ctx.voiceAgent?.name||'Voice agent'};
  const agent=model?.agentIdentity(agentRecord)||agentRecord;
  return SproutsCallHistory.transcriptRows(r,{agent,caller,contact:recordPerson(r)||{}});
}
function recordPerson(record){
  return ctx.recordContacts?.[record.key]||people.find(person=>String(person.id)===String(record.id))||record.contact;
}
function recordDetail(r){
  const p=recordPerson(r);
  const identity=p?avatar(p,true):ic('circle-user-round',30);
  const meeting=r.meeting;
  const nextLabel=meeting?.title||r.nextAction||({'Meeting booked':'Meeting booked','Callback later':'Call back','Follow-up requested':'Follow up'})[r.outcome];
  const date=meeting?.startsAt||r.nextDate;
  const hasConversation=!!r.transcript;
  const meetingFacts=SproutsCallHistory.meetingFacts(r);
  const followup=nextLabel||date?`<section class="call-followup"><h3>${ic('calendar-days',17)}Next step</h3><strong>${h(nextLabel||'Follow up')}</strong>
    ${meetingFacts.length?`<dl class="call-meeting-facts">${meetingFacts.map(fact=>`<div><dt>${h(fact.label)}</dt><dd>${h(fact.value)}</dd></div>`).join('')}</dl>`:date?`<p>${h(localDate(date,{dateStyle:'medium',timeStyle:'short'}))}</p>`:''}</section>`:'';
  const recording=r.recording||parent.SproutsAutopilot?.recording(r);
  const player=recording||r.recordingPlan?.length?`<section class="call-audio"><header><h3>${ic('mic',16)}Demo call recording</h3><span class="play-meter" aria-hidden="true"><i></i><i></i><i></i><i></i></span></header><audio aria-label="Demo call recording" controls preload="metadata" ${r.recordingPlan?.length?'data-live-capture':'src="'+h(recording)+'"'}></audio></section>`:'';
  return hero('Call record',studio.campaign,action('history','All calls','chevron-left'))+`<article class="call-detail sheet">
    <header class="call-person">${identity}<div><small>${h(r.mode)} · ${h(recordTime(r))}</small><h2>${h(p?.name||'Contact')}</h2><p>${SproutsDialerIdentity.roleCompany(p?.role,p?.company)}</p></div></header>
    <div class="call-facts">${SproutsCallHistory.outcome(r.outcome)}${r.from?'<span>'+ic('phone',13)+'From '+h(r.from)+'</span>':''}${hasConversation?'<span>'+ic('clock',13)+'Connected for '+callDuration(r.duration)+'</span>':''}</div>
    <div class="call-evidence"><section class="call-dialogue">${player}<h3>Transcript</h3>${hasConversation?'<ol class="call-turns">'+transcriptRows(r)+'</ol>':'<p class="call-quiet">'+(r.outcome==='Call not answered'?'The contact didn’t answer. There’s no conversation to replay.':'No conversation recorded.')+'</p>'}</section>
    <aside>${followup}<section class="call-note"><h3>${ic('square-pen',16)}Call notes</h3><p>${h(r.notes||'No notes saved.')}</p></section></aside></div></article>`;
}
function historyView(){
  const r=selectedRecord();
  if(r)return recordDetail(r);
  const rows=historyRecords().sort((a,b)=>b.time.localeCompare(a.time));
  const showCaller=parent.SproutsDialerHome?.role==='manager';
  const empty=readOnlyEntry?action('dialer-home','Back to Dialer','arrow-left'):ctx.mode==='Autopilot'?action('openauto','Open Autopilot','bot'):action('backqueue','Open call queue','list');
  const entries=rows.map(record=>{
    const person=recordPerson(record);
    return {...record,name:person?.name||'Contact',company:person?.company,photo:person?.photo};
  });
  return hero('Call history',studio.campaign+(showCaller&&ctx.mode!=='Autopilot'?' · All BDRs':''),ctx.mode==='Autopilot'?action('autopilot-workspace','Back to campaign','arrow-left'):'')+(entries.length?SproutsCallHistory.list(entries,false,record=>'data-record="'+h(record.key)+'"',{showCaller}):
    '<section class="sheet history"><h2>No calls logged yet</h2><p>Completed calls will appear here with their outcome and conversation.</p>'+empty+'</section>');
}
function applyTheme(){document.documentElement.dataset.theme=parent.document.documentElement.dataset.theme||parent.effTheme?.()||'light';}
function updateDialerBreadcrumbs(){
  const nav=root.querySelector('[data-dialer-breadcrumbs]');if(!nav)return;
  const separator=()=>`<span class="dialer-crumb-chevron" aria-hidden="true">${ic('chevron-right',12)}</span>`;
  const link=(label,act)=>`<button type="button" class="dialer-crumb dialer-context-crumb" data-act="${act}" title="${h(label)}">${h(label)}</button>`;
  const current=label=>`<span class="dialer-crumb-current" aria-current="page" title="${h(label)}">${h(label)}</span>`;
  const record=recordKey&&selectedRecord();
  const autopilotPath=ctx.mode==='Autopilot'&&(studio.tab==='Autopilot'||managerEntry||entry.view?.endsWith('autopilot-history'));
  let trail='';
  if(autopilotPath){
    trail=separator()+link('Autopilot','autopilot-home')+separator();
    trail+=studio.tab==='Call history'?link(studio.campaign,'autopilot-workspace')+separator():current(studio.campaign);
  }else trail=separator()+link('Live Assist','live-assist-home')+separator()+link(studio.campaign,'contacts')+separator();
  if(studio.tab==='Call history'){
    trail+=record?link('Call history','history')+separator()+current(recordPerson(record)?.name||record.name||'Call record'):current('Call history');
  }else if(!autopilotPath){
    trail+=current(studio.session?(studio.session.phase==='wrap'?'Call outcome':'Live call'):studio.summary?'Session summary':'Call queue');
  }
  nav.innerHTML=`<button type="button" class="dialer-crumb" data-act="dialer-home">${ic('phone',13)}Dialer</button><span class="crumb-context">${trail}</span>`;
}
function mountChrome(){
  root.innerHTML=`<div class="workspace">
    <header class="toolbar">
      <div class="page-mark"><button data-act="shellnav" aria-label="Toggle Sprouts navigation" class="shellmenu">${ic('list',16)}</button><nav class="dialer-breadcrumbs" data-dialer-breadcrumbs aria-label="Breadcrumb"></nav></div>
      <div class="tools"><span class="call-position" hidden></span><button class="chipbutton" data-act="campaign" ${ctx.mode==='Autopilot'&&parent.SproutsDialerHome?.role==='bdr'?'hidden':''}>${ic('megaphone',14)}Open campaign ${ic('arrow-right',13)}</button></div>
    </header>
    <div class="view-nav"><nav class="tabs" aria-label="Dialer views">
      ${['Live Assist','Autopilot','Call history'].map((name,index)=>`<button data-tab="${name}">${ic(['mic','bot','history'][index],15)}${name}</button>`).join('')}
    </nav></div>
    <div id="view"></div>
  </div>`;
  view=root.querySelector('#view');
  tabs=root.querySelector('.tabs');

}

function savedCall(person,session,blocked=false){
  const wrap=session.phase==='wrap';
  const facts=[
    ['Campaign',studio.campaign],
    wrap?['Call outcome',session.outcome||'Pending']:[session.phase==='ringing'?'Call status':'Connected for',session.phase==='ringing'?'Waiting for pickup':callDuration(session.duration)],
    ['Calling from',session.from]
  ].filter(([,value])=>value);
  return `<article class="saved-call sheet"><header><span class="saved-call-state">${ic(wrap?'square-pen':'phone',14)}${wrap?'Wrap-up draft':'Call in progress'}</span>
    <div class="saved-call-person">${person?avatar(person,true):''}<div><h1>${h(person?.name||'Saved call')}</h1><p>${window.SproutsDialerIdentity?.roleCompany(person?.role,person?.company)??[person?.role,person?.company].filter(Boolean).map(h).join(' · ')}</p></div></div></header>
    <dl>${facts.map(([label,value])=>`<div><dt>${h(label)}</dt><dd>${label==='Call outcome'?SproutsCallHistory.outcome(value):h(value)}</dd></div>`).join('')}</dl>
    ${session.notes?`<section class="saved-call-notes"><h2>Your notes</h2><p>${h(session.notes)}</p></section>`:''}
    ${blocked?'<section class="saved-call-notes"><h2>A call is open in another tab</h2><p>Close the other calling workspace to continue here.</p></section>':''}
    <footer>${blocked?action('refresh-studio','Check availability','refresh-cw',true):action('resume-saved','Resume call','phone',true)}${action('dialer-home','Back to Dialer')}</footer></article>`;
}
function syncRecordRoute(){
  if(ctx.id&&new URLSearchParams(parent.location.search).get('dialerCampaign')===ctx.id){
    const url=new URL(parent.location.href);
    const routedRecord=studio.tab==='Call history'?recordKey:'';
    parent.callStudioEntry={id:ctx.id,step:ctx.step,view:entry.view,record:routedRecord,mode:studio.tab,readOnly:readOnlyEntry,bdrId:entry.bdrId||studio.session?.bdrId||'you'};
    if(routedRecord)url.searchParams.set('callRecord',routedRecord);
    else url.searchParams.delete('callRecord');
    if(url.href!==parent.location.href||parent.history.state?.callingEntry?.record!==routedRecord)parent.history.replaceState({...parent.history.state,callingEntry:{...parent.callStudioEntry}},'',url.href);
  }
}
function paint(){
  const oldRows=view?.querySelector('.qrows'),oldContact=view?.querySelector('.contact');
  const queueScroll=oldRows?{left:oldRows.scrollTop,right:oldContact?.scrollTop||0,person:oldRows.querySelector('[aria-pressed=true]')?.dataset.person}:null;
  parent.document.body.dataset.dialerCallActive=String(!readOnlyEntry&&!managerEntry&&!!studio.session&&studio.session.phase!=='wrap');
  releaseRecordAudio();
  applyTheme();
  if(api && typeof api.dueLiveContacts!=='function'){
    root.innerHTML='<section class="sheet empty"><h1>Dialer updated</h1><p>Reload this workspace to open the current queue.</p>'+action('refresh-studio','Reload workspace','refresh-cw',true)+'</section>';return;
  }
  if(!ctx){
    root.innerHTML='<section class="empty"><h1>Call step unavailable</h1><p>Open a campaign to choose a current Call step.</p><button class="button" data-act="campaigns">Open Campaigns</button></section>';
    return;
  }
  if(!view){mountChrome();parent.SproutsDialerHome?.renderRoleSwitch();}
  if(readOnlyEntry)studio.tab='Call history';
  else if(managerEntry&&ctx.mode==='Autopilot'&&studio.tab!=='Call history')studio.tab='Autopilot';
  else if(!studio.session&&!allowedView(studio.tab))studio.tab=ctx.mode;
  updateDialerBreadcrumbs();
  if(readOnlyEntry){
    root.querySelector('.cs-livebar')?.remove();root.querySelector('.workspace').classList.remove('engaged');root.querySelector('.call-position').hidden=true;studio.tab='Call history';
    tabs.parentElement.hidden=true;syncRecordRoute();
    const record=recordKey&&selectedRecord();view.innerHTML=record?recordDetail(record):historyView();if(record)attachRecordAudio(view,record);else attachRecordAudio(view);return;
  }
  if(ctx.assignmentOnly&&studio.session&&(studio.session.bdrId||'you')!==(entry.bdrId||'you')){
    root.querySelector('.cs-livebar')?.remove();tabs.parentElement.hidden=true;
    view.innerHTML=hero('A team member has an active call',studio.campaign)+'<section class="sheet empty"><p>Your queue will be available when their call is complete.</p>'+action('contacts','Back to contacts','arrow-left')+'</section>';return;
  }
  if(managerEntry&&ctx.mode==='Autopilot'){
    root.querySelector('.cs-livebar')?.remove();root.querySelector('.workspace').classList.remove('engaged');root.querySelector('.call-position').hidden=true;tabs.parentElement.hidden=false;
    if(studio.tab!=='Call history')studio.tab='Autopilot';
    for(const button of tabs.querySelectorAll('button')){button.hidden=!allowedView(button.dataset.tab);button.disabled=false;if(button.dataset.tab===studio.tab)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');}
    if(studio.tab==='Call history'){view.innerHTML=historyView();attachRecordAudio(view,selectedRecord());}else paintAuto(view);
    return;
  }
  tabs.parentElement.hidden=!!studio.session || staleStudio || liveOwnedElsewhere;
  const position=root.querySelector('.call-position');
  position.hidden=true;
  root.querySelector('[data-act="campaign"]').hidden=!!studio.session||ctx.mode==='Autopilot'&&parent.SproutsDialerHome?.role==='bdr';

  if(studio.session && recordKey && selectedRecord()){
    root.querySelector('.cs-livebar')?.remove();
    root.querySelector('.workspace').classList.remove('engaged');
    view.innerHTML=recordDetail(selectedRecord());
    attachRecordAudio(view,selectedRecord());
    return;
  }
  if(studio.session?.phase==='wrap')resumedHere=true;
  if(studio.session && !resumedHere && !staleStudio && !liveOwnedElsewhere){
    root.querySelector('.cs-livebar')?.remove();
    root.querySelector('.workspace').classList.remove('engaged');
    const person=people.find(p=>p.id===studio.session.id);
    view.innerHTML=savedCall(person,studio.session);
    return;
  }
  if(staleStudio || liveOwnedElsewhere || (studio.session && !releaseLiveLock)){
    root.querySelector('.cs-livebar')?.remove();
    root.querySelector('.workspace').classList.remove('engaged');
    if(!staleStudio && liveOwnedElsewhere && navigator.locks && studio.session){
      view.innerHTML=savedCall(people.find(p=>p.id===studio.session.id),studio.session,true);
      return;
    }
    const recovering=!staleStudio && !liveOwnedElsewhere;
    const title=staleStudio?'This queue has changed':recovering?'Restoring your call':navigator.locks?'A call is open in another tab':'Calling is unavailable in this browser';
    const message=staleStudio?'Reload to see the latest call and queue progress.':recovering?'Reconnecting to your saved session…':navigator.locks?'Return to the tab with the active session. Closing that tab lets you resume the saved call here.':'Open this local preview in a current browser that supports Web Locks to start a session.';
    view.innerHTML=hero(title,studio.campaign)+'<section class="sheet empty"><p>'+message+'</p>'+(recovering?'':action('refresh-studio','Reload calling workspace','refresh-cw',true))+'</section>';
    if(recovering)withLiveLock(()=>{paint();focusStage();});
    return;
  }
  if(!studio.session&&!allowedView(studio.tab))studio.tab=ctx.mode;
  syncRecordRoute();
  markerObserver.disconnect();
  const active=!!studio.session;
  if(!active || studio.session.phase==='wrap')root.querySelector('.cs-livebar')?.remove();
  if(studio.tab!=='Autopilot'){
    autoStudio.stopAudio();
    autoStudio.restoreRun();
  }
  root.querySelector('.workspace').classList.toggle('engaged',active);
  if(active){
    position.hidden=false;
    const current=1+studio.records.filter(record=>record.batch===studio.batch?.id).length;
    const left=due().filter(person=>person.id!==studio.session.id).length;
    position.textContent='Call '+current+' of '+(current+left);
  }
  for(const button of tabs.querySelectorAll('button')){
    button.hidden=!allowedView(button.dataset.tab);
    const selected=studio.tab===button.dataset.tab;
    button.disabled=active && !selected;
    if(selected)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  }

  if(active){
    const person=people.find(p=>p.id===studio.session.id);
    if(!person){cancelCall();return;}
    view.innerHTML='<div id="active-call"></div>';
    paintSession(view.lastElementChild,person);
  }else if(studio.tab==='Autopilot'){
    paintAuto(view);
  }else{
    view.innerHTML=studio.tab==='Call history'?historyView():studio.summary?summary():queue();
    if(studio.tab==='Call history')attachRecordAudio(view,selectedRecord());
    const rows=view.querySelector('.qrows');
    if(rows){
      rows.scrollTop=queueScroll?.left||0;
      const contact=view.querySelector('.contact');if(contact&&queueScroll?.person===String(selected()?.id))contact.scrollTop=queueScroll.right;
      if(!queueScroll){const selectedRow=rows.querySelector('[aria-pressed=true]');if(selectedRow&&selectedRow.offsetTop+selectedRow.offsetHeight>rows.clientHeight)rows.scrollTop=selectedRow.offsetTop;}
      refreshQueueMarker();
      markerObserver.observe(rows);
    }else view.lastElementChild?.setAttribute('data-enter','');
  }
}
function showCallerMenu(open,restoreFocus=false){
  const trigger=view?.querySelector('#caller'),menu=view?.querySelector('#caller-menu');
  if(!trigger||!menu||trigger.disabled)return;
  trigger.setAttribute('aria-expanded',String(open));
  menu.hidden=!open;
  if(open)menu.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
  else if(restoreFocus)trigger.focus({preventScroll:true});
}
document.addEventListener('pointerdown',event=>{
  if(!event.target.closest('.prep-caller')&&view?.querySelector('#caller[aria-expanded=true]'))showCallerMenu(false);
});
root.addEventListener('focusout',event=>{
  if(event.target.closest('.prep-caller')&&!event.relatedTarget?.closest('.prep-caller'))showCallerMenu(false);
});
root.addEventListener('keydown',event=>{
  const tab=event.target.closest('[data-prep-tab]');
  if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
    event.preventDefault();
    const index=prepTabs.findIndex(([id])=>id===tab.dataset.prepTab),length=prepTabs.length;
    const next=event.key==='Home'?0:event.key==='End'?length-1:(index+(event.key==='ArrowRight'?1:-1)+length)%length;
    selectPrepTab(prepTabs[next][0]);return;
  }
  const picker=event.target.closest('.prep-caller');
  if(!picker)return;
  const menu=picker.querySelector('[role=listbox]');
  if(menu.hidden){
    if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();showCallerMenu(true);}
    return;
  }
  if(event.key==='Escape'){event.preventDefault();showCallerMenu(false,true);return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  event.preventDefault();
  const options=[...menu.querySelectorAll('[role=option]')],i=options.indexOf(document.activeElement);
  const next=event.key==='Home'?0:event.key==='End'?options.length-1:(i+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;
  options[next]?.focus({preventScroll:true});
});
root.addEventListener('change',event=>{if(!event.target.matches('[data-script-target]'))return;scriptTarget=event.target.value;paint();view.querySelector('[data-script-target]')?.focus();});
root.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el||el.disabled)return;
  if(el.dataset.prepTab){selectPrepTab(el.dataset.prepTab);return;}
  if(el.id==='caller'){showCallerMenu(el.getAttribute('aria-expanded')!=='true');return;}
  if(el.hasAttribute('data-caller-line')){
    if(!studio.numbers.includes(el.dataset.callerLine))return;
    studio.number=el.dataset.callerLine;
    persist();
    view.querySelector('#caller-value').textContent=studio.number;
    for(const option of view.querySelectorAll('[data-caller-line]'))option.setAttribute('aria-selected',String(option===el));
    showCallerMenu(false,true);return;
  }
  if(el.dataset.tab){
    if(studio.session&&!managerEntry || !allowedView(el.dataset.tab) || studio.tab===el.dataset.tab && !recordKey)return;
    studio.tab=el.dataset.tab;recordKey='';
  }
  else if(el.dataset.person){
    const person = due().find(p=>p.id===el.dataset.person);
    if(person)chooseContact(el,person);
    return;
  }
  else if(el.dataset.record){parent.SproutsCallRecordDrawer.open({id:ctx.id,step:ctx.step,record:el.dataset.record},el);return;}
  else switch(el.dataset.act){
    case 'resume-saved':
      if(managerEntry||readOnlyEntry)return;
      preparePickupCue();
      resumedHere=true;sessionStorage.setItem(cacheKey+'.opened',studio.session.id);
      withLiveLock(()=>{paint();focusStage();});return;
    case 'refresh-studio':parent.location.reload();return;
    case 'shellnav':parent.document.getElementById('app').classList.toggle('dialer-nav-open');return;
    case 'dialer-home':parent.SproutsDialerHome.showHome();return;
    case 'autopilot-home':parent.SproutsDialerHome.restoreTab('Autopilot');parent.SproutsDialerHome.showHome();return;
    case 'live-assist-home':parent.SproutsDialerHome.showHome('Call queues');return;
    case 'autopilot-workspace':parent.SproutsDialerManager.open({id:ctx.id,step:ctx.step,bdrId:entry.bdrId,view:parent.SproutsDialerHome?.role==='bdr'?'bdr-autopilot':'autopilot'});return;
    case 'contacts':parent.SproutsDialerHome.open({id:ctx.id,step:ctx.step,view:parent.SproutsDialerHome.role==='manager'?'manager':'bdr',bdrId:entry.bdrId||'you'});return;
    case 'campaigns':api.openWorkspace('campaigns');return;
    case 'campaign':if(ctx.mode!=='Autopilot'||parent.SproutsDialerHome?.role!=='bdr')api.openStudioCampaign(ctx.id,ctx.step);return;
    case 'manage-lines':parent.SproutsDialerSettings.open('phone');return;
    case 'start':openSession(selected());return;
    case 'backqueue':studio.tab='Live Assist';studio.summary=false;mobileContact=false;if(!due().length)studio.batch=null;break;
    case 'queue':mobileContact=false;break;
    case 'history':
      if(studio.session && (recordKey||!resumedHere)){
        parent.SproutsDialerHome.open({id:ctx.id,step:ctx.step,bdrId:entry.bdrId||'you',view:ctx.mode==='Autopilot'?(parent.SproutsDialerHome?.role==='bdr'?'bdr-autopilot-history':'autopilot-history'):undefined,mode:'Call history',readOnly:true});return;
      }
      recordKey='';studio.tab='Call history';break;
    case 'openauto':studio.tab='Autopilot';break;
    case 'generate':case 'edit-brief':SproutsCallScript.open({person:selected(),ctx,api,parse:callScriptSections,onSaved(){refreshCallingEligibility();paint();notify('Call brief is ready.');},onClosed(){view?.querySelector('[data-act="edit-brief"],[data-act="generate"]')?.focus({preventScroll:true});}});return;
    case 'generate-all':{
      if(briefBusy||studio.session)return;briefBusy=true;const targetView=view,ids=due().filter(p=>!p.brief&&!p.callBrief&&parent.SproutsDialerModel.matchesScriptTarget(p,scriptTarget)).map(p=>p.id);paint();
      setTimeout(()=>{if(!root.isConnected||view!==targetView||studio.session){briefBusy=false;return;}refreshCallingEligibility();const permitted=new Set(due().filter(p=>!p.brief&&!p.callBrief).map(p=>p.id));let count=0;for(const id of ids)if(permitted.has(id)&&api.generateCallBrief(ctx.id,ctx.step,id))count++;briefBusy=false;refreshCallingEligibility();paint();notify(count+' call scripts generated. Review a contact’s brief before calling.');},450);return;
    }
    default:return;
  }
  persist();paint();
  if(el.dataset.act==='queue')view.querySelector('.qrow[aria-pressed=true]')?.focus({preventScroll:true});
  else if(!el.dataset.tab)focusStage();
});
root.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-act=shellnav]'))parent.document.getElementById('app')?.classList.remove('dialer-nav-open');});
for(const type of ['playing','pause','ended','waiting']){
  root.addEventListener(type,e=>e.target.closest('.call-audio')?.classList.toggle('playing',type==='playing'),true);
}
window.addEventListener('pagehide',()=>parent.document.getElementById('app')?.classList.remove('dialer-nav-open'));
new MutationObserver(applyTheme).observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-theme']});
parent.SproutsDialerSelect?.observe(document);
paint();
if(initialRecordKey)parent.SproutsCallRecordDrawer.open({...entry,record:initialRecordKey});
