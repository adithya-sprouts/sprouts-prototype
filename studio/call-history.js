// Shared call facts for campaign contacts, history and call records.
window.SproutsCallHistory=(()=>{
  const icons=new URL('icons/',document.currentScript.src);
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const mark=(name,classes='ch-icon')=>'<i class="'+classes+'" aria-hidden="true" style="--glyph:url('+new URL(name+'.svg',icons).href+')"></i>';
  const primaryOutcomes=[
    {label:'Interested',icon:'handshake',tone:'green'},
    {label:'Meeting booked',icon:'calendar-days',tone:'blue'},
    {label:'Callback later',icon:'clock',tone:'amber'},
    {label:'Not interested',icon:'phone-off',tone:'pink'}
  ];
  const outcomes={
    ...Object.fromEntries(primaryOutcomes.map(({label,icon,tone})=>[label.toLowerCase(),[({green:'positive',blue:'followup',amber:'warning',pink:'negative'})[tone],icon]])),
    'qualified opportunity':['positive','target'],'follow-up requested':['followup','arrow-right'],
    'interested, follow up':['positive','handshake'],'follow up':['warning','clock'],
    'call not answered':['quiet','phone-missed'],'not answered':['quiet','phone-missed'],'no answer':['quiet','phone-missed'],
    'do not call again':['blocked','flag'],'wrong number':['quiet','phone-off'],
    'yet to call':['quiet','phone-outgoing'],'on call':['followup','phone'],'call in progress':['followup','phone'],
    'voicemail':['quiet','voicemail'],'voicemail left':['quiet','voicemail'],'called':['quiet','check'],
    'outcome pending':['quiet','clock']
  };
  function pill(label,tone,glyph,extra=''){
    return '<span class="ch-outcome'+(extra?' dialer-hours-status':'')+'" data-tone="'+tone+'"'+extra+'>'+mark(glyph)+safe(label)+'</span>';
  }
  function outcome(label){
    const [tone,glyph]=outcomes[String(label).trim().toLowerCase()]||['quiet','tag'];
    return pill(label||'Outcome unavailable',tone,glyph);
  }
  function outcomeIcon(label,classes='ch-icon'){
    return mark((outcomes[String(label).trim().toLowerCase()]||['quiet','tag'])[1],classes);
  }
  function hours(value){
    return pill(value.label,value.state==='working'?'positive':'quiet',value.state==='working'?'briefcase-business':'clock',
      ' data-state="'+safe(value.state)+'" title="'+safe(value.hint)+'"');
  }
  function mode(label){
    if(!label)return '—';
    return '<span class="ch-mode">'+mark(label==='Autopilot'?'bot':'mic')+safe(label)+'</span>';
  }
  function identity(person) {
    const name=person.name||'Contact';
    const initials=name.split(/\s+/).slice(0,2).map(s=>s[0]).join('');
    return '<span class="ch-person"><span class="ch-avatar" aria-hidden="true">'+safe(initials)+(person.photo?'<img src="'+safe(person.photo)+'" alt="" onerror="this.remove()">':'')+'</span><span><strong>'+safe(name)+'</strong>'+(person.company?'<small>'+SproutsDialerIdentity.company(person.company)+'</small>':'')+'</span></span>';
  }
  function duration(seconds){
    const value=Math.floor(Number(seconds));
    if(!Number.isFinite(value)||value<=0)return '—';
    const minutes=Math.floor(value/60),rest=String(value%60).padStart(2,'0');
    return minutes>=60?Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')+':'+rest:minutes+':'+rest;
  }
  function followup(record){
    if(!record)return {label:'',date:''};
    const label=record.meeting?.title||record.nextAction||({
      'Meeting booked':'Meeting booked','Callback later':'Call back','Follow-up requested':'Follow up',
      'Do not call again':'Added to the Do Not Call list','Asked not to be called':'Added to the Do Not Call list'
    })[record.outcome]||'';
    const value=record.meeting?.startsAt||record.nextDate;
    const date=value&&Number.isFinite(+new Date(value))?new Date(value).toISOString():'';
    return {label:label||(date?'Follow up':''),date};
  }
  function nextStep(record){
    const {label,date}=followup(record);if(!label&&!date)return '—';
    let when='';
    if(date){
      const options={month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'};
      const timezone=record.meeting?.timezone||record.meeting?.timeZone;
      try{when=new Date(date).toLocaleString(undefined,{...options,...(timezone?{timeZone:timezone}:{})});}
      catch{when=new Date(date).toLocaleString(undefined,options);}
    }
    return '<span class="ch-next-step"><span>'+safe(label)+'</span>'+(date?'<small><time datetime="'+date+'">'+safe(when)+'</time></small>':'')+'</span>';
  }
  function meetingFacts(record){
    if(!record?.meeting&&record?.outcome!=='Meeting booked')return [];
    const meeting=record.meeting||{},rows=[],start=new Date(meeting.startsAt||record.nextDate||'');
    const timezone=meeting.timezone||meeting.timeZone;
    const format=(date,options,zone=timezone)=>{
      try{return date.toLocaleString('en-US',{...options,...(zone?{timeZone:zone}:{})});}
      catch{return date.toLocaleString('en-US',options);}
    };
    const duration=Number(meeting.durationMinutes),hasDuration=Number.isFinite(duration)&&duration>0;
    if(Number.isFinite(+start)){
      rows.push({label:'Meeting date',value:format(start,{weekday:'short',month:'short',day:'numeric',year:'numeric'})});
      const end=new Date(meeting.endsAt||(hasDuration?+start+duration*60000:NaN));
      const options={hour:'numeric',minute:'2-digit'};
      rows.push({label:'Time',value:Number.isFinite(+end)?format(start,options)+' – '+format(end,{...options,timeZoneName:'short'}):format(start,{...options,timeZoneName:'short'})});
    }
    if(hasDuration)rows.push({label:'Duration',value:duration+' minutes'});
    if(meeting.calendar)rows.push({label:'Calendar',value:/^demo calendar$/i.test(String(meeting.calendar).trim())?'dharam@sprouts.ai':String(meeting.calendar)});
    return rows;
  }
  function transcriptTurns(record){
    let previous=-5;
    return String(record?.transcript||'').split('\n').filter(line=>line.trim()).map(line=>{
      const parts=line.match(/^(?:(\d{1,3}:[0-5]\d(?::[0-5]\d)?)\s+)?([^:]+):\s*(.+)$/);
      if(!parts)return {speaker:'',text:line,time:'',seconds:null};
      let time=parts[1]||'',seconds=time?time.split(':').reduce((total,value)=>total*60+Number(value),0):null;
      // Older prototype samples predate elapsed timestamps. Live captures retain their saved times.
      if(seconds===null&&record.sample===true){seconds=previous+5;time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
      if(seconds!==null)previous=seconds;
      return {speaker:parts[2].trim(),text:parts[3],time,seconds};
    });
  }
  function transcriptRows(record,{agent={},caller={},contact={}}={}){
    const same=(a,b)=>!!b&&String(a).trim().toLowerCase()===String(b).trim().toLowerCase();
    return transcriptTurns(record).map(turn=>{
      if(!turn.speaker)return '<li class="call-transcript-note"><p>'+safe(turn.text)+'</p></li>';
      const auto=record.mode==='Autopilot';
      const isAgent=auto&&(['AI assistant','Assistant','AI agent',record.agentName,agent.name,agent.name?.split(' · ')[0]].some(name=>same(turn.speaker,name)));
      const isCaller=!auto&&['You','Rep','Caller',caller.name,caller.fullName].some(name=>same(turn.speaker,name));
      const isContact=[contact.name,contact.name?.split(' ')[0]].some(name=>same(turn.speaker,name));
      const person=isAgent?agent:isCaller?caller:isContact?contact:{name:turn.speaker};
      const name=isAgent?(person.name||record.agentName||'Voice agent').split(' · ')[0]:person.displayName||person.name||turn.speaker;
      const initials=person.initials||name.split(/\s+/).filter(Boolean).slice(0,2).map(word=>word[0]).join('');
      const photo=person.photo&&/^(https?:\/\/|data:image\/|\.?\.?\/|[a-z\d][\w./%-]*\.(?:webp|png|jpe?g))/i.test(person.photo)?person.photo:'';
      const portrait='<span class="call-transcript-avatar" aria-hidden="true"'+(person.color?' style="--speaker-color:'+safe(person.color)+'"':'')+'>'+safe(initials)+(photo?'<img src="'+safe(photo)+'" alt="" onerror="this.remove()">':'')+'</span>';
      return '<li data-speaker-kind="'+(isAgent?'agent':isCaller?'caller':'contact')+'"><div class="call-transcript-speaker">'+portrait+'<div class="call-transcript-meta"><strong>'+safe(name)+'</strong>'+(turn.time?'<time datetime="PT'+turn.seconds+'S">'+safe(turn.time)+'</time>':'')+'</div></div><p>'+safe(turn.text)+'</p></li>';
    }).join('');
  }
  function lastCallLabel(time,now=Date.now()){
    const date=new Date(time);if(!time||!Number.isFinite(+date))return '—';
    const elapsed=Math.floor((Number(now)-date)/1000);
    if(elapsed>=-60&&elapsed<60)return 'Just now';
    if(elapsed>=60&&elapsed<3600)return Math.floor(elapsed/60)+' min ago';
    if(elapsed>=3600&&elapsed<86400)return Math.floor(elapsed/3600)+' hr ago';
    if(elapsed>=86400&&elapsed<604800){const days=Math.floor(elapsed/86400);return days+(days===1?' day ago':' days ago');}
    return date.toLocaleDateString(undefined,{month:'short',day:'numeric',...(date.getFullYear()!==new Date(now).getFullYear()?{year:'numeric'}:{})});
  }
  function lastCall(time,now=Date.now()){
    const date=new Date(time);if(!time||!Number.isFinite(+date))return '—';
    return '<time datetime="'+date.toISOString()+'" title="'+safe(date.toLocaleString())+'">'+
      safe(lastCallLabel(time,now))+'</time>';
  }
  function tableHeading(label,count,id){
    const title=`<h2>${safe(label)} <span class="dh-table-count">${safe(count)}</span></h2>`;
    if(!id)return title;
    return `<header class="dh-table-heading">${title}<button class="btn sm ghost dh-sort-toggle" type="button" data-dh="sort" aria-expanded="false" aria-controls="${id}">Sort</button></header>`;
  }
  function list(records,workspace,attribute,{showCaller=false}={}) {
    const headings=[
      ['Contact','circle-user-round'],...(showCaller?[['Called by','users']]:[]),['Outcome','tag'],['Duration','clock'],['Meeting or next step','calendar-days'],
      ...(workspace?[['Calling mode','phone'],['Campaign','megaphone']]:[]),['Last call','clock']
    ];
    const header=headings.map(([label,icon])=>
      `<th scope="col"><span class="hwrap ch-column-label">${mark(icon,'ch-icon ic')}<span>${label}</span></span></th>`
    ).join('');
    const model=window.SproutsDialerModel||window.parent?.SproutsDialerModel,team=model?.team||[];
    const caller=record=>{
      const person=record.mode==='Autopilot'?model?.agentIdentity({id:record.agentId,name:record.agentName||'Autopilot'}):team.find(member=>member.id===(record.bdrId||'you'));
      return '<span class="ch-caller">'+(person?'<span class="ch-caller-avatar" style="background:'+safe(person.color)+'" aria-hidden="true">'+safe(person.initials)+'</span>':'')+safe(person?.name||(record.mode==='Autopilot'?record.agentName||'Autopilot':'Unknown BDR'))+'</span>';
    };
    const rows=records.map(r=>`<tr><td><button class="ch-open" type="button" ${attribute(r)} aria-label="${safe(['View record',r.name||'Contact',r.company,workspace&&r.campaign,r.time&&new Date(r.time).toLocaleString()].filter(Boolean).join(' · '))}">${identity(r)}${mark('chevron-right','ch-icon ch-open-arrow')}</button></td>
      ${showCaller?'<td data-title="Called by">'+caller(r)+'</td>':''}
      <td data-title="Outcome">${outcome(r.outcome)}</td><td class="ch-duration" data-title="Duration">${duration(r.duration)}</td><td class="ch-next-cell" data-title="Meeting or next step">${nextStep(r)}</td>
      ${workspace?'<td data-title="Calling mode">'+mode(r.mode)+'</td><td class="ch-campaign" data-title="Campaign">'+safe(r.campaign)+'</td>':''}<td data-title="Last call"><button class="ch-record-link" type="button" ${attribute(r)} aria-label="${safe('View last call for '+(r.name||'Contact'))}">${lastCall(r.time)}${mark('arrow-right')}</button></td></tr>`).join('');
    return `<section class="ch-list" data-workspace="${workspace}" data-caller="${showCaller}">${tableHeading('Recent calls',records.length,workspace?'dh-history-columns':'')}
      <div class="ch-table-scroll"><table aria-label="Recent calls"><thead${workspace?' id="dh-history-columns"':''}><tr>${header}</tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }
  return {list,outcome,outcomeIcon,hours,primaryOutcomes,mode,tableHeading,duration,followup,nextStep,meetingFacts,transcriptTurns,transcriptRows,lastCall,lastCallLabel};
})();
