/* Get Started owns setup navigation; destination modules own each task. */
window.SproutsGetStarted=(()=>{
  'use strict';
  const M=SproutsGetStartedModel,E=esc,I=ic;
  const sessions=new Map();let storageError=false,previewScenario='actual',previewState=null;
  const workspace=()=>window.WorkspaceFlow?.active()?.id||'sprouts';
  const key=()=>`sprouts-get-started-v2:${workspace()}`;
  const legacyKey=()=>`sprouts-get-started-v1:${workspace()}`;
  function state(){
    if(!sessions.has(workspace())){
      let saved;try{saved=JSON.parse(localStorage.getItem(key())||localStorage.getItem(legacyKey())||'null');}catch{}
      const normalized=M.normalize(saved||{});
      if(window.SproutsSettings?.isAdmin?.())normalized.firstAdminVisitAt ||= Date.now();
      sessions.set(workspace(),normalized);
      try{localStorage.setItem(key(),JSON.stringify(normalized));}catch{storageError=true;}
    }
    if(window.SproutsSettings?.isAdmin?.()&&!sessions.get(workspace()).firstAdminVisitAt){
      sessions.set(workspace(),M.visitAdmin(sessions.get(workspace())));
      try{localStorage.setItem(key(),JSON.stringify(sessions.get(workspace())));}catch{storageError=true;}
    }
    return sessions.get(workspace());
  }
  function save(next,updateNav=true){sessions.set(workspace(),next);try{localStorage.setItem(key(),JSON.stringify(next));storageError=false;}catch{storageError=true;}if(updateNav)renderNav();}
  const coins=()=>'<svg class="ic sm" data-central-source="assets/central-icons/filters/coins.svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 16C5.68629 16 3 13.3137 3 10C3 6.68629 5.68629 4 9 4C11.4597 4 13.5737 5.48012 14.5 7.59829M21 14C21 17.3137 18.3137 20 15 20C12.3841 20 10.1591 18.3259 9.33811 15.9906C9.11911 15.3677 9 14.6978 9 14C9 10.7998 11.5055 8.1847 14.6619 8.00937C14.7738 8.00315 14.8865 8 15 8C18.3137 8 21 10.6863 21 14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const taskIcon=(source,cls='')=>`<svg class="ic lucide ${cls}" data-icon-library="lucide" data-icon-source="lucide-react@1.41.0/${source}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SproutsGetStartedIcons[source]||''}</svg>`;
  const glyph=(name,tone)=>`<span class="ag-colored-glyph" data-tone="${tone}">${I(name,'ic')}</span>`;
  const suggestions=['Find companies using Salesforce','Build a segment from my ICP','Pick the signals to track on my accounts'];
  const shortcuts=[
    ['search','Find accounts','Search accounts in plain language.','search','cyan'],
    ['folder','Build a segment','Keep a list of accounts that fit.','segment','green'],
    ['sparkle','Research a company','Open a company brief.','research','amber'],
    ['robot','Create an agent','Run a play when a signal appears.','agent','violet']
  ];
  const shortcutArt=(route,icon,tone)=>{
    if(route==='search')return `<span class="gs4-demo-window"><span class="gs4-demo-search">${I('search','ic sm')}Companies using Salesforce</span><span class="gs4-demo-account"><i>N</i><span><b>Northstar Health</b><small>Healthcare · Texas</small></span><em>Match</em></span><span class="gs4-demo-account"><i>A</i><span><b>Arcadia</b><small>Technology · California</small></span><em>Match</em></span></span>`;
    if(route==='segment')return `<span class="gs4-segment-back"></span><span class="gs4-demo-window gs4-segment-front"><span class="gs4-demo-label">${I('folder','ic sm')}My target accounts</span><span class="gs4-demo-number">24 <small>accounts, one place</small></span><span class="gs4-demo-faces"><i>N</i><i>A</i><i>W</i><small>+21</small></span></span>`;
    if(route==='research')return `<span class="gs4-demo-window gs4-research"><span class="gs4-demo-label">${I('sparkle','ic sm')}Company brief</span><span class="gs4-signal"><i></i>Hiring in finance <small>New</small></span><span class="gs4-signal"><i></i>Expanding to Texas <small>Signal</small></span><span class="gs4-demo-foot">Context for your next conversation</span></span>`;
    return `<span class="gs4-flow"><span>${I('globe','ic sm')}Website visit</span><i></i><span>${I('sparkle','ic sm')}Research account</span><i></i><span>${I('mail','ic sm')}Draft outreach <small>Review</small></span></span>`;
  };
  const optionalTasks=new Set(['visitor-reveal','voice','team','crm']);
  const previewOptions=[['actual','Actual'],['empty','0 of 7'],['early','2 of 7'],['advanced','5 of 7'],['multiple','Multiple ICPs & sites'],['complete','7 of 7'],['attention','Needs attention'],['not-using','Not using'],['dismissed','Dismissed']];
  const previewDetails={channels:'Gmail + Slack',notifications:'Email + in-app alerts','visitor-reveal':'example.com',icp:'Healthcare CFOs · active account ICP',voice:'Clear and direct · default style',team:'2 invites sent · acceptance pending',crm:'HubSpot · 1,284 imported'};
  function previewPreset(id){
    const sets={empty:[],early:['visitor-reveal','icp'],advanced:['channels','notifications','visitor-reveal','icp','voice'],complete:M.tasks.map(task=>task.id),attention:['notifications','visitor-reveal','icp'], 'not-using':['channels','icp'],dismissed:['visitor-reveal','icp']};
    const completed=id==='multiple'?['visitor-reveal','icp']:sets[id]||[],rewarded=id==='attention'?['channels',...completed]:completed;
    return M.normalize({version:3,completed,rewarded,attention:id==='attention'?['channels']:[],notUsing:id==='not-using'?['voice','crm']:[],selected:id==='attention'?'channels':id==='not-using'?'voice':id==='complete'?'crm':id==='early'||id==='dismissed'?'visitor-reveal':'channels',balance:48818+rewarded.length*25,items:id==='multiple'?{icp:['Healthcare CFOs','Enterprise SaaS','Financial services','Mid-market operations'].map((name,i)=>({id:`icp-${i}`,name})),'visitor-reveal':['sprouts.ai','app.sprouts.ai','get.sprouts.ai'].map((name,i)=>({id:`domain-${i}`,name}))}:{},details:Object.fromEntries(completed.map(task=>[task,previewDetails[task]])),firstAdminVisitAt:Date.now(),navDismissedAt:id==='dismissed'?Date.now():null});
  }
  const viewState=()=>previewState||state();
  function previewMarkup(){return `<section class="gs-preview" aria-label="Setup state preview"><div class="gs-preview-copy"><strong>Preview progress</strong><small>${previewScenario==='custom'?'Custom view · saved setup unchanged':previewState?'Saved setup unchanged':'Your saved setup'}</small></div><div class="gs-preview-choices seg" role="group" aria-label="Preview setup state">${previewOptions.map(([id,label])=>`<button type="button" class="${previewScenario===id?'on':''}" aria-pressed="${previewScenario===id}" onclick="SproutsGetStarted.preview('${id}')">${E(label)}</button>`).join('')}</div></section>`;}
  function refreshPreviewBar(){const host=document.getElementById('gs-preview-host');if(host)host.innerHTML=previewMarkup();}
  function preview(id){if(!previewOptions.some(([key])=>key===id))return;previewScenario=id;previewState=id==='actual'?null:previewPreset(id);refresh();renderNav();document.querySelector(`.gs-preview-choices button[aria-pressed="true"]`)?.focus({preventScroll:true});}
  function editPreview(next){previewState=next;previewScenario='custom';refresh();renderNav();}
  function setupSnapshot(){const s=viewState(),p=M.progress(s);return {state:s,progress:p,attention:s.attention.filter(id=>!s.notUsing.includes(id)),showNavItem:M.showNavItem(s)};}
  function ring(p){
    const circumference=2*Math.PI*16,ratio=p.total?p.done/p.total:1;
    return `<svg class="gs-nav-ring" viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle class="gs-nav-ring-track" cx="20" cy="20" r="16"/><circle class="gs-nav-ring-value" cx="20" cy="20" r="16" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${(circumference*(1-ratio)).toFixed(2)}"/></svg>`;
  }
  function renderBanner(){
    const host=document.getElementById('gsNavBanner');if(!host)return;
    host.hidden=!M.showSetupBanner(viewState(),S.module);if(host.hidden){host.innerHTML='';return;}
    const focused=host.contains(document.activeElement),{progress:p,attention}=setupSnapshot();
    const full=p.done===p.total,issue=attention.length>0;
    const title='Workspace setup';
    const note=issue?`${attention.length} step${attention.length===1?' needs':'s need'} attention`:p.done?'Keep building your workspace':'Make this workspace yours';
    const percent=Math.round(p.done/p.total*100);
    const count=`${p.done} of ${p.total} set up`;
    const action=issue?'Review setup':full?'View setup':'Complete setup';
    host.innerHTML=`<div class="gs-nav-banner-expanded"><div class="gs-nav-banner-body"><div class="gs-nav-banner-top"><span class="gs-nav-progress" role="progressbar" aria-label="Workspace setup" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}" aria-valuetext="${count}">${ring(p)}<b class="gs-nav-percent" aria-hidden="true">${percent}<small>%</small></b></span><span class="gs-nav-banner-copy"><strong>${E(title)}</strong><small>${E(count)}</small></span></div><div class="gs-nav-banner-note"><i aria-hidden="true"></i><span>${E(note)}</span></div></div><button class="gs-nav-banner-action" type="button" onclick="goModule('get-started')">${E(action)}${I('arrowR','ic xs')}</button></div><button class="gs-nav-banner-compact" type="button" onclick="goModule('get-started')" aria-label="Workspace setup, ${E(count)}. ${E(note)}. ${E(action)}" title="Workspace setup · ${E(count)}">${ring(p)}</button>`;
    host.classList.toggle('needs-attention',issue);
    if(focused)host.querySelector(document.getElementById('nav')?.classList.contains('collapsed')?'.gs-nav-banner-compact':'.gs-nav-banner-action')?.focus({preventScroll:true});
  }
  function completionDetail(task,s){
    if(s.details[task.id])return s.details[task.id];
    return task.panelDone;
  }
  function completionEvidence(task,s){
    const items=s.items?.[task.id]||[];
    if(items.length>1){
      const site=task.id==='visitor-reveal',noun=site?'sites configured':'active account ICPs';
      const row=item=>`<li>${taskIcon(site?'Globe2':'Target','gs-collection-icon')}<span>${E(item.name)}</span></li>`;
      return `<div class="gs4-evidence gs-collection"><strong class="gs4-evidence-value">${items.length} ${noun}</strong><ul class="gs-collection-list">${items.slice(0,2).map(row).join('')}</ul>${items.length>2?`<details class="gs-collection-more"><summary><span class="gs-more-closed">+${items.length-2} more</span><span class="gs-more-open">Show less</span>${I('chevD','ic xs')}</summary><ul class="gs-collection-list">${items.slice(2).map(row).join('')}</ul></details>`:''}${site?'':'<p>Used to match accounts to your target customers.</p>'}</div>`;
    }
    const [saved,...notes]=completionDetail(task,s).split(/\s·\s/);
    const clean=text=>text.replace(/\s*\(preview\)/gi,'').replace(/ in this preview\.?/gi,'').trim();
    const value=items[0]?.name||clean(saved.replace(/^Account ICP active: (.*)\.$/,'$1'));
    const note=task.id==='visitor-reveal'?'':notes.filter(note=>!['active account icp','default style'].includes(note.toLowerCase())&&!/demo configured|no live visit|sample tracking/i.test(note)).map(clean).join(' · ');
    return `<div class="gs4-evidence"><strong class="gs4-evidence-value">${E(value)}</strong>${task.id==='visitor-reveal'?'':`<p>${E(activeValue[task.id])}</p>`}${note&&task.id!=='visitor-reveal'?`<small class="gs4-evidence-note">${E(note)}</small>`:''}</div>`;
  }
  function taskPresentation(task,s=viewState()){
    const done=s.completed.includes(task.id),deferred=s.deferred.includes(task.id),notUsing=s.notUsing.includes(task.id),attention=s.attention.includes(task.id);
    const status=done&&task.id==='visitor-reveal'?'Configured':done?'Set up':attention?'Needs attention':notUsing?'Not using':deferred?'For later':'';
    return {done,deferred,notUsing,attention,status,
      title:task.navLabel||task.title,
      pitch:done?completionDetail(task,s):notUsing?'Removed from your setup':({channels:'Get alerts and approvals',notifications:'Choose the alerts you see','visitor-reveal':'See which companies visit',icp:'Tell Sprouts what fits',voice:'Make drafts sound like you',team:'Share work and approvals',crm:'Bring in accounts and contacts'})[task.id],
      action:notUsing?'Add to setup':done?(s.items?.[task.id]?.length>1?task.id==='icp'?'Review ICPs':'Manage sites':task.manageAction||'Manage'):attention?'Review':task.action};
  }
  const taskValue={channels:'Get alerts and approvals where you work.',notifications:'Choose which signals reach you.','visitor-reveal':'See which companies visit your site.',icp:'Find accounts that fit your ideal customer.',voice:'Make outbound drafts sound like your team.',team:'Share accounts, work and approvals.',crm:'Bring your accounts and contacts into Sprouts.'};
  const activeValue={channels:'Alerts and approvals can reach your channels.',notifications:'Your saved preferences control notifications.','visitor-reveal':'Your domain is configured for visitor reveal.',icp:'Account matching can use your saved ICP.',voice:'Drafts can use your saved writing style.',team:'Invited teammates can join your shared work.',crm:'Imported accounts and contacts are available.'};
  function crmChoices(){
    return `<div class="gs-crm-choices" role="group" aria-label="Connect your CRM">${[['salesforce','Salesforce'],['dynamics','Microsoft Dynamics 365']].map(([id,name])=>`<button type="button" id="gs-crm-${id}" class="btn ghost sm gs-crm-connect" onclick="SproutsGetStarted.openCrm('${id}')"><img src="${E(window.SproutsConnectors?.logoFor?.(id)||'assets/connectors/'+id+'.svg')}" alt="" width="24" height="24"><span>Connect ${E(name)}</span>${I('arrowR','ic xs')}</button>`).join('')}<button type="button" class="btn ghost sm gs-crm-more" onclick="SproutsGetStarted.openTask('crm')">View more${I('arrowR','ic xs')}</button></div>`;
  }
  function taskRow(task,s){
    const v=taskPresentation(task,s),options=!v.done&&!v.notUsing;
    const symbol=`<span class="gs-row-symbol" aria-hidden="true">${taskIcon(task.icon,'gs-row-glyph')}</span>`;
    const heading=`<div class="gs-row-top"><h3 id="gs-row-title-${task.id}">${E(v.title)}</h3>${v.status?`<span class="gs-row-status" ${v.done&&task.id!=='visitor-reveal'?'aria-label="Set up"':''}>${v.done&&task.id!=='visitor-reveal'?`${taskIcon('Check','gs-row-status-icon')}<span>Done</span>`:E(v.status)}</span>`:''}</div>`;
    const action=`<button type="button" class="btn ghost sm gs-row-primary" onclick="SproutsGetStarted.openTask('${task.id}')">${E(v.action)}${I('arrowR','ic xs')}</button>`;
    const menu=options?`<details class="gs-row-options"><summary aria-label="More options for ${E(task.title)}" title="More options">${I('more','ic sm')}</summary><div class="gs-row-menu"><button type="button" onclick="SproutsGetStarted.later('${task.id}')">Later</button>${optionalTasks.has(task.id)?`<button type="button" onclick="SproutsGetStarted.toggleNotUsing('${task.id}')">Not using</button>`:''}</div></details>`:'';
    const inlineCrm=task.id==='crm'&&!v.done&&!v.notUsing;
    const content=v.done?`<header class="gs-completed-head">${symbol}${heading}</header><div class="gs-completed-body">${completionEvidence(task,s)}</div><footer class="gs-row-actions gs-completed-foot">${action}</footer>`:inlineCrm?`${symbol}<div class="gs-row-main">${heading}<p>${E(taskValue[task.id])}</p>${crmChoices()}</div><div class="gs-row-actions">${menu}</div>`:`${symbol}<div class="gs-row-main">${heading}<p>${E(v.notUsing?'Removed from your setup':taskValue[task.id])}</p></div><div class="gs-row-actions">${menu}${action}</div>`;
    return `<article class="gs-row ${inlineCrm?'gs-crm-row':''} ${v.done?'is-done':''} ${v.attention?'needs-attention':''} ${v.notUsing?'not-using':''} ${v.done&&task.id==='visitor-reveal'?'is-configured':''}" data-task="${task.id}" id="gs-row-${task.id}" aria-labelledby="gs-row-title-${task.id}">${content}</article>`;
  }
  function setupMarkup(){
    const s=viewState(),p=M.progress(s),name=window.SproutsProfile?.get?.()?.firstName||'there';
    const pending=M.tasks.filter(task=>!s.completed.includes(task.id)&&!s.notUsing.includes(task.id));
    const ready=M.tasks.filter(task=>s.completed.includes(task.id));
    const excluded=M.tasks.filter(task=>s.notUsing.includes(task.id));
    const attention=pending.filter(task=>s.attention.includes(task.id));
    const fresh=p.done===0&&!attention.length;
    const title=attention.length?'Let’s get you connected again.':!pending.length?'Your workspace is ready.':fresh?'The right accounts. A better first conversation.':`Keep building your workspace, ${name}.`;
    const copy=attention.length?'Review the steps that need attention to restore your setup.':!pending.length?'Your setup is in place. Find accounts, explore signals and start your next conversation.':'Connect your tools and tell Sprouts who you sell to. Every step makes this workspace more useful.';
    const suggested=attention[0]||pending.find(t=>t.id==='icp')||pending[0];
    const group=(label,tasks,kind)=>tasks.length?`<section class="gs3-group gs3-${kind}"><div class="gs3-group-head"><span>${kind==='ready'?taskIcon('Check'):''}${label} <small>${tasks.length}</small></span><span>${kind==='pending'?'Any order. At your pace.':kind==='ready'?'Ready to review and manage':''}</span></div><div class="gs3-rows">${tasks.map(task=>taskRow(task,s)).join('')}</div></section>`:'';
    return `<section class="gs-setup" aria-labelledby="gs-setup-title"><header class="gs3-hero"><div class="gs3-hero-copy"><span class="gs3-eyebrow">GET STARTED WITH SPROUTS</span><h1 id="gs-setup-title" tabindex="-1">${E(title)}</h1><p>${E(copy)}</p><div class="gs4-hero-actions"><button class="btn primary" type="button" onclick="${suggested?`SproutsGetStarted.openTask('${suggested.id}')`:"SproutsGetStarted.shortcut('search')"}">${suggested?E(attention.length?'Review setup':suggested.action):'Find accounts'}${I('arrowR','ic sm')}</button><a class="gs4-explore-link" href="#gs-explore-title">Explore Sprouts ${I('arrowR','ic sm')}</a></div></div><div class="gs4-readiness"><div class="gs4-readiness-top"><span class="gs4-ring" role="progressbar" aria-label="Workspace setup" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}" aria-valuetext="${p.done} of ${p.total} set up">${ring(p)}<b>${Math.round(p.done/p.total*100)}<small>%</small></b></span><div><strong>${p.done===p.total?'You’re all set':`${p.done} of ${p.total} set up`}</strong><p>${attention.length?`${attention.length} need attention`:p.done===0?'Make this workspace yours':p.done===p.total?'Your setup stays editable':'Each step adds more context'}</p></div></div><div class="gs4-progress-segments" aria-hidden="true">${M.tasks.filter(t=>!s.notUsing.includes(t.id)).map(t=>`<i class="${s.completed.includes(t.id)?'done':s.attention.includes(t.id)?'attention':''}"></i>`).join('')}</div></div></header><section class="gs3-work" aria-labelledby="gs3-work-title"><div class="gs3-section-head"><h2 id="gs3-work-title">${pending.length?'Make Sprouts work for you':'Your connected workspace'}</h2>${M.showNavItem(s)?`<button class="gs-done-now" type="button" onclick="goModule('home')" title="Return to Daily Brief">Done for now</button>`:''}</div><div class="gs3-list">${group('Choose what to set up',pending,'pending')}${group('Already set up',ready,'ready')}${group('Not using',excluded,'excluded')}</div></section></section>`;
  }

  function destinationEvidence(id){
    if(id==='icp'){
      if(typeof PZ2==='undefined'||typeof PZ_ICP_DATA==='undefined')return null;
      const current=state();
      const items=M.activeAccountIcps({customs:PZ2.icpCustoms?.account,catalogue:PZ_ICP_DATA.account.custom,statuses:PZ2.icpStatuses,recommended:{name:PZ_ICP_DATA.account.name,active:PZ2.icpActive},source:current.sources.icp,previousItems:current.items.icp});
      return items.length?{detail:items[0].name,source:items[0].id,items}:null;
    }
    if(id==='channels'){
      const channels=M.connectedChannels(window.SproutsConnectors?.get?.()||[]);
      return channels?{detail:`${channels.mail.name} and Slack connected.`}:null;
    }
    try{
      if(id==='notifications'){
        const prefs=JSON.parse(localStorage.getItem('sprouts-settings-notifications-v1')||'null');
        if(!prefs)return null;
        const channels=!prefs.enabled?'delivery off':['email','app'].filter(name=>prefs.channels?.[name]).map(name=>name==='app'?'in-app':name).join(' and ')||'delivery off';
        return {detail:`Preferences saved · ${channels}.`};
      }
      if(id==='visitor-reveal'){
        const visitorState=JSON.parse(localStorage.getItem('sprouts:unified:visitors:v1')||'null');
        const domains=M.verifiedVisitorDomains(visitorState?.domains||[]),domain=domains[0];
        return domain?{detail:`${domain.name}`,source:domain.id,items:domains.map(({id,name})=>({id,name}))}:null;
      }
    }catch{}
    return null;
  }
  function reconcileDestinations(){
    let next=state(),changed=false;
    for(const id of ['channels','notifications','visitor-reveal','icp']){
      const evidence=destinationEvidence(id);
      if(!next.completed.includes(id)&&evidence){next=M.complete(next,id,evidence);changed=true;}
      else if(next.completed.includes(id)&&!evidence){next=M.invalidate(next,id);changed=true;}
      else if(next.completed.includes(id)&&evidence&&(next.details[id]!==evidence.detail||evidence.items&&JSON.stringify(next.items[id])!==JSON.stringify(evidence.items))){next=M.complete(next,id,evidence);changed=true;}
    }
    const crmSource=next.sources.crm;
    if(crmSource&&next.completed.includes('crm')){
      const connector=(window.SproutsConnectors?.get?.()||[]).find(item=>item.id===crmSource);
      if(!connector?.connected||connector.status!=='healthy'){next=M.invalidate(next,'crm');changed=true;}
    }
    if(changed)save(next,false);
  }
  function render(){
    reconcileDestinations();
    const p=M.progress(viewState()),name=window.SproutsProfile?.get()?.firstName||'Dharam';
    landingPromptStreamCleanup();openPane(false);setCtx('Get started');
    document.getElementById('content').innerHTML=`<div class="gs-page"><div class="gs-scroll"><div class="gs-wrap"><div id="gs-setup-host">${setupMarkup()}</div>${storageError?'<p class="gs-storage-error" role="alert">Your progress is kept in this tab. Browser storage is unavailable.</p>':''}<section class="gs-explore gs3-explore" aria-labelledby="gs-explore-title"><header class="gs-explore-head"><div><span class="gs3-eyebrow">A FEW PLACES TO START</span><h2 id="gs-explore-title">Try Sprouts</h2><p>See what you can do, even while you’re setting up.</p></div></header><div class="gs-explore-body"><div class="gs-shortcuts-grid">${shortcuts.map(([icon,title,copy,route,tone])=>`<button class="gs-shortcut" data-route="${route}" onclick="SproutsGetStarted.shortcut('${route}')"><span class="gs-shortcut-art" aria-hidden="true">${shortcutArt(route,icon,tone)}</span><span class="gs-shortcut-text"><strong>${I(icon,'ic gs-shortcut-title-icon')}<span>${E(title)}</span></strong><small>${E(copy)}</small></span>${I('arrowR','ic sm')}</button>`).join('')}</div></div></section><div id="gs-preview-host">${previewMarkup()}</div></div></div></div>`;
  }
  function refresh(){
    if(S.module!=='get-started'||!document.querySelector('.gs-setup'))return;
    const focusId=document.activeElement?.id;
    document.getElementById('gs-setup-host').innerHTML=setupMarkup();
    const balance=document.getElementById('gs-balance');if(balance)balance.textContent=M.progress(viewState()).credits.toLocaleString();
    refreshPreviewBar();
    if(focusId?.startsWith('gs-row-'))document.getElementById(focusId)?.focus({preventScroll:true});
  }
  function later(id=viewState().selected){
    if(previewState)editPreview(M.defer(previewState,id));else{save(M.defer(state(),id));refresh();}
    document.querySelector(`#gs-row-${id} .gs-row-primary`)?.focus({preventScroll:true});
  }
  function complete(id,evidence){save(M.complete(state(),id,evidence));refresh();}
  function invalidate(id,source){if(source&&state().sources[id]!==source)return;save(M.invalidate(state(),id));refresh();}
  function toggleNotUsing(id){if(previewState)editPreview(M.setNotUsing(previewState,id,!previewState.notUsing.includes(id)));else{save(M.setNotUsing(state(),id,!state().notUsing.includes(id)));refresh();}document.querySelector(`#gs-row-${id} .gs-row-primary`)?.focus({preventScroll:true});}
  function dismissNav(){if(previewState)editPreview(M.dismiss(previewState));else{save(M.dismiss(state()));refresh();}document.querySelector('#gs-setup-title')?.focus({preventScroll:true});}
  function manage(id){openTask(id);}
  function openVisitorSetup(manage=false){
    goModule('visitors');
    let frames=0;
    const reveal=()=>{
      const button=[...document.querySelectorAll('.wv-app button')].find(node=>node.textContent.trim()==='Setup');
      if(button){
        button.click();
        if(manage)return;
        let detailFrames=0;
        const openTag=()=>{
          const add=[...document.querySelectorAll('.wv-app button')].find(node=>node.textContent.trim()==='Add domain');
          const snippet=[...document.querySelectorAll('.wv-app button')].find(node=>node.textContent.trim()==='Snippet');
          if(add||snippet){(add||snippet).click();return;}
          if(detailFrames++<30&&S.module==='visitors')requestAnimationFrame(openTag);
        };
        requestAnimationFrame(openTag);
        return;
      }
      if(frames++<30&&S.module==='visitors')requestAnimationFrame(reveal);
    };
    requestAnimationFrame(reveal);
  }
  function signals(){
    goModuleHome('discover');
    S.view='results';S.entity='accounts';goModule('discover');
    const trigger=document.querySelector('.add-column-trigger');
    window.SavantSignals?.start({module:'discover',entity:'accounts'},trigger);
  }
  function openCrm(id){
    if(!['salesforce','dynamics'].includes(id))return;
    if(!previewState)save(M.begin(state(),'crm'));
    window.SproutsConnectors.connectInline(id,{label:'Get Started',onConnected:()=>refresh()});
  }
  function openTask(id=viewState().selected){
    if(!M.tasks.some(task=>task.id===id))return;
    if(viewState().notUsing.includes(id)){toggleNotUsing(id);return;}
    if(!previewState)save(M.begin(state(),id));
    if(id==='channels'){goModule('sources');SproutsConnectors.view('sources');}
    else if(id==='notifications'){goModule('settings');SproutsSettings.openSection('notifications');}
    else if(id==='visitor-reveal')openVisitorSetup(viewState().completed.includes(id));
    else if(id==='icp'||id==='voice'){if(id==='icp'){PZ2.icpKind='account';PZ2.icpView='overview';}PZ2.section=id==='icp'?'fit':'voice';PZ2.area=pzeAreaForSection(PZ2.section);goModule('personalization');}
    else if(id==='team'){goModule('settings');SproutsSettings.openSection('members',true);}
    else if(id==='crm'){goModule('sources');SproutsConnectors.crm();}
    requestAnimationFrame(()=>{if(document.querySelector('[role=dialog],dialog[open]'))return;const heading=document.querySelector('#content h1,#content h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}});
  }
  function shortcut(route){
    if(route==='search')goModuleHome('discover');
    else if(route==='segment'){S.pView='segments';S.pSegmentActive=null;goModule('prospects');}
    else if(route==='research')goModuleHome('intelligence');
    else if(route==='agent')goModuleHome('agents');
  }
  function ask(value){const prompt=(value||document.getElementById('gs-prompt')?.value||'').trim();if(!prompt){document.getElementById('gs-prompt')?.focus();return;}if(/\bsegment\b/i.test(prompt)){shortcut('segment');openPane(true);routeSavant(prompt);}else{goModuleHome('discover');runQuery(prompt);}}
  function suggest(index){index===2?signals():ask(suggestions[index]);}
  document.addEventListener('click',event=>{if(S.module!=='get-started')return;document.querySelectorAll('.gs-row-options[open]').forEach(menu=>{if(!menu.contains(event.target))menu.open=false;});});
  document.addEventListener('keydown',event=>{if(event.key!=='Escape'||S.module!=='get-started')return;const menu=document.querySelector('.gs-row-options[open]');if(menu){menu.open=false;menu.querySelector('summary')?.focus({preventScroll:true});}});
  const api={refreshProfile(){if(S.module==='get-started')render();},render,renderBanner,reconcile:reconcileDestinations,showNavItem:()=>true,preview,later,complete,invalidate,toggleNotUsing,dismissNav,manage,openTask,openCrm,shortcut,ask,suggest,getState:()=>M.normalize(state()),getSnapshot:setupSnapshot};
  const initialize=()=>requestAnimationFrame(()=>{if(S.module==='get-started'||new URLSearchParams(location.search).get('start')==='1')goModule('get-started');else renderNav();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
  return api;
})();
