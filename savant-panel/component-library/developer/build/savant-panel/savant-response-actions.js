/* Local prototype feedback. Retry repeats the answer presentation, never a CRM action. */
(()=>{
 'use strict';
 const icons={copy:SavantLucide.copy,check:SavantLucide.check,up:SavantLucide['thumbs-up'],down:SavantLucide['thumbs-down'],retry:SavantLucide['refresh-cw']};
 const labels={copy:'Copy response',up:'Good response',down:'Bad response',retry:'Retry response'};
 const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 let live;
 const isLatest=(chat,message)=>!!message&&window.SavantChat?.getCurrent()?.id===chat?.id&&window.SavantChat?.getCurrent()?.messages.at(-1)?.id===message.id;
 function announce(text){live.textContent='';requestAnimationFrame(()=>{live.textContent=text;});}
 function pulse(button,rotate=false){const icon=button.querySelector('svg');if(!icon)return;icon.getAnimations().forEach(a=>a.cancel());if(reducedMotion())return;icon.animate(rotate?[{transform:'rotate(0)'},{transform:'rotate(360deg)'}]:[{transform:'scale(1)'},{transform:'scale(.82)',offset:.2},{transform:'scale(1.18) rotate(-8deg)',offset:.55},{transform:'scale(1)'}],{duration:rotate?420:330,easing:'cubic-bezier(.22,1,.36,1)'});}
 function render(){
  const chat=window.SavantChat?.getCurrent();if(!chat)return;
  document.querySelectorAll('.topbar-message[data-role="assistant"]').forEach(row=>{
   const message=chat.messages.find(m=>m.id===row.dataset.messageId);
   if(!isLatest(chat,message)){
    row.querySelectorAll('.savant-response-actions,.panel-reply-action,.savant-response-copy-fallback').forEach(node=>node.remove());
    return;
   }
   if(row.querySelector('.savant-response-actions'))return;
   const bar=document.createElement('div');bar.className='savant-response-actions';bar.setAttribute('role','group');bar.setAttribute('aria-label','Response actions');
   for(const action of ['copy','up','down','retry']){const b=document.createElement('button');b.type='button';b.dataset.responseAction=action;b.setAttribute('aria-label',labels[action]);b.dataset.tooltip=labels[action];b.innerHTML=icons[action];if(action==='up'||action==='down')b.setAttribute('aria-pressed',String(message.feedback===action));bar.append(b);}
   const reply=row.querySelector('.panel-reply-action');if(reply)bar.append(reply);
   const answer=row.querySelector(':scope > p');if(answer)answer.after(bar);else row.append(bar);
  });
 }
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-response-action]');if(!button)return;
  const row=button.closest('[data-message-id]'),chat=window.SavantChat?.getCurrent(),message=chat?.messages.find(m=>m.id===row.dataset.messageId);if(row?.isConnected===false||!isLatest(chat,message))return;
  const action=button.dataset.responseAction;
  if(action==='up'||action==='down'){
   message.feedback=message.feedback===action?null:action;
   row.querySelectorAll('[data-response-action="up"],[data-response-action="down"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.responseAction===message.feedback)));
   pulse(button);announce(message.feedback?'Feedback saved':'Feedback removed');return;
  }
  if(action==='copy'){
   const text=window.SavantStudio?.presentation?.(message)?.text||message.text||'';
   try{await navigator.clipboard.writeText(text);if(!button.isConnected||!isLatest(chat,message))return;button.innerHTML=icons.check;button.dataset.tooltip='Copied';pulse(button);announce('Response copied');setTimeout(()=>{if(button.isConnected){button.innerHTML=icons.copy;button.dataset.tooltip=labels.copy;}},1400);}
   catch{if(!button.isConnected||!isLatest(chat,message))return;let field=row.querySelector('.savant-response-copy-fallback');if(!field){field=document.createElement('textarea');field.className='savant-response-copy-fallback';field.readOnly=true;field.setAttribute('aria-label','Response text to copy');row.append(field);}field.value=text;field.focus();field.select();announce('Select and copy the response text');}return;
  }
  if(window.SavantActivity?.isStreaming()||document.querySelector('#topbar-frame')?.dataset.workState==='working'){announce('Wait for the current response to finish');return;}
  pulse(button,true);announce('Replaying response');
  // The preview has no model backend. Replaying does not repeat enrichment/save side effects.
  if(row.querySelector(':scope > p')&&message.text)await window.SavantActivity?.stream(message.id,message.text);
  else {const content=row.querySelector('[data-studio-widget]');if(!reducedMotion())content?.animate([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'cubic-bezier(.22,1,.36,1)'});}
 });
 // Reply selections are snapshots of one completed paragraph, never a live
 // Selection object that could drift to another message during a render.
 let selectionAction=null,selectionReply=null,selectionFrame=0,selecting=false,selectionMotion=null,sourceMotion=null,sourcePane=null;
 const inputHost=()=>document.getElementById('input-component');
 function clearSelectionAction(){
  cancelAnimationFrame(selectionFrame);selectionFrame=0;selectionReply=null;
  selectionMotion?.cancel();selectionMotion=null;
  if(selectionAction){selectionAction.hidden=true;selectionAction.style.removeProperty('left');selectionAction.style.removeProperty('top');}
 }
 function stopReplyMotion(){
  clearSelectionAction();sourceMotion?.cancel();sourceMotion=null;
  if(sourcePane){sourcePane.scrollTo({top:sourcePane.scrollTop,behavior:'instant'});sourcePane=null;}
 }
 function selectionSnapshot(){
  if(location.hash!=='#panel'||document.hidden)return null;
  const active=document.activeElement;if(active&&active!==selectionAction&&active.closest?.('input,textarea,select,[contenteditable]'))return null;
  const selected=window.getSelection?.();if(!selected||selected.isCollapsed||selected.rangeCount!==1)return null;
  const text=selected.toString().trim();if(!text)return null;
  const element=node=>node?.nodeType===1?node:node?.parentElement;
  const anchorElement=element(selected.anchorNode),focusElement=element(selected.focusNode);
  const pane=document.getElementById('topbar-conversation'),range=selected.getRangeAt(0);
  let paragraph=anchorElement?.closest('p');
  if(!paragraph||focusElement?.closest('p')!==paragraph){
   // Triple-click can end on the scroll pane rather than inside the text.
   // Bound it by the actual range: exactly one message may intersect, its
   // direct paragraph must intersect, and all selected text must match it.
   const anchorInside=!!pane?.contains(anchorElement),focusInside=!!pane?.contains(focusElement);
   if(!anchorInside&&!focusInside)return null;
   // WebKit may extend a whole-paragraph selection to an empty paragraph
   // outside the scroller. Only its zero boundary is eligible; the range
   // and exact-text checks below still require one real assistant answer.
   const emptyBoundary=(node,offset)=>offset===0&&node?.nodeType===1&&node.matches('p:empty');
   if(!anchorInside&&!emptyBoundary(selected.anchorNode,selected.anchorOffset))return null;
   if(!focusInside&&!emptyBoundary(selected.focusNode,selected.focusOffset))return null;
   const touched=[...pane.querySelectorAll('[data-message-id]')].filter(node=>range.intersectsNode(node));
   if(touched.length!==1||!touched[0].matches('.topbar-message[data-role="assistant"]'))return null;
   const whole=touched[0].querySelector(':scope > p');
   if(!whole||!range.intersectsNode(whole)||text!==whole.textContent.trim())return null;
   paragraph=whole;
  }
  const row=paragraph.parentElement;
  if(!row?.matches('.topbar-message[data-role="assistant"]')||!pane?.contains(row)||!row.getClientRects().length||row.inert||row.matches('.studio-message-streaming,.studio-message-settling'))return null;
  const chat=window.SavantChat?.getCurrent(),message=chat?.messages.find(item=>item.id===row.dataset.messageId);
  if(!message||message.role!=='assistant')return null;
  const rect=range.getBoundingClientRect(),bounds=pane.getBoundingClientRect();
  if(!rect.width||!rect.height||rect.bottom<=bounds.top||rect.top>=bounds.bottom)return null;
  return {chatId:chat.id,id:message.id,text,rect,bounds};
 }
 function showSelectionAction(){
  selectionFrame=0;if(selecting)return;
  if(document.activeElement===selectionAction&&selectionReply)return;
  const next=selectionSnapshot();if(!next){clearSelectionAction();return;}
  const wasHidden=selectionAction.hidden;selectionReply=next;selectionAction.hidden=false;
  const width=selectionAction.offsetWidth,height=selectionAction.offsetHeight;
  const left=Math.max(8,next.bounds.left,Math.min(next.rect.left,next.bounds.right-width,window.innerWidth-width-8));
  const above=next.rect.top-height-6,top=above>=next.bounds.top?above:Math.min(next.rect.bottom+6,next.bounds.bottom-height);
  selectionAction.style.left=left+'px';selectionAction.style.top=Math.max(8,top)+'px';
  if(wasHidden)selectionMotion=selectionAction.animate?.([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:160,easing:'cubic-bezier(.16,1,.3,1)'});
 }
 function scheduleSelectionAction(){cancelAnimationFrame(selectionFrame);selectionFrame=requestAnimationFrame(showSelectionAction);}
 function askAboutSelection(){
  const reply=selectionReply,chat=window.SavantChat?.getCurrent();
  if(!reply||chat?.id!==reply.chatId||!chat.messages.some(message=>message.id===reply.id)||location.hash!=='#panel'||document.hidden){clearSelectionAction();return;}
  clearSelectionAction();window.getSelection?.()?.removeAllRanges();
  inputHost()?.dispatchEvent(new CustomEvent('savant-reply',{detail:{id:reply.id,text:reply.text}}));
 }
 function jumpToReplySource(button){
  const pane=document.getElementById('topbar-conversation'),chat=window.SavantChat?.getCurrent();
  if(!pane?.contains(button)||!chat?.messages.some(message=>message.id===button.dataset.replySource))return;
  const row=[...pane.querySelectorAll('[data-message-id]')].find(node=>node.dataset.messageId===button.dataset.replySource);
  if(!row||!row.getClientRects().length){announce('The original message is no longer visible');return;}
  clearSelectionAction();sourceMotion?.cancel();
  const bounds=pane.getBoundingClientRect(),rect=row.getBoundingClientRect(),scale=bounds.width/(pane.offsetWidth||bounds.width)||1;
  const top=pane.scrollTop+(rect.top-bounds.top)/scale-Math.max(0,(pane.clientHeight-rect.height/scale)/2);
  sourcePane=pane;pane.scrollTo({top:Math.max(0,top),behavior:'smooth'});
  row.tabIndex=-1;row.focus({preventScroll:true});
  const tint=getComputedStyle(row).getPropertyValue('--sv-accent-soft').trim()||'#EBF1FE';
  sourceMotion=row.animate([{backgroundColor:tint},{backgroundColor:tint,offset:.35},{backgroundColor:'transparent'}],{duration:1200,easing:'ease-out'});
  const highlight=sourceMotion;highlight.onfinish=()=>{if(sourceMotion===highlight){sourceMotion=null;sourcePane=null;}};
  announce('Quoted message');
 }
 function initReplyInteractions(){
  selectionAction=document.createElement('button');selectionAction.type='button';selectionAction.className='savant-selection-reply';selectionAction.hidden=true;
  selectionAction.innerHTML=SavantLucide.reply+'<span>Ask about this</span>';
  selectionAction.setAttribute('aria-keyshortcuts','Alt+Enter');selectionAction.title='Ask about this (Alt+Enter)';document.body.append(selectionAction);
  selectionAction.addEventListener('pointerdown',event=>event.preventDefault());
  selectionAction.addEventListener('click',askAboutSelection);
  document.addEventListener('selectionchange',scheduleSelectionAction);
  document.addEventListener('pointerdown',event=>{if(selectionAction.contains(event.target))return;selecting=true;clearSelectionAction();});
  document.addEventListener('pointerup',()=>{selecting=false;scheduleSelectionAction();});
  document.addEventListener('pointercancel',()=>{selecting=false;clearSelectionAction();});
  document.addEventListener('keydown',event=>{
   if(event.key==='Escape'){const focused=document.activeElement===selectionAction;clearSelectionAction();if(focused)inputHost()?.querySelector('#input-message')?.focus();}
   if(event.key==='Enter'&&event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.repeat&&!event.isComposing){
    const next=selectionSnapshot();if(next){selectionReply=next;event.preventDefault();askAboutSelection();}
   }
  });
  document.addEventListener('click',event=>{const quote=event.target.closest('[data-reply-source]');if(quote)jumpToReplySource(quote);});
  document.addEventListener('scroll',clearSelectionAction,true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReplyMotion();});
  document.addEventListener('savant-spatial-change',stopReplyMotion);
  document.addEventListener('savant-stream-start',clearSelectionAction);
  document.getElementById('topbar-component')?.addEventListener('savant-before-render',stopReplyMotion);
  window.addEventListener('resize',clearSelectionAction);window.addEventListener('pagehide',stopReplyMotion);window.addEventListener('hashchange',stopReplyMotion);
 }

 function init(){live=document.createElement('span');live.className='studio-visually-hidden';live.setAttribute('role','status');document.body.append(live);initReplyInteractions();document.getElementById('topbar-component')?.addEventListener('savant-chat-render',render);document.addEventListener('savant-stream-settled',render);render();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
