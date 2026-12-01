/* One connected, local stakeholder journey. Existing task/widget owners execute every step. */
(()=>{
 'use strict';
 const flows=new Map();
 const START='Build an outreach shortlist of AI leaders in the Bay Area.';
 const chat=()=>window.SavantChat?.getCurrent();
 const studio=()=>window.SavantStudio;
 const state=()=>studio()?.getState();
 const item=(label,key)=>({label,action:'journey-'+key});
 const commands={
  plan:'Review a plan for the Bay Area shortlist.',question:'Choose who to focus on.',refine:'Find people with frontier AI experience.',research:'Review their previous companies.',browser:'Check the previous-company websites.',permission:'Find work emails for this shortlist.',confirmation:'Save this shortlist.',brief:'Draft an outreach brief.',context:'Add campaign context to this shortlist.',reuse:'Reuse this search workflow.',samples:'Add sample screenshots.',files:'Add sample files.',memory:'Review remembered preferences.',skill:'Save this workflow as a skill.',prospects:'Open Prospects.'
 };
 function next(stage,w){
  const s=state(),count=s?.result?.count||0;
  if(w?.status==='superseded')return [];
  if(w?.type==='retry')return [];
  if(w?.type==='plan')return w.status==='declined'?[item('Review this plan',stage==='search'?'plan':stage)]:[];
  if(stage==='plan')return w?.status==='declined'?[item('Review the search plan','plan')]:[];
  if(stage==='search')return [item('Choose who to focus on','question'),item('Narrow by frontier AI experience','refine')];
  if(stage==='question')return ['resolved','declined'].includes(w?.status)?[item('Find people with frontier AI experience','refine')]:[];
  if(stage==='refine')return count===24?[item('Reapply frontier experience','refine'),item('Review previous-company sources','research')]:[item('Review their previous companies','research')];
  if(stage==='research')return [item('Check the company websites','browser'),item('Find work emails','permission')];
  if(stage==='browser')return w?.status==='completed'?[item('Find work emails','permission')]:['error','stopped'].includes(w?.status)?[item('Continue with available sources','permission')]:[];
  if(stage==='permission')return ['resolved','declined'].includes(w?.status)?[item(`Save ${count} contacts`,'confirmation')]:[];
  if(stage==='confirmation')return w?.status==='resolved'?[item('Draft an outreach brief','brief'),item('Open Prospects','prospects')]:w?.status==='declined'?[item('Review the list again','confirmation'),item('Draft without saving','brief')]:[];
  if(stage==='brief')return [item('Add campaign context','context'),item('Reuse this workflow','reuse')];
  if(stage==='context')return [item('Add sample files','files'),item('Add sample screenshots','samples'),item('Refine the outreach brief','brief')];
  if(stage==='prospects')return [item('Draft an outreach brief','brief'),item('Add campaign context','context')];
  if(stage==='reuse')return [item('Save as a reusable skill','skill'),item('Review remembered preferences','memory')];
  return [];
 }
 function prepareMessage(message,current){
  const flow=flows.get(current?.id);
  if(!flow||message.role!=='assistant'||message.interrupted)return;
  const stage=message.journeyStage||flow.stage;
  message.journeyStage=stage;
  if(stage==='plan'&&message.widget?.type==='plan'&&message.widget.status==='resolved')flow.stage='search';
  if(stage==='research'&&message.citationGroups){
   message.citationGroups=[
    {text:'OpenAI describes itself as an AI research and deployment company.',sources:[0]},
    {text:'Anthropic and Google DeepMind are the other previous-company references used in this sample shortlist. Company pages provide background; they do not verify an individual’s employment history.',sources:[1,2]}
   ];message.text=message.citationGroups.map(g=>g.text).join(' ');
  }
  // Keep approval, retry, undo and browser widgets intact; only supply their next actions.
  const items=next(stage,message.widget);
  if(message.widget)message.widget={...message.widget,items,...(stage==='browser'?{journey:true}:{})};
  else if(items.length)message.widget={type:'followups',status:'pending',items};
 }
 function say(text){return window.SavantChat.append({role:'assistant',text});}
 function brief(){
  const s=state(),count=s.result.count,role=s.buyingRole||'all buying roles',saved=s.savedLists.at(-1);
  const scope=s.result.key==='frontier-llm'?'The shortlist retains the Bay Area, AI-company and VP-and-above filters, with previous frontier-AI experience added.':'The shortlist retains the Bay Area, AI-company and VP-and-above filters.';
  return `Here’s an outreach brief for your ${count}-contact shortlist.\n\nAudience\n${scope} Your role preference is ${role}; it is noted for the brief and has not changed the search filters.\n\nWhy this group\nPrevious experience can give you a useful opening, but the conversation should focus on the person’s current responsibilities. Start with their team’s priorities, then explain how your product could help. The contacts in this preview are sample records, so validate each detail before using it in outreach.\n\nEvidence to review\nUse the OpenAI, Anthropic and Google DeepMind references above for company background. They are not proof of an individual’s work history. Confirm a person’s previous role and current responsibilities before mentioning either in a message.\n\nSuggested opening\n“Hi [first name] — I’m exploring how AI teams organize account research as they grow. Given your work in [current function], I’d value your perspective on how your team decides which accounts deserve deeper research. Would a short example be useful?”\n\nMake it specific\nReplace the placeholders with verified details and add one relevant fact from your campaign brief. Keep the first message focused on one problem and one small next step. You can reply to a sentence here, or add context with an attachment, dictation or voice.\n\nReview before sending\n${saved?`“${saved.name}” is saved locally with ${saved.snapshot.count} contacts.`:'This shortlist has not been saved yet.'} Any enrichment shown here is a preview; it has not changed records or spent credits. No outreach has been sent.\n\nNext, add your campaign context so the draft can stay with the same shortlist, or save the search instructions as a reusable skill.`;
 }
 function run(key,{user=true}={}){
  const c=chat();if(!c||studio().isBusy(c.id)||window.SavantActivity?.isStreaming?.())return false;
  const existing=flows.get(c.id);if(!existing)return false;
  if(key==='files'){
   if(user)window.SavantChat.append({role:'user',text:commands.files});
   say('I’ve added a sample campaign brief, spreadsheet, document, video, audio clip and archive. Select a file to preview it, then send the ones you want to keep with this shortlist.');
   const owner=existing;queueMicrotask(()=>{if(chat()?.id===c.id&&flows.get(c.id)===owner)window.SavantComposer?.stageDemoFiles?.();});return true;
  }
  if(key==='samples'){
   if(user)window.SavantChat.append({role:'user',text:commands.samples});
   say('I’ve added two sample UI screenshots so you can try attachment loading and the image viewer. They are interaction samples, not prospect evidence. Add a note and send them, or upload your own campaign brief with +.');
   const owner=existing;queueMicrotask(()=>{if(chat()?.id===c.id&&flows.get(c.id)===owner)window.SavantComposer?.stageDemoImages?.();});return true;
  }
  if(key==='skill'||key==='memory'){
   if(key==='skill')window.SavantDestinations?.openSkill();else window.SavantDestinations?.openMemory();return true;
  }
  studio().beginDemo();
  existing.stage=key;
  if(user)window.SavantChat.append({role:'user',text:commands[key]});
  if(key==='research'){
   const steps=['Finding relevant sources…','Reviewing company research…','Preparing a cited answer…'];
   studio().runTask(c.id,steps[0],{kind:'journey-research'},()=>{
    if(window.SavantCitations)window.SavantCitations.example(c.id);else say('The source preview is unavailable. Your shortlist is still here; you can continue with enrichment.');
   },{steps,delay:5200});
   window.SavantActivity?.start({label:steps[0],steps,sources:['OpenAI','Anthropic','Google DeepMind']});return true;
  }
  if(key==='brief'){
   const steps=['Reviewing your shortlist…','Organizing the outreach brief…'];
   studio().runTask(c.id,steps[0],{kind:'journey-brief'},()=>say(brief()),{steps,delay:2000});return true;
  }
  if(key==='context'){say('Add your campaign brief with +, dictate a note, or use voice. You can also reply to a sentence in the brief. Your context will stay with this shortlist. File contents and audio are demonstrated locally in this preview.');return true;}
  if(key==='reuse'){say('Keep the workflow for next time: save the search instructions as a skill, or review the preferences Savant remembers.');return true;}
  if(key==='prospects'){studio().request(c.id,{kind:'navigation',destination:'prospects'},false);return true;}
  if(key==='browser'){
   // Use the shared polished takeover; unavailable-page recovery has its own demo.
   studio().request(c.id,{kind:'computer-use'},!!window.SavantComposer?.getContext?.().plan);return true;
  }
  studio().request(c.id,{kind:key},!!window.SavantComposer?.getContext?.().plan);return true;
 }
 function start(){
  const c=chat();if(!c)return false;
  flows.set(c.id,{stage:'plan'});
  return run('plan',{user:false});
 }
 function handleRequest(chatId,message){
  if(chat()?.id!==chatId)return false;
  const text=String(message.text||'').trim().replace(/[.!?]+$/,'').toLowerCase();
  if(/^(?:please )?(?:build|start|create) (?:an? |the )?(?:outreach shortlist|guided prospecting flow|connected flow)(?: of ai leaders in the bay area)?$/.test(text))return start();
  const flow=flows.get(chatId);if(!flow)return false;
  const previous=[...chat().messages].reverse().find(m=>m.role==='assistant');
  if(previous?.interrupted&&/^(?:continue|resume|finish)(?: the brief)?$/.test(text))return run('brief',{user:false});
  const available=previous?.widget?.items||[];
  const chosen=available.find(i=>i.action.startsWith('journey-')&&(i.label.toLowerCase()===text||commands[i.action.slice(8)]?.replace(/[.!?]+$/,'').toLowerCase()===text));
  if(chosen)return run(chosen.action.slice(8),{user:false});
  const native=studio().classify(message);
  if(native.kind!=='unsupported'||/^(?:please )?remember\b|^what (?:do you remember|memories? (?:will|would) you use)|^show (?:me )?(?:my )?(?:active )?memor(?:y|ies)/.test(text)){flows.delete(chatId);return false;}
  if(['brief','context'].includes(flow.stage)&&(message.files?.length||message.reply||flow.stage==='context')){
   flow.stage='brief';
   const count=state().result.count,files=message.files?.length||0;
   say(`${files?`${files} attachment${files===1?' is':'s are'} kept with your message. `:''}Your note is kept with the ${count}-contact shortlist${message.reply?' and the quoted passage':''}. This preview preserves the context without analyzing file contents or generating a new model response. You can keep refining the brief or reuse the workflow.`);return true;
  }
  // Ordinary new requests return to their existing routing rather than inheriting a tour stage.
  flows.delete(chatId);return false;
 }
 function handleAction(ctx,action){
  if(!action.startsWith('journey-'))return false;
  const c=chat();
  if(!c||c.id!==ctx.chat.id||c.messages.at(-1)?.id!==ctx.message.id||ctx.slot.inert||ctx.slot.isConnected===false||!ctx.widget.items?.some(i=>i.action===action))return true;
  run(action.slice(8));return true;
 }
 window.SavantJourney={prepareMessage,handleRequest,handleAction,start,resume:key=>run(key,{user:false}),prompt:START,getState:(id=chat()?.id)=>flows.has(id)?{...flows.get(id)}:null};
})();
