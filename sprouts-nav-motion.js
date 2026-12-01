/* Main-navigation micro-interactions. Geometry and routing remain unchanged. */
(() => {
  const nav=document.getElementById('nav'),list=document.getElementById('navScroll');
  if(!nav||!list)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const selector='.nv-item,.nv-user';
  function layer(name){const el=document.createElement('span');el.className=`nv-motion-${name}`;el.setAttribute('aria-hidden','true');nav.append(el);return el;}
  const hover=layer('hover'),selected=layer('selected');
  let hovered=null,selectedKey='',frame=0;
  function place(layer,target,travel=true){
    if(!target){layer.style.opacity='0';return;}
    const base=nav.getBoundingClientRect(),rect=target.getBoundingClientRect();
    const clip=target.closest('#navScroll')?.getBoundingClientRect();
    if(clip&&(rect.top<clip.top||rect.bottom>clip.bottom)){layer.style.opacity='0';return;}
    const prev=layer.getBoundingClientRect(),visible=layer.style.opacity==='1';
    layer.getAnimations().forEach(a=>a.cancel());
    Object.assign(layer.style,{left:rect.left-base.left+'px',top:rect.top-base.top+'px',width:rect.width+'px',height:rect.height+'px',opacity:'1'});
    if(!reduce.matches&&travel&&visible){
      layer.animate([{transform:`translate(${prev.left-rect.left}px,${prev.top-rect.top}px)`},{transform:'none'}],{duration:160,easing:'cubic-bezier(.16,1,.3,1)'});
    }
  }
  function sync(travel=true){
    const active=list.querySelector('.nv-item.active'),key=active?.title||'';
    list.querySelectorAll('.nv-item').forEach(el=>{if(el===active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
    place(selected,active,travel&&key!==selectedKey);selectedKey=key;
    if(hovered&&!hovered.isConnected)hovered=null;
    place(hover,hovered,travel);
  }
  function refresh(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>sync(false));}
  function target(event){const el=event.target.closest?.(selector);return el&&nav.contains(el)?el:null;}
  nav.addEventListener('pointerover',event=>{if(!fine.matches||event.pointerType==='touch')return;const el=target(event);if(el!==hovered){hovered=el;place(hover,el);}});
  nav.addEventListener('pointerleave',()=>{hovered=null;place(hover,null)});
  nav.addEventListener('focusin',event=>{const el=target(event);if(!el||el.matches(':focus-visible')){hovered=el;place(hover,el)}});
  nav.addEventListener('focusout',event=>{if(!nav.contains(event.relatedTarget)){hovered=null;place(hover,null)}});
  list.addEventListener('scroll',refresh,{passive:true});
  new MutationObserver(()=>sync()).observe(list,{childList:true});
  new ResizeObserver(refresh).observe(nav);
  window.addEventListener('resize',refresh);
  document.fonts?.ready.then(refresh);
  reduce.addEventListener('change',()=>{hover.getAnimations().forEach(a=>a.cancel());selected.getAnimations().forEach(a=>a.cancel());sync(false)});
  nav.classList.add('nv-motion-ready');sync(false);
})();
