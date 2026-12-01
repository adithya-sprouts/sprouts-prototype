/* Savant's composer owns both levels of the context menu. */
window.SavantAddMenu = (() => {
  const categories = ['Skills', 'Connectors'];
  const gutter = 8;
  const portalStyle = `
:host { color:var(--sv-ink); }
* { box-sizing:border-box; }
[hidden] { display:none!important; }
.sv-context-child { pointer-events:auto; position:absolute; display:flex; flex-direction:column; overflow:hidden; background:var(--sv-surface); border:1px solid var(--sv-border); border-radius:var(--sv-card-radius); box-shadow:var(--shadow-pop); }
button,input { font:inherit; color:inherit; }
button { cursor:pointer; }
.sv-context-back,.menu-row { display:flex; align-items:center; gap:8px; width:100%; border:0; background:transparent; text-align:left; font-size:12px; font-weight:600; }
.sv-context-back { flex:none; height:33px; padding:0 11px; border-bottom:1px solid var(--sv-border); }
.sv-context-back svg { width:14px;height:14px;color:var(--sv-secondary); }
input { flex:none; min-width:0; margin:6px 8px 2px; padding:5px 8px; border:1px solid var(--sv-border); border-radius:var(--sv-radius); background:var(--sv-surface); font-size:12px; }
.menu-scroll { min-height:0; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:var(--sv-border-strong) transparent; padding:4px; }
.group-label { position:sticky; top:-4px; background:var(--sv-surface); padding:7px 10px; color:var(--sv-secondary); font-size:12px; }
[aria-label="Skills"] .group-label,.row-check { display:none; }
.menu-row { height:34px; padding:0 10px; border-radius:var(--sv-radius); white-space:nowrap; }
button:hover,button:focus-visible { background:var(--sv-hover); }
:focus-visible { outline:2px solid var(--sv-accent); outline-offset:-2px; }
.menu-icon { flex:none; display:grid; place-items:center; width:18px; height:18px; color:var(--sv-secondary); }
.menu-icon svg,.menu-icon img { width:16px;height:16px;object-fit:contain; }
.menu-icon.skill-tile { width:20px; height:20px; border-radius:5px; color:var(--skill-color); background:color-mix(in srgb,var(--skill-color) 12%,transparent); }
.row-name,.row-description { overflow:hidden; text-overflow:ellipsis; }
.row-description { flex:1; color:var(--sv-secondary); font-weight:500; text-align:right; }
[aria-label="Skills"] .row-description { text-align:left; }
.sv-context-empty { padding:8px 10px; margin:0; font-size:12px; color:var(--sv-secondary); }
@media(prefers-reduced-motion:no-preference) { .sv-context-child { animation:reveal 140ms ease-out; } .sv-context-switch { animation:swap 160ms ease-out; } @keyframes reveal { from { opacity:0; transform:translateX(-3px); } } @keyframes swap { from { opacity:.55; transform:translateX(3px); } } }
`;

  function connectorSource() {
    try {
      const api = window.parent.SproutsConnectors;
      if (api?.get && api.info) {
        return {
          items: api.get().map(({id, name, category, description, connected, status, logo}) => ({
            id, name, category, description, connected, status,
            logo: logo ? new URL(logo, window.parent.document.baseURI).href : ''
          })),
          open: id => api.info(id)
        };
      }
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
    }
    const definitions = window.__SAVANT_LIVE__ ? [] : window.SavantConnectorDefinitions || [];
    return { items: definitions.map(([id, name, category, description]) => ({id, name, category, description})) };
  }

  function mount({host, trigger, root, list, icon, groups, choose}) {
    const child = document.createElement('div');
    child.className = 'add-menu input-add-menu sv-context-child';
    child.hidden = true;
    host.append(child);
    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'sv-context-back';
    const search = document.createElement('input');
    search.type = 'search';
    search.placeholder = 'Find a connector…';
    search.setAttribute('aria-label', 'Find a connector');
    const options = document.createElement('div');
    options.id = 'input-context-options';
    options.className = 'menu-scroll';
    options.setAttribute('role', 'menu');
    child.append(header, search, options);
    let owner, catalog, typeBuffer = '', typeTimer;

    // An iframe clips even fixed descendants. Mount just the flyout in the
    // surrounding workspace; the panel and its conversation stay in place.
    let portal, outer, dismissOuter;
    function releasePortal() {
      if (!portal) return;
      host.append(child);
      outer.document.removeEventListener('pointerdown', dismissOuter, true);
      outer.removeEventListener('resize', position);
      outer.removeEventListener('scroll', position, true);
      portal.remove();
      portal = outer = null;
    }
    function usePortal() {
      if (portal) return;
      outer = parent;
      portal = outer.document.createElement('div');
      portal.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10001';
      const shadow = portal.attachShadow({mode:'open'});
      const tokens = getComputedStyle(root);
      for (const token of ['--sv-surface','--sv-border','--sv-border-strong','--sv-hover','--sv-ink','--sv-secondary','--sv-radius','--sv-card-radius','--sv-accent','--shadow-pop','--blue','--violet','--cyan','--amber'])
        portal.style.setProperty(token, tokens.getPropertyValue(token));
      portal.style.font = tokens.font;
      const css = outer.document.createElement('style');
      css.textContent = portalStyle;
      shadow.append(css,child);
      outer.document.body.append(portal);
      dismissOuter = event => { if (!event.composedPath().includes(portal)) close(); };
      outer.document.addEventListener('pointerdown', dismissOuter, true);
      outer.addEventListener('resize', position);
      outer.addEventListener('scroll', position, true);
    }
    function focusRow(row) {
      if (!row) return;
      const menu = row.closest('[role="menu"]');
      menu.querySelectorAll('.menu-row').forEach(item => item.tabIndex = item === row ? 0 : -1);
      row.focus({preventScroll:true});
      row.scrollIntoView({block:'nearest'});
    }

    function closeChild(restore = false) {
      const previous = owner;
      owner = null;
      child.hidden = true;
      releasePortal();
      previous?.setAttribute('aria-expanded', 'false');
      if (restore) focusRow(previous);
    }

    function close(restore = false) {
      closeChild();
      root.hidden = true;
      trigger.setAttribute('aria-expanded','false');
      clearTimeout(typeTimer);
      typeBuffer = '';
      if (restore) trigger.focus({preventScroll:true});
    }

    function position() {
      if (root.hidden) return;
      const anchor = trigger.getBoundingClientRect();
      const width = Math.min(202, innerWidth - 2 * gutter);
      const left = Math.max(gutter, Math.min(anchor.left, innerWidth - width - gutter));
      const above = anchor.top >= innerHeight - anchor.bottom;
      root.style.width = width + 'px';
      root.style.left = left + 'px';
      const space = above ? anchor.top : innerHeight - anchor.bottom;
      root.style.setProperty('--input-add-max-height', Math.max(32, space - 2*gutter) + 'px');
      root.style.top = (above ? Math.max(gutter, anchor.top - gutter - root.offsetHeight) : anchor.bottom + gutter) + 'px';
      root.style.transformOrigin = above ? '20px bottom' : '20px top';
      if (!owner) return;

      const menu = root.getBoundingClientRect();
      let x = menu.right + gutter, bottom = menu.bottom;
      let vw = innerWidth, vh = innerHeight;
      // Use workspace coordinates when the adjacent menu crosses the rail.
      const frame = window.frameElement, rect = frame?.getBoundingClientRect();
      if (rect && x + 316 + gutter > vw && parent.innerWidth - rect.left - x >= 180) {
        usePortal();
        x += rect.left;
        bottom += rect.top;
        vw = outer.innerWidth;
        vh = outer.innerHeight;
      } else if (portal) releasePortal();
      const beside = vw - x - gutter >= 172;
      // On genuinely narrow screens drill into the same menu footprint.
      const widthChild = Math.min(316, beside ? vw-x-gutter : vw-2*gutter);
      child.style.width = widthChild + 'px';
      child.style.maxHeight = Math.min(352,vh-2*gutter) + 'px';
      child.style.left = (beside ? x : Math.max(gutter,Math.min(left,vw-widthChild-gutter)))+'px';
      const height = child.offsetHeight;
      const y = beside ? bottom-height : menu.bottom-height;
      child.style.top = Math.max(gutter,Math.min(y,vh-height-gutter))+'px';

    }

    function showConnectors() {
      const term = search.value.trim().toLowerCase();
      const items = catalog.items.filter(item => (item.name+' '+item.category).toLowerCase().includes(term));
      const sections = new Map();
      for (const item of items) {
        if (!sections.has(item.category)) sections.set(item.category, []);
        sections.get(item.category).push(['files', item.name, item.connected ?
          (['attention','reconnect'].includes(item.status) ? 'Needs attention' : 'Connected') : '', 'connector', item.id]);
      }
      renderSavantMenu(options, Array.from(sections, ([label, items]) => ({label, items})), false, selectConnector, 'connector-group');
      options.querySelectorAll('.menu-row').forEach(row => {
        const item = items.find(item => item.id === row.dataset.slug);
        const tile = row.querySelector('.menu-icon');
        tile.innerHTML = plug;
        if (item.logo) {
          const image = document.createElement('img');
          image.alt = '';
          image.src = item.logo;
          image.addEventListener('error', () => {tile.innerHTML = plug;}, {once:true});
          tile.replaceChildren(image);
        }
      });
      if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'sv-context-empty';
        empty.textContent = term ? 'No matching connectors' : 'No connectors available';
        options.append(empty);
      }
      position();
    }

    function selectConnector(row) {
      const item = catalog.items.find(item => item.id === row.dataset.slug);
      if (!item) return;
      if (catalog.open) {
        close(true);
        catalog.open(item.id);
      } else {
        // Standalone library stories have the catalog, but no host settings dialog.
        search.hidden = true;
        heading(item.name, 'Back to Connectors');
        const copy = document.createElement('p');
        copy.className = 'sv-context-empty';
        copy.textContent = item.description;
        options.replaceChildren(copy);
        header.focus();
        position();
      }
    }

    function heading(label, backLabel) {
      header.innerHTML = icon('chevron-left');
      header.append(document.createTextNode(label));
      header.setAttribute('aria-label', backLabel);
    }

    function openChild(row, focus = false) {
      if (owner !== row || child.hidden || (row.dataset.name === 'Connectors' && search.hidden)) {
        const previous = owner;
        previous?.setAttribute('aria-expanded','false');
        owner = row;
        owner.setAttribute('aria-expanded','true');
        const name = owner.dataset.name;
        heading(name, 'Back to add menu');
        options.setAttribute('aria-label', name);
        search.hidden = name !== 'Connectors';
        child.hidden = false;
        if (name === 'Skills') {
          const skillGroups = groups().filter(group => group.label === 'Skills');
          renderSavantMenu(options, skillGroups, false, select, 'context-skill-group');
        } else {
          catalog = connectorSource();
          search.value = '';
          showConnectors();
        }
        if (previous && previous !== row) {
          options.classList.remove('sv-context-switch');
          void options.offsetWidth;
          options.classList.add('sv-context-switch');
        }
        position();
      }
      if (focus) {
        if (search.hidden) focusRow(options.querySelector('.menu-row'));
        else search.focus({preventScroll:true});
      }
    }

    function select(row) {
      if (categories.includes(row.dataset.name) && list.contains(row)) {
        openChild(row, true);
        return;
      }
      close(true);
      choose(row);
    }

    // Lucide Plug, the same glyph as Sprouts navigation.
    const plug = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22v-5M15 8V2M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1zM9 8V2"/></svg>';
    function open(last = false) {
      closeChild();
      renderSavantMenu(list, [{label:'Add',items:[
        ['files','Files and screenshots',''],
        ['weekly','Skills',''], ['files','Connectors','']
      ]}], false, select, 'composer-add');
      for (const row of list.querySelectorAll('.menu-row')) {
        if (!categories.includes(row.dataset.name)) continue;
        row.setAttribute('aria-haspopup','menu');
        row.setAttribute('aria-controls', options.id);
        row.setAttribute('aria-expanded','false');
        row.querySelector('.menu-icon').innerHTML = row.dataset.name === 'Skills' ? icon('wand-sparkles') : plug;
        row.querySelector('.row-check').innerHTML = icon('chevron-right');
        row.addEventListener('pointerenter', event => {
          if (event.pointerType === 'mouse') openChild(row);
        });
      }
      root.hidden = false;
      trigger.setAttribute('aria-expanded','true');
      position();
      const rows = list.querySelectorAll('.menu-row');
      focusRow(last ? rows[rows.length-1] : rows[0]);
    }

    function keys(event) {
      const inChild = child.contains(event.target);
      const menu = inChild ? options : list;
      const rows = [...menu.querySelectorAll('.menu-row')];
      const index = rows.indexOf(event.target.closest?.('.menu-row'));
      if (event.key === 'Escape' || (inChild && event.key === 'ArrowLeft' && event.target !== search)) {
        event.preventDefault(); event.stopPropagation();
        if (owner) closeChild(true); else close(true);
        return;
      }
      if (event.key === 'Tab') { close(true); return; }
      if (!inChild && event.key === 'ArrowRight' && rows[index]?.hasAttribute('aria-haspopup')) {
        event.preventDefault();openChild(rows[index],true);return;
      }
      if (!rows.length) return;
      let next;
      if (event.key === 'ArrowDown') next = (index+1)%rows.length;
      else if (event.key === 'ArrowUp') next = index < 0 ? rows.length-1 : (index-1+rows.length)%rows.length;
      else if (event.target === search) return;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = rows.length-1;
      else if (event.key.length===1 && event.key!==' ' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        clearTimeout(typeTimer);
        typeBuffer += event.key.toLowerCase();
        typeTimer = setTimeout(()=>typeBuffer='',500);
        const ordered = [...rows.slice(index+1), ...rows.slice(0,index+1)];
        const match = ordered.find(row=>row.dataset.name.toLowerCase().startsWith(typeBuffer));
        if (match) {event.preventDefault();focusRow(match);}
      }
      if (next !== undefined) {
        event.preventDefault();
        if (!inChild && owner && rows[next]!==owner) closeChild();
        focusRow(rows[next]);
      }
    }

    trigger.addEventListener('click',()=>root.hidden ? open() : close());
    trigger.addEventListener('keydown',event=>{
      if (['ArrowUp','ArrowDown'].includes(event.key)) {event.preventDefault();open(event.key==='ArrowUp');}
    });
    root.addEventListener('keydown',keys);
    child.addEventListener('keydown',keys);
    header.addEventListener('click',()=>{
      if (owner?.dataset.name==='Connectors' && search.hidden) openChild(owner,true);
      else closeChild(true);
    });
    search.addEventListener('input',showConnectors);
    document.addEventListener('pointerdown',event=>{
      if (!root.hidden && ![root,child,trigger].some(el=>el.contains(event.target))) close();
    });
    window.addEventListener('blur',()=>setTimeout(()=>{if (!portal?.shadowRoot.activeElement && !document.hasFocus()) close();},0));
    window.addEventListener('pagehide',()=>close());
    document.addEventListener('savant-native-visibility',event=>{if (!event.detail?.visible) close();});
    window.addEventListener('resize',position);
    window.addEventListener('scroll',position,true);
    return {close};
  }
  return {mount};
})();
