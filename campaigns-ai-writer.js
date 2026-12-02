/* AI-writing interaction for the local prototype. No external requests. */
(() => {
  'use strict';
  const M=window.SproutsCampaignReview;
  function render(c,s,ui){
    if(!['Email','LinkedIn'].includes(s.channel)||ui.disabled)return '';
    if(s.channel==='LinkedIn'&&!['Message','InMail','Voice note'].includes(s.options.type)&&!(s.options.type==='Connection request'&&s.options.connectionNote!==false))return '';
    const {E,icon,select}=ui;
    const choices=(label,key,values,value)=>select(label,value,values,`data-ai-option="${key}"`);
    return `<section class="cp-ai-writer" data-ai-writer><div class="cp-ai-tabs" role="tablist" aria-label="Message writing method"><button type="button" role="tab" aria-selected="true" data-ai-tab="manual">Write your own</button><button type="button" role="tab" aria-selected="false" data-ai-tab="ai">${icon('sparkle')} Write with AI</button></div><div class="cp-ai-panel cp-stack" role="tabpanel" aria-label="Write with AI" data-ai-panel hidden><div data-ai-form class="cp-stack"><div class="cp-ai-prompt-field"><label class="cp-field" for="cpAIInstructions">Tell AI what to write</label><div class="cp-ai-prompt"><textarea id="cpAIInstructions" class="cp-input" rows="4" data-ai-instructions placeholder="Describe the message you want to write…"></textarea><div class="cp-ai-prompt-ideas"><div class="cp-ai-ideas-head"><strong>Suggested ideas</strong><button type="button" class="cp-icon" data-ai-refresh aria-label="Refresh suggested ideas">${icon('refresh')}</button></div><div class="cp-ai-ideas" data-ai-ideas></div></div></div></div><div class="cp-fields">${choices('Tone','tone',['Professional','Friendly','Direct','Casual'],'Professional')}${choices('Length','length',['Short','Medium','Long'],'Short')}${choices('Goal','goal',['Book a meeting','Start a conversation','Share a resource','Follow up','Re-engage'],'Start a conversation')}${choices('Language','language',['English','Spanish','French','German'],'English')}</div><p class="cp-error" role="alert" data-ai-error hidden></p><button type="button" class="btn primary sm" data-ai-generate>${icon('sparkle')} Generate</button></div><p role="status" aria-live="polite" data-ai-loading hidden>Writing…</p><div data-ai-result hidden><header class="cp-ai-result-head"><strong>Draft preview</strong><span class="cp-sub">Sample draft</span></header><label class="cp-field">Preview as<select class="cp-input" data-ai-contact aria-label="AI preview contact"></select></label><div class="cp-ai-preview"><h3 data-ai-subject></h3><p data-ai-body></p></div><div class="cp-actions"><button type="button" class="btn primary sm" data-ai-use>Use this</button><button type="button" class="btn ghost sm" data-ai-regenerate>Regenerate</button><button type="button" class="btn ghost sm" data-ai-back>Back</button></div></div></div></section>`;
  }
  function mount(host,c,s,{people=[],update,getBody,getSubject,setSubject,notify=()=>{}}){
    const q=selector=>host.querySelector(selector),all=selector=>[...host.querySelectorAll(selector)],writer=q('[data-ai-writer]');
    if(!writer)return;
    let round=0,draft=null,revision=0,generations=0;const chosen=new Set(),E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const tab=mode=>{all('[data-ai-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.aiTab===mode)));q('[data-ai-panel]').hidden=mode!=='ai';q('[data-ai-manual]').hidden=mode==='ai';};
    function ideas(){const available=c.goal||c.name?M.ideas[round%M.ideas.length]:[];q('[data-ai-ideas]').innerHTML=available.map(idea=>`<button type="button" class="cp-ai-chip" data-ai-idea="${E(idea)}" aria-pressed="${chosen.has(idea)}">${E(idea)}</button>`).join('');q('.cp-ai-ideas-head').hidden=!available.length;q('[data-ai-ideas]').hidden=!available.length;}
    function preview(){const person=people.find(p=>String(p.id)===q('[data-ai-contact]').value)||people[0];if(!draft||!person)return;const personal=text=>window.SproutsCampaignModel.personalize(text,person,c,s);q('[data-ai-subject]').textContent=personal(draft.subject);q('[data-ai-subject]').hidden=!draft.subject;q('[data-ai-body]').textContent=personal(draft.body);}
    async function generate(){
      const token=++revision;q('[data-ai-form]').hidden=true;q('[data-ai-result]').hidden=true;q('[data-ai-loading]').hidden=false;
      try{await new Promise(resolve=>setTimeout(resolve,550));if(!host.isConnected||token!==revision)return;if(!people.length)throw Error('Add a contact to preview your draft.');
        const options=Object.fromEntries(all('[data-ai-option]').map(el=>[el.dataset.aiOption,el.value]));
        draft=M.generateDraft({...options,channel:s.channel,firstEmail:c.steps.find(step=>step.channel==='Email')?.id===s.id,instruction:q('[data-ai-instructions]').value,campaignGoal:c.goal});
        if(generations++%2===1&&options.language==='English')draft.body=draft.body.replace('Is this something your team is thinking about?','Would it be useful to compare notes on this?').replace('Would you be open to a 15-minute conversation next week?','Would Tuesday or Thursday work for a short conversation?');
        q('[data-ai-contact]').innerHTML=people.map(p=>`<option value="${E(p.id)}">${E(p.name)} · ${E(p.company)}</option>`).join('');q('[data-ai-contact]').dispatchEvent(new Event('campaign-choice-refresh'));preview();q('[data-ai-result]').hidden=false;q('[data-ai-use]').focus();
      }catch(error){if(!host.isConnected||token!==revision)return;q('[data-ai-form]').hidden=false;q('[data-ai-error]').hidden=false;q('[data-ai-error]').textContent=people.length?"Couldn't write this. Try again.":'Add a contact to preview your draft.';}
      finally{if(host.isConnected&&token===revision)q('[data-ai-loading]').hidden=true;}
    }
    writer.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.aiTab)tab(b.dataset.aiTab);
      if(b.hasAttribute('data-ai-refresh')){round++;ideas();}
      if(b.dataset.aiIdea){const idea=b.dataset.aiIdea,box=q('[data-ai-instructions]');if(chosen.has(idea)){chosen.delete(idea);box.value=box.value.split('\n').filter(line=>line!==idea).join('\n');}else{chosen.add(idea);box.value=[box.value.trim(),idea].filter(Boolean).join('\n');}ideas();}
      if(b.hasAttribute('data-ai-generate')||b.hasAttribute('data-ai-regenerate'))generate();
      if(b.hasAttribute('data-ai-back')){revision++;q('[data-ai-form]').hidden=false;q('[data-ai-result]').hidden=true;q('[data-ai-loading]').hidden=true;}
      if(b.hasAttribute('data-ai-use')&&draft){update(draft.body);if(draft.subject)setSubject(draft.subject);tab('manual');notify('Draft added to your message.');}
    });q('[data-ai-contact]').addEventListener('change',preview);ideas();
    const improve=q('[data-p1-tool-panel="suggest"]');
    if(improve){improve.innerHTML=`<div class="cp-ai-improve-menu" role="menu" aria-label="Improve with AI">${['Improve writing','Make shorter','More personal','Stronger call to action','Change tone','Fix grammar only'].map(action=>`<button type="button" role="menuitem" data-ai-improve="${action}">${action}</button>`).join('')}</div>`;
      improve.addEventListener('click',event=>{const b=event.target.closest('[data-ai-improve]');if(!b)return;const body=getBody();if(!body.trim()){notify('Write a message before improving it.');return;}const result=M.improve(body,b.dataset.aiImprove);update(result.body);improve.hidden=true;q('[data-p1-write="suggest"]').setAttribute('aria-expanded','false');let note=q('[data-ai-change-note]');if(!note){note=document.createElement('p');note.className='cp-ai-change-note';note.dataset.aiChangeNote='';note.setAttribute('role','status');q('[data-ai-manual]').append(note);}note.textContent=result.note;});}
    return {show:()=>tab('ai')};
  }
  window.SproutsCampaignAI={render,mount};
})();
