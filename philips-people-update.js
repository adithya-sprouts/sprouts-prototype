/* Approved Philips-only People update. Other account renderers remain unchanged. */
(() => {
  const active=()=>document.documentElement.dataset.account==='Philips'&&!window.accountSurface?.restricted;
  const added=new Map();
  const storageKey='philips-people-added-20261111';
  const unrelatedOrgExamples=new Set(['Wes Anderson','Larry Esposito','Joe York']);
  try{const names=JSON.parse(sessionStorage.getItem(storageKey)||'[]');[...PAI_ORG_CONTACTS,...PAI_ORG_MORE_CONTACTS].filter(p=>names.includes(p.name)&&!unrelatedOrgExamples.has(p.name)).forEach(p=>added.set(p.name,p));}catch{}
  const unique=rows=>[...new Map(rows.map(p=>[p.name,p])).values()];
  const org=()=>unique([...PAI_ORG_CONTACTS,...PAI_ORG_MORE_CONTACTS].filter(p=>!unrelatedOrgExamples.has(p.name)));
  const saved=()=>unique([...added.values()].reverse().concat(PAI_CONTACTS,window.OpportunityReview?.savedCommitteePeople?.()||[]));
  const other=()=>{const names=new Set(saved().map(p=>p.name));return org().filter(p=>!names.has(p.name));};
  const originalCards=paperAICardsMarkup,originalContacts=paperAIContacts,originalPerson=paperAIContactPerson,originalNav=paiStackedSubnav,originalMatrix=paperAIMatrixPeople;
  const normalize=p=>({...p,dept:p.dept||'',sen:p.sen||p.level||'',tags:p.tags||[],segment:p.segment||'—',phone:p.phone||'—',email:p.email||'—',activity:p.activity||'Not available'});
  const originalFilterDefs=paperAIContactFilterDefs,originalOptionCount=paperAIContactFilterOptionCount,originalValues=paperAIContactFilterValues,originalCard=paperAIContactCard,originalCoverage=paiPeopleCoverage;
  const scope=()=>active()&&PAPER_AI.tab==='people'&&PAPER_AI.people==='contacts';
  paperAIContactFilterValues=function(person,key){
    if(scope()&&!PAI_CONTACTS.some(p=>p.name===person.name)&&key==='location')return [person.location||'Not recorded'];
    return originalValues(person,key);
  };
  paperAIContactFilterDefs=function(...args){
    if(!scope())return originalFilterDefs(...args);
    return [['role','Buying role'],['dept','Department'],['sen','Seniority'],['location','Location']].map(([key,label])=>({key,label,values:[...new Set(saved().flatMap(p=>paperAIContactFilterValues(normalize(p),key)).filter(v=>v&&v!=='Priority'))]}));
  };
  paperAIContactFilterOptionCount=function(key,value){return scope()?saved().filter(p=>paperAIContactFilterValues(normalize(p),key).includes(value)).length:originalOptionCount(key,value);};
  paperAIContactCard=function(person){
    if(!scope()||PAI_CONTACTS.some(p=>p.name===person.name))return originalCard(person);
    const knownEmail=/^[^@\s*]+@[^@\s]+\.[^@\s]+$/.test(person.email||'');
    const p={...normalize(person),email:knownEmail?person.email:'Not enriched yet',phone:person.phone&&person.phone!=='—'?person.phone:'Not enriched yet',verified:person.verified===true};
    const root=document.createElement('div');root.innerHTML=originalCard(p);
    if(!Number.isFinite(person.score))root.querySelectorAll('.score').forEach(el=>el.remove());
    if(!knownEmail||person.verified!==true)root.querySelectorAll('.pai-verified').forEach(el=>el.remove());
    return root.innerHTML;
  };
  paiPeopleCoverage=function(...args){const html=originalCoverage(...args);if(!scope())return html;const root=document.createElement('div');root.innerHTML=html;const count=root.querySelector('.pai-coverage-count strong');if(count)count.textContent=saved().length;return root.innerHTML;};
  paperAIContactPerson=function(name,...rest){if(active()){const found=saved().find(p=>p.name===name);if(found)return normalize(found);}return originalPerson(name,...rest);};
  paperAIMatrixPeople=function(...args){if(!scope())return originalMatrix(...args);const rows=saved().map(p=>normalize({...p,dept:p.dept||'Not recorded'}));return paperAIApplyContactFiltersTo(rows);};
  const originalMatrixRender=paperAIMatrix;
  paperAIMatrix=function(...args){if(!scope())return originalMatrixRender(...args);const previous=PAPER_AI.aiMatrixDepartments;PAPER_AI.aiMatrixDepartments=[...new Set([...previous,...saved().map(p=>p.dept||'Not recorded')])];try{return originalMatrixRender(...args);}finally{PAPER_AI.aiMatrixDepartments=previous;}};
  paperAICardsMarkup=function(...args){if(!active())return originalCards(...args);const list=paperAIApplyContactFiltersTo(saved().map(normalize));const page=paiPageWindow(list,PAPER_AI.contactsPage||1,2);PAPER_AI.contactsPage=page.page;return `<div class="pai2-people-grid">${page.items.length?page.items.map(p=>paperAIContactCard(p)).join(''):'<div class="pai-empty-state"><div><h3>No saved contacts match</h3><p>Try another search or clear your filters.</p><button class="btn ghost sm" onclick="paperAIClearContactFilters();PAPER_AI.contactQuery=\'\';renderPaperAIPage()">Clear filters</button></div></div>'}</div>${paiListPagination({label:'Saved contacts',page:page.page,total:page.total,pageSize:2,onPage:'paiContactsPage'})}`;};
  const originalOrgChart=paperAIOrgChart;
  paperAIOrgChart=function(...args){
    const html=originalOrgChart(...args);
    if(!active())return html;
    const root=document.createElement('div');root.innerHTML=html;
    const heading=root.querySelector('.pai-org-heading');
    if(heading&&!heading.querySelector('.ph-org-context'))heading.insertAdjacentHTML('beforeend','<span class="ph-org-context">90.75K employees · Select a cell to see its people</span>');
    return root.innerHTML;
  };
  paperAIContacts=function(...args){if(!active())return originalContacts(...args);const root=document.createElement('div');root.innerHTML=originalContacts(...args);const wrap=root.querySelector('.pai2-contacts-page');if(!wrap)return root.innerHTML;wrap.classList.add('ph-people-update');const title=root.querySelector('.pai-section-title h3');if(title)title.textContent='Saved contacts';const count=title?.parentElement.querySelector('span');if(count)count.textContent=saved().length;const toolbar=root.querySelector('.pai2-contact-toolbar');if(toolbar)toolbar.insertAdjacentHTML('afterend',`<p class="ph-people-hint">People you've saved to Prospects, plus buying committee members from your opportunities.</p>`);root.querySelector('.pai2-suggest-strip')?.remove();if(!saved().length){root.querySelector('.pai2-contact-wrap')?.remove();root.querySelector('.pai2-people-coverage')?.remove();}return root.innerHTML;};
  paiStackedSubnav=function(...args){const html=originalNav(...args);return active()&&PAPER_AI.tab==='people'?html.replace('>Account contacts<','>Saved contacts<'):html;};
  function receiveProspect(name){
    const person=org().find(p=>p.name===name);if(!person)return false;
    const accountId=PHILIPS_ACCOUNT.id;
    if(!CONTACTS.some(p=>p.name===name&&p.acct===accountId))CONTACTS.push({id:_cid++,acct:accountId,name:person.name,title:person.title,seniority:person.sen,dept:person.dept,photo:person.photo,email:person.email||'—',phone:person.phone||'—',verified:false,country:person.country||'',city:'',state:'—'});
    return true;
  }
  window.PhilipsPeople={isActive:active,saved,other,receiveProspect,add(name,{keepContext=false}={}){
    if(!active())return;const person=other().find(p=>p.name===name);if(!person)return;
    added.set(name,person);try{sessionStorage.setItem(storageKey,JSON.stringify([...added.keys()]));}catch{}
    receiveProspect(name);
    try{if(window.top!==window)window.top.PhilipsPeople?.receiveProspect(name);}catch{}
    const hiddenByFilters=!paperAIApplyContactFiltersTo([normalize(person)]).length;
    if(hiddenByFilters){Object.values(paperAIContactFilterStore()).forEach(set=>set.clear());PAPER_AI.contactQuery='';}
    PAPER_AI.contactsPage=1;renderPaperAIPage();if(!keepContext||hiddenByFilters)paiToast(hiddenByFilters?`${name} added to Prospects. Filters cleared to show the saved contact.`:`${name} added to Prospects.`);
    if(keepContext)return;
    requestAnimationFrame(()=>{
      const card=[...document.querySelectorAll('.pai2-people-grid article')].find(el=>el.querySelector('.pai-contact-name button')?.textContent.trim()===name);
      if(card){card.classList.add('ph-just-added');card.scrollIntoView({block:'center',behavior:'smooth'});card.querySelector('.pai-contact-name button')?.focus({preventScroll:true});}
    });
  }};
  // Rehydrate the shared prototype contact collection after returning to the page.
  added.forEach((_,name)=>receiveProspect(name));
})();
