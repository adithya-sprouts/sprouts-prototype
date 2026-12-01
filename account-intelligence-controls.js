/* Workspace owner for single-account credit review and reversible local access. */
(() => {
  if(window.top!==window.self)return;
  const model=window.AccountIntelAccessModel;
  let dialog=null,dirty=false,pendingFocus=null;
  const account=name=>PAI_AI4_ACCOUNTS.find(record=>record.name===name);
  const surface=()=>document.getElementById('account-intelligence-surface');
  function state(name){const record=account(name);return record?{...model.describe(record,paiAI4ReadDemoCredits()),name,description:PAI_AI4_INTEL_STATES[paiAI4IntelState(record)]?.description}:null;}
  function begin(name,trigger,action){
    if(!account(name))return false;
    const frame=surface();dialog={name,trigger,action,frame,inert:frame?.inert||false};if(frame)frame.inert=true;
    return true;
  }
  const close=window.closeModal;
  window.closeModal=function(){const previous=dialog;dialog=null;if(previous)pendingFocus=previous;const result=close.apply(this,arguments);if(previous?.frame?.isConnected)previous.frame.inert=previous.inert;if(previous)restoreFocus(previous);return result;};
  const selection=window.paiAI4RefreshSelection;
  window.paiAI4RefreshSelection=()=>dialog?.action==='refresh'?[account(dialog.name)].filter(Boolean):selection();
  function changed(){
    dirty=true;const frame=surface();
    if(frame){frame.contentWindow?.IntelligenceHeaderControls?.render(frame.contentDocument.querySelector('.identity h1')?.textContent.trim());frame.contentWindow?.refreshIntelligenceAccess?.();}
    else if(document.querySelector('.pai-generic-page'))renderPaperAIGenericPage(PAPER_AI.selectedCompany);
    else {paperAI4RenderTable();dirty=false;}
  }
  function flushList(){if(dirty&&document.getElementById('paiAI4Table')){paperAI4RenderTable();dirty=false;}}
  function restoreFocus(previous){const focus=()=>{
    const root=previous?.frame?.contentDocument||document;
    const target=previous?.trigger?.isConnected&&!previous.trigger.disabled?previous.trigger:root.querySelector('[data-intel-disable]:not(:disabled),[data-intel-restore]:not(:disabled),[data-intel-refresh]:not(:disabled)');
    if(target){previous?.frame?.focus({preventScroll:true});target.focus({preventScroll:true});}
  };setTimeout(focus,0);setTimeout(()=>{const root=previous?.frame?.contentDocument||document;if(root.activeElement===root.body)focus();},100);}
  function accessReview(action,message=''){
    if(!dialog)return;const record=account(dialog.name),saved=paiAI4ReadDemoCredits(),info=state(dialog.name);
    dialog.review=saved?model.version(record,saved):null;
    const restore=action==='restore',possible=restore?info.canRestore:info.canDisable;
    const copy=restore?'Show the saved insights again. Monitoring stays off until it is restarted.':'Monitoring stops. Saved insights stay available to restore.';
    const error=message||(!saved?'Account intelligence is unavailable right now. Nothing changed.':!possible?restore?'This account has no saved intelligence to restore.':'Intelligence is already disabled.':'');
    paiAI4OpenActionNotice({title:restore?'Restore intelligence':'Disable intelligence',subtitle:restore?'Bring back this account’s saved insights.':'Hide this account’s deeper insights.',icon:restore?'eye':'eyeOff',body:`<div class="pai-ai4-action-list"><div class="pai-ai4-action-row">${paiAI4Identity(record)}</div></div><p class="pai-ai4-credit-note">${copy}</p>${error?paiAI4InlineAlert(error):''}`});
    paiAI4DialogReturnFocus=dialog.trigger;
    const footer=document.querySelector('.pai-ai4-add-card .mo-foot'),cancel=footer?.querySelector('button');if(cancel)cancel.textContent='Cancel';
    const button=document.createElement('button');button.type='button';button.className='btn primary sm';button.textContent=restore?'Restore intelligence':'Disable intelligence';button.disabled=!saved||!possible;button.onclick=()=>commitAccess(action);footer?.append(button);
  }
  function commitAccess(action){
    if(!dialog||S.modal!=='ai4-action')return;
    const result=model.transition(action,account(dialog.name),paiAI4ReadDemoCredits(),dialog.review);
    if(result.error){accessReview(action,result.error==='changed'?'This account’s state changed. Review it again before confirming.':'The action is unavailable. Nothing changed.');return;}
    try{localStorage.setItem(PAI_AI4_DEMO_CREDIT_KEY,JSON.stringify(result.state));}catch{accessReview(action,'The local state could not be saved. Nothing changed.');return;}
    const previous=dialog;closeModal();changed();restoreFocus(previous);
    paiToast(action==='disable'?`${dialog?.name||previous.name} intelligence hidden.`:`${previous.name} insights restored.`);
  }
  function renderButtons(container,name,controlClass='pai-control'){
    const info=state(name);if(!info){container.innerHTML='';return;}
    const cooldown=info.nextAvailable&&Date.now()<info.nextAvailable;
    const display={Disabled:'Hidden',Running:'Preparing',Unavailable:'Unavailable'}[info.status]||info.status;
    const label=info.status==='Disabled'?'Restore intelligence':info.canRefresh?'Refresh intelligence':cooldown?'Refresh on cooldown':'Refresh unavailable';
    container.innerHTML=`<div class="account-intel-actions"><span class="account-intel-status is-${esc(info.status.toLowerCase())}" aria-label="Deep Intelligence: ${esc(display)}"><i aria-hidden="true"></i>${esc(display)}</span>${info.status==='Disabled'?`<button type="button" class="${controlClass}" data-intel-restore ${info.canRestore?'':'disabled'}>${ic('eye','ic sm')} ${label}</button>`:info.canRefresh?`<button type="button" class="${controlClass}" data-intel-refresh>${ic('refresh','ic sm')} ${label}</button><span class="account-intel-credit-cycle">Credit cycle <strong>${paiAI4CoinIcon('ic xs')} 20</strong></span>`:''}${info.canDisable?`<details class="account-intel-more"><summary class="${controlClass}" aria-label="More intelligence actions" title="More intelligence actions">${ic('more','ic sm')}</summary><div class="account-intel-more-menu" role="menu"><button type="button" role="menuitem" data-intel-disable>${ic('eyeOff','ic sm')} Disable intelligence</button></div></details>`:''}</div>`;
    for(const action of ['refresh','disable','restore']){const button=container.querySelector('[data-intel-'+action+']');if(button)button.onclick=()=>{const details=button.closest('details'),returnFocus=details?.querySelector('summary')||button;details?.removeAttribute('open');window.AccountIntelControls[action](name,returnFocus);};}
    const details=container.querySelector('.account-intel-more');if(details){details.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();details.open=false;details.querySelector('summary')?.focus();}});}
  }
  const generic=window.renderPaperAIGenericPage;
  window.renderPaperAIGenericPage=function(name){const result=generic.apply(this,arguments);const header=document.querySelector('.pai-generic-page .pai-head-inner');if(header){const controls=document.createElement('div');controls.className='account-intel-local-controls';controls.innerHTML=`<span class="account-intel-scope" title="Country-specific insights aren't available yet">${ic('globe','ic sm')} Global coverage</span>`;const actions=document.createElement('div');controls.append(actions);header.append(controls);renderButtons(actions,name,'tool');}return result;};
  window.AccountIntelControls={state,renderButtons,changed,flushList,isHeaderAction:()=>!!dialog,
    restoreClosedFocus(){const previous=pendingFocus;pendingFocus=null;if(previous)restoreFocus(previous);},
    refresh(name,trigger){
      if(!state(name)?.canRefresh||!begin(name,trigger,'refresh'))return;
      paiAI4DialogReturnFocus=trigger;closePop();
      window.AccountDomainCheck.start({name,website:account(name)?.domain||'',trigger,continueToReview:()=>paiAI4OpenCreditConfirmation('refresh')});
    },
    disable(name,trigger){if(begin(name,trigger,'disable'))accessReview('disable');},
    restore(name,trigger){if(begin(name,trigger,'restore'))accessReview('restore');},
    completedRefresh(){const previous=dialog;closeModal();changed();restoreFocus(previous);}
  };
  if(document.querySelector('.pai-generic-page')&&!surface())renderPaperAIGenericPage(PAPER_AI.selectedCompany);
  window.addEventListener('storage',event=>{if(event.key===PAI_AI4_DEMO_CREDIT_KEY)changed();});
})();
