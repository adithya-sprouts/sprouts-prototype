/* Native geometry owns the frame; shared Savant owns the conversation and controls. */
(() => {
  const host=document.querySelector('#app>#savant'),app=document.querySelector('#app');
  if(!host||host.dataset.studioMounted)return;
  host.dataset.studioMounted='true';
  app.dataset.savantModality='pointer';
  function trackModality(doc){
    doc.addEventListener('pointerdown',()=>{app.dataset.savantModality='pointer';},true);
    doc.addEventListener('keydown',event=>{if(['Tab','Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)||event.metaKey||event.ctrlKey)app.dataset.savantModality='keyboard';},true);
  }
  trackModality(document);
  const frame=document.createElement('iframe');
  frame.id='savant-studio-frame';frame.title='Savant';frame.allow='clipboard-write';
  frame.src='./savant-panel/savant-components.html?view=full&showcase=embed&host=clean&glow=behind'+(new URLSearchParams(location.search).has('planImpact')?'&impactPlan=1':'')+'#panel';host.append(frame);
  const nativeOpen=window.openPane,resize=document.getElementById('svResize');
  let state={mode:'docked',dock:'beside',width:384},portalKind='',floatHeight=104,position=null,gesture=null;
  const clamp=(value,min,max)=>Math.max(min,Math.min(Math.max(min,max),value));
  const child=()=>frame.contentWindow;
  const navWidth=()=>document.getElementById('nav')?.getBoundingClientRect().width||0;
  function sync(){
    const visible=host.classList.contains('open');frame.tabIndex=visible?0:-1;frame.inert=!visible&&!portalKind;
    frame.setAttribute('aria-hidden',String(!visible&&!portalKind));
    frame.contentDocument?.querySelector('#topbar-frame')?.setAttribute('data-page-hidden',String(!visible));
  }
  function geometry(){
    app.dataset.studioMode=state.mode;app.dataset.studioDock=state.dock;
    app.style.setProperty('--studio-nav-width',navWidth()+'px');frame.contentDocument?.documentElement?.style.setProperty('--native-max-height',Math.max(120,innerHeight-32)+'px');
    host.style.setProperty('--studio-width',state.width+'px');
    host.style.setProperty('--studio-height',Math.min(floatHeight,innerHeight-32)+'px');
    if(state.mode==='floating'){
      const width=Math.min(state.width,innerWidth-32),height=Math.min(floatHeight,innerHeight-32);
      if(!position)position={x:innerWidth-width-24,y:innerHeight-height-24};
      position.x=clamp(position.x,8,innerWidth-width-8);position.y=clamp(position.y,8,innerHeight-height-8);
      host.style.setProperty('--studio-x',position.x+'px');host.style.setProperty('--studio-y',position.y+'px');
    }
    if(resize){resize.hidden=state.mode!=='docked'||state.dock==='bottom';resize.setAttribute('aria-valuenow',String(state.width));resize.setAttribute('aria-valuetext',state.width+' pixels. Press Enter to float.');}
  }
  function layout(next={}){
    if(next.width!==undefined)next={...next,width:clamp(Number(next.width)||384,280,560)};
    state={...state,...next};geometry();if(!(['dialer','partners'].includes(S.module)||(S.module==='campaigns'&&document.querySelector('#campaigns :is(.cj-desk,.cj-guide,.cj-entry,.cj-campaign-nav)')))||state.mode==='minimized')nativeOpen(state.mode!=='minimized');sync();return {...state};
  }
  window.openPane=function(open){
    if(!open&&window.SavantWorkspaceHost?.isSending)return;
    if(open&&(S.module==='dialer'||(S.module==='campaigns'&&document.querySelector('#campaigns :is(.cj-desk,.cj-guide,.cj-entry,.cj-campaign-nav)')))&&app.classList.contains('dialer-nav-open')){app.classList.remove('dialer-nav-open');document.querySelector('#dialer-home .dh-menu')?.setAttribute('aria-expanded','false');}
    if(open&&child()?.SavantSpatial?.getState().mode==='minimized')child().SavantSpatial.restore();
    const result=nativeOpen(open);sync();
    if(!open){const win=child();win?.document.dispatchEvent(new win.CustomEvent('savant-native-visibility',{detail:{visible:false}}));}
    return result;
  };
  function portal(kind){
    if(kind===portalKind)return;
    const doc=frame.contentDocument;if(!doc)return;
    if(kind&&!portalKind){const rect=host.getBoundingClientRect();for(const [key,value]of Object.entries({x:rect.left,y:rect.top,width:rect.width,height:rect.height}))doc.documentElement.style.setProperty('--native-anchor-'+key,value+'px');}
    portalKind=kind||'';app.dataset.studioPortal=portalKind;app.dataset.studioMemory=String(kind==='modal');doc.documentElement.dataset.nativePortal=portalKind;
    sync();
  }
  function move(dx,dy){const rect=host.getBoundingClientRect();position={x:rect.left+dx,y:rect.top+dy};geometry();}
  function contentSize(height){if(state.mode!=='floating'||portalKind)return;const next=Math.ceil(height)+2;if(!Number.isFinite(next)||next<50||Math.abs(next-floatHeight)<2)return;const old=floatHeight;floatHeight=next;if(position&&position.y+old>=innerHeight-40)position.y-=next-old;geometry();}
  function theme(){
    const doc=frame.contentDocument;if(!doc)return;const style=getComputedStyle(document.documentElement);
    const tokens=['canvas','surface','soft','softer','border','border-strong','hair','ink','text2','text3','text4','accent','accent-hov','accent-soft','accent-line','accent-ink','pos','pos-soft','pos-line','warn','warn-soft','warn-line','neg','neg-soft','neg-line','sel','sel-line','shadow-card','shadow-pop','shadow-float','overlay','toast-bg','toast-fg'];
    for(const token of tokens){const value=style.getPropertyValue('--'+token).trim();if(value)doc.documentElement.style.setProperty('--'+token,value);}
    doc.documentElement.dataset.theme=typeof window.effTheme==='function'?window.effTheme():document.documentElement.dataset.theme||'light';
    doc.documentElement.style.colorScheme=doc.documentElement.dataset.theme;
  }
  window.SavantNativeShell={layout,getState:()=>({...state}),frame,open:()=>window.openPane(true),close:()=>{window.openPane(false);document.getElementById('railOrbBtn')?.focus({preventScroll:true});},portal,memory:open=>portal(open?'modal':''),move,contentSize,theme};
  if(resize){
    resize.tabIndex=0;resize.setAttribute('role','separator');resize.setAttribute('aria-orientation','vertical');resize.setAttribute('aria-label','Resize Savant');resize.setAttribute('aria-valuemin','280');resize.setAttribute('aria-valuemax','560');resize.setAttribute('aria-controls',frame.id);
    resize.addEventListener('mousedown',event=>{event.preventDefault();event.stopImmediatePropagation();},true);
    resize.addEventListener('pointerdown',event=>{if(event.button!==0||state.mode!=='docked')return;event.preventDefault();event.stopImmediatePropagation();gesture={x:event.clientX,width:state.width,pointer:event.pointerId,collapse:false};resize.setPointerCapture(event.pointerId);host.classList.add('is-studio-resizing');},true);
    resize.addEventListener('pointermove',event=>{if(!gesture)return;const raw=gesture.width+(event.clientX-gesture.x)*(state.dock==='right'?-1:1);gesture.collapse=raw<224;layout({width:raw});});
    const end=cancel=>{if(!gesture)return;const old=gesture;gesture=null;if(resize.hasPointerCapture(old.pointer))resize.releasePointerCapture(old.pointer);host.classList.remove('is-studio-resizing');if(cancel)layout({width:old.width});else if(old.collapse){layout({width:old.width});child().SavantSpatial.float();}};
    resize.addEventListener('pointerup',()=>end(false));resize.addEventListener('pointercancel',()=>end(true));resize.addEventListener('lostpointercapture',()=>end(true));
    resize.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();child().SavantSpatial.float();return;}let next=state.width,step=event.shiftKey?32:16;if(event.key==='ArrowLeft')next+=state.dock==='right'?step:-step;else if(event.key==='ArrowRight')next+=state.dock==='right'?-step:step;else if(event.key==='Home')next=280;else if(event.key==='End')next=560;else return;event.preventDefault();layout({width:next});});
  }
  new MutationObserver(sync).observe(host,{attributes:true,attributeFilter:['class']});
  new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','style']});
  new ResizeObserver(geometry).observe(document.getElementById('nav'));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);
  frame.addEventListener('load',()=>{trackModality(frame.contentDocument);sync();theme();});
  window.addEventListener('resize',geometry);
  document.addEventListener('click',event=>{if(event.target.closest?.('#railOrbBtn'))queueMicrotask(()=>{if(host.classList.contains('open'))child().SavantComposer?.focus();});},true);
  window.addEventListener('daily-brief-savant',()=>window.openPane(true));
  geometry();sync();
})();
