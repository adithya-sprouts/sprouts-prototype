/* Label the Campaigns rail without disabling its vertical scroll. */
(() => {
  'use strict';
  const nav=document.getElementById('nav');
  if(!nav)return;
  const selector='.nv-item,.nv-collapse,.nv-user,.nv-credits,.theme-fab';
  const tip=document.createElement('div');
  tip.id='cpRailLabel';tip.role='tooltip';tip.setAttribute('aria-hidden','true');
  document.body.append(tip);
  let active=null,originalTitle=null,originalDescription=null,addedLabel=false;
  const compact=()=>!!document.querySelector('#campaigns') && nav.getBoundingClientRect().width<=80;
  function hide(){
    if(active){
      if(originalTitle!==null)active.setAttribute('title',originalTitle);
      if(originalDescription===null)active.removeAttribute('aria-describedby');
      else active.setAttribute('aria-describedby',originalDescription);
      if(addedLabel)active.removeAttribute('aria-label');
    }
    active=null;originalTitle=null;originalDescription=null;addedLabel=false;
    tip.dataset.visible='false';tip.setAttribute('aria-hidden','true');
  }
  function show(target){
    if(!compact()||!target){hide();return;}
    if(active===target){position();return;}
    hide();
    const title=target.getAttribute('title');
    const label=title||target.getAttribute('aria-label')||target.querySelector('.nv-label')?.textContent?.trim();
    if(!label)return;
    active=target;originalTitle=title;originalDescription=target.getAttribute('aria-describedby');
    if(!target.hasAttribute('aria-label')){target.setAttribute('aria-label',label);addedLabel=true;}
    target.setAttribute('aria-describedby',[originalDescription,tip.id].filter(Boolean).join(' '));
    if(title!==null)target.removeAttribute('title');
    tip.textContent=label;position();tip.dataset.visible='true';tip.setAttribute('aria-hidden','false');
  }
  function position(){
    if(!active)return;
    const box=active.getBoundingClientRect();
    tip.style.left=`${Math.min(innerWidth-240,box.right+10)}px`;
    tip.style.top=`${Math.max(18,Math.min(innerHeight-18,box.top+box.height/2))}px`;
  }
  nav.addEventListener('pointerover',e=>show(e.target.closest(selector)));
  nav.addEventListener('pointerout',e=>{if(active&&!active.contains(e.relatedTarget))hide();});
  nav.addEventListener('focusin',e=>show(e.target.closest(selector)));
  nav.addEventListener('focusout',e=>{if(active&&!active.contains(e.relatedTarget))hide();});
  nav.querySelector('.nv-scroll')?.addEventListener('scroll',hide);
  window.addEventListener('resize',hide);
  window.addEventListener('blur',hide);
  new MutationObserver(()=>{if(active&&!active.isConnected)hide();}).observe(nav,{childList:true,subtree:true});
})();
