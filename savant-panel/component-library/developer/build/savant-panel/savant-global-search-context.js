/* Local, fictional result fixtures in the copied Global Search scene. No product runtime or data requests. */
(() => {
  const app=document.querySelector('#app'),main=document.querySelector('main#content');
  if(!app||!main)return;
  // The copied shell provides context; only this bounded results surface is interactive.
  [...app.children].filter(element=>element!==main).forEach(element=>element.inert=true);
  const icon=name=>SavantLucide[name]||'';
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const seed=[
    ['Maya Chen','VP, Product','Northstar AI','San Francisco, CA','OpenAI','claire-donovan'],
    ['Arjun Mehta','VP, Engineering','Cedar Intelligence','Palo Alto, CA','Anthropic','arun-nair'],
    ['Elena Torres','Chief Revenue Officer','Latticeworks AI','San Francisco, CA','Google DeepMind','elena-vasquez'],
    ['Noah Williams','VP, Strategy','Northstar AI','Oakland, CA','OpenAI','ryan-mitchell'],
    ['Priya Shah','Chief Executive Officer','Harbor Models','San Jose, CA','Anthropic','priya-sharma'],
    ['Daniel Park','VP, Research','Vector Labs','Mountain View, CA','Google DeepMind','daniel-cohen'],
    ['Sofia Ramirez','VP, Marketing','Cedar Intelligence','San Francisco, CA','OpenAI','meera-krishnan'],
    ['James Okafor','Chief Operating Officer','Harbor Models','Berkeley, CA','Anthropic','sam-whitfield'],
    ['Lena Brooks','VP, Customer Success','Beacon Intelligence','San Francisco, CA','Meridian Cloud','rebecca-hall'],
    ['Ravi Kapoor','VP, Sales','Vector Labs','Fremont, CA','Cobalt Systems','marco-ferrari'],
    ['Isabel Reed','VP, People','Latticeworks AI','Oakland, CA','Atlas Software','hannah-berg'],
    ['Marcus Lee','Chief Technology Officer','Juniper AI','San Mateo, CA','Meridian Cloud','alan-prescott'],
    ['Nina Patel','VP, Partnerships','Beacon Intelligence','San Francisco, CA','Cobalt Systems','divya-menon'],
    ['Owen Mitchell','VP, Operations','Harbor Models','Redwood City, CA','Atlas Software','tom-fletcher'],
    ['Amara Davis','VP, Product','Juniper AI','San Jose, CA','Brightpath Data',null],
    ['Ethan Kim','VP, Engineering','Cobalt Reasoning','Sunnyvale, CA','Meridian Cloud',null],
    ['Zoe Nguyen','Chief Marketing Officer','Northstar AI','San Francisco, CA','Atlas Software',null],
    ['Leo Fernandez','VP, Finance','Cedar Intelligence','Palo Alto, CA','Brightpath Data',null],
    ['Grace Wilson','VP, Research','Cobalt Reasoning','Mountain View, CA','Cobalt Systems',null],
    ['Aisha Rahman','Chief Product Officer','Juniper AI','San Francisco, CA','Meridian Cloud',null],
    ['Julian Brooks','VP, Revenue','Beacon Intelligence','Oakland, CA','Atlas Software',null],
    ['Mina Sato','VP, Design','Latticeworks AI','San Mateo, CA','Brightpath Data',null],
    ['Caleb Martin','VP, Security','Vector Labs','San Jose, CA','Cobalt Systems',null],
    ['Anika Rao','Chief Financial Officer','Cobalt Reasoning','Berkeley, CA','Meridian Cloud',null]
  ];
  const records=seed.map(([name,title,company,location,previous,photo],index)=>({id:'sample-contact-'+String(index+1).padStart(2,'0'),name,title,company,location,previous,photo,index,frontier:index<8}));
  const defaults={
    initial:{query:'Global Search',filters:[]},
    'ai-bay-area':{query:'VP+ at AI companies in the Bay Area',filters:['Seniority · VP and above','Industry · Artificial intelligence','Location · Bay Area']},
    'frontier-llm':{query:'VP+ with frontier LLM experience',filters:['Seniority · VP and above','Industry · Artificial intelligence','Location · Bay Area','Previous company · Frontier LLM']}
  };
  let snapshot={key:'initial',...defaults.initial},selected=new Set(),search='',activeRecord=null,recordTrigger=null;
  const savedStates=new Map();
  const visibleRecords=()=>baseRecords().filter(record=>[record.name,record.title,record.company,record.location,record.previous].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const baseRecords=()=>snapshot.key==='initial'?[]:snapshot.key==='frontier-llm'?records.filter(record=>record.frontier):records;
  const announce=detail=>{if(parent!==window)parent.postMessage(detail,location.origin);};
  const initials=name=>name.split(' ').map(part=>part[0]).slice(0,2).join('');
  const avatar=record=>`<span class="studio-person-avatar" aria-hidden="true">${record.photo?`<img src="./assets/avatars/${record.photo}.png" alt="" loading="lazy">`:escape(initials(record.name))}</span>`;
  const checkbox=(label,id,checked=false)=>`<label class="studio-select"><input type="checkbox" aria-label="${escape(label)}" ${id?`data-select-id="${escape(id)}"`:'data-select-all'} ${checked?'checked':''}><span aria-hidden="true">${icon('check')}</span></label>`;
  function filterText(filter){
    if(typeof filter==='string')return filter;
    if(filter&&typeof filter==='object')return [filter.label||filter.field,Array.isArray(filter.value)?filter.value.join(', '):filter.value].filter(Boolean).join(' · ');
    return '';
  }
  function renderRows(){
    const rows=visibleRecords(),tbody=main.querySelector('tbody');
    if(!tbody)return;
    tbody.innerHTML=rows.length?rows.map(record=>`<tr data-contact-row="${record.id}" ${selected.has(record.id)?'class="is-selected"':''}>
      <td class="col-check">${checkbox('Select '+record.name,record.id,selected.has(record.id))}</td>
      <td class="col-company"><button class="studio-person" type="button" data-open-record="${record.id}" aria-haspopup="dialog">${avatar(record)}<span>${escape(record.name)}</span></button></td>
      <td>${escape(record.title)}</td><td><span class="studio-company-mark" aria-hidden="true">${escape(record.company[0])}</span>${escape(record.company)}</td>
      <td>${escape(record.location)}</td><td><span class="studio-previous ${record.frontier?'is-frontier':''}">${escape(record.previous)}</span></td>
    </tr>`).join(''):'<tr><td colspan="6" class="studio-no-matches">No contacts match this search. Try a name, company or role.</td></tr>';
    main.querySelector('#studio-visible-count').textContent=search?`${rows.length} of ${baseRecords().length} contacts`:`${baseRecords().length} contacts`;
    main.querySelector('#studio-results-status').textContent=search?`${rows.length} matching contacts`:'';
    syncSelection();
  }
  function syncSelection(){
    const rows=visibleRecords(),all=main.querySelector('[data-select-all]');
    if(!all)return;
    all.checked=rows.length>0&&rows.every(record=>selected.has(record.id));
    all.indeterminate=!all.checked&&rows.some(record=>selected.has(record.id));all.disabled=!rows.length;
    main.querySelector('#studio-selection-count').textContent=selected.size?`${selected.size} selected`:'';
    main.querySelector('#studio-clear-selection').hidden=!selected.size;
    main.querySelectorAll('[data-contact-row]').forEach(row=>{
      const checked=selected.has(row.dataset.contactRow);row.classList.toggle('is-selected',checked);row.querySelector('input').checked=checked;
    });
  }
  function closeRecord(restore=true){
    const trigger=recordTrigger;main.querySelector('.studio-record')?.remove();activeRecord=null;recordTrigger=null;
    if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  function openRecord(id,trigger){
    const record=records.find(item=>item.id===id);if(!record)return;
    const previousTrigger=recordTrigger;closeRecord(false);recordTrigger=trigger||previousTrigger;activeRecord=id;
    const rows=visibleRecords(),index=rows.findIndex(item=>item.id===id);
    const panel=document.createElement('section');panel.className='studio-record';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');panel.setAttribute('aria-labelledby','studio-record-name');
    panel.innerHTML=`<header class="studio-record-toolbar"><span>Contact details</span><button type="button" class="studio-icon-button" data-close-record aria-label="Close contact details">${icon('x')}</button></header>
      <div class="studio-record-content"><div class="studio-record-identity">${avatar(record)}<div><h2 id="studio-record-name">${escape(record.name)}</h2><p>${escape(record.title)}</p></div></div>
      <dl class="studio-record-fields"><div><dt>Company</dt><dd>${escape(record.company)}</dd></div><div><dt>Location</dt><dd>${escape(record.location)}</dd></div><div><dt>Previous company</dt><dd>${escape(record.previous)}</dd></div><div><dt>Seniority</dt><dd>${record.title.startsWith('Chief')?'C-suite':'Vice President'}</dd></div></dl>
      ${record.frontier?'<p class="studio-record-match">Matches the frontier LLM experience filter.</p>':''}
      <p class="studio-record-provenance">Sample profile. Names, roles and employment histories are illustrative.</p></div>
      <footer><span>${index+1} of ${rows.length}</span><div><button class="studio-icon-button" type="button" data-record-step="-1" aria-label="Previous contact" ${index<=0?'disabled':''}>${icon('chevron-left')}</button><button class="studio-icon-button" type="button" data-record-step="1" aria-label="Next contact" ${index>=rows.length-1?'disabled':''}>${icon('chevron-right')}</button></div></footer>`;
    main.append(panel);panel.querySelector('[data-close-record]').focus({preventScroll:true});
  }
  let working=false;
  function syncEmptyState(){
    const empty=main.querySelector('.studio-search-empty');if(!empty)return;
    empty.setAttribute('aria-busy',String(working));
    empty.querySelector('h1').textContent=working?'Preparing your results':'Find the right people';
    empty.querySelector('p').textContent=working?'Savant is finding matches for your search.':'Ask Savant to find contacts. Your results will appear here, ready to explore.';
  }
  function render(next){
    if(!next||!Object.hasOwn(defaults,next.key))return;
    const scroll=main.querySelector('.tscroll');savedStates.set(snapshot.key,{selected:[...selected],search,top:scroll?.scrollTop||0,left:scroll?.scrollLeft||0});
    closeRecord(false);snapshot={key:next.key,query:typeof next.query==='string'&&next.query.trim()?next.query:defaults[next.key].query,filters:Array.isArray(next.filters)?next.filters:defaults[next.key].filters};
    const saved=savedStates.get(snapshot.key);selected=new Set(saved?.selected||[]);search=saved?.search||'';
    const count=baseRecords().length;main.classList.add('studio-results');main.dataset.resultsKey=snapshot.key;main.dataset.resultsCount=String(count);main.dataset.resultsQuery=snapshot.query;
    main.innerHTML=`<div class="viewwrap"><div class="res-head"><div class="crumb"><span class="ent">${icon('search')}Global Search</span>${snapshot.key==='initial'?'':`<span class="studio-crumb-arrow" aria-hidden="true">${icon('chevron-right')}</span><span class="qchip" title="${escape(snapshot.query)}"><span class="qtxt">${escape(snapshot.query)}</span><span class="cnt num">${count}</span></span>`}</div></div>
    ${snapshot.key==='initial'?'<div class="studio-search-empty"><span class="studio-empty-icon" aria-hidden="true">'+icon('user-search')+'</span><h1>Find the right people</h1><p>Ask Savant to find contacts. Your results will appear here, ready to explore.</p></div>':`
      <div class="res-tools studio-result-tools"><span class="studio-entity-label">${icon('user-round')}Contacts</span><label class="studio-search">${icon('search')}<input id="studio-contact-search" type="search" placeholder="Search these contacts" aria-label="Search these contacts" value="${escape(search)}"></label></div>
      <div class="res-tools row3 studio-filter-row"><span class="r3-lbl">Filters</span><div class="studio-filter-chips">${snapshot.filters.map(filterText).filter(Boolean).map(filter=>`<span class="fchip">${escape(filter)}</span>`).join('')}</div></div>
      <div class="res-strip studio-result-summary"><span class="studio-result-count num" id="studio-visible-count">${count} contacts</span><span id="studio-selection-count" class="num"></span><button type="button" id="studio-clear-selection" hidden>Clear selection</button><span class="sp"></span><span class="strip-note">Sample contacts</span></div>
      <div class="res-body"><div class="tablecard"><div class="tscroll" tabindex="0" aria-label="Contact results, scroll to see more columns"><table class="grid studio-contact-grid" id="grid"><thead><tr><th class="col-check" scope="col">${checkbox('Select all visible contacts',null)}</th><th class="col-company" scope="col">CONTACT</th><th scope="col">JOB TITLE</th><th scope="col">COMPANY</th><th scope="col">LOCATION</th><th scope="col">PREVIOUS COMPANY</th></tr></thead><tbody></tbody></table></div><div class="studio-results-footer">${count} sample contacts<span>All results loaded</span></div></div></div><p class="studio-sr-only" id="studio-results-status" role="status" aria-live="polite"></p>`}</div>`;
    syncEmptyState();renderRows();const scroller=main.querySelector('.tscroll');if(scroller&&saved){scroller.scrollTop=saved.top;scroller.scrollLeft=saved.left;}
    announce({type:'savant-preview-results-rendered',key:snapshot.key,count,query:snapshot.query,ids:baseRecords().map(record=>record.id)});
  }
  main.addEventListener('input',event=>{if(event.target.id==='studio-contact-search'){search=event.target.value;closeRecord(false);renderRows();}});
  main.addEventListener('change',event=>{
    if(event.target.matches('[data-select-all]'))visibleRecords().forEach(record=>event.target.checked?selected.add(record.id):selected.delete(record.id));
    else if(event.target.matches('[data-select-id]'))event.target.checked?selected.add(event.target.dataset.selectId):selected.delete(event.target.dataset.selectId);
    else return;syncSelection();
  });
  main.addEventListener('click',event=>{
    if(event.target.closest('[data-close-record]')){closeRecord();return;}
    const step=event.target.closest('[data-record-step]');
    if(step){const rows=visibleRecords(),index=rows.findIndex(record=>record.id===activeRecord),next=rows[index+Number(step.dataset.recordStep)];if(next)openRecord(next.id);return;}
    if(event.target.closest('#studio-clear-selection')){selected.clear();syncSelection();return;}
    if(event.target.closest('.studio-select'))return;
    const button=event.target.closest('[data-open-record]'),row=event.target.closest('[data-contact-row]');
    if(button||row)openRecord(button?.dataset.openRecord||row.dataset.contactRow,button||row.querySelector('[data-open-record]'));
  });
  main.addEventListener('keydown',event=>{if(event.key==='Escape'&&activeRecord){event.preventDefault();closeRecord();}});
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==parent)return;
    if(event.data?.type==='savant-preview-layout'){
      const panelWidth=Number(event.data.width);
      if(Number.isFinite(panelWidth))app.style.setProperty('--studio-pane-width',Math.max(280,Math.min(640,panelWidth))+'px');
      app.dataset.previewCollapsed=String(!!event.data.collapsed);
      app.dataset.previewDock=['beside','left','right','bottom'].includes(event.data.dock)?event.data.dock:'beside';
    }else if(event.data?.type==='savant-preview-results')render(event.data.snapshot);
    else if(event.data?.type==='savant-preview-working'){working=!!event.data.active;syncEmptyState();}
  });
  // Read-only fixture access for the copied Prospects saved-list view.
  // Navigation never inserts contacts or mutates GS state.
  window.SavantSearchScene = {
    recordsFor: key => (key === 'frontier-llm' ? records.filter(record => record.frontier) : key === 'ai-bay-area' ? records : []).map(record => ({...record})),
    getSnapshot: () => ({...snapshot,filters:[...snapshot.filters]})
  };
  render({key:'initial'});announce({type:'savant-preview-results-ready'});
})();
