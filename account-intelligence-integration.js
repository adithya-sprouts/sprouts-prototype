/* Keep the approved intelligence UI and the working workspace as separate surfaces.
   Reference frames inside Intelligence must retain the original account runtime. */
(() => {
  // All workspace instances (including the native People adapter) share account
  // ownership. Contact ownership is deliberately a separate field.
  const ownerKey = 'sprouts-account-owners-v1';
  const readOwners = () => { try { const saved=JSON.parse(localStorage.getItem(ownerKey) || '{}'); return saved && typeof saved==='object' && !Array.isArray(saved) ? saved : {}; } catch (_) { return {}; } };
  function syncOwners() {
    const saved = readOwners();
    PAI_AI4_ACCOUNTS.forEach(a => {
      if (Object.hasOwn(PAI_AI4_OWNER_META, saved[a.domain])) a.owner = saved[a.domain];
      const record=typeof ACCTS==='undefined'?null:ACCTS.find(row=>row.domain===a.domain);
      if(record?._p){const meta=PAI_AI4_OWNER_META[a.owner]||['?',null];record._p.owner=[a.owner,meta[0],meta[1]];}
    });
  }
  syncOwners();
  window.SproutsAccountContext = {
    get(name) { syncOwners(); const a = PAI_AI4_ACCOUNTS.find(a => a.name === name); return a ? {name:a.name, domain:a.domain, owner:a.owner, fit:paiAI4AccountFit(a)} : window.SproutsAccountDrawerContext?.get(name)||null; },
    owners: Object.keys(PAI_AI4_OWNER_META),
    setOwner(name, owner) {
      const a = PAI_AI4_ACCOUNTS.find(a => a.name === name)||window.SproutsAccountDrawerContext?.get(name);
      if (!a || !Object.hasOwn(PAI_AI4_OWNER_META, owner)) return false;
      const previousOwner=a.owner;
      a.owner = owner;
      const record=typeof ACCTS==='undefined'?null:ACCTS.find(row=>row.domain===a.domain);
      if(record?._p){const meta=PAI_AI4_OWNER_META[owner];record._p.owner=[owner,meta[0],meta[1]];}
      try { localStorage.setItem(ownerKey, JSON.stringify({...readOwners(), [a.domain]:owner})); } catch (_) {}
      syncOwners();
      if(previousOwner!==owner)window.SproutsAccountAudit?.record(name,'Changed account owner',`${previousOwner||'Unassigned'} → ${owner}`);
      return true;
    }
  };
  const assignOwner = window.paiAI4AssignOwner;
  window.paiAI4AssignOwner = (name, owner) => {
    if (PAPER_AI.ai4View !== 'contacts') window.SproutsAccountContext.setOwner(name, owner);
    return assignOwner(name, owner);
  };
  window.addEventListener('storage', event => { if (event.key === ownerKey) syncOwners(); });

  // Retain the actual originating nodes: filters, selection, and nested scroll
  // positions survive a full contact record without rebuilding the old account.
  let contactReturn;
  const fullRecord = window.paiOpenFullContactRecord;
  const oldBack = window.paiBackFromContactRecord;
  window.paiOpenFullContactRecord = (...args) => {
    const content = document.getElementById('content');
    if (!content.querySelector('.pai-full-contact-record')) {
      closePaperAIOverlay();
      const scroll = [content, ...content.querySelectorAll('*')].filter(n => n.scrollTop || n.scrollLeft).map(n => [n,n.scrollTop,n.scrollLeft]);
      const nodes = document.createDocumentFragment();
      const focus = document.activeElement;
      while (content.firstChild) nodes.append(content.firstChild);
      contactReturn = {nodes, scroll, focus};
    }
    const result=fullRecord(...args);
    if(contactReturn?.nodes.querySelector('#account-intelligence-surface')){
      const back=content.querySelector('[onclick="paiBackFromContactRecord()"]');
      if(back)back.innerHTML=ic('arrowL','ic xs')+' Back to Account Intelligence';
    }
    return result;
  };
  window.paiBackFromContactRecord = () => {
    if (!contactReturn) return oldBack();
    const saved = contactReturn; contactReturn = null;
    document.getElementById('content').replaceChildren(saved.nodes);
    saved.scroll.forEach(([node,top,left]) => { node.scrollTop=top; node.scrollLeft=left; });
    if (saved.focus?.isConnected) saved.focus.focus({preventScroll:true});
  };
  if (window.top !== window.self) {
    // Read the same source ranking when a reduced surface flattens the groups.
    window.getIntelligenceTechnologyRanks=()=>Object.fromEntries(PAI_COMPANY_TECHNOLOGIES.map(item=>[item[0],item[5]]));
    // The adapter selects the destination before the first account render.
    // Original renderers, records and action callbacks remain the sole owners.
    window.initializeIntelligenceWorkspace = (options = {}) => {
      document.documentElement.dataset.account=options.account||'Philips';
      S.module = 'intelligence';
      if(options.account&&!PAI_AI4_ACCOUNTS.some(a=>a.name===options.account)){
        const supplied=window.parent.parent?.SproutsAccountDrawerContext?.get(options.account);
        if(supplied)PAI_AI4_ACCOUNTS.push(supplied);
      }
      if (options.account === 'list') { closePaperAccount(); return; }
      PAPER_AI.tab = options.tab || 'people';
      PAPER_AI.people = options.people || 'contacts';
      PAPER_AI.company = options.company || 'profile';
      if (options.opportunity) PAPER_AI.opportunity = options.opportunity;
      if (options.account && options.account !== 'Philips') {
        openPaperCompanyAccount(options.account);
        if (options.genericSection && options.genericSection !== 'overview') paiSetGenericCompanyTab(options.genericSection);
      } else openPaperAccount();
    };
    window.intelligenceSavantHasScope=()=>typeof S!=='undefined'&&!!S.nlScope;
    return;
  }
  // The account drawer already registers Philips in the table dataset. Exact
  // pilot searches must not be padded with the generic 50-account demo set.
  const interpretQuery=window.interpret;
  window.interpret=function(query){
    if(/^(?:royal\s+)?philips(?:\.com)?$/i.test(String(query).trim())){
      const pilot=ACCTS.find(account=>account.domain==='philips.com');
      return {entity:'accounts',chips:[{dim:'search',v:String(query).trim(),label:'Company · Philips',o:'explicit',memberIds:[pilot.id]}]};
    }
    return interpretQuery.apply(this,arguments);
  };
  let frame, returnFocus, previousOverflow;
  let savantRuntime=null;
  const savantCallbacks=new Map();
  let tabConversation=null, tabConversationSerial=0;
  const activeSurface=()=>frame||document.getElementById('account-intelligence-drawer-frame');
  const activeTabConversation=()=>tabConversation&&activeSurface()?.isConnected&&tabConversation.owner===activeSurface().contentWindow&&tabConversation.isCurrent();
  function endTabConversation(owner){
    if(!tabConversation||owner&&tabConversation.owner!==owner)return;
    const prior=tabConversation;tabConversation=null;
    window.retireSavantActions?.();window.resetComposerPlaceholder?.();prior.onCancel?.();
  }
  window.beginAccountTabConversation=function(flow){
    if(!activeSurface()?.isConnected||flow.owner!==activeSurface().contentWindow)return false;
    if(!frame)window.accountIntelDrawerRevealSavant?.();
    endTabConversation();releaseSavant();tabConversation={...flow,token:++tabConversationSerial};
    if(typeof S!=='undefined')S.nlScope=null;
    window.setCtx(flow.company+' · Account tab','');window.renderSuggest?.([]);
    window.openPane(true);window.retireSavantActions?.();window.pushSavant(flow.intro);window.nudgeComposer?.('Describe the account tab you need…');
    return true;
  };
  window.replyAccountTabConversation=function(owner,html,actions=[]){
    if(!activeTabConversation()||owner!==tabConversation.owner)return;
    const token=tabConversation.token;window.retireSavantActions?.();
    window.pushSavant(html,{actions:actions.map(a=>({label:a.label,fn:()=>{if(activeTabConversation()&&tabConversation.token===token)window.accountTabConversationAction(token,a.action==='create'?'create':'cancel');}}))});
  };
  window.accountTabConversationAction=function(token,action){if(activeTabConversation()&&tabConversation.token===token)tabConversation.onMessage(action);};
  window.endAccountTabConversation=endTabConversation;
  const originalRoute=window.routeSavant;
  window.routeSavant=function(query){
    if(tabConversation){if(activeTabConversation()){window.pushUser(query);return tabConversation.onMessage(query);}endTabConversation();}
    if(savantRuntime?.frame.isConnected&&!savantRuntime.frame.closest('[hidden]')&&savantRuntime.win.intelligenceSavantHasScope?.())return savantRuntime.win.routeSavant(query);
    return originalRoute.apply(this,arguments);
  };
  function releaseSavant(){
    savantRuntime=null;
    savantCallbacks.forEach((original,name)=>{if(original===undefined)delete window[name];else window[name]=original;});
    savantCallbacks.clear();
  }
  // Keep the original account runtime in charge of its drafts and approvals,
  // but render the conversation in the real, visible workspace companion.
  window.connectIntelligenceSavant=function(nativeFrame){
    if(!activeSurface()||nativeFrame.ownerDocument!==activeSurface().contentDocument)return;
    const win=nativeFrame.contentWindow;
    const lifetime=new MutationObserver(()=>{
      if(nativeFrame.isConnected&&!nativeFrame.closest('[hidden]'))return;
      if(!nativeFrame.isConnected)lifetime.disconnect();
      if(savantRuntime?.win===win){window.retireSavantActions?.();window.resetComposerPlaceholder?.();releaseSavant();}
    });
    lifetime.observe(nativeFrame.ownerDocument.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
    let contextArgs=null;
    const originalContext=win.setCtx;
    win.setCtx=function(...args){contextArgs=args;if(savantRuntime?.win===win&&nativeFrame.isConnected&&!nativeFrame.closest('[hidden]'))window.setCtx(...args);return originalContext.apply(this,args);};
    const bindCallbacks=value=>{
      const source=typeof value==='string'?value:JSON.stringify(value||{});
      for(const match of source.matchAll(/\b((?:pai|paperAI)[A-Za-z0-9_]+)\s*\(/g)){
        const name=match[1];if(typeof win[name]!=='function')continue;
        if(!savantCallbacks.has(name))savantCallbacks.set(name,window[name]);
        window[name]=(...args)=>nativeFrame.isConnected&&!nativeFrame.closest('[hidden]')?win[name](...args):undefined;
      }
    };
    const activate=()=>{if(!frame)window.accountIntelDrawerRevealSavant?.();if(savantRuntime?.win!==win)releaseSavant();savantRuntime={frame:nativeFrame,win};if(contextArgs)window.setCtx(...contextArgs);window.renderSuggest?.([]);};
    win.queueSavantContextPrompt=(html,opts,placeholder)=>{if(!nativeFrame.isConnected||nativeFrame.closest('[hidden]'))return;activate();bindCallbacks(html);bindCallbacks(opts);return window.queueSavantContextPrompt(html,opts,placeholder);};
    for(const name of ['pushSavant','pushUser','retireSavantActions','resetComposerPlaceholder','pushEvt']){
      const original=win[name];if(typeof original!=='function')continue;
      win[name]=function(...args){if(!nativeFrame.isConnected||nativeFrame.closest('[hidden]'))return;if(savantRuntime?.win!==win)return original.apply(this,args);args.forEach(bindCallbacks);return window[name](...args);};
    }
  };
  const host = document.getElementById('content');
  // Per-tab, per-entry restoration supplements the existing workspace owner.
  // Native frames returned above and can never read or write this marker.
  const surfaceKey='sprouts-intelligence-surface-v1:'+location.pathname+location.search;
  const listFields=['ai4View','ai4Mode','ai4Query','ai4FiltersOpen','ai4FilterApplied','ai4HiddenAccounts','ai4HiddenContacts'];
  const routeViews=new Set(['briefing','dna','capital','ecosystem','hierarchy','news','patents','products','topics','people','signals','opportunities','technologies','competition','activities','innovation']);
  let surfaceReturn=null;
  const clearSurface=()=>{try{sessionStorage.removeItem(surfaceKey);}catch(_){}};
  function nodePath(node){
    const path=[];
    while(node&&node!==host){const parent=node.parentElement;if(!parent)return null;path.unshift([...parent.children].indexOf(node));node=parent;}
    return node===host?path:null;
  }
  function resolvePath(path){
    if(!Array.isArray(path)||path.length>30||path.some(index=>!Number.isInteger(index)||index<0||index>10000))return null;
    return path.reduce((node,index)=>node?.children[index],host)||null;
  }
  function captureUnderlay(){
    const listState={};
    if(host.querySelector('.pai-ai4'))listFields.forEach(key=>{const value=PAPER_AI[key];listState[key]=value instanceof Set?[...value]:value;});
    return {module:S.module,listState,focus:nodePath(returnFocus),scroll:[host,...host.querySelectorAll('*')].filter(node=>node!==frame&&(node.scrollTop||node.scrollLeft)).map(node=>({path:nodePath(node),top:node.scrollTop,left:node.scrollLeft}))};
  }
  function restoreScroll(saved){
    if(!Array.isArray(saved))return;
    saved.slice(0,200).forEach(item=>{if(!item||typeof item!=='object')return;const node=resolvePath(item.path);if(!node)return;node.scrollTop=Number.isFinite(item.top)?Math.max(0,item.top):0;node.scrollLeft=Number.isFinite(item.left)?Math.max(0,item.left):0;});
  }
  function surfaceRoute(url){
    const company=url.searchParams.get('company')||'Philips',view=url.hash.slice(1)||'briefing';
    let custom=false;
    if(/^custom-[\w-]+$/.test(view)){try{const tabs=JSON.parse(localStorage.getItem('sprouts.accountTabs.v1')||'{}')[company]?.custom;custom=Array.isArray(tabs)&&tabs.some(tab=>tab.id===view);}catch{}}
    if(!PAI_AI4_ACCOUNTS.some(account=>account.name===company)||(!routeViews.has(view)&&!custom))return null;
    const sub=url.searchParams.get('subview')||'';
    const subview=view==='people'&&['org','relationship','workforce'].includes(sub)||view==='opportunities'&&sub==='potential'?sub:'';
    return {company,view,subview};
  }
  function saveSurface(){
    if(!frame?.isConnected){clearSurface();return;}
    let url=new URL(frame.src,location.href);
    try{const live=new URL(frame.contentWindow.location.href),canonicalPath=path=>path.replace(/\/index(?:\.html)?$/,'/').replace(/\.html$/,'').replace(/\/$/,'');if(live.origin===location.origin&&canonicalPath(live.pathname)===canonicalPath(url.pathname))url=live;}catch(_){}
    const route=surfaceRoute(url);if(!route)return;
    try{sessionStorage.setItem(surfaceKey,JSON.stringify({version:1,route,underlay:surfaceReturn}));}catch(_){}
  }
  function restoreSurface(){
    if(frame)return;
    let saved;try{saved=JSON.parse(sessionStorage.getItem(surfaceKey)||'null');}catch(_){clearSurface();return;}
    if(!saved)return;
    if(saved.version!==1||!saved.route||!saved.underlay||saved.underlay.module!==S.module||!document.getElementById('authGate')?.hidden){clearSurface();return;}
    const candidate=new URL('intelligence-lab/index.html?v=20261028-committee-remove-r18',location.href);candidate.searchParams.set('company',saved.route.company);candidate.hash=saved.route.view;
    if(saved.route.subview)candidate.searchParams.set('subview',saved.route.subview);
    const route=surfaceRoute(candidate);if(!route){clearSurface();return;}
    if(S.module==='intelligence'&&host.querySelector('.pai-ai4')&&saved.underlay.listState){
      listFields.forEach(key=>{const value=saved.underlay.listState[key];if(PAPER_AI[key] instanceof Set){if(Array.isArray(value)&&value.length<200&&value.every(item=>typeof item==='string'))PAPER_AI[key]=new Set(value);}else if(typeof value===typeof PAPER_AI[key])PAPER_AI[key]=value;});
      renderPaperAccountIntelligence();
    }
    restoreScroll(saved.underlay.scroll);
    open(route.company,{route,underlay:saved.underlay});
  }
  const inertState = new Map();
  function close(restoreFocus = true) {
    clearSurface();
    if (!frame) return;
    endTabConversation();releaseSavant();
    frame.contentWindow?.disposeIntelligenceBriefing?.();
    frame.remove(); frame = null;
    host.style.overflow = previousOverflow;
    inertState.forEach((value, node) => { node.inert = value; });
    inertState.clear();
    window.AccountIntelControls?.flushList();
    // Patch owner labels only; never replace the source list or its scroll state.
    PAI_AI4_ACCOUNTS.forEach(a => {
      host.querySelectorAll('button[onclick]').forEach(button => {
        if (button.getAttribute('onclick')?.includes('paiAI4OwnerMenu(event,') && button.getAttribute('onclick').includes("'"+a.name+"'")) {
          const box=document.createElement('span'); box.innerHTML=paiAI4OwnerChip(a); button.replaceWith(box.firstElementChild);
        }
      });
    });
    restoreScroll(surfaceReturn?.scroll);
    if(restoreFocus){const focus=returnFocus?.isConnected?returnFocus:resolvePath(surfaceReturn?.focus);focus?.focus({preventScroll:true});}
    surfaceReturn=null;
  }
  function open(name = 'Philips', restoration = null) {
    if (frame && !frame.isConnected) close(false);
    if (frame) return;
    returnFocus = restoration?resolvePath(restoration.underlay.focus):document.activeElement;
    surfaceReturn=restoration?.underlay||captureUnderlay();
    previousOverflow = host.style.overflow;
    const url = new URL('intelligence-lab/index.html?v=20261028-committee-remove-r18', location.href);
    url.searchParams.set('revision', 'ai02-content-3');
    url.searchParams.set('embedded', '1');
    const navigationFlag = new URL(location.href).searchParams.get('ai02');
    if (navigationFlag === '0' || navigationFlag === '1') url.searchParams.set('ai02', navigationFlag);
    if (name !== 'Philips') url.searchParams.set('company', name);
    url.hash = restoration?.route.view||'briefing';
    if(restoration?.route.subview)url.searchParams.set('subview',restoration.route.subview);
    frame = document.createElement('iframe');
    frame.id = 'account-intelligence-surface';
    frame.title = 'Account Intelligence';
    frame.src = url.href;
    frame.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;z-index:10;background:var(--canvas);color-scheme:inherit';
    [...host.children].forEach(node => {
      inertState.set(node, node.inert); node.inert = true;
    });
    host.style.overflow = 'hidden';
    host.append(frame);
    const openedFrame=frame;
    frame.addEventListener('load', () => {
      if(frame!==openedFrame||!openedFrame.isConnected)return;
      try{openedFrame.contentWindow.intelligenceRouteChanged=()=>{if(frame===openedFrame)saveSurface();};}catch(_){}
      saveSurface();openedFrame.focus();
    }, {once:true});
    saveSurface();
  }
  document.getElementById('nav')?.addEventListener('click', event => {
    if (event.target.closest('.nv-item:not(.nv-savant)')) contactReturn = null;
    if (event.target.closest('.nv-item:not(.nv-savant)')) close(false);
  }, true);
  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin) return;
    if (event.data?.type === 'sprouts:intelligence:close') close();
  });
  const openNativeAccount = window.openPaperCompanyAccount;
  window.openPaperAccount = () => open('Philips');
  window.openPhilipsAccountIntelligence = () => open('Philips');
  window.openPaperCompanyAccount = name => {
    const record=PAI_AI4_ACCOUNTS.find(account=>account.name===name);
    return record&&record.intel!=='Ready'?openNativeAccount(name):open(name);
  };
  window.addEventListener('pagehide',saveSurface);
  window.addEventListener('beforeunload',saveSurface);
  function resumeTabConversation(){
    const params=new URLSearchParams(location.search),name=params.get('accountTabRequest');
    if(!name||!PAI_AI4_ACCOUNTS.some(a=>a.name===name))return;
    const edit=params.get('accountTabEdit');params.delete('accountTabRequest');params.delete('accountTabEdit');
    history.replaceState(history.state,'',location.pathname+(params.size?'?'+params:'')+location.hash);
    close(false);window.goModule('intelligence');open(name);
    frame.addEventListener('load',()=>frame?.contentWindow.AccountTabs?.start(edit),{once:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>queueMicrotask(resumeTabConversation),{once:true});else queueMicrotask(resumeTabConversation);
  // workspace-navigation.js runs later in this parser turn and owns the list.
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restoreSurface,{once:true});else restoreSurface();
})();
