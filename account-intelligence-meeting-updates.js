/* Oct 23 Account Intelligence review: bounded additions to the approved V2 prototype. */
document.addEventListener('DOMContentLoaded', () => {
  const pipelineIndex = PAI_AI4_ACCOUNT_COLUMNS.findIndex(([key]) => key === 'pipeline');
  if (pipelineIndex >= 0) PAI_AI4_ACCOUNT_COLUMNS.splice(pipelineIndex, 1);
  PAPER_AI.ai4HiddenAccounts.delete('pipeline');
  const renderTable = paperAI4RenderTable;
  paperAI4RenderTable = function (...args) {
    renderTable(...args);
    if (PAPER_AI.ai4View !== 'accounts') return;
    const table = document.getElementById('paiAI4Table');
    const header = table?.querySelector('th.w-pipeline');
    if (!header) return;
    const index = [...header.parentElement.children].indexOf(header);
    header.remove();
    table.querySelectorAll('tbody tr').forEach(row => {
      const empty = row.querySelector('td[colspan]');
      if (empty) empty.colSpan = table.querySelectorAll('thead th').length;
      else row.children[index]?.remove();
    });
  };

  const visibleAccounts = paiAI4Visible;
  paiAI4Visible = function (...args) {
    const rows = visibleAccounts(...args);
    if (PAPER_AI.ai4View !== 'accounts') return rows;
    const added = paiAI4ReadDemoCredits()?.accounts || [];
    if (!added.length) return rows;
    const recent = added.slice().reverse();
    const queued = recent.map(account => rows.find(row => paiAI4SameAccount(row, account))).filter(Boolean);
    return [...queued, ...rows.filter(row => !queued.includes(row))];
  };

  const renderListing = renderPaperAccountIntelligence;
  renderPaperAccountIntelligence = function (...args) {
    renderListing(...args);
    document.querySelector('.pai-ai4-results .res-tools .seg[aria-label="Account Intelligence views"]')?.remove();
    document.querySelector('.pai-ai4-results .pai-ai4-applied')?.remove();
    const listing = document.querySelector('.pai-ai4-results');
    const head = listing?.querySelector('.res-head');
    const toolbar = listing?.querySelector('.res-tools:not(.row3)');
    const search = toolbar?.querySelector('.psearch');
    const addAccount = toolbar?.querySelector('button[onclick="paiAI4OpenAddAccount()"]');
    if (head && toolbar && search && addAccount) {
      // Prospects keeps the page action in its header. With the removed view
      // switcher, search becomes this listing toolbar's useful left anchor.
      head.append(addAccount);
      addAccount.classList.add('pai-ai4-header-add');
      toolbar.prepend(search);
      toolbar.classList.add('pai-ai4-list-toolbar');
      toolbar.querySelector('button.tool')?.classList.add('pai-ai4-toolbar-filter');
    }
    if (PAPER_AI.ai4View === 'contacts') {
      const current = document.querySelector('.pai-ai4-results .crumb .qchip');
      const separator = current?.previousElementSibling;
      current?.remove();
      if (separator?.classList.contains('ic')) separator.remove();
    }
  };
  // The sidebar route retains a renderer alias from the inline prototype.
  // Keep it pointed at the final, unified list renderer too.
  renderAccountIntelligence = renderPaperAccountIntelligence;

  const addFlow = {step: 'browse', query: '', industry: 'All industries', country: 'All countries', returnFocus: null};
  function prospectCandidates() {
    const known = [...PAI_AI4_ENABLE, ...ACCTS.filter(account => account.inProspects)]
      .filter((account, index, all) => all.findIndex(item => paiAI4SameAccount(item, account)) === index);
    return known.filter(account => !paiAI4ExistingAccount(account));
  }
  function discoverCandidates() {
    // This curated catalog is the prototype's named-company source; generated
    // Discover filler rows are not evidence that a company exists.
    return PAI_ADD_ACCOUNT_OPTIONS.filter((account, index, all) => all.findIndex(item => paiAI4SameAccount(item, account)) === index)
      .filter(account => !paiAI4ExistingAccount(account));
  }
  function exactMatch(account, query) {
    const value = query.trim().toLowerCase();
    return account.name.toLowerCase() === value || !!paiAI4NormalizeDomain(value) && paiAI4NormalizeDomain(account.domain) === paiAI4NormalizeDomain(value);
  }
  function browseRows() {
    const query = addFlow.query.trim().toLowerCase();
    const prospects = prospectCandidates();
    if (!query) return prospects;
    const matches = prospects.filter(account => `${account.name} ${account.domain}`.toLowerCase().includes(query));
    const discover = discoverCandidates().filter(account => !prospects.some(item => paiAI4SameAccount(item, account)) && exactMatch(account, query));
    return [...matches, ...discover];
  }
  function choice(account) {
    const selected = paiAddAccountSelected.has(account.name);
    const prospect = PAI_AI4_ENABLE.some(item => paiAI4SameAccount(item, account)) || paiAI4InProspects(account);
    return `<button type="button" class="pai-ai4-unified-row" role="checkbox" aria-checked="${selected}" data-company="${esc(account.name)}" onclick="paiAI4UnifiedToggle(this.dataset.company)">${paiAI4CheckMarkup(selected)}${paiAI4Logo(account)}<span class="pai-ai4-unified-identity"><strong>${esc(account.name)}</strong><small>${esc(account.domain || 'Domain not recorded')}</small>${prospect ? '' : '<em>Not in your Prospect list · add and enable</em>'}</span>${prospect ? '<span class="fchip">Prospect</span>' : ''}</button>`;
  }
  function criteriaResults() {
    const prospectSet = prospectCandidates();
    return discoverCandidates().filter(account => !prospectSet.some(prospect => paiAI4SameAccount(prospect, account))).filter(account => {
      const industry = String(account.industry || account.sub || '').toLowerCase();
      const country = String(account.country || account.hq || '').toLowerCase();
      return (addFlow.industry === 'All industries' || industry.includes(addFlow.industry.toLowerCase())) &&
        (addFlow.country === 'All countries' || country.includes(addFlow.country.toLowerCase()));
    }).slice(0, 40);
  }
  function steps() {
    if (addFlow.step === 'browse') return '';
    return `<nav class="pai-ai4-unified-steps" aria-label="Find more steps"><span class="${addFlow.step === 'criteria' ? 'on' : ''}">1 Criteria</span><span class="${addFlow.step === 'results' ? 'on' : ''}">2 Results</span><span class="${addFlow.step === 'summary' ? 'on' : ''}">3 Summary</span></nav>`;
  }
  function body() {
    if (addFlow.step === 'browse') {
      const rows = browseRows();
      const empty = addFlow.query.trim() ? '<strong>No company found</strong><p>Try an exact company name or domain, or use Find more to browse Discover.</p>' : '<strong>No more Prospect accounts to enable</strong><p>Find more companies in Discover.</p>';
      return `<div class="pai-ai4-unified-tools"><label class="psearch sx-search">${ic('search', 'ic sm')}<input id="paiAI4UnifiedSearch" type="search" aria-label="Search company name or domain" placeholder="Search company name or domain" value="${esc(addFlow.query)}" oninput="paiAI4UnifiedSearch(this.value)"></label></div><div class="pai-ai4-unified-section-head"><span>${addFlow.query ? 'Matching accounts' : 'Prospect accounts not enabled yet'}</span><b>${rows.length}</b></div><div class="pai-ai4-unified-list">${rows.length ? rows.map(choice).join('') : `<div class="pai-ai4-unified-empty" role="status">${empty}</div>`}</div><button type="button" class="pai-ai4-find-more" onclick="paiAI4UnifiedStep('criteria')">${ic('search', 'ic sm')}<span><strong>Find more</strong><small>Set criteria, review Discover matches, then add accounts.</small></span>${ic('arrowR', 'ic sm')}</button>`;
    }
    if (addFlow.step === 'criteria') {
      return `<section class="pai-ai4-unified-intro"><h3>Find more accounts</h3><p>Search the existing Discover company records. Results are illustrative and no external search is run.</p></section><div class="pai-ai4-unified-criteria"><div><span>Industry</span><button type="button" id="paiAI4Industry" class="pai-control" aria-haspopup="menu" onclick="paiAI4UnifiedCriteriaMenu(event,'industry')">${esc(addFlow.industry)} ${ic('chevD', 'ic xs')}</button></div><div><span>Country</span><button type="button" id="paiAI4Country" class="pai-control" aria-haspopup="menu" onclick="paiAI4UnifiedCriteriaMenu(event,'country')">${esc(addFlow.country)} ${ic('chevD', 'ic xs')}</button></div></div><div class="pai-ai4-unified-criteria-note">${ic('info', 'ic sm')} Criteria apply to companies already available in this prototype.</div>`;
    }
    if (addFlow.step === 'results') {
      const rows = criteriaResults();
      return `<div class="pai-ai4-unified-section-head"><span>Discover results</span><b>${rows.length}</b></div><div class="pai-ai4-unified-list">${rows.length ? rows.map(choice).join('') : '<div class="pai-ai4-unified-empty" role="status"><strong>No company found</strong><p>Adjust the criteria and try again.</p></div>'}</div>`;
    }
    return `<div class="pai-ai4-unified-section-head"><span>Accounts to add</span><b>${paiAddAccountSelected.size}</b></div><div class="pai-ai4-unified-list">${[...paiAddAccountSelected.values()].map(choice).join('') || '<div class="pai-ai4-unified-empty">Select at least one account to continue.</div>'}</div><div class="pai-ai4-unified-summary-note">${ic('info', 'ic sm')} Accounts not already in Prospects will be added and enabled in the same step. Credits are reviewed before confirmation.</div>`;
  }
  function footer() {
    const selected = paiAddAccountSelected.size;
    if (addFlow.step === 'criteria') return `<button class="btn ghost sm" onclick="paiAI4UnifiedStep('browse')">Back</button><span class="sp"></span><button class="btn primary sm" onclick="paiAI4UnifiedStep('results')">Show results ${ic('arrowR', 'ic xs')}</button>`;
    if (addFlow.step === 'results') return `<button class="btn ghost sm" onclick="paiAI4UnifiedStep('criteria')">Back</button><span class="sp"></span><button class="btn primary sm" ${selected ? '' : 'disabled'} onclick="paiAI4UnifiedStep('summary')">Review ${selected} selected</button>`;
    if (addFlow.step === 'summary') return `<button class="btn ghost sm" onclick="paiAI4UnifiedStep('results')">Back</button><span class="sp"></span><button class="btn primary sm" ${selected ? '' : 'disabled'} onclick="paiAI4OpenCreditConfirmation('add')">Review credits ${ic('arrowR', 'ic xs')}</button>`;
    return `<span class="pai-ai4-unified-count">${selected} selected</span><span class="sp"></span><button class="btn ghost sm" onclick="closeModal()">Cancel</button><button class="btn primary sm" ${selected ? '' : 'disabled'} onclick="paiAI4OpenCreditConfirmation('add')">Add ${selected || ''} account${selected === 1 ? '' : 's'}</button>`;
  }
  function renderPanel(focusSearch = false) {
    S.modal = 'ai4-add';
    document.getElementById('overlays').innerHTML = `<div class="pai-ai4-drawer pai-ai4-unified-shell"><div class="scrim" onclick="closeModal()"></div><aside class="pai-ai4-enable pai-ai4-unified-panel drawer" role="dialog" aria-modal="true" aria-labelledby="paiAI4UnifiedTitle"><header><span class="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true"><span class="sx-icon">${ic('plus', 'ic')}</span></span><div><h2 id="paiAI4UnifiedTitle">Add account</h2><p>Enable Deep Intelligence for a Prospect or Discover account.</p></div><button type="button" class="btn ghost icon" aria-label="Close" onclick="closeModal()">${ic('x', 'ic sm')}</button></header>${steps()}<div class="pai-ai4-unified-body">${body()}</div><footer>${footer()}</footer></aside></div>`;
    if (focusSearch) setTimeout(() => document.getElementById('paiAI4UnifiedSearch')?.focus(), 30);
  }
  paiAI4OpenAddAccount = function (preserve = false) {
    if (!preserve) { addFlow.returnFocus = document.activeElement; paiAI4DialogReturnFocus = document.activeElement; addFlow.step = 'browse'; addFlow.query = ''; paiAddAccountSelected = new Map(); }
    renderPanel(!preserve && addFlow.step === 'browse');
  };
  paiAI4OpenEnableDrawer = function () { paiAI4OpenAddAccount(); };
  window.paiAI4UnifiedStep = step => { addFlow.step = step; renderPanel(); document.querySelector('.pai-ai4-unified-panel button, .pai-ai4-unified-panel select')?.focus({preventScroll: true}); };
  window.paiAI4UnifiedSearch = value => {
    addFlow.query = value;
    const list = document.querySelector('.pai-ai4-unified-list');
    const title = document.querySelector('.pai-ai4-unified-section-head span');
    const count = document.querySelector('.pai-ai4-unified-section-head b');
    const rows = browseRows();
    if (list) list.innerHTML = rows.length ? rows.map(choice).join('') : '<div class="pai-ai4-unified-empty" role="status"><strong>No company found</strong><p>Try an exact company name or domain, or use Find more.</p></div>';
    if (title) title.textContent = value.trim() ? 'Matching accounts' : 'Prospect accounts not enabled yet';
    if (count) count.textContent = rows.length;
  };
  window.paiAI4UnifiedCriterion = (key, value) => { if (key === 'industry' || key === 'country') addFlow[key] = value; };
  window.paiAI4UnifiedCriteriaMenu = (event, key) => {
    event.stopPropagation();
    const values = key === 'industry' ? ['All industries', ...new Set(discoverCandidates().map(account => account.industry).filter(Boolean))].slice(0, 14) : ['All countries', ...new Set(discoverCandidates().map(account => account.country).filter(Boolean))].slice(0, 14);
    popover(event.currentTarget, `<div class="pop-head">${key === 'industry' ? 'INDUSTRY' : 'COUNTRY'}</div>${values.map((value, index) => `<button type="button" class="pop-item ${addFlow[key] === value ? 'on' : ''}" role="menuitemradio" aria-checked="${addFlow[key] === value}" onclick="paiAI4UnifiedChooseCriterion('${key}',${index})">${esc(value)}<span class="rt">${addFlow[key] === value ? ic('check', 'ic xs') : ''}</span></button>`).join('')}`, 230);
  };
  window.paiAI4UnifiedChooseCriterion = (key, index) => {
    const values = key === 'industry' ? ['All industries', ...new Set(discoverCandidates().map(account => account.industry).filter(Boolean))].slice(0, 14) : ['All countries', ...new Set(discoverCandidates().map(account => account.country).filter(Boolean))].slice(0, 14);
    addFlow[key] = values[index] || values[0];
    closePop(); renderPanel();
    document.getElementById(key === 'industry' ? 'paiAI4Industry' : 'paiAI4Country')?.focus({preventScroll: true});
  };
  window.paiAI4UnifiedToggle = name => {
    const account = [...prospectCandidates(), ...discoverCandidates()].find(item => item.name === name);
    if (!account) return;
    if (paiAddAccountSelected.has(name)) paiAddAccountSelected.delete(name);
    else paiAddAccountSelected.set(name, account);
    const focusName = document.activeElement?.dataset.company;
    renderPanel();
    if (focusName) [...document.querySelectorAll('[data-company]')].find(row => row.dataset.company === focusName)?.focus({preventScroll: true});
  };
  const creditReview = paiAI4OpenCreditConfirmation;
  paiAI4OpenCreditConfirmation = function (source, message = '') {
    creditReview(source, message);
    if (source !== 'add') return;
    document.querySelector('#overlays > .modal')?.classList.add('pai-ai4-credit-aside');
    document.querySelector('.pai-ai4-credit-card')?.setAttribute('aria-label', 'Review account credits');
  };
  const creditBack = paiAI4BackFromCreditConfirmation;
  paiAI4BackFromCreditConfirmation = function () {
    if (paiAI4CreditReview?.source === 'add') paiAI4OpenAddAccount(true);
    else creditBack();
  };

  function syncCustomAccountSignal(column) {
    const philips = window.AccountIntelColumns?.rows('accounts').find(account => account.name === 'Philips');
    if (column?.module !== 'intelligence' || column.entity !== 'accounts' || !philips || !column.rowIds?.includes(philips.id)) return;
    const title = column.name.trim();
    if (!title || PAI_FINAL_SIGNALS.some(signal => signal.title === title)) return;
    PAI_FINAL_SIGNALS.unshift({title, eyebrow: 'Custom account signal', icon: 'pulse', tone: 'cyan', section: 'Status', primary: 'Research is queued.', detail: 'The new tracking question has been saved for Philips. No finding is available yet.', type: 'Custom', impact: 'Neutral', sources: 0, updated: 'Updated today'});
    PAI_SIGNAL_DETAILS[title] = {prompt: column.prompt, note: 'No evidence has been gathered yet. This prototype does not run live research.', headline: 'No result yet', findings: [], related: 'Review this signal after a research result is available.', synthesis: 'Wait for a source-backed finding before acting on this signal.', sources: [], facts: [['Status', 'Queued'], ['Account', 'Philips'], ['Confidence', 'Not assessed']]};
  }
  window.ColumnStudio?.columns.filter(column => column.module === 'intelligence' && column.mode === 'ai').forEach(syncCustomAccountSignal);
  window.paiCreateAccountSignal = trigger => {
    const row = window.AccountIntelColumns?.rows('accounts').find(account => account.name === 'Philips');
    if (!row || !window.EnrichmentStudio) return paiToast('The signal composer is unavailable for this account.');
    EnrichmentStudio.open(trigger, {module: 'intelligence', entity: 'accounts', rowIds: [row.id], onCreated: column => {
      syncCustomAccountSignal(column);
      if (PAPER_AI.open && PAPER_AI.tab === 'signals') renderPaperAIPage();
    }});
  };
  const signalsView = paperAISignals;
  paperAISignals = function (...args) {
    const root = document.createElement('div');
    root.innerHTML = signalsView(...args);
    root.querySelectorAll('button[onclick*="createSignal"]').forEach(button => button.setAttribute('onclick', 'paiCreateAccountSignal(this)'));
    return root.innerHTML;
  };

  const companyProfile = paperAICompanyProfile;
  paperAICompanyProfile = function (...args) {
    const root = document.createElement('div');
    root.innerHTML = companyProfile(...args);
    const award = [...root.querySelectorAll('.pai2-bottom-three .pai2-mini-panel')].find(panel => panel.querySelector('h3')?.textContent.trim() === 'Awards');
    if (award) {
      award.classList.add('pai-awards-recognitions');
      award.querySelector('h3').textContent = 'Awards & recognitions';
      award.querySelector('h3').insertAdjacentHTML('afterend', '<p>Historical entries in the saved company profile.</p>');
    }
    return root.innerHTML;
  };

  paperAIRelSavedViews = function (event) {
    event.stopPropagation();
    const builtin = [['all', 'All paths', 'Default'], ['Strong paths only', 'Strong paths only', ''], ['Former colleagues', 'Former colleagues', '']];
    const saved = PAPER_AI.relationshipSavedQueries.map(item => [item.id, item.label, 'Savant']);
    popover(event.currentTarget, `<div class="pai-rel-menu"><div class="pop-head">PATH VIEWS</div>${[...builtin, ...saved].map(([value, label, meta]) => `<button class="pop-item ${PAPER_AI.relationshipView === value ? 'on' : ''}" role="menuitemradio" aria-checked="${PAPER_AI.relationshipView === value}" onclick="paiExplorePathsSelect('${value}')">${ic(value === 'all' ? 'route' : value === 'Former colleagues' ? 'users' : 'star', 'ic sm')} ${esc(label)}<span class="rt">${PAPER_AI.relationshipView === value ? ic('check', 'ic xs') : esc(meta)}</span></button>`).join('')}<div class="pop-sep"></div><button class="pop-item pai-rel-create-savant" role="menuitem" onclick="paiAskSavantForPaths()">${ic('sparkle', 'ic sm')} Create path view with Savant</button></div>`, 280);
  };
  window.paiExplorePathsSelect = function (view) {
    paperAIRelSetView(view);
    requestAnimationFrame(() => document.querySelector('.pai-rel-create-path')?.focus({preventScroll: true}));
  };
  const relationship = paperAIRelationship;
  paperAIRelationship = function (...args) {
    const root = document.createElement('div');
    root.innerHTML = relationship(...args);
    const header = root.querySelector('.pai-rel-network-head');
    if (header) {
      const add = header.querySelector('button');
      if (add) add.classList.replace('primary', 'ghost');
      const create = document.createElement('button');
      create.className = 'btn primary sm pai-rel-create-path';
      create.setAttribute('aria-haspopup', 'menu');
      create.setAttribute('aria-expanded', 'false');
      create.setAttribute('onclick', 'paperAIRelSavedViews(event)');
      create.innerHTML = `${ic('route', 'ic xs')} Explore paths ${ic('chevD', 'ic xs')}`;
      header.insertBefore(create, add);
    }
    return root.innerHTML;
  };

  if (S.module === 'intelligence') {
    if (PAPER_AI.open) renderPaperAIPage();
    else renderPaperAccountIntelligence();
  }
});
