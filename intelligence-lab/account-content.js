/* Reversible content composition. Reuse the original workflow runtime and the
   Starfish renderers; never copy records into a competing, writable data store. */
(() => {
  if (new URL(location.href).searchParams.get('ai02') === '0') return;
  // Final outer styles are owned by index.html before the first render.
  document.documentElement.classList.add('gs-ui');
  function decorateCompanyRecords(){
    const root=document.querySelector('#view.company-workspace');if(!root)return;
    const category=root.querySelector('#list-results .product-category');if(category){root.querySelector('.toolbar .product-category')?.remove();root.querySelector('.company-collection>.toolbar')?.append(category);}
    if(root.dataset.companyView==='patents')root.querySelectorAll('tbody td:first-child').forEach(cell=>{
      const title=cell.querySelector('strong'),meta=cell.querySelector('small');
      if(title&&title.textContent===title.textContent.toUpperCase()){title.title=title.textContent;title.textContent=title.textContent.charAt(0)+title.textContent.slice(1).toLowerCase();}
      if(meta&&!meta.dataset.source){meta.dataset.source=meta.textContent;meta.title=meta.textContent;meta.textContent=meta.textContent.split(' · ')[0];}
    });
    root.querySelectorAll('.research-topic-heading h3').forEach(title=>{
      if(!title.querySelector('svg'))title.insertAdjacentHTML('afterbegin',icon('research'));
    });
    root.querySelectorAll('.research-topics dl>div').forEach(item=>{
      if(item.querySelector('dt')?.textContent==='Topic Growth'||item.querySelector('dt')?.textContent==='Topic growth'){
        const value=item.querySelector('dd');value.classList.add(parseFloat(value.textContent)<0?'negative':'positive');
      }
    });
    const events=root.querySelector('.event-list');
    if(events&&!events.previousElementSibling?.classList.contains('company-event-labels')){
      events.insertAdjacentHTML('beforebegin','<div class="company-event-labels" aria-hidden="true"><span>Date</span><span>Event type</span><span>Details</span></div>');
    }
  }
  const originalRefineList=window.refineList;
  window.refineList=function(...args){originalRefineList?.(...args);decorateCompanyRecords();};
  const sourceNote = text => `<p class="account-source-note">${esc(text)}</p>`;
  const legacy = (section, label) => `<section class="account-profile-sections" aria-label="${label}"><div class="section-head"><div><h2>${label}</h2></div></div><section class="native-people"><iframe id="native-people" data-company-section="${section}" title="${label}" data-src="../discover-prototype-v2.html?skipAuth=1&intelligenceRuntime=1" onload="mountCompanyResearch(this)"></iframe><p class="native-people-loading" role="status">Loading account research…</p></section></section>`;
  const activateFrames = root => root.querySelectorAll('details[open] iframe[data-src],.account-profile-sections iframe[data-src]').forEach(frame=>{frame.src=frame.dataset.src;delete frame.dataset.src;});
  document.addEventListener('toggle',event=>{if(event.target.matches('.account-workspace-disclosure')&&event.target.open)activateFrames(event.target.parentElement);},true);

  window.themeIntelligenceWorkspace = frame => {
    const doc=frame.contentDocument;
    if(doc.getElementById('account-workspace-theme'))return;
    const link=doc.createElement('link');link.id='account-workspace-theme';link.rel='stylesheet';
    link.href='intelligence-lab/account-workspace.css?v=6';doc.head.append(link);
    doc.documentElement.classList.add('account-workspace');
    const components=doc.createElement('link');components.rel='stylesheet';components.href='intelligence-lab/global-search-components.css?v=2';doc.head.append(components);
    doc.documentElement.classList.add('gs-ui');
    doc.documentElement.dataset.workspace=frame.dataset.ai02Workspace||frame.dataset.companySection||'people';
    // User rejects the stacked-layers glyph. Keep the replacement scoped to
    // mounted Account Intelligence workspaces, including rerendered controls.
    const replaceLayers=()=>doc.querySelectorAll('svg.ic--layers').forEach(svg=>{
      const context=svg.parentElement.textContent.toLowerCase();
      const holder=doc.createElement('span');holder.innerHTML=icon(/technolog|stack/.test(context)?'software':'registered');
      const replacement=holder.firstElementChild;
      replacement.setAttribute('class',svg.getAttribute('class').replace('ic--layers','ic--product-tag'));
      svg.replaceWith(replacement);
    });
    replaceLayers();
    const observer=new frame.contentWindow.MutationObserver(replaceLayers);
    observer.observe(doc.body,{childList:true,subtree:true});
    const lifetime=new MutationObserver(()=>{if(!frame.isConnected){observer.disconnect();lifetime.disconnect();}});
    lifetime.observe(document.body,{childList:true,subtree:true});
  };
  const isActiveFrame=frame=>frame.isConnected&&!frame.closest('[hidden]');
  const originalMount=window.mountNativePeople;
  window.mountNativePeople=function(frame){
    originalMount(frame);if(frame.dataset.runtimeMounted!=='true'||frame.dataset.adaptersMounted==='true')return;
    frame.dataset.adaptersMounted='true';
    themeIntelligenceWorkspace(frame);
    window.installPeopleCheckpoint?.(frame);
    window.installOpportunitiesCheckpoint?.(frame);
    window.installSignalsCheckpoint?.(frame);
    window.installTechnologiesCheckpoint?.(frame);
    window.installCompetitionCheckpoint?.(frame);
    window.installAccountSurfaceRuntime?.(frame);
    const win=frame.contentWindow;
    if(frame.dataset.genericSection){
      win.paiSetGenericCompanyTab=tab=>{if(isActiveFrame(frame))render(tab==='overview'?'briefing':tab);};
    } else if(!frame.dataset.ai02Workspace&&!frame.dataset.companySection&&!frame.dataset.account){
      window.installIntelligenceSubviewSync?.(frame,'people');
      const setTab=win.paperAISetTab;
      win.paperAISetTab=(tab,sub)=>{if(isActiveFrame(frame))return tab==='people'?setTab(tab,sub):render(tab,sub);};
      win.paperAISetCompany=tab=>{if(isActiveFrame(frame))render(({profile:'dna',ecosystem:'ecosystem',news:'news',patents:'patents'})[tab]||'dna');};
    }
    if(!frame.dataset.ai02Workspace&&!frame.dataset.companySection)window.completeIntelligenceWorkspace?.(frame);
  };
  window.mountCompanyResearch = frame => {
    // about:blank can finish before the deferred source is assigned.
    if(!frame.isConnected||frame.dataset.mounted==='true')return;
    if(frame.contentDocument?.readyState!=='complete'||!frame.contentWindow?.initializeIntelligenceWorkspace){
      if(frame.dataset.retrying)return;
      frame.dataset.retrying='true';let attempts=0;
      const retry=setInterval(()=>{
        if(!frame.isConnected){clearInterval(retry);return;}
        if(frame.contentDocument?.readyState==='complete'&&frame.contentWindow?.initializeIntelligenceWorkspace){clearInterval(retry);delete frame.dataset.retrying;mountCompanyResearch(frame);}
        else if(++attempts>=40){clearInterval(retry);const status=frame.nextElementSibling;if(status){status.textContent='Account research is unavailable. ';const button=document.createElement('button');button.className='textlink';button.textContent='Retry';button.onclick=()=>{delete frame.dataset.retrying;frame.src=frame.src;};status.append(button);}}
      },250);return;
    }
    mountNativePeople(frame);
    if(frame.dataset.runtimeMounted!=='true')return;
    frame.dataset.mounted='true';
    const win=frame.contentWindow,doc=frame.contentDocument;
    themeIntelligenceWorkspace(frame);
    win.paperAIHeader=()=>'';
    if(['ecosystem','hierarchy'].includes(frame.dataset.companySection)){
      const original=win.paperAICompanyEcosystem;
      win.paperAICompanyEcosystem=function(...args){const t=doc.createElement('template');t.innerHTML=original.apply(this,args);if(frame.dataset.companySection==='hierarchy'){const hierarchy=t.content.querySelector('.pai-eco-hierarchy');return hierarchy?.outerHTML||'';}t.content.querySelector('.pai-eco-hierarchy')?.remove();t.content.querySelector('.pai-v3-title')?.remove();return t.innerHTML;};
      win.renderPaperAIPage();
    }
    const root=doc.querySelector('.pai-body-inner');
    if(frame.dataset.companySection==='topics'&&root){
      // Preserve the earlier account's market-theme widget alongside Starfish
      // topic records, without treating either source as buying intent.
      const themes=root.querySelector('.pai2-market-tags')?.closest('article');
      root.replaceChildren(...(themes?[themes]:[]));
      if(themes){const provenance=doc.createElement('p');provenance.className='pai-muted';provenance.textContent='Account market themes · existing account profile';themes.append(provenance);}
      window.completeIntelligenceWorkspace?.(frame);return;
    }
    if(frame.dataset.companySection==='ecosystem'&&!window.companyRelationshipsMerged){
      window.companyRelationshipsMerged=true;
      window.companyRelationships=JSON.parse(JSON.stringify(snapshot.relations));
      for(const [kind,names] of win.paiCompanyRelationshipRecords()){
        const group=window.companyRelationships[kind]||(window.companyRelationships[kind]={total:0,items:[]});
        group.items.forEach(item=>item.provenance='Source export');
        names.forEach(name=>{const existing=group.items.find(item=>item.name.toLowerCase()===name.toLowerCase());if(existing)existing.provenance='Source export · account prototype';else group.items.push({name,url:null,provenance:'Account prototype · not independently verified'});});
        group.sourceTotal=group.total;group.total=group.items.length;
      }
      if(state.view==='ecosystem')renderList();
    }
    if(frame.dataset.companySection==='news'){
      window.accountNewsRecords=win.paiCompanyNewsRecords?.()||[];
      win.paperAISetNewsDuration(state.newsDays);
      win.paperAINewsDurationMenu=()=>document.querySelector('[data-news-menu=window]')?.focus();
      if(state.view==='news')renderList();
    }

    if(root&&['news','ecosystem','hierarchy'].includes(frame.dataset.companySection)){
      doc.documentElement.classList.add('company-embedded');
      const style=doc.createElement('link');style.rel='stylesheet';style.href='intelligence-lab/company-components.css?v=20261009-news';doc.head.append(style);
      const reuseControls=()=>{
        doc.querySelectorAll('[aria-label="Filter news by category"],[aria-label="Corporate hierarchy view"]').forEach(control=>control.classList.add('seg'));
        if(frame.dataset.companySection!=='news')return;
        const header=doc.querySelector('.pai-news-heading');
        header?.querySelector('.pai-news-heading-actions')?.remove();
        if(header&&!header.querySelector('.company-saved-title')){
          header.querySelector('h1')?.remove();
          const title=doc.createElement('div');title.className='company-saved-title';
          title.innerHTML='<h2>Social activity</h2>';header.prepend(title);
        }
        doc.querySelectorAll('.pai-list-pagination').forEach(footer=>{
          const nav=footer.querySelector('nav');if(!nav)return;
          nav.hidden=false;
        });
      };
      reuseControls();new win.MutationObserver(reuseControls).observe(doc.body,{childList:true,subtree:true});
    }
    if(!['profile','news'].includes(frame.dataset.companySection)){
      // The owning page already supplies its title. Retain toolbar actions and
      // counts in the native header; remove only its repeated title/copy.
      const title=root?.querySelector('.pai-body-head h1,.pai-v3-title h1,.pai-news-heading h1');
      if(title){const copy=title.nextElementSibling;if(copy?.matches('p'))copy.remove();title.remove();}
    }
    if(frame.dataset.companySection==='profile'&&root){
      if(!doc.documentElement.dataset.priorityDisclosureReady){
        doc.documentElement.dataset.priorityDisclosureReady='true';
        frame.contentWindow.addEventListener('click',event=>{
          const summary=event.target.closest?.('.priority-evidence>summary');if(!summary)return;
          event.preventDefault();summary.parentElement.open=!summary.parentElement.open;
        },true);
      }
      // Source-owned profile, products, contact records and history already have
      // dedicated surfaces above/below. Keep the unique workspace widgets here.
      const hideSection = selector => {
        root.querySelectorAll(selector).forEach(node=>{
          if(node.previousElementSibling?.matches('.pai2-section-head'))node.previousElementSibling.remove();
          node.remove();
        });
      };
      window.companyAccountContacts=win.paiCompanyContactRecords();
      window.accountCompanyChanges=[...root.querySelectorAll('.pai2-changelog-row')].map(row=>({date:row.querySelector('time')?.textContent||'',type:row.querySelector('.pai2-changelog-meta b')?.textContent||'Account change',values:[row.querySelector('.pai2-changelog-content>strong')?.textContent||''],origin:'Account prototype'}));
      if(state.view==='dna')renderList();
      const footprint=[...document.querySelectorAll('#view .profile-disclosure .profile-details')].at(-1);
      if(footprint&&!footprint.querySelector('.profile-footprint'))footprint.insertAdjacentHTML('beforeend','<section class="profile-footprint profile-field-group"><h3>Operating footprint & coverage</h3><p>The saved account prototype lists 150+ countries across Europe, North America, APAC and Latin America. The source export does not supply active-country coverage; this footprint remains unverified.</p><p>Recorded source types: company website, public filings, professional networks, job postings and Sprouts Database. Direct evidence coverage is not established.</p></section>');
      const findAwards=scope=>[...scope.querySelectorAll('.pai2-mini-panel')].find(panel=>/Awards(?: & recognitions)?/.test(panel.querySelector('h3')?.textContent||''));
      let awards=findAwards(root);
      if(!awards){
        // The embedded profile composition can omit Operating context before
        // this adapter runs. Reuse its original Awards card, never redraw it.
        const original=doc.createElement('template');
        original.innerHTML=win.paperAICompanyProfile();
        awards=findAwards(original.content);
      }
      if(awards){
        awards.classList.add('pai-awards-recognitions');
        awards.querySelector('h3').textContent='Awards & recognitions';
        const note=awards.querySelector('h3 + p');
        if(note){note.classList.add('pai-awards-provenance');note.textContent='Historical entries from the saved company profile.';}
        else awards.querySelector('h3').insertAdjacentHTML('afterend','<p class="pai-awards-provenance">Historical entries from the saved company profile.</p>');
        (root.querySelector('.pai2-office')||root.querySelector('.pai2-intent-panel'))?.after(awards);
      }
      hideSection('.pai2-company-hero,.pai2-products,.pai2-who-matters,.pai2-bottom-three,.pai2-changelog');
      const contacts=root.querySelector('.pai2-contact-routes');
      if(contacts){
        contacts.querySelectorAll('em').forEach(label=>label.textContent='· Saved record');
        const heading=contacts.previousElementSibling;
        heading?.querySelector('h2')?.replaceChildren('Company contact info');
        heading?.querySelector('button')?.remove();
        const add=doc.createElement('button');add.className='pai-control';add.textContent='Add company contact';heading?.append(add);
        const storageKey='sprouts.companyContacts.Philips';let saved=[];
        try{saved=JSON.parse(localStorage.getItem(storageKey)||'[]');if(!Array.isArray(saved))saved=[];}catch(_){}
        const routeIcon=contacts.querySelector('.pai-route-icon')?.innerHTML||icon('globe');
        const routeActionIcon=contacts.querySelector('.pai-route-action')?.innerHTML||icon('arrow');
        const appendContact=item=>{
          const row=doc.createElement('div');row.className='pai-route-row';
          const primaryUrl=item.website||item.linkedin||item.sourceUrl||'';
          const primaryValue=item.email||item.phone||primaryUrl||item.value||'';
          const actionUrl=primaryUrl||(item.email?`mailto:${item.email}`:item.phone?`tel:${item.phone.replace(/[^\d+]/g,'')}`:'');
          const otherLinks=[item.website,item.linkedin,item.sourceUrl].filter(url=>url&&url!==primaryUrl);
          const contactIcon='<svg class="ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 18c0-3 2.3-5 5.5-5s5.5 2 5.5 5M19 9v6m-3-3h6"/></svg>';
          row.classList.add('company-contact-custom');
          row.innerHTML=`<span class="pai-route-icon">${contactIcon}</span><span class="company-contact-copy"><strong>${esc(item.label)} <em>· Added by you</em></strong><small>${esc(primaryValue)}</small>${otherLinks.length?`<span class="company-contact-extra-links">${otherLinks.map(url=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>`).join('')}</span>`:''}</span><span class="company-contact-actions">${actionUrl?`<a class="pai-route-action" href="${esc(actionUrl)}" ${primaryUrl?'target="_blank" rel="noopener noreferrer"':''} aria-label="Open ${esc(item.label)} contact route">${routeActionIcon}</a>`:''}<button type="button" class="pai-route-action" data-edit aria-label="Edit ${esc(item.label)}"><svg class="ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 5 5 5M4 20l5-1L20 8a2.1 2.1 0 0 0-5-5L4 15Z"/></svg></button><button type="button" class="pai-route-action" data-delete aria-label="Remove ${esc(item.label)}"><svg class="ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6"/></svg></button></span>`;
          row.querySelector('[data-edit]').onclick=()=>openContactForm(saved.indexOf(item));
          row.querySelector('[data-delete]').onclick=()=>{const index=saved.indexOf(item);if(index<0)return;win.paiOpenModal({title:'Remove company contact',icon:'trash',body:`<p>Remove <strong>${esc(item.label)}</strong> from this account?</p>`,primary:'Remove contact',primaryAction:''});const dialog=doc.querySelector('#overlays [role=dialog]');dialog.querySelector('.mo-foot .primary').onclick=()=>{saved.splice(index,1);localStorage.setItem(storageKey,JSON.stringify(saved));row.remove();win.closePaperAIOverlay();add.focus({preventScroll:true});};};
          contacts.append(row);
        };saved.forEach(appendContact);
        const openContactForm=(editIndex=-1)=>{
          if(doc.querySelector('.company-contact-form'))return;
          const form=doc.createElement('form');form.className='company-contact-form';
          form.innerHTML='<label>Contact label *<input name="label" required maxlength="80" placeholder="e.g. Regional sales"></label><p id="contact-method-hint">Add at least one: email, phone, or URL.</p><label>Email<input name="email" type="email" maxlength="160" placeholder="name@company.com"></label><label>Phone<input name="phone" type="tel" maxlength="40" placeholder="e.g. +31 20 123 4567"></label><label>URL<input name="website" type="url" placeholder="https://…"></label><details class="company-contact-extra"><summary><span>Additional links (optional)</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><label>LinkedIn URL<input name="linkedin" type="url" placeholder="https://…"></label><label>Source URL<input name="sourceUrl" type="url" placeholder="https://…"></label></details><div><button type="button" class="pai-control">Cancel</button><button class="btn primary sm" type="submit">Add contact</button></div><p role="alert"></p>';
          win.paiOpenModal({title:editIndex<0?'Add company contact':'Edit company contact',icon:'mail',body:'<div class="company-contact-modal-body"></div>',primary:editIndex<0?'Add contact':'Save changes',primaryAction:''});const modal=doc.querySelector('#overlays [role=dialog]');modal.classList.add('company-contact-dialog');const contactIcon=modal.querySelector('.pai-social-icon');if(contactIcon){contactIcon.classList.add('company-contact-agent-icon');contactIcon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M20 8v6m3-3h-6"/></svg>';}modal.querySelector('.company-contact-modal-body').append(form);form.querySelector(':scope>div').remove();modal.querySelector('.mo-foot .primary').onclick=()=>form.requestSubmit();if(editIndex>=0){const original=saved[editIndex];for(const key of ['label','email','phone','website','linkedin','sourceUrl'])form.elements[key].value=original[key]||'';}form.querySelector('input').focus();
          const cancel=()=>{win.closePaperAIOverlay();requestAnimationFrame(()=>add.focus({preventScroll:true}));};modal.querySelectorAll('.mo-head button,.mo-foot .ghost').forEach(button=>button.onclick=cancel);doc.querySelector('#overlays .scrim').onclick=cancel;
          modal.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}if(e.key==='Tab'){const controls=[...modal.querySelectorAll('button,input,summary')].filter(el=>!el.disabled&&el.getClientRects().length);const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&doc.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&doc.activeElement===last){e.preventDefault();first.focus();}}};
          form.onsubmit=e=>{e.preventDefault();const item={label:form.elements.label.value.trim(),email:form.elements.email.value.trim(),phone:form.elements.phone.value.trim()};const alert=form.querySelector('[role=alert]');alert.textContent='';if(!item.label){alert.textContent='Enter a contact label.';form.elements.label.focus();return;}if(!item.email&&!item.phone&&!form.elements.website.value.trim()){alert.textContent='Add at least one email, phone, or URL.';form.elements.email.focus();return;}item.value=[item.email,item.phone].filter(Boolean).join(' · ');for(const key of ['website','linkedin','sourceUrl']){const value=form.elements[key].value.trim();if(value&&!/^https?:\/\//i.test(value)){form.querySelector('[role=alert]').textContent='Use an http or https link.';return;}item[key]=value;}item.provenance='Locally added';item.verified=false;
            if((item.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email))||(item.phone&&(!/^\+?[\d ()-]+$/.test(item.phone)||item.phone.replace(/\D/g,'').length<7))){form.querySelector('[role=alert]').textContent='Enter a valid email address or phone number.';return;}
            if(saved.some((x,index)=>index!==editIndex&&(item.value?x.value?.toLowerCase()===item.value.toLowerCase():x.website===item.website))){form.querySelector('[role=alert]').textContent='This contact has already been added.';return;}
            try{if(editIndex>=0)saved[editIndex]=item;else saved.push(item);localStorage.setItem(storageKey,JSON.stringify(saved));contacts.querySelectorAll('.company-contact-custom').forEach(row=>row.remove());saved.forEach(appendContact);win.paiRecordLocalAudit?.(editIndex>=0?'Updated company contact':'Added company contact');cancel();}catch(_){form.querySelector('[role=alert]').textContent='Could not save in this browser. Try again.';}
          };
        };add.onclick=()=>openContactForm();
      }
      root.querySelectorAll('.pai2-company-two>div').forEach(column=>{if(!column.children.length)column.remove();});
      // Profile-only composition checkpoint. Move existing nodes, rather than
      // recreate their markup, so their handlers, content and identity survive.
      doc.documentElement.classList.add('account-profile');
      const profileStyle=doc.createElement('link');
      profileStyle.rel='stylesheet';profileStyle.href='intelligence-lab/account-profile.css?v=20261013-company-profile';doc.head.append(profileStyle);
      const officeCopy=root.querySelector('.pai2-office-title p');if(officeCopy)officeCopy.textContent=officeCopy.textContent.replace('verified offices','recorded offices');
      root.querySelectorAll('.pai2-office-segment').forEach(control=>control.classList.add('seg'));
      root.querySelectorAll('.pai2-section-head').forEach(heading=>{
        const panel=heading.nextElementSibling;
        if(panel?.matches('.pai-panel')){
          heading.classList.add('profile-panel-head');panel.prepend(heading);
        }
      });
      root.querySelectorAll('.pai-panel,.pai2-mini-panel').forEach(panel=>panel.classList.add('profile-panel'));
      const facts=root.querySelector('.account-recorded-context');
      if(facts)root.append(facts);
      root.querySelector('.pai2-products-head')?.remove(); // Duplicate “Key products” heading only.
      // Profile composition checkpoint: reuse the mounted Central SVGs and keep
      // original buttons/handlers. Only Products and Intent topics opt in.
      const cue = (name, className) => {
        const slot=doc.createElement('span');slot.className=className;slot.setAttribute('aria-hidden','true');
        const svg=root.querySelector('.ic--'+(name==='layers'?'product-tag':name));
        if(svg)slot.append(svg.cloneNode(true));
        else if(name==='layers')slot.innerHTML=icon('registered');
        return slot;
      };
      const products=root.querySelector('.pai2-products');
      if(products){
        products.classList.add('profile-catalogue');
        products.querySelectorAll('.pai2-product-row').forEach(button=>{
          const copy=doc.createElement('span');copy.className='profile-item-copy';
          copy.append(...button.childNodes);
          button.append(cue('layers','profile-item-icon'),copy,cue('arrowR','profile-item-arrow'));
        });
      }
      const intent=root.querySelector('.pai2-intent-panel');
      if(intent){
        intent.classList.add('profile-intent','profile-intent-chips');
        intent.querySelector('.pai2-intent-head span').textContent=window.accountSurface?.restricted?'8 active topics · Source: Bombora':'8 active topics · Source: Bombora · Confidence not supplied';
        intent.querySelectorAll('.pai2-intent-topic').forEach(button=>{
          const topic=button.querySelector('strong')?.textContent||'';
          const score=button.querySelector('b')?.textContent||'';
          const chip=doc.createElement('div');chip.className=button.className;
          chip.setAttribute('aria-label',`${topic}, intent score ${score}`);
          if(!window.accountSurface?.restricted)chip.title=`Intent score: ${score}. Confidence: not supplied by the source.`;
          chip.append(...button.childNodes);
          chip.querySelector('em')?.remove();
          button.replaceWith(chip);
        });
      }
      if(window.accountSurface?.restricted){
        // Keep the original intent widget and its data; no second summary UI.
        const panel=root.querySelector('.pai2-intent-panel');
        root.replaceChildren(...(panel?[panel]:[]));
      }

    }
    win.paperAISetTab=(tab,sub)=>{if(isActiveFrame(frame))render(tab,sub);};
    win.paperAISetCompany=tab=>{if(isActiveFrame(frame))render(({profile:'dna',ecosystem:'ecosystem',news:'news',patents:'patents'})[tab]||'dna');};
    win.paiOpenCompanyProducts=()=>{if(isActiveFrame(frame))render('products');};
    // Keep individual saved-history records in their existing detail view.
    window.completeIntelligenceWorkspace?.(frame);
  };

  // Data absence is not a search failure. Navigation remains available in both.
  const originalEmpty=window.empty;
  window.empty=function(){return state.query||(state.view==='news'&&state.newsCategory!=='All')||(state.view==='ecosystem'&&state.relationCategory!=='All')?originalEmpty():`<div class="empty">${icon('company')}<h3>No ${esc(state.tab.toLowerCase()||'company')} records available</h3><p>This source snapshot does not contain records for this section. Other company sections remain available.</p></div>`;};
  window.innovation=function(){
    const metadata={Products:['Products','Company products and services, including historical and licensed entries.'],Patents:['Patents & IP','Application-level records and source-reported intellectual property.'],'Company topics':['Trends','Company-associated themes—not account-level buying intent.']};
    const [title,description]=metadata[state.tab]||metadata.Products;
    const facts=state.tab==='Patents'?[[snapshot.patents.length,'Captured patent rows'],['208,261','Provider total · not unique inventions'],['29,803','Reported trademarks'],['9','Technology readiness level']]:[[state.tab==='Products'?snapshot.products.length:snapshot.trends.length,'Source records']];
    const metrics=state.tab==='Patents'?`<div class="account-facts">${facts.map(([value,label])=>`<div><strong>${value}</strong><small>${label}</small></div>`).join('')}</div>`:'';
    return `${head(title,description)}${metrics}<div class="toolbar">${search(`Search ${title.toLowerCase()}`)}</div><div id="list-results" aria-live="polite"></div>`;
  };
  const originalFinancials=window.financials;
  window.financials=function(){return originalFinancials().replace('<div class="financial-layout">',`<div class="financial-layout"><section class="panel revenue-summary"><small>Reported revenue</small><strong>$18.7B</strong><span>Period not supplied · EBIT unavailable</span></section>`)+`<details class="panel profile-disclosure"><summary>Reported margin · ${snapshot.margin.length} observations</summary>${tableMarkup(['Observation','Reported value'],snapshot.margin.map(row=>[esc(row.date),esc(row.amount)]))}</details>`;};

  window.unifyIntelligenceContent=function(view){
    const root=document.querySelector('#view');
    const companyViews=['dna','capital','ecosystem','hierarchy','news','patents','products','topics'];
    root.classList.toggle('company-workspace',companyViews.includes(view));root.dataset.companyView=view;
    if(view==='dna'){
      root.querySelector('.panel .growth')?.insertAdjacentHTML('beforebegin','<div class="fact-grid"><div><small>Reported employees</small><strong>92,993</strong></div><div><small>Measurement date</small><strong>Not supplied</strong></div></div>');
      const toolbar=root.querySelector('.toolbar');
      toolbar?.insertAdjacentHTML('beforebegin','<section class="account-profile-sections" aria-label="Company account research"><section class="native-people"><iframe id="native-people" data-company-section="profile" title="Company account research" data-src="../discover-prototype-v2.html?skipAuth=1&intelligenceRuntime=1" onload="mountCompanyResearch(this)"></iframe><p class="native-people-loading" role="status">Loading account research…</p></section></section>');
    }
    if(view==='ecosystem'){root.insertAdjacentHTML('beforeend',legacy('ecosystem','Ecosystem'));root.querySelector('.account-profile-sections>.section-head')?.remove();}
    if(view==='hierarchy'){root.insertAdjacentHTML('beforeend',legacy('hierarchy','Corporate hierarchy'));root.querySelector('.account-profile-sections>.section-head')?.remove();}
    if(view==='topics')root.insertAdjacentHTML('beforeend',legacy('topics','Account market themes'));
    if(view==='news'){root.insertAdjacentHTML('beforeend',legacy('news','Mentions & social activity'));root.querySelector('.account-profile-sections>.section-head')?.remove();}
    if(view==='news'){const toolbar=root.querySelector(':scope>.toolbar'),results=root.querySelector('#list-results');if(toolbar&&results){const collection=document.createElement('section');collection.className='company-collection news-collection';collection.innerHTML=head('News & Mentions');const heading=collection.querySelector('.section-head');heading.classList.add('news-heading-row');heading.querySelector('h2').insertAdjacentHTML('afterbegin',icon('news'));heading.append(toolbar.querySelector('.search'));heading.insertAdjacentHTML('beforeend',accountNewsFilterControls());toolbar.before(collection);toolbar.remove();collection.append(results);}}
    if(companyViews.includes(view)){
      // Header, controls and results share one owning collection. Move live
      // nodes rather than copy them, preserving search/filter/detail handlers.
      const toolbar=root.querySelector(':scope>.toolbar'),results=root.querySelector(':scope>#list-results');
      if(toolbar&&results&&view!=='news'){
        const collection=document.createElement('section');collection.className='company-collection';
        const titles={dna:'Company records',capital:'Transaction history',ecosystem:'Company relationships',news:'News & mentions',patents:'Patent applications',products:'Product catalogue',topics:'Trends'};
        const symbols={dna:'history',capital:'capital',ecosystem:'world',news:'news',patents:'registered',products:'box',topics:'research'};
        const previous=toolbar.previousElementSibling;
        toolbar.before(collection);
        if(view==='capital'&&previous?.matches('.section-head'))collection.append(previous);
        else collection.innerHTML=head(titles[view]);
        const title=collection.querySelector('h2');if(!title.querySelector('svg'))title.insertAdjacentHTML('afterbegin',icon(symbols[view]));
        collection.append(toolbar,results);
      }
      root.querySelectorAll('.two-columns>.panel,.financial-layout>.panel').forEach(panel=>{
        if(panel.classList.contains('funding-grants-card')){panel.classList.add('company-summary-panel');const body=document.createElement('div');body.className='company-panel-body';while(panel.firstChild)body.append(panel.firstChild);panel.append(body);return;}
        const header=panel.querySelector(':scope>.section-head');if(!header)return;
        panel.classList.add('company-summary-panel');
        const body=document.createElement('div');body.className='company-panel-body';
        [...panel.childNodes].filter(node=>node!==header).forEach(node=>body.append(node));panel.append(body);
      });
      const growth=root.querySelector('.growth');
      if(growth){
        growth.querySelector(':scope>div svg')?.remove();
        growth.querySelector(':scope>div')?.insertAdjacentHTML('afterbegin',icon('team'));
        growth.querySelectorAll(':scope>div:not(:first-child)').forEach(cell=>cell.classList.add(cell.querySelector('.negative')?'growth-negative':'growth-positive'));
      }
      decorateCompanyRecords();
      root.querySelectorAll('.funding-bars .bar-track').forEach(track=>{if(track.textContent.includes('Undisclosed'))track.classList.add('is-undisclosed');});
    }
    window.composeAccountSurface?.(root,view);
    activateFrames(root);
  };
})();
