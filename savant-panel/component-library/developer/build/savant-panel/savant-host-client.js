/* Single-runtime workspace integration. The canonical panel owns every chat,
   composer, activity, plan and voice state. Host APIs exchange data only. */
(() => {
  'use strict';
  if (parent === window || !parent.SavantWorkspaceHost || !window.SavantChat) return;
  const host = parent.SavantWorkspaceHost;
  const chat = () => window.SavantChat.getCurrent();
  const currentModule = () => String(host.context()?.module || 'discover');
  const moduleChats = new Map(), chatModules = new Map(), scrollPositions = new Map();
  let module = currentModule(), owner = chat().id, routing = false, generation = 0, pendingHistory = null;
  moduleChats.set(module, owner); chatModules.set(owner, module); chat().workspaceModule = module;
  const searchText = 'Find VP-and-above contacts at AI companies in the Bay Area.';
  const prompts = {search: searchText, refine: 'Only people who previously worked at frontier LLM companies.', undo: 'Restore the previous results.'};
  const names = {discover:'Global Search',prospects:'Prospects',intelligence:'Account Intelligence',agents:'Agents',campaigns:'Campaigns',settings:'Settings'};
 const action=(icon,title,detail,prompt)=>[icon,title,detail,prompt];
 const search=()=>action('user-search','Find the right people','Continue in Global Search','Open Global Search');
 const prospects=()=>action('goal','Open your shortlist','Continue in Prospects','Open Prospects');
 const memory=()=>action('brain','Review saved context','See what Savant remembers','Show my memory');
 const roles=()=>action('goal','Choose buying roles','Decide who to prioritize','Choose which buying role to prioritize');
 const review=()=>action('telescope','Review current records','Let Savant explore this results table','Review company pages with the browser');
 const defaults={title:'Find your next customer.',subtitle:'Start with the right people.',actions:[action('user-search','Build a shortlist','AI leaders in the Bay Area','Build an outreach shortlist of AI leaders in the Bay Area.'),action('telescope','Explore company pages','Research the sources','Review company pages with the browser'),action('goal','Choose buying roles','Focus your search','Choose which buying role to prioritize')]};
 const pages={
  prospects:['Focus on your next opportunity.','Start with the accounts that matter.',[
   action('goal','Prioritize your accounts','Review a plan for your working list','Plan my day'),
   action('user-search','Find missing contacts','Source people for priority accounts','Source missing contacts'),review()]],
  intelligence:['Know your next customer.','Bring the right people and context together.',[
   action('user-search','Find decision makers','Continue in Global Search','Open Global Search'),roles(),memory()]],
  visitors:['Understand who’s visiting.','Turn account interest into your next step.',[
   action('user-search','Find people to contact','Continue in Global Search','Open Global Search'),
   action('goal','Review prospect accounts','Continue in Prospects','Open Prospects'),memory()]],
  agents:['Put your agents to work.','Describe a workflow, then review its steps.',[
   action('goal','Qualify inbound leads','Draft a workflow for review','Create an agent to qualify inbound leads and route matching accounts to my team.'),
   action('telescope','Follow pricing intent','Draft a visitor-to-outreach workflow','Create an agent that identifies pricing-page visitors and prepares outreach for approval.'),
   action('user-search','Map a buying committee','Draft a stakeholder research workflow','Create an agent to find buying-committee contacts for my top opportunities.')]],
  opportunities:['Move your next deal forward.','Prepare the people and context you need.',[roles(),search(),memory()]],
  campaigns:['Make your next outreach count.','Prepare a focused conversation.',[
   action('goal','Draft an outreach plan','Prepare a campaign proposal for review','Plan a three-email outreach sequence for my target accounts'),
   action('user-search','Choose prospect accounts','Continue in Prospects','Open Prospects'),memory()]],
  home:['Plan your next move.','Start with what matters today.',[
   action('goal','Plan your day','Review a plan for priority accounts','Plan my day'),search(),prospects()]],
  personalization:['Make Savant your own.','Start with your audience and saved context.',[memory(),roles(),search()]],
  sources:['Put your data to work.','Start with the context already available.',[memory(),search(),prospects()]],
  settings:['Set up your workspace.','Review the context Savant can use.',[memory(),search(),prospects()]],
  partners:['Find your next partnership.','Start with the right companies and people.',[
   action('user-search','Find partner companies','Continue in Global Search','Open Global Search'),roles(),memory()]],
  inbox:['Make every conversation count.','Prepare for the next conversation.',[
   action('user-search','Find a contact','Continue in Global Search','Open Global Search'),prospects(),memory()]],
  dialer:['Prepare your next call.','Start with the right people and context.',[
   action('user-search','Find someone to call','Continue in Global Search','Open Global Search'),prospects(),memory()]],
  'get-started':['Get ready to grow.','Start with the people and context that matter.',[search(),roles(),memory()]]
 };
 window.SavantWelcome={get(){const p=pages[module];return p?{title:p[0],subtitle:p[1],actions:p[2]}:defaults;}};
  function invalidate(){generation++;host.cancel?.(owner);}
  function rememberScroll(){const pane=document.getElementById('topbar-conversation');if(pane&&owner)scrollPositions.set(owner,pane.scrollTop);}
  function restoreScroll(id){requestAnimationFrame(()=>{if(chat()?.id===id){const pane=document.getElementById('topbar-conversation');if(pane)pane.scrollTop=scrollPositions.get(id)||0;}});}
  function bindOwner(id){owner=id;chatModules.set(id,module);moduleChats.set(module,id);chat().workspaceModule=module;host.bindChat?.(id);}
  function routeChanged(detail={}){
    const next=String(detail.module || currentModule());if(next===module&&!detail.force)return;
    if(detail.preserveChat && (!detail.chatId || detail.chatId===owner)){
      if(moduleChats.get(module)===owner)moduleChats.delete(module);
      module=next;bindOwner(owner);document.dispatchEvent(new CustomEvent('savant-workspace-change',{detail:{route:module,preserveChat:true}}));return;
    }
    rememberScroll();invalidate();routing=true;
    try{
      const active=window.SavantStudio?.isBusy(owner)||window.SavantActivity?.isStreaming();
      if(active){window.SavantChat.cancel(false);window.SavantChat.setWorking(false);}
      module=next;
      let id=pendingHistory&&chatModules.get(pendingHistory)===module?pendingHistory:moduleChats.get(module);
      if(!id||!window.SavantChat.getChat(id))id=window.SavantChat.create({workspaceModule:module});
      window.SavantChat.load(id,{workspace:true});bindOwner(id);window.SavantChat.render();restoreScroll(id);
      document.dispatchEvent(new CustomEvent('savant-workspace-change',{detail:{route:module}}));
    }finally{routing=false;}
  }
  function openChat(id){
    const target=window.SavantChat.getChat(id);if(!target)return false;
    const next=chatModules.get(id)||target.workspaceModule||module;
    pendingHistory=id;
    if(next!==currentModule())host.act?.('navigate',{module:next,chatId:id,preserveChat:false});
    if(currentModule()!==next){pendingHistory=null;return true;}
    rememberScroll();invalidate();routing=true;
    try{module=next;window.SavantChat.load(id,{workspace:true});bindOwner(id);restoreScroll(id);}finally{routing=false;pendingHistory=null;}
    return true;
  }
  function receive(message){
    if(!message)return null;
    if(message.chatId&&message.chatId!==chat()?.id)return null;
    const {chatId,...value}=message;
    return window.SavantChat.append({role:'assistant',...value});
  }
  function deliverResult(result,ticket,intent){
    if(ticket!==generation||chat()?.id!==owner)return;
    if(!result||result.delegated)return;
    if(result.snapshot)window.SavantStudio.setWorkspaceResult(result.snapshot);
    const text=result.error || result.text || 'Your workspace is ready to review.';
    const items=result.followups || (intent.kind==='search'?[{label:'Choose a buying role',action:'question'},{label:'Narrow by frontier AI experience',action:'refine'}]:[]);
    receive({text,widget:items.length?{type:'followups',status:'pending',items}:undefined});
  }
  function invokeHost(chatId,intent,message={}){
    const ticket=generation,requestOwner=chatId;
    let result;
    try{result=host.submit(chatId,{...message,text:message.text||intent.text||prompts[intent.kind]||'',intent:intent.kind==='workspace'?'native':intent.kind});}
    catch(error){result={error:'The workspace could not complete that action. Your conversation is preserved.'};}
    if(result&&typeof result.then==='function'){
      window.SavantChat.setWorking(true,'Updating your workspace…');
      result.then(value=>{if(ticket!==generation||chat()?.id!==requestOwner)return;window.SavantChat.setWorking(false);deliverResult(value,ticket,intent);},()=>{if(ticket!==generation||chat()?.id!==requestOwner)return;window.SavantChat.setWorking(false);deliverResult({error:'The workspace could not complete that action. Try again.'},ticket,intent);});
    }else deliverResult(result,ticket,intent);
  }
  function routeIntent(chatId,intent){
    if(!['search','refine','undo','workspace'].includes(intent?.kind))return false;
    if(chat()?.id!==chatId)return true;
    if((intent.workspaceModule&&intent.workspaceModule!==module)||(intent.workspaceScope&&intent.workspaceScope!==host.context()?.workspaceScope)){receive({text:'The workspace changed. Create a new plan for this page before continuing.'});return true;}
    invalidate();
    if(intent.kind==='workspace'){invokeHost(chatId,intent,{text:intent.text});return true;}
    const labels=intent.kind==='search'?['Understanding your search…','Finding matching people…','Preparing your results…']:intent.kind==='refine'?['Checking your current search…','Matching previous company experience…','Preparing refined results…']:['Restoring your previous results…'];
    window.SavantStudio.runTask(chatId,labels[0],intent,()=>invokeHost(chatId,intent),{steps:labels,delay:intent.kind==='undo'?650:2400});
    return true;
  }
  function handleUnsupported(chatId,message){
    if(!message||chat()?.id!==chatId||message.files?.length||message.skill)return false;
    const intent={kind:'workspace',text:message.text,workspaceModule:module,...(message.plan?{workspaceScope:host.context()?.workspaceScope}:{})};
    if(message.plan){
      receive({text:'Review the plan before Savant continues.',widget:{type:'plan',status:'pending',title:'Review your request',steps:[`Use your current ${names[module]||module} context.`,String(message.text),'Show the result for your review.'],planStepIds:[crypto.randomUUID(),crypto.randomUUID(),crypto.randomUUID()],planRevision:0,actionLabel:'Start task',intent}});return true;
    }
    return routeIntent(chatId,intent);
  }
  function submitVoice(chatId,message){if(chat()?.id!==chatId)return false;document.dispatchEvent(new CustomEvent('savant-studio-submit',{detail:{chatId,message}}));return true;}
  const originalWorkspace=window.SavantWorkspace;
  window.SavantWorkspace={
    intent:text=>originalWorkspace?.intent(text),
    navigate(destination){const next=destination==='global-search'?'discover':destination;const saved=window.SavantStudio.getState()?.savedLists?.at(-1);if(next==='prospects'&&saved?.workspace)return host.act?.('open-list',{id:saved.id,chatId:chat()?.id,preserveChat:true})!==false;return host.act?.('navigate',{module:next,chatId:chat()?.id,preserveChat:true})!==false;},
    getState:()=>({route:module,...host.context()})
  };
  document.getElementById('topbar-component').addEventListener('savant-chat-render',()=>{
    if(routing||chat()?.id===owner)return;
    rememberScroll();invalidate();const next=chat().workspaceModule||chatModules.get(chat().id);
    if(next&&next!==module){openChat(chat().id);return;}bindOwner(chat().id);
  });
  document.addEventListener('savant-stop-request',invalidate,true);
  const unsubscribe=host.subscribeRoute?.(routeChanged);
  window.addEventListener('pagehide',()=>{invalidate();unsubscribe?.();});
  window.SavantHostClient={routeIntent,handleUnsupported,submitVoice,openChat,receive,invalidate,context(){return host.context();},title(value){if(chat()?.titleSource!=='manual'){window.SavantChat.updateTitle({text:String(value||'')});window.SavantChat.render();}},getSessions:()=>Object.fromEntries(moduleChats),get currentModule(){return module;}};
  host.bindChat?.(owner);
  // Existing mounted empty welcome predates adapter setup; rerender it once with page context.
  document.querySelector('.studio-welcome')?.remove();window.SavantChat.render();
})();
