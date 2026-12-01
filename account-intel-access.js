/* Prototype entitlement states. Local previews only; never changes billing or live access. */
(function () {
  'use strict';
  const storageKey = 'sprouts-intelligence-demo-access-v1';
  let access = {};
  try { access = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (_) {}
  const arg = value => encodeURIComponent(String(value)).replace(/'/g, '%27');
  const accountFor = name => PAI_AI4_ACCOUNTS.find(item => item.name === name);
  function ensureEnabledRecord(name) {
    const existing = accountFor(name);
    if (existing) { existing.intel = 'Ready'; return; }
    const source = PAI_AI4_ENABLE.find(item => item.name === name);
    if (source) PAI_AI4_ACCOUNTS.push({ ...source, intel: 'Ready', fit: '—', activity: 'Not recorded', silent: 'No linked activity', signals: 0, hot: 0, pipeline: 'Not recorded · —', news: 'No research linked yet', type: 'New', headcount: '—', trend: '—', trendClass: '', age: 'Now', trigger: 'Not assessed', noTrigger: true });
  }
  Object.entries(access).forEach(([key, value]) => {
    if (!key.startsWith('account:') || typeof value !== 'boolean') return;
    const name = key.slice(8);
    if (value) ensureEnabledRecord(name);
    else if (accountFor(name)) accountFor(name).intel = 'Review';
  });
  const accountName = () => PAPER_AI.selectedCompany || 'Philips';
  const has = (kind, name, fallback) => typeof access[kind + ':' + name] === 'boolean' ? access[kind + ':' + name] : fallback;
  function enabled(name, section = '') {
    const full = has('account', name, accountFor(name)?.intel === 'Ready');
    return full && (section !== 'strategic' || has('strategic', name, name !== 'Philips'));
  }
  function contactEnabled(person) {
    const company = person.accountName || 'Philips';
    const contact = PAI_AI4_CONTACTS.find(item => item.name === person.name && item.account === company);
    return has('contact', company + '|' + person.name, enabled(company) && (!contact || contact.intel === 'Ready'));
  }
  function persist() { try { localStorage.setItem(storageKey, JSON.stringify(access)); } catch (_) {} }
  // Paper-inspired relationship illustration, not a claim about mapped identities.
  // Only local assets are used; the illustration never reveals a locked record.
  function relationshipArt() {
    const portrait = (file, className) => '<span class="pai-intel-portrait ' + className + '"><img src="assets/avatars/' + file + '.png" alt="" onerror="this.hidden=true">' + ic('user', 'ic sm') + '</span>';
    return '<div class="pai-intel-art" aria-hidden="true"><svg class="pai-intel-lines" viewBox="0 0 440 160" preserveAspectRatio="none" fill="none"><path d="M48 42C110 42 112 82 188 82M48 82H188M48 122C110 122 112 82 188 82M228 82H284M284 82V40H352M284 82H352M284 82V124H352"/><circle cx="284" cy="82" r="3"/></svg><span class="pai-intel-art-label paths">Warm paths</span>' + portrait('priya-sharma', 'path-one') + portrait('alan-prescott', 'path-two') + portrait('meera-krishnan', 'path-three') + '<span class="pai-intel-hub">' + ic('sparkle', 'ic') + '</span><span class="pai-intel-art-label hub">Connected context</span><span class="pai-intel-art-label committee">Buying group</span>' + portrait('arun-nair', 'member-one') + portrait('claire-donovan', 'member-two') + portrait('marco-ferrari', 'member-three') + '<small>Illustrative relationship map</small></div>';
  }
  function heroMarkup(name, kind = 'account', on = enabled(name), key = name) {
    const contact = kind === 'contact';
    const title = on ? 'Deep Intelligence for ' + name + ' is unlocked.' : contact ? 'See the context behind ' + name + '.' : 'Reveal the people and paths behind ' + name + '.';
    const summary = on
      ? (contact ? 'Explore linked opportunities and warm introduction paths.' : 'Explore source-backed priorities, potential opportunities, and warm paths.')
      : (contact ? 'Understand their role, relevant opportunities, and who can introduce you.' : 'Connect account priorities to the buying group—and your best way in.');
    const updated = access['refreshed:' + kind + ':' + key];
    const meta = on && updated ? 'Preview refreshed ' + new Date(updated).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : 'Prototype preview · no credits used';
    const action = 'paiAccessPreview(decodeURIComponent(\'' + arg(key) + '\'),\'' + kind + '\',' + on + ')';
    return '<section class="pai-intel-banner ' + (on ? 'is-unlocked' : 'is-locked') + (contact ? ' is-contact' : '') + '" aria-label="Deep Intelligence ' + (on ? 'unlocked' : 'locked') + '"><div class="pai-intel-banner-copy"><span class="pai-intel-eyebrow">' + ic(on ? 'check' : 'lock', 'ic xs') + (on ? 'Deep Intelligence active' : 'Unlock Deep Intelligence') + '</span><h2>' + esc(title) + '</h2><p>' + esc(summary) + '</p><div class="pai-intel-banner-actions"><button class="btn primary sm" onclick="' + action + '">' + ic(on ? 'refresh' : 'sparkle', 'ic xs') + (on ? 'Refresh intelligence' : 'Run Deep Intelligence') + '</button><small>' + esc(meta) + '</small><button class="pai-intel-access-link" onclick="paiAccessManage(decodeURIComponent(\'' + arg(key) + '\'),\'' + kind + '\')">Access options</button></div></div>' + (contact ? '' : relationshipArt()) + '</section>';
  }
  window.paiAccessHero = heroMarkup;
  window.paiAccessPreview = function (key, kind = 'account', refresh = false) {
    if (!['account', 'contact'].includes(kind)) return;
    if (kind !== 'contact') PAPER_AI.accessContact = null;
    const name = kind === 'contact' ? key.split('|').pop() : key;
    paiOpenDrawer({title: (refresh ? 'Refresh' : 'Run') + ' Deep Intelligence', subtitle: name + ' · prototype preview', icon: 'sparkle',
      body: '<section class="pai-drawer-section"><h3>' + (refresh ? 'Review the refreshed state' : 'Explore the unlocked state') + '</h3><p>' + (refresh ? 'This previews a refreshed account state using the existing sample records. It does not generate new research.' : 'Unlock the available sample research, potential opportunities, and warm introduction paths for this record.') + '</p></section><section class="pai-drawer-section"><h3>What stays available</h3><p>Overview and Engagement remain available in the basic tier. Existing CRM opportunities are not gated by account Deep Intelligence.</p></section><section class="pai-drawer-section"><h3>No live changes</h3><p>No credits are deducted, no live research is run, and no GTM data or permissions are changed. Missing records remain empty.</p></section>',
      footer: '<button class="btn ghost sm" onclick="closePaperAIOverlay()">Cancel</button><button class="btn primary sm" onclick="paiAccessRunPreview(decodeURIComponent(\'' + arg(key) + '\'),\'' + kind + '\')">' + (refresh ? 'Refresh preview' : 'Unlock preview') + '</button>'});
    document.querySelector('.pai-drawer')?.classList.add('pai-access-dialog');
  };
  window.paiAccessRunPreview = function (key, kind = 'account') {
    if (!['account', 'contact'].includes(kind)) return;
    access['refreshed:' + kind + ':' + key] = Date.now();
    paiAccessSet(kind, key, true);
  };
  function mountAccountHero(page, name) {
    page.querySelector('.pai-intel-banner')?.remove();
    page.querySelector('.pai-head > .pai-tabs')?.insertAdjacentHTML('beforebegin', heroMarkup(name));
  }
  function markLocked(button, locked = true) {
    button.querySelector('.pai-access-tab-lock')?.remove();
    button.classList.toggle('pai-ai01-tab-locked', locked);
    const label = button.textContent.trim();
    button.setAttribute('aria-label', label + (locked ? ' · Locked' : ''));
    if (locked) button.insertAdjacentHTML('beforeend', '<span class="pai-access-tab-lock" aria-hidden="true">' + ic('lock', 'ic xs') + '</span>');
  }
  window.paiAccessAllowed = enabled;
  // List drawers inherit one company entitlement; changing a local preview must
  // not navigate or remount the frozen full-page Account Intelligence surface.
  window.paiAccessForAccountRecord = account => has('account', account.name,
    enabled(account.name) || !!S.diDone?.has(account.id));
  window.paiAccessSetAccountPreview = function (name, value) {
    if (typeof value !== 'boolean') return;
    access['account:' + name] = value;
    if (value) access['strategic:' + name] = true;
    const record = accountFor(name);
    if (record) record.intel = value ? 'Ready' : 'Review';
    persist();
  };
  window.paiContactAccessAllowed = contactEnabled;
  const closeOverlay = closePaperAIOverlay;
  closePaperAIOverlay = function (event) {
    const context = document.querySelector('.pai-access-dialog') && PAPER_AI.accessContact;
    if (context) PAPER_AI.accessContact = null;
    closeOverlay(event);
    if (context && !context.full) openPaperPersonDrawer(context.name, context.view, context.context);
  };
  window.paiAccessSet = function (kind, name, value) {
    if (!['account', 'contact', 'strategic'].includes(kind) || typeof value !== 'boolean') return;
    access[kind + ':' + name] = value;
    if (kind === 'strategic' && value) { access['account:' + name] = true; ensureEnabledRecord(name); }
    if (kind === 'account') {
      const record = accountFor(name);
      if (record) record.intel = value ? 'Ready' : 'Review';
      if (value) access['strategic:' + name] = true;
    }
    persist();
    const context = PAPER_AI.accessContact;
    PAPER_AI.accessContact = null;
    closePaperAIOverlay();
    if (context) {
      if (context.full) { paiOpenFullContactRecord(context.name, context.context); paiFullContactTab(context.view, context.name); }
      else openPaperPersonDrawer(context.name, context.view, context.context);
    } else if (PAPER_AI.open) renderPaperAIPage();
    else if (document.getElementById('paiAI4Table')) paperAI4RenderTable();
    paiToast('Demo access updated locally. No billing or live permissions changed.');
  };
  window.paiAccessManage = function (name, kind = 'account') {
    if (kind !== 'contact') PAPER_AI.accessContact = null;
    const active = kind === 'contact' ? has(kind, name, false) : kind === 'strategic' ? enabled(name, 'strategic') : enabled(name);
    paiOpenDrawer({ title: 'Deep Intelligence access', subtitle: (kind === 'contact' ? name.split('|').pop() : name) + ' · prototype preview', icon: 'lock',
      body: '<section class="pai-drawer-section"><h3>' + (active ? 'Unlocked preview' : 'Basic preview') + '</h3><p>Overview and Engagement are available in both states. Deep Intelligence adds source-backed priorities, potential opportunities, and warm introduction paths.</p></section><section class="pai-drawer-section"><h3>Local demo only</h3><p>This changes the state of this record in this prototype. It does not purchase access, change billing, or alter live permissions.</p></section>',
      footer: '<button class="btn ghost sm" onclick="closePaperAIOverlay()">Cancel</button><button class="btn primary sm" onclick="paiAccessSet(\'' + kind + '\',decodeURIComponent(\'' + arg(name) + '\'),' + !active + ')">' + (active ? 'Preview basic access' : 'Preview unlocked access') + '</button>' });
    document.querySelector('.pai-drawer')?.classList.add('pai-access-dialog');
  };
  paiAI01Unlocked = account => !!account && enabled(account.name);
  paiAI01OpenLock = (name, scope = 'Deep Intelligence') => paiAccessManage(name, /strategic/i.test(scope) ? 'strategic' : 'account');

  // Access presentation owns only the banner and tab affordances. Keep the
  // frozen content renderer, including Strategic Priorities, unchanged.
  paperAICompanyProfile = paiAI01CompanyProfileBase;
  function guardTab(button, locked, key, kind = 'account', beforeOpen) {
    markLocked(button, locked);
    if (locked) button.onclick = event => {
      event.preventDefault(); event.stopPropagation();
      if (beforeOpen) beforeOpen();
      paiAccessPreview(key, kind);
    };
  }
  const renderAccount = renderPaperAIPage;
  renderPaperAIPage = function () {
    renderAccount();
    const name = accountName(), page = document.querySelector('.pai-page');
    if (!page || page.classList.contains('pai-generic-page')) return;
    mountAccountHero(page, name);
    if (enabled(name)) return;
    page.querySelectorAll('[data-tab-id]').forEach(button => {
      if (['relationship', 'signals'].includes(button.dataset.tabId)) guardTab(button, true, name);
    });
    page.querySelectorAll('.pai-ai-stacked-subnav button').forEach(button => {
      if (/Relationship network|Potential opportunities/.test(button.textContent)) guardTab(button, true, name);
    });
  };

  renderPaperAIGenericPage = function (name) {
    paiAI01GenericRenderBase(name);
    const account = accountFor(name), page = document.querySelector('.pai-generic-page');
    if (!account || !page) return;
    page.querySelectorAll('.pai-tabs button').forEach(button => {
      const restricted = /^(Signals|Potential opportunities|Warm intro paths)$/.test(button.textContent.trim());
      guardTab(button, !enabled(name) && restricted, name);
    });
    mountAccountHero(page, name);
  };

  // Resolve list contacts explicitly; names alone can collide with the Philips fixture.
  window.paiAccessOpenContact = function (name, view = 'overview') {
    const contact = PAI_AI4_CONTACTS.find(item => item.name === name);
    if (!contact) return;
    PAPER_AI.externalContact = { ...contact, accountName: contact.account, sen: contact.seniority, score: parseInt(contact.fit, 10), phone: '—', tags: [], limitedProfile: contact.account !== 'Philips' };
    openPaperPersonDrawer(name, view, 'intelligence-list');
  };
  const contactRows = paiAI4ContactRows;
  paiAI4ContactRows = function (list) {
    const root = document.createElement('tbody'); root.innerHTML = contactRows(list);
    [...root.children].forEach((row, index) => {
      const contact = list[index]; if (!contact) return;
      row.setAttribute('onclick', 'paiAccessOpenContact(decodeURIComponent(\'' + arg(contact.name) + '\'))');
      const status = row.querySelector('.pai-portfolio-intel');
      if (status) { const on = contactEnabled({ ...contact, accountName: contact.account }); status.textContent = on ? 'Unlocked' : 'Locked'; status.className = 'pai-portfolio-intel ' + (on ? 'ready' : 'review'); }
    });
    return root.innerHTML;
  };
  function guardContact(name, view, context, full) {
    const person = paperAIContactPerson(name, context), on = contactEnabled(person), key = (person.accountName || 'Philips') + '|' + name;
    const root = document.querySelector(full ? '.pai-full-contact-record' : '.pai-contact-sheet');
    if (!root) return;
    root.dataset.accessContact = name;
    const contactContext = () => { PAPER_AI.accessContact = { name, view, context, full }; access['contact:' + key] = on; };
    root.querySelector('.pai-intel-banner')?.remove();
    const contactTabs = root.querySelector(full ? '.pai-ai-top-tabs' : '.pai-contact-sheet-tabs');
    if (contactTabs) {
      contactTabs.insertAdjacentHTML('beforebegin', heroMarkup(name, 'contact', on, key));
      root.querySelector('.pai-intel-banner').addEventListener('click', contactContext, true);
    }
    root.querySelectorAll(full ? '.pai-ai-top-tabs button' : '.pai-contact-sheet-tabs button').forEach(button => {
      if (/opportunities|warm/i.test(button.textContent)) guardTab(button, !on, key, 'contact', contactContext);
    });
    const head = root.querySelector(full ? '.pai-full-contact-head' : '.pai-contact-profile-context');
    head?.querySelector('.pai-access-control')?.remove();
    if (head && !contactTabs && !head.querySelector('.pai-access-control')) {
      const control = document.createElement('button'); control.className = 'btn ghost sm pai-access-control'; control.innerHTML = ic(on ? 'check' : 'lock', 'ic xs') + ' Deep Intelligence · ' + (on ? 'Unlocked' : 'Locked');
      control.onclick = () => { PAPER_AI.accessContact = { name, view, context, full }; access['contact:' + key] = on; paiAccessManage(key, 'contact'); };
      head.append(control);
    }
  }
  const openContact = openPaperPersonDrawer;
  openPaperPersonDrawer = function (name, view = 'overview', context = '') { openContact(name, view, context); guardContact(name, view, context, false); };
  const contactView = paperAIContactSetView;
  paperAIContactSetView = function (name, view, button) { const context = document.querySelector('.pai-contact-sheet-body')?.dataset.context || ''; contactView(name, view, button); guardContact(name, view, context, false); };
  const fullContact = paiOpenFullContactRecord;
  paiOpenFullContactRecord = function (name, context = '') {
    fullContact(name, context); guardContact(name, 'overview', context, true);
    const back = document.querySelector('.pai-full-contact-record > button');
    if (back) back.onclick = () => PAPER_AI.open ? renderPaperAIPage() : renderPaperAccountIntelligence();
  };
  const fullContactTab = paiFullContactTab;
  paiFullContactTab = function (view, name) { const context = document.querySelector('.pai-full-contact-record')?.dataset.contactContext || ''; fullContactTab(view, name); guardContact(name, view, context, true); };

  paiAI4CommitEnable = function () {
    const names = [...PAPER_AI.ai4Selected]; if (!names.length) return;
    names.forEach(name => {
      access['account:' + name] = true; access['strategic:' + name] = true;
      ensureEnabledRecord(name);
    });
    persist(); PAPER_AI.ai4Selected.clear(); closeModal();
    if (PAPER_AI.open) renderPaperAIPage(); else renderPaperAccountIntelligence();
    paiToast(names.length + ' accounts enabled in this prototype. No live permissions or billing changed.');
  };
})();
