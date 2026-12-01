/* Keep People in its original runtime: cards, matrix, graph, overlays and handlers
   must travel together. The frame isolates legacy global CSS and global state. */
function people() {
  return head('People','Find the right contacts, understand coverage, and map a warm path in.') + '<section class="native-people"><iframe id="native-people" title="People workspace" src="../discover-prototype-v2.html?skipAuth=1&intelligenceRuntime=1&ui=20261013-message-nav" onload="mountNativePeople(this)"></iframe><p class="native-people-loading" role="status">Loading People…</p></section>';
}

function mountNativePeople(frame) {
  if(!frame.isConnected)return;
  if(frame._runtimeDocument===frame.contentDocument&&frame.dataset.runtimeMounted==='true')return;
  frame.classList.remove('ready');delete frame.dataset.runtimeMounted;delete frame.dataset.mounted;delete frame.dataset.adaptersMounted;
  const win = frame.contentWindow;
  let doc, available=false;
  try {doc=frame.contentDocument;available=!!doc&&doc.readyState==='complete'&&typeof win.initializeIntelligenceWorkspace==='function';}
  catch(error){console.warn('[Account Intelligence] Embedded workspace access denied.',error);}
  if (!available) {
    const attempt=Number(frame.dataset.loadAttempt||0);
    if(doc&&attempt<40){
      frame.dataset.loadAttempt=String(attempt+1);
      clearTimeout(frame._workspaceRetry);
      frame._workspaceRetry=setTimeout(()=>{if(frame.isConnected)frame.onload?.();},250);
      return;
    }
    console.error('[Account Intelligence] Workspace runtime unavailable.',{workspace:frame.title,protocol:location.protocol,attempts:attempt});
    const status=frame.nextElementSibling;
    if(status){
      status.replaceChildren(document.createTextNode(`${frame.title||'Account workspace'} could not load. `));
      const retry=document.createElement('button');retry.type='button';retry.className='textlink';retry.textContent='Retry';
      retry.onclick=()=>{delete frame.dataset.loadAttempt;status.textContent=`Loading ${frame.title||'account workspace'}…`;frame.classList.remove('ready');delete frame.dataset.runtimeMounted;delete frame.dataset.mounted;delete frame.dataset.adaptersMounted;frame.src=frame.getAttribute('src');};
      status.append(retry);
    }
    return;
  }
  clearTimeout(frame._workspaceRetry);delete frame.dataset.loadAttempt;
  frame._initialStyles=new Set(doc.querySelectorAll('link[rel=stylesheet]'));delete frame.dataset.ai02Mounted;
  const theme = doc.createElement('style');
  theme.textContent = `
    :root:not([data-theme="dark"]) { color-scheme:light; --canvas:#f6f7fb; --surface:#fff; --ink:#252e41;
      --text:#252e41; --text2:#596a87; --text3:#78859a; --soft:#f6f7fb;
      --softer:#fafbfe; --border:#dfe5f1; --hair:#e7ebf3; --accent:#4260ff;
      --accent-soft:#eef2ff; --accent-line:#c7d2ff; --accent-ink:#3454dc; }
    html,body { margin:0!important; height:auto!important; min-height:0!important; overflow:visible!important; background:var(--canvas)!important; }
    body,button,input,select,textarea { font-family:Manrope,system-ui,sans-serif!important; }
    #nav, #savant { display:none!important; }
    #app { display:block!important; width:100%!important; min-width:0!important; max-width:100%!important; height:auto!important; min-height:0!important; padding:0!important; gap:0!important; }
    #content,.pai-page,.pai-body,.pai-body-inner { display:block!important; height:auto!important; max-height:none!important; min-height:0!important; overflow:visible!important; }
    #content { width:100%!important; min-width:0!important; margin:0!important; padding:0!important; }
    :root:not([data-theme="dark"]) #app .pai2-page { --canvas:#f6f7fb; --surface:#fff; --ink:#252e41; --text2:#596a87; --border:#dfe5f1; --hair:#e7ebf3; }
    .pai-page,.pai-body,.pai-body-inner,.pai-ai-stacked-section { background:var(--canvas)!important; }
    .pai-head { position:static!important; background:var(--canvas)!important; border:0!important; }
    .pai-ai-stacked-section { padding:0 0 20px!important; border:0!important; }
    .pai-body,.pai-body-inner { max-width:none!important; padding-inline:0!important; }
    .pai-ai-stacked-intro { display:none!important; }
    .pai-body { padding-top:0!important; }
    .pai-body-inner { padding-bottom:24px!important; }
    html.people-overlay,html.people-overlay body { height:100%!important; overflow:hidden!important; background:transparent!important; }
    html.people-overlay #app { display:none!important; }
    html.people-overlay #overlays { position:static!important; }
    html.people-overlay #overlays .drawer { position:fixed!important; top:0!important; right:0!important; bottom:0!important; height:100dvh!important; max-height:100dvh!important; }
  `;
  // The current component stylesheet supplies semantic tokens in both themes.
  // Keep the original copied aliases only in the opt-in legacy rollback.
  if(!window.intelligenceNavigationEnabled){
    const tokens=getComputedStyle(document.documentElement);
    const aliases={'--canvas':'--canvas','--surface':'--surface','--ink':'--ink','--text':'--ink','--text2':'--muted','--text3':'--muted','--text4':'--muted','--soft':'--canvas','--softer':'--canvas','--border':'--line','--hair':'--line','--accent':'--accent','--accent-ink':'--accent','--accent-line':'--line','--accent-soft':'--tint'};
    theme.textContent+='\n:root,#app .pai2-page{'+Object.entries(aliases).map(([key,value])=>key+':'+tokens.getPropertyValue(value).trim()+';').join('')+'}';
  }
  doc.head.append(theme);
  doc.addEventListener('pointerdown',()=>window.closeIntelligenceCompanyPicker?.(false));
  if(window.connectIntelligenceTheme)window.connectIntelligenceTheme(frame);
  else doc.documentElement.dataset.theme = 'light';
  // Only the outer account header is supplied by Intelligence; all People
  // markup and event handlers remain the original implementation.
  win.paperAIHeader = frame.dataset.companySection ? () => '' : function () { return win.paiStackedSubnav(); };
  if(!frame.dataset.ai02Workspace)win.initializeIntelligenceWorkspace({
    account:frame.dataset.account, genericSection:frame.dataset.genericSection,
    tab:frame.dataset.companySection?'company':'people',
    company:frame.dataset.companySection==='hierarchy'?'ecosystem':frame.dataset.companySection,people:frame.dataset.peopleSubview||'contacts'
  });
  if(frame.dataset.account){
    const accountStyle=doc.createElement('style');
    accountStyle.textContent='.pai-crumbs-v2{display:none!important}.pai2-full-head .pai-head-inner{height:auto!important;padding:0!important}.pai-generic-page .pai-body{padding-top:24px!important}.pai-ai4{height:auto!important;overflow:visible!important}';
    doc.head.append(accountStyle);
    win.openPaperCompanyAccount=name=>window.selectIntelligenceCompany(name);
    win.openPaperAccount=()=>window.selectIntelligenceCompany('Philips');
    win.closePaperAccount=()=>window.selectIntelligenceCompany(null);
  }
  frame.dataset.runtimeMounted='true';frame._runtimeDocument=doc;
  if(window.parent!==window)window.parent.connectIntelligenceSavant?.(frame);
  connectPeopleLayout(frame);
  if(!window.intelligenceNavigationEnabled)completeIntelligenceWorkspace(frame);
}

// Reveal only the final route, after its local presentation styles are ready.
// Runtime selection and composition happen synchronously before this boundary.
function completeIntelligenceWorkspace(frame) {
  if(!frame.isConnected||frame.dataset.runtimeMounted!=='true')return;
  const doc=frame.contentDocument;
  const reveal=()=>{
    if(!frame.isConnected||frame.contentDocument!==doc)return;
    frame.classList.add('ready');
    frame.nextElementSibling?.matches('.native-people-loading')&&frame.nextElementSibling.remove();
    frame.dispatchEvent(new Event('intelligence:ready'));
  };
  const pending=[...doc.querySelectorAll('link[rel=stylesheet]')].filter(link=>!frame._initialStyles?.has(link)&&!link.disabled&&!link.sheet);
  if(!pending.length){reveal();return;}
  if(frame._styleReadyDocument===doc)return;
  frame._styleReadyDocument=doc;
  Promise.all(pending.map(link=>new Promise((resolve,reject)=>{
    link.addEventListener('load',resolve,{once:true});
    link.addEventListener('error',()=>reject(new Error('Workspace stylesheet unavailable')),{once:true});
    if(link.sheet)resolve();
  }))).then(reveal).catch(()=>{
    if(!frame.isConnected||frame.contentDocument!==doc)return;
    const status=frame.nextElementSibling;if(!status)return;
    status.textContent='Account presentation could not load. ';
    const retry=document.createElement('button');retry.type='button';retry.className='textlink';retry.textContent='Retry';
    retry.onclick=()=>{delete frame.dataset.runtimeMounted;delete frame.dataset.mounted;delete frame.dataset.adaptersMounted;delete frame.dataset.loadAttempt;frame.classList.remove('ready');status.textContent='Loading account…';frame.src=frame.getAttribute('src');};
    status.append(retry);
  });
}

// The page owns vertical scrolling. Only an open record's body scrolls locally.
// Keep the original runtime alive when its overlays move to viewport level.
function connectPeopleLayout(frame) {
  const doc=frame.contentDocument;
  const root=document.documentElement;
  let mirror=null, pending=0, trigger=null, inertNodes=[], previousOverflow='';
  let promoted=false, priorityScroll=null;
  const currentOverlay=()=>doc.querySelector('#overlays [role="dialog"], #overlays .drawer, #overlays .modal');
  const resize=()=>{
    if(mirror || frame.dataset.messageWorkspace==='true' || frame.classList.contains('viewport-overlay') || !frame.isConnected || frame.closest('[hidden]'))return;
    const content=doc.querySelector('#content');
    if(!content)return;
    const height=Math.ceil(content.getBoundingClientRect().height)+(frame.dataset.companySection==='profile'?0:2);
    if(height>0 && frame.style.height!==height+'px')frame.style.height=height+'px';
  };
  const paintBackdrop=(includeBodyStyles=false)=>{
    if(!mirror)return;
    const selector=includeBodyStyles?'style,link[rel="stylesheet"]':'head style,head link[rel="stylesheet"]';
    const styles=[...doc.querySelectorAll(selector)].map(el=>el.outerHTML).join('');
    const app=doc.querySelector('#app').cloneNode(true);
    app.querySelectorAll('script').forEach(el=>el.remove());
    app.querySelectorAll('*').forEach(el=>[...el.attributes].forEach(a=>{if(a.name.startsWith('on'))el.removeAttribute(a.name);}));
    if(includeBodyStyles)app.querySelectorAll('img').forEach(img=>img.loading='lazy');
    const classes=[...doc.documentElement.classList].filter(name=>name!=='people-overlay').join(' ');
    const frameGutter=includeBodyStyles?Math.max(0,doc.defaultView.innerWidth-doc.documentElement.clientWidth):0;
    const passiveStyles=includeBodyStyles?`<style>html,body{overflow:hidden!important;scrollbar-width:none!important}html{padding-inline-end:${frameGutter}px!important}</style>`:'';
    mirror.srcdoc='<!doctype html><html data-theme="'+doc.documentElement.dataset.theme+'" class="'+classes+'"><head><base href="'+new URL('../',location.href).href+'">'+styles+passiveStyles+'</head><body>'+app.outerHTML+'</body></html>';
  };
  doc.addEventListener('other-people:saved',()=>paintBackdrop());

  const promote=(overlay, priority, candidate)=>{
    if(candidate!==mirror||!frame.isConnected||frame.closest('[hidden]')||currentOverlay()!==overlay)return;
    if(priority){
      // Preserve the page's scroll anchor and the space held by a classic scrollbar.
      priorityScroll={x:window.scrollX,y:window.scrollY,anchor:root.style.overflowAnchor,gutter:root.style.scrollbarGutter};
      root.style.overflowAnchor='none';
      if(window.innerWidth>root.clientWidth)root.style.scrollbarGutter='stable';
      candidate.style.removeProperty('position');
      candidate.style.removeProperty('visibility');
      frame.classList.add('priority-synopsis-viewport');
    }
    previousOverflow=root.style.overflow;
    root.style.overflow='hidden';
    const dock=priority?', body > .account-subtab-dock':'';
    inertNodes=[...document.querySelectorAll('body > header, #main > :not(#view), #view > :not(.native-people)'+dock)].filter(el=>!el.inert&&!el.contains(frame));
    inertNodes.forEach(el=>el.inert=true);
    doc.documentElement.classList.add('people-overlay');
    frame.classList.add('viewport-overlay');
    frame.style.setProperty('height','100dvh');
    promoted=true;
    if(priority)window.scrollTo({left:priorityScroll.x,top:priorityScroll.y,behavior:'instant'});
    requestAnimationFrame(()=>overlay.querySelector('button,input,select,[tabindex="0"]')?.focus({preventScroll:true}));
  };

  const removeBackdrop=restoreScroll=>{
    if(!mirror)return;
    if(promoted){
      frame.classList.remove('viewport-overlay');
      frame.classList.remove('priority-synopsis-viewport');
      doc.documentElement.classList.remove('people-overlay');
      frame.style.height=mirror.style.height;
      root.style.overflow=previousOverflow;
      inertNodes.forEach(el=>el.inert=false);inertNodes=[];
    }
    mirror.remove();mirror=null;promoted=false;
    if(priorityScroll){
      if(restoreScroll)window.scrollTo({left:priorityScroll.x,top:priorityScroll.y,behavior:'instant'});
      root.style.overflowAnchor=priorityScroll.anchor;
      root.style.scrollbarGutter=priorityScroll.gutter;
      priorityScroll=null;
    }
  };

  const sync=()=>{
    pending=0;
    if(!frame.isConnected||frame.closest('[hidden]'))return;
    if(frame.dataset.messageWorkspace==='true' || doc.querySelector('#sprouts-message-flow[role="dialog"]'))return;
    const overlay=currentOverlay();
    if(overlay && !mirror){
      trigger=doc.activeElement;
      // A passive, script-free copy keeps the work surface visible behind the
      // scrim while the live runtime hosts the full-window dialog.
      mirror=document.createElement('iframe');
      mirror.className='people-backdrop-copy'; mirror.title='';
      mirror.setAttribute('aria-hidden','true'); mirror.setAttribute('sandbox','');
      mirror.tabIndex=-1; mirror.style.height=frame.style.height;
      const priority=overlay.classList?.contains('priority-synopsis-drawer');
      if(priority){
        // Stage the replacement outside the flow so the live record stays visible until it is styled.
        mirror.style.position='absolute';
        mirror.style.visibility='hidden';
        const candidate=mirror;
        candidate.addEventListener('load',()=>promote(overlay,true,candidate),{once:true});
      }
      paintBackdrop(priority);
      frame.before(mirror);
      if(!priority)promote(overlay,false,mirror);
    }else if(!overlay && mirror){
      removeBackdrop(true);
      const returnTarget=trigger?.isConnected?trigger:trigger?.matches('[data-other-open]')
        ?doc.querySelector('[data-other-open],#stripe-saved-title') : null;
      returnTarget?.focus({preventScroll:true});
      resize();
    }else resize();
  };
  const schedule=()=>{if(!pending&&frame.isConnected&&!frame.closest('[hidden]'))pending=requestAnimationFrame(sync);};
  const observer=new MutationObserver(schedule);
  observer.observe(doc.body,{childList:true,subtree:true});
  const dimensions=new ResizeObserver(schedule);
  const content=doc.querySelector('#content');if(content)dimensions.observe(content);
  const lifetime=new MutationObserver(()=>{
    if(frame.isConnected&&!frame.closest('[hidden]')){schedule();return;}
    if(!frame.isConnected){observer.disconnect();dimensions.disconnect();lifetime.disconnect();frame.removeEventListener('intelligence:ready',schedule);}
    cancelAnimationFrame(pending);pending=0;
    removeBackdrop(false);
  });
  lifetime.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  frame.addEventListener('intelligence:ready',schedule);
  doc.fonts.ready.then(schedule);
  resize();
}
