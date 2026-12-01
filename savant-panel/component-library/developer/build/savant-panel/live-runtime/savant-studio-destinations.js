/* Local studio destinations. No account writes, microphone access or model requests. */
(() => {
  'use strict';
  const icons = typeof SavantLucide === 'object' ? SavantLucide : {};
  const icon = name => icons[name] || '';
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const key = 'savant-studio-2026-11-02:destinations:v1';
  const seed = {
    memories: [
      {id:'writing-style',title:'Writing style',text:'Keep outreach concise, specific and conversational.'},
      {id:'search-preferences',title:'Search preferences',text:'Prioritize VP and above contacts at AI companies in the Bay Area.'}
    ],
    skills: []
  };
  let data = structuredClone(seed), storageAvailable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if(saved && Array.isArray(saved.memories) && Array.isArray(saved.skills)) {
      data.memories = saved.memories.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.text === 'string').map(item => ({id:item.id.slice(0,80),title:item.title.slice(0,48),text:item.text.slice(0,600)}));
      data.skills = saved.skills.filter(item => item && typeof item.slug === 'string' && typeof item.name === 'string' && typeof item.instructions === 'string').map(item => ({slug:item.slug.slice(0,80),name:item.name.slice(0,48),instructions:item.instructions.slice(0,1200)}));
    }
  } catch { storageAvailable = false; }
  const persist = () => {
    try { localStorage.setItem(key,JSON.stringify(data));storageAvailable=true; }
    catch { storageAvailable=false; }
    updateDisclosure();
  };
  const frame = document.querySelector('#topbar-frame');
  const composerHost = document.querySelector('#input-component');
  if(!frame || !composerHost) return;
  const view = document.createElement('section');
  view.className='studio-destination';view.hidden=true;
  view.setAttribute('role','region');view.setAttribute('aria-labelledby','studio-destination-title');
  const disclosure = document.createElement('aside');
  disclosure.className='studio-destination-disclosure';disclosure.hidden=true;
  const live = document.createElement('span');
  live.className='studio-destination-sr';live.setAttribute('role','status');live.setAttribute('aria-live','polite');
  document.body.append(live);
  let current='', trigger=null, mount=null, inertNodes=[], editingMemory=null, removedMemory=null, notice='', currentChatId=null, openedChatId=null;
  let voiceState='ended', voiceSeconds=0, voiceTimer=null;
  const button = (action,label,glyph,classes='',attributes='') => `<button type="button" class="studio-destination-icon ${classes}" data-destination-action="${action}" aria-label="${escape(label)}" title="${escape(label)}" ${attributes}>${icon(glyph)}</button>`;
  const announce = text => {live.textContent=text;};
  function updateDisclosure(){
    if(!current)return;
    const storageNote=storageAvailable?'Memory and skills are saved only in this browser.':'Browser storage is unavailable; edits last for this page session.';
    disclosure.innerHTML=current==='voice'
      ?`<span>Voice interaction preview · simulated audio; no microphone access.</span><div class="studio-voice-preview-controls" role="group" aria-label="Voice preview states">${['listening','paused','speaking','ended'].map(state=>`<button type="button" data-voice-preview="${state}" aria-pressed="${voiceState===state}">${state[0].toUpperCase()+state.slice(1)}</button>`).join('')}</div>`
      :`<span>Local preview · ${escape(storageNote)}</span>`;
  }
  function mountView(){
    const inPanel=document.querySelector('#panel-mount')?.contains(frame) && !document.querySelector('#panel-component')?.hidden;
    mount=inPanel?frame:composerHost;
    mount.classList.add('studio-destination-open');
    mount.classList.toggle('studio-destination-standalone',!inPanel);
    if(inPanel){
      mount.style.setProperty('--studio-destination-top',(frame.querySelector('.topbar-header')?.offsetHeight||56)+'px');
      inertNodes=[...frame.children].filter(node=>node.matches('#topbar-conversation,#input-component,.topbar-find'));
    } else {
      inertNodes=[...composerHost.children].filter(node=>node.matches('.input-suggestions,.input-composer-shell'));
    }
    inertNodes=inertNodes.map(node=>({node,wasInert:node.inert}));
    inertNodes.forEach(({node})=>{node.inert=true;});
    mount.append(view);view.hidden=false;
    const disclosureParent=inPanel?document.querySelector('#panel-component'):composerHost;
    disclosureParent.append(disclosure);disclosure.hidden=false;
  }
  function open(kind){
    if(window.__SAVANT_LIVE__&&kind!=='memory'){window.SavantLiveBridge?.error(new Error('Connect the '+kind+' settings in your application.'));return;}
    if(kind==='memory'){if(window.SavantMemory)return window.SavantMemory.openSettings();announce('Memory is unavailable. Refresh and try again.');return;}
    window.SavantMemory?.close();
    if(current)close(false);
    current=kind;trigger=document.activeElement;openedChatId=window.SavantChat?.getCurrent?.()?.id||currentChatId;editingMemory=null;notice='';removedMemory=null;
    mountView();
    if(kind==='voice') {composerHost.querySelector('[data-input-mode="Voice mode"]')?.setAttribute('aria-pressed','true');voiceSeconds=0;setVoiceState('listening',false);}
    else render();
    updateDisclosure();
    view.querySelector('#studio-destination-title')?.focus({preventScroll:true});
    document.dispatchEvent(new CustomEvent('savant-destination-change',{detail:{open:true,kind}}));
  }
  function close(restore=true){
    if(!current)return;
    const previous=current;current='';clearInterval(voiceTimer);voiceTimer=null;voiceState='ended';
    view.hidden=true;disclosure.hidden=true;
    inertNodes.forEach(({node,wasInert})=>{node.inert=wasInert;});inertNodes=[];
    mount?.classList.remove('studio-destination-open','studio-destination-standalone');
    composerHost.querySelector('[data-input-mode="Voice mode"]')?.setAttribute('aria-pressed','false');
    if(restore){if(trigger?.isConnected&&!trigger.closest('[hidden]'))trigger.focus({preventScroll:true});else window.SavantComposer?.focus();}
    document.dispatchEvent(new CustomEvent('savant-destination-change',{detail:{open:false,kind:previous}}));
  }
  function header(title,eyebrow){
    return `<header class="studio-destination-header">${button('back','Back to chat','chevron-left')}<div><p>${escape(eyebrow)}</p><h2 id="studio-destination-title" tabindex="-1">${escape(title)}</h2></div></header>`;
  }
  function renderMemory(){
    const selected=editingMemory&&data.memories.find(item=>item.id===editingMemory);
    const form=editingMemory!==null;
    return header('Memory','Personalization')+`<div class="studio-destination-body"><p class="studio-destination-intro">Your saved preferences and context.</p>${notice?`<div class="studio-destination-notice" role="status"><span>${escape(notice)}</span>${removedMemory?'<button type="button" data-destination-action="undo-memory">Undo</button>':''}</div>`:''}${form?`
      <form id="studio-memory-form" class="studio-destination-form">
        <label>Title<input name="title" maxlength="48" value="${escape(selected?.title||'')}" placeholder="e.g. Outreach style" required autocomplete="off"></label>
        <label>What should Savant remember?<textarea name="text" maxlength="600" rows="4" placeholder="Add a preference or useful context…" required>${escape(selected?.text||'')}</textarea></label>
        <div class="studio-destination-form-actions"><button type="button" class="studio-destination-button" data-destination-action="cancel-memory">Cancel</button><button type="submit" class="studio-destination-button primary">Save memory</button></div>
      </form>`:`<div class="studio-memory-list">${data.memories.map(item=>`<article class="studio-memory-item"><div class="studio-memory-item-heading"><h3>${escape(item.title)}</h3><div>${button('edit-memory','Edit '+item.title,'pencil-line','',`data-memory-id="${escape(item.id)}"`)}${button('remove-memory','Remove '+item.title,'x','',`data-memory-id="${escape(item.id)}"`)}</div></div><p>${escape(item.text)}</p></article>`).join('')||'<p class="studio-destination-empty">No saved memory yet. Add a preference you would like Savant to keep in mind.</p>'}</div><button type="button" class="studio-destination-button studio-add-memory" data-destination-action="add-memory">${icon('plus')}Add memory</button>`}</div>`;
  }
  function renderSkill(){
    return header('Create a skill','Personalization · Skills')+`<div class="studio-destination-body"><p class="studio-destination-intro">Save a repeatable task for Savant.</p><form id="studio-skill-form" class="studio-destination-form"><label>Skill name<input name="name" maxlength="48" required autocomplete="off" placeholder="e.g. Customer call brief"></label><label>Instructions<textarea name="instructions" rows="5" maxlength="1200" required placeholder="Describe the task, the information to use, and what the result should include."></textarea></label><p class="studio-destination-help">You can add the account or other details when you use it.</p><div class="studio-destination-form-actions"><button type="button" class="studio-destination-button" data-destination-action="back">Cancel</button><button type="submit" class="studio-destination-button primary">Save and use</button></div></form>${data.skills.length?`<section class="studio-saved-skills"><h3>Your skills <span>${data.skills.length}</span></h3>${data.skills.map(skill=>`<button class="studio-saved-skill" type="button" data-destination-action="use-skill" data-skill-slug="${escape(skill.slug)}"><span class="studio-saved-skill-icon">${icon('notebook-pen')}</span><span><strong>${escape(skill.name)}</strong><small>${escape(skill.instructions)}</small></span>${icon('chevron-right')}</button>`).join('')}</section>`:''}</div>`;
  }
  const voiceCopy={listening:['Listening','What would you like to work on?'],paused:['Voice paused','Take your time. Resume when you’re ready.'],speaking:['Savant is speaking','I can help find the right contacts. Which accounts should we start with?'],ended:['Voice ended','Your chat and draft are right where you left them.']};
  const clock=()=>`${String(Math.floor(voiceSeconds/60)).padStart(2,'0')}:${String(voiceSeconds%60).padStart(2,'0')}`;
  function renderVoice(){
    const [title,copy]=voiceCopy[voiceState];
    return header('Voice','Savant')+`<div class="studio-destination-body studio-voice-body" data-voice-state="${voiceState}"><div class="studio-voice-orb" aria-hidden="true"><img src="assets/savant-orb-paused.png" alt=""></div><h3 class="studio-voice-status">${title}</h3><p class="studio-voice-copy">${copy}</p><span class="studio-voice-time" aria-label="Elapsed session time">${clock()}</span><div class="studio-voice-controls">${voiceState==='ended'?'<button type="button" class="studio-destination-button" data-destination-action="voice-restart">Start again</button><button type="button" class="studio-destination-button primary" data-destination-action="back">Back to chat</button>':`${button(voiceState==='paused'?'voice-resume':voiceState==='speaking'?'voice-interrupt':'voice-pause',voiceState==='paused'?'Resume voice':voiceState==='speaking'?'Interrupt Savant':'Pause voice',voiceState==='paused'?'play':voiceState==='speaking'?'mic':'pause','studio-voice-control')}${button('voice-end','End voice','square','studio-voice-control studio-voice-end')}`}</div>${voiceState!=='ended'?`<p class="studio-voice-control-labels"><span>${voiceState==='paused'?'Resume':voiceState==='speaking'?'Interrupt':'Pause'}</span><span>End</span></p>`:''}</div>`;
  }
  function render(){
    view.dataset.destination=current;
    view.innerHTML=current==='memory'?renderMemory():current==='skill'?renderSkill():renderVoice();
    const memoryForm=view.querySelector('#studio-memory-form');
    if(memoryForm){
      const sync=()=>{memoryForm.querySelector('[type="submit"]').disabled=![...memoryForm.querySelectorAll('input,textarea')].every(field=>field.value.trim());};
      memoryForm.addEventListener('input',sync);sync();
    }
    memoryForm?.addEventListener('submit',event=>{
      event.preventDefault();const fields=new FormData(memoryForm),title=String(fields.get('title')||'').trim(),text=String(fields.get('text')||'').trim();
      if(!title||!text){announce('Enter a title and memory.');memoryForm.querySelector(!title?'input':'textarea')?.focus();return;}
      const entry=data.memories.find(item=>item.id===editingMemory);
      if(entry){entry.title=title;entry.text=text;}else data.memories.push({id:crypto.randomUUID(),title,text});
      editingMemory=null;removedMemory=null;notice='Memory saved.';persist();render();announce(notice);view.querySelector('[data-destination-action="add-memory"]')?.focus();
    });
    const skillForm=view.querySelector('#studio-skill-form');
    if(skillForm){
      const sync=()=>{skillForm.querySelector('[type="submit"]').disabled=![...skillForm.querySelectorAll('input,textarea')].every(field=>field.value.trim());};
      skillForm.addEventListener('input',sync);sync();
    }
    skillForm?.addEventListener('submit',event=>{
      event.preventDefault();const fields=new FormData(skillForm),name=String(fields.get('name')||'').trim(),instructions=String(fields.get('instructions')||'').trim();
      if(!name||!instructions){announce('Enter a skill name and instructions.');skillForm.querySelector(!name?'input':'textarea')?.focus();return;}
      const base=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'custom-skill';
      let slug=base,index=2;while(data.skills.some(skill=>skill.slug===slug)||sprouts.some(group=>group.items.some(item=>item[3]==='skill'&&item[1].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')===slug)))slug=base+'-'+index++;
      const skill={name,slug,instructions};data.skills.push(skill);persist();
      document.dispatchEvent(new CustomEvent('savant-skill-created',{detail:{skill:{...skill}}}));useSkill(skill);
    });
  }
  function useSkill(skill){close(false);window.SavantComposer?.stageSkill({name:skill.name,slug:skill.slug});announce(skill.name+' is ready in your draft.');}
  function setVoiceState(next,focus=true){
    if(!voiceCopy[next])return;
    voiceState=next;clearInterval(voiceTimer);voiceTimer=null;
    if(['listening','speaking'].includes(next))voiceTimer=setInterval(()=>{if(document.hidden||current!=='voice')return;voiceSeconds++;const time=view.querySelector('.studio-voice-time');if(time)time.textContent=clock();},1000);
    render();updateDisclosure();announce(voiceCopy[next][0]);
    if(focus)view.querySelector('.studio-voice-controls button')?.focus({preventScroll:true});
  }
  view.addEventListener('click',event=>{
    const target=event.target.closest('[data-destination-action]');if(!target)return;
    const action=target.dataset.destinationAction;
    if(action==='back')close();
    else if(action==='add-memory'||action==='edit-memory'){editingMemory=action==='add-memory'?'new':target.dataset.memoryId;notice='';render();view.querySelector('input')?.focus();}
    else if(action==='cancel-memory'){editingMemory=null;render();view.querySelector('[data-destination-action="add-memory"]')?.focus();}
    else if(action==='remove-memory'){
      const index=data.memories.findIndex(item=>item.id===target.dataset.memoryId);if(index<0)return;
      removedMemory={entry:data.memories[index],index};data.memories.splice(index,1);notice='Memory removed.';persist();render();announce(notice);view.querySelector('[data-destination-action="undo-memory"]')?.focus();
    }else if(action==='undo-memory'&&removedMemory){data.memories.splice(removedMemory.index,0,removedMemory.entry);removedMemory=null;notice='Memory restored.';persist();render();announce(notice);view.querySelector('[data-destination-action="add-memory"]')?.focus();}
    else if(action==='use-skill'){const skill=data.skills.find(item=>item.slug===target.dataset.skillSlug);if(skill)useSkill(skill);}
    else if(action==='voice-pause')setVoiceState('paused');
    else if(action==='voice-resume'||action==='voice-interrupt')setVoiceState('listening');
    else if(action==='voice-end')setVoiceState('ended');
    else if(action==='voice-restart'){voiceSeconds=0;setVoiceState('listening');}
  });
  view.addEventListener('keydown',event=>{if(event.key!=='Escape')return;event.preventDefault();event.stopPropagation();if(editingMemory!==null){editingMemory=null;render();view.querySelector('[data-destination-action="add-memory"]')?.focus();}else close();});
  disclosure.addEventListener('click',event=>{const button=event.target.closest('[data-voice-preview]');if(button&&current==='voice'){const state=button.dataset.voicePreview;setVoiceState(state,false);disclosure.querySelector(`[data-voice-preview="${state}"]`)?.focus({preventScroll:true});}});
  document.addEventListener('savant-add-action',event=>{
    const name=String(event.detail?.name||'').toLowerCase(),kind=event.detail?.kind;
    if(name==='memory'||kind==='memory')open('memory');
    else if(name==='create a skill'||kind==='create-skill')open('skill');
  });
  document.addEventListener('savant-voice-request',()=>open('voice'));
  document.querySelector('#topbar-component')?.addEventListener('savant-chat-render',event=>{
    const id=event.detail?.chat?.id;if(current&&openedChatId&&id!==openedChatId)close(false);currentChatId=id;
  });
  window.addEventListener('hashchange',()=>close(false));
  new MutationObserver(()=>{if(frame.hidden&&mount===frame&&window.SavantSpatial?.getState().mode!=='minimized')close(false);}).observe(frame,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',()=>view.classList.toggle('studio-destination-page-hidden',document.hidden));
  window.SavantDestinations={openMemory:()=>open('memory'),openSkill:()=>open('skill'),openVoice:()=>open('voice'),close:()=>close(),getMemories:()=>window.SavantMemory?.getMemories()||structuredClone(data.memories),getSkills:()=>structuredClone(data.skills)};
})();
