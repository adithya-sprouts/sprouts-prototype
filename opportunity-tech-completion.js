/* Potential committee overview and snapshot refresh controls. */
(()=>{
 const committee=paperAIPotentialBuyerCommittee;
 const roles=['Economic buyer','Decision maker','Champion','Executive sponsor','Evaluator','Influencer'];
 window.CommitteeInsights={toggle(){const s=paiCrmState();s.insightsHidden=!s.insightsHidden;paiCrmRefresh();},refresh(){const s=paiCrmState();s.insightsRefreshed=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});paiCrmRefresh();paiToast('Committee summary refreshed from available contacts. Your mappings and tags are unchanged.');}};
 paperAIPotentialBuyerCommittee=function(){const s=paiCrmState(),mapped=Object.entries(s.mapped),covered=new Set(mapped.map(([key])=>Number(key.split('-')[1]))),missing=roles.filter((_,i)=>!covered.has(i));return `<section class="pai-crm-panel committee-insights"><header><span class="committee-insights-icon">${paiWhatsChangeIcon(1)}</span><div><h3>Buyer committee insights</h3><p>AI insight preview · based on the current committee</p></div><div class="committee-insights-actions"><button class="btn ghost sm" onclick="CommitteeInsights.refresh()">${ic('refresh','ic sm')} Refresh committee</button><button class="btn ghost sm" aria-expanded="${!s.insightsHidden}" onclick="CommitteeInsights.toggle()">${s.insightsHidden?'Show':'Hide'} insights ${ic(s.insightsHidden?'chevD':'chevU','ic xs')}</button></div></header>${s.insightsHidden?'':`<div class="committee-insights-body"><p>${mapped.length?`${mapped.length} contact${mapped.length===1?' is':'s are'} mapped across ${covered.size} buying role${covered.size===1?'':'s'}. ${mapped.slice(0,3).map(([key,name])=>`${esc(name)} is mapped as ${roles[Number(key.split('-')[1])].toLowerCase()}`).join('; ')}.`:'Start by mapping the suggested contacts to their buying roles.'}</p><p><strong>${missing.length?'Next step':'Coverage'}</strong> ${missing.length?`Validate ${missing.map(x=>x.toLowerCase()).join(', ')} coverage before pursuing this opportunity.`:'All six buying roles have a mapped contact. Validate their authority and engagement before outreach.'}</p><small>${s.insightsRefreshed?`Refreshed ${s.insightsRefreshed} · `:''}Prototype summary of available mapping data; buying authority is not verified.</small></div>`}</section>${committee()}`;};
 window.TechControls={
  set(key,value){PAPER_AI[key]=value;PAPER_AI.techPage=1;closePop();renderPaperAIPage();},
  filterOptions(query){const menu=document.querySelector('#popRoot .tech-filter-menu');if(!menu)return;let visible=0;menu.querySelectorAll('[data-tech-option]').forEach(row=>{row.hidden=!row.textContent.toLowerCase().includes(query.trim().toLowerCase());if(!row.hidden)visible++});menu.querySelector('.tech-filter-empty').hidden=visible!==0;},
  menu(e,key){
   const source=key==='techSource',category=key==='techCategory';
   const opts=source?['all','Job postings','Sprouts Database']:category?['all',...new Set(PAI_COMPANY_TECHNOLOGIES.map(item=>item[2]))].sort((a,b)=>a==='all'?-1:b==='all'?1:a.localeCompare(b)):['Relevance','Name A–Z','Name Z–A','Job postings'];
   const title=source?'Technology source':category?'Category':'Sort by';
   const current=PAPER_AI[key]||(source||category?'all':'Relevance');
   const label=value=>value==='all'?(source?'All sources':'All categories'):value;
   const rows=opts.map(value=>{const selected=current===value,count=source?`<span class="tech-filter-count">${value==='all'?PAI_COMPANY_TECHNOLOGIES.length:PAI_COMPANY_TECHNOLOGIES.filter(item=>item[3]===value).length}</span>`:'';return `<button type="button" class="pop-item ${selected?'on':''}" role="menuitemradio" aria-checked="${selected}" data-tech-option onclick="TechControls.set('${key}',${esc(JSON.stringify(value))})"><span>${esc(label(value))}</span><span class="rt">${count}<span class="pcheck">${selected?ic('check','ic sm'):''}</span></span></button>`}).join('');
   popover(e.currentTarget,`<div class="pop-head">${title}</div>${category?`<label class="tech-filter-search">${ic('search','ic sm')}<input type="search" aria-label="Search categories" placeholder="Search categories" oninput="TechControls.filterOptions(this.value)"></label>`:''}<div class="tech-filter-options" role="menu" aria-label="${title}" style="max-height:280px;overflow:auto">${rows}</div><p class="tech-filter-empty" hidden>No matching categories</p>`,category?280:248);
   const menu=document.querySelector('#popRoot .pop');if(menu)menu.classList.add('persistent-filter-menu','tech-filter-menu');
   if(category)menu?.querySelector('.tech-filter-search input')?.focus();
  },
  refresh(){
   if(PAPER_AI.techRefreshBusy)return;
   PAPER_AI.techRefreshBusy=true;
   const button=document.querySelector('.tech-refresh');
   if(button){button.disabled=true;button.classList.add('is-refreshing');button.setAttribute('aria-busy','true');button.setAttribute('aria-label','Refreshing technologies');}
   window.setTimeout(()=>{
    const next=Math.min((PAPER_AI.techRefreshStage||0)+1,3);
    const visible=[...document.querySelectorAll('.pai-tech-unified-card .pai-tech-unified-copy>strong')].map(node=>node.textContent.trim());
    const preferred=['','Clay','Snowflake','Clay'][next];
    const name=visible.includes(preferred)?preferred:visible.find(value=>PAI_COMPANY_TECHNOLOGIES.find(item=>item[0]===value)?.[3]==='Job postings')||visible[0];
    const changed=next!==(PAPER_AI.techRefreshStage||0)&&!!name;
    if(changed){const record=PAI_COMPANY_TECHNOLOGIES.find(item=>item[0]===name);if(record?.[3]==='Job postings')record[4]++;PAPER_AI.techRefreshChangedName=name;PAPER_AI.techRefreshStage=next;}
    PAPER_AI.techRefreshBusy=false;
    renderPaperAIPage();
    paiToast(changed?'Sample technology snapshot updated. Live source refresh is not connected in this prototype.':'Sample technology snapshot checked; no newer changes are available.');
   },1050);
  }
 };
})();
