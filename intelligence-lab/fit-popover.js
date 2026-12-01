/* Header fit uses the same score and popover as the originating Prospects record. */
(() => {
  if(window.accountSurface?.mode('icp')==='band')return;
  const host=window.parent!==window?window.parent:null;
  const open=button=>host?.openAccountFitPopover?.(document.querySelector('.identity h1')?.textContent.trim(),button);
  document.addEventListener('pointerover',event=>{const button=event.target.closest('.identity-fit');if(button&&!button.contains(event.relatedTarget))open(button);});
  document.addEventListener('click',event=>{const button=event.target.closest('.identity-fit');if(button){event.stopPropagation();open(button);}else host?.closeAccountFitPopover?.();});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&host?.document.querySelector('#account-fit-popover')){event.preventDefault();event.stopImmediatePropagation();host.closeAccountFitPopover();}
    if(event.key==='Tab'&&!event.shiftKey&&event.target.matches('.identity-fit')){
      const first=host?.document.querySelector('#account-fit-popover button');if(first){event.preventDefault();first.focus();}
    }
  },true);
  const bound=new WeakSet();
  const bindFrames=()=>document.querySelectorAll('iframe#native-people').forEach(frame=>{
    if(bound.has(frame))return;bound.add(frame);
    const attach=()=>{const doc=frame.contentDocument;if(!doc)return;doc.addEventListener('pointerdown',()=>host?.closeAccountFitPopover?.(),true);doc.addEventListener('scroll',()=>host?.closeAccountFitPopover?.(),true);};
    frame.addEventListener('load',attach);attach();
  });
  if(document.body)new MutationObserver(bindFrames).observe(document.body,{childList:true,subtree:true});bindFrames();
  window.addEventListener('scroll',()=>host?.closeAccountFitPopover?.(),{passive:true});
  window.addEventListener('resize',()=>host?.closeAccountFitPopover?.());
  window.addEventListener('pagehide',()=>host?.closeAccountFitPopover?.());
})();
