/* Shared Global Search and Prospects column editor. Local prototype data; no research requests or credit charges. */
(()=>{
  const types=['Text','Long text','Number','Amount','Date','Yes/No','Select','Link','Phone'];
  const storageKey='sprouts:global-search:column-studio:v1';
  let columns=[];
  try {const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(saved))columns=saved.filter(c=>/^custom\d+$/.test(c.key)&&typeof c.name==='string'&&types.includes(c.type)&&c.values&&typeof c.values==='object');}catch{}
  let draft,anchor,modeDrafts,settingsSession,drawerMode=false,taskMenu=false,seq=columns.reduce((n,c)=>Math.max(n,Number(c.key.slice(6))),0);
  function persist(){try{localStorage.setItem(storageKey,JSON.stringify(columns));return true}catch{return false}}
  // Remove the old display prefix from generated signal values only.
  // Preserve the remainder, user-entered values, and every column setting.
  let cleanedSignalLabels=false;
  for(const c of columns.filter(c=>c.mode==='ai'&&c.sampleData&&(c.studio==='CC-01'||c.signalCheckpoint))){
    for(const [id,value] of Object.entries(c.values)){
      if(typeof value!=='string')continue;
      const clean=value.replace(/^Example:\s*/,'').replace(/^Example finding(?=\n|$)/,'Finding').replace(/^Example structure:/,'Structure:');
      if(clean!==value){c.values[id]=clean;cleanedSignalLabels=true;}
    }
  }
  if(cleanedSignalLabels)persist();
  const E=value=>esc(String(value??''));
  const opts=(values,current)=>values.map(v=>`<option${v===current?' selected':''}>${E(v)}</option>`).join('');
  const typeIcons={Text:'edit',Number:'hash',Date:'cal','Yes/No':'check',Select:'list'};
  const settingIcons={'Account ICP':'target',Source:'sources',Region:'globe','Time window':'clock','Refresh schedule':'refresh','Fill scope':'users','Data type':'columns'};
  const icpIcons={'':'search','Sprouts Recommended ICP':'sparkle','North America enterprise':'globe','Payments expansion':'dollar'};
  const optionIcon=(text,value)=>text==='Account ICP'?(icpIcons[value]||'target'):(typeIcons[value]||settingIcons[text]||'list');
  let streamFrame=0;
  function stopStream(){if(streamFrame&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(streamFrame);streamFrame=0;const input=document.getElementById('cs-prompt');input?.classList.remove?.('cs-streaming');if(input)input.removeAttribute?.('aria-busy');}
  let selectMenu,selectTrigger;
  function closeSelect(restore=false){if(window.SproutsMotion)window.SproutsMotion.leave(selectMenu);else selectMenu?.remove();selectMenu=null;selectTrigger?.setAttribute('aria-expanded','false');if(restore)selectTrigger?.focus();selectTrigger=null;}
  function enhanceSelects(root){
    root.querySelectorAll('select').forEach(select=>{
      if(select.hidden)return;
      const label=select.closest('label'),text=label?.querySelector('span')?.textContent||'Choose value';
      const button=document.createElement('button');button.type='button';button.className='selectbox cs-select';
      button.setAttribute('aria-label',text);button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');
      const draw=()=>{button.innerHTML=`${ic(optionIcon(text,select.value),'ic sm')}<span>${E(select.selectedOptions[0]?.textContent||'Choose…')}</span>${ic('chevD','ic xs')}`;};
      select.hidden=true;select.tabIndex=-1;select.after(button);draw();
      if(label){const group=document.createElement('div');group.className=label.className;label.replaceWith(group);group.append(...label.childNodes);}
      button.addEventListener('click',()=>{
        if(selectTrigger===button){closeSelect(true);return;}closeSelect();selectTrigger=button;button.setAttribute('aria-expanded','true');
        const menu=document.createElement('div');selectMenu=menu;menu.className='pop cs-select-menu';menu.setAttribute('role','listbox');menu.setAttribute('aria-label',text);
        [...select.options].forEach(option=>{
          const item=document.createElement('button');item.type='button';item.className='pop-item'+(option.selected?' on':'');item.setAttribute('role','option');item.setAttribute('aria-selected',String(option.selected));
          item.innerHTML=`${ic(optionIcon(text,option.value),'ic sm')}<span>${E(option.textContent)}</span>${option.selected?ic('check','ic xs cs-option-check'):''}`;
          item.addEventListener('click',()=>{select.value=option.value;closeSelect();draw();select.dispatchEvent(new Event('change',{bubbles:true}));if(button.isConnected)button.focus();});menu.append(item);
        });
        document.body.append(menu);const rect=button.getBoundingClientRect();menu.style.width=Math.min(Math.max(rect.width,200),innerWidth-24)+'px';menu.style.left=Math.max(12,Math.min(rect.left,innerWidth-menu.offsetWidth-12))+'px';menu.style.top=Math.max(12,Math.min(rect.bottom+4,innerHeight-menu.offsetHeight-12))+'px';
        menu.querySelector('.on')?.focus();
        menu.addEventListener('keydown',e=>{const items=[...menu.querySelectorAll('button')],i=items.indexOf(document.activeElement);if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();e.stopPropagation();closeSelect(true);return;}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:items.length-1))%items.length].focus();}});
      });
    });
  }
  const contextAdapters=new Map();
  function registerContext(module,adapter){contextAdapters.set(module,adapter);}
  function context(){const adapter=contextAdapters.get(S.module);return adapter?{module:S.module,entity:adapter.entity()}:{module:S.module==='prospects'?'prospects':'discover',entity:(S.module==='prospects'?S.pView:S.entity)==='contacts'?'contacts':'accounts'};}
  function sameContext(a,b=context()){return (a.module||'discover')===b.module&&(a.entity||'accounts')===b.entity;}
  let signalPreview=null;
  function list(){return [...columns,...(signalPreview?[signalPreview]:[])].filter(c=>sameContext(c));}
  function visible(){return list().filter(c=>!contextAdapters.get(c.module)?.hidden(c.entity)?.has(c.key));}
  function previewSignal(input){
    signalPreview=null;
    if(input){const rows=scopeRows(input).filter(row=>input.rowIds.includes(row.id)).slice(0,3);signalPreview={...input,key:'savantDraft',mode:'ai',isDraft:true,values:Object.fromEntries(rows.map((row,index)=>[row.id,signalExample(input,index)]))};}
    redraw();if(signalPreview)requestAnimationFrame(()=>requestAnimationFrame(()=>revealColumn('savantDraft')));
  }
  function scopeRows(ctx){const rows=ctx.module==='discover'&&ctx.entity==='accounts'&&typeof sortedResults==='function'?sortedResults():rowsFor(ctx);return rows.map(row=>({id:row.id,name:row.name,selected:!!selectionFor(ctx)?.has(row.id)}));}
  function rowsFor(ctx=context()){
    const adapter=contextAdapters.get(ctx.module);if(adapter)return adapter.rows(ctx.entity);
    if(ctx.module==='prospects'){
      if(ctx.entity==='contacts')return pContactList();
      return prospectFiltered().map(x=>x.a).filter(a=>typeof pSearch==='undefined'||!pSearch||a.name.toLowerCase().includes(pSearch.toLowerCase()));
    }
    return ctx.entity==='contacts'?contactOverviewList():scopedResults();
  }
  function selectionFor(ctx){const adapter=contextAdapters.get(ctx.module);return adapter?adapter.selection(ctx.entity):ctx.module==='prospects'?(ctx.entity==='contacts'?S.pContactSel:S.pSel):(ctx.entity==='contacts'?S.contactSelection:S.selection);}
  function redraw(){const adapter=contextAdapters.get(S.module);if(adapter)adapter.render();else if(S.module==='prospects')renderPTable();else{renderTable();renderToolbar();}}
  function tableId(ctx=context()){return contextAdapters.get(ctx.module)?.tableId|| (ctx.module==='prospects'?'pgrid':'grid');}
  function avatar(row){const adapter=contextAdapters.get(context().module);return adapter?.avatar?adapter.avatar(row):row.acct!==undefined?contactAva(row):acctAva(row);}
  function noun(){return draft.entity==='contacts'?'contacts':'accounts';}
  function fresh(){return {...context(),mode:'manual',route:'catalog',recipe:'',choices:[],periods:['6'],category:'All',limit:10,calculation:'Department',match:'',dataSource:'Sprouts database',description:'',name:'',type:'Text',options:'',prompt:'',icp:'',scope:'Current results',region:'Global',window:'Past 6 months',source:'Sprouts Research',refresh:'Off',future:false,preview:false,values:{}}}
  function open(trigger,column){
    settingsSession=null;
    taskMenu=!column&&context().module==='prospects'&&context().entity==='accounts'&&!!trigger?.matches?.('.add-column-trigger');
    drawerMode=!column&&context().module==='discover';
    anchor=trigger;draft=column?{...fresh(),...column,route:'form',values:{...column.values}}:fresh();
    modeDrafts={manual:draft.mode==='manual'?draft:fresh(),ai:draft.mode==='ai'?draft:{...fresh(),mode:'ai'}};
    show();
  }
  function openSettings(trigger,session){
    drawerMode=false;taskMenu=false;
    settingsSession=session;anchor=trigger;
    draft={...fresh(),...(session.column||{}),module:session.column?.module||'discover',entity:session.entity,mode:session.column?.mode||'manual',route:'form',values:{...(session.column?.values||{})}};
    modeDrafts={manual:draft};show();
  }
  function revealSection(section){
    if(!section.isConnected||!section.open)return;
    const body=section.closest('.cs-body');if(!body)return;
    const viewport=body.getBoundingClientRect(),box=section.getBoundingClientRect(),padding=8;
    let delta=0;
    if(box.height>body.clientHeight-padding*2||box.top<viewport.top+padding)delta=box.top-viewport.top-padding;
    else if(box.bottom>viewport.bottom-padding)delta=box.bottom-viewport.bottom+padding;
    if(Math.abs(delta)<1)return;
    const top=Math.max(0,Math.min(body.scrollHeight-body.clientHeight,body.scrollTop+delta));
    if(Math.abs(top-body.scrollTop)<1)return;
    body.scrollTo({top,behavior:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function fitPanel(pop,previousHeight,initial=false){
    if(pop.getAttribute?.('data-presentation')==='drawer')return;
    const body=pop.querySelector('.cs-body');if(!body)return;
    const oldHeight=previousHeight||pop.getBoundingClientRect().height;
    const transition=pop.style.transition;
    pop.style.transition='none';pop.style.height='auto';pop.style.maxHeight='none';body.style.flex='0 0 auto';
    const naturalHeight=pop.offsetHeight;
    body.style.flex='';pop.style.maxHeight='';
    const rect=anchor.getBoundingClientRect();
    const top=initial?Math.max(16,Math.min(rect.bottom+6,innerHeight-Math.min(naturalHeight,innerHeight-32)-16)):parseFloat(pop.style.top)||16;
    pop.style.top=top+'px';
    const height=Math.min(naturalHeight,innerHeight-top-16);
    pop.style.height=(initial?height:oldHeight)+'px';
    void pop.offsetHeight;
    pop.style.transition=transition;pop.style.height=height+'px';
  }
  function show(focus){
    stopStream();
    const existing=document.querySelector('#popRoot .pop');
    const reuse=existing?.classList.contains?.('column-studio')&&!(taskMenu&&existing.classList.contains('sm-exiting'));
    const scopeExpanded=reuse&&existing.querySelector('.cs-scope')?.open;
    const previousHeight=reuse?existing.getBoundingClientRect().height:0;
    if(reuse){closeSelect();existing.innerHTML=markup();}else{closePop();popover(anchor,markup(),440);}
    const pop=document.querySelector('#popRoot .pop');
    pop.classList.add('column-studio');pop.setAttribute('role','dialog');pop.setAttribute('aria-label',draft.key?'Edit column':'Add column');
    pop.setAttribute('data-presentation',drawerMode?'drawer':'popover');
    pop.setAttribute('data-mode',draft.mode);pop.setAttribute('data-type',draft.type);
    pop.toggleAttribute('data-task-menu',taskMenu);
    enhanceSelects(pop);
    if(scopeExpanded)pop.querySelector('.cs-scope')?.setAttribute('open','');
    if(draft.search)search(draft.search);
    pop.querySelectorAll('.cs-body details').forEach(section=>section.addEventListener('toggle',()=>{
      fitPanel(pop);
      clearTimeout(pop._revealTimer);
      if(section.open)pop._revealTimer=setTimeout(()=>revealSection(section),typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?0:260);
    }));
    const rect=anchor.getBoundingClientRect();
    pop.style.left=Math.max(12,Math.min(rect.left,innerWidth-pop.offsetWidth-12))+'px';
    fitPanel(pop,previousHeight,!reuse);
    if(!reuse)pop.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
      if(event.key==='Tab'){
        const items=[...pop.querySelectorAll('button:not(:disabled),input,select,textarea,summary')].filter(x=>x.getClientRects().length);
        const first=items[0],last=items.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
      }
    });
    const defaultFocus=taskMenu?(draft.route==='catalog'?'.cs-add-options button':['recipe','review'].includes(draft.route)?'#cs-step-title':'#cs-name'):(draft.route==='catalog'?'#cs-search':draft.mode==='manual'?'#cs-name':'#cs-prompt');
    requestAnimationFrame(()=>pop.querySelector(focus||defaultFocus)?.focus());
  }
  function close(){stopStream();closeSelect();closePop();settingsSession=null;if(anchor?.isConnected)anchor.focus();else document.querySelector('.add-column-trigger')?.focus();}
  window.addEventListener?.('resize',()=>{
    const pop=document.querySelector('#popRoot .column-studio');if(!pop||!anchor)return;
    closeSelect();fitPanel(pop,0,true);pop.style.left=Math.max(12,Math.min(anchor.getBoundingClientRect().left,innerWidth-pop.offsetWidth-12))+'px';
  });
  function field(label,key,control){return `<label class="cs-field"><span>${label}</span>${control||`<input id="cs-${key}" maxlength="80" value="${E(draft[key])}" oninput="ColumnStudio.set('${key}',this.value)">`}</label>`}
  function typeFields(){return `<div class="cs-two">${field('Column name','name')}${field('Data type','type',`<select onchange="ColumnStudio.set('type',this.value,true)">${opts(types,draft.type)}</select>`)}</div>${draft.type==='Select'?field('Choices · one per line','options',`<textarea rows="3" oninput="ColumnStudio.set('options',this.value)">${E(draft.options)}</textarea>`):''}`}
  function markup(){
    if(draft.route==='catalog'||draft.route==='recipe'||draft.route==='review')return studioMarkup();
    const ai=draft.mode==='ai'&&!draft.output;
    return `<header><h3>${draft.key?'Edit column':'Add column'}</h3><button class="btn ghost icon sm" aria-label="Close add column" onclick="ColumnStudio.close()">${ic('x','ic sm')}</button></header>
      ${settingsSession||taskMenu?'':`<div class="seg cs-tabs" aria-label="Column creation method"><button ${draft.key||settingsSession?'disabled':''} aria-pressed="${draft.mode==='manual'}" class="${draft.mode==='manual'?'on':''}" onclick="ColumnStudio.mode('manual')">${ic('columns','ic sm')} Manual</button><button ${draft.key?'disabled':''} aria-pressed="${draft.mode==='ai'}" class="${draft.mode==='ai'?'on':''}" onclick="ColumnStudio.mode('ai')">${savantOrbMarkup('orb sm','idle')} With Savant</button></div>`}
      <div class="cs-body">${!draft.key&&!settingsSession?`<button class="cs-back" onclick="ColumnStudio.home()">${ic('chevL','ic xs')} All ${ai?'enrichments':'columns'}</button>`:''}${!ai?`${typeFields()}${field('Description (optional)','description',`<textarea rows="2" maxlength="240" oninput="ColumnStudio.set('description',this.value)">${E(draft.description)}</textarea>`)}`:`
        ${!draft.preview?field('What should this column tell you?','prompt',`<textarea id="cs-prompt" rows="3" placeholder="e.g. How well does each account fit our ICP?" oninput="ColumnStudio.set('prompt',this.value)">${E(draft.prompt)}</textarea>`):''}
        ${!draft.preview?`<div class="cs-presets">${['ICP fit','Tech stack','Recent signals'].map(s=>`<button class="btn ghost sm" onclick="ColumnStudio.preset('${s}')">${ic(({'ICP fit':'target','Tech stack':'code','Recent signals':'pulse'})[s],'ic sm')} ${s}</button>`).join('')}</div><div class="cs-library"><span>Signal library</span>${signalLibrary.map((s,i)=>`<button onclick="ColumnStudio.library(${i})">${E(s[0])}${ic('plus','ic xs')}</button>`).join('')}</div><button class="cs-back" onclick="ColumnStudio.refinePrompt()">${ic('sparkle','ic xs')} Refine my question</button>`:''}
        ${!draft.preview&&/icp|ideal customer/i.test(draft.prompt)?field('Account ICP','icp',`<select id="cs-icp" onchange="ColumnStudio.set('icp',this.value)"><option value="">Choose a saved ICP</option>${opts([PZ_ICP_DATA.account.name,...PZ_ICP_DATA.account.custom.map(x=>x[0])],draft.icp)}</select>`):''}
        ${draft.preview?`${field('Column name','name')}<section class="cs-preview"><div class="cs-section-title">Sample results <span>Prototype data</span></div><div class="cs-sample-grid" role="table" aria-label="Sample results"><div role="row" class="cs-sample-head"><span role="columnheader">${draft.entity==='contacts'?'Contact':'Account'}</span><span role="columnheader">${E(draft.name)}</span></div>${sampleRows().map(a=>`<div role="row" class="cs-sample-row"><span role="cell" class="cs-company">${avatar(a)}<span>${E(a.name)}</span></span><span role="cell">${sampleResult(a)}</span></div>`).join('')}</div></section>`:''}
        <details data-cs-settings><summary>${ic('settings','ic sm')} ${draft.preview?'Column settings':'Options'} <span>Optional</span></summary>
        ${draft.preview?`${field('Data type','type',`<select onchange="ColumnStudio.set('type',this.value,true)">${opts(types,draft.type)}</select>`)}${draft.type==='Select'?field('Choices · one per line','options',`<textarea rows="3" onchange="ColumnStudio.set('options',this.value,true)">${E(draft.options)}</textarea>`):''}`:''}
        <div class="cs-settings-group" data-cs-research><h4 class="cs-settings-title">Research settings</h4><div class="cs-two">${field('Source','source',`<select onchange="ColumnStudio.set('source',this.value)">${opts(['Sprouts Research','Sprouts DB'],draft.source)}</select>`)}${field('Region','region',`<select onchange="ColumnStudio.set('region',this.value)">${opts(['Global','North America','Europe','APAC'],draft.region)}</select>`)}</div><div class="cs-field"><span>Time window</span><div class="cs-schedule" role="group" aria-label="Time window">${['Past 3 months','Past 6 months','Past 12 months'].map(value=>`<button class="btn ghost sm ${draft.window===value?'on':''}" data-window="${value}" aria-pressed="${draft.window===value}" onclick="ColumnStudio.timeWindow('${value}')">${value.replace('Past ','')}</button>`).join('')}</div></div></div>
        <div class="cs-settings-group"><h4 class="cs-settings-title">Keep updated</h4><div class="cs-field"><span>Refresh schedule</span><div class="cs-schedule" role="group" aria-label="Refresh schedule">${['Off','Every 7 days','Every 15 days','Every 30 days','Every 90 days'].map(value=>`<button class="btn ghost sm ${draft.refresh===value?'on':''}" aria-pressed="${draft.refresh===value}" onclick="ColumnStudio.schedule('${value}',this)">${value.replace('Every ','')}</button>`).join('')}</div></div><label class="cs-check source-enrichment"><input type="checkbox" ${draft.future?'checked':''} onchange="ColumnStudio.set('future',this.checked);this.nextElementSibling.toggleAttribute('data-checked',this.checked)"><span class="us-checkbox" aria-hidden="true" ${draft.future?'data-checked':''}>${ic('check','ic')}</span><span>Include future ${noun()}</span></label></div>
        ${field('Fill scope','scope',`<select onchange="ColumnStudio.set('scope',this.value)">${opts(['Current results',`Selected ${noun()}`],draft.scope)}</select>`)}</details>
        <p class="cs-note cs-defaults" id="cs-cost">${targetRows().length} ${draft.scope===`Selected ${noun()}`?`selected ${noun()}`:`${noun()} in current results`} · ${draft.refresh==='Off'?'Auto-refresh off':draft.refresh}</p>
      `}<p class="cs-error" id="cs-error" role="alert"></p></div>
      <footer><div class="cs-actions">${!draft.key&&!settingsSession?`<button class="cs-start-over" onclick="ColumnStudio.startOver()">${ic('refresh','ic xs')} Start over</button>`:''}<button class="btn ghost sm" onclick="ColumnStudio.${ai&&draft.preview?'backToEdit()':'close()'}">${ai&&draft.preview?'Back to edit':'Cancel'}</button><button id="cs-submit" class="btn primary sm" onclick="ColumnStudio.${ai&&!draft.preview?'preview()':`save(${ai})`}">${ai&&!draft.preview?'Preview results':draft.key?'Save changes':ai?'Add column':'Create column'}</button></div></footer>`;
  }
  function startOver(){if(draft.key)return;const {mode,route,recipe}=draft;stopStream();draft={...fresh(),mode,route,recipe};modeDrafts[mode]=draft;show();}
  function backToEdit(){draft.preview=false;show('#cs-prompt');}
  function mode(value){
    if(draft.key||draft.mode===value)return;modeDrafts[draft.mode]=draft;draft=modeDrafts[value];show();
  }
  function set(key,value,rerender=false){
    if(key==='prompt')stopStream();
    const wasIcp=/icp|ideal customer/i.test(draft.prompt),wasPreview=draft.preview,settingsOpen=document.querySelector('[data-cs-settings]')?.open;
    const input=document.getElementById('cs-prompt'),caret=input?.selectionStart;
    draft[key]=value;
    if(['prompt','icp','source','region','window'].includes(key))draft.preview=false;
    if(rerender||(wasPreview&&!draft.preview)||(key==='prompt'&&wasIcp!==/icp|ideal customer/i.test(value))){
      show(key==='prompt'?'#cs-prompt':'#cs-name');
      if(settingsOpen){const settings=document.querySelector('[data-cs-settings]');if(settings)settings.open=true;}
      if(key==='prompt'&&typeof caret==='number')requestAnimationFrame(()=>document.getElementById('cs-prompt')?.setSelectionRange(caret,caret));
      return;
    }
    const cost=document.getElementById('cs-cost');if(cost)cost.textContent=costCopy();
    const name=document.querySelector('.cs-preview [role="columnheader"]:last-child');if(name)name.textContent=draft.name;
  }
  function preset(value){
    draft.prompt=value==='ICP fit'?'Classify each account against our saved ICP':value==='Tech stack'?'Which technologies does each account use?':'What recent buying signals does each account show?';if(draft.entity==='contacts')draft.prompt=draft.prompt.replaceAll('each account',"each contact's company");draft.preview=false;show();
    if(!draft.icp)traceAttention(document.getElementById('cs-icp')?.nextElementSibling);
    const input=document.getElementById('cs-prompt'),text=draft.prompt;
    if(!input||typeof matchMedia!=='function'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    input.value='';input.classList.add('cs-streaming');input.setAttribute('aria-busy','true');let started;
    const frame=time=>{if(!input.isConnected){stopStream();return;}started??=time;const progress=Math.min(1,(time-started)/720),eased=1-Math.pow(1-progress,2);input.value=text.slice(0,Math.ceil(text.length*eased));if(progress<1)streamFrame=requestAnimationFrame(frame);else stopStream();};
    streamFrame=requestAnimationFrame(frame);
  }
  function schedule(value,button){draft.refresh=value;const group=button.closest('.cs-schedule');group.querySelectorAll('button').forEach(item=>{const selected=item===button;item.classList.toggle('on',selected);item.setAttribute('aria-pressed',String(selected));});const cost=document.getElementById('cs-cost');if(cost)cost.textContent=costCopy();}
  function timeWindow(value){
    if(!['Past 3 months','Past 6 months','Past 12 months'].includes(value))return;
    set('window',value);
    const section=document.querySelector('[data-cs-research]');if(!section)return;
    const settings=document.querySelector('[data-cs-settings]');if(settings)settings.open=true;
    section.querySelectorAll('[data-window]').forEach(button=>{const selected=button.dataset.window===value;button.classList.toggle('on',selected);button.setAttribute('aria-pressed',String(selected));});
    requestAnimationFrame(()=>section.querySelector(`[data-window="${value}"]`)?.focus());
  }
  function targetRows(){const rows=rowsFor(draft).filter(a=>!draft.scope.startsWith('Selected')||selectionFor(draft)?.has(a.id));return draft.scope==='First rows'?rows.slice(0,Math.max(0,Number(draft.limit)||0)):rows;}
  function sampleRows(){return targetRows().slice(0,3);}
  function sampleResult(a){const value=sample(a);return draft.type==='Select'&&/icp/i.test(draft.prompt)?`<span class="pill ${value==='Strong fit'?'hi':value==='Medium fit'?'md':'lo'}">${E(value)}</span>`:E(value);}
  function sample(a){
    const index=Math.max(0,targetRows().findIndex(row=>row.id===a.id));
    return sampleFor(draft,a,index);
  }
  const SALES_TEAM_GROWTH_SAMPLES=['Opened enterprise AE roles','Building an outbound SDR team','Added sales leadership','Expanding sales hiring in EMEA','Growing account executive headcount','Launching a regional sales team','Scaling sales development hiring','Posted mid-market AE roles'];
  function signalExample(config,index){
    if(index%3===2)return 'No sample evidence';
    const prompt=config.prompt||'',examples=/sales/i.test(prompt)?['expanding the sales team','hiring a regional sales leader']:/leadership|executive/i.test(prompt)?['appointed a new chief executive','added a finance leader']:/competitive|market share/i.test(prompt)?['new competitor entered the market','pricing pressure in a core market']:/expansion|regions/i.test(prompt)?['announced a new regional office','entered a new customer segment']:/product|launch/i.test(prompt)?['announced a new product','released a significant update']:/hiring/i.test(prompt)?['opened new engineering roles','expanded the operations team']:['matching evidence would appear here','a supporting finding would appear here'];
    return examples[index%2];
  }
  function sampleFor(config,a,index){
    if(config.studio==='CC-01'&&window.EnrichmentStudio)return EnrichmentStudio.demoValue(config,index,a);
    if(config.signalCheckpoint)return signalExample(config,index);
    if(config.output)return recipeValue(config,a,index);
    if(config.entity==='contacts'&&a.acct!==undefined)a=acctById(a.acct)||a;
    if(config.type==='Number')return a.fit??'';
    if(config.type==='Date')return '';
    if(config.type==='Yes/No')return a.fit>=85?'Yes':'No';
    if(config.type==='Select'){const choices=config.options.split('\n').map(x=>x.trim()).filter(Boolean);return choices[index%choices.length]||'';}
    if(config.kind==='salesGrowth'||/sales.*(?:expand|grow|hiring)|(?:expand|grow|hiring).*sales/i.test(config.prompt||''))return SALES_TEAM_GROWTH_SAMPLES[index%SALES_TEAM_GROWTH_SAMPLES.length];
    return /technolog|tech stack/i.test(config.prompt)?(Array.isArray(a.techs||a.tech)?(a.techs||a.tech).join(', '):a.tech||'Not available'):['Hiring a RevOps leader','Expanding the sales team','Evaluating CRM integrations'][index%3];
  }
  function costCopy(){return `${targetRows().length} ${draft.scope===`Selected ${noun()}`?`selected ${noun()}`:`${noun()} in current results`} · ${draft.refresh==='Off'?'Auto-refresh off':draft.refresh}`;}
  function error(message){const target=document.getElementById('cs-error');target.textContent=message;target.scrollIntoView?.({block:'nearest'});return false;}
  function preview(){
    if(!draft.prompt.trim())return error('Describe the column first.');
    if(/icp|ideal customer/i.test(draft.prompt)&&!draft.icp)return error('Choose the ICP to use.');
    if(!targetRows().length)return error(`No ${noun()} in this scope. Change the scope or your filters.`);
    if(!draft.name){draft.name=/icp/i.test(draft.prompt)?'ICP classification':/technolog|tech stack/i.test(draft.prompt)?'Technology stack':'Buying signals';}
    if(/icp/i.test(draft.prompt)&&!draft.options){draft.type='Select';draft.options='Strong fit\nMedium fit\nLow fit';}
    draft.preview=true;show('#cs-name');traceAttention(document.querySelector('.cs-preview'));
  }
  function traceAttention(target){
    if(!target?.getBoundingClientRect)return;
    target.querySelector('.cs-attention-stroke')?.remove();
    const {width,height}=target.getBoundingClientRect();if(!width||!height)return;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.classList.add('cs-attention-stroke');svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('focusable','false');svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:2';
    const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('fill','none');rect.setAttribute('stroke','var(--accent, #335cff)');rect.setAttribute('stroke-width','1.5');
    for(const [name,value] of Object.entries({x:1,y:1,width:width-2,height:height-2,rx:7,pathLength:1}))rect.setAttribute(name,String(value));
    svg.append(rect);target.classList.add('cs-attention');target.style.position='relative';target.append(svg);
    const clear=()=>{svg.remove();if(!target.querySelector('.cs-attention-stroke'))target.classList.remove('cs-attention');};
    svg.addEventListener('animationend',event=>{if(event.target===svg)clear();});setTimeout(clear,1100);
  }
  function refine(){const value=document.getElementById('cs-refine').value.trim();if(!value)return;draft.prompt+='\n'+value;draft.preview=false;preview();}
  function save(fill){
    draft.name=draft.name.trim();
    if(!draft.name)return error('Give this column a name.');
    const session=settingsSession,issue=session?.validate?.(draft);
    if(issue)return error(issue);
    if(columns.some(c=>sameContext(c,draft)&&c.key!==draft.key&&c.name.toLowerCase()===draft.name.toLowerCase()))return error('A column with this name already exists.');
    if(draft.type==='Select'&&!draft.options.trim())return error('Add at least one choice.');
    if(draft.type==='Select')draft.options=[...new Set(draft.options.split('\n').map(x=>x.trim()).filter(Boolean))].join('\n');
    if(session?.commit){const issue=session.commit({...draft,values:{...draft.values}});if(issue)return error(issue);close();session.onSaved?.();return;}
    const previous=columns.find(c=>c.key===draft.key);
    if(previous?.output&&previous.type!==draft.type)return error('Calculated and enrichment columns keep their original data type. Create a new column to use another type.');
    if(previous&&previous.type!==draft.type&&Object.values(previous.values).some(v=>v!==''))return error('This column contains data. Create a new column to use a different data type.');
    if(previous&&draft.type==='Select'&&Object.values(previous.values).some(v=>v!==''&&!draft.options.split('\n').includes(v)))return error('Some rows use a choice you removed. Update those cells before removing the choice.');
    if(fill&&!draft.preview)return error('Preview your updated request first.');
    if(fill&&!targetRows().length)return error(`Select ${noun()} or use current results.`);
    if(fill&&!draft.key)for(const a of targetRows())draft.values[a.id]=sample(a);
    const column={...draft,key:draft.key||`custom${++seq}`,values:{...draft.values},sampleData:draft.key?previous.sampleData:fill};
    const i=columns.findIndex(c=>c.key===column.key);if(i<0)columns.push(column);else columns[i]=column;
    const stored=persist();
    close();if(session)session.onSaved?.();else redraw();toast(!stored?'Column saved for this session. Browser storage is unavailable.':draft.key?'Column settings saved. Existing values kept.':fill?'Sample column added. No live research was run.':'Column saved.');
    if(!session)requestAnimationFrame(()=>requestAnimationFrame(()=>revealColumn(column.key)));
  }
  function revealColumn(key,onRevealed,targetHead){
    const head=targetHead||document.querySelector(`#${tableId()} th[data-column-key="${key}"]`),scroller=head?.closest('.tscroll');
    if(!head||!scroller){onRevealed?.();return;}
    const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rect=head.getBoundingClientRect(),viewport=scroller.getBoundingClientRect();
    const left=Math.max(0,Math.min(scroller.scrollWidth-scroller.clientWidth,scroller.scrollLeft+rect.right-viewport.right+40));
    let finished=false,timer;
    const highlight=()=>{
      if(finished)return;finished=true;clearTimeout(timer);scroller.removeEventListener('scrollend',highlight);
      if(!head.isConnected)return;
      const table=head.closest('table'),index=head.cellIndex;
      const cells=[head,...Array.from(table.tBodies).flatMap(body=>Array.from(body.rows).map(row=>row.cells[index]).filter(Boolean))];
      cells.forEach(cell=>cell.classList.add('cs-column-reveal'));
      head.querySelector('button.hwrap')?.focus({preventScroll:true});
      setTimeout(()=>cells.forEach(cell=>cell.classList.remove('cs-column-reveal')),reduced?800:1200);
      onRevealed?.();
    };
    if(reduced||Math.abs(left-scroller.scrollLeft)<1){scroller.scrollTo({left,behavior:'instant'});highlight();}
    else{scroller.addEventListener('scrollend',highlight,{once:true});timer=setTimeout(highlight,900);scroller.scrollTo({left,behavior:'smooth'});}
  }
  function header(c){if(c.isDraft)return `<th data-column-key="savantDraft" class="cs-draft-column"><span class="hwrap">${ic('pulse','ic xs')} ${E(c.name)} <span class="cs-draft-label">Draft · demo</span></span></th>`;return `<th data-column-key="${c.key}" class="cs-value-column"><button class="hwrap" onclick="event.stopPropagation();ColumnStudio.manage('${c.key}',this)" title="${c.sampleData?'Prototype sample · ':''}Column settings">${ic(c.mode==='ai'?'zap':'columns','ic xs')} <span class="cs-column-name">${E(c.name)}</span> ${ic('chevD','ic xs')}</button></th>`}
  const pendingEnrichments=new Set();
  function cell(c,a){return cellMarkup(c,a).replace('<td ',`<td data-cs-cell="${c.key}:${a.id}" `);}
  function updateEnrichmentCell(c,a){
    const target=document.querySelector(`#${tableId(c)} td[data-cs-cell="${c.key}:${a.id}"]`);
    if(!target?.getBoundingClientRect)return;
    const scroller=target.closest('.tscroll'),left=scroller?.scrollLeft,top=scroller?.scrollTop;
    // Keep the existing td (and its reorder metadata) and reserve its width.
    target.style.minWidth=`${target.getBoundingClientRect().width}px`;
    const markup=cellMarkup(c,a);
    target.innerHTML=markup.slice(markup.indexOf('>')+1,markup.lastIndexOf('</td>'));
    target.setAttribute('aria-busy',String(pendingEnrichments.has(`${c.key}:${a.id}`)));
    if(scroller){scroller.scrollLeft=left;scroller.scrollTop=top;}
  }

  function shortValue(value){const words=String(value).trim().split(/\s+/);return words.length>8?words.slice(0,8).join(' ')+'…':String(value);}
  let valueTip=null,valueTrigger=null,valueHideTimer;
  function hideValue(immediate=false){clearTimeout(valueHideTimer);const remove=()=>{valueTip?.remove();valueTrigger?.removeAttribute('aria-describedby');valueTip=null;valueTrigger=null;};if(immediate)remove();else valueHideTimer=setTimeout(()=>{if(document.activeElement!==valueTrigger)remove();},180);}
  function showValue(key,id,trigger){
    const c=columns.find(c=>c.key===key),value=c?.values[id];if(value===undefined||value==='')return;
    if(valueTrigger===trigger){clearTimeout(valueHideTimer);return;}
    hideValue(true);valueTrigger=trigger;
    const tip=document.createElement('div');tip.className='pop cs-value-popover';tip.id='cs-full-value';tip.setAttribute('role','tooltip');
    tip.innerHTML=`<div class="peek score-peek"><div class="score-title">${c.mode==='ai'?(window.EnrichmentIcons?.render('signals')||ic('activity','ic sm')):''}<span>${E(c.name)}</span></div><div class="cs-full-value">${E(value)}</div></div>`;
    document.body.append(tip);valueTip=tip;trigger.setAttribute('aria-describedby',tip.id);
    const r=trigger.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
    tip.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
    tip.style.top=Math.max(8,r.bottom+h+8>innerHeight?r.top-h-6:r.bottom+6)+'px';
    tip.onmouseenter=()=>clearTimeout(valueHideTimer);tip.onmouseleave=()=>hideValue();
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&valueTip){hideValue(true);e.stopPropagation();}},true);
  document.addEventListener('scroll',e=>{if(valueTip&&!valueTip.contains(e.target)){const target=valueTrigger;hideValue(true);if(target===document.activeElement){const cell=target.closest('[data-cs-cell]')?.dataset.csCell;if(cell){const split=cell.lastIndexOf(':');requestAnimationFrame(()=>showValue(cell.slice(0,split),Number(cell.slice(split+1)),target));}}}},true);
  window.addEventListener('resize',()=>hideValue(true));

  function cellMarkup(c,a){
    if(c.studio==='CC-01'&&window.EnrichmentStudio&&c.values[a.id]==='A concise finding about this company, supported by a dated public source.')c.values[a.id]=EnrichmentStudio.demoValue(c,0,a);
    if(c.isDraft)return `<td class="cs-draft-column"><span class="cs-draft-value">${E(c.values[a.id]||'—')}</span></td>`;
    if(pendingEnrichments.has(`${c.key}:${a.id}`))return `<td onclick="event.stopPropagation()" aria-busy="true"><span class="cs-cell-wrap cs-enrich-loading" role="status"><span class="enr-run"><span class="dotpulse" aria-hidden="true"></span>Enriching…</span></span></td>`;
    return `<td class="cs-value-column" onclick="event.stopPropagation()"><div class="cs-cell-wrap"><button class="cs-cell" aria-label="Edit ${E(c.name)}" onmouseenter="ColumnStudio.showValue(\'${c.key}\',${a.id},this)" onmouseleave="ColumnStudio.hideValue()" onfocus="ColumnStudio.showValue(\'${c.key}\',${a.id},this)" onblur="ColumnStudio.hideValue()" onclick="ColumnStudio.edit('${c.key}',${a.id},this)">${c.values[a.id]!==undefined&&c.values[a.id]!==''?E(shortValue(c.values[a.id])):'<span class="mut">—</span>'}</button>${c.mode==='ai'?`<button class="btn sm cs-enrich" aria-label="Enrich ${E(c.name)} for ${E(a.name)}" title="Review enrichment and credits" onclick="ColumnStudio.enrich('${c.key}',${a.id},this)">${ic('zap','ic xs')} Enrich</button>`:''}</div></td>`}
  let enrichmentReview;
  function enrich(key,id,trigger){
    const c=columns.find(x=>x.key===key),rows=rowsFor(c),account=rows.find(a=>a.id===id);
    if(!c||c.mode!=='ai'||!account||pendingEnrichments.has(`${key}:${id}`))return;
    anchor=trigger;
    enrichmentReview={column:c,account,index:rows.indexOf(account)};
    const replace=c.values[id]!==undefined&&c.values[id]!=='';
    popover(trigger,`<div class="cs-edit cs-enrich-review"><div class="cs-company">${avatar(account)}<div class="cs-enrich-identity"><strong>${E(account.name)}</strong><span>${E(c.name)}</span></div></div>${replace?'<p class="cs-replace-note">Existing value will be replaced.</p>':''}<div class="cs-actions"><button class="btn ghost sm" onclick="ColumnStudio.cancelEnrichment()">Cancel</button><button class="btn primary sm" onclick="ColumnStudio.confirmEnrichment()">Enrich · 3 credits</button></div></div>`,280);
  }
  function cancelEnrichment(){enrichmentReview=null;close();}
  function confirmEnrichment(){
    const review=enrichmentReview;enrichmentReview=null;
    if(!review||!columns.includes(review.column))return;
    const {column,account,index}=review;
    const pendingKey=`${column.key}:${account.id}`;
    if(pendingEnrichments.has(pendingKey))return;
    const config={...column},original=column.values[account.id];
    pendingEnrichments.add(pendingKey);closePop();updateEnrichmentCell(column,account);
    const task=enqueueTask(`Enrich ${column.name} · ${account.name}`,()=>{
      pendingEnrichments.delete(pendingKey);
      const current=columns.find(c=>c.key===column.key);
      if(current&&current.type===config.type&&current.options===config.options&&current.values[account.id]===original){
        current.values[account.id]=sampleFor(config,account,index);current.sampleData=true;
        if(!persist())toast('Signal saved for this session only.');
      }
      if(current&&sameContext(current))updateEnrichmentCell(current,account);
    },3200,[account.id]);
    if(task)task.onView=()=>{if(contextAdapters.has(column.module))contextAdapters.get(column.module).setEntity(column.entity);else if(column.module==='prospects')S.pView=column.entity;else S.entity=column.entity||'accounts';goModule(column.module||'discover');requestAnimationFrame(()=>requestAnimationFrame(()=>revealColumn(column.key)));};
  }
  function manage(key,trigger){const c=columns.find(x=>x.key===key);if(!c)return;anchor=trigger;popover(trigger,`<button class="pop-item" onclick="ColumnStudio.configure('${key}')">${ic('settings','ic sm')} Edit column</button>${c.mode==='ai'?`<button class="pop-item" onclick="ColumnStudio.editWithSavant('${key}')">${ic('sparkle','ic sm')} Edit with Savant</button>`:''}<button class="pop-item" onclick="ColumnStudio.remove('${key}')">${ic('x','ic sm')} Remove column</button>`,220);}
  function configure(key){const c=columns.find(x=>x.key===key);if(c?.studio==='CC-01'&&window.EnrichmentStudio){closePop();EnrichmentStudio.open(anchor,c,c);return;}open(anchor,c);}
  let removedColumn;
  function remove(key){const index=columns.findIndex(c=>c.key===key);if(index<0)return;removedColumn=columns.splice(index,1)[0];persist();closePop();redraw();toast('Column removed.',{label:'Undo',fn:'ColumnStudio.undoRemove()'});}
  function undoRemove(){if(!removedColumn)return;columns.push(removedColumn);removedColumn=null;persist();redraw();}
  function edit(key,id,trigger){
    hideValue(true);
    if(pendingEnrichments.has(`${key}:${id}`))return;
    const c=columns.find(x=>x.key===key);anchor=trigger;
    const value=c.values[id]??'';
    const control=c.type==='Select'||c.type==='Yes/No'?`<select id="cs-value"><option value="">Empty</option>${opts(c.type==='Yes/No'?['Yes','No']:c.options.split('\n').map(x=>x.trim()).filter(Boolean),value)}</select>`:c.type==='Long text'?`<textarea id="cs-value" rows="4">${E(value)}</textarea>`:`<input id="cs-value" type="${['Number','Amount'].includes(c.type)?'number':c.type==='Date'?'date':c.type==='Link'?'url':c.type==='Phone'?'tel':'text'}" ${c.type==='Amount'?'step="0.01"':''} value="${E(value)}">`;
    popover(trigger,`<div class="cs-edit"><label class="cs-field"><span>${E(c.name)}</span>${control}</label><div class="cs-actions"><button class="btn ghost sm" onclick="ColumnStudio.close()">Cancel</button><button class="btn primary sm" onclick="ColumnStudio.saveValue('${key}',${id})">Save</button></div></div>`,280);
    document.getElementById('cs-value').focus();document.getElementById('cs-value').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveValue(key,id)}else if(e.key==='Escape'){e.stopPropagation();close()}});
    enhanceSelects(document.querySelector('#popRoot .pop'));
    if(document.getElementById('cs-value').hidden)document.querySelector('#popRoot .cs-select')?.focus();
  }
  function saveValue(key,id){const input=document.getElementById('cs-value');if(!input.reportValidity())return;columns.find(c=>c.key===key).values[id]=input.value;const stored=persist();closePop();redraw();if(!stored)toast('Value saved for this session. Browser storage is unavailable.');}
  function createFromSavant(input={}){
    const {onRevealed,...columnInput}=input;
    const c={...fresh(),...columnInput,mode:'ai',route:'form',key:`custom${++seq}`,values:{},sampleData:true};
    const rows=rowsFor(c).filter(row=>c.rowIds?c.rowIds.includes(row.id):!c.scope?.startsWith('Selected')||selectionFor(c)?.has(row.id));
    if(!c.name?.trim())return {ok:false,reason:'Give this column a name.'};
    if(c.rowIds&&columns.some(item=>sameContext(item,c)&&item.name.toLowerCase()===c.name.trim().toLowerCase()))return {ok:false,reason:'A column with this name already exists. Choose another name or edit the existing column.'};
    if(!rows.length)return {ok:false,reason:`No ${c.entity==='contacts'?'contacts':'accounts'} in this scope.`};
    c.name=c.name.trim();rows.forEach((row,index)=>c.values[row.id]=sampleFor(c,row,c.rowIds?c.rowIds.indexOf(row.id):index));columns.push(c);const stored=persist();redraw();requestAnimationFrame(()=>requestAnimationFrame(()=>revealColumn(c.key,onRevealed)));return {ok:true,column:c,rows:rows.length,stored};
  }
  function seedPrototypeColumns(configs){
    const added=[];
    for(const config of configs){
      if(!config.prototypeSignalId||columns.some(c=>c.prototypeSignalId===config.prototypeSignalId))continue;
      const column={...fresh(),...config,key:`custom${++seq}`,module:'prospects',entity:'accounts',mode:'ai',studio:'CC-01',recipe:'signals',sampleData:true,route:'form',values:{...(config.values||{})}};
      columns.push(column);added.push(column);
    }
    if(added.length){persist();redraw();if(S.module==='prospects')renderPToolbar();}
    return added;
  }
  function editWithSavant(key){const c=columns.find(x=>x.key===key);if(c?.studio==='CC-01'&&window.EnrichmentStudio){configure(key);return;}if(c&&contextAdapters.has(c.module)){open(anchor,c);return;}if(!c||!window.startSavantColumnFlow)return;closePop();window.startSavantColumnFlow({module:c.module,entity:c.entity},anchor,c);}
  const recipes=[
    ['signals','Buying signals','Research changes that matter to your team','pulse','Research'],
    ['question','Ask a question','Turn your own question into a column','sparkle','Research'],
    ['tech','Technology stack','Find the tools a company uses','code','Company data'],
    ['funding','Funding details','Stage, latest round and total raised','trend','Company data'],
    ['revenue','Revenue','Company revenue in USD millions','dollar','Company data'],
    ['headcount','Company headcount','Team size and growth over time','users','People & growth'],
    ['department','Department growth','Track up to five departments','users','People & growth'],
    ['score','Trend score','Combine fit, engagement and hiring','target','People & growth']
  ];
  const recipeTitles={signals:'Signals',tech:'Tech Stack',revenue:'Revenue Details',funding:'Funding Details',headcount:'Company Headcount',department:'Department Headcount',score:'Trend Score',question:'Smart Column'};
  function recipeIcon(key,fallback){return window.EnrichmentIcons?.render(key)||ic(fallback,'ic sm');}
  const technologies={CRM:['Salesforce','HubSpot','Pipedrive'],Marketing:['Marketo','Mailchimp','Klaviyo'],Analytics:['Google Analytics','Mixpanel','Amplitude'],Cloud:['AWS','Azure','Google Cloud'],Support:['Zendesk','Intercom','Freshdesk']};
  const departments=['Engineering','Sales','Marketing','Revenue Operations','Finance','Human Resources','Customer Success','Operations'];
  const signalLibrary=[['Competitive pressure','What competitive challenges is this company facing?'],['Market expansion','Is this company expanding into new markets?'],['Leadership hiring','Is this company hiring sales or revenue leaders?']];
  function keepScroll(focus){const positions=['.cs-body','.cs-picker-list','.cs-field-list'].map(selector=>[selector,document.querySelector(selector)?.scrollTop||0]);show(focus);positions.forEach(([selector,top])=>{const element=document.querySelector(selector);if(element)element.scrollTop=top;});}
  function home(){draft.route='catalog';draft.preview=false;draft.search='';show(taskMenu?'.cs-add-options button':'#cs-search');}
  function choose(recipe){
    if(taskMenu)draft.mode=recipe==='custom'?'manual':'ai';
    // Choosing the method only reveals its catalogue; hand off after an explicit recipe choice.
    if(recipe==='signals'&&draft.module==='prospects'&&window.EnrichmentStudio){const ctx={...context()},trigger=anchor;close();window.EnrichmentStudio.open(trigger,ctx);return;}
    if(recipe==='signals'&&draft.module==='discover'&&window.SavantSignals){const ctx={...context()},trigger=anchor;close();window.SavantSignals.start(ctx,trigger);return;}
    draft.recipe=recipe;draft.route=['custom','signals','question'].includes(recipe)?'form':'recipe';draft.preview=false;draft.type='Text';draft.options='';draft.outputNames={};draft.choices=[];draft.periods=['6'];draft.category='All';draft.search='';draft.name='';draft.weights={fit:40,engagement:35,hiring:25};if(recipe==='signals')draft.prompt='';show();
  }
  function library(index){draft.prompt=signalLibrary[index][1];draft.name=signalLibrary[index][0];draft.preview=false;show('#cs-prompt');}
  function refinePrompt(){if(!draft.prompt.trim())return error('Write a question first.');if(!draft.prompt.includes('Include dated evidence'))draft.prompt+=' Include dated evidence, source links and a short explanation. Say when no evidence is available.';show('#cs-prompt');}
  function baseFields(){
    const adapter=contextAdapters.get(draft.module);if(adapter)return adapter.fields(draft.entity);
    if(draft.module==='prospects')return (draft.entity==='contacts'?P_CONTACT_COLS:P_ACCOUNT_COLS).map(([key,label])=>[key,label,'columns']);
    const defs=draft.entity==='contacts'?CCOLS:COLS;return Object.entries(defs).filter(([k])=>draft.entity==='contacts'||S.cols.includes(k)||['aiSignals','productService','profitType'].includes(k)).map(([k,v])=>[k,v[0],v[1]]);
  }
  function hiddenFields(){const adapter=contextAdapters.get(draft.module);if(adapter)return adapter.hidden(draft.entity);const key=draft.module==='prospects'?(draft.entity==='contacts'?'pContactHidden':'pHidden'):(draft.entity==='contacts'?'contactHidden':'hidden');return S[key]||=(new Set());}
  function fieldIsShown(key){return !(draft.module==='discover'&&draft.entity==='accounts'&&!S.cols.includes(key))&&!hiddenFields().has(key);}
  function toggleField(key){if(!baseFields().some(x=>x[0]===key))return;const hidden=hiddenFields();if(draft.module==='discover'&&draft.entity==='accounts'&&!S.cols.includes(key)){S.cols.push(key);hidden.delete(key);}else hidden.has(key)?hidden.delete(key):hidden.add(key);redraw();anchor=document.querySelector('.table-add-overlay')||anchor;keepScroll();}
  function search(value){draft.search=value;document.querySelectorAll('[data-cs-search]').forEach(el=>el.hidden=!el.dataset.csSearch.includes(value.toLowerCase()));const empty=document.getElementById('cs-empty');if(empty)empty.hidden=[...document.querySelectorAll('[data-cs-search]')].some(el=>!el.hidden);}
  function pick(value){const list=draft.choices;const i=list.indexOf(value);if(i>=0)list.splice(i,1);else{if(draft.recipe==='department'&&list.length>=5){show();return error('Choose up to five departments.');}list.push(value);}draft.preview=false;keepScroll(taskMenu&&draft.recipe==='department'?`.cs-picker-row:nth-child(${departments.indexOf(value)+1}) input`:undefined);}
  function category(value){draft.category=value;draft.search='';show('#cs-search');}
  function pickAll(){const list=techItems(),all=list.every(x=>draft.choices.includes(x));draft.choices=all?draft.choices.filter(x=>!list.includes(x)):[...new Set([...draft.choices,...list])];keepScroll();}
  function techItems(){return (draft.category==='All'?Object.values(technologies).flat():technologies[draft.category]).filter(x=>x.toLowerCase().includes((draft.search||'').toLowerCase()));}
  function period(value){draft.periods=draft.periods.includes(value)?draft.periods.filter(x=>x!==value):[...draft.periods,value];keepScroll(taskMenu?`.cs-schedule button:nth-child(${['3','6','12'].indexOf(value)+1})`:undefined);}
  function configureRecipe(key,value,rerender=false){
    draft[key]=value;draft.preview=false;
    if(key==='limit'){const count=document.querySelector('.cs-scope summary>span');if(count)count.textContent=String(targetRows().length);}
    if(rerender)show(key==='scope'?(value==='First rows'?'.cs-scope input[type="number"]':'.cs-scope .cs-select'):undefined);
  }
  function weight(key,value){draft.weights[key]=Number(value);document.getElementById('cs-weight-'+key).textContent=value+'%';document.getElementById('cs-weight-total').textContent=Object.values(draft.weights).reduce((a,b)=>a+b,0)+'% total';}
  function choiceRow(value){return `<label class="cs-picker-row" data-cs-search="${E(value.toLowerCase())}"><input type="checkbox" ${draft.choices.includes(value)?'checked':''} onchange="ColumnStudio.pick('${value}')"><span class="us-checkbox" ${draft.choices.includes(value)?'data-checked':''} aria-hidden="true">${ic('check','ic')}</span><span>${E(value)}</span></label>`;}
  function searchBox(label='Search columns'){return `<label class="cs-search search-history-search">${ic('search','ic sm')}<input id="cs-search" type="search" value="${E(draft.search||'')}" placeholder="${label}" aria-label="${label}" oninput="ColumnStudio.search(this.value)"></label>`;}
  function addColumnChoices(){
    const row=(key,title,copy,icon)=>`<button type="button" class="cs-recipe cs-add-recipe" onclick="ColumnStudio.choose('${key}')"><i>${key==='custom'?`<span class="ag-colored-glyph enrichment-icon" data-tone="blue" aria-hidden="true">${ic(icon,'ic')}</span>`:recipeIcon(key,icon)}</i><span><strong>${title}</strong><small>${copy}</small></span>${ic('chevR','ic xs')}</button>`;
    return `<div class="cs-add-options">${row('signals','Signals','Research changes across your accounts','pulse')}${row('headcount','Company headcount','Employee count and growth over time','building')}${row('department','Department growth','Headcount and growth by department','users')}<div class="cs-add-custom">${row('custom','Custom column','Text, number, date and more','plus')}</div></div>`;
  }
  function savantEntry(){return `<button type="button" class="cs-recipe cs-add-recipe cs-savant-entry" onclick="ColumnStudio.withSavant()"><i>${savantOrbMarkup('orb','idle')}</i><span><strong>Add with Savant</strong><small>Describe the column you need.</small></span>${ic('chevR','ic xs')}</button>`;}
  function withSavant(){
    const ctx={module:draft.module,entity:draft.entity},trigger=anchor;
    if(typeof window.startSavantColumnFlow!=='function')return;
    close();window.startSavantColumnFlow(ctx,trigger);
  }
  function catalogue(){
    if(taskMenu)return addColumnChoices();
    const manual=draft.mode==='manual';
    const customColumns=list();
    const catalogueRecipes=Object.keys(recipeTitles).map(key=>{const r=recipes.find(r=>r[0]===key);return [key,recipeTitles[key],r[2],r[3],'With Savant'];});
    return `<div class="cs-intro"><h4>${manual?'Make this table yours':'What would you like to learn?'}</h4><p>${manual?'Show an existing field or create one of your own.':draft.entity==='contacts'?'Research each contact’s company, without leaving this table.':'Add useful context, one column at a time.'}</p></div>${searchBox(manual?'Search available fields':'Search enrichments')}${manual?`
      <div class="cs-catalog-actions"><button class="cs-recipe" onclick="ColumnStudio.choose('custom')"><i>${ic('plus','ic sm')}</i><span><strong>Custom column</strong><small>Text, number, date and more</small></span>${ic('chevR','ic xs')}</button><button class="cs-recipe" onclick="ColumnStudio.choose('calculated')"><i>${ic('hash','ic sm')}</i><span><strong>Calculated column</strong><small>Count contacts that match your criteria</small></span>${ic('chevR','ic xs')}</button></div><h4 class="cs-eyebrow">Available fields</h4><div class="cs-field-list">${baseFields().map(([key,label,icon])=>`<button class="cs-base-row" data-cs-search="${E(label.toLowerCase())}" role="checkbox" aria-checked="${fieldIsShown(key)}" onclick="ColumnStudio.toggleField('${key}')">${ic(icon,'ic sm')}<span>${E(label)}</span><span class="us-checkbox" ${fieldIsShown(key)?'data-checked':''}>${ic('check','ic')}</span></button>`).join('')}</div>`:
      [...new Set(catalogueRecipes.map(x=>x[4]))].map(group=>`<section class="cs-catalog-group">${group==='With Savant'?'':`<h4 class="cs-eyebrow">${group}</h4>`}${catalogueRecipes.filter(x=>x[4]===group).map(([key,title,copy,icon])=>`<button class="cs-recipe" data-cs-search="${E((title+' '+copy).toLowerCase())}" onclick="ColumnStudio.choose('${key}')"><i>${recipeIcon(key,icon)}</i><span><strong>${title}</strong><small>${copy}</small></span>${ic('chevR','ic xs')}</button>`).join('')}</section>`).join('')}
      <p id="cs-empty" class="cs-note" hidden>No matches. Try a different search.</p>${manual?`<details class="cs-existing" data-cs-search="${E(('custom columns '+customColumns.map(c=>c.name).join(' ')).toLowerCase())}"><summary>${ic('columns','ic sm')} Custom Columns <span>${customColumns.length}</span>${ic('chevD','ic xs cs-summary-chevron')}</summary>${customColumns.length?customColumns.map(c=>`<button class="cs-base-row" onclick="ColumnStudio.configure('${c.key}')">${ic(c.mode==='ai'?'sparkle':'columns','ic sm')}<span>${E(c.name)}</span><small>Edit</small>${ic('chevR','ic xs')}</button>`).join(''):`<p class="cs-note">Columns you create will appear here.</p>`}</details>`:''}`;
  }
  function recipeConfig(){
    const r=draft.recipe;
    if(r==='tech')return `${searchBox('Search technologies')}<div class="cs-category-strip">${['All',...Object.keys(technologies)].map(x=>`<button class="fchip ${draft.category===x?'on':''}" aria-pressed="${draft.category===x}" onclick="ColumnStudio.category('${x}')">${x}</button>`).join('')}</div><div class="cs-selection-summary"><span>${draft.choices.length} selected</span><button onclick="ColumnStudio.pickAll()">Select / clear visible</button></div><div class="cs-picker-list">${(draft.category==='All'?Object.values(technologies).flat():technologies[draft.category]).map(choiceRow).join('')}</div><p class="cs-note">One Yes/No column per technology. This prototype contains a curated catalogue of 15 tools.</p>`;
    if(r==='department'||r==='headcount')return `${r==='department'?`<span class="cs-eyebrow">Departments (${draft.choices.length}/5)</span><div class="cs-picker-list cs-picker-compact">${departments.map(choiceRow).join('')}</div>`:''}<div class="cs-field"><span>Compare growth over</span><div class="cs-schedule">${['3','6','12'].map(x=>`<button class="btn ghost sm ${draft.periods.includes(x)?'on':''}" aria-pressed="${draft.periods.includes(x)}" onclick="ColumnStudio.period('${x}')">${x} months</button>`).join('')}</div></div><p class="cs-note">Includes current headcount. Historical growth will remain empty where the prototype has no source data.</p>`;
    if(r==='score')return `<p class="cs-note">Set the relative importance of each signal. Weights must total 100%.</p>${[['fit','ICP fit'],['engagement','Engagement'],['hiring','Hiring activity']].map(([key,label])=>`<label class="cs-weight"><span>${label}<b id="cs-weight-${key}">${draft.weights[key]}%</b></span><input aria-label="${label} weight" type="range" min="0" max="100" step="5" value="${draft.weights[key]}" oninput="ColumnStudio.weight('${key}',this.value)"></label>`).join('')}<p class="cs-note" id="cs-weight-total">${Object.values(draft.weights).reduce((a,b)=>a+b,0)}% total</p><p class="cs-note">Calculated from the prototype’s fit, engagement and hiring signals. Not a live prediction.</p>`;
    if(r==='calculated')return `${field('Column name','name')}${field('Count contacts by','calculation',`<select onchange="ColumnStudio.configureRecipe('calculation',this.value,true)">${opts(['Department','Job title','Location','Email','Phone','Opted out','Persona ICP'],draft.calculation)}</select>`)}${['Email','Phone','Opted out'].includes(draft.calculation)?field('Condition','match',`<select onchange="ColumnStudio.configureRecipe('match',this.value)">${opts(['Present','Missing'],draft.match||'Present')}</select>`):field('Contains','match',`<input value="${E(draft.match)}" placeholder="${draft.calculation==='Department'?'e.g. Marketing':'Enter a value to match'}" oninput="ColumnStudio.configureRecipe('match',this.value)">`)}${field('Count from','dataSource',`<select onchange="ColumnStudio.configureRecipe('dataSource',this.value)">${opts(['Sprouts database','Prospects'],draft.dataSource)}</select>`)}<p class="cs-note">Counts matching contacts per company using the records available in this prototype. Missing fields are not treated as verified data.</p>`;
    return `<div class="cs-source-card">${ic('sources','ic sm')}<span><strong>Sprouts database</strong><small>Uses available company data</small></span><span class="cs-source-tag">Included</span></div><h4 class="cs-eyebrow">Columns to add</h4><div class="cs-output-list">${outputs().map(x=>`<div>${ic(typeIcons[x.type]||'columns','ic sm')}<span>${E(x.name)}</span><small>${E(x.type)}</small></div>`).join('')}</div><p class="cs-note">Unavailable values stay empty. No connected third-party sources are required for this prototype.</p>`;
  }
  function outputs(){
    const make=(name,type,output)=>({name,type,output});
    switch(draft.recipe){
      case 'tech':return draft.choices.map(x=>make('Uses '+x,'Yes/No','tech:'+x));
      case 'funding':return [make('Funding stage','Text','stage'),make('Last funding date','Text','fundDate'),make('Latest funding (USD M)','Number','latestF'),make('Total funding (USD M)','Number','totalF')];
      case 'revenue':return [make('Revenue (USD M)','Number','revenue')];
      case 'headcount':return [make('Company headcount','Number','empCount'),...draft.periods.map(p=>make('Headcount growth '+p+'M','Number','growth:'+p))];
      case 'department':return draft.choices.flatMap(d=>[make(d+' headcount','Number','department:'+d),...draft.periods.map(p=>make(d+' growth '+p+'M','Number','growth:'+d+':'+p))]);
      case 'score':return [make('Trend score','Number','score')];
      case 'calculated':return [make(draft.name.trim()||'Matching contacts','Number','calculated')];
      default:return [];
    }
  }
  function recipeValue(config,row){
    const a=row.acct!==undefined?acctById(row.acct)||row:row,key=config.output;
    if(key==='tech'){const tech=a.techs||a.tech;return Array.isArray(tech)?tech.join(', '):(tech||'');}
    if(key==='funding')return a.stage?`${a.stage} · $${a.latestF??'—'}M latest · $${a.totalF??'—'}M total`:'';
    if(key.startsWith('growth:')||key.startsWith('department:'))return '';
    if(key.startsWith('tech:')){const tech=a.techs||a.tech;if(!tech)return '';return (Array.isArray(tech)?tech:[tech]).some(x=>String(x).toLowerCase()===key.slice(5).toLowerCase())?'Yes':'No';}
    if(key==='score'){const weights=config.weights||{fit:40,engagement:35,hiring:25};if(a.fit==null)return '';return Math.round((Number(a.fit)*weights.fit+({High:100,Medium:50,Low:10}[a.eng]||0)*weights.engagement+(a.hiring?.length?100:0)*weights.hiring)/100);}
    if(key==='calculated'){
      if(config.module==='intelligence'&&row.sourceId==null)return '';
      const people=config.dataSource==='Prospects'?pContactList():CONTACTS;
      const fieldKey={Department:'dept','Job title':'title',Location:'country',Email:'email',Phone:'phone','Opted out':'optedOut','Persona ICP':'persona'}[config.calculation];
      const associated=people.filter(c=>c.acct===(a.sourceId??a.id));if(!associated.some(c=>c[fieldKey]!==undefined))return '';
      return associated.filter(c=>{if(c[fieldKey]===undefined)return false;const value=String(c[fieldKey]??'');return ['Email','Phone','Opted out'].includes(config.calculation)?((config.match||'Present')==='Missing'?!value||value==='false':!!value&&value!=='false'):value.toLowerCase().includes(config.match.toLowerCase());}).length;
    }
    return a[key]??'';
  }
  function reviewRecipe(){
    if(['tech','department'].includes(draft.recipe)&&!draft.choices.length)return error('Choose at least one '+(draft.recipe==='tech'?'technology.':'department.'));
    if(['headcount','department'].includes(draft.recipe)&&!draft.periods.length)return error('Choose at least one time period.');
    if(draft.recipe==='score'&&Object.values(draft.weights).reduce((a,b)=>a+b,0)!==100)return error('Adjust the weights to total 100%.');
    if(draft.recipe==='calculated'&&(!draft.name.trim()||(!['Email','Phone','Opted out'].includes(draft.calculation)&&!draft.match.trim())))return error('Add a column name and a matching value.');
    if(!targetRows().length)return error('No rows in this scope. Select rows or change the scope.');
    draft.route='review';draft.preview=true;show();
  }
  function reviewMarkup(){const list=outputs();return `<div class="cs-review-summary"><strong>${list.length} ${list.length===1?'column':'columns'}</strong><span>${targetRows().length} ${noun()} in scope</span></div><p class="cs-note">Preview from current prototype records. A dash means data is unavailable. No live research or credit charges.</p><div class="cs-batch-preview"><table data-column-dnd="off"><thead><tr><th>${draft.entity==='contacts'?'Contact':'Account'}</th>${list.map(x=>`<th>${E(x.name)}</th>`).join('')}</tr></thead><tbody>${sampleRows().map(row=>`<tr><th>${E(row.name)}</th>${list.map(x=>{const v=recipeValue({...draft,...x},row);return `<td>${v===''?'—':E(v)}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div><details><summary>${ic('columns','ic sm')} Columns to create <span>${list.length}</span>${ic('chevD','ic xs cs-summary-chevron')}</summary>${list.map((x,i)=>`<label class="cs-field"><span>${E(x.type)}</span><input aria-label="Column ${i+1} name" maxlength="80" value="${E(draft.outputNames?.[i]||x.name)}" oninput="ColumnStudio.outputName(${i},this.value)"></label>`).join('')}</details>`;}
  function outputName(index,value){draft.outputNames||={};draft.outputNames[index]=value;const heading=document.querySelectorAll?.('.cs-batch-preview thead th')?.[index+1];if(heading)heading.textContent=value;}
  function saveRecipe(){
    if(!draft.preview||draft.route!=='review')return error('Review the columns first.');
    const list=outputs().map((x,i)=>({...x,name:(draft.outputNames?.[i]??x.name).trim()}));
    if(list.some(x=>!x.name))return error('Give every column a name.');
    const names=list.map(x=>x.name.toLowerCase());if(new Set(names).size!==names.length||columns.some(c=>sameContext(c)&&names.includes(c.name.toLowerCase())))return error('A column with this name already exists. Rename it under Columns to create.');
    if(!targetRows().length)return error('No rows in this scope. Go back and choose another scope.');
    const added=list.map(x=>{const config={...draft,...x,key:'custom'+(++seq),route:'form',options:'',values:{},sampleData:true};for(const row of targetRows())config.values[row.id]=recipeValue(config,row);return config;});
    columns.push(...added);const stored=persist();close();redraw();toast(`${added.length} ${added.length===1?'column':'columns'} added.${stored?' Prototype data only.':' Saved for this session only.'}`);requestAnimationFrame(()=>requestAnimationFrame(()=>revealColumn(added[0].key)));
  }
  function studioMarkup(){
    const homeView=draft.route==='catalog',review=draft.route==='review',manual=draft.mode==='manual',recipe=recipes.find(x=>x[0]===draft.recipe),title=(taskMenu?{headcount:'Company headcount',department:'Department growth'}[draft.recipe]:null)||(!manual?recipeTitles[draft.recipe]:null)||recipe?.[1]||'Calculated column';
    return `<header><h3>Add column</h3><button class="btn ghost icon sm" aria-label="Close add column" onclick="ColumnStudio.close()">${ic('x','ic sm')}</button></header>${taskMenu?'':`<div class="seg cs-tabs" aria-label="Column creation method"><button class="${manual?'on':''}" aria-pressed="${manual}" onclick="ColumnStudio.mode('manual')">${ic('columns','ic sm')} Manual</button><button class="${!manual?'on':''}" aria-pressed="${!manual}" onclick="ColumnStudio.mode('ai')">${savantOrbMarkup('orb sm','idle')} With Savant</button></div>`}<div class="cs-body">${homeView?catalogue():`<button class="cs-back" onclick="ColumnStudio.${review?"configureRecipe('route','recipe',true)":"home()"}">${ic('chevL','ic xs')} ${review?'Back to setup':taskMenu?'All columns':'All '+(manual?'columns':'enrichments')}</button><div class="cs-recipe-heading"><i>${recipeIcon(draft.recipe,recipe?.[3]||'hash')}</i><div><h4${taskMenu?' id="cs-step-title" tabindex="-1"':''}>${review?'Review columns':title}</h4><p>${review?title:recipe?.[2]||'Turn matching contacts into a useful count'}</p></div></div>${review?reviewMarkup():recipeConfig()}${!review?`<details class="cs-scope"><summary>${ic('users','ic sm')} Rows to enrich <span>${targetRows().length}</span>${ic('chevD','ic xs cs-summary-chevron')}</summary>${field('Fill scope','scope',`<select onchange="ColumnStudio.configureRecipe('scope',this.value,true)">${opts(['Current results',`Selected ${noun()}`,'First rows'],draft.scope)}</select>`)}${draft.scope==='First rows'?field('Number of rows','limit',`<input type="number" min="1" max="${rowsFor(draft).length}" value="${draft.limit}" oninput="ColumnStudio.configureRecipe('limit',this.value)">`):''}</details>`:''}`}<p class="cs-error" id="cs-error" role="alert"></p></div><footer>${homeView?(taskMenu?savantEntry():`<span class="cs-footnote">${ic(manual?'columns':'sparkle','ic xs')} ${manual?'Changes apply to this table only':'Preview before adding. No credits charged.'}</span>`):`<div class="cs-actions"><button class="btn ghost sm" onclick="ColumnStudio.close()">Cancel</button><button class="btn primary sm" onclick="ColumnStudio.${review?'saveRecipe()':'reviewRecipe()'}">${review?'Add '+outputs().length+' '+(outputs().length===1?'column':'columns'):'Preview columns'}</button></div>`}</footer>`;
  }
  window.ColumnStudio={registerContext,list,showValue,hideValue,columns,previewSignal,scopeRows,dataTypeIcon:type=>ic(optionIcon('Data type',type),'ic sm'),openSettings,persist,visible,open,close,closeSelect,startOver,backToEdit,schedule,timeWindow,mode,set,preset,preview,refine,save,header,cell,enrich,cancelEnrichment,confirmEnrichment,manage,configure,remove,undoRemove,edit,saveValue,createFromSavant,seedPrototypeColumns,editWithSavant,revealColumn,home,choose,withSavant,library,refinePrompt,toggleField,search,pick,category,pickAll,period,configureRecipe,weight,reviewRecipe,saveRecipe,outputName};
  // Lift the existing action out of the grid: it occupies no data-column space.
  function mountTableAddActions(){
    document.querySelectorAll('.add-column-head').forEach(head=>{
      const table=head.closest('table'),card=table?.closest('.tablecard'),button=head.querySelector('.add-column-trigger');
      if(!card||!button)return;
      card.querySelector(':scope > .table-add-overlay')?.remove();
      button.classList.add('table-add-overlay');card.append(button);if(table.id==='grid'&&window.DiscoverFeedback)button.setAttribute('onclick','event.stopPropagation();DiscoverFeedback.columns(this)');
      head.remove();table.querySelectorAll('.add-column-cell').forEach(cell=>cell.remove());
      const count=table.querySelector('thead tr')?.children.length;
      if(count)table.querySelectorAll('tbody td[colspan]').forEach(cell=>{cell.colSpan=count;});
      requestAnimationFrame(()=>{
        if(!button.isConnected)return;
        const header=table.querySelector('thead tr');if(!header)return;
        const align=()=>{const row=header.getBoundingClientRect(),box=card.getBoundingClientRect();button.style.top=`${row.top-box.top-card.clientTop+(row.height-button.offsetHeight)/2}px`;};
        align();
        if(typeof ResizeObserver==='function'){
          const observer=new ResizeObserver(()=>{if(!button.isConnected){observer.disconnect();return;}align();});
          observer.observe(header);observer.observe(card);
        }
      });
    });
  }
  const content=document.getElementById('content');
  if(content&&typeof MutationObserver==='function'){
    mountTableAddActions();
    new MutationObserver(mountTableAddActions).observe(content,{childList:true,subtree:true});
  }
})();
