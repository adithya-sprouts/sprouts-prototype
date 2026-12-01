/** Deliberately local example. Replace this module with your authenticated QA adapter. */
export function createExampleProvider(log=()=>{}) {
  let memory={items:[],policy:{enabled:false,months:6},personalEnabled:true,role:'admin',revision:0};
  let voiceCall=null;
  const pause=(ms,signal)=>new Promise((resolve,reject)=>{if(signal.aborted)return reject(new DOMException('Cancelled','AbortError'));const id=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve();},ms);function stop(){clearTimeout(id);reject(new DOMException('Cancelled','AbortError'));}signal.addEventListener('abort',stop,{once:true});});
  async function answer(text,{emit,signal},slow=false){const messageId=crypto.randomUUID();for(const chunk of text.match(/.{1,18}(?:\s|$)/g)||[text]){await pause(slow?400:70,signal);emit({type:'text-delta',messageId,text:chunk});}emit({type:'complete'});}
  const provider={
    mode:'normal',capabilities:{memory:true},
    // Test fixture only: explicit events, never sample speech timers or microphone capture.
    emitVoice(event){if(!voiceCall||voiceCall.signal.aborted)throw Error('Start the example voice session first.');return voiceCall.emit(event);},
    async submit(request,call){
      const mode=provider.mode;provider.mode='normal';log('submit · '+call.context.pageId+' · files '+request.files.length+' · plan '+request.plan);
      call.emit({type:'activity',label:'Reviewing your request',steps:['Reviewing your request','Preparing a response']});await pause(650,call.signal);
      if(mode==='error')throw Error('Example service failure');
      if(request.plan){call.emit({type:'plan',plan:{id:crypto.randomUUID(),revision:1,title:'Review the search plan',steps:[{id:'scope',text:'Confirm the audience and search criteria.'},{id:'find',text:'Find matching records in this workspace.'},{id:'review',text:'Show the results for your review.'}],scope:{pageId:call.context.pageId}}});return;}
      call.emit({type:'activity',label:'Preparing a response',steps:['Reviewing your request','Preparing a response']});
      await answer('Your request reached the example provider. This response is streamed into the approved Savant panel. Connect the provider to your QA service to return real results; the UI, controls and motion stay the same.',call,mode==='slow');
    },
    async approvePlan(plan,call){log('approvePlan · '+plan.steps.map(step=>step.id).join(' → '));await answer('The provider received your edited plan in this order: '+plan.steps.map((step,i)=>(i+1)+'. '+step.text).join(' ')+' No workspace action ran in this example.',call);},
    async upload({file},call){await pause(400,call.signal);log('upload · '+file.size+' bytes');return {id:crypto.randomUUID(),name:file.name,size:file.size,mimeType:file.type||'application/octet-stream'};},
    async voice(request,call){
      const {command}=request;log('voice · '+command+' · no microphone in this example');
      if(command==='start')voiceCall=call;
      if(command==='context'){
        log('voice context · files '+request.context.files.length+' · plan '+!!request.context.plan);
        if(request.context.plan)call.emit({type:'plan',plan:{id:crypto.randomUUID(),revision:1,title:'Review the spoken request',steps:[{id:'scope',text:'Confirm the audience and search criteria.'},{id:'find',text:'Find matching records in this workspace.'},{id:'review',text:'Show the results for your review.'}],scope:{pageId:call.context.pageId}}});
        call.emit({type:'voice-state',state:'listening'});return {acknowledged:true};
      }
      call.emit({type:'voice-state',state:command==='start'||command==='unmute'?'listening':command==='mute'?'muted':'ended'});
      if(command==='end')voiceCall=null;
      return {acknowledged:true};
    },
    async action({name,data},call){
      log('action · '+name);await pause(180,call.signal);
      if(name.startsWith('memory.')){
        if(name!=='memory.list'){
          if(data.revision!==memory.revision)throw Error('Memory revision changed');
          if(name==='memory.save'){const previous=memory.items.find(i=>i.id===data.item.id);const item={...previous,...data.item,id:data.item.id||crypto.randomUUID(),updatedAt:new Date().toISOString(),paused:previous?.paused||false,source:data.item.source||previous?.source||'Saved in the local example',editor:'Example user'};memory.items=memory.items.filter(i=>i.id!==item.id).concat(item);}
          if(name==='memory.change'){if(data.action==='delete')memory.items=memory.items.filter(i=>i.id!==data.id);else if(data.action==='pause')memory.items=memory.items.map(i=>i.id===data.id?{...i,paused:!i.paused}:i);}
          if(name==='memory.personal')memory.personalEnabled=data.enabled;
          if(name==='memory.policy')memory.policy=data.policy;
          memory.revision++;
        }return structuredClone(memory);
      }
      if(name==='response.feedback')return {saved:true};
      await answer('The example received the '+name+' action. Supply a QA handler for this action to make it affect your workspace.',call);return {outcome:'Example action received.'};
    }
  };return provider;
}
