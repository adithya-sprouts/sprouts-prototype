/* Account signals: one record with overview, evidence, and lifecycle history. */
(() => {
  const previousOpen = openPaperSignalDrawer;
  const aliases = {
    'Website conversion investment': 'Website visitor engagement and conversion optimization projects',
    'Marketing tech consolidation': 'Cost reduction and operational efficiency programs impacting growth'
  };
  // Publisher destinations already used elsewhere in this prototype. These are
  // not article-level citations; internal observations remain non-clickable.
  const publisherLinks = {
    'Philips annual results and guidance': 'https://www.philips.com/a-w/about/investor.html',
    'Commercial operations job specifications': 'https://www.careers.philips.com/global/en/search-results',
    'Philips FY26 investor update': 'https://www.philips.com/a-w/about/investor.html',
    'Philips careers — Digital Experience roles': 'https://www.careers.philips.com/global/en/search-results',
    'Philips privacy and data governance notice': 'https://www.philips.com/a-w/privacy-notice',
    'Commercial systems job posts': 'https://www.careers.philips.com/global/en/search-results'
  };
  // Explicit prototype CRM associations. A sentiment alone never implies a deal.
  const opportunityLinks = {
    'Website visitor engagement and conversion optimization projects': ['GTM intelligence layer'],
    'Cost reduction and operational efficiency programs impacting growth': ['RevOps consolidation suite'],
    'Strategic vendor or technology stack changes in marketing and sales': ['GTM intelligence layer']
  };
  // Illustrative signal-led plays, following the opportunity cards demonstrated
  // in the account-intelligence meeting. These are not asserted CRM records.
  const opportunityIdeas = {
    'Funding raising': [
      ['Capital planning', 'Make the consolidation case without assuming new funding', 'The reported $181M relates to legacy venture activity, not a new Philips raise. Lead with a cost-neutral replacement plan and measurable payback.'],
      ['Budget discipline', 'Tie GTM intelligence to FY26 productivity goals', 'Philips has raised guidance while maintaining operating discipline. Frame the initiative as a way to retire overlapping tools and reduce manual work.'],
      ['Portfolio context', 'Monitor portfolio funding before expanding outreach', 'Venture-arm activity may affect portfolio companies, but it does not establish a new buying window for Philips itself. Keep this play in review.']
    ],
    'Website visitor engagement and conversion optimization projects': [
      ['Visitor intelligence', 'Identify engaged accounts across Philips digital properties', 'Three digital-experience roles mention account-level visitor understanding. A first-party identification layer could connect anonymous engagement to account outreach.'],
      ['Conversion optimization', 'Unify website-to-pipeline measurement', 'The roles span Amsterdam, Boston, and Pune. A shared conversion view could help regional teams compare high-intent journeys and prioritize follow-up.'],
      ['Compliant activation', 'Pilot privacy-aware visitor activation', 'Pricing and security content visits reinforce the hiring signal. Test a narrow, consent-aware workflow before proposing a global rollout.']
    ],
    'Cost reduction and operational efficiency programs impacting growth': [
      ['Vendor consolidation', 'Replace overlapping martech tools with one intelligence layer', 'The FY26 productivity program puts point solutions under pressure. Show which systems and manual handoffs Sprouts could replace before asking for new spend.'],
      ['Efficiency case', 'Quantify analyst hours saved in revenue operations', 'Procurement is favoring measurable adoption and lower operating overhead. Build a value case around hours saved, data quality, and conversion impact.'],
      ['Deal risk', 'Protect the RevOps evaluation from budget pressure', 'A standalone subscription is vulnerable in this climate. Reposition the evaluation as a consolidation motion with a clear payback period.']
    ],
    'Data privacy and security compliance updates': [
      ['Security readiness', 'Prepare the assurance package before solution review', 'SOC 2 Type II and healthcare-data controls are active vendor requirements. Put control evidence and subprocessor details in front of Security early.'],
      ['EU data residency', 'Validate regional data flows with the buying group', 'EU records may require regional residency. Map visitor and contact data flows by region before proposing a cross-market activation plan.'],
      ['Procurement planning', 'Treat compliance as an evaluation gate, not a buying signal', 'The policy change is material but does not itself indicate purchase intent. Use it to reduce friction in an existing evaluation.']
    ],
    'Strategic vendor or technology stack changes in marketing and sales': [
      ['GTM integration', 'Connect the Clay pilot to a governed signal layer', 'Four GTM engineers are testing bespoke enrichment workflows. Show how experimentation can feed a consistent account-signal model without adding another silo.'],
      ['Salesforce activation', 'Bring pilot outcomes into Salesforce workflows', 'The pilot sits beside Salesforce and current data providers. A lightweight integration could turn enrichment findings into prioritized account actions.'],
      ['Stack governance', 'Define the path from pilot to scalable operating model', 'Production scope and procurement status are not confirmed. Propose success criteria for signal quality, governance, and regional reuse before broader adoption.']
    ]
  };

  const el = (tag, className, html = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.innerHTML = html;
    return node;
  };
  function panel(name, children) {
    const node = el('section', `signal-v2-panel signal-v2-view-${name}`);
    node.id = `signal-v2-panel-${name}`;
    node.setAttribute('role', 'tabpanel');
    node.setAttribute('aria-labelledby', `signal-v2-tab-${name}`);
    node.hidden = name !== 'overview';
    children.forEach(child => node.append(child));
    return node;
  }
  function header(sheet, signal, detail) {
    const confidence = detail.facts.find(fact => fact[0] === 'Confidence')?.[1] || 'Qualified';
    const reviewed = signal.updated.replace(/^Updated\s+/, '');
    const display = window.SignalActions?.display?.(signal.title);
    sheet.querySelector('.pai-signal-detail-head').innerHTML = `<div class="signal-v2-topline">
      <span class="ag-colored-glyph signal-v2-glyph" data-family="ai" aria-hidden="true">${ic(signal.icon || 'pulse', 'ic sm')}</span>
      <span class="signal-v2-location"><strong>Account signal</strong><small>Philips <span aria-hidden="true">/</span> ${esc(signal.eyebrow || 'Tracked change')}</small></span>
      <span class="signal-v2-head-actions"><button type="button" class="pai-icon-btn" aria-label="Signal actions" aria-haspopup="menu" onclick="SignalDrawer.actions(event)">${ic('more', 'ic sm')}</button>${paiIconButton('x', 'Close', 'closePaperAIOverlay()')}</span>
    </div>
    <div class="signal-v2-title-line"><h2 class="pai-signal-detail-title">${esc(display?.name || signal.title)}</h2><button type="button" class="signal-v2-tracking" onclick="paiToast('Signal tracking remains active.')">${ic('check', 'ic xs')} Tracking</button></div>
    <dl class="signal-v2-summary" aria-label="Signal status">
      ${signal.eyebrow === 'Custom account signal' ? '' : `<div><dt>Sentiment</dt><dd class="signal-v2-impact ${signal.impact.toLowerCase()}">${esc(signal.impact)}</dd></div>`}
      <div><dt>Type</dt><dd>${esc(signal.type)}</dd></div>
      <div><dt>Confidence</dt><dd>${esc(confidence)}</dd></div>
      <div><dt>Reviewed</dt><dd>${esc(reviewed)}</dd></div>
    </dl>`;
  }
  function overview(signal, detail) {
    const display = window.SignalActions?.display?.(signal.title);
    return el('div', 'signal-v2-overview-stack', `<section class="signal-v2-prompt"><span class="signal-v2-prompt-label">${ic('sparkle', 'ic sm')} Signal prompt</span><p>${esc(detail.prompt)}</p></section>
      <section class="signal-v2-assessment" aria-labelledby="signalV2FindingTitle"><span class="signal-v2-section-label">Current finding</span><h3 id="signalV2FindingTitle">${esc(display?.primary || detail.headline)}</h3>${display?.detail ? `<p class="signal-v2-local-detail">${esc(display.detail)}</p>` : ''}
        <div class="signal-v2-outreach"><span class="signal-v2-record-icon">${ic('target', 'ic sm')}</span><div><h4>What this means for outreach</h4><p>${esc(detail.synthesis)}</p></div></div>
        <div class="signal-v2-context"><h4>Related context</h4><p>${esc(detail.related)}</p></div>
      </section>
      <details class="signal-v2-facts"><summary><span>${ic('sources', 'ic sm')} Review details</span><span>${detail.facts.length} fields ${ic('chevD', 'ic xs')}</span></summary><dl>${detail.facts.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></details>`);
  }
  function opportunities(signal) {
    const ideas = opportunityIdeas[signal.title] || [];
    const linked = opportunityLinks[signal.title] || [];
    const rows = PAI_CRM_STAGES.open.flatMap(stage => stage.deals.filter(deal => linked.includes(deal[0])).map(deal => ({name: deal[0], amount: deal[1], stage: stage.name})));
    const impact = signal.impact;
    const tone = impact === 'Positive' ? 'green' : impact === 'Negative' ? 'red' : '';
    const cards = ideas.map(([category, title, rationale]) => `<article class="signal-v2-opportunity-card">
      <div class="signal-v2-opportunity-meta"><span class="signal-v2-opportunity-category">${esc(category)}</span>${paiBadge(impact, tone)}</div>
      <h4>${esc(title)}</h4><p>${esc(rationale)}</p>
      <button type="button" class="signal-v2-insights-btn" onclick="SignalDrawer.select('evidence', true)">${ic('sparkle', 'ic xs')} View signal insights ${ic('arrowR', 'ic xs')}</button>
    </article>`).join('');
    const crm = rows.length ? `<section class="signal-v2-crm-links"><header><h4>Linked CRM deals</h4><span>${rows.length}</span></header><div class="signal-v2-opportunity-list">${rows.map(row => `<button type="button" class="signal-v2-opportunity-row" onclick="closePaperAIOverlay();paperAISetTab('opportunities','crm')"><span><strong>${esc(row.name)}</strong><small>${esc(row.stage)} · Existing prototype association</small></span><b>${esc(row.amount)}</b>${ic('arrowR', 'ic sm')}</button>`).join('')}</div></section>` : '';
    return el('section', 'signal-v2-opportunities', `<header><span class="signal-v2-record-icon">${ic('target', 'ic sm')}</span><div><h3>Signal-led opportunities</h3><p>${ic('sparkle', 'ic xs')} AI-assisted plays · ${esc(signal.updated)} · Illustrative, not CRM deals</p></div><span class="signal-v2-opportunity-count">${ideas.length}</span></header><div class="signal-v2-opportunity-cards">${cards}</div>${crm}`);
  }
  function historyRecords(signal, detail) {
    return paiSignalHistoryRecords(signal, detail).map((record, index) => index === 2
      ? {...record, summary: 'Tracking began for this Philips account signal.', context: 'Tracking began for this Philips account signal.'}
      : record);
  }
  function evidence(detail) {
    const findings = el('section', 'signal-v2-evidence-block', `<header><span class="signal-v2-record-icon">${ic('sources', 'ic sm')}</span><div><h3>Evidence behind the finding</h3><p>${detail.findings.length} supporting observations</p></div></header><div class="signal-v2-evidence-list">${detail.findings.map((finding, index) => `<article class="signal-v2-evidence-item"><span class="signal-v2-evidence-number">${String(index + 1).padStart(2, '0')}</span><p>${esc(finding)}</p></article>`).join('')}</div>`);
    const qualification = el('section', 'signal-v2-qualification', `<span class="signal-v2-qualification-icon">${ic('info', 'ic sm')}</span><div><h3>Evidence qualification</h3><p>${esc(detail.note)}</p></div>`);
    const sources = el('section', 'signal-v2-sources', `<header><span class="signal-v2-record-icon">${ic('link', 'ic sm')}</span><div><h3>Sources & provenance</h3></div></header><div class="signal-v2-source-list">${detail.sources.map(([name, meta]) => {
      const href = publisherLinks[name];
      const source = `<span class="pai-signal-source-logo"><img src="${paperAISignalSourceLogo(name, meta)}" alt=""></span><span class="signal-v2-source-copy"><strong>${esc(name)}</strong><small>${esc(meta)}</small></span>`;
      return href ? `<div class="signal-v2-source">${source}<a class="signal-v2-source-link" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(name)} publisher site in a new tab" title="Open publisher site">${ic('external', 'ic sm')}</a></div>` : `<div class="signal-v2-source">${source}</div>`;
    }).join('')}</div>`);
    return [findings, qualification, sources];
  }
  function history(signal, detail) {
    const records = historyRecords(signal, detail);
    const node = el('section', 'pai-panel pai-v3-timeline signal-v2-history', `<header><div><h3>Change history</h3><p>Signal milestones, newest first</p></div>${paiBadge(`${records.length} records`)}</header><div class="signal-v2-history-list">${records.map((record, index) => `<button type="button" class="pai-v3-event signal-v2-event" data-history-index="${index}" aria-label="View ${esc(record.name)} history details"><span class="pai-v3-event-date">${esc(record.time)}</span><span class="pai-v3-event-rail" aria-hidden="true"><i></i></span><span class="pai-v3-event-icon ${index === 0 ? 'web' : ''}">${ic(index === 0 ? 'refresh' : index === 1 ? 'check' : 'plus', 'ic sm')}</span><span class="pai-v3-event-copy"><span>${paiBadge(record.status, index === 0 ? 'green' : '')}</span><strong>${esc(record.name)}</strong><p>${esc(record.summary)}</p></span>${ic('chevR', 'ic sm')}</button>`).join('')}</div>`);
    node.addEventListener('click', event => {
      const row = event.target.closest('[data-history-index]');
      if (row) SignalDrawer.openHistory(Number(row.dataset.historyIndex));
    });
    return node;
  }
  function decorate(title) {
    const sheet = document.querySelector('.pai-signal-detail-sheet');
    const body = sheet?.querySelector('.pai-signal-detail-body');
    const canonical = aliases[title] || title;
    const signal = PAI_FINAL_SIGNALS.find(item => item.title === canonical);
    const detail = PAI_SIGNAL_DETAILS[canonical];
    if (!sheet || !body || !signal || !detail) return;
    sheet.classList.add('signal-v2-drawer');
    sheet.dataset.signalTitle = canonical;
    sheet.setAttribute('aria-label', `${window.SignalActions?.display?.(canonical)?.name || canonical} signal detail`);
    header(sheet, signal, detail);
    const tabbar = el('div', 'signal-v2-tabbar');
    const tabs = el('nav', 'seg signal-v2-tabs', [['overview', 'Overview'], ['opportunities', 'Opportunities'], ['evidence', 'Evidence'], ['history', 'History']].map(([name, label]) => `<button type="button" id="signal-v2-tab-${name}" role="tab" aria-controls="signal-v2-panel-${name}" aria-selected="${name === 'overview'}" tabindex="${name === 'overview' ? '0' : '-1'}" class="${name === 'overview' ? 'on' : ''}" data-signal-view="${name}">${label}</button>`).join(''));
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Signal detail sections');
    tabbar.append(tabs);
    sheet.querySelector('.pai-signal-detail-head').after(tabbar);
    tabs.addEventListener('click', event => {
      const button = event.target.closest('[data-signal-view]');
      if (button) SignalDrawer.select(button.dataset.signalView);
    });
    tabs.addEventListener('keydown', event => {
      const buttons = [...tabs.querySelectorAll('[role="tab"]')];
      const current = buttons.indexOf(document.activeElement);
      if (current < 0) return;
      const next = event.key === 'ArrowRight' ? (current + 1) % buttons.length : event.key === 'ArrowLeft' ? (current - 1 + buttons.length) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault();
      SignalDrawer.select(buttons[next].dataset.signalView, true);
    });
    const documentRoot = el('div', 'pai-signal-document');
    documentRoot.append(panel('overview', [overview(signal, detail)]), panel('opportunities', [opportunities(signal)]), panel('evidence', evidence(detail)), panel('history', [history(signal, detail)]));
    body.replaceChildren(documentRoot);
    body.scrollTop = 0;
    sheet.dataset.signalView = 'overview';
  }
  window.SignalDrawer = {
    select(view, focus = false) {
      const sheet = document.querySelector('.signal-v2-drawer');
      if (!sheet) return;
      sheet.querySelectorAll('.signal-v2-tabs [role="tab"]').forEach(button => {
        const active = button.dataset.signalView === view;
        button.classList.toggle('on', active);
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
        if (active && focus) button.focus({preventScroll: true});
      });
      sheet.querySelectorAll('.signal-v2-panel').forEach(node => { node.hidden = node.id !== `signal-v2-panel-${view}`; });
      sheet.dataset.signalView = view;
      sheet.querySelector('.pai-signal-detail-body').scrollTop = 0;
    },
    openHistory(index) {
      const sheet = document.querySelector('.signal-v2-drawer');
      const node = sheet?.querySelector('.signal-v2-history');
      const title = sheet?.dataset.signalTitle;
      const signal = PAI_FINAL_SIGNALS.find(item => item.title === title);
      const detail = PAI_SIGNAL_DETAILS[title];
      const record = signal && detail && historyRecords(signal, detail)[index];
      if (!node || !record) return;
      if (!node.dataset.listHtml) node.dataset.listHtml = node.innerHTML;
      const context = record.context;
      const sourceRows = record.sources.map(([name, meta]) => `<div><span><strong>${esc(name)}</strong><small>${esc(meta)}</small></span>${publisherLinks[name] ? `<a href="${publisherLinks[name]}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(name)} publisher site in a new tab" title="Open publisher site">${ic('external', 'ic sm')}</a>` : ''}</div>`).join('');
      node.innerHTML = `<div class="signal-v2-history-detail">
        <button type="button" class="signal-v2-history-back">${ic('arrowL', 'ic sm')} Back to change history</button>
        <header class="signal-v2-history-detail-head"><span class="pai-v3-event-icon ${index === 0 ? 'web' : ''}">${ic(index === 0 ? 'refresh' : index === 1 ? 'check' : 'plus', 'ic sm')}</span><div><span class="signal-v2-detail-eyebrow">${esc(record.status)} · ${esc(record.time)}</span><h3>${esc(record.name)}</h3><p>${esc(record.summary)}</p></div></header>
        <section class="signal-v2-history-card"><h4>${index === 0 ? 'Finding at this review' : index === 1 ? 'Evidence at this change' : 'Change'}</h4><p>${esc(context)}</p></section>
        ${record.sources.length ? `<section class="signal-v2-history-card"><h4>Sources in the current review</h4><div class="signal-v2-history-sources">${sourceRows}</div></section>` : ''}
        <p class="signal-v2-history-caveat">Source and confidence details reflect the current signal, not a saved historical snapshot.</p>
      </div>`;
      sheet.querySelector('.pai-signal-detail-body').scrollTop = 0;
      node.querySelector('.signal-v2-history-back').focus({preventScroll: true});
      node.querySelector('.signal-v2-history-back').addEventListener('click', () => {
        node.innerHTML = node.dataset.listHtml;
        delete node.dataset.listHtml;
        node.querySelector(`[data-history-index="${index}"]`)?.focus({preventScroll: true});
      });
    },
    actions(event) {
      const sheet = event.currentTarget.closest('.signal-v2-drawer');
      const encoded = encodeURIComponent(sheet?.dataset.signalTitle || '').replace(/'/g, '%27');
      popover(event.currentTarget, `<div class="pop-head">Signal actions</div><button class="pop-item" onclick="closePop();SignalActions.edit(decodeURIComponent('${encoded}'))">${ic('edit', 'ic sm')} Edit signal</button><button class="pop-item signal-v2-delete" onclick="closePop();SignalActions.remove(decodeURIComponent('${encoded}'))">${ic('trash', 'ic sm')} Delete signal</button>`, 200);
    }
  };
  openPaperSignalDrawer = function(title) {
    previousOpen(title);
    decorate(title);
  };
})();
