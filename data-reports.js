/* Reusable record-report conversation. Persistence is local until a service adapter is connected. */
(function(root){
  const clean=value=>String(value??'').trim();
  const yes=text=>/^(yes|yes please|report( it)?|save( it| report)?|submit( it)?|confirm|send( it)?)[.!]?$/i.test(clean(text));
  const cancel=text=>/^(cancel|stop|never mind|nevermind|discard)[.!]?$/i.test(clean(text));
  function category(text,type){
    if(/\bdomain\b|\bwebsite\b/i.test(text))return 'Wrong domain';
    if(type==='contact'&&/\b(?:(?:contact|person|they|he|she|has|have) (?:has |have )?left|left (?:the |this |their )?(?:company|business|team|organi[sz]ation)|no longer (?:works?|employed|with)|moved (?:on|to)|changed compan|doesn.t work|not.*work.*there)\b/i.test(text))return 'Contact left';
    return 'Other';
  }
  function advance(draft,input){
    const text=clean(input);
    if(cancel(text))return {...draft,stage:'cancelled'};
    if(!text)return draft;
    if(draft.stage==='review'&&yes(text))return {...draft,stage:'save'};
    if(draft.stage==='review'&&/^(no|edit|change|change it)[.!]?$/i.test(text))return {...draft,stage:'detail',prompt:'What should I change in the report?'};
    if(draft.stage==='reason'){
      const reason=category(text,draft.record.type);
      if(/^(yes|no|report it|other|something else)[.!]?$/i.test(text))return {...draft,reason:'Other',stage:'detail',prompt:`What is incorrect about ${draft.record.name}?`};
      if(reason==='Wrong domain'&&!/\b[a-z0-9-]+\.[a-z]{2,}\b/i.test(text))return {...draft,reason,note:text,stage:'detail',prompt:'What should the domain be? If you don’t know, say “not sure”.'};
      return {...draft,reason,note:text,stage:'review'};
    }
    if(draft.stage==='detail')return {...draft,note:draft.note?`${draft.note}\n${text}`:text,stage:'review'};
    if(draft.stage==='review')return {...draft,note:`${draft.note}\n${text}`,stage:'review'};
    return draft;
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={advance,category,yes};return;}
  const storeKey='sprouts:data-reports:v1';let reports={},draft=null;
  try{const saved=JSON.parse(localStorage.getItem(storeKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))reports=saved;}catch{}
  const key=r=>`${r.type}:${r.id}`;
  function record(type,id){
    const r=(type==='contact'?CONTACTS:ACCTS).find(r=>String(r.id)===String(id));if(!r)return null;
    const a=type==='contact'?acctById(r.acct):r;
    return {type,id:r.id,name:r.name,domain:a?.domain||'',company:a?.name||'',title:r.title||''};
  }
  function action(type,id){
    const r=record(type,id);if(!r)return '';const saved=reports[key(r)];
    return `<button type="button" class="act-ic dr-report${saved?' is-reported':''}" data-report-type="${type}" data-report-id="${id}" aria-label="${esc(saved?'Reported for '+r.name+' — view report':'Report wrong data for '+r.name)}" title="${saved?'Reported · view report':'Report wrong data'}" onclick="event.stopPropagation();DataReports.start('${type}',${Number(id)})">${ic('roleFlag','ic sm')}${saved?'<span>Reported</span>':''}</button>`;
  }
  function refresh(){document.querySelectorAll('[data-report-type]').forEach(button=>{button.outerHTML=action(button.dataset.reportType,button.dataset.reportId);});}
  function say(html,placeholder='Reply to Savant…'){
    const msg=pushSavant(html);msg?.classList.add('dr-conversation');renderSuggest([]);nudgeComposer(placeholder);
    requestAnimationFrame(()=>window.SavantHostUI?.focus?.());
  }
  const issueText=(reason,r)=>reason==='Contact left'?`no longer with ${r.company||'the company'}`:reason==='Wrong domain'?'an incorrect domain':'incorrect data';
  function review(){
    const r=draft.record;
    const summary=draft.reason==='Contact left'?`I’ll flag that <strong>${esc(r.name)}</strong> is <strong>${esc(issueText(draft.reason,r))}</strong>.`:`I’ll flag <strong>${esc(r.name)}</strong> for <strong>${esc(issueText(draft.reason,r))}</strong>.`;
    say(`${summary}<p>${esc(draft.note).replace(/\n/g,'<br>')}</p><p>Shall I save this report? You can also tell me what to change.</p>`,'Confirm or revise…');
  }
  function startRecord(r){
    if(!r||!r.name||!['account','contact'].includes(r.type)||r.id==null)return;
    // Snapshot the target; later changes to selection, filters or tabs cannot retarget this report.
    const target={...r},prior=reports[key(target)];
    if(draft&&key(draft.record)===key(target)&&S.nlScope?.mode==='dataReport'){
      openPane(true);nudgeComposer('Continue your report…');window.SavantHostUI?.focus?.();return;
    }
    draft={record:target,stage:prior?'existing':'reason',reason:'',note:''};
    window.endAccountTabConversation?.();S.nlScope={mode:'dataReport'};S.userCollapsed=false;openPane(true);setCtx(target.name,'');setSessionTitle(`Report · ${target.name}`);
    pushUser(`${prior?'View report':'Report wrong data'} · ${target.name}`);
    if(prior){say(`<strong>${esc(target.name)}</strong> is marked as reported: ${esc(issueText(prior.reason,target))}.<p>${esc(prior.note).replace(/\n/g,'<br>')}</p><p>This report is saved in this browser. Tell me anything you’d like to add, or say “cancel” to leave it as it is.</p>`,'Add a detail to this report…');return;}
    say(target.type==='contact'?`What’s incorrect about <strong>${esc(target.name)}</strong>${target.company?` at ${esc(target.company)}`:''}?<p>You can tell me they’ve left the company, that the company’s domain is wrong, or describe something else.</p>`:`What’s incorrect about <strong>${esc(target.name)}</strong>?${target.domain?` I have ${esc(target.domain)} as its domain.`:''}<p>Tell me if the domain is wrong, or describe another issue.</p>`,'Describe what’s wrong…');
  }
  function save(){
    const report={record:draft.record,reason:draft.reason,note:draft.note,reportedAt:new Date().toISOString()};
    try{const next={...reports,[key(draft.record)]:report};localStorage.setItem(storeKey,JSON.stringify(next));reports=next;}
    catch{draft.stage='review';say('I couldn’t save the report in this browser. Your note is still here. Say “retry” to try again, or “cancel”.','Retry or cancel…');draft.retry=true;return;}
    const name=draft.record.name;refresh();draft={record:draft.record,stage:'existing',reason:'',note:''};resetComposerPlaceholder();
    say(`<strong>${esc(name)}</strong> is now marked as reported. I’ve saved your note in this browser; the record’s details are unchanged.<p>You can add a detail here, or say “undo” to remove the flag.</p>`,'Ask Savant anything…');
  }
  function handle(input){
    if(!draft||S.nlScope?.mode!=='dataReport')return false;
    pushUser(input);
    if(draft.retry&&/^retry[.!]?$/i.test(clean(input))){save();return true;}
    if(draft.stage==='existing'&&/^(undo|withdraw( report)?|remove( report| flag)?)[.!]?$/i.test(clean(input))){
      const next={...reports};delete next[key(draft.record)];
      try{localStorage.setItem(storeKey,JSON.stringify(next));reports=next;}catch{say('I couldn’t remove the saved report. Please try “undo” again.');return true;}
      const name=draft.record.name;refresh();draft=null;S.nlScope=null;resetComposerPlaceholder();say(`Removed the report flag from <strong>${esc(name)}</strong>. The record’s details are unchanged.`,'Ask Savant anything…');return true;
    }
    if(draft.stage==='existing'&&/^(done|thanks|thank you)[.!]?$/i.test(clean(input))){draft=null;S.nlScope=null;resetComposerPlaceholder();say('The report is saved. What else can I help with?','Ask Savant anything…');return true;}
    if(draft.stage==='existing'&&!cancel(input)){
      const prior=reports[key(draft.record)];draft={...draft,stage:'review',reason:prior.reason,note:prior.note+'\n'+clean(input)};review();return true;
    }
    draft=advance(draft,input);
    if(draft.stage==='cancelled'){draft=null;S.nlScope=null;resetComposerPlaceholder();say('Cancelled. I haven’t changed any reports.','Ask Savant anything…');}
    else if(draft.stage==='save')save();
    else if(draft.stage==='review')review();
    else say(esc(draft.prompt||'What would you like to report?'),'Reply here, or say “cancel”…');
    return true;
  }
  const originalPinned=window.setPinned;
  window.setPinned=function(){if(draft&&S.nlScope?.mode==='dataReport')return;return originalPinned.apply(this,arguments);};
  const originalRoute=window.routeSavant;
  window.routeSavant=function(input){if(handle(input))return;return originalRoute.apply(this,arguments);};
  root.DataReports={action,start:(type,id)=>startRecord(record(type,id)),startRecord,handle};
  if(S.module==='discover'&&S.view==='results')renderTable();
})(typeof window==='undefined'?globalThis:window);
