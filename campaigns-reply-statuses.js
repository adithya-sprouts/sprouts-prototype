/* One browser-local reply-status catalog shared by Campaigns and Inbox. */
(() => {
  'use strict';
  const M=window.SproutsCampaignReview;
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=name=>typeof ic==='function'?ic(name,'ic sm'):'';
  const memory=new Map();
  const workspace=()=>window.WorkspaceFlow?.active?.()?.id||'default';
  const storageKey=()=> 'sprouts.reply-statuses.v1.'+encodeURIComponent(workspace());
  function data(){const key=storageKey();if(!memory.has(key)){let d;try{d=JSON.parse(localStorage.getItem(key));}catch{}memory.set(key,d&&Array.isArray(d.custom)&&d.assignments?d:{version:1,custom:[],assignments:{}});}return memory.get(key);}
  function save(){try{localStorage.setItem(storageKey(),JSON.stringify(data()));return true;}catch{return false;}}
  const catalog=()=>[...M.standardStatuses,...data().custom];
  const find=id=>catalog().find(s=>s.id===M.statusId(id)||s.name===id)||{id:'needs-review',name:'Needs review',group:'Review'};
  function badge(id){const s=find(id);return `<span class="cp-reply-badge" data-group="${E(s.group)}">${E(s.name)}</span>`;}
  function assignment(person){return data().assignments[M.contactKey(person)];}
  function ensure(person,channel,campaignId,text,legacy){
    const key=M.contactKey(person),existing=data().assignments[key];
    if(existing){existing.contexts||=[{campaignId:existing.campaignId,channel:existing.channel}];if(campaignId&&!existing.contexts.some(x=>x.campaignId===campaignId&&x.channel===channel)){existing.contexts.push({campaignId,channel});existing.campaignId||=campaignId;save();}return existing;}
    if(!text&&!legacy)return null;
    const id=text?M.classify(text,data().custom):M.statusId(legacy);
    const at=new Date().toISOString();
    const entry={status:id,channel,campaignId,contexts:[{campaignId,channel}],name:person.name,company:person.company,at,actor:'AI',history:[{status:id,name:find(id).name,actor:'AI',at}]};
    data().assignments[key]=entry;save();return entry;
  }
  function set(person,id,{channel='Email',campaignId=null,actor='Dharam Chauhan'}={}){
    const status=find(id);if(status.id==='needs-review'&&id!=='needs-review')return false;
    const key=M.contactKey(person),previous=data().assignments[key],before=previous?M.clone(previous):null,at=new Date().toISOString();
    data().assignments[key]={...previous,status:status.id,channel:previous?.channel||channel,campaignId:campaignId||previous?.campaignId,name:person.name,company:person.company,actor,at,contexts:[...(previous?.contexts||[]),...((previous?.contexts||[]).some(x=>x.campaignId===campaignId&&x.channel===channel)?[]:[{campaignId,channel}])],history:[...(previous?.history||[]),{status:status.id,name:status.name,actor,at}]};
    if(!save()){if(before)data().assignments[key]=before;else delete data().assignments[key];return false;}
    return true;
  }
  function options(current,{custom=true,all=false}={}){return `${all?'<option value="all" '+(current==='all'?'selected':'')+'>All reply statuses</option>':'<option value="needs-review">Needs review</option>'}${M.groups.map(group=>`<optgroup label="${group}">${catalog().filter(s=>s.group===group).map(s=>`<option value="${E(s.id)}" ${s.id===current?'selected':''}>${E(s.name)}</option>`).join('')}</optgroup>`).join('')}${all?'<option value="needs-review" '+(current==='needs-review'?'selected':'')+'>Needs review</option>':''}${custom?'<option value="custom">Custom…</option>':''}`;}
  function selector(person,attrs='',value){const current=value||assignment(person)?.status||'unassigned';return `<select class="cp-input cp-reply-select" aria-label="Reply status for ${E(person.name)}" ${attrs}>${current==='unassigned'?'<option value="unassigned" selected>No reply</option>':''}${options(current)}</select>`;}
  function timeline(person){
    const current=assignment(person),history=current?.history||[];
    if(!history.length)return '';
    const earlier=history.slice(0,-1).reverse();
    return `<section class="cp-reply-timeline" aria-label="Reply status"><div class="cp-reply-current"><h3>Reply status</h3>${badge(current.status)}</div>${earlier.length?`<details class="cp-reply-history"><summary><span class="cp-history-show">View status history</span><span class="cp-history-hide">Hide status history</span>${icon('chevD')}</summary><ol aria-label="Previous reply statuses">${earlier.map(event=>`<li>${icon(event.actor==='AI'?'sparkle':'user')}<div><strong>Status set to ${E(event.name||find(event.status).name)}</strong><small>${E(event.actor)} · ${E(new Date(event.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}</small></div></li>`).join('')}</ol></details>`:''}</section>`;
  }
  function renderSettings(){return `<div class="cp-stack cp-reply-settings"><header class="cp-account-heading"><div><h2>Reply statuses</h2><p>Group replies by intent across your campaigns and inbox.</p></div><button type="button" class="btn primary sm" data-reply-create>${icon('plus')} Custom</button></header><section class="cp-reply-catalog"><div class="cp-reply-catalog-head"><span>Status</span><span>Group</span><span>Type</span><span></span></div>${catalog().map(s=>`<div class="cp-reply-catalog-row">${badge(s.id)}<span>${E(s.group)}</span><small>${s.standard?'Standard':'Custom'}</small><div>${s.standard?`<span class="cp-reply-lock" title="Standard statuses cannot be changed">${icon('lock')}</span>`:`<button type="button" class="cp-icon" data-reply-edit="${E(s.id)}" aria-label="Edit ${E(s.name)}">${icon('edit')}</button><button type="button" class="cp-icon" data-reply-delete="${E(s.id)}" aria-label="Delete ${E(s.name)}">${icon('trash')}</button>`}</div></div>`).join('')}</section><p class="cp-sub">Standard statuses stay fixed. ${data().custom.length} of 10 custom statuses used.</p></div>`;}
  function refresh(){window.dispatchEvent(new CustomEvent('sprouts-reply-status-update'));}
  function openForm(existing=null,onSaved){
    if(!existing&&data().custom.length>=10){showLimit();return;}
    const origin=document.activeElement,d=document.createElement('dialog');d.className='cp-reply-dialog';d.setAttribute('aria-labelledby','replyStatusTitle');
    d.innerHTML=`<form novalidate><header><h2 id="replyStatusTitle">${existing?'Edit':'Create'} reply status</h2><button type="button" class="cp-icon" data-reply-close aria-label="Close">${icon('x')}</button></header><div class="cp-stack"><label class="cp-field">Status name<input class="cp-input" name="statusName" maxlength="40" placeholder="e.g. Partnership interest" value="${E(existing?.name)}" required></label><label class="cp-field">Group<select class="cp-input" name="group">${M.groups.map(g=>`<option ${g===existing?.group?'selected':''}>${g}</option>`).join('')}</select></label><label class="cp-field">AI instructions<textarea class="cp-input" name="instructions" rows="4" maxlength="1000" placeholder="Describe the sentiment, keywords or example phrases, e.g. wants to partner, reseller, white-label" required>${E(existing?.instructions)}</textarea></label><p class="cp-sub">Use these instructions to tag matching replies.</p><p class="cp-error" role="alert" data-reply-error></p></div><footer><button type="button" class="btn ghost sm" data-reply-close>Cancel</button><button type="submit" class="btn primary sm">${existing?'Save changes':'Create status'}</button></footer></form>`;
    document.body.append(d);d.addEventListener('close',()=>{d.remove();if(origin?.isConnected)origin.focus();},{once:true});d.querySelectorAll('[data-reply-close]').forEach(b=>b.onclick=()=>d.close());
    d.querySelector('form').onsubmit=event=>{event.preventDefault();const f=event.currentTarget,record={id:existing?.id,name:f.elements.statusName.value.trim(),group:f.elements.group.value,instructions:f.elements.instructions.value.trim()},error=M.validateStatus(record,data().custom);if(error){d.querySelector('[data-reply-error]').textContent=error;return;}
      const before=M.clone(data().custom);record.id||='reply-'+Date.now().toString(36);data().custom=existing?data().custom.map(s=>s.id===existing.id?record:s):[...data().custom,record];
      if(!save()){data().custom=before;d.querySelector('[data-reply-error]').textContent='Could not save. Try again.';return;}d.close();onSaved?.(record);refresh();};
    d.showModal();d.querySelector('input').focus();
  }
  function showLimit(){const d=document.createElement('dialog');d.className='cp-reply-dialog';d.innerHTML='<header><h2>Custom status limit reached</h2></header><p>You can have up to 10 custom statuses. Edit or delete an existing one to add another.</p><footer><button class="btn primary sm">Done</button></footer>';document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();}
  function deleteStatus(id){const s=data().custom.find(s=>s.id===id);if(!s)return;const d=document.createElement('dialog');d.className='cp-reply-dialog';d.innerHTML=`<header><h2>Delete ${E(s.name)}?</h2></header><p>Replies using this status will need review. Their status history is kept.</p><p class="cp-error" role="alert"></p><footer><button class="btn ghost sm" data-no>Cancel</button><button class="btn primary sm" data-yes>Delete status</button></footer>`;document.body.append(d);d.querySelector('[data-no]').onclick=()=>d.close();d.querySelector('[data-yes]').onclick=()=>{const before=M.clone(data());data().custom=data().custom.filter(s=>s.id!==id);for(const a of Object.values(data().assignments))if(a.status===id){a.status='needs-review';a.actor='Dharam Chauhan';a.at=new Date().toISOString();a.history.push({status:'needs-review',name:'Needs review',actor:a.actor,at:a.at});}if(!save()){memory.set(storageKey(),before);d.querySelector('[role="alert"]').textContent='Could not delete. Try again.';return;}d.close();refresh();};d.onclose=()=>d.remove();d.showModal();}
  document.addEventListener('click',event=>{const b=event.target.closest('[data-reply-create],[data-reply-edit],[data-reply-delete]');if(!b)return;if(b.hasAttribute('data-reply-create'))openForm();if(b.dataset.replyEdit)openForm(data().custom.find(s=>s.id===b.dataset.replyEdit));if(b.dataset.replyDelete)deleteStatus(b.dataset.replyDelete);});
  window.addEventListener('storage',event=>{if(event.key===storageKey()){memory.delete(event.key);refresh();}});
  window.SproutsReplyStatuses={catalog,find,badge,assignment,ensure,set,options,entries:campaignId=>Object.values(data().assignments).filter(a=>a.campaignId===campaignId||a.contexts?.some(x=>x.campaignId===campaignId)),selector,timeline,renderSettings,openForm,counts:(campaignId,channel)=>M.statusCounts(data().assignments,campaignId,channel,catalog())};
})();
