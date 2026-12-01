/* The reviewed artifact's ten format/state examples, mounted only in Prospects. */
(() => {
  const data=window.SignalArtifactData;
  if(!data)return;
  const {rows,source}=data;
  const E=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const I=(name,size='xs')=>ic(name,`ic ${size}`);
  const relatedIcon=()=>'<svg class="ic xs lucide lucide-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-icon-library="lucide" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
  let gallery=false,selected=-1,origin=null,query='',quotesOpen=false,upgradeOpen=false,choice='standard',running=-1;
  const filtered=()=>rows.filter(row=>`${row.format} ${row.company} ${row.title} ${row.answer}`.toLowerCase().includes(query));
  function quality(row){return row.confidence?`<span class="pse-quality ${row.relation==='Related'?'related':''}">${row.relation==='Related'?relatedIcon():I('check')} ${E(row.relation||'Direct')}</span>`:'';}
  function cell(row){
    const state=row.state;
    const primary=state?`${I(state==='notfound'?'minusCircle':state==='checking'?'refresh':'warning')} <strong>${E(state==='checking'?'Researching':state==='failed'?'Failed':'No signal found')}</strong>`:
      row.id==='number'?`<strong class="pse-number">3</strong> prospective clients`:
      row.id==='yesno'||row.id==='related'?`<strong class="pse-number">${E(row.answer)}</strong> ${E(row.secondary)}`:
      row.id==='custom'?`<strong>Cosign</strong> · 3 of 4 fields`:`<strong>${E(row.answer)}</strong>`;
    const secondary=row.id==='bullets'?'4 points':row.id==='date'?row.dateNote:state?row.secondary:'';
    return `<button type="button" class="pse-result pse-${state||row.id}" data-pse-open="${row.id}" aria-label="Open ${E(row.format)} example"><span class="pse-result-copy"><span>${primary}</span>${secondary?`<small>${E(secondary)}</small>`:''}</span>${quality(row)}${I('chevR')}</button>`;
  }
  function table(){
    const list=filtered();
    return `<div class="pse-head"><div><button type="button" class="pse-back" data-pse-action="back">${I('chevL')} Accounts</button><h1>Signal column cells</h1><p>Response formats and research states from the reviewed signal examples.</p></div><span class="pse-count">${list.length} examples</span></div>
      <div class="pse-toolbar"><strong>Signal results</strong><label class="pse-search">${I('search')}<input id="pseSearch" type="search" aria-label="Search signal examples" placeholder="Search formats or accounts" value="${E(query)}"></label></div>
      <div class="pse-table-scroll"><table class="pse-table"><thead><tr><th>FORMAT OR STATE</th><th>COMPANY</th><th>SIGNAL COLUMN</th></tr></thead><tbody>${list.map(row=>`<tr><td><span class="pse-format">${E(row.id==='related'?'Yes / No, related evidence':row.state==='notfound'?'No signal found':row.state==='checking'?'Checking':row.state==='failed'?'Failed':row.format)}</span></td><td><span class="pse-company"><span class="pse-avatar ${row.company==='LoanPro'?'loan':''}">${E(row.company[0])}</span><strong>${E(row.company)}</strong></span></td><td>${cell(row)}</td></tr>`).join('')}</tbody></table></div>
      <div class="pse-foot"><span>${list.length} of ${rows.length} examples</span><span>Open a result to inspect its research</span></div>`;
  }
  function ensureButton(){
    const panel=document.getElementById('pNativeProspectsPanel'),toolbar=panel?.querySelector('#pToolbar');
    if(!toolbar||S.module!=='prospects'||S.pView!=='accounts'){if(gallery)hide();panel?.querySelector('#pseTrigger')?.remove();return;}
    if(toolbar.querySelector('#pseTrigger'))return;
    const button=document.createElement('button');button.type='button';button.id='pseTrigger';button.className='btn ghost sm pse-trigger';
    button.innerHTML=`${I('pulse')} Signal examples <span>10</span>`;
    button.addEventListener('click',()=>show(button));
    toolbar.insertBefore(button,toolbar.querySelector('.psearch'));
  }
  function show(trigger){
    if(gallery)return;
    origin=trigger;gallery=true;
    const panel=document.getElementById('pNativeProspectsPanel'),body=panel?.querySelector('.res-body');
    if(!body)return;
    panel.classList.add('pse-gallery-active');panel.querySelector('#pHeaderLabel').textContent='Signals';
    const section=document.createElement('section');section.className='pse-gallery';section.id='pseGallery';section.setAttribute('aria-label','Signal column examples');section.innerHTML=table();body.append(section);
    section.querySelector('#pseSearch')?.focus({preventScroll:true});
  }
  function hide(){
    if(!gallery)return;
    close();gallery=false;document.getElementById('pseGallery')?.remove();
    const panel=document.getElementById('pNativeProspectsPanel');panel?.classList.remove('pse-gallery-active');
    const label=panel?.querySelector('#pHeaderLabel');if(label)label.textContent='Accounts';
    if(origin?.isConnected)origin.focus({preventScroll:true});
  }
  function refresh(){
    const panel=document.getElementById('pseGallery');if(!panel)return;
    const focused=document.activeElement?.id==='pseSearch';panel.innerHTML=table();
    if(focused){const input=panel.querySelector('#pseSearch');input?.focus();input?.setSelectionRange(query.length,query.length);}
  }
  let scheduled=false;
  new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;ensureButton();});}).observe(document.getElementById('content'),{subtree:true,childList:true});
  ensureButton();
  function answer(row){
    const citation=`<button type="button" class="pse-citation" data-pse-action="evidence" aria-label="Show source 1">1</button>`;
    if(row.bullets)return `<h2>${E(row.answer)}</h2><ul class="pse-bullets">${row.bullets.map((line,index)=>`<li><span class="pse-bullet-icon tone-${index}">${I(['users','user','dollar','target'][index])}</span><span>${E(line)}</span>${citation}</li>`).join('')}</ul>`;
    if(row.fields)return `<h2>${E(row.answer)}</h2><dl class="pse-fields">${row.fields.map(([key,value])=>`<div><dt>${E(key)}</dt><dd class="${value==='No signal found'?'missing':''}">${E(value)} ${value==='No signal found'?'':citation}</dd></div>`).join('')}</dl>`;
    return `<div class="pse-answer-value ${['yesno','related','number','date'].includes(row.id)?'short':''}">${E(row.answer)}${row.id==='number'?' <span>prospective clients</span>':''}</div>${row.secondary&&['yesno','related','date'].includes(row.id)?`<span class="pse-answer-secondary">${E(row.secondary)}</span>`:''}${row.body?`<p>${E(row.body)}</p>`:''}`;
  }
  function evidence(row){
    const collapsed=['bullets','date','custom'].includes(row.id),related=row.id==='related';
    const quote=row.id==='yesno'?source.quotes[1]:row.id==='number'?source.quotes[2]:source.quotes[0];
    return `<section class="pse-section" id="pseEvidence"><div class="pse-section-head"><span>${I('sources')} Evidence <small>1 source</small></span>${related?'':`<button type="button" data-pse-action="upgrade">${I('sparkle')} Upgrade research</button>`}</div><article class="pse-source"><strong>${E(source.title)}</strong><span>${E(source.meta)} · 3 quotes</span>${related?'<p>No quote states a dollar figure.</p>':quotesOpen?source.quotes.map(text=>`<blockquote>${E(text)}</blockquote>`).join(''):collapsed?'':`<blockquote>${E(quote)}</blockquote>`}${related?'':`<button type="button" data-pse-action="quotes">${quotesOpen?'Show fewer quotes':collapsed?'Show quotes':'Show 2 more quotes'} ${I(quotesOpen?'chevU':'chevD')}</button>`}</article></section>`;
  }
  function found(row){
    return `<section class="pse-answer"><div class="pse-answer-top"><span>${row.id==='related'?relatedIcon():I(row.id==='date'?'cal':row.id==='number'?'hash':'pulse')} ${E(row.format)}</span>${quality(row)}</div>${answer(row)}</section>${evidence(row)}`;
  }
  function states(row){
    if(row.state==='notfound')return `<section class="pse-state"><span class="pse-state-glyph">${I('search','sm')}</span><h2>No signal found for ${E(row.company)}</h2><p>No sources from the past 6 months showed ${E(row.company)} losing ground to competitors. That means we found nothing, not that there’s no pressure.</p><small>0 sources · Lite research · checked 4 days ago</small></section><section class="pse-section"><div class="pse-section-head"><span>Try a wider search</span></div><div class="pse-choice-list">${[['lite','Past 12 months, Lite','1 credit'],['standard','Past 6 months, Standard','2 credits'],['advanced','Past 12 months, Advanced','3 credits']].map(([key,label,cost])=>`<button type="button" class="${choice===key?'selected':''}" data-pse-choice="${key}"><span>${E(label)}</span><small>${cost}</small></button>`).join('')}</div></section>`;
    if(row.state==='checking')return `<section class="pse-state"><span class="pse-state-glyph spinning">${I('refresh','sm')}</span><h2>Checking ${E(row.company)} again</h2><p>You can close this pane or move to another account. The table updates when it’s done.</p><small>Standard research · Past 6 months · All locations</small></section><ol class="pse-progress"><li class="done">${I('check')} Searched news and the web</li><li class="current">${I('refresh')} Reading 3 sources</li><li>${I('edit')} Writing the answer</li></ol><section class="pse-previous"><span>Previous answer · checked 4 days ago</span><strong>${row.company==='LoanPro'?'No signal found':'Says it lost a longtime client and three prospects to rival Cosign'}</strong><small>${row.company==='LoanPro'?'0 sources · Lite research':'Direct evidence · Lite research · 1 source'}</small></section>`;
    return `<section class="pse-state failed"><span class="pse-state-glyph">${I('warning','sm')}</span><h2>The check didn’t finish</h2><p>Standard research on ${E(row.company)} timed out before it could read every source. No credits were used, and your previous answer is unchanged.</p><small>Failed · Standard research · 2 minutes ago</small></section><section class="pse-previous"><span>Previous answer · checked 4 days ago</span><strong>Says it lost a longtime client and three prospects to rival Cosign</strong><small>Direct evidence</small><div class="pse-previous-source"><strong>${E(source.title)}</strong><small>${E(source.meta)}</small><p>This page no longer loads. Showing the saved excerpt.</p><blockquote>${E(source.quotes[0])}</blockquote></div></section>`;
  }
  function drawer(){
    const row=running===selected?{...rows[selected],state:'checking'}:rows[selected];if(!row)return;
    const root=document.getElementById('pseOverlay');
    root.innerHTML=`<div class="ps-overlay-scrim" data-pse-action="close"></div><aside class="ps-pane pse-pane" role="dialog" aria-modal="true" aria-label="${E(row.title)} for ${E(row.company)}"><header class="ps-pane-header"><span class="pse-drawer-avatar ${row.company==='LoanPro'?'loan':''}">${E(row.company[0])}</span><span class="ps-pane-identity"><strong>${E(row.company)}</strong><span>${E(row.domain)}</span></span><span class="ps-pane-count">${selected+1} of ${rows.length}</span><span class="ps-pane-nav"><button type="button" class="ps-icon-button" data-pse-action="previous" aria-label="Previous example (K)" ${selected===0?'disabled':''}>${I('chevU')}</button><button type="button" class="ps-icon-button" data-pse-action="next" aria-label="Next example (J)" ${selected===rows.length-1?'disabled':''}>${I('chevD')}</button><button type="button" class="ps-icon-button" data-pse-action="close" aria-label="Close signal example">${I('x')}</button></span></header><div class="ps-pane-subhead"><span>${I('pulse')} ${E(row.title)}</span></div><div class="ps-pane-body pse-pane-body"><section class="ps-question pse-question"><div class="ps-question-copy"><div class="ps-question-label">Research question</div><p>${E(row.question)}</p></div></section>${row.state?states(row):found(row)}<details class="ps-search-details"><summary><span>${I('search')} What we searched</span><span>Past 6 months · All locations · Lite ${I('chevD')}</span></summary><dl><div><dt>Time range</dt><dd>Past 6 months</dd></div><div><dt>Location</dt><dd>All locations</dd></div><div><dt>Research</dt><dd>Lite · 1 credit</dd></div><div><dt>Format</dt><dd>${E(row.format)}</dd></div></dl></details>${upgradeOpen?`<section class="pse-upgrade"><strong>Research model</strong><p>Standard adds company pages. Advanced cross-checks claims across more sources.</p><div class="pse-choice-list"><button type="button" data-pse-action="model">Lite · 1 credit</button><button type="button" data-pse-action="model">Standard · 2 credits</button><button type="button" data-pse-action="model">Advanced · 3 credits</button></div></section>`:''}</div><footer class="ps-pane-footer"><span class="pse-footer-note">Artifact example · no credits used</span><button type="button" class="btn primary sm" data-pse-action="${row.state==='checking'?'cancel-check':'check'}">${I('refresh')} ${row.state==='checking'?'Cancel check':row.state==='notfound'?'Search again':row.state==='failed'?'Try again':'Check again'}</button></footer></aside>`;
    root.querySelector('[aria-label="Close signal example"]')?.focus({preventScroll:true});
  }
  function open(id,trigger){
    const index=rows.findIndex(row=>row.id===id);if(index<0)return;
    close();selected=index;running=-1;origin=trigger||document.activeElement;quotesOpen=false;upgradeOpen=false;
    const root=document.createElement('div');root.id='pseOverlay';root.className='ps-signal-overlay';document.body.append(root);
    document.getElementById('app')?.setAttribute('inert','');drawer();
  }
  function close(){
    if(selected<0)return;
    document.getElementById('pseOverlay')?.remove();document.getElementById('app')?.removeAttribute('inert');selected=-1;running=-1;
    if(origin?.isConnected)origin.focus({preventScroll:true});
  }
  function move(delta){const next=selected+delta;if(next<0||next>=rows.length)return;selected=next;running=-1;quotesOpen=false;upgradeOpen=false;drawer();}
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-pse-open]');if(trigger){open(trigger.dataset.pseOpen,trigger);return;}
    const chosen=event.target.closest('[data-pse-choice]');if(chosen){choice=chosen.dataset.pseChoice;drawer();return;}
    const action=event.target.closest('[data-pse-action]')?.dataset.pseAction;if(!action)return;
    if(action==='back')hide();else if(action==='close')close();else if(action==='previous')move(-1);else if(action==='next')move(1);
    else if(action==='quotes'){quotesOpen=!quotesOpen;const scroll=document.querySelector('.pse-pane-body')?.scrollTop;drawer();document.querySelector('.pse-pane-body').scrollTop=scroll;document.querySelector('[data-pse-action="quotes"]')?.focus();}
    else if(action==='evidence')document.getElementById('pseEvidence')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
    else if(action==='upgrade'){upgradeOpen=!upgradeOpen;drawer();}else if(action==='model'){upgradeOpen=false;drawer();}
    else if(action==='check'){running=selected;drawer();}else if(action==='cancel-check'){running=-1;if(rows[selected].state==='checking')selected=0;drawer();}
  });
  document.addEventListener('input',event=>{if(event.target.id==='pseSearch'){query=event.target.value.toLowerCase().trim();refresh();}});
  document.addEventListener('keydown',event=>{
    if(selected<0)return;
    if(event.key==='Escape'){event.preventDefault();close();return;}
    if(event.key==='Tab'){const root=document.querySelector('.pse-pane'),items=[...root.querySelectorAll('button:not(:disabled),a,summary,input')].filter(node=>node.getClientRects().length);if(event.shiftKey&&document.activeElement===items[0]){event.preventDefault();items.at(-1).focus();}else if(!event.shiftKey&&document.activeElement===items.at(-1)){event.preventDefault();items[0].focus();}return;}
    if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;
    if(event.key.toLowerCase()==='j'){event.preventDefault();move(1);}else if(event.key.toLowerCase()==='k'){event.preventDefault();move(-1);}
  });
})();
