/* Weekly sending windows: 24-hour pointer and keyboard editing. */
(function (root,factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SproutsScheduleGrid=api;
})(typeof window==='undefined'?globalThis:window,function () {
  'use strict';
  const dayNames={Mon:'Monday',Tue:'Tuesday',Wed:'Wednesday',Thu:'Thursday',Fri:'Friday',Sat:'Saturday',Sun:'Sunday'};
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const snap=value=>clamp(Math.round((Number.isFinite(value)?value:0)/15)*15,0,1440);
  function minutes(time) {
    if(time==='24:00')return 1440;
    if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
    const [hours,mins]=time.split(':').map(Number);return hours*60+mins;
  }
  function clock(value) {
    value=clamp(Math.round(value),0,1440);
    return String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
  }
  function dragRange(original,mode,anchor,position) {
    let start=clamp(original.start,0,1425),end=clamp(original.end,start+15,1440);
    if(mode==='start')start=clamp(snap(position),0,end-15);
    else if(mode==='end')end=clamp(snap(position),start+15,1440);
    else if(mode==='move') {
      const duration=end-start;
      start=clamp(start+snap(position)-snap(anchor),0,1440-duration);end=start+duration;
    } else {
      start=Math.min(snap(anchor),snap(position));end=Math.max(snap(anchor),snap(position));
      if(end-start<15){start=clamp(start,0,1425);end=start+15;}
    }
    return {start,end};
  }
  function render(windows,{E,checkbox}) {
    const ticks=Array.from({length:9},(_,index)=>index*3);
    return `<section class="cp-schedule-grid" data-schedule-timeline aria-label="Weekly sending hours">
      <div class="cp-schedule-grid-scroll"><table class="cp-schedule-timetable" data-column-dnd="off"><colgroup><col class="cp-grid-day-column"><col></colgroup>
        <thead><tr><th scope="col">Sending days</th><th scope="col"><div class="cp-grid-axis" aria-label="24-hour time scale">${ticks.map(hour=>`<span style="left:${hour/24*100}%" class="${hour===0?'first':hour===24?'last':''}">${String(hour).padStart(2,'0')}:00</span>`).join('')}</div></th></tr></thead>
        <tbody>${windows.map(window=>{
          const start=minutes(window.from)??540,end=minutes(window.to)??1020,name=dayNames[window.day];
          return `<tr data-schedule-row="${E(window.day)}" data-grid-enabled="${!!window.enabled}"><th scope="row"><div class="cp-grid-day">${checkbox(window.day,window.enabled,`data-schedule-day="${E(window.day)}" aria-label="Enable ${name}"`)}<span class="cp-grid-day-summary" data-grid-summary>${window.enabled?clock(start)+'–'+clock(end):'Off'}</span></div></th>
            <td><div class="cp-grid-track" data-grid-track="${E(window.day)}" title="Drag to set ${name.toLowerCase()} sending hours" aria-label="${name} sending hours">
              <div class="cp-grid-window" data-grid-window role="group" tabindex="${window.enabled?0:-1}" aria-label="${name} sending window" style="left:${start/1440*100}%;width:${(end-start)/1440*100}%" ${window.enabled?'':'hidden'}>
                <span class="cp-grid-handle" data-grid-handle="start" role="slider" tabindex="${window.enabled?0:-1}" aria-label="${name} start time" aria-valuemin="0" aria-valuemax="${end-15}" aria-valuenow="${start}" aria-valuetext="${clock(start)}"></span>
                <span class="cp-grid-window-label" aria-hidden="true">${clock(start)}–${clock(end)}</span>
                <span class="cp-grid-handle" data-grid-handle="end" role="slider" tabindex="${window.enabled?0:-1}" aria-label="${name} end time" aria-valuemin="${start+15}" aria-valuemax="1440" aria-valuenow="${end}" aria-valuetext="${clock(end)}"></span>
              </div><span class="cp-grid-off" aria-hidden="true" ${window.enabled?'hidden':''}>Drag to add hours</span>
              <input type="hidden" data-schedule-window="${E(window.day)}" data-boundary="from" value="${E(window.from)}"><input type="hidden" data-schedule-window="${E(window.day)}" data-boundary="to" value="${E(window.to)}">
            </div></td></tr>`;
        }).join('')}</tbody></table></div>
      <p class="cp-grid-help">Drag to set a range. Drag its edges to resize or the middle to move it.</p>
    </section>`;
  }
  function mount(host,windows,onChange=()=>{}) {
    let gesture=null;
    const rowFor=day=>host.querySelector(`[data-schedule-row="${day}"]`);
    const windowFor=day=>windows.find(window=>window.day===day);
    function paint(day) {
      const window=windowFor(day),row=rowFor(day),start=minutes(window.from),end=minutes(window.to);
      if(!row)return;
      const bar=row.querySelector('[data-grid-window]'),handles=[...bar.querySelectorAll('[data-grid-handle]')];
      row.dataset.gridEnabled=String(window.enabled);
      row.querySelector('[data-schedule-day]').checked=window.enabled;
      row.querySelector('[data-grid-summary]').textContent=window.enabled?window.from+'–'+window.to:'Off';
      row.querySelector('[data-boundary=from]').value=window.from;
      row.querySelector('[data-boundary=to]').value=window.to;
      bar.hidden=!window.enabled;bar.tabIndex=window.enabled?0:-1;
      bar.style.left=start/1440*100+'%';bar.style.width=(end-start)/1440*100+'%';
      bar.setAttribute('aria-label',`${dayNames[day]} sending window ${window.from} to ${window.to}. Arrow keys move the window.`);
      bar.querySelector('.cp-grid-window-label').textContent=window.from+'–'+window.to;
      bar.classList.toggle('is-short',end-start<210);
      row.querySelector('.cp-grid-off').hidden=window.enabled;
      handles.forEach(handle=>{
        const isStart=handle.dataset.gridHandle==='start';
        handle.tabIndex=window.enabled?0:-1;
        handle.setAttribute('aria-valuenow',String(isStart?start:end));
        handle.setAttribute('aria-valuetext',isStart?window.from:window.to);
        handle.setAttribute('aria-valuemin',String(isStart?0:start+15));
        handle.setAttribute('aria-valuemax',String(isStart?end-15:1440));
      });
    }
    function update(day,range,enabled=true) {
      const window=windowFor(day);
      Object.assign(window,{from:clock(range.start),to:clock(range.end),enabled});
      paint(day);onChange(day,{...window});
    }
    const point=(track,x)=>clamp((x-track.getBoundingClientRect().left)/track.getBoundingClientRect().width*1440,0,1440);
    function pointerdown(event) {
      if(event.button!==0||gesture)return;
      const track=event.target.closest('[data-grid-track]');if(!track||!host.contains(track))return;
      const day=track.dataset.gridTrack,window=windowFor(day),handle=event.target.closest('[data-grid-handle]');
      const mode=handle?.dataset.gridHandle||(event.target.closest('[data-grid-window]')?'move':'draw');
      const anchor=point(track,event.clientX),original={start:minutes(window.from),end:minutes(window.to)};
      gesture={track,day,mode,anchor,original,pointer:event.pointerId,enabled:window.enabled};
      event.preventDefault();track.setPointerCapture(event.pointerId);
      update(day,mode==='draw'?dragRange(original,mode,anchor,anchor):original);
      (handle||track.querySelector('[data-grid-window]')).focus({preventScroll:true});
    }
    function pointermove(event) {
      if(!gesture||event.pointerId!==gesture.pointer)return;
      update(gesture.day,dragRange(gesture.original,gesture.mode,gesture.anchor,point(gesture.track,event.clientX)));
    }
    function finish(cancel=false) {
      if(!gesture)return;
      const previous=gesture;gesture=null;
      if(cancel)update(previous.day,previous.original,previous.enabled);
      if(previous.track.hasPointerCapture(previous.pointer))previous.track.releasePointerCapture(previous.pointer);
    }
    function pointerup(event){if(gesture&&event.pointerId===gesture.pointer){pointermove(event);finish();}}
    function pointercancel(){finish(true);}
    function change(event) {
      const checkbox=event.target.closest('[data-schedule-day]');if(!checkbox)return;
      const day=checkbox.dataset.scheduleDay,window=windowFor(day);
      window.enabled=checkbox.checked;paint(day);onChange(day,{...window});event.stopPropagation();
    }
    function keydown(event) {
      if(event.key==='Escape'&&gesture){event.preventDefault();finish(true);return;}
      const target=event.target.closest('[data-grid-handle],[data-grid-window]');
      if(!target||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();
      const day=target.closest('[data-grid-track]').dataset.gridTrack,window=windowFor(day);
      if(!window.enabled)return;
      const original={start:minutes(window.from),end:minutes(window.to)},mode=target.dataset.gridHandle||'move';
      const value=mode==='end'?original.end:original.start,delta=(event.shiftKey?60:15)*(['ArrowLeft','ArrowDown'].includes(event.key)?-1:1);
      const position=event.key==='Home'?0:event.key==='End'?1440:value+delta;
      update(day,dragRange(original,mode,value,position));
    }
    const events={pointerdown,pointermove,pointerup,pointercancel,change,keydown};
    for(const [name,handler]of Object.entries(events))host.addEventListener(name,handler);
    windows.forEach(window=>paint(window.day));
    return {dispose(){finish(true);for(const [name,handler]of Object.entries(events))host.removeEventListener(name,handler);}};
  }
  return {minutes,clock,dragRange,render,mount};
});
