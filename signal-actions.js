/* Signals use stable source titles as IDs; local edits never rewrite evidence. */
(() => {
 const key='sprouts.philips.signal-edits.v1';let changes={};try{changes=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
 const originalSignals=PAI_FINAL_SIGNALS;let active='',lastDeleted=Object.keys(changes).reverse().find(title=>changes[title].deleted)||'';
 const removalReasons=[['Incorrect','x'],['Not relevant','eyeOff'],['Outdated','clock'],['Duplicate','copy'],['Other','more']];
 const enc=s=>encodeURIComponent(s).replace(/'/g,'%27');
 const save=()=>localStorage.setItem(key,JSON.stringify(changes));
 const change=title=>changes[title]||{};
 const named=signal=>change(signal.title).name||signal.title;
 const actions=signal=>`<span class="signal-edit-actions"><button class="pai-icon-btn" aria-label="Edit ${esc(named(signal))}" onclick="event.stopPropagation();SignalActions.edit(decodeURIComponent('${enc(signal.title)}'))">${ic('edit','ic sm')}</button><button class="pai-icon-btn" aria-label="Delete ${esc(named(signal))}" onclick="event.stopPropagation();SignalActions.remove(decodeURIComponent('${enc(signal.title)}'))">${ic('trash','ic sm')}</button></span>`;
 const reviewed=updated=>{
  const value=updated.replace(/^Updated\s+/,'');
  return value.replace(/\b(\d+)d\b/g,(_,count)=>`${count} ${count==='1'?'day':'days'}`).replace(/\b(\d+)w\b/g,(_,count)=>`${count} ${count==='1'?'week':'weeks'}`).replace(/\b(\d+)mo\b/g,(_,count)=>`${count} ${count==='1'?'month':'months'}`);
 };
 function card(signal, { showImpact = true } = {}){
  const patch=change(signal.title),title=esc(named(signal)),encoded=enc(signal.title);
  const finding=esc(patch.primary||signal.primary),detail=esc(patch.detail||signal.detail);
  const impact=signal.impact.toLowerCase();
  const sourceNames=(PAI_SIGNAL_DETAILS[signal.title]?.sources||[]).map(([name])=>name).join(', ');
  return `<article class="signal-card-v2" role="button" tabindex="0" aria-label="${title} signal.${showImpact ? ' ' + esc(signal.impact) + '.' : ''} Open details" onclick="openPaperSignalDrawer(decodeURIComponent('${encoded}'))" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();this.click()}">
    <header class="signal-card-v2-top"><span class="signal-card-v2-category">${esc(signal.eyebrow)}</span>${showImpact ? `<span class="signal-card-v2-impact ${impact}">${esc(signal.impact)}</span>` : ''}</header>
    <h3>${title}</h3>
    <div class="signal-card-v2-finding"><strong>${finding}</strong><p>${detail}</p></div>
    <footer class="signal-card-v2-footer"><span class="signal-card-v2-source-meta" aria-label="${signal.sources} sources: ${esc(sourceNames)}. Reviewed ${esc(reviewed(signal.updated))}">${ic('sources','ic xs')}<strong>${signal.sources} ${signal.sources===1?'source':'sources'}</strong><span class="signal-card-v2-dot" aria-hidden="true"></span><span>Reviewed ${esc(reviewed(signal.updated))}</span></span><button type="button" class="signal-card-v2-evidence" onclick="event.stopPropagation();SignalActions.openEvidence(decodeURIComponent('${encoded}'))">View evidence ${ic('arrowR','ic xs')}</button></footer>
    <button type="button" class="signal-card-v2-more" aria-label="More actions for ${title}" aria-haspopup="menu" onclick="event.stopPropagation();SignalActions.cardMenu(event,decodeURIComponent('${encoded}'))">${ic('more','ic sm')}</button>
  </article>`;
 }
 window.paperAIFinalSignalCard=card;
 const originalV6Card=window.paiSignalV6Card;
 window.paiSignalV6Card=function(signal,...args){const root=document.createElement('div'),patch=change(signal.title);root.innerHTML=originalV6Card(signal,...args);const card=root.firstElementChild;card.querySelector('h3').textContent=named(signal);const primary=card.querySelector('.pai-signal-v6-finding strong'),copy=card.querySelector('.pai-signal-v6-finding p');if(primary&&patch.primary)primary.textContent=patch.primary;if(copy&&patch.detail)copy.textContent=patch.detail;card.querySelector('footer')?.insertAdjacentHTML('beforeend',actions(signal));card.setAttribute('onkeydown',`if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();this.click()}`);return root.innerHTML;};
 const undoMarkup=allowed=>lastDeleted&&(!allowed||allowed.includes(lastDeleted))?`<div class="signal-undo" role="status">Signal deleted.<button class="btn ghost sm" onclick="SignalActions.undo()">Undo</button></div>`:'';
 const renderSignals=paperAISignals;
 paperAISignals=function(...args){const all=PAI_FINAL_SIGNALS.slice();try{PAI_FINAL_SIGNALS.splice(0,PAI_FINAL_SIGNALS.length,...all.filter(s=>!change(s.title).deleted));return undoMarkup()+renderSignals(...args);}finally{PAI_FINAL_SIGNALS.splice(0,PAI_FINAL_SIGNALS.length,...all);}};
 const open=openPaperSignalDrawer;
 openPaperSignalDrawer=function(title){open(title);const sheet=document.querySelector('.pai-signal-detail-sheet');if(!sheet)return;const heading=sheet.querySelector('.pai-signal-detail-title'),signal=originalSignals.find(s=>s.title===heading.textContent);if(!signal)return;heading.textContent=named(signal);const patch=change(signal.title),summary=sheet.querySelector('.pai-signal-summary');if(summary&&patch.primary){summary.querySelector('h3').textContent=patch.primary;if(patch.detail)summary.querySelector('h3').insertAdjacentHTML('afterend',`<p>${esc(patch.detail)}</p>`);}
 // No signal-to-opportunity IDs are supplied in this account dataset; show the honest empty state.
 const linked=signal.relatedOpportunities||[];const related=document.createElement('section');related.className='pai-signal-doc-section signal-related';related.innerHTML=`<h3>${ic('trend','ic sm')} Related opportunities <span class="pai-badge">${linked.length}</span></h3>${linked.length?linked.map(opportunity=>`<button class="pai-deal pai-card" onclick="openPaperOpportunityDrawer(decodeURIComponent('${enc(opportunity.title)}'))"><h3>${esc(opportunity.title)}</h3><p>${esc(opportunity.stage||'')}${opportunity.value?' · '+esc(opportunity.value):''}</p></button>`).join(''):'<div class="signal-related-empty"><strong>No related opportunities</strong><p>No opportunities are linked to this signal yet.</p></div>'}`;const doc=sheet.querySelector('.pai-signal-document');doc.insertBefore(related,doc.querySelector('.pai-signal-takeaway')?.nextSibling||null);
 };
 function modal(title,body,primary,action,icon='edit'){paiOpenModal({title,icon,body:`<div class="pai-form">${body}</div>`,primary,primaryAction:action});document.querySelector('#overlays .modal').classList.add('signal-edit-modal');}
 window.SignalActions={
  isDeleted:title=>Boolean(change(title).deleted),
  undoMarkup,
  display(title){const patch=change(title);return {name:patch.name||title,primary:patch.primary||'',detail:patch.detail||''};},
  openEvidence(title){openPaperSignalDrawer(title);window.SignalDrawer?.select('evidence',true);},
  cardMenu(event,title){const encoded=enc(title);popover(event.currentTarget,`<div class="pop-head">Signal actions</div><button class="pop-item" onclick="closePop();SignalActions.edit(decodeURIComponent('${encoded}'))">${ic('edit','ic sm')} Edit signal</button><button class="pop-item" onclick="closePop();SignalActions.remove(decodeURIComponent('${encoded}'))">${ic('trash','ic sm')} Remove signal</button>`,200);},
  edit(title){active=title;const s=originalSignals.find(x=>x.title===title),c=change(title);if(!s)return;modal('Edit signal',`<label class="pai-field"><span>Signal name</span><input id="signalEditName" value="${esc(named(s))}" required></label><label class="pai-field"><span>Finding</span><textarea id="signalEditFinding" required>${esc(c.primary||s.primary)}</textarea></label><label class="pai-field"><span>Details</span><textarea id="signalEditDetails">${esc(c.detail||s.detail)}</textarea></label><p role="status" id="signalEditStatus"></p>`,'Save changes','SignalActions.commit()');},
  commit(){const name=document.getElementById('signalEditName').value.trim(),primary=document.getElementById('signalEditFinding').value.trim(),detail=document.getElementById('signalEditDetails').value.trim();if(!name||!primary){document.getElementById('signalEditStatus').textContent='Signal name and finding are required.';return;}changes[active]={...change(active),name,primary,detail};save();window.paiRecordLocalAudit?.('Signal updated',name);closePaperAIOverlay();renderPaperAIPage();paiToast('Signal updated.');},
  remove(title){active=title;const s=originalSignals.find(x=>x.title===title);if(!s)return;modal('Remove signal',`<p class="signal-remove-name">${esc(named(s))}</p><div class="signal-remove-reason pai-field"><span id="signalRemoveReasonLabel">Reason for removal</span><button type="button" id="signalRemoveReasonTrigger" class="signal-reason-trigger" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="signalRemoveReasonLabel signalRemoveReasonChoice" onclick="SignalActions.openReasonMenu(event)"><span id="signalRemoveReasonChoice">Choose reason</span>${ic('chevD','ic xs')}</button><input type="hidden" id="signalRemoveReason" value=""></div><p role="alert" id="signalRemoveStatus"></p>`,'Remove signal','SignalActions.confirmDelete()','trash');},
  openReasonMenu(event){const selected=document.getElementById('signalRemoveReason')?.value||'';popover(event.currentTarget,`<div class="signal-reason-options" role="listbox" aria-label="Reason for removal"><div class="pop-head">Reason for removal</div>${removalReasons.map(([label,glyph])=>`<button type="button" class="pop-item ${selected===label?'on':''}" role="option" aria-selected="${selected===label}" onclick="SignalActions.chooseReason('${label}')">${ic(glyph,'ic sm')}<span>${label}</span></button>`).join('')}</div>`,220);},
  chooseReason(reason){const option=removalReasons.find(([label])=>label===reason);if(!option)return;document.getElementById('signalRemoveReason').value=reason;document.getElementById('signalRemoveReasonChoice').innerHTML=`${ic(option[1],'ic sm')}<span>${option[0]}</span>`;document.getElementById('signalRemoveReasonTrigger').classList.add('has-selection');document.getElementById('signalRemoveStatus').textContent='';closePop();document.getElementById('signalRemoveReasonTrigger')?.focus({preventScroll:true});},
  confirmDelete(){const reason=document.getElementById('signalRemoveReason')?.value;if(!reason){document.getElementById('signalRemoveStatus').textContent='Choose a reason to continue.';return;}changes[active]={...change(active),deleted:true,removalReason:reason};lastDeleted=active;save();window.paiRecordLocalAudit?.('Signal removed',`${active} · ${reason}`);closePaperAIOverlay();renderPaperAIPage();},
  undo(){if(!lastDeleted)return;changes[lastDeleted]={...change(lastDeleted),deleted:false};lastDeleted='';save();renderPaperAIPage();}
 };
})();
