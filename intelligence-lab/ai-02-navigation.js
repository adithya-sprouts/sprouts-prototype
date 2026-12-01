/* AI-02 owns one route transaction: company, section, cache and history.
   ?ai02=0 retains the legacy renderer. Source data stays in its original runtime. */
(() => {
  if (!window.intelligenceNavigationEnabled) return;
  const originalRender = window.render;
  const surface=window.accountSurface;
  const research = [['dna','Profile'],['capital','Financials'],['ecosystem','Ecosystem'],['hierarchy','Corporate hierarchy'],['news','News & Mentions'],['patents','Patents & IP'],['products','Products'],['topics','Trends']];
  const primary = [['briefing',"What’s new"],['research','Company'],['people','People & Hiring'],['signals','Signals'],['opportunities','Opportunities'],['technologies','Technologies'],['competition','Competition'],['activities','Activities']];
  const native = new Set(['briefing','signals','opportunities','activities','technologies','competition']);
  const innovationRoutes = {patents:'Patents',products:'Products',topics:'Company topics'};
  const cacheable = new Set(['dna','ecosystem','hierarchy','news']);
  const knownViews = new Set([...primary,...research].map(([key])=>key));
  const companyViewCache = new Map();
  const accessFor=company=>{try{return !surface?.restricted&&window.parent!==window?window.parent?.AccountIntelControls?.state(company):null;}catch{return null;}};
  const subviews={people:{setter:'paperAISetPeople',values:['contacts','org','relationship','workforce'],fallback:'contacts'},opportunities:{setter:'paperAISetOpportunity',values:['potential'],fallback:'potential'}};
  let currentCompany='Philips',activeView='',activeInitial='',lastResearch='dna';
  let routeVersion=0;
  let disposeBriefing;
  let disposeCompetition;
  window.disposeIntelligenceBriefing=()=>{disposeBriefing?.();disposeBriefing=null;};
  window.addEventListener('pagehide',event=>{if(!event.persisted){window.disposeIntelligenceBriefing();disposeCompetition?.();}});
  window.intelligenceActiveView=()=>activeView;
  function normalize(view,initial,company=currentCompany){
    if(view==='research')view=lastResearch;
    if(view==='company'){view=({profile:'dna',ecosystem:'ecosystem',hierarchy:'hierarchy',news:'news',patents:'patents',products:'products',topics:'topics',financials:'capital'})[initial]||'dna';initial='';}
    if(view==='whatsnew')view='briefing';
    if(view==='innovation'){view=Object.keys(innovationRoutes).find(key=>innovationRoutes[key]===initial)||'products';initial='';}
    if(surface?.restricted){view=surface.route(view);if(view==='people')initial='';}
    const config=subviews[view];
    if(config)initial=config.values.includes(initial)&&initial!==config.fallback?initial:'';
    return {view:knownViews.has(view)||view==='accounts'||window.AccountTabs?.exists(company,view)?view:'briefing',initial:initial||''};
  }
  function paint(){
    if(currentCompany===null){document.querySelector('#navigation').hidden=true;return;}
    document.querySelector('#navigation').hidden=false;
    const isResearch=!surface?.restricted&&research.some(([key])=>key===activeView);
    if(isResearch)lastResearch=activeView;
    const button=(key,label,selected)=>`<button type="button" data-ai02-view="${key}" aria-current="${selected?'page':'false'}">${label}</button>`;
    document.querySelector('#navigation').innerHTML=`<div class="ai02-primary" aria-label="Account sections">${surface?.restricted?surface.tabs.map(([key,label,glyph])=>button(key,icon(glyph)+label,key===activeView)).join(''):window.AccountTabs?AccountTabs.nav(currentCompany,activeView):primary.map(([key,label])=>button(key,label,key===(isResearch?'research':activeView))).join('')}</div>`+(isResearch?`<div class="ai02-research" aria-label="Company sections">${research.map(([key,label])=>button(key,label,key===activeView)).join('')}</div>`:'');
    document.querySelectorAll('#view>.ai02-research').forEach(node=>node.remove());
    const researchNav=document.querySelector('#navigation>.ai02-research'),heading=document.querySelector('#view>.section-head');
    if(researchNav&&heading)heading.after(researchNav);
  }
  function writeHistory(company,view,initial,mode){
    const url=new URL(location.href);
    if(company&&company!=='Philips')url.searchParams.set('company',company);else url.searchParams.delete('company');
    if(initial)url.searchParams.set('subview',initial);else url.searchParams.delete('subview');
    url.hash=view;
    if(url.href!==location.href)history[mode==='push'?'pushState':'replaceState'](null,'',url);
    window.intelligenceRouteChanged?.();
  }
  // Preserve each native setter as the rendering owner. Only its route state
  // is mirrored here; selecting a subtab never rebuilds the containing iframe.
  window.installIntelligenceSubviewSync=function(frame,view){
    const config=subviews[view],win=frame.contentWindow,doc=frame.contentDocument;
    if(!config||typeof win?.[config.setter]!=='function')return;
    if(frame._intelligenceSubviewSync?.document===doc)return;
    const original=win[config.setter];
    const isActive=()=>currentCompany==='Philips'&&activeView===view&&frame.isConnected&&frame.contentDocument===doc&&!frame.closest('[hidden]')&&document.querySelector('#view')?.contains(frame);
    const remember=sub=>{
      if(view==='people')frame.dataset.peopleSubview=sub;else frame.dataset.ai02Subview=sub;
      const root=document.querySelector('#view');if(root)root.dataset.routeInitial=sub===config.fallback?'':sub;
    };
    frame._intelligenceSubviewSync={view,document:doc,apply(initial){
      if(!isActive())return false;
      const sub=surface?.restricted&&view==='people'?'contacts':config.values.includes(initial)?initial:config.fallback;
      original.call(win,sub);remember(sub);return true;
    }};
    win[config.setter]=function(sub,...args){
      if(!isActive())return;
      if(surface?.restricted&&view==='people'&&sub!=='contacts')return;
      const result=original.call(this,sub,...args);
      if(config.values.includes(sub)){
        remember(sub);activeInitial=sub===config.fallback?'':sub;
        writeHistory(currentCompany,activeView,activeInitial,'push');
      }
      return result;
    };
  };
  function stashCurrent(){
    const root=document.querySelector('#view');
    // Ownership belongs to the outgoing root, never the incoming company.
    if(root?.dataset.intelligenceUnavailable==='true'||root?.dataset.routeCompany!=='Philips'||!cacheable.has(root.dataset.routeView))return;
    const key=JSON.stringify([root.dataset.routeCompany,root.dataset.routeView]);
    const previous=companyViewCache.get(key);
    if(previous&&previous.root!==root)previous.root.remove();
    companyViewCache.set(key,{root,state:{...state}});
    root.hidden=true;root.inert=true;root.removeAttribute('id');
    root.querySelectorAll('[id]').forEach(node=>{node.dataset.cachedId=node.id;node.removeAttribute('id');});
    const replacement=document.createElement('div');replacement.id='view';root.after(replacement);
  }
  function closeActiveDetails(){
    document.querySelector('#detail[open]')?.close();
    // Backdrop copies are sandboxed opaque-origin documents, not runtimes.
    document.querySelector('#view')?.querySelectorAll('iframe#native-people').forEach(frame=>{
      try{frame.contentWindow?.closePaperAIOverlay?.();frame.contentWindow?.closePop?.();}
      catch(error){if(error.name!=='SecurityError')throw error;}
    });
  }
  function navigate(view,initial,options={}){
    const company=Object.hasOwn(options,'company')?options.company:currentCompany;
    const requested=normalize(view,initial,company);
    const resolved=surface?.restricted?requested.view:window.AccountTabs?.resolve(company,requested.view)||requested.view;
    const next=normalize(resolved,requested.initial,company);
    if(company===null){next.view='accounts';next.initial='';}
    writeHistory(company,next.view,next.initial,options.history||'push');
    let cleaned=false;
    if(!options.force&&company===currentCompany&&next.view===activeView){
      if(next.initial===activeInitial)return;
      const sync=document.querySelector('#view')?.querySelector('#native-people')?._intelligenceSubviewSync;
      if(sync?.view===next.view){closeActiveDetails();cleaned=true;if(sync.apply(next.initial)){activeInitial=next.initial;return;}}
    }
    if(!cleaned)closeActiveDetails();
    window.disposeIntelligenceBriefing();
    disposeCompetition?.();disposeCompetition=null;
    window.AccountTabs?.beforeNavigate();
    stashCurrent();
    currentCompany=company;activeView=next.view;activeInitial=next.initial;routeVersion++;
    window.syncIntelligenceCompany?.(company);
    document.body.dataset.section=activeView;
    const key=JSON.stringify([company,activeView]);
    const access=accessFor(company),unavailable=access&&access.status!=='Ready';
    const cached=!unavailable&&company==='Philips'&&!activeInitial?companyViewCache.get(key):null;
    let root=document.querySelector('#view');
    if(unavailable){
      state.view=activeView;state.tab='';state.query='';root.dataset.intelligenceUnavailable='true';
      const unavailableContent=access.status==='Disabled'
        ?`<img src="media/deep-intelligence-hidden.png" alt="" aria-hidden="true"><h3>Intelligence is hidden</h3><p>Your saved company insights are safe. Restore them whenever you’re ready.</p><button type="button" class="pai-control" onclick="window.parent.AccountIntelControls.restore('${esc(company)}',this)">Restore intelligence</button>`
        :access.status==='Queued'||access.status==='Running'
          ?`<img src="media/deep-intelligence-hidden.png" alt="" aria-hidden="true"><h3>${access.status==='Queued'?'Intelligence is queued':'Preparing intelligence'}</h3><p>We’re getting this account’s deeper insights ready. They’ll appear here when available.</p>`
          :access.status==='Paused'
            ?`<h3>Intelligence is paused</h3><p>Saved insights remain here. Resume monitoring to continue receiving updates.</p>`
            :`<h3>Intelligence unavailable</h3><p>Insights for this account aren’t available right now.</p>`;
      root.innerHTML=`<section class="empty account-intel-unavailable" role="status">${unavailableContent}</section>`;
    }else if(cached){
      root.remove();root=cached.root;root.id='view';root.hidden=false;root.inert=false;
      root.querySelectorAll('[data-cached-id]').forEach(node=>{node.id=node.dataset.cachedId;delete node.dataset.cachedId;});
      Object.assign(state,cached.state);
    }else{
      root.classList.remove('company-workspace');delete root.dataset.companyView;
      const prospectSignals = surface?.surface === 'prospect' && activeView === 'signals' && window.parent?.SproutsAccountDrawerContext?.renderSignals?.(company);
      if(prospectSignals){
        state.view=activeView;state.tab='';state.query='';root.innerHTML=prospectSignals;
      }else if(!surface?.restricted&&window.AccountTabs?.exists(company,activeView)){
        state.view=activeView;state.tab='';state.query='';root.innerHTML=AccountTabs.render(company,activeView);
      }else if(company===null||company!=='Philips'){
        state.view=activeView;state.tab='';state.query='';
        const title=[...primary,...research].find(([key])=>key===activeView)?.[1]||'Company';
        if(company===null||(!surface?.restricted&&company==='Stripe'&&activeView==='people')||['briefing','signals','opportunities'].includes(activeView)||(surface?.restricted&&activeView==='dna')){
          const account=company||'list';
          root.innerHTML=`<section class="native-people account-reference"><iframe id="native-people" title="${company?esc(company)+' account intelligence':'Account Intelligence accounts'}" data-account="${esc(account)}" ${company?`data-generic-section="${['briefing','dna'].includes(activeView)?'overview':activeView}"`:''} src="../discover-prototype-v2.html?skipAuth=1&intelligenceRuntime=1" onload="mountNativePeople(this)"></iframe><p class="native-people-loading" role="status">Loading account…</p></section>`;
        }else if(surface?.restricted&&activeView==='capital')root.innerHTML=window.accountPreviewFinancials(company);
        else root.innerHTML=head(title)+`<div class="empty"><h3>No ${esc(title.toLowerCase())} data available for ${esc(company)}</h3><p>No source dataset has been connected to this section in the prototype.</p><button class="outline" data-ai02-view="briefing">View available account information</button></div>`;
      }else if(activeView==='competition'&&window.mountPhilipsCompetition){
        state.view=activeView;state.tab='';state.query='';
        disposeCompetition=window.mountPhilipsCompetition(root);
      }else if(activeView==='briefing'&&window.parent!==window&&window.parent?.SproutsDirectBriefing){
        state.view=activeView;state.tab='';state.query='';
        root.innerHTML='<section class="direct-briefing" aria-label="What’s new"></section>';
        disposeBriefing=window.parent.SproutsDirectBriefing.mount(root.firstElementChild,(tab,sub)=>render(tab,sub));
      }else if(innovationRoutes[activeView])originalRender('innovation',innovationRoutes[activeView]);
      else if(!native.has(activeView)){
        originalRender(activeView,activeInitial||undefined);
        if(activeView==='people'&&activeInitial)root.querySelector('#native-people').dataset.peopleSubview=activeInitial;
      }else{
        state.view=activeView;state.tab='';state.query='';
        const title=primary.find(([key])=>key===activeView)[1],subview='potential';
        root.innerHTML=`<section class="native-people"><iframe id="native-people" data-ai02-workspace="${activeView}" data-ai02-subview="${subview}" title="${title} workspace" src="../discover-prototype-v2.html?skipAuth=1&intelligenceRuntime=1${activeView==='opportunities'?'&ui=20261028-committee-insight-r16':activeView==='signals'?'&ui=20261023-signal-card-v2':''}" onload="mountAI02Workspace(this)"></iframe><p class="native-people-loading" role="status">${activeView==='opportunities'?'Opening opportunities…':`Loading ${title}…`}</p></section>`;
      }
    if(company==='Philips')window.unifyIntelligenceContent?.(activeView);
    }
    if(!unavailable)delete root.dataset.intelligenceUnavailable;
    root.dataset.routeCompany=company||'';root.dataset.routeView=activeView;root.dataset.routeInitial=activeInitial;root.dataset.routeVersion=String(routeVersion);
    paint();
  }
  window.refreshIntelligenceAccess=()=>navigate(activeView,activeInitial,{history:'replace',force:true});
  window.refreshIntelligenceTabs=()=>{if(accessFor(currentCompany)&&accessFor(currentCompany).status!=='Ready')return window.refreshIntelligenceAccess();paint();if(window.AccountTabs?.exists(currentCompany,activeView))document.querySelector('#view').innerHTML=AccountTabs.render(currentCompany,activeView);};
  window.render=(view,initial)=>navigate(view,initial);
  window.renderIntelligenceAccount=(company,options={})=>{navigate(options.view||'briefing',options.initial,{company,history:options.history||'push'});return true;};
  window.mountAI02Workspace=function(frame){
    if(!frame.isConnected)return;
    mountNativePeople(frame);
    if(frame.dataset.runtimeMounted!=='true'||frame.dataset.ai02Mounted==='true')return;
    frame.dataset.ai02Mounted='true';
    const win=frame.contentWindow,workspace=frame.dataset.ai02Workspace;
    win.initializeIntelligenceWorkspace({tab:workspace==='briefing'?'whatsnew':workspace,opportunity:frame.dataset.ai02Subview});
    window.installIntelligenceSubviewSync(frame,workspace);
    const setTab=win.paperAISetTab;
    win.paperAISetTab=(tab,sub)=>{
      if(!frame.isConnected||frame.closest('[hidden]'))return;
      if(native.has(tab)||['people','company','whatsnew'].includes(tab)){
        if(tab===workspace){if(sub&&workspace==='opportunities')return win.paperAISetOpportunity(sub);return setTab(tab,sub);}
        render(tab,sub);
      }else setTab(tab,sub);
    };
    win.paperAISetCompany=tab=>{if(frame.isConnected&&!frame.closest('[hidden]'))render('company',tab);};
    completeIntelligenceWorkspace(frame);
    if(workspace==='opportunities'&&Array.isArray(window.pendingConnectedOpportunity)){
      const opportunity=window.pendingConnectedOpportunity;
      window.pendingConnectedOpportunity=null;
      win.openPaperOpportunityDetail?.('crm',...opportunity);
    }
  };
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-ai02-view]');if(!button)return;
    const key=button.dataset.ai02View;if(key===activeView)return;render(key);
    document.querySelector(`[data-ai02-view="${key}"]`)?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});
  });
  document.addEventListener('keydown',event=>{
    const button=event.target.closest('[data-ai02-view]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();const buttons=[...button.parentElement.querySelectorAll('button')],i=buttons.indexOf(button);
    buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(i+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length].focus();
  });
  function replay(){
    const url=new URL(location.href),requested=url.searchParams.get('company')||'Philips';
    const company=url.hash==='#accounts'&&!surface?.restricted?null:window.intelligenceCompanyCatalog.accounts.some(account=>account.name===requested)?requested:'Philips';
    window.intelligenceHistoryReplay=true;
    try{navigate(url.hash.slice(1)||'briefing',url.searchParams.get('subview'),{company,history:'replace'});}
    finally{window.intelligenceHistoryReplay=false;}
  }
  // Both browser events may fire for one traversal. The identical-route guard
  // makes replay idempotent, including iframe identity and pending loads.
  window.addEventListener('popstate',replay);window.addEventListener('hashchange',replay);
  replay();
})();
