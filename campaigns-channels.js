/* Campaign channel settings. Local state only; never connects or sends. */
(function (root) {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const countries = ['United States', 'Singapore', 'Australia', 'United Kingdom', 'India', 'Canada', 'Germany', 'United Arab Emirates'];
  const countryCodes = {'United States':'US',Singapore:'SG',Australia:'AU','United Kingdom':'GB',India:'IN',Canada:'CA',Germany:'DE','United Arab Emirates':'AE'};
  const countryFlag = name => String.fromCodePoint(...[...(countryCodes[name]||'')].map(char=>127397+char.charCodeAt(0)));
  const countryMark = name => `<span class="st-country-flag cp-country-flag" aria-hidden="true">${countryFlag(name)}</span>`;
  const registryByCountry = {'United States':'FTC Do Not Call Registry',Singapore:'PDPC Do Not Call Registry',Australia:'ACMA Do Not Call Register','United Kingdom':'TPS / CTPS',India:'TRAI DND',Canada:'CRTC National DNCL'};
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const scopes = ['Company-wide', 'Team', 'Personal'];
  const agents = ['Ridge · outbound qualifier', 'Collections · payment date', 'Rep dialer pool'];
  const tabs = [['mailboxes', 'Mailboxes & domains'], ['linkedin', 'LinkedIn seats'], ['phone', 'Phone numbers'], ['rules', 'Calling rules']];
  const generalSections = [
    ['mailboxes', 'Email accounts', 'mail'],
    ['linkedin', 'LinkedIn accounts', 'li-neutral'],
    ['schedules', 'Schedules', 'clock'],
    ['reply-statuses','Reply statuses','mail']
  ];
  const mailboxProviders = ['Google Workspace', 'Microsoft 365', 'SMTP / IMAP'];
  const mailboxDeliverySamples = {kartikay:2840, ankit:1836, sales:418, hello:256, outreach:0};
  const linkedinLifetimeSamples = {
    kartikay:[412, 36, 658, 107], ankit:[328, 21, 491, 63], priya:[26, 0, 44, 6], meera:[508, 52, 620, 89]
  };
  const shared = root.SproutsCampaignSettingsModel;
  function defaults() {
    return {
      version: 1,
      seats: [
        {id:'kartikay', name:'Kartikay Dhar', owner:'Kartikay', plan:'Sales Navigator', status:'Healthy', invites:18, messages:31, inviteCap:25, messageCap:60, accepted:'34%', pending:142},
        {id:'ankit', name:'Ankit Rao', owner:'Ankit', plan:'Premium', status:'Healthy', invites:12, messages:22, inviteCap:20, messageCap:50, accepted:'28%', pending:96},
        {id:'priya', name:'Priya', owner:'Priya', plan:'Free · ramp week 2 of 3', status:'Warming', invites:6, messages:9, inviteCap:10, messageCap:30, accepted:null, pending:21},
        {id:'meera', name:'Meera', owner:'Meera', plan:'Sales Navigator', status:'Needs reconnect', invites:0, messages:0, inviteCap:25, messageCap:60, accepted:'31%', pending:388}
      ],
      numbers: [
        {id:'nashville',number:'+1 (615) 555 0142',location:'Nashville, TN · United States',country:'United States',agent:'Ridge · outbound qualifier',capabilities:'Voice · SMS · MMS',acquired:'12 Aug',cost:'15 cr',status:'Connected'},
        {id:'san-francisco',number:'+1 (415) 555 0168',location:'San Francisco, CA · United States',country:'United States',agent:'Rep dialer pool',capabilities:'Voice · SMS',acquired:'3 Sep',cost:'15 cr',status:'Connected'},
        {id:'singapore',number:'+65 6011 2240',location:'Singapore',country:'Singapore',agent:'',capabilities:'Voice',acquired:'28 Sep',cost:'40 cr',status:'Not connected'}
      ],
      setupDrafts: [],
      schedules: shared ? [
        {...shared.newSchedule(),id:'schedule-us',name:'US business hours'},
        {...shared.newSchedule(),id:'schedule-india',name:'India business hours',country:'IN',timezone:'Asia/Kolkata'}
      ] : [],
      protection: {tasks:true, withdraw:true, withdrawAfter:21, pendingLimit:300, pauseWarning:true},
      calling: {recordingRetention:'90 days',countries:['United States','Singapore'], blocked:[
        {id:'block-lena',key:'phone:+14155550183',label:'Lena Fischer · Freshworks',detail:'+1 415 555 0183',scope:'Company-wide',reason:'Asked not to be called again · call 14 Sep, Pricing-intent',added:'14 Sep',type:'Person'},
        {id:'block-acme',key:'domain:acme-health.com',label:'acme-health.com',detail:'Whole company',scope:'Company-wide',reason:'Active customer · account team owns the relationship',added:'2 Sep',type:'Company'},
        {id:'block-singapore',key:'phone:+6581234477',label:'+65 8123 4477',detail:'Phone number',scope:'Team',reason:'Opted out during the spring campaign',added:'28 Aug',type:'Phone'},
        {id:'block-okafor',key:'email:r.okafor@medstar.org',label:'r.okafor@medstar.org',detail:'Email address',scope:'Personal',reason:'Former colleague',added:'21 Aug',type:'Email'}
      ], scopes:['Company-wide','Team'], days:['Mon','Tue','Wed','Thu','Fri'], start:'09:00', end:'18:00', timezone:'Recipient timezone'},
      audit: [
        {id:'audit-block',when:'Today 09:40',actor:'System',text:'Blocked +1 415 555 0183 company-wide: call ended “Do not call again” (Pricing-intent, step 3).'},
        {id:'audit-number',when:'28 Sep 14:02',actor:'Kartikay Dhar',text:'Bought +65 6011 2240 (Singapore) · 40 cr setup, 40 cr a month.'},
        {id:'audit-allowed',when:'12 Sep 11:15',actor:'Kartikay Dhar',text:'Allowed Singapore · note: “Outbound team · 1,000 SG numbers, PDPC checked first.”'},
        {id:'audit-company',when:'2 Sep 17:30',actor:'Priya Nair',text:'Blocked acme-health.com company-wide.'}
      ]
    };
  }
  function create(deps) {
    const {getDb, E, icon, btn, input, select, checkbox, section, status, dialog, closeDialog, save, render:paint, notify, readableTime, campaignEmoji} = deps;
    let activeTab = 'mailboxes', editing = null, dbIdentity = null;
    let generalSection = 'mailboxes', generalAccount = null, detailTab = 'safety', scheduleDraft = null;
    let scheduleGridController = null;
    const mailboxSelection = new Set();
    const mailboxChecks = new Map();
    const mailboxStats = new Intl.NumberFormat();
    const disclosureState=new Map();
    const mailboxPageSize = 20;
    const mailboxFilters = [
      ['all','All mailboxes'], ['attention','Needs attention'], ['Paused','Paused'],
      ['Warming','Warming up'], ['ready','Ready to send']
    ];
    const mailboxSorts = [['attention','Needs attention first'],['bounce','Highest bounce rate'],['name','Mailbox A–Z']];
    const mailboxVoices = ['Professional','Conversational','Concise'];
    let mailboxView = {query:'', filter:'all', sort:'attention', page:1};
    const query = selector => document.querySelector('#cpDialog ' + selector);
    const uid = () => 'channel-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,7);
    function state() {
      const db = getDb();
      if (db !== dbIdentity) {
        dbIdentity = db;
        editing = null;
        activeTab = 'mailboxes';
        generalSection = 'mailboxes';
        generalAccount = null;
        detailTab = 'safety';
        scheduleDraft = null;
        mailboxSelection.clear();
        mailboxChecks.clear();
        disclosureState.clear();
        mailboxView = {query:'', filter:'all', sort:'attention', page:1};
      }
      if (!db.channelSettings) db.channelSettings = defaults();
      const s = db.channelSettings, initial = defaults();
      for (const key of Object.keys(initial)) if (s[key] === undefined) s[key] = initial[key];
      s.calling = {...initial.calling, ...s.calling};
      s.protection = {...initial.protection, ...s.protection};
      return s;
    }
    function record(text, actor = 'Kartikay') {
      const s = state();
      s.audit.unshift({id:uid(), at:new Date().toISOString(), actor, text});
      s.audit = s.audit.slice(0,100);
    }
    function commit(text, message = 'Changes saved.') {
      record(text);
      const saved = save();
      closeDialog(); editing = null; paint();
      notify(saved === false ? 'Changes remain in this tab. Browser storage is unavailable.' : message);
    }
    const action = (label, type, id, kind = 'ghost') => btn(label, 'channel-' + type, kind, id ? `data-id="${E(id)}"` : '');
    // Canonical Lucide v1.8.0 geometry, scoped to Campaigns Channels.
    const channelGlyphs = {
      send:'<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.5.5 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.113 1.112z"/><path d="m21.854 2.147-10.94 10.939"/>',
      inbox:'<path d="M22 13h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 13v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-7.89A2 2 0 0 0 16.72 4H7.28a2 2 0 0 0-1.83 1.11z"/>',
      mail:'<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
      users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
      phone:'<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
      roleShield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
      globe:'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
      pulse:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
      clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6h4"/>',
      settings:'<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
      chevR:'<path d="m9 18 6-6-6-6"/>',
      pause:'<circle cx="12" cy="12" r="10"/><line x1="10" x2="10" y1="15" y2="9"/><line x1="14" x2="14" y1="15" y2="9"/>',
      play:'<path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"/><circle cx="12" cy="12" r="10"/>',
      link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
      edit:'<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/>',
      minusCircle:'<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/>'
    };
    const channelIcon = (glyph, cls = 'ic', size = 16) => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${channelGlyphs[glyph]}</svg>`;
    const rowAction = (label, type, glyph, attrs = '') => btn(`${channelIcon(glyph,'ic sm',13)}<span>${E(label)}</span>`, type, 'ghost', `${attrs} data-channel-row-action`);
    const count = value => value === null || value === undefined ? '—' : E(value);
    function table(headers, rows, label) {
      return `<div class="cp-table tablecard cp-channel-table" data-channel-table="${E(label)}" role="region" tabindex="0" aria-label="${E(label)}"><table class="grid" data-column-dnd="off"><thead><tr>${headers.map(h=>`<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
    }
    function empty(title, text, button = '') {
      return `<div class="cp-empty"><h3>${E(title)}</h3><p>${E(text)}</p>${button}</div>`;
    }
    function draftRows(kind) {
      const rows = state().setupDrafts.filter(d=>d.kind===kind);
      if (!rows.length) return '';
      return section('Connection setup', `<div class="cp-panel">${rows.map(d=>`<div class="cp-line"><div class="cp-grow"><strong>${E(d.label)}</strong><p class="cp-muted">${E(d.provider)}</p></div>${status('Draft')}${action('Continue setup','setup-edit',d.id)}${action('Remove','setup-remove',d.id)}</div>`).join('')}</div>`);
    }
    function channelHeading(title,description,glyph,tone,actions='') {
      return `<div class="cp-section-head cp-channel-heading"><div class="cp-channel-heading-main"><span class="cp-channel-icon" data-tone="${tone}" aria-hidden="true">${glyph==='li'?icon('li','ic'):channelIcon(glyph,'ic')}</span><div><h2>${E(title)}</h2><p class="cp-sub">${E(description)}</p></div></div>${actions}</div>`;
    }
    function rememberDisclosures(){if(typeof document==='undefined')return;document.querySelectorAll('#campaigns [data-channel-disclosure]').forEach(el=>disclosureState.set(el.dataset.channelDisclosure,el.open));}
    const metric = (mailbox, key) => mailbox[key] == null || mailbox[key] === '' || !Number.isFinite(+mailbox[key])
      ? null : +mailbox[key];
    function mailboxHealth(mailbox, protection) {
      const bounce = metric(mailbox,'bounceRate'), complaints = metric(mailbox,'complaintRate');
      const highBounce = bounce !== null && bounce >= parseFloat(protection.bounce || '5%');
      const highComplaints = complaints !== null && complaints >= parseFloat(protection.complaints || '0.1%');
      const issues = [];
      if (!mailbox.dns) issues.push('Authentication needs attention');
      if (highBounce) issues.push('High bounce rate');
      if (highComplaints) issues.push('High complaint rate');
      if (!['Healthy','Warming','Paused'].includes(mailbox.status)) issues.push('Connection needs attention');
      const needsAttention = mailbox.status === 'Paused' || issues.length > 0;
      return {bounce, highBounce, issues, needsAttention, ready:mailbox.status === 'Healthy' && !needsAttention};
    }
    function mailboxList() {
      const db = getDb(), protection = db.protection || {}, query = mailboxView.query.trim().toLowerCase();
      const mailboxes = (db.mailboxes || []).map(mailbox => ({...mailbox, ...mailboxHealth(mailbox,protection)}));
      const matches = ({email, provider, status, needsAttention, ready}) => {
        if (query && ![email, provider || 'Google Workspace'].some(value => value.toLowerCase().includes(query))) return false;
        const filter = mailboxView.filter;
        return filter === 'all' || (filter === 'attention' ? needsAttention : filter === 'ready' ? ready : status === filter);
      };
      const byName = (a,b) => a.email.localeCompare(b.email);
      const rank = m => m.needsAttention ? 0 : m.status === 'Warming' ? 1 : 2;
      const byBounce = (a,b) => (b.bounce ?? -1) - (a.bounce ?? -1);
      const sort = mailboxView.sort === 'name' ? byName
        : mailboxView.sort === 'bounce' ? (a,b) => byBounce(a,b) || byName(a,b)
        : (a,b) => rank(a) - rank(b) || byBounce(a,b) || byName(a,b);
      const visible = mailboxes.filter(matches).sort(sort);
      const total = visible.length, pages = Math.max(1,Math.ceil(total / mailboxPageSize));
      mailboxView.page = Math.min(Math.max(1,mailboxView.page),pages);
      const offset = (mailboxView.page - 1) * mailboxPageSize;
      return {mailboxes, rows:visible.slice(offset,offset + mailboxPageSize), total, pages, offset};
    }
    const displayTotal = value => Number.isFinite(value) ? mailboxStats.format(value) : '—';
    const generalIsOpen = () => !!document.querySelector('.cp-general-settings');
    function selectionControl(label, attributes, checked) {
      return `<label class="cbox cp-contact-check cp-account-select"><input type="checkbox" aria-label="${E(label)}" ${attributes} ${checked?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path class="cp-check-mark" d="m5 12.5 4.5 4.5L19 7.5"/><path class="cp-check-minus" d="M6 12h12"/></svg></label>`;
    }
    function mailboxBulkBar() {
      if (!mailboxSelection.size) return '';
      const selected = mailboxSelection.size;
      const control = (label, glyph, key) => `<button type="button" class="bulk-act" data-cp="channel-${key}">${icon(glyph)}<span>${label}</span></button>`;
      return `<div class="bulkbar cp-account-bulk" role="group" aria-label="Selected mailbox actions"><span class="cnt num" role="status">${selected} selected</span>${control('Add to sequence','plus','mailbox-bulk-add')}${control('Retest domain health','roleShield','mailbox-bulk-retest')}<span class="bulk-div"></span><button type="button" class="bulk-x" aria-label="Clear mailbox selection" data-cp="channel-mailbox-bulk-clear">${icon('x')}</button></div>`;
    }
    function mailboxTable(rows, general) {
      const percent = value => value === null ? '—' : `${value}%`;
      const headers = general ? ['Mailbox','Health','Total delivered','Daily limit','Actions'] : ['Mailbox','Health','Bounce','Daily cap','Actions'];
      const result = table(headers, rows.map(m => {
        const attributes = `data-id="${E(m.id)}"`;
        const toggle = general && m.status === 'Needs reconnect'
          ? rowAction('Reconnect','channel-mailbox-reconnect','link',attributes)
          : general && m.status === 'Needs connection'
          ? rowAction('Connect','channel-mailbox-connect','link',attributes)
          : m.status === 'Paused'
          ? rowAction('Resume','mailbox-pause','play',attributes)
          : ['Healthy','Warming'].includes(m.status) ? rowAction('Pause','mailbox-pause','pause',attributes) : '';
        const identityText = `<span class="cp-channel-icon" data-tone="email" aria-hidden="true">${channelIcon('mail','ic')}</span><span><strong>${E(m.email)}</strong><small class="cp-sub">${E(m.provider || 'Google Workspace')}</small></span></span>`;
        const identity = general
          ? `<button type="button" class="cp-mailbox-identity cp-account-identity" data-cp="channel-general-account" ${attributes}>${identityText}</button>`
          : `<span class="cp-mailbox-identity">${identityText}</span>`;
        const label = m.status === 'Healthy' && m.needsAttention ? 'Needs attention' : m.status;
        const selected = general && mailboxSelection.has(m.id);
        const rowSelection = general ? `<td class="cp-account-select-cell">${selectionControl('Select '+m.email, `data-channel-select-mailbox="${E(m.id)}"`, selected)}</td>` : '';
        return `<tr ${selected?'data-selected':''}>${rowSelection}<td>${identity}</td><td>${status(label)}${m.issues.length ? `<small class="cp-sub">${E(m.issues.join(' · '))}</small>` : ''}</td>
          <td class="cp-mailbox-rate ${!general&&m.highBounce?'is-high':''}">${general?displayTotal(metric(m,'totalDelivered') ?? mailboxDeliverySamples[m.id]):percent(m.bounce)}</td><td>${general?`${E(m.cap)}/day`:`<input class="cp-input cp-cap" type="number" min="1" max="100" value="${E(m.cap)}" data-mailbox-cap="${E(m.id)}" aria-label="Daily cap for ${E(m.email)}">`}</td>
          <td><span class="cp-mailbox-actions">${toggle}${general ? '' : rowAction('Edit','channel-mailbox-edit','edit',`${attributes} aria-label="Edit ${E(m.email)}"`)}</span></td></tr>`;
      }), general ? 'Email accounts' : 'Sending mailboxes');
      return general ? result.replace('<thead><tr>', `<thead><tr><th scope="col" class="cp-account-select-cell">${selectionControl('Select all mailboxes on this page','data-channel-select-all',rows.every(m=>mailboxSelection.has(m.id)))}</th>`) : result;
    }
    function mailboxResults(general = false) {
      const {mailboxes, rows, total, pages, offset} = mailboxList();
      if (!rows.length) {
        return mailboxes.length
          ? empty('No matching mailboxes','Try a different search or health filter.',action('Clear filters','mailbox-clear'))
          : empty('No mailboxes connected','Add an email account to choose it as a campaign sender.');
      }
      const pager = (label, page, glyph, disabled) => btn(deps.icon(glyph),'channel-mailbox-page','ghost',
        `data-value="${page}" aria-label="${label}" ${disabled?'disabled':''}`);
      return mailboxTable(rows, general) + `<div class="cp-mailbox-pagination"><output aria-live="polite">${offset + 1}–${offset + rows.length} of ${total}</output><div class="cp-actions">
        ${pager('Previous mailbox page',mailboxView.page - 1,'chevL',mailboxView.page === 1)}
        <span>${mailboxView.page} / ${pages}</span>
        ${pager('Next mailbox page',mailboxView.page + 1,'chevR',mailboxView.page === pages)}
      </div></div>`;
    }
    function mailboxManager(general = false) {
      const {mailboxes} = mailboxList();
      const summary = [
        ['attention','Needs attention',m=>m.needsAttention],
        ['ready','Ready to send',m=>m.ready],
        ['Warming','Warming up',m=>m.status==='Warming'&&!m.needsAttention]
      ];
      return `<div class="cp-mailbox-summary" aria-label="Mailbox status summary">${summary.map(([value,label,test])=>
        `<div data-health="${value}"><span class="cp-mailbox-summary-dot" aria-hidden="true"></span><strong>${mailboxes.filter(test).length}</strong><span>${label}</span></div>`).join('')}</div>
        <section class="cp-mailbox-manager" aria-label="Sending mailboxes">
          <div class="cp-mailbox-toolbar">
            <label class="psearch"><span class="sr-only">Search mailboxes</span>${deps.icon('search')}<input type="search" id="cpMailboxSearch" aria-label="Search mailboxes" placeholder="Search mailboxes…" value="${E(mailboxView.query)}"></label>
            ${select('Health filter',mailboxView.filter,mailboxFilters,'data-mailbox-filter')}
            ${select('Sort mailboxes',mailboxView.sort,mailboxSorts,'data-mailbox-sort')}
          </div>
          <div id="cpMailboxResults">${mailboxResults(general)}</div>
          ${general ? '<div id="cpMailboxBulk">'+mailboxBulkBar()+'</div>' : ''}
        </section>`;
    }
    function updateMailboxResults() {
      const results = document.querySelector('#cpMailboxResults');
      if (results) results.innerHTML = mailboxResults(generalIsOpen());
      syncMailboxSelection();
    }
    function syncMailboxSelection() {
      const list = document.querySelector('.cp-general-settings #cpMailboxResults');
      if (!list) return;
      const page = [...list.querySelectorAll('[data-channel-select-mailbox]')];
      const master = list.querySelector('[data-channel-select-all]');
      let count = 0;
      page.forEach(control => {
        control.checked = mailboxSelection.has(control.dataset.channelSelectMailbox);
        control.closest('tr').toggleAttribute('data-selected', control.checked);
        if (control.checked) count++;
      });
      if (master) {
        master.checked = count === page.length && page.length > 0;
        master.indeterminate = count > 0 && count < page.length;
      }
      const host = document.querySelector('#cpMailboxBulk');
      if (host) host.innerHTML = mailboxBulkBar();
    }
    function mailboxContent(){
      rememberDisclosures();
      const db=getDb(),boxes=db.mailboxes||[],domains=[...new Set(boxes.map(m=>m.email.split('@')[1]))],protection=db.protection||{};
      const percent = value => value === null ? '—' : `${value}%`;
      const metrics=table(['Mailbox','Sent today','Bounce','Complaints','Inbox'],boxes.map(m=>
        `<tr><td>${E(m.email)}</td><td>${count(metric(m,'sentToday'))} / ${E(m.cap)}</td><td>${percent(metric(m,'bounceRate'))}</td><td>${percent(metric(m,'complaintRate'))}</td><td>${percent(metric(m,'inboxRate'))}</td></tr>`),'Mailbox metrics');
      const controls=`<div class="cp-channel-protection">${select('Pause when bounce rate exceeds',protection.bounce||'5%',['3%','5%','8%'],'data-protection="bounce"')}${select('Pause when spam complaints reach',protection.complaints||'0.1%',['0.1%','0.2%','0.3%'],'data-protection="complaints"')}<div class="cp-channel-protection-checks">${[['dns','Pause sending if domain authentication fails'],['blocklist','Pause domains that appear on a blocklist'],['verify','Skip addresses that fail verification at send time'],['ooo','Pause out-of-office contacts until their return date'],['move','Move in-flight contacts when a mailbox pauses']].map(([key,label])=>checkbox(label,protection[key]!==false,`data-protection="${key}"`)).join('')}</div></div>`;
      return `<div class="cp-stack cp-channels-mailboxes">${mailboxManager()}<p class="cp-muted cp-channel-caption">Daily caps apply across campaigns.</p>${disclosure('Deliverability metrics',boxes.length+' mailboxes',metrics)}<section class="cp-channel-domains" aria-labelledby="cpSendingDomains"><h3 id="cpSendingDomains" tabindex="-1">Sending domains</h3><div class="cp-panel">${domains.map(domain=>{const group=boxes.filter(m=>m.email.endsWith('@'+domain)),ok=group.every(m=>m.dns),tracking=db.domainTracking?.[domain];return `<div class="cp-domain-row"><span class="cp-channel-icon" data-tone="rules" aria-hidden="true">${channelIcon('globe','ic')}</span><div class="cp-domain-details"><div class="cp-domain-identity"><strong>${E(domain)}</strong><span class="cp-muted">${group.length} ${group.length===1?'mailbox':'mailboxes'}</span></div><div class="cp-domain-facts"><div class="cp-domain-fact"><span>Authentication</span><strong class="${ok?'cp-domain-ok':'cp-domain-warning'}">${ok?'SPF, DKIM &amp; DMARC pass':'DMARC needs attention'}</strong>${ok?'':btn('Fix DMARC','domain-fix','ghost',`data-value="${E(domain)}"`)}</div><div class="cp-domain-fact"><span>Tracking</span><strong>${E(tracking||'Not configured')}</strong>${btn(tracking?'Edit tracking':'Set up tracking','tracking-setup','ghost',`data-value="${E(domain)}"`)}</div></div></div></div>`;}).join('')||'<p class="cp-muted">Domains appear when you add a mailbox.</p>'}</div></section>${disclosure('Automatic protection',`Bounce threshold ${protection.bounce||'5%'} · complaint threshold ${protection.complaints||'0.1%'} · ${['dns','blocklist','verify','ooo','move'].filter(key=>protection[key]!==false).length} safeguards on`,controls)}${disclosure('Activity',(db.mailboxLog||[]).length+' mailbox changes',`<div class="cp-panel">${(db.mailboxLog||[]).map(item=>`<div class="cp-line"><time class="cp-muted">${E(new Date(item.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))}</time><span>${E(item.text)}</span></div>`).join('')||'<div class="cp-line cp-muted">Mailbox changes will appear here.</div>'}</div>`)}</div>`;
    }
    function mailboxes() {
      return `<div class="cp-stack">${channelHeading('Mailboxes & domains','Manage workspace accounts and shared limits. Choose campaign senders in Settings.','mail','email',action('Add mailbox','mailbox-provider'))}${mailboxContent()}${draftRows('mailbox')}</div>`;
    }
    function seatPhoto(seat) {
      if (seat.photo) return seat.photo;
      const name = seat.name.trim().toLowerCase();
      if (!name.includes(' ')) return null;
      const candidates = (deps.people?.() || []).filter(person => person.name?.trim().toLowerCase() === name);
      return candidates.length === 1 ? candidates[0].photo : null;
    }
    function ownerDetails(owner) {
      const seat = state().seats.find(item => item.owner === owner);
      return seat ? {name:seat.name, photo:seatPhoto(seat)} : null;
    }
    function seatIdentity(seat){
      const initials=seat.name.trim().split(/\s+/).map(part=>part[0]).slice(0,2).join('');
      const photo=seatPhoto(seat);
      const tone=['blue','violet','teal','amber'][[...(seat.id||seat.name)].reduce((sum,char)=>sum+char.charCodeAt(0),0)%4];
      return photo?`<img class="cp-seat-avatar" src="${E(photo)}" alt="" loading="lazy">`:`<span class="cp-seat-avatar" data-tone="${tone}" aria-hidden="true">${E(initials)}</span>`;
    }
    function settingsSeats() {
      const seats = state().seats;
      return seats.map(seat=>({
        key:seats.filter(item=>item.owner===seat.owner).length===1 ? seat.owner : seat.id,
        name:seat.name, avatar:seatIdentity(seat), available:['Healthy','Warming','Active'].includes(seat.status), status:seat.status
      }));
    }
    function linkedin() {
      const s = state();
      return `<div class="cp-stack">${channelHeading('LinkedIn seats','Review seat health, daily usage and shared protection rules.','li','linkedin',btn('Connect seat','channel-connect','ghost','data-kind="linkedin" data-provider="LinkedIn"'))}${table(['Seat','Status','Invites today','Messages today','Accepted · 30d','Pending','Limits','Actions'], s.seats.map(seat=>`<tr><td><span class="co-cell cp-channel-person">${seatIdentity(seat)}<span><strong>${E(seat.name)}</strong><small class="cp-sub" style="display:block">${E(seat.plan)}</small></span></span></td><td>${status(seat.status)}</td><td>${count(seat.invites)} / ${seat.inviteCap}</td><td>${count(seat.messages)} / ${seat.messageCap}</td><td>${count(seat.accepted)}</td><td>${count(seat.pending)}</td><td>${action(seat.inviteCap + ' invites/day','seat-edit',seat.id)}</td><td>${seat.status==='Needs reconnect'?rowAction('Reconnect','channel-seat-reconnect','link',`data-id="${E(seat.id)}"`):rowAction(seat.status==='Paused'?'Resume':'Pause','channel-seat-toggle',seat.status==='Paused'?'play':'pause',`data-id="${E(seat.id)}"`)}</td></tr>`), 'LinkedIn seats')}${disclosure('Seat protection','Shared rules for all LinkedIn seats',`<div class="cp-panel">${[
        ['Limited or disconnected seats',s.protection.tasks?'Create manual tasks':'Hold LinkedIn steps'],
        ['Withdraw old invitations',s.protection.withdraw?'After '+s.protection.withdrawAfter+' days':'Off'],
        ['Pending invitation limit',s.protection.pendingLimit],
        ['Pause on a LinkedIn warning',s.protection.pauseWarning?'On':'Off']
      ].map(([label,value])=>`<div class="cp-line"><span class="cp-grow">${E(label)}</span><span>${E(value)}</span></div>`).join('')}</div>`,'protection-edit')}${draftRows('linkedin')}</div>`;
    }
    function phone() {
      const rows = state().numbers;
      return `<div class="cp-stack">${channelHeading('Phone numbers','Manage number assignments, capabilities and monthly costs.','phone','phone',btn('Add number','channel-connect','ghost','data-kind="phone" data-provider="Calling provider"'))}${rows.length ? table(['Phone number','Assignment & capabilities','Acquired','Monthly cost','Actions'],rows.map(n=>`<tr><td><span class="cp-phone-identity"><span class="cp-channel-icon" data-tone="phone" aria-hidden="true">${channelIcon('phone','ic')}</span><span><strong>${E(n.number)}</strong><small class="cp-sub">${E(n.location || n.country || '')}</small></span></span></td><td><div class="cp-phone-assignment"><strong>${E(n.agent || 'Unassigned')}</strong><span class="cp-phone-capabilities">${channelIcon('phone','ic xs')}<span>${E(n.capabilities || 'Voice')}</span></span>${n.assignmentDraft?`<small class="cp-sub">Draft: ${E(n.assignmentDraft)}</small>`:''}</div></td><td>${E(n.acquired || '—')}</td><td>${E(n.cost || '—')}</td><td>${rowAction(n.agent?'Change agent':'Connect','channel-number-edit',n.agent?'edit':'link',`data-id="${E(n.id)}"`)}${rowAction('Release','channel-number-release','minusCircle',`data-id="${E(n.id)}"`)}</td></tr>`),'Phone numbers') : empty('No phone numbers connected','Add a number to configure its owner and calling limits.')}${draftRows('phone')}</div>`;
    }
    function disclosure(title, summary, body, edit) {
      const key=title.toLowerCase().replace(/[^a-z0-9]+/g,'-');
      const [glyph,tone]=({'Deliverability metrics':['pulse','email'],'Automatic protection':['roleShield','rules'],'Activity':['clock','email'],'Seat protection':['roleShield','linkedin'],'Allowed countries':['globe','rules'],'Do-not-call registries':['roleShield','rules'],'Blocked contacts':['users','rules'],'Lists that apply to you':['users','linkedin'],'Calling hours':['clock','phone'],'Audit trail':['clock','rules']})[title]||['settings','rules'];
      return `<details class="cp-inspector-disclosure cp-channel-disclosure" data-channel-disclosure="${key}" ${disclosureState.get(key)?'open':''}><summary><span class="cp-channel-icon cp-channel-disclosure-icon" data-tone="${tone}" aria-hidden="true">${channelIcon(glyph,'ic')}</span><span class="cp-disclosure-label">${E(title)}<span>${E(summary)}</span></span>${channelIcon('chevR','ic cp-disclosure-chevron')}</summary><div class="cp-stack cp-channel-disclosure-body">${body}${edit ? `<div class="cp-actions">${action('Edit '+title.toLowerCase(),edit)}</div>` : ''}</div></details>`;
    }
    function ruleList(items, blank) {
      return items.length ? `<div class="cp-panel">${items.map(text=>`<div class="cp-line">${E(text)}</div>`).join('')}</div>` : `<p class="cp-muted">${E(blank)}</p>`;
    }
    function countryList(items) {
      return items.length ? `<div class="cp-panel">${items.map(name=>`<div class="cp-line cp-country-line">${countryMark(name)}<span>${E(name)}</span></div>`).join('')}</div>` : '<p class="cp-muted">Calls are paused until a country is allowed.</p>';
    }
    function rules() {
      const s = state(), c = s.calling;
      const registryRows = c.countries.map(country=>`<div class="cp-line"><span class="cp-grow cp-registry-identity">${countryMark(country)}<span><strong>${E(registryByCountry[country] || country)}</strong><small class="cp-sub">${E(country)}</small></span></span><span class="cp-muted">${registryByCountry[country]?'Not connected':'No national registry'}</span></div>`).join('');
      return `<div class="cp-stack">${channelHeading('Calling rules','Review country coverage, blocked contacts and calling hours.','roleShield','rules')}${disclosure('Allowed countries',c.countries.length?c.countries.map(name=>countryFlag(name)+' '+name).join(' · '):'Calls paused · no countries selected',countryList(c.countries),'countries-edit')}${disclosure('Do-not-call registries',c.countries.length+' allowed countries',`<div class="cp-panel">${registryRows || '<div class="cp-line cp-muted">Allow a country to see its registry.</div>'}</div>`)}${disclosure('Blocked contacts',c.blocked.length+' blocked',`${c.blocked.length?table(['Contact or company','Scope','Reason','Added','Actions'],c.blocked.map(b=>`<tr><td>${E(b.label)}<small class="cp-sub" style="display:block">${E(b.detail || b.type || '')}</small></td><td>${E(b.scope)}</td><td>${E(b.reason || '—')}</td><td>${E(b.added || '—')}</td><td>${action('Remove','block-remove',b.id)}</td></tr>`),'Blocked contacts'):'<p class="cp-muted">No contacts blocked.</p>'}<div class="cp-actions">${action('Block contact','block-add')}${action('Paste a list','block-list')}</div>`)}${disclosure('Lists that apply to you',c.scopes.join(' + '),ruleList(c.scopes,'Company-wide blocks always apply.'),'scopes-edit')}${disclosure('Calling hours',`${c.days.join(', ')} · ${c.start}–${c.end}`,`<div class="cp-panel"><div class="cp-line"><span class="cp-grow">Timezone</span><span>${E(c.timezone)}</span></div><div class="cp-line"><span class="cp-grow">Allowed hours</span><span>${E(c.start)}–${E(c.end)}</span></div><div class="cp-line"><span class="cp-grow">Days</span><span>${E(c.days.join(', '))}</span></div></div>`,'hours-edit')}${disclosure('Audit trail',s.audit.length+' changes',s.audit.length?table(['When','Changed by','Change'],s.audit.map(item=>`<tr><td>${E(item.when || new Date(item.at).toLocaleString())}</td><td>${E(item.actor)}</td><td>${E(item.text)}</td></tr>`),'Channel changes'):'<p class="cp-muted">Saved channel changes will appear here.</p>')}</div>`;
    }

    const mailboxTabs = [['safety','Safety & settings'],['signature','Signature'],['campaigns','Campaigns']];
    const linkedCampaigns = id => getDb().campaigns.filter(campaign=>campaign.settings.pool.includes(id));
    const editableCampaigns = () => getDb().campaigns.filter(campaign=>!campaign.archived&&['Draft','Paused','Failed'].includes(campaign.status));
    const switchControl = (label, active, attrs) => `<button type="button" class="cp-sending-toggle cp-account-switch" role="switch" aria-checked="${active}" aria-label="${E(label)}" ${attrs}><span></span></button>`;
    const settingsIcon = (glyph, tone) => `<span class="cp-channel-icon" data-tone="${tone}" aria-hidden="true">${glyph==='li' ? icon('li') : channelIcon(glyph)}</span>`;
    const settingsHeader = (title, copy, actions='') => `<header class="st-panel-head cp-setting-panel-head"><div><h2>${E(title)}</h2><p>${E(copy)}</p></div>${actions ? `<div class="st-head-actions">${actions}</div>` : ''}</header>`;
    const settingsGroup = (title, glyph, tone, body, copy='') => `<section class="st-group cp-account-group"><header class="st-group-title">${settingsIcon(glyph,tone)}<div><h3>${E(title)}</h3>${copy ? `<p>${E(copy)}</p>` : ''}</div></header>${body}</section>`;
    const settingRow = (label, copy, control, attrs='') => `<div class="st-setting-row cp-setting-row" ${attrs}><div class="cp-setting-row-label"><strong>${E(label)}</strong>${copy ? `<span>${E(copy)}</span>` : ''}</div>${control}</div>`;
    const limitInput = (label, value, attrs, unit='emails/day') => `<span class="cp-limit-input"><input class="cp-input num" type="number" inputmode="numeric" step="1" aria-label="${E(label)}" value="${E(value)}" ${attrs}><span aria-hidden="true">${E(unit)}</span></span>`;
    const campaignMark = campaign => `<span class="list-switcher-mark cp-account-campaign-mark" aria-hidden="true">${campaignEmoji(campaign.name)}</span>`;
    function sendingDayLabel(selected) {
      const ordered = days.filter(day=>selected.includes(day));
      if (ordered.length===days.length) return 'Every day';
      if (ordered.length>2 && days.indexOf(ordered.at(-1))-days.indexOf(ordered[0])===ordered.length-1) {
        return `${ordered[0]}–${ordered.at(-1)}`;
      }
      return ordered.join(', ');
    }
    function campaignLinks(campaigns, category) {
      return `<div class="cp-account-campaigns">${campaigns.map(campaign=>{
        const {days, start, end, timezone} = campaign.settings;
        const deliveryWindow = days?.length ? `${sendingDayLabel(days)} · ${readableTime(start)}–${readableTime(end)}` : 'No sending days selected';
        return `<button type="button" class="st-setting-row cp-account-campaign-link" data-cp="channel-general-campaign" data-id="${E(campaign.id)}" data-value="${E(category)}">
          ${campaignMark(campaign)}<span class="cp-account-campaign-name"><strong>${E(campaign.name)}</strong>${category==='delivery' ? `<small>${E(deliveryWindow)} · ${E(timezone)}</small>` : ''}</span>
          ${status(campaign.status)}${channelIcon('chevR','ic xs',12)}</button>`;
      }).join('')}</div>`;
    }
    const linkedEmpty = (title, copy) => `<div class="cp-linked-empty"><img src="./assets/website-visitors-connect-glass-v2.png" width="96" height="96" alt=""><h4>${E(title)}</h4><p>${E(copy)}</p></div>`;
    function mailboxConnection(mailbox) {
      const result = mailboxChecks.get(mailbox.id)?.connection || {state:'idle',message:''};
      return `<section class="st-group cp-account-group cp-connection-group"><header class="st-group-title cp-account-test" data-mailbox-checks>
        ${settingsIcon('pulse','email')}<div class="cp-connection-copy"><h3>Connection</h3>
          <span class="cp-account-check-status" data-test-state="${result.state}" role="status" ${result.state==='idle'?'hidden':''}>${E(result.message)}</span></div>
        <div class="cp-actions cp-connection-actions">${mailbox.status==='Needs reconnect'?action('Reconnect','mailbox-reconnect',mailbox.id):''}${btn(result.state==='running'?'Checking…':'Check connection','channel-mailbox-test','ghost',`data-id="${E(mailbox.id)}" data-value="connection" aria-disabled="${result.state==='running'}"`)}</div>
      </header></section>`;
    }
    function mailboxSafety(mailbox) {
      const rampUp = mailbox.rampUp ?? 0;
      const value = key => `data-account-mailbox="${key}"`;
      const rampToggle = switchControl('Daily ramp-up',rampUp>0,'aria-controls="cpMailboxRampLimit" data-cp="channel-mailbox-ramp-toggle" data-account-ramp-up');
      const writingVoice = select('Writing voice',mailbox.voice || '',[['','Use campaign voice'],...mailboxVoices],value('voice'));
      return mailboxConnection(mailbox) +
        settingsGroup('Sending limits','roleShield','rules',
          settingRow('Daily sending limit','Maximum emails per day.',limitInput('Daily email sending limit',mailbox.cap ?? 20,value('cap')+' min="1" max="100"')) +
          settingRow('Daily ramp-up','Increase daily sends gradually.',rampToggle) +
          settingRow('Daily ramp-up: +N emails per day until the daily limit','Choose how many emails to add each day.',limitInput('Daily ramp-up increment',rampUp || 5,value('rampUp')+' min="1" max="100"','emails/day'),`id="cpMailboxRampLimit" ${rampUp>0?'':'hidden'}`)) +
        settingsGroup('Message preferences','mail','email',settingRow('Writing voice','Default tone for generated emails.',`<div class="cp-setting-select">${writingVoice}</div>`)) +
        `<p class="cp-error cp-account-save-error" aria-live="polite" data-account-error></p>
        <footer class="cp-actions cp-account-footer">${action('Remove mailbox','mailbox-remove',mailbox.id)}${action('Save changes','mailbox-safety-save',mailbox.id,'primary')}</footer>`;
    }
    function mailboxSignature(mailbox) {
      const editor = root.SproutsCampaignSignature;
      const settings = {signature:mailbox.signature || '',signatureHtml:mailbox.signatureHtml};
      root.queueMicrotask?.(()=>{
        const host = document.querySelector('[data-mailbox-signature]');
        if (host?.dataset.mailboxSignature !== mailbox.id) return;
        editor?.mount(host,{settings},(signature, signatureHtml) => {
          const current = getDb().mailboxes.find(item=>item.id===mailbox.id);
          if (!current) return false;
          const previous = {signature:current.signature,signatureHtml:current.signatureHtml};
          Object.assign(current,{signature,signatureHtml});
          if (save()) return true;
          Object.assign(current,previous);
          return false;
        },[],{mailbox:true});
      });
      return `<div class="cp-account-signature" data-mailbox-signature="${E(mailbox.id)}">${editor?.render(settings,[],false,deps,{mailbox:true}) || ''}</div>`;
    }
    function mailboxDetails(mailbox) {
      const linked = linkedCampaigns(mailbox.id);
      const label = mailbox.status === 'Healthy' && mailboxHealth(mailbox,getDb().protection || {}).needsAttention ? 'Needs attention' : mailbox.status;
      const body = detailTab === 'signature' ? mailboxSignature(mailbox)
        : detailTab === 'campaigns' ? settingsGroup('Campaigns using this mailbox','send','email',linked.length ? campaignLinks(linked,'senders') : linkedEmpty('No campaigns use this mailbox','Select this mailbox in a campaign’s Senders settings.'))
        : mailboxSafety(mailbox);
      return `<div class="cp-stack cp-account-detail">${accountHeading(mailbox.email,mailbox.provider || 'Google Workspace','mail',null,status(label))}
        <div class="seg cp-account-detail-tabs" role="group" aria-label="Mailbox settings">${mailboxTabs.map(([id,label])=>`<button type="button" class="${detailTab===id?'on':''}" aria-pressed="${detailTab===id}" data-cp="channel-general-detail-tab" data-value="${id}">${label}</button>`).join('')}</div>
        ${body}</div>`;
    }
    const seatActive = seat => ['Healthy','Warming','Active'].includes(seat.status);
    const seatSwitch = seat => seat.status === 'Needs reconnect' ? action('Reconnect','seat-reconnect',seat.id) : switchControl(seat.name+' active',seatActive(seat),`data-cp="channel-seat-toggle" data-id="${E(seat.id)}"`);
    function linkedinAccounts() {
      const seats = state().seats;
      const headers = ['Account','Subscription','Connection requests','InMails','Messages','Replies','Active','Actions'];
      const keys = ['requestsTotal','inmailsTotal','messagesTotal','repliesTotal'];
      return `<div class="cp-stack">${settingsHeader('LinkedIn accounts','Manage the LinkedIn accounts and safety limits shared by your campaigns.',btn(icon('plus')+' Add LinkedIn account','channel-connect','primary','data-kind="linkedin" data-provider="LinkedIn"'))}
        ${seats.length ? table(headers,seats.map(seat=>{
          const totals = keys.map((key,index)=>displayTotal(metric(seat,key) ?? linkedinLifetimeSamples[seat.id]?.[index]));
          const person = `<button type="button" class="co-cell cp-channel-person cp-account-identity" data-cp="channel-general-account" data-id="${E(seat.id)}">${seatIdentity(seat)}<span><strong>${E(seat.name)}</strong><small class="cp-sub">${E(seat.status)}</small></span></button>`;
          const disconnected = seat.status === 'Needs reconnect';
          const activeControl = disconnected ? switchControl(seat.name+' active',false,'disabled title="Reconnect this account to activate it"') : seatSwitch(seat);
          return `<tr><td>${person}</td><td>${E(seat.plan.split(' · ')[0])}</td>${totals.map(total=>`<td class="num">${total}</td>`).join('')}<td>${activeControl}</td><td class="cp-linkedin-account-action">${action(disconnected?'Reconnect':'Disconnect',disconnected?'seat-reconnect':'seat-disconnect',seat.id)}</td></tr>`;
        }),'LinkedIn accounts') : empty('No LinkedIn accounts','Add an account to prepare it for campaign sending.')}
        ${seats.length?'<p class="cp-sub cp-account-table-note">Activity totals are lifetime counts.</p>':''}
        ${draftRows('linkedin')}</div>`;
    }
    function accountHeading(name,meta,glyph,avatar,extra) {
      const sectionLabel = generalSections.find(([id])=>id===generalSection)?.[1];
      return `<header class="st-panel-head pze-icp-detail-head compact cp-account-head">
        <button class="pze-icp-detail-back cp-account-back" type="button" data-cp="channel-general-back" aria-label="Back to ${E(sectionLabel)}" title="Back to ${E(sectionLabel)}">${icon('chevL')}</button>
        ${avatar || settingsIcon(glyph,'email')}
        <div class="cp-account-heading-copy"><h2 tabindex="-1" data-account-heading>${E(name)}</h2><p data-account-meta>${E(meta)}</p></div>
        <div class="st-head-actions cp-account-head-actions">${extra || ''}</div>
      </header>`;
    }
    function linkedinDetails(seat) {
      const value = key => `data-account-seat="${key}"`;
      const limits = shared.seatLimits(seat), policy = shared.linkedinPolicy(seat.plan);
      const limit = (label,key,max=200) => settingRow(label,key==='inviteCap'?`Max ${policy.inviteMax} per day on ${policy.name}.`:'',limitInput(label,limits[key],value(key)+` min="1" max="${max}"`,'per day'));
      const plan = seat.plan.split(' · ')[0];
      const {protection} = state();
      const seatStatus = `<span data-account-active-status>${status(seat.status)}</span>`;
      const subscription = `<span class="cp-detected-plan">${E(plan)}</span>`;
      return `<div class="cp-stack cp-account-detail">
        ${accountHeading(seat.name,seat.plan,'li',seatIdentity(seat),seatStatus+seatSwitch(seat))}
        ${settingsGroup('Account','users','linkedin',settingRow('Subscription type','Synced automatically when this account connects.',subscription))}
        ${settingsGroup('Daily activity limits','roleShield','rules',
          limit('Connection requests per day','inviteCap',policy.inviteMax) + limit('Profile views per day','profileCap') +
          limit('Likes per day','likeCap') + limit('Comments per day','commentCap') + limit('Messages per day','messageCap'),
          'These limits apply wherever this account is used.')}
        ${settingsGroup('Connection requests','mail','linkedin',settingRow('Withdraw pending connection requests','',switchControl('Withdraw pending connection requests',seat.withdraw ?? protection.withdraw,'data-account-withdraw data-cp="channel-seat-withdraw"')))}
        <p class="cp-error cp-account-save-error" aria-live="polite" data-account-error></p>
        <footer class="cp-actions cp-account-footer">${seat.status==='Needs reconnect'?'':action('Disconnect account','seat-disconnect',seat.id)}${action('Save changes','seat-safety-save',seat.id,'primary')}</footer></div>`;
    }
    function generalMailboxList() {
      const controls = `<div class="cp-actions">${action(icon('upload')+' Import CSV','mailbox-import')}${action(icon('plus')+' Add mailbox','mailbox-provider',null,'primary')}</div>`;
      return `<div class="cp-stack">${settingsHeader('Email accounts','Manage the sending mailboxes shared by your campaigns.',controls)}${mailboxManager(true)}${draftRows('mailbox')}</div>`;
    }
    function scheduleLinks() {
      if (scheduleDraft) return scheduleEditor();
      scheduleGridController?.dispose();scheduleGridController=null;
      const schedules = state().schedules;
      return `<div class="cp-stack cp-schedules">${settingsHeader('Schedules','Create sending schedules to reuse across your campaigns.',action(icon('plus')+' Create schedule','schedule-new',null,'primary'))}
        ${schedules.length?`<div class="cp-schedule-list">${schedules.map(schedule=>{
          const country=shared.countries.find(item=>item.code===schedule.country);
          const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
          const dayCircles=schedule.windows.map((window,index)=>`<span class="cp-schedule-day-dot" data-enabled="${!!window.enabled}" title="${names[index]}: ${window.enabled?'on':'off'}"><span aria-hidden="true">${names[index].slice(0,2)}</span><span class="sr-only">${names[index]} ${window.enabled?'on':'off'}</span></span>`).join('');
          const location=`${country?.name} · ${schedule.timezone.replaceAll('_',' ')}`;
          return `<button type="button" class="cp-schedule-card" data-cp="channel-schedule-edit" data-id="${E(schedule.id)}"><span class="cp-channel-icon" data-tone="rules">${channelIcon('clock')}</span><span class="cp-schedule-card-copy"><strong>${E(schedule.name)}</strong><small title="${E(location)}">${E(location)}</small></span><span class="cp-schedule-week" aria-label="Sending days">${dayCircles}</span>${channelIcon('chevR')}</button>`;
        }).join('')}</div>`:linkedEmpty('No saved schedules','Create a schedule to choose when your campaigns send.')}
        <p class="cp-schedule-note">${icon('info')}<span>${E(shared.deliveryNote)}</span></p></div>`;
    }
    function scheduleEditor() {
      const draft=scheduleDraft,country=shared.countries.find(item=>item.code===draft.country);
      root.queueMicrotask?.(()=>{
        if(scheduleDraft!==draft)return;
        const host=document.querySelector('[data-schedule-timeline]');if(!host)return;
        scheduleGridController?.dispose();
        scheduleGridController=root.SproutsScheduleGrid.mount(host,draft.windows,()=>{
          if(scheduleDraft!==draft)return;
          const message=document.querySelector('[data-schedule-error]');if(message)message.textContent='';
        });
      });
      return `<div class="cp-stack cp-schedule-editor">${settingsHeader(draft.id?'Edit schedule':'Create schedule','Choose the days and hours your campaigns can send.',action('Back to schedules','schedule-cancel'))}
        ${input('Schedule name',draft.name,'data-schedule-field="name" maxlength="80" placeholder="e.g. My US schedule" required')}
        <div class="cp-fields">${select('Country',draft.country,shared.countries.map(item=>[item.code,item.name]),'data-schedule-field="country"')}${select('Time zone',draft.timezone,country.zones.map(zone=>[zone,shared.timezoneLabel(zone)]),'data-schedule-field="timezone"')}</div>
        ${root.SproutsScheduleGrid.render(draft.windows,{E,checkbox})}
        ${settingsGroup('Advanced options','settings','rules',settingRow("Use the contact's time zone if known",'Otherwise use the time zone selected above.',switchControl("Use the contact's time zone if known",draft.contactTimezone,'data-cp="channel-schedule-toggle" data-key="contactTimezone"'))+settingRow('Skip public holidays',`Use public holidays in ${country.name}.`,switchControl('Skip public holidays',draft.skipHolidays,'data-cp="channel-schedule-toggle" data-key="skipHolidays"')))}
        <p class="cp-schedule-note">${icon('info')}<span>${E(shared.deliveryNote)}</span></p><p class="cp-error" role="alert" data-schedule-error></p>
        <footer class="cp-actions cp-account-footer">${action('Cancel','schedule-cancel')}${action('Save schedule','schedule-save',null,'primary')}</footer></div>`;
    }
    function getGeneralAccount() {
      const records = generalSection === 'mailboxes' ? getDb().mailboxes : generalSection === 'linkedin' ? state().seats : [];
      return records?.some(record=>record.id===generalAccount) ? generalAccount : null;
    }
    function setGeneralSection(value) {
      state();
      scheduleGridController?.dispose();scheduleGridController=null;
      generalSection = generalSections.some(section=>section[0]===value) ? value : 'mailboxes';
      generalAccount = null;
      detailTab = 'safety';
      scheduleDraft = null;
    }
    function setGeneralAccount(id) {
      state();
      generalAccount = typeof id === 'string' ? id : null;
      detailTab = 'safety';
    }
    function renderGeneral() {
      state();
      const id = getGeneralAccount();
      const content = generalSection==='mailboxes' ? id ? mailboxDetails(getDb().mailboxes.find(m=>m.id===id)) : generalMailboxList()
        : generalSection==='linkedin' ? id ? linkedinDetails(state().seats.find(seat=>seat.id===id)) : linkedinAccounts()
        : generalSection==='reply-statuses' ? root.SproutsReplyStatuses.renderSettings() : scheduleLinks();
      root.queueMicrotask?.(syncMailboxSelection);
      return `<div class="st-layout cp-settings-workspace cp-settings-shell cp-general-settings">
        <aside class="st-sidebar cp-general-settings-nav">
          <nav aria-label="General settings"><section>
            ${generalSections.map(([id,label,glyph])=>root.SproutsSettings.navigationItem(
              label, glyph==='li-neutral' ? icon(glyph) : channelIcon(glyph), channelIcon('chevR','ic xs',12), generalSection===id,
              `data-cp="channel-general-section" data-value="${id}" aria-current="${generalSection===id}"`
            )).join('')}
          </section></nav>
        </aside>
        <div class="st-main cp-settings-panels">${content}</div>
      </div>`;
    }
    function render(readinessWidget = '') {
      state();rememberDisclosures();
      // Replacing the host pane must keep its selected tab visible on narrow screens.
      const selectedTab=activeTab;
      root.queueMicrotask?.(()=>{
        if(selectedTab!==activeTab)return;
        const button=document.querySelector(`[data-cp="channel-tab"][data-value="${selectedTab}"]`),rail=button?.parentElement;
        if(!rail)return;
        const item=button.getBoundingClientRect(),box=rail.getBoundingClientRect();
        if(item.right>box.right)rail.scrollLeft+=item.right-box.right;
        else if(item.left<box.left)rail.scrollLeft-=box.left-item.left;
      });
      return `<div class="cp-stack cp-channels-workspace">${readinessWidget}<nav class="cp-toolbar" aria-label="Channel settings"><div class="seg cp-channel-tabs" role="tablist" aria-label="Channel settings">${tabs.map(([id,label])=>`<button type="button" role="tab" class="${activeTab===id?'on':''}" tabindex="${activeTab===id?0:-1}" aria-selected="${activeTab===id}" aria-controls="cpChannelPanel" data-cp="channel-tab" data-value="${id}">${id==='linkedin'?icon('li-neutral'):channelIcon(({mailboxes:'mail',phone:'phone',rules:'roleShield'})[id],'ic sm')}${E(label)}</button>`).join('')}</div></nav><section id="cpChannelPanel" role="tabpanel" aria-label="${E(tabs.find(t=>t[0]===activeTab)[1])}">${({mailboxes,linkedin,phone,rules}[activeTab])()}</section></div>`;
    }
    const field = key => `data-channel-field="${key}"`;
    const errorSlot = '<p class="cp-error" id="cpChannelError" role="alert"></p>';
    function error(message) { const target = query('#cpChannelError'); if (target) target.textContent = message; return true; }
    function show(title, body, primary = 'Save changes', kind = 'primary') {
      const submitButton = kind === 'danger'
        ? btn(primary,'channel-save','primary cp-danger-button')
        : action(primary,'save',null,kind);
      dialog(title, `<div class="cp-stack">${body}${errorSlot}</div>`, action('Cancel','cancel') + submitButton);
      const host = document.querySelector('#cpDialog');
      if (host) {
        host.classList.add('cp-channel-dialog');
        host.dataset.channelForm = editing?.type || '';
      }
    }
    function settingsDialog(title, copy, glyph, tone, body, footer, form) {
      const descriptionId = copy ? 'cpSettingsDialogDescription' : '';
      const heading = `<div class="cp-grow sx-segment-picker-title cp-settings-modal-title">
        <span class="ag-colored-glyph sx-segment-picker-icon" data-tone="${tone}" aria-hidden="true">${glyph==='li' ? icon('li') : channelIcon(glyph)}</span>
        <div><h2 id="cpDialogTitle" tabindex="-1">${E(title)}</h2>${copy ? `<p id="${descriptionId}">${E(copy)}</p>` : ''}</div>
      </div>`;
      const host = dialog(title,`<div class="cp-settings-modal-body">${body}${errorSlot}</div>`,footer,
        {title:heading,descriptionId,className:'cp-channel-dialog'});
      if (host) {
        host.dataset.channelForm = form;
        host.querySelector('#cpDialogTitle').focus({preventScroll:true});
      }
      return host;
    }
    function selectedValues(key) {return [...document.querySelectorAll(`#cpDialog [data-channel-choice="${key}"]:checked`)].map(el=>el.value);}
    function choices(key, list, selected) {return `<div class="cp-fields cp-${key}-choices">${list.map(value=>key==='countries'?`<label class="cp-check cp-country-choice"><input type="checkbox" ${selected.includes(value)?'checked':''} data-channel-choice="${key}" value="${E(value)}">${countryMark(value)}<span>${E(value)}</span></label>`:checkbox(value,selected.includes(value),`data-channel-choice="${key}" value="${E(value)}"`)).join('')}</div>`;}
    function connectLinkedin(existing, reconnect) {
      if (save() === false) {notify('Save your settings before connecting LinkedIn.');return;}
      const request = uid(), seatId = reconnect?.id || uid();
      const returnTo = new URL(root.location.href);
      for (const key of ['campaignId','campaignTab','campaignCategory','campaignStep','campaignAccount']) returnTo.searchParams.delete(key);
      returnTo.searchParams.set('campaigns','1');
      returnTo.searchParams.set('campaignHome','settings');
      returnTo.searchParams.set('campaignSettings','linkedin');
      const connection = {id:request,seatId,reconnect:!!reconnect,draftId:existing?.id,
        name:reconnect?.name || existing?.label || '',owner:reconnect?.owner || existing?.owner || 'You',
        stateKey:deps.getStorageKey(),returnTo:returnTo.pathname+returnTo.search,createdAt:Date.now()};
      try {
        root.sessionStorage.setItem('sprouts.linkedin-connect.v1:'+request,JSON.stringify(connection));
        const destination = new URL('./linkedin-connect.html',root.location.href);
        destination.searchParams.set('request',request);
        root.location.assign(destination.href);
      } catch {notify('Could not open the connection page. Check browser storage and try again.');}
    }
    function disconnectLinkedin(id) {
      const seat=state().seats.find(item=>item.id===id);
      if(!seat)return;
      const linked=shared.linkedCampaigns(getDb(),seat);
      editing={type:'linkedin-disconnect',id,value:{}};
      settingsDialog('Disconnect '+seat.name+'?','','li','blue',
        linked.length ? `<section class="cp-disconnect-impact"><h3>LinkedIn steps in these campaigns will stop</h3><ul>${linked.map(c=>`<li><span class="cp-disconnect-campaign">${campaignMark(c)}<span>${E(c.name)}</span></span>${status(c.status)}</li>`).join('')}</ul></section>`
          : '<p class="cp-sub">Disconnecting stops LinkedIn activity for this account.</p>',
        action('Cancel','cancel')+action('Disconnect account','linkedin-disconnect-confirm',id,'primary cp-danger-button'),'linkedin-disconnect');
    }
    function setup(kind, provider, existing, reconnect) {
      if(kind==='linkedin')return connectLinkedin(existing,reconnect);
      const draft = existing ? clone(existing) : {id:uid(), kind, provider, label:'', identifier:'', owner:'Kartikay'};
      editing = {type:'setup', value:draft, reconnect:reconnect || null};
      const title = reconnect ? 'Reconnect '+(reconnect.name || reconnect.number) : 'Connect '+provider;
      const owner = select('Owner',draft.owner,['Kartikay','Ankit','Priya','Meera'],field('owner')+(kind==='linkedin'?' data-linkedin-owner':''));
      const label = input(kind==='phone'?'Phone number':'Mailbox email',draft.label,field('label')+(kind==='mailbox'?' autocomplete="email"':''),kind==='mailbox'?'email':'tel');
      const country = kind==='phone' ? select('Country',draft.country || countries[0],countries,field('country')) : '';
      show(title,`${label}${country}${owner}<div class="cp-note">Save these connection details to continue setup.</div>`,'Save setup draft');
    }
    function begin(type, id) {
      const s = state();
      if (type==='mailbox') {
        const mailbox = getDb().mailboxes.find(box=>box.id===id);
        if (!mailbox) return;
        const health = mailboxHealth(mailbox,getDb().protection || {});
        editing = {type,id,value:{
          cap:mailbox.cap, voice:mailbox.voice || '', signature:mailbox.signature || '',
          inheritSignature:typeof mailbox.signature !== 'string'
        }};
        show('Mailbox settings', `
          <div class="cp-mailbox-dialog-identity"><div><strong>${E(mailbox.email)}</strong><p class="cp-sub">${E(mailbox.provider || 'Google Workspace')}</p></div>${status(mailbox.status === 'Healthy' && health.needsAttention ? 'Needs attention' : mailbox.status)}</div>
          <div class="cp-fields">${select('Writing voice',editing.value.voice,[['','Use campaign voice'],...mailboxVoices],field('voice'))}${input('Daily cap',mailbox.cap,field('cap')+' min="1" max="100"','number')}</div>
          ${checkbox('Use campaign signature',editing.value.inheritSignature,field('inheritSignature'))}
          <label class="cp-field">Signature<textarea class="cp-input" ${field('signature')} maxlength="2000" rows="3" ${editing.value.inheritSignature?'disabled':''}>${E(editing.value.signature)}</textarea></label>
          <p class="cp-sub">New email drafts use these settings. Existing drafts keep their saved copy.</p>
          <div class="cp-mailbox-danger">${action('Remove mailbox','mailbox-remove',id,'ghost')}</div>`);
      } else if (type==='seat') {
        const seat = s.seats.find(x=>x.id===id); if (!seat) return;
        editing = {type,id,value:clone(seat)};
        show('Limits · '+seat.name, `<div class="cp-fields">${input('Invitations per day',seat.inviteCap,field('inviteCap')+' min="1" max="100"','number')}${input('Messages per day',seat.messageCap,field('messageCap')+' min="1" max="200"','number')}</div>`);
      } else if (type==='number') {
        const number = s.numbers.find(x=>x.id===id); if (!number) return;
        editing = {type,id,value:clone(number)};
        show('Assign number', `<p class="cp-sub">${E(number.number)}</p>${select('Agent',number.assignmentDraft || number.agent || agents[0],agents,field('assignmentDraft'))}<p class="cp-note">Save an assignment draft for review. Activating this assignment requires a connected calling provider.</p>`, 'Save assignment draft');
      } else if (type==='protection') {
        editing = {type,value:clone(s.protection)};
        show('Seat protection', `${checkbox('Turn limited or disconnected steps into manual tasks',s.protection.tasks,field('tasks'))}${checkbox('Withdraw old invitations',s.protection.withdraw,field('withdraw'))}<div class="cp-fields">${input('Withdraw after (days)',s.protection.withdrawAfter,field('withdrawAfter')+' min="7" max="90"','number')}${input('Maximum pending invitations',s.protection.pendingLimit,field('pendingLimit')+' min="1" max="1000"','number')}</div>${checkbox('Pause on a LinkedIn warning',s.protection.pauseWarning,field('pauseWarning'))}`);
      } else if (['countries','scopes'].includes(type)) {
        editing = {type,value:clone(s.calling[type])};
        const list = type==='countries'?countries:scopes;
        show({countries:'Allowed countries',scopes:'Lists that apply to you'}[type], type==='countries'?choices(type,list,s.calling[type]):`<div class="cp-scope-options">${checkbox('Company-wide · always on',true,'disabled')}${scopes.slice(1).map(value=>checkbox(value,s.calling.scopes.includes(value),`data-channel-choice="scopes" value="${E(value)}"`)).join('')}</div>`);
      } else if (type==='hours') {
        editing = {type,value:clone(s.calling)};
        show('Calling hours',`<div class="cp-channel-group"><span class="cp-field-label">Sending days</span>${choices('days',days,s.calling.days)}</div><div class="cp-fields">${input('Start time',s.calling.start,field('start'),'time')}${input('End time',s.calling.end,field('end'),'time')}</div><p class="cp-muted">Hours use each contact’s timezone.</p>`);
      } else if (type==='block'||type==='block-list') {
        editing = {type:'block',value:{id:uid(),entries:'',kind:type==='block-list'?'List':'Contact',scope:'Company-wide',reason:'',person:''}};
        const contacts = (deps.people?.() || []).map(p=>[String(p.id),p.name+(p.company?' · '+p.company:'')]);
        show(type==='block-list'?'Paste a block list':'Block contact', `<div class="cp-fields">${select('What to block',editing.value.kind,['Contact','Company','List'],field('kind'))}${select('Scope','Company-wide',scopes,field('scope'))}</div><div id="cpChannelContact">${select('Contact','',[['','Enter details below'],...contacts],field('person'))}</div><label class="cp-field">Phone number, email or company domain<textarea class="cp-input" ${field('entries')} placeholder="One entry per line"></textarea></label>${input('Reason','',field('reason')+' maxlength="300"')}<p class="cp-muted" id="cpChannelPreview">Add the details to preview the entries.</p>`,'Block contact');
        const contactField=query('#cpChannelContact');if(contactField)contactField.hidden=type==='block-list';
      }
    }
    function readDraft() {
      const value = editing.value;
      document.querySelectorAll('#cpDialog [data-channel-field]').forEach(el=>{
        value[el.dataset.channelField] = el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.value.trim();
      });
      return value;
    }
    function submit(addAnother = false) {
      if (!editing) return true;
      const s = state(), kind = editing.type, v = readDraft();
      const integer = (n,min,max) => Number.isInteger(n) && n>=min && n<=max;
      if (kind==='mailbox-csv') {
        return importMailboxes();
      } else if (kind==='mailbox-add') {
        const campaign = editableCampaigns().find(c=>c.id===v.campaign);
        if (!campaign) return error('Choose an editable campaign.');
        const existing = campaign.settings.pool;
        const picked = new Set(editing.mailboxes);
        const added = getDb().mailboxes.filter(m=>picked.has(m.id)&&!existing.includes(m.id));
        if (!added.length) return error('The chosen campaign already uses these mailboxes.');
        const updated = campaign.updated;
        campaign.updated = new Date().toISOString();
        campaign.settings.pool = [...existing,...added.map(m=>m.id)];
        if (!save()) {
          campaign.settings.pool = existing;
          campaign.updated = updated;
          return error('Could not save the sender pool. Try again.');
        }
        mailboxSelection.clear();
        editing = null;
        closeDialog();
        paint();
        notify(`${added.length} ${added.length===1?'mailbox':'mailboxes'} added to ${campaign.name}.`);
      } else if (kind==='mailbox-remove') {
        const outcome = deps.removeMailbox(editing.id);
        if (!outcome.ok) return error(outcome.message);
        mailboxSelection.delete(editing.id);
        if (generalAccount === editing.id) setGeneralAccount(null);
        closeDialog();editing=null;paint();
        focusMailboxList();
        notify(outcome.message);
      } else if (kind==='mailbox') {
        const mailbox = getDb().mailboxes.find(box=>box.id===editing.id);
        if (!mailbox) return error('This mailbox is no longer available.');
        if (!integer(v.cap,1,100)) return error('Use a daily cap from 1 to 100.');
        if (v.voice && !mailboxVoices.includes(v.voice)) return error('Choose a writing voice.');
        if (v.signature.length > 2000) return error('Use 2,000 characters or fewer for the signature.');
        const updated = {...mailbox,cap:v.cap};
        if (v.voice) updated.voice=v.voice; else delete updated.voice;
        if (v.inheritSignature) delete updated.signature; else updated.signature=v.signature;
        const outcome = deps.updateMailbox(updated);
        if (!outcome.ok) return error(outcome.message);
        closeDialog();editing=null;paint();
        focusMailboxList(updated.id);
        notify('Mailbox settings saved.');
      } else if (kind==='seat') {
        if (!integer(v.inviteCap,1,100) || !integer(v.messageCap,1,200)) return error('Use 1–100 invitations and 1–200 messages per day.');
        const seat = s.seats.find(x=>x.id===editing.id); if (!seat) return error('This seat is no longer available.');
        Object.assign(seat,{inviteCap:v.inviteCap,messageCap:v.messageCap});
        commit('Updated limits for '+seat.name+'.');
      } else if (kind==='number') {
        if (!agents.includes(v.assignmentDraft)) return error('Choose an agent.');
        const number = s.numbers.find(x=>x.id===editing.id); if (!number) return error('This number is no longer available.');
        number.assignmentDraft=v.assignmentDraft; commit('Saved assignment draft for '+number.number+'.','Assignment draft saved.');
      } else if (kind==='protection') {
        if (!integer(v.withdrawAfter,7,90) || !integer(v.pendingLimit,1,1000)) return error('Choose 7–90 days and a pending limit between 1 and 1,000.');
        s.protection=v; commit('Updated LinkedIn seat protection.');
      } else if (['countries','scopes'].includes(kind)) {
        const values = selectedValues(kind);
        if(kind==='scopes')values.unshift('Company-wide');
        s.calling[kind]=values; commit('Updated '+({countries:'allowed countries',scopes:'calling lists'}[kind])+'.',kind==='countries'&&!values.length?'Calling is paused: no countries allowed.':'Changes saved.');
      } else if (kind==='hours') {
        const chosen = selectedValues('days');
        if (!chosen.length || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.end) || v.start>=v.end) return error('Choose at least one day and an end time later than the start time.');
        Object.assign(s.calling,{days:chosen,start:v.start,end:v.end,timezone:'Recipient timezone'}); commit('Updated calling hours.');
      } else if (kind==='block') {
        const entries = blockEntries(v);
        if(entries.error)return error(entries.error);
        const repeated=entries.rows.filter(row=>s.calling.blocked.some(b=>b.key===row.key&&b.scope===v.scope));
        if(repeated.length)return error('Already blocked for this scope: '+repeated.map(r=>r.label).join(', '));
        s.calling.blocked.unshift(...entries.rows.map(row=>({...row,id:uid(),scope:v.scope,reason:v.reason,added:new Date().toLocaleDateString([],{day:'numeric',month:'short'})})));
        commit('Blocked '+entries.rows.length+' '+(entries.rows.length===1?'entry':'entries')+' for '+v.scope.toLowerCase()+'.',entries.rows.length+' '+(entries.rows.length===1?'entry blocked.':'entries blocked.'));
      } else if (kind==='setup') {
        if (!v.label) return error('Enter '+(v.kind==='phone'?'a phone number.':v.kind==='linkedin'?'a seat name.':'a mailbox email.'));
        if (v.kind==='mailbox'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.label)) return error('Enter a valid mailbox email.');
        if (v.kind==='phone'&&!/^\+?[\d ()-]{7,25}$/.test(v.label)) return error('Enter a valid phone number.');
        if (v.kind==='linkedin'&&v.identifier&&!/^https:\/\/(www\.)?linkedin\.com\/in\/[^\s]+$/i.test(v.identifier)) return error('Use a LinkedIn profile URL beginning https://www.linkedin.com/in/.');
        if(s.setupDrafts.some(d=>d.id!==v.id&&d.kind===v.kind&&d.label.toLowerCase()===v.label.toLowerCase()))return error('A setup draft already exists for this account.');
        const previous = s.setupDrafts.findIndex(d=>d.id===v.id);
        if (previous>=0) s.setupDrafts[previous]=v; else s.setupDrafts.push(v);
        commit('Saved '+v.provider+' setup details.','Setup draft saved. Authentication is still required.');
        if (addAnother) setup(v.kind, v.provider);
      } else if (kind==='remove') {
        if(v.collection==='blocked')s.calling.blocked=s.calling.blocked.filter(b=>b.id!==v.id);
        else s.setupDrafts=s.setupDrafts.filter(d=>d.id!==v.id);
        commit(v.collection==='blocked'?'Removed a blocked contact.':'Removed a connection setup draft.');
      }
      return true;
    }
    function blockEntries(v) {
      const person = v.kind==='Contact'&&(deps.people?.() || []).find(p=>String(p.id)===v.person);
      if(person)return {rows:[{key:'contact:'+person.id,label:person.name+(person.company?' · '+person.company:''),type:'Person',personId:person.id}]};
      const values=String(v.entries||'').split(v.kind==='List'?/[\n,]+/:/\n/).map(x=>x.trim()).filter(Boolean);
      if(!values.length)return {error:'Choose a contact or add at least one phone number, email or company domain.'};
      if(v.kind!=='List'&&values.length>1)return {error:'Choose List to block multiple entries.'};
      const rows=[],bad=[];
      values.forEach((value,i)=>{
        const domain=value.toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'');
        let row;
        if(v.kind!=='Company'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))row={key:'email:'+value.toLowerCase(),label:value,type:'Email'};
        else if(v.kind!=='Company'&&/^\+?[\d ()-]{7,25}$/.test(value)&&value.replace(/\D/g,'').length>=7)row={key:'phone:'+value.replace(/[^\d+]/g,''),label:value,type:'Phone'};
        else if(/^(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/i.test(domain))row={key:'domain:'+domain,label:domain,type:'Company'};
        else bad.push(i+1);
        if(row&&!rows.some(r=>r.key===row.key))rows.push(row);
      });
      return bad.length?{error:'Check '+(bad.length===1?'entry ':'entries ')+bad.join(', ')+': use a phone number, email or company domain.'}:{rows};
    }

    function selectedMailboxes() {
      return getDb().mailboxes.filter(mailbox=>mailboxSelection.has(mailbox.id));
    }
    function addSelectedMailboxes() {
      const picked = selectedMailboxes();
      const targets = editableCampaigns();
      const count = picked.length;
      if (!count || !targets.length) {
        settingsDialog('Add to sequence','Choose a campaign to use these mailboxes for sending.','send','blue',
          `<p class="cp-sub" role="status">${count?'Create a draft or pause a campaign to change its senders.':'Select at least one mailbox.'}</p>`,
          action('Done','cancel',null,'primary'),'mailbox-add');
        return;
      }
      editing = {type:'mailbox-add',value:{campaign:''},mailboxes:picked.map(m=>m.id)};
      settingsDialog('Add to sequence',`Add ${count} selected ${count===1?'mailbox':'mailboxes'} to a campaign’s sender pool.`,'send','blue',
        `<fieldset class="cp-mailbox-targets"><legend>Campaign</legend><div class="cp-settings-modal-list">
          ${targets.map(c=>`<label class="cp-mailbox-target"><input type="radio" name="cpMailboxCampaign" data-mailbox-target value="${E(c.id)}">
            ${campaignMark(c)}<strong>${E(c.name)}</strong>${status(c.status)}</label>`).join('')}
        </div></fieldset>`,btn('Add mailboxes','channel-save','primary','disabled'),'mailbox-add');
    }
    function retestSelectedDomains() {
      const domains = [...new Set(selectedMailboxes().map(mailbox=>mailbox.email.split('@')[1]))];
      if (!domains.length) return;
      const results = domains.map(domain=>({domain,pass:getDb().mailboxes.filter(m=>m.email.endsWith('@'+domain)).every(m=>m.dns)}));
      const healthy = results.filter(result=>result.pass).length;
      settingsDialog('Domain health results',`Saved DNS status for ${domains.length} selected ${domains.length===1?'domain':'domains'}.`,'roleShield','blue',
        `<div class="cp-settings-result-summary" role="status"><span class="cp-status healthy">${healthy} healthy</span><span class="cp-status needs-attention">${results.length-healthy} need attention</span></div>
        <div class="cp-settings-modal-list">${results.map(({domain,pass})=>`<div class="cp-settings-modal-row">
          ${settingsIcon('globe','email')}<strong>${E(domain)}</strong>${status(pass?'Healthy':'Needs attention')}</div>`).join('')}</div>`,
        action('Done','cancel',null,'primary'),'domain-health');
    }
    function importPage() {
      editing = {type:'mailbox-csv',value:{},review:null};
      settingsDialog('Import email accounts','Upload a CSV with one email per row. Provider and daily limit are optional.','mail','cyan',
        `<div class="du-drop cp-account-upload"><span class="du-upload-mark" aria-hidden="true">${icon('upload')}</span>
          <strong>Drop a CSV file here</strong><p>CSV files up to 10 MB</p>
          <input type="file" accept=".csv,text/csv" data-mailbox-import-file aria-label="Mailbox CSV" hidden>
        </div><div class="cp-settings-import-note"><p class="cp-sub">Connect each mailbox to its provider before sending.</p>${action('Download sample CSV','mailbox-csv-sample')}</div>`,
        action('Choose file','mailbox-file',null,'primary'),'mailbox-csv');
      const drop = query('.cp-account-upload');
      drop?.addEventListener('dragover',event=>{
        if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
      });
      drop?.addEventListener('drop',event=>{
        const file = event.dataTransfer?.files[0];
        if (!file) return;
        event.preventDefault();
        readMailboxFile(file);
      });
    }
    function csvReview(text) {
      const {headers,rows,rowNumbers} = root.DiscoverUploadModel.parse(text,{allowRagged:true,rowLabel:'mailbox'});
      const names = headers.map(value=>value.toLowerCase().replace(/[^a-z0-9]+/g,''));
      const emailIndex = names.findIndex(name=>['email','mailbox','mailboxemail','emailaddress'].includes(name));
      if (emailIndex < 0) throw Error('Include an email column in the CSV.');
      const providerIndex = names.indexOf('provider');
      const limitIndex = names.findIndex(name=>['dailylimit','cap'].includes(name));
      const seen = new Set(getDb().mailboxes.map(item=>item.email.toLowerCase()));
      return rows.map((row,index)=>{
        const email = (row[emailIndex] || '').trim().toLowerCase();
        const providerText = (row[providerIndex] || '').trim();
        const provider = mailboxProviders.find(option=>option.toLowerCase()===providerText.toLowerCase()) || (providerText?'':mailboxProviders[0]);
        const cap = Number((row[limitIndex] || '').trim() || 20);
        const issue = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Invalid email'
          : !provider ? 'Unknown provider'
          : !Number.isSafeInteger(cap) || cap < 1 || cap > 100 ? 'Invalid daily limit'
          : seen.has(email) ? 'Duplicate email'
          : '';
        if (!issue) seen.add(email);
        return {line:rowNumbers[index],email,provider,cap,issue};
      });
    }
    async function readMailboxFile(file) {
      const current = editing;
      if (!file || current?.type !== 'mailbox-csv' || current.reading) return;
      current.reading = true;
      error('');
      try {
        if (file.size > 10 * 1024 * 1024) throw Error('Choose a CSV file under 10 MB.');
        const rows = csvReview(await file.text());
        if (editing !== current || !query('[data-mailbox-import-file]')) return;
        current.review = rows;
        const ready = rows.filter(row=>!row.issue).length;
        const summary = `${ready} ready · ${rows.length-ready} skipped`;
        settingsDialog('Review email accounts','Check which mailboxes can be imported.','mail','cyan',
          `<div class="cp-settings-import-file">${settingsIcon('mail','email')}<div><strong>${E(file.name)}</strong><small role="status">${summary}</small></div></div>
          <div class="cp-settings-modal-list cp-account-import-rows">${rows.map(row=>`<div class="cp-settings-modal-row">
            <div><strong>${E(row.email || 'No email')}</strong><small>${row.issue ? `Row ${row.line} · ${E(row.issue)}` : `${E(row.provider)} · ${row.cap}/day`}</small></div>
            ${status(row.issue?'Skipped':'Ready')}</div>`).join('')}</div>`,
          action('Change file','mailbox-import')+btn(`Import ${ready} ${ready===1?'mailbox':'mailboxes'}`,'channel-save','primary',ready?'':'disabled'),'mailbox-csv');
      } catch (e) {
        if (editing === current) {
          error(e instanceof Error ? e.message : 'The CSV could not be read.');
          const chooser = query('[data-mailbox-import-file]');
          if (chooser) chooser.value = '';
        }
      } finally {
        current.reading = false;
      }
    }
    function importMailboxes() {
      const db = getDb();
      const seen = new Set(db.mailboxes.map(item=>item.email.toLowerCase()));
      const rows = editing.review || [];
      const added = rows.filter(row=>!row.issue&&!seen.has(row.email));
      if (!added.length) return error('There are no new mailboxes to import.');
      const previous = db.mailboxes;
      db.mailboxes = [...previous, ...added.map(row=>({id:uid(),email:row.email,provider:row.provider,cap:row.cap,rampUp:0,status:'Needs connection',dns:false,totalDelivered:0}))];
      if (!save()) {db.mailboxes = previous;return error('Could not save the imported mailboxes. Try again.');}
      closeDialog();
      editing = null;
      paint();
      settingsDialog('Import complete','Set up a provider connection for each new mailbox before sending.','mail','green',
        `<div class="cp-settings-result-summary" role="status"><strong>${added.length} imported</strong><span>${rows.length-added.length} skipped</span></div>`,
        action('Done','cancel',null,'primary'),'mailbox-csv-complete');
      return true;
    }
    function downloadMailboxSample() {
      const link = document.createElement('a');
      link.href = 'data:text/csv;charset=utf-8,'+encodeURIComponent('email,provider,daily_limit\r\nhello@example.com,Google Workspace,20\r\n');
      link.download = 'email-accounts-example.csv';
      link.click();
    }
    function mailboxCheckResult(mailbox, direction) {
      let failure;
      if (!mailbox) failure = 'Mailbox unavailable';
      else if (mailbox.status === 'Needs connection') failure = 'Connect this mailbox first';
      else if (mailbox.status === 'Needs reconnect') failure = 'Reconnect this mailbox';
      else if (direction === 'connection') {
        if (!mailbox.dns) failure = 'Not connected · domain authentication needs attention';
        else if (!['Healthy','Paused','Warming'].includes(mailbox.status)) failure = 'Not connected · check account access';
      } else if (direction === 'send') {
        if (mailbox.status === 'Paused') failure = 'Sending is paused';
        else if (!mailbox.dns) failure = 'Domain check failed';
        else if (mailbox.status === 'Warming') failure = 'Mailbox is warming up';
        else if (mailbox.status !== 'Healthy') failure = 'Sending needs attention';
      }
      return failure ? {state:'fail', message:failure.startsWith('Not connected')?failure:'Not connected · '+failure} : {state:'pass', message:'Connected'};
    }
    function testMailbox(id, key) {
      const db = getDb();
      if (key!=='connection' || !db.mailboxes.some(item=>item.id===id)) return;
      const checks = mailboxChecks.get(id) || {};
      if (checks[key]?.state === 'running') return;
      mailboxChecks.set(id,checks);
      const update = result=>{
        checks[key] = result;
        const button = document.querySelector(`#campaigns [data-mailbox-checks] [data-cp="channel-mailbox-test"][data-value="${key}"]`);
        if (button?.dataset.id !== id) return;
        const status = button.closest('.cp-account-test').querySelector('[role="status"]');
        status.dataset.testState = result.state;
        status.textContent = result.message;
        status.hidden = false;
        button.setAttribute('aria-disabled', String(result.state === 'running'));
        button.textContent = result.state === 'running' ? 'Checking…' : 'Check connection';
      };
      update({state:'running', message:'Checking…'});
      root.setTimeout(()=>{
        if (getDb() !== db || mailboxChecks.get(id) !== checks) return;
        update(mailboxCheckResult(db.mailboxes.find(item=>item.id===id),key));
      },360);
    }
    function safetySave(kind, id) {
      const source = document.querySelector('.cp-account-detail');
      const message = source?.querySelector('[data-account-error]');
      if (!message) return;
      message.textContent = '';
      const field = key => source.querySelector(`[data-account-${kind}="${key}"]`)?.value ?? '';
      const integer = (value, minimum) => /^\d+$/.test(value) && Number.isSafeInteger(+value) && +value >= minimum;
      if (kind === 'mailbox') {
        const mailbox = getDb().mailboxes.find(item=>item.id===id);
        const rampEnabled = source.querySelector('[data-account-ramp-up]')?.getAttribute('aria-checked') === 'true';
        const cap = field('cap'), rampUp = rampEnabled ? field('rampUp') : '0', voice = field('voice');
        if (!mailbox) return;
        if (!integer(cap,1) || +cap > 100 || !integer(rampUp,rampEnabled?1:0) || +rampUp > +cap) {
          message.textContent = 'Enter a daily limit from 1 to 100. If ramp-up is on, enter a daily ramp-up limit from 1 to the daily limit.';
          return;
        }
        const outcome = deps.updateMailbox({...mailbox,cap:+cap,rampUp:+rampUp,voice});
        if (!outcome.ok) {message.textContent = outcome.message;return;}
        notify('Mailbox settings saved.');
      } else {
        const seat = state().seats.find(item=>item.id===id);
        if (!seat) return;
        const keys = ['inviteCap','messageCap','profileCap','likeCap','commentCap'];
        const maximum=shared.linkedinPolicy(seat.plan).inviteMax;
        if (keys.some(key=>!integer(field(key),1)||+field(key)>200) || +field('inviteCap') > maximum) {
          message.textContent = `Use 1–${maximum} connection requests per day for ${seat.plan.split(' · ')[0]}. Other limits must be whole numbers from 1 to 200.`;
          return;
        }
        const previous = {...seat};
        const changed = Object.fromEntries(keys.map(key=>[key,Number(field(key))]));
        Object.assign(seat,changed,{withdraw:source.querySelector('[data-account-withdraw]').getAttribute('aria-checked')==='true'});
        if (!save()) {Object.assign(seat,previous);message.textContent='Could not save LinkedIn settings. Try again.';return;}
        source.querySelector('[data-account-meta]').textContent = seat.plan;
        notify('LinkedIn settings saved.');
      }
    }
    function click(a, el) {
      if (!a?.startsWith('channel-')) return false;
      const s = state(), name = a.slice(8), id = el?.dataset.id;
      if (name==='schedule-new'||name==='schedule-edit') {
        const saved=s.schedules.find(item=>item.id===id);
        if(name==='schedule-edit'&&!saved)return true;
        scheduleDraft=saved?clone(saved):shared.newSchedule();paint();
        document.querySelector('[data-schedule-field="name"]')?.focus({preventScroll:true});return true;
      }
      if (name==='schedule-cancel') {scheduleDraft=null;paint();return true;}
      if (name==='schedule-toggle'&&scheduleDraft) {
        const key=el.dataset.key;if(!['contactTimezone','skipHolidays'].includes(key))return true;
        scheduleDraft[key]=!scheduleDraft[key];el.setAttribute('aria-checked',String(scheduleDraft[key]));return true;
      }
      if (name==='schedule-save'&&scheduleDraft) {
        readScheduleForm();
        const issue=shared.validateSchedule(scheduleDraft,s.schedules);
        const message=document.querySelector('[data-schedule-error]');
        if(issue){message.textContent=issue.message;(document.querySelector(`[data-schedule-field="${issue.field}"],[data-schedule-window="${issue.field}"]`)||document.querySelector('[data-schedule-day]'))?.focus();return true;}
        const previous=s.schedules;
        const entry={...clone(scheduleDraft),id:scheduleDraft.id||uid(),name:scheduleDraft.name.trim()};
        s.schedules=previous.some(item=>item.id===entry.id)?previous.map(item=>item.id===entry.id?entry:item):[...previous,entry];
        if(!save()){s.schedules=previous;message.textContent='Could not save the schedule. Try again.';return true;}
        scheduleDraft=null;paint();notify('Schedule saved.');return true;
      }
      if(name==='seat-disconnect'){disconnectLinkedin(id);return true;}
      if(name==='linkedin-disconnect-confirm') {
        const seat=s.seats.find(item=>item.id===editing?.id);if(!seat)return true;
        const previous={seats:clone(s.seats),campaigns:clone(getDb().campaigns)};
        const affected=shared.disconnectSeat(getDb(),seat);
        if(!save()){s.seats=previous.seats;getDb().campaigns=previous.campaigns;return error('Could not disconnect the account. Try again.');}
        editing=null;closeDialog();paint();notify(affected.length?'Account disconnected. Affected campaigns have stopped.':'LinkedIn account disconnected.');return true;
      }
      if(name==='mailbox-reconnect') {
        const mailbox=getDb().mailboxes.find(item=>item.id===id);if(!mailbox)return true;
        editing={type:'mailbox-reconnect',id,value:{}};
        settingsDialog('Reconnect '+(mailbox.provider||'mailbox'),'Restore access to '+mailbox.email+'.','mail','blue',
          '<p class="cp-sub">Sign in with your email provider to renew the connection. Your sending limit, ramp-up and signature stay the same.</p><p class="cp-connect-preview">Prototype preview. This continues with sample account access.</p>',
          action('Cancel','cancel')+action(mailbox.provider==='Microsoft 365'?'Continue with Microsoft':'Reconnect mailbox','mailbox-reconnect-confirm',id,'primary'),'mailbox-reconnect');return true;
      }
      if(name==='mailbox-reconnect-confirm') {
        const mailbox=getDb().mailboxes.find(item=>item.id===editing?.id);if(!mailbox)return true;
        const outcome=deps.updateMailbox({...mailbox,status:'Healthy',dns:true});
        if(!outcome.ok)return error(outcome.message);
        mailboxChecks.delete(mailbox.id);editing=null;closeDialog();paint();notify('Mailbox reconnected in the preview.');return true;
      }
      if (name==='general-section') {
        setGeneralSection(el.dataset.value);
        paint();
        return true;
      }
      if (name==='general-account') {
        setGeneralAccount(id);
        paint();
        document.querySelector('[data-account-heading]')?.focus({preventScroll:true});
        return true;
      }
      if (name==='general-back') {
        const previous = generalAccount;
        setGeneralAccount(null);
        paint();
        [...document.querySelectorAll('[data-cp="channel-general-account"]')].find(button=>button.dataset.id===previous)?.focus({preventScroll:true});
        return true;
      }
      if (name==='general-detail-tab') {
        if (!mailboxTabs.some(tab=>tab[0]===el.dataset.value)) return true;
        detailTab = el.dataset.value;
        paint();
        return true;
      }
      if (name==='general-campaign') {deps.openCampaign?.(id,el.dataset.value);return true;}
      if (name==='mailbox-bulk-add') {addSelectedMailboxes();return true;}
      if (name==='mailbox-bulk-retest') {retestSelectedDomains();return true;}
      if (name==='mailbox-bulk-clear') {
        mailboxSelection.clear();
        syncMailboxSelection();
        document.querySelector('[data-channel-select-all]')?.focus({preventScroll:true});
        return true;
      }
      if (name==='mailbox-import') {importPage();return true;}
      if (name==='mailbox-file') {query('[data-mailbox-import-file]')?.click();return true;}
      if (name==='mailbox-csv-sample') {downloadMailboxSample();return true;}
      if (name==='mailbox-test') {testMailbox(id,el.dataset.value);return true;}
      if (name==='mailbox-safety-save'||name==='seat-safety-save') {safetySave(name.split('-')[0],id);return true;}
      if (name==='mailbox-ramp-toggle') {
        const enabled = el.getAttribute('aria-checked') !== 'true';
        el.setAttribute('aria-checked',String(enabled));
        document.getElementById(el.getAttribute('aria-controls')).hidden = !enabled;
        return true;
      }
      if (name==='seat-withdraw') {
        el.setAttribute('aria-checked',String(el.getAttribute('aria-checked')!=='true'));
        return true;
      }
      if (name==='tab') {activeTab = tabs.some(t=>t[0]===el.dataset.value)?el.dataset.value:'mailboxes'; editing=null; paint(); return true;}
      if (name==='mailbox-clear') {
        Object.assign(mailboxView,{query:'',filter:'all',page:1});
        paint();
        focusMailboxList();
        return true;
      }
      if (name==='mailbox-page') {
        mailboxView.page = Number(el.dataset.value);
        updateMailboxResults();
        const pager = document.querySelector(`#cpMailboxResults [aria-label="${el.getAttribute('aria-label')}"]:not(:disabled)`);
        if (pager) pager.focus(); else focusMailboxList();
        return true;
      }
      if (name==='mailbox-edit'||name==='seat-edit') {
        const section = name==='mailbox-edit' ? 'mailboxes' : 'linkedin';
        if (deps.openGeneral) deps.openGeneral(section,id);
        else begin(section==='mailboxes'?'mailbox':'seat',id);
        return true;
      }
      if (name==='mailbox-connect') {
        const mailbox = getDb().mailboxes.find(item=>item.id===id);
        if (mailbox) {
          const existing = s.setupDrafts.find(d=>d.kind==='mailbox'&&d.label.toLowerCase()===mailbox.email.toLowerCase());
          setup('mailbox', mailbox.provider || mailboxProviders[0],existing || {id:uid(),kind:'mailbox',provider:mailbox.provider || mailboxProviders[0],label:mailbox.email,owner:'Kartikay'});
        }
        return true;
      }
      if (name==='mailbox-remove') {
        const impact = deps.mailboxRemovalImpact(id);
        if (!impact) return true;
        editing = {type:'mailbox-remove',id,value:{}};
        const names = rows => `<ul>${rows.map(c=>`<li>${E(c.name)}</li>`).join('')}</ul>`;
        show('Remove mailbox?', `<p class="cp-sub">Remove <strong>${E(impact.mailbox.email)}</strong> from the workspace and its campaign sender pools. Saved drafts and campaign history are kept.</p>
          ${impact.paused.length ? `<div class="cp-mailbox-removal-impact"><strong>Campaigns that will pause or return to draft</strong><p class="cp-sub">These campaigns have contacts assigned to this mailbox or need more sending capacity.</p>${names(impact.paused)}</div>` : ''}
          ${impact.continuing.length ? `<div class="cp-mailbox-removal-impact"><strong>Campaigns that will continue with other senders</strong>${names(impact.continuing)}</div>` : ''}`, 'Remove mailbox','danger');
        return true;
      }
      if (name==='cancel') {
        const mailboxId = editing?.type==='mailbox-remove' ? editing.id : null;
        editing=null;closeDialog();
        if (mailboxId) focusMailboxList(mailboxId);
        return true;
      }
      if (name==='save') return submit();
      if (name==='setup-add-next') return submit(true);
      if (name==='mailbox-provider') {editing=null;dialog('Add a mailbox',`<div class="cp-stack"><p class="cp-sub">Choose your email provider to set up a sending account.</p><div class="cp-provider-grid" role="group" aria-label="Email providers">${[['Google Workspace','Google business email','assets/settings/providers/google.png'],['Microsoft 365','Outlook & Exchange','assets/ecosystem/microsoft.png'],['SMTP / IMAP','Other email providers','']].map(([provider,description,logo])=>`<button type="button" class="cp-provider-card" data-cp="channel-connect" data-kind="mailbox" data-provider="${E(provider)}"><span class="cp-provider-logo" aria-hidden="true">${logo?`<img src="${logo}" alt="">`:channelIcon('mail','ic')}</span><strong>${E(provider)}</strong><span>${E(description)}</span><span class="cp-provider-arrow" aria-hidden="true">${channelIcon('chevR','ic sm')}</span></button>`).join('')}</div></div>`,action('Cancel','cancel'));return true;}
      if (name==='connect') {setup(el.dataset.kind,el.dataset.provider);return true;}
      if (name==='setup-edit') {const d=s.setupDrafts.find(x=>x.id===id);if(d)setup(d.kind,d.provider,d);return true;}
      if (name==='seat-reconnect'||name==='number-reconnect') {
        const row=(name==='seat-reconnect'?s.seats:s.numbers).find(x=>x.id===id);
        if(row)setup(name==='seat-reconnect'?'linkedin':'phone',name==='seat-reconnect'?'LinkedIn':row.provider||'Calling provider',{id:uid(),kind:name==='seat-reconnect'?'linkedin':'phone',provider:name==='seat-reconnect'?'LinkedIn':row.provider||'Calling provider',label:row.name||row.number,identifier:'',owner:row.owner||'Kartikay'},row);
        return true;
      }
      if (name==='seat-toggle'||name==='number-toggle') {
        const row=(name==='seat-toggle'?s.seats:s.numbers).find(x=>x.id===id);
        if(!row||!['Healthy','Warming','Active','Paused'].includes(row.status))return true;
        if(row.status==='Paused')row.status=row.previousStatus||'Healthy';else{row.previousStatus=row.status;row.status='Paused';}
        record((row.status==='Paused'?'Paused ':'Resumed ')+(row.name||row.number)+'.');save();
        const detail = el.closest('.cp-account-detail');
        if (name==='seat-toggle' && detail) {
          el.setAttribute('aria-checked',String(seatActive(row)));
          detail.querySelector('[data-account-active-status]').innerHTML = status(row.status);
        } else {
          paint();
        }
        notify(row.status==='Paused'?'Channel paused.':'Channel resumed.');
        return true;
      }
      if(name==='number-release') {
        const number=s.numbers.find(n=>n.id===id);
        if(number)dialog('Release '+number.number,`<div class="cp-stack"><p class="cp-sub">Release this number with your calling provider to end its calling access and update billing.</p></div>`,action('Close','cancel'));
        return true;
      }
      if (name==='block-remove'||name==='setup-remove') {
        editing={type:'remove',value:{id,collection:name==='block-remove'?'blocked':'drafts'}};
        show(name==='block-remove'?'Remove blocked contact?':'Remove setup draft?',`<p class="cp-sub">${name==='block-remove'?'This contact will no longer be excluded by this calling rule.':'The saved connection details will be removed.'}</p>`,'Remove');return true;
      }
      const editTypes={'number-edit':'number','protection-edit':'protection','countries-edit':'countries','scopes-edit':'scopes','hours-edit':'hours','block-add':'block','block-list':'block-list'};
      if(editTypes[name])begin(editTypes[name],id);
      return true;
    }
    function change(el) {
      if(scheduleDraft&&el?.matches('[data-schedule-field],[data-schedule-day],[data-schedule-window]')) {
        readScheduleForm();
        if(el.dataset.scheduleField==='country') {
          const country=shared.countries.find(item=>item.code===scheduleDraft.country);
          scheduleDraft.timezone=country.zones[0];paint();
        } else if(el.hasAttribute('data-schedule-day')) {
          const row=el.closest('[data-schedule-row]');row.querySelectorAll('[data-schedule-window]').forEach(input=>input.disabled=!el.checked);
        }
        const message=document.querySelector('[data-schedule-error]');if(message)message.textContent='';return true;
      }
      if (el?.hasAttribute('data-mailbox-target')) {
        if (editing?.type==='mailbox-add' && el.checked) {
          editing.value.campaign = el.value;
          query('[data-cp="channel-save"]').disabled = false;
          error('');
        }
        return true;
      }
      if (el?.hasAttribute('data-mailbox-import-file')) {
        if (el.files?.length) readMailboxFile(el.files[0]);
        return true;
      }
      if (el?.hasAttribute('data-channel-select-all')||el?.hasAttribute('data-channel-select-mailbox')) {
        const ids = el.hasAttribute('data-channel-select-all') ? mailboxList().rows.map(item=>item.id) : [el.dataset.channelSelectMailbox];
        ids.forEach(id=>el.checked?mailboxSelection.add(id):mailboxSelection.delete(id));
        syncMailboxSelection();
        return true;
      }
      if (el?.id==='cpMailboxSearch') {
        if (mailboxView.query !== el.value) {
          mailboxView.query = el.value;
          mailboxView.page = 1;
          updateMailboxResults();
        }
        return true;
      }
      if (el?.matches('[data-mailbox-filter],[data-mailbox-sort]')) {
        mailboxView[el.hasAttribute('data-mailbox-filter') ? 'filter' : 'sort'] = el.value;
        mailboxView.page = 1;
        updateMailboxResults();
        return true;
      }
      if (!el?.dataset.channelField && !el?.dataset.channelChoice) return false;
      if (editing && el.dataset.channelField) {
        if (editing.type === 'setup' && editing.value.kind === 'linkedin') error('');
        editing.value[el.dataset.channelField] = el.type==='checkbox'?el.checked:el.type==='number'?Number(el.value):el.value;
        if (editing.type==='mailbox' && el.dataset.channelField==='inheritSignature') {
          query('[data-channel-field="signature"]').disabled = el.checked;
        }
        if(editing.type==='block') {
          const entries=query('[data-channel-field="entries"]'),person=query('#cpChannelContact');
          if(person)person.hidden=editing.value.kind!=='Contact';
          if(entries)entries.disabled=editing.value.kind==='Contact'&&!!editing.value.person;
          const parsed=blockEntries(editing.value),preview=query('#cpChannelPreview');
          if(preview)preview.textContent=parsed.error||parsed.rows.length+' '+(parsed.rows.length===1?'entry':'entries')+' ready to block.';
        }
      }
      return true;
    }
    function readScheduleForm() {
      if(!scheduleDraft)return;
      document.querySelectorAll('[data-schedule-field]').forEach(el=>scheduleDraft[el.dataset.scheduleField]=el.value);
      document.querySelectorAll('[data-schedule-day]').forEach(el=>scheduleDraft.windows.find(window=>window.day===el.dataset.scheduleDay).enabled=el.checked);
      document.querySelectorAll('[data-schedule-window]').forEach(el=>scheduleDraft.windows.find(window=>window.day===el.dataset.scheduleWindow)[el.dataset.boundary]=el.value.trim());
    }
    function focusMailboxList(id) {
      const edit = [...document.querySelectorAll('[data-cp="channel-mailbox-edit"]')].find(button=>button.dataset.id===id);
      (edit || document.querySelector('#cpMailboxSearch'))?.focus({preventScroll:true});
    }
    function keydown(event) {
      if(!event.target?.matches?.('[data-cp="channel-tab"]')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return false;
      event.preventDefault();
      const index=tabs.findIndex(t=>t[0]===activeTab),next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      activeTab=tabs[next][0];paint();document.querySelector(`[data-cp="channel-tab"][data-value="${activeTab}"]`)?.focus();return true;
    }
    function recordCallOptOut(person, campaign) {
      const settings = state();
      const contactId = String(person.id);
      const phone = String(person.phone || '').replace(/[^0-9+]/g,'');
      const key = phone ? 'phone:' + phone : 'contact:' + contactId;
      if (settings.calling.blocked.some(entry => entry.key === key && entry.contactId === contactId && entry.scope === 'Company-wide')) {
        return true;
      }

      const before = settings.calling.blocked;
      const audit = settings.audit.slice();
      settings.calling.blocked = [{
        id:uid(), key, contactId, label:[person.name, person.company].filter(Boolean).join(' · '),
        detail:person.phone || 'Contact', scope:'Company-wide', type:'Person',
        reason:'Asked not to be called again · ' + campaign,
        added:new Date().toLocaleDateString([], {day:'numeric', month:'short'})
      }, ...before];
      record('Blocked future calls to ' + person.name + ' from Live Assist.', 'Dialer');
      if (save() !== false) return true;
      state().calling.blocked = before;
      state().audit = audit;
      return false;
    }

    function readiness(campaign) {
      const s=state(),issues=[];
      if(campaign.steps.some(step=>step.channel==='LinkedIn')) {
        const selected=campaign.settings.linkedinSeats || [];
        const matches = (seat, value) => [seat.id,seat.name,seat.owner].includes(value);
        const usable = s.seats.filter(seat=>seat.active!==false&&seatActive(seat)&&selected.some(value=>matches(seat,value)));
        if (!usable.length) issues.push({text:'Choose an available LinkedIn seat. Paused or disconnected seats cannot run LinkedIn steps.',tab:'settings'});
      }
      if(campaign.steps.some(step=>step.channel==='Call')) {
        if(!s.calling.countries.length)issues.push({text:'Allow at least one calling country in Channels before starting call steps.',tab:'settings'});
        if(!s.numbers.some(number=>number.status==='Connected'&&number.agent))issues.push({text:'Choose a connected number with an agent in Channels before starting call steps.',tab:'settings'});
      }
      return issues;
    }
    return {recordCallOptOut,render,renderGeneral,renderMailboxContent:()=>mailboxContent()+draftRows('mailbox'),click,change,keydown,readiness,settingsSeats,ownerDetails,
      getGeneralSection:()=>generalSection,setGeneralSection,getGeneralAccount,setGeneralAccount,
      getTab:()=>activeTab,setTab:value=>{state();if(tabs.some(t=>t[0]===value))activeTab=value;},getState:()=>clone(state())};
  }
  root.SproutsCampaignChannels = {create};
})(typeof window === 'undefined' ? globalThis : window);
