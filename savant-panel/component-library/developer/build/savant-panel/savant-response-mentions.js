(() => {
  const host=document.querySelector('#mentions-component');
  // Sample records and photos reused from the existing product prototype, not live contact data.
  const entities={
    sara:{kind:'person',name:'Sara Klein',photo:'./assets/avatars/claire-donovan.png',title:'Chief Marketing Officer',role:'Decision maker',company:'stripe'},
    rahul:{kind:'person',name:'Rahul Shetty',photo:'./assets/avatars/arun-nair.png',title:'VP, Commercial Systems',role:'Economic buyer',company:'chargebee'},
    stripe:{kind:'company',name:'Stripe',photo:'./assets/company-logos/06-stripe.png',domain:'stripe.com',contact:'sara'},
    chargebee:{kind:'company',name:'Chargebee',photo:'./assets/company-logos/20-chargebee.png',domain:'chargebee.com',contact:'rahul'}
  };
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const portrait=entity=>`<span class="entity-photo" aria-hidden="true"><img src="${escape(entity.photo)}" alt=""></span>`;
  // Lucide corner-down-right, matching the composer reply icon.
  const followUpIcon='<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 10 5 5-5 5"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/></svg>';
  const followUps=['Draft a tailored first message for each contact','Which contact should I prioritize for outreach?'];
  function mention(id){
    const entity=entities[id];
    return `<button type="button" class="entity-mention entity-${entity.kind}" data-entity="${id}" aria-label="Preview ${escape(entity.name)} ${entity.kind==='person'?'contact':'company'}" aria-haspopup="dialog" aria-expanded="false" aria-controls="entity-record-preview">${portrait(entity)}<span class="entity-name">${escape(entity.name)}</span></button>`;
  }
  host.innerHTML=`
    <div class="mentions-example-label"><span>Example response</span><span>Sample records</span></div>
    <article class="mentions-response" aria-label="Example Savant response">
      <div class="mentions-author"><img src="./assets/savant-orb-paused.png" alt=""><span>Savant</span></div>
      <p class="mentions-copy">For the marketing conversation, start with ${mention('sara')} at ${mention('stripe')}. For commercial systems, reach out to ${mention('rahul')} at ${mention('chargebee')}.</p>
      <p class="mentions-copy">I can help draft a tailored follow-up for each contact.</p>
      <section class="response-follow-ups" aria-labelledby="response-follow-up-label">
        <h2 id="response-follow-up-label">Follow up</h2>
        <div class="response-follow-up-list">${followUps.map(text=>`<button type="button" class="response-follow-up" data-follow-up="${escape(text)}">${followUpIcon}<span>${escape(text)}</span></button>`).join('')}</div>
      </section>
    </article>
    <p class="mentions-hint">Select a person or company to preview their record.</p>
    <div class="entity-popover" id="entity-record-preview" role="dialog" aria-modal="false" aria-labelledby="entity-preview-title" hidden></div>`;
  const popover=host.querySelector('#entity-record-preview');
  let activeTrigger=null,activeId=null;
  function imageFallbacks(root){
    root.querySelectorAll('.entity-photo img').forEach(image=>{
      image.addEventListener('error',()=>{
        const button=image.closest('[data-entity]'),entity=entities[button?.dataset.entity||activeId];
        const initials=entity?.name.split(' ').map(word=>word[0]).slice(0,2).join('')||'?';
        image.parentElement.textContent=initials;
      },{once:true});
    });
  }
  function positionPopover(){
    if(popover.hidden||!activeTrigger)return;
    const rect=activeTrigger.getBoundingClientRect(),width=popover.offsetWidth,height=popover.offsetHeight;
    const left=Math.max(12,Math.min(rect.left,innerWidth-width-12));
    const below=rect.bottom+8,top=below+height<=innerHeight-12?below:Math.max(12,rect.top-height-8);
    popover.style.left=left+'px';popover.style.top=top+'px';
  }
  function closePopover(returnFocus=false){
    const trigger=activeTrigger;popover.hidden=true;activeTrigger=null;activeId=null;
    host.querySelectorAll('.entity-mention[aria-expanded=true]').forEach(button=>button.setAttribute('aria-expanded','false'));
    if(returnFocus&&trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  function openEntity(id,trigger){
    const entity=entities[id];if(!entity)return;
    const isRelated=popover.contains(trigger);
    if(!isRelated&&trigger===activeTrigger&&id===activeId){closePopover(true);return;}
    if(!isRelated){closePopover();activeTrigger=trigger;}
    activeId=id;activeTrigger.setAttribute('aria-expanded','true');
    const details=entity.kind==='person'
      ?`<div><dt>Company</dt><dd>${mention(entity.company)}</dd></div><div><dt>Buying role</dt><dd>${escape(entity.role)}</dd></div>`
      :`<div><dt>Contact in this response</dt><dd>${mention(entity.contact)}</dd></div>`;
    popover.innerHTML=`<button class="entity-preview-close" type="button" aria-label="Close record preview">${lucide.x}</button><header class="entity-preview-header entity-${entity.kind}">${portrait(entity)}<div class="entity-preview-identity"><h2 id="entity-preview-title">${escape(entity.name)}</h2><p>${escape(entity.kind==='person'?entity.title:entity.domain)}</p></div></header><dl class="entity-preview-details">${details}</dl>`;
    popover.hidden=false;imageFallbacks(popover);positionPopover();popover.querySelector('.entity-preview-close').focus({preventScroll:true});
  }
  host.addEventListener('click',event=>{
    const followUp=event.target.closest('[data-follow-up]');
    if(followUp){
      closePopover();
      document.querySelector('#input-component').dispatchEvent(new CustomEvent('savant-follow-up',{detail:{text:followUp.dataset.followUp}}));
      return;
    }
    const trigger=event.target.closest('[data-entity]');if(trigger)openEntity(trigger.dataset.entity,trigger);
    else if(event.target.closest('.entity-preview-close'))closePopover(true);
  });
  document.addEventListener('pointerdown',event=>{if(!popover.hidden&&!popover.contains(event.target)&&!event.target.closest('.entity-mention'))closePopover();});
  document.addEventListener('focusin',event=>{if(!popover.hidden&&!popover.contains(event.target)&&event.target!==activeTrigger)closePopover();});
  document.addEventListener('keydown',event=>{if(!popover.hidden&&event.key==='Escape'){event.preventDefault();closePopover(true);}});
  window.addEventListener('resize',positionPopover);window.addEventListener('scroll',positionPopover,true);
  window.addEventListener('hashchange',()=>closePopover());
  host.addEventListener('savant-hide',()=>closePopover());
  imageFallbacks(host);
})();
