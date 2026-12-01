/* Apply the approved reference presentation without replacing Savant's state engine. */
(() => {
  'use strict';
  const host = document.querySelector('#input-component');
  const composer = host?.querySelector('#input-composer');
  if (!composer) return;
  const message = host.querySelector('#input-message'), shell = host.querySelector('#input-composer-shell');
  const row = host.querySelector('.input-bottom'), add = host.querySelector('#input-add');
  const plan = host.querySelector('[data-input-mode="Plan first"]'), mic = host.querySelector('[data-input-mode="Dictation"]');
  const voice = host.querySelector('[data-input-mode="Voice mode"]'), send = host.querySelector('#input-send');
  const region = host.querySelector('#input-dictation'), finish = region.querySelector('[data-dictation-action=finish]');
  const cancel = region.querySelector('[data-dictation-action=cancel]'), attachments = host.querySelector('#input-attachments');
  const status = host.querySelector('#input-status');
  const spinner = SavantLucide['loader-circle'].replace('class="','class="cr-spinner ');
  const voiceIcon = SavantLucide['audio-lines'];
  const stopIcon = SavantLucide.square.replace('fill="none"','fill="currentColor"');
  const originalVoice = voice.innerHTML, originalFinish = finish.innerHTML;
  const nodes = [add, plan, message, mic, voice, send, region];
  const homes = new Map(nodes.map(node => { const marker = document.createComment('merged input home'); node.before(marker); return [node, marker]; }));
  const glow = document.createElement('div'); glow.className = 'cr-glow-clip si-main-glow'; glow.setAttribute('aria-hidden', 'true');
  glow.innerHTML = '<div class="cr-glow"></div>'; glow.hidden = true; composer.prepend(glow);
  const caption = document.createElement('div'); caption.className = 'si-voice-caption'; caption.setAttribute('aria-hidden', 'true');
  const captionText = document.createElement('p'); caption.append(captionText); composer.before(caption);
  const wave = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); wave.classList.add('si-wave'); wave.setAttribute('viewBox', '0 0 480 28'); wave.setAttribute('preserveAspectRatio', 'none'); wave.setAttribute('aria-hidden', 'true'); region.append(wave);
  let barCount=160;
  const lines = Array.from({ length:160 }, (_, i) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [key, value] of Object.entries({ x1:i*3+1, x2:i*3+1, y1:14, y2:14, opacity:0 })) line.setAttribute(key, String(value));
    wave.append(line); return line;
  });
  const transcribing = document.createElement('span'); transcribing.className = 'si-transcribing'; transcribing.setAttribute('aria-hidden', 'true'); transcribing.innerHTML = spinner; region.append(transcribing);
  const active = () => location.hash === '#panel';
  let mounted = false, mode = 'idle', voiceGeneration = 0, voiceTimer = 0, finishTimer = 0, drawnVoiceMode = null;
  let waveFrame = 0, samples = Array(160).fill(null), waveStarted = 0, lastWave = 0, lastDictation = null, loadingStarted = 0, loadingFrom = [];
  let gesturePointer = false, gestureKeyboard = false, gestureFrame = 0;
  let voiceOwner = '', voiceChat = null, partialVoiceId = '', ownedVoiceWork = false, lastVoiceText = '', voicePlan = false, lastVoiceMessage = null;
  let voicePresentation = null, voiceEntrance = null, skipVoiceMotion = false;
  const voiceDock = document.createElement('div'); voiceDock.className='si-session-dock'; voiceDock.hidden=true;
  voiceDock.innerHTML='<button type="button" class="si-session-button si-session-type" data-session-action="type" aria-label="Type a message" data-tooltip="Type a message">'+SavantLucide.keyboard+'</button><div class="si-session-status" role="status" aria-live="polite"><span class="si-session-dot" aria-hidden="true"></span><span data-voice-status>Listening</span></div><button type="button" class="si-session-button" data-session-action="mute" aria-label="Mute voice" data-tooltip="Mute voice">'+SavantLucide['volume-2']+'</button><button type="button" class="si-session-button si-session-end" data-session-action="end" aria-label="End voice" data-tooltip="End voice">'+stopIcon+'</button>';
  composer.append(voiceDock);
  const typeBar=document.createElement('div');typeBar.className='si-session-typebar';typeBar.hidden=true;
  typeBar.innerHTML='<div class="si-session-typebar-clip"><div class="si-session-typebar-controls"><button type="button" data-session-action="resume">'+voiceIcon+'<span>Return to voice</span></button><button type="button" data-session-action="end">End voice</button></div></div>';
  composer.before(typeBar);
  const planBanner=document.createElement('div');planBanner.className='si-plan-banner';planBanner.hidden=true;
  planBanner.innerHTML='<span class="si-plan-banner-icon" aria-hidden="true">'+SavantLucide.lightbulb+'</span><div class="si-plan-banner-copy"><strong>Plan mode</strong><span>Review before acting</span></div><button type="button" class="input-notice-dismiss" data-plan-dismiss aria-label="Turn off Plan mode" data-tooltip="Turn off Plan mode">'+SavantLucide.x+'</button>';
  composer.before(planBanner);
  planBanner.querySelector('[data-plan-dismiss]').addEventListener('click',()=>{if(window.SavantComposer.getContext().plan)plan.click();(voicePresentation==='voice'?plan:message).focus({preventScroll:true});});
  const voiceSession=window.SavantVoiceSession.create({
    onTranscript(text,detail){
      const chat=voiceChat;if(!chat)return;
      if(detail.cancelled){if(partialVoiceId){const index=chat.messages.findIndex(item=>item.id===partialVoiceId);if(index>=0)chat.messages.splice(index,1);partialVoiceId='';if(window.SavantChat?.getCurrent()?.id===voiceOwner)window.SavantChat.render();}return;}
      if(window.SavantChat?.getCurrent()?.id!==voiceOwner)return;
      const turnContext=detail.final?window.SavantComposer.takeVoiceContext():null;
      if(detail.final){
        if(window.SavantChat.updateTitle)window.SavantChat.updateTitle({text});
        else if(chat.title==='New chat')chat.title=window.SavantChat.suggestTitle?.({text})||'People search';
      }
      const update={text,voicePending:!detail.final,...(turnContext?{files:turnContext.files,reply:turnContext.reply,skill:turnContext.skill,plan:turnContext.plan}:{})};
      if(!partialVoiceId)partialVoiceId=window.SavantChat.append({role:'user',voice:true,...update});
      else window.SavantChat.updateMessage(partialVoiceId,update);
      if(detail.final){window.SavantLiveHooks?.voiceContext(detail.utteranceId,turnContext);partialVoiceId='';ownedVoiceWork=true;lastVoiceText=text;voicePlan=turnContext.plan;lastVoiceMessage={...update,voice:true};}
    },
    onReply(text){
      if(window.SavantChat?.getCurrent()?.id!==voiceOwner)return;
      ownedVoiceWork=false;window.SavantComposer.setBusy(false);
      if(window.SavantHostClient?.submitVoice(voiceOwner,lastVoiceMessage||{text:lastVoiceText,plan:voicePlan,voice:true}))return;
      const intent=window.SavantStudio?.classify({text:lastVoiceText});
      if(voicePlan&&intent&&intent.kind!=='unsupported')window.SavantStudio.request(voiceOwner,intent,true);
      else window.SavantChat.append({role:'assistant',text,voice:true});
    },
    onChange(state){
      mode=state.active?'active':'idle';
      if(state.phase==='thinking'&&ownedVoiceWork&&composer.dataset.busy!=='true')window.SavantComposer?.setBusy(true);
      sync();
    }
  });
  function clearVoiceTimers() { voiceGeneration++; clearTimeout(voiceTimer); clearTimeout(finishTimer); }
  function stopVoice(immediate = false) {
    skipVoiceMotion=immediate;
    if(immediate){voiceEntrance?.cancel();voiceEntrance=null;composer.motionController?.cancel();}
    clearVoiceTimers();voiceSession.end();
    if(ownedVoiceWork){ownedVoiceWork=false;if(window.SavantChat?.getCurrent()?.id===voiceOwner)window.SavantComposer?.setBusy(false);}
    voiceOwner='';voiceChat=null;partialVoiceId='';mode='idle';captionText.textContent='';sync();skipVoiceMotion=false;
  }
  function startVoice() {
    if(!mounted||composer.dataset.busy==='true'||composer.classList.contains('is-dictating'))return;
    voiceChat=window.SavantChat?.getCurrent();voiceOwner=voiceChat?.id||'';voiceSession.start();
    status.textContent='Connecting voice…';
    voiceDock.querySelector('[data-session-action="mute"]').focus({preventScroll:true});
  }
  // Crossfade only the changing controls. Add, Plan and the composer surface
  // stay painted throughout; fading their parent creates a visible blink.
  function captureVoiceControls(container){
    const bounds=composer.getBoundingClientRect(),scale=bounds.width/composer.offsetWidth||1;
    return [...container.children].filter(node=>node!==add&&node!==plan&&node.getClientRects().length).map(node=>{
      const rect=node.getBoundingClientRect(),style=getComputedStyle(node),ghost=node.cloneNode(true);
      ghost.className='si-mode-ghost';ghost.removeAttribute('id');ghost.setAttribute('aria-hidden','true');ghost.inert=true;
      ghost.querySelectorAll('[id]').forEach(child=>child.removeAttribute('id'));
      const descendants=[...node.querySelectorAll('*')];ghost.querySelectorAll('*').forEach((child,index)=>{const visual=getComputedStyle(descendants[index]);for(const key of ['width','height','font','color','fill','stroke','strokeWidth','display','alignItems','gap'])child.style[key]=visual[key];});
      for(const key of ['font','color','background','border','borderRadius','padding','boxSizing','display','alignItems','justifyContent','gap','lineHeight','letterSpacing','whiteSpace'])ghost.style[key]=style[key];
      Object.assign(ghost.style,{position:'absolute',left:(rect.left-bounds.left)/scale+'px',top:(rect.top-bounds.top)/scale+'px',width:rect.width/scale+'px',height:rect.height/scale+'px',margin:'0',pointerEvents:'none',zIndex:'4',resize:'none',overflow:'hidden'});
      return ghost;
    });
  }
  function setVoicePresentation() {
    const state=voiceSession.getState();
    const presentation=state.active?(state.typing?'typing':'voice'):'text';
    const changed=voicePresentation!==presentation, previous=voicePresentation;
    // Cache before mutation: composer observers may re-enter sync while the
    // existing motion controller is measuring its final layout.
    voicePresentation=presentation;
    const draw=()=>{
      voiceDock.hidden=presentation!=='voice';typeBar.hidden=presentation!=='typing';typeBar.inert=presentation!=='typing';
      composer.classList.toggle('si-session-listening',presentation==='voice');
      composer.classList.toggle('si-session-typing',presentation==='typing');
      composer.dataset.voicePhase=state.phase;
      if(presentation==='voice'){
        if(add.parentNode!==voiceDock)voiceDock.prepend(add);
        if(plan.parentNode!==voiceDock)add.after(plan);
      }else{
        if(plan.parentNode!==row)row.insertBefore(plan,message);
        if(add.parentNode!==row)row.insertBefore(add,plan);
      }
      planBanner.hidden=!window.SavantComposer.getContext().plan;
      const chatFrame=document.getElementById('topbar-frame');
      if(chatFrame){chatFrame.dataset.voiceActive=String(presentation==='voice');chatFrame.dataset.voicePhase=state.active?(state.muted?'muted':state.phase):'idle';}
      if(changed&&previous!==null&&presentation!=='voice')window.SavantComposer?.resize();
    };
    if(changed&&previous!==null){
      voiceEntrance?.cancel();voiceEntrance=null;
      const quiet=skipVoiceMotion||document.hidden||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const motion=composer.motionController;
      const outgoing=quiet?[]:captureVoiceControls(previous==='voice'?voiceDock:row);
      if(motion){if(quiet)motion.suspend(draw);else motion.change(draw);}else draw();
      if(!quiet){
        const animations=[];
        for(const ghost of outgoing){composer.append(ghost);const animation=ghost.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-2px)'}],{duration:140,easing:'ease-out'});animation.onfinish=()=>ghost.remove();animation.oncancel=()=>ghost.remove();animations.push(animation);}
        const incoming=presentation==='voice'?[...voiceDock.children]:[message,mic,voice,send];
        for(const node of incoming){if(node===add||node===plan||!node.getClientRects().length)continue;animations.push(node.animate([{opacity:.3},{opacity:1}],{duration:200,easing:'cubic-bezier(.22,1,.36,1)'}));}
        voiceEntrance={cancel(){animations.forEach(animation=>animation.cancel());outgoing.forEach(node=>node.remove());}};
      }
    }else draw();
    const label=state.muted?'Muted':({listening:'Listening',thinking:'Responding',speaking:'Speaking',typing:'Typing'})[state.phase]||'Listening';
    voiceDock.querySelector('[data-voice-status]').textContent=label;
    const mute=voiceDock.querySelector('[data-session-action="mute"]');
    mute.setAttribute('aria-label',state.muted?'Unmute voice':'Mute voice');mute.setAttribute('aria-pressed',String(state.muted));mute.dataset.tooltip=state.muted?'Unmute voice':'Mute voice';
    mute.innerHTML=state.muted?SavantLucide['volume-x']:SavantLucide['volume-2'];
    voice.innerHTML=voiceIcon;voice.setAttribute('aria-label','Voice mode');voice.setAttribute('aria-pressed',String(state.active));voice.dataset.tooltip='Start a voice conversation';
    voice.classList.remove('si-voice-stop','si-voice-finishing');voice.removeAttribute('aria-disabled');
  }
  host.addEventListener('click',event=>{
    const control=event.target.closest('[data-session-action]');if(!control)return;
    const action=control.dataset.sessionAction;
    if(action==='mute')voiceSession.mute();
    else if(action==='type'){voiceSession.type();message.focus({preventScroll:true});}
    else if(action==='resume'){voiceSession.resume();voiceDock.querySelector('[data-session-action="type"]').focus({preventScroll:true});}
    else if(action==='end'){stopVoice();message.focus({preventScroll:true});}
  });
  document.getElementById('topbar-component')?.addEventListener('savant-chat-render',()=>{
    if(voiceSession.getState().active&&window.SavantChat?.getCurrent()?.id!==voiceOwner)stopVoice(true);
  });
  document.addEventListener('savant-stop-request',()=>{if(voiceSession.getState().active){ownedVoiceWork=false;voiceSession.interrupt();}});
  window.SavantInlineVoice={start:startVoice,end:stopVoice,inspect:()=>voiceSession.getState()};
  new ResizeObserver(()=>{
    const width=wave.clientWidth;if(!width)return;
    barCount=Math.max(12,Math.min(160,Math.floor(width/3)));
    wave.setAttribute('viewBox',`0 0 ${barCount*3} 28`);
    lines.forEach((line,i)=>{line.style.display=i<160-barCount?'none':'';line.setAttribute('x1',String((i-(160-barCount))*3+1));line.setAttribute('x2',String((i-(160-barCount))*3+1));});
  }).observe(wave);
  function resetWave() {
    samples = Array(160).fill(2); waveStarted = performance.now(); lastWave = 0;
    lines.forEach(line => { line.setAttribute('opacity', '1'); line.setAttribute('y1', '13'); line.setAttribute('y2', '15'); });
  }
  function drawWave(time) {
    if (composer.dataset.dictation === 'transcribing' || time - lastWave >= 38) {
      const t = (time-waveStarted)/1000;
      let value = 2+Math.pow(Math.max(0,Math.sin(t*1.25)*.45+Math.sin(t*3.7)*.25+.3),1.4)*22;
      if (composer.dataset.dictation === 'transcribing') {
        const elapsed = (time-loadingStarted)/1000, blend = Math.min(1, elapsed/.18);
        samples = samples.map((_, i) => {
          const x = (i-(160-barCount))/Math.max(1,barCount-1);
          const center = .5-.32*Math.cos(elapsed*Math.PI/1.05);
          const pulse = 2+20*Math.exp(-Math.pow((x-center)/.24,4));
          return (loadingFrom[i] || 2)*(1-blend)+pulse*blend;
        });
      } else { samples.push(value); samples.shift(); }
      lines.forEach((line,i) => { const h = samples[i] || 0; line.setAttribute('opacity', samples[i] === null ? '0' : '1'); line.setAttribute('y1', String(14-h/2)); line.setAttribute('y2', String(14+h/2)); });
      lastWave = time;
    }
  }
  function waveLoop(time) {
    waveFrame = 0;
    if (!mounted || document.hidden || region.dataset.motion !== 'running' || !['listening','transcribing'].includes(composer.dataset.dictation)) return;
    drawWave(time); waveFrame = requestAnimationFrame(waveLoop);
  }
  function syncWave() {
    const state = composer.dataset.dictation;
    if (state === 'listening' && lastDictation !== 'listening') resetWave();
    if (state === 'transcribing' && lastDictation !== 'transcribing') { loadingStarted = performance.now(); loadingFrom = samples.slice(); }
    lastDictation = state;
    const moving = mounted && !document.hidden && region.dataset.motion === 'running' && ['listening','transcribing'].includes(state);
    if (!moving && waveFrame) { cancelAnimationFrame(waveFrame); waveFrame = 0; }
    if (moving && !waveFrame) waveFrame = requestAnimationFrame(waveLoop);
  }
  function sync() {
    if (!mounted) return;
    voiceSession.setBusy(composer.dataset.busy === 'true');
    const context = window.SavantComposer.getContext();
    composer.classList.toggle('si-has-content', !!context.text || context.files.length > 0 || !!context.skill);
    composer.classList.toggle('si-voice-on', mode !== 'idle');
    host.classList.toggle('si-voice-active', mode === 'active');
    if (composer.dataset.inlineVoice !== mode) composer.dataset.inlineVoice = mode;
    caption.setAttribute('aria-hidden', 'true');
    setVoicePresentation(); syncWave();
    const held = gesturePointer || gestureKeyboard;
    composer.classList.toggle('si-gesture-active', held);
    if (composer.classList.contains('is-dictating') && !held && document.activeElement === mic) {
      const target = composer.dataset.dictation === 'transcribing' ? cancel : !finish.hidden ? finish : cancel;
      target.focus({ preventScroll:true });
    }
  }
  const preparedImages=new WeakSet(),pendingImages=new Map();
  function clearImageLoader(image,record){
    clearTimeout(record.timer);image.removeEventListener('load',record.load);image.removeEventListener('error',record.error);
    pendingImages.delete(image);
  }
  function cancelImageLoaders(detachedOnly=false){
    for(const [image,record] of pendingImages){
      if(detachedOnly&&record.card.isConnected&&attachments.contains(record.card))continue;
      clearImageLoader(image,record);preparedImages.delete(image);
      record.card.classList.remove('si-loading');record.card.removeAttribute('aria-busy');record.preview.removeAttribute('aria-busy');record.loader.remove();
    }
  }
  function prepareImage(card,image){
    if(preparedImages.has(image))return;
    preparedImages.add(image);
    const preview=card.querySelector('.input-attachment-art');
    const loader=document.createElement('span');loader.className='si-image-loader';loader.setAttribute('aria-hidden','true');
    loader.innerHTML='<span class="si-image-spinner"></span>';preview.append(loader);
    const record={card,preview,loader,started:performance.now(),timer:0,resolving:false,load:null,error:null};
    pendingImages.set(image,record);card.classList.add('si-loading');card.setAttribute('aria-busy','true');preview.setAttribute('aria-busy','true');
    const current=()=>mounted&&pendingImages.get(image)===record&&card.isConnected&&attachments.contains(card);
    const resolve=success=>{
      if(!current())return;
      record.timer=setTimeout(()=>{
        if(!current())return;
        clearImageLoader(image,record);card.classList.remove('si-loading');card.setAttribute('aria-busy','false');preview.setAttribute('aria-busy','false');
        card.classList.toggle('si-image-error',!success);
        if(!success){loader.classList.add('is-error');loader.textContent='No preview';preview.title='Image preview unavailable. You can remove this attachment.';}
      },Math.max(0,650-(performance.now()-record.started)));
    };
    record.load=async()=>{
      if(record.resolving||!current())return;record.resolving=true;
      try{if(image.decode)await image.decode();resolve(image.naturalWidth>0);}catch{resolve(false);}
    };
    record.error=()=>{if(record.resolving)return;record.resolving=true;resolve(false);};
    image.addEventListener('load',record.load,{once:true});image.addEventListener('error',record.error,{once:true});
    // Local/cached images may finish before insertion, but still get the same
    // visible preparation feedback. This is preview loading, not upload progress.
    if(image.complete){if(image.naturalWidth>0)record.load();else record.error();}
  }
  function decorateAttachments() {
    cancelImageLoaders(true);
    if (!mounted) return;
    attachments.querySelectorAll('.input-attachment').forEach(card => {
      card.classList.add('si-reference-card');
      if (card.classList.contains('input-attachment-text') || card.classList.contains('sv-file-attachment')) return;
      if (!card.querySelector('.si-attachment-name')) {
        const name = (card.querySelector('.input-attachment-remove')?.getAttribute('aria-label') || '').replace(/^Remove /,'');
        const label = document.createElement('span'); label.className = 'si-attachment-name'; label.textContent = name; label.setAttribute('aria-hidden','true'); card.append(label);
      }
      const image = card.querySelector('img');
      if (image) prepareImage(card,image);
    });
  }
  function prepareTextLayout() {
    if (!mounted) return;
    // Always measure the compact lane, even when currently expanded. This keeps
    // the wrap threshold stable across typing, programmatic edits and resizing.
    composer.classList.remove('si-expanded');
    message.style.height = '28px';
    const expanded = message.value.includes('\n') || message.scrollHeight > 29;
    composer.classList.toggle('si-expanded', expanded);
  }
  function mount() {
    if (mounted) return;
    mounted = true; composer.prepareTextLayout = prepareTextLayout; host.classList.add('si-merged'); nodes.forEach(node => row.append(node));
    finish.innerHTML = SavantLucide.check; glow.hidden = false; drawnVoiceMode = null;
    decorateAttachments(); sync(); window.SavantComposer.resize();
  }
  function unmount() {
    if (!mounted) return;
    cancelImageLoaders();
    stopVoice(true); mounted = false; delete composer.prepareTextLayout; composer.classList.remove('si-expanded'); gesturePointer = gestureKeyboard = false;
    cancelAnimationFrame(gestureFrame); cancelAnimationFrame(waveFrame); waveFrame = 0;
    planBanner.hidden=true;
    host.classList.remove('si-merged','si-voice-active'); composer.classList.remove('si-has-content','si-voice-on','si-gesture-active');
    nodes.forEach(node => homes.get(node).after(node));
    attachments.querySelectorAll('.si-reference-card').forEach(card => card.classList.remove('si-reference-card'));
    finish.innerHTML = originalFinish; voice.innerHTML = originalVoice; voice.setAttribute('aria-label','Voice mode'); voice.setAttribute('aria-pressed','false'); voice.dataset.tooltip='Start a voice conversation';
    voice.classList.remove('si-voice-stop','si-voice-finishing'); voice.removeAttribute('aria-disabled'); glow.hidden = true; window.SavantComposer.resize();
  }
  function route() { active() ? mount() : unmount(); }
  document.addEventListener('savant-voice-request', event => {
    if (!mounted) return;
    event.stopImmediatePropagation(); mode === 'idle' ? startVoice() : stopVoice();
  }, true);
  host.addEventListener('pointerdown',event=>{if(mounted && event.target.closest('[data-input-mode="Dictation"]')===mic && event.button===0 && !mic.disabled){gesturePointer=true;sync();}},true);
  host.addEventListener('keydown',event=>{if(mounted && event.target===mic && event.code==='Space' && !event.repeat && !mic.disabled){gestureKeyboard=true;sync();}},true);
  const releaseGesture = event => {
    if (event.type === 'keyup' && event.code !== 'Space') return;
    if (event.type === 'keyup') gestureKeyboard = false; else gesturePointer = false;
    cancelAnimationFrame(gestureFrame); gestureFrame = requestAnimationFrame(sync);
  };
  mic.addEventListener('lostpointercapture',releaseGesture);
  document.addEventListener('pointerup',releaseGesture); document.addEventListener('pointercancel',releaseGesture); document.addEventListener('keyup',releaseGesture);
  host.addEventListener('keydown', event => {
    if (!event.defaultPrevented && event.key === 'Escape' && mode !== 'idle' && !host.querySelector('dialog[open]')) { event.preventDefault(); stopVoice(); message.focus({preventScroll:true}); }
  });
  for (const name of ['savant-dictation-start','savant-dictation-reset']) host.addEventListener(name,()=>stopVoice(true));
  document.addEventListener('savant-destination-change',event=>{if(event.detail?.open)stopVoice(true);});
  document.addEventListener('savant-spatial-change',event=>{if(event.detail?.mode==='minimized')stopVoice(true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){gesturePointer=gestureKeyboard=false;composer.classList.remove('si-gesture-active');stopVoice(true);}syncWave();});
  window.addEventListener('pagehide',()=>{cancelImageLoaders();stopVoice(true);cancelAnimationFrame(waveFrame);waveFrame=0;});
  host.addEventListener('input',sync);
  host.addEventListener('savant-attachment-added',()=>{decorateAttachments();sync();if(voicePresentation==='voice')add.focus({preventScroll:true});});
  new MutationObserver(sync).observe(plan,{attributes:true,attributeFilter:['aria-pressed']});
  new MutationObserver(()=>{decorateAttachments();sync();}).observe(attachments,{childList:true,subtree:true});
  new MutationObserver(syncWave).observe(region,{attributes:true,attributeFilter:['data-motion']});
  new MutationObserver(sync).observe(composer,{attributes:true,attributeFilter:['class','data-busy','data-dictation']});
  new ResizeObserver(()=>{if(mounted)caption.style.setProperty('--si-caption-height',Math.max(60,captionText.scrollHeight)+'px');}).observe(captionText);
  window.addEventListener('pageshow',()=>{if(mounted)decorateAttachments();});
  window.addEventListener('hashchange',route); route();
})();
