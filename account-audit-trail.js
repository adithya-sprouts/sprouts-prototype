/* Account-scoped browser-local change history, separate from engagement. */
(() => {
 const account=()=>document.documentElement.dataset.account||'Philips';
 window.SproutsAccountAudit={
  record(company,title,detail=''){
   const key='sprouts.audit.'+company;
   try{const rows=JSON.parse(localStorage.getItem(key)||'[]');rows.unshift({id:'local-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),title,detail,actor:'You',at:new Date().toISOString()});localStorage.setItem(key,JSON.stringify(rows));return true;}catch(_){return false;}
  }
 };
 paiRecordLocalAudit=(title,detail='')=>SproutsAccountAudit.record(account(),title,detail);
 paiLocalAuditEvents=()=>{try{return JSON.parse(localStorage.getItem('sprouts.audit.'+account())||'[]').map(r=>({...r,kind:'audit',label:'Account update',date:r.at.slice(0,10),time:new Date(r.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),person:r.actor||'Local user',local:true}));}catch(_){return [];}};
 const original=paperAIActivities;
 paperAIActivities=function(){
  const activity=original();
  const rows=paiLocalAuditEvents();
  return activity+`<section class="pai-audit-workspace"><div class="pai-audit-heading">${paiV3Title('Audit trail','Account updates saved in this browser · newest first','')}<div class="pai-v3-toolbar"><label class="pai-search">${ic('search','ic sm')}<input type="search" aria-label="Search audit trail" placeholder="Search account updates" oninput="paiSearchAudit(this.value)"></label></div></div><section class="pai-panel pai-v3-timeline"><header><div><h2>Account updates</h2><p>Changes to account records and configuration</p></div>${paiBadge(rows.length+' updates')}</header>${rows.map(row=>`<button class="pai-v3-event" data-activity-kind="audit" data-audit-search="${esc((row.title+' '+(row.detail||'')+' '+row.person).toLowerCase())}" onclick="paiOpenLocalAudit('${row.id}')"><span class="pai-v3-event-date">${esc(row.date)}</span><span class="pai-v3-event-rail"><i></i></span><span class="pai-v3-event-icon audit">${ic('clock','ic sm')}</span><span class="pai-v3-event-copy"><span><small>${esc(row.time)} · ${esc(row.person)}</small></span><strong>${esc(row.title)}</strong><p>${esc(row.detail||'Account updated')}</p></span>${ic('chevR','ic sm')}</button>`).join('')}<p class="pai-audit-empty" role="status" ${rows.length?'hidden':''}>${rows.length?'No updates match your search.':'No account updates recorded yet. New changes will appear here.'}</p></section></section>`;
 };
 window.paiSearchAudit=value=>{let count=0;document.querySelectorAll('[data-audit-search]').forEach(row=>{row.hidden=!row.dataset.auditSearch.includes(value.trim().toLowerCase());if(!row.hidden)count++;});document.querySelector('.pai-audit-empty').hidden=count>0;};
 paiOpenLocalAudit=id=>{const row=paiLocalAuditEvents().find(r=>r.id===id);if(row)window.paiOpenActivityReferenceDrawer({title:row.title,subtitle:'Account update · Audit trail',icon:'clock',tone:'amber',badges:paiBadge('Saved locally','amber'),facts:[['When',`${row.date} · ${row.time}`,'clock'],['Updated by',row.person,'user'],['Source','This browser','info']],body:`<section class="pai-contact-sheet-section"><h3>Change details</h3><p>${esc(row.detail||row.title)}</p></section>`});};
})();
