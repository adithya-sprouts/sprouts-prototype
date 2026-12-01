/* Shared, viewport-positioned hints for the isolated Savant studio. */
(function(root){
  const GAP=8,EDGE=8;
  function placement(anchor,hint,viewport){
    const left=Math.max(EDGE,Math.min(anchor.left+(anchor.width-hint.width)/2,viewport.width-hint.width-EDGE));
    const above=anchor.top-hint.height-GAP,below=anchor.bottom+GAP;
    const top=above>=EDGE?above:Math.min(below,viewport.height-hint.height-EDGE);
    return {left,top:Math.max(EDGE,top),side:above>=EDGE?'above':'below'};
  }
  if(typeof module==='object'&&module.exports)module.exports={placement};
  if(!root.document)return;
  const doc=root.document;
  const scope='#input-component,#topbar-component,#mentions-component,#panel-component,#component-preview,.studio-spatial-menu,.studio-destination,.entity-popover,.sm-detail-top,.sv-file-dialog';
  const triggerSelector='[data-tooltip],[title],button[aria-label],[role="button"][aria-label],[role="separator"][aria-label]';
  const tooltip=doc.createElement('div');tooltip.id='savant-tooltip';tooltip.className='savant-tooltip';tooltip.setAttribute('role','tooltip');tooltip.hidden=true;
  tooltip.setAttribute('popover','manual');doc.body.append(tooltip);
  let anchor=null,pending=null,suppressed=null,showTimer=0,hideTimer=0,closeTimer=0,feedbackTimer=0,frame=0,positionFrame=0,modality='pointer',custom=false;
  doc.documentElement.dataset.savantModality=modality;
  function inside(el){return !!el?.closest?.(scope)&&el.tagName!=='IFRAME'&&el!==tooltip;}
  function migrate(el){
    if(!inside(el)||!el.hasAttribute('title'))return;
    el.dataset.tooltip=el.getAttribute('title')||'';el.removeAttribute('title');
  }
  function scan(node){
    if(!node?.querySelectorAll)return;
    if(node.nodeType===1)migrate(node);
    node.querySelectorAll('[title]').forEach(migrate);
  }
  function trigger(target){
    const el=target?.closest?.(triggerSelector);if(!inside(el))return null;
    migrate(el);return el;
  }
  function label(el){return (el?.dataset.tooltip??el?.getAttribute('aria-label')??'').trim();}
  function available(el){return !!el?.isConnected&&!el.disabled&&!el.closest('[hidden],[inert]')&&el.getClientRects().length>0;}
  function clearTimers(){clearTimeout(showTimer);clearTimeout(hideTimer);clearTimeout(closeTimer);clearTimeout(feedbackTimer);cancelAnimationFrame(frame);cancelAnimationFrame(positionFrame);positionFrame=0;pending=null;}
  function undescribe(el){
    if(!el)return;const ids=(el.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==tooltip.id);
    ids.length?el.setAttribute('aria-describedby',ids.join(' ')):el.removeAttribute('aria-describedby');
  }
  function hide(){
    clearTimers();undescribe(anchor);anchor=null;custom=false;tooltip.classList.remove('is-visible');
    closeTimer=setTimeout(()=>{tooltip.hidden=true;if(tooltip.hidePopover&&tooltip.matches(':popover-open'))tooltip.hidePopover();},160);
  }
  function position(){
    if(!available(anchor)){hide();return;}
    const rect=anchor.getBoundingClientRect(),hint=tooltip.getBoundingClientRect();
    const point=placement(rect,hint,{width:innerWidth,height:innerHeight});
    const left=point.left+'px',top=point.top+'px';
    if(tooltip.style.left!==left)tooltip.style.left=left;
    if(tooltip.style.top!==top)tooltip.style.top=top;
    if(tooltip.dataset.side!==point.side)tooltip.dataset.side=point.side;
  }
  // Streaming text, attachments and fitted previews can move a focused control
  // without a scroll or resize event. Track only the one open hint, with no
  // style writes while its viewport position is unchanged.
  function trackPosition(){
    positionFrame=0;if(!anchor)return;
    position();if(anchor)positionFrame=requestAnimationFrame(trackPosition);
  }
  function showFor(el,text,options={}){
    if(!available(el))return;
    const copy=String(text??label(el)).trim();if(!copy)return;
    clearTimers();if(anchor!==el)undescribe(anchor);anchor=el;custom=text!=null;
    // Join an open dialog so its modal inertness does not swallow hover events.
    const parent=el.closest('dialog[open]')||doc.body;
    if(tooltip.parentElement!==parent)parent.append(tooltip);
    tooltip.textContent=copy;tooltip.hidden=false;
    if(tooltip.showPopover&&!tooltip.matches(':popover-open'))tooltip.showPopover();
    const ids=new Set((el.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));ids.add(tooltip.id);el.setAttribute('aria-describedby',[...ids].join(' '));
    position();frame=requestAnimationFrame(()=>{tooltip.classList.add('is-visible');trackPosition();});
    if(options.duration)feedbackTimer=setTimeout(hide,options.duration);
  }
  function schedule(el){
    if(el===suppressed||!available(el)||!label(el)||el.getAttribute('aria-expanded')==='true')return;
    if(anchor===el){clearTimeout(hideTimer);return;}
    const actions=el.closest('.savant-response-actions');
    // Response utilities are a compact group: show the first hint quickly and
    // keep an open hint continuous while moving to a neighboring action.
    if(actions&&anchor?.closest('.savant-response-actions')===actions){showFor(el);return;}
    hide();pending=el;showTimer=setTimeout(()=>{if(pending===el)showFor(el);},actions?160:350);
  }
  function leave(){
    clearTimeout(showTimer);pending=null;
    if(modality==='keyboard'&&doc.activeElement===anchor)return;
    hideTimer=setTimeout(hide,120);
  }
  doc.addEventListener('pointerover',event=>{
    if(tooltip.contains(event.target)){clearTimeout(hideTimer);return;}
    const el=trigger(event.target);if(el&&el.contains(event.relatedTarget))return;
    if(el!==suppressed)suppressed=null;
    if(el)schedule(el);else if(anchor||pending)leave();
  },true);
  doc.addEventListener('pointerout',event=>{
    const el=trigger(event.target);
    if(el?.contains(event.relatedTarget)||tooltip.contains(event.relatedTarget))return;
    if(el===suppressed)suppressed=null;
    if(el===anchor||el===pending||tooltip.contains(event.target))leave();
  },true);
  doc.addEventListener('pointerdown',event=>{
    modality='pointer';doc.documentElement.dataset.savantModality=modality;
    suppressed=trigger(event.target);hide();
  },true);
  doc.addEventListener('click',event=>{suppressed=trigger(event.target);hide();},true);
  doc.addEventListener('focusin',event=>{
    const el=trigger(event.target);if(modality==='keyboard'&&el!==suppressed&&el?.getAttribute('aria-expanded')!=='true')showFor(el);
  },true);
  doc.addEventListener('focusout',event=>{if(event.target===anchor)hide();},true);
  doc.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&(anchor||pending)){
      const visible=!!anchor;suppressed=anchor||pending;hide();
      if(visible&&!event.target.closest?.('[role=dialog],[role=menu]')){event.preventDefault();event.stopImmediatePropagation();}return;
    }
    if(['Tab','Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      modality='keyboard';doc.documentElement.dataset.savantModality=modality;
      if(event.key==='Tab')suppressed=null;
    }
    if(event.key==='Enter'||event.key===' '){suppressed=trigger(event.target);hide();}
  },true);
  window.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);window.addEventListener('hashchange',hide);window.addEventListener('blur',hide);
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)hide();});
  const observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='childList')record.addedNodes.forEach(scan);
      else if(record.attributeName==='title')migrate(record.target);
      if(record.attributeName==='aria-expanded'&&record.target.getAttribute('aria-expanded')==='true')hide();
    }
    if(anchor){
      if(!available(anchor))hide();
      else if(!custom){const copy=label(anchor);if(!copy)hide();else if(tooltip.textContent!==copy){tooltip.textContent=copy;position();}}
    }
  });
  observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['title','data-tooltip','aria-label','aria-expanded','hidden','disabled']});
  scan(doc.body);
  root.SavantTooltip={showFor,hide};
})(typeof window==='undefined'?globalThis:window);
