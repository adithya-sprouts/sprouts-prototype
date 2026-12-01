/* Subtract from the approved renderers. Source records, actions and component
   anatomy remain owned by the full account implementation. */
(() => {
  const policy=window.accountSurface;
  if(!policy)return;
  if(policy.surface==='prospect'){
    for(const file of ['philips-signals.css','prospects-account-signals.css']){
      const sheet=document.createElement('link');
      sheet.rel='stylesheet';sheet.href='../'+file+'?v=20261123-prospect-signal-metadata-r2';
      document.head.append(sheet);
    }
    window.parent.PhilipsSignalPresentation?.bindSourcePreviews(document);
  }
  window.accountPreviewFinancials=company=>{
    const record=window.parent.SproutsAccountDrawerContext?.get(company);
    const facts=[['Reported revenue',record?.revenueSummary],['Reported funding',record?.fundingSummary]].filter(([,value])=>value);
    return head('Financials')+(facts.length?`<div class="financial-layout">${facts.map(([label,value])=>`<section class="panel revenue-summary"><small>${esc(label)}</small><strong>${esc(value)}</strong><span>Account record · period not supplied</span></section>`).join('')}</div>`:`<div class="empty"><h3>No financial data available for ${esc(company)}</h3><p>No financial records are attached to this account.</p></div>`);
  };
  window.composeAccountSurface=(root,view)=>{
    if(!policy.restricted)return;
    if(view==='dna'){
      root.querySelector('.section-head p')?.remove();
      const columns=root.querySelector('.two-columns');
      const people=columns?.querySelector(':scope>.panel:not(.purpose)');
      if(policy.mode('workforce')==='growth'&&people){
        const growth=people.querySelector('.growth');
        const facts=people.querySelector('.fact-grid');
        people.innerHTML=head('Headcount growth');
        if(facts)people.append(facts);if(growth)people.append(growth);
        people.dataset.feature='workforce';
      }else people?.remove();
      // Events/reviews/social feeds are part of the full record, not previews.
      root.querySelectorAll(':scope>.company-collection,.purpose .profile-disclosure,.overview-edit').forEach(node=>node.remove());
      root.querySelector('.purpose')?.setAttribute('data-feature','profile');
    }
    if(view==='capital'){
      // Limited means aggregate figures, not chart history or record drilldowns.
      root.querySelectorAll('.financial-layout>.panel:not(.revenue-summary):not(.funding-grants-card),:scope>.company-collection,:scope>.profile-disclosure').forEach(node=>node.remove());
      root.querySelector('.funding-grants-card .section-head p')?.remove();
      root.dataset.feature='financials';
    }
    if(view==='people'){
      const title=root.querySelector('.section-head h2'),description=root.querySelector('.section-head p');
      if(title)title.textContent='Contacts';
      if(description)description.textContent='Account contacts, enrichment and personalized outreach.';
    }
  };

  window.installAccountSurfaceRuntime=frame=>{
    if(!policy.restricted||frame._surfaceDocument===frame.contentDocument)return;
    frame._surfaceDocument=frame.contentDocument;
    frame.dataset.surfaceInstalled='true';
    const win=frame.contentWindow,doc=frame.contentDocument;
    win.accountSurface=policy;
    doc.documentElement.classList.add('account-preview-runtime');
    const presentation=doc.createElement('link');presentation.rel='stylesheet';presentation.href='intelligence-lab/account-surface.css?v=2';doc.head.append(presentation);
    const transform=(name,edit)=>{
      const original=win[name];if(typeof original!=='function')return;
      win[name]=function(...args){const root=doc.createElement('div');root.innerHTML=original.apply(this,args);edit(root,...args);return root.innerHTML;};
    };
    const remove=(root,selector)=>root.querySelectorAll(selector).forEach(node=>node.remove());
    const restrictedActions=/openPaperSuggestedDrawer|paperAIOrgChart|openPaperPathDrawer|paperAIContactPaths|paperAIContactOpportunities|openPaperOpportunityDrawer|paiOpenFullContactRecord|paiOpenCompanyProducts|paiCrm|paperAISetOpportunity/;
    const cleanActions=root=>{
      root.querySelectorAll('[onclick]').forEach(node=>{
        const action=node.getAttribute('onclick');
        if(restrictedActions.test(action)||/paperAISetTab\(['"](?:competition|opportunities)/.test(action)||/paperAIContactSetView\([^,]+,['"](?:warm|opportunities)/.test(action))node.remove();
      });
    };
    transform('paperAIContacts',root=>{
      remove(root,'.pai2-suggest-strip,.pai2-people-coverage,.pai-people-coverage');
      cleanActions(root);
      const toolbar=root.querySelector('.pai2-contact-toolbar');
      if(toolbar&&policy.allows('enrichment')&&typeof win.paiEnrichContacts==='function')toolbar.insertAdjacentHTML('beforeend',`<button type="button" class="btn ghost sm" onclick="paiEnrichContacts()">${icon('team')} Enrich contacts</button>`);
    });
    // Contacts retain enrichment and message-generation. Relationship maps,
    // org charts and suggested contacts are not alternate drawer subtabs.
    if(policy.surface==='prospect'){
      win.paperAIPeople=()=>win.paperAIContacts();
      if(!frame.dataset.ai02Workspace&&!frame.dataset.companySection&&!frame.dataset.account)win.paperAIHeader=()=>'';
    }
    transform('paperAITechnologies',root=>{
      const collection=root.querySelector('.pai-tech-flat');if(!collection)return;
      const cards=[...root.querySelectorAll('.pai-tech-unified-card')];
      const list=doc.createElement('div');list.className='pai-tech-flat-list';
      const sort=root.querySelector('[onclick*=techSort]')?.textContent||'';
      const ranks=win.getIntelligenceTechnologyRanks?.()||{};
      const rank=card=>ranks[card.querySelector('strong').textContent]||0;
      cards.sort((a,b)=>rank(b)-rank(a));
      if(sort.includes('Name A–Z')||sort.includes('Name Z–A'))cards.sort((a,b)=>a.querySelector('strong').textContent.localeCompare(b.querySelector('strong').textContent)*(sort.includes('Z–A')?-1:1));
      if(sort.includes('Job postings'))cards.sort((a,b)=>(parseInt(b.querySelector('.pai-tech-evidence')?.textContent)||0)-(parseInt(a.querySelector('.pai-tech-evidence')?.textContent)||0));
      cards.forEach(card=>{remove(card,'.pai-tech-unified-fit');list.append(card);});
      remove(root,'.pai-tech-bucket');if(cards.length)collection.append(list);
      const description=root.querySelector('.pai-tech-buckets-head p');if(description)description.textContent='Detected technologies · '+(sort||'Sort: Relevance').replace('Sort: ','');
    });
    transform('paperAIGenericBody',(root,account)=>{
      root.querySelectorAll('.pai-generic-card').forEach(card=>{
        const title=card.querySelector('h2')?.textContent;
        const allowed=['Account facts',...(policy.allows('signals')?['Latest account change','Commercial trigger','Signal coverage']:[]),...(policy.allows('activities')?['Recent activity']:[])];
        if(!allowed.includes(title))card.remove();
      });
      root.querySelectorAll('.pai-generic-facts>div').forEach(field=>{if(field.querySelector('small')?.textContent==='ICP fit')field.querySelector('strong').textContent=policy.fit(account.fit);});
      if(frame.dataset.genericSection==='overview')root.insertAdjacentHTML('beforeend','<section class="pai-panel pai-generic-card"><header><h2>Intent topics</h2></header><div class="pai-generic-card-content"><p>No account-level intent topics are attached to this company.</p></div></section>');
    });
    // The original People mount paints before adapters are installed. Repaint
    // before reveal so the first frame cannot expose full-record navigation.
    if(!frame.dataset.ai02Workspace&&!frame.dataset.companySection)win.renderPaperAIPage();
    // Do not expose job-level research or competitive positioning from a
    // technology preview. Retain the same identity and detection-source card.
    const openTech=win.openPaperTechnologyDrawer;
    if(openTech)win.openPaperTechnologyDrawer=function(...args){
      const card=[...doc.querySelectorAll('.pai-tech-unified-card')].find(node=>node.querySelector('strong')?.textContent===args[0]);
      if(!card)return;
      const expanded=card.getAttribute('aria-expanded')==='true';
      doc.querySelectorAll('.account-tech-inline').forEach(node=>node.remove());
      doc.querySelectorAll('.pai-tech-unified-card[aria-expanded]').forEach(node=>{node.setAttribute('aria-expanded','false');node.removeAttribute('aria-controls');});
      if(expanded)return;
      // Capture the existing detail renderer without creating a second overlay.
      const factory=win.paiOpenDrawer;let record;
      win.paiOpenDrawer=options=>{record=options;};
      try{openTech.apply(this,args);}finally{win.paiOpenDrawer=factory;}
      if(!record)return;
      const root=doc.createElement('div');root.innerHTML=record.body;
      const evidence=root.querySelector('.pai-tech-drawer-evidence');if(!evidence)return;
      evidence.querySelectorAll(':scope>div:nth-child(n+2)').forEach(node=>node.remove());
      const panel=doc.createElement('section');panel.className='pai-panel account-tech-inline';panel.id='account-technology-detail';
      panel.setAttribute('role','region');panel.setAttribute('aria-label',args[0]+' detection details');
      const close=doc.createElement('button');close.type='button';close.className='btn ghost sm';close.textContent='Close details';
      close.onclick=()=>{panel.remove();card.setAttribute('aria-expanded','false');card.removeAttribute('aria-controls');card.focus();};
      panel.append(evidence,close);card.after(panel);card.setAttribute('aria-expanded','true');card.setAttribute('aria-controls',panel.id);
      panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();close.click();}});
      close.focus({preventScroll:true});
    };
    // Synchronous guards also cover direct callbacks, rather than relying on
    // CSS hiding. Mutation cleanup covers downstream contact/detail rerenders.
    ['openPaperSuggestedDrawer','openPaperPathDrawer','openPaperOpportunityDrawer'].forEach(name=>{if(win[name])win[name]=()=>{};});
    const person=win.openPaperPersonDrawer;
    if(person)win.openPaperPersonDrawer=(name,view,context)=>person(name,['warm','opportunities'].includes(view)?'overview':view,context);
    const contactView=win.paperAIContactSetView;
    if(contactView)win.paperAIContactSetView=(name,view,button)=>{if(!['warm','opportunities'].includes(view))return contactView(name,view,button);};
    const clean=()=>{
      const root=doc.querySelector('#overlays');if(!root)return;
      cleanActions(root);
      root.querySelectorAll('.drawer').forEach(sheet=>{sheet.classList.add('account-nested-modal');sheet.setAttribute('aria-modal','true');});
      root.querySelectorAll('.pai-contact-sheet-foot button').forEach(button=>{if(button.textContent.trim()==='View full record')button.remove();});
      remove(root,'.signal-related-opportunities,.signal-related-context .pai-contact-opportunity');
    };
    const observer=new MutationObserver(clean);observer.observe(doc.body,{childList:true,subtree:true});
    const lifetime=new MutationObserver(()=>{if(!frame.isConnected){observer.disconnect();lifetime.disconnect();}});
    lifetime.observe(document.body,{childList:true,subtree:true});
    clean();
  };
})();
