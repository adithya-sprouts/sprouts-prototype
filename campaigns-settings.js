/* Campaign settings presentation. State and event handling remain in campaigns-v2.js. */
(() => {
  'use strict';
  const openByCampaign = new Map();
  const activeByCampaign = new Map();
  const categories = [
    ['details', 'General', 'settings', 'Campaign name, ownership and goal.'],
    ['senders', 'Senders', 'mail', 'Choose the accounts this campaign can send from.'],
    ['delivery', 'Schedule & delivery', 'clock', 'Set when and how many new contacts can enter the campaign.'],
    ['advanced', 'Tracking & protection', 'roleShield', 'Manage delivery limits, tracking and when outreach should stop.'],
    ['voice', 'Writing voice', 'edit', 'Set the default tone for generated messages.']
  ];
  function activate(workspace, id, focus = false) {
    if (!categories.some(([category]) => category === id)) return;
    activeByCampaign.set(workspace.dataset.campaign, id);
    workspace.querySelectorAll('[data-settings-category]').forEach(button => {
      const selected = button.dataset.settingsCategory === id;
      button.setAttribute('aria-current', selected ? 'true' : 'false');
      button.classList.toggle('on', selected);
      if (selected && focus) button.focus({preventScroll:true});
    });
    workspace.querySelectorAll('[data-settings-panel]').forEach(panel => {
      panel.hidden = panel.dataset.settingsPanel !== id;
    });
    workspace.closest('.cp-main')?.scrollTo({top:0});
  }
  function showField(field) {
    const panel = field.closest('[data-settings-panel]');
    if (panel) activate(panel.closest('.cp-settings-workspace'), panel.dataset.settingsPanel);
  }
  function filterSenders(input) {
    if (!input.matches('[data-settings-sender-search]')) return false;
    const query = input.value.trim().toLowerCase();
    const list = input.closest('.cp-settings-disclosure-body');
    let shown = 0;
    list.querySelectorAll('[data-settings-sender]').forEach(row => {
      row.hidden = !row.dataset.settingsSender.includes(query);
      if (!row.hidden) shown += 1;
    });
    list.querySelector('[data-settings-senders-empty]').hidden = shown !== 0;
    return true;
  }
  function deliveryIssues(s,options={}){
    if(options.includeEnrollment!==false&&(!Number.isInteger(Number(s.daily))||Number(s.daily)<1||Number(s.daily)>1000))return {field:'daily',message:'Enter a daily limit between 1 and 1,000.'};
    if(!s.days?.length||s.days.some(d=>!['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].includes(d)))return {field:'days',message:'Choose at least one sending day.'};
    if(!['Recipient timezone','Sender timezone','UTC',...window.SproutsCampaignSettingsModel.countries.flatMap(country=>country.zones)].includes(s.timezone))return {field:'timezone',message:'Choose a timezone.'};
    const valid=t=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t||'');
    if(!valid(s.start))return {field:'start',message:'Enter a valid start time.'};
    if(!(valid(s.end)||s.end==='24:00')||s.end<=s.start)return {field:'end',message:'End time must be after start time.'};
    return null;
  }
  function renderDelivery(c,deps,options={}){
    const {E,icon,input,select,editable}=deps,s=c.settings,dis=editable(c)?'':'disabled';
    const attr=key=>`${options.fieldAttribute||'data-setting'}="${key}" ${dis}`;
    const row=(label,control)=>`<div class="st-setting-row cp-setting-row"><div class="cp-setting-row-label"><strong>${E(label)}</strong></div><div class="cp-setting-row-control">${control}</div></div>`;
    const section=(title,glyph,body,tone='email')=>`<section class="st-group cp-account-group"><header class="st-group-title"><span class="cp-channel-icon" data-tone="${tone}" aria-hidden="true">${icon(glyph)}</span><h3>${E(title)}</h3></header>${body}</section>`;
    const shared=window.SproutsCampaignSettingsModel,review=window.SproutsCampaignReview;
    const schedules=deps.db?.channelSettings?.schedules||[],chosen=review.resolveSchedule(s,schedules),saved=schedules.some(schedule=>schedule.id===s.scheduleId);
    const country=shared.countries.find(country=>country.code===chosen.country)||shared.countries[0];
    const picker=row('Schedule',select('Schedule',saved?s.scheduleId:'custom',[...schedules.map(schedule=>[schedule.id,schedule.name]),['custom','Custom schedule (this campaign only)']],'data-campaign-schedule '+dis));
    const summary=`<div class="cp-saved-schedule"><div class="cp-saved-schedule-head"><div><strong>${E(chosen.name)}</strong><small>${E(country.name)} · ${E(chosen.timezone.replaceAll('_',' '))}</small></div><button type="button" class="btn ghost sm" data-cp="edit-saved-schedule" data-id="${E(chosen.id)}">Edit in Settings</button></div><div class="cp-saved-schedule-week">${chosen.windows.map(w=>`<div data-on="${w.enabled}"><b>${w.day}</b><small>${w.enabled?E(w.from+'–'+w.to):'Off'}</small></div>`).join('')}</div></div>`;
    const custom=saved?'':`<div class="cp-campaign-custom"><div class="cp-fields">${select('Country',chosen.country,shared.countries.map(country=>[country.code,country.name]),'data-campaign-custom="country" '+dis)}${select('Time zone',chosen.timezone,[...new Set([...country.zones,chosen.timezone])].map(zone=>[zone,shared.timezoneLabel(zone)]),'data-campaign-custom="timezone" '+dis)}</div>${window.SproutsScheduleGrid.render(chosen.windows,{E,checkbox:deps.checkbox})}<div class="cp-stack" style="margin-top:18px">${deps.checkbox?.("Use the contact's time zone if known",chosen.contactTimezone,'data-campaign-custom="contactTimezone" '+dis)||''}${deps.checkbox?.('Skip public holidays',chosen.skipHolidays,'data-campaign-custom="skipHolidays" '+dis)||''}</div></div>`;
    return (options.includeEnrollment===false?'':section('Enrollment','users',row('New contacts per day',input('New contacts per day',s.daily,attr('daily')+' min="1" max="1000" required','number'))))+
      section('Sending window','clock',picker+(saved?summary:custom),'rules');
  }
  function render(c, deps) {
    const { E, icon, btn, input, select, checkbox, status, db, editable, campaignOwner, owners, ownerLabel, seats } = deps;
    const s=c.settings,dis=editable(c)?'':'disabled',attr=key=>`data-setting="${key}" ${dis}`;
    const previous=typeof document!=='undefined'?document.querySelector('.cp-settings-workspace'):null;
    if(previous?.dataset.campaign===String(c.id))openByCampaign.set(c.id,new Map([...previous.querySelectorAll('[data-settings-disclosure]')].map(el=>[el.dataset.settingsDisclosure,el.open])));
    const opened=openByCampaign.get(c.id)||new Map();
    const fields=html=>`<div class="cp-settings-fields">${html}</div>`;
    const row = (label, control) => `<div class="st-setting-row cp-setting-row"><div class="cp-setting-row-label"><strong>${E(label)}</strong></div><div class="cp-setting-row-control">${control}</div></div>`;
    const checks = items => items.map(([key,label])=>`<div class="st-setting-row cp-setting-toggle-row">${checkbox(label,s[key],attr(key))}</div>`).join('');
    const group=(title,html)=>`<div class="cp-settings-group"><h3>${title}</h3>${html}</div>`;
    const section = (title,glyph,body,tone='email') => `<section class="st-group cp-account-group"><header class="st-group-title">
      <span class="cp-channel-icon" data-tone="${tone}" aria-hidden="true">${icon(glyph)}</span><h3>${E(title)}</h3></header>${body}</section>`;
    const disclosure=(id,title,summary,body)=>`<details class="cp-settings-disclosure" data-settings-disclosure="${id}" ${opened.get(id)?'open':''}><summary><span><strong>${E(title)}</strong><small>${E(summary)}</small></span><span class="cp-settings-chevron" aria-hidden="true">${icon('chevD','ic sm')}</span></summary><div class="cp-settings-disclosure-body">${body}</div></details>`;
    const selected=db.mailboxes.filter(m=>s.pool.includes(m.id));
    const senderSearch = previous?.dataset.campaign === String(c.id)
      ? previous.querySelector('[data-settings-sender-search]')?.value || '' : '';
    const query = senderSearch.trim().toLowerCase();
    const accounts=`${input('Search email accounts',senderSearch,'data-settings-sender-search','search')}<div class="cp-settings-mailboxes">${db.mailboxes.map(m=>`<div class="cp-settings-mailbox" data-settings-sender="${E(m.email.toLowerCase())}" ${m.email.toLowerCase().includes(query)?'':'hidden'}>${checkbox(m.email,s.pool.includes(m.id),`data-mailbox="${E(m.id)}" ${dis}`)}<div class="cp-settings-mailbox-meta">${status(m.status)}<span>${E(m.cap)}/day</span>${m.dns?'':'<span>DNS needs attention</span>'}</div></div>`).join('')}<p class="cp-sub" data-settings-senders-empty ${db.mailboxes.some(m=>m.email.toLowerCase().includes(query))?'hidden':''}>No matching mailboxes.</p></div>`;
    const selectedAccounts=selected.length?`<div class="cp-settings-selected">${selected.map(m=>`<div class="cp-settings-selected-row"><span class="cp-sender-email" tabindex="0" aria-describedby="cpSenderDetails-${E(m.id)}"><strong>${E(m.email)}</strong><span class="cp-sender-tooltip" role="tooltip" id="cpSenderDetails-${E(m.id)}"><strong>${E(m.email)}</strong><span class="cp-sender-tooltip-row"><span>Daily limit</span><b>${E(m.cap)}/day</b></span><span class="cp-sender-tooltip-row"><span>DNS status</span><b class="${m.dns?'is-pass':'is-fail'}">${m.dns?'Verified':'Needs attention'}</b></span></span></span>${status(m.status)}<span>${E(m.cap)}/day</span></div>`).join('')}</div>`:'<p class="cp-settings-hint cp-settings-scope">No email accounts selected.</p>';
    const rotation=fields(select('Mailbox rotation',s.rotation,['Round-robin','Weighted by health','Account owner'],attr('rotation'))+select('Maximum domain share',s.domainShare||'No limit',['50%','35%','No limit'],attr('domainShare')))+checkbox('Match email providers when known',s.providerMatch===true,attr('providerMatch'))+'<p class="cp-settings-hint cp-settings-scope">New contacts follow this rotation. Existing assignments keep their selected sender.</p>'+(s.rotation==='Account owner'?'<p class="cp-settings-hint cp-settings-scope">Matches the contact’s owner to an eligible account when available; otherwise uses another eligible account. Campaign ownership is separate.</p>':'')+(s.rotation==='Weighted by health'?group('Sender weights',fields(s.pool.map(id=>input((db.mailboxes.find(m=>m.id===id)?.email||id)+' weight',s.weights[id]??1,`data-weight="${E(id)}" ${dis} min="1" max="100"`,'number')).join(''))):'');
    const linkedinSeats = `<div class="cp-settings-group">
      <div class="cp-senders-intro">
        <h3>LinkedIn seats</h3>
        <button type="button" class="cp-senders-health-link" data-cp="linkedin-seats">
          ${icon('li')}<span>Manage LinkedIn seats</span>${icon('chevR')}
        </button>
      </div>
      <div class="cp-seat-options" role="group" aria-label="LinkedIn seats">
        ${seats.map(({key, name, avatar, available, status:seatStatus}) => `<label class="cp-check cp-seat-option">${avatar}
          <span class="cp-seat-name">${E(name)}${available===false?`<small class="cp-sub">${E(seatStatus)}</small>`:''}</span>
          <input type="checkbox" data-seat="${E(key)}" ${s.linkedinSeats.includes(key)?'checked':''} ${dis || (available===false&&!s.linkedinSeats.includes(key)?'disabled':'')}>
        </label>`).join('')}
      </div>
    </div>`;
    const seatCount = `${s.linkedinSeats.length} LinkedIn ${s.linkedinSeats.length===1?'seat':'seats'}`;
    const stops=[['stopReply','Contact replies'],['stopAccount','Anyone at the account replies'],['stopMeeting','Meeting booked'],['stopBounce','Email bounces'],['stopOpen','Email opened'],['stopClick','Link clicked']];
    const active = activeByCampaign.get(String(c.id)) || 'details';
    const lockReason = id => c.status === 'Running' && !c.archived
      ? `<div class="cp-settings-lock"><details><summary aria-describedby="cpSettingsLockReason-${id}">${icon('lock')}<span>Settings locked</span></summary>
        <p id="cpSettingsLockReason-${id}">Pause this campaign to edit its settings.</p></details></div>` : '';
    const categoryPanel = (id, body) => {
      const [,label,,copy] = categories.find(([category])=>category===id);
      const title = id==='details' ? 'Campaign details' : label;
      return `<section class="cp-settings-panel" aria-labelledby="cpSettings-${id}" data-settings-panel="${id}" ${active===id?'':'hidden'}>
        <header class="st-panel-head cp-setting-panel-head"><div><h2 id="cpSettings-${id}">${title}</h2><p>${copy}</p></div>${lockReason(id)}</header>${body}</section>`;
    };
    const details = section('Details','settings',
      row('Campaign name',input('Campaign name',c.name,`data-campaign-field="name" ${dis}`)) +
      row('Owner',select('Owner',campaignOwner(c),owners().map(n=>[n,ownerLabel(n)]),`data-campaign-field="owner" ${dis}`)) +
      row('Goal',input('Goal',c.goal,`data-campaign-field="goal" ${dis}`)));
    const senderActions = `<button type="button" class="cp-senders-health-link" data-cp="manage-mailboxes">${icon('mail')}<span>Mailbox health</span>${icon('chevR')}</button>`;

    const senders = section('Email accounts','mail',`<div class="cp-settings-section-body">
      <div class="cp-senders-intro"><p class="cp-settings-hint cp-settings-scope">Account health and daily caps are shared across the workspace.</p>${senderActions}</div>
      ${selectedAccounts}
      ${disclosure('accounts','Choose email accounts',`${selected.length} selected · ${db.mailboxes.length} available`,accounts)}
      ${disclosure('rotation','Sender allocation',`${s.rotation} · ${s.domainShare||'No limit'} domain share${s.providerMatch?' · provider matching on':''}`,rotation)}
      </div>`) + section('LinkedIn & calling','phone',`<div class="cp-settings-section-body">${disclosure('other-channels','Sending options',`${seatCount} · ${s.phone}`,linkedinSeats+fields(select('Calling number',s.phone,['Local presence','Fixed business number'],attr('phone'))))}</div>`,'linkedin');
    const delivery = renderDelivery(c,deps);
    const protection = section('Sending limits','clock',
      row('Gap between emails (minutes)',input('Gap between emails (minutes)',s.gap,attr('gap')+' min="1" max="120"','number')) +
      row('LinkedIn invitations per seat/day',input('LinkedIn invitations per seat/day',s.invites,attr('invites')+' min="1" max="100"','number')),'rules') +
      section('Stop when','roleShield',checks(stops),'rules') +
      section('Tracking & safeguards','roleShield',checks([['trackOpens','Track opens'],['trackClicks','Track clicks'],['plain','Send as plain text'],['unsubscribe','Include unsubscribe link'],['verify','Skip unverified addresses']]) +
        row('Suppress addresses or company names',`<label class="cp-field">Suppress addresses or company names<textarea class="cp-input" placeholder="One per line" ${attr('suppression')}>${E(s.suppression)}</textarea></label>`),'rules');
    const voice = section('Message preferences','text',row('Writing voice',select('Writing voice',s.voice,['Professional','Conversational','Concise'],attr('voice'))));
    return `<div class="st-layout cp-settings-workspace cp-settings-shell cp-campaign-settings" data-campaign="${E(c.id)}">
      <aside class="st-sidebar"><nav aria-label="Campaign settings"><section>
        ${categories.map(([id,label,glyph])=>window.SproutsSettings.navigationItem(
          label,icon(glyph,'ic sm'),icon('chevR','ic xs'),active===id,
          `data-cp="settings-category" data-settings-category="${id}" data-value="${id}" aria-current="${active===id}"`
        )).join('')}
      </section></nav></aside>
      <div class="st-main cp-settings-panels">
        ${categoryPanel('details',details)}
        ${categoryPanel('senders',senders)}
        ${categoryPanel('delivery',delivery)}
        ${categoryPanel('advanced',protection)}
        ${categoryPanel('voice',voice)}
      </div>
    </div>`;
  }
  if(typeof document!=='undefined'){
    document.addEventListener('pointerover',event=>{const trigger=event.target.closest?.('.cp-sender-email');if(trigger&&!trigger.contains(event.relatedTarget))trigger.removeAttribute('data-tooltip-dismissed');});
    document.addEventListener('focusin',event=>{event.target.closest?.('.cp-sender-email')?.removeAttribute('data-tooltip-dismissed');});
    document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;document.querySelectorAll('.cp-sender-email:hover,.cp-sender-email:focus-visible').forEach(trigger=>trigger.setAttribute('data-tooltip-dismissed','true'));});
  }

  window.SproutsCampaignSettings={render,renderDelivery,deliveryIssues,activate,showField,filterSenders};
})();
