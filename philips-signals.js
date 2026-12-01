/* Signals review embedded in the existing Philips Account Intelligence route. */
(() => {
  const originalSignals = paperAISignals;
  const originalClose = closePaperAIOverlay;
  const categoryIcons = {
    'Product Launch': 'rocket',
    'Operations & Efficiency': 'gauge',
    'Technology Change': 'cpu',
    'Delivery & Timing': 'truck',
    'Business Growth': 'trend'
  };
  const categories = [...new Set(PHILIPS_SIGNALS.map(record => record.category))];
  const filters = {
    category: { label: 'Category', items: [['All categories', 'tag'], ...categories.map(category => [category, categoryIcon(category)])] },
    evidence: { label: 'Evidence', items: [['All evidence', 'files'], ['Evidence found', 'file-check'], ['No evidence', 'file-x']] },
    sort: { label: 'Sort', items: [['Most relevant', 'target'], ['Latest dated', 'cal']] }
  };
  const selected = Object.fromEntries(Object.entries(filters).map(([key, filter]) => [key, filter.items[0][0]]));
  const storageKey = 'sprouts.philips.signals-tracking.v1';
  let savedTracking = {};
  try { savedTracking = JSON.parse(sessionStorage.getItem(storageKey) || '{}') || {}; }
  catch { /* Storage is optional for an isolated review. */ }
  const inactive = new Set(Array.isArray(savedTracking.inactive) ? savedTracking.inactive : []);
  const trackingEvents = Array.isArray(savedTracking.events) ? savedTracking.events : [];
  const philipsSourceMark = 'assets/source-logos/philips.png';
  const sourceFavicons = new Map([
    ['philips.com', philipsSourceMark],
    ['careers.philips.com', philipsSourceMark],
    ['usa.philips.com', philipsSourceMark],
    ['results.philips.com', philipsSourceMark],
    ['accessdata.fda.gov', 'assets/signal-sources/fda.png'],
    ['stripe.com', 'assets/company-logos/06-stripe.png']
  ]);
  // Local Lucide geometry for Signals icons absent from the shared renderer.
  const fileOutline = '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>';
  const signalIcons = {
    rocket: '<path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" /><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09" /><path d="M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z" /><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05" />',
    gauge: '<path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" />',
    cpu: '<path d="M12 20v2" /><path d="M12 2v2" /><path d="M17 20v2" /><path d="M17 2v2" /><path d="M2 12h2" /><path d="M2 17h2" /><path d="M2 7h2" /><path d="M20 12h2" /><path d="M20 17h2" /><path d="M20 7h2" /><path d="M7 20v2" /><path d="M7 2v2" /><rect x="4" y="4" width="16" height="16" rx="2" /><rect x="8" y="8" width="8" height="8" rx="1" />',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" /><path d="M15 18H9" /><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" />',
    'panel-top': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/>',
    pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
    play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    files: '<path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/><path d="M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z"/><path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1"/>',
    'file-check': fileOutline + '<path d="m9 15 2 2 4-4"/>',
    'file-x': fileOutline + '<path d="m14.5 12.5-5 5"/><path d="m9.5 12.5 5 5"/>',
    'file-text': fileOutline + '<path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    'chart-no-axes-combined': '<path d="M12 16v5"/><path d="M16 14v7"/><path d="M20 10v11"/><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.708 0L2 15"/><path d="M4 18v3"/><path d="M8 14v7"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    'arrow-up-right': '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'loader-circle': '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    'trending-up': '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    'trending-down': '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    minus: '<path d="M5 12h14"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'
  };
  function glyph(name) {
    if (!Object.hasOwn(signalIcons, name)) return paiContactLucide(name);
    return `<svg class="ic sm lucide-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-icon-library="lucide">${signalIcons[name]}</svg>`;
  }
  const badge = (label, tone = '', treatment = 'pai-badge') => `<span class="${treatment} philips-signal-badge ${tone}"><i aria-hidden="true"></i>${esc(label)}</span>`;
  const directions = { positive: ['Positive', 'trending-up'], negative: ['Negative', 'trending-down'], neutral: ['Neutral', 'minus'] };
  function directionBadge(direction) {
    if (!direction) return '';
    const [label, icon] = directions[direction];
    return `<span class="philips-direction" data-direction="${direction}">${glyph(icon)}${label}</span>`;
  }
  const activeView = () => PAPER_AI.selectedCompany === 'Philips' && PAPER_AI.tab === 'signals';
  const hasEvidence = record => record.sources.length > 0;
  const sourceCount = record => record.sources.filter(source => source[4] !== false).length;
  const shortDate = (date, options) => new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
  const reviewed = record => record.updated ? `Reviewed ${shortDate(record.updated, {month: 'short', day: 'numeric', year: 'numeric'})}` : record.recent;
  let openedBy;
  let currentSignal;
  let sourcePreview;
  let sourcePreviewTimer;

  function finding(record) {
    const [prefix, highlight, suffix] = record.finding;
    return highlight ? `${esc(prefix)}<mark>${esc(highlight)}</mark>${esc(suffix)}` : esc(prefix);
  }

  function categoryIcon(category) {
    return categoryIcons[category] || 'pulse';
  }

  function sourceFavicon(url) {
    let favicon;
    try { favicon = sourceFavicons.get(new URL(url).hostname.replace(/^www\./, '')); }
    catch { /* A source without a usable site keeps the generic publisher mark. */ }
    const img = favicon ? `<img src="${esc(new URL(favicon, document.baseURI).href)}" alt="" width="16" height="16" loading="lazy" onerror="this.hidden=true">` : '';
    return `<span class="philips-site-mark" aria-hidden="true">${glyph('globe')}${img}</span>`;
  }

  function sourceRows(sources, compact = false) {
    return sources.map(([name, meta, contribution, url, , summary = contribution]) => {
      const [type, date = ''] = meta.split(' · ');
      const rowClass = compact ? 'pop-item philips-source-preview-row' : 'signal-v2-source philips-source-row';
      const copy = compact
        ? `<span class="philips-source-preview-copy">
            <span class="philips-source-preview-publisher">
              <span class="philips-source-preview-name">${esc(name)}</span>
              ${date ? `<span class="philips-source-preview-date">${esc(date)}</span>` : ''}
            </span>
            <span class="philips-source-preview-summary">${esc(summary)}</span>
          </span>`
        : `<span class="signal-v2-source-copy">
            <span class="philips-source-heading">
              <span class="philips-source-identity"><strong>${esc(name)}</strong><small class="philips-source-type">${esc(type)}</small></span>
              ${date ? `<small class="philips-source-date">${esc(date)}</small>` : ''}
            </span>
            <small class="philips-source-verdict">${esc(contribution)}</small>
          </span>`;
      return `<a href="${esc(url)}" class="${rowClass}" target="_blank" rel="noopener noreferrer">
        ${sourceFavicon(url)}
        ${copy}
        <span class="philips-source-outbound" aria-hidden="true">${glyph('arrow-up-right')}</span>
      </a>`;
    }).join('');
  }

  function sourceTrigger(record, count, variant = 'signal') {
    const id = `philips-sources-${record.id}`;
    const priority = variant === 'priority';
    const label = `${count} ${variant === 'prospect' ? 'verified ' : ''}${count === 1 ? 'source' : 'sources'}`;
    return `<div class="philips-source-anchor">
      <button class="philips-evidence-link${priority ? ' priority-source-control' : ''}" data-philips-evidence="${record.id}" aria-label="${label} for ${esc(record.headline)}" aria-expanded="false" aria-controls="${id}" type="button">${priority ? `${glyph('link')}<span>Sources (${count})</span>` : label}</button>
      <section id="${id}" class="pop philips-source-preview" aria-label="${label} for ${esc(record.headline)}" hidden>
        <div class="philips-source-preview-items">${sourceRows(record.sources.filter(source => source[4] !== false), true)}</div>
        ${variant === 'signal' ? `<div class="philips-source-preview-foot"><button class="pop-item" type="button" data-philips-full-evidence="${record.id}">${glyph('file-check')} View full evidence</button></div>` : ''}
      </section>
    </div>`;
  }
  window.PhilipsSourcePreview = {
    priority(record) { return record.sources.length ? sourceTrigger(record, record.sources.length, 'priority') : ''; }
  };

  // The account shell scrolls around a content-height iframe. Place the
  // preview in the portion of the frame that is actually on screen.
  function sourceViewport(win) {
    const view = {left: 0, top: 0, right: win.innerWidth, bottom: win.innerHeight, windows: [win]};
    let context = win;
    let x = 0, y = 0;
    while (context.frameElement) {
      const frame = context.frameElement;
      const rect = frame.getBoundingClientRect();
      x += rect.left + frame.clientLeft;
      y += rect.top + frame.clientTop;
      context = frame.ownerDocument.defaultView;
      view.windows.push(context);
      view.left = Math.max(view.left, -x);
      view.top = Math.max(view.top, -y);
      view.right = Math.min(view.right, context.innerWidth - x);
      view.bottom = Math.min(view.bottom, context.innerHeight - y);
    }
    return view;
  }

  function closeSourcePreview(restoreFocus = false) {
    clearTimeout(sourcePreviewTimer);
    if (!sourcePreview) return;
    const { trigger, panel, listeners } = sourcePreview;
    sourcePreview = null;
    listeners.abort();
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function openSourcePreview(trigger, pinned = false, keyboard = false) {
    clearTimeout(sourcePreviewTimer);
    const doc = trigger.ownerDocument;
    if (sourcePreview && !sourcePreview.trigger.isConnected) closeSourcePreview();
    if (!trigger.isConnected || !doc.defaultView || (!pinned && (sourcePreview?.pinned || doc.querySelector('#popRoot .pop')))) return;
    if (sourcePreview?.trigger === trigger) {
      if (pinned && sourcePreview.pinned) return closeSourcePreview(keyboard);
      sourcePreview.pinned ||= pinned;
      if (keyboard) sourcePreview.panel.querySelector('a')?.focus({ preventScroll: true });
      return;
    }
    closeSourcePreview();
    const owner = trigger.closest('.philips-source-anchor');
    const panel = owner.querySelector('.philips-source-preview');
    const viewport = sourceViewport(doc.defaultView);
    const anchor = trigger.getBoundingClientRect();
    const edge = 8, gap = 6;
    panel.style.width = `${Math.min(368, viewport.right - viewport.left - 2 * edge)}px`;
    panel.style.maxHeight = '';
    panel.hidden = false;
    const height = panel.offsetHeight;
    const above = anchor.top - viewport.top - edge - gap;
    const below = viewport.bottom - anchor.bottom - edge - gap;
    const putAbove = height > below && above > below;
    const space = putAbove ? above : below;
    const available = space >= 140 ? space : viewport.bottom - viewport.top - 2 * edge;
    panel.style.maxHeight = `${available}px`;
    const top = putAbove ? anchor.top - gap - panel.offsetHeight : anchor.bottom + gap;
    panel.style.top = `${Math.max(viewport.top + edge, Math.min(top, viewport.bottom - edge - panel.offsetHeight))}px`;
    panel.style.left = `${Math.max(viewport.left + edge, Math.min(anchor.right - panel.offsetWidth, viewport.right - edge - panel.offsetWidth))}px`;
    trigger.setAttribute('aria-expanded', 'true');
    const listeners = new AbortController();
    sourcePreview = { owner, trigger, panel, pinned, listeners };
    const options = { capture: true, signal: listeners.signal };
    for (const context of viewport.windows) {
      context.addEventListener('pointerdown', event => {
        if (!owner.contains(event.target)) closeSourcePreview();
      }, options);
      context.addEventListener('scroll', event => {
        if (!event.target?.nodeType || !panel.contains(event.target)) closeSourcePreview();
      }, options);
      context.addEventListener('resize', () => closeSourcePreview(), options);
    }
    if (keyboard) panel.querySelector('a')?.focus({ preventScroll: true });
  }

  function cardBody(record, { menu = '', nextStep = '' } = {}) {
    const metadata = record.company || record.category ? `<div class="philips-card-meta">
      ${record.company ? `<span class="philips-account-name">${esc(record.company)}</span>` : ''}
      ${record.category ? `<span class="philips-card-category" data-category="${esc(record.category)}">${glyph(categoryIcon(record.category))}${esc(record.category)}</span>` : ''}
    </div>` : '';
    return `<div class="philips-card-main">
      <div class="philips-card-heading"><h3>${esc(record.headline)}</h3>${menu}</div>
      ${metadata}
      <p>${finding(record)}</p>
      ${nextStep ? `<p class="philips-card-next"><strong>Next step</strong> ${esc(nextStep)}</p>` : ''}
    </div>`;
  }

  function reviewTime(record) {
    const review = reviewed(record);
    return review ? `<time ${record.updated ? `datetime="${record.updated}"` : ''}>${esc(review)}</time>` : '';
  }

  function card(record) {
    const count = sourceCount(record);
    const label = inactive.has(record.id) ? 'Deactivated' : record.relevance || 'No evidence';
    const tone = label === 'Direct' ? 'relevant' : label === 'Related' ? 'related' : '';
    const menu = `<button type="button" class="pai-icon-btn philips-card-menu" data-philips-menu="${record.id}" aria-label="Actions for ${esc(record.headline)}" aria-haspopup="menu" aria-expanded="false">${glyph('more')}</button>`;
    return `<article class="philips-signal-card">
      ${cardBody(record, { menu, nextStep: record.nextStep })}
      <footer>
        <div class="philips-evidence-line">
          ${badge(label, tone, 'philips-card-status')}
          ${reviewTime(record)}
        </div>
        <div class="philips-card-actions">
          ${count ? sourceTrigger(record, count) : ''}
          <button type="button" class="btn ghost sm philips-view-details" data-philips-open="${record.id}" aria-label="View details for ${esc(record.headline)}">View details ${glyph('chevR')}</button>
        </div>
      </footer>
    </article>`;
  }

  function view() {
    closeSourcePreview();
    const visible = PHILIPS_SIGNALS.filter(record =>
      (selected.category === 'All categories' || record.category === selected.category) &&
      (selected.evidence === 'All evidence' || hasEvidence(record) === (selected.evidence === 'Evidence found')));
    if (selected.sort === 'Latest dated') {
      const date = record => record.updated || record.sourceDate || '';
      visible.sort((a, b) => date(b).localeCompare(date(a)));
    }
    const active = visible.filter(record => !inactive.has(record.id));
    const deactivated = visible.filter(record => inactive.has(record.id));
    const custom = PAI_FINAL_SIGNALS.filter(signal => signal.eyebrow === 'Custom account signal');
    const keptCustom = custom.filter(signal => !SignalActions.isDeleted(signal.title));
    const customUndo = SignalActions.undoMarkup(custom.map(signal => signal.title));
    return `<section class="philips-signals" aria-label="Signals">
      <header class="philips-signals-heading">
        <h1>Signals</h1>
        <button type="button" class="btn primary sm philips-heading-actions" onclick="paiCreateAccountSignal(this)">${glyph('sparkle')} Create signal</button>
      </header>
      <div class="philips-signals-toolbar">
        <div class="philips-filters">${Object.entries(filters).map(([key, filter]) =>
          `<button class="btn ghost sm" type="button" data-philips-filter="${key}" aria-label="${filter.label} filter: ${esc(selected[key])}" aria-haspopup="menu" aria-expanded="false"><span class="philips-filter-label">${filter.label}</span><strong>${esc(selected[key])}</strong>${glyph('chevD')}</button>`).join('')}</div>
        <span class="philips-result-count" role="status">${visible.length} of ${PHILIPS_SIGNALS.length} signals</span>
      </div>
      ${active.length ? `<div class="philips-signal-grid">${active.map(card).join('')}</div>` : ''}
      ${!visible.length ? `<div class="philips-empty"><h3>No signals match these filters</h3><button class="btn ghost sm" type="button" data-philips-clear>Clear filters</button></div>` : ''}
      ${deactivated.length ? `<section class="philips-inactive"><h2>Deactivated <span>${deactivated.length}</span></h2><div class="philips-signal-grid">${deactivated.map(card).join('')}</div></section>` : ''}
      ${keptCustom.length || customUndo ? `<section class="philips-inactive"><h2>Custom signals</h2>${customUndo}<div class="pai-signals-unified"><div class="philips-signal-grid">${keptCustom.map(signal => paperAIFinalSignalCard(signal, { showImpact: false })).join('')}</div></div></section>` : ''}
    </section>`;
  }

  function filterMenu(button) {
    const key = button.dataset.philipsFilter;
    const filter = filters[key];
    popover(button, `<div role="menu" aria-label="${filter.label}">${filter.items.map(([item, icon], index) =>
      `<button type="button" role="menuitemradio" aria-checked="${selected[key] === item}" class="pop-item ${selected[key] === item ? 'on' : ''}" data-philips-option="${key}" data-index="${index}">${glyph(icon)}<span>${esc(item)}</span>${selected[key] === item ? `<span class="rt">${glyph('check')}</span>` : ''}</button>`).join('')}</div>`, 212);
  }

  function trackingLabel(id) {
    return inactive.has(id) ? 'Reactivate tracking' : 'Deactivate tracking';
  }

  function trackingAction(id) {
    return `${glyph(inactive.has(id) ? 'play' : 'pause')}${trackingLabel(id)}`;
  }

  function trackingMenu(button) {
    const drawer = button.hasAttribute('data-philips-drawer-menu');
    const id = drawer ? currentSignal.id : button.dataset.philipsMenu;
    const action = drawer ? 'data-philips-track' : `data-philips-toggle="${id}"`;
    popover(button, `<div ${drawer ? 'id="philipsDrawerActionsMenu"' : ''} role="menu" aria-label="Signal actions"><button type="button" role="menuitem" class="pop-item" ${action}>${trackingAction(id)}</button></div>`, 192);
  }

  function toggleTracking(id) {
    const deactivated = !inactive.has(id);
    if (deactivated) inactive.add(id);
    else inactive.delete(id);
    trackingEvents.unshift({ id, deactivated, time: new Date().toISOString() });
    try { sessionStorage.setItem(storageKey, JSON.stringify({ inactive: [...inactive], events: trackingEvents })); }
    catch { /* Keep the current view usable. */ }
  }

  function evidence(record) {
    if (!hasEvidence(record)) return `<div class="philips-empty philips-empty-panel"><h3>No evidence found</h3><p>${finding(record)}</p></div>`;
    const included = record.sources.filter(source => source[4] !== false);
    const excluded = record.sources.filter(source => source[4] === false);
    return `<section class="philips-evidence-group">
      <header class="philips-confidence">
        <div><h3>${esc(record.confidenceScope || 'Evidence assessment')}</h3>${badge(record.confidence + ' confidence', record.confidence.toLowerCase())}</div>
        <p>${esc(record.assessment)}</p>
      </header>
      <div class="philips-sources">
        <h4>${included.length} cited ${included.length === 1 ? 'source' : 'sources'}</h4>
        <div class="signal-v2-source-list">${sourceRows(included)}</div>
      </div>
      ${excluded.length ? `<div class="philips-retrieved">
        <button type="button" class="philips-reviewed-toggle" data-philips-reviewed-toggle aria-expanded="false" aria-controls="philips-reviewed-sources">
          Other sources reviewed (${excluded.length}) ${glyph('chevD')}
        </button>
        <div id="philips-reviewed-sources" class="philips-reviewed-content">
          <p>These sources provide related context. Confidence is based on the cited sources above.</p>
          <div class="signal-v2-source-list">${sourceRows(excluded)}</div>
        </div>
      </div>` : ''}
    </section>`;
  }

  function opportunityPanel(record) {
    return `<section class="philips-opportunities">
      <header><h3>No linked opportunities</h3><p>Impact is assessed for each linked deal.</p></header>
      ${record.dealConsiderations?.length ? `<section class="philips-deal-considerations"><h3>What to check in a deal</h3>
        <div class="philips-opportunity-list">${record.dealConsiderations.map(([name, reason, icon, direction, check]) =>
          `<article><span class="philips-icon-tile" aria-hidden="true">${glyph(icon)}</span><div><div class="philips-opportunity-heading"><h4>${esc(name)}</h4>${directionBadge(direction)}</div><p>${esc(reason)}${check ? ` <strong>${esc(check)}</strong>` : ''}</p></div></article>`).join('')}</div>
      </section>` : ''}
    </section>`;
  }

  function overview(record) {
    const [context, detail, continuation] = record.overviewContext || [];
    return `<section class="philips-overview">
      <div class="philips-overview-lead">
        <h3>${hasEvidence(record) ? 'What changed' : 'No evidence found'}</h3>
        <p class="philips-drawer-finding">${finding(record)}</p>
        ${context ? `<p class="philips-overview-context">${esc(context)}<strong>${esc(detail)}</strong>${esc(continuation)}</p>` : ''}
      </div>
      <div class="philips-overview-detail">
        ${record.timeline?.length ? `<dl class="philips-fact-list">${record.timeline.map(([date, fact]) => `<div><dt>${esc(date)}</dt><dd>${esc(fact)}</dd></div>`).join('')}</dl>` : ''}
        ${hasEvidence(record) ? `<button class="btn ghost sm" type="button" data-philips-section-jump="evidence">${glyph('link')} View evidence ${glyph('chevR')}</button>` : ''}
        <details class="philips-research-details">
          <summary>Research details ${glyph('chevD')}</summary>
          <dl class="philips-fact-list">
            <div><dt>Signal name</dt><dd>${esc(record.title)}</dd></div>
            <div><dt>Research scope</dt><dd>${esc(record.scope)}</dd></div>
          </dl>
        </details>
      </div>
    </section>`;
  }

  function history(record) {
    const entries = trackingEvents.filter(event => event.id === record.id).map(event => event.deactivated
      ? [event.time, 'pause', 'Tracking deactivated', 'New findings will no longer be tracked for this signal.']
      : [event.time, 'play', 'Tracking reactivated', 'Tracking resumed for new findings.']);
    if (!entries.length && inactive.has(record.id)) entries.push(['', 'pause', 'Tracking deactivated', 'New findings will no longer be tracked for this signal.']);
    entries.push(...record.history);
    const dateOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    return `<section class="philips-history"><h3>Signal history</h3><ol role="list">${entries.map(([time, icon, title, detail]) => {
      const date = time.length > 10
        ? new Date(time).toLocaleString('en-US', { ...dateOptions, hour: 'numeric', minute: '2-digit' })
        : time ? shortDate(time, dateOptions) : '';
      return `<li>
        <span class="philips-icon-tile" aria-hidden="true">${glyph(icon)}</span>
        <div class="philips-history-copy">
          <div class="philips-history-event"><h4>${esc(title)}</h4>${date ? `<time datetime="${esc(time)}">${esc(date)}</time>` : ''}</div>
          <p>${esc(detail)}</p>
        </div>
      </li>`;
    }).join('')}</ol></section>`;
  }

  const sections = [
    ['overview', 'Overview', overview, 'file-text'],
    ['opportunities', 'Opportunities', opportunityPanel, 'chart-no-axes-combined'],
    ['evidence', 'Evidence', evidence, 'file-check'],
    ['history', 'History', history, 'clock']
  ];
  const layouts = {
    scroll: { label: 'Single scroll', icon: 'file-text' },
    tabs: { label: 'Tabs', icon: 'panel-top' }
  };

  function drawerLayoutMenu(button) {
    const selected = button.closest('.philips-signal-drawer').dataset.layout;
    popover(button, `<div id="philipsDrawerLayoutMenu" role="menu" aria-label="Signal layout">${Object.entries(layouts).map(([key, option]) =>
      `<button type="button" role="menuitemradio" aria-checked="${selected === key}" class="pop-item ${selected === key ? 'on' : ''}" data-philips-layout="${key}">${glyph(option.icon)}<span>${option.label}</span>${selected === key ? `<span class="rt">${glyph('check')}</span>` : ''}</button>`).join('')}</div>`, 168);
  }

  function scrollToSection(drawer, name, focus = true) {
    const body = drawer.querySelector('.pai-signal-detail-body');
    const target = drawer.querySelector(`#philips-panel-${name}`);
    const inset = parseFloat(getComputedStyle(body).paddingTop);
    const top = body.scrollTop + target.getBoundingClientRect().top - body.getBoundingClientRect().top - inset;
    const smooth = focus && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    body.scrollTo({ top, behavior: smooth ? 'smooth' : 'instant' });
    if (focus) target.focus({ preventScroll: true });
  }

  function selectDrawerSection(drawer, name, focus = false) {
    drawer.dataset.section = name;
    if (drawer.dataset.layout === 'scroll') {
      scrollToSection(drawer, name, focus);
      return;
    }
    for (const tab of drawer.querySelectorAll('[data-philips-tab]')) {
      const active = tab.dataset.philipsTab === name;
      tab.classList.toggle('on', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    const target = drawer.querySelector(`#philips-panel-${name}`);
    for (const panel of drawer.querySelectorAll('.signal-v2-panel')) panel.hidden = panel !== target;
    drawer.querySelector('.pai-signal-detail-body').scrollTop = 0;
    if (focus) target.focus({ preventScroll: true });
  }

  function applyDrawerLayout(drawer, layout, section) {
    const scrolling = layout === 'scroll';
    drawer.dataset.layout = layout;
    const button = drawer.querySelector('[data-philips-layout-menu]');
    button.querySelector('span').textContent = layouts[layout].label;
    button.setAttribute('aria-label', `Signal layout: ${layouts[layout].label}`);
    drawer.querySelector('.signal-v2-tabbar').hidden = scrolling;
    for (const panel of drawer.querySelectorAll('.signal-v2-panel')) {
      const name = panel.dataset.philipsPanel;
      panel.hidden = false;
      panel.querySelector('.philips-section-header').hidden = !scrolling;
      panel.setAttribute('role', scrolling ? 'region' : 'tabpanel');
      panel.setAttribute('aria-labelledby', scrolling ? `philips-section-${name}` : `philips-tab-${name}`);
      panel.tabIndex = scrolling ? -1 : 0;
    }
    selectDrawerSection(drawer, section);
  }

  function visibleDrawerSection(drawer) {
    if (drawer.dataset.layout === 'tabs') return drawer.dataset.section;
    const body = drawer.querySelector('.pai-signal-detail-body');
    const top = body.getBoundingClientRect().top;
    if (body.scrollTop > 0 && body.scrollHeight - body.clientHeight - body.scrollTop <= 2) return 'history';
    return [...sections].reverse().find(([name]) =>
      drawer.querySelector(`#philips-panel-${name}`).getBoundingClientRect().top <= top + 24)?.[0] || 'overview';
  }

  function refreshFooter(record) {
    const signal = { title: record.headline };
    const days = paiSignalRefreshDays(signal);
    const label = paiSignalRefreshLabel(days);
    return `<div class="pai-signal-refresh-meta">
      <span class="pai-signal-refresh-icon" aria-hidden="true">${glyph('refresh-cw')}</span>
      <div class="pai-signal-refresh-copy"><strong>Refresh schedule</strong><span>${record.updated ? esc(reviewed(record)) : 'No refresh recorded'}</span></div>
    </div>
    <div class="pai-signal-detail-foot-actions pai-signal-refresh-control">
      <button type="button" class="pai-control" aria-label="Refresh frequency: ${esc(label)}" aria-haspopup="menu" aria-expanded="false" data-signal-refresh-key="${esc(paiSignalRefreshKey(signal))}" data-refresh-days="${days}" data-philips-refresh-menu><span data-refresh-label>${esc(label)}</span>${glyph('chevD')}</button>
      <button type="button" class="btn ghost sm philips-refresh-now" data-philips-refresh-now>
        <span class="philips-refresh-idle">Refresh now</span>
        <span class="philips-refresh-pending">${glyph('loader-circle')} Refreshing…</span>
      </button>
      <span class="philips-refresh-announcement" role="status"></span>
    </div>`;
  }

  function openRefreshSchedule(control) {
    paiSignalRefreshMenu(control, (days, saved) => {
      paiToast(saved ? 'Refresh preference saved in this browser.' : 'Refresh preference saved for this session.');
    });
  }

  function refreshNow(button) {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const announcement = button.nextElementSibling;
    button.setAttribute('aria-disabled', 'true');
    announcement.textContent = 'Refreshing signal.';
    // The local preview has no live refresh service.
    setTimeout(() => {
      if (!button.isConnected) return;
      button.removeAttribute('aria-disabled');
      announcement.textContent = '';
      if (activeView() && !window.frameElement?.closest('[hidden]')) paiToast('Signal refresh is unavailable right now.');
    }, 2500);
  }

  function openDrawer(record, trigger, initial = 'overview', focusActions = false, layout = 'scroll') {
    closeSourcePreview();
    if (trigger) openedBy = trigger;
    currentSignal = record;
    const body = sections.map(([name, label, render, icon]) =>
      `<section class="signal-v2-panel" id="philips-panel-${name}" data-philips-panel="${name}">
        <header class="philips-section-header">
          <span class="philips-icon-tile" aria-hidden="true">${glyph(icon)}</span>
          <h3 class="philips-section-heading" id="philips-section-${name}">${label}</h3>
          ${name === 'opportunities' ? '<span class="philips-opportunity-status">No linked opportunities</span>' : ''}
        </header>
        <div class="philips-section-content">${render(record)}</div>
      </section>`).join('');
    const isInactive = inactive.has(record.id);
    const review = reviewed(record);
    const relevanceTone = record.relevance === 'Direct' ? 'relevant' : record.relevance === 'Related' ? 'related' : '';
    paiOpenDrawer({title: record.headline, body, footer: refreshFooter(record)});
    const drawer = document.querySelector('#overlays .pai-drawer');
    drawer.classList.add('signal-v2-drawer', 'philips-signal-drawer');
    const head = drawer.querySelector('.pai-drawer-head');
    head.className = 'pai-signal-detail-head';
    head.innerHTML = `<div class="philips-drawer-heading" data-category="${esc(record.category)}">
      <span class="philips-icon-tile" aria-hidden="true">${glyph(categoryIcon(record.category))}</span>
      <div class="philips-drawer-identity">
        <h2 class="pai-signal-detail-title" id="paiDrawerTitle">${esc(record.headline)}</h2>
        <div class="philips-drawer-context"><span>${esc(record.company)}</span><span>${esc(record.category)}</span></div>
      </div>
      <div class="signal-v2-head-actions philips-drawer-head-actions">
        <button class="btn ghost sm philips-drawer-layout-toggle" type="button" data-philips-layout-menu aria-haspopup="menu" aria-expanded="false"><span></span>${glyph('chevD')}</button>
        <button class="pai-icon-btn philips-drawer-menu" type="button" data-philips-drawer-menu ${focusActions ? 'data-drawer-initial-focus' : ''} aria-label="Signal actions" aria-haspopup="menu" aria-expanded="false">${glyph('more')}</button>
        <button class="pai-icon-btn" type="button" data-philips-close aria-label="Close signal details">${glyph('x')}</button>
      </div>
      <div class="philips-drawer-meta">
        ${badge(isInactive ? 'Deactivated' : 'Tracking', isInactive ? '' : 'tracking')}
        ${badge(record.relevance || 'No evidence', relevanceTone, 'philips-card-status')}
        ${review ? `<span class="philips-drawer-reviewed">${esc(review)}</span>` : ''}
      </div>
    </div>`;
    head.insertAdjacentHTML('afterend', `<div class="signal-v2-tabbar" hidden>
      <div class="seg signal-v2-tabs" role="tablist" aria-label="Signal detail sections">${sections.map(([name,label]) =>
        `<button type="button" role="tab" id="philips-tab-${name}" data-philips-tab="${name}" aria-controls="philips-panel-${name}">${label}</button>`).join('')}</div>
    </div>`);
    drawer.querySelector('.pai-drawer-body').classList.add('pai-signal-detail-body');
    drawer.querySelector('.pai-drawer-foot').classList.add('pai-signal-detail-foot');
    applyDrawerLayout(drawer, layout, initial);
    if (layout === 'scroll' && initial !== 'overview') {
      requestAnimationFrame(() => {
        if (drawer.isConnected && drawer.dataset.layout === 'scroll') scrollToSection(drawer, initial, false);
      });
    }
    head.querySelector(focusActions ? '[data-philips-drawer-menu]' : '[data-philips-close]').focus({preventScroll: true});
  }

  closePaperAIOverlay = function(event) {
    if (!currentSignal || !document.querySelector('.philips-signal-drawer')) return originalClose(event);
    const id = currentSignal.id;
    const trigger = openedBy;
    const frame = window.frameElement;
    if (document.querySelector('#philipsDrawerActionsMenu, #philipsDrawerLayoutMenu')) closePop(true);
    const restore = () => {
      if (trigger?.isConnected) return trigger.focus({ preventScroll: true });
      const replacement = document.querySelector(`[data-philips-open="${id}"].philips-view-details`);
      replacement?.focus({ preventScroll: true });
      replacement?.closest('.philips-signal-card')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    };
    originalClose(event);
    if (frame?.classList.contains('viewport-overlay')) {
      const observer = new MutationObserver(() => {
        if (frame.classList.contains('viewport-overlay')) return;
        observer.disconnect();
        restore();
      });
      observer.observe(frame, { attributes: true, attributeFilter: ['class'] });
    } else requestAnimationFrame(restore);
    openedBy = null;
    currentSignal = null;
  };

  paperAISignals = function(...args) {
    return activeView() ? view() : originalSignals.apply(this, args);
  };

  const sourceDocuments = new WeakSet();
  function bindSourcePreviews(doc) {
    if (sourceDocuments.has(doc)) return;
    sourceDocuments.add(doc);
    doc.addEventListener('pointerover', event => {
      if (event.pointerType !== 'mouse') return;
      const owner = event.target.closest('.philips-source-anchor');
      if (!owner || owner.contains(event.relatedTarget)) return;
      clearTimeout(sourcePreviewTimer);
      if (sourcePreview?.owner !== owner) {
        sourcePreviewTimer = setTimeout(() => openSourcePreview(owner.querySelector('[data-philips-evidence]')), 140);
      }
    });
    doc.addEventListener('pointerout', event => {
      if (event.pointerType !== 'mouse') return;
      const owner = event.target.closest('.philips-source-anchor');
      if (!owner || owner.contains(event.relatedTarget)) return;
      clearTimeout(sourcePreviewTimer);
      if (sourcePreview?.owner === owner && !sourcePreview.pinned && !sourcePreview.panel.contains(doc.activeElement)) {
        sourcePreviewTimer = setTimeout(closeSourcePreview, 200);
      }
    });
    doc.addEventListener('focusout', event => {
      if (sourcePreview?.owner.contains(event.target) && !sourcePreview.owner.contains(event.relatedTarget)) closeSourcePreview();
    });
    doc.defaultView?.addEventListener('pagehide', () => {
      if (sourcePreview?.owner.ownerDocument === doc) closeSourcePreview();
    });
    if (doc !== document) {
      doc.addEventListener('click', event => {
        const trigger = event.target.closest('[data-philips-evidence]');
        if (trigger) openSourcePreview(trigger, true, event.detail === 0);
      });
      doc.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || sourcePreview?.owner.ownerDocument !== doc) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        closeSourcePreview(sourcePreview.owner.contains(doc.activeElement));
      }, true);
    }
  }
  bindSourcePreviews(document);
  window.PhilipsSignalPresentation = {
    cardBody, reviewTime, bindSourcePreviews,
    compactSources: sources => sourceRows(sources, true),
    verifiedSourceTrigger: record => sourceTrigger(record, record.sources.length, 'prospect')
  };

  document.addEventListener('click', event => {
    const action = event.target.closest('[data-philips-filter],[data-philips-option],[data-philips-clear],[data-philips-open],[data-philips-evidence],[data-philips-full-evidence],[data-philips-menu],[data-philips-drawer-menu],[data-philips-toggle],[data-philips-close],[data-philips-section-jump],[data-philips-tab],[data-philips-layout],[data-philips-layout-menu],[data-philips-track],[data-philips-refresh-menu],[data-philips-refresh-now],[data-philips-reviewed-toggle]');
    if (!action) return;
    if (action.hasAttribute('data-philips-reviewed-toggle')) {
      action.setAttribute('aria-expanded', String(action.getAttribute('aria-expanded') !== 'true'));
      return;
    }
    if (action.hasAttribute('data-philips-close')) return closePaperAIOverlay(event);
    if (action.dataset.philipsEvidence) return openSourcePreview(action, true, event.detail === 0);
    if (action.dataset.philipsFilter) return filterMenu(action);
    if (action.dataset.philipsMenu || action.hasAttribute('data-philips-drawer-menu')) return trackingMenu(action);
    if (action.dataset.philipsToggle) {
      const id = action.dataset.philipsToggle;
      toggleTracking(id);
      renderPaperAIPage();
      return document.querySelector(`[data-philips-menu="${id}"]`)?.focus({ preventScroll: true });
    }
    const id = action.dataset.philipsOpen || action.dataset.philipsFullEvidence;
    if (id) {
      const record = PHILIPS_SIGNALS.find(signal => signal.id === id);
      const tab = action.dataset.philipsFullEvidence ? 'evidence' : 'overview';
      return openDrawer(record, action.dataset.philipsFullEvidence ? sourcePreview?.trigger : action, tab);
    }
    if (action.hasAttribute('data-philips-layout-menu')) return drawerLayoutMenu(action);
    if (action.dataset.philipsLayout) {
      const drawer = document.querySelector('.philips-signal-drawer');
      const layout = action.dataset.philipsLayout;
      const section = visibleDrawerSection(drawer);
      closePop(true);
      if (layout !== drawer.dataset.layout) applyDrawerLayout(drawer, layout, section);
      drawer.querySelector('[data-philips-layout-menu]').focus({ preventScroll: true });
      return;
    }
    if (action.dataset.philipsTab || action.dataset.philipsSectionJump) {
      const name = action.dataset.philipsTab || action.dataset.philipsSectionJump;
      selectDrawerSection(action.closest('.philips-signal-drawer'), name, Boolean(action.dataset.philipsSectionJump));
      return;
    }
    if (action.hasAttribute('data-philips-refresh-menu')) return openRefreshSchedule(action);
    if (action.hasAttribute('data-philips-refresh-now')) return refreshNow(action);
    if (action.hasAttribute('data-philips-track') && currentSignal) {
      const record = currentSignal;
      toggleTracking(record.id);
      const drawer = document.querySelector('.philips-signal-drawer');
      const { layout } = drawer.dataset;
      const section = visibleDrawerSection(drawer);
      const scrollTop = drawer.querySelector('.pai-signal-detail-body').scrollTop;
      closePop(true);
      renderPaperAIPage();
      openDrawer(record, null, section, true, layout);
      if (layout === 'scroll') requestAnimationFrame(() => {
        const body = document.querySelector('.philips-signal-drawer .pai-signal-detail-body');
        if (body) body.scrollTop = scrollTop;
      });
      return;
    }
    const key = action.dataset.philipsOption;
    if (key) selected[key] = filters[key].items[Number(action.dataset.index)][0];
    else for (const name of Object.keys(filters)) selected[name] = filters[name].items[0][0];
    renderPaperAIPage();
    document.querySelector(`[data-philips-filter="${key || 'category'}"]`)?.focus({ preventScroll: true });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sourcePreview) {
      event.preventDefault();
      event.stopPropagation();
      closeSourcePreview(sourcePreview.owner.contains(document.activeElement));
      return;
    }
    const drawer = document.querySelector('.philips-signal-drawer');
    if (!drawer) return;
    const trackingMenuOpen = document.getElementById('philipsDrawerActionsMenu');
    const layoutMenuOpen = document.getElementById('philipsDrawerLayoutMenu');
    if (layoutMenuOpen || trackingMenuOpen || document.getElementById('paiSignalRefreshMenu')) {
      if (event.key !== 'Escape' && !((trackingMenuOpen || layoutMenuOpen) && event.key === 'Tab')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      closePop(true);
      const trigger = layoutMenuOpen ? '[data-philips-layout-menu]' : trackingMenuOpen ? '[data-philips-drawer-menu]' : '[data-philips-refresh-menu]';
      drawer.querySelector(trigger).focus({ preventScroll: true });
      return;
    }
    if (event.target.matches('[data-philips-refresh-menu],[data-philips-drawer-menu],[data-philips-layout-menu]') && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      if (event.target.matches('[data-philips-layout-menu]')) drawerLayoutMenu(event.target);
      else if (event.target.matches('[data-philips-drawer-menu]')) trackingMenu(event.target);
      else openRefreshSchedule(event.target);
      return;
    }
    if (event.key === 'Escape') return closePaperAIOverlay(event);
    if (event.key === 'Tab') {
      const items = [...drawer.querySelectorAll('button, a[href], summary, [tabindex]')].filter(node => (node.tabIndex >= 0 || node.matches('summary')) && node.getClientRects().length && !node.closest('[hidden]'));
      const boundary = event.shiftKey ? items[0] : items.at(-1);
      if (document.activeElement === boundary) {
        event.preventDefault();
        (event.shiftKey ? items.at(-1) : items[0]).focus();
      }
      return;
    }
    const tab = event.target.closest('[data-philips-tab]');
    if (!tab) return;
    const tabs = [...drawer.querySelectorAll('[data-philips-tab]')];
    const index = tabs.indexOf(tab);
    const destinations = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const next = tabs[destinations[event.key]];
    selectDrawerSection(drawer, next.dataset.philipsTab);
    next.focus({ preventScroll: true });
  }, true);
})();
