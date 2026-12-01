/* Saved calls open above the current queue; opening a record never changes its route or session. */
(function(host){
  'use strict';
  const E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let current;
  function resolve(entry){
    const context=host.SproutsCampaigns.callManager(entry.id,entry.step);
    if(!context)return null;
    const model=host.SproutsDialerModel,records=context.records||[];
    const own=model.visibleCallRecords(records,{role:host.SproutsDialerHome.role,viewer:host.SproutsDialerHome.viewer||'you',assignments:context.assignments||{}});
    const record=records.find(record=>record.key===entry.record&&(own.includes(record)||context.mode==='Autopilot'&&(record.mode==='Autopilot'||record.agentId)));
    if(!record)return null;
    const person=context.recordContacts?.[record.key]||context.people.find(person=>String(person.id)===String(record.id))||record.contact||{};
    return {context,record,person};
  }
  function photo(value){
    const path=String(value||'').replace(/^\.\.\//,'');
    return /^(https?:\/\/|data:image\/|\.?\/|[a-z\d][\w./%-]*\.(?:webp|png|jpe?g))/i.test(path)?path:'';
  }
  function portrait(person){
    const initials=(person.name||'Contact').split(/\s+/).slice(0,2).map(word=>word[0]).join('');
    const image=photo(person.photo);
    return `<span class="crd-avatar" aria-hidden="true">${E(initials)}${image?`<img alt="" src="${E(image)}" onerror="this.remove()">`:''}</span>`;
  }
  function markup({context,record:r,person:p}){
    const history=host.SproutsCallHistory,model=host.SproutsDialerModel;
    const member=model.team.find(member=>member.id===(r.bdrId||'you'))||{};
    const callerPhoto=host.document.querySelector('.nv-user .nv-avatar img');
    const caller={...member,name:member.fullName||r.bdrName||'Caller',displayName:!r.bdrId||r.bdrId==='you'?'You':member.name||r.bdrName||'Caller',photo:r.bdrId&&r.bdrId!=='you'?member.photo:callerPhoto?.currentSrc||callerPhoto?.src||'assets/avatars/arun-nair.png'};
    const agent=model.agentIdentity({id:r.agentId||context.voiceAgent?.id,name:r.agentName||context.voiceAgent?.name||'Voice agent'});
    const followup=history.followup(r),facts=history.meetingFacts(r);
    const calledAt=r.time&&Number.isFinite(+new Date(r.time))?new Date(r.time):null;
    const when=calledAt?calledAt.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})+', '+calledAt.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'';
    const nextLabel=/^meeting booked$/i.test(followup.label)?'Invite sent':followup.label;
    const nextStep=followup.label||followup.date?`<section class="crd-section crd-followup"><header><h3>${ic('cal','ic sm')}Next step</h3><strong>${E(nextLabel)}</strong></header>${facts.length?`<dl>${facts.map(fact=>`<div><dt>${E(fact.label)}</dt><dd>${E(fact.value)}</dd></div>`).join('')}</dl>`:followup.date?`<p>${E(new Date(followup.date).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}))}</p>`:''}</section>`:'';
    const recording=host.SproutsCampaignPeople.mediaUrl(r.recording||host.SproutsAutopilot?.recording(r));
    const player=recording||r.recordingPlan?.length?`<section class="crd-section crd-recording"><h3>${ic('mic','ic sm')}Call recording</h3><audio aria-label="Call recording" controls preload="metadata" ${r.recordingPlan?.length?'data-crd-capture':`src="${E(recording)}"`}></audio><p class="crd-audio-error" role="status" hidden>Recording unavailable.</p></section>`:'';
    return `<div class="crd-inner"><header class="crd-head">${portrait(p)}<div class="crd-identity"><small>Call record</small><h2 id="crd-title">${E(p.name||'Contact')}</h2></div><button type="button" class="btn ghost icon crd-close" data-crd-close aria-label="Close call record" autofocus>${ic('x','ic sm')}</button><div class="crd-profile-meta"><div class="crd-role-company" title="${E([p.role,p.company].filter(Boolean).join(' · '))}">${host.SproutsDialerIdentity.roleCompany(p.role,p.company)}</div>${history.outcome(r.outcome)}</div></header>
      <div class="crd-body"><section class="crd-section crd-summary" aria-label="Call details"><div class="crd-call-meta">${calledAt?`<time datetime="${calledAt.toISOString()}" aria-label="Called on ${E(when)}">${ic('cal','ic sm')}${E(when)}</time>`:''}${r.from?`<span aria-label="Calling number ${E(r.from)}">${ic('phone','ic sm')}${E(r.from)}</span>`:''}</div></section>${nextStep}
      ${player}<section class="crd-section crd-transcript"><h3 id="crd-transcript-title">${ic('text','ic sm')}Transcript</h3>${r.transcript?`<ol class="crd-turns" tabindex="0" aria-labelledby="crd-transcript-title">${history.transcriptRows(r,{agent,caller,contact:{...p,photo:photo(p.photo)}})}</ol>`:`<p class="crd-quiet">${r.outcome==='Call not answered'?'The contact didn’t answer. There’s no conversation to replay.':'No conversation recorded.'}</p>`}</section>
      <section class="crd-section crd-notes"><h3>${ic('edit','ic sm')}Call notes</h3><p>${E(r.notes||'No notes saved.')}</p></section></div>
      <footer class="crd-foot"><button type="button" class="btn primary" data-crd-close>Done</button></footer></div>`;
  }
  function cleanup(session){
    if(current!==session)return;
    current=null;
    for(const audio of session.dialog.querySelectorAll('audio')){audio.pause();audio.removeAttribute('src');audio.load();}
    if(session.url)host.URL.revokeObjectURL(session.url);
    session.dialog.remove();
    host.document.documentElement.classList.remove('crd-open');
    if(session.opener?.isConnected)session.opener.focus({preventScroll:true});
  }
  function close(){
    if(!current)return;
    const session=current;
    session.dialog.close();cleanup(session);
  }
  async function hydrateAudio(session,record){
    const player=session.dialog.querySelector('audio');
    if(!player)return;
    const unavailable=()=>{if(current===session){player.hidden=true;session.dialog.querySelector('.crd-audio-error').hidden=false;}};
    player.addEventListener('error',unavailable);
    if(!record.recordingPlan?.length)return;
    try{
      const blob=await host.SproutsCampaignPeople.captureAudio(record.recordingPlan);
      if(current!==session)return;
      session.url=host.URL.createObjectURL(blob);player.src=session.url;
    }catch{unavailable();}
  }
  function open(entry,opener=host.document.activeElement){
    const data=resolve(entry);
    if(!data){host.toast?.('This call record is no longer available.');return false;}
    close();
    const dialog=host.document.createElement('dialog');
    dialog.className='call-record-drawer';dialog.setAttribute('aria-labelledby','crd-title');
    dialog.innerHTML=markup(data);
    const session={dialog,opener};current=session;
    dialog.addEventListener('click',event=>{if(event.target.closest('[data-crd-close]')||event.target===dialog)close();});
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    dialog.addEventListener('close',()=>cleanup(session));
    host.document.body.append(dialog);host.document.documentElement.classList.add('crd-open');
    dialog.showModal();hydrateAudio(session,data.record);
    return true;
  }
  host.addEventListener('popstate',close);
  host.addEventListener('pagehide',close);
  host.SproutsCallRecordDrawer={open,close};
})(window);
