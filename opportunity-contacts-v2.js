/* Shared CRM/Potential opportunity committees and deal-scoped buyer roles. */
(function () {
  'use strict';
  const DEFAULT_ROLES = ['Decision Maker', 'Champion', 'Executive Sponsor', 'Economic Buyer', 'Evaluator', 'Influencer'];
  const ROLE_STORAGE = 'sprouts-pai-opportunity-buyer-roles-v1';
  const LINK_STORAGE = 'sprouts-pai-opportunity-contact-links-v1';
  const ASSIGNMENT_STORAGE = 'sprouts-pai-opportunity-role-assignments-v1';
  const FIELD_STORAGE = 'sprouts-pai-opportunity-crm-fields-v1';
  const MAP_STORAGE = 'sprouts-pai-opportunity-committee-map-v1';
  const RELATED = {
    'AI Programs': ['GTM Engineering', 'Data & Analytics', 'Revenue Operations', 'Procurement'],
    'Revenue Operations': ['AI Programs', 'Demand Generation', 'Marketing', 'Data & Analytics'],
    'Demand Generation': ['Marketing', 'Revenue Operations', 'GTM Engineering']
  };
  function safeName(value) { return encodeURIComponent(value).replace(/'/g, '%27'); }
  function readStore(key, fallback) {
    try { const value = JSON.parse(localStorage.getItem(key)); return value && typeof value === 'object' ? value : fallback; }
    catch (_) { return fallback; }
  }
  const savedRoles = readStore(ROLE_STORAGE, DEFAULT_ROLES);
  PAPER_AI.crmRoleConfig = Array.isArray(savedRoles) && savedRoles.length ? savedRoles.filter(value => typeof value === 'string' && value.trim()).slice(0, 12) : DEFAULT_ROLES.slice();
  const storedLinks = readStore(LINK_STORAGE, {});
  PAPER_AI.crmOpportunityLinks = PAPER_AI.crmOpportunityLinks || Object.fromEntries(
    Object.entries(storedLinks).filter(([, names]) => Array.isArray(names)).map(([key, names]) =>
      [key, new Set(names.filter(name => typeof name === 'string'))]));
  PAPER_AI.crmOpportunityRoles = PAPER_AI.crmOpportunityRoles || readStore(ASSIGNMENT_STORAGE, {});
  const storedMaps=readStore(MAP_STORAGE,{}),restoredMaps=new WeakSet(),originalCrmState=window.paiCrmState;
  window.paiCrmState=function(){
    const state=originalCrmState(),key=PAPER_AI.opportunityDetail?.title||'';
    if(!restoredMaps.has(state)){
      const saved=storedMaps[key];
      if(saved&&typeof saved==='object'&&!Array.isArray(saved)){
        state.mapped=Object.fromEntries(Object.entries(saved).filter(([cell,name])=>/^\d+-[0-5]$/.test(cell)&&typeof name==='string'));
        state.pool=state.pool.filter(name=>!Object.values(state.mapped).includes(name));
      }
      restoredMaps.add(state);
    }
    return state;
  };
  PAPER_AI.crmFieldPreferences = readStore(FIELD_STORAGE, { order: [], hidden: [] });
  PAPER_AI.crmFieldPreferences.order = Array.isArray(PAPER_AI.crmFieldPreferences.order) ? PAPER_AI.crmFieldPreferences.order : [];
  PAPER_AI.crmFieldPreferences.hidden = Array.isArray(PAPER_AI.crmFieldPreferences.hidden) ? PAPER_AI.crmFieldPreferences.hidden : [];
  PAPER_AI.crmFieldPreferences.initialized = PAPER_AI.crmFieldPreferences.order.length > 0;
  PAPER_AI.crmMatrixDepartmentOrder = PAPER_AI.crmMatrixDepartmentOrder || PAPER_AI.aiMatrixDepartments.slice();
  PAPER_AI.crmMatrixHiddenDepartments = PAPER_AI.crmMatrixHiddenDepartments || new Set(PAPER_AI.aiMatrixHiddenDepartments);
  PAPER_AI.crmMatrixHiddenLevels = PAPER_AI.crmMatrixHiddenLevels || new Set([...PAPER_AI.aiMatrixHiddenLevels].filter(level => level !== 'Manager'));

  function isPotential() { return PAPER_AI.opportunityDetail?.kind === 'potential'; }
  function opportunityKey() { return (isPotential() ? 'potential:' : '') + (PAPER_AI.opportunityDetail && PAPER_AI.opportunityDetail.title || ''); }
  // Only imported demo records carry CRM provenance. Local additions never do.
  function crmLinked(name) { return !isPotential() && /Health Systems APAC/i.test(opportunityKey()) && name === 'Marcus Chen'; }
  function contactState(name) {
    return linkedSet().has(name) ? (isPotential() ? 'Mapped' : crmLinked(name) ? 'CRM-linked' : 'Added locally') : 'Not added';
  }
  function linkedSet() {
    const key = opportunityKey();
    if (!PAPER_AI.crmOpportunityLinks[key]) {
      const initial = isPotential() && typeof PAI_CONTACTS !== 'undefined' ? PAI_CONTACTS.slice(0, 7).map(person => person.name) : /Health Systems APAC/i.test(key) ? ['Marcus Chen'] : [];
      PAPER_AI.crmOpportunityLinks[key] = new Set(initial);
    }
    return PAPER_AI.crmOpportunityLinks[key];
  }
  function roleAssignments() {
    const key = opportunityKey();
    // The visible CRM map owns role assignment; never display a second,
    // disconnected assignment in the contact drawer.
    if (!isPotential()) {
      const roles = ['Economic Buyer', 'Decision Maker', 'Champion', 'Executive Sponsor', 'Evaluator', 'Influencer'];
      return Object.fromEntries(Object.entries(paiCrmState().mapped).map(([cell,name]) => [name,roles[Number(cell.split('-')[1])]]));
    }
    return PAPER_AI.crmOpportunityRoles[key] || (PAPER_AI.crmOpportunityRoles[key] = {});
  }
  function saveOpportunityPeople() {
    try {
      localStorage.setItem(LINK_STORAGE, JSON.stringify(Object.fromEntries(
        Object.entries(PAPER_AI.crmOpportunityLinks).map(([key, names]) => [key, [...names]]))));
      localStorage.setItem(ASSIGNMENT_STORAGE, JSON.stringify(PAPER_AI.crmOpportunityRoles));
    } catch (_) {}
  }
  function suggestedRole(name) {
    return { 'Marcus Chen': 'Champion', 'Anita Rao': 'Decision Maker', 'Manish Sharma': 'Executive Sponsor', 'David Okafor': 'Evaluator' }[name] || '';
  }
  function matrixPeople() {
    const known = (typeof paperAIMatrixPeopleUnfiltered === 'function' ? paperAIMatrixPeopleUnfiltered() : paperAIMatrixPeople()).map(person => ({ ...person, source: 'known' }));
    const extras = [
      { name: 'Manish Sharma', title: 'Chief Revenue Officer', dept: 'Revenue Operations', sen: 'C-Suite', source: 'crm', photo: paiCrmPhoto('Manish Sharma') },
      { name: 'Sofia Weber', title: 'Program Lead, AI Diagnostics', dept: 'AI Programs', sen: 'Manager', source: 'suggested', seniorityNote: 'Seniority inferred from title; verify before outreach.', photo: paiCrmPhoto('Sofia Weber') },
      { name: 'Priya Chandran', title: 'Director, Data Governance', dept: 'Data & Analytics', sen: 'Director', source: 'suggested', photo: paiCrmPhoto('Priya Chandran') },
      { name: 'Anna Keller', title: 'Head of Procurement, EMEA', dept: 'Procurement', sen: 'Others', source: 'suggested', seniorityNote: 'Seniority not verified.', photo: paiCrmPhoto('Anna Keller') }
    ];
    return known.concat(extras.filter(person => !known.some(item => item.name === person.name)));
  }
  function personByName(name) { return matrixPeople().find(person => person.name === name) || paiCrmPerson(name); }
  function recommendation(person) {
    if (linkedSet().has(person.name)) return '';
    const anchors = [...linkedSet()].map(personByName).filter(Boolean);
    const anchor = anchors.find(item => person.dept === item.dept) || anchors.find(item => (RELATED[item.dept] || []).includes(person.dept));
    if (!anchor) return person.source === 'suggested' ? 'Suggested from this account’s department and seniority coverage. Deal involvement is not confirmed; review before adding.' : '';
    if (person.dept === anchor.dept) {
      return 'Same department' + (paperAIMatrixColumn(person.sen) !== paperAIMatrixColumn(anchor.sen) ? ', different seniority from ' : ' as ') + anchor.name + '. ' + (person.seniorityNote || 'Review their role in this deal.');
    }
    if ((RELATED[anchor.dept] || []).includes(person.dept)) {
      return 'Relevant adjacent department to ' + anchor.dept + '. Review this person before adding them to the opportunity.';
    }
    return '';
  }
  function avatar(person) {
    return person.photo
      ? '<img class="pai-crm-avatar" src="' + esc(person.photo) + '" alt="">'
      : '<span class="pai-crm-avatar">' + esc(person.initials || person.name.split(' ').map(part => part[0]).join('').slice(0, 2)) + '</span>';
  }
  function personButton(person, compact = false) {
    const linked = linkedSet().has(person.name), reason = recommendation(person);
    const state = linked ? contactState(person.name) : reason ? 'Suggested' : 'Account contact';
    const role = roleAssignments()[person.name];
    const kind = linked ? (isPotential() || crmLinked(person.name) ? 'crm-linked' : 'crm-local') : reason ? 'crm-recommended' : '';
    const safe = safeName(person.name);
    return '<span class="pai-crm-v2-person-wrap ' + (compact ? 'is-compact ' : '') + kind + '" data-contact="' + esc(person.name) + '">' +
      '<button type="button" class="' + (compact ? 'pai-ai-matrix-avatar' : 'pai-ai-matrix-person') + ' pai-crm-v2-person ' + kind +
      '" title="' + esc(person.name + ' · ' + person.title + ' · ' + state + (reason ? '. ' + reason : '')) + '" aria-label="Open ' + esc(person.name) + ', ' + state +
      '" onmouseenter="paiOpportunityContactHover(event,decodeURIComponent(\'' + safe + '\'))" onmouseleave="paiOpportunityContactHoverHide()" onfocus="paiOpportunityContactHover(event,decodeURIComponent(\'' + safe + '\'))" onblur="paiOpportunityContactHoverHide()" onclick="paiOpportunityContactHoverHide(true);paiCrmOpenContact(decodeURIComponent(\'' + safeName(person.name) + '\'))">' +
      avatar(person) + (compact ? '' : '<span><strong>' + esc(person.name) + '</strong><small>' + esc(person.title) +
      '</small><small class="crm-state">' + state + (linked && role ? ' · ' + esc(role) : '') + '</small></span>') + '</button>' +
      (reason ? '<button type="button" class="pai-crm-quick-add" aria-label="Add ' + esc(person.name) + ' to this opportunity" onclick="paiCrmAddToOpportunity(decodeURIComponent(\'' + safe + '\'),true)">' +
        ic('plus', 'ic xs') + '<span>Add</span></button>' : '') + '</span>';
  }
  function cellMarkup(dept, level, people) {
    const matches = people.filter(person => person.dept === dept && paperAIMatrixColumn(person.sen) === level);
    if (!matches.length) return '<div><span class="pai-crm-v2-empty">—</span></div>';
    const visible = matches.slice(0, 4).map(person => personButton(person, matches.length > 1)).join('');
    const overflow = matches.length > 4
      ? '<button type="button" class="pai-ai-matrix-avatar-more" aria-label="View all ' + matches.length + ' people in ' + esc(dept) + ', ' + esc(level) +
        '" onclick="paiCrmCellDetails(decodeURIComponent(\'' + safeName(dept) + '\'),decodeURIComponent(\'' + safeName(level) + '\'))">+' + (matches.length - 4) + '</button>'
      : '';
    return '<div class="pai-crm-v2-cell' + (matches.length > 1 ? ' pai-ai-matrix-multi' : '') + '" role="group" aria-label="' + matches.length + ' people in ' + esc(dept) + ', ' + esc(level) + '">' + visible + overflow + '</div>';
  }
  function matrixMarkup() {
    const depts = PAPER_AI.crmMatrixDepartmentOrder.filter(dept => !PAPER_AI.crmMatrixHiddenDepartments.has(dept));
    const levels = ['CxO', 'VP', 'Director', 'Manager', 'Others'].filter(level => !PAPER_AI.crmMatrixHiddenLevels.has(level));
    const people = matrixPeople();
    const grid = '<div class="pai-ai-matrix-grid" style="--matrix-cols:' + depts.length + ';--matrix-head-cells:' + (depts.length + 1) +
      '"><div class="pai-ai-matrix-axis">Seniority</div>' +
      depts.map(dept => '<div class="pai-ai-matrix-head"><strong>' + esc(dept) + '</strong></div>').join('') +
      levels.map(level => '<div class="pai-ai-matrix-axis">' + esc(level) + '</div>' +
        depts.map(dept => cellMarkup(dept, level, people)).join('')).join('') + '</div>';
    return '<section class="pai-ai-matrix-root" aria-label="Department by seniority buyer committee">' +
      '<div class="pai-ai-matrix-toolbar"><div class="pai-ai-matrix-title"><strong>Buyer committee coverage</strong>' +
      '<small>Mapped and suggested contacts by department and seniority.</small></div>' +
      '<div class="pai-ai-matrix-actions"><button class="pai-control" onclick="paiCrmMatrixCustomize(event)">' +
      ic('columns', 'ic xs') + ' Customize view</button></div></div>' +
      summaryMarkup() +
      '<div class="pai-ai-matrix-scroll">' + grid + '</div>' +
      legendMarkup() + '</section>';
  }
  function summaryMarkup() {
    const linked = linkedSet(), crmCount = [...linked].filter(crmLinked).length;
    return '<div class="pai-crm-v2-summary" role="status">' + (isPotential()
      ? '<strong>' + linked.size + ' mapped contacts</strong>'
      : '<strong>' + crmCount + ' CRM-linked ' + (crmCount === 1 ? 'contact' : 'contacts') + '</strong><span>' + (linked.size - crmCount) + ' added locally</span>') +
      '<span>' + matrixPeople().filter(person => recommendation(person)).length + ' nearby suggestions</span></div>';
  }
  function legendMarkup() {
    return '<div class="pai-ai-matrix-legend"><span class="crm-linked"><i></i> ' + (isPotential() ? 'Mapped contact' : 'Mapped · CRM-linked') + '</span>' +
      (isPotential() ? '' : '<span class="crm-local"><i></i> Mapped locally · not synced</span>') +
      '<span class="crm-recommended"><i></i> Suggested · review before adding</span><span><i></i> Other account contact</span></div>';
  }
  function mapMarkup() {
    const people = matrixPeople(), departments = PAPER_AI.crmMatrixDepartmentOrder.filter(dept => !PAPER_AI.crmMatrixHiddenDepartments.has(dept));
    return '<section class="pai-ai-matrix-root" aria-label="Buyer committee map"><div class="pai-ai-matrix-toolbar"><div class="pai-ai-matrix-title"><strong>Buyer committee coverage</strong><small>Explore account contacts by department. Placement does not imply a reporting line.</small></div><button class="pai-control" onclick="paiCrmMatrixCustomize(event)">' + ic('columns', 'ic xs') + ' Customize view</button></div>' + summaryMarkup() +
      '<div class="pai-opportunity-map-scroll"><div class="pai-opportunity-map">' + departments.map(dept => {
        const members = people.filter(person => person.dept === dept && !PAPER_AI.crmMatrixHiddenLevels.has(paperAIMatrixColumn(person.sen)));
        return '<section class="pai-opportunity-map-lane"><header><strong>' + esc(dept) + '</strong><span class="badge num">' + members.length + '</span></header><div class="pai-opportunity-map-members">' +
          (members.length ? members.sort((a, b) => Number(linkedSet().has(b.name)) - Number(linkedSet().has(a.name))).map(person => '<article class="pai-opportunity-map-card"><span class="pai-opportunity-map-level">' + esc(paperAIMatrixColumn(person.sen)) + '</span>' + personButton(person) + '</article>').join('') : '<p class="pai-muted">No contacts in this view</p>') + '</div></section>';
      }).join('') + '</div></div>' + legendMarkup() + '</section>';
  }
  function committeeMarkup() {
    const grid = PAPER_AI.opportunityCommitteeView === 'grid';
    return '<div class="pai-crm-v2"><div class="pai-opportunity-committee-switch"><h2>Buyer committee</h2><nav class="seg" aria-label="Buyer committee view"><button class="' + (!grid ? 'on' : '') + '" aria-pressed="' + !grid + '" onclick="paiOpportunityCommitteeView(\'map\')">' + ic('flow', 'ic xs') + ' Map</button><button class="' + (grid ? 'on' : '') + '" aria-pressed="' + grid + '" onclick="paiOpportunityCommitteeView(\'grid\')">' + ic('grid', 'ic xs') + ' Grid</button></nav></div>' + (grid ? matrixMarkup() : mapMarkup()) +
      '<p class="pai-crm-v2-note">Buyer roles are specific to this opportunity and never inferred from seniority. Open a person to review the full record, add them to this deal, or assign a role.</p></div>';
  }
  // Rollback: keep the approved inline CRM committee renderer and its map controls.
  // The replacement committee helpers below are inactive on both opportunity pages.
  window.paiOpportunityCommitteeView = function (view) {
    if (!['map', 'grid'].includes(view)) return;
    PAPER_AI.opportunityCommitteeView = view;
    paiOpportunityContactHoverHide(true);
    const root = document.querySelector('.pai-crm-v2');
    if (root) root.outerHTML = committeeMarkup();
  };
  let hoverTimer;
  window.paiOpportunityContactHoverHide = function (immediate = false) {
    clearTimeout(hoverTimer);
    const remove = () => document.getElementById('paiOpportunityContactHover')?.remove();
    if (immediate) remove(); else hoverTimer = setTimeout(remove, 160);
  };
  window.paiOpportunityContactHover = function (event, name) {
    const person = personByName(name);
    if (!person) return;
    paiOpportunityContactHoverHide(true);
    const mapped = linkedSet().has(name), reason = recommendation(person), suggested = !mapped && !!reason;
    const explanation = mapped
      ? crmLinked(name) ? 'Linked to this opportunity in the imported CRM record. The deal-specific buyer role can be reviewed in the contact panel.'
        : isPotential() ? 'Mapped to the prototype buying committee for this opportunity. Placement is not a confirmed buying role or reporting relationship.'
          : 'Added to this opportunity in the prototype. This is a local mapping and has not been synced to CRM.'
      : reason || 'This person belongs to the account but is not mapped to this opportunity. Review the contact record before adding them.';
    const tip = document.createElement('div');
    tip.id = 'paiOpportunityContactHover';
    tip.className = 'people-profile-hover matrix-detail pai-opportunity-contact-hover show';
    tip.setAttribute('role', 'tooltip');
    tip.innerHTML = '<div class="head">' + avatar(person) + '<div class="copy"><div class="nm">' + esc(person.name) + '</div><div class="tt">' + esc(person.title) + '</div></div></div>' +
      '<div class="profile-facts"><div class="profile-fact"><span>Function</span><strong>' + esc(person.dept) + '</strong></div><div class="profile-fact"><span>Seniority</span><strong>' + esc(person.sen) + '</strong></div><div class="profile-fact"><span>Opportunity</span><strong>' + esc(mapped ? contactState(name) : suggested ? 'Suggested · not added' : 'Not mapped') + '</strong></div></div>' +
      '<div class="profile-section"><span class="profile-label">' + (suggested ? 'Why suggested' : 'Why included') + '</span><p class="profile-why">' + esc(explanation) + '</p></div>';
    tip.addEventListener('mouseenter', () => clearTimeout(hoverTimer));
    tip.addEventListener('mouseleave', () => paiOpportunityContactHoverHide());
    document.body.appendChild(tip);
    const rect = event.currentTarget.getBoundingClientRect(), bounds = tip.getBoundingClientRect();
    tip.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - bounds.width - 12)) + 'px';
    tip.style.top = Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - bounds.height - 12)) + 'px';
  };
  document.addEventListener?.('keydown', event => { if (event.key === 'Escape') paiOpportunityContactHoverHide(true); });
  document.addEventListener?.('scroll', () => paiOpportunityContactHoverHide(true), true);
  // Keep the original Potential committee, including Org chart / Buyer committee map.
  // Context retains the complete contact workflow; Overview remains the CRM record.
  if (typeof paiCrmDetailView === 'function') {
    const previousDetail = paiCrmDetailView;
    paiCrmDetailView = function () {
      if (PAPER_AI.opportunityDetailTab === 'context') PAPER_AI.opportunityDetailTab = 'contacts';
      return previousDetail().replace("paiCrmTab('contacts')\">Contacts</button>", "paiCrmTab('context')\">Context</button>");
    };
  }
  window.paiCrmCellDetails = function (dept, level) {
    const people = matrixPeople().filter(person => person.dept === dept && paperAIMatrixColumn(person.sen) === level);
    paiOpenDrawer({ title: dept + ' · ' + level, subtitle: people.length + ' people in this cell', icon: 'users',
      body: '<section class="pai-drawer-section"><h3>Contacts</h3>' + people.map(person =>
        '<button class="pai-matrix-drawer-person" onclick="paiCrmOpenContact(decodeURIComponent(\'' + safeName(person.name) + '\'))">' +
        avatar(person) + '<span><strong>' + esc(person.name) + '</strong><small>' + esc(person.title) +
        (linkedSet().has(person.name) ? ' · ' + contactState(person.name) : '') + '</small></span></button>').join('') + '</section>' });
  };
  window.paiCrmMatrixCustomize = function (event) {
    const depts = PAPER_AI.crmMatrixDepartmentOrder, levels = ['CxO', 'VP', 'Director', 'Manager', 'Others'];
    const row = (group, key, checked) => '<div class="pai-customize-row"><button class="pai-customize-check-row" role="checkbox" aria-checked="' +
      checked + '" onclick="paiCrmMatrixToggle(\'' + group + '\',decodeURIComponent(\'' + safeName(key) + '\'))">' +
      '<span class="pai-customize-check ' + (checked ? 'on' : '') + '">' + (checked ? ic('check', 'ic xs') : '') +
      '</span><span>' + esc(key) + '</span></button>' +
      (group === 'department' ? '<button aria-label="Move ' + esc(key) + ' left" onclick="paiCrmMatrixMove(decodeURIComponent(\'' +
        safeName(key) + '\'),-1)">' + ic('arrowL', 'ic xs') + '</button><button aria-label="Move ' + esc(key) +
        ' right" onclick="paiCrmMatrixMove(decodeURIComponent(\'' + safeName(key) + '\'),1)">' + ic('arrowR', 'ic xs') + '</button>' : '') + '</div>';
    const markup = '<div class="pai-customize-pop"><div class="pai-customize-head">Customize matrix</div><div class="pai-customize-body">' +
      '<section class="pai-customize-section"><div class="pai-customize-section-head">Departments</div>' +
      depts.map(dept => row('department', dept, !PAPER_AI.crmMatrixHiddenDepartments.has(dept))).join('') + '</section>' +
      '<section class="pai-customize-section"><div class="pai-customize-section-head">Seniority rows</div>' +
      levels.map(level => row('level', level, !PAPER_AI.crmMatrixHiddenLevels.has(level))).join('') + '</section></div></div>';
    popover(event.currentTarget, markup, 300);
  };
  window.paiCrmMatrixToggle = function (group, key) {
    const set = group === 'department' ? PAPER_AI.crmMatrixHiddenDepartments : PAPER_AI.crmMatrixHiddenLevels;
    const total = group === 'department' ? PAPER_AI.crmMatrixDepartmentOrder.length : 5;
    if (!set.has(key) && total - set.size <= 1) return paiToast('Keep at least one column or row visible.');
    set.has(key) ? set.delete(key) : set.add(key);
    closePop(); paiCrmRefresh();
  };
  window.paiCrmMatrixMove = function (key, direction) {
    const order = PAPER_AI.crmMatrixDepartmentOrder, from = order.indexOf(key), to = from + direction;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to], order[from]];
    closePop(); paiCrmRefresh();
  };

  function rolePanel(name) {
    const linked = linkedSet().has(name), recommendation = suggestedRole(name), assigned = roleAssignments()[name] || '';
    return '<section class="pai-crm-context" aria-label="Opportunity contact context"><div class="pai-crm-context-head"><span>' +
      '<strong>' + (linked ? contactState(name) + (crmLinked(name) ? ' contact' : ' · not synced') : 'Not attached to this opportunity') + '</strong>' +
      '<small>' + esc(PAPER_AI.opportunityDetail?.title || '') + '</small></span>' +
      (linked ? '' : '<button class="btn primary sm" onclick="paiCrmAddToOpportunity(decodeURIComponent(\'' + safeName(name) + '\'))">' +
        ic('plus', 'ic xs') + ' Add to opportunity</button>') + '</div>' +
      '<div class="pai-crm-context-role"><label for="paiCrmRoleSelect">Buyer role for this opportunity</label>' +
      '<button type="button" class="pai-control pai-crm-role-trigger" id="paiCrmRoleSelect" aria-haspopup="menu" aria-expanded="false" onclick="paiCrmRoleMenu(event,decodeURIComponent(\'' + safeName(name) + '\'))" onkeydown="if(event.key===\'ArrowDown\'||event.key===\'ArrowUp\'){event.preventDefault();if(this.getAttribute(\'aria-expanded\')!==\'true\')this.click()}">' +
      '<span>' + esc(assigned || 'Not assigned') + '</span>' + ic('chevD', 'ic xs') + '</button>' +
      '<p>' + (assigned ? 'Mapped role. This applies only to this opportunity.' :
        recommendation ? 'Suggested: ' + esc(recommendation) + '. Review before applying; seniority is not the role.' :
        'No role suggested from the available deal context.') + '</p>' +
      (!assigned && recommendation && PAPER_AI.crmRoleConfig.includes(recommendation)
        ? '<button class="btn ghost sm" onclick="paiCrmSetRole(decodeURIComponent(\'' + safeName(name) + '\'),decodeURIComponent(\'' +
          safeName(recommendation) + '\'))">Use ' + esc(recommendation) + ' suggestion</button>' : '') +
      '</div><div class="pai-crm-contact-actions">' +
      '<button class="btn ghost sm" onclick="paiCrmContactAction(event,decodeURIComponent(\'' + safeName(name) + '\'),\'segment\')">' +
      ic('plus', 'ic xs') + ' Add to segment</button>' +
      '<button class="btn ghost sm" onclick="paiCrmContactAction(event,decodeURIComponent(\'' + safeName(name) + '\'),\'campaign\')">' +
      ic('send', 'ic xs') + ' Add to campaign</button></div></section>';
  }
  window.paiCrmRoleMenu = function (event, name) {
    const assigned = roleAssignments()[name] || '';
    popover(event.currentTarget, '<div class="pop-head">Buyer role</div><div role="menu" aria-label="Buyer role for this opportunity">' +
      ['', ...PAPER_AI.crmRoleConfig].map(role => '<button type="button" class="pop-item ' + (assigned === role ? 'on' : '') +
        '" role="menuitemradio" aria-checked="' + (assigned === role) + '" onclick="paiCrmChooseRole(decodeURIComponent(\'' +
        safeName(name) + '\'),decodeURIComponent(\'' + safeName(role) + '\'))">' + esc(role || 'Not assigned') +
        '<span class="rt">' + (assigned === role ? ic('check', 'ic sm') : '') + '</span></button>').join('') + '</div>', 248);
  };
  window.paiCrmChooseRole = function (name, role) {
    closePop();
    paiCrmSetRole(name, role);
    document.getElementById('paiCrmRoleSelect')?.focus({ preventScroll: true });
  };
  window.paiCrmOpenContact = function (name) {
    const person = personByName(name);
    if (!person) return paiToast('This contact is not available.');
    PAPER_AI.externalContact = null;
    if (!PAI_CONTACTS.some(item => item.name === name)) {
      const suggested = PAI_CRM_SUGGESTED.find(item => item.name === name);
      PAPER_AI.externalContact = { ...person, email: '—', phone: '—', score: suggested?.fit ?? person.score ?? null, role: '', activity: 'Not available',
        sourceContactId: 'opportunity:' + name, segment: '—', tags: [], accountName: 'Philips', limitedProfile: true,
        photo: person.photo || paiCrmPhoto(name) || '', location: suggested?.place || person.place || 'Not available' };
    }
    openPaperPersonDrawer(name, 'overview', 'opportunity');
    const drawer = document.querySelector('.pai-contact-sheet');
    if (!drawer) return;
    const tags = drawer.querySelector('.pai-contact-profile-tags');
    if (tags) [...tags.children].forEach(tag => {
      if (tag.textContent.trim() === (person.role || '')) tag.remove();
    });
    const body = drawer.querySelector('.pai-contact-sheet-body');
    if (body) body.insertAdjacentHTML('afterbegin', rolePanel(name));
  };
  const standardContactSetView = paperAIContactSetView;
  paperAIContactSetView = function (name, view, button) {
    standardContactSetView(name, view, button);
    const body = document.querySelector('.pai-contact-sheet-body');
    if (body?.dataset.context === 'opportunity') body.insertAdjacentHTML('afterbegin', rolePanel(name));
  };
  window.paiCrmAddToOpportunity = function (name, inline = false) {
    if (!personByName(name)) return paiToast('This contact is not available.');
    if (linkedSet().has(name)) return;
    linkedSet().add(name);
    saveOpportunityPeople();
    const root = document.querySelector('.pai-crm-v2');
    if (root) {
      // Retain existing nodes: drawer dismissal still returns to its original trigger.
      const preview = document.createElement('div');
      preview.innerHTML = committeeMarkup();
      root.querySelector('.pai-crm-v2-summary').innerHTML = preview.querySelector('.pai-crm-v2-summary').innerHTML;
      const updatedPeople = new Map([...preview.querySelectorAll('[data-contact]')].map(item => [item.dataset.contact, item]));
      // Adding an anchor may change nearby recommendations too. Update every visible
      // state while retaining the actual contact buttons used for drawer focus return.
      root.querySelectorAll('[data-contact]').forEach(current => {
        const updated = updatedPeople.get(current.dataset.contact);
        if (!updated) return;
        const button = current.querySelector('button'), next = updated.querySelector('button');
        current.className = updated.className;
        button.className = next.className;
        button.title = next.title;
        button.setAttribute('aria-label', next.getAttribute('aria-label'));
        button.innerHTML = next.innerHTML;
        current.querySelector('.pai-crm-quick-add')?.remove();
        const addButton = updated.querySelector('.pai-crm-quick-add');
        if (addButton) current.insertAdjacentHTML('beforeend', addButton.outerHTML);
        if (inline && current.dataset.contact === name) button.focus({ preventScroll: true });
      });
      if (isPotential()) {
        const tab = [...(document.querySelector('.pai-opp-detail-tabs')?.querySelectorAll('button') || [])].find(button => button.textContent.includes('Buyer committee'));
        const count = tab?.querySelector('.n');
        if (count) count.textContent = linkedSet().size;
      }
    }
    if (!inline) {
      const panel = document.querySelector('.pai-crm-context');
      if (panel) {
        panel.outerHTML = rolePanel(name);
        document.getElementById('paiCrmRoleSelect')?.focus({ preventScroll: true });
      }
    }
    paiToast(name + ' mapped to this opportunity in the prototype. No external sync occurred.');
  };
  window.paiCrmSetRole = function (name, role) {
    if (role && !PAPER_AI.crmRoleConfig.includes(role)) return;
    if (!isPotential()) {
      const state=paiCrmState(),roles=['Economic Buyer','Decision Maker','Champion','Executive Sponsor','Evaluator','Influencer'];
      const existing=Object.keys(state.mapped).find(cell=>state.mapped[cell]===name);
      const row=existing?existing.split('-')[0]:Math.max(0,['C-Suite','VP','Director','Manager'].indexOf(personByName(name)?.sen));
      const col=roles.indexOf(role),cell=row+'-'+col;
      if(role&&col<0)return paiToast('This role is not available in the committee map.');
      if(role&&state.mapped[cell]&&state.mapped[cell]!==name)return paiToast('That committee position is occupied. Choose an empty position in the map.');
      if(existing)delete state.mapped[existing];
      if(role){state.mapped[cell]=name;state.pool=state.pool.filter(item=>item!==name)}
      else if(!state.pool.includes(name))state.pool.push(name);
      PAPER_AI.crmOpportunityRoles[opportunityKey()]=roleAssignments();
      storedMaps[opportunityKey()]={...state.mapped};
      try{localStorage.setItem(MAP_STORAGE,JSON.stringify(storedMaps));}catch(_){}
    } else if (role) roleAssignments()[name] = role; else delete roleAssignments()[name];
    saveOpportunityPeople();
    paiCrmRefresh();
    const panel = document.querySelector('.pai-crm-context');
    if (panel) panel.outerHTML = rolePanel(name);
    paiToast(role ? name + ' marked ' + role + ' for this opportunity.' : 'Opportunity buyer role cleared.');
  };
  window.paiCrmContactAction = function (event, name, type) {
    const choices = type === 'segment'
      ? S.pSegments.filter(segment => segment.segmentKind !== 'Account').map(segment => segment.name)
      : ['Pricing follow-up', 'Enterprise nurture', 'Visitor follow-up'];
    popover(event.currentTarget, '<div class="pop-head">Add ' + esc(name) + ' to ' + type + '</div>' +
      choices.map(choice => '<button class="pop-item" onclick="paiCrmChooseContactAction(decodeURIComponent(\'' +
        safeName(name) + '\'),\'' + type + '\',decodeURIComponent(\'' + safeName(choice) + '\'))">' +
        ic(type === 'segment' ? 'users' : 'send', 'ic xs') + ' ' + esc(choice) + '</button>').join('') +
      '<div class="pai-customize-footer">Prototype selection only; no CRM or campaign sync.</div>', 250);
  };
  window.paiCrmChooseContactAction = function (name, type, choice) {
    closePop();
    const key = type === 'segment' ? 'crmContactSegments' : 'crmContactCampaigns';
    PAPER_AI[key] = PAPER_AI[key] || {};
    PAPER_AI[key][name] = choice;
    paiToast(name + ' staged for ' + choice + '. No external sync or outreach occurred.');
  };

  const standardDrawer = openPaperPersonDrawer;
  openPaperPersonDrawer = function (name, view, context) {
    standardDrawer(name, view, context);
    if (context === 'opportunity') return;
    const person = paperAIContactPerson(name, context || '');
    const tags = document.querySelector('.pai-contact-profile-tags');
    if (tags && person.role) [...tags.children].forEach(tag => { if (tag.textContent.trim() === person.role) tag.remove(); });
  };
  paperAIContactCard = function (person) {
    const safe = safeName(person.name);
    const priority = (person.tags || []).includes('Priority') ? paiBadge('Priority') : '';
    const verified = person.verified !== false && /^[^@\s*]+@[^@\s]+\.[^@\s]+$/.test(person.email || '');
    return '<article class="pai2-contact"><img class="pai-avatar" src="' + esc(person.photo) + '" alt="' + esc(person.name) +
      '"><div class="pai-contact-copy"><div class="pai-contact-name"><button onclick="openPaperPersonDrawer(decodeURIComponent(\'' +
      safe + '\'))">' + esc(person.name) + '</button></div><div class="pai-contact-title">' + esc(person.title) +
      '</div><div class="pai-contact-meta"><span class="score good">ICP ' + person.score + '%</span>' + priority +
      '<span>' + esc(person.sen) + '</span><span>·</span><span>' + esc(person.segment) + '</span></div></div>' +
      '<div class="pai-contact-actions"><button class="pai-icon-btn pai-linkedin-action" aria-label="Open ' + esc(person.name) +
      ' on LinkedIn" title="Open ' + esc(person.name) + ' on LinkedIn" onclick="paiToast(\'A verified LinkedIn profile URL is not attached to this record.\')">in</button>' +
      paiIconButton('sparkle', 'Generate message for ' + person.name,
        'paperAIGenerateMessage(decodeURIComponent(\'' + safe + '\'))') +
      paiIconButton('send', 'Add ' + person.name + ' to sequence', "paiToast('Sequence picker opened.')") +
      paiIconButton('more', 'More actions for ' + person.name,
        'paperAIContactActions(event,decodeURIComponent(\'' + safe + '\'))') + '</div>' +
      '<div class="pai-contact-details"><span class="pai-contact-line">' + ic('mail', 'ic sm') +
      '<span>' + esc(person.email) + '</span>' + (verified ? '<span class="pai-verified">' + ic('check', 'ic xs') + ' Verified</span>' : '') + '</span><span class="pai-contact-line">' + ic('phone', 'ic sm') +
      '<span>' + esc(person.phone) + '</span></span><span class="pai-last">Last activity ' +
      esc(person.activity) + '</span></div></article>';
  };

  /* CRM field visibility and order reuse the existing customize-row interaction grammar. */
  const standardOverview = paperAICRMOpportunityOverview;
  paperAICRMOpportunityOverview = function (detail) {
    const root = document.createElement('div');
    root.innerHTML = standardOverview(detail);
    const panel = root.querySelector('.pai-crm-detail-fields') ||
      [...root.querySelectorAll('.pai-opp-panel')].find(item => item.querySelector('h2')?.textContent === 'CRM fields');
    if (!panel) return root.innerHTML;
    const grids = [...panel.querySelectorAll('.pai-crm-field-grid, .pai-opp-crm-fields')];
    const fields = grids.flatMap(grid => [...grid.children].map(item => ({
      label: item.querySelector('small')?.textContent.trim() || '',
      markup: item.outerHTML
    }))).filter(field => field.label);
    if (!fields.length) return root.innerHTML;
    const prefs = PAPER_AI.crmFieldPreferences;
    fields.forEach(field => { if (!prefs.order.includes(field.label)) prefs.order.push(field.label); });
    if (!prefs.initialized) {
      const initiallyHidden = grids.slice(1).flatMap(grid => [...grid.children].map(item => item.querySelector('small')?.textContent.trim())).filter(Boolean);
      prefs.hidden = [...new Set([...(prefs.hidden || []), ...initiallyHidden])];
      prefs.initialized = true;
    }
    const visible = prefs.order.filter(label => !prefs.hidden.includes(label));
    const fieldMap = new Map(fields.map(field => [field.label, field.markup]));
    grids[0].innerHTML = visible.map(label => fieldMap.get(label) || '').join('');
    grids.slice(1).forEach(grid => grid.remove());
    panel.querySelector('.pai-crm-more')?.remove();
    const header = panel.querySelector('header');
    if (header) header.insertAdjacentHTML('beforeend',
      '<button class="pai-crm-field-settings" aria-label="Configure visible CRM fields" title="Configure CRM fields" onclick="paiCrmFieldSettings(event)">' +
      ic('settings', 'ic xs') + '</button>');
    const threading = [...root.querySelectorAll('.pai-crm-health-grid span')].find(item => /roles engaged/.test(item.textContent));
    if (threading) threading.textContent = [...linkedSet()].filter(crmLinked).length + ' CRM-linked · ' + (linkedSet().size - [...linkedSet()].filter(crmLinked).length) + ' added locally · ' + Object.keys(roleAssignments()).length + ' roles assigned';
    return root.innerHTML;
  };
  window.paiCrmFieldSettings = function (event) {
    const prefs = PAPER_AI.crmFieldPreferences;
    const rows = prefs.order.map((label, index) => {
      const on = !prefs.hidden.includes(label);
      return '<div class="pai-customize-row"><span class="pai-customize-grip" aria-hidden="true">' + ic('list', 'ic xs') + '</span>' +
        '<button class="pai-customize-check-row" role="checkbox" aria-checked="' + on +
        '" onclick="paiCrmFieldToggle(decodeURIComponent(\'' + safeName(label) + '\'))">' +
        '<span class="pai-customize-check ' + (on ? 'on' : '') + '">' + (on ? ic('check', 'ic xs') : '') +
        '</span><span>' + esc(label) + '</span></button>' +
        '<button aria-label="Move ' + esc(label) + ' up" onclick="paiCrmFieldMove(decodeURIComponent(\'' +
        safeName(label) + '\'),-1)"><span aria-hidden="true">↑</span></button>' +
        '<button aria-label="Move ' + esc(label) + ' down" onclick="paiCrmFieldMove(decodeURIComponent(\'' +
        safeName(label) + '\'),1)"><span aria-hidden="true">↓</span></button></div>';
    }).join('');
    popover(event.currentTarget, '<div class="pai-customize-pop pai-crm-field-menu"><div class="pai-customize-head">CRM fields</div>' +
      '<div class="pai-customize-body"><section class="pai-customize-section">' + rows +
      '</section></div><div class="pai-customize-footer">Choose fields and use arrows to reorder.</div></div>', 300);
  };
  function saveFields() {
    const prefs = PAPER_AI.crmFieldPreferences;
    try { localStorage.setItem(FIELD_STORAGE, JSON.stringify({ order: prefs.order, hidden: prefs.hidden })); } catch (_) {}
  }
  window.paiCrmFieldToggle = function (label) {
    const prefs = PAPER_AI.crmFieldPreferences;
    if (prefs.hidden.includes(label)) prefs.hidden = prefs.hidden.filter(value => value !== label);
    else if (prefs.order.filter(value => !prefs.hidden.includes(value)).length > 1) prefs.hidden.push(label);
    else return paiToast('Keep at least one CRM field visible.');
    saveFields(); closePop(); paiCrmRefresh();
  };
  window.paiCrmFieldMove = function (label, direction) {
    const order = PAPER_AI.crmFieldPreferences.order, from = order.indexOf(label), to = from + direction;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to], order[from]];
    saveFields(); closePop(); paiCrmRefresh();
  };

})();
