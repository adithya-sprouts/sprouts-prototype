(() => {
  const {accounts,logos}=window.intelligenceCompanyCatalog;
  let current='Philips',lastView=state.view,picker=null,similarPicker=null;
  let similarDirectoryQuery='',similarDirectoryScroll=0;
  const similarPreviewLimit=8;
  const oldHeader=document.querySelector('.masthead');
  const bar=document.createElement('header');bar.className='account-topbar';
  oldHeader.replaceWith(bar);document.querySelector('.breadcrumbs')?.remove();
  const logo=a=>logos[a.name]?'../'+logos[a.name]:'https://www.google.com/s2/favicons?domain='+encodeURIComponent(a.domain)+'&sz=64';
  const chevron=()=>icon('chevron');
  const similarLogo=company=>`https://www.google.com/s2/favicons?domain=${encodeURIComponent(new URL(company.url).hostname)}&sz=64`;
  const similarInitials=company=>company.name.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase();
  function similarAvatar(company,initialsOnly=false){return `<span class="similar-avatar${initialsOnly?' is-initials':''}" aria-hidden="true">${initialsOnly?'':`<img src="${esc(similarLogo(company))}" alt="" onerror="this.remove()">`}<span>${esc(similarInitials(company))}</span></span>`;}
  function similarHeader(){const featured=['Signify','LEDVANCE','TRILUX'].map(name=>snapshot.similar.find(item=>item.name===name)).filter(Boolean);return `<button type="button" class="header-similar" aria-label="Browse ${snapshot.similar.length} similar companies" aria-haspopup="dialog" aria-expanded="false"><span class="header-similar-label">Similar companies</span><span class="header-similar-stack">${featured.map((company,index)=>similarAvatar(company,index===2)).join('')}<span class="similar-more" aria-hidden="true">···</span></span></button>`;}
  const similarSearchText=company=>(company.name+' '+company.industry).toLowerCase();
  function similarRow(company,index,directory=false){return `<button type="button" class="${directory?'similar-directory-row':'similar-picker-row'}" data-${directory?'similar-directory':'similar'}="${index}" data-search="${esc(similarSearchText(company))}">${similarAvatar(company)}<span class="similar-row-copy"><strong>${esc(company.name)}</strong><small>${esc(company.industry)}</small></span>${chevron()}</button>`;}
  function closeSimilar(focus=true){if(!similarPicker)return;similarPicker.remove();similarPicker=null;const trigger=document.querySelector('.header-similar');trigger?.setAttribute('aria-expanded','false');if(focus)trigger?.focus({preventScroll:true});}
  function positionSimilar(){if(!similarPicker)return;const trigger=document.querySelector('.header-similar');if(!trigger){closeSimilar(false);return;}const r=trigger.getBoundingClientRect();similarPicker.style.top=Math.min(r.bottom+8,window.innerHeight-220)+'px';similarPicker.style.left=Math.max(8,Math.min(r.left,document.documentElement.clientWidth-376))+'px';similarPicker.style.maxHeight=Math.min(520,Math.max(180,window.innerHeight-parseFloat(similarPicker.style.top)-12))+'px';}
  function filterSimilarPreview(query=''){
    if(!similarPicker)return;
    const needle=query.trim().toLowerCase();let matches=0,shown=0;
    similarPicker.querySelectorAll('.similar-picker-row').forEach(row=>{
      const found=row.dataset.search.includes(needle);if(found)matches++;
      row.hidden=!found||shown>=similarPreviewLimit;if(!row.hidden)shown++;
    });
    similarPicker.querySelector('.similar-picker-empty').hidden=matches>0;
    const action=similarPicker.querySelector('.similar-picker-view-all');
    action.querySelector('span').textContent=needle&&matches?`View all ${matches} results`:`View all ${snapshot.similar.length} companies`;
    similarPicker.querySelector('.similar-picker-results').scrollTop=0;
  }
  function openSimilar(){
    if(similarPicker){closeSimilar();return;}
    similarPicker=document.createElement('section');similarPicker.className='header-similar-picker';similarPicker.role='dialog';similarPicker.setAttribute('aria-label','Similar companies');
    if(current!=='Philips'){
      similarPicker.innerHTML='<div class="similar-picker-head"><strong>Similar companies</strong><button type="button" class="similar-picker-close" aria-label="Close similar companies">×</button></div><p class="similar-picker-empty">No similar-company records are attached to this account.</p>';
      document.body.append(similarPicker);positionSimilar();document.querySelector('.header-similar')?.setAttribute('aria-expanded','true');similarPicker.querySelector('button').focus();return;
    }
    similarPicker.innerHTML=`<div class="similar-picker-head"><div><strong>Similar companies</strong><span>${snapshot.similar.length} companies</span></div><button type="button" class="similar-picker-close" aria-label="Close similar companies">×</button></div><label class="similar-picker-search">${icon('search')}<input type="search" aria-label="Search similar companies" placeholder="Search companies" autocomplete="off"></label><div class="similar-picker-results">${snapshot.similar.map((company,index)=>similarRow(company,index)).join('')}</div><p class="similar-picker-empty" hidden>No similar companies match your search.</p><footer class="similar-picker-footer"><button type="button" class="similar-picker-view-all"><span>View all ${snapshot.similar.length} companies</span>${chevron()}</button></footer>`;
    document.body.append(similarPicker);positionSimilar();filterSimilarPreview();
    document.querySelector('.header-similar')?.setAttribute('aria-expanded','true');
    similarPicker.querySelector('input').focus({preventScroll:true});
  }
  function filterSimilarDirectory(query=''){
    const sheet=document.querySelector('#detail.similar-directory-sheet');if(!sheet)return;
    similarDirectoryQuery=query;const needle=query.trim().toLowerCase();let matches=0;
    sheet.querySelectorAll('.similar-directory-row').forEach(row=>{row.hidden=!row.dataset.search.includes(needle);if(!row.hidden)matches++;});
    sheet.querySelector('.similar-directory-empty').hidden=matches>0;
    sheet.querySelector('.similar-directory-count').textContent=`${matches} of ${snapshot.similar.length} companies`;
  }
  function openSimilarDirectory(query='',restore=false){
    const rows=snapshot.similar.map((company,index)=>similarRow(company,index,true)).join('');
    const body=`<div class="similar-directory-intro"><span class="similar-directory-count"></span></div><label class="similar-directory-search">${icon('search')}<input type="search" aria-label="Search all similar companies" placeholder="Search companies" autocomplete="off"></label><div class="similar-directory-results">${rows}</div><p class="similar-directory-empty" hidden>No similar companies match your search.</p>`;
    openDetail('Similar companies',body,{similarDirectory:true,returnFocus:document.querySelector('.header-similar')});
    const sheet=document.querySelector('#detail');const input=sheet.querySelector('.similar-directory-search input');
    input.value=query;filterSimilarDirectory(query);
    sheet.querySelector('.similar-directory-results').scrollTop=restore?similarDirectoryScroll:0;
    input.focus({preventScroll:true});
  }
  function paint(){
    const a=accounts.find(a=>a.name===current),index=accounts.indexOf(a);
    bar.innerHTML=`<nav class="account-crumb" aria-label="Account location"><button class="account-entity" data-account-list aria-label="Open Account Intelligence home">${icon('company')}Account Intelligence</button>${chevron()}<button class="account-chip" data-account-list>Sales-qualified accounts <span>96</span></button>${a?`${chevron()}<button class="account-chip" id="company-picker-trigger" aria-haspopup="dialog" aria-expanded="false" aria-label="Browse companies from ${esc(a.name)}"><img src="${esc(logo(a))}" alt=""><span>${esc(a.name)}</span><span class="down-chevron">${chevron()}</span></button>`:''}</nav>${a?`<div class="account-pager"><span>${index+1} of ${accounts.length}</span><button aria-label="Previous account" data-account-step="-1" ${index===0?'disabled':''}><span class="back-chevron">${chevron()}</span></button><button aria-label="Next account" data-account-step="1" ${index===accounts.length-1?'disabled':''}>${chevron()}</button><button aria-label="Close account" data-account-list>×</button></div>`:''}`;
    if(window.accountSurface?.restricted){const origin=bar.querySelector('.account-entity');origin.innerHTML=icon('company')+(accountSurface.surface==='search'?'Global Search':'Prospects');origin.setAttribute('aria-label','Back to '+(accountSurface.surface==='search'?'Global Search':'Prospects'));}
  }
  function closePicker(focus=true){if(!picker)return;picker.remove();picker=null;const trigger=bar.querySelector('#company-picker-trigger');trigger?.setAttribute('aria-expanded','false');if(focus)trigger?.focus({preventScroll:true});}
  function positionPicker(){if(!picker)return;const r=bar.querySelector('#company-picker-trigger').getBoundingClientRect();picker.style.top=(r.bottom+6)+'px';picker.style.setProperty('--picker-available-height',Math.max(160,window.innerHeight-r.bottom-14)+'px');picker.style.left=Math.max(8,Math.min(r.left,document.documentElement.clientWidth-368))+'px';}
  function openPicker(){
    if(picker){closePicker();return;}
    picker=document.createElement('div');picker.className='account-company-picker';picker.role='dialog';picker.setAttribute('aria-label','Browse companies');
    const row=(a,selected)=>`<button class="company-option ${selected?'current':''}" data-company="${esc(a.name)}" data-search="${esc((a.name+' '+a.domain).toLowerCase())}"><span class="company-option-logo" aria-hidden="true"><img src="${esc(logo(a))}" alt=""><span>${esc(a.name.slice(0,2))}</span></span><span class="company-option-name">${esc(a.name)}</span><span class="company-option-meta">${selected?'✓':esc(a.domain)}</span></button>`;
    picker.innerHTML=`<label class="company-search">${icon('search')}<input type="search" aria-label="Search companies" placeholder="Search companies…" aria-controls="company-options"></label><div class="company-picker-label">Current company</div><div class="current-company-options">${row(accounts.find(a=>a.name===current),true)}</div><div class="company-picker-label">Other companies · ${accounts.length-1} available</div><div id="company-options">${accounts.filter(a=>a.name!==current).map(a=>row(a,false)).join('')}</div><p class="company-picker-empty" hidden>No companies match your search.</p><footer>Select a company to open its deep intelligence.</footer>`;
    document.body.append(picker);positionPicker();bar.querySelector('#company-picker-trigger').setAttribute('aria-expanded','true');
    picker.querySelector('input').focus({preventScroll:true});
    picker.addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();let count=0;picker.querySelectorAll('[data-company]').forEach(row=>{row.hidden=!row.dataset.search.includes(q);row.classList.remove('keyboard-active');if(!row.hidden)count++;});picker.querySelector('.company-picker-empty').hidden=count>0;picker.querySelector('#company-options').scrollTop=0;});
    picker.addEventListener('click',e=>{const row=e.target.closest('[data-company]');if(row)select(row.dataset.company);});
    picker.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();closePicker();return;}
      const rows=[...picker.querySelectorAll('[data-company]')].filter(el=>!el.hidden),active=rows.findIndex(el=>el.classList.contains('keyboard-active'));
      if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();if(rows.length)select(rows[Math.max(0,active)].dataset.company);return;}
      if(!['ArrowDown','ArrowUp'].includes(e.key)||!rows.length)return;
      e.preventDefault();const next=rows[(active+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length];rows.forEach(el=>el.classList.toggle('keyboard-active',el===next));next.scrollIntoView({block:'nearest'});
    });
  }
  function syncCompany(name){
    closePicker(false);closeSimilar(false);current=name;
    document.title=name?name+' · Sprouts Intelligence':'Account Intelligence · Sprouts';paint();
    document.documentElement.classList.toggle('intelligence-generic',name!=='Philips');
    const identity=document.querySelector('.identity');identity.hidden=!name;
    if(name){const account=accounts.find(a=>a.name===name);const lockup=identity.querySelector('.lockup');
      let shared;try{shared=window.parent.SproutsAccountContext?.get(name)}catch(_){}
      const philips=name==='Philips';
      const linkedInIcon='<svg class="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4V9h4v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />  <rect width="4" height="12" x="2" y="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />  <circle cx="4" cy="4" r="2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>';
      const socialLinks=`<span class="identity-social-links"><a href="https://${esc(account.domain)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(name)} website" title="${esc(name)} website">${icon('world')}</a>${philips?`<a href="https://www.linkedin.com/company/philips/" target="_blank" rel="noopener noreferrer" aria-label="Philips on LinkedIn" title="Philips on LinkedIn">${linkedInIcon}</a>`:''}</span>`;
      lockup.innerHTML=`<span class="account-identity-logo"><img src="${esc(logo(account))}" alt="${esc(name)} logo"><span>${esc(name.slice(0,2))}</span></span><div class="identity-copy"><div class="identity-title-row"><h1>${esc(name)}</h1>${philips?socialLinks:''}${philips?'<span class="identity-badges"><span class="identity-listing">Public <span aria-hidden="true">·</span> NYSE: PHG</span><span class="identity-status"><i></i>Active</span></span>':''}</div><div class="identity-meta-row">${philips?`<span class="identity-detail" title="Industry">${icon('clinical')}<span>Health technology</span></span><span class="identity-detail" title="Business models">${icon('company')}<span>B2B, B2C, SaaS</span></span><span class="identity-detail" title="Headquarters">${icon('location')}<span>Amsterdam, Netherlands</span></span>`:socialLinks}</div></div>`;
      let fit=identity.querySelector('.identity-fit');if(!fit){fit=document.createElement('button');fit.type='button';fit.className='identity-fit';fit.setAttribute('aria-haspopup','dialog');fit.setAttribute('aria-expanded','false')}
      const fitValue=window.accountSurface?.fit(shared?.fit)||shared?.fit||'Not assessed';
      fit.setAttribute('aria-label',name+' ICP fit '+fitValue);
      fit.classList.toggle('is-strong',window.accountSurface?.mode('icp')==='band'?fitValue==='High':Number.parseFloat(shared?.fit)>=71);
      fit.innerHTML=`<span>ICP fit</span><strong>${icon('capital')}${esc(fitValue)}</strong>`;
      if(window.accountSurface?.mode('icp')==='band'){fit.removeAttribute('aria-haspopup');fit.removeAttribute('aria-expanded');fit.tabIndex=-1;}
      let tools=identity.querySelector('.account-header-tools');if(!tools){tools=document.createElement('div');tools.className='account-header-tools';identity.append(tools)}
      tools.querySelector('.header-similar')?.remove();
      if(philips)tools.insertAdjacentHTML('beforeend',similarHeader());
      else tools.insertAdjacentHTML('beforeend',`<button type="button" class="header-similar" aria-label="Browse similar companies" aria-haspopup="dialog" aria-expanded="false"><span class="header-similar-label">Similar companies</span><span class="header-similar-stack">${icon('company')}${icon('chevron')}</span></button>`);
      tools.append(fit);
      const owner=identity.querySelector('.owner-picker,.header-owner');if(owner)tools.append(owner);
      if(window.accountSurface?.allows('owner')!==false)window.syncIntelligenceOwner?.(name);
      else owner?.remove();
    }
    document.querySelector('#navigation').hidden=!name;
  }
  window.syncIntelligenceCompany=syncCompany;
  function select(name){
    if(name===null&&window.parent!==window&&new URL(location.href).searchParams.get('embedded')==='1'){
      window.parent.postMessage({type:'sprouts:intelligence:close'},location.origin==='null'?'*':location.origin);return;
    }
    if(window.renderIntelligenceAccount){closePicker(false);if(name!==current)window.renderIntelligenceAccount(name);window.scrollTo({top:0,behavior:'instant'});return;}
    closePicker(false);if(name===current)return;
    if(current==='Philips')lastView=window.intelligenceActiveView?.()||state.view;
    current=name;document.title=name?name+' · Sprouts Intelligence':'Account Intelligence · Sprouts';paint();
    const philips=name==='Philips';
    document.querySelector('.identity').hidden=!philips;document.querySelector('#navigation').hidden=!philips;
    if(window.renderIntelligenceAccount?.(name)){}
    else if(philips)render(lastView);
    else document.querySelector('#view').innerHTML=`<section class="native-people account-reference"><iframe id="native-people" title="${name?esc(name)+' account intelligence':'Account Intelligence accounts'}" data-account="${esc(name||'list')}" src="../discover-prototype-v2.html?skipAuth=1&intelligenceRuntime=1" onload="mountNativePeople(this)"></iframe><p class="native-people-loading" role="status">Loading account…</p></section>`;
    const url=new URL(location.href);if(name&&name!=='Philips')url.searchParams.set('company',name);else url.searchParams.delete('company');history.replaceState(null,'',url);window.scrollTo({top:0,behavior:'instant'});
  }
  window.selectIntelligenceCompany=select;
  window.closeIntelligenceCompanyPicker=closePicker;
  bar.addEventListener('click',e=>{if(e.target.closest('#company-picker-trigger'))openPicker();else if(e.target.closest('[data-account-list]'))select(null);else {const b=e.target.closest('[data-account-step]');if(b){const next=accounts[accounts.findIndex(a=>a.name===current)+Number(b.dataset.accountStep)];if(next)select(next.name);}}});
  document.addEventListener('click',e=>{
    if(e.target.closest('.header-similar'))openSimilar();
    else if(e.target.closest('.similar-picker-close'))closeSimilar();
    else if(e.target.closest('.similar-picker-view-all')){
      const query=similarPicker?.querySelector('.similar-picker-search input')?.value||'';
      const hasMatch=snapshot.similar.some(company=>similarSearchText(company).includes(query.trim().toLowerCase()));
      closeSimilar(false);similarDirectoryScroll=0;openSimilarDirectory(hasMatch?query:'');
    }else if(e.target.closest('.similar-picker-row'))closeSimilar(false);
    else if(e.target.closest('.similar-directory-row')){
      const row=e.target.closest('.similar-directory-row');
      similarDirectoryScroll=row.closest('.similar-directory-results').scrollTop;
      openSimilarCompanyDetail(Number(row.dataset.similarDirectory),{fromDirectory:true,returnFocus:document.querySelector('.header-similar')});
    }else if(e.target.closest('.similar-directory-back'))openSimilarDirectory(similarDirectoryQuery,true);
  });
  document.addEventListener('input',e=>{
    if(e.target.matches('.similar-picker-search input'))filterSimilarPreview(e.target.value);
    else if(e.target.matches('.similar-directory-search input'))filterSimilarDirectory(e.target.value);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(similarPicker){e.preventDefault();closeSimilar();}
    else if(e.target.closest('#detail.similar-directory-sheet')){e.preventDefault();e.stopPropagation();document.querySelector('#detail').close();}
  });
  document.addEventListener('pointerdown',e=>{if(similarPicker&&!similarPicker.contains(e.target)&&!e.target.closest('.header-similar'))closeSimilar(false);});
  document.addEventListener('pointerdown',e=>{if(picker&&!picker.contains(e.target)&&!bar.contains(e.target))closePicker(false);});
  window.addEventListener('resize',()=>{positionPicker();positionSimilar()});window.addEventListener('scroll',()=>{positionPicker();positionSimilar()},{passive:true});
  const initial=new URL(location.href).searchParams.get('company');
  if(window.intelligenceNavigationEnabled)syncCompany(accounts.some(a=>a.name===initial)?initial:'Philips');
  else{paint();if(accounts.some(a=>a.name===initial))select(initial);}
})();
