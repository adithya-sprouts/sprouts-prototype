/* The workspace owns records; the isolated Savant owns the only conversation.
   This boundary exchanges data and commands, never legacy chat DOM. */
(() => {
  'use strict';
  const listeners=new Set(), callbacks=new Map(), queues=[];
  let module=S.module, owner=null, generation=0, sending=false, applying=false, previous=null, legacySearch=false;
  const timers=new Set();
  const child=()=>document.getElementById('savant-studio-frame')?.contentWindow;
  const chat=()=>child()?.SavantChat?.getCurrent();
  function text(html){const d=document.createElement('div');d.innerHTML=String(html??'');d.querySelectorAll('script,style,button,input,select,textarea').forEach(n=>n.remove());d.querySelectorAll('br,p,li,h1,h2,h3,h4').forEach(n=>n.append('\n'));return d.textContent.trim().replace(/\n\s*\n/g,'\n');}
  const register=fn=>{const id=crypto.randomUUID();callbacks.set(id,{fn,module,chatId:chat()?.id});return id;};
  function actions(list=[]){return list.map(item=>({label:item.label||item.text||'Continue',action:'host:'+register(item.fn||item.onClick||item.action)}));}
  function deliver(kind,data){const client=child()?.SavantHostMessages;if(client){client.receive({kind,data,chatId:owner||chat()?.id});}else queues.push({kind,data});}
  function begin(){owner=chat()?.id;return owner;}
  function context(){return {module:S.module,scope:S.nlScope?.mode||null,entity:S.module==='prospects'?S.pView:S.entity,query:S.query,count:S.module==='discover'?(S.entity==='contacts'?contactList().length:scopedResults().length):S.module==='prospects'?prospectFiltered().length:0,workspaceScope:JSON.stringify([S.module,S.entity,S.query,S.chips,S.pView,S.pNL])};}
  function changed(preserveChat=false){if(module===S.module)return;const old=module;module=S.module;if(!preserveChat)cancel();for(const fn of listeners)fn({module,previous:old,preserveChat,chatId:owner});}
  function navigate(next,preserveChat=false){const map={'global-search':'discover','account-intelligence':'intelligence'};next=map[next]||next;applying=preserveChat;try{goModule(next);changed(preserveChat);}finally{applying=false;}return true;}
  function cancel(){generation++;legacySearch=false;if(S.module==='agents')window.SproutsAgents?.onCancelWork?.();if(typeof sourceFlow!=='undefined'&&sourceFlow?.active){sourceFlow.job=null;sourceFlow.active=false;}for(const timer of timers)clearTimeout(timer);timers.clear();if(typeof discoverQueryVersion!=='undefined')discoverQueryVersion++;S.searching=false;S.resolving=false;child()?.SavantHostMessages?.stop({cancelled:true});owner=null;}
  const originalGo=window.goModule,originalNav=window.renderNav;
  window.goModule=function(...args){const before=S.module;const wasOpen=S.paneOpen;if(before!==args[0]&&!applying)cancel();const result=originalGo.apply(this,args);changed(applying);if(wasOpen&&!(['dialer','partners'].includes(S.module)||(S.module==='campaigns'&&document.querySelector('#campaigns :is(.cj-desk,.cj-guide,.cj-entry,.cj-campaign-nav)'))))openPane(true);return result;};
  window.renderNav=function(...args){const result=originalNav.apply(this,args);changed(applying||sending);return result;};
  function snapshot(){return {key:'workspace-'+Date.now(),query:S.query,count:context().count,filters:S.chips.map(c=>chipLabel(c)),entity:S.entity,recordIds:(S.entity==='contacts'?contactList():contactsFor(scopedResults())).map(r=>r.id)};}
  function render(){S.view='results';S.searching=false;S.resolving=false;S.contactsResolved=true;S.justLanded=true;renderResults();}
  function executeSearch(q){
    previous={query:S.query,chips:structuredClone(S.chips),entity:S.entity,persona:S.persona};
    navigate('discover',true);const parsed=interpret(q);
    // The existing broad contact preset is FinTech/US. Never misrepresent that
    // preset as evaluating AI employers or Bay Area geography. Use the host's
    // explicit sample-result contract for criteria its local records lack.
    if(/\bAI\b|artificial intelligence|Bay Area|frontier/i.test(q))parsed.chips=[{dim:'search',v:q,label:q+' · sample results',o:'explicit',demo:true,memberIds:ACCTS.filter(a=>!a.excluded).slice(0,50).map(a=>a.id)}];
    S.query=q;S.chips=parsed.chips;S.entity=parsed.entity;S.persona=null;S.scope='total';S.page=1;S.selection.clear();S.contactSelection.clear();S.interpreted=true;render();
    const data=snapshot();
    return {text:parsed.unsupported||parsed.chips.some(c=>c.demo)?`${data.count} ${data.entity==='contacts'?'contacts':'accounts'} are available in the prototype result set. This request includes criteria the local demo cannot evaluate; review the visible filters before using these results.`:`${data.count} ${data.entity==='contacts'?'contacts':'accounts'} match the current filters. They're ready to review in Global Search.`,snapshot:data,followups:[{label:'Choose a buying role',action:'question'},{label:'Review these records',action:'computer-use'}]};
  }
  function submit(chatId,message){
    owner=chatId;sending=true;
    try{
      if(message.intent==='search')return executeSearch(message.text||'Find VP-and-above contacts at AI companies in the Bay Area.');
      if(message.intent==='undo'){
        if(!previous)return {text:'There is no earlier search to restore.'};
        navigate('discover',true);Object.assign(S,previous);previous=null;render();return {text:'Your previous search and filters are restored.',snapshot:snapshot()};
      }
      if(message.intent==='refine'){
        const q=message.text||'';
        if(/frontier|previously|worked at/i.test(q)||!q)return {text:'Previous-employer history is not available in the main prototype records. Your current results are unchanged.',snapshot:snapshot()};
        const before={query:S.query,chips:structuredClone(S.chips),entity:S.entity,persona:S.persona};const result=refineCommit(q);if(result){previous=before;return {text:`Narrowed to ${result.after} records using ${result.labels.join(', ')}.`,snapshot:snapshot()};}
        return {text:'Tell me the role, industry, or location you want to use to refine the search.'};
      }
      routeSavant(message.text);return {delegated:true};
    } finally {sending=false;}
  }
  function invoke(action){const key=String(action).replace(/^host:/,'');const item=callbacks.get(key);if(!item||item.chatId!==chat()?.id||item.module!==S.module)return false;begin();applying=true;try{if(typeof item.fn==='function')item.fn();else if(typeof item.fn==='string')(0,eval)(item.fn);changed(true);}finally{applying=false;}return true;}
  window.SavantWorkspaceHost={context,submit,cancel,subscribeRoute(fn){listeners.add(fn);return()=>listeners.delete(fn);},act(action,data={}){if(action==='save-list')return window.SavantWorkspaceLists?.save(data)||{error:'The list service is still loading. Please try again.'};if(action==='open-list'){if(!window.SavantWorkspaceLists)return false;navigate('prospects',true);return window.SavantWorkspaceLists.open(data.id);}if(action==='prepare-review'){if(!['discover','prospects'].includes(S.module))navigate('discover',true);if(S.module==='discover'&&S.view!=='results'){S.view='results';render();}return true;}if(action==='navigate')return navigate(data.module,!!data.preserveChat);return invoke(action);},get isSending(){return sending;},ready(){while(queues.length){const event=queues.shift();deliver(event.kind,event.data);}},register};
  const ui=window.SavantHostUI={begin,
    removeQuestion(id){deliver('removeQuestion',{id});},
    attachments(){openPane(true);child()?.document.querySelector('#input-add')?.click();},skills(){openPane(true);child()?.SavantComposer?.stageSuggestion('/');},
    startVoice(){openPane(true);child()?.SavantInlineVoice?.start();},stopVoice(){child()?.SavantInlineVoice?.end(true);},
    submit(value){openPane(true);child()?.SavantComposer?.submitSuggestion(value);},
    visibility(){},scroll(){const pane=child()?.document.querySelector('#topbar-conversation');if(pane)pane.scrollTop=pane.scrollHeight;},
    focusQuestion(id){deliver('focusQuestion',{id});},workspaceContext(){return context();},
    user(value){begin();const last=chat()?.messages?.filter(m=>m.role==='user').at(-1);if(last?.text!==String(value))deliver('user',{text:String(value)});},
    assistant(html,opts={}){if(!owner||owner!==chat()?.id)return;const d=document.createElement('div');d.innerHTML=String(html||'');const embedded=[...d.querySelectorAll('button[onclick]')].map(b=>({label:b.textContent.trim(),fn:b.getAttribute('onclick')}));deliver('assistant',{text:text(html),actions:actions(opts.actions||embedded),followups:actions(opts.followups),sources:opts.sources||[]});opts.onDone?.();return null;},
    event(html,list){return ui.assistant(html,{followups:list});},
    activity(steps,callback){begin();const ticket=generation;deliver('activity',{steps:steps||['Working…']});const timer=setTimeout(()=>{timers.delete(timer);if(ticket!==generation||owner!==chat()?.id)return;deliver('finish',{});applying=true;try{callback?.();changed(true);}finally{applying=false;}},Math.max(900,(steps?.length||1)*1000));timers.add(timer);},
    suggestions(list){if(!chat()?.messages?.length)return;deliver('suggestions',{items:actions(list)});},
    question(config){begin();openPane(true);const id=config.id||crypto.randomUUID();deliver('question',{...config,id});return id;},
    updateQuestion(id,config){deliver('question',{...config,id});},
    progress(config){deliver('progress',config);},sourceReview(config){deliver('sourceReview',config);},
    context(label){child()?.SavantHostClient?.context({module:S.module,label});},
    stage(value){openPane(true);child()?.SavantComposer?.stageSuggestion(String(value));},
    focus(placeholder){openPane(true);child()?.SavantComposer?.focus();if(placeholder)ui.placeholder(placeholder);},
    placeholder(value){const field=child()?.document.getElementById('input-message');if(field)field.placeholder=value||'Ask Savant…';},
    title(value){child()?.SavantHostClient?.title(value);},open(value){openPane(value);},
    reset(){cancel();child()?.SavantChat?.newChat();},newSession(){ui.reset();},
    history(){child()?.document.querySelector('#topbar-history')?.click();},loadSession(id){child()?.SavantHostClient?.openChat(id);},
    snapshot(){return chat()?structuredClone(chat()):null;},retireActions(){deliver('retire',{});},
    clearActivity(){deliver('finish',{});},setState(value){const orb=child()?.document.querySelector('#topbar-orb-trigger .handoff-orb');if(orb)orb.dataset.state=value==='thinking'?'thinking':'idle';},
    state(read,list,live){if(live&&owner)deliver('activity',{steps:[text(read)]});},
    searchState(stateId){if(!owner||sending)return;if(stateId==='searching'){legacySearch=true;deliver('activity',{steps:['Reading your request…','Finding matching records…','Preparing results…']});}else if(legacySearch&&['results','contacts','toofew','toomany'].includes(stateId)){legacySearch=false;deliver('finish',{});ui.assistant(`${context().count} ${S.entity==='contacts'?'contacts':'accounts'} are ready to review in Global Search.`);}},
  };
})();
