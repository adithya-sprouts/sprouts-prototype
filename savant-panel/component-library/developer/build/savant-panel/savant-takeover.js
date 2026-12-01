/* Local product-use choreography. The shared conversation job owns execution;
   this layer owns only presentation and a bounded sample-contact UI action. */
(() => {
  'use strict';
  let active=null,view=null,raf=0,flight=null,observer=null,suspendedFlight=null,holding=false,nativeRun=null;
  const motion={travel:220,arrival:180,dwell:120,press:100,feedback:520};
  const phases=['Opening Global Search','Finding AI leaders in the Bay Area','Checking role and location','Opening the first matching contact','Reviewing the contact details','Comparing the next contact','Returning to your results','Selecting Maya Chen for review','Selecting Arjun Mehta for review'];
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sceneFrame=()=>document.querySelector('.panel-search-context');
  const current=()=>window.SavantChat?.getCurrent();
  const valid=run=>active===run&&current()?.id===run.chatId&&window.SavantStudio?.isBusy(run.chatId)&&(!nativeRun||nativeRun.valid());
  const reduced=()=>media.matches||new URLSearchParams(location.search).get('takeoverMotion')==='reduce';
  function html(widget){
    const noun=widget.recordKind==='account'?'account':'contact';
    const outcome=[widget.found?'24 contacts found.':'Your results are preserved.',widget.reviewed?`Reviewed ${widget.reviewed} ${widget.reviewed===1?'profile':'profiles'}.`:'',widget.selected?`${widget.selected} ${noun}${widget.selected===1?' is':'s are'} selected for review.`:''].filter(Boolean).join(' ');
    const label=widget.status==='running'?widget.phase:widget.status==='completed'?outcome:widget.status==='error'?'The workspace is unavailable. Try again when it loads.':'Savant stopped. Your current results are preserved.';
    const running=widget.status==='running';
    const monitor=typeof SavantLucide==='object'?SavantLucide.monitor||'':'';
    return `<div class="takeover-receipt" data-state="${running?'running':'settled'}" role="status">${running?`<span class="takeover-receipt-icon" aria-hidden="true">${monitor}<span class="takeover-receipt-bars"><i></i><i></i><i></i></span></span>`:''}<span class="takeover-receipt-label">${escape(label)}</span></div>`;
  }
  function ensureView(){
    const frame=nativeRun?window.frameElement:sceneFrame(),doc=nativeRun?.document||frame?.contentDocument;
    if(!doc?.querySelector('main#content'))return false;
    if(view?.doc===doc&&!nativeRun)return true;
    removeView();
    const style=null; // Loaded with the scene, before the first flight is measured.
    const root=doc.createElement('section');root.className='savant-takeover';root.hidden=true;root.setAttribute('aria-label','Savant computer use');
    root.innerHTML=`<div class="takeover-edge" aria-hidden="true"><div class="takeover-energy"></div></div>
      <div class="takeover-aura" aria-hidden="true"></div>
      <div class="takeover-pointer" aria-hidden="true"><span class="takeover-spot"></span><span class="takeover-pulse"></span><svg class="takeover-arrow" viewBox="0 0 32 36"><defs><linearGradient id="savant-cursor-fill" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop class="takeover-fill-start" offset="0"/><stop class="takeover-fill-middle" offset=".5"/><stop class="takeover-fill-end" offset="1"/></linearGradient><linearGradient id="savant-cursor-sheen"><stop offset="0" stop-color="#a8adb7" stop-opacity="0"/><stop offset=".4" stop-color="#a8adb7"/><stop offset=".5" stop-color="#ffffff"/><stop offset=".6" stop-color="#a8adb7"/><stop offset="1" stop-color="#a8adb7" stop-opacity="0"/></linearGradient><clipPath id="savant-cursor-clip"><path d="M4 7C3.8 3.4 7.4 1.5 10.2 3.8L28 18.5C31 21 29.5 25 26.2 25H19.6C17.2 25 15.7 25.8 14.2 27.5L9.7 32.5C7.4 35.2 4.8 33.5 4.6 30.6L4 7Z"/></clipPath></defs><path d="M4 7C3.8 3.4 7.4 1.5 10.2 3.8L28 18.5C31 21 29.5 25 26.2 25H19.6C17.2 25 15.7 25.8 14.2 27.5L9.7 32.5C7.4 35.2 4.8 33.5 4.6 30.6L4 7Z" fill="url(#savant-cursor-fill)" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><g clip-path="url(#savant-cursor-clip)"><g class="takeover-fill-sheen"><rect x="2" y="-14" width="16" height="64" transform="rotate(-32 16 18)" fill="url(#savant-cursor-sheen)"/></g></g></svg></div>
      <div class="takeover-dock"><span class="takeover-dock-orb handoff-orb" data-state="thinking" data-theme="light" data-pace="1.6" data-reduced-motion="respect" aria-hidden="true"><span class="savant-orb-motion"><img src="./assets/savant-orb-paused.png" alt=""></span></span><span class="takeover-dock-copy"><strong>Savant is using Sprouts</strong><span class="takeover-phase" role="status" aria-live="polite" aria-atomic="true"></span></span><span class="takeover-dock-divider" aria-hidden="true"></span><button type="button" class="takeover-stop"><span class="takeover-stop-square" aria-hidden="true"></span>Stop Savant</button></div>`;
    if(nativeRun)nativeRun.mount(root);else doc.body.append(root);
    if(nativeRun)root.querySelector('.takeover-dock-orb img').src=new URL('./assets/savant-orb-paused.png',location.href).href;
    view={root,doc,frame,style,pointer:root.querySelector('.takeover-pointer'),phase:root.querySelector('.takeover-phase'),stop:root.querySelector('.takeover-stop')};
    view.stop.addEventListener('click',stop);
    doc.addEventListener('visibilitychange',visibilityChanged);
    view.root.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();stop();}});
    observer=new ResizeObserver(()=>{position();if(flight&&active)moveTo(active,flight.selector,flight.action,flight.key);});
    observer.observe(doc.querySelector('main#content'));observer.observe(frame);
    return true;
  }
  function position(){
    if(!view)return false;
    const main=view.doc.querySelector('main#content'),r=nativeRun?.getBounds?.()||main?.getBoundingClientRect();
    const frameVisible=view.frame.getBoundingClientRect();
    const visible=r&&r.width>80&&r.height>80&&frameVisible.width>0&&frameVisible.height>0&&!main.hidden;
    view.root.classList.toggle('is-concealed',!visible);syncHolding();
    if(!visible)return false;
    const left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(view.doc.documentElement.clientWidth,r.right),bottom=Math.min(view.doc.documentElement.clientHeight,r.bottom);
    view.root.style.left=left+'px';view.root.style.top=top+'px';view.root.style.width=Math.max(0,right-left)+'px';view.root.style.height=Math.max(0,bottom-top)+'px';
    view.root.classList.toggle('is-compact',right-left<480);view.root.classList.toggle('is-tight',right-left<320);
    return true;
  }
  function removeView(){cancelFlight();view?.doc.removeEventListener('visibilitychange',visibilityChanged);observer?.disconnect();observer=null;view?.root.remove();view?.style?.remove();view=null;}
  function syncHolding(){
    if(!view)return;
    const visible=!document.hidden&&!view.doc.hidden&&!view.root.hidden&&!view.pointer.hidden&&!view.root.classList.contains('is-concealed');
    view.pointer.classList.toggle('is-holding',holding&&!!active&&valid(active)&&visible);
  }
  function cancelFlight(){cancelAnimationFrame(raf);raf=0;flight=null;holding=false;if(view){view.pointer.classList.remove('is-moving','is-acquiring','is-clicking','is-holding');view.pointer.style.setProperty('--cursor-swivel','0deg');}}
  function close(){
    const chatFrame=document.querySelector('#topbar-frame');if(chatFrame)chatFrame.dataset.takeoverActive='false';
    active=null;suspendedFlight=null;cancelFlight();nativeRun?.dispose();nativeRun=null;
    if(view){view.root.dataset.state='idle';view.root.hidden=true;view.pointer.hidden=true;}
  }
  function stop(){document.dispatchEvent(new CustomEvent('savant-stop-request'));}
  function target(selector){
    const result=typeof selector==='function'?selector():view?.doc.querySelector(selector),node=result?.node||result,r=typeof result?.rect==='function'?result.rect():node?.getBoundingClientRect(),b=view?.root.getBoundingClientRect();
    if(!r||!b||r.width<=0||r.height<=0)return null;
    const left=Math.max(r.left,b.left),top=Math.max(r.top,b.top),right=Math.min(r.left+r.width,b.left+b.width),bottom=Math.min(r.top+r.height,b.top+b.height);
    if(right<=left||bottom<=top)return null;
    const x=left+Math.min((right-left)*.5,90)-b.left,y=top+Math.min((bottom-top)*.5,12)-b.top;
    if(x<8||x>b.width-16||y<8||y>b.height-16)return null;
    return {node,x,y};
  }
  function moveTo(run,selector,action=null,key=String(run.phase)){
    cancelFlight();
    if(!valid(run)||!view||!position())return;
    if(document.hidden||view.doc.hidden){suspendedFlight={selector,action,key};return;}
    suspendedFlight=null;
    const dest=target(selector);if(!dest){view.pointer.hidden=true;if(nativeRun)stop();return;}
    const pointer=view.pointer;pointer.hidden=false;
    const start=run.point||{x:Math.max(32,dest.x-120),y:Math.min(view.root.clientHeight-150,dest.y+140)};
    let began=performance.now(),pausedAt=null,pressed=false,performed=false,locked=null;
    if(run.actions.has(key))action=null;
    const journey={selector,action,key};flight=journey;
    view.root.classList.toggle('is-reduced',reduced());pointer.classList.add('is-moving');
    function tick(now){
      if(!valid(run)||!view){cancelFlight();return;}
      if(document.hidden||view.doc.hidden){pausedAt??=now;raf=requestAnimationFrame(tick);return;}
      if(pausedAt!==null){began+=now-pausedAt;pausedAt=null;}
      // Freeze the landing point after press: the clicked control may disappear.
      const end=pressed?locked:target(selector);if(!end){cancelFlight();pointer.hidden=true;return;}
      const low=reduced(),elapsed=now-began,travel=low?0:motion.travel,arrival=low?0:motion.arrival;
      const t=travel?Math.min(1,elapsed/travel):1,e=1-Math.pow(1-t,3);
      const bend=Math.sin(Math.PI*e)*Math.min(20,Math.abs(end.x-start.x)*.08+8);
      const point={x:start.x+(end.x-start.x)*e,y:start.y+(end.y-start.y)*e-bend};run.point=point;
      pointer.style.transform=`translate3d(${point.x}px,${point.y}px,0)`;
      const direction=end.x>=start.x?1:-1;
      const settle=arrival?Math.max(0,Math.min(1,(elapsed-travel)/arrival)):1;
      const swivel=low?0:elapsed<travel?direction*10*Math.sin(Math.PI*t):direction*44*Math.sin(settle*Math.PI*2)*(1-settle);
      pointer.style.setProperty('--cursor-swivel',swivel+'deg');
      pointer.classList.toggle('is-moving',t<1);pointer.classList.toggle('is-acquiring',t===1&&!pressed);
      const pressAt=travel+arrival+motion.dwell;
      if(elapsed>=pressAt&&!pressed){
        pressed=true;locked=end;pointer.classList.remove('is-acquiring');
        if(action)pointer.classList.add('is-clicking');
      }
      if(action&&pressed&&!performed&&elapsed>=pressAt+motion.press){
        performed=true;
        // Stop, a replaced target or a disabled control must never commit a click.
        if(end.node.isConnected&&!end.node.disabled&&(typeof selector==='function'?((value)=>value?.node||value)(selector()):view.doc.querySelector(selector))===end.node&&!run.actions.has(key)){
          run.actions.add(key);
          const focused=document.activeElement,sceneFocused=view.doc.activeElement;
          if(typeof action==='function'){if(action()===false){stop();return;}}
          else if(action==='select'){if(!end.node.checked)end.node.click();}
          else end.node.click();
          if(action==='profile'){
            const name=view.doc.querySelector('#studio-record-name')?.textContent?.trim();if(name)run.reviewed.add(name);
          }
          if(sceneFocused===view.stop||sceneFocused?.matches?.('input,textarea'))sceneFocused.focus({preventScroll:true});
          if(focused?.closest?.('#input-component'))focused.focus({preventScroll:true});
        }
      }
      if(elapsed<pressAt+motion.press+motion.feedback)raf=requestAnimationFrame(tick);
      else{raf=0;flight=null;pointer.classList.remove('is-clicking','is-acquiring');holding=true;syncHolding();}
    }
    raf=requestAnimationFrame(tick);
  }
  function start(chatId,intent={},commit){
    if(current()?.id!==chatId||!window.SavantStudio)return false;
    close();
    const nativeHost=window.parent!==window?window.parent?.SavantWorkspaceTakeover:null;
    if(nativeHost){nativeRun=nativeHost.createRun(stop);if(!nativeRun){window.SavantChat.append({id:crypto.randomUUID(),role:'assistant',text:'Open a Global Search or Prospects results table, then ask me to review its records. Close any open dialog first.'});return false;}}
    if(!ensureView()){close();window.SavantChat.append({id:crypto.randomUUID(),role:'assistant',text:'The workspace is still loading. Try computer use again in a moment.'});return false;}
    const nativeSteps=nativeRun?.steps;
    const runPhases=nativeSteps?nativeSteps.map(step=>step.label):phases.map((label,index)=>intent.preserveResults&&index===1?'Reviewing your current shortlist':label);
    const run={chatId,messageId:crypto.randomUUID(),point:null,phase:0,actions:new Set(),reviewed:new Set(),found:false};
    const patch=change=>{if(current()?.id!==chatId)return;const message=current().messages.find(m=>m.id===run.messageId);if(message)window.SavantChat.updateMessage(run.messageId,{widget:{...message.widget,...change}});};
    window.SavantChat.append({id:run.messageId,role:'assistant',text:'',widget:{type:'takeover',status:'running',phase:runPhases[0]}});
    window.SavantStudio.runTask(chatId,runPhases[0],intent,()=>{
      const outcome=nativeRun?.outcome()||{found:run.found,reviewed:run.reviewed.size,selected:view?.doc.querySelectorAll('[data-select-id]:checked').length||0};
      close();patch({status:'completed',...outcome});
    },{steps:runPhases,delay:runPhases.length*4000,activity:false,cancelReceipt:false,
      onPhase(index,label){
        active=run;run.phase=index;
        const chatFrame=document.querySelector('#topbar-frame');if(chatFrame)chatFrame.dataset.takeoverActive='true';
        if(index===0&&!nativeSteps)window.SavantWorkspace?.navigate('global-search');
        view.root.classList.toggle('is-reduced',reduced());view.root.hidden=false;view.root.dataset.state='running';view.phase.textContent=`${index+1} of ${runPhases.length} · ${label}`;position();patch({phase:label});
        if(nativeSteps){const step=nativeSteps[index];moveTo(run,step.target,step.action,String(index));return;}
        if(index===0)moveTo(run,'main#content .crumb .ent');
        if(index===1){run.waitingResults=typeof commit==='function';commit?.();run.found=typeof commit==='function';if(!run.waitingResults)moveTo(run,'.studio-filter-chips');}
        if(index===2){run.waitingResults=false;moveTo(run,'.studio-filter-chips .fchip:last-child');}
        if(index===3)moveTo(run,'[data-open-record="sample-contact-01"]','profile');
        if(index===4)moveTo(run,'.studio-record-fields');
        if(index===5)moveTo(run,'[data-record-step="1"]','profile');
        if(index===6)moveTo(run,'[data-close-record]','close');
        if(index===7)moveTo(run,'[data-select-id="sample-contact-01"]','select');
        if(index===8)moveTo(run,'[data-select-id="sample-contact-02"]','select');
      },
      onCancel(){close();patch({status:'stopped'});}
    });
    return run.messageId;
  }
  document.querySelector('#topbar-component')?.addEventListener('savant-chat-render',()=>{if(active&&current()?.id!==active.chatId)close();});
  document.addEventListener('savant-spatial-change',()=>{position();if(flight&&active)moveTo(active,flight.selector,flight.action,flight.key);});
  function visibilityChanged(){
    const hidden=document.hidden||!!view?.doc.hidden;
    view?.root.classList.toggle('is-paused',hidden);
    if(hidden){
      const wasHolding=holding;suspendedFlight=flight||suspendedFlight;cancelFlight();holding=wasHolding;
    }else if(active&&suspendedFlight){const pending=suspendedFlight;moveTo(active,pending.selector,pending.action,pending.key);}
    else syncHolding();
  }
  document.addEventListener('visibilitychange',visibilityChanged);
  window.addEventListener('message',event=>{
    if(!active||event.origin!==location.origin||event.source!==sceneFrame()?.contentWindow)return;
    if(event.data?.type==='savant-preview-results-rendered'&&event.data.key==='ai-bay-area'&&active.waitingResults&&valid(active)){active.waitingResults=false;moveTo(active,'.studio-filter-chips');}
    if(event.data?.type==='savant-memory-settings'||(event.data?.type==='savant-preview-workspace'&&event.data.route!=='global-search'))stop();
  });
  sceneFrame()?.addEventListener('load',()=>{if(active)stop();removeView();});
  media.addEventListener('change',()=>{if(view)view.root.classList.toggle('is-reduced',reduced());if(flight&&active)moveTo(active,flight.selector,flight.action,flight.key);});
  window.SavantTakeover={start,html};
})();
