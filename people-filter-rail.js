/* Philips People: Global Search's filrail/fr-* component anatomy, backed by
   each workspace's existing filter store. No cross-tab or account data mixing. */
(() => {
 // Lucide Network, from the installed lucide-react package (ISC license).
 // Explicit user-approved exception to the Central-only icon rule.
 IC.lucideNetwork='<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8"/>';
 const ui={contacts:{open:false},org:{open:false},relationship:{open:false},workforce:{open:false}};
 const safe=value=>esc(JSON.stringify(value));
 const tab=()=>PAPER_AI.people;
 const state=()=>ui[tab()]||ui.contacts;
 const unique=values=>[...new Set(values.filter(Boolean))];
 const field=(key,label,icon,values,get,set,{single=false,base='All',note='',count}={})=>({key,label,icon,values,get,set,single,base,note,count});
 function fields(){
  if(tab()==='contacts')return paperAIContactFilterDefs().map(d=>field(d.key,d.label,{role:'target',dept:'users',sen:'trend',location:'mappin'}[d.key],d.values,()=>[...paperAIContactFilterStore()[d.key]],v=>{paperAIContactFilterStore()[d.key]=new Set(v);PAPER_AI.contactsPage=1;},{count:v=>paperAIContactFilterOptionCount(d.key,v)}));
  if(tab()==='org')return [
   ['titles','Job title','briefcase'],['locations','Location','mappin'],['excluded','Exclude location','minusCircle'],['departments','Department','users'],['seniority','Seniority','trend'],['governance','Governance','building'],['employment','Employment','briefcase'],['access','C-suite access','lock']
  ].map(([key,label,icon])=>field(key,label,icon,key==='access'?['Any','Yes','No']:OrgRefinement.options(key==='excluded'?'locations':key),()=>OrgRefinement.get()[key],v=>OrgRefinement.set(key,v),{single:key==='access',base:'Any',note:['governance','employment','access'].includes(key)?'Not recorded for the available contacts. Selecting a value may return no matches.':'',count:key==='access'?null:v=>OrgRefinement.count(key==='excluded'?'locations':key,v)}));
  if(tab()==='relationship'){
   const rows=[...PAI_REL_NETWORK_CONTACTS,...PAI_REL_NETWORK_MORE];
   return [field('view','Path view','route',['all','Strong paths only','Former colleagues',...PAPER_AI.relationshipSavedQueries.map(x=>x.id)],()=>PAPER_AI.relationshipView,v=>{PAPER_AI.relationshipView=v;},{single:true,base:'all'}),
    ...[['department','Department','users',unique(rows.map(p=>p.department))],['seniority','Seniority','trend',unique(rows.map(p=>p.seniority))],['connection','Connection','lucideNetwork',['Strong','Medium','No path']],['champion','Champion','thumbUp',['Champions','Not champions']]].map(([key,label,icon,values])=>field(key,label,icon,[key==='champion'?'All 3':'All',...values],()=>PAPER_AI.relationshipFilters[key],v=>{PAPER_AI.relationshipFilters[key]=v;PAPER_AI.relationshipPage=1;},{single:true,base:key==='champion'?'All 3':'All'}))];
  }
  if(tab()==='workforce'&&WorkforceFilters.state.tab==='hiring')return [
   ['level','Seniority','trend',unique(WorkforceFilters.jobs().map(r=>r[3])),''],
   ['department','Department','users',unique(WorkforceFilters.jobs().map(WorkforceFilters.department)),'Department is inferred from the job title; source department labels are unavailable.'],
   ['recency','Recency','cal',['Last 7 days','Last 30 days','Last 90 days','Last 180 days'],'Uses the last-seen date. Original posting dates are unavailable.'],
   ['location','Location','mappin',unique(WorkforceFilters.jobs().map(r=>r[1])),'']
  ].map(([key,label,icon,values,note])=>field(key,label,icon,['All',...values],()=>WorkforceFilters.state[key],v=>WorkforceFilters.set(key,v),{single:true,note}));
  return [];
 }
 function valueLabel(f,value){if(value===f.base&&f.single)return f.key==='view'?'All paths':f.key==='access'?'Any':'All';return f.key==='view'?(PAPER_AI.relationshipSavedQueries.find(x=>x.id===value)?.label||value):value;}
 const selected=f=>f.single?(f.get()===f.base?[]:[f.get()]):f.get();
 const applied=()=>fields().flatMap(f=>selected(f).map(v=>({f,v})));
 function resultSummary(){
  const countLabel=(n,label)=>`${n} matching ${label}${n===1?'':'s'}`;
  if(tab()==='contacts')return countLabel(paperAIApplyContactFiltersTo(PAI_CONTACTS).length,'contact');
  if(tab()==='org')return countLabel(OrgRefinement.filtered().length,'contact');
  if(tab()==='relationship')return countLabel(paperAIRelFiltered().length,'profile');
  if(WorkforceFilters.state.tab!=='hiring')return 'Company-wide snapshot';
  return countLabel(WorkforceFilters.filtered().length,'job listing');
 }
 function optionRows(f){const query=(state().valueQuery||'').toLowerCase();return f.values.filter(v=>valueLabel(f,v).toLowerCase().includes(query)).map(v=>{const on=f.single?f.get()===v:f.get().includes(v);return `<button class="pop-item ${on?'on':''}" role="${f.single?'menuitemradio':'menuitemcheckbox'}" aria-checked="${on}" data-ph-value="${esc(v)}" onclick="PeopleFilters.choose(${safe(f.key)},${safe(v)})"><span class="ph-option-label">${esc(valueLabel(f,v))}</span><span class="rt">${f.count?`<span>${f.count(v)}</span>`:''}${f.single?`<span class="pcheck">${on?ic('check','ic sm'):''}</span>`:`<span class="cbox ${on?'on':''}" aria-hidden="true">${on?ic('check','ic sm'):''}</span>`}</span></button>`;}).join('')||'<p class="fr-empty">No matching options.</p>';}
 function menu(f){return `<div class="pop-head">${ic(f.icon,'ic sm')} ${esc(f.label)} ${f.key==='excluded'?'is not':'is'}</div>${f.values.length>6?`<label class="pop-search">${ic('search','ic sm')}<input id="ph-value-search" aria-label="Search ${esc(f.label.toLowerCase())} options" placeholder="Search options" value="${esc(state().valueQuery||'')}" oninput="PeopleFilters.searchValues(this.value)"></label>`:''}<div class="ph-options" role="menu" aria-label="${esc(f.label)}">${optionRows(f)}</div>${f.note?`<p class="ph-hint">${esc(f.note)}</p>`:''}${!f.single?'<div class="pop-div"></div><div class="ph-menu-footer"><span>Match any selected</span><button class="btn ghost sm" onclick="PeopleFilters.dismiss()">Done</button></div>':''}${f.key==='view'?'<div class="pop-div"></div><button class="pop-item" onclick="PeopleFilters.dismiss();paiAskSavantForPaths()">'+ic('sparkle','ic sm')+' Create path view with Savant</button>':''}`;}
 function library(){const query=(state().query||'').toLowerCase();const defs=fields().filter(f=>f.label.toLowerCase().includes(query));return defs.map(f=>`<button class="fr-item" data-ph-field="${f.key}" aria-haspopup="menu" aria-expanded="false" onclick="PeopleFilters.expand(${safe(f.key)},event)">${ic(f.icon,'ic sm')}<span>${esc(f.label)}</span><span class="plus">${selected(f).length?`<b>${selected(f).length}</b>`:''}${ic('plus','ic xs')}</span></button>`).join('')||'<p class="fr-empty">No matching filters.</p>';}
 function openMenu(key,anchor,focusValue){const f=fields().find(f=>f.key===key);if(!f||!anchor)return;popover(anchor,menu(f),f.values.some(v=>valueLabel(f,v).length>28)?320:248);const el=document.querySelector('#popRoot .pop');if(!el)return;el.classList.remove('pai-component-menu');el.classList.add('ph-filter-menu');el.dataset.phKey=key;anchor.setAttribute('aria-expanded','true');state().field=key;requestAnimationFrame(()=>{const focus=focusValue?el.querySelector(`[data-ph-value="${CSS.escape(focusValue)}"]`):el.querySelector('input,.pop-item.on,.pop-item');focus?.focus({preventScroll:true});});}
 const originalClosePop=closePop;
 let retainingMenu=false;
 closePop=function(...args){if(retainingMenu)return;document.querySelectorAll('[data-ph-field][aria-expanded="true"]').forEach(el=>el.setAttribute('aria-expanded','false'));return originalClosePop(...args);};
 function rail(){const chips=applied();return `<aside class="filrail ph-rail" id="ph-rail" aria-label="People filters"><div class="fr-tabs"><span class="fr-tab on">Filters</span><button class="fr-collapse" aria-label="Collapse people filters" onclick="PeopleFilters.toggle()">${ic('chevL','ic sm')}</button></div><div class="fr-body"><div class="fr-count"><div class="big num" role="status">${resultSummary()}</div><div class="sub">${chips.length?`${chips.length} applied · AND between filters`:'Add a filter to narrow this view'}</div></div>${chips.length?`<section class="fr-sec"><div class="ph-applied-head"><span class="lbl">Applied</span><button class="pai-link" onclick="PeopleFilters.clear()">Clear all</button></div><div class="fr-chips">${chips.map(({f,v})=>`<button class="fr-val" aria-label="Remove ${esc(f.label+': '+valueLabel(f,v))}" onclick="PeopleFilters.remove(${safe(f.key)},${safe(v)})"><span>${esc(f.label)}: <strong>${esc(valueLabel(f,v))}</strong></span>${ic('x','ic xs')}</button>`).join('')}</div></section>`:''}${fields().length?`<section class="fr-sec"><span class="lbl">Add a filter</span><label class="fr-search">${ic('search','ic sm')}<input id="ph-search" aria-label="Search people filters" placeholder="Search filters" value="${esc(state().query||'')}" oninput="PeopleFilters.search(this.value)"></label><div class="fr-lib" id="ph-library">${library()}</div></section>`:`<p class="ph-hint">This overview uses the company-wide workforce snapshot. Filter available job listings in Hiring.</p><button class="btn ghost sm" onclick="wfSetTab('hiring')">View hiring ${ic('arrowR','ic xs')}</button>`}</div></aside>`;}
 const originalPeople=paperAIPeople;
 paperAIPeople=function(){
  const root=document.createElement('div');root.innerHTML=originalPeople();
  root.querySelectorAll('.pai2-contact-filter-rail,#paiContactFilterTrigger,.pai-rel-filter-summary,.pai-rel-toolbar .saved,.wf-jobs-toolbar>.pai-control').forEach(el=>el.remove());
  root.querySelector('.pai2-contact-workspace')?.classList.remove('with-filter');
  root.querySelectorAll('.org-refine-controls>[data-org-filter],.org-refine-chips .fchip,.org-refine-clear').forEach(el=>el.remove());
  const search=root.querySelector('.org-refine-search,.pai2-contact-toolbar .pai-search,.pai-rel-toolbar .pai-search,.wf-jobs-toolbar .pai-search');
  const searchHTML=search?.outerHTML||'';search?.remove();
  const customize=root.querySelector('.org-refine-signals');const customizeHTML=customize?`<button class="tool ph-view-settings" onclick="paperAIOrgShowMenu(event)">${ic('columns','ic sm')} Customize view ${ic('chevD','ic xs')}</button>`:'';customize?.remove();
  root.querySelectorAll('.org-refine-toolbar,.wf-jobs-toolbar').forEach(el=>el.remove());
  const count=applied().length;
  const trigger=`<button id="ph-trigger" class="tool ${state().open||count?'on':''}" aria-expanded="${state().open}" aria-controls="ph-rail" onclick="PeopleFilters.toggle()">${ic('filter','ic sm')} Filters${count?`<span class="badge">${count}</span>`:''}</button>`;
  const contactHeader=tab()==='contacts'&&root.querySelector('.pai2-contact-toolbar');
  if(contactHeader){
   contactHeader.classList.add('ph-contact-header');
   const title=contactHeader.querySelector('.pai-section-title');
   const views=contactHeader.querySelector('.pai-subnav');
   contactHeader.innerHTML=`<div class="ph-contact-heading">${title?.outerHTML||''}${views?.outerHTML||''}</div><div class="ph-contact-actions">${searchHTML}${trigger}</div>`;
  }
  return `<div class="ph-filter-layout ${state().open?'ph-open':''}" data-ph-tab="${tab()}">${contactHeader?'':`<header class="ph-toolbar">${trigger}${searchHTML}<span class="sp"></span>${customizeHTML}</header>`}<div class="ph-workspace">${state().open?rail():''}<div class="ph-content">${root.innerHTML}</div></div></div>`;
 };
 function redraw(focus){const scroll=document.querySelector('.ph-rail .fr-body')?.scrollTop||0;renderPaperAIPage();const body=document.querySelector('.ph-rail .fr-body');if(body)body.scrollTop=scroll;requestAnimationFrame(()=>{if(focus)document.querySelector(focus)?.focus({preventScroll:true});});}
 window.PeopleFilters={fields,applied,
  toggle(){closePop();state().open=!state().open;redraw(state().open?'.ph-rail .fr-collapse':'#ph-trigger');},
  expand(key,event){event?.stopPropagation();if(document.querySelector('.ph-filter-menu')?.dataset.phKey===key){PeopleFilters.dismiss();return;}state().valueQuery='';openMenu(key,event?.currentTarget||document.querySelector(`[data-ph-field="${key}"]`));},
  dismiss(){const key=state().field;closePop();document.querySelector(`[data-ph-field="${key}"]`)?.focus({preventScroll:true});},
  choose(key,value){const f=fields().find(f=>f.key===key);if(!f||!f.values.includes(value))return;const host=document.querySelector('.ph-filter-menu'),scroll=host?.querySelector('.ph-options')?.scrollTop||0;f.set(f.single?value:f.get().includes(value)?f.get().filter(v=>v!==value):[...f.get(),value]);PAPER_AI.relationshipPage=1;retainingMenu=!!host;try{redraw(host?null:`[data-ph-field="${key}"]`);}finally{retainingMenu=false;}if(host)requestAnimationFrame(()=>{host.innerHTML=menu(fields().find(f=>f.key===key));host.querySelector('.ph-options').scrollTop=scroll;popAnchor=document.querySelector(`[data-ph-field="${key}"]`);popAnchor?.setAttribute('aria-expanded','true');host.querySelector(`[data-ph-value="${CSS.escape(value)}"]`)?.focus({preventScroll:true});});},
  remove(key,value){const f=fields().find(f=>f.key===key);if(!f)return;f.set(f.single?f.base:f.get().filter(v=>v!==value));redraw('#ph-trigger');},
  clear(){fields().forEach(f=>f.set(f.single?f.base:[]));redraw('#ph-trigger');},
  search(value){state().query=value;document.getElementById('ph-library').innerHTML=library();},
  searchValues(value){state().valueQuery=value;const f=fields().find(f=>f.key===state().field);if(f)document.querySelector('.ph-filter-menu .ph-options').innerHTML=optionRows(f);},
  sync(){const summary=document.querySelector('.ph-rail .big');if(summary)summary.textContent=resultSummary();}
 };
 // Legacy partial renderers keep their record ownership; the shell is never nested.
 const relRefresh=paperAIRelRefresh;
 paperAIRelRefresh=function(){if(document.querySelector('.ph-filter-layout'))redraw();else relRefresh();};
 const orgSearch=orgRefineSearch;
 const orgClear=orgRefineClear;
 orgRefineClear=function(){if(!document.querySelector('.ph-filter-layout'))return orgClear();OrgRefinement.clear();redraw('#ph-trigger');};
 orgRefineSearch=function(value){if(!document.querySelector('.ph-filter-layout'))return orgSearch(value);OrgRefinement.set('query',value);const input=document.querySelector('.ph-toolbar input'),pos=input?.selectionStart;redraw('.ph-toolbar input');requestAnimationFrame(()=>document.querySelector('.ph-toolbar input')?.setSelectionRange(pos,pos));};
 for(const name of ['paperAIContactSearch','paperAIRelSearch','wfSearch']){const original=window[name];window[name]=function(value){original(value);PeopleFilters.sync();};}
 document.addEventListener('keydown',event=>{const menu=event.target.closest?.('.ph-filter-menu');if(menu){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();PeopleFilters.dismiss();return;}if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)&&!event.target.matches('input')){event.preventDefault();event.stopImmediatePropagation();const rows=[...menu.querySelectorAll('.pop-item')],index=rows.indexOf(event.target);const next=event.key==='Home'?0:event.key==='End'?rows.length-1:(index+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows[next]?.focus({preventScroll:true});}return;}if(event.key==='Escape'&&event.target.closest?.('.ph-rail')){event.preventDefault();event.stopPropagation();PeopleFilters.toggle();}},true);
})();
