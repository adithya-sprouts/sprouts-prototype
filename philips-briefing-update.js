/* Philips-only presentation on top of the existing What's New renderer. */
(() => {
  if (typeof PAPER_AI === 'undefined' || typeof paperAIWhatsNew !== 'function') return;
  const original = paperAIWhatsNew;
  const originalWindow = paiSetWhatsWindow;
  const originalApplyFilters = paiApplyWhatsFilters;
  const isPhilips = () => (PAPER_AI.selectedCompany || 'Philips') === 'Philips';
  const isQuietPreview = () => isPhilips() && new URLSearchParams(window.top.location.search).get('briefingFixture') === 'quiet';
  const buildGlance = () => `<section class="philips-glance pai-panel" aria-labelledby="philips-glance-title">
      <div class="philips-glance-header"><span class="philips-glance-icon">${ic('sparkle','ic sm')}</span><div><span class="philips-glance-kicker">PHILIPS BRIEFING</span><h2 id="philips-glance-title">Account at a glance</h2></div><span class="philips-glance-provenance">Saved account context</span></div>
      <div class="philips-glance-body"><div class="philips-glance-lead"><span class="philips-glance-label">TOP OPPORTUNITY · WHY NOW</span><h3>Ultrasound sales has a launch moment</h3><p>Coordinate prospect outreach after the Alturion introduction.</p></div>
      <ul class="philips-glance-list">
        <li><span class="philips-glance-mini-icon blue">${ic('pulse','ic sm')}</span><span><strong>Buying signal</strong><small>38 researchers across three Philips domains; two mapped to the buying committee.</small></span></li>
        <li><span class="philips-glance-mini-icon amber">${ic('users','ic sm')}</span><span><strong>Buying group</strong><small>A reported CRO change may reshape the commercial decision team.</small></span></li>
        <li><span class="philips-glance-mini-icon green">${ic('trend','ic sm')}</span><span><strong>Budget context</strong><small>FY26 outlook rose as enterprise AI bookings grew 34% year over year.</small></span></li>
      </ul></div></section>`;
  // The flat prototype has a saved fixture, not a live summarization service.
  // Build it on boot and replace it only when a Philips refresh is confirmed.
  PAPER_AI.philipsGlanceSnapshot ||= buildGlance();
  window.PhilipsBriefing = { refreshSnapshot() { PAPER_AI.philipsGlanceSnapshot = buildGlance(); } };

  function decorateEmpty(root) {
    if (!isPhilips() || PAPER_AI.whatsWindowDays !== 90) return;
    const count = root.querySelector('.pai-whats-filter-count');
    const empty = root.querySelector('.pai-whats-filter-empty');
    if (!empty || Number(count?.textContent || 0)) return;
    const known = isQuietPreview() ? '' : PAI_WHATS_NEW_CHANGE_VIEWS
      .filter(record => paiChangeAgeDays(record.time) > 90)
      .slice(0, 2)
      .map(record => `<li>${esc(record.title)} <span>· ${esc(record.time)}</span></li>`).join('');
    empty.hidden = false;
    empty.innerHTML = `<span class="philips-quiet-icon">${ic('clock','ic md')}</span><strong>Quiet for the last 90 days</strong><p>There’s nothing new to review in this window. <span class="philips-quiet-checked">Last check not recorded.</span></p><div class="philips-last-known"><span>Last known events</span>${known ? `<ul>${known}</ul>` : '<p>No earlier events are recorded for Philips.</p>'}</div>`;
  }

  function applyQuiet(root) {
    const dashboard = root.querySelector('.pai-whats-v5');
    if (!dashboard) return;
    dashboard.querySelectorAll('.pai-whats-v5-update').forEach(card => { card.hidden = true; });
    const count = dashboard.querySelector('.pai-whats-filter-count');
    if (count) { count.textContent = '0'; count.setAttribute('aria-label', '0 changes'); }
    const filters = dashboard.querySelector('.pai-whats-v5-change-filters');
    if (filters) filters.innerHTML = '<button class="on" aria-pressed="true" data-change-filter="all" onclick="paiSetWhatsChangeFilter(\'all\')">All <span class="num">0</span></button>';
    PAPER_AI.whatsChangeFilter = 'all';
    const empty = dashboard.querySelector('.pai-whats-filter-empty');
    if (empty) {
      empty.hidden = false;
      const days = PAPER_AI.whatsWindowDays;
      empty.innerHTML = `<span class="philips-quiet-icon">${ic('clock','ic md')}</span><strong>Quiet for the last ${days} days</strong><p>There’s nothing new to review in this window. <span class="philips-quiet-checked">Last check not recorded.</span></p><div class="philips-last-known"><span>Last known events</span><p>No earlier events are recorded for Philips.</p></div>`;
    }
    const status = dashboard.querySelector('.philips-window-status');
    if (status) status.textContent = `Showing the last ${PAPER_AI.whatsWindowDays} days`;
    const label = dashboard.querySelector('.pai-whats-window span');
    if (label) label.textContent = `Last ${PAPER_AI.whatsWindowDays} days`;
  }

  paiApplyWhatsFilters = function (root = document) {
    originalApplyFilters(root);
    if (isQuietPreview()) applyQuiet(root);
    else decorateEmpty(root);
  };

  function chooseWindow() {
    if (PAPER_AI.whatsWindowExplicit) return;
    const records = [...PAI_WHATS_NEW_CHANGE_VIEWS, ...PAI_WHATS_NEW_ENGAGEMENT_VIEWS];
    PAPER_AI.whatsWindowDays = [7, 30, 90].find(days => records.some(record => {
      const age = paiChangeAgeDays(record.time);
      return age !== null && age <= days;
    })) || 90;
  }

  paperAIWhatsNew = function () {
    if (!isPhilips()) return original();
    if (isQuietPreview() && !PAPER_AI.whatsWindowExplicit) PAPER_AI.whatsWindowDays = 90;
    else chooseWindow();
    const holder = document.createElement('div');
    holder.innerHTML = original();
    const dashboard = holder.querySelector('.pai-whats-v5');
    if (!dashboard) return holder.innerHTML;
    const glance = PAPER_AI.philipsGlanceSnapshot;
    dashboard.insertAdjacentHTML('afterbegin', glance);
    const heading = dashboard.querySelector('.pai-whats-v5-section-head');
    heading?.insertAdjacentHTML('beforeend', `<span class="philips-window-status" role="status">Showing the last ${PAPER_AI.whatsWindowDays} days</span>`);
    if (isQuietPreview()) applyQuiet(holder);
    else decorateEmpty(holder);
    return holder.innerHTML;
  };

  paiSetWhatsWindow = function (days) {
    if (isPhilips()) PAPER_AI.whatsWindowExplicit = true;
    originalWindow(days);
    if (isPhilips()) {
      const status = document.querySelector('.philips-window-status');
      if (status) status.textContent = `Showing the last ${days} days`;
    }
  };

  const originalConfirmRefresh = paiAI4ConfirmManualRefresh;
  paiAI4ConfirmManualRefresh = function (...args) {
    const review = paiAI4CreditReview;
    const credits = review?.source === 'refresh' ? paiAI4ReadDemoCredits() : null;
    const philipsEligible = credits && window.AccountIntelRefreshModel
      ?.quote(paiAI4RefreshSelection(), credits)
      .eligible.some(account => account.name === 'Philips');
    const result = originalConfirmRefresh.apply(this, args);
    if (philipsEligible && paiAI4CreditReview === null) {
      window.PhilipsBriefing.refreshSnapshot();
      document.getElementById('account-intelligence-surface')?.contentWindow?.PhilipsBriefing?.refreshSnapshot();
    }
    return result;
  };
})();
