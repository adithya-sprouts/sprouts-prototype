/* Spatial modes for the local Savant studio. The live composer and conversation never get cloned. */
(() => {
  const scene=document.querySelector('#panel-scene'),mount=document.querySelector('#panel-mount');
  const frame=document.querySelector('#topbar-frame'),stage=document.querySelector('#topbar-stage');
  const host=document.querySelector('#topbar-component'),input=document.querySelector('#input-component');
  if(!scene||!mount||!frame||!stage||!host||!input)return;
  const viewport=scene.closest('.panel-scene-scroll'),header=frame.querySelector('.topbar-header');
  const icons=SavantLucide;
  const icon=name=>icons[name]||'';
  const orb='<span class="studio-spatial-orb-visual handoff-orb studio-identity-orb" data-theme="light" data-state="paused" aria-hidden="true"><span class="savant-orb-motion"><img src="./assets/savant-orb-paused.png" alt=""></span></span>';
  const active=()=>location.hash==='#panel';
  const clamp=(value,min,max)=>Math.max(min,Math.min(Math.max(min,max),value));
  const state={mode:'docked',dock:stage.dataset.dock||'beside',width:384,position:null,anchored:true};
  let destinationReturn=null;
  let restoreMode='floating',gesture=null,layoutFrame=0,notificationFrame=0;
  const floatingBar=document.createElement('header');floatingBar.className='studio-spatial-bar';
  floatingBar.innerHTML=`<button type="button" class="studio-spatial-grip" title="Drag to move · arrow keys when focused" aria-label="Move floating Savant with arrow keys"><span class="studio-spatial-grip-icon">${icon('grip-vertical')}</span>${orb}<span class="studio-spatial-name">Savant</span></button><button type="button" class="studio-spatial-icon" data-spatial-full aria-label="Open full conversation" title="Full view">${icon('maximize-2')}</button><button type="button" class="studio-spatial-icon" data-spatial-menu aria-label="Chat options" title="Chat options" aria-haspopup="menu" aria-expanded="false" aria-controls="topbar-popup">${icon('ellipsis')}</button>`;
  const floatingStatus=document.createElement('div');floatingStatus.className='studio-spatial-status';floatingStatus.hidden=true;
  floatingStatus.innerHTML='<button type="button" data-spatial-status><span class="studio-spatial-status-dot" aria-hidden="true"></span><span class="studio-spatial-status-copy" role="status" aria-live="polite"></span></button>';
  header.before(floatingBar);header.after(floatingStatus);
  const grip=floatingBar.querySelector('.studio-spatial-grip');
  const separator=document.createElement('div');separator.className='studio-spatial-resizer';separator.tabIndex=0;
  separator.setAttribute('role','separator');separator.setAttribute('aria-orientation','vertical');separator.setAttribute('aria-controls','topbar-frame');
  separator.setAttribute('aria-label','Resize Savant');separator.title='Drag to resize. Pull inward to float. Arrow keys resize; Enter floats.';
  separator.innerHTML='<span aria-hidden="true"></span>';
  const resizeHint=document.createElement('div');resizeHint.className='studio-spatial-resize-hint';resizeHint.textContent='Release to float';resizeHint.setAttribute('aria-hidden','true');
  const minimized=document.createElement('button');minimized.className='studio-spatial-orb';minimized.type='button';minimized.hidden=true;
  minimized.setAttribute('aria-label','Restore Savant');minimized.title='Restore Savant';
  minimized.innerHTML=orb+'<span class="studio-spatial-orb-status" aria-hidden="true"></span>';
  mount.append(separator,resizeHint,minimized);
  const announcement=document.createElement('div');announcement.className='studio-spatial-announcement';announcement.setAttribute('role','status');announcement.setAttribute('aria-live','polite');scene.append(announcement);

  function bounds(){
    const rect=scene.getBoundingClientRect(),view=viewport.getBoundingClientRect();
    const scale=rect.width/(scene.clientWidth||1280)||1;
    const left=Math.max(0,(Math.max(rect.left,view.left,0)-rect.left)/scale);
    const top=Math.max(0,(Math.max(rect.top,view.top,0)-rect.top)/scale);
    const right=Math.min(scene.clientWidth,(Math.min(rect.right,view.right,innerWidth)-rect.left)/scale);
    const bottom=Math.min(scene.clientHeight,(Math.min(rect.bottom,view.bottom,innerHeight)-rect.top)/scale);
    return {left,top,right:Math.max(left+1,right),bottom:Math.max(top+1,bottom),width:Math.max(1,right-left),height:Math.max(1,bottom-top),scale};
  }
  function limits(){
    const width=scene.clientWidth;
    if(width<680)return {min:Math.min(280,width),max:width};
    return {min:280,max:Math.max(280,Math.min(560,width-(state.dock==='beside'?190:0)-360))};
  }
  function getState(){return {mode:state.mode,dock:state.dock,width:Math.round(state.width),collapsed:state.mode!=='docked',x:state.position?.x??null,y:state.position?.y??null};}
  function emit(){document.dispatchEvent(new CustomEvent('savant-spatial-change',{detail:getState()}));}
  function scheduleEmit(){if(!notificationFrame)notificationFrame=requestAnimationFrame(()=>{notificationFrame=0;emit();});}
  function say(text){announcement.textContent=text;}
  function focusInput(){requestAnimationFrame(()=>{if(frame.classList.contains('studio-destination-open'))frame.querySelector('#studio-destination-title')?.focus({preventScroll:true});else window.SavantComposer?.focus();});}
  function closeMenu(){document.dispatchEvent(new CustomEvent('savant-panel-view-close'));}
  function openMenu(trigger){document.dispatchEvent(new CustomEvent('savant-panel-view-request',{detail:{anchor:trigger}}));}
  function syncStatus(){
    const chat=window.SavantChat?.getCurrent(),working=frame.dataset.workState==='working'||frame.dataset.responseState==='streaming';
    floatingBar.querySelector('.studio-spatial-name').textContent=chat?.title||'Savant';
    const response=chat?.messages?.at(-1)?.role==='assistant';
    floatingStatus.hidden=!working&&!response;
    floatingStatus.dataset.working=String(working);
    const copy=working?'Savant is working…':response?'Response ready · View conversation':'';
    const statusCopy=floatingStatus.querySelector('.studio-spatial-status-copy');if(statusCopy.textContent!==copy)statusCopy.textContent=copy;
    const identityState=frame.dataset.identityState||(working?'thinking':'paused');
    [floatingBar,minimized].forEach(element=>{const visual=element.querySelector('.handoff-orb');if(visual.dataset.state!==identityState)visual.dataset.state=identityState;});
    minimized.classList.toggle('is-working',working);minimized.setAttribute('aria-label',working?'Restore Savant. Working.':'Restore Savant');
    scheduleLayout();
  }
  function applyLayout(notify=true){
    if(!active())return;
    const b=bounds(),range=limits();state.width=clamp(state.width,range.min,range.max);
    scene.dataset.savantMode=state.mode;scene.dataset.dock=state.dock;
    scene.style.setProperty('--savant-dock-width',state.width+'px');
    scene.style.setProperty('--spatial-max-height',Math.max(80,b.height-24)+'px');
    frame.hidden=state.mode==='minimized';document.querySelector('#topbar-reopen').hidden=true;
    minimized.hidden=state.mode!=='minimized';separator.hidden=state.mode!=='docked'||state.dock==='bottom';
    separator.setAttribute('aria-valuemin',String(range.min));separator.setAttribute('aria-valuemax',String(range.max));separator.setAttribute('aria-valuenow',String(Math.round(state.width)));
    separator.setAttribute('aria-valuetext',Math.round(state.width)+' pixels. Press Enter to float.');
    if(state.mode==='floating'){
      const width=Math.max(1,Math.min(400,b.width-24));scene.style.setProperty('--spatial-float-width',width+'px');
      const height=Math.min(mount.offsetHeight||150,b.height-24);
      if(!state.position||state.anchored)state.position={x:b.right-width-12,y:b.bottom-height-12};
      state.position.x=clamp(state.position.x,b.left+12,b.right-width-12);state.position.y=clamp(state.position.y,b.top+12,b.bottom-height-12);
      scene.style.setProperty('--spatial-x',state.position.x+'px');scene.style.setProperty('--spatial-y',state.position.y+'px');
    }else if(state.mode==='full'){
      const width=Math.min(720,b.width-24),height=Math.max(120,b.height-24);
      scene.style.setProperty('--spatial-full-width',width+'px');scene.style.setProperty('--spatial-full-height',height+'px');
      scene.style.setProperty('--spatial-x',(b.left+(b.width-width)/2)+'px');scene.style.setProperty('--spatial-y',(b.top+12)+'px');
    }else if(state.mode==='minimized'){
      scene.style.setProperty('--spatial-x',Math.max(b.left+8,b.right-56)+'px');scene.style.setProperty('--spatial-y',Math.max(b.top+8,b.bottom-56)+'px');
    }
    if(frame.classList.contains('studio-destination-open'))frame.style.setProperty('--studio-destination-top',(header.offsetHeight||56)+'px');
    window.SavantComposer?.resize();if(notify)scheduleEmit();
  }
  function scheduleLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;applyLayout(false);});}
  function changeMode(mode,options={}){
    if(!options.temporary)destinationReturn=null;
    closeMenu();state.mode=mode;
    if(options.dock){state.dock=options.dock;stage.dataset.dock=options.dock;}
    applyLayout();return getState();
  }
  function float(){
    // A destination keeps its full work area (and unsaved edits) when collapsed.
    if(frame.classList.contains('studio-destination-open'))return minimize();
    changeMode('floating');say('Savant is floating. Your draft and conversation are preserved.');focusInput();return getState();
  }
  function full(){changeMode('full');say('Full Savant conversation opened.');requestAnimationFrame(()=>document.querySelector('#topbar-details')?.focus({preventScroll:true}));return getState();}
  function dock(position='right'){
    if(!['beside','left','right','bottom'].includes(position))return getState();
    changeMode('docked',{dock:position});say('Savant docked '+(position==='beside'?'beside navigation':position)+'.');focusInput();return getState();
  }
  function minimize(){
    if(state.mode!=='minimized')restoreMode=state.mode;
    changeMode('minimized');say('Savant minimized. Your conversation and draft are preserved.');minimized.focus({preventScroll:true});return getState();
  }
  function restore(){
    changeMode(state.mode==='minimized'?restoreMode:'floating');say('Savant restored.');focusInput();return getState();
  }
  window.SavantSpatial={getState,float,full,dock,minimize,restore,resize:()=>applyLayout()};

  function startGesture(event,kind){
    if(event.button!==0||!active()||gesture)return;
    if(kind==='move'&&state.mode!=='floating')return;
    if(kind==='resize'&&(state.mode!=='docked'||state.dock==='bottom'))return;
    event.preventDefault();closeMenu();
    const target=event.currentTarget;target.focus({preventScroll:true});
    gesture={kind,target,pointer:event.pointerId,startX:event.clientX,startY:event.clientY,startWidth:state.width,startPosition:state.position?{...state.position}:null,anchored:state.anchored,scale:bounds().scale,collapse:false};
    if(kind==='move')state.anchored=false;
    scene.classList.add('is-spatial-dragging');scene.dataset.spatialGesture=kind;target.setPointerCapture(event.pointerId);
  }
  function moveGesture(event){
    if(!gesture||event.pointerId!==gesture.pointer)return;
    event.preventDefault();const dx=(event.clientX-gesture.startX)/gesture.scale,dy=(event.clientY-gesture.startY)/gesture.scale;
    if(gesture.kind==='resize'){
      const raw=gesture.startWidth+dx*(state.dock==='right'?-1:1),range=limits();
      gesture.collapse=raw<224;scene.dataset.spatialCollapse=String(gesture.collapse);
      state.width=clamp(raw,range.min,range.max);applyLayout();
    }else{
      state.position={x:gesture.startPosition.x+dx,y:gesture.startPosition.y+dy};applyLayout(false);
    }
  }
  function endGesture(cancel=false){
    if(!gesture)return;
    const completed=gesture;gesture=null;scene.classList.remove('is-spatial-dragging');delete scene.dataset.spatialGesture;delete scene.dataset.spatialCollapse;
    if(completed.target.hasPointerCapture(completed.pointer))completed.target.releasePointerCapture(completed.pointer);
    if(cancel){state.width=completed.startWidth;state.position=completed.startPosition;state.anchored=completed.anchored;applyLayout();say('Move canceled.');return;}
    if(completed.kind==='resize'&&completed.collapse){state.width=completed.startWidth;float();}
    else{applyLayout();say(completed.kind==='resize'?'Savant width '+Math.round(state.width)+' pixels.':'Savant moved.');}
  }
  separator.addEventListener('pointerdown',event=>startGesture(event,'resize'));
  grip.addEventListener('pointerdown',event=>startGesture(event,'move'));
  [separator,grip].forEach(target=>{
    target.addEventListener('pointermove',moveGesture);
    target.addEventListener('pointerup',()=>endGesture());
    target.addEventListener('pointercancel',()=>endGesture(true));
    target.addEventListener('lostpointercapture',()=>{if(gesture)endGesture(true);});
  });
  separator.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();float();return;}
    const range=limits(),step=event.shiftKey?32:16;let width=state.width;
    if(event.key==='ArrowLeft')width+=state.dock==='right'?step:-step;
    else if(event.key==='ArrowRight')width+=state.dock==='right'?-step:step;
    else if(event.key==='Home')width=range.min;
    else if(event.key==='End')width=range.max;
    else return;
    event.preventDefault();state.width=clamp(width,range.min,range.max);applyLayout();say('Savant width '+Math.round(state.width)+' pixels.');
  });
  grip.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
    event.preventDefault();const b=bounds(),step=event.shiftKey?32:16;state.anchored=false;
    const width=mount.offsetWidth,height=mount.offsetHeight;
    if(event.key==='Home')state.position={x:b.left+12,y:b.top+12};
    else if(event.key==='End')state.position={x:b.right-width-12,y:b.bottom-height-12};
    else{state.position.x+=event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0;state.position.y+=event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0;}
    applyLayout();
  });
  floatingBar.querySelector('[data-spatial-full]').addEventListener('click',full);
  floatingBar.querySelector('[data-spatial-menu]').addEventListener('click',event=>openMenu(event.currentTarget));
  floatingBar.querySelector('[data-spatial-menu]').addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'){event.preventDefault();openMenu(event.currentTarget);}
  });
  floatingStatus.querySelector('[data-spatial-status]').addEventListener('click',full);
  minimized.addEventListener('click',restore);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&gesture){event.preventDefault();endGesture(true);}});
  host.addEventListener('savant-chat-render',syncStatus);
  document.addEventListener('savant-chat-metadata-change',syncStatus);
  document.addEventListener('savant-destination-change',event=>{
    if(!active())return;
    if(event.detail.open&&(state.mode==='floating'||state.mode==='minimized')){
      destinationReturn={mode:state.mode==='minimized'?restoreMode:state.mode,position:state.position?{...state.position}:null,anchored:state.anchored};
      changeMode('full',{temporary:true});
      // The destination already owns focus; opening a useful work area must not steal it.
    }else if(!event.detail.open&&destinationReturn){
      const previous=destinationReturn;destinationReturn=null;
      state.position=previous.position;state.anchored=previous.anchored;
      changeMode(previous.mode,{temporary:true});
    }
  });
  new MutationObserver(syncStatus).observe(frame,{attributes:true,attributeFilter:['data-work-state','data-response-state','data-identity-state']});
  new MutationObserver(()=>{
    if(stage.dataset.dock!==state.dock){state.dock=stage.dataset.dock;state.mode='docked';closeMenu();applyLayout();}
  }).observe(stage,{attributes:true,attributeFilter:['data-dock']});
  new ResizeObserver(scheduleLayout).observe(scene);new ResizeObserver(scheduleLayout).observe(mount);
  viewport.addEventListener('scroll',scheduleLayout,{passive:true});window.addEventListener('resize',scheduleLayout);window.addEventListener('scroll',scheduleLayout,{passive:true});
  window.addEventListener('hashchange',()=>{
    closeMenu();endGesture(true);
    if(active())applyLayout();else{frame.hidden=false;document.querySelector('#topbar-reopen').hidden=true;}
  });
  window.addEventListener('pagehide',()=>{endGesture(true);cancelAnimationFrame(layoutFrame);cancelAnimationFrame(notificationFrame);});
  syncStatus();applyLayout();
})();
