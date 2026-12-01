// The field lives with the call draft. Its popup uses the product's own campaign
// scheduler and overlay styles in the surrounding Sprouts document.
function mountFollowupPicker(form,session) {
  const shared=window.SproutsLaunchSchedule;
  const owner=parent.document, field=form.querySelector('.cs-date');
  const trigger=field.querySelector('#cpScheduleTrigger'), input=field.querySelector('#cpScheduleDate');
  const label=field.querySelector('#cpScheduleLabel'), display=field.querySelector('#cpScheduleValue');
  const error=field.querySelector('#followup-date-error');
  field.querySelector('#cpScheduleWrap').hidden=false;
  field.querySelector('#cpScheduleTimezone').textContent=Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/_/g,' ');
  trigger.setAttribute('aria-describedby','cpScheduleTimezone followup-date-error');
  input.value=session.nextDate||'';
  if(input.value && Number.isFinite(Date.parse(input.value))){
    display.textContent=shared.format(new Date(input.value));
    display.classList.remove('cp-muted');
  }
  let close=()=>{};
  function position(pop,anchor) {
    const frame=window.frameElement.getBoundingClientRect();
    const r=anchor.getBoundingClientRect(), gap=8;
    const width=parent.innerWidth,height=parent.innerHeight;
    const below=frame.top+r.bottom+6,above=frame.top+r.top-pop.offsetHeight-6;
    pop.style.left=Math.max(gap,Math.min(frame.left+r.left,width-pop.offsetWidth-gap))+'px';
    pop.style.top=Math.max(gap,Math.min(below+pop.offsetHeight<=height-gap?below:above,height-pop.offsetHeight-gap))+'px';
  }
  function open(anchor,html,width) {
    close();
    const portal=owner.createElement('div');
    portal.className='sprouts-schedule-overlay';
    const pop=owner.createElement('div');
    pop.className='pop pai-component-menu cp-dialog-choice';
    pop.setAttribute('popover','manual');
    pop.style.margin='0';pop.style.minWidth=width+'px';
    pop.innerHTML=html;portal.append(pop);owner.body.append(portal);pop.showPopover();
    const lifetime=new AbortController(), events={capture:true,signal:lifetime.signal};
    const observer=new MutationObserver(()=>{if(!trigger.isConnected||field.hidden)close();});
    observer.observe(document.querySelector('#view'),{childList:true,subtree:true});
    close=()=>{
      lifetime.abort();observer.disconnect();portal.remove();
      trigger.setAttribute('aria-expanded','false');close=()=>{};
    };
    const outside=e=>{if(!pop.contains(e.target)&&!anchor.contains(e.target))close();};
    document.addEventListener('pointerdown',outside,events);owner.addEventListener('pointerdown',outside,events);
    const reposition=()=>position(pop,anchor);
    window.addEventListener('scroll',reposition,{...events,passive:true});
    parent.addEventListener('resize',reposition,events);
    window.addEventListener('pagehide',close,events);
    pop.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const controls=[...pop.querySelectorAll('button:not(:disabled),input:not(:disabled)')].filter(el=>el.tabIndex>=0);
      if((e.shiftKey && e.target===controls[0]) || (!e.shiftKey && e.target===controls.at(-1))){
        e.preventDefault();close();anchor.focus({preventScroll:true});
      }
    });
    return pop.firstElementChild;
  }
  shared.mount(field,{open,close:()=>close(),position,popupDocument:owner,dialogLabel:()=>label.textContent});
  function clearError() {
    trigger.removeAttribute('aria-invalid');error.hidden=true;error.textContent='';
  }
  function show(needed,outcome) {
    close();clearError();
    field.hidden=!needed;trigger.disabled=!needed;
    label.textContent=sessionDateLabel(outcome);
  }
  function selectedInstant() {
    const selected=new Date(input.value);
    return Number.isFinite(+selected)?selected.toISOString():'';
  }
  input.addEventListener('input',()=>{clearError();session.nextDate=selectedInstant();persist();});
  show(sessionDispositions().find(item=>item.label===session.outcome)?.requiresDate,session.outcome);
  return {
    show,
    value:()=>field.hidden?'':selectedInstant(),
    valid(){
      if(field.hidden||Date.parse(input.value)>Date.now())return true;
      error.textContent=input.value?'Choose a future date and time.':'Choose a date and time to save this outcome.';
      error.hidden=false;trigger.setAttribute('aria-invalid','true');trigger.focus();
      return false;
    }
  };
}
