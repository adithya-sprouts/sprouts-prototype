// A restored tab may require a user gesture to resume its audio context.
function resumeCallAudio(){
  if(typeof studio==='undefined' || !studio.session || studio.session.phase==='wrap')return;
  if(!cueAudio || cueAudio.state!=='running')preparePickupCue();
}
document.addEventListener('pointerdown',resumeCallAudio,{capture:true});
document.addEventListener('keydown',resumeCallAudio,{capture:true});
