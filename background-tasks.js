/* Restores the September 16 tracker interaction: completed rows open and highlight their results. */
window.BackgroundTasks=(()=>{
  let cleanup=()=>{}, notificationReturn=null, notificationTimer=null;
  // Navigation restores task metadata, but in-browser work cannot continue across a reload.
  S.tracker.forEach(task=>{task.name=task.name.replace(/\b1 contacts\b/g,'1 contact');if(!task.done){task.status='failed';task.done=true;task.finishedAt=Date.now();task.error='Interrupted when this tab reloaded. Open the source to start it again.';}});
  const engine=BackgroundTaskModel.create({tasks:S.tracker,nextId:()=>S.trackerSeq++,changed:()=>{badge();paint();},notify});
  const state=engine.state;
  function notify(task,event){
    const title=esc(task.name);
    if(event==='started')toast('Started: '+title,{label:'Track',fn:'openTracker()'});
    else if(event==='partial')toast(task.result.completed+' of '+task.result.total+' done · '+task.result.failed.length+' failed',{label:'Review',fn:'BackgroundTasks.details('+task.id+')'});
    else if(event==='completed')toast('Completed: '+title,{label:'View results',fn:'landOnTask('+task.id+')'});
    else{
      toast('Couldn’t finish: '+title,{label:'Retry',fn:'BackgroundTasks.retry('+task.id+')'});
      const icon=document.querySelector('#toasts .toast > .ic');if(icon)icon.outerHTML=ic('warning','ic sm');
    }
    document.querySelector('#toasts .toast')?.classList.add('bt-toast');
  }
  function enqueue(name,perform,duration,ids,metadata={}){
    const entity=S.module==='prospects'?S.pView:S.entity;
    return engine.start(name,perform,duration??4500,ids||[],{destination:{module:S.module==='prospects'?'prospects':'discover',entity:entity==='contacts'?'contacts':'accounts'},...metadata});
  }
  function badge(){
    const button=document.getElementById('trkBtn');if(!button)return;
    const n=S.tracker.filter(t=>state(t)==='running').length;
    button.querySelector('.trk-badge')?.remove();
    if(n)button.insertAdjacentHTML('beforeend','<span class="trk-badge num">'+n+'</span>');
    button.setAttribute('aria-label','Tasks'+(n?' · '+n+' running':''));
  }
  function time(task){
    if(!task.startedAt)return 'Earlier in this tab';
    const seconds=Math.max(0,Math.floor(((task.finishedAt??Date.now())-task.startedAt)/1000));
    const elapsed=seconds<60?seconds+'s':Math.floor(seconds/60)+'m '+seconds%60+'s';
    return state(task)==='running'?elapsed+' elapsed':new Date(task.finishedAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+elapsed;
  }
  function accountTitle(task){
    const ids=[...new Set(task.ids||[])];
    if(!ids.length||ids.length>2)return esc(task.name);
    const accounts=ids.map(id=>acctById(id)).filter(Boolean);
    const mark=account=>'<span class="bt-account-mark" role="img" aria-label="'+esc(account.name)+'" title="'+esc(account.name)+'"><span>'+esc(account.name.slice(0,2).toUpperCase())+'</span>'+(account.logo?'<img src="'+esc(account.logo)+'" alt="" onerror="this.remove()">':'')+'</span>';
    // Keep the actual account identity beside its name; larger jobs remain count-only.
    let parts=[{text:task.name}];
    accounts.forEach(account=>{parts=parts.flatMap(part=>{
      if(part.html)return [part];
      const index=part.text.indexOf(account.name);if(index<0)return [part];
      return [{text:part.text.slice(0,index)},{html:'<span class="bt-account-label">'+mark(account)+esc(account.name)+'</span>'},{text:part.text.slice(index+account.name.length)}];
    });});
    const named=parts.some(part=>part.html);
    return (!named&&accounts.length?'<span class="bt-account-marks">'+accounts.map(mark).join('')+'</span>':'')+parts.map(part=>part.html||esc(part.text)).join('');
  }
  function row(task){
    const status=state(task),complete=status==='completed',failed=status==='failed',partial=status==='partial';
    const tag=complete?'button':'div',label=complete?' aria-label="View results for '+esc(task.name)+'" onclick="landOnTask('+task.id+')"':' tabindex="0"';
    const progress=complete?100:task.prog;
    const [title,...contextParts]=task.name.split(' · '),context=contextParts.join(' · ')||((task.ids||[]).length?task.ids.length+' accounts':'');
    const stateIcon='<span class="bt-state-icon" aria-hidden="true">'+(status==='running'?'':ic(complete?'check':partial?'info':'warning','ic sm'))+'</span>';
    const canRetry=failed&&engine.canRetry(task.id);
    const action=partial?'<button class="btn ghost sm bt-retry" onclick="BackgroundTasks.details('+task.id+')">Review</button>':failed?(canRetry?'<button class="btn ghost sm bt-retry" data-task-retry="'+task.id+'" onclick="BackgroundTasks.retry('+task.id+')">'+ic('refresh','ic xs')+' Retry</button>':'<button class="btn ghost sm bt-retry" onclick="BackgroundTasks.view('+task.id+',true)">Open</button>'):'';
    const reason=partial?task.result.completed+' of '+task.result.total+' done · '+task.result.failed.length+' failed':failed?(/Interrupted/.test(task.error||'')?'Interrupted on reload.':'Couldn’t finish.'):'';
    return '<div class="bt-item" role="listitem" data-task-id="'+task.id+'"><'+tag+' class="bt-row '+status+'"'+label+'>'+
      stateIcon+'<span class="bt-task-content"><span class="bt-top"><span class="bt-name" title="'+esc(task.name)+'"><strong>'+esc(title)+'</strong>'+(context?'<span class="bt-context"> · '+accountTitle({...task,name:context})+'</span>':'')+'</span>'+
      (status==='running'?'<span class="bt-status" data-task-percent>'+progress+'%</span>':action)+'</span>'+
      (status==='running'?'<span class="bt-progress" role="progressbar" aria-label="'+esc(task.name)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+progress+'"><i style="width:'+progress+'%"></i></span>':'')+
      (reason?'<span class="bt-error" title="'+esc(task.error||reason)+'">'+esc(reason)+'</span>':'')+
      '<span class="bt-time" data-task-time>'+time(task)+'</span></span></'+tag+'></div>';
  }

  function rows(tasks=BackgroundTaskModel.previewTasks(S.tracker).items,empty='No background tasks yet.',illustrated=false){
    if(!tasks.length)return '<div class="bt-empty '+(illustrated?'bt-empty-illustrated':'')+'">'+(illustrated?'<div class="trk-empty-visual" aria-hidden="true"><div class="trk-glass-card"><span class="trk-mini-row"><i class="trk-mini-dot"></i><i class="trk-mini-line"></i></span><span class="trk-mini-row"><i class="trk-mini-dot"></i><i class="trk-mini-line"></i></span><span class="trk-mini-row"><i class="trk-mini-dot"></i><i class="trk-mini-line"></i></span></div></div>':'')+empty+'</div>';
    return [['running','In progress'],['attention','Needs attention'],['completed','Completed']].map(([group,label])=>{const items=tasks.filter(t=>group==='attention'?['failed','partial'].includes(state(t)):state(t)===group);return items.length?'<section class="bt-group" aria-label="'+label+'"><div class="bt-group-heading">'+label+'<span>'+items.length+'</span></div><div role="list">'+items.map(row).join('')+'</div></section>':'';}).join('');
  }
  function paintList(list,tasks,empty){
    if(!list)return;
    const signature=tasks.map(t=>t.id+':'+state(t)).join('|')+'|'+empty;
    if(list.dataset.signature!==signature){
      const focused=document.activeElement,hadFocus=list.contains(focused),retry=focused?.dataset.taskRetry;
      const scroll=list.scrollTop;list.innerHTML=rows(tasks,empty,list.id==='trkList');list.dataset.signature=signature;list.scrollTop=scroll;
      if(hadFocus){const replacement=retry&&list.querySelector('[data-task-retry="'+retry+'"]');(replacement||list.closest('.bt-panel,.bt-notifications').querySelector('[aria-selected="true"],.bt-head button'))?.focus({preventScroll:true});}
    }else{
      tasks.forEach(t=>{const r=list.querySelector('[data-task-id="'+t.id+'"]');if(!r)return;
        const tm=r.querySelector('[data-task-time]');if(tm)tm.textContent=time(t);
        const pct=r.querySelector('[data-task-percent]');if(pct&&state(t)==='running')pct.textContent=t.prog+'%';
        const bar=r.querySelector('[role="progressbar"]');if(bar){bar.setAttribute('aria-valuenow',t.prog);bar.firstElementChild.style.width=t.prog+'%';}
      });
    }
  }
  function paint(){
    const preview=BackgroundTaskModel.previewTasks(S.tracker);
    paintList(document.getElementById('trkList'),preview.items,'No background tasks yet.');
    const more=document.getElementById('btMore');if(more)more.hidden=!S.tracker.length;
    document.querySelectorAll('[data-task-total]').forEach(el=>el.textContent=S.tracker.length);
    document.querySelectorAll('[data-task-active]').forEach(el=>el.textContent=S.tracker.filter(t=>state(t)==='running').length);
    paintList(document.getElementById('notificationTasks'),S.tracker,'No tasks yet. Tasks you start will appear here.');
  }
  function tabKeys(event){
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();const buttons=[...event.currentTarget.querySelectorAll('[role="tab"]')],index=buttons.indexOf(document.activeElement);
    const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
    buttons[next].click();buttons[next].focus();
  }
  function notifications(category='tasks'){
    notificationReturn=document.querySelector('#popRoot .bt-panel')?document.getElementById('trkBtn'):document.activeElement;
    cleanup();closePop();closeNotifications(false);
    const dialog=document.createElement('dialog');dialog.className='bt-notifications';dialog.setAttribute('aria-labelledby','bt-notification-title');
    dialog.innerHTML='<header class="bt-notification-head"><div><h2 id="bt-notification-title">Notifications</h2><p>Stay up to date with your work.</p></div><button class="btn ghost icon" aria-label="Close notifications" onclick="BackgroundTasks.closeNotifications()">'+ic('x','ic sm')+'</button></header><div class="bt-notification-tabs" role="tablist" aria-label="Notification category" onkeydown="BackgroundTasks.tabKeys(event)"><button role="tab" id="notification-all" aria-controls="notificationContent" onclick="BackgroundTasks.notificationCategory(\'all\')">All</button><button role="tab" id="notification-tasks" aria-controls="notificationContent" onclick="BackgroundTasks.notificationCategory(\'tasks\')">Tasks <span data-task-total></span></button></div><section id="notificationContent" role="tabpanel" class="bt-notification-content"><div id="notificationWorkspace" hidden></div><div class="bt-history-head"><h3>Background tasks</h3><span><span data-task-active></span> active · <span data-task-total></span> total</span></div><div id="notificationTasks" aria-label="Task history"></div></section><footer class="bt-foot">Select a completed task to open its results.</footer>';
    document.body.append(dialog);
    dialog.addEventListener('cancel',event=>{event.preventDefault();closeNotifications();});
    dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeNotifications();}});
    dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeNotifications();}});
    dialog.showModal();notificationCategory(category);dialog.querySelector('[aria-selected="true"]').focus();
    notificationTimer=setInterval(paint,1000);
  }
  function notificationCategory(category){
    document.querySelectorAll('.bt-notification-tabs [role="tab"]').forEach(button=>{const selected=button.id==='notification-'+category;button.setAttribute('aria-selected',selected);button.tabIndex=selected?0:-1;});
    document.getElementById('notificationContent')?.setAttribute('aria-labelledby','notification-'+category);
    const workspace=document.getElementById('notificationWorkspace');
    if(workspace){
      // The existing join-request queue owns access checks and approval actions.
      workspace.hidden=category!=='all';
      workspace.innerHTML='<button class="bt-workspace-link" onclick="BackgroundTasks.openJoinRequests()">'+ic('users','ic sm')+'<span><strong>Workspace join requests</strong><small>Review requests to join your workspace</small></span>'+ic('chevR','ic xs')+'</button>';
    }
    paint();
  }
  function closeNotifications(restore=true){
    clearInterval(notificationTimer);notificationTimer=null;
    const dialog=document.querySelector('.bt-notifications');if(!dialog)return;
    dialog.close();dialog.remove();if(restore&&notificationReturn?.isConnected)notificationReturn.focus({preventScroll:true});
  }
  function openJoinRequests(){closeNotifications(false);window.WorkspaceFlow?.queue();}
  function open(event){
    const anchor=event?.currentTarget||document.getElementById('trkBtn');if(!anchor)return;
    cleanup();
    popover(anchor,'<section class="bt-panel" role="dialog" aria-label="Background tasks"><header class="bt-head">'+ic('pulse','ic sm')+'<strong>Background tasks</strong><button class="act-ic" aria-label="Close background tasks" onclick="BackgroundTasks.close()">'+ic('x','ic sm')+'</button></header><div class="bt-list" id="trkList" aria-label="Recent tasks"></div><footer class="bt-foot"><button id="btMore" class="bt-more" onclick="BackgroundTasks.notifications(\'tasks\')">View all tasks</button></footer></section>',360);
    const pop=document.querySelector('#popRoot .pop:has(.bt-panel)');if(!pop)return;
    pop.classList.add('bt-popover');paint();
    const position=()=>{const rect=anchor.getBoundingClientRect();pop.style.left=Math.max(8,Math.min(rect.right-pop.offsetWidth,innerWidth-pop.offsetWidth-8))+'px';pop.style.top=Math.max(8,Math.min(rect.bottom+8,innerHeight-pop.offsetHeight-8))+'px';};
    position();addEventListener('resize',position);
    pop.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});
    pop.querySelector('.bt-head button')?.focus({preventScroll:true});
    const clockTimer=setInterval(()=>{if(!pop.isConnected){cleanup();return;}paint();position();},1000);
    cleanup=()=>{clearInterval(clockTimer);removeEventListener('resize',position);};
  }
  function close(){cleanup();closePop();document.getElementById('trkBtn')?.focus({preventScroll:true});}
  function highlight(task){
    const ids=task.destination?.entity==='contacts'?(task.contactIds||CONTACTS.filter(c=>task.ids.includes(c.acct)).map(c=>c.id)):task.ids;
    const attr=task.destination?.entity==='contacts'?'data-cid':'data-aid';
    const rows=[...document.querySelectorAll('#grid tbody tr,#pgrid tbody tr')].filter(r=>ids.map(String).includes(r.getAttribute(attr)));
    rows.forEach(r=>{r.classList.remove('task-result-flash');void r.offsetWidth;r.classList.add('task-result-flash');});
    if(rows[0]){rows[0].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});rows[0].tabIndex=-1;rows[0].focus({preventScroll:true});}
    setTimeout(()=>rows.forEach(r=>r.classList.remove('task-result-flash')),4200);
  }
  function view(id,openSource=false){
    const task=S.tracker.find(t=>t.id===id);if(!task||state(task)!=='completed'&&!openSource)return;
    closeNotifications(false);cleanup();closePop();
    const target=task.destination||{module:'prospects',entity:'accounts'};
    if(['personalization','sources'].includes(target.module)){if(task.onView)task.onView();else{goModule(target.module);if(target.module==='sources'&&target.connector)window.SproutsConnectors?.manage(target.connector);}return;}
    const contactIds=task.contactIds||CONTACTS.filter(c=>task.ids.includes(c.acct)).map(c=>c.id);
    if(target.module==='prospects'){
      S.pView=target.entity;S.pFilter='all';pSearch='';S.pNL=[];Object.values(S.pFacets).forEach(v=>v.clear());
      S.pAccountSegmentFilter=null;S.pContactSegmentFilter=null;S.pContactPersonaFilter=null;S.pContactAccountScope=null;S.pContactSegmentScope=null;S.pSegmentAddTarget=null;S.pSegmentActive=null;
      const list=target.entity==='contacts'?pContactList():prospectFiltered().map(x=>x.a);
      const ids=target.entity==='contacts'?contactIds:task.ids;
      S.pPage=Math.floor(Math.max(0,list.findIndex(x=>ids.includes(x.id)))/20)+1;
    }else{
      S.entity=target.entity;S.view='results';S.contactsResolved=true;S.resolving=false;S.searching=false;S.justLanded=false;S.uploadMode=false;S.scope='total';S.contactScope='results';S.page=1;S.persona=null;
      S.selection.clear();S.contactSelection.clear();S.query=task.name;
      if(task.ids.length)S.chips=[{dim:'search',v:task.name,label:'Task results · '+task.name,memberIds:[...task.ids],...(target.entity==='contacts'?{contactIds}: {})}];
    }
    if(task.onView)task.onView();else goModule(target.module);
    requestAnimationFrame(()=>requestAnimationFrame(()=>highlight(task)));
  }
  function failedRecord(task,record){
    const name=record.name||String(record.id);
    const contact=task.destination?.entity==='contacts'?(CONTACTS.find(c=>String(c.id)===String(record.id))||{name}):null;
    return '<div><div class="bt-result-person">'+(contact?contactAva(contact):'')+'<strong>'+esc(name)+'</strong></div><span>'+esc(record.reason||'Couldn’t finish.')+'</span></div>';
  }
  function closeDetails(){closeModal();document.getElementById('trkBtn')?.focus({preventScroll:true});}
  function retryFailed(id){closeModal();if(engine.retry(id))openTracker();}
  function details(id){
    const task=S.tracker.find(t=>t.id===id);if(!task?.result)return;
    close();closeNotifications();const result=task.result,failed=result.failed.length,canRetry=failed&&engine.canRetry(id);
    const creditsIcon="<svg class=\"ic sm\" aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M9 16C5.68629 16 3 13.3137 3 10C3 6.68629 5.68629 4 9 4C11.4597 4 13.5737 5.48012 14.5 7.59829M21 14C21 17.3137 18.3137 20 15 20C12.3841 20 10.1591 18.3259 9.33811 15.9906C9.11911 15.3677 9 14.6978 9 14C9 10.7998 11.5055 8.1847 14.6619 8.00937C14.7738 8.00315 14.8865 8 15 8C18.3137 8 21 10.6863 21 14Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>\n";
    DiscoverFeedback.modal('Task results',esc(task.name),
      '<div class="bt-result-summary"><span>'+ic('check','ic sm')+'<strong>'+result.completed+'</strong> completed</span><span class="bt-result-failed">'+ic('warning','ic sm')+'<strong>'+failed+'</strong> failed</span><span class="bt-result-credits" aria-label="'+result.credits+' credits used" title="Credits used">'+creditsIcon+'<strong class="num">'+result.credits+'</strong> used</span></div>'+
      '<p class="bt-result-note">Completed records are saved.'+(failed?' '+(canRetry?'Retry processes only the failed records.':'Open the source to continue.'): '')+'</p>'+
      (failed?'<div class="bt-result-failures" aria-label="Failed records">'+result.failed.map(x=>failedRecord(task,x)).join('')+'</div>':''),
      canRetry?'BackgroundTasks.retryFailed('+id+')':'closeModal();BackgroundTasks.view('+id+',true)',canRetry?'Retry '+failed+' failed':'Open','warning',document.getElementById('trkBtn'));
    const dialog=document.querySelector('.df-dialog');dialog.classList.add('source-sourcing-step','bt-results-dialog');
    dialog.querySelector('.ag-colored-glyph').dataset.tone=failed?'amber':'blue';
    const dismiss=dialog.querySelector('.mo-foot .ghost');dismiss.textContent='Done';dismiss.onclick=closeDetails;
    dialog.querySelector('[aria-label="Close dialog"]').onclick=closeDetails;
    dialog.parentElement.querySelector('.scrim').onclick=closeDetails;
  }
  return {details,closeDetails,retryFailed,enqueue,badge,paint,rows,open,close,view,tabKeys,notifications,notificationCategory,closeNotifications,openJoinRequests,retry:engine.retry};
})();
