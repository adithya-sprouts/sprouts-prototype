/* Bounded local navigation. The live Savant/composer and GS DOM stay mounted.
   Prospects reuses the copied prototype's res-head/seg/tablecard anatomy; no
   production runtime, account migration or external service is invoked. */
(function (root) {
  'use strict';
  const routes = new Set(['global-search', 'prospects']);
  function intent(text) {
    const match = /^(?:(?:can|could|would) you\s+|please\s+)*(?:take me(?: back)? to|go(?: back)? to|navigate(?: me)? to|open|show me|back to|return(?: me)? to)\s+(?:the\s+)?(prospects|global search)(?:\s+(?:page|screen|view))?[.!?]*$/i.exec(String(text || '').trim());
    return match ? { kind: 'navigation', destination: match[1].toLowerCase().replace(' ', '-') } : null;
  }
  function lists(value) {
    return (Array.isArray(value) ? value : []).filter(item => item && typeof item.id === 'string' && typeof item.name === 'string' && ['ai-bay-area', 'frontier-llm'].includes(item.snapshot?.key)).map(item => ({
      id: item.id, name: item.name, snapshot: { key: item.snapshot.key, count: item.snapshot.key === 'frontier-llm' ? 8 : 24, query: String(item.snapshot.query || '') }
    }));
  }
  if (typeof module === 'object' && module.exports) { module.exports = { intent, lists }; return; }
  const doc = root.document;
  if (!doc) return;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => typeof SavantLucide === 'object' ? SavantLucide[name] || '' : '';
  const avatar = record => `<span class="studio-person-avatar" aria-hidden="true">${record.photo ? `<img src="./assets/avatars/${escape(record.photo)}.png" alt="">` : escape(String(record.name || '').trim().split(/\s+/).map(part => part[0]).slice(0, 2).join(''))}</span>`;
  const app = doc.querySelector('#app'), search = doc.querySelector('main#content');
  if (app && search && root.parent !== root) {
    // Parking the real GS node (rather than cloning its HTML) keeps its inputs,
    // listeners, selection, open record and scroll positions intact.
    const surface = doc.createElement('main');
    surface.id = 'studio-prospects-content'; surface.hidden = true;
    surface.setAttribute('aria-label', 'Prospects');
    search.after(surface);
    let route = 'global-search', tab = 'accounts', saved = [], selectedList = null, query = '', signature = '';
    const nav = doc.querySelector('#nav');
    const navButtons = [...(nav?.querySelectorAll('button') || [])];
    if (nav) nav.inert = false;
    navButtons.forEach(button => {
      const target = button.title === 'Global Search' ? 'global-search' : button.title === 'Prospects' ? 'prospects' : null;
      if (target) button.dataset.workspaceRoute = target;
      else button.inert = true;
    });
    const memorySettings=doc.createElement('button');
    memorySettings.type='button';memorySettings.className='nv-item';memorySettings.title='Settings';
    memorySettings.innerHTML='<svg class="ic" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\n<path d="M20 7.49995L12 3L4 7.49992V16.5002L12 20.9999L20 16.4999V7.49995Z" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="round"/>\n<path d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="round"/>\n</svg>\n<span class="nv-label">Settings</span>';
    memorySettings.addEventListener('click',()=>root.parent.postMessage({type:'savant-memory-settings'},root.location.origin));
    doc.querySelector('.nv-utility')?.append(memorySettings);
    const announce = () => root.parent.postMessage({type:'savant-preview-workspace',route},root.location.origin);
    function syncNav() {
      let active;
      navButtons.forEach(button => {
        if (!button.dataset.workspaceRoute) return;
        const on = button.dataset.workspaceRoute === route;
        button.classList.toggle('active',on);
        if (on) { button.setAttribute('aria-current','page'); active = button; }
        else button.removeAttribute('aria-current');
      });
      const indicator = nav?.querySelector('.nv-motion-selected');
      if (indicator && active) {
        const rect = active.getBoundingClientRect(), outer = nav.getBoundingClientRect();
        Object.assign(indicator.style,{left:(rect.left-outer.left)+'px',top:(rect.top-outer.top)+'px',width:rect.width+'px',height:rect.height+'px'});
      }
    }
    function records() {
      const list = saved.find(item => item.id === selectedList);
      return list ? root.SavantSearchScene?.recordsFor?.(list.snapshot.key) || [] : [];
    }
    function renderBody() {
      const body = surface.querySelector('.res-body');
      if (!body) return;
      const list = saved.find(item => item.id === selectedList);
      const rows = records().filter(record => [record.name,record.title,record.company,record.location].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
      if (tab === 'contacts' && list) {
        body.innerHTML = `<div class="studio-prospect-list-scope"><button type="button" data-prospect-action="lists">${icon('chevron-left')}Saved lists</button><span>${escape(list.name)}</span><span class="num">${list.snapshot.count} contacts</span></div><div class="tablecard"><div class="tscroll" tabindex="0" aria-label="Saved contact list"><table class="grid"><thead><tr><th scope="col">CONTACT</th><th scope="col">JOB TITLE</th><th scope="col">COMPANY</th><th scope="col">LOCATION</th></tr></thead><tbody>${rows.length ? rows.map(record => `<tr><td><span class="studio-prospect-contact">${avatar(record)}<span>${escape(record.name)}</span></span></td><td>${escape(record.title)}</td><td>${escape(record.company)}</td><td>${escape(record.location)}</td></tr>`).join('') : '<tr><td colspan="4" class="studio-prospect-no-match">No contacts match this search.</td></tr>'}</tbody></table></div><div class="tfoot"><span>${rows.length} of ${list.snapshot.count} contacts</span><span>Sample contacts</span></div></div>`;
      } else if (tab === 'contacts' && saved.length) {
        const matches = saved.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase()));
        body.innerHTML = `<section class="studio-prospect-lists" aria-labelledby="studio-prospect-lists-title"><h2 id="studio-prospect-lists-title">Saved lists</h2>${matches.length ? matches.map(item => `<button type="button" data-prospect-list="${escape(item.id)}"><span class="studio-prospect-list-icon" aria-hidden="true">${icon('list')}</span><span><strong>${escape(item.name)}</strong><small>${item.snapshot.count} contacts</small></span>${icon('chevron-right')}</button>`).join('') : '<p>No lists match this search.</p>'}</section>`;
      } else {
        body.innerHTML = `<div class="studio-prospect-empty"><span aria-hidden="true">${icon(tab === 'contacts' ? 'user-round' : 'building-2')}</span><h2>No ${tab} yet</h2><p>${tab === 'contacts' ? 'Save a contact list from your search to find it here.' : 'Your saved accounts will appear here.'}</p><button type="button" class="btn ghost sm" data-workspace-route="global-search">Return to Global Search${icon('chevron-right')}</button></div>`;
      }
    }
    function render() {
      surface.innerHTML = `<div class="viewwrap prospects-view"><div class="res-head"><div class="crumb"><h1 class="ent" id="studio-prospects-title" tabindex="-1">${icon('user-round')}Prospects</h1>${icon('chevron-right')}<span class="qchip" aria-current="page"><span class="qtxt">${tab === 'contacts' ? 'Contacts' : 'Accounts'}</span></span></div><span class="rh-sp"></span><button class="btn ghost sm studio-workspace-return" type="button" data-workspace-route="global-search">${icon('chevron-left')}Global Search</button></div><div class="res-tools"><nav class="seg" aria-label="Prospect views">${[['accounts','Accounts','building-2'],['contacts','Contacts','user-round']].map(([key,label,glyph]) => `<button type="button" data-prospect-view="${key}" class="${tab === key ? 'on' : ''}" ${tab === key ? 'aria-current="page"' : ''}>${icon(glyph)}${label}</button>`).join('')}</nav><span class="sp"></span>${tab === 'contacts' && saved.length ? `<label class="psearch">${icon('search')}<input type="search" aria-label="Search ${selectedList ? 'saved contacts' : 'saved lists'}" placeholder="Search ${selectedList ? 'contacts' : 'lists'}" value="${escape(query)}"></label>` : ''}</div><div class="res-body"></div></div>`;
      renderBody();
    }
    function setLists(next) {
      const normalized = lists(next), nextSignature = JSON.stringify(normalized);
      if (signature === nextSignature) return;
      signature = nextSignature; saved = normalized;
      if (!saved.some(item => item.id === selectedList)) selectedList = null;
      if (route === 'prospects') render();
    }
    function navigate(next, options = {}) {
      if (!routes.has(next)) return false;
      setLists(options.lists === undefined ? saved : options.lists);
      if (route === next) return true;
      route = next; search.hidden = route !== 'global-search'; surface.hidden = route !== 'prospects';
      app.dataset.workspace = route;
      if (route === 'prospects') render();
      syncNav();
      if (options.focus !== false) {
        const target = route === 'prospects' ? surface.querySelector('#studio-prospects-title') : search.querySelector('.crumb .ent');
        if (target) { target.tabIndex = -1; target.focus({preventScroll:true}); }
      }
      announce(); return true;
    }
    doc.addEventListener('click',event => {
      const target = event.target.closest('[data-workspace-route]');
      if (target) { event.preventDefault(); navigate(target.dataset.workspaceRoute); return; }
      const view = event.target.closest('[data-prospect-view]');
      if (view && surface.contains(view)) {
        tab = view.dataset.prospectView; query = ''; selectedList = null; render();
        surface.querySelector(`[data-prospect-view="${tab}"]`)?.focus({preventScroll:true}); return;
      }
      const selected = event.target.closest('[data-prospect-list]');
      if (selected && surface.contains(selected)) {
        selectedList = selected.dataset.prospectList; query = ''; render();
        surface.querySelector('.studio-prospect-list-scope button')?.focus({preventScroll:true}); return;
      }
      if (event.target.closest('[data-prospect-action="lists"]')) { selectedList = null; query = ''; render(); surface.querySelector('[data-prospect-list]')?.focus({preventScroll:true}); }
    });
    surface.addEventListener('input',event => { if (event.target.matches('input[type="search"]')) { query = event.target.value; renderBody(); } });
    root.addEventListener('resize',syncNav);
    root.SavantWorkspaceScene = {navigate,setLists,getState:()=>({route,tab,selectedList,query,listCount:saved.length})};
    syncNav(); return;
  }
  const frame = () => doc.querySelector('.panel-search-context');
  let current = 'global-search';
  const localLists = () => root.SavantStudio?.getState?.()?.savedLists || [];
  function notify(route) {
    current = route;
    const target = frame(); if (target) target.title = route === 'prospects' ? 'Prospects workspace' : 'Global Search results';
    doc.dispatchEvent(new CustomEvent('savant-workspace-change',{detail:{route}}));
  }
  function navigate(route, options = {}) {
    if (!routes.has(route)) return false;
    const scene = frame()?.contentWindow?.SavantWorkspaceScene;
    if (!scene?.navigate(route,{...options,lists:localLists()})) return false;
    notify(route); return true;
  }
  root.addEventListener('message',event => {
    if (event.origin !== root.location.origin || event.source !== frame()?.contentWindow || event.data?.type !== 'savant-preview-workspace' || !routes.has(event.data.route)) return;
    notify(event.data.route);
  });
  // A late or reloaded GS scene must receive the same saved-list snapshot.
  frame()?.addEventListener('load',()=>frame()?.contentWindow?.SavantWorkspaceScene?.setLists(localLists()));
  doc.addEventListener('savant-list-saved',()=>frame()?.contentWindow?.SavantWorkspaceScene?.setLists(localLists()));
  doc.addEventListener('savant-results-change',()=>navigate('global-search',{focus:false}));
  doc.querySelector('#topbar-component')?.addEventListener('savant-chat-render',()=>frame()?.contentWindow?.SavantWorkspaceScene?.setLists(localLists()));
  root.SavantWorkspace = {intent,navigate,getState:()=>({route:current,...frame()?.contentWindow?.SavantWorkspaceScene?.getState()})};
})(typeof window === 'object' ? window : globalThis);
