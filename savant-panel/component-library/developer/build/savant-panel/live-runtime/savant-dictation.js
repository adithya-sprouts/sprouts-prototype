/* Custom in-composer dictation study. Audio and transcript are local fixtures. */
(() => {
  const host=document.querySelector('#input-component');
  if(!host)return;
  const composer=host.querySelector('#input-composer'),message=host.querySelector('#input-message');
  const trigger=host.querySelector('[data-input-mode="Dictation"]');
  const icon=name=>SavantLucide[name]||'';
  const sample='Find VP and above contacts at AI companies in the Bay Area.';
  const words=sample.split(' ');
  const transcript=document.createElement('div');
  transcript.className='dictation-transcript';transcript.hidden=true;
  transcript.setAttribute('aria-label','Dictation transcript');
  transcript.innerHTML='<span class="dictation-before"></span><em class="dictation-interim"></em><span class="dictation-after"></span><span class="dictation-placeholder">Ask Savant…</span>';
  message.before(transcript);
  const region=document.createElement('div');
  region.className='input-dictation';region.id='input-dictation';region.hidden=true;
  region.setAttribute('role','group');region.setAttribute('aria-label','Dictation controls');
  region.innerHTML=`<span class="dictation-label" role="status" aria-live="polite"></span>
    <button type="button" class="dictation-button" data-dictation-action="cancel" aria-label="Cancel dictation" title="Cancel dictation (Esc)">${icon('x')}</button>
    <span class="dictation-inline-status" aria-hidden="true" hidden></span>
    <div class="dictation-wave" aria-hidden="true">${Array.from({length:16},()=>'<span></span>').join('')}</div>
    <button type="button" class="dictation-button dictation-finish" data-dictation-action="finish" aria-label="Finish dictation" title="Finish dictation · keep text for editing">${icon('corner-down-right')}</button>
    <button type="button" class="dictation-button" data-dictation-action="retry" aria-label="Retry transcription" title="Retry transcription" hidden>${icon('rotate-ccw')}</button>`;
  trigger.before(region);trigger.setAttribute('aria-controls',region.id);
  const label=region.querySelector('.dictation-label'),status=region.querySelector('.dictation-inline-status');
  const finish=region.querySelector('[data-dictation-action=finish]'),retry=region.querySelector('[data-dictation-action=retry]');
  const waveNode=region.querySelector('.dictation-wave'),bars=[...waveNode.children];
  const beforeNode=transcript.querySelector('.dictation-before'),interimNode=transcript.querySelector('.dictation-interim');
  const afterNode=transcript.querySelector('.dictation-after'),placeholder=transcript.querySelector('.dictation-placeholder');
  const review=document.createElement('div');review.className='dictation-review';
  review.innerHTML=`<span class="motion-preview-label">Dictation</span><div class="motion-state-picker" role="group" aria-label="Dictation preview states">${[['idle','Off'],['listening','Listening'],['paused','Paused'],['transcribing','Transcribing'],['ready','Ready'],['error','Error']].map(([state,text])=>`<button type="button" data-dictation-preview="${state}" aria-pressed="${state==='idle'}">${text}</button>`).join('')}</div><span class="dictation-review-note">Simulated audio · hold mic or click for hands-free</span>`;
  const reviewHome=document.createComment('dictation preview controls');host.querySelector('.motion-preview-controls').after(reviewHome);
  let state='idle',original=null,reviewOriginal=null,partial='',elapsed=0,started=0;
  let frame=0,wordTimer=0,transcription=0,generation=0,inView=false,applyingTranscript=false;
  let gesture=null,ignoreClick=false;
  const active=()=>['listening','paused','transcribing','error'].includes(state);
  const seconds=()=>elapsed+(state==='listening'?(performance.now()-started)/1000:0);
  function clearTimers(){clearInterval(wordTimer);wordTimer=0;clearTimeout(transcription);transcription=0;generation++;}
  function snapshot(){return {value:message.value,start:message.selectionStart,end:message.selectionEnd};}
  function parts(text){
    const before=original.value.slice(0,original.start),after=original.value.slice(original.end);
    const insertion=text?((before&&!/\s$/.test(before)?' ':'')+text+(after&&!/^\s/.test(after)?' ':'')):'';
    return {before,after,insertion,caret:before.length+insertion.length};
  }
  function showTranscript(){
    if(!original)return;
    const {before,after,insertion}=parts(partial);
    beforeNode.textContent=before;interimNode.textContent=insertion;afterNode.textContent=after;
    // Keep a selected range visible until speech has actually started.
    if(!partial)beforeNode.textContent=original.value,afterNode.textContent='';
    placeholder.hidden=!!(original.value||partial);
    // Keep the new words in view without scrolling the page or hiding them
    // behind a long existing suffix when dictating into the middle of a draft.
    if(!partial){transcript.scrollTop=message.scrollTop;return;}
    const fragments=interimNode.getClientRects(),caret=fragments[fragments.length-1];
    if(!caret)return;
    const viewport=transcript.getBoundingClientRect();
    const scale=transcript.offsetWidth?viewport.width/transcript.offsetWidth:1;
    if(!scale)return;
    if(caret.bottom>viewport.bottom-4*scale)transcript.scrollTop+=(caret.bottom-viewport.bottom)/scale+4;
    else if(caret.top<viewport.top+4*scale)transcript.scrollTop-=(viewport.top-caret.top)/scale+4;
  }
  function wave(time){
    bars.forEach((bar,index)=>{
      const t=time-index*.09,x=index/(bars.length-1);
      const h=state==='listening'?Math.min(1,.13+(.3+.7*Math.pow(Math.sin(t*1.8),2))*Math.abs(Math.sin(t*7.3))*(.3+.7*Math.sin(Math.PI*x))):.13;
      bar.style.transform=`scaleY(${h.toFixed(3)})`;
    });
  }
  function animate(now){frame=0;wave(now/1000);frame=requestAnimationFrame(animate);}
  function syncMotion(){
    const moving=inView&&!document.hidden&&['listening','transcribing'].includes(state);
    region.dataset.motion=moving?'running':'paused';
    if(frame&&!moving){cancelAnimationFrame(frame);frame=0;}
    if(moving&&!frame)frame=requestAnimationFrame(animate);
    if(!frame)wave(2.4);
  }
  function tickWords(){
    const count=Math.min(words.length,Math.max(0,Math.floor((seconds()-.6)*3)));
    const next=words.slice(0,count).join(' ');
    if(next!==partial){partial=next;showTranscript();}
  }
  function render(){
    const update=()=>{renderState();if(!active())window.SavantComposer?.resize();};
    if(composer.motionController)composer.motionController.change(update);else update();
  }
  function renderState(){
    const busy=active();region.dataset.state=state;region.hidden=!busy;transcript.hidden=!busy;
    composer.classList.toggle('is-dictating',busy);composer.dataset.dictation=state;
    if(busy)host.querySelector('#input-status').textContent='';
    message.readOnly=busy;trigger.setAttribute('aria-pressed',String(state==='listening'));
    const names={listening:'Stop dictation',paused:'Resume dictation',transcribing:'Transcribing dictation',error:'Dictation unavailable'};
    trigger.setAttribute('aria-label',names[state]||'Dictation');
    trigger.title=state==='listening'?'Click to stop · release a hold to finish':state==='paused'?'Resume dictation':state==='transcribing'?'Transcribing…':'Hold to dictate · click for hands-free';
    trigger.disabled=['transcribing','error'].includes(state)||composer.dataset.busy==='true';
    host.querySelectorAll('.input-text-expand').forEach(button=>button.disabled=busy);
    label.textContent=({listening:'Listening. Release to finish, or click the microphone to stop.',paused:'Dictation paused.',transcribing:'Transcribing. Your text will be ready to edit.',ready:'Transcript ready. Edit before sending.',error:'Couldn’t transcribe. Retry or cancel.'})[state]||'';
    status.hidden=!['paused','transcribing','error'].includes(state);
    status.textContent=state==='paused'?'Paused':state==='error'?'Try again':'Transcribing';
    waveNode.hidden=state==='error';finish.hidden=!['listening','paused'].includes(state);retry.hidden=state!=='error';
    review.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dictationPreview===state)));
    clearInterval(wordTimer);wordTimer=0;
    if(state==='listening'){const token=generation;wordTimer=setInterval(()=>{if(token===generation&&state==='listening')tickWords();},120);}
    showTranscript();syncMotion();
  }
  function begin(next='listening',focus=true){
    if(window.__SAVANT_LIVE__){document.querySelector('#input-status').textContent='Connect your speech provider to enable dictation.';return;}
    if(composer.dataset.busy==='true')return;
    if(!original){original=snapshot();partial='';elapsed=0;}
    else if(state==='listening')elapsed=seconds();
    clearTimers();state=next;started=performance.now();
    message.blur();host.dispatchEvent(new CustomEvent('savant-dictation-start'));render();
    if(focus)trigger.focus({preventScroll:true});
  }
  function notifyInput(){applyingTranscript=true;message.dispatchEvent(new Event('input',{bubbles:true}));applyingTranscript=false;}
  function releaseGesture(){
    const old=gesture;gesture=null;
    if(old?.pointerId!==undefined&&trigger.hasPointerCapture?.(old.pointerId))trigger.releasePointerCapture(old.pointerId);
  }
  function cancel(focus=true){
    clearTimers();releaseGesture();
    const saved=original;state='idle';original=null;reviewOriginal=null;partial='';elapsed=0;
    if(saved){message.value=saved.value;message.setSelectionRange(saved.start,saved.end);}
    render();if(saved)notifyInput();
    if(focus)message.focus({preventScroll:true});
  }
  function togglePause(){
    if(state==='listening'){elapsed=seconds();state='paused';}
    else if(state==='paused'){state='listening';started=performance.now();}
    else return;
    render();trigger.focus({preventScroll:true});
  }
  function complete(focus=true){
    if(!original)return;
    clearTimers();const {before,after,insertion,caret}=parts(sample);
    message.value=before+insertion+after;state='ready';original=null;render();notifyInput();
    message.setSelectionRange(caret,caret);
    host.querySelector('#input-status').textContent='Transcript ready. Review and edit it before sending.';
    if(focus)message.focus({preventScroll:true});
  }
  function transcribe(focus=true,holdPreview=false){
    if(composer.dataset.busy==='true')return;
    if(!original)begin('paused',false);
    if(state==='listening'){elapsed=seconds();tickWords();}
    clearTimers();releaseGesture();state='transcribing';render();
    const cancelButton=region.querySelector('[data-dictation-action=cancel]');
    if(focus)cancelButton.focus({preventScroll:true});
    const token=generation;
    if(!holdPreview)transcription=setTimeout(()=>{
      if(token!==generation||state!=='transcribing')return;
      complete(focus&&(region.contains(document.activeElement)||document.activeElement===trigger));
    },900);
  }
  trigger.addEventListener('pointerdown',event=>{
    if(event.button!==0||trigger.disabled)return;
    event.preventDefault();reviewOriginal=null;ignoreClick=false;
    const was=state;gesture={pointerId:event.pointerId,start:performance.now(),was};
    trigger.setPointerCapture?.(event.pointerId);
    if(!active())begin();else if(state==='paused')togglePause();
  });
  trigger.addEventListener('pointerup',event=>{
    if(!gesture||gesture.pointerId!==event.pointerId)return;
    const held=performance.now()-gesture.start>=220,was=gesture.was;
    ignoreClick=true;releaseGesture();
    if(held||was==='listening')transcribe();
  });
  trigger.addEventListener('pointercancel',()=>{if(gesture){ignoreClick=true;cancel(false);}});
  trigger.addEventListener('lostpointercapture',()=>{if(gesture){ignoreClick=true;cancel(false);}});
  trigger.addEventListener('click',event=>{
    const ignorePointerClick=ignoreClick&&event.detail>0;ignoreClick=false;
    if(ignorePointerClick)return;
    if(trigger.disabled)return;
    reviewOriginal=null;if(!active())begin();else if(state==='listening')transcribe();else if(state==='paused')togglePause();
  });
  trigger.addEventListener('keydown',event=>{
    if(event.code!=='Space'||event.isComposing||trigger.disabled)return;
    event.preventDefault();if(event.repeat)return;reviewOriginal=null;
    gesture={start:performance.now(),was:state,keyboard:true};
    if(!active())begin();else if(state==='paused')togglePause();
  });
  trigger.addEventListener('keyup',event=>{
    if(event.code!=='Space'||!gesture?.keyboard)return;
    event.preventDefault();const held=performance.now()-gesture.start>=220,was=gesture.was;gesture=null;
    if(held||was==='listening')transcribe();
  });
  region.addEventListener('click',event=>{
    const action=event.target.closest('[data-dictation-action]')?.dataset.dictationAction;
    if(action==='cancel')cancel();else if(action==='finish'||action==='retry')transcribe();
  });
  review.addEventListener('click',event=>{
    const next=event.target.closest('[data-dictation-preview]')?.dataset.dictationPreview;if(!next)return;
    if(next==='idle'){cancel(false);return;}
    if(composer.dataset.busy==='true')return;
    if(next==='ready'&&state==='ready')return;
    if(!reviewOriginal)reviewOriginal={...(original||snapshot())};
    if(!active())original={...reviewOriginal};
    if(state==='ready'&&next!=='ready'){message.value=reviewOriginal.value;message.setSelectionRange(reviewOriginal.start,reviewOriginal.end);}
    if(next==='ready'){if(state!=='ready')complete(false);return;}
    partial=words.slice(0,8).join(' ');elapsed=3.5;
    if(next==='transcribing'){transcribe(false,true);return;}
    begin(next,false);
  });
  host.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&active()&&!host.querySelector('dialog[open]')){event.preventDefault();cancel();}
  });
  host.addEventListener('savant-dictation-reset',()=>cancel(false));
  host.addEventListener('savant-submit',()=>cancel(false));
  message.addEventListener('input',()=>{
    if(!applyingTranscript)reviewOriginal=null;
    if(state==='ready'&&!applyingTranscript){state='idle';render();}
  });
  function placeReview(){
    if(location.hash==='#panel')document.querySelector('.panel-review-controls').after(review);else reviewHome.after(review);
    review.hidden=!['#panel','#input'].includes(location.hash);syncMotion();
  }
  window.addEventListener('hashchange',()=>{cancel(false);placeReview();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){releaseGesture();if(state==='listening'){elapsed=seconds();state='paused';render();}}else syncMotion();
  });
  new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;syncMotion();}).observe(region);
  window.addEventListener('pagehide',()=>cancel(false));
  placeReview();render();
})();
