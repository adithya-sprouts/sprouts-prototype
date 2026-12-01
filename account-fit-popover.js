/* Reuse the Prospects renderer and action handlers across embedded account headers. */
(() => {
  const popRoot=document.getElementById('popRoot');if(!popRoot)return;
  let anchor=null, trigger=null;
  function clear(){if(anchor){anchor.remove();anchor=null;}trigger?.setAttribute('aria-expanded','false');trigger=null;}
  window.closeAccountFitPopover=()=>{if(!anchor)return;closePop();clear();};
  window.openAccountFitPopover=(name,button)=>{
    const record=window.SproutsAccountContext?.get(name);
    const a=ACCTS.find(account=>record?account.domain===record.domain:account.name===name);if(!a&&!record)return;
    if(trigger===button&&document.querySelector('#popRoot .score-peek'))return;
    clear();
    const rect=button.getBoundingClientRect();let left=rect.left,top=rect.top,win=button.ownerDocument.defaultView;
    while(win!==window){const frame=win.frameElement;if(!frame)return;const r=frame.getBoundingClientRect();left+=r.left;top+=r.top;win=win.parent;}
    anchor=document.createElement('span');anchor.setAttribute('aria-hidden','true');
    anchor.style.cssText=`position:fixed;left:${left}px;top:${top}px;width:${rect.width}px;height:${rect.height}px;pointer-events:none;opacity:0`;
    document.body.append(anchor);trigger=button;trigger.setAttribute('aria-expanded','true');
    if(a)openFitPeek(a.id,{currentTarget:anchor,stopPropagation(){}});
    else {
      // Reuse the score-popover shell without inventing a contributor breakdown.
      const value=record.fit==='—'?'Not assessed':record.fit;
      popover(anchor,`<div class="peek score-peek"><div class="score-head"><div class="score-head-copy"><div class="score-title">ICP fit <span class="num muted">${esc(value)}</span></div><div class="score-source">Recorded account score</div></div></div><div class="score-summary">A detailed ICP breakdown is not recorded for ${esc(record.name)}.</div></div>`,338);
    }
    // Keep the established Global Search / Prospects pattern untouched.
    // Action-priority labels do not belong to the full Account Intelligence ICP score.
    if(button.ownerDocument.documentElement.dataset.accountSurface==='full')popRoot.querySelector('.score-reco')?.remove();
    if(button.ownerDocument.documentElement.dataset.accountSurface==='prospect')popRoot.querySelectorAll('[onclick*="openSourceContacts"]').forEach(node=>node.remove());
    const popup=document.querySelector('#popRoot .pop');popup.id='account-fit-popover';popup.setAttribute('role','dialog');popup.setAttribute('aria-label',name+' ICP fit');
    popup.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();const target=trigger;closeAccountFitPopover();if(target){target.dataset.fitFocusReturn='1';target.focus({preventScroll:true});}}});
  };
  new MutationObserver(()=>{if(anchor&&!document.querySelector('#popRoot .score-peek'))clear();}).observe(popRoot,{childList:true});
})();
