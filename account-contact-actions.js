/* Account contact actions share the existing modal and segment picker anatomy. */
(() => {
 const mailIcon='<svg class="ic" data-lucide="mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></svg>';
 // Slack's four-color mark, matching the existing Settings provider asset.
 const slackIcon='<svg class="ic aca-slack-logo" viewBox="0 0 400 400" fill="none" stroke="none" aria-hidden="true"><g fill="#36C5F0"><rect y="106.5" width="187" height="81" rx="40.5"/><path d="M187 81h-40.5A40.5 40.5 0 1 1 187 40.5Z"/></g><g fill="#2EB67D"><rect x="212.5" width="81" height="187" rx="40.5"/><path d="M319 187v-40.5a40.5 40.5 0 1 1 40.5 40.5Z"/></g><g fill="#ECB22E"><rect x="213" y="212.5" width="187" height="81" rx="40.5"/><path d="M213 319h40.5a40.5 40.5 0 1 1-40.5 40.5Z"/></g><g fill="#E01E5A"><rect x="106.5" y="213" width="81" height="187" rx="40.5"/><path d="M81 213v40.5A40.5 40.5 0 1 1 40.5 213Z"/></g></svg>';
 const channelIcon=c=>c==='Email'?mailIcon:c==='LinkedIn'?ic('li','ic'):slackIcon;
 const selected={contacts:new Set(),relationship:new Set()};
 const arg=v=>esc(JSON.stringify(v));
 const people=scope=>scope==='relationship'?paperAIRelFiltered():paperAIApplyContactFiltersTo(PAI_CONTACTS);
 const checked=scope=>{const names=new Set(people(scope).map(p=>p.name));for(const n of selected[scope])if(!names.has(n))selected[scope].delete(n);return selected[scope];};
 const checkMark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
 const mixedMark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>';
 const box=(scope,name)=>`<span class="aca-check"><button type="button" class="cbox ${checked(scope).has(name)?'on':''}" role="checkbox" aria-label="Select ${esc(name)}" aria-checked="${checked(scope).has(name)}" onclick="AccountContactActions.toggle('${scope}',${arg(name)})">${checked(scope).has(name)?checkMark:''}</button></span>`;
 function toolbar(scope){const list=people(scope),set=checked(scope),all=list.length&&list.every(p=>set.has(p.name)),partial=set.size&&!all;return `<div class="aca-toolbar"><span class="aca-check"><button type="button" class="cbox ${all?'on':partial?'part':''}" role="checkbox" aria-label="${all?'Deselect all contacts':'Select all contacts'}" aria-checked="${all?'true':partial?'mixed':'false'}" ${list.length?'':'disabled'} onclick="AccountContactActions.all('${scope}')">${all?checkMark:partial?mixedMark:''}</button><span role="status">${set.size?`${set.size} contact${set.size===1?'':'s'} selected`:'Select all contacts'}</span></span>${set.size?`<div class="aca-bulk-actions"><button class="btn ghost sm" onclick="AccountContactActions.segment('${scope}')">${ic('folder','ic sm')} Add to segment</button><button class="btn ghost sm" onclick="AccountContactActions.message('${scope}')">${ic('mail','ic sm')} Message</button><button class="btn ghost sm" onclick="AccountContactActions.clear('${scope}')">Clear</button></div>`:''}</div>`;}
 const card=paperAIContactCard;
 paperAIContactCard=function(p){const root=document.createElement('div');root.innerHTML=card(p);const avatar=root.querySelector('.pai-avatar');if(avatar){const identity=document.createElement('div');identity.className='aca-contact-identity';avatar.before(identity);identity.innerHTML=box('contacts',p.name);identity.append(avatar);}return root.innerHTML;};
 const relCard=paperAIRelCard;
 paperAIRelCard=function(p){const root=document.createElement('div');root.innerHTML=relCard(p);root.firstElementChild.insertAdjacentHTML('afterbegin',box('relationship',p.name));return root.innerHTML;};
 const cards=paperAICardsMarkup;
 paperAICardsMarkup=function(){return toolbar('contacts')+cards();};
 const relResults=paperAIRelResults;
 paperAIRelResults=function(){const root=document.createElement('div');root.innerHTML=relResults();root.firstElementChild.insertAdjacentHTML('afterbegin',toolbar('relationship'));return root.innerHTML;};
 function refresh(scope){if(scope==='relationship')paperAIRelRefresh();else paperAIRefreshContactResults();}
 function records(names){return names.map(name=>{const existing=paperAISharedSegmentContact(name);if(existing)return existing;const p=PAI_RELATIONSHIPS.find(x=>x.name===name)||paperAIOrgFilteredPeople().find(x=>x.name===name);if(!p)return null;const contact={id:_cid++,acct:'philips',name:p.name,title:p.title,seniority:p.sen||'',dept:p.dept||'',email:p.email||'',phone:p.phone||'',verified:false,photo:p.photo};CONTACTS.push(contact);return contact;}).filter(Boolean);}
 function segment(names){closePop();const list=records(names);if(list.length&&window.SproutsSegments?.ready)window.SproutsSegments.picker({kind:'people',ids:list.map(p=>p.id)});else paiToast('Segment picker is not available. Your selection is preserved.');}
 window.AccountContactActions={toggle(scope,name){const set=checked(scope);set.has(name)?set.delete(name):set.add(name);refresh(scope);},all(scope){const list=people(scope),set=checked(scope),all=list.every(p=>set.has(p.name));list.forEach(p=>all?set.delete(p.name):set.add(p.name));refresh(scope);},clear(scope){selected[scope].clear();refresh(scope);},segment(scope){segment([...checked(scope)]);},message(scope){AccountMessage.open([...checked(scope)]);}};
 paperAIAddContactToSegment=name=>segment([name]);
 const startBulk=paperAIOrgStartBulk;
 paperAIOrgStartBulk=function(mode){const names=[...PAPER_AI.orgSelectedContacts];if(names.length){if(mode==='message')AccountMessage.open(names);else segment(names);}else startBulk(mode);};

 let draft=null,previous=null,returnFocus=null;
 const storeKey=()=>`sprouts.message-draft.${JSON.stringify([draft.names,draft.target||''])}`;
 function read(){if(!draft)return;draft.message=document.getElementById('acaMessage')?.value??draft.message;draft.subject=document.getElementById('acaSubject')?.value??draft.subject;}
 function close(){read();const host=document.getElementById('overlays');if(previous){host.replaceChildren(previous);previous=null;}else closePaperAIOverlay();returnFocus?.focus?.();draft=null;}
 function render(){
  paiOpenModal({title:draft.target?'Request an introduction':'Generate message',subtitle:draft.target?`Ask ${draft.names[0]} to introduce you to ${draft.target}.`:`Draft for ${draft.names.length===1?draft.names[0]:draft.names.length+' selected contacts'}.`,icon:'mail',primary:'Save draft',primaryAction:'AccountMessage.save()',body:`<div class="pai-form aca-composer"><div class="seg" role="group" aria-label="Message channel">${['Email','LinkedIn','Slack'].map(c=>`<button type="button" aria-pressed="${draft.channel===c}" class="${draft.channel===c?'on':''}" onclick="AccountMessage.channel('${c}')">${channelIcon(c)}<span>${c}</span></button>`).join('')}</div><label class="pai-field"><span>To</span><input readonly aria-label="Message recipients" value="${esc(draft.names.join(', '))}"></label>${draft.channel==='Email'?`<label class="pai-field"><span>Subject</span><input id="acaSubject" value="${esc(draft.subject)}"></label>`:''}<label class="pai-field"><span>Message</span><textarea id="acaMessage" rows="8" required>${esc(draft.message)}</textarea></label><p class="pai-muted" role="status" id="acaMessageStatus"></p></div>`});
  const modal=document.querySelector('#overlays .modal');modal.classList.add('aca-modal');const mark=modal.querySelector('.pai-social-icon');mark.classList.add('aca-agent-mail');mark.innerHTML=mailIcon;modal.querySelectorAll('[onclick="closePaperAIOverlay()"]').forEach(el=>el.setAttribute('onclick','AccountMessage.close()'));
  modal.querySelector('.mo-foot .sp').insertAdjacentHTML('afterend',`<button class="btn ghost sm" onclick="AccountMessage.copy()">Copy for ${draft.channel}</button>`);
  requestAnimationFrame(()=>document.getElementById('acaMessage')?.focus());
 }
 window.AccountMessage={open(names,target=''){if(!names.length)return;returnFocus=document.activeElement;previous=document.createDocumentFragment();const host=document.getElementById('overlays');while(host.firstChild)previous.append(host.firstChild);draft={names,target,channel:'Email',subject:target?`Introduction to ${target} at Philips`:'A conversation about your priorities',message:target?`Hi ${names[0].split(' ')[0]},\n\nWould you be comfortable introducing me to ${target} at Philips? I’d like to learn about their current priorities and see whether a conversation would be useful.\n\nHappy to share more context. Thank you!`:`Hi ${names.length===1?names[0].split(' ')[0]:'{{first_name}}'},\n\nI’d like to learn about your team’s current priorities. Would you be open to a short conversation next week?`};try{const saved=JSON.parse(localStorage.getItem(storeKey())||'null');if(saved)Object.assign(draft,saved,{names,target});}catch{}render();},channel(channel){read();draft.channel=channel;render();},close,save(){read();if(!draft.message.trim()){document.getElementById('acaMessageStatus').textContent='Enter a message before saving.';return;}try{localStorage.setItem(storeKey(),JSON.stringify(draft));document.getElementById('acaMessageStatus').textContent='Draft saved.';}catch{document.getElementById('acaMessageStatus').textContent='Unable to save. Copy your message instead.';}},async copy(){read();try{await navigator.clipboard.writeText((draft.channel==='Email'?draft.subject+'\n\n':'')+draft.message);document.getElementById('acaMessageStatus').textContent=`Copied for ${draft.channel}.`;}catch{document.getElementById('acaMessageStatus').textContent='Copy unavailable. Select and copy the message text.';}}};
 // The contact action uses the new message journey; bulk and warm introductions
 // retain their existing composer.
 paperAIGenerateMessage=name=>{
  if(window.openAccountIntelMessageChoice)return window.openAccountIntelMessageChoice(name);
  if(window.SproutsMessageFlow?.open)return window.SproutsMessageFlow.open(name);
  return AccountMessage.open([name]);
 };
 document.addEventListener('keydown',e=>{if(!document.querySelector('.aca-modal'))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}if(e.key==='Tab'){const els=[...document.querySelectorAll('.aca-modal button,.aca-modal input,.aca-modal textarea')].filter(el=>!el.disabled&&el.getClientRects().length),first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}},true);
})();

/* Portfolio selection: bulk ownership uses the same picker as a single row. */
(() => {
 const sets={accounts:new Set(),contacts:new Set()};
 const key=p=>`${p.account||''}|${p.name}`;
 const type=()=>PAPER_AI.ai4View==='contacts'?'contacts':'accounts';
 const visible=()=>paiAI4Visible();
 const chosen=()=>((type()==='contacts'?PAI_AI4_CONTACTS:PAI_AI4_ACCOUNTS)).filter(p=>sets[type()].has(key(p)));
 const original=paperAI4RenderTable;
 const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
 const mixed='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>';
 const checkbox=(label,on,partial=false,attributes='')=>`<button type="button" class="cbox ${on?'on':partial?'part':''}" role="checkbox" aria-label="${esc(label)}" aria-checked="${on?'true':partial?'mixed':'false'}" ${attributes}>${on?check:partial?mixed:''}</button>`;
 window.SproutsCheckbox={render:checkbox};
 paperAI4RenderTable=function(){
  const focusedCheckbox=document.activeElement?.matches('#paiAI4Table [role="checkbox"]')?document.activeElement.getAttribute('aria-label'):null;
  original();const table=document.getElementById('paiAI4Table');if(!table)return;
  const list=visible(),set=sets[type()],keys=new Set((type()==='contacts'?PAI_AI4_CONTACTS:PAI_AI4_ACCOUNTS).map(key));for(const k of set)if(!keys.has(k))set.delete(k);
  table.querySelectorAll('tbody tr').forEach((row,i)=>{
   const p=list[i],cell=row.querySelector('.col-check');if(!p||!cell)return;
   row.classList.toggle('sel',set.has(key(p)));cell.innerHTML=checkbox('Select '+p.name,set.has(key(p)));cell.onclick=e=>e.stopPropagation();
   cell.querySelector('[role="checkbox"]').onclick=()=>{set.has(key(p))?set.delete(key(p)):set.add(key(p));paperAI4RenderTable();};
   if(type()==='contacts'){const email=row.querySelector('button[title="Email"]');if(email)email.onclick=()=>AccountMessage.open([p.name]);}
  });
  const head=table.querySelector('thead .col-check');if(head){
   const all=list.length>0&&list.every(p=>set.has(key(p)));
   head.innerHTML=checkbox('Select all visible '+type(),all,list.some(p=>set.has(key(p)))&&!all);
   head.querySelector('[role="checkbox"]').onclick=()=>{list.forEach(p=>all?set.delete(key(p)):set.add(key(p)));paperAI4RenderTable();};
  }
  if(focusedCheckbox)[...table.querySelectorAll('[role="checkbox"]')].find(input=>input.getAttribute('aria-label')===focusedCheckbox)?.focus({preventScroll:true});
  document.getElementById('acaPortfolioBulk')?.remove();if(!set.size)return;
  const bar=document.createElement('div');bar.id='acaPortfolioBulk';bar.className='bulkbar';
  bar.innerHTML=`<span class="cnt num" role="status">${set.size} ${type()==='contacts'?'contact':'account'}${set.size===1?'':'s'} selected</span><button type="button" class="bulk-act icon-only" onclick="AccountPortfolioActions.segment()" aria-label="Add to segment" title="Add to segment">${ic('folder','ic sm')}</button><button type="button" class="bulk-act icon-only" onclick="AccountPortfolioActions.owner(event)" aria-label="Assign owner" title="Assign owner">${ic('users','ic sm')}</button>${type()==='contacts'?`<button type="button" class="bulk-act icon-only" onclick="AccountPortfolioActions.message()" aria-label="Message" title="Message">${ic('mail','ic sm')}</button>`:`<button type="button" class="bulk-act icon-only" data-ai-refresh onclick="paiAI4OpenManualRefresh()" aria-label="Refresh intelligence" title="Refresh intelligence">${ic('refresh','ic sm')}</button><button type="button" class="bulk-act icon-only" onclick="paiAI4NotifyOwners()" aria-label="Notify owners" title="Notify owners">${ic('bell','ic sm')}</button>${chosen().some(account=>paiAI4IntelState(account)==='Paused')?`<button type="button" class="bulk-act icon-only" onclick="paiAI4ResumeAccounts()" aria-label="Resume intelligence" title="Resume">${ic('play','ic sm')}</button>`:''}`}<span class="bulk-div"></span><button type="button" class="bulk-x" onclick="AccountPortfolioActions.clear()" aria-label="Clear selection" title="Clear selection">${ic('x','ic sm')}</button>`;
  document.getElementById('content').append(bar);
 };
 window.AccountPortfolioActions={selected(view=type()){return (view==='contacts'?PAI_AI4_CONTACTS:PAI_AI4_ACCOUNTS).filter(row=>sets[view].has(key(row)));},segment(){
 const rows=chosen(),accounts=[PHILIPS_ACCOUNT,...ACCTS],mapped=rows.map(p=>{const a=accounts.find(a=>a.name.toLowerCase()===(p.account||p.name).toLowerCase());if(!a)return null;if(type()==='accounts')return a.id;let c=CONTACTS.find(c=>c.name===p.name&&c.acct===a.id);if(!c){c={...p,id:_cid++,acct:a.id,verified:false};CONTACTS.push(c);}return c.id;});
 if(mapped.some(id=>id==null)){paiToast('Some selected records are not available in the segment directory. Narrow your selection.');return;}
 if(window.SproutsSegments?.ready)window.SproutsSegments.picker({kind:type()==='contacts'?'people':'accounts',ids:mapped});
 },clear(){sets[type()].clear();paperAI4RenderTable();document.querySelector('#paiAI4Table thead [role="checkbox"]')?.focus({preventScroll:true});},message(){AccountMessage.open(chosen().map(p=>p.name));},owner(event){const names=chosen().map(p=>p.name);if(!names.length)return;paiAI4OwnerMenu(event,names[0]);document.querySelectorAll('.pop-item[onclick*="paiAI4AssignOwner"]').forEach(button=>{const originalClick=button.getAttribute('onclick');button.onclick=()=>{const owner=originalClick.match(/,'([^']+)'\)/)?.[1];if(owner)names.forEach(name=>paiAI4AssignOwner(name,owner));};});}};
 // Workspace restoration may render the portfolio before this adapter loads.
 if(document.getElementById('paiAI4Table'))paperAI4RenderTable();
})();
