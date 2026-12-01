/* Discover feedback, October 9. Reuses Global Search controls and local data. */
window.DiscoverFeedback=(()=>{
  const E=esc, I=n=>ic(n,'ic sm'), limit=10000;
  let historyTab='recent', historyQuery='', returnFocus=null, selectionTrigger=null;
  const list=()=>S.entity==='contacts'?contactList():sortedResults();
  const selection=()=>S.entity==='contacts'?S.contactSelection:S.selection;
  const redraw=()=>S.entity==='contacts'?afterContactSelection():afterSelection();
  function select(mode,n){
    const rows=list(), max=Math.min(limit,rows.length), count=mode==='page'?pageSlice(rows).length:mode==='custom'?Number(n):max;
    if(!Number.isInteger(count)||count<1||count>max){if(mode==='custom'&&document.getElementById('df-count')){validateSelection();document.getElementById('df-count').focus();}else toast(max?'Enter a whole number from 1 to '+max+'.':'No matching '+S.entity+' to select.');return;}
    selection().clear();(mode==='page'?pageSlice(rows):rows.slice(0,count)).forEach(row=>selection().add(row.id));
    closePop();closeModal();redraw();toast(fmtN(count)+' '+S.entity+' selected.');
  }
  function selectionMenu(e){
    e.stopPropagation();selectionTrigger=e.currentTarget;const count=Math.min(list().length,limit),page=pageSlice(list()).length;
    popover(e.currentTarget,`<div class="pop-head">Select ${S.entity}</div><button class="pop-item" onclick="DiscoverFeedback.select('page')">${I('check')} Select this page <span class="rt num">${page}</span></button><button class="pop-item" onclick="DiscoverFeedback.select('all')">${I('users')} Select all results <span class="rt num">${fmtN(count)}</span></button><button class="pop-item" onclick="DiscoverFeedback.customSelection()">${I('hash')} Select custom <span class="rt">Up to 10K</span></button><div class="pop-div"></div><button class="pop-item" onclick="closePop();${S.entity==='contacts'?'clearContactSelection()':'clearSelection()'}">${I('x')} Clear selection</button>`,280);
  }
  function modal(title,copy,body,action,label,icon='check',focusTarget=null){
    closePop();S.modal='discover-feedback';returnFocus=focusTarget||document.activeElement;
    document.getElementById('overlays').innerHTML=`<div class="modal"><div class="scrim" onclick="closeModal()" style="position:fixed"></div><section class="card df-dialog source-contacts-dialog" role="dialog" aria-modal="true" aria-labelledby="df-title"><div class="mo-head"><div class="source-contacts-heading"><span class="source-icon ag-colored-glyph" data-tone="blue">${I(icon)}</span><h3 id="df-title">${title}</h3><button class="btn ghost sm" aria-label="Close dialog" onclick="closeModal()">${I('x')}</button></div><p class="mo-lead">${copy}</p></div><div class="mo-body">${body}</div><div class="mo-foot"><button class="btn ghost sm" onclick="closeModal()">Cancel</button><button class="btn primary sm" onclick="${action}">${label}</button></div></section></div>`;
    requestAnimationFrame(()=>document.querySelector('.df-dialog input,.df-dialog button')?.focus());
  }
  function validateSelection(){
    const input=document.getElementById('df-count');if(!input)return false;
    const max=Math.min(limit,list().length),n=Number(input.value),valid=input.value.trim()!==''&&Number.isInteger(n)&&n>=1&&n<=max;
    const hint=document.getElementById('df-count-hint'),button=document.querySelector('.df-custom-selection .mo-foot .primary');
    input.setAttribute('aria-invalid',String(!valid));
    hint.textContent=valid?fmtN(max)+' matching '+S.entity+' · Up to 10,000 per selection.':max?'Enter a whole number from 1 to '+fmtN(max)+'.':'No matching '+S.entity+' to select.';
    hint.classList.toggle('df-input-error',!valid);button.disabled=!valid;
    button.textContent=valid?'Select '+fmtN(n)+' '+(n===1?(S.entity==='contacts'?'contact':'account'):S.entity):'Select '+S.entity;
    return valid;
  }
  function closeSelection(){closeModal();if(selectionTrigger?.isConnected)selectionTrigger.focus();}
  function customSelection(){
    const max=Math.min(limit,list().length);
    modal('Select custom','Select '+S.entity+' from the top of your current results.',`<div class="field"><label class="lbl" for="df-count">Number of ${S.entity}</label><input class="input" id="df-count" type="number" inputmode="numeric" min="1" max="${max}" step="1" value="${Math.min(100,max)}" aria-describedby="df-count-hint" oninput="DiscoverFeedback.validateSelection()"><small id="df-count-hint" class="dim" aria-live="polite"></small></div>`,'DiscoverFeedback.select(\'custom\',document.getElementById(\'df-count\').value)','Select',S.entity==='contacts'?'users':'building');
    document.querySelector('.df-dialog').classList.add('source-sourcing-step','df-custom-selection');returnFocus=selectionTrigger;
    const input=document.getElementById('df-count');input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(validateSelection())select('custom',input.value);}});
    document.querySelectorAll('.df-custom-selection [aria-label="Close dialog"],.df-custom-selection .mo-foot .ghost').forEach(button=>button.onclick=closeSelection);
    document.querySelector('.df-custom-selection').parentElement.querySelector('.scrim').onclick=closeSelection;
    validateSelection();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(input.isConnected){input.focus();input.select();}}));
  }
  let columnTrigger=null,pendingColumn=null;
  const columnDefs=()=>S.entity==='contacts'?CCOLS:COLS;
  const offeredFields=()=>[...new Set([...(S.entity==='contacts'?['subIndustry','presence','naics','sic','keyword']:['sub','presence','naics','sic','keyword']),...missingFields()])].filter(key=>columnDefs()[key]&&missingFields().includes(key));
  const missingFields=()=>Object.keys(columnDefs()).filter(key=>S.entity==='contacts'?S.contactHidden?.has(key):S.hidden.has(key)||!S.cols.includes(key));
  function focusColumnTrigger(){requestAnimationFrame(()=>requestAnimationFrame(()=>{const button=columnTrigger?.isConnected?columnTrigger:document.querySelector('#grid')?.closest('.tablecard')?.querySelector('.add-column-trigger');button?.focus({preventScroll:true});}));}
  function columns(button){
    columnTrigger=button;const defs=columnDefs();
    popover(button,`<div class="df-column-menu" role="dialog" aria-label="Add column"><label class="pop-search">${I('search')}<input type="search" aria-label="Search columns" placeholder="Search columns…" oninput="DiscoverFeedback.searchColumns(this.value)"></label><div class="df-column-fields" role="menu" aria-label="Available columns">${offeredFields().map(k=>`<button type="button" role="menuitem" class="pop-item" data-column-name="${E(defs[k][0].toLowerCase())}" onclick="DiscoverFeedback.addField('${k}',this)">${I(defs[k][1]==='layers'?'tag':defs[k][1])}<span>${E(defs[k][0])}</span><span class="rt">${I('plus')}</span></button>`).join('')}<div class="df-menu-note df-column-no-match" hidden>No matching columns.</div></div><div class="pop-div"></div><button type="button" role="menuitem" class="pop-item" onclick="DiscoverFeedback.customColumn()">${I('plus')} Custom column</button></div>`,280);
    const menu=document.querySelector('#popRoot .df-column-menu');if(!menu)return;
    if(!offeredFields().length){const note=menu.querySelector('.df-column-no-match');note.hidden=false;note.textContent='All available fields are shown.';}
    menu.addEventListener('keydown',e=>{
      const items=[...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')].filter(item=>!item.hidden),index=items.indexOf(document.activeElement);
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePop();focusColumnTrigger();return;}
      if(e.key==='Tab'){return;}
      if(e.target.matches('input')&&!['ArrowDown','ArrowUp'].includes(e.key))return;
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:items.length-1))%items.length]?.focus();
    });
    requestAnimationFrame(()=>menu.isConnected&&menu.querySelector('input')?.focus({preventScroll:true}));
  }
  function searchColumns(query){
    const menu=document.querySelector('.df-column-menu');if(!menu)return;
    const term=query.trim().toLowerCase(),rows=[...menu.querySelectorAll('[data-column-name]')];
    rows.forEach(row=>row.hidden=!row.dataset.columnName.includes(term));
    menu.querySelector('.df-column-no-match').hidden=rows.some(row=>!row.hidden);
  }
  function addField(key,button){
    if(pendingColumn||!missingFields().includes(key))return;
    const entity=S.entity,module=S.module,menu=button?.closest('.df-column-menu');
    pendingColumn=key;
    if(menu){
      menu.setAttribute('aria-busy','true');
      menu.querySelectorAll('button,input').forEach(control=>control.disabled=true);
      button.setAttribute('aria-label','Adding '+columnDefs()[key][0]);
      button.querySelector('.rt').innerHTML='<span class="df-column-loader" role="status" aria-label="Adding column"></span>';
    }
    setTimeout(()=>{
      pendingColumn=null;
      if(S.entity!==entity||S.module!==module)return;
      if(S.entity==='contacts')S.contactHidden.delete(key);else{S.hidden.delete(key);if(!S.cols.includes(key))S.cols.push(key);}
      closePop();renderTable();renderToolbar();
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const head=document.querySelector(`#grid th[data-df-field="${key}"]`);
        if(!head)return;
        ColumnStudio.revealColumn(key,()=>head.querySelector('button[aria-label^="Sort by"]')?.focus({preventScroll:true}),head);
      }));
    },650);
  }
  function customColumn(){const button=columnTrigger;closePop(true);ColumnStudio.open(button);}
  // Keep the contact data model for sourcing, while removing email from Discover's visible field catalogue.
  delete CCOLS.email;
  const fieldText=value=>`<span class="dim">${E(Array.isArray(value)?value.join(', '):value||'—')}</span>`;
  Object.assign(COLS,{
    naics:['NAICS Code','hash',a=>fieldText(a.naics||a.naicsCode)],
    sic:['SIC Code','hash',a=>fieldText(a.sic||a.sicCode)],
    keyword:['Company Keyword','text',a=>fieldText(a.keywords||a.keyword||a.sub)]
  });
  S.contactHidden ||= new Set();
  ['presence','naics','sic','keyword'].forEach(key=>{if(!CCOLS[key]){const [label,icon,render]=COLS[key];CCOLS[key]=[label,icon,c=>render(acctById(c.acct))];S.contactHidden.add(key);}});
  COLS.sub[1]='tag';CCOLS.dept[1]='users';CCOLS.subdept[1]='users';CCOLS.subIndustry[1]='tag';
  const oldBulk=renderBulkBar;
  renderBulkBar=function(){oldBulk();if(S.module!=='discover')return;const bar=document.querySelector('.bulkbar');if(!bar)return;
    bar.querySelectorAll('[onclick*="enrichSelectedContacts"],[onclick*="openDiscoverBulkActions"]').forEach(el=>el.remove());
    bar.querySelectorAll('[onclick*="Segments"],[onclick*="segments"]').forEach(el=>{el.title='Add to Segment';el.setAttribute('aria-label','Add to Segment');});
    if(S.entity==='accounts'&&!bar.querySelector('[data-df-source]'))bar.querySelector('.bulk-div').insertAdjacentHTML('beforebegin',`<button class="bulk-act icon-only" data-df-source onclick="SourceContactsFlow.configureAccounts([...S.selection])" aria-label="Source contacts" title="Source contacts">${I('users')}</button>`);
  };
  const originalSegments=openSegments;
  openSegments=function(){return originalSegments();};
  const oldToolbar=renderToolbar;
  renderToolbar=function(){oldToolbar();if(S.module==='discover'&&S.entity==='accounts'&&S.persona){const bar=document.getElementById('toolbar2');if(bar)bar.insertAdjacentHTML('beforeend',`<span class="fchip df-inactive-filter" tabindex="0" aria-disabled="true" aria-label="${E(S.persona)}. Contacts only. Switch to Contacts to use this filter." title="Persona filters apply to Contacts. Switch to Contacts to use this filter.">${I('users')} ${E(S.persona)} · Contacts only</span>`);}};
  let searchSnapshot=null,failedQuery=null,failedContext=null;
  const searchContext=()=>JSON.stringify([S.query,S.entity,S.chips,S.scope,S.persona,S.contactScope]);
  function clearSearchError(){failedQuery=null;failedContext=null;document.getElementById('df-search-error')?.remove();}
  const originalQuery=runQuery;
  runQuery=function(q,...args){
    clearSearchError();
    searchSnapshot={query:S.query,entity:S.entity,chips:filterHistoryCopy(),scope:S.scope,persona:S.persona,contactsResolved:S.contactsResolved,page:S.page,contactScope:S.contactScope,filterHistoryId:S.filterHistoryId,nlScope:S.nlScope,uploadMode:S.uploadMode,interpreted:S.interpreted,dirtyView:S.dirtyView,selection:new Set(S.selection),contactSelection:new Set(S.contactSelection)};
    try{return originalQuery(q,...args);}catch(error){searchFailure(q);}
  };
  function paintSearchError(){
    if(failedQuery===null)return;
    if(failedContext!==searchContext()){clearSearchError();return;}
    const card=document.querySelector('#grid')?.closest('.tablecard');
    if(card&&!card.querySelector('#df-search-error'))card.insertAdjacentHTML('afterbegin',`<div id="df-search-error" class="df-search-error" role="alert">${I('warning')}<span><strong>Search couldn’t finish</strong><small>Your previous results are still here.</small></span><button class="btn ghost sm" onclick="DiscoverFeedback.retrySearch()">${I('refresh')} Retry</button></div>`);
  }
  function searchFailure(query){
    failedQuery=query??S.query;discoverQueryVersion++;S.searching=false;S.resolving=false;
    if(searchSnapshot)Object.assign(S,searchSnapshot);
    failedContext=searchContext();renderResults();
  }
  const oldTable=renderTable;
  renderTable=function(){
    document.querySelector('#tscroll>.df-empty')?.remove();oldTable();if(S.module!=='discover')return;
    const grid=document.getElementById('grid');if(!grid)return;
    const busy=S.searching||(S.entity==='contacts'&&!S.contactsResolved);
    grid.setAttribute('aria-busy',String(!!busy));paintSearchError();
    if(busy){grid.setAttribute('aria-label',S.entity==='contacts'?'Loading contacts':'Loading accounts');const heading=grid.querySelector('.col-company');if(heading)heading.textContent=S.entity==='contacts'?'Contact name':'Company';return;}
    grid.removeAttribute('aria-label');rememberCurrentSearch();
    const definitions=columnDefs();
    grid.querySelectorAll('thead th').forEach(head=>{const label=(head.querySelector('.hwrap')?.textContent||'').replace(/[↑↓]/g,'').trim().toLowerCase();const key=Object.keys(definitions).find(key=>definitions[key][0].toLowerCase()===label);if(key)head.dataset.dfField=key;});
    grid.querySelectorAll('[title="Email · enrich to reveal"]').forEach(el=>el.remove());
    grid.querySelectorAll('[title="Add to segments"]').forEach(el=>{el.title='Add to Segment';el.setAttribute('aria-label','Add to Segment');const id=Number(el.closest('tr')?.dataset.cid);if(id)el.setAttribute('onclick',`event.stopPropagation();SproutsSegments.picker({kind:'people',ids:[${id}]})`);});
    const checkHead=grid.querySelector('thead .col-check');if(checkHead&&!checkHead.querySelector('.df-selection-control')){const checkbox=checkHead.querySelector('.cbox');if(checkbox){const control=document.createElement('span');control.className='df-selection-control';const button=document.createElement('button');button.type='button';button.className='act-ic df-select-menu';button.innerHTML=ic('chevD','ic xs');button.setAttribute('aria-label','Selection options');button.setAttribute('onclick','DiscoverFeedback.selectionMenu(event)');control.append(checkbox,button);checkHead.replaceChildren(control);}}
    const header=grid.querySelector('thead .col-company .hwrap');if(header){header.setAttribute('role','button');header.tabIndex=0;header.setAttribute('aria-label','Select '+S.entity);header.onclick=selectionMenu;header.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectionMenu(e);}};if(S.entity==='contacts'&&!header.querySelector('.df-chevron'))header.insertAdjacentHTML('beforeend',ic('chevD','ic xs df-chevron'));}
    grid.querySelectorAll('.add-column-trigger').forEach(el=>el.setAttribute('onclick','event.stopPropagation();DiscoverFeedback.columns(this)'));
    if(!grid.querySelector('tbody tr'))grid.insertAdjacentHTML('afterend',`<div class="df-empty" role="status"><img class="df-empty-art" src="assets/empty-states/discover-no-results-v2.png" width="160" height="112" alt="" aria-hidden="true"><strong>No results match these criteria</strong><p>Try a broader search or remove your filters.</p><button class="btn ghost sm" onclick="DiscoverFeedback.resetFilters()">Remove filters</button></div>`);
  };
  openBulkMenu=selectionMenu;
  function resetFilters(){clearSearchError();S.filterHistoryId=null;S.nlScope=null;S.uploadMode=false;S.selection.clear();S.contactSelection.clear();S.chips=[];S.persona=null;S.scope='total';S.query='';S.page=1;S.contactScope='results';renderResults();}
  const priorEngPeek=openEngPeek;
  openEngPeek=function(id,e){if(S.module==='discover'&&document.querySelector('#popRoot .pop:not(:has(.score-peek))'))return;priorEngPeek(id,e);if(S.module==='discover'){const a=acctById(id),peek=document.querySelector('#popRoot .score-peek');if(!peek)return;const title=peek.querySelector('.score-title');if(a.eng==='Low'&&title?.firstChild)title.firstChild.textContent='Low engagement ';if(a.dropped&&!a.spiked){const insight=peek.querySelector('.score-insights li');if(insight)insight.textContent='Engagement decreased compared with the previous period.';}}};
  const oldEng=COLS.eng[2];
  const band=a=>!a.inProspects?'Not in Prospects':(a.engagementScore===0||a.eng==='None'||a.eng==='No Activity')?'No Activity':a.eng;
  COLS.eng[2]=a=>S.module!=='discover'?oldEng(a):['Not in Prospects','No Activity'].includes(band(a))?`<span class="dim">${band(a)}</span>`:oldEng(a).replace(a.eng+(a.spiked?' ↑':''),a.eng+(a.spiked?' ↑':a.dropped?' ↓':''));
  const priorSortedResults=sortedResults;
  sortedResults=function(){
    if(S.module!=='discover'||S.sort.col!=='eng')return priorSortedResults();
    const rank={High:3,Medium:2,Low:1,'No Activity':0,'Not in Prospects':-1},direction=S.sort.dir==='asc'?1:-1;
    return [...scopedResults()].sort((a,b)=>(rank[band(a)]-rank[band(b)])*direction||a.name.localeCompare(b.name));
  };
  if(!S.cols.includes('eng'))S.cols.unshift('eng');
  FILTER_LIB.push(['Activity',['eng']]);
  DIMS.eng={label:'Engagement',op:'is',icon:'pulse',values:['High','Medium','Low','No Activity','Not in Prospects'],test:(a,v)=>band(a)===v};
  const oldColMenu=openColMenu;
  openColMenu=function(e,k){oldColMenu(e,k);if(k==='eng'&&S.module==='discover')document.querySelector('#popRoot .pop')?.insertAdjacentHTML('beforeend',`<div class="pop-div"></div><div class="pop-head">Filter engagement</div>${DIMS.eng.values.map((v,i)=>`<button class="pop-item" onclick="closePop();addChip('eng',DIMS.eng.values[${i}])">${I('filter')} ${v}</button>`).join('')}`);};
  // Recent searches store criteria, not a stale result list or a reinterpreted prompt.
  function historySnapshot(){return JSON.parse(JSON.stringify({query:S.query,entity:S.entity,chips:S.chips,scope:S.scope,persona:S.persona,contactScope:S.contactScope,uploadMode:!!S.uploadMode,accountSelection:S.contactScope==='selection'?[...S.selection]:[]}));}
  function historySignature(item){
    const state=item.snapshot||{query:item.filterOnly?'':item.q,entity:item.entity,chips:item.chips||[]};
    return JSON.stringify([String(state.query||'').trim().toLowerCase(),state.entity||'accounts',(state.chips||[]).map(ch=>JSON.stringify(ch)).sort(),state.scope||'total',state.persona||null,state.contactScope||'results',!!state.uploadMode,(state.accountSelection||[]).slice().sort()]);
  }
  function historyEntries(favourites=false){
    const seen=new Set();return S.recent.filter(item=>!favourites||S.starred.has(item.id)).slice().sort((a,b)=>(b.lastUsedAt||0)-(a.lastUsedAt||0)||(a.days||0)-(b.days||0)).filter(item=>{const key=historySignature(item);if(seen.has(key))return false;seen.add(key);return true;});
  }
  function currentHistory(){return (S.filterHistoryId&&S.recent.find(item=>item.id===S.filterHistoryId))||(S.query&&S.recent.find(item=>!item.filterOnly&&item.q===S.query))||null;}
  function rememberCurrentSearch(){
    if(S.module!=='discover'||S.view!=='results'||S.searching||S.resolving||(S.entity==='contacts'&&!S.contactsResolved))return;
    const item=currentHistory();if(!item)return;
    const snapshot=historySnapshot();
    if(JSON.stringify(item.snapshot)!==JSON.stringify(snapshot)){item.snapshot=snapshot;item.entity=S.entity;item.lastUsedAt=Date.now();item.when='Today';item.days=0;item.n=list().length;saveHistory();}
  }
  const priorTrackHistory=trackFilterOnlyHistory;
  trackFilterOnlyHistory=function(){priorTrackHistory();rememberCurrentSearch();saveHistory();};
  const priorRecentSearch=runRecentSearch;
  runRecentSearch=function(id){
    const item=S.recent.find(item=>item.id===id);if(!item)return;
    item.lastUsedAt=Date.now();item.when='Today';item.days=0;S.recent=[item,...S.recent.filter(x=>x!==item)];saveHistory();
    if(!item.snapshot)return priorRecentSearch(id);
    closePop();if(S.modal==='searchHistory')closeModal();clearSearchError();discoverQueryVersion++;
    const snapshot=JSON.parse(JSON.stringify(item.snapshot)),accountSelection=snapshot.accountSelection||[];delete snapshot.accountSelection;
    Object.assign(S,snapshot,{view:'results',filterHistoryId:item.filterOnly?item.id:null,searching:false,resolving:false,contactsResolved:true,interpreted:true,dirtyView:false,page:1,nlScope:null});
    S.selection.clear();S.contactSelection.clear();accountSelection.forEach(id=>S.selection.add(id));
    renderResults();setPinned(resultsStateId());setSessionTitle(item.title||recentTitle(item));
  };
  openSearchMenu=function(e){
    e.stopPropagation();const active=currentHistory(),items=historyEntries().filter(item=>item.id!==active?.id).slice(0,6);
    popover(e.currentTarget,`<div class="search-menu"><div class="pop-head">Recent lists</div>${items.length?items.map(item=>recentMenuRow(item)).join(''):'<div class="df-menu-note">Your searches will appear here.</div>'}<div class="pop-div"></div><button class="pop-item view-all" onclick="openSearchHistory()">${I('clock')} View all lists <span class="rt">${I('chevR')}</span></button><button class="pop-item" onclick="newDiscoverSearch()">${I('plus')} New list</button></div>`,360);
  };
  function recentMenuRow(r,showCount=false){
    const on=S.starred.has(r.id),label=(on?'Unstar ':'Star ')+recentTitle(r);
    return `<div class="df-recent-row"><button class="pop-item history-preview" onclick="runRecentSearch('${E(r.id)}')"><span class="history-ico" aria-hidden="true">${E(recentEmoji(r))}</span><span class="q">${E(recentTitle(r))}</span><span class="rt">${showCount?fmtN(r.n):E(r.when)}</span></button><button class="act-ic df-recent-star ${on?'on':''}" data-recent-star="${E(r.id)}" aria-label="${E(label)}" title="${on?'Remove from Favourites':'Add to Favourites'}" aria-pressed="${on}" onclick="event.stopPropagation();DiscoverFeedback.star(this.dataset.recentStar)">${I('star')}</button></div>`;
  }
  function paintRecentStars(){document.querySelectorAll('[data-recent-star]').forEach(button=>{const r=S.recent.find(r=>r.id===button.dataset.recentStar);if(!r)return;const on=S.starred.has(r.id);button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',(on?'Unstar ':'Star ')+recentTitle(r));button.title=on?'Remove from Favourites':'Add to Favourites';});}
  function saveHistory(){try{localStorage.setItem('sprouts-discover-search-history',JSON.stringify({recent:S.recent,starred:[...S.starred]}));}catch{}}
  try{const saved=JSON.parse(localStorage.getItem('sprouts-discover-search-history')||'null');if(saved?.recent?.length){S.recent=saved.recent;S.starred=new Set(saved.starred||[]);}}catch{}
  function historyRows(){const q=historyQuery.toLowerCase();const items=historyEntries(historyTab==='favourites').filter(r=>!q||`${recentTitle(r)} ${r.q}`.toLowerCase().includes(q));
    return items.length?items.map(r=>`<div class="df-history-row"><button class="search-history-row" onclick="runRecentSearch('${E(r.id)}')"><span class="search-history-icon">${I(r.entity==='contacts'?'users':'building')}</span><span class="search-history-copy"><span class="search-history-title">${E(recentTitle(r))}</span><span class="search-history-query">${E(r.q)}</span></span><span class="search-history-meta">${E(r.when)}</span></button><button class="act-ic ${S.starred.has(r.id)?'on':''}" aria-label="${S.starred.has(r.id)?'Unstar':'Star'} ${E(recentTitle(r))}" aria-pressed="${S.starred.has(r.id)}" onclick="DiscoverFeedback.star('${E(r.id)}')">${I('star')}</button></div>`).join(''):`<div class="search-history-empty">${q?'No searches match your search.':historyTab==='favourites'?'Star a search to find it here.':'Your searches will appear here.'}</div>`;
  }
  function closeHistory(){closeModal();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
  function history(which='recent'){returnFocus=popAnchor||document.getElementById('tSearches')||document.activeElement;closePop();historyTab=which;historyQuery='';S.modal='searchHistory';
    document.getElementById('overlays').innerHTML=`<div class="scrim" onclick="DiscoverFeedback.closeHistory()"></div><aside class="drawer search-history-drawer" role="dialog" aria-modal="true" aria-labelledby="searchHistoryTitle"><div class="search-history-head"><div class="copy"><h2 id="searchHistoryTitle">Search history</h2><p>Pick up where you left off.</p></div><button class="btn ghost sm" onclick="DiscoverFeedback.closeHistory()" aria-label="Close search history">${I('x')}</button></div><div class="df-history-tabs seg" role="tablist" aria-label="Search history"><button role="tab" onclick="DiscoverFeedback.historyTab('recent')">Recent List</button><button role="tab" onclick="DiscoverFeedback.historyTab('favourites')">Favourites</button></div><label class="search-history-search">${I('search')}<input id="searchHistoryInput" placeholder="Search lists" aria-label="Search lists" oninput="DiscoverFeedback.historySearch(this.value)"></label><div class="search-history-body" id="searchHistoryBody"></div></aside>`;paintHistory();requestAnimationFrame(()=>document.getElementById('searchHistoryInput')?.focus());}
  function paintHistory(){const body=document.getElementById('searchHistoryBody');if(!body)return;body.innerHTML=historyRows();document.querySelectorAll('.df-history-tabs button').forEach((el,i)=>{const on=(i===0)===(historyTab==='recent');el.classList.toggle('on',on);el.setAttribute('aria-selected',String(on));el.tabIndex=on?0:-1;el.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();historyTab=historyTab==='recent'?'favourites':'recent';paintHistory();document.querySelector('.df-history-tabs .on').focus();}};});}
  function star(id){S.starred.has(id)?S.starred.delete(id):S.starred.add(id);saveHistory();paintHistory();paintRecentStars();}
  openSearchHistory=()=>history();filterSearchHistory=q=>{historyQuery=q;paintHistory();};
  const oldResults=renderResults;
  renderResults=function(){oldResults();if(S.module!=='discover')return;rememberCurrentSearch();saveHistory();const b=document.getElementById('starView');if(!b)return;
    const item=currentHistory(),on=!!item&&S.starred.has(item.id);b.classList.toggle('on',on);b.setAttribute('aria-label',on?'Unstar this search':'Star this search');
    b.onclick=()=>{let item=currentHistory();if(!item){item={id:'r'+Date.now(),q:S.query||S.chips.map(chipLabel).join(' · '),title:S.query?aiSearchName(S.query):filterHistoryName(),entity:S.entity,n:list().length,when:'Today',days:0,lastUsedAt:Date.now(),filterOnly:!S.query,chips:filterHistoryCopy(),snapshot:historySnapshot()};S.recent.unshift(item);if(!S.query)S.filterHistoryId=item.id;}star(item.id);const on=S.starred.has(item.id);b.classList.toggle('on',on);b.setAttribute('aria-label',on?'Unstar this search':'Star this search');toast(on?'Saved to Favourites.':'Removed from Favourites.');};
  };
  // Use the same modal focus containment for this small set of new dialogs.
  document.addEventListener('keydown',e=>{const dialog=document.querySelector('.df-dialog,.source-contacts-dialog,.search-history-drawer');if(!dialog)return;if(document.querySelector('#popRoot .pop'))return;if(e.key==='Escape'){e.preventDefault();closeModal();returnFocus?.isConnected&&returnFocus.focus();}if(e.key==='Tab'){const nodes=[...dialog.querySelectorAll('button,input,[tabindex="0"]')].filter(n=>!n.disabled&&n.offsetParent);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}},true);
  if(S.module==='discover'&&S.view==='results'){renderTable();renderToolbar();}
  return {previewEngagement:ids=>{S.chips=[{dim:'eng',v:'Preview',memberIds:ids}];renderResults();},recentMenuRow,accountSegment:()=>{closePop();originalSegments();},searchFailure,retrySearch:()=>runQuery(failedQuery),engFilter:e=>popover(e.currentTarget,`<div class="pop-head">Engagement</div>${DIMS.eng.values.map((v,i)=>`<button class="pop-item" onclick="closePop();addChip('eng',DIMS.eng.values[${i}])">${I('filter')} ${v}</button>`).join('')}`,240),select,selectionMenu,customSelection,validateSelection,columns,addField,customColumn,searchColumns,resetFilters,history,closeHistory,historyTab:v=>{historyTab=v;paintHistory();},historySearch:q=>{historyQuery=q;paintHistory();},star,modal};
})();
