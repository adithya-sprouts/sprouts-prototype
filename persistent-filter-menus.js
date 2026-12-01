/* Filter selections update in place. Only explicit dismissal closes the menu. */
(() => {
 let active=null,selecting=false;
 const originalClose=closePop;
 closePop=function(...args){if(selecting)return;currentAnchor()?.setAttribute('aria-expanded','false');active=null;return originalClose(...args);};
 function currentAnchor(){
   if(!active)return null;
   if(active.anchor.isConnected)return active.anchor;
   if(active.findAnchor)return active.findAnchor();
   return active.owner?[...document.querySelectorAll('[onclick]')].find(el=>el.getAttribute('onclick')===active.owner):null;
 }
 function body(){const model=active.model();return `<div class="pop-head">${esc(model.label)}</div>${model.search?`<label class="pop-search">${ic('search','ic sm')}<input aria-label="Search segments" placeholder="Search segments" value="${esc(active.query||'')}" oninput="PersistentFilters.search(this.value)"></label>`:''}<div role="menu" aria-label="${esc(model.label)}" style="max-height:280px;overflow:auto">${model.options.map((option,i)=>`<button ${active.query&&!option.label.toLowerCase().includes(active.query.toLowerCase())?'hidden':''} class="pop-item ${option.on?'on':''}" role="${model.multiple?'menuitemcheckbox':'menuitemradio'}" aria-checked="${!!option.on}" data-filter-option="${i}" onclick="PersistentFilters.pick(${i})"><span>${esc(option.label)}</span><span class="rt">${model.multiple?`<span class="cbox ${option.on?'on':''}" aria-hidden="true">${option.on?ic('check','ic sm'):''}</span>`:`<span class="pcheck">${option.on?ic('check','ic sm'):''}</span>`}</span></button>`).join('')}</div>`;}
 function open(event,model,findAnchor){event.stopPropagation();const anchor=event.currentTarget;if(active&&currentAnchor()===anchor){closePop();return;}closePop(true);const config={anchor,owner:anchor.getAttribute('onclick'),model,findAnchor};active=config;const html=body();popover(anchor,html,248);active=config;const menu=document.querySelector('#popRoot .pop');menu.classList.add('persistent-filter-menu');menu.classList.remove('pai-component-menu');anchor.setAttribute('aria-expanded','true');requestAnimationFrame(()=>menu.querySelector('.pop-item.on,.pop-item')?.focus({preventScroll:true}));}
 window.PersistentFilters={open,search(query){active.query=query;document.querySelectorAll('.persistent-filter-menu [data-filter-option]').forEach(el=>{el.hidden=!el.textContent.toLowerCase().includes(query.toLowerCase());});},pick(index){if(!active)return;const config=active,option=config.model().options[index];if(!option)return;selecting=true;try{option.select();}finally{selecting=false;}active=config;const menu=document.querySelector('#popRoot .persistent-filter-menu');if(menu){const scroll=menu.querySelector('[role="menu"]').scrollTop;menu.innerHTML=body();menu.querySelector('[role="menu"]').scrollTop=scroll;menu.querySelector(`[data-filter-option="${index}"]`)?.focus({preventScroll:true});}},dismiss(){const anchor=currentAnchor();closePop();anchor?.focus({preventScroll:true});}};
 const oldAdd=addFilterDim,oldValue=openValueMenu;
 function globalModel(dim){const d=DIMS[dim];return {label:`${d.label} ${d.op}`,multiple:false,options:d.values.map(v=>({label:v,on:S.chips.some(c=>c.dim===dim&&c.v===v),select:()=>addChip(dim,v)}))};}
 addFilterDim=function(dim,e){if(dim==='segment')return openGlobalSegmentFilter(e);if(!DIMS[dim]?.values)return oldAdd(dim,e);open(e,()=>globalModel(dim));};
 openValueMenu=function(e,index){const chip=S.chips[index];if(chip?.dim==='segment')return openGlobalSegmentFilter(e);if(!chip||chip.memberIds||!DIMS[chip.dim]?.values)return oldValue(e,index);open(e,()=>globalModel(chip.dim));};
 openGlobalSegmentFilter=function(e){open(e,()=>({label:'Segment · live membership',search:true,multiple:false,options:(window.SproutsSegments?.list()||[]).map(s=>({label:s.name,on:S.chips.some(c=>c.dim==='segment'&&c.v===s.id),select:()=>addChip('segment',s.id)}))}));};
 openPFacetValues=function(e,key){open(e,()=>{
  if(key==='messageStatus')return {label:'Message status',multiple:false,options:[['all','All contacts'],['generated','Generated'],['not-generated','Not generated']].map(([value,label])=>({label,on:S.pContactMessageFilter===value,select:()=>setPContactMessageFilter(value)}))};
  const d=P_FACET_DEFS.find(d=>d[0]===key);return {label:d[1],multiple:true,options:d[3].map(v=>({label:v,on:S.pFacets[key].has(v),select:()=>togglePFacet(key,v)}))};
 });};
 openSourceFilterValues=function(e,key){open(e,()=>{const d=sourceFilterDefs().find(d=>d[0]===key);return {label:`${d[1]} is`,multiple:true,options:d[3].map(v=>({label:v,on:sourceFilterStore()[key].has(v),select:()=>toggleSourceFilter(key,v)}))};});};
 document.addEventListener('keydown',e=>{const menu=e.target.closest?.('.persistent-filter-menu');if(!menu)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();PersistentFilters.dismiss();return;}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();const rows=[...menu.querySelectorAll('.pop-item')],i=rows.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?rows.length-1:(i+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows[next]?.focus({preventScroll:true});}},true);
 // Refresh owner references after a results render replaces the rail trigger.
 new MutationObserver(()=>{if(!active)return;const anchor=currentAnchor();if(anchor){active.anchor=anchor;popAnchor=anchor;anchor.setAttribute('aria-expanded','true');}}).observe(document.getElementById('app'),{childList:true,subtree:true});
})();
