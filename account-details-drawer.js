/* The finalized Account Intelligence runtime owns drawer content as well. */
(() => {
  const originalRender = renderAccountDetailsDrawer;
  const host = () => document.getElementById('overlays');
  const frame = () => host()?.querySelector('#account-intelligence-drawer-frame');
  let originalInert = false;
  let returnFocus = null, fromProspects = false, current = null, records = [];
  const e = value => esc(String(value ?? ''));
  // Keep the existing numeric account ID contract for list navigation.
  PHILIPS_ACCOUNT.id = _id++;
  Object.assign(PHILIPS_ACCOUNT,{
    logo:'assets/companies/philips.png',
    _p:{stage:'Opportunity',owner:['Unassigned','?',null],priority:'Act now',added:false,addedWhen:'2d ago',addedAt:Date.now()-2*864e5,lastTouch:'—',contactsN:17,verified:PAI_CONTACTS.filter(person=>person.email).length,source:'Account Intelligence',tasks:[],facts:{revenue:{v:'$18.7B',hard:false,src:'Account Intelligence'},empCount:{v:'92,993',hard:false,src:'Account Intelligence'},stagef:{v:'Public',hard:true,src:'Account Intelligence'},hq:{v:'Amsterdam, Netherlands',hard:true,src:'Account Intelligence'}}}
  });
  if(!ACCTS.some(a=>a.name==='Philips')) ACCTS.push(PHILIPS_ACCOUNT);
  DIMS.accountName={label:'Company',op:'is',icon:'building',values:['Philips'],test:(a,value)=>a.name===value};
  if(!QUERIES.some(query=>query.re?.test?.('philips'))) QUERIES.unshift({re:/^(?:(?:find|show|search for|show me)\s+)?philips(?:\.com)?[.!?]?$/i,entity:'accounts',chips:[{dim:'accountName',v:'Philips',o:'inferred'}]});
  renderNav();


  window.SproutsAccountDrawerContext = {
    renderSignals(name) {
      const account = records.find(row => row.name === name);
      return fromProspects && account ? window.ProspectsAccountSignals?.drawer(account) : undefined;
    },
    records: () => records.map(a => ({name:a.name,domain:a.domain,logo:a.logo})),
    get(name) {
      const a=records.find(row=>row.name===name)||ACCTS.find(row=>row.name===name);if(!a)return null;
      const approved=PAI_AI4_ACCOUNTS.find(row=>row.name===name);
      const record=approved || {name:a.name,domain:a.domain,owner:a._p?.owner?.[0]||'Unassigned',fit:Number.isFinite(a.fit)?`${a.fit}%`:'Not assessed',headcount:a.empCount||a.employees||'Not recorded',pipeline:a._p?.stage||'Not recorded',intel:'Review',noTrigger:true};
      return {...record,revenueSummary:a._p?.facts?.revenue?.v||(Number.isFinite(a.revenue)?`$${a.revenue>=1000?(a.revenue/1000).toFixed(1)+'B':a.revenue+'M'}`:null),fundingSummary:Number.isFinite(a.totalF)?`$${a.totalF}M`:null};
    },
    changed(name) {current=records.find(a=>a.name===name)||current;const el=frame();if(el){el.title=name+' Account Intelligence';el.parentElement.setAttribute('aria-label',name+' account details');}}
  };
  window.accountIntelDrawerClose = () => {
    if(!frame())return;
    window.endAccountTabConversation?.(frame().contentWindow);
    document.getElementById('app').inert=originalInert;
    host().classList.remove('ai-drawer-with-savant');
    fromProspects?closePDrawer():closeDrawer();
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
    returnFocus=null;
  };
  window.accountIntelDrawerFull = () => {
    const name=current?.name;if(!name)return;
    accountIntelDrawerClose();
    name==='Philips'?openPhilipsAccountIntelligence():openPaperCompanyAccount(name);
  };
  window.accountIntelDrawerSegment = () => {if(current){const id=current.id;accountIntelDrawerClose();S.selection.add(id);openSegments();}};
  // Reveal the existing workspace companion alongside the same mounted account.
  window.accountIntelDrawerRevealSavant = () => {
    document.getElementById('app').inert=originalInert;
    host().classList.add('ai-drawer-with-savant');
    window.openPane(true);
  };
  const sizeCompanion=()=>{
    const sheet=frame()?.parentElement;
    if(sheet&&host().classList.contains('ai-drawer-with-savant'))sheet.style.width=document.getElementById('content').getBoundingClientRect().width+'px';
  };
  new ResizeObserver(sizeCompanion).observe(document.getElementById('content'));
  new MutationObserver(()=>{if(returnFocus&&!frame()){document.getElementById('app').inert=originalInert;host().classList.remove('ai-drawer-with-savant');returnFocus=null;}}).observe(host(),{childList:true});

  document.addEventListener('click',event=>{if(frame()&&event.target.closest('.nv-item'))accountIntelDrawerClose();},true);
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==frame()?.contentWindow)return;
    if(event.data?.type==='sprouts:intelligence:close')accountIntelDrawerClose();
  });
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&frame()&&!document.querySelector('#popRoot .pop')){
      event.preventDefault();event.stopImmediatePropagation();accountIntelDrawerClose();
    }
  },true);
  renderAccountDetailsDrawer = function(a,list,index,options={}) {
    if(!a)return originalRender(a,list,index,options);
    if(!frame()){returnFocus=document.activeElement;originalInert=document.getElementById('app').inert;document.getElementById('app').inert=true;}
    current=a;records=list;fromProspects=!!S.pDrawer;
    const url=new URL('intelligence-lab/index.html',location.href);
    url.searchParams.set('v','20261015-surface-matrix');url.searchParams.set('embedded','1');url.searchParams.set('drawer','1');
    url.searchParams.set('surface',fromProspects?'prospect':'search');
    if(a.name!=='Philips')url.searchParams.set('company',a.name);
    url.hash=fromProspects&&options.initial==='signals'?'signals':'dna';
    host().innerHTML=`<div class="scrim" onclick="accountIntelDrawerClose()"></div><aside class="drawer ai-drawer" role="dialog" aria-modal="true" aria-label="${e(a.name)} account details"><iframe id="account-intelligence-drawer-frame" title="${e(a.name)} Account Intelligence" src="${e(url.href)}"></iframe><footer class="ai-drawer-footer"><button class="btn ghost" onclick="accountIntelDrawerFull()">View full record ${ic('arrowR','ic xs')}</button><button class="btn primary" onclick="accountIntelDrawerSegment()">Add to segment</button></footer></aside>`;
    const outer=frame(),observed=new WeakSet();
    const watchNested=()=>{
      if(!outer.isConnected)return;
      let open=false;
      const scan=doc=>{
        if(!doc?.body)return;
        if(!observed.has(doc)){observed.add(doc);const observer=new MutationObserver(watchNested);observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden','open']});outer.addEventListener('load',()=>observer.disconnect(),{once:true});}
        if([...doc.querySelectorAll('#overlays .drawer,#overlays [role=dialog],dialog[open],.account-company-picker,.owner-menu')].some(el=>el.getClientRects().length))open=true;
        doc.querySelectorAll('iframe').forEach(child=>{if(!observed.has(child)){observed.add(child);child.addEventListener('load',watchNested);}try{if(child.getClientRects().length)scan(child.contentDocument);}catch{}});
      };
      try{scan(outer.contentDocument);}catch{}
      const footer=outer.parentElement.querySelector('.ai-drawer-footer');if(footer)footer.hidden=open;
    };
    outer.addEventListener('load',()=>{outer.focus();watchNested();});
  };
})();
