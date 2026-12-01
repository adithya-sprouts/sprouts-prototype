/* Compact activity and buffered answer reveal for the local Savant studio.
   Reference-informed cadence: 240 graphemes/second and a 300 ms color tail.
   This is a visual recreation of the supplied recording, not a network rate.
   Text grows in normal document flow; explicit Stop can persist its prefix. */
(() => {
  'use strict';
  if(window.SavantActivity)return;
  const host=document.querySelector('#topbar-component');
  if(!host)return;
  const icons=typeof SavantLucide==='object'?SavantLucide:{};
  const icon=name=>icons[name]||'';
  const thinkingLoader='<i class="studio-activity-header-loader"><b></b><b></b><b></b><b></b></i>';
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const fixtures={
    openai:{name:'OpenAI',icon:'assets/integrations/openai-black.svg',url:'https://openai.com/',initial:'O'},
    anthropic:{name:'Anthropic',icon:'',url:'https://www.anthropic.com/',initial:'A'},
    googledeepmind:{name:'Google DeepMind',icon:'assets/settings/providers/google.png',url:'https://deepmind.google/',initial:'G'}
  };
  let activity={active:false,label:'',steps:[],sources:[],expanded:false};
  let streaming=null,restoreFocus=null,pendingRecord=null;
  let liveFrame=null,settleFrame=null,settling=false,settleDone=null,settleGeneration=0;
  let renderedChatId=null,decisionSnapshot=null,pendingDecisionTransition=null,renderSequence=0;
  const completedRecords=new Map();
  const handoffs=new Map(),pendingWidgetEntries=new Set();
  const announcement=document.createElement('span');
  announcement.className='studio-activity-sr';announcement.setAttribute('role','status');announcement.setAttribute('aria-live','polite');
  document.body.append(announcement);
  const announce=text=>{announcement.textContent=text;};
  const normalized=text=>String(text).toLowerCase().replace(/[^a-z0-9]/g,'');
  function normalizeSources(sources){
    return (Array.isArray(sources)?sources:[]).map(value=>{
      const supplied=typeof value==='string'?{name:value}:value;
      if(!supplied||typeof supplied.name!=='string')return null;
      const preset=fixtures[normalized(supplied.name)]||{};
      const name=supplied.name.trim().slice(0,80);if(!name)return null;
      const candidate=supplied.icon||preset.icon||'';
      // All artwork stays local. Unknown sources receive a text monogram.
      const src=/^(?:\.\/)?assets\/[a-z0-9_./-]+$/i.test(candidate)&&!candidate.includes('..')?candidate:'';
      const url=supplied.url||preset.url||'';
      return {name,icon:src,url:/^https:\/\//i.test(url)?url:'',initial:name[0].toUpperCase()};
    }).filter(Boolean);
  }
  function normalizeSteps(steps,label){
    const supplied=Array.isArray(steps)&&steps.length?steps:[label];
    const clean=supplied.map(value=>typeof value==='string'?{label:value}:value).filter(item=>item&&typeof item.label==='string'&&item.label.trim()).map(item=>({label:item.label.trim(),detail:typeof item.detail==='string'?item.detail.trim():'',status:['complete','active','upcoming'].includes(item.status)?item.status:'upcoming'}));
    if(!clean.length)clean.push({label,status:'active'});
    let active=clean.findIndex(step=>step.status==='active');if(active<0)active=0;
    return clean.map((step,index)=>({...step,status:index<active?'complete':index===active?'active':'upcoming'}));
  }
  function sourceMark(source,stack=false){
    return `<span class="studio-activity-source-mark${source.name==='Company profiles'?' is-company':source.name==='Contact profiles'?' is-contact':''}${stack?' is-stacked':''}" data-source-initial="${escape(source.initial)}" aria-hidden="true">${source.name==='Company profiles'?icon('building-2'):source.name==='Contact profiles'?icon('user-round'):source.icon?`<img src="${escape(source.icon)}" alt="" loading="eager">`:`<span>${escape(source.initial)}</span>`}</span>`;
  }
  function shortStepLabel(label){
    const text=String(label).replace(/[.… ]+$/,'');
    const phrases=[
      [/^Finding contacts$/i,'Find contacts'],
      [/^Matching roles? and location$/i,'Match role and location'],
      [/^Checking previous company experience$/i,'Check employment history'],
      [/^Matching frontier LLM experience$/i,'Match previous employers'],
      [/^Preparing (?:(?:the|your) )?(?:search )?results$/i,'Prepare results'],
      [/^Finding relevant sources$/i,'Find sources'],
      [/^Reviewing company research$/i,'Review sources'],
      [/^Preparing a cited answer$/i,'Prepare cited answer'],
      [/^Understanding your request$/i,'Review request'],
      [/^Checking the available context$/i,'Check context'],
      [/^Preparing a useful response$/i,'Prepare response']
    ];
    return phrases.find(([pattern])=>pattern.test(text))?.[1]||text;
  }
  function stepCopyHTML(step,sources=[]){
    const text=value=>`<span class="studio-step-text">${escape(value)}</span>`;
    const label=String(step.label).replace(/[.… ]+$/,''),company=sources.find(source=>source.name==='Company profiles'),contact=sources.find(source=>source.name==='Contact profiles');
    if(/^Finding contacts[.… ]*$/i.test(step.label)&&(company||contact)){
      const nouns=[];
      if(company)nouns.push(sourceMark(company)+text(' companies'));
      if(contact)nouns.push(sourceMark(contact)+text(' contacts'));
      return text('Searching ')+nouns.join(text(' and '));
    }
    const web=sources.filter(source=>!['Company profiles','Contact profiles'].includes(source.name));
    if(web.length&&/finding relevant sources|reviewing company research|checking previous company experience|check employers/i.test(step.label)){
      const marks=`<span class="studio-step-source-group" role="img" aria-label="${escape(web.map(source=>source.name).join(', '))}">${web.slice(0,3).map(source=>sourceMark(source)).join('')}</span>`;
      if(/previous company|employers/i.test(step.label))return text('Checking ')+marks+text(' employment history');
      return text(/reviewing/i.test(step.label)?'Reviewing ':'Finding ')+marks+text(' sources');
    }
    return text(label);
  }
  const stepMark=step=>step.status==='complete'?icon('check'):step.status==='active'?'<i class="studio-activity-active-arc"></i>':'<i class="studio-activity-next-dot"></i>';
  const stepStatus=step=>(step.status==='complete'?'Complete':step.status==='active'?'In progress':'Next')+': ';
  const usefulDetail=step=>step.detail&&normalized(step.detail)!==normalized(step.label)&&normalized(step.detail)!==normalized(shortStepLabel(step.label))?step.detail:'';
  const stepsHTML=record=>record.steps.map(step=>`<li data-step-state="${step.status}"><span class="studio-activity-step-mark" aria-hidden="true">${stepMark(step)}</span><span class="studio-activity-step-content"><span class="studio-activity-sr">${stepStatus(step)}</span><span class="studio-activity-step-copy">${stepCopyHTML(step,record.sources)}</span>${usefulDetail(step)?`<span class="studio-activity-step-detail">${escape(usefulDetail(step))}</span>`:''}</span></li>`).join('');
  function updateStepList(list,steps,sources=activity.sources){
    // Phase nodes keep their identity; only a changed state replaces its glyph.
    steps.forEach((step,index)=>{
      let item=list.children[index];
      if(!item){
        item=document.createElement('li');
        const mark=document.createElement('span');mark.className='studio-activity-step-mark';mark.setAttribute('aria-hidden','true');
        const content=document.createElement('span');content.className='studio-activity-step-content';
        const status=document.createElement('span');status.className='studio-activity-sr';
        const copy=document.createElement('span');copy.className='studio-activity-step-copy';
        content.append(status,copy);item.append(mark,content);list.append(item);
      }
      if(item.dataset.stepState!==step.status){item.dataset.stepState=step.status;item.querySelector('.studio-activity-step-mark').innerHTML=stepMark(step);}
      const status=item.querySelector('.studio-activity-sr'),copy=item.querySelector('.studio-activity-step-copy');
      if(status.textContent!==stepStatus(step))status.textContent=stepStatus(step);
      const copyKey=JSON.stringify([step.label,sources]);if(copy.dataset.copyKey!==copyKey){copy.innerHTML=stepCopyHTML(step,sources);copy.dataset.copyKey=copyKey;}
      const text=usefulDetail(step);let detail=item.querySelector('.studio-activity-step-detail');
      if(text){if(!detail){detail=document.createElement('span');detail.className='studio-activity-step-detail';item.querySelector('.studio-activity-step-content').append(detail);}if(detail.textContent!==text)detail.textContent=text;}
      else detail?.remove();
    });
    while(list.children.length>steps.length)list.lastElementChild.remove();
  }
  const sourcesHTML=record=>`<span class="studio-activity-source-label">${record.steps.some(step=>/previous company|employer|frontier/i.test(step.label))?'Previous employer references':'Sources'}</span><div>${record.sources.map(source=>source.url?`<a class="studio-activity-source" href="${escape(source.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escape(source.name)} website">${sourceMark(source)}<span>${escape(source.name)}</span></a>`:`<span class="studio-activity-source">${sourceMark(source)}<span>${escape(source.name)}</span></span>`).join('')}</div>`;
  const detailHTML=(record=activity)=>`<ol class="studio-activity-steps">${stepsHTML(record)}</ol>${record.sources.length?`<div class="studio-activity-sources">${sourcesHTML(record)}</div>`:''}`;
  function updateActiveDetail(detail){
    let list=detail.querySelector('.studio-activity-steps');
    if(!list){list=document.createElement('ol');list.className='studio-activity-steps';detail.prepend(list);}
    updateStepList(list,activity.steps);
    let sources=detail.querySelector('.studio-activity-sources');
    if(activity.sources.length){
      if(!sources){sources=document.createElement('div');sources.className='studio-activity-sources';detail.append(sources);}
      const key=JSON.stringify(activity.sources);if(sources.dataset.sourceKey!==key){sources.innerHTML=sourcesHTML(activity);sources.dataset.sourceKey=key;}
    }else sources?.remove();
  }
  function stopLive(){cancelAnimationFrame(liveFrame);liveFrame=null;}
  function stopSettle(){settleGeneration++;cancelAnimationFrame(settleFrame);settleFrame=null;settling=false;settleDone=null;}
  function completeSettle(){
    const done=settleDone;
    stopSettle();
    // Clear before invoking: completion synchronously rerenders and calls finish.
    // The owning conversation still checks its job token before committing.
    done?.();
  }
  function liveContent(row){
    let body=row.querySelector('.studio-reasoning-body');
    if(!body){
      body=document.createElement('div');body.className='studio-reasoning-body';
      const rail=document.createElement('ol');rail.className='studio-activity-steps studio-activity-live-steps';
      body.append(rail);row.append(body);
    }
    return body;
  }
  function paintLive(row){
    // The brief introduction reveals presentation only. Task progress and new
    // step rows follow phase(), never the animation clock.
    const body=liveContent(row),rail=body.querySelector('.studio-activity-live-steps');
    const elapsed=performance.now()-(activity.started??performance.now());
    const showRail=activity.active&&elapsed>=650;
    const stepKey=JSON.stringify([activity.steps,activity.sources]);
    if(rail.dataset.key!==stepKey){
      updateStepList(rail,activity.steps);rail.dataset.key=stepKey;
      const lastVisible=activity.steps.findLastIndex(step=>step.status!=='upcoming');
      activity.steps.forEach((step,index)=>{rail.children[index].hidden=step.status==='upcoming';rail.children[index].classList.toggle('is-last-visible',index===lastVisible);});
    }
    const loader=row.querySelector('.studio-activity-task-mark');
    if(loader){
      loader.hidden=!activity.active;const state=settling?'complete':'active';
      if(loader.dataset.state!==state){loader.dataset.state=state;loader.innerHTML=settling?icon('check'):thinkingLoader;}
    }
    const phase=row.querySelector('.studio-activity-phase-text');
    const label=settling?'Thinking complete':activity.active?'Thinking…':shortStepLabel(activity.label);
    if(phase&&phase.textContent!==label)phase.textContent=label;
    const spoken=row.querySelector('.studio-activity-phase-status'),spokenLabel=activity.active&&!settling?' '+activity.label:'';
    if(spoken&&spoken.textContent!==spokenLabel)spoken.textContent=spokenLabel;
    const pane=row.closest('#topbar-conversation'),follow=nearBottom(pane);
    const concealed=!showRail||activity.expanded||!activity.active;
    rail.hidden=!showRail;
    const height=(concealed?0:rail.scrollHeight)+'px';if(body.style.height!==height)body.style.height=height;
    body.setAttribute('aria-hidden',String(concealed));body.inert=concealed;
    if(follow&&pane)pane.scrollTop=pane.scrollHeight;
  }
  let minimized=false;
  function watchLive(){
    stopLive();
    const tick=()=>{
      const row=host.querySelector('.studio-activity-work');
      if(!activity.active||!row||settling||document.hidden||minimized)return;
      if(!document.hidden)paintLive(row);
      liveFrame=requestAnimationFrame(tick);
    };tick();
  }
  function handoffActivityFocus(row){
    if(!row.contains(document.activeElement))return;
    const composer=document.querySelector('#input-component');
    const candidates=composer?[composer.querySelector('#input-message'),...composer.querySelectorAll('button')]:[];
    candidates.push(document.querySelector('#topbar-details'));
    const target=candidates.find(control=>{
      if(!control||control.disabled||!control.isConnected)return false;
      for(let node=control;node;node=node.parentNode)if(node.hidden||node.inert)return false;
      return !control.getClientRects||control.getClientRects().length>0;
    });
    target?.focus({preventScroll:true});
  }
  function settle(done){
    stopLive();stopSettle();
    const row=host.querySelector('.studio-activity-work');
    if(!activity.active||!row||document.hidden||minimized){done();return;}
    handoffActivityFocus(row);
    settling=true;settleDone=done;activity.elapsed=Math.max(1,Math.round((performance.now()-activity.started)/1000));
    activity.steps=activity.steps.map(step=>({...step,status:step.status==='active'?'complete':step.status}));
    row.classList.add('is-settling');
    const phase=row.querySelector('.studio-activity-phase-text');if(phase)phase.textContent='Thinking complete';
    const spokenPhase=row.querySelector('.studio-activity-phase-status');if(spokenPhase)spokenPhase.textContent='';
    paintLive(row);
    const detail=row.querySelector('.studio-activity-detail');if(detail)detail.hidden=true;
    const started=performance.now(),generation=settleGeneration;
    const tick=now=>{
      if(!settling||generation!==settleGeneration)return;
      if(now-started>=180){row.classList.add('is-folding');const body=row.querySelector('.studio-reasoning-body');if(body){body.style.height='0px';body.inert=true;body.setAttribute('aria-hidden','true');}}
      if(now-started>=480||document.hidden||minimized)completeSettle();else settleFrame=requestAnimationFrame(tick);
    };
    settleFrame=requestAnimationFrame(tick);
  }
  function enhance(){
    const row=host.querySelector('.studio-working');
    if(!row)return;
    const phase=row.querySelector('#topbar-work-phase');if(!phase)return;
    if(!row.classList.contains('studio-activity-work')){
      row.classList.add('studio-activity-work');row.removeAttribute('role');
      const main=document.createElement('div');main.className='studio-activity-main';
      while(row.firstChild)main.append(row.firstChild);
      row.append(main);
      row.addEventListener('error',event=>{const mark=event.target.closest?.('.studio-activity-source-mark');if(!mark)return;const initial=document.createElement('span');initial.textContent=mark.dataset.sourceInitial;mark.replaceChildren(initial);},true);
      phase.classList.add('studio-activity-label');phase.setAttribute('role','status');phase.setAttribute('aria-live','polite');phase.setAttribute('aria-atomic','true');
      main.querySelector('.studio-working-dot')?.remove();
    }
    row.classList.add('studio-activity-rail-work');
    if(!settling)row.classList.remove('is-settling','is-folding');
    row.classList.toggle('is-active',activity.active);
    row.classList.toggle('is-page-hidden',document.hidden||minimized);
    let phaseText=phase.querySelector('.studio-activity-phase-text');
    if(!phaseText){phaseText=document.createElement('span');phaseText.className='studio-activity-phase-text';phaseText.textContent=phase.textContent;phase.replaceChildren(phaseText);}
    if(!phase.querySelector('.studio-activity-phase-status')){const spoken=document.createElement('span');spoken.className='studio-activity-phase-status studio-activity-sr';phase.append(spoken);}
    const main=row.querySelector('.studio-activity-main');
    if(!main.querySelector('.studio-activity-task-mark')){
      const mark=document.createElement('span');mark.className='studio-activity-task-mark';mark.setAttribute('aria-hidden','true');mark.innerHTML=thinkingLoader;main.prepend(mark);
    }
    const hasDetail=activity.steps.length>1||activity.sources.length>0;
    let toggle=main.querySelector('.studio-activity-toggle'),detail=row.querySelector('.studio-activity-detail');
    if(hasDetail){
      if(!toggle){
        toggle=document.createElement('button');toggle.type='button';toggle.className='studio-activity-toggle';toggle.innerHTML=icon('chevron-down');toggle.setAttribute('aria-controls','studio-activity-detail');
        const stop=main.querySelector('.studio-stop');if(stop)stop.before(toggle);else main.append(toggle);
        toggle.addEventListener('click',()=>{activity.expanded=!activity.expanded;enhance();});
      }
      toggle.setAttribute('aria-expanded',String(activity.expanded));toggle.setAttribute('aria-label',activity.expanded?'Hide activity':'Show activity');toggle.title=activity.expanded?'Hide activity':'Show activity';
      if(!detail){detail=document.createElement('div');detail.className='studio-activity-detail';detail.id='studio-activity-detail';row.append(detail);}
      // The expanded trace contains action summaries and reference names only.
      const sourceFocus=detail.contains(document.activeElement)?document.activeElement?.closest('a')?.getAttribute('href'):null;
      updateActiveDetail(detail);detail.hidden=!activity.expanded;
      if(sourceFocus)[...detail.querySelectorAll('a')].find(link=>link.getAttribute('href')===sourceFocus)?.focus({preventScroll:true});
    }else {toggle?.remove();detail?.remove();}
    paintLive(row);
    if(activity.active&&!settling)watchLive();
    if(restoreFocus){
      const target=restoreFocus==='toggle'?toggle:restoreFocus==='stop'?main.querySelector('.studio-stop'):null;
      target?.focus({preventScroll:true});restoreFocus=null;
    }
  }
  function start({label='Working…',steps,sources}={}){
    stopLive();stopSettle();settleHandoffs();endStream('new-task',false);pendingRecord=null;
    const previousEmployers=/previous company|frontier|employer/i.test(label);
    activity={active:true,label:String(label),steps:normalizeSteps(steps,String(label)),sources:normalizeSources(sources===undefined&&previousEmployers?['OpenAI','Anthropic','Google DeepMind']:sources===undefined&&/finding contacts/i.test(label)?['Company profiles','Contact profiles']:sources),expanded:false,started:performance.now()};
    enhance();
  }
  function phase(label){
    if(typeof label!=='string'||!label.trim())return;
    activity.label=label.trim();
    const key=normalized(label),index=activity.steps.findIndex(step=>normalized(step.label)===key);
    if(index>=0)activity.steps=activity.steps.map((step,i)=>({...step,status:i<index?'complete':i===index?'active':'upcoming'}));
    else {
      const active=activity.steps.findIndex(step=>step.status==='active');
      activity.steps=activity.steps.map(step=>({...step,status:step.status==='active'?'complete':step.status}));
      activity.steps.splice(active>=0?active+1:activity.steps.length,0,{label:activity.label,status:'active'});
    }
    enhance();
  }
  function finish(){
    stopLive();stopSettle();
    const completed=activity.active;
    activity.active=false;activity.steps=activity.steps.map(step=>({...step,status:'complete'}));
    if(completed&&(activity.steps.length||activity.sources.length))pendingRecord={steps:activity.steps.map(step=>({...step})),sources:activity.sources.map(source=>({...source})),elapsed:activity.elapsed||Math.max(1,Math.round((performance.now()-(activity.started??performance.now()))/1000)),expanded:false};
    endStream('finished',false);enhance();
  }
  function cancel({preservePartial=false}={}){
    stopLive();stopSettle();settleHandoffs();activity.active=false;pendingRecord=null;
    const result=endStream('cancelled',false,preservePartial);enhance();return result;
  }
  function targetMessage(messageId){
    return [...host.querySelectorAll('.topbar-message[data-message-id]')].find(node=>node.dataset.messageId===String(messageId));
  }
  function completedLabel(record){
    const labels=record.steps.map(step=>step.label).join(' ').toLowerCase();
    if(/previous company|employer|frontier|experience/.test(labels))return 'Experience checked';
    if(/finding contacts|matching roles?|matching location|preparing (?:the )?results|search/.test(labels))return 'Search complete';
    return 'Activity';
  }
  function renderCompleted(messageId){
    const record=completedRecords.get(String(messageId)),message=targetMessage(messageId);
    if(!record||!message||streaming?.messageId===messageId)return;
    let container=message.querySelector('.studio-completed-activity');
    if(container)return;
    container=document.createElement('div');container.className='studio-completed-activity';
    const toggle=document.createElement('button');toggle.type='button';toggle.className='studio-completed-toggle';
    const detail=document.createElement('div');detail.className='studio-activity-detail';detail.id='studio-completed-'+encodeURIComponent(messageId);
    detail.innerHTML=detailHTML(record);toggle.setAttribute('aria-controls',detail.id);
    const stepCount=record.steps.length,label=completedLabel(record);
    let disclosureMotion=null;
    const update=(animate=false)=>{
      const from=detail.hidden?0:detail.getBoundingClientRect().height;
      disclosureMotion?.cancel();
      toggle.innerHTML=`<span class="studio-reasoning-done">Worked <span>for ${record.elapsed||1}s</span></span>`+icon('chevron-down');
      toggle.setAttribute('aria-expanded',String(record.expanded));toggle.setAttribute('aria-label',`${record.expanded?'Hide':'Show'} activity: ${label}${stepCount?', '+stepCount+' completed '+(stepCount===1?'step':'steps'):''}`);detail.inert=!record.expanded;
      if(!animate||!detail.animate){detail.hidden=!record.expanded;return;}
      detail.hidden=false;
      const to=record.expanded?detail.getBoundingClientRect().height:0;
      disclosureMotion=detail.animate([{height:from+'px',paddingTop:record.expanded?'0px':'5px',paddingBottom:record.expanded?'0px':'7px',opacity:record.expanded?0:1},{height:to+'px',paddingTop:record.expanded?'5px':'0px',paddingBottom:record.expanded?'7px':'0px',opacity:record.expanded?1:0}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'});
      detail.style.overflow='hidden';
      disclosureMotion.onfinish=()=>{detail.hidden=!record.expanded;detail.style.overflow='';disclosureMotion=null;};
    };
    update();toggle.addEventListener('click',()=>{record.expanded=!record.expanded;update(true);});
    container.append(toggle,detail);
    const paragraph=message.querySelector(':scope > p');if(paragraph)paragraph.before(container);else message.prepend(container);
  }
  function graphemesFor(text){
    return typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)].map(part=>part.segment):Array.from(text);
  }
  const nearBottom=pane=>!!pane&&pane.scrollHeight-pane.scrollTop-pane.clientHeight<72;
  function localHeight(element){
    const rect=element.getBoundingClientRect(),scale=element.offsetWidth>0?rect.width/element.offsetWidth:1;
    return rect.height/(scale>0?scale:1);
  }
  function followScroll(run,follow){
    if(!follow||!run.pane)return;
    const target=Math.max(0,run.pane.scrollHeight-run.pane.clientHeight);
    if(run.smoothScroll){
      // One continuous follower, driven by the existing stream/handoff RAF.
      // Preserve fractional position: browser scrollTop may round to pixels.
      const now=performance.now(),dt=Math.min(32,Math.max(0,now-(run.scrollTime??now)));
      run.scrollTime=now;
      if(run.scrollPosition===undefined||Math.abs(run.pane.scrollTop-run.lastScroll)>1)run.scrollPosition=run.pane.scrollTop;
      const distance=target-run.scrollPosition;
      run.scrollPosition=distance<0?target:Math.abs(distance)<.5?target:run.scrollPosition+Math.min(distance*(1-Math.exp(-dt/95)),dt*.5);
      run.pane.scrollTop=run.scrollPosition;
    }else run.pane.scrollTop=target;
    run.lastScroll=run.pane.scrollTop;
  }
  const scrollHandler=run=>()=>{
    const top=run.pane.scrollTop;
    if(top<run.lastScroll-1)run.follow=false;
    else if(top>run.lastScroll&&nearBottom(run.pane))run.follow=true;
    if(Math.abs(top-run.lastScroll)>1){run.scrollPosition=top;run.scrollTime=performance.now();}
    run.lastScroll=top;
  };
  function motionEase(progress){
    // Evaluate the Sprouts ease-out token, cubic-bezier(.16, 1, .3, 1).
    if(progress<=0||progress>=1)return progress;
    let lower=0,upper=1,t=progress;
    for(let i=0;i<14;i++){t=(lower+upper)/2;const x=3*(1-t)*(1-t)*t*.16+3*(1-t)*t*t*.3+t*t*t;if(x<progress)lower=t;else upper=t;}
    return 1-Math.pow(1-t,3);
  }
  function settleHandoff(handoff){
    if(handoffs.get(handoff.message)!==handoff)return;
    handoffs.delete(handoff.message);cancelAnimationFrame(handoff.frame);
    handoff.run.pane?.removeEventListener('scroll',handoff.run.onScroll);
    const follow=handoff.run.follow&&(handoff.run.smoothScroll||nearBottom(handoff.run.pane));
    handoff.message.classList.remove('studio-message-settling');
    handoff.message.style.removeProperty('height');
    handoff.targets.forEach(({node,inert})=>{node.classList.remove('studio-response-entering');node.style.removeProperty('--studio-reveal-opacity');node.style.removeProperty('--studio-reveal-y');node.style.removeProperty('--studio-reveal-blur');node.inert=inert;});
    handoff.parts.forEach(node=>{node.classList.remove('studio-widget-part-entering');for(const key of ['opacity','y','blur'])node.style.removeProperty('--studio-part-'+key);});
    handoff.ghost?.remove();
    if(handoff.shell){handoff.shell.node.style.removeProperty("height");handoff.shell.node.style.removeProperty("overflow");}
    handoff.onDone?.();
    document.dispatchEvent(new CustomEvent("savant-widget-settled",{detail:{messageId:handoff.message.dataset.messageId}}));
    if(handoff.message.isConnected)followScroll(handoff.run,follow);
  }
  function settleHandoffs(){[...handoffs.values()].forEach(settleHandoff);}
  function widgetParts(targets){
    const parts=[];
    for(const target of targets){
      for(const selector of ['.studio-decision-heading','.studio-decision-copy','.studio-field','.studio-widget-actions','.studio-computer-toggle','.studio-computer-source-heading','.studio-computer-error','.studio-computer-retry'])parts.push(...target.querySelectorAll(selector));
      for(const selector of ['.studio-plan-steps','.studio-choices','.studio-followups','.studio-computer-steps','.studio-computer-sources'])for(const group of target.querySelectorAll(selector))parts.push(...group.children);
    }
    const selected=new Set(parts);
    return targets.flatMap(target=>[...target.querySelectorAll('*')]).filter(node=>selected.has(node)).filter(node=>{for(let p=node;p;p=p.parentNode)if(p.hidden)return false;return true;});
  }
  function revealControls(run,fromHeight,{kind='stream',duration=520,allowContraction=false,targets:providedTargets,toHeight:providedHeight,outgoing=false,lock=true,onDone,resume=null,visual=true,ghost=null,shell=null}={}){
    const message=run.message;
    if(!message.isConnected||document.hidden||minimized){onDone?.();return;}
    const previous=handoffs.get(message);if(previous)settleHandoff(previous);
    const targets=providedTargets||[...message.children].filter(node=>node.matches('[data-studio-widget]')||node.matches('[data-rich-response]')||node.matches('.panel-reply-action')||node.matches('.savant-response-actions'));
    const toHeight=providedHeight??localHeight(message);
    if(!targets.length||(!allowContraction&&toHeight<fromHeight)){onDone?.();return;}
    const parts=!visual||kind==='question'||(kind==='disclosure'&&outgoing)?[]:widgetParts(targets);
    const visualElapsed=resume?.elapsed||0,visualDuration=resume?.duration||duration;
    const handoff={message,run,fromHeight,toHeight,kind,duration,started:performance.now(),frame:null,parts,onDone,ghost,shell,visualElapsed,visualDuration,targets:targets.map(node=>({node,inert:node.inert}))};
    handoffs.set(message,handoff);
    message.classList.add('studio-message-settling');message.style.height=fromHeight+'px';
    if(shell){shell.node.style.height=shell.fromHeight+'px';shell.node.style.overflow='hidden';}
    handoff.targets.forEach(({node})=>{if(!visual)return;if(lock)node.inert=true;node.classList.add('studio-response-entering');node.style.setProperty('--studio-reveal-opacity',outgoing?'1':String(motionEase(Math.min(1,visualElapsed/240))));node.style.setProperty('--studio-reveal-y',outgoing?'0px':((1-motionEase(Math.min(1,visualElapsed/240)))*6)+'px');node.style.setProperty('--studio-reveal-blur',outgoing?'0px':((1-motionEase(Math.min(1,visualElapsed/240)))*1.5)+'px');});
    parts.forEach((node,index)=>{const delay=40+Math.min(index*45,180),reveal=motionEase(Math.max(0,Math.min(1,(visualElapsed-delay)/Math.min(240,visualDuration-delay))));node.classList.add('studio-widget-part-entering');node.style.setProperty('--studio-part-opacity',String(reveal));node.style.setProperty('--studio-part-y',((1-reveal)*4)+'px');node.style.setProperty('--studio-part-blur',((1-reveal)*1.5)+'px');});
    run.pane?.addEventListener('scroll',run.onScroll,{passive:true});
    const tick=now=>{
      if(handoffs.get(message)!==handoff)return;
      if(!message.isConnected||document.hidden||minimized){settleHandoff(handoff);return;}
      const elapsed=now-handoff.started,progress=Math.min(1,elapsed/duration),ease=motionEase(Math.min(1,elapsed/Math.min(duration,360)));
      const follow=run.follow&&(run.smoothScroll||nearBottom(run.pane));
      message.style.height=(fromHeight+(toHeight-fromHeight)*ease)+'px';
      if(shell)shell.node.style.height=(shell.fromHeight+(shell.toHeight-shell.fromHeight)*ease)+'px';
      if(ghost){const exit=Math.min(1,elapsed/180);ghost.style.opacity=String(1-exit);ghost.style.filter=`blur(${exit*3}px)`;ghost.style.transform=`translateY(${-exit*4}px)`;}
      const visualTime=elapsed+visualElapsed;
      const surface=motionEase(Math.min(1,visualTime/(outgoing?160:240)));
      handoff.targets.forEach(({node})=>{if(!visual)return;node.style.setProperty('--studio-reveal-opacity',String(outgoing?1-surface:surface));node.style.setProperty('--studio-reveal-y',((outgoing?surface:1-surface)*6)+'px');node.style.setProperty('--studio-reveal-blur',((outgoing?surface:1-surface)*1.5)+'px');});
      parts.forEach((node,index)=>{const delay=40+Math.min(index*45,180),reveal=motionEase(Math.max(0,Math.min(1,(visualTime-delay)/Math.min(240,visualDuration-delay))));node.style.setProperty('--studio-part-opacity',String(reveal));node.style.setProperty('--studio-part-y',((1-reveal)*4)+'px');node.style.setProperty('--studio-part-blur',((1-reveal)*1.5)+'px');});
      followScroll(run,follow);
      const scrollPending=run.smoothScroll&&run.follow&&run.pane&&Math.abs(Math.max(0,run.pane.scrollHeight-run.pane.clientHeight)-run.pane.scrollTop)>.5;
      if(progress===1&&!scrollPending){settleHandoff(handoff);return;}
      handoff.frame=requestAnimationFrame(tick);
    };
    handoff.frame=requestAnimationFrame(tick);
  }
  function widgetState(message){
    const slot=message.querySelector('[data-studio-widget]');
    if(slot?.dataset.widgetState)return slot.dataset.widgetState;
    return message.querySelector('.studio-decision-receipt')?'receipt':message.querySelector('.studio-decision')?'pending':'widget';
  }
  function captureDecisions(){
    const pane=host.querySelector('#topbar-conversation');
    if(!pane||!renderedChatId||document.hidden||minimized)return null;
    const rows=[...host.querySelectorAll('.topbar-message[data-message-id]')].filter(message=>message.querySelector('[data-studio-widget]')||message.querySelector('[data-rich-response]')).map(message=>({id:message.dataset.messageId,height:localHeight(message),state:widgetState(message),motion:handoffs.has(message)?{elapsed:performance.now()-handoffs.get(message).started+handoffs.get(message).visualElapsed,duration:handoffs.get(message).visualDuration,kind:handoffs.get(message).kind}:null}));
    return {chatId:renderedChatId,rows,pane,scrollTop:pane.scrollTop,follow:nearBottom(pane)};
  }
  function animateDecisions(snapshot,chatId){
    if(!snapshot||snapshot.chatId!==chatId||document.hidden||minimized)return;
    const previousRows=new Map(snapshot.rows.map(row=>[row.id,row]));
    for(const message of host.querySelectorAll('.topbar-message[data-message-id]')){
      if(message.classList.contains('studio-message-streaming'))continue;
      const slot=message.querySelector('[data-studio-widget]')||message.querySelector('[data-rich-response]');if(!slot)continue;
      const previous=previousRows.get(message.dataset.messageId),entering=pendingWidgetEntries.has(message.dataset.messageId);
      if(!entering&&(!previous||previous.state===widgetState(message)&&!previous.motion))continue;
      let fromHeight=previous?.height||0;
      if(entering){const hidden=slot.hidden;slot.hidden=true;fromHeight=localHeight(message);slot.hidden=hidden;}
      const run={message,pane:snapshot.pane,follow:snapshot.follow,lastScroll:snapshot.pane.scrollTop,onScroll:null};run.onScroll=scrollHandler(run);
      const resume=!entering&&previous?.state===widgetState(message)?previous.motion:null;
      revealControls(run,fromHeight,{kind:entering?'entry':'decision',duration:resume?Math.max(80,resume.duration-resume.elapsed):entering?520:360,allowContraction:true,resume,visual:resume?.kind!=='disclosure'});
      if(handoffs.has(message)){if(run.follow)followScroll(run,true);else{run.pane.scrollTop=snapshot.scrollTop;run.lastScroll=run.pane.scrollTop;}}
    }
  }
  function discloseWidget(details,expanded,apply,{crossfade=false,duration=320}={}){
    const message=details.closest('.topbar-message'),pane=message?.closest('#topbar-conversation');
    if(!message||!pane||document.hidden||minimized){apply();return;}
    const shellNode=crossfade?details.closest('.studio-question-card'):null,shellFrom=shellNode?localHeight(shellNode):0;
    const fromHeight=localHeight(message),previous=handoffs.get(message);if(previous)settleHandoff(previous);
    const run={message,pane,follow:nearBottom(pane),lastScroll:pane.scrollTop,onScroll:null};run.onScroll=scrollHandler(run);
    let ghost=null;
    if(crossfade){
      ghost=details.cloneNode(true);ghost.classList.remove('studio-response-entering');ghost.classList.add('studio-question-ghost');ghost.inert=true;ghost.setAttribute('aria-hidden','true');
      ghost.style.cssText=`left:${details.offsetLeft}px;top:${details.offsetTop}px;width:${details.offsetWidth}px;`;
      ghost.querySelectorAll('[id],[name]').forEach(node=>{node.removeAttribute('id');node.removeAttribute('name');});
    }
    apply();const toHeight=localHeight(message);if(!expanded)details.hidden=false;
    const shell=shellNode?{node:shellNode,fromHeight:shellFrom,toHeight:localHeight(shellNode)}:null;
    if(ghost)details.parentNode.append(ghost);
    revealControls(run,fromHeight,{kind:crossfade?'question':'disclosure',duration,allowContraction:true,targets:[details],toHeight,outgoing:!expanded,lock:!expanded,ghost,shell,onDone:()=>{details.hidden=!expanded;}});
  }
  function endStream(reason='complete',notify=true,preservePartial=false){
    if(!streaming)return;
    const run=streaming;streaming=null;cancelAnimationFrame(run.frame);
    run.pane?.removeEventListener('scroll',run.onScroll);
    const follow=run.follow&&(run.smoothScroll||nearBottom(run.pane)),visibleText=preservePartial?run.visibleText:run.text;
    const fromHeight=reason==='complete'&&!document.hidden?localHeight(run.message):0;
    if(run.paragraph.isConnected){
      // Keep completed word boxes in place: flattening into a text node can
      // change punctuation wrapping and repaint the entire answer at once.
      if(reason==='complete'){
        run.paragraph.querySelectorAll('.is-revealing').forEach(node=>{node.classList.remove('is-revealing');node.style.removeProperty('background-image');});
      }else run.paragraph.textContent=visibleText;
      run.paragraph.classList.remove('studio-stream-paragraph');
    }
    run.message.classList.remove('studio-message-streaming');
    if(run.previousBusy===null)run.message.removeAttribute('aria-busy');else run.message.setAttribute('aria-busy',run.previousBusy);
    if(notify&&!document.hidden)announce('Savant’s response is ready.');
    renderCompleted(run.messageId);
    // Inline enrichments must participate in the final handoff measurement.
    document.dispatchEvent(new CustomEvent('savant-stream-settled',{detail:{messageId:run.messageId,preservePartial,reason}}));
    if(reason==='complete')revealControls(run,fromHeight);
    // Dispatch synchronously: the owner can persist a stopped prefix before its
    // next render. Routine rerenders/navigation retain the complete model text.
    const detail={messageId:run.messageId,text:run.text,visibleText,preservePartial,characters:visibleText.length,totalCharacters:run.text.length,elapsedMs:Math.round(performance.now()-run.started),reason};
    document.dispatchEvent(new CustomEvent('savant-stream-end',{detail}));
    if(run.paragraph.isConnected)followScroll(run,follow);
    run.resolve(detail);
    return detail;
  }
  // Reserve a normal word to avoid mid-word reflow. Long runs and scripts with
  // natural inter-character wrapping reveal inline, without reserving full height.
  function streamWords(units){
    const words=[];
    for(let i=0;i<units.length;){
      const start=i,space=/\s/u.test(units[i]);
      while(i<units.length&&/\s/u.test(units[i])===space)i++;
      const text=units.slice(start,i).join('');
      if(i-start>24||/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(text)){
        for(let n=start;n<i;n++)words.push({start:n,end:n+1,text:units[n],space,inline:true,node:null});
      }else words.push({start,end:i,text,space,node:null});
    }
    return words;
  }
  function paintStream(run){
    const tail=run.rate*.3,head=run.cursor;
    while(run.nextWord<run.words.length&&run.words[run.nextWord].start<head){
      const word=run.words[run.nextWord++];
      word.node=document.createElement('span');word.node.textContent=word.text;
      if(!word.space){word.node.className=(word.inline?'studio-stream-fragment':'studio-stream-word')+' is-revealing';run.fading.push(word);}
      run.paragraph.append(word.node);
    }
    run.fading=run.fading.filter(word=>{
      if(head>=word.end+tail){word.node.classList.remove('is-revealing');word.node.style.removeProperty('background-image');return false;}
      const at=offset=>{
        const position=head-offset-word.start,count=word.end-word.start;
        return (position/count*100).toFixed(2)+'%';
      };
      word.node.style.setProperty('background-image',`linear-gradient(90deg, var(--ink) ${at(tail)}, color-mix(in srgb,var(--sv-ai-blue,var(--accent)) 60%,var(--ink)) ${at(tail*.65)}, color-mix(in srgb,var(--sv-ai-blue,var(--accent)) 65%,transparent) ${at(tail*.32)}, color-mix(in srgb,var(--sv-ai-blue,var(--accent)) 25%,transparent) ${at(tail*.12)}, transparent ${at(0)})`);
      return true;
    });
  }
  function stream(messageId,text,{charactersPerSecond=240,live=false}={}){
    settleHandoffs();endStream('replaced',false);
    const message=targetMessage(messageId),paragraph=message?.querySelector(':scope > p');
    const finalText=typeof text==='string'?text:paragraph?.textContent||'';
    if(!paragraph||!finalText)return Promise.resolve({messageId,characters:finalText.length,elapsedMs:0,reason:'missing-target'});
    if(pendingRecord){completedRecords.set(String(messageId),pendingRecord);pendingRecord=null;}
    renderCompleted(messageId);
    if(document.hidden||minimized){paragraph.textContent=finalText;renderCompleted(messageId);document.dispatchEvent(new CustomEvent('savant-stream-settled',{detail:{messageId,preservePartial:false,reason:'page-hidden'}}));announce('Savant’s response is ready.');return Promise.resolve({messageId,text:finalText,visibleText:finalText,preservePartial:false,characters:finalText.length,totalCharacters:finalText.length,elapsedMs:0,reason:'page-hidden'});}
    return new Promise(resolve=>{
      const previousBusy=message.getAttribute('aria-busy');
      message.setAttribute('aria-busy','true');message.classList.add('studio-message-streaming');paragraph.classList.add('studio-stream-paragraph');
      const pane=message.closest('#topbar-conversation'),started=performance.now();
      const rate=Number.isFinite(charactersPerSecond)?Math.max(20,Math.min(300,charactersPerSecond)):240,units=graphemesFor(finalText);
      const run={live,ended:!live,message,messageId,paragraph,text:finalText,units,words:streamWords(units),nextWord:0,fading:[],cursor:0,visibleText:'',index:0,frame:null,started,lastFrame:started,rate,previousBusy,resolve,pane,smoothScroll:true,scrollTime:started,follow:nearBottom(pane),lastScroll:pane?.scrollTop||0,onScroll:null};
      run.onScroll=scrollHandler(run);
      pane?.addEventListener('scroll',run.onScroll,{passive:true});
      paragraph.textContent='';streaming=run;run.scrollPosition=pane?.scrollTop||0;followScroll(run,run.follow);
      const tick=now=>{
        if(streaming!==run)return;
        if(!paragraph.isConnected){endStream('rerender',false);return;}
        if(document.hidden||minimized){endStream('page-hidden',false);return;}
        // A stalled frame advances at most 32 ms; never dump a backlog of words.
        const elapsed=Math.min(32,Math.max(0,now-run.lastFrame));run.lastFrame=now;
        run.cursor+=elapsed*run.rate/1000;if(run.live&&!run.ended)run.cursor=Math.min(run.cursor,run.units.length+run.rate*.3);
        const index=Math.min(run.units.length,Math.floor(run.cursor+1e-7));
        if(index>run.index){run.visibleText+=run.units.slice(run.index,index).join('');run.index=index;}
        const follow=run.follow;
        paintStream(run);followScroll(run,follow);
        // Let the final 300 ms color tail settle before exposing any controls.
        if(run.ended&&run.cursor>=run.units.length+run.rate*.3){endStream('complete');return;}
        run.frame=requestAnimationFrame(tick);
      };
      run.frame=requestAnimationFrame(tick);
      document.dispatchEvent(new CustomEvent('savant-stream-start',{detail:{messageId,characters:finalText.length}}));
    });
  }
  host.addEventListener('savant-before-render',()=>{
    const focused=document.activeElement;
    restoreFocus=focused?.matches('.studio-activity-toggle')?'toggle':focused?.matches('#topbar-work-stop')?'stop':null;
    stopLive();
    const captured=captureDecisions();
    decisionSnapshot=captured||pendingDecisionTransition;
    if(captured&&pendingDecisionTransition?.chatId===captured.chatId)decisionSnapshot={...pendingDecisionTransition,rows:[...new Map([...captured.rows,...pendingDecisionTransition.rows].map(row=>[row.id,row])).values()]};
    settleHandoffs();endStream('rerender',false);
  });
  host.addEventListener('savant-chat-render',event=>{
    const snapshot=decisionSnapshot;decisionSnapshot=null;
    const chatId=event.detail?.chat?.id||renderedChatId;
    if(chatId!==renderedChatId)pendingWidgetEntries.clear();
    renderedChatId=chatId;
    if(event.detail?.motion?.kind==='append')pendingWidgetEntries.add(event.detail.motion.messageId);
    const sequence=++renderSequence;
    pendingDecisionTransition=snapshot?.chatId===chatId?snapshot:null;
    if(event.detail?.workState==='working'){
      if(!activity.active){activity={active:true,label:host.querySelector('#topbar-work-phase')?.textContent||'Working…',steps:[],sources:[],expanded:false,started:performance.now()};}
      enhance();
    }else {activity.active=false;restoreFocus=null;}
    completedRecords.forEach((record,messageId)=>renderCompleted(messageId));
    // Widget renderers run later in this same event. Measure after they finish,
    // before the browser paints, and only for the same chat/message identity.
    if(snapshot)queueMicrotask(()=>{if(sequence===renderSequence&&chatId===renderedChatId){const pending=pendingDecisionTransition;pendingDecisionTransition=null;animateDecisions(pending,chatId);pendingWidgetEntries.clear();}});
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopLive();completeSettle();settleHandoffs();endStream('hidden',false);}else if(activity.active&&!settling&&!minimized)watchLive();host.querySelector('.studio-activity-work')?.classList.toggle('is-page-hidden',document.hidden||minimized);});
  document.addEventListener('savant-spatial-change',event=>{minimized=event.detail?.mode==='minimized';host.querySelector('.studio-activity-work')?.classList.toggle('is-page-hidden',document.hidden||minimized);if(minimized){stopLive();completeSettle();settleHandoffs();endStream('hidden',false);}else if(activity.active&&!settling&&!document.hidden)watchLive();});
  window.addEventListener('hashchange',()=>{completeSettle();cancel();});
  window.addEventListener('pagehide',()=>{completeSettle();cancel();});
  
  let livePromise=null;
  function appendLiveChunk(messageId,chunk){
    if(streaming?.messageId===messageId&&streaming.live){
      const run=streaming,units=graphemesFor(chunk),offset=run.units.length;
      run.cursor=Math.min(run.cursor,offset);run.text+=chunk;run.units.push(...units);
      run.words.push(...streamWords(units).map(word=>({...word,start:word.start+offset,end:word.end+offset})));
      return livePromise;
    }
    const text=window.SavantChat?.getCurrent()?.messages.find(item=>item.id===messageId)?.text||chunk;
    livePromise=stream(messageId,text,{live:true});return livePromise;
  }
  function finishLive(messageId){if(streaming?.messageId===messageId)streaming.ended=true;return livePromise;}

  window.SavantActivity={appendLiveChunk,finishLive,start,phase,finish,cancel,settle,stream,discloseWidget,isStreaming:()=>!!streaming};
})();
