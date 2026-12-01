/* Custom local computer-use fixture. This is NOT the approved SDK renderer.
   No browser automation, screenshot capture, network call or record mutation.
   Conversation runTask owns timing/cancellation and the composer owns Stop. */
(() => {
  'use strict';
  if(window.SavantComputerUse)return;
  const glyphs=typeof SavantLucide==='object'?SavantLucide:{};
  // Official Lucide monitor paths, installed lucide-react 1.41.0 (ISC).
  const monitor=glyphs.monitor||'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>';
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const nodes=new Map();let savedFocus=null,minimized=false;
  const uid=()=>window.crypto?.randomUUID?.()||'computer-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const SOURCES=[{name:'OpenAI',url:'https://openai.com/'},{name:'Anthropic',url:'https://www.anthropic.com/'},{name:'Google DeepMind',url:'https://deepmind.google/'}];
  const PHASES=['Opening company pages','Reading company details','Summarizing findings'];
  const stateLabels={completed:'Company pages reviewed',stopped:'Company page review stopped',error:'Couldn’t load company pages'};
  function safeUrl(value){try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch{return '';}}
  function normalize(widget){
    if(!widget||typeof widget.toolId!=='string'||!widget.toolId)return null;
    const status=['running','completed','stopped','error'].includes(widget.status)?widget.status:'stopped';
    return {toolId:widget.toolId,status,journey:widget.journey===true,phase:typeof widget.phase==='string'?widget.phase:'Opening company pages',
      steps:(Array.isArray(widget.steps)?widget.steps:[]).filter(step=>step&&typeof step.label==='string').map(step=>({label:step.label,status:['complete','active','upcoming','stopped','error'].includes(step.status)?step.status:'upcoming'})),
      sources:(Array.isArray(widget.sources)?widget.sources:[]).filter(source=>source&&typeof source.name==='string').map(source=>({name:source.name,url:safeUrl(source.url)})),
      error:typeof widget.error==='string'?widget.error:'',retryRequested:widget.retryRequested===true};
  }
  function html(widget){const tool=normalize(widget);return tool?`<div data-computer-slot="${escape(tool.toolId)}"></div>`:'';}
  function createEntry(tool){
    const root=document.createElement('section');root.className='studio-computer-use';root.dataset.toolId=tool.toolId;
    const toggle=document.createElement('button');toggle.type='button';toggle.className='studio-computer-toggle';
    const glyph=document.createElement('span');glyph.className='studio-computer-glyph';glyph.innerHTML=monitor;glyph.setAttribute('aria-hidden','true');
    const label=document.createElement('span');label.className='studio-computer-label';label.setAttribute('role','status');label.setAttribute('aria-live','polite');label.setAttribute('aria-atomic','true');
    const chevron=document.createElement('span');chevron.className='studio-computer-chevron';chevron.innerHTML=glyphs['chevron-down']||'';chevron.setAttribute('aria-hidden','true');
    toggle.append(glyph,label,chevron);
    const line=document.createElement('div');line.className='studio-computer-line';line.setAttribute('aria-hidden','true');
    const details=document.createElement('div');details.className='studio-computer-details';details.id='computer-details-'+encodeURIComponent(tool.toolId);details.hidden=true;
    const steps=document.createElement('ol');steps.className='studio-computer-steps';steps.setAttribute('aria-label','Browser activity');
    const sourceHeading=document.createElement('span');sourceHeading.className='studio-computer-source-heading';sourceHeading.textContent='Company pages';
    const sources=document.createElement('div');sources.className='studio-computer-sources';
    const error=document.createElement('p');error.className='studio-computer-error';error.hidden=true;
    const retry=document.createElement('button');retry.type='button';retry.className='studio-computer-retry';retry.dataset.studioAction='computer-retry';retry.innerHTML=(glyphs['rotate-ccw']||'')+'<span>Try again</span>';retry.hidden=true;
    const recovery=document.createElement('div');recovery.className='studio-computer-recovery';recovery.append(error,retry);
    details.append(steps,sourceHeading,sources,recovery);root.append(toggle,line,details);
    const entry={root,toggle,label,details,steps,sourceHeading,sources,error,retry,recovery,expanded:false,sourceKey:''};
    toggle.setAttribute('aria-controls',details.id);
    toggle.addEventListener('click',()=>{entry.expanded=!entry.expanded;disclose(entry);});
    root.addEventListener('keydown',event=>{if(event.key!=='Escape'||!entry.expanded)return;event.preventDefault();event.stopPropagation();entry.expanded=false;disclose(entry);toggle.focus({preventScroll:true});});
    syncDisclosure(entry);return entry;
  }
  function disclose(entry){
    const apply=()=>syncDisclosure(entry);
    if(window.SavantActivity?.discloseWidget)window.SavantActivity.discloseWidget(entry.details,entry.expanded,apply);else apply();
  }
  function syncDisclosure(entry){entry.details.hidden=!entry.expanded;entry.toggle.setAttribute('aria-expanded',String(entry.expanded));entry.toggle.title=entry.expanded?'Hide browser activity':'Show browser activity';}
  function update(entry,tool){
    const revealError=tool.journey&&tool.status==='error'&&entry.root.dataset.status!=='error';
    entry.root.dataset.status=tool.status;entry.root.classList.toggle('is-page-hidden',document.hidden||minimized);
    const label=tool.status==='running'?tool.phase:stateLabels[tool.status];if(entry.label.textContent!==label)entry.label.textContent=label;
    entry.root.setAttribute('aria-label','Browser activity: '+label);
    tool.steps.forEach((step,index)=>{
      let item=entry.steps.children[index];if(!item){item=document.createElement('li');const mark=document.createElement('span');mark.className='studio-computer-step-mark';mark.setAttribute('aria-hidden','true');const text=document.createElement('span');const sr=document.createElement('span');sr.className='studio-computer-sr';const copy=document.createElement('span');copy.className='studio-computer-step-copy';text.append(sr,copy);item.append(mark,text);entry.steps.append(item);}
      const status=tool.status==='running'||step.status!=='active'?step.status:tool.status==='completed'?'complete':tool.status;
      if(item.dataset.state!==status){item.dataset.state=status;item.querySelector('.studio-computer-step-mark').innerHTML=status==='complete'?(glyphs.check||'✓'):status==='error'?(glyphs.x||'<i></i>'):'<i></i>';}
      item.querySelector('.studio-computer-sr').textContent=({complete:'Complete',active:'In progress',upcoming:'Not started',stopped:'Stopped',error:'Failed'})[status]+': ';
      item.querySelector('.studio-computer-step-copy').textContent=step.label;
    });
    while(entry.steps.children.length>tool.steps.length)entry.steps.lastElementChild.remove();
    const sourceKey=JSON.stringify(tool.sources);if(sourceKey!==entry.sourceKey){entry.sources.replaceChildren();tool.sources.forEach(source=>{const item=document.createElement(source.url?'a':'span');item.textContent=source.name;if(source.url){item.href=source.url;item.target='_blank';item.rel='noopener noreferrer';item.setAttribute('aria-label','Open '+source.name+' reference website');}entry.sources.append(item);});entry.sourceKey=sourceKey;}
    entry.sourceHeading.hidden=!tool.sources.length;entry.sources.hidden=!tool.sources.length;
    entry.recovery.hidden=tool.status!=='error';entry.error.hidden=tool.status!=='error';entry.error.textContent=tool.error||'Your results are unchanged.';
    entry.retry.hidden=tool.status!=='error'||tool.retryRequested;
    if(revealError){entry.expanded=true;if(entry.root.isConnected)disclose(entry);else syncDisclosure(entry);}else syncDisclosure(entry);
  }
  function mountAll(messages=[]){
    const tools=new Map(messages.filter(message=>message.widget?.type==='computer-use').map(message=>{const tool=normalize(message.widget);return tool?[tool.toolId,tool]:null;}).filter(Boolean));
    document.querySelectorAll('[data-computer-slot]').forEach(slot=>{
      const tool=tools.get(slot.dataset.computerSlot);if(!tool)return;
      let entry=nodes.get(tool.toolId);if(!entry){entry=createEntry(tool);nodes.set(tool.toolId,entry);}
      update(entry,tool);if(entry.root.parentNode!==slot)slot.replaceChildren(entry.root);
    });
    if(savedFocus?.isConnected&&(document.activeElement===document.body||document.activeElement===document.documentElement))savedFocus.focus({preventScroll:true});savedFocus=null;
  }
  function fixtureSteps(index,status='running',error=false){
    const phases=error?PHASES.slice(0,2):PHASES;
    return phases.map((label,i)=>({label,status:status==='completed'?'complete':i<index?'complete':i===index?status==='running'?'active':status:'upcoming'}));
  }
  function start(chatId,intent={}){
    const chat=window.SavantChat,studio=window.SavantStudio;
    if(!chat||typeof studio?.runTask!=='function'||chat.getCurrent?.()?.id!==chatId)return false;
    const toolId=uid(),messageId=uid(),error=intent.error===true,phases=error?PHASES.slice(0,2):PHASES;let index=0;
    const widget={type:'computer-use',toolId,status:'running',phase:phases[0],steps:fixtureSteps(0,'running',error),sources:SOURCES.map(source=>({...source})),intent:{kind:'computer-use',error:false}};
    const patch=change=>{if(chat.getCurrent?.()?.id!==chatId)return;const message=chat.getCurrent().messages.find(message=>message.id===messageId);if(message?.widget)chat.updateMessage(messageId,{widget:{...message.widget,...change}});};
    chat.append({id:messageId,role:'assistant',text:'',widget});
    studio.runTask(chatId,phases[0],{kind:'computer-use',error},()=>patch({status:error?'error':'completed',steps:fixtureSteps(index,error?'error':'completed',error),error:error?'Your results are unchanged.':''}),{
      steps:phases,delay:error?2800:4200,activity:false,cancelReceipt:false,
      onPhase:(next,label)=>{index=next;patch({phase:label,steps:fixtureSteps(index,'running',error)});},
      onCancel:()=>patch({status:'stopped',steps:fixtureSteps(index,'stopped',error)})
    });
    return {messageId,toolId};
  }
  document.addEventListener('savant-spatial-change',event=>{minimized=event.detail?.mode==='minimized';nodes.forEach(entry=>entry.root.classList.toggle('is-page-hidden',document.hidden||minimized));});
  document.addEventListener('visibilitychange',()=>nodes.forEach(entry=>entry.root.classList.toggle('is-page-hidden',document.hidden||minimized)));
  document.querySelector('#topbar-component')?.addEventListener('savant-before-render',()=>{savedFocus=document.activeElement?.closest?.('.studio-computer-use')?document.activeElement:null;});
  window.SavantComputerUse={html,mountAll,start};
})();
