/* Local voice-session choreography. No microphone, network or audio permissions. */
(function(root,factory){const create=factory();if(typeof module==='object'&&module.exports)module.exports={createVoiceSession:create};else root.SavantVoiceSession={create};})(typeof window==='object'?window:globalThis,()=>{
  'use strict';
  const turns=[
    {user:'Can you help me find the right people?',reply:'Yes. Tell me the role, industry, and location you have in mind. We can build the search together.'},
    {user:'Find VP-and-above contacts at AI companies in the Bay Area.',reply:'Got it: VP-and-above contacts at AI companies in the Bay Area. You can switch to typing to refine the search, or turn on Plan first before your next request.'}
  ];
  return function createVoiceSession(options={}){
    const later=options.setTimeout||setTimeout,clear=options.clearTimeout||clearTimeout;
    let active=false,phase='ended',muted=false,typing=false,busy=false,turn=0,transcript='',disposed=false;
    let captureTimer=0,replyTimer=0,speechTimer=0,generation=0,captureGeneration=0;
    const getState=()=>({active,phase,muted,typing,turn,transcript});
    const emit=()=>options.onChange?.(getState());
    const clearCapture=()=>{captureGeneration++;clear(captureTimer);captureTimer=0;};
    const cancelPartial=()=>{clearCapture();if(transcript){options.onTranscript?.('',{final:false,cancelled:true,turn});transcript='';}};
    function rest(){phase=typing?'typing':muted?'muted':'listening';emit();if(!typing&&!muted&&!busy)scheduleCapture();}
    function scheduleCapture(){
      if(!active||disposed||typing||muted||busy||replyTimer||speechTimer||captureTimer||turn>=turns.length)return;
      const token=generation,own=++captureGeneration;let count=0;
      const words=turns[turn].user.split(' ');
      function reveal(){
        captureTimer=0;if(token!==generation||own!==captureGeneration||!active||typing||muted||busy)return;
        transcript=words.slice(0,++count).join(' ');options.onTranscript?.(transcript,{final:false,turn});
        if(count<words.length){captureTimer=later(reveal,260);return;}
        const completed=turn,captured=transcript;transcript='';turn++;phase='thinking';options.onTranscript?.(captured,{final:true,turn:completed});
        if(!active||token!==generation)return;
        replyTimer=later(()=>{replyTimer=0;if(!active||token!==generation)return;options.onReply?.(turns[completed].reply,{turn:completed});if(!busy)startSpeaking();},900);emit();
      }
      captureTimer=later(reveal,1500);
    }
    function startSpeaking(){
      if(!active)return;clear(speechTimer);phase=typing?'typing':muted?'muted':'speaking';emit();
      const token=generation;speechTimer=later(()=>{speechTimer=0;if(active&&token===generation)rest();},2600);
    }
    function end(){if(!active)return;generation++;cancelPartial();clear(replyTimer);clear(speechTimer);replyTimer=speechTimer=0;active=false;busy=false;muted=false;typing=false;phase='ended';emit();}
    function start(){if(disposed||active)return;generation++;active=true;muted=typing=busy=false;turn=0;transcript='';rest();}
    function mute(){if(!active)return;muted=!muted;cancelPartial();if(!typing&&!busy&&!replyTimer&&!speechTimer)rest();else emit();}
    function type(){if(!active)return;typing=true;cancelPartial();phase='typing';emit();}
    function resume(){if(!active)return;typing=false;if(busy||replyTimer){phase='thinking';emit();}else if(speechTimer){phase=muted?'muted':'speaking';emit();}else rest();}
    function interrupt(){if(!active)return;generation++;cancelPartial();clear(replyTimer);clear(speechTimer);replyTimer=speechTimer=0;busy=false;rest();}
    function setBusy(next){
      next=!!next;if(!active||busy===next)return;busy=next;
      if(next){cancelPartial();clear(speechTimer);speechTimer=0;if(!typing)phase='thinking';emit();}
      else if(!replyTimer)startSpeaking();
    }
    return{start,end,mute,type,resume,interrupt,setBusy,getState,dispose(){end();disposed=true;}};
  };
});
