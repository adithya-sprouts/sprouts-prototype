(function(host){
  'use strict';
  let entry,root,data,query='',status='All statuses',owner='',page=1,selected=new Set(),showScript=true,busy=false,detailRole='manager',currentBdrId='you',roleFilter='all',sort={key:'',dir:null};
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const glyph=name=>ic(name,'ic sm');
  const avatar=p=>`<span class="dm-avatar" style="--member:${p.color}" aria-hidden="true">${E(p.initials)}</span>`;
  const member=id=>SproutsDialerModel.team.find(p=>p.id===id);
  const personName=p=>p.record?`<button type="button" class="co-nm dm-contact-record" data-dm-record="${E(p.id)}" aria-label="View call record for ${E(p.name)}">${E(p.name)}</button>`:`<strong class="co-nm">${E(p.name)}</strong>`;
  const button=(label,action,primary=false,attrs='')=>`<button type="button" class="btn ${primary?'primary':'ghost'} sm" data-dm="${action}" ${attrs}>${label}</button>`;
  const breadcrumb=mode=>`<nav class="crumb dm-breadcrumb" aria-label="Breadcrumb"><button type="button" class="ent">${glyph('phone')}Dialer</button><span class="dm-chevron" aria-hidden="true">${glyph('chevR')}</span><button type="button" class="qchip dm-mode-crumb" data-dm="mode-home">${E(mode)}</button><span class="dm-chevron" aria-hidden="true">${glyph('chevR')}</span><span class="qchip" aria-current="page"><span class="qtxt">${E(data.name)}</span></span></nav>`;
  const campaignStatus=()=>data.status==='Running'?'<span class="dm-live-dot" role="img" aria-label="Campaign running" title="Campaign running"></span>':`<span class="dm-status dm-title-status" data-tone="neutral">${E(data.status)}</span>`;
  function open(next){host.SproutsDialerHome.open({...next,view:['autopilot','bdr-autopilot'].includes(next.view)?next.view:next.view==='bdr'?'bdr':'manager'});}
  function refresh(){data=host.SproutsCampaigns.callManager(entry.id,entry.step);}
  function allContacts(){return SproutsDialerModel.stepContacts(data.people,data.records,data.session).filter(p=>p.record||p.managerEligible!==false);}
  function managerContacts(){return detailRole==='bdr'&&data.mode!=='Autopilot'?SproutsDialerModel.ownedContacts(allContacts(),currentBdrId,data.assignmentOnly):allContacts();}
  function contactOwner(person){return person.assigneeId||(!data.assignmentOnly?'you':'');}
  function scopedContacts(){return managerContacts().filter(p=>!owner||contactOwner(p)===owner);}
  function generationContacts(){return filtered().filter(p=>selected.has(p.id)&&editable(p)&&!p.brief&&!p.callBrief);}
  function selectFiltered(on){filtered().filter(editable).forEach(p=>on?selected.add(p.id):selected.delete(p.id));}
  function focusRoleHeader(){host.SproutsTableColumnDnD?.refresh();root.querySelector('.dm-role-col .sx-column-menu-trigger')?.focus({preventScroll:true});}
  function setRoleFilter(value){roleFilter=value;page=1;render();focusRoleHeader();}
  function hasOwnQueue(){const own=SproutsDialerModel.ownedContacts(allContacts(),currentBdrId,data.assignmentOnly);return own.some(person=>data.readyIds.includes(person.id))||!!data.session&&own.some(person=>person.id===data.session.id)&&(data.session.bdrId||'you')===currentBdrId;}
  function filtered(){return sorted(managerContacts().filter(p=>(!query||[p.name,p.company,p.role].join(' ').toLowerCase().includes(query.toLowerCase()))&&(!owner||contactOwner(p)===owner)&&(status==='All statuses'||p.callStatus===status)&&SproutsDialerModel.matchesScriptTarget(p,roleFilter)));}
  const header=(label,icon,classes='')=>`<th class="${classes}"><span class="hwrap">${glyph(icon)}<span>${label.toUpperCase()}</span></span></th>`;
  const checkbox=(label,on,partial=false,attributes='')=>host.SproutsCheckbox.render(label,on,partial,attributes);
  function hoursCell(person){const hours=SproutsDialerModel.workingHours(person,data.schedule);return `<td class="dm-hours-cell"><span class="dm-hours-inline">${host.SproutsCallHistory.hours(hours)}<small>${E(hours.time)}</small></span></td>`;}
  function callFacts(person){
    const record=person.record;
    return `<td class="dm-duration">${host.SproutsCallHistory.duration(record?.duration)}</td><td class="dm-next-step">${host.SproutsCallHistory.nextStep(record)}</td>`;
  }
  function lastCallCell(person){
    const record=person.record;
    return `<td class="dm-last">${record?`<button type="button" class="dm-link" data-dm-record="${E(person.id)}" aria-label="View last call for ${E(person.name)}">${host.SproutsCallHistory.lastCall(record.time)} ${glyph('arrowR')}</button>`:'—'}</td>`;
  }
  function sorted(list){if(!sort.key||!sort.dir)return SproutsDialerModel.prioritizeWorkingHours(list,data.schedule);const value=p=>({contact:p.name,owner:member(p.assigneeId)?.name||'Unassigned',agent:data.voiceAgent?.name||'Unassigned',role:p.role||p.title||'',hours:SproutsDialerModel.workingHours(p,data.schedule).rank,status:p.callStatus,script:p.callBrief?.approved?'Ready':p.callBrief||p.brief?'Review script':'Generate Script',duration:Number(p.record?.duration)||0,next:[host.SproutsCallHistory.followup(p.record).label,host.SproutsCallHistory.followup(p.record).date].join(' '),last:p.record?.time||''})[sort.key]||'';return [...list].sort((a,b)=>String(value(a)).localeCompare(String(value(b)),undefined,{numeric:true,sensitivity:'base'})*(sort.dir==='asc'?1:-1));}
  function editable(person){return !person.record&&data.session?.id!==person.id;}
  function assignees(person){
    const assigned=member(person.assigneeId)||(!data.assignmentOnly?member('you'):null);
    if(detailRole==='bdr'||!data.assignmentOnly)return `<span class="dm-bdr-name">${assigned?avatar(assigned)+E(assigned.name):'Unassigned'}</span>`;
    return `<button type="button" class="ownchip ${assigned?'':'none'}" data-dm-owner="${E(person.id)}" aria-label="Change assigned BDR for ${E(person.name)}. Current BDR ${E(assigned?.name||'Unassigned')}" aria-haspopup="menu" aria-expanded="false" ${editable(person)?'':'disabled'}>${assigned?`<span class="oa" style="background:${assigned.color}">${assigned.initials}</span>`:glyph('users')}${E(assigned?.name||'Unassigned')}</button>`;
  }
  function notice(text){if(typeof toast==='function')toast(text);}
  function render(){
    if(!root?.isConnected)return;refresh();
    if(!data){root.innerHTML='<section class="dm-empty"><h1>Call step unavailable</h1><p>Open a current campaign to review its calling queue.</p></section>';return;}
    if(data.mode==='Autopilot'){renderAutopilot();return;}
    const contacts=filtered(),selectable=contacts.filter(editable),allowed=new Set(selectable.map(p=>p.id));selected=new Set([...selected].filter(id=>allowed.has(id)));
    const pages=Math.max(1,Math.ceil(contacts.length/12));page=Math.min(page,pages);const rows=contacts.slice((page-1)*12,page*12);
    const stats=host.SproutsAutopilot.summary(scopedContacts(),data.records);
    const statsFilter=detailRole==='manager'?`<div class="dm-metrics-filter dm-summary-filter"><select data-dm-owner aria-label="Stats for"><option value="">All</option>${(data.members.length?data.members:!data.assignmentOnly?[member('you')]:[]).map(p=>`<option value="${p.id}" ${owner===p.id?'selected':''}>${E(p.name)}</option>`).join('')}</select></div>`:'';
    root.innerHTML=`<header class="res-head dm-head">${breadcrumb('Live Assist')}<span class="dm-fill"></span>${button('Open campaign '+glyph('arrowR'),'campaign')}</header>
      <main class="dm-main"><div class="dm-title"><div><span class="dm-eyebrow">LIVE ASSIST</span>${campaignStatus()}<h1>${E(data.name)}</h1><p>${detailRole==='manager'?'Manage contacts, BDR assignments and calling progress.':'Review your assigned contacts, prepare scripts and open your calling queue.'}</p></div></div>
      ${callingSummary(stats,{label:detailRole==='manager'?(owner?'Selected BDR':'Campaign'):'Your',filter:statsFilter})}
      ${detailRole==='manager'&&data.progress.some(p=>p.called>0)?`<details class="dm-report"><summary>${glyph('trend')}Calling performance by BDR${glyph('chevD')}</summary><table class="grid" aria-label="Calling performance by BDR"><thead><tr>${header('BDR','users')}${header('Assigned','user')}${header('Calls made','phone')}${header('Answered','check')}${header('Not answered','clock')}${header('Meetings booked','cal')}</tr></thead><tbody>${data.progress.filter(p=>data.members.some(m=>m.id===p.id)||p.called).map(p=>`<tr><td><div class="dm-bdr-name">${avatar(p)}${E(p.name)}</div></td><td>${p.assigned}</td><td>${p.called}</td><td>${p.answered}</td><td>${p.unanswered}</td><td>${p.meetings}</td></tr>`).join('')}</tbody></table></details>`:''}
      <div class="dm-list-actions"><span>${filtered().length} ${filtered().length===1?'contact':'contacts'}${owner?' · '+E(member(owner)?.name||'Unassigned'):''} · ${filtered().filter(p=>data.readyIds.includes(p.id)).length} ready to call</span><div class="dm-script-actions">${button('Call history','history')}${button('Open queue '+glyph('arrowR'),'queue',true,hasOwnQueue()?'title="Open your assigned calling queue"':'disabled title="No eligible pending calls are assigned to you"')}</div></div>
      <section class="dm-table-card tablecard"><div class="dm-toolbar"><label class="dm-search">${glyph('search')}<input data-dm-search type="search" placeholder="Search contacts" aria-label="Search calling contacts" value="${E(query)}"></label><select data-dm-status aria-label="Filter by call status">${[...new Set(['All statuses','Yet to call','On call','Interested','Meeting booked','Callback later','Voicemail','Not answered','Not interested','Follow up','Wrong number','Do not call again','Called',...managerContacts().map(p=>p.callStatus)])].map(s=>`<option ${s===status?'selected':''}>${s}</option>`).join('')}</select>${roleFilter!=='all'?`<span class="fchip">Role <b>${E(SproutsDialerModel.scriptTargets.find(([value])=>value===roleFilter)?.[1])}</b><button type="button" class="x" data-dm="clear-role" aria-label="Clear role filter">${glyph('x')}</button></span>`:''}<span class="dm-fill"></span><label class="dm-column" for="dmCallScript">${checkbox('Show Call script column',showScript,false,'id="dmCallScript" data-dm-script-column')}Call script</label></div>
      ${selected.size?`<div class="dm-bulk"><strong>${selected.size} selected</strong>${detailRole==='manager'?`<button type="button" class="ownchip" data-dm-bulk-assign aria-haspopup="menu" aria-expanded="false">${glyph('users')} Assign BDR</button>`:''}${host.ProspectMessageLibrary.messageButton({name:'selected contacts'},0,`data-dm="generate-selected" ${busy||!generationContacts().length?'disabled':''}`,busy?'Generating…':'Generate Scripts')}${button('Clear','clear')}</div>`:''}
      <div class="dm-table-scroll tscroll"><table id="dialerManagerGrid" class="grid" aria-label="Campaign calling contacts"><thead><tr><th class="col-check">${checkbox('Select all filtered contacts',!!selectable.length&&selectable.every(p=>selected.has(p.id)),selectable.some(p=>selected.has(p.id))&&!selectable.every(p=>selected.has(p.id)),`data-dm-all ${selectable.length?'':'disabled'}`)}</th>${header('Contact','user','col-company')}${header('Local hours','clock','dm-hours-col')}${header('Role','text',`dm-role-col ${roleFilter!=='all'?'is-filtered':''}`)}${header('Assigned BDR','users')}${header('Outcome','activity')}${header('Duration','clock')}${header('Meeting or next step','cal')}${showScript?header('Call script','text'):''}${header('Last call','clock')}</tr></thead><tbody>${rows.map(p=>`<tr class="${selected.has(p.id)?'sel':''}"><td class="col-check">${checkbox('Select '+p.name,selected.has(p.id),false,`data-dm-select="${E(p.id)}" ${editable(p)?'':'disabled'}`)}</td><td class="col-company"><div class="dm-person co-cell"><span class="dm-person-avatar">${E(p.name.split(' ').map(s=>s[0]).slice(0,2).join(''))}${p.photo?`<img src="${E(p.photo.replace(/^\.\.\//,''))}" alt="">`:''}</span><span>${personName(p)}<small class="co-dm">${SproutsDialerIdentity.company(p.company)}</small></span></div></td>${hoursCell(p)}<td class="dm-role-cell">${E(p.role||p.title||'—')}</td><td>${assignees(p)}</td><td>${host.SproutsCallHistory.outcome(p.callStatus)}</td>${callFacts(p)}${showScript?`<td>${p.callBrief||p.brief?`<button class="dm-link" data-dm-brief="${E(p.id)}">${p.callBrief?.approved?'Ready':'Review script'} ${glyph('arrowR')}</button>`:host.ProspectMessageLibrary.messageButton(p,0,`data-dm-generate="${E(p.id)}" ${busy?'disabled':''}`,'Generate Script')}</td>`:''}${lastCallCell(p)}</tr>`).join('')||`<tr><td colspan="${showScript?10:9}"><div class="dm-empty"><strong>No contacts found</strong><p>Try a different search, role or call status.</p></div></td></tr>`}</tbody></table></div>
      <footer class="dm-pagination"><span>${contacts.length?(page-1)*12+1:0}–${Math.min(page*12,contacts.length)} of ${contacts.length} ${contacts.length===1?'contact':'contacts'}</span><span class="dm-fill"></span>${button(glyph('chevL'),'previous',false,`aria-label="Previous contacts" ${page===1?'disabled':''}`)}<span>${page} / ${pages}</span>${button(glyph('chevR'),'next',false,`aria-label="Next contacts" ${page===pages?'disabled':''}`)}</footer></section>
      </main>`;
  }
  const talkTime=seconds=>{
    if(seconds===null)return '—';
    if(seconds>=3600)return Math.floor(seconds/3600)+'h '+Math.floor(seconds%3600/60)+'m';
    return seconds>=60?Math.floor(seconds/60)+'m '+seconds%60+'s':seconds+'s';
  };
  function callingSummary(stats,{label='Campaign',filter=''}={}){
    const rows=stats.groups.flatMap(group=>group.rows),middle=Math.ceil(rows.length/2);
    const columns=[rows.slice(0,middle),rows.slice(middle)].filter(column=>column.length);
    const outcomeDescription=rows.map(row=>row.label+': '+row.count).join(', ')||'No call outcomes yet';
    return `<section class="dm-auto-summary" aria-label="${E(label)} calling overview">
      <div class="dm-auto-summary-top${filter?' dm-summary-with-filter':''}"><div class="dm-auto-ring" role="progressbar" aria-label="Contacts called" aria-valuemin="0" aria-valuemax="${stats.contacts||1}" aria-valuenow="${stats.called}" aria-valuetext="${stats.called} of ${stats.contacts} contacts called"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="dm-auto-ring-track" cx="50" cy="50" r="43"/><circle class="dm-auto-ring-value" cx="50" cy="50" r="43" pathLength="100" stroke-dasharray="${stats.contacts?stats.called/stats.contacts*100:0} 100" ${stats.called?'':'visibility="hidden"'}/></svg><div aria-hidden="true"><strong>${stats.percent}%</strong><span>called</span></div></div>
        <dl class="dm-auto-stats"><div><dt>Contacts called</dt><dd><strong>${stats.called}</strong><span>of ${stats.contacts}</span></dd>${stats.calls!==stats.called?`<small>${stats.calls} calls placed</small>`:''}</div><div><dt>Reached a person</dt><dd><strong>${stats.reached}</strong><span>${stats.reachedPercent}% of calls</span></dd></div><div><dt>Talk time</dt><dd><strong>${talkTime(stats.averageSeconds===null?null:stats.talkSeconds)}</strong></dd></div><div><dt>Average call time</dt><dd><strong>${talkTime(stats.averageSeconds)}</strong></dd></div></dl>${filter}
      </div>
      <div class="dm-auto-outcomes"><div class="dm-auto-outcomes-title"><h2>Call outcomes</h2><span>${stats.calls} ${stats.calls===1?'call':'calls'}</span></div><div class="dm-auto-outcome-bar" role="img" aria-label="${E(outcomeDescription)}">${rows.map(row=>`<span class="dm-auto-segment" data-tone="${row.tone}" style="flex-grow:${row.count}" title="${E(row.label)}: ${row.count} (${row.percent}%)"></span>`).join('')}</div>
        ${stats.calls?`<div class="dm-auto-outcome-columns">${columns.map(column=>`<dl class="dm-auto-outcome-list">${column.map(row=>`<div data-tone="${row.tone}"><dt><span class="dm-auto-outcome-icon">${host.SproutsCallHistory.outcomeIcon(row.label,'ch-icon ic sm')}</span>${E(row.label)}</dt><dd>${row.count}</dd></div>`).join('')}</dl>`).join('')}</div>`:'<p class="dm-auto-outcomes-empty">Call outcomes will appear here after the first call.</p>'}
      </div>
    </section>`;
  }
  function renderAutopilot(){
    const contacts=filtered(),pages=Math.max(1,Math.ceil(contacts.length/12));page=Math.min(page,pages);
    const rows=contacts.slice((page-1)*12,page*12),all=allContacts();
    const stats=host.SproutsAutopilot.summary(all,data.records),agent=data.voiceAgent;
    const agentName=agent?.name||'Unassigned';
    const agentIdentity=SproutsDialerModel.agentIdentity(agent);
    const statusOptions=[...new Set(['All statuses','Yet to call','Interested','Meeting booked','Callback later','Voicemail','Not answered','Not interested',...all.map(p=>p.callStatus)])];
    root.innerHTML=`<header class="res-head dm-head">${breadcrumb('Autopilot')}<span class="dm-fill"></span>${detailRole==='manager'?button('Open campaign '+glyph('arrowR'),'campaign'):''}</header>
    <main class="dm-main"><div class="dm-title"><div><span class="dm-eyebrow">AUTOPILOT</span>${campaignStatus()}<h1>${E(data.name)}</h1><p>Monitor agent calls, outcomes and the contacts remaining in this campaign.</p></div></div>
    ${callingSummary(stats)}
    <section class="dm-agent-band" aria-label="Assigned voice agent"><div class="dm-agent-summary">${avatar(agentIdentity)}<div><small>Voice agent</small><button type="button" class="dm-agent-switch" data-dm="agent-menu" aria-label="Change voice agent. Current agent ${E(agentName)}" aria-haspopup="menu" aria-expanded="false"><strong>${E(agentName)}</strong>${glyph('chevD')}</button></div></div>${agent?button('Edit agent '+glyph('edit'),'edit-agent',false,`aria-label="Edit agent ${E(agentName)}"`):''}</section>
    <div class="dm-list-actions"><span>${all.length} ${all.length===1?'contact':'contacts'}</span><div class="dm-script-actions">${button('Call history','history')}</div></div>
    <section class="dm-table-card tablecard"><div class="dm-toolbar"><label class="dm-search">${glyph('search')}<input data-dm-search type="search" placeholder="Search contacts" aria-label="Search calling contacts" value="${E(query)}"></label><select data-dm-status aria-label="Filter by call status">${statusOptions.map(s=>`<option ${s===status?'selected':''}>${E(s)}</option>`).join('')}</select>${roleFilter!=='all'?`<span class="fchip">Role <b>${E(SproutsDialerModel.scriptTargets.find(([value])=>value===roleFilter)?.[1])}</b><button type="button" class="x" data-dm="clear-role" aria-label="Clear role filter">${glyph('x')}</button></span>`:''}</div>
    <div class="dm-table-scroll tscroll"><table id="dialerManagerGrid" class="grid dm-autopilot-grid" aria-label="Autopilot campaign contacts"><thead><tr>${header('Contact','user','col-company')}${header('Local hours','clock','dm-hours-col')}${header('Role','text',`dm-role-col ${roleFilter!=='all'?'is-filtered':''}`)}${header('Outcome','activity')}${header('Duration','clock')}${header('Meeting or next step','cal')}${header('Last call','clock')}</tr></thead><tbody>${rows.map(p=>`<tr><td class="col-company"><div class="dm-person co-cell"><span class="dm-person-avatar">${E(p.name.split(' ').map(s=>s[0]).slice(0,2).join(''))}${p.photo?`<img src="${E(p.photo.replace(/^\.\.\//,''))}" alt="">`:''}</span><span>${personName(p)}<small class="co-dm">${SproutsDialerIdentity.company(p.company)}</small></span></div></td>${hoursCell(p)}<td class="dm-role-cell">${E(p.role||p.title||'—')}</td><td>${host.SproutsCallHistory.outcome(p.callStatus)}</td>${callFacts(p)}${lastCallCell(p)}</tr>`).join('')||'<tr><td colspan="7"><div class="dm-empty"><strong>No contacts found</strong><p>Try a different search, role or call status.</p></div></td></tr>'}</tbody></table></div>
    <footer class="dm-pagination"><span>${contacts.length?(page-1)*12+1:0}–${Math.min(page*12,contacts.length)} of ${contacts.length} contacts</span><span class="dm-fill"></span>${button(glyph('chevL'),'previous',false,`aria-label="Previous contacts" ${page===1?'disabled':''}`)}<span>${page} / ${pages}</span>${button(glyph('chevR'),'next',false,`aria-label="Next contacts" ${page===pages?'disabled':''}`)}</footer></section></main>`;
  }
  function viewBrief(id){
    const person=managerContacts().find(p=>p.id===id);if(!person)return;
    host.SproutsCallScript.open({person,ctx:{id:entry.id,step:entry.step},api:host.SproutsCampaigns,parse:host.SproutsDialerModel.scriptSections,canCall:false,onSaved(){render();notice('Call brief is ready for the assigned BDR.');},onClosed(){render();root.querySelector(`[data-dm-brief="${CSS.escape(id)}"],[data-dm-generate="${CSS.escape(id)}"]`)?.focus({preventScroll:true});}});
  }
  function ownerMenu(trigger,id){
    const ids=Array.isArray(id)?id:[id],person=data.people.find(p=>p.id===ids[0]);if(detailRole!=='manager'||!person||ids.length===1&&!editable(person))return;
    popover(trigger,`<div class="pop-head">Assigned BDR</div>${data.members.map(p=>`<button type="button" class="pop-item" data-dm-owner-choice="${p.id}"><span class="oa" style="background:${p.color};width:16px;height:16px;border-radius:50%;font-size:8px;color:#fff;display:inline-grid;place-items:center;font-weight:800">${p.initials}</span>${E(p.name)}${person.assigneeId===p.id?`<span class="rt">${glyph('check')}</span>`:''}</button>`).join('')}`,188);
    const menu=document.querySelector('#popRoot .pop');if(!menu)return;menu.classList.add('pai-component-menu','dm-owner-menu');trigger.setAttribute('aria-expanded','true');
    menu.querySelectorAll('[data-dm-owner-choice]').forEach(option=>option.onclick=()=>{const result=host.SproutsCampaigns.reassignCallContacts(entry.id,entry.step,ids,option.dataset.dmOwnerChoice);closePop();notice(result.error||(ids.length===1?`${person.name} assigned to ${member(option.dataset.dmOwnerChoice)?.name.replace(/\.$/,'')}.`:`${result.changed} contacts reassigned.`));selected.clear();render();root.querySelector(`[data-dm-owner="${CSS.escape(ids[0])}"]`)?.focus({preventScroll:true});});
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closePop();trigger.focus({preventScroll:true});return;}if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const buttons=[...menu.querySelectorAll('button')],i=buttons.indexOf(document.activeElement),next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();});
    menu.querySelector(`[data-dm-owner-choice="${CSS.escape(person.assigneeId)}"]`)?.focus({preventScroll:true});
  }
  function agentMenu(trigger){
    if(trigger.getAttribute('aria-expanded')==='true'){closePop();return;}
    const agents=host.SproutsCampaigns.dialerSettings().agents.filter(agent=>agent.published);
    popover(trigger,`<div class="pop-head">Voice agents</div>${agents.map(agent=>`<button type="button" class="pop-item ${agent.id===data.voiceAgent?.id?'on':''}" role="menuitemradio" aria-checked="${agent.id===data.voiceAgent?.id}" data-dm-agent-choice="${E(agent.id)}">${avatar(SproutsDialerModel.agentIdentity(agent))}<span class="dm-agent-option-copy">${E(agent.name)}<small>Published v${E(agent.version)}</small></span>${agent.id===data.voiceAgent?.id?`<span class="rt">${glyph('check')}</span>`:''}</button>`).join('')||'<p class="dm-agent-menu-empty">No published agents available.</p>'}`,310);
    const menu=document.querySelector('#popRoot .pop');if(!menu)return;
    menu.classList.add('pai-component-menu','dm-agent-menu');menu.setAttribute('role','menu');menu.setAttribute('aria-label','Voice agents');trigger.setAttribute('aria-expanded','true');
    menu.querySelectorAll('[data-dm-agent-choice]').forEach(option=>option.onclick=()=>{
      const agentId=option.dataset.dmAgentChoice;
      if(agentId===data.voiceAgent?.id){closePop();trigger.focus({preventScroll:true});return;}
      const result=host.SproutsCampaigns.assignVoiceAgent(entry.id,entry.step,agentId);
      closePop();render();notice(result.error||`Voice agent changed to ${result.agent.name}.`);root.querySelector('.dm-agent-switch')?.focus({preventScroll:true});
    });
    menu.addEventListener('keydown',event=>{
      if(event.key==='Escape'||event.key==='Tab'){if(event.key==='Escape'){event.preventDefault();event.stopPropagation();}closePop();trigger.focus({preventScroll:true});return;}
      if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
      event.preventDefault();const options=[...menu.querySelectorAll('[data-dm-agent-choice]')],index=options.indexOf(document.activeElement);
      options[event.key==='Home'?0:event.key==='End'?options.length-1:(index+(event.key==='ArrowDown'?1:options.length-1))%options.length]?.focus({preventScroll:true});
    });
    (menu.querySelector('[aria-checked="true"]')||menu.querySelector('[data-dm-agent-choice]'))?.focus({preventScroll:true});
  }
  async function generate(ids){
    if(busy)return;const owner=root,config=entry;busy=true;render();await new Promise(resolve=>setTimeout(resolve,350));
    if(root!==owner||!owner.isConnected||entry!==config){busy=false;return;}let count=0;
    refresh();const permitted=new Set(managerContacts().filter(p=>editable(p)&&!p.brief&&!p.callBrief).map(p=>p.id));for(const id of ids)if(permitted.has(id)&&host.SproutsCampaigns.generateCallBrief(entry.id,entry.step,id))count++;
    busy=false;render();notice(`${count} call ${count===1?'script':'scripts'} generated. BDRs can review them before calling.`);
  }
  function click(event){
    const target=event.target.closest('button');if(!target||target.disabled)return;
    if(target.hasAttribute('data-dm-select')||target.hasAttribute('data-dm-all')||target.hasAttribute('data-dm-script-column')){
      const label=target.getAttribute('aria-label');
      if(target.hasAttribute('data-dm-select')){const id=target.dataset.dmSelect;selected.has(id)?selected.delete(id):selected.add(id);}
      if(target.hasAttribute('data-dm-all')){const on=target.getAttribute('aria-checked')!=='true';selectFiltered(on);}
      if(target.hasAttribute('data-dm-script-column'))showScript=!showScript;
      render();[...root.querySelectorAll('.cbox')].find(el=>el.getAttribute('aria-label')===label)?.focus({preventScroll:true});return;
    }
    if(target.hasAttribute('data-dm-bulk-assign')){event.stopPropagation();ownerMenu(target,[...selected]);return;}
    if(target.hasAttribute('data-dm-owner')){event.stopPropagation();ownerMenu(target,target.dataset.dmOwner);return;}
    if(target.dataset.dmFilter!==undefined){owner=owner===target.dataset.dmFilter?'':target.dataset.dmFilter;page=1;render();return;}
    if(target.dataset.dmGenerate){viewBrief(target.dataset.dmGenerate);return;}
    if(target.dataset.dmBrief){viewBrief(target.dataset.dmBrief);return;}
    if(target.dataset.dmRecord){const p=data.people.find(p=>p.id===target.dataset.dmRecord);if(p?.record)host.SproutsCallRecordDrawer.open({id:entry.id,step:entry.step,record:p.record.key},target);return;}
    switch(target.dataset.dm){
      case 'mode-home':host.SproutsDialerHome.showHome(data.mode==='Autopilot'?'Autopilot':'Call queues');break;
      case 'campaign':if(data.mode!=='Autopilot'||detailRole==='manager')host.SproutsCampaigns.openStudioCampaign(entry.id,entry.step);break;
      case 'clear':selected.clear();render();break;
      case 'generate-selected':generate(generationContacts().map(p=>p.id));break;
      case 'clear-role':setRoleFilter('all');break;
      case 'history':host.SproutsDialerHome.open({id:entry.id,step:entry.step,bdrId:currentBdrId,view:data.mode==='Autopilot'?(detailRole==='bdr'?'bdr-autopilot-history':'autopilot-history'):undefined,mode:'Call history',readOnly:true});break;
      case 'edit-agent':if(data.voiceAgent)host.SproutsDialerSettings.openAgent(data.voiceAgent.id);break;
      case 'agent-menu':event.stopPropagation();agentMenu(target);break;
      case 'queue':if(hasOwnQueue())host.SproutsDialerHome.open({id:entry.id,step:entry.step,view:detailRole==='manager'?'manager-queue':'bdr-queue',bdrId:currentBdrId,mode:'Live Assist',selectFirst:true});break;
      case 'previous':page--;render();break;
      case 'next':page++;render();break;
    }
  }
  function change(event){
    const el=event.target;
    if(el.matches('[data-dm-assign],[data-dm-bulk-owner]')){const ids=el.matches('[data-dm-assign]')?[el.dataset.dmAssign]:[...selected];if(!el.value)return;const result=host.SproutsCampaigns.reassignCallContacts(entry.id,entry.step,ids,el.value);notice(result.error||`${result.changed} ${result.changed===1?'contact reassigned':'contacts reassigned'}.`);selected.clear();render();return;}
    if(el.matches('[data-dm-owner]')&&detailRole==='manager'){owner=el.value;page=1;selected.clear();render();}
    if(el.matches('[data-dm-status]')){status=el.value;page=1;render();}
    if(el.matches('[data-dm-script-column]')){showScript=el.checked;render();}
    if(el.matches('[data-dm-select]')){if(el.checked)selected.add(el.dataset.dmSelect);else selected.delete(el.dataset.dmSelect);render();}
    if(el.matches('[data-dm-all]')){selectFiltered(el.checked);render();}
  }
  function mount(next){detailRole=['bdr','bdr-autopilot'].includes(next.view)?'bdr':'manager';currentBdrId=(detailRole==='bdr'&&member(next.bdrId)?next.bdrId:host.SproutsDialerHome.viewer)||'you';host.SproutsDialerHome.syncRole(detailRole,currentBdrId);entry={...next,bdrId:currentBdrId};busy=false;roleFilter='all';query='';status='All statuses';owner='';page=1;sort={key:'',dir:null};selected.clear();const content=document.getElementById('content');content.innerHTML='<div id="dialer-manager" class="dm"></div>';root=content.firstElementChild;root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('input',e=>{if(!e.target.matches('[data-dm-search]'))return;query=e.target.value;page=1;render();const input=root.querySelector('[data-dm-search]');input.focus();input.setSelectionRange(query.length,query.length);});render();host.SproutsDialerHome.renderRoleSwitch();}
  host.setInterval?.(()=>{if(root?.isConnected&&!document.querySelector('dialog[open],.dialer-select-pop,#popRoot .pop')&&!root.contains(document.activeElement)){const scroll=root.querySelector('.dm-table-scroll')?.scrollLeft||0;render();const table=root.querySelector('.dm-table-scroll');if(table)table.scrollLeft=scroll;}},60000);
  host.addEventListener('sprouts-call-assignment',()=>{if(root?.isConnected)render();});
  host.SproutsDialerManager={open,mount,columnAdapter(label){const key=({'contact':'contact','local hours':'hours','role':'role','assigned bdr':'owner','voice agent':'agent','call status':'status','outcome':'status','duration':'duration','meeting or next step':'next','call script':'script','last call':'last'})[label.toLowerCase()];if(!key)return null;return {scope:'dialer-manager-'+entry.id+'-'+entry.step,key,sort:sort.key===key?sort.dir:null,numeric:['hours','duration'].includes(key),required:['contact','role'].includes(key),actions:key==='role'?SproutsDialerModel.scriptTargets.map(([value,label])=>({label:value==='all'?'All roles':label,icon:'filter',on:roleFilter===value,run:()=>setRoleFilter(value)})):[],hide:null,sortBy(dir){sort={key:dir?key:'',dir};page=1;render();if(key==='role')focusRoleHeader();}};}};
  const originalAdapter=host.SproutsTableColumnAdapter;host.SproutsTableColumnAdapter=(table,cell,label)=>table.id==='dialerManagerGrid'?host.SproutsDialerManager.columnAdapter(label):originalAdapter?.(table,cell,label);
})(window);
