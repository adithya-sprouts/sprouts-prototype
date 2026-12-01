/* Adapt shared spatial controls to the actual host viewport without cloning the panel. */
(() => {
  if(new URLSearchParams(location.search).get('host')!=='clean'||parent===window)return;
  const shell=parent.SavantNativeShell;if(!shell)return;
  document.documentElement.dataset.nativeHost='true';
  const spatial=window.SavantSpatial,frame=document.querySelector('#topbar-frame');
  if(spatial){
    for(const name of ['float','full','dock','minimize','restore']){
      const original=spatial[name];spatial[name]=function(...args){const value=original.apply(this,args);const next=spatial.getState();shell.layout({mode:next.mode,dock:next.dock});return value;};
    }
  }
  document.addEventListener('savant-spatial-change',event=>{const state=event.detail;if(state)shell.layout({mode:state.mode,dock:state.dock});});
  let portalQueued=false;
  function updatePortal(){
    portalQueued=false;
    const modal=!!document.querySelector('dialog[open]');
    const popup=shell.getState().mode==='floating'&&[...document.querySelectorAll('#topbar-popup,#topbar-position-menu,#input-add-menu,.input-slash-menu,.entity-popover')].some(node=>!node.hidden&&getComputedStyle(node).display!=='none');
    shell.portal(modal?'modal':popup?'popup':'');
  }
  const observer=new MutationObserver(()=>{if(!portalQueued){portalQueued=true;queueMicrotask(updatePortal);}});
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']});
  if(frame)new ResizeObserver(()=>shell.contentSize(frame.getBoundingClientRect().height)).observe(frame);
  document.addEventListener('savant-native-visibility',event=>{if(event.detail?.visible===false){window.SavantInlineVoice?.end(true);window.SavantComposer?.closePreview({restoreFocus:false});window.SavantMemory?.close();(document.activeElement instanceof HTMLElement?document.activeElement:document.body).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));}});
  let drag=null;const grip=document.querySelector('.studio-spatial-grip');
  grip?.addEventListener('pointerdown',event=>{if(shell.getState().mode!=='floating'||event.button!==0)return;event.preventDefault();event.stopImmediatePropagation();drag={x:event.screenX,y:event.screenY};grip.setPointerCapture(event.pointerId);},true);
  grip?.addEventListener('pointermove',event=>{if(!drag)return;event.preventDefault();event.stopImmediatePropagation();shell.move(event.screenX-drag.x,event.screenY-drag.y);drag={x:event.screenX,y:event.screenY};},true);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])grip?.addEventListener(type,event=>{if(!drag)return;drag=null;event.stopImmediatePropagation();},true);
  grip?.addEventListener('keydown',event=>{if(shell.getState().mode!=='floating'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();event.stopImmediatePropagation();const step=event.shiftKey?32:16;shell.move(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0,event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0);},true);
  document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();event.stopImmediatePropagation();shell.close();}},true);
  shell.theme();updatePortal();
})();
