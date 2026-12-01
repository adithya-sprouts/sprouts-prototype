/* Structured compatibility for product actions that predate the isolated panel.
   Reuses canonical decision, question and follow-up anatomy; never mounts old UI. */
(() => {
 const host=parent.SavantWorkspaceHost;if(!host)return;
 const configs=new Map();let working=false;
 const api=()=>window.SavantChat,current=()=>api().getCurrent();
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=name=>window.SavantLucide?.[name]||'';
 function stop(options={}){if(options.cancelled){let changed=false;for(const m of current()?.messages||[]){if(m.widget?.type?.startsWith('workspace-')&&m.widget.status==='pending'){m.widget.status='superseded';m.widget.outcome='Stopped. Your current workspace is preserved.';changed=true;}}if(changed)api().render();}if(working){working=false;api().setWorking(false);window.SavantActivity?.cancel();}}
 function add(message){return api().append({id:crypto.randomUUID(),role:'assistant',...message});}
 function receive({kind,data={},chatId}){
  if(chatId&&chatId!==current()?.id)return;
  if(kind==='removeQuestion'){const m=current().messages.find(m=>m.widget?.configId===data.id);if(m){m.widget.status='resolved';m.widget.outcome='Completed';api().render();}return;}
  if(kind==='focusQuestion'){const m=current().messages.find(m=>m.widget?.configId===data.id);document.querySelector(`[data-studio-widget="${m?.id}"] input`)?.focus();return;}
  if(kind==='user'){add({role:'user',text:data.text});return;}
  if(kind==='activity'){working=true;api().setWorking(true,data.steps?.[0]||'Working…');window.SavantActivity?.start({label:data.steps?.[0],steps:data.steps});return;}
  if(kind==='finish'){stop();return;}
  if(kind==='assistant'){
   stop();const items=data.actions?.length?data.actions:data.followups||[];
   add({text:data.text,widget:items.length?{type:'followups',status:'pending',items}:undefined});return;
  }
  if(kind==='suggestions'){
   const last=current().messages.filter(m=>m.role==='assistant').at(-1);if(!last||!data.items?.length)return;
   if(!last.widget||last.widget.type==='followups'){last.widget={type:'followups',status:'pending',items:data.items};api().render();}return;
  }
  if(kind==='retire'){for(const m of current().messages)if(m.widget?.type==='workspace-question')m.widget.status='superseded';return;}
  if(kind==='progress'){if(data.done)stop();else if(!working){working=true;api().setWorking(true,data.title);window.SavantActivity?.start({label:data.title,steps:data.steps});}else window.SavantActivity?.phase(data.steps?.[data.index]||data.title);}
  if(['question','progress','sourceReview'].includes(kind)){
   const id=data.id||'workspace-'+crypto.randomUUID();configs.set(id,{...data,chatId:current().id});
   const widget={type:'workspace-'+kind,status:data.done?'resolved':'pending',outcome:data.done?(data.title+' · complete'):undefined,title:data.question||data.title||'Review contacts',configId:id};
   const message=current().messages.find(m=>m.widget?.configId===id);
   if(message)api().updateMessage(message.id,{widget});else add({text:'',widget});
  }
 }
 function widgetHTML(w,message){
  if(!w.type?.startsWith('workspace-'))return null;
  const c=configs.get(w.configId);if(!c)return '';
  if(w.status!=='pending')return `<div class="studio-settled">${icon('check')}<span>${esc(w.outcome||'Completed')}</span></div>`;
  const header=`<div class="studio-decision-heading"><span class="studio-decision-glyph">${icon(w.type==='workspace-progress'?'monitor':'lightbulb')}</span><h3>${esc(w.title)}</h3></div>`;
  const button=(action,label,primary=false)=>`<button type="button" class="studio-action${primary?' is-primary':''}" data-workspace-action="${action}">${esc(label)}</button>`;
  if(w.type==='workspace-question')return `<section class="studio-decision is-question">${header}<form data-workspace-form="${esc(w.configId)}"><div class="workspace-options">${(c.options||[]).map((o,i)=>`<label class="workspace-option"><input type="radio" name="choice" value="${i}"><span>${esc(o.label)}</span></label>`).join('')}</div><label class="studio-field"><input name="custom" type="text" placeholder="${esc(c.customPlaceholder||'Or describe what you need…')}" autocomplete="off" aria-label="Your answer"></label><div class="studio-widget-actions">${button('skip',c.skipLabel||'Skip')}<button type="submit" class="studio-action is-primary">${esc(c.continueLabel||'Continue')}</button></div></form></section>`;
  if(w.type==='workspace-progress')return `<div class="studio-widget-actions">${c.onPause?button(c.paused?'resume':'pause',c.paused?'Resume':'Pause'):''}${c.onStop?button('stop','Stop'):''}</div>`;
  return `<section class="studio-decision">${header}<div class="workspace-options">${(c.contacts||[]).map((p,i)=>`<label class="workspace-option"><input type="checkbox" data-workspace-contact="${i}" ${p.selected?'checked':''}><span>${esc(p.name)}<small>${esc(p.title)} · ${esc(p.company)}</small></span></label>`).join('')}</div><div class="studio-widget-actions">${button('refine','Refine')}${button('stop','Stop')}${button('review','Review selected',true)}</div></section>`;
 }
 function target(element){const slot=element.closest('[data-studio-widget]'),m=current().messages.find(m=>m.id===slot?.dataset.studioWidget),c=configs.get(m?.widget?.configId);return c&&c.chatId===current().id&&m.widget.status==='pending'?{m,c,slot}:null;}
 function settle(ctx,outcome){ctx.m.widget.status='resolved';ctx.m.widget.outcome=outcome;api().render();}
 document.addEventListener('submit',event=>{const form=event.target.closest('[data-workspace-form]');if(!form)return;event.preventDefault();const ctx=target(form);if(!ctx)return;const selected=form.querySelector('input:checked'),custom=form.elements.custom.value.trim();const value=custom||(selected?ctx.c.options[Number(selected.value)].value:'');if(!value){form.elements.custom.focus();return;}settle(ctx,custom||ctx.c.options[Number(selected.value)].label);ctx.c.onAnswer?.(value);});
 document.addEventListener('click',event=>{const b=event.target.closest('[data-workspace-action]');if(!b)return;const ctx=target(b);if(!ctx)return;event.preventDefault();const action=b.dataset.workspaceAction;if(['skip','stop'].includes(action))settle(ctx,action==='skip'?'Skipped':'Stopped');ctx.c[({skip:'onSkip',pause:'onPause',resume:'onResume',stop:'onStop',review:'onReview',refine:'onRefine'})[action]]?.();});
 document.addEventListener('change',event=>{const ctx=target(event.target);if(!ctx)return;if(event.target.matches('[data-workspace-contact]'))ctx.c.onToggle?.(ctx.c.contacts[Number(event.target.dataset.workspaceContact)].id,event.target.checked);else if(event.target.name==='choice'&&ctx.c.autoAdvance!==false)event.target.closest('form').requestSubmit();});
 window.SavantHostMessages={receive,widgetHTML,stop};host.ready?.();
})();
