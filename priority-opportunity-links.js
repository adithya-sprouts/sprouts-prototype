/* Philips Company Profile. Relationships come from the opportunity records. */
(() => {
  const reviewLayouts = [
    ['inset', 'Inset card'],
    ['badge', 'Link badge'],
    ['quick', 'Quick view'],
    ['grouped', 'Section header']
  ];
  const reviewLayout = new URL(document.referrer || location.href).searchParams.get('priorityReview');
  const reviewing = reviewLayouts.some(([id]) => id === reviewLayout);
  let activeLayout = reviewing ? reviewLayout : 'connected';
  const icon = name => paiContactLucide(name, 'ic sm');
  const priorityIcons = {
    'Consolidate the GTM tech stack': assetIcon('network'),
    'Expand the US mid-market motion': icon('globe'),
    'Tighten data quality and compliance': icon('lock'),
    'Modernize digital engagement': assetIcon('mouse-pointer-click'),
    'Improve commercial productivity': icon('briefcase'),
    'Standardize global reporting': assetIcon('list-checks')
  };

  function assetIcon(name) {
    return `<span class="priority-heading-glyph" style="--priority-glyph:url('assets/lucide-agents/${name}.svg')" aria-hidden="true"></span>`;
  }

  function opportunityButton(link) {
    return `<button type="button" class="priority-linked-record" aria-haspopup="dialog" data-priority-opportunity="${esc(link.id)}">
      ${reviewing ? `<span class="priority-linked-card-label">${icon('link')} ${link.priorityContext ? 'Potential opportunity' : 'Linked opportunity'}</span>` : ''}
      ${reviewing ? `<span class="priority-linked-record-icon">${icon('briefcase')}</span>` : ''}
      <span class="priority-linked-copy">
        <strong>${esc(link.title)}</strong>
        ${link.summary ? `<span class="priority-linked-summary">${esc(link.summary)}</span>` : ''}
        <span class="priority-linked-meta">${link.priorityContext ? 'Suggested' : esc(link.status)+' to this priority'}</span>
      </span>
      ${reviewing ? `<span class="priority-linked-tier">${esc(link.tier)}</span>` : ''}
      ${reviewing ? '<span class="priority-linked-action">Quick view</span>' : `<span class="priority-linked-action" aria-hidden="true">${icon('chevR')}</span>`}
    </button>`;
  }

  function opportunityGroup(links, label) {
    return `<div class="priority-linked-group"${links.length > 1 ? ' data-multiple' : ''}>
      <span class="priority-linked-label">${icon('link')}${label}</span>
      <div class="priority-linked-list">${links.map(opportunityButton).join('')}</div>
    </div>`;
  }

  function sourceControl(id, title, sources) {
    return window.PhilipsSourcePreview?.priority({id, headline: title, sources}) || '';
  }

  function setSourceControl(copy, control) {
    const title = copy.querySelector('h3');
    const heading = document.createElement('div');
    heading.className = 'priority-row-heading';
    title.before(heading);
    heading.append(title);
    heading.insertAdjacentHTML('beforeend', control);
    copy.querySelector('.priority-evidence')?.remove();
  }

  const originalProfile = paperAICompanyProfile;
  paperAICompanyProfile = function (...args) {
    const html = originalProfile.apply(this, args);
    if (PAPER_AI.selectedCompany !== 'Philips') return html;
    const priority = window.OpportunityReview?.priorityRelationships().find(item => item.rank === 1);
    if (!priority) return html;
    const root = document.createElement('template');
    root.innerHTML = html;
    const panel = root.content.querySelector('.pai-company-priorities');
    const heading = panel?.previousElementSibling;
    if (!heading?.matches('.pai2-section-head')) return html;
    panel.dataset.priorityLayout = activeLayout;
    if (reviewing) {
      heading.classList.add('priority-link-heading');
      heading.insertAdjacentHTML('beforeend', `<div class="seg priority-link-layout" role="group" aria-label="Linked opportunity layout">
        ${reviewLayouts.map(([id, label]) => `<button type="button" data-priority-layout-option="${id}" aria-pressed="${id === activeLayout}" class="${id === activeLayout ? 'on' : ''}">${label}</button>`).join('')}
      </div>`);
    }
    panel.insertAdjacentHTML('afterbegin', `<article class="pai-company-priority priority-with-linked-opportunity">
      <span class="pai-company-priority-index" aria-hidden="true">${icon('trend')}</span>
      <div class="pai-company-priority-copy">
        <div class="priority-row-heading"><h3>${esc(priority.title)}</h3>${sourceControl('priority-growth', priority.title, priority.sources)}</div>
        ${opportunityGroup(priority.links, priority.links.length === 1 ? 'Linked opportunity' : 'Linked opportunities')}
      </div>
    </article>`);
    panel.querySelectorAll('.pai-chip-row[aria-label="Potential opportunities"]').forEach((row, index) => {
      const copy = row.closest('.pai-company-priority-copy');
      const title = copy.querySelector('h3').firstChild.textContent.trim();
      const items = window.OpportunityReview.prioritySuggestions(title);
      if (!items.length) return;
      const marker = copy.previousElementSibling;
      marker.setAttribute('aria-hidden', 'true');
      marker.innerHTML = priorityIcons[title] || icon('trend');
      const sources = items[0].priorityContext.sources.map(([publisher, name, url]) => [publisher, publisher, name, url]);
      setSourceControl(copy, sourceControl(`priority-context-${index+1}`, title, sources));
      row.outerHTML = opportunityGroup(items, 'Potential opportunities');
    });
    return root.innerHTML;
  };

  function openSynopsis(trigger) {
    const id = trigger.dataset.priorityOpportunity;
    const preview = window.OpportunityReview.preview(id);
    if (!preview) return;
    paiOpenDrawer({
      title: preview.title,
      body: preview.body,
      footer: `<button type="button" class="btn ghost" onclick="closePaperAIOverlay()">Close</button>
        <button type="button" class="btn primary" data-priority-open-detail="${esc(id)}" data-priority-destination="opportunity">
          <span>View opportunity</span> ${icon('chevR')}
        </button>`
    });
    const drawer = document.querySelector('#overlays .pai-drawer');
    drawer.classList.add('priority-synopsis-drawer');
    drawer.previousElementSibling.classList.add('priority-synopsis-scrim');
    if (window.frameElement?.matches('iframe[data-company-section="profile"]')) drawer.dataset.priorityViewport = '';
    const shellHeader = drawer.querySelector('.pai-drawer-head');
    const close = shellHeader.querySelector('button[aria-label="Close"]');
    shellHeader.outerHTML = preview.header;
    const header = drawer.querySelector('.or-drawer-head');
    header.append(close);
    header.insertAdjacentHTML('afterend', preview.tabs);
    const tablist = drawer.querySelector('[role="tablist"]');
    tablist.addEventListener('click', event => {
      const tab = event.target.closest('[data-priority-synopsis-tab]');
      if (tab) selectSynopsisTab(drawer, tab);
    });
    tablist.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      const tabs = [...tablist.querySelectorAll('[role="tab"]')];
      const index = tabs.indexOf(event.target);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
        (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      event.preventDefault();
      selectSynopsisTab(drawer, tabs[next]);
      tabs[next].focus({ preventScroll: true });
    });
    if (document.activeElement !== trigger) trigger.focus({ preventScroll: true });
  }

  const dismissOverlay = closePaperAIOverlay;
  closePaperAIOverlay = function (event) {
    const dismissal = event || window.event;
    const drawer = document.querySelector('#overlays > .priority-synopsis-drawer');
    const localDismissal = dismissal?.key === 'Escape' ||
      dismissal?.target?.closest?.('.priority-synopsis-scrim, .priority-synopsis-drawer :is(.or-drawer-head, .pai-drawer-foot) button:not([data-priority-open-detail])');
    if (!drawer || !localDismissal || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (drawer.hasAttribute('data-priority-viewport') && !document.documentElement.classList.contains('people-overlay'))) {
      return dismissOverlay(event);
    }
    dismissal.preventDefault();
    dismissal.stopImmediatePropagation();
    if (drawer.hasAttribute('data-priority-closing')) return;

    const scrim = drawer.previousElementSibling;
    const { transform, opacity } = getComputedStyle(drawer);
    const scrimOpacity = getComputedStyle(scrim).opacity;
    drawer.dataset.priorityClosing = '';
    const animations = [
      drawer.animate([{ transform, opacity }, { transform: 'translateX(min(48px, 16vw))', opacity: 0 }],
        { duration: 220, easing: 'cubic-bezier(.4, 0, .7, 1)', fill: 'forwards' }),
      scrim.animate([{ opacity: scrimOpacity }, { opacity: 0 }],
        { duration: 200, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' })
    ];
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (drawer.isConnected) dismissOverlay();
    });
  };

  function selectSynopsisTab(drawer, selected) {
    const destination = selected.dataset.prioritySynopsisTab;
    for (const tab of drawer.querySelectorAll('[role="tab"]')) {
      const active = tab === selected;
      tab.classList.toggle('on', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      drawer.querySelector('#' + tab.getAttribute('aria-controls')).hidden = !active;
    }
    drawer.querySelector('.pai-drawer-body').scrollTop = 0;
    const action = drawer.querySelector('.pai-drawer-foot [data-priority-open-detail]');
    action.dataset.priorityDestination = destination;
    action.querySelector('span').textContent = destination === 'committee' ? 'View full committee' : 'View opportunity';
  }

  function openOpportunity(id, tab, person) {
    const host = window.parent;
    closePaperAIOverlay();
    if (host === window) {
      paperAISetTab('opportunities', 'potential');
      window.OpportunityReview.open(id, tab, { person });
      return;
    }
    const scrollTop = host.scrollY;
    host.render('opportunities', 'potential');
    const frame = host.document.querySelector('#view #native-people[data-ai02-workspace="opportunities"]');
    if (!frame) return;
    const restorePriority = () => {
      if (host.location.hash !== '#dna') return;
      host.requestAnimationFrame(() => {
        const priorities = host.document.querySelector('#view iframe[data-company-section="profile"]');
        const trigger = priorities?.contentDocument?.querySelector(`[data-priority-opportunity="${CSS.escape(id)}"]`);
        host.scrollTo({ top: scrollTop, behavior: 'instant' });
        trigger?.focus({ preventScroll: true });
      });
    };
    host.addEventListener('popstate', restorePriority, { once: true });
    const open = () => {
      if (frame.isConnected && host.document.querySelector('#view')?.contains(frame)) {
        frame.contentWindow.OpportunityReview.open(id, tab, {
          history: false,
          person,
          onBack: () => host.history.back(),
          backLabel: 'Back to strategic priorities'
        });
      }
    };
    if (frame.matches('.ready[data-ai02-mounted="true"]')) open();
    else frame.addEventListener('intelligence:ready', open, { once: true });
  }

  document.addEventListener('click', event => {
    const target = event.target.closest('[data-priority-layout-option], [data-priority-opportunity], [data-priority-open-detail]');
    if (target?.dataset.priorityOpenDetail) {
      openOpportunity(target.dataset.priorityOpenDetail, target.dataset.priorityDestination, target.dataset.priorityPerson);
      return;
    }
    if (target?.dataset.priorityOpportunity) {
      openSynopsis(target);
      return;
    }
    if (!target) return;
    const group = target.closest('.priority-link-layout');
    const panel = group.closest('.pai-company-priorities') || group.closest('.priority-link-heading').nextElementSibling;
    activeLayout = target.dataset.priorityLayoutOption;
    panel.dataset.priorityLayout = activeLayout;
    for (const option of group.querySelectorAll('button')) {
      const selected = option === target;
      option.classList.toggle('on', selected);
      option.setAttribute('aria-pressed', String(selected));
    }
  });
})();
