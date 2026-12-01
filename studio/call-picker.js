/* Campaign launch scheduling in the device's local time zone. */
(function (root) {
  'use strict';

  const stylesheet = new URL('call-picker.css?v=1124-portal', document.currentScript.src).href;
  // A call field opens in the host document even if that page never loaded Campaigns.
  function ensurePickerStyles(doc) {
    const link = doc.querySelector('link[data-cp-schedule-styles]');
    if (link?.href === stylesheet && !link.disabled) {
      if (link.sproutsPickerReady) return link.sproutsPickerReady;
      if (link.sheet) return true;
    }

    const next = doc.createElement('link');
    next.rel = 'stylesheet';
    next.href = stylesheet;
    next.setAttribute('data-cp-schedule-styles','');
    const promise = next.sproutsPickerReady = new Promise(resolve => {
      next.onload = () => { delete next.sproutsPickerReady; resolve(true); };
      next.onerror = () => { next.remove(); resolve(false); };
    });
    if (link) link.replaceWith(next);
    else doc.head.append(next);
    return promise;
  }

  const svg = (name, paths) => `<svg class="ic sm lucide lucide-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const calendar = svg('calendar-days', '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/>');
  const clock = svg('clock', '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>');
  const dateLabel = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric',year:'numeric'});
  const fullDay = new Intl.DateTimeFormat('en-US', {weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const monthLabel = new Intl.DateTimeFormat('en-US', {month:'long',year:'numeric'});
  const timeLabel = new Intl.DateTimeFormat('en-US', {hour:'numeric',minute:'2-digit',hour12:true});
  const pad = n => String(n).padStart(2,'0');
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const localDay = key => new Date(key+'T00:00');
  const monthStart = d => new Date(d.getFullYear(),d.getMonth(),1);

  function field() {
    return `<div class="cp-field" id="cpScheduleWrap" hidden>
      <span id="cpScheduleLabel">Start date and time</span>
      <button type="button" id="cpScheduleTrigger" class="tool cp-select-trigger cp-schedule-trigger" aria-labelledby="cpScheduleLabel cpScheduleValue" aria-describedby="cpScheduleTimezone" aria-haspopup="dialog" aria-expanded="false">
        ${calendar}<span id="cpScheduleValue" class="cp-muted">Select date and time</span>
      </button>
      <input type="hidden" id="cpScheduleDate">
      <small id="cpScheduleTimezone">Uses your device’s time zone.</small>
    </div>`;
  }

  function renderCalendar(month, today, selected, active, icon) {
    const first = new Date(month.getFullYear(),month.getMonth(),1-month.getDay());
    const days = Array.from({length:42}, (_,i) => {
      const day = new Date(first.getFullYear(),first.getMonth(),first.getDate()+i);
      const key = dayKey(day), inMonth = day.getMonth()===month.getMonth();
      if(!inMonth) return '<span class="cp-schedule-other-day" aria-hidden="true">'+day.getDate()+'</span>';
      return `<button type="button" class="cp-schedule-day" data-date="${key}" tabindex="${key===active?0:-1}" aria-label="${fullDay.format(day)}" aria-pressed="${key===selected}" ${key===today?'aria-current="date"':''} ${key<today?'disabled':''}>${day.getDate()}</button>`;
    }).join('');
    return `<div class="cp-schedule-month">
      <strong aria-live="polite">${monthLabel.format(month)}</strong>
      <div class="cp-schedule-month-actions">
        <button type="button" class="cp-icon" data-month="-1" aria-label="Previous month" ${month<=monthStart(localDay(today))?'disabled':''}>${icon('chevL')}</button>
        <button type="button" class="cp-icon" data-month="1" aria-label="Next month">${icon('chevR')}</button>
      </div></div>
      <div class="cp-schedule-weekdays" aria-hidden="true">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(day=>`<span>${day}</span>`).join('')}</div>
      <div class="cp-schedule-days" role="group" aria-label="Calendar days">${days}</div>`;
  }

  function renderTime(hour, minute, period) {
    const segment = ['AM','PM'].map(value=>`<button type="button" data-period="${value}" class="${period===value?'on':''}" aria-pressed="${period===value}">${value}</button>`).join('');
    return `<div class="cp-schedule-time">
      <label class="cp-field">Hour<input type="text" class="cp-input" inputmode="numeric" maxlength="2" data-time="hour" value="${hour}" autocomplete="off"></label>
      <span aria-hidden="true" class="cp-schedule-colon">:</span>
      <label class="cp-field">Minute<input type="text" class="cp-input" inputmode="numeric" maxlength="2" data-time="minute" value="${minute}" autocomplete="off"></label>
      <div class="cp-field"><span>Period</span><div class="seg" role="group" aria-label="AM or PM">${segment}</div></div>
    </div>`;
  }

  function mount(dialog, {open, close, position, icon = name => name==='chevL'
    ? svg('chevron-left','<path d="m15 18-6-6 6-6"/>')
    : svg('chevron-right','<path d="m9 18 6-6-6-6"/>'), dialogLabel, popupDocument=dialog.ownerDocument}) {
    const trigger = dialog.querySelector('#cpScheduleTrigger');
    if(!trigger) return;
    const value = dialog.querySelector('#cpScheduleDate');
    const display = dialog.querySelector('#cpScheduleValue');

    ensurePickerStyles(popupDocument);
    let opening = false;
    trigger.addEventListener('click', async () => {
      if(trigger.getAttribute('aria-expanded')==='true'){close();return;}
      if(opening)return;
      const ready = ensurePickerStyles(popupDocument);
      if(ready!==true) {
        opening=true;
        const loaded=await ready;
        opening=false;
        if(!trigger.isConnected || trigger.disabled || trigger.closest('[hidden]'))return;
        if(!loaded){
          let error=dialog.querySelector('[data-picker-load-error]');
          if(!error){
            error=dialog.ownerDocument.createElement('small');
            error.dataset.pickerLoadError='';
            error.setAttribute('role','alert');
            trigger.after(error);
          }
          error.textContent='Calendar could not load. Select the field to try again.';
          return;
        }
      }
      dialog.querySelector('[data-picker-load-error]')?.remove();
      const today = dayKey(new Date());
      const existing = value.value ? new Date(value.value) : null;
      let selected = existing && Number.isFinite(+existing) ? dayKey(existing) : '';
      let active = selected && selected>=today ? selected : today;
      let month = monthStart(localDay(active));
      let hour = existing ? pad(existing.getHours()%12||12) : '09';
      let minute = existing ? pad(existing.getMinutes()) : '00';
      let period = existing?.getHours()>=12 ? 'PM' : 'AM';
      let tab = 'date';

      const panel = open(trigger, '<div class="cp-choice-menu cp-schedule-picker" role="dialog" aria-label="Choose start date and time"></div>', Math.min(324,window.innerWidth-16));
      if(!panel) return;
      if(dialogLabel)panel.setAttribute('aria-label',dialogLabel());
      const pop = panel.closest('.pop');
      pop.classList.add('cp-schedule-pop');
      trigger.setAttribute('aria-expanded','true');

      function render(focus) {
        const tabs = [['date','Date',calendar],['time','Time',clock]].map(([id,label,mark])=>`<button type="button" id="cpScheduleTab-${id}" data-schedule-tab="${id}" class="${tab===id?'on':''}" role="tab" aria-selected="${tab===id}" aria-controls="cpSchedulePanel" tabindex="${tab===id?0:-1}">${mark}${label}</button>`).join('');
        panel.innerHTML = `<div class="seg cp-schedule-tabs" role="tablist" aria-label="Schedule fields">${tabs}</div>
          <div class="cp-schedule-panel" id="cpSchedulePanel" role="tabpanel" aria-labelledby="cpScheduleTab-${tab}">
            ${tab==='date'?renderCalendar(month,today,selected,active,icon):renderTime(hour,minute,period)}
            <p class="cp-schedule-error" role="alert" hidden></p>
          </div>
          <footer class="cp-schedule-footer">
            <span>${selected?dateLabel.format(localDay(selected)):'Select a date'}</span>
            <button type="button" class="btn primary sm" data-schedule-next ${tab==='date'&&!selected?'disabled':''}>${tab==='date'?'Continue':selected?'Apply':'Choose date'}</button>
          </footer>`;
        position(pop, trigger);
        if(focus) panel.querySelector(focus)?.focus({preventScroll:true});
      }

      function moveDate(next) {
        active = [dayKey(next),today].sort()[1];
        month = monthStart(localDay(active));
        render(`[data-date="${active}"]`);
      }

      panel.addEventListener('click', event => {
        const button = event.target.closest('button');
        if(!button || button.disabled) return;
        const {scheduleTab,month:direction,date,period:chosenPeriod} = button.dataset;
        if(scheduleTab) {
          if(tab!==scheduleTab) {tab=scheduleTab;render(`[data-schedule-tab="${tab}"]`);}
        } else if(direction) {
          month = new Date(month.getFullYear(),month.getMonth()+Number(direction),1);
          active = [dayKey(month),today].sort()[1];
          render(month<=monthStart(localDay(today))&&direction==='-1'?'[data-month="1"]':`[data-month="${direction}"]`);
        } else if(date) {
          selected=active=date;
          render(`[data-date="${active}"]`);
        } else if(chosenPeriod) {
          period=chosenPeriod;
          render(`[data-period="${period}"]`);
        } else if(button.hasAttribute('data-schedule-next')) {
          if(tab==='date'){tab='time';render('[data-time="hour"]');return;}
          if(!selected){tab='date';render(`[data-date="${active}"]`);return;}
          const message=panel.querySelector('.cp-schedule-error');
          let problem='';
          if(!hour || !minute || +hour<1 || +hour>12 || +minute>59) problem='Enter an hour from 1 to 12 and minutes from 00 to 59.';
          const time = pad(+hour%12+(period==='PM'?12:0))+':'+pad(+minute);
          const iso = selected+'T'+time;
          const planned = new Date(iso);
          if(!problem && (dayKey(planned)!==selected || pad(planned.getHours())+':'+pad(planned.getMinutes())!==time)) problem='Choose an available time in your device’s time zone.';
          if(!problem && planned.getTime()<=Date.now()) problem='Choose a future date and time.';
          if(problem){message.textContent=problem;message.hidden=false;position(pop,trigger);return;}
          value.value=iso;
          display.textContent=dateLabel.format(planned)+' · '+timeLabel.format(planned);
          display.classList.remove('cp-muted');
          value.dispatchEvent(new Event('input',{bubbles:true}));
          close();
          trigger.focus({preventScroll:true});
        }
      });

      panel.addEventListener('input', event => {
        const input = event.target;
        if(!input.dataset.time) return;
        input.value=input.value.replace(/[^0-9]/g,'').slice(0,2);
        if(input.dataset.time==='hour') hour=input.value;
        else minute=input.value;
        panel.querySelector('.cp-schedule-error').hidden=true;
      });

      panel.addEventListener('keydown', event => {
        const {key,target} = event;
        if(key==='Escape'){
          event.preventDefault();event.stopPropagation();close();trigger.focus({preventScroll:true});return;
        }
        if(target.dataset.scheduleTab && ['ArrowLeft','ArrowRight','Home','End'].includes(key)){
          event.preventDefault();
          tab=key==='Home'?'date':key==='End'?'time':tab==='date'?'time':'date';
          render(`[data-schedule-tab="${tab}"]`);
        }
        if(!target.dataset.date) return;
        const offsets = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
        const day = localDay(target.dataset.date);
        if(key in offsets){event.preventDefault();day.setDate(day.getDate()+offsets[key]);moveDate(day);}
        else if(key==='Home'||key==='End'){
          event.preventDefault();day.setDate(day.getDate()-day.getDay()+(key==='End'?6:0));moveDate(day);
        } else if(key==='PageUp'||key==='PageDown'){
          event.preventDefault();
          const next = new Date(day.getFullYear(),day.getMonth()+(key==='PageUp'?-1:1),1);
          next.setDate(Math.min(day.getDate(),new Date(next.getFullYear(),next.getMonth()+1,0).getDate()));
          moveDate(next);
        }
      });

      render(`[data-date="${active}"]`);
    });
  }

  root.SproutsLaunchSchedule = {field,mount,format:planned=>dateLabel.format(planned)+' · '+timeLabel.format(planned)};
})(window);
