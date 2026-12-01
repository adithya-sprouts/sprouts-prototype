/* SM-01 UI. Every Memory entry point uses the shared Settings dialog. */
(()=>{
  'use strict';
  const store=SavantMemoryModel.createStore({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const frame=document.querySelector('#topbar-frame');if(!frame)return;
  const dialog=document.createElement('dialog');dialog.className='sm-memory sm-settings';dialog.setAttribute('aria-labelledby','sm-settings-title');
  document.body.append(dialog);
  let memoryTheme=document.documentElement.dataset.theme||'light';dialog.dataset.theme=memoryTheme;
  let mode='',scope='personal',role='user',query='',filter='All',selected=null,editing=null,confirmDelete=false,notice='',error='',policyDraft=null,trigger=null,chatId=null;
  // Local preparation delay mirrors the supplied recording; replace with the real detail request when connected.
  const DETAIL_PREVIEW_DELAY=3600, MAX_TEXT=SavantMemoryModel.MAX_TEXT||12000;
  let detailTimer=null,detailGeneration=0,detailPending=false;
  function cancelDetail(){detailGeneration++;if(detailTimer!==null)clearTimeout(detailTimer);detailTimer=null;detailPending=false;}
  function openDetail(id){
    cancelDetail();const item=state().items.find(x=>x.id===id&&x.scope===scope);if(!item)return;
    selected=id;editing=null;confirmDelete=false;notice='';error='';detailPending=true;
    const generation=detailGeneration,ownerMode=mode,ownerScope=scope,ownerRole=role,ownerChat=chatId;
    render();focus('#sm-heading');
    detailTimer=setTimeout(()=>{
      if(generation!==detailGeneration||!mode||mode!==ownerMode||scope!==ownerScope||role!==ownerRole||chatId!==ownerChat||selected!==id)return;
      detailTimer=null;detailPending=false;const current=find();
      if(!current||current.scope!==scope){announce('This memory is no longer available.');goList();return;}
      const slot=root().querySelector('[data-sm-detail-body]');
      if(slot){slot.innerHTML=detailBody(current);slot.setAttribute('aria-busy','false');const actions=root().querySelector('[data-sm-detail-actions]');if(actions)actions.innerHTML=detailActions(current);root().querySelector('[data-sm-detail-status]').textContent='Memory ready.';}
      else render();
    },DETAIL_PREVIEW_DELAY);
  }
  // Escaped, deliberately small document grammar: paragraphs, ## headings and dash lists. No HTML or links execute.
  function documentBody(text){
    const parts=[];let paragraph=[],bullets=[];
    const flush=()=>{if(paragraph.length){parts.push('<p>'+paragraph.map(esc).join('<br>')+'</p>');paragraph=[];}if(bullets.length){parts.push('<ul>'+bullets.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul>');bullets=[];}};
    for(const line of String(text).split('\n')){if(!line.trim()){flush();continue;}if(line.startsWith('## ')){flush();parts.push('<h3>'+esc(line.slice(3))+'</h3>');}else if(line.startsWith('- ')){if(paragraph.length)flush();bullets.push(line.slice(2));}else{if(bullets.length)flush();paragraph.push(line);}}
    flush();return parts.join('');
  }
  function loadingBook(){
    const frames=['M24 14 C30 10 36 8 42 10 L42 39 C35 37 29 40 24 44 Z','M24 14 C29 7 33 4 36 5 L36 34 C30 34 27 39 24 44 Z','M24 14 C24 8 24 3 24 3 L24 33 C24 36 24 41 24 44 Z','M24 14 C19 7 15 4 12 5 L12 34 C18 34 21 39 24 44 Z','M24 14 C18 10 12 8 6 10 L6 39 C13 37 19 40 24 44 Z'];
    return `<div class="sm-book-stage" aria-hidden="true"><svg class="sm-book" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-reference="user-supplied-memory-codex-video"><path d="M24 14 C18 10 12 8 6 10 L6 39 C13 37 19 40 24 44 C29 40 35 37 42 39 L42 10 C36 8 30 10 24 14 V44"/>${[0,.28,.56].map(delay=>`<path class="sm-book-page" opacity="0" d="${frames[0]}"><animate attributeName="d" values="${frames.join(';')};${frames[4]}" keyTimes="0;.055;.11;.165;.22;1" dur="1.4s" begin="${delay}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.02;.2;.23;1" dur="1.4s" begin="${delay}s" repeatCount="indefinite"/></path>`).join('')}</svg><span>Preparing memory</span></div>`;
  }
  let importController=null,importGeneration=0;
  function cancelImport(){
    importGeneration++;importController?.abort();importController=null;
    if(editing?._upload?.state==='reading')editing._upload={...editing._upload,state:'error',error:'Reading cancelled. Choose the file again.'};
  }
  function validDraft(){return !!editing?.title?.trim()&&!!editing?.text?.trim()&&editing.text.length<=MAX_TEXT&&editing._upload?.state!=='reading';}
  const editDrafts=new Map();let savedPolicyDraft=null;
  function stashDraft(){cancelImport();if(editing)editDrafts.set(scope,{...editing});if(scope==='policy'&&policyDraft)savedPolicyDraft={...policyDraft};}
  function restoreDraft(){editing=(scope==='personal'||role==='admin')?editDrafts.get(scope)||null:null;if(scope==='policy')policyDraft=savedPolicyDraft?{...savedPolicyDraft}:null;}
  const icons={"memory": "<svg aria-hidden=\"true\" data-central-source=\"archive-1\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M20 8V20H4V8\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M3 4H21V8H3V4Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M10 12H14\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", "person": "<svg aria-hidden=\"true\" data-central-source=\"filters/person\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M15.5 6.5C15.5 8.433 13.933 10 12 10C10.067 10 8.5 8.433 8.5 6.5C8.5 4.567 10.067 3 12 3C13.933 3 15.5 4.567 15.5 6.5Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path d=\"M12 13C7.8098 13 4.86894 16.0754 4.5 20H19.5C19.1311 16.0754 16.1902 13 12 13Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n</svg>", "organisation": "<svg aria-hidden=\"true\" data-central-source=\"buildings\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M10 9H8\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M8 13H10\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M22 19H2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-miterlimit=\"16\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M20 19V8H14\" stroke=\"currentColor\" stroke-width=\"2\" stroke-miterlimit=\"16\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M14 19V4H4V19\" stroke=\"currentColor\" stroke-width=\"2\" stroke-miterlimit=\"16\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", "policy": "<svg aria-hidden=\"true\" data-central-source=\"settings-gear-1\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M20 7.49995L12 3L4 7.49992V16.5002L12 20.9999L20 16.4999V7.49995Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\" stroke-linejoin=\"round\"/>\n<path d=\"M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\" stroke-linejoin=\"round\"/>\n</svg>", "lock": "<svg aria-hidden=\"true\" data-central-source=\"lock\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\">\n  <rect x=\"5\" y=\"10\" width=\"14\" height=\"10\" rx=\"0\" fill=\"none\" stroke=\"#606978\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n  <path d=\"M8 10V7a4 4 0 0 1 8 0v3\" fill=\"none\" stroke=\"#606978\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", "search": "<svg aria-hidden=\"true\" data-central-source=\"magnifying-glass\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M11 18C14.866 18 18 14.866 18 11C18 7.13401 14.866 4 11 4C7.13401 4 4 7.13401 4 11C4 14.866 7.13401 18 11 18Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n<path d=\"M20 20L16.05 16.05\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n</svg>", "plus": "<svg aria-hidden=\"true\" data-central-source=\"plus\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n  <path d=\"M12 5V19\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n  <path d=\"M5 12H19\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", "close": "<svg aria-hidden=\"true\" data-central-source=\"cross-medium\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n</svg>", "back": "<svg aria-hidden=\"true\" data-central-source=\"chevron-left\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M15 20L7 12L15 4\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", "next": "<svg aria-hidden=\"true\" data-central-source=\"chevron-right\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M9 4L17 12L9 20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", "trash": "<svg aria-hidden=\"true\" data-central-source=\"trash-can\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M5 6.5L6 21H18L19 6.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M10 11V16\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M14 11V16\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M3.5 6H20.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M8.07092 5.74621C8.42348 3.89745 10.0485 2.5 12 2.5C13.9515 2.5 15.5765 3.89745 15.9291 5.74621\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", "chat": "<svg aria-hidden=\"true\" data-central-source=\"filters/email\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M21 5H22C22 4.44772 21.5523 4 21 4V5ZM21 19V20C21.5523 20 22 19.5523 22 19H21ZM3 5V4C2.44772 4 2 4.44772 2 5H3ZM3 19H2C2 19.5523 2.44772 20 3 20V19ZM21 5H20V19H21H22V5H21ZM3 5V6H21V5V4H3V5ZM3 19H4V5H3H2V19H3ZM21 19V18H3V19V20H21V19Z\" fill=\"currentColor\"/>\n<path d=\"M21 5.63635L12 13L3 5.63635\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n</svg>"};
  Object.assign(icons,{"pencil": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-pencil\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/><path d=\"m15 5 4 4\"/></svg>", "pause": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-pause\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"14\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/><rect x=\"5\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\"/></svg>", "play": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-play\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\"/></svg>"});
  icons.memory="<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-brain\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 18V5\"/><path d=\"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4\"/><path d=\"M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5\"/><path d=\"M17.997 5.125a4 4 0 0 1 2.526 5.77\"/><path d=\"M18 18a4 4 0 0 0 2-7.464\"/><path d=\"M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517\"/><path d=\"M6 18a4 4 0 0 1-2-7.464\"/><path d=\"M6.003 5.125a4 4 0 0 0-2.526 5.77\"/></svg>";
  Object.assign(icons,{"file": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-file-text\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/></svg>", "attach": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-paperclip\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551\"/></svg>"});
  const icon=name=>icons[name]||icons.memory;
  const tile=(name,cls="")=>`<span class="sm-icon-tile ${cls}">${icon(name)}</span>`;
  const btn=(action,label,cls='',extra='')=>`<button type="button" class="sm-button ${cls}" data-sm="${action}" ${extra}>${label}</button>`;
  const root=()=>dialog;
  const state=()=>store.read();
  const find=()=>state().items.find(x=>x.id===selected);
  const canEdit=item=>item.scope==='personal'||role==='admin';
  const date=value=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value));
  const focus=selector=>root().querySelector(selector)?.focus({preventScroll:true});
  const announce=text=>{notice=text;error='';};
  function commit(fn,message){try{fn();announce(message);document.dispatchEvent(new CustomEvent('savant-memory-change'));return true;}catch(e){error=e.message;notice='';return false;}}
  function clearView(){cancelDetail();cancelImport();selected=null;editing=null;confirmDelete=false;query='';filter='All';notice='';error='';policyDraft=null;}
  // Retain the public alias for callers; Memory never occupies the chat surface.
  function openChat(prefill){return openSettings(prefill);}
  function openSettings(prefill){
    if(!mode){window.SavantDestinations?.close();trigger=document.activeElement;chatId=window.SavantChat?.getCurrent()?.id;}
    else stashDraft();
    clearView();scope='personal';mode='settings';restoreDraft();
    if(typeof prefill==='string'&&prefill)editing={title:prefill.slice(0,80),text:prefill,source:'Saved from chat'};
    render();if(!dialog.open)dialog.showModal();focus(editing?'[name="title"]':'#sm-heading');
  }
  function close(restore=true){
    if(!mode)return;cancelDetail();stashDraft();dialog.close();mode='';clearView();
    if(restore){if(trigger?.isConnected&&!dialog.contains(trigger)&&!trigger.closest('[hidden]')&&!trigger.closest('[inert]'))trigger.focus({preventScroll:true});else window.SavantComposer?.focus();}
  }
  function closeAll(){close(false);}
  const toggle=(action,label,on,description)=>`<div class="sm-setting-row">${tile(action==='personal-use'?'person':'policy')}<div class="sm-setting-copy"><strong>${label}</strong><p>${description}</p></div>${btn(action,'<span></span>','sm-switch',`role="switch" aria-label="${label}" aria-checked="${on}"`)}</div>`;
  const statusBadge=item=>`<span class="sm-badge ${store.status(item)==='In use'?'active':store.status(item)==='Excluded by age'?'aged':''}"><i></i>${store.status(item)}</span>`;
  function list(){
    const s=state(),all=s.items.filter(x=>x.scope===scope),matches=(x,f)=>f==='All'||store.status(x)===f||f==='Paused'&&store.status(x)==='Personal memory paused';
    const items=all.filter(x=>(!query||[x.title,x.text].join(' ').toLowerCase().includes(query.toLowerCase()))&&matches(x,filter));
    const personal=scope==='personal',editable=personal||role==='admin';
    return `<div class="sm-heading-row"><div><div class="sm-section-kicker">${icon(personal?'lock':'organisation')}${personal?'PRIVATE TO YOU':'WORKSPACE CONTEXT'}</div><h2 id="sm-heading" tabindex="-1">${personal?'My memory':'Organisation memory'}</h2><p>${personal?'Make Savant work the way you do.':'A shared foundation for every conversation.'}</p></div>${editable?btn('add',icon('plus')+'Add memory','primary'):''}</div>
      ${personal?toggle('personal-use','Use personal memory',s.personalEnabled,'Apply your preferences and context to future requests.'):`<div class="sm-scope-note">${tile(editable?'organisation':'lock')}<div><strong>${editable?'Shared across your organisation':'Managed by your organisation'}</strong><p>${editable?'Updates apply to everyone’s future requests.':'You can view these memories. Only admins can make changes.'}</p></div><span class="sm-badge">${editable?'Admin access':'Read only'}</span></div>`}
      <div class="sm-toolbar"><div class="sm-filters" role="group" aria-label="Filter memories">${['All','In use','Paused',...(personal?[]:['Excluded by age'])].map(x=>btn('filter',`${x}<span class="sm-count">${all.filter(i=>matches(i,x)).length}</span>`,'quiet',`data-filter="${x}" aria-label="${x}" aria-description="${all.filter(i=>matches(i,x)).length} memories" aria-pressed="${filter===x}"`)).join('')}</div><label class="sm-search">${icon('search')}<input type="search" placeholder="Search memories…" aria-label="Search memories" value="${esc(query)}"></label></div>
      <div class="sm-list"><div class="sm-list-head" aria-hidden="true"><span>Memory</span><span>Last updated</span><span>Status</span><span></span></div>${items.map(x=>`<button type="button" class="sm-item" data-sm="detail" data-id="${esc(x.id)}" aria-label="Open ${esc(x.title)}, ${store.status(x)}"><span class="sm-item-main">${tile('memory',personal?'':'shared')}<span class="sm-item-copy"><strong>${esc(x.title)}</strong><span class="sm-excerpt">${esc(x.text.split(/\n\s*\n/)[0].replace(/^## /,'').slice(0,220))}</span><span class="sm-source">${esc(x.source)}</span></span></span><span class="sm-meta">${date(x.updatedAt)}</span><span class="sm-item-status">${statusBadge(x)}</span><span class="sm-row-chevron">${icon('next')}</span></button>`).join('')||`<div class="sm-empty">${tile('memory')}<h3>${query||filter!=='All'?'No matching memories':'A little context goes a long way'}</h3><p>${query||filter!=='All'?'Try another search or filter.':personal?'Save a preference you would like Savant to remember.':'Organisation context will appear here when an admin adds it.'}</p>${query||filter!=='All'?btn('clear-search','Clear search and filters','quiet'):''}</div>`}</div>
      <div class="sm-list-footer"><span>${items.length} of ${all.length} memories</span><span>${icon(personal?'lock':'organisation')}${personal?'Only you can manage these':'Visible to everyone in your organisation'}</span></div>${personal&&!s.personalEnabled?'<p class="sm-callout">Personal memory is paused. Organisation memory still applies.</p>':''}`;
  }
  function detail(){
    const item=find();if(!item){cancelDetail();selected=null;return list();}
    if(confirmDelete)return `<div class="sm-detail">${btn('cancel-delete','Back','quiet')}<h2 id="sm-heading" tabindex="-1">Delete this memory?</h2><p>“${esc(item.title)}” will be removed from saved memory${scope==='organisation'?' for your organisation':''}.</p><p>Future requests will not use it. Source conversations and earlier answers stay unchanged.</p><div class="sm-actions">${btn('cancel-delete','Cancel')}${btn('confirm-delete','Delete memory','danger')}</div></div>`;
    return `<div class="sm-detail"><div class="sm-detail-top">${btn('list',icon('back'),'sm-detail-back','aria-label="Back to memories" data-tooltip="Back to memories"')}<div class="sm-detail-identity"><h2 id="sm-heading" tabindex="-1">${esc(item.title)}</h2><span class="sm-detail-scope">${scope==='personal'?'Personal · Only you':'Organisation · Shared context'}</span></div><div class="sm-actions sm-detail-tools" role="group" aria-label="Memory actions" data-sm-detail-actions>${detailActions(item,detailPending)}</div></div><span class="sm-sr" role="status" data-sm-detail-status>${detailPending?'Preparing memory…':''}</span><div class="sm-detail-body" data-sm-detail-body aria-busy="${detailPending}">${detailPending?loadingBook():detailBody(item)}</div></div>`;
  }
  function detailActions(item,pending=false){
    if(!canEdit(item))return '';
    const action=(name,glyph,label,extra='')=>btn(name,icon(glyph),'sm-detail-action '+extra,`aria-label="${label}" data-tooltip="${label}" ${pending?'disabled':''}`);
    return action('edit','pencil','Edit memory')+action('pause',item.paused?'play':'pause',item.paused?'Resume use':'Pause use')+action('delete','trash','Delete','danger-text');
  }
  function detailBody(item){return `<article class="sm-memory-document" aria-label="Memory description">${documentBody(item.text)}</article><dl><div><dt>Status</dt><dd>${statusBadge(item)}</dd></div><div><dt>Source</dt><dd>${esc(item.sourceFile?.name||item.source)}</dd></div><div><dt>Last updated</dt><dd>${date(item.updatedAt)}</dd></div><div><dt>Updated by</dt><dd>${esc(item.editor)}</dd></div></dl>${store.status(item)==='Excluded by age'?'<p class="sm-callout">This memory is retained but excluded by your organisation’s age policy. Correcting its content updates its age.</p>':''}${canEdit(item)?'':'<p class="sm-readonly">Only admins can change this memory.</p>'}`;}
  function uploadMarkup(){
    if(editing.id)return '';
    const file=editing._upload,reading=file?.state==='reading',ready=file?.state==='ready';
    const label=reading?'Reading file…':ready?'Text imported':file?.error||'PDF, DOCX, TXT, MD · Up to 10 MB';
    return `<div class="sm-upload ${file?.state==='error'?'has-error':''}" data-sm-drop aria-busy="${reading}">${tile(file?'file':'attach')}<div class="sm-upload-copy"><strong>${file?esc(file.name):'Add from a file'}</strong><span role="${file?.state==='error'?'alert':'status'}">${esc(label)}</span></div>${file?btn('remove-file',icon('close'),'quiet sm-close',`aria-label="${reading?'Cancel file import':'Remove imported file'}" title="${reading?'Cancel file import':'Remove imported file'}"`):btn('upload','Upload file')}<input type="file" hidden data-sm-file accept=".pdf,.docx,.txt,.md" aria-label="Upload memory file"></div>`;
  }
  function form(){
    const reading=editing._upload?.state==='reading';
    return `<form class="sm-form"><header class="sm-form-heading">${btn('cancel-edit',icon('back'),'sm-detail-back','aria-label="Back to memories" data-tooltip="Back to memories"')}<div><h2 id="sm-heading" tabindex="-1">${editing.id?'Edit memory':'Add memory'}</h2><span class="sm-detail-scope">${scope==='personal'?'Personal · Only you':'Organisation · Shared context'}</span></div></header><label>Title<input name="title" maxlength="80" required value="${esc(editing.title)}" autocomplete="off" placeholder="e.g. Writing style" ${reading?'disabled':''}></label>${uploadMarkup()}<label>What should Savant remember?<textarea name="text" rows="5" required placeholder="Add preferences, context or instructions…" ${reading?'disabled':''}>${esc(editing.text)}</textarea></label><div class="sm-form-meta" data-sm-length ${editing.text.length>MAX_TEXT?'role="alert"':''}>${draftLength()}</div><div class="sm-actions">${btn('cancel-edit','Cancel')}<button type="submit" class="sm-button primary" ${validDraft()?'':'disabled'}>Save memory</button></div></form>`;
  }
  function draftLength(){return editing.text.length>MAX_TEXT?`Shorten this memory by ${(editing.text.length-MAX_TEXT).toLocaleString()} characters to save.`:`${editing.text.length.toLocaleString()} / ${MAX_TEXT.toLocaleString()}`;}
  async function importFile(file){
    if(!editing||editing.id||(scope!=='personal'&&role!=='admin'))return;
    cancelImport();const draft=editing,ownerMode=mode,ownerScope=scope,ownerRole=role,ownerChat=chatId,token=importGeneration;
    const controller=new AbortController();importController=controller;
    const baseText=draft.text,baseTitle=draft.title;
    draft._upload={name:file.name,state:'reading',baseText,baseTitle};notice='';error='';render();focus('[data-sm="remove-file"]');
    const current=()=>token===importGeneration&&editing===draft&&mode===ownerMode&&scope===ownerScope&&role===ownerRole&&chatId===ownerChat;
    try{
      const result=await window.SavantMemoryImport.read(file,{signal:controller.signal});if(!current())return;
      draft.text=baseText.trim()?baseText+'\n\n'+result.text:result.text;
      if(!baseTitle.trim())draft.title=result.title;
      draft.sourceFile={name:result.name,size:result.size,type:result.type};
      draft._upload={name:result.name,state:'ready',baseText,baseTitle,appliedText:draft.text,appliedTitle:draft.title};
      render();focus('[name="text"]');
    }catch(e){if(!current())return;draft._upload={name:file.name,state:'error',error:e.message||'This file could not be read. Try another file.'};render();focus('[data-sm="remove-file"]');}
    finally{if(current())importController=null;}
  }
  function fileChange(event){
    if(!event.target.matches?.('[data-sm-file]')||event.target!==root().querySelector('[data-sm-file]'))return;
    const file=event.target.files?.[0];if(file)importFile(file);
  }
  function fileDrop(event){
    if(!event.target.closest?.('[data-sm-drop]'))return;event.preventDefault();
    if(!editing||editing.id||editing._upload)return;
    if(event.dataTransfer?.files?.length!==1){error='Choose one file for each memory.';render();return;}
    importFile(event.dataTransfer.files[0]);
  }

  function policy(){
    if(role!=='admin')return '<h2 id="sm-heading" tabindex="-1">Admin access required</h2><p>Only admins can manage organisation memory policy.</p>';
    policyDraft??=savedPolicyDraft?{...savedPolicyDraft}:{...state().policy};const p=policyDraft,saved=JSON.stringify(p)===JSON.stringify(state().policy),affected=p.enabled?store.affected(p):0;
    return `<div class="sm-heading-row"><div><div class="sm-section-kicker">${icon('organisation')}WORKSPACE CONTROLS</div><h2 id="sm-heading" tabindex="-1">Memory policy</h2><p>Keep shared context current. Keep control of what Savant uses.</p></div><span class="sm-badge">Admin only</span></div><section class="sm-policy-group">${toggle('policy-use','Exclude older memories',p.enabled,'Stop using organisation context after a set period.')}<div class="sm-policy-body"><fieldset class="sm-age"><legend>Memory age limit</legend>${[3,6,12,24].map(x=>`<label><input type="radio" name="age" value="${x}" ${p.months===x?'checked':''} ${!p.enabled?'disabled':''}><span><b>${x}</b> months</span></label>`).join('')}</fieldset><p class="sm-footnote">Age is measured from creation or the last content update. Reading or pausing a memory does not reset it.</p></div></section><section class="sm-policy-preview"><div class="sm-impact-icon">${icon('memory')}</div><div><span class="sm-section-kicker">${saved?'CURRENT IMPACT':'PREVIEW OF CHANGES'}</span><h3>${p.enabled?`${affected} ${affected===1?'memory':'memories'} ${saved?(affected===1?'is':'are'):'will be'} excluded`:'No age limit'}</h3><p>${p.enabled?'Older memories stay saved and visible, but are not used in future requests.':'All unpaused organisation memories remain eligible for future requests.'}</p></div></section><div class="sm-policy-assurance">${icon('lock')}<div><strong>Your personal memory is unaffected</strong><p>This policy only applies to organisation memory. Earlier answers stay unchanged.</p></div></div><div class="sm-actions sm-policy-actions"><span>${saved?'All changes saved':'Unsaved changes'}</span>${btn('policy-reset','Cancel')}${btn('policy-save','Save policy','primary',saved?'disabled':'')}</div>`;
  }
  function render(){
    const content=editing?form():selected?detail():scope==='policy'?policy():list();
    const alert=error||store.loadError();
    const body=`<div class="sm-content">${alert?`<div class="sm-alert" role="alert">${esc(alert)}</div>`:''}${notice?`<div class="sm-notice" role="status">${esc(notice)}</div>`:''}${content}</div>`;
    dialog.innerHTML=`<header class="sm-settings-header"><div class="sm-product-title">${tile('memory','hero')}<h1 id="sm-settings-title">Savant Memory</h1></div>${btn('close',icon('close'),'quiet sm-close','aria-label="Close"')}</header><div class="sm-settings-layout"><nav class="sm-sidebar" aria-label="Memory settings"><span class="sm-eyebrow">PERSONAL</span>${btn('scope',tile('person')+'<span>My memory</span>','quiet',`data-scope="personal" ${scope==='personal'?'aria-current="page"':''}`)}<span class="sm-eyebrow sm-workspace-label">WORKSPACE</span>${[['organisation','Organisation memory','organisation'],...(role==='admin'?[['policy','Memory policy','policy']]:[])].map(([key,label,glyph])=>btn('scope',tile(glyph)+`<span>${label}</span>`,'quiet',`data-scope="${key}" ${scope===key?'aria-current="page"':''}`)).join('')}<div class="sm-sidebar-note">${icon('lock')}<strong>You control what’s remembered</strong><p>Review, update or remove saved context at any time.</p></div></nav>${body}</div><footer class="sm-preview"><span>${icon('memory')}Local preview</span><div role="group" aria-label="Preview role"><span>View as</span>${['user','admin'].map(x=>btn('role',x==='user'?'User':'Admin','quiet',`data-role="${x}" aria-pressed="${role===x}"`)).join('')}</div><div role="group" aria-label="Preview memory theme"><span>Theme</span>${['light','dark'].map(x=>btn('theme',x==='light'?'Light':'Dark','quiet',`data-theme="${x}" aria-pressed="${memoryTheme===x}"`)).join('')}</div></footer>`;

  }

  function goList(){cancelDetail();cancelImport();const previous=selected;selected=null;editing=null;confirmDelete=false;render();const target=previous&&root().querySelector(`[data-id="${CSS.escape(previous)}"]`);(target||root().querySelector('#sm-heading'))?.focus({preventScroll:true});}
  function click(event){
    const target=event.target.closest('[data-sm]');if(!target)return;const a=target.dataset.sm;
    if(a==='close')return close();if(a==='settings')return openSettings();
    if(a==='theme'){memoryTheme=target.dataset.theme;dialog.dataset.theme=memoryTheme;render();focus(`[data-sm="theme"][data-theme="${target.dataset.theme}"]`);return;}
    if(a==='role'){stashDraft();role=target.dataset.role;scope='personal';clearView();restoreDraft();render();focus(`[data-role="${role}"]`);return;}
    if(a==='scope'){stashDraft();scope=target.dataset.scope;clearView();restoreDraft();render();focus('#sm-heading');return;}
    if(a==='detail')return openDetail(target.dataset.id);
    if(detailPending&&['edit','pause','delete','confirm-delete'].includes(a))return;
    if(a==='upload'){if(editing&&!editing.id&&!editing._upload)root().querySelector('[data-sm-file]')?.click();return;}
    if(a==='remove-file'){cancelImport();const file=editing?._upload;if(!file)return;if(file.state==='ready'){if(editing.text===file.appliedText)editing.text=file.baseText;else notice='File removed. Your edited text has been kept.';if(editing.title===file.appliedTitle)editing.title=file.baseTitle;}delete editing._upload;delete editing.sourceFile;render();focus('[data-sm="upload"]');return;}
    if(a==='add'||a==='edit'){if(scope!=='personal'&&role!=='admin')return;editing=a==='edit'?{...find()}:{title:'',text:''};notice='';error='';render();focus('input[name="title"]');return;}
    if(a==='cancel-edit'){editDrafts.delete(scope);notice='';error='';return goList();}if(a==='list')return goList();
    if(a==='delete'){confirmDelete=true;notice='';render();focus('.sm-actions [data-sm="cancel-delete"]');return;}
    if(a==='cancel-delete'){confirmDelete=false;render();focus('[data-sm="delete"]');return;}
    if(a==='confirm-delete'){if(commit(()=>store.change(selected,'delete',role),'Memory deleted. Earlier conversations are unchanged.'))goList();else{render();focus('.sm-alert');}return;}
    if(a==='pause'){commit(()=>store.change(selected,'pause',role),find()?.paused?'Memory resumed.':'Memory paused for future requests.');render();focus('[data-sm="pause"]');return;}
    if(a==='personal-use'){commit(()=>store.setPersonal(!state().personalEnabled),state().personalEnabled?'Personal memory paused. Organisation memory still applies.':'Personal memory resumed.');render();focus('[data-sm="personal-use"]');return;}
    if(a==='filter'){filter=target.dataset.filter;render();focus(`[data-filter="${filter}"]`);return;}
    if(a==='clear-search'){query='';filter='All';render();focus('[type="search"]');return;}
    if(a==='policy-use'){policyDraft.enabled=!policyDraft.enabled;notice='';render();focus('[data-sm="policy-use"]');return;}
    if(a==='policy-reset'){savedPolicyDraft=null;policyDraft={...state().policy};render();focus('[data-sm="policy-use"]');return;}
    if(a==='policy-save'){if(commit(()=>store.setPolicy(policyDraft,role),'Policy saved. Future requests use the updated policy.'))savedPolicyDraft=null;render();focus('#sm-heading');}
  }
  function input(event){const el=event.target;if(el.type==='search'){const position=el.selectionStart;query=el.value;render();const next=root().querySelector('[type="search"]');next.focus();try{next.setSelectionRange(position,position);}catch{}return;}if(editing&&['title','text'].includes(el.name)){if(editing._upload?.state==='reading')return;editing[el.name]=el.value;root().querySelector('[type="submit"]').disabled=!validDraft();const counter=root().querySelector('[data-sm-length]');if(counter){counter.textContent=draftLength();counter.setAttribute('role',editing.text.length>MAX_TEXT?'alert':'status');}}if(el.name==='age'){policyDraft.months=Number(el.value);notice='';render();focus(`[name="age"][value="${el.value}"]`);}}
  function submit(event){if(!event.target.matches('.sm-form'))return;event.preventDefault();if(!validDraft())return;if(commit(()=>store.save({...editing,scope},role),'Memory saved. Available for future requests.')){editDrafts.delete(scope);query='';filter='All';goList();}else{render();focus('[name="text"]');}}
  function escape(event){if(event.key!=='Escape')return;event.preventDefault();event.stopPropagation();if(confirmDelete){confirmDelete=false;render();focus('[data-sm="delete"]');}else if(editing){editDrafts.delete(scope);notice='';error='';goList();}else if(selected)goList();else close();}
  [dialog].forEach(el=>{el.addEventListener('click',click);el.addEventListener('input',input);el.addEventListener('change',fileChange);el.addEventListener('drop',fileDrop);el.addEventListener('dragover',e=>{if(e.target.closest?.('[data-sm-drop]'))e.preventDefault();});el.addEventListener('submit',submit);el.addEventListener('keydown',escape);});
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const items=[...dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));
    const first=items[0],last=items[items.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  });
  document.querySelector('#topbar-component')?.addEventListener('savant-chat-render',e=>{if(mode&&chatId&&e.detail?.chat?.id!==chatId)closeAll();});
  window.addEventListener('hashchange',closeAll);
  window.addEventListener('pagehide',closeAll);
  window.addEventListener('storage',e=>{if(e.key!==SavantMemoryModel.KEY||!mode)return;if(editing){error='Memory changed in another tab. Your draft is kept; saving checks for conflicts.';}render();});
  function handleRequest(message){
    const text=String(message.text||'').trim(),remember=/^(?:please\s+)?remember(?:\s+that)?\s+(.+)$/is.exec(text);
    if(remember){const id=window.SavantChat?.getCurrent()?.id;window.SavantChat?.append({id:crypto.randomUUID(),role:'assistant',text:'Review this personal memory before saving it.'});queueMicrotask(()=>{if(window.SavantChat?.getCurrent()?.id===id)openSettings(remember[1]);});return true;}
    if(/^(?:what (?:do you remember|memories? (?:will|would) you use)|show (?:me )?(?:my )?(?:active )?memor(?:y|ies))(?:[?.!])?$/i.test(text)){
      const snapshot=message.memorySnapshot||store.snapshot();window.SavantChat?.append({id:crypto.randomUUID(),role:'assistant',text:snapshot.unavailable?'Saved memory could not be loaded. Open Memory and refresh to retry.':snapshot.items.length?'Eligible saved memory for this request:\n\n'+snapshot.items.map(x=>`${x.title} (${x.scope}): ${x.text}`).join('\n\n'):'No saved memories are eligible for this request.',memorySnapshot:snapshot});return true;
    }return false;
  }
  window.addEventListener('message',e=>{const scene=document.querySelector('iframe.panel-search-context');if(e.origin===location.origin&&e.source===scene?.contentWindow&&e.data?.type==='savant-memory-settings')openSettings();});
  window.SavantMemory={openChat,openSettings,close:closeAll,snapshot:()=>store.snapshot(),getMemories:()=>state().items.filter(x=>x.scope==='personal'),handleRequest};
  if(new URLSearchParams(location.search).get('memory')==='settings')openSettings();
})();
