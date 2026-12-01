/* Custom header behavior with shared official Lucide SVGs; no runtime library. */
(()=>{
  const glyphs=SavantLucide;
  const host=document.getElementById('topbar-component');
  if(!host)return;
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icon=name=>glyphs[name]||'';
  const orb='<span class="topbar-orb handoff-orb" data-state="idle" aria-hidden="true"><span class="savant-orb-motion"><img src="assets/savant-orb-paused.png" alt=""></span></span>';
  const button=(id,label,glyph,extra='')=>`<button type="button" class="topbar-icon" ${id?`id="${id}"`:''} aria-label="${escape(label)}" data-tooltip="${escape(label)}" ${extra}>${icon(glyph)}</button>`;
  // Local topic labels keep automatic titles concise; manual names remain user-owned.
  function suggestTitle(message={}){
    const text=String(message.skill?.name||message.text||'').trim();
    const topics=[
      [/computer use|use sprouts|browser/i,'Computer Use'],
      [/lead scor/i,'Lead Scoring'],
      [/\bmemory|remember|forget\b/i,'Memory'],
      [/\bwidgets?\b/i,'Widget Tour'],
      [/\bvoice|speaking|microphone\b/i,'Voice Chat'],
      [/^(?=.*\b(?:ai|artificial intelligence)\b)(?=.*(?:compan|leader|contact))(?=.*\bbay area\b)/i,'Bay Area AI Leaders'],
      [/\b(?:ai|artificial intelligence)\b.*(?:compan|leader|contact)/i,'AI Leaders'],
      [/account.*(?:research|brief|meeting)|research.*account/i,'Account Research'],
      [/\bresearch|citations?|sources\b/i,'Research'],
      [/buying role|decision maker/i,'Buying Roles'],
      [/\benrich|emails?\b/i,'Contact Enrichment'],
      [/\bcampaign|outreach\b/i,'Outreach'],
      [/\bcontacts?|people|prospects?\b/i,'Contact Search'],
      [/\broas|ad spend\b/i,'Ad Performance'],
      [/^(?:hello|hi|hey|thanks|thank you)[.!?\s]*$/i,'Quick Chat']
    ];
    for(const [pattern,title] of topics)if(pattern.test(text))return title;
    const ignored=new Set('a an the this that these those i me my we our you your can could would should will please help find show tell give make create write explain want need lets let start how what why when where with for from about into and or to of in on is are be do does some'.split(' '));
    const words=(text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)||[]).filter(word=>!ignored.has(word.toLowerCase())).slice(0,4);
    if(words.length)return words.map(word=>/^[A-Z0-9]{2,}$/.test(word)?word:word[0].toUpperCase()+word.slice(1).toLowerCase()).join(' ');
    return message.files?.length?'File Review':'Quick Chat';
  }
  const makeChat=(title,messages=[],extra={})=>({id:crypto.randomUUID(),title,titleSource:'automatic',messages,pinned:false,archived:false,createdAt:Date.now(),updatedAt:Date.now(),...extra});
  const chats=[
    makeChat('Ad Performance',[{role:'user',text:'Meta ROAS dropped. What should I look at first?'},{role:'assistant',text:'Start by comparing spend, conversion rate, and average order value with the previous period. That will help separate a traffic change from a conversion issue.'}]),
    makeChat('Bay Area AI Leaders',[{role:'user',text:'Find VP-and-above contacts at AI companies in the Bay Area.'},{role:'assistant',text:'I can help narrow the search by company, seniority, and location. Which buying role should I prioritize?'}],{pinned:true}),
    makeChat('Account Research',[{role:'user',text:'Help me prepare a brief for my next account meeting.'},{role:'assistant',text:'Which account are you meeting with, and what would you like to learn?'}])
  ];
  const cleanHost=new URLSearchParams(location.search).get('host')==='clean';
  if(cleanHost)chats.splice(0,chats.length,makeChat('New chat'));
  let currentId=chats[0].id,popupKind='',popupAnchor=null,historyMode='recent',historyQuery='',actionId=null,hit=0;
  let workState='ready',workPhase=0,workTimers=[],workingLabel='',studioWorking=false;
  const holdMotionPreview=new URLSearchParams(location.search).get('motionPreview')==='1';
  let panelMode=false,standaloneChatId=null,panelChatId=null,panelExampleId=null;
  let standaloneView='docked',copyRequest=0,popupEpoch=0,popupAnimation=null,nameEdit=null;
  const current=()=>chats.find(chat=>chat.id===currentId);
  function updateTitle(message={}){
    const chat=current();if(!chat||chat.titleSource==='manual')return chat?.title;
    const ranks={'New chat':-1,'Quick Chat':0,'Voice Chat':1,'Contact Search':2};
    const rank=ranks[chat.title];if(rank===undefined)return chat.title;
    const candidate=suggestTitle(message),candidateRank=ranks[candidate]??3;
    if(candidateRank>rank){chat.title=candidate;chat.titleSource='automatic';}
    return chat.title;
  }

  host.innerHTML=`
    <div class="topbar-caption"><span>Chat header</span><span>Light · GS typography</span></div>
    <div class="motion-preview-controls">
      <span class="motion-preview-label">Panel state</span>
      <div class="motion-state-picker" role="group" aria-label="Panel preview state">
        <button type="button" data-work-preview="ready" aria-pressed="true">Ready</button>
        <button type="button" data-work-preview="working" aria-pressed="false">Working</button>
        <button type="button" data-work-preview="complete" aria-pressed="false">Complete</button>
      </div>
    </div>
    <div class="topbar-stage" id="topbar-stage" data-dock="beside">
      <section class="topbar-frame" id="topbar-frame" aria-label="Savant chat preview" data-work-state="ready">
        <header class="topbar-header">
          <button type="button" class="topbar-orb-button" id="topbar-orb-copy" aria-label="Chat information" data-tooltip="Chat information" aria-haspopup="dialog" aria-expanded="false" aria-controls="topbar-popup">${orb}</button>
          <div class="topbar-name-slot">
            <button type="button" class="topbar-title" id="topbar-details" aria-label="Chat information" aria-haspopup="dialog" aria-expanded="false" aria-controls="topbar-popup"><span class="topbar-title-text" id="topbar-title"></span><span class="topbar-title-chevron" aria-hidden="true">${icon('chevron-down')}</span></button>
          </div>
          <div class="topbar-actions">
            ${button('topbar-new','New chat','square-pen')}
            ${button('topbar-history','Chat history','history','aria-haspopup="dialog" aria-expanded="false" aria-controls="topbar-popup"')}
            ${button('topbar-view','Chat options','ellipsis','aria-haspopup="menu" aria-expanded="false" aria-controls="topbar-popup"')}
            ${button('topbar-collapse','Collapse Savant','panel-left-close')}
          </div>
        </header>
        <div class="savant-work-stroke" aria-hidden="true"></div>
        <div class="topbar-find" id="topbar-find" hidden><input id="topbar-find-input" aria-label="Find in this chat" placeholder="Find in chat…"><span class="topbar-find-count" id="topbar-find-count" role="status"></span>${button('topbar-find-prev','Previous match','chevron-up')}${button('topbar-find-next','Next match','chevron-down')}${button('topbar-find-close','Close search','x')}</div>
        <div class="topbar-conversation" id="topbar-conversation"></div>
      </section>
      <button type="button" class="topbar-reopen" id="topbar-reopen" hidden>${orb}<span>Open Savant</span></button>
    </div>
    <p class="topbar-note"><span id="topbar-preview-note">Component preview · sample chats stay on this page.</span><span id="topbar-feedback" role="status"></span></p>
    <div class="topbar-popup" id="topbar-popup" hidden></div><div class="topbar-popup topbar-position-menu" id="topbar-position-menu" role="menu" aria-label="Panel position" hidden></div>`;
  const $=id=>host.querySelector('#'+id);
  const popup=$('topbar-popup'),titleTrigger=$('topbar-details'),orbTrigger=$('topbar-orb-copy'),more=$('topbar-view'),history=$('topbar-history');
  const positionMenu=$('topbar-position-menu');
  let positionTrigger=null;
  const say=text=>{$('topbar-feedback').textContent=text;};
  const welcomeSeen=new Set();
  function settleWelcomeIntro(){const welcome=$('topbar-conversation').querySelector('.studio-welcome');if(welcome)welcome.dataset.intro='false';}
  function render(motion=null){
    const pane=$('topbar-conversation');
    const previousScroll=pane.scrollTop,follow=pane.scrollHeight-pane.scrollTop-pane.clientHeight<90;
    host.dispatchEvent(new CustomEvent('savant-before-render'));
    if(nameEdit&&nameEdit.chatId!==currentId&&!nameEdit.row)cancelRename();
    const chat=current();$('topbar-title').textContent=chat.title;titleTrigger.setAttribute('aria-label','Chat information: '+chat.title);
    const welcome=pane.querySelector('.studio-welcome');
    const retainWelcome=workState!=='working'&&!chat.messages.length&&welcome?.dataset.chatId===chat.id;
    if(!retainWelcome){
    chat.messages.forEach(msg=>{if(!msg.id)msg.id=crypto.randomUUID();});
    pane.innerHTML=chat.messages.map((msg,index)=>{
      const view=window.SavantStudio?.presentation?.(msg)||{text:msg.text,showText:!!msg.text,showWidget:!!msg.widget};
      if(view.hidden)return '';
      return `<div class="topbar-message" data-message-index="${index}" data-message-id="${escape(msg.id)}" data-role="${msg.role}">${panelMode&&msg.rich?'<div data-rich-response></div>':`${msg.role==='assistant'&&!panelMode?'<span class="topbar-message-author">Savant</span>':''}${view.showText?`<p>${escape(view.text)}</p>`:''}${view.showWidget?`<div data-studio-widget="${escape(msg.id)}"></div>`:''}${msg.interrupted&&view.showStopped!==false?'<span class="studio-response-stopped">Stopped</span>':''}`}</div>`;
    }).join('');
    if(workState==='working'){
      pane.insertAdjacentHTML('beforeend',`<div class="studio-working" role="status"><span class="studio-working-dot" aria-hidden="true"></span><span id="topbar-work-phase">${escape(workingLabel||(workPhase?'Putting the answer together…':'Finding relevant information…'))}</span></div>`);
    }else if(!chat.messages.length){
      const welcome=window.SavantWelcome?.get();
      pane.innerHTML=`<div class="studio-welcome" data-chat-id="${escape(chat.id)}" data-intro="${!welcomeSeen.has(chat.id)&&!document.hidden&&!host.hidden&&!$('topbar-frame').hidden&&window.SavantSpatial?.getState?.().mode!=='minimized'}"><div class="studio-welcome-hero"><div class="studio-welcome-title"><h2>${welcome?escape(welcome.title):'Find your next<br>customer.'}</h2></div><span class="studio-welcome-orb">${orb}</span><p>${escape(welcome?.subtitle||'Start with the right people.')}</p></div><div class="studio-welcome-actions" role="group" aria-label="Suggested prompts">${(welcome?.actions||[
        ['user-search','Build a shortlist','AI leaders in the Bay Area','Build an outreach shortlist of AI leaders in the Bay Area.'],
        ['telescope','Explore company pages','Research the sources','Review company pages with the browser'],
        ['goal','Choose buying roles','Focus your search','Choose which buying role to prioritize']
      ]).map(([glyph,title,detail,prompt],index)=>`<button type="button" class="studio-welcome-action" data-welcome-prompt="${escape(prompt)}" style="--welcome-order:${index}"><span class="studio-welcome-glyph" aria-hidden="true">${icon(glyph)}</span><span class="studio-welcome-copy"><strong>${title}</strong><span>${detail}</span></span><span class="studio-welcome-arrow" aria-hidden="true">${icon('chevron-right')}</span></button>`).join('')}</div></div>`;
    }
    if(!chat.messages.length&&workState!=='working')welcomeSeen.add(chat.id);
    }
    host.dispatchEvent(new CustomEvent('savant-chat-render',{detail:{chat,workState,panelMode,motion}}));
    pane.scrollTop=follow?pane.scrollHeight:previousScroll;
    highlight();
  }
  function setWorking(active,label=''){
    workTimers.forEach(clearTimeout);workTimers=[];studioWorking=active;workingLabel=label;
    workState=active?'working':'ready';workPhase=0;
    $('topbar-frame').dataset.workState=workState;
    window.SavantComposer?.setBusy(active);
    $('topbar-conversation').setAttribute('aria-busy',String(active));
    orbTrigger.querySelector('.handoff-orb').dataset.state=active?'thinking':'idle';
    if(active)window.SavantActivity?.start({label:label||'Working…'});else window.SavantActivity?.finish();
    render();
  }
  function cancelCurrent(quiet=true){
    window.SavantActivity?.cancel({preservePartial:!quiet});window.SavantStudio?.cancel(currentId,{quiet});window.SavantActivity?.cancel();
    studioWorking=false;workingLabel='';
    $('topbar-frame').dataset.responseState='ready';
    window.SavantComposer?.setBusy(false);
  }
  document.addEventListener('savant-stop-request',()=>{
    cancelCurrent(false);setWorking(false);
    say('Stopped. Your draft and results are preserved.');
    window.SavantComposer?.focus();
  });
  document.addEventListener('savant-stream-start',()=>{
    $('topbar-frame').dataset.responseState='streaming';
    $('topbar-conversation').setAttribute('aria-busy','true');
    window.SavantComposer?.setBusy(true);
    window.SavantStudioIdentity?.refresh();
  });
  document.addEventListener('savant-stream-end',(event={})=>{
    const detail=event.detail;
    if(detail?.preservePartial&&detail.reason==='cancelled'){
      const message=current().messages.find(message=>message.id===detail.messageId);
      if(message){
        message.text=detail.visibleText??'';
        message.interrupted=true;
        if(message.widget?.type==='followups')message.widget=null;
        else if(message.widget?.items)message.widget={...message.widget,items:[]};
      }
    }
    $('topbar-frame').dataset.responseState='ready';
    $('topbar-conversation').setAttribute('aria-busy',String(workState==='working'));
    window.SavantComposer?.setBusy(workState==='working');
    window.SavantStudioIdentity?.refresh();
  });
  window.SavantChat={
    getCurrent:current,getChat:id=>chats.find(chat=>chat.id===id),suggestTitle,updateTitle,
    load:loadChat,
    create(options={}){const chat=makeChat('New chat',[],options);chats.unshift(chat);return chat.id;},
    append(message){const msg={...message,id:message.id||crypto.randomUUID()};window.SavantJourney?.prepareMessage(msg,current());current().messages.push(msg);current().updatedAt=Date.now();render({kind:"append",messageId:msg.id});if(!window.__SAVANT_LIVE__&&msg.role==='assistant'&&msg.text&&msg.widget?.type!=='retry'&&(!window.SavantStudio?.presentation||window.SavantStudio.presentation(msg).showText))window.SavantActivity?.stream(msg.id,msg.text);return msg.id;},
    updateMessage(id,patch){const msg=current().messages.find(m=>m.id===id);if(msg){Object.assign(msg,patch);window.SavantJourney?.prepareMessage(msg,current());render();}},
    setWorking,render,cancel:cancelCurrent,
    newChat(){newChat();},
    submit(message){host.dispatchEvent(new CustomEvent('savant-panel-action',{detail:{action:'send',message}}));}
  };
  function setWorkState(next){
    const returnFocus=document.activeElement?.id==='topbar-work-stop';
    cancelCurrent();studioWorking=false;workingLabel='';
    workTimers.forEach(clearTimeout);workTimers=[];workState=next;workPhase=0;
    $('topbar-frame').dataset.workState=next;
    window.SavantComposer?.setBusy(next==='working');
    $('topbar-conversation').setAttribute('aria-busy',String(next==='working'));
    orbTrigger.querySelector('.handoff-orb').dataset.state=next==='working'?'thinking':'idle';
    host.querySelectorAll('[data-work-preview]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.workPreview===next)));
    $('topbar-preview-note').textContent=next==='working'?'Motion preview · this working state is simulated.':'Component preview · sample chats stay on this page.';
    say(next==='complete'?'Preview complete. The working animation has stopped.':'');
    render();
    if(returnFocus)(panelMode?document.querySelector('[data-panel-action="working"]'):host.querySelector('[data-work-preview="working"]')).focus();
    if(next==='working'){
      window.SavantActivity?.start({label:'Finding relevant information…',steps:['Finding relevant information…','Putting the answer together…']});
      workTimers.push(setTimeout(()=>{workPhase=1;if($('topbar-work-phase'))$('topbar-work-phase').textContent='Putting the answer together…';window.SavantActivity?.phase('Putting the answer together…');},2600));
      if(!(panelMode&&holdMotionPreview))workTimers.push(setTimeout(()=>setWorkState('complete'),6800));
    }
  }
  host.querySelectorAll('[data-work-preview]').forEach(button=>button.addEventListener('click',()=>{closePopup();if($('topbar-frame').hidden)reopen();setWorkState(button.dataset.workPreview);}));
  host.addEventListener('savant-panel-context',event=>{
    const active=!!event.detail.active;if(active===panelMode)return;cancelCurrent();
    if(active){
      standaloneChatId=currentId;
      if(cleanHost&&!panelExampleId){panelExampleId=currentId;panelChatId=currentId;}
      if(!panelExampleId){
        const chat=makeChat('Outreach contacts',[
          {role:'user',text:'Who should I contact at Stripe and Chargebee for our next outreach? '},
          {role:'assistant',rich:true,text:'For the marketing conversation, start with Sara Klein at Stripe. For commercial systems, reach out to Rahul Shetty at Chargebee. I can help draft a tailored follow-up for each contact.'}
        ]);chats.unshift(chat);panelExampleId=chat.id;const empty=makeChat('New chat');chats.unshift(empty);panelChatId=empty.id;
      }
      currentId=panelChatId;
    }else{panelChatId=currentId;currentId=standaloneChatId;}
    panelMode=active;closeFind();closePopup();setWorkState('ready');
  });
  host.addEventListener('savant-panel-action',event=>{
    if(!panelMode)return;
    const {action,message}=event.detail;
    closePopup();if($('topbar-frame').hidden)reopen();
    if(action==='new')newChat();
    else if(action==='example'){cancelCurrent();currentId=panelExampleId;closeFind();setWorkState('ready');}
    else if(action==='working')setWorkState('working');
    else if(action==='send'){
      cancelCurrent();
      message.memorySnapshot=window.SavantMemory?.snapshot();
      current().messages.push({id:crypto.randomUUID(),memorySnapshot:message.memorySnapshot,role:'user',text:message.text||(message.skill?'Use '+message.skill.name:'Please use the attached context.'),files:message.files,reply:message.reply,plan:message.plan,skill:message.skill});
      current().updatedAt=Date.now();updateTitle(message);
      setWorkState('ready');say('Message added.');
      document.dispatchEvent(new CustomEvent('savant-studio-submit',{detail:{chatId:currentId,message}}));
      $('topbar-conversation').scrollTop=$('topbar-conversation').scrollHeight;
    }
  });
  function position(){
    if(popup.hidden||!popupKind||!popupAnchor)return;
    const rect=popupAnchor.getBoundingClientRect();
    const frame=['details','rename','history'].includes(popupKind)?$('topbar-frame').getBoundingClientRect():null;
    const bounded=frame&&frame.width>24;
    popup.style.maxWidth=bounded?Math.max(0,Math.min(innerWidth-24,frame.width-24))+'px':'';
    popup.style.maxHeight=Math.max(160,innerHeight-24)+'px';
    const width=popup.offsetWidth,height=popup.offsetHeight;
    const left=(popupAnchor===history||['dock','actions'].includes(popupKind))?rect.right-width:rect.left;
    const minLeft=bounded?Math.max(12,frame.left+12):12;
    const maxLeft=bounded?Math.min(innerWidth-width-12,frame.right-width-12):innerWidth-width-12;
    popup.style.left=Math.max(minLeft,Math.min(left,maxLeft))+'px';
    const below=rect.bottom+6;
    const above=rect.top-height-6;
    const top=below+height<=innerHeight-12?below:above>=12?above:Math.min(below,innerHeight-height-12);
    popup.style.top=Math.max(12,top)+'px';
    positionSubmenu();
  }
  function closePopup(restore=false){
    closePositionMenu();cancelRename();
    const anchor=popupAnchor,wasOpen=!!popupKind,epoch=++popupEpoch;
    ++copyRequest;popupKind='';popupAnimation?.cancel();popupAnimation=null;
    popup.inert=true;popup.setAttribute('aria-hidden','true');
    [orbTrigger,more,history,popupAnchor].filter(Boolean).forEach(el=>{
      if(el.hasAttribute('aria-haspopup'))el.setAttribute('aria-expanded','false');
      else el.removeAttribute('aria-expanded');
    });
    if(wasOpen&&!popup.hidden&&popup.animate){
      popupAnimation=popup.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-2px)'}],{duration:100,easing:'ease-out'});
      popupAnimation.finished.then(()=>{if(epoch===popupEpoch){popup.hidden=true;popupAnimation=null;}},()=>{});
    }else popup.hidden=true;
    if(restore)anchor?.focus();
  }
  function openPopup(kind,anchor,html,role='dialog',label='Chat information'){
    window.SavantTooltip?.hide();cancelRename();closePopup();popupAnimation?.cancel();popupAnimation=null;++popupEpoch;
    popupKind=kind;popupAnchor=anchor;popup.dataset.kind=kind;popup.innerHTML=html;
    popup.inert=false;popup.removeAttribute('aria-hidden');
    popup.setAttribute('role',role);popup.setAttribute('aria-label',label);popup.hidden=false;anchor.setAttribute('aria-expanded','true');
    position();popup.querySelector('input,textarea,button')?.focus();
    if(popup.animate)popupAnimation=popup.animate([{opacity:0,transform:'translateY(-2px)'},{opacity:1,transform:'translateY(0)'}],{duration:140,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  const popupHeading=(title,extras='')=>`<div class="topbar-popup-heading"><h2>${escape(title)}</h2>${extras}${button('', 'Close menu','x','data-action="close"')}</div>`;
  const menuItem=(label,glyph,action,extra='')=>`<button type="button" class="topbar-menu-item" role="menuitem" data-action="${action}" ${extra}>${icon(glyph)}<span>${label}</span></button>`;
  function actions(id=currentId,anchor=more){
    actionId=id;
    openPopup('actions',anchor,menuItem('Memory','brain','memory'),'menu','Chat options');
  }
  function details(anchor=orbTrigger){
    const chat=current();actionId=chat.id;
    openPopup('details',anchor,`<div class="topbar-details-title"><h2>${escape(chat.title)}</h2>${button('','Rename chat','pencil-line','data-action="rename"')}</div><div class="topbar-id-row"><label class="topbar-id-copy"><span>Chat ID</span><input id="topbar-copy-id" aria-label="Chat ID" readonly value="${escape(chat.id)}"></label><button type="button" class="topbar-copy-button" data-action="copy" aria-label="Copy chat ID">${icon('copy')}<span class="topbar-sr-only">Copy</span></button></div><p class="topbar-copy-status" id="topbar-copy-status" role="status" hidden></p>`);
  }
  function cancelRename(restore=false){
    const edit=nameEdit;if(!edit)return;nameEdit=null;
    edit.form.remove();edit.container.classList.remove('is-renaming');
    if(edit.row||edit.inDetails){edit.children.forEach(child=>child.hidden=false);}
    else{titleTrigger.hidden=false;host.querySelector('.topbar-header').classList.remove('is-renaming');}
    if(restore)edit.anchor.focus({preventScroll:true});
  }
  function rename(id=currentId,anchor=titleTrigger){
    cancelRename();const chat=chats.find(item=>item.id===id);if(!chat)return;
    const row=anchor.closest('.topbar-history-row');
    if(!row&&popupKind!=='details')details(titleTrigger);window.SavantTooltip?.hide();
    const inDetails=!row,container=row||popup.querySelector('.topbar-details-title'),children=[...container.children];
    if(inDetails)anchor=container.querySelector('[data-action="rename"]');
    const form=document.createElement('form');form.id='topbar-rename-form';form.className='topbar-inline-rename';
    form.innerHTML=`<input id="topbar-name" aria-label="Chat name" maxlength="80" required value="${escape(chat.title)}">${button('','Save chat name','check','data-name-save')}${button('','Cancel rename','x','data-name-cancel')}`;
    form.querySelector('[data-name-save]').type='submit';
    children.forEach(child=>child.hidden=true);
    container.classList.add('is-renaming');container.append(form);
    const input=form.querySelector('input');let composing=false;
    input.addEventListener('compositionstart',()=>{composing=true;});input.addEventListener('compositionend',()=>{composing=false;});
    nameEdit={chatId:id,row,inDetails,container,children,form,anchor};
    input.focus();input.select();
    form.addEventListener('submit',event=>{
      event.preventDefault();if(nameEdit?.form!==form||composing)return;
      const value=input.value.trim();if(!value){input.setCustomValidity('Enter a chat name.');input.reportValidity();return;}
      chat.title=value;chat.titleSource='manual';cancelRename(!row);
      if(chat.id===currentId){$('topbar-title').textContent=value;titleTrigger.setAttribute('aria-label','Chat information: '+value);}
      if(inDetails){container.querySelector('h2').textContent=value;position();}
      if(row){renderHistory();(popup.querySelector(`[data-rename-chat="${id}"]`)||$('topbar-history-search'))?.focus({preventScroll:true});}
      document.dispatchEvent(new CustomEvent('savant-chat-metadata-change',{detail:{chatId:chat.id,title:value}}));say('Chat renamed.');
    });
    input.addEventListener('input',()=>input.setCustomValidity(''));
    form.querySelector('[data-name-cancel]').addEventListener('click',()=>cancelRename(true));
    form.addEventListener('keydown',event=>{
      if(event.isComposing||event.keyCode===229){event.stopPropagation();return;}
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelRename(true);}
      else if(event.key==='Enter'&&event.repeat){event.preventDefault();event.stopPropagation();}
    });
  }
  function historyTime(chat){
    const timestamp=Number(chat.updatedAt||chat.createdAt);if(!timestamp)return '';
    const age=Math.max(0,Date.now()-timestamp),date=new Date(timestamp),today=new Date();
    if(age<60000)return 'Just now';
    if(age<3600000)return Math.floor(age/60000)+'m ago';
    if(date.toDateString()===today.toDateString())return Math.floor(age/3600000)+'h ago';
    today.setDate(today.getDate()-1);if(date.toDateString()===today.toDateString())return 'Yesterday';
    return date.toLocaleDateString(undefined,{day:'numeric',month:'short'});
  }
  function showHistory(){
    openPopup('history',history,`${popupHeading('Recent chats',button('','Search chats','search','data-history-search-toggle aria-expanded="false" aria-controls="topbar-history-search-shell"'))}<div id="topbar-history-search-shell" class="topbar-history-search-shell" hidden inert><div class="topbar-history-search-clip"><div class="topbar-history-search-field">${icon('search')}<input id="topbar-history-search" class="topbar-history-search" aria-label="Search chats" placeholder="Search chats" autocomplete="off" value="${escape(historyQuery)}">${button('','Clear search','x','data-history-clear hidden')}</div></div></div><div id="topbar-history-rows"></div>`,'dialog','Recent chats');
    renderHistory();position();(popup.querySelector('[aria-current="true"]')||popup.querySelector('[data-load]')||popup.querySelector('[data-history-search-toggle]'))?.focus({preventScroll:true});
  }
  function toggleHistorySearch(show){
    const shell=$('topbar-history-search-shell'),trigger=popup.querySelector('[data-history-search-toggle]');
    if(!shell||!trigger)return;
    shell.hidden=!show;shell.inert=!show;trigger.setAttribute('aria-expanded',String(show));
    if(!show){historyQuery='';$('topbar-history-search').value='';renderHistory();}
    position();
    if(show)requestAnimationFrame(()=>{if(!shell.hidden&&!popup.hidden)$('topbar-history-search')?.focus({preventScroll:true});});
    else trigger.focus({preventScroll:true});
  }
  function renderHistory(){
    const query=historyQuery.trim().toLocaleLowerCase();
    const excerptFor=chat=>[...chat.messages].reverse().find(message=>message.role==='user')?.text||'';
    const rows=chats.filter(chat=>!chat.archived&&(!query||(chat.title+' '+excerptFor(chat)).toLocaleLowerCase().includes(query))).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
    $('topbar-history-rows').innerHTML=rows.length?rows.map(chat=>{
      const active=chat.id===currentId;
      return `<div class="topbar-history-row ${active?'current':''}"><button type="button" class="topbar-history-load" data-load="${chat.id}" title="${escape(chat.title)}" ${active?'aria-current="true"':''}><strong>${escape(chat.title)}</strong><span class="topbar-history-meta${active?' topbar-history-current':''}">${active?'Current':escape(historyTime(chat))}</span></button></div>`;
    }).join(''):`<div class="topbar-history-empty" role="status">${query?'No chats found.<span>Try another title or keyword.</span>':'Your chats will appear here.'}</div>`;
    const clear=popup.querySelector('[data-history-clear]');if(clear)clear.hidden=!historyQuery;
  }
  function loadChat(id,options={}){
    if(!options.workspace&&window.SavantHostClient?.openChat(id))return true;
    const target=chats.find(chat=>chat.id===id);if(!target)return false;
    if(id!==currentId){cancelCurrent();currentId=id;closeFind();setWorkState('ready');}return true;
  }
  function newChat(){
    cancelCurrent();
    const chat=makeChat('New chat');chats.unshift(chat);currentId=chat.id;
    closeFind();setWorkState('ready');closePopup(true);say('New chat ready. Earlier chats are in History.');
  }
  function viewState(){return panelMode&&window.SavantSpatial?window.SavantSpatial.getState():{mode:standaloneView,dock:$('topbar-stage').dataset.dock};}
  function syncViewIcon(){
    more.innerHTML=icon('ellipsis');
  }
  function positionChoices(){
    const state=viewState();
    const positions=[['beside','Beside navigation','panel-left'],['left','Dock to left','panel-left'],['right','Dock to right','panel-right'],['bottom','Dock to bottom','panel-bottom']];
    const modes=[['floating','Float','square'],['full','Full view','maximize-2'],['minimized','Minimize','minus']];
    const row=([key,label,glyph],type)=>{const selected=type==='dock'?state.mode==='docked'&&state.dock===key:state.mode===key;return `<button type="button" class="topbar-menu-item" role="menuitemradio" aria-checked="${selected}" data-${type}="${key}">${icon(glyph)}<span>${label}</span><span class="topbar-menu-check">${selected?icon('check'):''}</span></button>`;};
    return positions.map(item=>row(item,'dock')).join('')+'<hr role="separator">'+modes.map(item=>row(item,'view')).join('');
  }
  function dockMenu(anchor=more){openPopup('dock',anchor,positionChoices(),'menu','Panel position');}
  function positionSubmenu(){
    if(positionMenu.hidden||!positionTrigger)return;
    const parent=popup.getBoundingClientRect(),row=positionTrigger.getBoundingClientRect();
    positionMenu.style.maxHeight=Math.max(80,innerHeight-24)+'px';
    const width=positionMenu.offsetWidth,height=positionMenu.offsetHeight;
    const right=parent.right+4,left=parent.left-width-4;
    positionMenu.style.left=Math.max(12,Math.min(right+width<=innerWidth-12?right:left,innerWidth-width-12))+'px';
    positionMenu.style.top=Math.max(12,Math.min(row.top-4,innerHeight-height-12))+'px';
  }
  function closePositionMenu(restore=false){
    positionMenu.hidden=true;positionTrigger?.setAttribute('aria-expanded','false');
    if(restore)positionTrigger?.focus({preventScroll:true});positionTrigger=null;
  }
  function openPositionMenu(focusFirst=true){
    const target=popup.querySelector('[data-action="dock"]');if(!target)return;
    positionTrigger=target;positionMenu.innerHTML=positionChoices();positionMenu.hidden=false;target.setAttribute('aria-expanded','true');positionSubmenu();
    if(focusFirst)positionMenu.querySelector('button')?.focus({preventScroll:true});
  }
  function exploreWidgets(){
    closePopup();
    window.SavantComposer?.insertText('show me all widgets');
  }
  function chooseView(mode,dock){
    closePopup();
    if(panelMode&&window.SavantSpatial){
      if(dock)window.SavantSpatial.dock(dock);
      else if(mode==='floating')window.SavantSpatial.float();
      else if(mode==='full')window.SavantSpatial.full();
      else window.SavantSpatial.minimize();
    }else{
      if(dock){$('topbar-stage').dataset.dock=dock;standaloneView='docked';}
      else if(mode==='minimized'){collapse();return;}
      else standaloneView=mode;
      $('topbar-stage').dataset.view=standaloneView;
      more.focus({preventScroll:true});say(dock?'Panel position updated.':mode==='floating'?'Floating panel preview.':'Full view preview.');
    }
    syncViewIcon();
  }
  async function copyId(){
    const id=current().id,request=++copyRequest,epoch=popupEpoch;
    const valid=()=>request===copyRequest&&currentId===id&&epoch===popupEpoch&&popupKind==='details'&&!popup.hidden&&!host.hidden;
    try{
      await navigator.clipboard.writeText(id);if(!valid())return;
      const target=popup.querySelector('[data-action="copy"]');
      target.innerHTML=icon('check')+'<span class="topbar-sr-only">Copied</span>';target.setAttribute('aria-label','Chat ID copied');target.classList.add('is-copied');
      $('topbar-copy-status').hidden=true;position();say('Chat ID copied.');
    }catch{
      if(!valid())return;
      if(!nameEdit){$('topbar-copy-id').focus();$('topbar-copy-id').select();}
      $('topbar-copy-status').hidden=false;$('topbar-copy-status').textContent=nameEdit?'Copy unavailable. Select the Chat ID to copy it.':'Press ⌘C or Ctrl+C to copy.';position();
      say('Use your keyboard to copy the selected chat ID.');
    }
  }
  function download(text,name,type){
    const url=URL.createObjectURL(new Blob([text],{type})),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function exportChat(){
    const chat=chats.find(item=>item.id===actionId);if(!chat)return;
    const transcript=`# ${chat.title}\n\nChat ID: ${chat.id}\n\n`+chat.messages.map(msg=>`## ${msg.role==='user'?'You':'Savant'}\n\n${msg.text}`).join('\n\n');
    download(transcript,'savant-'+chat.id+'.md','text/markdown');closePopup(true);say('Transcript downloaded.');
  }
  function report(){
    const chat=chats.find(item=>item.id===actionId);if(!chat)return;
    openPopup('report',popupAnchor||more,`${popupHeading('Report a chat issue')}<p>Download this chat’s ID and transcript for Sprouts support. Review the file before sharing it.</p><form id="topbar-report-form"><label class="topbar-field">What went wrong?<textarea id="topbar-report-description" maxlength="2000" placeholder="What happened, and what did you expect?"></textarea></label><div class="topbar-form-footer"><button type="button" class="topbar-small-button" data-action="close">Cancel</button><button type="submit" class="topbar-small-button primary">Download report</button></div></form>`,'dialog','Report a chat issue');
    $('topbar-report-description').focus();
    $('topbar-report-form').addEventListener('submit',event=>{event.preventDefault();download(JSON.stringify({chatId:chat.id,title:chat.title,description:$('topbar-report-description').value,messages:chat.messages,environment:'Component preview'},null,2),'savant-issue-'+chat.id+'.json','application/json');closePopup(true);say('Report downloaded. Nothing was sent to support.');});
  }
  function openFind(){closePopup();$('topbar-find').hidden=false;$('topbar-find-input').focus();highlight();}
  function closeFind(){ $('topbar-find').hidden=true;$('topbar-find-input').value='';hit=0;highlight(); }
  function highlight(){
    const query=$('topbar-find-input').value.trim(),lower=query.toLowerCase();
    host.querySelectorAll('.topbar-message p').forEach(p=>{
      p.querySelectorAll('mark').forEach(mark=>mark.replaceWith(document.createTextNode(mark.textContent)));p.normalize();
      const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
      nodes.forEach(node=>{
        const text=node.textContent;let start=0,index=lower?text.toLowerCase().indexOf(lower):-1;
        if(index===-1)return;
        const fragment=document.createDocumentFragment();
        while(index!==-1){fragment.append(text.slice(start,index));const mark=document.createElement('mark');mark.textContent=text.slice(index,index+query.length);fragment.append(mark);start=index+query.length;index=text.toLowerCase().indexOf(lower,start);}
        fragment.append(text.slice(start));node.replaceWith(fragment);
      });
    });
    const matches=[...host.querySelectorAll('.topbar-message mark')];hit=matches.length?((hit%matches.length)+matches.length)%matches.length:0;
    matches[hit]?.classList.add('current');$('topbar-find-count').textContent=query?(matches.length?`${hit+1} of ${matches.length}`:'No matches'):'';
    $('topbar-find-prev').disabled=$('topbar-find-next').disabled=!matches.length;
  }
  function collapse(){settleWelcomeIntro();closePopup();if(parent!==window&&parent.SavantNativeShell?.close){parent.SavantNativeShell.close();return;}if(panelMode&&window.SavantSpatial){window.SavantSpatial.minimize();return;}$('topbar-frame').hidden=true;$('topbar-reopen').hidden=false;$('topbar-reopen').focus();say('Savant collapsed. Your chat is preserved.');}
  function reopen(){ if(panelMode&&window.SavantSpatial){window.SavantSpatial.restore();return;} $('topbar-frame').hidden=false;$('topbar-reopen').hidden=true;titleTrigger.focus();say(''); }
  $('topbar-conversation').addEventListener('click',event=>{
    const choice=event.target.closest('[data-welcome-prompt]');
    if(choice&&choice.isConnected)window.SavantComposer?.submitSuggestion(choice.dataset.welcomePrompt);
  });
  titleTrigger.addEventListener('click',()=>popupKind==='details'?closePopup(true):details(titleTrigger));
  titleTrigger.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();details(titleTrigger);}});
  orbTrigger.addEventListener('click',()=>popupKind==='details'?closePopup(true):details());
  $('topbar-new').addEventListener('click',()=>{newChat();if(panelMode)window.SavantComposer?.focus();});
  more.addEventListener('click',()=>popupKind==='actions'&&popupAnchor===more?closePopup(true):actions());
  document.addEventListener('savant-panel-view-request',event=>{if(panelMode){if(popupKind==='actions'&&popupAnchor===event.detail.anchor)closePopup(true);else actions(currentId,event.detail.anchor);}});
  document.addEventListener('savant-panel-view-close',()=>{if(['dock','actions'].includes(popupKind))closePopup();});
  document.addEventListener('savant-spatial-change',()=>{syncViewIcon();position();});
  $('topbar-collapse').addEventListener('click',collapse);
  history.addEventListener('click',()=>{if(popupKind==='history')closePopup(true);else{historyQuery='';historyMode='recent';showHistory();}});
  more.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();actions();}});
  $('topbar-reopen').addEventListener('click',reopen);
  $('topbar-find-close').addEventListener('click',()=>{closeFind();more.focus();});
  $('topbar-find-input').addEventListener('input',()=>{hit=0;highlight();});
  $('topbar-find-input').addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeFind();more.focus();}else if(event.key==='Enter'){event.preventDefault();hit+=event.shiftKey?-1:1;highlight();}});
  $('topbar-find-prev').addEventListener('click',()=>{hit--;highlight();});$('topbar-find-next').addEventListener('click',()=>{hit++;highlight();});
  function handlePopupClick(event){
    const target=event.target.closest('button');if(!target)return;
    if(target.dataset.history){historyMode=target.dataset.history;popup.querySelectorAll('[data-history]').forEach(tab=>tab.setAttribute('aria-pressed',String(tab===target)));renderHistory();position();return;}
    if(target.hasAttribute('data-history-search-toggle')){toggleHistorySearch($('topbar-history-search-shell').hidden);return;}
    if(target.hasAttribute('data-history-clear')){historyQuery='';$('topbar-history-search').value='';renderHistory();position();$('topbar-history-search').focus({preventScroll:true});return;}
    if(target.dataset.load){loadChat(target.dataset.load);closePopup();titleTrigger.focus();say('Chat opened.');return;}
    if(target.dataset.chatActions){actions(target.dataset.chatActions,history);return;}
    
    if(target.dataset.dock){chooseView('docked',target.dataset.dock);return;}
    if(target.dataset.view){chooseView(target.dataset.view);return;}
    const chat=chats.find(item=>item.id===actionId);
    switch(target.dataset.action){
      case 'close':closePopup(true);break;
      case 'new':newChat();break;
      case 'rename':rename();break;
      case 'pin':chat.pinned=!chat.pinned;closePopup(true);say(chat.pinned?'Chat pinned.':'Chat unpinned.');break;
      case 'archive':chat.archived=!chat.archived;if(chat.archived&&chat.id===currentId)newChat();else closePopup(true);say(chat.archived?'Chat archived. Restore it from Archived chats.':'Chat restored.');break;
      case 'find':openFind();break;
      case 'copy':copyId();break;
      case 'export':exportChat();break;
      case 'memory':closePopup(true);if(window.SavantMemory)window.SavantMemory.openSettings();else say('Memory is unavailable. Refresh and try again.');break;
      case 'dock':openPositionMenu();break;
      case 'explore-widgets':exploreWidgets();break;
      case 'back':actions(actionId);break;
      case 'report':report();break;
    }
  }
  popup.addEventListener('click',handlePopupClick);
  positionMenu.addEventListener('click',handlePopupClick);
  popup.addEventListener('pointerover',event=>{if(event.pointerType==='touch')return;const row=event.target.closest('[role^=menuitem]');if(!row)return;if(row.dataset.action==='dock'){if(positionMenu.hidden)openPositionMenu(false);}else closePositionMenu();});
  positionMenu.addEventListener('keydown',event=>{
    if(['Escape','ArrowLeft'].includes(event.key)){event.preventDefault();event.stopPropagation();closePositionMenu(true);return;}
    const items=[...positionMenu.querySelectorAll('button')],index=items.indexOf(document.activeElement);
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}
    else if(event.key==='Tab'){closePopup(true);}
  });
  popup.addEventListener('input',event=>{if(event.target.id==='topbar-history-search'){historyQuery=event.target.value;renderHistory();position();}});
  popup.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(popupKind==='history'&&!$('topbar-history-search-shell').hidden){toggleHistorySearch(false);return;}if(!positionMenu.hidden)closePositionMenu(true);else closePopup(true);return;}
    if(event.key==='ArrowRight'&&event.target.closest('[data-action="dock"]')){event.preventDefault();openPositionMenu();return;}
    if(popupKind==='history'&&!nameEdit&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      const rows=[...popup.querySelectorAll('[data-load]')],fromSearch=event.target.id==='topbar-history-search';
      const index=rows.indexOf(document.activeElement);
      if(((fromSearch||event.target.hasAttribute('data-history-search-toggle'))&&event.key==='ArrowDown')||index>=0){
        event.preventDefault();
        if(event.key==='ArrowUp'&&index===0){($('topbar-history-search-shell').hidden?popup.querySelector('[data-history-search-toggle]'):$('topbar-history-search')).focus();return;}
        const next=fromSearch||event.key==='Home'?0:event.key==='End'?rows.length-1:Math.max(0,Math.min(rows.length-1,index+(event.key==='ArrowDown'?1:-1)));
        rows[next]?.focus();return;
      }
    }
    const isMenu=popup.getAttribute('role')==='menu';
    const items=[...popup.querySelectorAll(isMenu?'[role^=menuitem]':'button,input,textarea')].filter(el=>!el.disabled&&!el.hidden&&!el.closest('[hidden]'));
    const index=items.indexOf(document.activeElement);
    if(isMenu&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      closePositionMenu();event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;items[next]?.focus();
    }else if(event.key==='Tab'){
      if(isMenu){closePopup(true);return;}
      if((event.shiftKey&&index<=0)||(!event.shiftKey&&index===items.length-1)){event.preventDefault();items[event.shiftKey?items.length-1:0]?.focus();}
    }
  });
  document.addEventListener('pointerdown',event=>{if(nameEdit&&!nameEdit.form.contains(event.target))cancelRename();if(!popup.hidden&&!popup.contains(event.target)&&!positionMenu.contains(event.target)&&!popupAnchor?.contains(event.target))closePopup();});
  document.addEventListener('keydown',event=>{if(!host.hidden&&(event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();if(panelMode&&window.SavantSpatial){const mode=window.SavantSpatial.getState().mode;if(mode==='minimized')window.SavantSpatial.restore();else if(mode==='floating')window.SavantSpatial.minimize();else window.SavantSpatial.float();}else $('topbar-frame').hidden?reopen():collapse();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)settleWelcomeIntro();});
  document.addEventListener('savant-spatial-change',event=>{if(event.detail?.mode==='minimized'){settleWelcomeIntro();closePopup();}});
  window.addEventListener('resize',position);window.addEventListener('scroll',position,true);window.addEventListener('hashchange',()=>{settleWelcomeIntro();closePopup();if(!['#topbar','#panel'].includes(location.hash)&&workState==='working'){cancelCurrent();setWorkState('ready');}});
  window.addEventListener('pagehide',()=>{settleWelcomeIntro();closePopup();workTimers.forEach(clearTimeout);});
  render();
})();
