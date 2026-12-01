/* The sidebar lands at workspace scope. A campaign or saved record is an explicit destination. */
window.SproutsDialerHome = (() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, letter => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[letter]));
  const tabs = ['Call queues','Autopilot'];
  let selected = tabs[0];
  let pendingTab;
  const queueSort={manager:{key:'',dir:null},bdr:{key:'',dir:null},autopilot:{key:'',dir:null}};
  let rows = [];
  let host;
  let viewer='you';
  let viewRole='manager';try{viewRole=sessionStorage.getItem('sprouts-dialer-role')||'manager';viewer=sessionStorage.getItem('sprouts-dialer-bdr')||'you';}catch{}
  function syncRole(role,bdrId=''){
    viewRole=role==='bdr'?'bdr':'manager';if(bdrId)viewer=bdrId;
    try{sessionStorage.setItem('sprouts-dialer-role',viewRole);sessionStorage.setItem('sprouts-dialer-bdr',viewer);}catch{}
    renderRoleSwitch();
  }
  function showHome(tab){
    pendingTab=tabs.includes(tab)?tab:pendingTab||selected;
    window.callStudioEntry=null;const url=new URL(location.href);['dialerCampaign','dialerStep','dialerBdr','dialerView','callRecord'].forEach(k=>url.searchParams.delete(k));const state={...history.state};delete state.callingEntry;history.replaceState(state,'',url);goModule('dialer');
  }
  function renderRoleSwitch(){
    const visible=!!document.querySelector('#dialer-home,#dialer-manager,#dialer-settings,iframe[title="Calling workspace"]');
    let control=document.getElementById('dialerRoleSwitch');if(!visible){control?.remove();return;}
    if(!control){control=document.createElement('div');control.id='dialerRoleSwitch';control.className='dialer-role-switch';control.setAttribute('role','group');control.setAttribute('aria-label','Dialer preview controls');document.body.append(control);control.onclick=e=>{if(e.target.closest('[data-dialer-reset]')){confirmReset();return;}const role=e.target.closest('[data-dialer-role]')?.dataset.dialerRole;if(!role||role===viewRole)return;syncRole(role);selected='Call queues';showHome();};}
    control.innerHTML=`<button type="button" data-dialer-reset title="Restore completed contacts to their queues">${ic('refresh','ic sm')}Reset calls</button><span class="dh-control-divider" aria-hidden="true"></span>`+['bdr','manager'].map(role=>`<button type="button" data-dialer-role="${role}" aria-pressed="${viewRole===role}">${role==='bdr'?'BDR view':'Manager view'}</button>`).join('');
  }

  function open(entry) {
    if(entry.record){window.SproutsCallRecordDrawer.open(entry);return;}
    if(entry.view?.includes('autopilot')){selected='Autopilot';syncRole(entry.view.startsWith('bdr-')?'bdr':'manager',entry.bdrId||viewer);}
    if(entry.view==='manager'||entry.view==='manager-queue'){syncRole('manager');if(entry.view==='manager-queue')entry={...entry,bdrId:viewer};}else if(entry.view==='bdr'||entry.view==='bdr-queue'||entry.mode==='Live Assist')syncRole('bdr',entry.bdrId||viewer);
    window.callStudioEntry = {...entry};
    goModule('dialer');
    const url=new URL(location.href);['campaigns','campaignId','campaignTab','campaignStep','campaignHome','campaignSettings','callRecord','dialerView','dialerBdr'].forEach(k=>url.searchParams.delete(k));
    url.searchParams.set('outreach','dialer');url.searchParams.set('dialerCampaign',entry.id);url.searchParams.set('dialerStep',entry.step);
    if(entry.view)url.searchParams.set('dialerView',entry.view);if(entry.bdrId)url.searchParams.set('dialerBdr',entry.bdrId);if(entry.record)url.searchParams.set('callRecord',entry.record);
    const state={...history.state,sproutsCampaignModule:'dialer',callingEntry:{...entry}};delete state.sproutsCampaignView;history.pushState(state,'',url);
  }
  function button(action, label, primary=false) {
    return '<button type="button" class="btn sm '+(primary?'primary':'ghost')+'" data-dh="'+action+'">'+escape(label)+'</button>';
  }
  function portrait(person){
    const initials=(person?.name||'').trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('');
    return `<span class="dh-portrait" aria-hidden="true">${escape(initials)}${person?.photo?`<img alt="" src="${escape(person.photo)}" onerror="this.remove()">`:''}</span>`;
  }
  function sessionRow(item){
    const wrap=item.session==='wrap';
    const index=rows.push({kind:wrap?'finish':'resume',item})-1;
    const draft=item.draft;
    const person=draft.contact;
    const name=person?.name||'Saved contact';
    const identity=window.SproutsDialerIdentity?.company(person?.company)??escape(person?.company);
    const date=new Date(draft.nextDate);
    const nextDate=draft.nextDate&&Number.isFinite(+date)?new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(date):'';
    const detail=wrap?[draft.nextAction,nextDate].filter(Boolean).join(' · ')||(draft.hasNotes?'Call notes saved':''):
      item.session==='ringing'?'Waiting for pickup':draft.duration>0?'Connected for '+Math.floor(draft.duration/60)+':'+String(Math.floor(draft.duration)%60).padStart(2,'0'):'Connected';
    const state=wrap?draft.outcome||'Outcome pending':'Call in progress';
    const label=wrap?'Finish wrap-up':'Resume call';
    return `<li class="dh-session"><div class="dh-person">${portrait(person)}<div><strong>${escape(name)}</strong>${identity?`<small>${identity}</small>`:''}</div></div>
      <div class="dh-session-campaign"><small>Campaign</small><span>${escape(item.campaign)}</span></div>
      <div class="dh-session-state">${SproutsCallHistory.outcome(state)}${detail?`<small>${escape(detail)}</small>`:''}</div>
      <button type="button" class="btn sm ghost dh-session-action" data-dh-row="${index}" aria-label="${escape([label,name,person?.company,item.campaign].filter(Boolean).join(' · '))}">${label} ${ic('arrowR','ic sm')}</button></li>`;
  }
  function row(kind, item, detail, label, status) {
    const index=rows.push({kind,item})-1;
    const title=kind==='record'?item.name:item.campaign;
    const glyph=kind==='record'?'history':kind==='auto'?'bot':'phone';
    return `<li><div class="dh-row"><span class="dh-row-icon" aria-hidden="true" data-glyph="${glyph}"></span><div class="dh-row-copy"><strong>${escape(title)}</strong><small>${escape(detail)}</small></div><span class="dh-value">${escape(status)}</span>
      <button type="button" class="btn ghost sm dh-row-action" data-dh-row="${index}" aria-label="${escape(label+' · '+title)}">${escape(label)} ${ic('arrowR','ic sm')}</button></div></li>`;
  }
  function section(title,items) {
    return items.length ? `<section class="dh-section"><h2>${title}</h2><ul>${items.join('')}</ul></section>` : '';
  }
  function empty(title,description,actions,image='assets/segment-empty-states/campaign-v1.png') {
    return `<section class="dh-empty"><img alt="" width="128" height="94" src="${image}"><h2>${escape(title)}</h2><p>${escape(description)}</p><div class="dh-actions">${actions}</div></section>`;
  }
  function campaignStatus(status){
    const label=status||'Draft',running=label==='Running';
    return `<span class="dh-campaign-status${running?' is-running':''}">${running?'<span class="dh-running-dot" aria-hidden="true"></span>':''}${escape(label)}</span>`;
  }
  function sortedQueues(steps){const sort=queueSort[viewRole];if(!sort.key||!sort.dir)return steps;const value=item=>({campaign:item.campaign,status:item.status,members:item.members?.map(p=>p.name).join(', ')||'Unassigned',next:item.first?.name||'',due:item.due,progress:item.assigned?item.called/item.assigned:0})[sort.key];return [...steps].sort((a,b)=>{const left=value(a),right=value(b);return (typeof left==='number'?left-right:String(left).localeCompare(String(right),undefined,{numeric:true,sensitivity:'base'}))*(sort.dir==='asc'?1:-1);});}
  function queueTable(steps){
    if(!steps.length)return '';
    const manager=viewRole==='manager';
    const head=(label,icon,classes='')=>`<th scope="col" class="${classes}"><span class="hwrap">${ic(icon,'ic sm')}<span>${label.toUpperCase()}</span></span></th>`;
    const body=sortedQueues(steps).map(item=>{
      const index=rows.push({kind:'queue',item})-1,contact=item.first,manage=manager&&!item.bdrId;
      return `<tr><td class="col-company"><div class="co-cell"><div><button type="button" class="co-nm dh-campaign-link" data-dh-row="${index}" aria-label="${manage?'Manage':'View'} ${escape(item.campaign)} contacts">${escape(item.campaign)}</button><small class="co-dm">${escape(item.name)}</small></div></div></td>
        <td class="dh-campaign-status-cell">${campaignStatus(item.status)}</td>
        <td>${manage?`<div class="dh-assigned-team">${(item.members||[]).map(p=>`<span class="oa" title="${escape(p.name)}" style="--member:${p.color}">${escape(p.initials)}</span>`).join('')}<small>${escape(item.members?.length?item.members.map(p=>p.name).join(', '):'Unassigned')}</small></div>`:contact?`<div class="dh-contact co-cell">${portrait(contact)}<span><strong class="co-nm">${escape(contact.name)}</strong><small class="co-dm">${window.SproutsDialerIdentity?.company(contact.company)??escape(contact.company)}</small></span></div>`:'<span class="co-dm">No contacts due</span>'}</td>
        <td class="dh-due">${manage?`<span class="dh-progress"><span>${item.called} / ${item.assigned}</span><small>called</small></span>`:`<span>${item.due}</span>`}</td><td><button type="button" class="btn ghost sm" data-dh-row="${index}" aria-label="${manage?'Manage contacts':'View contacts'} · ${escape(item.campaign)}">${manage?'Manage contacts':'View contacts'} ${ic('arrowR','ic sm')}</button></td></tr>`;
    }).join('');
    return `<section class="dh-section dh-queue-table tablecard"><div class="dh-grid-scroll tscroll"><table id="${manager?'dialerCampaignGrid':'dialerQueueGrid'}" class="grid dh-grid" aria-label="${manager?'Calling campaigns':'Ready to call'}"><thead id="dh-queue-columns"><tr>${head('Campaign','megaphone','col-company')}${head('Status','activity','dh-campaign-status-cell')}${head(manager?'Assigned BDRs':'Next contact','users')}${head(manager?'Progress':'Contacts due',manager?'trend':'phone')}<th scope="col">ACTIONS</th></tr></thead><tbody>${body}</tbody></table></div></section>`;
  }
  function queues(data,personal=false) {
    const steps=personal?data.steps.filter(s=>s.mode==='Live Assist'||s.bdrQueues?.some(b=>b.id===viewer&&b.due>0)||s.session&&(s.sessionBdr||'you')===viewer).map(s=>{const own=s.bdrQueues?.find(b=>b.id===viewer);return {...s,bdrId:viewer,due:own?.due||0,first:own?.first,session:(s.sessionBdr||'you')===viewer?s.session:''};}):data.steps;
    const openSessions=personal?steps.filter(s=>s.session):[];
    const due=personal?steps.filter(s=>s.due>0||s.session):steps.filter(s=>s.mode==='Live Assist');
    const waiting=personal?steps.filter(s=>s.mode==='Live Assist'&&!s.assignmentOnly&&!s.session&&!s.due&&s.status==='Running'):[];
    const active=openSessions.length?`<section class="dh-section dh-active"><h2>In progress <span class="dh-table-count">${openSessions.length}</span></h2><ul>${openSessions.map(sessionRow).join('')}</ul></section>`:'';
    const queues=queueTable(due);
    const awaiting=section('Waiting for contacts',waiting.map(s=>row('campaign',s,s.name,'View campaign','0 due')));
    const guidance=!active&&!queues?empty(personal?'No calls assigned to you':'No calls due',personal?'Your assigned contacts appear here when their campaign is ready to call.':'Contacts appear here when they reach a rep-led Call step in a running campaign.',personal?button('queues','View call queues'):button('new','New calling campaign',true)+button('campaigns','View campaigns'),'assets/get-started/voice-glass-v2.png'):'';
    return active+queues+guidance+awaiting;
  }
  function autopilot(data) {
    const sort=queueSort.autopilot,manager=viewRole==='manager';
    let items=data.steps.filter(s=>s.mode==='Autopilot');
    if(!items.length)return empty('No Autopilot campaigns','Add an Autopilot Call step to a campaign to configure the agent, review its audience and schedule calls.',manager?button('new','New calling campaign',true):'');
    const value=item=>({campaign:item.campaign,status:item.status,agent:item.voiceAgent?.name||'Unassigned',progress:item.assigned?item.called/item.assigned:0})[sort.key];
    if(sort.dir)items=[...items].sort((a,b)=>{const left=value(a),right=value(b);return (typeof left==='number'?left-right:String(left).localeCompare(String(right),undefined,{numeric:true,sensitivity:'base'}))*(sort.dir==='asc'?1:-1);});
    const head=(label,icon,classes='')=>`<th scope="col" class="${classes}"><span class="hwrap">${ic(icon,'ic sm')}<span>${label.toUpperCase()}</span></span></th>`;
    return `<section class="dh-section dh-queue-table tablecard"><div class="dh-grid-scroll tscroll"><table id="dialerAutopilotGrid" class="grid dh-grid" aria-label="Autopilot campaigns"><thead><tr>${head('Campaign','megaphone','col-company')}${head('Status','activity','dh-campaign-status-cell')}${head('Voice agent','chip')}${head('Progress','trend')}<th scope="col">ACTIONS</th></tr></thead><tbody>${items.map(item=>{
      const index=rows.push({kind:'auto',item})-1,agent=SproutsDialerModel.agentIdentity(item.voiceAgent);
      return `<tr><td class="col-company"><div class="co-cell"><div><button type="button" class="co-nm dh-campaign-link" data-dh-row="${index}" aria-label="View ${escape(item.campaign)} summary">${escape(item.campaign)}</button></div></div></td><td class="dh-campaign-status-cell">${campaignStatus(item.status)}</td><td><div class="dh-voice-agent"><span class="oa" style="--member:${agent.color}" aria-hidden="true">${escape(agent.initials)}</span><strong>${escape(agent.name)}</strong></div></td><td class="dh-due"><span class="dh-progress"><span>${item.called} / ${item.assigned}</span><small>called</small></span></td><td><button type="button" class="btn ghost sm" data-dh-row="${index}" aria-label="View summary · ${escape(item.campaign)}">View summary ${ic('arrowR','ic sm')}</button></td></tr>`;
    }).join('')}</tbody></table></div></section>`;
  }
  function render() {
    if(!host?.isConnected)return;
    if(selected==='Autopilot')window.SproutsCampaigns.ensureAutopilotSamples();
    const data=window.SproutsCampaigns.dialerOverview();
    rows=[];
    const fresh=!data.steps.some(s=>s.due||s.session);
    const headerAction=viewRole==='bdr'?'':button('new','New calling campaign',true);
    const content=selected==='Autopilot'?autopilot(data):queues(data,viewRole==='bdr');
    host.innerHTML=`<header class="res-head dh-head"><button type="button" class="btn ghost sm dh-menu" data-dh="menu" aria-label="Toggle Sprouts navigation" aria-expanded="false">${ic('list','ic sm')}</button><span class="crumb"><span class="ent">${ic('phone','ic sm')}Dialer</span></span><span class="dh-fill"></span><div class="dh-settings-actions">${[['agents','Voice agents','chip'],['phone','Phone numbers','phone'],['rules','Calling rules','roleShield']].map(([kind,label,icon])=>`<button type="button" class="btn ghost sm" data-dh="settings" data-kind="${kind}">${ic(icon,'ic sm')}${label}</button>`).join('')}</div></header>
      <nav class="dh-nav" aria-label="Dialer views"><div class="seg" role="tablist" aria-label="Dialer views">${tabs.map((t,i)=>`<button type="button" role="tab" class="${selected===t?'on':''}" data-dh-tab="${i}" id="dh-tab-${i}" aria-controls="dh-content" aria-selected="${selected===t}" tabindex="${selected===t?0:-1}">${escape(t==='Call queues'?'Live Assist':t)}</button>`).join('')}</div></nav>
      <main id="dh-content" role="tabpanel" aria-labelledby="dh-tab-${tabs.indexOf(selected)}"><div class="dh-title-row"><div><h1>${selected==='Call queues'?'Live Assist':escape(selected)}</h1><p class="dh-view-description">${selected==='Call queues'?(viewRole==='manager'?'Manage campaign assignments and track your team’s live calling progress.':'Call your assigned contacts with real-time guidance and call scripts.') : selected==='Autopilot'?(viewRole==='manager'?'Manage voice agents and track calling progress across your campaigns.':'Track AI calls, review outcomes and listen to recordings across your campaigns.') : ''}</p></div>${headerAction}</div>${content}</main>`;
    renderRoleSwitch();
  }
  function confirmReset(){
    if(document.querySelector('#dh-reset'))return;
    const dialog=document.createElement('dialog');
    dialog.id='dh-reset';
    dialog.setAttribute('aria-labelledby','dh-reset-title');
    dialog.setAttribute('aria-describedby','dh-reset-desc');
    dialog.innerHTML=`<div class="dh-reset-body"><span class="dh-reset-mark" aria-hidden="true"></span><h2 id="dh-reset-title">Reset calls?</h2><p id="dh-reset-desc">Clear simulated call history and return completed contacts to their queues. Scripts created during this demo are cleared too. Campaign setup, BDR assignments, built-in examples and your Do Not Call list stay in place.</p><p class="dh-reset-error" role="alert" hidden></p></div><footer><button type="button" class="btn ghost sm" data-reset-cancel autofocus>Cancel</button><button type="button" class="btn primary sm" data-reset-apply>Reset calls</button></footer>`;
    document.body.append(dialog);
    dialog.addEventListener('close',()=>{dialog.remove();document.querySelector('[data-dialer-reset]')?.focus({preventScroll:true});},{once:true});
    dialog.querySelector('[data-reset-cancel]').onclick=()=>dialog.close();
    const apply=dialog.querySelector('[data-reset-apply]');
    apply.onclick=async()=>{
      apply.disabled=true;
      try{
        selected='Call queues';showHome();
        await new Promise(resolve=>requestAnimationFrame(resolve));
        await window.SproutsCampaigns.resetDemoCalls();
        render();dialog.close();
        const message='Calls reset. Your queues are ready to try again.';
        if(typeof toast==='function')toast(message);
      }catch(error){
        const alert=dialog.querySelector('[role=alert]');alert.textContent=error.message;alert.hidden=false;apply.disabled=false;
      }
    };
    dialog.showModal();
  }
  function chooseTab(i) {
    selected=tabs[i];history.replaceState({...history.state,dialerHomeTab:selected},'',location.href);render();host.querySelector('[data-dh-tab="'+i+'"]').focus({preventScroll:true});
  }
  function click(event) {
    const target=event.target.closest('button');
    if(!target)return;
    if(target.hasAttribute('data-dh-tab')){chooseTab(Number(target.dataset.dhTab));return;}
    if(target.hasAttribute('data-dh-row')){
      const row=rows[Number(target.dataset.dhRow)];
      if(!row)return;
      const {kind,item}=row;
      if(kind==='auto'){window.SproutsDialerManager.open({id:item.id,step:item.step,view:viewRole==='bdr'?'bdr-autopilot':'autopilot',bdrId:viewer});return;}
      if(kind==='campaign'){window.SproutsCampaigns.openStudioCampaign(item.id,item.step);return;}
      if(kind==='queue'&&item.mode==='Live Assist'){window.SproutsDialerManager.open({id:item.id,step:item.step,view:viewRole,bdrId:viewer});return;}
      open({id:item.id,step:item.step,bdrId:item.bdrId||item.sessionBdr||'you',mode:kind==='auto'?'Autopilot':kind==='record'?'Call history':'Live Assist',record:kind==='record'?item.key:'',resume:kind==='resume',readOnly:kind==='record'&&viewRole==='manager'});
      return;
    }
    switch(target.dataset.dh){
      case 'sort':{
        const open=target.getAttribute('aria-expanded')!=='true';
        target.setAttribute('aria-expanded',String(open));
        target.closest('section').classList.toggle('dh-sort-open',open);
        break;
      }
      case 'menu':{
        const open=document.getElementById('app').classList.toggle('dialer-nav-open');
        target.setAttribute('aria-expanded',String(open));
        if(open)document.querySelector('#nav .nv-item.active')?.focus();
        break;
      }
      case 'reset':confirmReset();break;
      case 'settings':window.SproutsDialerSettings.open(target.dataset.kind);break;
      case 'new':window.SproutsCampaigns.newDialerCampaign();break;
      case 'sample':window.SproutsCampaigns.openSampleCallingQueue();break;
      case 'campaigns':window.SproutsCampaigns.openWorkspace('campaigns');break;
      case 'queues':chooseTab(0);break;
    }
  }
  function mount() {
    selected=tabs.includes(pendingTab)?pendingTab:tabs[0];pendingTab=null;
    document.getElementById('app').classList.remove('dialer-nav-open');
    const content=document.getElementById('content');content.innerHTML='<div id="dialer-home"></div>';
    host=content.firstElementChild;
    host.addEventListener('click',click);
    host.addEventListener('change',e=>{if(e.target.matches('[data-dh-viewer]')){viewer=e.target.value;render();}});
    host.addEventListener('keydown',event=>{
      const tab=event.target.closest('[data-dh-tab]');
      if(!tab||!['Home','End','ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();
      const available=tabs.map((_,i)=>i),at=available.indexOf(Number(tab.dataset.dhTab));
      const next=event.key==='Home'?available[0]:event.key==='End'?available.at(-1):available[(at+(event.key==='ArrowLeft'?-1:1)+available.length)%available.length];
      chooseTab(next);
    });
    render();
  }
  function refresh() {
    if(!host?.isConnected)return;
    const attr=['data-dh-row','data-dh-tab','data-dh'].find(name=>document.activeElement?.hasAttribute(name));
    const current=attr&&document.activeElement.getAttribute(attr);
    const previous=attr==='data-dh-row'?rows[Number(current)]:null;
    render();
    if(previous){const i=rows.findIndex(r=>r.kind===previous.kind&&r.item.id===previous.item.id&&r.item.step===previous.item.step&&r.item.key===previous.item.key);host.querySelector('[data-dh-row="'+i+'"]')?.focus({preventScroll:true});}
    else if(attr)host.querySelector('['+attr+'="'+CSS.escape(current)+'"]')?.focus({preventScroll:true});
  }
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!host?.isConnected||!document.getElementById('app').classList.contains('dialer-nav-open'))return;
    document.getElementById('app').classList.remove('dialer-nav-open');const button=host.querySelector('.dh-menu');button?.setAttribute('aria-expanded','false');button?.focus();
  });
  window.addEventListener('storage',event=>{if(event.key?.startsWith('calling-studio.v1.'))refresh();});
  window.addEventListener('sprouts-autopilot-update',refresh);
  new MutationObserver(()=>{if(!document.getElementById('content'))return;const visible=!!document.querySelector('#dialer-home,#dialer-manager,#dialer-settings,iframe[title="Calling workspace"]');if(!visible)document.getElementById('dialerRoleSwitch')?.remove();}).observe(document.getElementById('content'),{childList:true});
  return {mount,open,syncRole,showHome,renderRoleSwitch,columnAdapter(label){const auto=selected==='Autopilot';const key=({'campaign':'campaign','status':'status','assigned bdrs':'members','voice agent':'agent','next contact':'next','progress':'progress','contacts due':'due'})[label.toLowerCase()];if(!key)return null;const scope=auto?'autopilot':viewRole,sort=queueSort[scope];return {scope:'dialer-queues-'+scope+'-'+viewer,key,sort:sort.key===key?sort.dir:null,numeric:['progress','due'].includes(key),required:key==='campaign',actions:[],hide:null,sortBy(dir){queueSort[scope]={key:dir?key:'',dir};render();}};},restoreTab(tab){pendingTab=tab;},get role(){return viewRole;},get viewer(){return viewer;},get tab(){return selected;}};
})();

{const prior=window.SproutsTableColumnAdapter;window.SproutsTableColumnAdapter=(table,cell,label)=>['dialerCampaignGrid','dialerQueueGrid','dialerAutopilotGrid'].includes(table.id)?window.SproutsDialerHome.columnAdapter(label):prior?.(table,cell,label);}
