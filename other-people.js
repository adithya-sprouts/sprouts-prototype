/* Account-scoped discovery. Stripe is the first-save prototype scenario. */
(() => {
  const stripe = 'Stripe';
  const storageKey = 'sprouts-stripe-contact-saves-v1';
  const fields = [
    ['sen', 'Seniority', 'trend'], ['title', 'Job title', 'briefcase'],
    ['location', 'Location', 'mappin'], ['dept', 'Department', 'users']
  ];
  const rank = ['C-level', 'VP', 'Director'];
  const fixtures = [
    ['sara', 'Sara Klein', 'Chief Marketing Officer', 'C-level', 'Marketing', 'San Francisco', 'United States', 'claire-donovan'],
    ['mia', 'Mia Bennett', 'Chief Operating Officer', 'C-level', 'Operations', 'London', 'United Kingdom', 'sofia-duarte'],
    ['daniel', 'Daniel Brooks', 'VP, Revenue Operations', 'VP', 'Revenue Operations', 'San Francisco', 'United States', 'daniel-cohen'],
    ['leila', 'Leila Morgan', 'VP, Product Marketing', 'VP', 'Marketing', 'New York', 'United States', 'divya-menon'],
    ['owen', 'Owen Park', 'VP, Engineering', 'VP', 'Engineering', 'Dublin', 'Ireland', 'arun-nair'],
    ['nina', 'Nina Shah', 'Director, Revenue Operations', 'Director', 'Revenue Operations', 'London', 'United Kingdom', 'priya-sharma'],
    ['maya', 'Maya Lewis', 'Director, Demand Generation', 'Director', 'Marketing', 'San Francisco', 'United States', 'hannah-berg'],
    ['eli', 'Eli Torres', 'Director, Platform Engineering', 'Director', 'Engineering', 'Dublin', 'Ireland', 'marco-ferrari'],
    ['ava', 'Ava Kim', 'Director, Commercial Operations', 'Director', 'Operations', 'New York', 'United States', 'hana-sato'],
    ['theo', 'Theo Miller', 'Director, Partnerships', 'Director', 'Partnerships', 'London', 'United Kingdom', 'tom-fletcher'],
    ['manager', 'Jules Rivera', 'Marketing Manager', 'Manager', 'Marketing', 'New York', 'United States', 'elena-vasquez'],
    ['former', 'Riley James', 'VP, Marketing', 'VP', 'Marketing', 'London', 'United Kingdom', 'rebecca-hall', false]
  ].map(([key,name,title,sen,dept,city,country,photo,current=true]) => ({
    key,name,title,sen,dept,city,country,location:city+', '+country,photo:'assets/avatars/'+photo+'.png',current
  }));
  const stripePeople = fixtures.filter(p => p.current && rank.includes(p.sen))
    .sort((a,b) => rank.indexOf(a.sen)-rank.indexOf(b.sen));
  let stored = [];
  try { stored = JSON.parse(sessionStorage.getItem(storageKey) || '[]'); } catch {}
  const savedKeys = new Set(Array.isArray(stored) ? stored : []);
  const selected = Object.fromEntries(fields.map(([key]) => [key,new Set()]));
  let opened = null;
  let sourceRows = [];
  const icon = name => paiContactLucide(name);
  const logos = {
    Stripe: 'assets/company-stripe.png',
    Philips: 'assets/companies/philips.png'
  };
  const companyMark = name => `<span class="logo-tile other-people-logo" aria-hidden="true"><img src="${logos[name]}" alt=""></span>`;
  function emptyState(title, description, action = '') {
    return `<div class="other-people-empty">
      <img src="assets/account-intelligence/contacts-search-empty-v1.png" alt="" class="other-people-art">
      <div><h3>${title}</h3><p>${description}</p></div>${action}
    </div>`;
  }
  const philipsLevel = p => {
    if (/president|^s?v\.?p\b|vice president/i.test(p.title)) return 'VP';
    if (/chief|^ceo\b/i.test(p.title)) return 'C-level';
    return /director/i.test(p.title) ? 'Director' : '';
  };
  const philipsPeople = () => PhilipsPeople.other().map(p => ({...p,key:p.name,sen:philipsLevel(p)}))
    .filter(p => rank.includes(p.sen)).sort((a,b) => rank.indexOf(a.sen)-rank.indexOf(b.sen));
  const stripeSaved = () => stripePeople.filter(p => savedKeys.has(p.key));
  const available = name => name === stripe ? stripePeople.filter(p => !savedKeys.has(p.key)) : philipsPeople();

  function registerProspect(person) {
    const account = ACCTS.find(a => a.domain === 'stripe.com');
    if (!account || !person) return false;
    if (CONTACTS.some(p => p.acct === account.id && p.name === person.name)) return true;
    CONTACTS.push({
      id:_cid++, acct:account.id, name:person.name, title:person.title, seniority:person.sen,
      dept:person.dept, subdept:person.dept, city:person.city, country:person.country,
      state:'—', phone:'—', email:'—', verified:false, color:'#635BFF', photo:person.photo
    });
    if (account._p) account._p.contactsN = contactsFor([account]).length;
    return true;
  }
  stripeSaved().forEach(registerProspect);
  window.addStripeDiscoveryProspect = key => registerProspect(stripePeople.find(p => p.key === key));

  function personRow(p, state) {
    const initials = p.name.split(/\s+/).slice(0,2).map(word => word[0]).join('');
    const avatar = p.photo ? `<img class="pai-avatar" src="${esc(p.photo)}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false">` : '';
    return `<article class="other-person-row">
      ${avatar}<span class="pai-avatar other-person-initials" aria-hidden="true" ${avatar?'hidden':''}>${esc(initials)}</span>
      <div class="pai-contact-copy"><div class="other-person-identity"><strong>${esc(p.name)}</strong><span class="pai-contact-title">${esc(p.title)}</span></div>
        <span class="other-person-meta"><span>${esc(p.dept || 'Department unavailable')}</span><span>${icon('mappin')} ${esc(p.location || 'Location unavailable')}</span></span>
      </div>
      ${state === 'saved' ? `<span class="pai-badge green">${icon('check')} Saved</span>` : state === 'candidate' ? `<button type="button" class="btn ghost sm" data-other-save="${esc(p.key)}" aria-label="Save ${esc(p.name)}">Save</button>` : ''}
    </article>`;
  }
  const browseButton = (name) => `<button class="btn ghost sm other-people-browse" type="button" data-other-open="${esc(name)}">Other people ${icon('chevR')}</button>`;
  function preview(name, people, action = browseButton(name)) {
    if (!people.length) return '';
    return `<section class="pai-panel other-people-panel" aria-labelledby="other-people-heading">
      <header class="pai-toolbar other-people-toolbar"><div class="pai-section-title">${companyMark(name)}<h3 id="other-people-heading">Other people at ${esc(name)}</h3><span aria-label="${people.length} people">${people.length}</span></div>${action}</header>
      <div>${people.slice(0,3).map(p => personRow(p,'candidate')).join('')}</div>
    </section>`;
  }
  const originalGeneric = paperAIGenericBody;
  paperAIGenericBody = function(account) {
    if (account.name !== stripe || PAPER_AI.genericCompanyTab !== 'people' || window.accountSurface?.restricted) return originalGeneric(account);
    const saved = stripeSaved(), people = available(stripe);
    return `<div class="other-people-page pai2-contacts-page">
      <section class="${saved.length ? 'pai-panel other-people-panel' : 'other-people-panel other-people-panel-empty'}" aria-labelledby="stripe-saved-title">
        <header class="pai-toolbar other-people-toolbar"><div class="pai-section-title"><h3 id="stripe-saved-title" tabindex="-1">Saved contacts</h3><span>${saved.length}</span></div>${saved.length && people.length ? browseButton(stripe) : ''}</header>
        ${saved.length ? saved.map(p => personRow(p)).join('') : emptyState('No saved contacts yet','Save a contact from Stripe to get started.',browseButton(stripe))}
      </section>
      ${saved.length ? '' : preview(stripe,people,'')}
    </div>`;
  };
  const originalPeople = paperAIPeople;
  paperAIPeople = function(...args) {
    const html = originalPeople(...args);
    if (!window.PhilipsPeople?.isActive() || PAPER_AI.people !== 'contacts') return html;
    const root = document.createElement('div');
    root.innerHTML = html;
    const contacts = root.querySelector('.ph-people-update');
    if (!contacts) return html;
    const people = available('Philips');
    if (!PhilipsPeople.saved().length) contacts.insertAdjacentHTML('beforeend',preview('Philips',people));
    else if (people.length) {
      const toolbar = root.querySelector('.ph-contact-actions') || root.querySelector('.pai2-contact-toolbar');
      toolbar?.insertAdjacentHTML('beforeend',browseButton('Philips'));
    }
    return root.innerHTML;
  };

  const drawer = () => document.querySelector('.other-people-drawer');
  const wasSaved = person => opened === stripe ? savedKeys.has(person.key) : PhilipsPeople.saved().some(p => p.name === person.name);
  function updateResults() {
    const sheet = drawer();
    if (!sheet) return;
    const results = sourceRows.filter(p => fields.every(([key]) => !selected[key].size || selected[key].has(p[key])));
    sheet.querySelector('[data-other-count]').textContent = results.length + (results.length === 1 ? ' person' : ' people');
    sheet.querySelector('[data-other-clear]').hidden = !results.length || !fields.some(([key]) => selected[key].size);
    const list = sheet.querySelector('[data-other-results]');
    list.classList.toggle('pai-suggested-list', !!results.length);
    list.innerHTML = results.length ? results.map(p => personRow(p,wasSaved(p)?'saved':'candidate')).join('')
      : emptyState('No people match these filters','Clear your filters to see more people.','<button class="btn ghost sm" type="button" data-other-reset>Clear filters</button>');
    fields.forEach(([key,label]) => {
      const trigger = sheet.querySelector(`[data-other-filter="${key}"]`);
      trigger.classList.toggle('on', !!selected[key].size);
      trigger.querySelector('[data-other-filter-count]').textContent = selected[key].size || '';
      trigger.setAttribute('aria-label', label + (selected[key].size ? `, ${selected[key].size} selected` : ''));
    });
  }
  function open(name) {
    opened = name;
    sourceRows = available(name);
    Object.values(selected).forEach(set => set.clear());
    paiOpenDrawer({
      title:'Other people at '+name, subtitle:'Save contacts to Prospects.', icon:'users',
      body:`<div class="other-people-filters" aria-label="People filters">${fields.map(([key,label,mark]) =>
        `<button type="button" class="pai-control" data-other-filter="${key}" aria-haspopup="dialog" aria-expanded="false">${icon(mark)} ${label}<span data-other-filter-count></span>${icon('chevD')}</button>`).join('')}</div>
        <div class="other-people-summary"><span role="status" data-other-count></span><button type="button" class="btn ghost sm" data-other-clear data-other-reset hidden>Clear filters</button></div>
        <div class="pai-suggested-list" data-other-results></div><span class="other-people-sr" role="status" data-other-feedback></span>`
    });
    const sheet = document.querySelector('#overlays .pai-drawer');
    sheet.classList.add('other-people-drawer');
    sheet.querySelector('[data-drawer-icon]').outerHTML = companyMark(name);
    const close = sheet.querySelector('button[aria-label="Close"]');
    if (close) close.innerHTML = icon('x');
    updateResults();
  }
  function optionRows(key, query = '') {
    return [...new Set(sourceRows.map(p => p[key]).filter(Boolean))]
      .filter(value => value.toLowerCase().includes(query.trim().toLowerCase()))
      .map(value => {
        const checked = selected[key].has(value);
        return `<button type="button" class="pop-item ${checked?'on':''}" role="checkbox" aria-checked="${checked}" data-other-value="${esc(value)}"><span class="ph-option-label">${esc(value)}</span><span class="rt"><span class="cbox ${checked?'on':''}" aria-hidden="true">${checked?icon('check'):''}</span></span></button>`;
      }).join('') || '<p class="fr-empty">No matching options.</p>';
  }
  function filterMenu(trigger) {
    const key = trigger.dataset.otherFilter;
    const [,label,mark] = fields.find(([field]) => field === key);
    popover(trigger,`<div role="dialog" aria-label="${label} options" data-other-options="${key}"><div class="pop-head">${icon(mark)} ${label}</div>
      <label class="pop-search">${icon('search')}<input aria-label="Search ${label.toLowerCase()} options" placeholder="Search options"></label>
      <div class="ph-options" data-other-values>${optionRows(key)}</div><div class="pop-div"></div>
      <div class="ph-menu-footer"><span>Match any selected</span><button type="button" class="btn ghost sm" data-other-done>Done</button></div></div>`,248);
    const menu = document.querySelector('#popRoot .pop');
    menu?.classList.add('ph-filter-menu','other-people-menu');
    requestAnimationFrame(async () => {
      if (!menu?.isConnected) return;
      await Promise.allSettled(menu.getAnimations().map(animation => animation.finished));
      if (menu.isConnected && popAnchor === trigger && document.activeElement === document.body) {
        menu.querySelector('input')?.focus({preventScroll:true});
      }
    });
  }
  function save(name,key,inDrawer) {
    const person = available(name).find(p => p.key === key);
    if (!person) return;
    if (name === stripe) {
      if (!registerProspect(person)) return;
      savedKeys.add(key);
      try { sessionStorage.setItem(storageKey,JSON.stringify([...savedKeys])); } catch {}
      if (window.top !== window) window.top.addStripeDiscoveryProspect?.(key);
      renderPaperAIPage();
      if (!inDrawer) paiToast(person.name+' saved to Prospects.');
    } else PhilipsPeople.add(person.name,{keepContext:inDrawer});
    if (inDrawer && drawer()) {
      const oldButton = drawer().querySelector(`[data-other-save="${CSS.escape(key)}"]`);
      const index = [...drawer().querySelectorAll('[data-other-save]')].indexOf(oldButton);
      updateResults();
      drawer().querySelector('[data-other-feedback]').textContent = person.name+' saved to Prospects.';
      const buttons = drawer().querySelectorAll('[data-other-save]');
      (buttons[Math.max(0,Math.min(index,buttons.length-1))] || drawer().querySelector('[aria-label="Close"]'))?.focus({preventScroll:true});
      document.dispatchEvent(new Event('other-people:saved'));
    } else if (name === stripe) document.querySelector('#stripe-saved-title')?.focus({preventScroll:true});
  }

  document.addEventListener('input', event => {
    const menu = event.target.closest('[data-other-options]');
    if (menu) menu.querySelector('[data-other-values]').innerHTML = optionRows(menu.dataset.otherOptions,event.target.value);
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.otherOpen) open(button.dataset.otherOpen);
    else if (button.dataset.otherFilter) filterMenu(button);
    else if (button.hasAttribute('data-other-reset')) {
      Object.values(selected).forEach(set => set.clear());
      updateResults();
      if (button.hidden || !button.isConnected) drawer()?.querySelector('[data-other-filter]')?.focus();
    } else if (button.hasAttribute('data-other-done')) {
      const trigger = popAnchor;
      closePop(true);
      trigger?.focus();
    } else if (button.dataset.otherValue) {
      const key = button.closest('[data-other-options]').dataset.otherOptions;
      const value = button.dataset.otherValue, set = selected[key];
      set.has(value) ? set.delete(value) : set.add(value);
      const on = set.has(value);
      button.setAttribute('aria-checked',String(on));
      button.classList.toggle('on',on);
      const checkbox = button.querySelector('.cbox');
      checkbox.classList.toggle('on',on);
      checkbox.innerHTML = on ? icon('check') : '';
      updateResults();
    } else if (button.dataset.otherSave) {
      const inDrawer = !!button.closest('.other-people-drawer');
      save(inDrawer ? opened : document.documentElement.dataset.account,button.dataset.otherSave,inDrawer);
    }
  });
  window.addEventListener('keydown', event => {
    const sheet = drawer();
    if (!sheet) return;
    const options = document.querySelector('[data-other-options]');
    if (event.key === 'Escape' && !options) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closePaperAIOverlay(event);
      return;
    }
    if (!options || !['Escape','Tab'].includes(event.key)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') {
      const trigger = drawer()?.querySelector(`[data-other-filter="${options.dataset.otherOptions}"]`);
      closePop(true);
      requestAnimationFrame(() => trigger?.focus({preventScroll:true}));
      return;
    }
    const controls = [...options.querySelectorAll('input, button:not([disabled])')];
    const index = controls.indexOf(document.activeElement);
    const direction = event.shiftKey ? -1 : 1;
    controls[(index + direction + controls.length) % controls.length]?.focus();
  },true);
})();
