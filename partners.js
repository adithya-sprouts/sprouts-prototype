/* HP-side Partners module. Shares the host shell, table atoms, icons and tokens. */
(() => {
  'use strict';
  const M = window.SproutsPartnersModel;
  const KEY = 'sprouts-partners-prototype-v1';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const accountIconBase='<path d="M13 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6"/><path d="M7 7h.01M11 7h.01M7 11h.01M11 11h.01M7 15h.01"/><circle cx="18" cy="17" r="4.5"/>';
  const moduleIcons={
    accountsAllocated:accountIconBase+'<path d="m15.8 17 1.5 1.5 2.8-3"/>',
    accountsUnallocated:accountIconBase+'<path d="M18 14.5V17l1.5 1"/>',
    approvals:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    fieldMeeting:'<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M7 2v4M17 2v4M3 10h18m-13 5 3 3 5-5"/>',
    fieldProduct:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8M7.5 5.5l9 5"/>',
    fieldDeal:'<circle cx="12" cy="12" r="9"/><path d="M12 6v12m3-10H10.5a2.5 2.5 0 0 0 0 5h3a2.5 2.5 0 0 1 0 5H9"/>',
    fieldSelect:'<path d="m3 6 1.5 1.5L7 5m-4 7 1.5 1.5L7 11m-4 7 1.5 1.5L7 17M11 6h10M11 12h10M11 18h10"/>'
  };
  const icon = name => name === 'partner' ? navIcon('partner') : name === 'savant' ? savantOrbMarkup('ptn-savant-icon','idle') : moduleIcons[name]?`<svg class="ic ptn-icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${moduleIcons[name]}</svg>`:ic(name, 'ic');
  const fieldIcon = field => field.id==='meeting'||field.name.toLowerCase()==='meeting status'?'fieldMeeting':field.id==='product'||field.name.toLowerCase()==='product interest'?'fieldProduct':field.id==='deal'||field.type==='Currency'?'fieldDeal':field.type==='Date'?'cal':field.type==='Single select'?'fieldSelect':'columns';
  const fieldMark = field => `<span class="ptn-field-icon">${icon(fieldIcon(field))}</span>`;
  const number = n => Number(n || 0).toLocaleString('en-US');
  const money = n => Number(n || 0).toLocaleString('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
  const compactMoney = n => n >= 1000000 ? `$${(Math.round(n / 10000) / 100).toFixed(2).replace(/0$/, '')}M` : n >= 1000 ? `$${(n / 1000).toFixed(n % 1000 ? 1 : 0)}K` : money(n);
  const act = (action, value = '') => `data-ptn="${action}" data-value="${esc(value)}"`;
  const btn = (label, action, value = '', cls = 'ghost', ico = '') => `<button type="button" class="btn ${cls}" ${act(action, value)}>${ico ? icon(ico) : ''}${label}</button>`;
  const iconBtn = (label, action, value = '', ico = 'x') => `<button type="button" class="ptn-icon-button" aria-label="${esc(label)}" title="${esc(label)}" ${act(action, value)}>${icon(ico)}</button>`;
  const badge = (label, tone = '', ico = '') => `<span class="ptn-badge pill ${{positive:'hi',warning:'md',negative:'neg',blue:'stage'}[tone]||'lo'}" data-tone="${tone}">${ico ? icon(ico) : ''}${esc(label)}</span>`;
  const select = (label, name, value, options, cls = '', id = '') => `<span class="ptn-select ${cls}"><select aria-label="${esc(label)}" data-ptn-change="${name}" id="${id || `ptn-select-${name}`}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${icon('chevD')}</span>`;
  const empty = (title, message, ico = 'search', action = '') => `<div class="ptn-empty"><span class="ptn-empty-icon">${icon(ico)}</span><h3>${esc(title)}</h3><p>${esc(message)}</p>${action}</div>`;
  const notice = (message, tone = '', ico = 'info') => `<div class="ptn-notice" data-tone="${tone}">${icon(ico)}<div>${message}</div></div>`;
  let state;
  try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); state = saved?.version === 1 && Array.isArray(saved.partners) && Array.isArray(saved.accounts) && Array.isArray(saved.fields) && Array.isArray(saved.requests) ? saved : M.createSeed(); }
  catch (_) { state = M.createSeed(); }
  if(state.fields.some(f=>f.id==='product'))M.removeField(state,'product');
  M.syncSetupFields(state);
  M.syncPartnerProductRequirements(state);
  M.syncSignalCoverage(state);
  M.syncAssignedPortfolio(state);
  M.syncQuarter(state);
  const allowedTabs = ['partners', 'accounts', 'approvals', 'reporting'];
  const initialTab = new URLSearchParams(location.search).get('partners');
  const view = {tab: allowedTabs.includes(initialTab) ? initialTab : 'partners', query:'', status:'all',  accountPartner:'all', tier:'all',  page:1, sort:'name', direction:1, selected:new Set(), assignPartner:'', priority:'suggested', pipeline:'', requestStatus:'Pending', requestType:'all', requestPartner:'all', reportPartner:'all', period:'quarter', assignExpanded:false, hiddenColumns:new Set(['size','p0'])};
  let root, tracking, wizard, manageDialog, requestDialog, requestMode, widgetsDialog, assignDialog, assignmentContext, accountDialog, accountDetail, accountPicker, accountPickerTrigger, accountPickerCleanup, reportLayoutObserver, lastStorageWarning = false;
  const dialogs = new Set();
  let customFieldPicker, customFieldPickerTrigger, customFieldPickerCleanup;
  const partner = id => M.partnerById(state, id);
  const pStats = id => M.stats(state, id);
  const credits = p => ({used:M.CREDIT_TYPES.reduce((n, k) => n + p.used[k], 0), quota:M.CREDIT_TYPES.reduce((n, k) => n + p.quota[k], 0)});
  const quarterLabel = () => state.quarter.split('-').reverse().join(' ');
  function companyMark(record, small=false) {
    if(!record)return '';
    const catalog=window.SproutsPartnerLogos||{partners:{},domains:{}};
    const domain=record.id==='dori'?'dori.co':record.domain;
    const src=catalog.partners[record.id]||catalog.domains[domain]||record.logo||(domain?`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`:'');
    return `<span class="ptn-avatar ptn-company-logo ${small?'is-small':''}" data-company="${esc(record.id||'')}" role="img" aria-label="${esc(record.name)}${src?' logo':' · logo unavailable'}">${src?`<span class="ptn-logo-image" style="background-image:url('${esc(src)}')"></span>`:icon('building')}</span>`;
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (_) { if (!lastStorageWarning) { toast('Browser storage is unavailable. Changes will last for this session.'); lastStorageWarning = true; } }
    document.dispatchEvent(new CustomEvent('sprouts:partners-updated', {detail:{assignments:state.accounts.filter(a => a.partnerId).map(a => ({name:a.name, domain:a.domain, partner:partner(a.partnerId)?.name, partnerId:a.partnerId, priority:a.priority, pipeline:a.pipeline}))}}));
  }
  function setRoute(tab, historyMode = 'replaceState') {
    const url = new URL(location.href); url.searchParams.set('partners', tab);
    history[historyMode]({}, '', url);
  }
  function mount() {
    M.syncQuarter(state); persist();
    if (typeof setCtx === 'function') setCtx('Partners');
    if (typeof openPane === 'function') openPane(false);
    document.getElementById('content').innerHTML = '<section id="partners-workspace" aria-label="Partners workspace"></section>';
    root = document.getElementById('partners-workspace');
    tracking ||= window.SproutsPartnerTracking.create({state,persist,companyMark,icon,metric,badge,select,openDialog,closeDialog,renderHost:()=>{view.tab='partners';render();},refreshHost:render,getRoot:()=>root,openSettings:id=>openWizard(id),openReallocation:openTrackingReallocation,signalMeter,openAccountSignals:id=>openAccountDetail(id,'signals')});
    tracking.syncRoute();
    setRoute(view.tab); render(); return true;
  }
  function metric(label, value, detail, ico, tone="accent") { return `<div class="ptn-metric cpo-metric"><span class="cpo-metric-label"><span class="cpo-icon-well is-${tone}">${icon(ico)}</span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`; }
  function render() {
    if (!root?.isConnected) return;
    reportLayoutObserver?.disconnect();
    if(tracking?.isOpen()){tracking.render(root);return;}
    const active = document.activeElement;
    const focus = root.contains(active) ? {id:active.id, action:active.dataset.ptn, value:active.dataset.value, start:active.selectionStart, end:active.selectionEnd} : null;
    const scrolls = [...root.querySelectorAll('[data-scroll]')].map(el => [el.dataset.scroll, el.scrollTop, el.scrollLeft]);
    const total = {...M.stats(state),closed:closedDealValue(state.accounts.filter(a=>a.partnerId))}, pending = state.requests.filter(r => r.status === 'Pending').length;
    root.innerHTML = `<header class="ptn-head"><div><div class="ptn-title-line"><h1>Partners</h1><span class="ptn-workspace-label">HP workspace</span></div><p>Manage your channel network, account handoffs, and partner pipeline.</p></div><div class="ptn-actions">${btn('Manage fields','manage-fields','','ghost','columns')}${btn('Add partner','add-partner','','primary','plus')}</div></header>
      <div class="ptn-summary cpo-metric-summary" aria-label="Partner network summary">${metric('Partners', number(state.partners.length), `${state.partners.filter(p => p.status === 'Active').length} active · ${state.partners.filter(p => p.status === 'Invited').length} invited`, 'partner')}${metric('Allocated accounts', number(total.allocated), 'Across your partner network', 'accountsAllocated', 'positive')}${metric('Pending approvals', number(pending), `${state.requests.filter(r => r.status === 'Pending' && r.type === 'accounts').length} account · ${state.requests.filter(r => r.status === 'Pending' && r.type === 'credits').length} quota requests`, 'approvals', 'warning')}${metric('Partner pipeline', compactMoney(total.pipeline), `<span class="ptn-text-positive">${compactMoney(total.closed)} won</span> · USD`, 'trend', 'positive')}</div>
      <div class="ptn-nav"><nav class="seg" aria-label="Partners sections" role="tablist">${[['partners','Partners','partner',state.partners.length],['accounts','Accounts','accountsAllocated',total.allocated],['approvals','Approvals','approvals',pending],['reporting','Reporting','trend',null]].map(([id,label,ico,count]) => `<button type="button" role="tab" id="ptn-tab-${id}" aria-controls="ptn-panel" aria-selected="${view.tab === id}" tabindex="${view.tab === id ? 0 : -1}" class="${view.tab === id ? 'on' : ''}" ${act('tab',id)}>${icon(ico)}${label}</button>`).join('')}</nav><span class="ptn-quarter">${icon('cal')}${quarterLabel()}</span></div>
      <div class="ptn-content" id="ptn-panel" role="tabpanel" aria-labelledby="ptn-tab-${view.tab}">${({partners:renderPartners, accounts:renderAccounts, approvals:renderApprovals, reporting:renderReporting})[view.tab]()}</div>`;
    scrolls.forEach(([id, top, left]) => { const el = root.querySelector(`[data-scroll="${id}"]`); if (el) {el.scrollTop = top; el.scrollLeft = left;} });
    if (focus) { const el = focus.id ? document.getElementById(focus.id) : focus.action ? [...root.querySelectorAll('[data-ptn]')].find(el=>el.dataset.ptn===focus.action&&el.dataset.value===focus.value) : null; if (el) { el.focus({preventScroll:true}); if (typeof el.setSelectionRange === 'function' && focus.start != null) el.setSelectionRange(focus.start, focus.end); } }
    layoutReportWidgets();
    const all = root.querySelector('#ptn-select-page');
    if (all) { const current = accountRows().slice((view.page - 1) * 20, view.page * 20); const count = current.filter(a => view.selected.has(a.id)).length; all.indeterminate = count > 0 && count < current.length; }
  }
  function search(placeholder) { return `<label class="ptn-search">${icon('search')}<input id="ptn-search" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}" data-ptn-input="search" value="${esc(view.query)}"></label>`; }
  function sortHead(label, key) { return `<button type="button" class="ptn-sort ${view.sort === key ? 'is-sorted' : ''}" ${act('sort',key)}>${esc(label)}${icon(view.sort === key ? view.direction === 1 ? 'chevU' : 'chevD' : 'chevD')}</button>`; }
  function footer(total, entity) {
    const pages = Math.max(1, Math.ceil(total / 20));
    return `<footer class="ptn-footer"><span>${total ? `${(view.page - 1) * 20 + 1}–${Math.min(view.page * 20,total)} of ${number(total)}` : '0'} ${entity}${view.selected.size && view.tab === 'accounts' ? ` · ${view.selected.size} selected` : ''}</span><div class="ptn-pagination"><span>20 rows per page</span><span>${view.page} / ${pages}</span><button type="button" class="ptn-icon-button" aria-label="Previous page" ${act('page',-1)} ${view.page <= 1 ? 'disabled' : ''}>${icon('chevL')}</button><button type="button" class="ptn-icon-button" aria-label="Next page" ${act('page',1)} ${view.page >= pages ? 'disabled' : ''}>${icon('chevR')}</button></div></footer>`;
  }
  function tierMix(counts) {
    const total = counts.reduce((a,b) => a+b,0);
    return total ? `<span class="ptn-tier-copy">P0 ${counts[0]} · P1 ${counts[1]}</span><span class="ptn-tier-track" role="img" aria-label="${counts.map((n,i)=>`P${i}: ${n}`).join(', ')}">${counts.map((n,i)=>`<i style="width:${n / total * 100}%" title="P${i}: ${n}"></i>`).join('')}</span>` : '<span class="ptn-cell-sub">No accounts yet</span>';
  }
  function employeeBands(id) {
    const bands=[0,0,0,0];
    state.accounts.filter(a=>a.partnerId===id).forEach(a=>{bands[a.employees<=50?0:a.employees<=100?1:a.employees<=500?2:3]++;});
    return bands;
  }
  function employeeMix(id) {
    const bands=employeeBands(id),total=bands.reduce((a,b)=>a+b,0),labels=['≤50','51–100','101–500','500+'];
    if(!total)return '<span class="ptn-cell-sub">No accounts yet</span>';
    const largest=bands.indexOf(Math.max(...bands));
    return `<span class="ptn-tier-copy">Mostly ${labels[largest]} · ${Math.round(bands[largest]/total*100)}%</span><span class="ptn-tier-track ptn-employee-track" role="img" aria-label="${labels.map((label,i)=>`${label} employees: ${bands[i]} accounts`).join(', ')}">${bands.map((n,i)=>`<i title="${labels[i]} employees · ${n} accounts" style="width:${n/total*100}%"></i>`).join('')}</span>`;
  }
  function quotaUsage(p,key) {
    const used=p.used[key],limit=p.quota[key],ratio=limit?Math.min(100,used/limit*100):0;
    return `<button type="button" class="ptn-credit" aria-label="Manage ${key==='emails'?'email':'phone number'} quota for ${esc(p.name)}" ${act('edit-credits',p.id)} title="${number(used)} of ${number(limit)} ${key==='emails'?'emails':'phone numbers'} used">${number(used)} <span>/ ${number(limit)}</span><i class="ptn-track ${ratio>=80?'is-warning':''}"><i style="width:${ratio}%"></i></i></button>`;
  }
  const closedDealValue = accounts => accounts.map(a=>window.SproutsPartnerTrackingModel.report(a)).reduce((sum,a)=>sum+a.deal,0);
  function renderPartners() {
    let rows = state.partners.filter(p => (!view.query || `${p.name} ${p.domain} ${p.region}`.toLowerCase().includes(view.query.toLowerCase())) && (view.status === 'all' || p.status === view.status));
    const sortValue = p => ({name:p.name, allocated:pStats(p.id).allocated, pipeline:pStats(p.id).pipeline, emails:p.used.emails, phones:p.used.phones, status:p.status, activity:p.activityAt||p.activity})[view.sort] ?? p.name;
    rows.sort((a,b) => (typeof sortValue(a) === 'number' ? sortValue(a) - sortValue(b) : String(sortValue(a)).localeCompare(String(sortValue(b)))) * view.direction);
    const columns = [['status','Status'],['allocated','Allocated'],['emails','Emails'],['phones','Phone numbers'],['size','Employee size'],['tiers','Priority mix'],['p0','P0 accounts'],['pipeline','Pipeline'],['activity','Last activity']].filter(([id]) => !view.hiddenColumns.has(id));
    view.page = Math.min(view.page, Math.max(1, Math.ceil(rows.length / 20)));
    return `<div class="ptn-toolbar">${search('Search partners')}${select('Partner status','status',view.status,[['all','All statuses'],['Active','Active'],['Invited','Invited']])}<span class="ptn-spacer"></span>${btn('Columns','columns','','ghost','columns')}</div>
      <section class="tablecard ptn-table" aria-label="Partner network"><div class="tscroll" data-scroll="partners"><table class="grid" id="ptn-partner-grid" data-column-dnd="off"><thead><tr><th aria-sort="${view.sort === 'name' ? view.direction === 1 ? 'ascending':'descending':'none'}">${sortHead('Partner','name')}</th>${columns.map(([id,label]) => `<th ${id === view.sort ? `aria-sort="${view.direction === 1 ? 'ascending':'descending'}"` : ''}>${['tiers','size','p0'].includes(id) ? label : sortHead(label,id)}</th>`).join('')}<th><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows.slice((view.page-1)*20,view.page*20).map(p => {
        const stats = pStats(p.id), credit = credits(p);
        const cells = {
          status:badge(p.status,p.status === 'Active' ? 'blue':'',p.status === 'Active' ? 'check':'mail'),
          allocated:`<span class="ptn-number">${number(stats.allocated)}</span><small class="ptn-cell-sub">${stats.contacts ? `${number(stats.contacts)} contacts` : 'No accounts yet'}</small>`,
          emails:quotaUsage(p,'emails'), phones:quotaUsage(p,'phones'),
          size:employeeMix(p.id), p0:`<span class="ptn-number">${stats.tiers[0]}</span>`, tiers:tierMix(stats.tiers), pipeline:`<span class="ptn-number">${compactMoney(stats.pipeline)}</span>`, activity:`<span class="ptn-cell-sub">${esc(p.activity)}</span>`
        };
        return `<tr class="ptn-partner-row" ${act('partner-detail',p.id)}><td><button type="button" class="ptn-identity ptn-partner-trigger" aria-label="View ${esc(p.name)} tracking" ${act('partner-detail',p.id)}>${companyMark(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.region)}</small></span></button></td>${columns.map(([id])=>`<td>${cells[id]}</td>`).join('')}<td>${iconBtn(`Settings for ${p.name}`,'partner-menu',p.id,'dots')}</td></tr>`;
      }).join('')}</tbody></table>${!rows.length ? empty('No partners found','Try a different search or clear the filters.','search',btn('Clear filters','clear-filters')) : ''}</div>${footer(rows.length,'partners')}</section>`;
  }
  function accountRows() {
    return state.accounts.filter(a => (!view.query || `${a.name} ${a.domain} ${a.industry}`.toLowerCase().includes(view.query.toLowerCase())) && a.partnerId && (view.accountPartner === 'all' || a.partnerId === view.accountPartner) && (view.tier === 'all' || a.tier === view.tier)).sort((a,b)=>String(b.assignedAt||'').localeCompare(String(a.assignedAt||'')));
  }
  function reportedAccountUpdate(a) {
    if(!a.touched)return `<span class="ptn-cell-sub ${a.stale?'ptn-account-stale':''}">${!a.assignedDays?'No update yet':`No update in ${a.assignedDays} ${a.assignedDays===1?'day':'days'}`}</span>`;
    if(a.updateDays==null)return '<span class="ptn-cell-sub">No update yet</span>';
    return `<span class="ptn-account-update">${a.updateDays===0?'Today':a.updateDays===1?'Yesterday':`${a.updateDays} days ago`}<small>by ${esc(partner(a.partnerId)?.name||'Partner')}</small></span>`;
  }
  function renderAccounts() {
    const rows = accountRows();
    view.page = Math.min(view.page,Math.max(1,Math.ceil(rows.length/20)));
    const page = rows.slice((view.page-1)*20,view.page*20).map(a=>window.SproutsPartnerTrackingModel.report(a));
    const allChecked = page.length && page.every(a => view.selected.has(a.id));
    return `<div class="ptn-toolbar">${search('Search accounts')}${select('Assigned partner','accountPartner',view.accountPartner,[['all','All partners'],...state.partners.map(p=>[p.id,p.name])])}${select('Priority','tier',view.tier,[['all','All priorities'],...['P0','P1','P2','P3'].map(t=>[t,t])])}<span class="ptn-spacer"></span><button type="button" class="btn primary" ${act('open-assign')} ${view.selected.size?'':'disabled'}>${icon('partner')}Reassign to partner</button></div>
    <div class="ptn-accounts-layout"><section class="tablecard ptn-table" aria-label="Partner accounts"><div class="tscroll" data-scroll="accounts"><table class="grid" id="ptn-account-grid" data-column-dnd="on" data-column-header="plain"><thead><tr><th class="ptn-check-cell" data-column-key="select" data-column-dnd-fixed><input type="checkbox" class="ptn-check" id="ptn-select-page" aria-label="Select accounts on this page" data-ptn-change="select-page" ${allChecked?'checked':''} ${!page.length?'disabled':''}></th><th data-column-key="account" data-column-dnd-fixed>Account</th><th data-column-key="status">Status</th><th data-column-key="expected-pipeline">Expected pipeline</th><th data-column-key="deal-value">Deal value</th><th data-column-key="last-update">Last update</th><th data-column-key="signals">Signals</th><th data-column-key="icp-fit">ICP fit</th><th data-column-key="tier">Priority</th><th data-column-key="intent">Intent</th><th data-column-key="assign-to">Assigned to</th></tr></thead><tbody>${page.map(a => `<tr class="${view.selected.has(a.id)?'sel':''}"><td class="ptn-check-cell"><input type="checkbox" class="ptn-check" id="ptn-select-${a.id}" aria-label="Select ${esc(a.name)}" data-ptn-change="select-account" value="${a.id}" ${view.selected.has(a.id)?'checked':''}></td><td><div class="ptn-account-name-cell"><button type="button" class="ptn-identity ptn-account-trigger" aria-label="View ${esc(a.name)} account details" ${act('account-detail',a.id)}>${companyMark(a)}<span><strong>${esc(a.name)}</strong><small>${esc(a.domain)}</small></span></button>${iconBtn(`Open account notes for ${a.name}`,'account-notes',a.id,'message')}</div></td><td class="ptn-account-status">${badge(a.status,a.status==='Won'?'positive':a.status==='Lost'?'negative':['Meeting set','Interested'].includes(a.status)?'blue':'')}</td><td class="ptn-account-deal">${a.expectedPipeline?money(a.expectedPipeline):'<span class="ptn-cell-sub">—</span>'}</td><td class="ptn-account-deal">${a.deal?money(a.deal):'<span class="ptn-cell-sub">—</span>'}</td><td class="ptn-account-updated">${reportedAccountUpdate(a)}</td><td><button type="button" class="ptn-signal-cell" aria-label="View ${esc(a.name)} signals: ${a.signals} of ${a.signalTotal} matched" ${act('account-signals',a.id)}>${signalMeter(a)}</button></td><td><span class="ptn-number" style="color:${a.icp >= 85 ? 'var(--pos)':'var(--text2)'}">${a.icp}%</span></td><td>${badge(a.tier,a.tier === 'P0'?'blue':'')}</td><td><span class="ptn-number">${a.intent || '—'}</span></td><td>${a.partnerId ? `<span class="ptn-inline">${companyMark(partner(a.partnerId),true)}<span>${esc(partner(a.partnerId)?.name)}</span></span>` : '<span class="ptn-cell-sub">—</span>'}</td></tr>`).join('')}</tbody></table>${!rows.length?empty('No accounts found','Adjust your search or filters to see more accounts.','search',btn('Clear filters','clear-filters')):''}</div>${footer(rows.length,'accounts')}</section></div>`;
  }
  function signalMeter(a) {
    const total=Math.max(0,Number(a.signalTotal)||0),matched=Math.min(total,Math.max(0,Number(a.signals)||0));
    return `<span class="ptn-signal-number">${total?`${number(matched)} <span>/ ${number(total)}</span>`:'—'}</span><span class="ptn-signal-track" role="progressbar" aria-label="Matched signals" aria-valuemin="0" aria-valuemax="${total||1}" aria-valuenow="${matched}" aria-valuetext="${matched} of ${total} signals matched"><i style="width:${total?matched/total*100:0}%"></i></span>`;
  }
  const ACCOUNT_PROFILES = {
    'razorpay.com':{industry:'Financial technology',summary:'Razorpay helps businesses accept payments, manage payouts and business banking, and run payroll.'},
    'browserstack.com':{industry:'Software · Developer tools',summary:'BrowserStack provides a cloud platform for testing websites and mobile applications across browsers, devices, and operating systems.'},
    'freshworks.com':{industry:'Enterprise software',summary:'Freshworks builds customer service, IT service management, and sales software for business teams.'},
    'highradius.com':{industry:'Financial software',summary:'HighRadius provides software for accounts receivable, treasury, and financial operations.'},
    'stripe.com':{industry:'Financial technology',summary:'Stripe provides payments and financial infrastructure for businesses, including online payments, billing, and revenue operations.'},
    'grab.com':{industry:'Technology · Consumer services',summary:'Grab brings mobility, delivery, and financial services together in one platform.'},
    'sea.com':{industry:'Technology · Consumer services',summary:'Sea operates digital businesses across commerce, entertainment, and financial services.'},
    'singtel.com':{industry:'Telecommunications',summary:'Singtel provides connectivity, communications, and digital services for consumers and businesses.'},
    'dbs.com':{industry:'Banking and financial services',summary:'DBS provides banking and financial services for individuals, businesses, and institutions.'},
    'ocbc.com':{industry:'Banking and financial services',summary:'OCBC provides consumer, business, and institutional banking and financial services.'}
  };
  // Illustrative signal criteria for the seeded account scores; no live event claims.
  const ACCOUNT_SIGNAL_TYPES = [
    ['Workforce growth','Hiring activity linked to workforce and device needs.','users'],
    ['IT hiring','Open technology and IT operations roles.','briefcase'],
    ['Office expansion','Additional locations or workspace capacity.','building'],
    ['Device refresh','Workplace hardware replacement and upgrade needs.','refresh'],
    ['Cloud adoption','Investment in cloud platforms and infrastructure.','layers'],
    ['Security investment','Projects to improve endpoint and information security.','roleShield'],
    ['Hybrid work','Distributed teams and flexible workplace requirements.','users'],
    ['AI workloads','Demand for AI-ready compute and workstations.','sparkle'],
    ['Digital transformation','Modernization of systems and business operations.','trend'],
    ['Procurement intent','Interest in relevant technology purchase categories.','target'],
    ['Hardware demand','Demand for computers, peripherals, or workplace devices.','layers'],
    ['IT leadership change','Changes in technology decision-making roles.','user'],
    ['Market expansion','Expansion into additional markets or regions.','globe'],
    ['Product launch','New products or services that can create technology needs.','zap'],
    ['Business funding','Capital available for business and technology investment.','dollar'],
    ['Business growth','Growth that can increase operational and infrastructure needs.','trend'],
    ['Acquisition activity','Integration and standardization across business units.','building'],
    ['New contracts','Additional delivery capacity needed for new business.','check'],
    ['Sustainability projects','Energy efficiency and sustainable workplace initiatives.','globe'],
    ['Collaboration tools','Investment in tools for team communication and productivity.','users'],
    ['Remote operations','Infrastructure for supporting operations across locations.','globe'],
    ['Contact center growth','Additional equipment and support for customer service teams.','phone'],
    ['Compliance projects','Technology requirements linked to compliance initiatives.','roleShield'],
    ['Data center investment','Compute, storage, and infrastructure expansion.','layers'],
    ['Workplace modernization','Changes to workplace technology and employee experience.','building']
  ];
  function accountSignalRows(a) {
    const total=Math.min(ACCOUNT_SIGNAL_TYPES.length,Math.max(0,Number(a.signalTotal)||0));
    const offset=[...a.domain].reduce((n,c)=>n+c.charCodeAt(0),0)%ACCOUNT_SIGNAL_TYPES.length;
    return Array.from({length:total},(_,i)=>{const [title,description,ico]=ACCOUNT_SIGNAL_TYPES[(i+offset)%ACCOUNT_SIGNAL_TYPES.length];return {title,description,ico,matched:i<Math.max(0,Number(a.signals)||0)};});
  }
  function accountSignalCard(signal) {
    return `<article class="ptn-account-signal"><span class="ptn-account-signal-icon">${icon(signal.ico)}</span><div><h4>${esc(signal.title)}</h4><p>${esc(signal.description)}</p></div>${badge(signal.matched?'Matched':'Not detected',signal.matched?'blue':'',signal.matched?'check':'')}</article>`;
  }
  function closeAccountPicker(restoreFocus=false) {
    const trigger=accountPickerTrigger;
    accountPickerCleanup?.();accountPickerCleanup=null;
    accountPicker?.remove();accountPicker=null;accountPickerTrigger=null;
    trigger?.setAttribute('aria-expanded','false');
    if(restoreFocus&&trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  function renderAccountPickerOptions(query='') {
    if(!accountPicker)return;
    const q=query.trim().toLowerCase(),rows=accountDetail.ids.map(id=>state.accounts.find(a=>a.id===id)).filter(Boolean).filter(a=>`${a.name} ${a.domain}`.toLowerCase().includes(q));
    const current=rows.find(a=>a.id===accountDetail.id),others=rows.filter(a=>a.id!==accountDetail.id);
    const option=a=>`<button type="button" class="pop-item ptn-company-option ${a.id===accountDetail.id?'on':''}" role="option" aria-selected="${a.id===accountDetail.id}" ${act('account-pick',a.id)}>${companyMark(a,true)}<strong>${esc(a.name)}</strong><small>${esc(a.domain)}</small>${a.id===accountDetail.id?icon('check'):''}</button>`;
    accountPicker.querySelector('.ptn-company-picker-results').innerHTML=`<div role="listbox" aria-label="Available companies" id="ptn-account-picker-list">${current?`<div class="pop-head">Current company</div>${option(current)}`:''}${others.length?`<div class="pop-head ptn-company-other-label">Other companies · ${others.length} available</div>${others.map(option).join('')}`:''}</div>${!rows.length?'<p class="ptn-company-picker-empty" role="status">No companies found.</p>':''}`;
  }
  function openAccountPicker(trigger) {
    if(accountPicker){closeAccountPicker(true);return;}
    window.closePop?.();
    const pop=document.createElement('div');pop.className='pop pai-component-menu ptn-company-picker';pop.setAttribute('popover','manual');
    pop.innerHTML=`<label class="ptn-search ptn-company-picker-search">${icon('search')}<input type="search" aria-label="Search companies" aria-controls="ptn-account-picker-list" placeholder="Search companies…" autocomplete="off"></label><div class="ptn-company-picker-results"></div><footer>Select a company to view its profile.</footer>`;
    accountPicker=pop;accountPickerTrigger=trigger;accountDialog.append(pop);renderAccountPickerOptions();pop.showPopover();
    const rect=trigger.getBoundingClientRect(),width=Math.min(370,innerWidth-24,accountDialog.clientWidth-32);
    pop.style.width=width+'px';pop.style.left=Math.max(12,Math.min(rect.left,innerWidth-width-12))+'px';
    pop.style.top=Math.max(12,Math.min(rect.bottom+8,innerHeight-pop.getBoundingClientRect().height-12))+'px';
    trigger.setAttribute('aria-expanded','true');
    const outside=event=>{if(!pop.contains(event.target)&&!trigger.contains(event.target))closeAccountPicker();};
    const resize=()=>closeAccountPicker();document.addEventListener('pointerdown',outside,true);window.addEventListener('resize',resize);
    accountPickerCleanup=()=>{document.removeEventListener('pointerdown',outside,true);window.removeEventListener('resize',resize);};
    pop.querySelector('input').addEventListener('input',event=>renderAccountPickerOptions(event.target.value));
    pop.addEventListener('keydown',event=>{
      const options=[...pop.querySelectorAll('[role=option]')],index=options.indexOf(document.activeElement);
      if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();event.stopPropagation();closeAccountPicker(true);return;}
      if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)&&options.length){
        if(event.target.tagName==='INPUT'&&!['ArrowDown','ArrowUp'].includes(event.key))return;
        event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?options.length-1:index<0?(event.key==='ArrowDown'?0:options.length-1):(index+(event.key==='ArrowDown'?1:options.length-1))%options.length;
        options[next].focus();
      }
    });
    pop.querySelector('input').focus({preventScroll:true});
  }
  function openAccountDetail(id,initial='company') {
    if(!state.accounts.some(a=>a.id===id))return;
    accountDetail={id,ids:accountRows().map(a=>a.id)};
    accountDialog=openDialog('Account details','','','','ptn-account-drawer');
    accountDialog.addEventListener('close',()=>closeAccountPicker(),{once:true});
    accountDialog.addEventListener('click',event=>{if(event.target!==accountDialog)return;const r=accountDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog(accountDialog);});
    renderAccountDetail();
    if(initial==='signals'){
      const body=accountDialog.querySelector('.ptn-account-body'),section=accountDialog.querySelector('#ptn-account-signals');
      body.scrollTop=section.offsetTop-body.offsetTop-18;section.querySelector('h3').focus({preventScroll:true});
    }else accountDialog.querySelector('h2')?.focus({preventScroll:true});
  }
  function renderAccountDetail() {
    if(!accountDialog?.open||!accountDetail)return;
    closeAccountPicker();
    const a=state.accounts.find(a=>a.id===accountDetail.id);if(!a)return;
    const profile=ACCOUNT_PROFILES[a.domain]||{},signals=accountSignalRows(a),matched=signals.filter(s=>s.matched),other=signals.filter(s=>!s.matched),index=accountDetail.ids.indexOf(a.id);
    const overview=`<div class="ptn-account-section-title"><h3>Account overview</h3><p>Company details and signal coverage from HP.</p></div><section class="ptn-account-card"><h4>Company summary</h4><p>${esc(profile.summary||`${a.name} is an HP prospect in ${a.industry.toLowerCase()}. Additional company information has not been added yet.`)}</p><dl class="ptn-account-facts"><div><dt>${icon('building')}Industry</dt><dd>${esc(profile.industry||a.industry)}</dd></div><div><dt>${icon('users')}Employees</dt><dd>${a.employees?number(a.employees):'—'}</dd></div><div><dt>${icon('globe')}Website</dt><dd><a href="https://${esc(a.domain)}" target="_blank" rel="noopener noreferrer">${esc(a.domain)}${icon('external')}</a></dd></div><div><dt>${icon('link')}Account source</dt><dd>HP</dd></div></dl></section><section class="ptn-account-full-signals" id="ptn-account-signals" aria-labelledby="ptn-account-signals-title"><div class="ptn-account-section-title ptn-account-signals-title"><div><h3 id="ptn-account-signals-title" tabindex="-1">Signals</h3><p>Buying signals identified for this account.</p></div>${badge('Sample signals')}</div><div class="ptn-account-signal-summary"><div>${signalMeter(a)}</div><span>${matched.length} matched signals</span></div><div class="ptn-account-signal-list">${matched.map(accountSignalCard).join('')||'<section class="ptn-account-card"><p>No matched signals for this account yet.</p></section>'}</div>${other.length?`<details class="ptn-account-other-signals"><summary><span>Other signal checks <small>${other.length}</small></span>${icon('chevD')}</summary><div class="ptn-account-signal-list">${other.map(accountSignalCard).join('')}</div></details>`:''}</section>`;
    accountDialog.setAttribute('aria-label',`${a.name} account details`);
    accountDialog.innerHTML=`<div class="ptn-account-topbar"><div class="ptn-account-crumb"><button type="button" class="ptn-account-breadcrumb" aria-label="Back to accounts" ${act('close-dialog')}>${icon('accountsAllocated')}Accounts</button><span class="ptn-account-crumb-separator">${icon('chevR')}</span><button type="button" class="ptn-account-company-chip" aria-haspopup="listbox" aria-expanded="false" aria-label="Browse companies from ${esc(a.name)}" ${act('account-picker')}>${companyMark(a,true)}<strong>${esc(a.name)}</strong>${icon('chevD')}</button></div><div class="ptn-account-pager"><span>${index+1} of ${accountDetail.ids.length}</span><button type="button" class="ptn-icon-button" aria-label="Previous account" ${act('account-step','-1')} ${index<=0?'disabled':''}>${icon('chevL')}</button><button type="button" class="ptn-icon-button" aria-label="Next account" ${act('account-step','1')} ${index>=accountDetail.ids.length-1?'disabled':''}>${icon('chevR')}</button>${iconBtn('Close account details','close-dialog')}</div></div><header class="ptn-account-profile-head"><div class="ptn-account-profile-identity">${companyMark(a)}<div><h2 tabindex="-1">${esc(a.name)}</h2><a class="ptn-account-domain" href="https://${esc(a.domain)}" target="_blank" rel="noopener noreferrer">${esc(a.domain)}${icon('external')}</a></div></div><div class="ptn-account-fit"><span>ICP fit</span><strong>${a.icp}%</strong></div></header><div class="ptn-account-metrics"><div><span>Priority</span>${badge(a.tier,a.tier==='P0'?'blue':'')}</div><div><span>Matched signals</span><strong>${a.signalTotal?`${number(a.signals)} <small>/ ${number(a.signalTotal)}</small>`:'—'}</strong></div><div><span>Intent signals</span><strong>${a.intent?number(a.intent):'—'}</strong></div></div><div class="ptn-dialog-body ptn-account-body" aria-label="Account profile">${overview}</div><footer class="ptn-dialog-foot ptn-account-foot"><div class="ptn-inline">${a.partnerId?`${companyMark(partner(a.partnerId),true)}<span>${esc(partner(a.partnerId)?.name)}</span>`:badge('Assigned','blue','accountsAllocated')}</div>${btn('Done','close-dialog','','primary')}</footer>`;
  }

  function selectedAssignmentAccounts() {
    if(assignmentContext?.source==='tracking')return state.accounts.filter(a=>assignmentContext.accountIds.includes(a.id));
    return assignmentContext?.source==='prospects'?M.prospectAccounts(state,assignmentContext.records):state.accounts.filter(a=>view.selected.has(a.id));
  }
  function openTrackingReallocation(id,origin) {
    const ids=new Set(Array.isArray(id)?id:[id]);
    const accounts=state.accounts.filter(a=>ids.has(a.id)&&a.partnerId);
    if(!accounts.length)return;
    openAssignDialog({source:'tracking',accountIds:accounts.map(a=>a.id),origin});
  }
  function openAssignDialog(context={source:'partners'}) {
    assignmentContext=context;
    const selected=selectedAssignmentAccounts();
    if(!selected.length){assignmentContext=null;return;}
    const mode=M.assignmentState(selected);
    view.assignPartner=mode.partnerId;view.priority='suggested';view.pipeline='';view.assignExpanded=false;
    assignDialog=openDialog(mode.reassign?'Reassign to partner':'Assign to partner','','','','ptn-assign-drawer');
    assignDialog.addEventListener('close',()=>{if(assignmentContext===context)assignmentContext=null;if(context.source==='prospects'){const target=context.origin?.isConnected?context.origin:document.querySelector('#pToolbar input');target?.focus({preventScroll:true});}else if(context.source==='tracking'){const target=context.origin?.isConnected?context.origin:root?.querySelector('#ptk-search');target?.focus({preventScroll:true});}},{once:true});
    renderAssignDialog();
    assignDialog.querySelector('.dialer-select-trigger')?.focus({preventScroll:true});
  }
  function openProspectAssignment() {
    try {
      const selected=[...S.pSel].map(id=>acctById(id)).filter(Boolean);
      const records=selected.map(a=>{const count=window.ProspectsAccountSignals?.count?.(a)||0;return {...a,signals:count,signalTotal:count};});
      M.prospectAccounts(state,records);
      view.assignPartner='';view.priority='suggested';view.pipeline='';
      openAssignDialog({source:'prospects',records,prospectIds:selected.map(a=>a.id),origin:document.querySelector('.bulkbar [data-partner-assignment]')});
    }catch(error){toast(error.message);}
  }
  function completeAssignment(context,count,message) {
    persist();closeDialog(assignDialog);
    if(context?.source==='prospects'){
      view.tab='accounts';view.query='';view.accountPartner='all';view.tier='all';view.page=1;
      context.prospectIds.forEach(id=>S.pSel.delete(id));
      if(S.module==='prospects'){renderPTable();renderPBulk();if(typeof setPinnedP==='function')setPinnedP();}
    }else{if(context?.source!=='tracking')view.selected.clear();render();}
    toast(message);
  }
  function prospectAssignmentState() {
    const records=[...S.pSel].map(id=>acctById(id)).filter(Boolean);
    return M.assignmentState(records.length?M.prospectAccounts(state,records):[]);
  }

  function renderSelectedAccounts(selected) {
    const visible=view.assignExpanded?selected:selected.slice(0,4);
    return `<div class="ptn-selected-table"><table aria-label="Selected accounts"><thead><tr><th>Account</th></tr></thead><tbody>${visible.map(a=>`<tr><td><div class="ptn-selected-account">${companyMark(a,true)}<span><strong>${esc(a.name)}</strong><small>${esc(a.domain)}</small></span></div></td></tr>`).join('')}${selected.length>4?`<tr class="ptn-selected-toggle-row"><td><button type="button" aria-expanded="${view.assignExpanded}" ${act('toggle-selected-accounts')}>${view.assignExpanded?'Show less':`+${selected.length-4} more`}${icon(view.assignExpanded?'chevU':'chevD')}</button></td></tr>`:''}</tbody></table></div>`;
  }
  function renderAssignDialog() {
    if(!assignDialog?.open)return;
    const active=document.activeElement;
    const focus=assignDialog.contains(active)?{id:active.id,selectId:active.closest('.dialer-select-shell')?.querySelector('select')?.id,action:active.dataset.ptn,value:active.dataset.value,change:active.dataset.ptnChange}:null;
    const scrollTop=assignDialog.querySelector('.ptn-dialog-body')?.scrollTop||0;
    const selected=selectedAssignmentAccounts(),mode=M.assignmentState(selected),verb=mode.reassign?'Reassign':'Assign',title=`${verb} to partner`;
    const targetChanged=!!view.assignPartner&&selected.some(a=>a.partnerId!==view.assignPartner);
    const partnerHelp=mode.multiplePartners?'Selected accounts currently have different partners.':mode.reassign&&!targetChanged?'Choose a different partner to reassign '+(selected.length===1?'this account.':'these accounts.'):'Only active partners can receive accounts.';
    const body=`<div class="ptn-dialog-body ptn-assignment-body"><section class="ptn-selected-accounts"><h3>${selected.length} selected account${selected.length===1?'':'s'}</h3>${renderSelectedAccounts(selected)}</section><div class="ptn-assignment-fields"><div><label class="ptn-label" for="ptn-assign-partner">Partner</label>${select(title,'assignPartner',view.assignPartner,[['','Choose a partner'],...state.partners.filter(p=>p.status==='Active').map(p=>[p.id,`${p.name} · ${p.region}`])],'ptn-field-select','ptn-assign-partner')}<small class="ptn-help">${partnerHelp}</small></div><div><span class="ptn-label">Priority</span><div class="ptn-priority" role="group" aria-label="Assignment priority">${['P0','P1','P2','P3'].map(t=>`<button type="button" aria-pressed="${view.priority===t}" ${act('priority',t)}>${t}</button>`).join('')}</div><label class="ptn-choice-line"><input type="checkbox" class="ptn-check" data-ptn-change="suggested-priority" ${view.priority==='suggested'?'checked':''}>Use each account’s priority</label><small class="ptn-help">P0 is the most urgent.</small></div><div><label class="ptn-label" for="ptn-pipeline">Expected pipeline <span style="font-weight:400;color:var(--text3)">(optional)</span></label><div class="ptn-money-field"><span>$</span><input id="ptn-pipeline" class="ptn-field" type="number" min="0" step="1000" inputmode="decimal" placeholder="0" data-ptn-input="pipeline" value="${esc(view.pipeline)}" aria-label="Expected pipeline per account"></div><div class="ptn-presets">${[250000,500000,1000000,2000000].map(n=>`<button type="button" aria-pressed="${Number(view.pipeline)===n}" ${act('pipeline-preset',n)}>${n>=1000000?'$'+n/1000000+'M':'$'+n/1000+'K'}</button>`).join('')}</div><small class="ptn-help">USD per account. Leave blank to keep existing values.</small></div></div></div>`;
    const foot=`${btn('Cancel','close-dialog','','ghost ptn-back')}<button type="button" class="btn primary" ${act('assign')} ${!selected.length||!targetChanged?'disabled':''}>${icon('partner')}${verb} ${selected.length} account${selected.length===1?'':'s'}</button><div class="ptn-assignment-alternative">${selected.every(a=>!a.partnerId)?`<button type="button" class="ptn-auto-distribute" ${act('auto-distribute')}>${icon('flow')}Auto-distribute by capacity</button>`:''}<span class="ptn-assign-footnote">Appears in the partner’s Prospects with Source = HP.</span></div>`;
    assignDialog.setAttribute('aria-label',title);
    assignDialog.innerHTML=dialogMarkup(title,mode.reassign?'Choose a new partner for the selected accounts.':'Set the partner, priority, and expected pipeline for your selected accounts.',body,foot);
    window.SproutsDialerSelect?.enhanceIn(assignDialog);
    assignDialog.querySelector('.ptn-dialog-body').scrollTop=scrollTop;
    if(focus){
      const field=focus.selectId?assignDialog.querySelector(`#${focus.selectId}`)?.closest('.dialer-select-shell')?.querySelector('button'):focus.id?assignDialog.querySelector(`#${focus.id}`):focus.action?[...assignDialog.querySelectorAll('[data-ptn]')].find(el=>el.dataset.ptn===focus.action&&el.dataset.value===focus.value):focus.change?assignDialog.querySelector(`[data-ptn-change="${focus.change}"]`):null;
      field?.focus({preventScroll:true});
    }
  }
  function renderApprovals() {
    const rows = state.requests.filter(r => (view.requestStatus==='Pending'?r.status==='Pending':r.status!=='Pending') && (view.requestType==='all'||r.type===view.requestType) && (view.requestPartner==='all'||r.partnerId===view.requestPartner) && (!view.query||`${partner(r.partnerId)?.name} ${r.reason} ${(r.accounts||[]).map(a=>a.name).join(' ')}`.toLowerCase().includes(view.query.toLowerCase()))).sort((a,b)=>b.submitted.localeCompare(a.submitted));
    return `<div class="ptn-toolbar"><div class="seg" aria-label="Approval status"><button type="button" class="${view.requestStatus==='Pending'?'on':''}" ${act('request-status','Pending')}>Pending</button><button type="button" class="${view.requestStatus==='History'?'on':''}" ${act('request-status','History')}>History</button></div>${select('Request type','requestType',view.requestType,[['all','All requests'],['accounts','New accounts'],['credits','Credit top-ups']])}${select('Requesting partner','requestPartner',view.requestPartner,[['all','All partners'],...state.partners.map(p=>[p.id,p.name])])}<span class="ptn-spacer"></span>${search('Search requests')}</div><section class="tablecard ptn-table" aria-label="Partner approval requests"><div class="tscroll" data-scroll="requests"><table class="grid" data-column-dnd="off"><thead><tr><th>Request</th><th>Partner</th><th>Submitted</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(r=>{
      const p=partner(r.partnerId), conflict=M.conflicts(state,r).length,amounts=r.status==='Approved'?(r.approvedCredits||r.credits):(r.reviewCredits||r.credits);
      return `<tr><td><div class="ptn-request-desc">${icon(r.type==='accounts'?'building':'zap')}<span><strong>${r.type==='accounts'?`${r.accounts.length} new account${r.accounts.length===1?'':'s'}`:'Quota top-up'}</strong><small>${r.type==='accounts'?r.accounts.map(a=>esc(a.name)).join(' · '):M.CREDIT_TYPES.filter(k=>amounts[k]).map(k=>`${number(amounts[k])} ${quotaUnit(k,amounts[k])}`).join(' · ')}</small></span></div></td><td><div class="ptn-identity">${companyMark(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.region)}</small></span></div></td><td><span class="ptn-cell-sub">${new Date(r.submitted).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</span></td><td>${r.status==='Pending'&&conflict?badge('Allocation conflict','warning','warning'):badge(r.status,r.status==='Approved'?'positive':r.status==='Rejected'?'negative':'blue',r.status==='Pending'?'clock':r.status==='Approved'?'check':'x')}</td><td>${btn(r.status==='Pending'?'Review request':'View decision','review-request',r.id,'ghost')}</td></tr>`;
    }).join('')}</tbody></table>${!rows.length?empty(view.requestStatus==='Pending'?'You’re all caught up':'No reviewed requests',view.requestStatus==='Pending'?'New-account and quota requests from partners will appear here for your review.':'Approved and rejected requests will appear here with the decision.','approvals'):''}</div><footer class="ptn-footer"><span>${rows.length} ${view.requestStatus==='Pending'?'pending':'reviewed'} request${rows.length===1?'':'s'}</span><span>Account access stays locked until approval.</span></footer></section>`;
  }
  const WIDGETS = {
    conversion:['Conversion','Assigned accounts that reach working and won','flow'], pipeline:['Pipeline by partner','Expected pipeline and closed-won value','trend'], 'company-size':['Accounts by company size','Allocated accounts in each employee-size band','building'], tiers:['Priority mix by partner','Priorities across allocated accounts','layers'], unworked:['Unworked P0 accounts','High-priority accounts awaiting first activity','target'], coverage:['Contact coverage','Verified email coverage by partner','mail'], meetings:['Meetings booked','Scheduled and held meetings reported by partners','cal'], credits:['Credit spend','Usage against quarterly partner quotas','zap'], touch:['Time to first touch','Average days from allocation to first activity','clock']
  };
  function reportingAccounts(id) {
    let since='';
    if(view.period==='quarter'){const now=new Date();since=`${now.getFullYear()}-${String(Math.floor(now.getMonth()/3)*3+1).padStart(2,'0')}-01`;}
    if(view.period==='month'){const d=new Date();d.setDate(d.getDate()-30);since=d.toISOString().slice(0,10);}
    return state.accounts.filter(a=>a.partnerId && (!id||a.partnerId===id) && (!since||a.assignedAt>=since));
  }
  function chartPartnerLabel(value) {
    const p=typeof value==='string'?state.partners.find(p=>p.name===value):value;
    const name=p?.name||value;
    return `<span class="ptn-chart-partner" title="${esc(name)}">${p?companyMark(p,true):''}<span>${esc(name)}</span></span>`;
  }
  function plotRow(name, value, max, display, type='') {
    return `<div class="ptn-plot-row">${chartPartnerLabel(name)}<span class="ptn-plot-track"><i ${type?`data-kind="${type}"`:''} style="width:${max?Math.min(100,value/max*100):0}%"></i></span><strong>${esc(display??number(value))}</strong></div>`;
  }
  function renderWidget(id) {
    const definition=WIDGETS[id];if(!definition)return '';
    const ps=state.partners.filter(p=>view.reportPartner==='all'||p.id===view.reportPartner);
    const rows=ps.map(p=>({p,accounts:reportingAccounts(p.id)}));
    const all=rows.flatMap(r=>r.accounts), stats={allocated:all.length,working:all.filter(a=>a.stage==='Working'||a.stage==='Won').length,won:all.filter(a=>a.stage==='Won').length};
    let content='';
    if(id==='conversion'){
      content=`<div class="ptn-funnel">${[['Assigned',stats.allocated],['Working',stats.working],['Won',stats.won]].map(([label,n])=>{
        const percent=stats.allocated?Math.round(n/stats.allocated*100):0;
        return `<div class="ptn-arch-item"><div class="ptn-arch" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" aria-valuetext="${number(n)} ${label.toLowerCase()}, ${percent}% of assigned"><svg viewBox="0 0 180 120" aria-hidden="true"><path class="ptn-arch-base" d="M14 104 A76 76 0 0 1 166 104"/><path class="ptn-arch-fill" d="M14 104 A76 76 0 0 1 166 104" pathLength="100" stroke-dasharray="${percent} 100" style="${percent?'':'opacity:0'}"/></svg><div class="ptn-arch-copy"><strong>${number(n)}</strong><span>${label}</span></div></div><small>${percent}% of assigned</small></div>`;
      }).join('')}</div><p class="ptn-widget-foot">Working includes won accounts.</p>`;
    }else if(id==='company-size'){
      content=M.companySizeSummary(all).map(row=>`<div class="ptn-size-report-row"><div><span>${esc(row.label)} employees</span><strong>${number(row.count)} <small>accounts</small></strong></div><span class="ptn-track"><i style="width:${all.length?row.count/all.length*100:0}%"></i></span></div>`).join('');
    }else if(id==='pipeline'){
      const amounts=rows.map(r=>r.accounts.reduce((n,a)=>n+(Number(a.expectedPipeline??a.pipeline)||0),0)),closed=rows.map(r=>closedDealValue(r.accounts)),max=Math.max(...amounts,...closed,1);
      content=rows.map((r,i)=>`<div class="ptn-finance-report-row">${chartPartnerLabel(r.p)}<div>${[['Expected pipeline',amounts[i],''],['Closed deal value',closed[i],'won']].map(([label,value,tone])=>`<div class="ptn-finance-report-value"><span>${label}</span><span class="ptn-plot-track"><i data-kind="${tone}" style="width:${value/max*100}%"></i></span><strong>${compactMoney(value)}</strong></div>`).join('')}</div></div>`).join('')+'<p class="ptn-widget-foot">Expected estimates and closed deal values are reported separately.</p>';
    }else if(id==='tiers'){
      content=rows.map(r=>`<div class="ptn-plot-row">${chartPartnerLabel(r.p)}<span class="ptn-plot-track ptn-tier-track">${['P0','P1','P2','P3'].map(t=>`<i title="${t}: ${r.accounts.filter(a=>a.tier===t).length}" style="width:${r.accounts.length?r.accounts.filter(a=>a.tier===t).length/r.accounts.length*100:0}%"></i>`).join('')}</span><strong>${number(r.accounts.length)}</strong></div>`).join('')+`<div class="ptn-legend">${['P0','P1','P2','P3'].map((t,i)=>`<span><i style="opacity:${[1,.65,.4,.18][i]}"></i>${t}</span>`).join('')}</div>`;
    }else{
      const values=rows.map(r=>{
        if(id==='unworked')return r.accounts.filter(a=>a.priority==='P0'&&a.stage==='Assigned').length;
        if(id==='coverage'){const total=r.accounts.reduce((n,a)=>n+a.contacts,0);return total?Math.round(r.accounts.reduce((n,a)=>n+(a.verifiedEmails||0),0)/total*100):0;}
        if(id==='meetings')return r.accounts.filter(a=>['Scheduled','Held'].includes(a.fieldValues?.meeting)).length;
        if(id==='credits'){const c=credits(r.p);return c.quota?Math.round(c.used/c.quota*100):0;}
        if(id==='touch'){const touched=r.accounts.filter(a=>a.firstTouchDays!=null);return touched.length?touched.reduce((n,a)=>n+a.firstTouchDays,0)/touched.length:0;}
        return 0;
      });
      const max=['coverage','credits'].includes(id)?100:Math.max(...values,1);
      content=rows.map((r,i)=>plotRow(r.p.name,values[i],max,id==='coverage'?`${values[i]}%`:id==='credits'?`${number(credits(r.p).used)} / ${number(credits(r.p).quota)}`:id==='touch'?(r.accounts.some(a=>a.firstTouchDays!=null)?`${values[i].toFixed(1)}d`:'—'):number(values[i]))).join('');
      if(id==='credits')content+=`<p class="ptn-widget-foot">${quarterLabel()} usage. Quarter totals are independent of the assignment-date filter.</p>`;
      if(id==='meetings')content+='<p class="ptn-widget-foot">From the required Status field: Scheduled or Held.</p>';
    }
    return `<section class="ptn-widget" data-widget="${id}" aria-label="${definition[0]}"><header><div><h2>${definition[0]}</h2><p>${id==='credits'?`${quarterLabel()} · all enrichment types`:definition[1]}</p></div>${iconBtn(`Remove ${definition[0]} widget`,'remove-widget',id,'x')}</header>${all.length||id==='credits'?content:empty('No activity in this period','Choose a different partner or date range.','trend')}</section>`;
  }
  function layoutReportWidgets() {
    const grid=root?.querySelector('.ptn-report-grid');if(!grid)return;
    const widgets=[...grid.children];
    let observer;
    const layout=()=>{
      if(!grid.isConnected){observer?.disconnect();return;}
      const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      widgets.forEach(widget=>{widget.style.gridRowEnd=columns>1?`span ${Math.ceil(widget.getBoundingClientRect().height+14)}`:'auto';});
    };
    layout();
    observer=new ResizeObserver(layout);
    reportLayoutObserver=observer;
    widgets.forEach(widget=>observer.observe(widget));
  }
  function renderReporting() {
    return `<div class="ptn-toolbar">${select('Reporting partner','reportPartner',view.reportPartner,[['all','All partners'],...state.partners.map(p=>[p.id,p.name])])}${select('Reporting period','period',view.period,[['quarter','This quarter'],['month','Last 30 days'],['all','All time']])}<span class="ptn-spacer"></span>${btn('Export report','export-report','','ghost','download')}${btn('Add widget','add-widget','','ghost','plus')}</div><div class="ptn-reports" data-scroll="reports"><div class="ptn-report-grid">${state.widgets.filter(id=>WIDGETS[id]).map(renderWidget).join('')}<button type="button" class="ptn-add-widget" ${act('add-widget')}>${icon('plus')}Add a report widget</button></div></div>`;
  }
  function openDialog(title, description, body, foot, cls='') {
    const d=document.createElement('dialog');d.className=`ptn-dialog ${cls}`;
    d.setAttribute('aria-label',title);
    d.innerHTML=dialogMarkup(title,description,body,foot);
    document.body.appendChild(d);dialogs.add(d);
    d.addEventListener('cancel',e=>{e.preventDefault();if(wizard?.dialog===d)cancelWizard();else closeDialog(d);});
    const previous=document.activeElement;
    d.addEventListener('close',()=>{dialogs.delete(d);d.remove();if(previous?.isConnected)previous.focus({preventScroll:true});else root?.querySelector(d.classList.contains('ptn-assign-drawer')?'#ptn-search':'[data-ptn="add-partner"]')?.focus({preventScroll:true});},{once:true});
    d.showModal();return d;
  }
  function dialogMarkup(title,description,body,foot) {
    return `<header class="ptn-dialog-head"><div><h2>${esc(title)}</h2>${description?`<p>${description}</p>`:''}</div>${iconBtn(`Close ${title}`,'close-dialog')}</header>${body}<footer class="ptn-dialog-foot">${foot}</footer>`;
  }
  function closeDialog(d) { if(d?.open)d.close(); }
  function draftPartner(p) {
    return {name:p?.name||'',contact:p?.contact||'',email:p?.email||'',region:p?.region||'APAC',enrichment:p?.enrichment??true,campaigning:p?.campaigning??true,discovery:p?.discovery||'off',shareSignals:p?.shareSignals??false,personalization:p?.personalization??false,personalizationFeatures:{website:!!p?.personalizationFeatures?.website,scoring:!!p?.personalizationFeatures?.scoring,savant:!!p?.personalizationFeatures?.savant},quota:M.copy(p?.quota||{accounts:200,emails:600,phones:200}),requiredFields:M.partnerRequiredFields(state,p)};
  }
  function openWizard(id,step=0) {
    const p=partner(id);wizard={id:p?.id,draft:draftPartner(p),step,dirty:false,error:'',dialog:null};
    wizard.dialog=openDialog(p?'Edit partner':'Add partner','', '', '', 'ptn-partner-wizard');renderWizard();
    wizard.dialog.addEventListener('close',()=>closeCustomFieldPicker(),{once:true});
  }
  function wizardInput(label,key,placeholder='',type='text') {
    return `<div><label class="ptn-label" for="ptn-w-${key}">${label}</label><input class="ptn-field" id="ptn-w-${key}" type="${type}" data-ptn-draft="${key}" value="${esc(wizard.draft[key])}" placeholder="${esc(placeholder)}" ${key==='email'?'autocomplete="email"':key==='name'?'autocomplete="organization"':'autocomplete="off"'}>${key==='email'?'<small class="ptn-help">The partner workspace invitation goes to this address.</small>':''}</div>`;
  }
  const quotaLabel = key => ({accounts:'Accounts',emails:'Emails',phones:'Phone numbers'})[key];
  const quotaUnit = (key,count) => ({accounts:Number(count)===1?'account':'accounts',emails:Number(count)===1?'email':'emails',phones:Number(count)===1?'phone number':'phone numbers'})[key];
  const customFields = () => state.fields.filter(field=>!M.DEFAULT_FIELD_IDS.includes(field.id));
  const selectedCustomFields = () => customFields().filter(field=>wizard.draft.requiredFields.includes(field.id));
  function wizardFieldOption(field,inPicker=false) {
    return `<label class="ptn-field-option">${fieldMark(field)}<span class="ptn-field-copy"><strong>${esc(field.name)}</strong><small>${esc(field.type)}${!inPicker&&field.options.length?` · ${esc(field.options.join(', '))}`:''}</small></span><input type="checkbox" class="ptn-check" aria-label="${inPicker?'Use':'Require'} ${esc(field.name)}" data-ptn-required="${esc(field.id)}" ${wizard.draft.requiredFields.includes(field.id)?'checked':''}></label>`;
  }
  function wizardFieldsMarkup() {
    const defaults=M.DEFAULT_FIELD_IDS.map(id=>state.fields.find(field=>field.id===id)).filter(Boolean);
    return `<div class="ptn-fields-head"><div><strong>Fields this partner must fill</strong><p class="ptn-fields-description">Choose required account fields. <span data-ptn-field-total>${wizard.draft.requiredFields.length} of ${state.fields.length} selected.</span></p></div>${btn('Manage fields','manage-fields','','ghost','columns')}</div><section class="ptn-setup-field-section"><h3>Default fields</h3><div class="ptn-required-fields">${defaults.map(field=>wizardFieldOption(field)).join('')}</div></section><section class="ptn-setup-field-section"><div class="ptn-custom-fields-head"><h3>Custom fields</h3></div><p>Reuse fields created for earlier partners, or create a new field.</p><div class="ptn-custom-field-actions"><button type="button" class="btn ghost ptn-custom-field-trigger" aria-label="Select existing custom fields" aria-haspopup="dialog" aria-expanded="false" ${act('custom-field-picker')}>${icon('columns')}Select existing fields${icon('chevD')}</button>${btn('Create field','new-wizard-field','','ghost','plus')}</div><div class="ptn-required-fields" data-ptn-custom-selection>${selectedCustomFields().map(field=>wizardFieldOption(field)).join('')}</div></section>`;
  }
  function syncWizardFieldSelection() {
    if(!wizard?.dialog?.open)return;
    const count=selectedCustomFields().length,active=document.activeElement;
    const removedCard=active?.closest('[data-ptn-custom-selection]')&&!wizard.draft.requiredFields.includes(active.dataset.ptnRequired);
    wizard.dialog.querySelectorAll('[data-ptn-field-total]').forEach(el=>el.textContent=`${wizard.draft.requiredFields.length} of ${state.fields.length} selected.`);
    wizard.dialog.querySelectorAll('[data-ptn-custom-count]').forEach(el=>el.textContent=`${count} selected`);
    const list=wizard.dialog.querySelector('[data-ptn-custom-selection]');
    if(list)list.innerHTML=selectedCustomFields().map(field=>wizardFieldOption(field)).join('');
    wizard.dialog.querySelectorAll('[data-ptn-required]').forEach(input=>{input.checked=wizard.draft.requiredFields.includes(input.dataset.ptnRequired);});
    if(removedCard)wizard.dialog.querySelector('[data-ptn="custom-field-picker"]')?.focus({preventScroll:true});
  }
  function closeCustomFieldPicker(restore=false) {
    const trigger=customFieldPickerTrigger;
    customFieldPickerCleanup?.();customFieldPickerCleanup=null;
    customFieldPicker?.remove();customFieldPicker=null;customFieldPickerTrigger=null;
    trigger?.setAttribute('aria-expanded','false');
    if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  function renderCustomFieldOptions(search='') {
    const term=search.trim().toLowerCase(),fields=customFields().filter(field=>`${field.name} ${field.type}`.toLowerCase().includes(term));
    customFieldPicker.querySelector('.ptn-custom-field-results').innerHTML=fields.map(field=>wizardFieldOption(field,true)).join('')||`<p class="ptn-custom-field-empty">${customFields().length?'No matching fields.':'No custom fields yet. Create a field to reuse it across partners.'}</p>`;
  }
  function openCustomFieldPicker(trigger) {
    if(customFieldPicker){closeCustomFieldPicker(true);return;}
    customFieldPicker=document.createElement('div');
    customFieldPicker.className='pop pai-component-menu ptn-custom-field-picker';
    customFieldPicker.setAttribute('popover','manual');customFieldPicker.setAttribute('role','dialog');customFieldPicker.setAttribute('aria-label','Choose existing custom fields');
    customFieldPicker.innerHTML=`<label class="ptn-search">${icon('search')}<input type="search" aria-label="Search custom fields" placeholder="Search fields" autocomplete="off"></label><div class="ptn-custom-field-results" role="group" aria-label="Existing custom fields"></div><footer><span data-ptn-custom-count>${selectedCustomFields().length} selected</span><button type="button" class="btn ghost" ${act('close-custom-field-picker')}>Done</button></footer>`;
    wizard.dialog.append(customFieldPicker);customFieldPickerTrigger=trigger;renderCustomFieldOptions();customFieldPicker.showPopover();trigger.setAttribute('aria-expanded','true');
    const rect=trigger.getBoundingClientRect(),width=Math.min(420,innerWidth-24);
    customFieldPicker.style.width=width+'px';customFieldPicker.style.left=Math.max(12,Math.min(rect.left,innerWidth-width-12))+'px';
    customFieldPicker.style.top=Math.max(12,Math.min(rect.bottom+7,innerHeight-customFieldPicker.offsetHeight-12))+'px';
    const outside=event=>{if(!customFieldPicker?.contains(event.target)&&!trigger.contains(event.target))closeCustomFieldPicker();};
    const close=()=>closeCustomFieldPicker();
    const scroller=wizard.dialog.querySelector('.ptn-wizard-body');
    document.addEventListener('pointerdown',outside,true);document.addEventListener('focusin',outside);window.addEventListener('resize',close);scroller.addEventListener('scroll',close);
    customFieldPickerCleanup=()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('focusin',outside);window.removeEventListener('resize',close);scroller.removeEventListener('scroll',close);};
    customFieldPicker.querySelector('input[type="search"]').addEventListener('input',event=>renderCustomFieldOptions(event.target.value));
    customFieldPicker.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeCustomFieldPicker(true);return;}
      if(event.key==='Enter'&&event.target.type==='search'){event.preventDefault();event.stopPropagation();return;}
      if(['ArrowDown','ArrowUp'].includes(event.key)){
        const options=[...customFieldPicker.querySelectorAll('input[type="checkbox"]')],index=options.indexOf(event.target);
        if(options.length){event.preventDefault();event.stopPropagation();options[index<0?(event.key==='ArrowDown'?0:options.length-1):(index+(event.key==='ArrowDown'?1:options.length-1))%options.length].focus();}
      }
    });
    customFieldPicker.querySelector('input[type="search"]').focus({preventScroll:true});
  }
  function renderWizard(focus=true) {
    const w=wizard;if(!w?.dialog?.isConnected)return;
    closeCustomFieldPicker();
    const d=w.draft,existing=partner(w.id),steps=['Details','Permissions','Quotas','Fields','Review'];
    let body='';
    if(w.step===0)body=`<div class="ptn-form-grid">${wizardInput('Partner name *','name','e.g. Nemo Inc')}${wizardInput('Contact name','contact','Who manages the partnership')}${wizardInput('Contact email *','email','admin@partner.com','email')}<div><label class="ptn-label" for="ptn-w-region">Region</label><span class="ptn-select ptn-field-select"><select id="ptn-w-region" data-ptn-draft="region">${['APAC','EMEA','West','Central','East','South','Northeast'].map(r=>`<option ${r===d.region?'selected':''}>${r}</option>`).join('')}</select>${icon('chevD')}</span></div></div>`;
    if(w.step===1)body=`<section class="ptn-form-section"><h3>Account discovery</h3>${[['off','Off','Partner works only on accounts you assign.'],['notify','On with notification only','Partners can add accounts. You receive a notification.'],['approval','On with approval required','New accounts become available after your approval.']].map(([v,title,copy])=>`<label class="ptn-radio-card"><input type="radio" name="ptn-discovery" value="${v}" data-ptn-draft="discovery" ${d.discovery===v?'checked':''}><span><strong>${title}</strong><small>${copy}</small></span></label>`).join('')}</section><section class="ptn-form-section"><h3>Feature access</h3>${[['enrichment','Enrichment','Reveal contact emails and phone numbers.','sparkle'],['campaigning','Campaigning','Create and run outreach campaigns.','send'],['shareSignals','Share Signals','Read-only signal columns on assigned accounts.','pulse'],['personalization','Personalization','Choose which personalization features this partner can use.','sparkle']].map(([key,label,help,ico])=>`<label class="ptn-toggle-row"><span class="ptn-feature-access"><span class="ptn-feature-icon">${icon(ico)}</span><span class="ptn-feature-copy"><strong>${label}</strong><small>${help}</small></span></span><input type="checkbox" role="switch" id="ptn-w-${key}" aria-label="${label}" ${key==='personalization'?'aria-controls="ptn-personalization-features"':''} class="ptn-switch" data-ptn-draft="${key}" ${d[key]?'checked':''}></label>`).join('')}<fieldset id="ptn-personalization-features" class="ptn-personalization-options" aria-label="Personalization features" ${d.personalization?'':'hidden disabled'}>${[['website','Website','globe'],['scoring','Scoring','target'],['savant','Savant','savant']].map(([key,label,ico])=>`<label class="ptn-toggle-row"><span class="ptn-personalization-feature">${icon(ico)}<strong>${label}</strong></span><input type="checkbox" role="switch" class="ptn-switch" aria-label="${label}" data-ptn-personalization="${key}" ${d.personalizationFeatures[key]?'checked':''}></label>`).join('')}</fieldset></section>`;
    if(w.step===2)body=`<section class="ptn-form-section"><h3>Quarterly quotas</h3><p>${quarterLabel()} · Set the number of accounts, emails and phone numbers this partner can use.</p><div class="ptn-quota-grid">${M.CREDIT_TYPES.map((k,i)=>`<div><label class="ptn-label" for="ptn-quota-${k}">${icon(['building','mail','phone'][i])}${quotaLabel(k)}</label><input id="ptn-quota-${k}" class="ptn-field" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" data-ptn-quota="${k}" value="${esc(d.quota[k])}"><small class="ptn-help">${existing?`${number(existing.used[k])} ${quotaUnit(k,existing.used[k])} used this quarter`:`${quotaUnit(k,d.quota[k])} per quarter`}</small></div>`).join('')}</div>${notice('Usage is billed to your workspace. Quotas reset each quarter. Partners can request more through Approvals.','', 'zap')}</section>`;
    if(w.step===3)body=wizardFieldsMarkup();
    if(w.step===4)body=`<div class="ptn-wizard-review">${reviewSection('Partner details',0,[['Partner',d.name],['Contact',d.contact||'—'],['Email',d.email],['Region',d.region],['Workspace',`${d.name} workspace`]])}${reviewSection('Permissions',1,[['Discovery',({off:'Off · assigned accounts only',notify:'On with notification only',approval:'On with approval required'})[d.discovery]],['Enrichment',d.enrichment?'On':'Off'],['Campaigning',d.campaigning?'On':'Off'],['Signals',d.shareSignals?'Shared · read-only':'Not shared'],['Personalization',d.personalization?'On':'Off'],...(d.personalization?[['Website',d.personalizationFeatures.website?'On':'Off'],['Scoring',d.personalizationFeatures.scoring?'On':'Off'],['Savant',d.personalizationFeatures.savant?'On':'Off']]:[])])}${reviewSection(`Quarterly quotas · ${quarterLabel()}`,2,M.CREDIT_TYPES.map(k=>[quotaLabel(k),`${number(d.quota[k])} ${quotaUnit(k,d.quota[k])}`]))}${reviewSection('Required fields',3,[['Fields',d.requiredFields.map(id=>state.fields.find(f=>f.id===id)?.name).filter(Boolean).join(', ')||'None']])}</div>`;
    const stepsMarkup=`<nav class="ptn-steps" aria-label="Partner setup steps">${steps.map((label,i)=>`${i?'<span class="ptn-step-line"></span>':''}<button type="button" class="ptn-step" ${act('wizard-step',i)} ${i>w.step&&!w.id?'disabled':''} ${i===w.step?'aria-current="step"':''} data-done="${i<w.step}"><span>${i<w.step?icon('check'):i+1}</span>${label}</button>`).join('')}</nav>`;
    w.dialog.innerHTML=dialogMarkup(w.id?'Edit partner':'Add partner',w.id?`${esc(existing.name)} · Settings apply to this partnership workspace.`:'Set up a partner workspace, then invite your contact to join.',`${stepsMarkup}<div class="ptn-dialog-body ptn-wizard-body" data-wizard-step="${w.step}"><p class="ptn-error" id="ptn-wizard-error" role="alert">${esc(w.error)}</p>${body}</div>`,`${btn('Cancel','cancel-wizard','','ghost ptn-back')}${w.step?btn('Back','wizard-back'):''}${btn(w.step===4?w.id?'Save changes':'Send invite':'Next','wizard-next','','primary',w.step===4?w.id?'check':'mail':'')}`);
    if(focus)w.dialog.querySelector('input, select, [data-ptn="wizard-next"]')?.focus({preventScroll:true});
  }
  function reviewSection(title,step,rows) {
    const rowIcons={Partner:'partner',Contact:'user',Email:'mail',Region:'globe',Workspace:'building',Discovery:'search',Enrichment:'sparkle',Campaigning:'send','Signals':'pulse',Personalization:'sparkle',Website:'globe',Scoring:'target',Savant:'savant',Accounts:'building',Emails:'mail',Phones:'phone','Phone numbers':'phone',Fields:'columns'};
    return `<section class="ptn-review-section"><header><h3>${esc(title)}</h3><button type="button" class="btn ghost ptn-review-edit" aria-label="Edit ${esc(title)}" ${act('wizard-step',step)}>${icon('edit')}Edit</button></header><dl class="ptn-review-list">${rows.map(([label,value])=>`<dt>${icon(rowIcons[label]||'columns')}<span>${esc(label)}</span></dt><dd>${esc(value)}</dd>`).join('')}</dl></section>`;
  }
  function wizardNext() {
    try {
      if(wizard.step===0||wizard.step===2)M.validatePartner(state,wizard.draft,wizard.id);
      if(wizard.step<4){wizard.step++;wizard.error='';renderWizard();return;}
      const editing=!!wizard.id, p=M.savePartner(state,wizard.draft,wizard.id);persist();
      closeDialog(wizard.dialog);wizard=null;render();toast(editing?`Settings updated for ${p.name}.`:`Invitation sent to ${p.email}. ${p.name} is now Invited.`);
    }catch(error){wizard.error=error.message;renderWizard(false);wizard.dialog.querySelector('[role="alert"]')?.scrollIntoView({block:'nearest'});}
  }
  function cancelWizard() {
    if(!wizard)return;
    if(!wizard.dirty){closeDialog(wizard.dialog);wizard=null;return;}
    openDialog('Discard changes?','Your unsaved partner settings will be lost.', '<div class="ptn-dialog-body"><p>Saved settings and existing allocations will stay as they are.</p></div>',`${btn('Keep editing','close-dialog')}${btn('Discard changes','discard-wizard','','primary')}`,'ptn-small-dialog');
  }
  let fieldEditor=null,fieldError='',optionEditor={adding:false,draft:'',error:''};
  const fieldEditorTitle = () => fieldEditor?.id?`Edit ${fieldEditor.name.trim()||'field'}`:'Add a field';
  function openManageFields() {
    closeCustomFieldPicker();
    fieldEditor=null;fieldError='';optionEditor={adding:false,draft:'',error:''};
    manageDialog=openDialog('Manage fields','Define the fields partners use to report account progress.','', '');renderManageFields();
  }
  function fieldOptionsMarkup() {
    return `<div class="ptn-field-options"><span class="ptn-label">Options</span><div class="ptn-option-list" role="list" aria-label="Select options">${fieldEditor.options.map((value,index)=>`<span class="ptn-option-pill" role="listitem"><span>${esc(value)}</span><button type="button" aria-label="Remove ${esc(value)} option" ${act('remove-field-option',index)}>${icon('x')}</button></span>`).join('')}<button type="button" class="ptn-add-option" aria-label="Add option" ${act('new-field-option')}>${icon('plus')}Add option</button></div>${optionEditor.adding?`<div class="ptn-option-entry"><input id="ptn-field-option-input" class="ptn-field" aria-label="New option" placeholder="Option name" value="${esc(optionEditor.draft)}" data-ptn-input="field-option" autocomplete="off"><button type="button" class="btn ghost" ${act('add-field-option')}>${icon('plus')}Add</button>${iconBtn('Cancel new option','cancel-field-option')}</div>`:''}<p class="ptn-option-error" role="alert">${esc(optionEditor.error)}</p><small class="ptn-help">Add at least two options.</small></div>`;
  }
  function addFieldOption() {
    if(!fieldEditor||fieldEditor.type!=='Single select')return false;
    const value=optionEditor.draft.trim();
    optionEditor.error=!value?'Enter an option name.':fieldEditor.options.includes(value)?'This option already exists.':'';
    if(!optionEditor.error){fieldEditor.options.push(value);optionEditor.draft='';}
    renderManageFields();manageDialog.querySelector('#ptn-field-option-input')?.focus({preventScroll:true});
    return !optionEditor.error;
  }
  function renderManageFields() {
    if(!manageDialog?.isConnected)return;
    const f=fieldEditor,scroll=manageDialog.querySelector('.ptn-dialog-body')?.scrollTop||0;
    manageDialog.innerHTML=dialogMarkup('Manage fields','Define the fields partners use to report account progress.',`<div class="ptn-dialog-body"><p class="ptn-error" id="ptn-field-error" role="alert">${esc(fieldError)}</p><div class="ptn-managed-field-list">${state.fields.map(field=>`<div class="ptn-manage-field">${fieldMark(field)}<div><strong>${esc(field.name)}</strong><small>${esc(field.type)}${field.options.length?` · ${esc(field.options.join(', '))}`:''}</small></div>${iconBtn(`Edit ${field.name}`,'edit-field',field.id,'edit')}${iconBtn(`Remove ${field.name}`,'remove-field',field.id,'trash')}</div>`).join('')}</div>${f?`<section class="ptn-field-editor" aria-labelledby="ptn-field-editor-title"><h3 id="ptn-field-editor-title">${esc(fieldEditorTitle())}</h3><label><span class="ptn-label">Field name</span><input id="ptn-field-name" class="ptn-field" aria-label="Field name" data-ptn-field="name" value="${esc(f.name)}" placeholder="e.g. Expected close date"></label><label><span class="ptn-label">Field type</span><span class="ptn-select ptn-field-select"><select aria-label="Field type" data-ptn-field="type">${M.TYPES.map(t=>`<option ${t===f.type?'selected':''}>${t}</option>`).join('')}</select>${icon('chevD')}</span></label>${f.type==='Single select'?fieldOptionsMarkup():''}<div class="ptn-actions">${btn('Cancel','cancel-field')}${btn('Save field','save-field','','primary')}</div></section>`:btn('Add field','new-field','','ghost ptn-add-managed-field','plus')}</div>`,btn('Done','close-dialog','','primary'));
    window.SproutsDialerSelect?.enhanceIn(manageDialog);
    manageDialog.querySelector('.ptn-dialog-body').scrollTop=scroll;
  }
  function openRequest(id) {
    const r=state.requests.find(r=>r.id===id);if(!r)return;
    requestMode={id,rejecting:false,editing:false,creditsDraft:null,error:''};
    requestDialog=openDialog('Review request','','','','ptn-review-drawer');renderRequest();requestDialog.querySelector('[data-ptn="close-dialog"]')?.focus();
  }
  function renderRequest() {
    const r=state.requests.find(r=>r.id===requestMode.id),p=partner(r.partnerId),blocked=M.conflicts(state,r),pending=r.status==='Pending';
    const title=r.type==='accounts'?'New-account request':'Quota top-up request';
    requestDialog.setAttribute('aria-label',title);
    const amounts=r.status==='Approved'?(r.approvedCredits||r.credits):(r.reviewCredits||r.credits);
    const original=r.type==='credits'?M.CREDIT_TYPES.filter(k=>r.credits[k]).map(k=>`${number(r.credits[k])} ${quotaUnit(k,r.credits[k])}`).join(' · '):'';
    const details=r.type==='accounts'?r.accounts.map(a=>{
      const conflict=blocked.find(b=>b.domain===a.domain);
      return `<div class="ptn-request-account" data-conflict="${!!conflict}"><div class="ptn-inline">${companyMark(a,true)}<div><strong>${esc(a.name)}</strong><small>${esc(a.domain)}${conflict?` · Allocated to ${esc(partner(conflict.existing.partnerId)?.name)}`:''}</small></div></div>${badge(conflict?'Already allocated':a.tier,conflict?'warning':'blue',conflict?'warning':'')}</div>`;
    }).join(''):requestMode.editing?`<section class="ptn-topup-editor"><h3>Edit amounts to approve</h3><p>The original request is retained. Quotas change only when you approve.</p><div class="ptn-quota-grid">${M.CREDIT_TYPES.map(k=>`<div><label class="ptn-label" for="ptn-review-${k}">${quotaLabel(k)}</label><input id="ptn-review-${k}" class="ptn-field" type="text" inputmode="numeric" aria-label="${quotaLabel(k)} to approve" data-ptn-credit-edit="${k}" value="${esc(requestMode.creditsDraft[k])}"></div>`).join('')}</div><small class="ptn-help">Originally requested: ${esc(original)}</small></section>`:`<div class="ptn-credit-review">${M.CREDIT_TYPES.map(k=>`<div><span>${quotaLabel(k)}</span><strong>+${number(amounts[k])}</strong><small>Quota ${number(p.quota[k])}${pending?` → ${number(p.quota[k]+amounts[k])}`:''}</small></div>`).join('')}</div><small class="ptn-help">${r.quarter.split('-').reverse().join(' ')} · Additional usage billed to your workspace.</small>${r.reviewCredits?`<p class="ptn-adjusted-request">Originally requested: ${esc(original)}. ${pending?'Adjusted amounts are awaiting approval.':r.status==='Approved'?'The approved amounts are shown above.':'The edited amounts were not applied.'}</p>`:''}`;
    const footer=!pending?btn('Done','close-dialog','','primary'):requestMode.editing?`${btn('Cancel edit','request-cancel-edit','','ghost ptn-back')}${btn('Save amounts','request-save-amounts','','primary','check')}`:`${btn('Cancel','close-dialog','','ghost ptn-back')}${requestMode.rejecting?btn('Back','request-back')+btn('Reject request','request-reject','','primary'):`${r.type==='credits'?btn('Edit amounts','request-edit-amounts','','ghost','edit'):''}${btn('Reject','request-start-reject')}${btn('Approve request','request-approve','','primary','check')}`}`;
    requestDialog.innerHTML=dialogMarkup(title,`Submitted ${new Date(r.submitted).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}`,`<div class="ptn-dialog-body"><p class="ptn-error" role="alert">${esc(requestMode.error)}</p><div class="ptn-inline">${companyMark(p,true)}<strong class="ptn-review-partner-name">${esc(p.name)}</strong>${badge(r.status,r.status==='Approved'?'positive':r.status==='Rejected'?'negative':'blue')}<span class="ptn-help" style="margin:0">${r.type==='accounts'?`${r.accounts.length} accounts`:'Quarterly quota top-up'}</span></div><div class="ptn-request-reason"><strong>Partner’s note</strong><p style="margin:5px 0 0">${esc(r.reason)}</p></div>${details}${blocked.length&&pending?`<div style="margin-top:16px">${notice(`${blocked.length} account${blocked.length===1?' is':'s are'} already allocated to another partner. Approving must preserve the current owner.`, 'warning','warning')}<label class="ptn-choice-line"><input class="ptn-check" type="checkbox" id="ptn-skip-conflicts">Exclude already allocated accounts and approve the rest</label></div>`:''}${pending&&requestMode.rejecting?`<label style="display:block;margin-top:20px"><span class="ptn-label">Reason for rejection *</span><textarea id="ptn-rejection-reason" class="ptn-field" rows="3" placeholder="Tell the partner what needs to change."></textarea></label>`:''}${!pending?`<div class="ptn-request-reason">${r.status==='Approved'?`Approved ${new Date(r.reviewedAt).toLocaleDateString('en-GB',{day:'numeric',month:'long'})}.${r.excludedCount?` ${r.excludedCount} conflicting account excluded.`:''}`:esc(r.decisionReason)}</div>`:''}</div>`,footer);
    if(requestMode.rejecting)requestDialog.querySelector('textarea')?.focus();
    if(requestMode.editing)requestDialog.querySelector('[data-ptn-credit-edit]')?.focus();
  }
  function decideRequest(decision) {
    try {
      const skip=!!requestDialog.querySelector('#ptn-skip-conflicts')?.checked;
      const reason=requestDialog.querySelector('#ptn-rejection-reason')?.value||'';
      const r=M.decide(state,requestMode.id,decision,{skipConflicts:skip,reason});persist();closeDialog(requestDialog);render();toast(`${r.type==='accounts'?'Account':'Quota'} request ${decision.toLowerCase()}.${r.excludedCount?` ${r.excludedCount} conflicting account excluded.`:''}`);
    }catch(error){requestMode.error=error.message;renderRequest();}
  }
  function openWidgetPicker() {
    widgetsDialog=openDialog('Add report widget','Use the same reporting widgets across every partner.',`<div class="ptn-dialog-body">${Object.entries(WIDGETS).map(([id,[title,desc,ico]])=>`<button type="button" class="ptn-widget-option" ${act('choose-widget',id)} ${state.widgets.includes(id)?'disabled':''}>${icon(ico)}<span><strong>${title}</strong><small>${desc}</small></span>${icon(state.widgets.includes(id)?'check':'plus')}</button>`).join('')}</div>`,btn('Done','close-dialog'),'ptn-small-dialog');
  }
  function exportReport() {
    const ps=state.partners.filter(p=>view.reportPartner==='all'||p.id===view.reportPartner);
    const rows=[['Partner','Region','Status','Allocated accounts','Working including won','Won','Expected pipeline USD','Closed deal value USD','Accounts used','Emails used','Phone numbers used']];
    ps.forEach(p=>{const a=reportingAccounts(p.id);rows.push([p.name,p.region,p.status,a.length,a.filter(a=>a.stage!=='Assigned').length,a.filter(a=>a.stage==='Won').length,a.reduce((n,a)=>n+a.pipeline,0),closedDealValue(a),p.used.accounts,p.used.emails,p.used.phones]);});
    const csv=rows.map(row=>row.map(value=>`"${String(value).replace(/"/g,'""')}"`).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`hp-partner-report-${view.period}-${state.quarter}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Partner report exported.');
  }
  function assignAccounts(confirmReassignment=false) {
    try {
      const context=assignmentContext,selected=selectedAssignmentAccounts();
      const conflicts=selected.filter(a=>a.partnerId&&a.partnerId!==view.assignPartner);
      if(conflicts.length&&!confirmReassignment){openDialog('Review account reassignment',`${conflicts.length} selected account${conflicts.length===1?' already has':'s already have'} a partner.`,`<div class="ptn-dialog-body">${notice(`Reassigning transfers access to <strong>${esc(partner(view.assignPartner)?.name)}</strong>. Each account can have one active partner.`, 'warning','warning')}${conflicts.map(a=>`<div class="ptn-request-account"><div class="ptn-inline">${companyMark(a,true)}<strong>${esc(a.name)}</strong></div><small>${esc(partner(a.partnerId)?.name)} → ${esc(partner(view.assignPartner)?.name)}</small></div>`).join('')}</div>`,`${btn('Cancel','close-dialog')}${btn('Reassign accounts','confirm-reassign','','primary')}`,'ptn-small-dialog');return;}
      const options={priority:view.priority,pipeline:view.pipeline,confirmReassignment};
      const count=context?.source==='prospects'?M.assignProspects(state,context.records,view.assignPartner,options):M.assign(state,selected.map(a=>a.id),view.assignPartner,options);
      completeAssignment(context,count,`${count} account${count===1?'':'s'} ${M.assignmentState(selected).reassign?'reassigned':'assigned'} to ${partner(view.assignPartner).name}.`);
    }catch(error){toast(error.message);}
  }
  let distributionPlan=[];
  function reviewDistribution() {
    try {
      distributionPlan=assignmentContext?.source==='prospects'?M.planProspectDistribution(state,assignmentContext.records):M.planDistribution(state,[...view.selected]);
      const groups=state.partners.map(p=>({p,accounts:distributionPlan.filter(row=>row.partnerId===p.id)})).filter(row=>row.accounts.length);
      openDialog('Review automatic distribution','Balance selected accounts across active partners with available assignment capacity.',`<div class="ptn-dialog-body">${notice('Review the allocation before applying. Your priority and expected pipeline settings apply to each account.')}<div style="margin-top:15px">${groups.map(({p,accounts})=>`<div class="ptn-request-account"><div class="ptn-inline">${companyMark(p,true)}<div><strong>${esc(p.name)}</strong><small>${pStats(p.id).allocated} of ${p.capacity||20} account slots currently used</small></div></div>${badge(`+${accounts.length} account${accounts.length===1?'':'s'}`,'blue')}</div>`).join('')}</div></div>`,`${btn('Cancel','close-dialog')}${btn(`Distribute ${distributionPlan.length} account${distributionPlan.length===1?'':'s'}`,'apply-distribution','','primary')}`,'ptn-small-dialog');
    }catch(error){toast(error.message);}
  }
  function clearFilters(){view.query='';view.status='all';view.accountPartner='all';view.tier='all';view.requestType='all';view.requestPartner='all';view.page=1;render();}
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-ptn]');if(!el)return;
    const action=el.dataset.ptn,value=el.dataset.value,d=el.closest('dialog');
    if(action==='tab'){view.tab=value;view.query='';view.page=1;setRoute(value,'pushState');render();root.querySelector(`#ptn-tab-${value}`)?.focus();}
    else if(action==='partner-detail')tracking.open(value);
    else if(action==='add-partner')openWizard();
    else if(action==='manage-fields')openManageFields();
    else if(action==='custom-field-picker')openCustomFieldPicker(el);
    else if(action==='close-custom-field-picker')closeCustomFieldPicker(true);
    else if(action==='new-wizard-field'){openManageFields();fieldEditor={name:'',type:'Text',options:[]};renderManageFields();manageDialog.querySelector('#ptn-field-name')?.focus();}
    else if(action==='edit-credits')openWizard(value,2);
    else if(action==='partner-menu'){
      const p=partner(value);
      openDialog(p.name,'Update permissions, credit quotas, and required account fields.',`<div class="ptn-dialog-body"><div class="ptn-actions" style="flex-wrap:wrap">${btn('Edit partner settings','edit-partner',p.id,'ghost','settings')}${btn('Manage credits','edit-credits-menu',p.id,'ghost','zap')}${p.status==='Invited'?btn('Resend invite','resend-invite',p.id,'ghost','mail'):''}</div><dl class="ptn-review-list" style="margin-top:24px"><dt>Workspace</dt><dd>HP × ${esc(p.name)}</dd><dt>Contact</dt><dd>${esc(p.email)}</dd><dt>Status</dt><dd>${badge(p.status,p.status==='Active'?'blue':'',p.status==='Active'?'check':'mail')}</dd></dl></div>`,btn('Done','close-dialog'),'ptn-small-dialog');
    }else if(action==='edit-partner'||action==='edit-credits-menu'){closeDialog(d);openWizard(value,action==='edit-partner'?0:2);}
    else if(action==='resend-invite'){closeDialog(d);const p=partner(value);p.activity='Invite resent just now';p.activityAt=new Date().toISOString();persist();render();toast(`Invitation resent to ${p.email}.`);}
    else if(action==='columns'){
      openDialog('Partner columns','Choose the columns shown in your partner list.',`<div class="ptn-dialog-body">${[['status','Status'],['allocated','Allocated accounts'],['emails','Emails'],['phones','Phone numbers'],['size','Employee size'],['tiers','Priority mix'],['p0','P0 accounts'],['pipeline','Pipeline'],['activity','Last activity']].map(([id,label])=>`<label class="ptn-field-option"><input type="checkbox" class="ptn-check" data-ptn-column="${id}" ${view.hiddenColumns.has(id)?'':'checked'}><strong>${label}</strong></label>`).join('')}</div>`,btn('Done','close-dialog','','primary'),'ptn-small-dialog');
    }else if(action==='sort'){if(view.sort===value)view.direction*=-1;else{view.sort=value;view.direction=1;}render();}
    else if(action==='page'){view.page+=Number(value);render();root.querySelector('.tscroll')?.scrollTo({top:0});}
    else if(action==='clear-filters')clearFilters();
    else if(action==='clear-selection'){view.selected.clear();render();}
    else if(action==='toggle-selected-accounts'){view.assignExpanded=!view.assignExpanded;renderAssignDialog();if(!view.assignExpanded)assignDialog.querySelector('.ptn-dialog-body').scrollTop=0;}
    else if(action==='priority'){view.priority=value;renderAssignDialog();}
    else if(action==='pipeline-preset'){view.pipeline=value;renderAssignDialog();}
    else if(action==='account-detail'||action==='account-signals')openAccountDetail(value,action==='account-signals'?'signals':'company');
    else if(action==='account-picker')openAccountPicker(el);
    else if(action==='account-pick'){accountDetail.id=value;renderAccountDetail();accountDialog.querySelector('[data-ptn="account-picker"]')?.focus({preventScroll:true});}
    else if(action==='account-step'){const next=accountDetail.ids.indexOf(accountDetail.id)+Number(value);if(accountDetail.ids[next]){accountDetail.id=accountDetail.ids[next];renderAccountDetail();accountDialog.querySelector(`[data-ptn="account-step"][data-value="${value}"]:not(:disabled)`)?.focus({preventScroll:true});}}
    else if(action==='account-notes')tracking.openConversation(value);
    else if(action==='open-assign')openAssignDialog();
    else if(action==='assign')assignAccounts();
    else if(action==='auto-distribute')reviewDistribution();
    else if(action==='apply-distribution'){try{const context=assignmentContext,options={priority:view.priority,pipeline:view.pipeline};const count=context?.source==='prospects'?M.applyProspectDistribution(state,context.records,distributionPlan,options):M.applyDistribution(state,distributionPlan,options);closeDialog(d);completeAssignment(context,count,`${count} accounts distributed across active partners.`);}catch(error){toast(error.message);}}
    else if(action==='confirm-reassign'){closeDialog(d);assignAccounts(true);}
    else if(action==='wizard-next')wizardNext();
    else if(action==='wizard-back'){wizard.step--;wizard.error='';renderWizard();}
    else if(action==='wizard-step'){if(wizard&&(wizard.id||Number(value)<=wizard.step)){wizard.step=Number(value);wizard.error='';renderWizard();}}
    else if(action==='cancel-wizard')cancelWizard();
    else if(action==='discard-wizard'){closeDialog(d);closeDialog(wizard.dialog);wizard=null;}
    else if(action==='close-dialog'){if(wizard?.dialog===d)cancelWizard();else{closeDialog(d);if(d===manageDialog&&wizard)renderWizard(false);}}
    else if(action==='new-field'){fieldEditor={name:'',type:'Text',options:[]};fieldError='';optionEditor={adding:false,draft:'',error:''};renderManageFields();manageDialog.querySelector('#ptn-field-name')?.focus();}
    else if(action==='edit-field'){fieldEditor=M.copy(state.fields.find(f=>f.id===value));fieldError='';optionEditor={adding:false,draft:'',error:''};renderManageFields();manageDialog.querySelector('.ptn-field-editor')?.scrollIntoView({block:'nearest'});manageDialog.querySelector('#ptn-field-name')?.focus({preventScroll:true});}
    else if(action==='cancel-field'){fieldEditor=null;fieldError='';optionEditor={adding:false,draft:'',error:''};renderManageFields();}
    else if(action==='new-field-option'){optionEditor.adding=true;optionEditor.error='';renderManageFields();manageDialog.querySelector('#ptn-field-option-input')?.focus();}
    else if(action==='add-field-option')addFieldOption();
    else if(action==='cancel-field-option'){optionEditor={adding:false,draft:'',error:''};renderManageFields();manageDialog.querySelector('[data-ptn="new-field-option"]')?.focus({preventScroll:true});}
    else if(action==='remove-field-option'){const index=Number(value);fieldEditor.options.splice(index,1);optionEditor.error='';renderManageFields();(manageDialog.querySelector(`[data-ptn="remove-field-option"][data-value="${Math.min(index,fieldEditor.options.length-1)}"]`)||manageDialog.querySelector('[data-ptn="new-field-option"]'))?.focus({preventScroll:true});}
    else if(action==='remove-field'){
      const f=state.fields.find(f=>f.id===value);
      openDialog('Remove account field?',`Remove ${esc(f.name)} from the shared field set and partners’ requirements.`, '<div class="ptn-dialog-body"><p>Values already recorded on accounts are retained.</p></div>',`${btn('Cancel','close-dialog')}${btn('Remove field','confirm-remove-field',value,'primary')}`,'ptn-small-dialog');
    }
    else if(action==='confirm-remove-field'){
      M.removeField(state,value);if(wizard){wizard.draft.requiredFields=wizard.draft.requiredFields.filter(id=>id!==value);wizard.dirty=true;}persist();closeDialog(d);fieldEditor=null;renderManageFields();toast('Field removed from partner requirements.');
    }
    else if(action==='save-field'){
      if(fieldEditor?.type==='Single select'&&optionEditor.draft.trim()&&!addFieldOption())return;
      try{const isNew=!fieldEditor.id;const f=M.saveField(state,fieldEditor,fieldEditor.id);if(isNew&&wizard){wizard.draft.requiredFields.push(f.id);wizard.dirty=true;}persist();fieldEditor=null;fieldError='';renderManageFields();toast('Field saved.');}
      catch(error){fieldError=error.message;renderManageFields();}
    }else if(action==='request-status'){view.requestStatus=value;view.page=1;render();}
    else if(action==='review-request')openRequest(value);
    else if(action==='request-edit-amounts'){const r=state.requests.find(r=>r.id===requestMode.id);requestMode.editing=true;requestMode.error='';requestMode.creditsDraft=M.copy(r.reviewCredits||r.credits);renderRequest();}
    else if(action==='request-cancel-edit'){requestMode.editing=false;requestMode.error='';renderRequest();}
    else if(action==='request-save-amounts'){try{M.updateCreditRequest(state,requestMode.id,requestMode.creditsDraft);persist();requestMode.editing=false;requestMode.error='';renderRequest();}catch(error){requestMode.error=error.message;renderRequest();}}
    else if(action==='request-start-reject'){requestMode.rejecting=true;requestMode.error='';renderRequest();}
    else if(action==='request-back'){requestMode.rejecting=false;requestMode.error='';renderRequest();}
    else if(action==='request-reject')decideRequest('Rejected');
    else if(action==='request-approve')decideRequest('Approved');
    else if(action==='add-widget')openWidgetPicker();
    else if(action==='choose-widget'){if(!state.widgets.includes(value))state.widgets.push(value);persist();closeDialog(widgetsDialog);render();toast(`${WIDGETS[value][0]} widget added.`);}
    else if(action==='remove-widget'){state.widgets=state.widgets.filter(id=>id!==value);persist();render();}
    else if(action==='export-report')exportReport();
  });
  document.addEventListener('input',event=>{
    const el=event.target;
    if(el.dataset.ptnInput==='search'){view.query=el.value;view.page=1;render();}
    if(el.dataset.ptnInput==='pipeline')view.pipeline=el.value;
    if(el.dataset.ptnDraft&&wizard){wizard.draft[el.dataset.ptnDraft]=el.type==='checkbox'?el.checked:el.value;wizard.dirty=true;}
    if(el.dataset.ptnQuota&&wizard){wizard.draft.quota[el.dataset.ptnQuota]=el.value.trim();wizard.dirty=true;}
    if(el.dataset.ptnCreditEdit&&requestMode?.editing)requestMode.creditsDraft[el.dataset.ptnCreditEdit]=el.value;
    if(el.dataset.ptnInput==='field-option'){optionEditor.draft=el.value;}
    if(el.dataset.ptnField&&fieldEditor){fieldEditor[el.dataset.ptnField]=el.value;if(el.dataset.ptnField==='name'){const title=manageDialog.querySelector('#ptn-field-editor-title');if(title)title.textContent=fieldEditorTitle();}}
  });
  document.addEventListener('change',event=>{
    const el=event.target,key=el.dataset.ptnChange;
    if(key==='select-account'){if(el.checked)view.selected.add(el.value);else view.selected.delete(el.value);render();}
    else if(key==='select-page'){accountRows().slice((view.page-1)*20,view.page*20).forEach(a=>el.checked?view.selected.add(a.id):view.selected.delete(a.id));render();}
    else if(key==='suggested-priority'){view.priority=el.checked?'suggested':'P0';renderAssignDialog();}
    else if(key&&!key.startsWith('tracking-')){view[key]=el.value;if(key==='assignPartner')renderAssignDialog();else{view.page=1;render();}}
    if(el.dataset.ptnDraft&&wizard){wizard.draft[el.dataset.ptnDraft]=el.type==='checkbox'?el.checked:el.value;wizard.dirty=true;if(el.dataset.ptnDraft==='personalization'){const box=wizard.dialog.querySelector('#ptn-personalization-features');box.hidden=!el.checked;box.disabled=!el.checked;}}
    if(el.dataset.ptnPersonalization&&wizard){wizard.draft.personalizationFeatures[el.dataset.ptnPersonalization]=el.checked;wizard.dirty=true;}
    if(el.dataset.ptnRequired&&wizard){const id=el.dataset.ptnRequired;wizard.draft.requiredFields=el.checked?[...new Set([...wizard.draft.requiredFields,id])]:wizard.draft.requiredFields.filter(fid=>fid!==id);wizard.dirty=true;syncWizardFieldSelection();}
    if(el.dataset.ptnColumn){el.checked?view.hiddenColumns.delete(el.dataset.ptnColumn):view.hiddenColumns.add(el.dataset.ptnColumn);render();}
    if(el.dataset.ptnField==='type'&&fieldEditor){fieldEditor.type=el.value;renderManageFields();}
  });
  document.addEventListener('keydown',event=>{
    if(event.target.id==='ptn-field-option-input'&&event.key==='Enter'){event.preventDefault();addFieldOption();return;}
    if(event.target.id==='ptn-field-option-input'&&event.key==='Escape'){event.preventDefault();event.stopPropagation();optionEditor={adding:false,draft:'',error:''};renderManageFields();manageDialog.querySelector('[data-ptn="new-field-option"]')?.focus({preventScroll:true});return;}
    const tab=event.target.closest('#partners-workspace .ptn-nav [role="tab"]');
    if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const index=allowedTabs.indexOf(view.tab);view.tab=event.key==='Home'?allowedTabs[0]:event.key==='End'?allowedTabs[3]:allowedTabs[(index+(event.key==='ArrowRight'?1:3))%4];view.query='';view.page=1;setRoute(view.tab);render();root.querySelector(`#ptn-tab-${view.tab}`)?.focus();}
    if(wizard?.dialog.contains(event.target)&&event.key==='Enter'&&event.target.tagName==='INPUT'&&!['checkbox','radio'].includes(event.target.type)){event.preventDefault();wizardNext();}
  });
  addEventListener('popstate',()=>{const tab=new URLSearchParams(location.search).get('partners');if(allowedTabs.includes(tab)){view.tab=tab;view.query='';view.page=1;tracking?.syncRoute();if(root?.isConnected)render();else goModule('partners');}});
  function assignmentFor(record) {
    const domain=M.normalizeDomain(record.domain);
    return state.accounts.find(a=>a.partnerId&&(domain?M.normalizeDomain(a.domain)===domain:a.name.toLowerCase()===String(record.name||'').toLowerCase()));
  }
  function recordEnrichment(record,details) {
    const account=record&&assignmentFor(record);if(!account)return false;
    M.recordPartnerEnrichment(state,account.id,details);persist();if(root?.isConnected&&S.module==='partners')render();return true;
  }
  window.SproutsPartners={mount,recordEnrichment,assignmentFor,openProspectAssignment,prospectAssignmentState,renderCompanyLogoForId:(id,small=true)=>companyMark(partner(id),small),renderProspectPartner:record=>{const a=assignmentFor(record),p=a&&partner(a.partnerId);return p?`<span class="ptn-inline">${companyMark(p,true)}${badge(p.name,'blue')}</span>`:'';},getAssignments:()=>state.accounts.filter(a=>a.partnerId).map(a=>({...a,partnerName:partner(a.partnerId)?.name})),getState:()=>M.copy(state)};
  const priorGoModule=goModule;
  goModule=function(module){if(module!=='partners'){reportLayoutObserver?.disconnect();const url=new URL(location.href);if(url.searchParams.has('partners')){url.searchParams.delete('partners');url.searchParams.delete('partner');history.replaceState({},'',url);}for(const d of dialogs)closeDialog(d);wizard=null;tracking?.syncRoute();}const result=priorGoModule(module);if(module==='partners')openPane(false);return result;};
  document.getElementById('savant-studio-frame')?.addEventListener('load',()=>{if(S.module==='partners')openPane(false);},{once:true});
  persist();
  function start(){if(new URLSearchParams(location.search).has('partners')||S.module==='partners')goModule('partners');else if(S.module==='prospects'){renderPTable();renderPBulk();}}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
