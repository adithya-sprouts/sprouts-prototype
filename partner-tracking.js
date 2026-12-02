/* Tracking composes the existing Partners controls, table, metric and drawer styles. */
(() => {
  'use strict';
  const T = window.SproutsPartnerTrackingModel;
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n = value => Number(value || 0).toLocaleString('en-US');
  const money = value => Number(value || 0).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
  const compact = value => value >= 1000000 ? `$${(value/1000000).toFixed(2)}M` : value >= 1000 ? `$${(value/1000).toFixed(value%1000?1:0)}K` : money(value);
  const pct = value => `${Math.round(value*10)/10}%`;
  const attr = (action,value='') => `data-track="${action}" data-value="${esc(value)}"`;
  window.SproutsPartnerTracking = {create(ctx) {
    const {state,persist,companyMark,icon,metric,badge,select,openDialog,closeDialog,renderHost} = ctx;
    const filters = {industry:'all',country:'all',size:'all'};
    let partnerId = '', status = 'All', query = '', page = 1, root, chat, chatAccountId, chatPartnerId, picker, pickerTrigger, pickerCleanup;
    const drafts = new Map();
    let detailView='tracking',activityQuery='',activityPage=1,filtersOpen=false;
    const selected = new Set();
    const p = () => state.partners.find(p=>p.id===partnerId);
    const all = () => T.accounts(state,partnerId);
    const rows = () => T.cohort(all(),filters);
    const button = (label,action,value='',cls='ghost',ico='') => `<button type="button" class="btn ${cls}" ${attr(action,value)}>${ico?icon(ico):''}${label}</button>`;
    const iconButton = (label,action,value='',ico='x') => `<button type="button" class="ptn-icon-button" aria-label="${esc(label)}" title="${esc(label)}" ${attr(action,value)}>${icon(ico)}</button>`;
    const statusBadge = value => badge(value,value==='Won'?'positive':value==='Lost'?'negative':value==='Meeting set'||value==='Interested'?'blue':'');
    const reset = () => {Object.assign(filters,{industry:'all',country:'all',size:'all'});status='All';query='';page=1;selected.clear();detailView='tracking';activityQuery='';activityPage=1;filtersOpen=false;};
    function closePartnerPicker(restore=false) {
      const trigger=pickerTrigger;
      pickerCleanup?.();pickerCleanup=null;picker?.remove();picker=null;pickerTrigger=null;
      trigger?.setAttribute('aria-expanded','false');
      if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});
    }
    function renderPartnerOptions(search='') {
      const q=search.trim().toLowerCase(),matches=state.partners.filter(p=>`${p.name} ${p.domain}`.toLowerCase().includes(q));
      const current=matches.find(p=>p.id===partnerId),others=matches.filter(p=>p.id!==partnerId).sort((a,b)=>a.name.localeCompare(b.name));
      const option=p=>`<button type="button" class="pop-item ptn-company-option ${p.id===partnerId?'on':''}" role="option" aria-selected="${p.id===partnerId}" ${attr('pick-partner',p.id)}>${companyMark(p,true)}<strong>${esc(p.name)}</strong><small>${esc(p.domain)}</small>${p.id===partnerId?icon('check'):''}</button>`;
      picker.querySelector('.ptn-company-picker-results').innerHTML=`<div role="listbox" aria-label="Partners" id="ptk-partner-options">${current?`<div class="pop-head">Current partner</div>${option(current)}`:''}${others.length?`<div class="pop-head ${current?'ptn-company-other-label':''}">Other partners</div>${others.map(option).join('')}`:''}</div>${!matches.length?'<p class="ptn-company-picker-empty" role="status">No partners found.</p>':''}`;
    }
    function openPartnerPicker(trigger) {
      if(picker){closePartnerPicker(true);return;}
      window.closePop?.();
      picker=document.createElement('div');picker.className='pop pai-component-menu ptn-company-picker ptk-partner-picker';picker.setAttribute('popover','manual');
      picker.innerHTML=`<label class="ptn-search ptn-company-picker-search">${icon('search')}<input type="search" aria-label="Search partners" aria-controls="ptk-partner-options" placeholder="Search partners…" autocomplete="off"></label><div class="ptn-company-picker-results"></div><footer>Select a partner to view their account activity.</footer>`;
      document.body.append(picker);pickerTrigger=trigger;renderPartnerOptions();picker.showPopover();
      const rect=trigger.getBoundingClientRect(),width=Math.min(390,innerWidth-24);
      picker.style.width=width+'px';picker.style.left=Math.max(12,Math.min(rect.left,innerWidth-width-12))+'px';
      picker.style.top=Math.max(12,Math.min(rect.bottom+8,innerHeight-picker.offsetHeight-12))+'px';
      trigger.setAttribute('aria-expanded','true');
      const outside=e=>{if(!picker?.contains(e.target)&&!trigger.contains(e.target))closePartnerPicker();};
      const resize=()=>closePartnerPicker();
      document.addEventListener('pointerdown',outside,true);window.addEventListener('resize',resize);
      pickerCleanup=()=>{document.removeEventListener('pointerdown',outside,true);window.removeEventListener('resize',resize);};
      picker.querySelector('input').addEventListener('input',e=>renderPartnerOptions(e.target.value));
      picker.addEventListener('keydown',e=>{
        if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();e.stopPropagation();closePartnerPicker(true);return;}
        const options=[...picker.querySelectorAll('[role="option"]')],index=options.indexOf(document.activeElement);
        if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&options.length){
          if(e.target.tagName==='INPUT'&&!['ArrowDown','ArrowUp'].includes(e.key))return;
          e.preventDefault();options[e.key==='Home'?0:e.key==='End'?options.length-1:index<0?(e.key==='ArrowDown'?0:options.length-1):(index+(e.key==='ArrowDown'?1:options.length-1))%options.length].focus();
        }
      });
      picker.querySelector('input').focus({preventScroll:true});
    }
    function syncRoute() {
      const id = new URLSearchParams(location.search).get('partner');
      const next = state.partners.some(p=>p.id===id) ? id : '';
      if (next !== partnerId) {closePartnerPicker();partnerId=next;reset();if(chat?.open)closeDialog(chat);}
    }
    function navigate(id) {
      closePartnerPicker();
      if(chat?.open)closeDialog(chat);
      const url = new URL(location.href);
      if(id)url.searchParams.set('partner',id);else url.searchParams.delete('partner');
      url.searchParams.set('partners','partners');
      history.pushState({},'',url);partnerId=id;reset();renderHost();
      root?.querySelector('.ptk-scroll')?.scrollTo({top:0});
      root?.querySelector(id?'h1':'button[data-ptn="partner-detail"]')?.focus({preventScroll:true});
    }
    function updated(a) {
      if(!a.touched)return `<span class="${a.stale?'ptk-stale':'ptn-cell-sub'}">${!a.assignedDays?'No update yet':`No update in ${a.assignedDays} ${a.assignedDays===1?'day':'days'}`}</span>`;
      return `<span class="ptk-update">${a.updateDays===0?'Today':a.updateDays===1?'Yesterday':`${a.updateDays} days ago`}<small>by ${esc(p().name)}</small></span>`;
    }
    function activityMarkup(events) {
      activityPage=Math.min(activityPage,Math.max(1,Math.ceil(events.length/20)));
      return `<section class="tablecard ptn-table ptk-activity" id="ptk-activity-panel" role="tabpanel" aria-label="Partner enrichment activity" ${detailView==='activity'?'':'hidden'}><div class="ptk-card-head"><div><h2>Enrichment activity</h2><p>Email and phone number enrichment for this partner’s accounts.</p></div><label class="ptn-search">${icon('search')}<input id="ptk-activity-search" aria-label="Search enrichment activity" placeholder="Search activity" data-track-input="activity-search" value="${esc(activityQuery)}"></label></div><div class="tscroll"><table class="grid ptk-activity-table" data-column-dnd="off"><thead><tr><th>Account</th><th>Activity</th><th>Emails</th><th>Phone numbers</th><th>By</th><th>When</th></tr></thead><tbody>${events.slice((activityPage-1)*20,activityPage*20).map(event=>`<tr><td><div class="ptn-identity">${companyMark(event.account)}<span><strong>${esc(event.account.name)}</strong><small>${esc(event.account.domain)}</small></span></div></td><td>${badge('Enriched','positive','check')}</td><td>${n(event.emails)}</td><td>${n(event.phones)}</td><td>${esc(event.actor)}</td><td><span class="ptk-update">${new Date(event.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}<small>${new Date(event.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</small></span></td></tr>`).join('')}</tbody></table>${!events.length?`<div class="ptn-empty">${icon('clock')}<h3>No enrichment activity</h3><p>Completed enrichments for this partner will appear here.</p></div>`:''}</div><footer class="ptn-footer"><span>${events.length?`${(activityPage-1)*20+1}–${Math.min(activityPage*20,events.length)} of ${n(events.length)}`:'0'} activities</span><div class="ptn-pagination"><span>${activityPage} / ${Math.max(1,Math.ceil(events.length/20))}</span><button type="button" class="ptn-icon-button" aria-label="Previous activity page" ${attr('activity-page',-1)} ${activityPage===1?'disabled':''}>${icon('chevL')}</button><button type="button" class="ptn-icon-button" aria-label="Next activity page" ${attr('activity-page',1)} ${activityPage*20>=events.length?'disabled':''}>${icon('chevR')}</button></div></footer></section>`;
    }
    function filterPanelMarkup(portfolio,cohort) {
      const definitions=[
        ['industry','Industry','building','All industries',[...new Set(portfolio.map(a=>a.industry).filter(Boolean))].sort()],
        ['country','HQ country','mappin','All countries',[...new Set(portfolio.map(a=>a.country))].sort()],
        ['size','Headcount','users','All headcounts',[...T.BANDS,...(portfolio.some(a=>a.size==='Unknown')?['Unknown']:[])]]
      ];
      const applied=definitions.filter(([key])=>filters[key]!=='all');
      return `<aside class="filrail ptk-filter-panel" id="ptk-filters" aria-labelledby="ptk-filter-title" ${filtersOpen?'':'hidden'}><header class="fr-tabs"><h2 class="fr-tab on" id="ptk-filter-title" tabindex="-1">Filters</h2>${iconButton('Close filters','toggle-filters','','chevL')}</header><div class="fr-body"><div class="fr-count"><div class="big num">${applied.length?`${n(cohort.length)} ${cohort.length===1?'match':'matches'}`:'Nothing narrowed yet'}</div><div class="sub">${applied.length?`${applied.length} ${applied.length===1?'filter':'filters'} · in this partner’s accounts`:'Add a filter to narrow the list'}</div></div>${applied.length?`<section class="fr-sec"><div class="ptk-applied-head"><span class="lbl">Applied</span><button type="button" class="sr-link" ${attr('clear-filters')}>Clear all</button></div><div class="fr-chips">${applied.map(([key,label])=>`<span class="fchip"><span>${esc(label)} is <b>${esc(filters[key])}</b></span><button type="button" class="x" aria-label="Remove ${esc(label)} filter" ${attr('remove-filter',key)}>${icon('x')}</button></span>`).join('')}</div></section>`:''}<section class="fr-sec ptk-filter-fields"><span class="lbl">Filter accounts</span>${definitions.map(([key,label,ico,allLabel,options])=>`<label class="ptk-filter-field"><span>${icon(ico)}${label}</span>${select(label,'tracking-'+key,filters[key],[['all',allLabel],...options.map(value=>[value,value])])}</label>`).join('')}</section></div></aside>`;
    }
    function render(target) {
      root=target;
      const active=document.activeElement, focusId=root.contains(active)?active.id:'', start=active.selectionStart, end=active.selectionEnd;
      const scroll=root.querySelector('.ptk-scroll')?.scrollTop||0;
      const xScroll=root.querySelector('[data-scroll="tracking-followups"]')?.scrollLeft||0;
      const filterScroll=root.querySelector('.ptk-filter-panel .fr-body')?.scrollTop||0;
      const partner=p();if(!partner)return;
      const portfolio=all(),cohort=rows(),stats=T.summary(cohort),visible=T.followups(cohort,status,query),events=T.enrichmentActivity(state,partnerId,filters,activityQuery);
      const allocatedIds=new Set(portfolio.map(a=>a.id));
      selected.forEach(id=>{if(!allocatedIds.has(id))selected.delete(id);});
      page=Math.min(page,Math.max(1,Math.ceil(visible.length/20)));
      const pageRows=visible.slice((page-1)*20,page*20),selectedOnPage=pageRows.filter(a=>selected.has(a.id)).length;
      const activeFilters=Object.values(filters).filter(value=>value!=='all').length;
      const counts=Object.fromEntries(['All','Untouched 30+ days',...T.STATUSES].map(s=>[s,T.followups(cohort,s).length]));
      root.innerHTML=`<div id="partner-tracking"><header class="ptn-head ptk-head"><div class="ptk-heading"><nav class="crumb ptk-breadcrumb" aria-label="Breadcrumb"><button type="button" class="ent" ${attr('back')}>${icon('partner')}Partners</button>${icon('chevR')}<button type="button" class="qchip ptk-partner-switcher" aria-label="Switch partner from ${esc(partner.name)}" aria-haspopup="listbox" aria-expanded="false" ${attr('partner-picker')}>${companyMark(partner,true)}<span class="qtxt">${esc(partner.name)}</span>${icon('chevD')}</button></nav><div class="ptk-partner-title">${companyMark(partner)}<div><div class="ptn-title-line"><h1 tabindex="-1">${esc(partner.name)}</h1>${badge(partner.status,partner.status==='Active'?'blue':'',partner.status==='Active'?'check':'mail')}</div><p>${esc(partner.domain)}<span>·</span>${esc(partner.contact||'Partner team')}</p></div></div></div>${button('Partner settings','settings',partner.id,'ghost','settings')}</header>
        <div class="ptk-viewbar"><nav class="seg ptk-view-tabs" role="tablist" aria-label="Partner detail views">${[['tracking','Tracking','pulse'],['activity','Activity','clock']].map(([id,label,ico])=>`<button type="button" id="ptk-tab-${id}" role="tab" aria-selected="${detailView===id}" aria-controls="ptk-${id}-panel" tabindex="${detailView===id?0:-1}" class="${detailView===id?'on':''}" ${attr('view',id)}>${icon(ico)}${label}</button>`).join('')}</nav><span class="ptk-account-count">Showing <strong>${n(cohort.length)}</strong> of ${n(portfolio.length)} accounts</span><button type="button" class="tool ptk-filter-toggle ${filtersOpen||activeFilters?'on':''}" id="ptk-filter-toggle" aria-expanded="${filtersOpen}" aria-controls="ptk-filters" ${attr('toggle-filters')}>${icon('filter')}Filter${activeFilters?`<span class="badge num">${activeFilters}</span>`:''}</button></div>
        <div class="ptk-workspace ${filtersOpen?'has-filters':''}">${filterPanelMarkup(portfolio,cohort)}<div class="ptk-scroll"><div class="ptk-body"><div class="ptn-summary cpo-metric-summary ptk-summary" aria-label="Partner tracking metrics">${metric('Accounts allocated',n(stats.allocated),'Accounts shared with this partner','accountsAllocated')}${metric('Touched',pct(stats.touchedPct),`${n(stats.touched)} ${stats.touched===1?'account':'accounts'} · ${n(stats.stale)} untouched 30+ days`,'pulse')}${metric('Meetings',n(stats.meetings),`${pct(stats.meetingsPct)} of allocated accounts`,'cal')}${metric('Expected pipeline',compact(stats.pipeline),'Meeting set or interest shown · USD','trend','positive')}${metric('Won',n(stats.won),`${compact(stats.wonValue)} in closed deals · USD`,'check','positive')}</div>
        <section class="tablecard ptn-table ptk-followups" id="ptk-tracking-panel" role="tabpanel" aria-labelledby="ptk-followup-title" ${detailView==='tracking'?'':'hidden'}><div class="ptk-card-head"><div><h2 id="ptk-followup-title">Follow-ups</h2><p>Updates from ${esc(partner.name)}. Open a conversation beside any company to discuss the account.</p></div><div class="ptn-actions ptk-followup-actions">${selected.size?button(`Reassign (${n(selected.size)})`,'reassign-selected','','ghost','partner'):''}${button('Export CSV','export','','ghost','export')}</div></div><div class="ptk-followup-tools"><label class="ptk-status-filter"><span>Status</span>${select('Follow-up status','tracking-status',status,['All','Untouched 30+ days',...T.STATUSES].map(s=>[s,`${s==='All'?'All statuses':s} · ${n(counts[s])}`]))}</label><label class="ptn-search">${icon('search')}<input id="ptk-search" aria-label="Search follow-up accounts" placeholder="Search accounts" value="${esc(query)}" data-track-input="search"></label></div><div class="tscroll" data-scroll="tracking-followups"><table class="grid ptk-followup-table" data-column-dnd="off"><thead><tr><th class="ptn-check-cell ptk-select-cell"><input type="checkbox" class="ptn-check" id="ptk-select-page" aria-label="Select follow-up accounts on this page" data-track-change="select-page" ${pageRows.length&&selectedOnPage===pageRows.length?'checked':''} ${!pageRows.length?'disabled':''}></th><th>Account</th><th>Company size</th><th>Priority</th><th>Signals</th><th>Intent</th><th>Status</th><th>Expected pipeline</th><th>Deal value</th><th>Last update</th><th>Reallocate</th></tr></thead><tbody>${pageRows.map(a=>`<tr class="${selected.has(a.id)?'sel':''}"><td class="ptn-check-cell ptk-select-cell"><input type="checkbox" class="ptn-check" id="ptk-select-${esc(a.id)}" aria-label="Select ${esc(a.name)}" value="${esc(a.id)}" data-track-change="select-account" ${selected.has(a.id)?'checked':''}></td><td><div class="ptk-account-cell"><div class="ptn-identity">${companyMark(a)}<span><strong title="${esc(a.name)}">${esc(a.name)}</strong><small>${esc(a.domain)}</small></span></div><button type="button" class="ptk-chat-trigger" ${attr('chat',a.id)} aria-label="Open conversation about ${esc(a.name)}" title="Conversation about ${esc(a.name)}">${icon('message')}<span>${n(T.thread(state,partnerId,a.id).length)}</span></button></div></td><td>${esc(a.size)}</td><td>${badge(a.priority||a.tier,(a.priority||a.tier)==='P0'?'blue':'')}</td><td><button type="button" class="ptn-signal-cell" aria-label="View ${esc(a.name)} signals" ${attr('account-signals',a.id)}>${ctx.signalMeter(a)}</button></td><td><span class="ptn-number">${a.intent||'—'}</span></td><td>${statusBadge(a.status)}</td><td class="ptk-deal">${a.expectedPipeline?money(a.expectedPipeline):'<span class="ptn-cell-sub">—</span>'}</td><td class="ptk-deal">${a.deal?money(a.deal):'<span class="ptn-cell-sub">—</span>'}</td><td>${updated(a)}</td><td><button type="button" class="ptk-row-reallocate" aria-label="Reallocate ${esc(a.name)}" ${attr('reallocate-account',a.id)}>${icon('partner')}Reallocate</button></td></tr>`).join('')}</tbody></table>${!visible.length?`<div class="ptn-empty">${icon('search')}<h3>${portfolio.length?'No accounts match these filters':'No allocated accounts yet'}</h3><p>${portfolio.length?'Try another status, company size, or search.':'Tracking will appear when accounts are allocated to this partner.'}</p>${portfolio.length?button('Show all accounts','clear'):''}</div>`:''}</div><footer class="ptn-footer"><span>${visible.length?`${(page-1)*20+1}–${Math.min(page*20,visible.length)} of ${n(visible.length)}`:'0'} accounts</span><div class="ptn-pagination"><span>20 rows per page</span><span>${page} / ${Math.max(1,Math.ceil(visible.length/20))}</span><button type="button" class="ptn-icon-button" aria-label="Previous follow-ups page" ${attr('page',-1)} ${page===1?'disabled':''}>${icon('chevL')}</button><button type="button" class="ptn-icon-button" aria-label="Next follow-ups page" ${attr('page',1)} ${page*20>=visible.length?'disabled':''}>${icon('chevR')}</button></div></footer></section>${activityMarkup(events)}<p class="ptk-prototype-note">Sample partner activity · Notes and account allocations are saved in this browser.</p></div></div></div></div>`;
      root.querySelector('#ptk-select-page').indeterminate=selectedOnPage>0&&selectedOnPage<pageRows.length;
      root.querySelector('.ptk-scroll').scrollTop=scroll;
      root.querySelector('.ptk-filter-panel .fr-body').scrollTop=filterScroll;
      root.querySelector('[data-scroll="tracking-followups"]').scrollLeft=xScroll;
      if(focusId){const el=document.getElementById(focusId);el?.focus({preventScroll:true});if(start!=null)el?.setSelectionRange?.(start,end);}
    }
    function renderChat(focus=false) {
      const a=T.accounts(state,chatPartnerId).find(a=>a.id===chatAccountId),partner=state.partners.find(p=>p.id===chatPartnerId);
      if(!a||!partner){closeDialog(chat);return;}
      const thread=T.thread(state,chatPartnerId,a.id),draft=drafts.get(T.key(chatPartnerId,a.id))||'';
      chat.setAttribute('aria-label',`${a.name} conversation with ${partner.name}`);
      chat.innerHTML=`<header class="ptn-dialog-head ptk-chat-head"><h2>${icon('message')}<span>HP × ${esc(partner.name)} conversation</span></h2>${iconButton('Close conversation','close-chat')}</header><div class="ptk-chat-account"><div class="ptn-identity">${companyMark(a)}<span><strong>${esc(a.name)}</strong><small>${esc(a.domain)}</small></span></div>${statusBadge(a.status)}</div><div class="ptk-chat-context"><div><span>Expected pipeline</span><strong>${a.expectedPipeline?money(a.expectedPipeline):'—'}</strong></div><div><span>Deal value</span><strong>${a.deal?money(a.deal):'—'}</strong></div></div><div class="ptk-messages" role="log" aria-label="Company conversation" aria-live="polite">${thread.map((note,i)=>{
        const day=new Date(note.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),previous=i?new Date(thread[i-1].at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
        return `${day!==previous?`<div class="ptk-message-date">${day}</div>`:''}<article class="ptk-message ${note.author==='you'?'is-you':'is-partner'}"><img class="ptk-person-avatar" src="${esc(note.author==='you'?(document.querySelector('.nv-user .nv-avatar img')?.getAttribute('src')||'assets/avatars/arun-nair.png'):(partner.photo||'assets/avatars/hana-sato.png'))}" alt="${esc(note.author==='you'?'Your profile photo':note.name+' profile photo')}"><div class="ptk-message-content"><div class="ptk-message-author"><strong>${esc(note.name)}</strong>${note.author==='partner'?`<span>${esc(partner.name)}</span>`:''}<time datetime="${esc(note.at)}">${new Date(note.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</time></div><p>${esc(note.text)}</p></div></article>`;
      }).join('')}</div><form class="ptk-composer" data-track-form="note"><textarea id="ptk-note" aria-label="Write a note about this account" placeholder="Write a note about this account…" rows="3" maxlength="4000" data-track-input="note">${esc(draft)}</textarea><div><span>⌘ / Ctrl + Enter to send</span><button type="submit" class="btn primary" ${draft.trim()?'':'disabled'}>${icon('send')}Send note</button></div><p class="ptk-chat-error" role="alert"></p></form>`;
      const log=chat.querySelector('.ptk-messages');log.scrollTop=log.scrollHeight;
      if(focus)chat.querySelector('#ptk-note').focus();
    }
    function openChat(id) {
      const account=state.accounts.find(a=>a.id===id&&a.partnerId);
      if(!account)return;
      chatAccountId=id;chatPartnerId=account.partnerId;
      chat=openDialog('Account conversation','','','','ptk-chat-drawer');renderChat();
      chat.querySelector('[data-track="close-chat"]').focus();
      chat.addEventListener('close',()=>{const current=ctx.getRoot();[...current.querySelectorAll('[data-track="chat"],[data-ptn="account-notes"]')].find(el=>el.dataset.value===id)?.focus({preventScroll:true});},{once:true});
      chat.addEventListener('click',e=>{if(e.target!==chat)return;const r=chat.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)closeDialog(chat);});
    }
    function sendNote() {
      const field=chat.querySelector('#ptk-note');
      try {T.addNote(state,chatPartnerId,chatAccountId,field.value);drafts.delete(T.key(chatPartnerId,chatAccountId));persist();ctx.refreshHost();renderChat(true);}
      catch(error){chat.querySelector('.ptk-chat-error').textContent=error.message;}
    }
    function exportRows() {
      const list=T.followups(rows(),status,query),quote=value=>`"${String(value??'').replace(/"/g,'""')}"`;
      const text=[['Account','Domain','HQ country','Company size','Priority','Signals','Intent','Status','Expected pipeline (USD)','Deal value (USD)','Last update'],...list.map(a=>[a.name,a.domain,a.country,a.size,a.priority||a.tier,`${a.signals}/${a.signalTotal}`,a.intent,a.status,a.expectedPipeline,a.status==='Won'?a.deal:'',a.updatedAt||''])].map(row=>row.map(quote).join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8;'})),link=document.createElement('a');link.href=url;link.download=`${p().name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-follow-ups.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    document.addEventListener('click',event=>{
      const el=event.target.closest('[data-track]');if(!el||el.disabled)return;
      const action=el.dataset.track,value=el.dataset.value;
      if(action==='back')navigate('');
      else if(action==='view'){detailView=value;render(root);}
      else if(action==='toggle-filters'){
        filtersOpen=!filtersOpen;window.SproutsDialerSelect?.close();render(root);
        root.querySelector(filtersOpen?'#ptk-filter-title':'#ptk-filter-toggle')?.focus({preventScroll:true});
      }
      else if(action==='clear-filters'||action==='remove-filter'){
        if(action==='clear-filters')Object.assign(filters,{industry:'all',country:'all',size:'all'});else if(value in filters)filters[value]='all';
        selected.clear();page=1;activityPage=1;render(root);
      }
      else if(action==='activity-page'){activityPage+=Number(value);render(root);}
      else if(action==='account-signals')ctx.openAccountSignals(value);
      else if(action==='settings')ctx.openSettings(value);
      else if(action==='chat')openChat(value);
      else if(action==='close-chat')closeDialog(chat);
      else if(action==='page'){page+=Number(value);render(root);root.querySelector('#ptk-followup-title').scrollIntoView({block:'start'});}
      else if(action==='clear'){reset();render(root);}
      else if(action==='export')exportRows();
      else if(action==='partner-picker')openPartnerPicker(el);
      else if(action==='pick-partner')navigate(value);
      else if(action==='reallocate-account')ctx.openReallocation(value,el);
      else if(action==='reassign-selected'&&selected.size)ctx.openReallocation([...selected],el);
    });
    document.addEventListener('change',event=>{
      const action=event.target.dataset.trackChange;
      if(action==='select-account'){
        if(!all().some(a=>a.id===event.target.value))return;
        if(event.target.checked)selected.add(event.target.value);else selected.delete(event.target.value);
        render(root);return;
      }
      if(action==='select-page'){
        T.followups(rows(),status,query).slice((page-1)*20,page*20).forEach(a=>{if(event.target.checked)selected.add(a.id);else selected.delete(a.id);});
        render(root);return;
      }
      const key=event.target.dataset.ptnChange;if(!key?.startsWith('tracking-'))return;
      if(key==='tracking-status')status=event.target.value;else filters[key.slice(9)]=event.target.value;
      selected.clear();page=1;activityPage=1;render(root);
    });
    document.addEventListener('input',event=>{
      if(event.target.dataset.trackInput==='search'){query=event.target.value;selected.clear();page=1;render(root);}
      if(event.target.dataset.trackInput==='activity-search'){activityQuery=event.target.value;activityPage=1;render(root);}
      if(event.target.dataset.trackInput==='note'){drafts.set(T.key(chatPartnerId,chatAccountId),event.target.value);chat.querySelector('button[type="submit"]').disabled=!event.target.value.trim();}
    });
    document.addEventListener('submit',event=>{if(event.target.dataset.trackForm!=='note')return;event.preventDefault();sendNote();});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&filtersOpen&&event.target.closest('.ptk-filter-panel')){event.preventDefault();event.stopPropagation();filtersOpen=false;render(root);root.querySelector('#ptk-filter-toggle')?.focus({preventScroll:true});return;}const tab=event.target.closest('.ptk-view-tabs [role="tab"]');if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();event.stopPropagation();detailView=event.key==='Home'?'tracking':event.key==='End'?'activity':detailView==='tracking'?'activity':'tracking';render(root);root.querySelector('#ptk-tab-'+detailView)?.focus();return;}if(event.target.id==='ptk-note'&&event.key==='Enter'&&(event.metaKey||event.ctrlKey)){event.preventDefault();sendNote();}});
    syncRoute();
    return {render,syncRoute,open:navigate,openConversation:openChat,isOpen:()=>!!partnerId};
  }};
})();
