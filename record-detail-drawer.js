/* Global Search / Prospects record preview. A new surface using the My Context
   warm-intro drawer anatomy, not a wrapper around any full-page renderer. */
(function () {
  'use strict';
  const tabs = {
    account: [['overview','Overview'],['people','People'],['engagement','Engagement'],['opportunities','Opportunities'],['warm','Warm intro paths']],
    contact: [['overview','Overview'],['opportunities','Opportunities'],['engagement','Engagement'],['warm','Warm intro paths']]
  };
  let current = null, origin = null, history = [], inertNodes = [];
  const h = value => esc(String(value ?? ''));
  const icon = name => ic(name, 'ic sm');
  const action = (name, label, extra = '') => `<button class="btn ghost sm" data-rd-action="${name}" ${extra}>${label}</button>`;
  const initials = name => String(name).split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase();
  function avatar(record, contact = false, small = false) {
    const src = contact ? record.photo : record.logo;
    return `<span class="rd-avatar ${contact?'is-person':''} ${small?'is-small':''}" aria-hidden="true"><span>${h(initials(record.name))}</span>${src ? `<img src="${h(src)}" alt="" onerror="this.remove()">` : ''}</span>`;
  }
  function resolve(kind, id) {
    if (!tabs[kind]) return null;
    const recordId = Number.isNaN(Number(id)) ? id : Number(id);
    const person = kind === 'contact' ? CONTACTS.find(item => item.id === Number(id)) : null;
    const account = acctById(person ? person.acct : kind === 'account' ? recordId : -1);
    if (!account || (kind === 'contact' && !person)) return null;
    return {kind, id:recordId, account, person, tab:'overview', confirm:false};
  }
  const unlocked = record => !!paiAccessForAccountRecord(record.account);
  const canView = (record, tab) => tabs[record.kind].some(([key]) => key === tab) && (tab === 'overview' || unlocked(record));
  const portfolio = account => typeof PAI_AI4_ACCOUNTS === 'undefined' ? null : PAI_AI4_ACCOUNTS.find(item => item.domain === account.domain);
  function facts(items) {
    return `<dl class="rd-facts">${items.map(([label,value]) => `<div><dt>${h(label)}</dt><dd>${h(value || 'Not available')}</dd></div>`).join('')}</dl>`;
  }
  function section(title, body, detail = '') {
    return `<section class="rd-section"><header><h3>${h(title)}</h3>${detail ? `<span>${h(detail)}</span>` : ''}</header>${body}</section>`;
  }
  function empty(symbol, title, copy) {
    return `<div class="rd-empty"><span class="rd-empty-icon">${icon(symbol)}</span><h3>${h(title)}</h3><p>${h(copy)}</p></div>`;
  }
  function overview(record) {
    const a = record.account, p = record.person;
    if (p) return section('Contact details', facts([
      // Use the same verified sample values as the People table. Intelligence
      // entitlement never changes enrichment or reveals an unverified value.
      ['Email',p.verified ? p.email?.replace('***',p.name.split(' ')[0].toLowerCase()) : p.email],
      ['Phone',p.phone || (p.verified && typeof phoneOf === 'function' ? phoneOf(p) : null)],['Department',p.dept],['Seniority',p.seniority],
      ['Location',[p.city,p.state !== '—' && p.state,p.country].filter(Boolean).join(', ')],['Job title',p.title]
    ])) + section('Current company', `<button class="rd-company" data-rd-action="account">${avatar(a,false,true)}<span><strong>${h(a.name)}</strong><small>${h(a.domain)} · ${h(a.industry)}</small></span>${icon('chevR')}</button><p class="rd-note">${h(a.desc)}</p>`);
    return section('About '+a.name, `<p class="rd-description">${h(a.desc)}</p>`) + section('Company details', facts([
      ['Industry',a.industry],['Headquarters',a.hq],['Employees',a.empCount?.toLocaleString('en-US')],
      ['Annual revenue',a.revenue ? '$'+a.revenue+'M' : null],['Founded',a.founded],['Funding stage',a.stage]
    ])) + section('Technology', `<div class="rd-tags">${(a.techs || []).map(tech => `<span>${h(tech)}</span>`).join('') || '<span>Not available</span>'}</div>`) + section('Account fit', `<div class="rd-fit"><strong>${h(a.fit)}<small>%</small></strong><div><b>ICP fit</b><p>Current fit from your account data.</p></div></div>`);
  }
  function people(record) {
    const list = CONTACTS.filter(person => person.acct === record.account.id);
    return section('People at '+record.account.name, `<p class="rd-note">Contacts associated with this account.</p><div class="rd-people">${list.map(person => `<button data-rd-action="person" data-id="${person.id}">${avatar(person,true,true)}<span><strong>${h(person.name)}</strong><small>${h(person.title)}</small></span>${icon('chevR')}</button>`).join('')}</div>`, list.length+' contacts') + (list.length ? '' : empty('users','No contacts linked yet','Contacts associated with this company will appear here.'));
  }
  function engagement(record) {
    const a = record.account, intel = portfolio(a);
    return section(record.person ? 'Account engagement' : 'Engagement', `<p class="rd-note">${record.person ? 'Company-level context for '+h(a.name)+'. This is not attributed to '+h(record.person.name)+'.' : 'Current engagement context for this account.'}</p>` + facts([
      ['Engagement',a.eng],['Last account activity',intel?.activity],['Tracked signals',intel?.signals ?? 'Not available'],['Hot signals',intel?.hot ?? 'Not available']
    ])) + (intel?.news ? section('Latest account context', `<article class="rd-context"><span class="rd-context-icon">${icon('pulse')}</span><div><p>${h(intel.news)}</p><small>Account Intelligence · ${h(intel.age)}</small></div></article>`) : '') + section('Activity details', empty('clock','No linked activity details','An engagement summary is available, but individual event records are not linked in this prototype.'));
  }
  function opportunities(record) {
    const a = record.account, intel = portfolio(a), pipeline = intel?.pipeline?.split(' · ');
    return section('Opportunities', `<p class="rd-note">${record.person ? 'Account context for '+h(a.name)+'. Contact involvement has not been mapped.' : 'Pipeline context and opportunities associated with this account.'}</p>`) + (pipeline && pipeline[1] !== '—' ? section('Account pipeline', `<article class="rd-pipeline"><div><small>Pipeline value</small><strong>${h(pipeline[1])}</strong></div><span class="rd-chip">${h(pipeline[0])}</span></article>`) : '') + empty('layers',record.person?'No opportunities mapped to this contact':'No opportunity records linked','Unlocking intelligence makes this tab available. It does not create opportunity records or assume a contact’s involvement.');
  }
  function warm(record) {
    return section('Warm introduction paths', `<p class="rd-note">Find a trusted connection to ${h(record.person?.name || record.account.name)}.</p>`) + empty('users','No verified introduction paths yet','No relationship evidence is linked to this record. We’ll show the introducer, relationship context, and source here when a path is available.');
  }
  function lockedPanel(record) {
    const title = tabs[record.kind].find(([key]) => key === record.tab)?.[1] || 'Deep Intelligence';
    return `<section class="rd-locked"><span class="rd-lock-icon">${icon('lock')}</span><span class="rd-kicker">Deep Intelligence</span><h3>Unlock ${h(title.toLowerCase())}</h3><p>Run Deep Intelligence on <strong>${h(record.account.name)}</strong> to open every tab for this account and its contacts.</p><div class="rd-unlock-list"><span>${icon('building')} Account intelligence</span><span>${icon('users')} Complete contact views</span><span>${icon('check')} One company-wide unlock</span></div><button class="btn ghost sm" data-rd-action="overview">Back to Overview</button></section>`;
  }
  function confirmation(record) {
    return `<section class="rd-confirm"><span class="rd-lock-icon">${icon('sparkle')}</span><h3>Run Deep Intelligence on ${h(record.account.name)}?</h3><p>Unlock every account tab and all contacts at this company.</p><div class="rd-confirm-note"><strong>Prototype preview</strong><p>This opens the available sample data. No live research is run, no credits are used, and missing records remain empty.</p></div></section>`;
  }
  function markup(record) {
    const a = record.account, p = record.person, on = unlocked(record), title = p?.name || a.name;
    const content = record.confirm ? confirmation(record) : !canView(record,record.tab) ? lockedPanel(record) : ({overview,people,engagement,opportunities,warm}[record.tab])(record);
    return `<div class="scrim rd-scrim" data-rd-action="close"></div><aside class="drawer rd-drawer" role="dialog" aria-modal="true" aria-labelledby="rdTitle" data-access="${on?'unlocked':'locked'}" data-kind="${record.kind}">
      <header class="rd-head"><div class="rd-identity">${avatar(p || a,!!p)}<div class="rd-identity-copy"><span class="rd-kicker">${p?'Contact':'Account'} profile</span><h2 id="rdTitle">${h(title)}</h2><p>${h(p?.title || a.domain)}</p>${p ? `<button class="rd-company-link" data-rd-action="account">${avatar(a,false,true)}${h(a.name)} ${icon('chevR')}</button>` : `<span class="rd-location">${icon('mappin')}${h(a.hq)}</span>`}</div><button class="rd-close" data-rd-action="close" aria-label="Close">${icon('x')}</button></div>
      <div class="rd-access ${on?'is-on':''}"><span>${icon(on?'check':'lock')}</span><div><strong>Deep Intelligence ${on?'unlocked':'not run'}</strong><p>${on?'All tabs available · '+h(a.name):'Overview available · other tabs locked'}</p></div></div></header>
      <nav class="rd-tabs" role="tablist" aria-label="${p?'Contact':'Account'} details">${tabs[record.kind].map(([key,label]) => `<button role="tab" id="rdTab-${key}" data-rd-tab="${key}" aria-selected="${record.tab===key}" tabindex="${record.tab===key?0:-1}" aria-controls="rdPanel" aria-label="${label}${!on && key!=='overview'?' · Locked':''}">${label}${!on && key!=='overview'?icon('lock'):''}</button>`).join('')}</nav>
      <div class="rd-body" id="rdPanel" role="tabpanel" aria-labelledby="rdTab-${record.tab}" tabindex="0">${content}</div>
      <footer class="rd-footer">${record.confirm ? `<span class="rd-footnote">Local preview only</span>${action('cancel','Cancel')}<button class="btn primary sm" data-rd-action="unlock">Unlock preview ${icon('arrowR')}</button>` : `${history.length ? action('back',icon('arrowL')+' Back') : '<span class="rd-footnote">'+(on?'Company-wide access':'Unlock once for this company')+'</span>'}${p ? action('account','View account') : ''}${on ? action('close','Done') : `<button class="btn primary sm" data-rd-action="run">${icon('sparkle')} Run Deep Intelligence</button>`}`}</footer>
    </aside>`;
  }
  function render(focus) {
    const root = document.getElementById('overlays');
    const existing = root.querySelector('.rd-drawer');
    if (existing) {
      const template = document.createElement('template');
      template.innerHTML = markup(current);
      const next = template.content.querySelector('.rd-drawer');
      existing.innerHTML = next.innerHTML;
      existing.dataset.access = next.dataset.access;
      existing.dataset.kind = next.dataset.kind;
    } else root.innerHTML = markup(current);
    // Keep updates inside the owning drawer; do not remount the underlying table.
    if (focus) requestAnimationFrame(() => root.querySelector(focus)?.focus({preventScroll:true}));
  }
  function open(kind,id,nested=false) {
    const next = resolve(kind,id); if (!next) return false;
    if (current && nested) history.push({...current});
    else {
      history = []; origin = document.activeElement;
      if (!current) {
        const root = document.getElementById('overlays');
        inertNodes = [...document.body.children].filter(node => node !== root && !node.contains(root) && !['SCRIPT','STYLE','LINK'].includes(node.tagName) && !node.inert);
        inertNodes.forEach(node => { node.inert = true; });
      }
    }
    current = next; render('.rd-close'); return true;
  }
  function close() {
    if (!current) return;
    current = null; history = [];
    document.getElementById('overlays').innerHTML = '';
    inertNodes.forEach(node => { node.inert = false; }); inertNodes = [];
    if (origin?.isConnected) origin.focus({preventScroll:true}); origin = null;
  }
  function selectTab(tab) {
    if (!current || !tabs[current.kind].some(([key]) => key === tab)) return;
    current.tab = tab; current.confirm = false; render('#rdTab-'+tab);
  }
  document.getElementById('overlays').addEventListener('click', event => {
    if (!current || !event.target.closest('.rd-drawer,.rd-scrim')) return;
    const tab = event.target.closest('[data-rd-tab]');
    if (tab) { selectTab(tab.dataset.rdTab); return; }
    const button = event.target.closest('[data-rd-action]'); if (!button) return;
    switch (button.dataset.rdAction) {
      case 'close': close(); break;
      case 'overview': selectTab('overview'); break;
      case 'person': open('contact',button.dataset.id,true); break;
      case 'account': open('account',current.account.id,true); break;
      case 'back': current=history.pop() || current; render('.rd-close'); break;
      case 'run': current.confirm=true; render('[data-rd-action="unlock"]'); break;
      case 'cancel': current.confirm=false; render('[data-rd-action="run"]'); break;
      case 'unlock': paiAccessSetAccountPreview(current.account.name,true); current.confirm=false; render('#rdTab-'+current.tab); break;
    }
  });
  document.addEventListener('keydown', event => {
    if (!current || !document.querySelector('.rd-drawer')) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); if(current.confirm){current.confirm=false;render('[data-rd-action="run"]');}else close(); return; }
    if (event.target.matches?.('[data-rd-tab]') && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      event.preventDefault(); const items=tabs[current.kind], index=items.findIndex(([key])=>key===current.tab);
      const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowRight'?1:-1)+items.length)%items.length;
      selectTab(items[next][0]);
    }
  },true);
  // These entry points are shared by row and name clicks. Other modules retain
  // their existing handlers, including My Context and full Account Intelligence.
  ['openDrawer','openPDrawer','openUnifiedContactDrawer','openContactOverview'].forEach(name => {
    const original = window[name];
    window[name] = function (id,...args) {
      if (['discover','prospects'].includes(S.module)) return open(/Contact/.test(name)?'contact':'account',id);
      return original.apply(this,[id,...args]);
    };
  });
  window.SproutsRecordDrawer = {open,close,resolve,canView,markup};
})();
