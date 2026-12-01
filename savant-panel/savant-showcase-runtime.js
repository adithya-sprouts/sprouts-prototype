/* Demo routing reuses the actual composer, conversation, motion and task owners. */
(()=>{
 const catalog=window.SavantDemoCatalog,chat=()=>window.SavantChat.getCurrent();
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=n=>SavantLucide[n]||'';
 let commandGeneration=0;
 const say=(text,widget)=>window.SavantChat.append({role:'assistant',text,...(widget?{widget}: {})});
 function research(web=false){
   const chatId=chat().id,steps=web?['Finding relevant sources…','Reviewing company research…','Preparing a cited answer…']:['Understanding your request…','Checking the available context…','Preparing a useful response…'];
   window.SavantStudio.runTask(chatId,steps[0],{kind:web?'demo-websearch':'demo-thinking'},()=>web?window.SavantCitations.example(chatId):say('I’ve reviewed the request and the available context. The next step is to focus on the people who match your buying role, check the relevant company signals, and return a concise shortlist you can act on.'),{steps,delay:8200});
   if(web)window.SavantActivity.start({label:steps[0],steps,sources:['OpenAI','Anthropic','Google DeepMind']});
 }
 function run(id){
   if(!catalog.items.some(item=>item.id===id))return false;
   window.SavantStudio.beginDemo();
   document.querySelector('#input-component').dispatchEvent(new CustomEvent('savant-dictation-reset'));
   window.SavantComposer.closePreview({restoreFocus:false});window.SavantDestinations.close();
   if(id==='thinking'||id==='websearch')research(id==='websearch');
   else if(id==='streaming')window.SavantLongResponse.show(chat().id);
   else if(id==='questions')window.SavantStudio.demo('question',{discovery:true});
   else if(['search','refine','plan','permission','confirmation','citations'].includes(id))window.SavantStudio.demo(id,{prepare:true});
   else if(id==='browser'||id==='browsererror')window.SavantStudio.demo(id==='browser'?'product-use':'browser-error');
   else if(id==='recovery')window.SavantStudio.demo('error',{prepare:true});
   else if(id==='dictation'||id==='voice'){
     say(id==='dictation'?'Finish dictation to bring the sample transcript into your draft.':'Press Stop after the sample statement to send your voice message.');
     window.SavantActivity?.cancel();
     document.querySelector(`[data-input-mode="${id==='dictation'?'Dictation':'Voice mode'}"]`).click();
   }
   else if(id==='attachments'){
     say('Two sample images are ready in the composer. Open either thumbnail and use the viewer arrows to switch.');
     window.SavantActivity?.cancel();
     window.SavantComposer.stageDemoImages();
   }
   else if(id==='addmenu'){window.SavantActivity?.cancel();document.querySelector('#input-add').click();}
   else if(id==='longtext')window.SavantComposer.insertText('Find VP-and-above contacts at AI companies in the Bay Area. Prioritize people with relevant experience at frontier AI companies, then help me compare the strongest matches.\n\nKeep the sources beside each recommendation so I can review the evidence before deciding who to contact.');
   else if(id==='skills')window.SavantDestinations.openSkill();
   else if(id==='memory')window.SavantDestinations.openMemory();
   else if(id==='reply')say('Here is a concise account brief you can reply to: prioritize AI companies with a clear need for a new go-to-market motion, review the decision makers, and keep the strongest supporting evidence nearby. Use the Reply control below to bring this context into your next message.');
   else if(id==='help')say('',{type:'demo-guide',status:'pending'});
   if(parent!==window)parent.postMessage({type:'savant-demo-selected',id},location.origin);
   return true;
 }
 function widgetHTML(w){
   if(w.type==='demo-guide')return `<div class="demo-command-guide"><h3>Explore Savant</h3><p>Choose a widget, or type “show me…” followed by its name.</p>${catalog.items.filter(i=>i.id!=='help').map(i=>`<button data-demo-launch="${i.id}">${esc(i.title)}${icon('arrow-up')}</button>`).join('')}</div>`;
   return w.type==='demo-progress'?'':null;
 }
 document.addEventListener('savant-studio-submit',event=>{
   const {message,chatId}=event.detail||{};if(!message||chatId!==chat().id)return;
   const id=catalog.match(message.text);if(!id){commandGeneration++;return;}
   event.stopImmediatePropagation();const token=++commandGeneration;
   queueMicrotask(()=>{if(token===commandGeneration&&chat().id===chatId)run(id);});
 },true);
 document.addEventListener('click',event=>{
   const launch=event.target.closest('[data-demo-launch]');if(launch){window.SavantChat.submit({text:catalog.items.find(i=>i.id===launch.dataset.demoLaunch).prompt});return;}
 });
 window.addEventListener('message',event=>{
   if(event.origin!==location.origin||event.source!==parent||parent===window)return;
   if(event.data?.type==='savant-demo-reset'){window.SavantChat.newChat();return;}
   if(event.data?.type!=='savant-demo-run')return;
   const item=catalog.items.find(i=>i.id===event.data.id);if(item)window.SavantChat.submit({text:item.prompt});
 });
 if(new URLSearchParams(location.search).get('showcase')==='embed')document.documentElement.classList.add('savant-demo-embed');
 window.addEventListener('pagehide',()=>commandGeneration++);
 window.SavantShowcase={run,widgetHTML};
 if(parent!==window)parent.postMessage({type:'savant-demo-ready'},location.origin);
})();
