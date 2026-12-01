/* Shared motion lifecycle for the vanilla prototype. CSS/Base UI continues to
   own React surfaces. No business state is delayed for animation. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const running = new Set();
  function animate(el, frames, duration=180) {
    if (!el || reduced.matches || !el.animate) return null;
    const animation=el.animate(frames,{duration,easing:ease});
    running.add(animation);
    animation.finished.catch(()=>{}).finally(()=>running.delete(animation));
    return animation;
  }
  // A single disclosure grammar for the vanilla screens: content is anchored
  // at its top edge while its container unfolds, so a collapse never appears
  // to jump upward. Individual modules can call this directly too.
  function collapse(panel, expanded, {onFinish}={}) {
    if (!panel) return;
    panel._smCollapseFrame&&cancelAnimationFrame(panel._smCollapseFrame);
    panel._smCollapseAnimation?.cancel();
    const reset=()=>{
      panel.style.height='';panel.style.overflow='';panel.style.opacity='';
      panel.classList.remove('sm-collapse-animating');panel._smCollapseAnimation=null;
    };
    if(reduced.matches){panel.hidden=!expanded;panel.inert=!expanded;reset();onFinish?.();return;}
    if(expanded){
      panel.hidden=false;panel.inert=false;panel.classList.add('sm-collapse-animating');
      panel.style.height='0px';panel.style.overflow='hidden';panel.style.opacity='0';
      panel._smCollapseFrame=requestAnimationFrame(()=>{
        panel._smCollapseFrame=null;
        const height=panel.scrollHeight;
        const animation=panel.animate([{height:'0px',opacity:0},{height:`${height}px`,opacity:1}],{duration:240,easing:ease,fill:'forwards'});
        panel._smCollapseAnimation=animation;
        animation.finished.catch(()=>{}).finally(()=>{reset();onFinish?.();});
      });
      return;
    }
    if(panel.hidden){reset();onFinish?.();return;}
    panel.inert=true;panel.classList.add('sm-collapse-animating');
    const height=panel.getBoundingClientRect().height||panel.scrollHeight;
    panel.style.height=`${height}px`;panel.style.overflow='hidden';panel.style.opacity='1';
    const animation=panel.animate([{height:`${height}px`,opacity:1},{height:'0px',opacity:0}],{duration:180,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    panel._smCollapseAnimation=animation;
    animation.finished.catch(()=>{}).finally(()=>{
      panel.dataset.smCollapseFinalizing='true';panel.hidden=true;delete panel.dataset.smCollapseFinalizing;
      panel.inert=false;reset();onFinish?.();
    });
  }
  function leave(el, {immediate=false}={}) {
    if (!el) return;
    if(immediate){el.getAnimations?.().forEach(a=>a.cancel());el.remove();return;}
    if(el.dataset.smLeaving) return;
    el.dataset.smLeaving='true';
    el.classList.add('sm-exiting');
    el.inert=true;
    el.setAttribute('aria-hidden','true');
    if(immediate || reduced.matches){el.remove();return;}
    const style=getComputedStyle(el);
    const panel=el.querySelector('.card,.st-modal,.ag-dialog,.ag-contact-editor');
    const target=panel||el, initial=getComputedStyle(target);
    const animation=animate(target,[{opacity:initial.opacity,translate:initial.translate,scale:initial.scale},{opacity:0,translate:panel?'0 8px':'0 -3px',scale:'.98'}],160);
    if(panel)animate(el,[{opacity:style.opacity},{opacity:0}],180);
    if(animation)animation.finished.catch(()=>{}).finally(()=>el.remove());else el.remove();
  }
  function clear(host, immediate=false){if(host)[...host.children].forEach(el=>leave(el,{immediate}));}
  function enterPane(el){if(!el||reduced.matches)return;el.classList.remove('sm-pane-enter');void el.offsetWidth;el.classList.add('sm-pane-enter');}
  // Segmented backgrounds glide beneath stationary labels, including groups
  // rebuilt by the legacy renderers. Cache only geometry, never product state.
  const selector='.seg,.pzb-subtabs,.viewtoggle';
  const positions=new Map();
  let frame=0;
  function syncTabs(){
    frame=0;
    document.querySelectorAll(selector).forEach((group,index)=>{
      if(group.closest('.sm-exiting')||!group.getClientRects().length)return;
      const selected=group.querySelector(':scope > button.on,:scope > button[aria-selected="true"]');
      if(!selected)return;
      const label=group.getAttribute('aria-label')||group.id||`${group.className.replace(/\bsm-tab-group\b/g,'').trim()}:${index}`;
      const scope=document.querySelector('#content .st-page')?'settings':document.querySelector('.ag-root')?'agents':document.querySelector('#pgrid')?'prospects':'search';
      const key=scope+':'+label;
      const rect={x:selected.offsetLeft,y:selected.offsetTop,w:selected.offsetWidth,h:selected.offsetHeight};
      const before=positions.get(key);
      positions.set(key,rect);
      let indicator=group.querySelector(':scope > .sm-tab-indicator');
      if(!indicator){indicator=document.createElement('span');indicator.className='sm-tab-indicator';indicator.setAttribute('aria-hidden','true');group.append(indicator);group.classList.add('sm-tab-group');}
      if(before&&Object.keys(rect).every(k=>before[k]===rect[k])&&indicator.style.width)return;
      const current=indicator.getBoundingClientRect(), parent=group.getBoundingClientRect();
      const interrupted=indicator.getAnimations().length>0;
      indicator.getAnimations().forEach(a=>a.cancel());
      Object.assign(indicator.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px',borderRadius:getComputedStyle(selected).borderRadius});
      if(before&&rect.w){const from=interrupted?{x:current.left-parent.left,y:current.top-parent.top,w:current.width}:before;
        animate(indicator,[{transform:`translate(${from.x-rect.x}px,${from.y-rect.y}px) scaleX(${from.w/rect.w})`},{transform:'none'}],220);
      }
    });
    if(positions.size>100)positions.clear();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(syncTabs);}
  const observer=new MutationObserver(records=>{
    if(records.some(r=>r.type==='attributes'?r.target.matches?.(selector)||r.target.parentElement?.matches(selector):[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&!n.matches('.sm-tab-indicator'))))schedule();
  });
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-selected','aria-pressed']});
  window.addEventListener('resize',schedule);
  document.fonts?.ready.then(schedule);
  reduced.addEventListener('change',()=>{if(reduced.matches){running.forEach(a=>a.finish());document.querySelectorAll('.sm-exiting').forEach(el=>el.remove());}schedule();});
  // Direct-sibling and aria-controls disclosures are common in the legacy
  // prototype. Watching only panels activated by a disclosure avoids applying
  // motion to data-table filtering or ordinary visibility changes.
  const disclosurePanels=new WeakSet();
  const isDisclosurePanel=panel=>panel&&!panel.closest('.cn-v2,.cn-dialog')&&!panel.matches('.pop,[role="dialog"],.mg-disclosure-body,.mg-channel-reveal,.mg-profile-section-body,.pze-product-detail');
  document.addEventListener('click',event=>{
    const control=event.target.closest?.('button[aria-expanded]');
    if(!control)return;
    const panel=control.getAttribute('aria-controls')?document.getElementById(control.getAttribute('aria-controls')):control.nextElementSibling;
    if(!isDisclosurePanel(panel))return;
    disclosurePanels.add(panel);
    setTimeout(()=>disclosurePanels.delete(panel),0);
  },true);
  const disclosureObserver=new MutationObserver(records=>{
    records.forEach(record=>{
      const panel=record.target;
      if(panel.dataset.smCollapseFinalizing||panel.dataset.smCollapseHandling||!disclosurePanels.has(panel)||!isDisclosurePanel(panel))return;
      const expanded=!panel.hidden;
      if(!expanded){
        panel.dataset.smCollapseHandling='true';panel.hidden=false;
        collapse(panel,false,{onFinish:()=>delete panel.dataset.smCollapseHandling});
      }else collapse(panel,true);
    });
  });
  disclosureObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
  const detailMotion=new WeakMap();
  document.addEventListener('click',event=>{
    const summary=event.target.closest?.('summary');
    const details=summary?.parentElement;
    // Node-library sections use native disclosure sizing so repeated toggles cannot retain a collapsed animation height.
    if(!details?.matches('details')||details.matches('.ag-catalog-group')||event.defaultPrevented)return;
    event.preventDefault();
    if(!details.closest('#campaigns,.dm-report,.pc-campaigns')){
      const wasOpen=details.open,summaryHeight=summary.getBoundingClientRect().height;
      if(reduced.matches){details.open=!wasOpen;return;}
      if(!wasOpen)details.open=true;
      const fullHeight=details.getBoundingClientRect().height;
      const from=wasOpen?fullHeight:summaryHeight,to=wasOpen?summaryHeight:fullHeight;
      details.classList.add('sm-collapse-animating');details.style.height=`${from}px`;details.style.overflow='hidden';
      const animation=details.animate([{height:`${from}px`},{height:`${to}px`}],{duration:wasOpen?180:240,easing:wasOpen?'cubic-bezier(.4,0,.2,1)':ease,fill:'forwards'});
      animation.finished.catch(()=>{}).finally(()=>{if(wasOpen)details.open=false;details.style.height='';details.style.overflow='';details.classList.remove('sm-collapse-animating');});
      return;
    }
    const previous=detailMotion.get(details);
    // During a closing animation `open` stays true until the last frame. Use
    // the intended state instead, so a second tap reverses the transition.
    const wasOpen=previous?previous.targetOpen:details.open;
    const from=previous?details.getBoundingClientRect().height:(wasOpen?details.getBoundingClientRect().height:summary.getBoundingClientRect().height);
    if(previous){previous.animation.cancel();detailMotion.delete(details);}
    if(reduced.matches||!details.animate){
      details.open=!wasOpen;details.style.height='';details.style.overflow='';details.classList.remove('sm-collapse-animating');
      return;
    }
    details.open=true;
    details.style.height='';
    const to=wasOpen?summary.getBoundingClientRect().height:details.getBoundingClientRect().height;
    details.classList.add('sm-collapse-animating');details.style.height=`${from}px`;details.style.overflow='hidden';
    const animation=details.animate([{height:`${from}px`},{height:`${to}px`}],{duration:wasOpen?180:240,easing:wasOpen?'cubic-bezier(.4,0,.2,1)':ease,fill:'forwards'});
    const motion={animation,targetOpen:!wasOpen};
    detailMotion.set(details,motion);
    animation.finished.catch(()=>{}).finally(()=>{
      // A cancelled animation must never close or reset a newer transition.
      if(detailMotion.get(details)!==motion)return;
      detailMotion.delete(details);
      details.open=motion.targetOpen;
      details.style.height='';details.style.overflow='';details.classList.remove('sm-collapse-animating');
      // Release the filled height so this card can size to its current content.
      animation.cancel();
    });
  },true);
  window.SproutsMotion={leave,clear,enterPane,animate,collapse,syncTabs:schedule};
  schedule();
})();
