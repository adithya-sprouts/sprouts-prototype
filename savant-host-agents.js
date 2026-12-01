/* Agent canvas ownership stays in the workspace. The isolated Savant runtime
   owns every message, question, activity row and composer state. */
(() => {
  if(!window.SproutsAgents)return;
  let active=null,lastNotice='',questionId=null,timer=null,version=0;
  const ui=()=>window.SavantHostUI;
  function stop(){
    version++;clearTimeout(timer);timer=null;SproutsAgents.cancelCanvasWork();
    document.querySelectorAll('.ag-building-node').forEach(node=>node.remove());
    document.querySelectorAll('.ag-removing-node').forEach(node=>{node.getAnimations().forEach(a=>a.cancel());node.classList.remove('ag-removing-node');});
    ui()?.clearActivity?.();orbLive(false);
  }
  const labelsFor=steps=>steps.map(step=>({'Account criteria':'Setting up account criteria','Find contacts':'Configuring which contacts to find','AI step':'Setting up account research','Save account':'Configuring how accounts are saved','Assign owner':'Setting up account ownership','Generate personalized message':'Preparing personalized outreach','Approval':'Adding an approval checkpoint'}[step.type||step.name]||'Setting up '+step.name));
  const progress=(labels,index,title,done=false)=>ui()?.progress?.({id:'agent-canvas',title,steps:labels,index,done,onStop:()=>SproutsAgents.cancelRequest()});
  SproutsAgents.onSequence=(steps,commit,done)=>{
    stop();const turn=version,token=SproutsAgents.beginCanvasWork('Building your workflow','building'),labels=labelsFor(steps);let index=0;
    function advance(){
      if(turn!==version||S.module!=='agents')return;
      const world=document.getElementById('agWorld');if(!world){SproutsAgents.endCanvasWork(token);return;}
      progress(labels,index,'Building your agent',index===steps.length);
      if(index===steps.length){timer=setTimeout(()=>{if(turn!==version)return;timer=null;orbLive(false);try{done();}finally{SproutsAgents.endCanvasWork(token);}},360);return;}
      const tpl=document.createElement('template');tpl.innerHTML=SproutsAgents.pendingStep(steps[index]);const pending=tpl.content.firstElementChild;
      pending.classList.add('ag-building-node');pending.setAttribute('role','status');pending.setAttribute('aria-label','Building '+steps[index].name);pending.setAttribute('aria-busy','true');pending.querySelectorAll('button').forEach(button=>button.disabled=true);
      world.lastElementChild?.classList.add('ag-connected');world.append(pending);SproutsAgents.followBuild();orbLive(true);
      timer=setTimeout(()=>{if(turn!==version)return;commit(steps[index++]);advance();},1400);
    }advance();
  };
  SproutsAgents.onReverse=(ids,commit,done)=>{
    stop();const turn=version,labels=ids.map(id=>document.querySelector('[data-node="'+CSS.escape(id)+'"] strong')?.textContent||'Step');let index=0;
    function advance(){
      if(turn!==version||S.module!=='agents')return;progress(labels,index,'Undoing your changes',index===ids.length);
      if(index===ids.length){timer=null;orbLive(false);done();return;}
      const id=ids[index++],node=document.querySelector('[data-node="'+CSS.escape(id)+'"]');if(!node){commit(id);advance();return;}
      node.classList.add('ag-removing-node');SproutsAgents.followBuild(id);orbLive(true);
      timer=setTimeout(()=>{if(turn!==version)return;const connector=node.nextElementSibling,duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:240;node.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.98)'}],{duration,fill:'forwards'});connector?.animate([{opacity:1},{opacity:0}],{duration,fill:'forwards'});timer=setTimeout(()=>{if(turn!==version)return;node.remove();connector?.remove();commit(id);advance();},duration);},480);
    }advance();
  };
  SproutsAgents.onCancelWork=stop;
  SproutsAgents.onPerform=(work,label)=>{
    stop();const turn=version,workflow=!label.includes('sample'),token=workflow?SproutsAgents.beginCanvasWork('Preparing your workflow'):null;
    progress([label],0,label);orbLive(true);timer=setTimeout(()=>{if(turn!==version||S.module!=='agents')return;timer=null;progress([label],1,label,true);orbLive(false);try{work();}finally{SproutsAgents.endCanvasWork(token);}},workflow?1800:1600);
  };
  const followups=(empty,items)=>(items||(empty?['Qualify inbound leads','Re-engage closed-lost accounts','Research target accounts']:['Add an approval before outreach','Only include US accounts'])).map(label=>({label,fn:()=>SproutsAgents.handlePrompt(label)}));
  SproutsAgents.onContext=ctx=>{
    if(active!==ctx.key){stop();active=ctx.key;lastNotice='';ui()?.workspaceContext?.({module:'agents',key:ctx.key,name:ctx.name});}
    ui()?.placeholder?.(ctx.empty?'Describe the job for your agent…':'Ask Savant to change this agent…');
    if(ctx.notice&&ctx.notice!==lastNotice){lastNotice=ctx.notice;pushSavant(ctx.notice,{followups:followups(ctx.empty,ctx.suggestions),actions:ctx.undo?[{label:'Undo change',fn:()=>SproutsAgents.undoAi()}]:[]});}
  };
  function retireQuestion(){if(questionId){ui()?.removeQuestion?.(questionId);delete SV_FOLLOWUPS[questionId];questionId=null;}}
  SproutsAgents.onQuestion=question=>{retireQuestion();questionId=showSavantFollowup({...question,onAnswer:value=>{retireQuestion();question.onAnswer(value);},onSkip:()=>{retireQuestion();question.onSkip?.();}});openPane(true);ui()?.focus?.(question.placeholder||'Reply to Savant…');};
  SproutsAgents.onUser=prompt=>{retireQuestion();pushUser(prompt);};
  SproutsAgents.onFocusSavant=()=>{openPane(true);ui()?.focus?.();};
  SproutsAgents.onCollapseSavant=()=>{if(!ui()?.isSending)openPane(false);};
  SproutsAgents.onLeave=()=>{stop();retireQuestion();active=null;lastNotice='';resetComposerPlaceholder();};
  document.addEventListener('click',event=>{if(document.querySelector('.ag-building-node,.ag-removing-node')&&event.target.closest('[data-ag]'))stop();},true);
})();
