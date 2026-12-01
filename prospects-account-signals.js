/* Verified account signals shared by the Prospects table and account drawer. */
(() => {
  const stripeSignal = {
    id: 'stripe-payment-volume',
    headline: 'Stripe’s payment volume rose 34% in 2025',
    company: 'Stripe',
    category: 'Business Growth',
    finding: ['Businesses using Stripe processed ', '$1.9T in 2025', '.'],
    relevance: 'Related',
    sources: [
      ['Stripe Newsroom', 'Company update · Feb 24, 2026', 'Reports $1.9T in payment volume, up 34% year over year.', 'https://stripe.com/en-sg/newsroom/news/stripe-2025-update', true]
    ]
  };
  const asset = path => new URL(path, location.href).href;
  const states = { Direct: 'direct', Related: 'related', 'No signal': 'none' };
  let activeAnchor;
  let dismissTimer;
  let hoverTimer;
  let skipFocus = false;

  function verifiedSources(signal) {
    return signal.sources.filter(source => source[4] === true && /^https:\/\//.test(source[3]));
  }

  function signalsFor(account) {
    if (account?.domain === 'philips.com' && typeof PHILIPS_SIGNALS !== 'undefined') return PHILIPS_SIGNALS.filter(signal => verifiedSources(signal).length);
    return account?.domain === 'stripe.com' ? [stripeSignal] : [];
  }

  function filterRows(rows, selected) {
    if (!selected?.size) return rows;
    return rows.filter(({ a }) => {
      const signals = signalsFor(a);
      return signals.length ? signals.some(signal => selected.has(signal.relevance)) : selected.has('No signal');
    });
  }

  function leadingSignal(account) {
    const signals = signalsFor(account);
    const selected = S.pFacets.signal;
    const visible = selected.size ? signals.filter(signal => selected.has(signal.relevance)) : signals;
    if (account?.domain === 'philips.com') {
      const launch = visible.find(signal => signal.id === 'alturion-launch');
      if (launch) return launch;
    }
    return visible[0];
  }

  function relevance(status = 'No signal') {
    return `<span class="prospect-signal-status is-${states[status]}"><span aria-hidden="true"></span>${esc(status)}</span>`;
  }

  function cell(account) {
    const signal = leadingSignal(account);
    return `<td class="prospect-signal-cell" onclick="event.stopPropagation()">
      <button type="button" class="prospect-signal-trigger" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(account.name)} signals · ${esc(signal?.relevance || 'No signal')}" onpointerenter="ProspectsAccountSignals.hover(event, ${account.id})" onpointerleave="ProspectsAccountSignals.leave()" onfocus="ProspectsAccountSignals.focus(event, ${account.id})" onblur="ProspectsAccountSignals.leave()" onkeydown="ProspectsAccountSignals.triggerKey(event)" onclick="ProspectsAccountSignals.click(event, ${account.id})">
        ${relevance(signal?.relevance)}
        ${signal ? `<span class="prospect-signal-cell-copy">${esc(signal.headline)}</span>` : ''}
      </button>
    </td>`;
  }

  function finding(signal, preview = false) {
    const sources = verifiedSources(signal);
    const { cardBody, reviewTime, compactSources, verifiedSourceTrigger } = window.PhilipsSignalPresentation;
    return `<article class="philips-signal-card">
      ${cardBody(signal)}
      <footer>
        <div class="philips-evidence-line">${relevance(signal.relevance)}${reviewTime(signal)}</div>
        ${preview
          ? `<button class="philips-evidence-link prospect-signal-source-toggle" type="button" aria-expanded="false" aria-controls="prospectSignalSources">${sources.length} verified ${sources.length === 1 ? 'source' : 'sources'} ${ic('chevD','ic xs')}</button>`
          : verifiedSourceTrigger({ ...signal, sources })}
      </footer>
      ${preview ? `<div id="prospectSignalSources" class="philips-source-preview prospect-signal-preview-evidence" hidden>${compactSources(sources)}</div>` : ''}
    </article>`;
  }

  function empty(account, compact) {
    return `<div class="prospect-signal-empty">
      ${compact ? '' : `<img src="${esc(asset('assets/contact-empty-states/engagement-empty-glass-v2.png'))}" alt="">`}
      <div><h4>No verified signals yet</h4><p>Signals for ${esc(account.name)} will appear here when supported by a source.</p></div>
    </div>`;
  }

  function drawer(account) {
    const signals = signalsFor(account);
    return `<section class="philips-signals prospect-signal-sheet" aria-labelledby="prospectSignalsTitle">
      <div class="philips-signals-heading"><h1 id="prospectSignalsTitle">Signals</h1><span class="philips-result-count">${signals.length} ${signals.length === 1 ? 'signal' : 'signals'}</span></div>
      ${signals.length ? `<div class="philips-signal-grid">${signals.map(signal => finding(signal)).join('')}</div>` : empty(account, false)}
    </section>`;
  }

  function close(restoreFocus = false) {
    clearTimeout(hoverTimer);
    clearTimeout(dismissTimer);
    const anchor = activeAnchor;
    if (!anchor) return;
    if (document.querySelector('#prospectSignalPreview')) closePop(true);
    anchor.setAttribute('aria-expanded', 'false');
    anchor.removeAttribute('aria-controls');
    activeAnchor = undefined;
    if (restoreFocus && anchor.isConnected) {
      skipFocus = true;
      anchor.focus({ preventScroll: true });
      skipFocus = false;
    }
  }

  function leave() {
    clearTimeout(hoverTimer);
    clearTimeout(dismissTimer);
    dismissTimer = setTimeout(() => {
      const popup = document.querySelector('#prospectSignalPreview');
      if (popup?.matches(':hover') || popup?.contains(document.activeElement) || activeAnchor?.matches(':hover,:focus-visible')) return;
      close();
    }, 180);
  }

  function show(anchor, accountId) {
    clearTimeout(dismissTimer);
    if (activeAnchor === anchor && document.querySelector('#prospectSignalPreview')) return;
    close();
    const account = acctById(accountId);
    if (!account) return;
    const signal = leadingSignal(account);
    const total = signalsFor(account).length;
    popover(anchor, `<section id="prospectSignalPreview" class="philips-signals prospect-signal-preview" role="dialog" aria-label="${esc(account.name)} signal preview">
      ${signal ? finding(signal, true) : empty(account, true)}
      <div class="prospect-signal-preview-action"><button type="button" class="btn ghost sm" onclick="ProspectsAccountSignals.openDrawer(${accountId})">${total > 1 ? `View all ${total} signals` : 'View account signals'} ${ic('chevR','ic xs')}</button></div>
    </section>`);
    const popup = document.querySelector('#prospectSignalPreview');
    if (!popup) return;
    activeAnchor = anchor;
    anchor.setAttribute('aria-expanded', 'true');
    anchor.setAttribute('aria-controls', popup.id);
    const shell = popup.closest('.pop');
    shell.classList.add('prospect-signal-pop');
    shell.style.maxHeight = `${Math.max(0, innerHeight - shell.getBoundingClientRect().top - 8)}px`;
    popup.addEventListener('pointerenter', () => clearTimeout(dismissTimer));
    popup.addEventListener('pointerleave', leave);
    popup.addEventListener('focusout', leave);
    const sourceToggle = popup.querySelector('.prospect-signal-source-toggle');
    sourceToggle?.addEventListener('click', () => setSourceDisclosure(sourceToggle, sourceToggle.getAttribute('aria-expanded') !== 'true'));
  }

  function setSourceDisclosure(toggle, open) {
    document.getElementById(toggle.getAttribute('aria-controls')).hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  function focusFirst() {
    document.querySelector('#prospectSignalPreview :is(a, button)')?.focus({ preventScroll: true });
  }

  function openDrawer(accountId) {
    close(true);
    S.pDrawer = accountId;
    S.drawerTab = 'signals';
    renderPDrawer();
    setPinnedP(accountId);
  }

  document.addEventListener('pointerdown', event => {
    if (activeAnchor && !activeAnchor.contains(event.target) && !event.target.closest('#prospectSignalPreview')) close();
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const popup = document.querySelector('#prospectSignalPreview');
    if (!popup) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const expandedSources = popup.querySelector('.prospect-signal-source-toggle[aria-expanded="true"]');
    if (expandedSources) {
      setSourceDisclosure(expandedSources, false);
      expandedSources.focus({ preventScroll: true });
      return;
    }
    close(true);
  }, true);
  window.addEventListener('resize', () => close());
  document.addEventListener('scroll', event => {
    if (activeAnchor && !event.target.closest?.('.prospect-signal-pop')) close();
  }, true);

  window.ProspectsAccountSignals = {
    cell, drawer, filterRows, openDrawer, leave, count:account=>signalsFor(account).length,
    sortValue(account) { return ({ Direct: 1, Related: 2 })[leadingSignal(account)?.relevance] ?? 3; },
    hover(event, id) {
      if (event.pointerType !== 'mouse') return;
      const anchor = event.currentTarget;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => {
        if (anchor.matches(':hover') && !document.querySelector('#popRoot .pop:not(.prospect-signal-pop)')) show(anchor, id);
      }, 100);
    },
    focus(event, id) { if (!skipFocus && event.currentTarget.matches(':focus-visible')) show(event.currentTarget, id); },
    triggerKey(event) {
      if (!event.shiftKey && event.key === 'Tab' && document.querySelector('#prospectSignalPreview')) {
        event.preventDefault();
        focusFirst();
      }
    },
    click(event, id) {
      event.stopPropagation();
      show(event.currentTarget, id);
      focusFirst();
    }
  };
})();
