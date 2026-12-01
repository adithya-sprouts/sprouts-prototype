/* Shared sourcing and campaign-review UI. Demo enrichment outcomes remain local fixtures. */
(() => {
  let request=null, pending=null, campaignReview=null, connectorOutbound=null;
  const running=new Map();
  const E=esc, I=n=>ic(n,'ic sm');
  const creditIcon=()=>'<svg class="ic sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\n<path d="M9 16C5.68629 16 3 13.3137 3 10C3 6.68629 5.68629 4 9 4C11.4597 4 13.5737 5.48012 14.5 7.59829M21 14C21 17.3137 18.3137 20 15 20C12.3841 20 10.1591 18.3259 9.33811 15.9906C9.11911 15.3677 9 14.6978 9 14C9 10.7998 11.5055 8.1847 14.6619 8.00937C14.7738 8.00315 14.8865 8 15 8C18.3137 8 21 10.6863 21 14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>\n</svg>';
  const decreaseIcon=()=>'<svg class="ic sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\n  <path d="M7 12H17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>\n</svg>';
  const outcomeKey=()=> 'sprouts-contact-outcomes:'+(window.WorkspaceFlow?.active?.()?.id||'default');
  try{const saved=JSON.parse(localStorage.getItem(outcomeKey())||'{}');CONTACTS.forEach(c=>{if(saved[c.id])Object.assign(c,saved[c.id]);});}catch{}
  function saveOutcomes(){try{localStorage.setItem(outcomeKey(),JSON.stringify(Object.fromEntries(CONTACTS.filter(c=>c.emailStatus||c.phoneStatus).map(c=>[c.id,{emailStatus:c.emailStatus,email:c.email,verified:c.verified,phoneStatus:c.phoneStatus,phone:c.phone}]))));}catch{toast('Enrichment results could not be saved. Keep this tab open while reviewing.');}}

  // Contacts without an explicit phone fixture use the prototype's existing demo number.
  const phoneResult=c=>c.phone===undefined?phoneOf(c):(/^\+?[\d (\)-]{7,}$/.test(c.phone||'')?c.phone:null);
  function applyPhoneResult(c){c.phone=phoneResult(c);c.phoneStatus=c.phone?'available':'not-found';}
  function refreshContactResults(){
    if(S.module==='prospects'&&S.pView==='contacts')renderPTable();
    else if(S.module==='discover'&&S.entity==='contacts'){renderTable();renderStrip();}
  }

  const button=(label,action,primary=false)=>'<button class="btn '+(primary?'primary':'ghost')+' sm" onclick="'+action+'">'+label+'</button>';
  function modal(title,lead,body,footer,icon='users',back='',layout=''){
    S.modal='source-review';
    const syncBack=()=>{
      const card=document.querySelector('#overlays .source-contacts-dialog'),mark=card.querySelector('.source-icon');
      const heading=card.querySelector('h3');
      if(['review','outbound'].includes(layout))heading.tabIndex=-1;
      else heading.removeAttribute('tabindex');
      card.classList.toggle('source-sourcing-step',['Find the right people','Review enrichment'].includes(title)||(campaignReview?.origin==='discover'&&['Add contacts to campaign','Contacts already in a campaign','Review campaign audience'].includes(title)));
      card.classList.toggle('source-campaign-flow',!!layout);
      if(layout){
        card.dataset.campaignStep=layout;
        card.querySelector('.mo-lead').id='sourceFlowLead';
        card.setAttribute('aria-describedby','sourceFlowLead');
      }else{
        delete card.dataset.campaignStep;
        card.removeAttribute('aria-describedby');
      }
      card.querySelector('.source-back')?.remove();
      const headerBack=back&&layout==='outbound';
      mark.hidden=!!back&&!headerBack;
      mark.style.display=mark.hidden?'none':'';
      if(headerBack){
        card.querySelector('.mo-head').insertAdjacentHTML('afterbegin','<button type="button" class="tool source-back source-header-back" aria-label="Back" onclick="'+back+'">'+I('arrowL')+'Back</button>');
      }else if(back)mark.insertAdjacentHTML('beforebegin','<button class="source-back" aria-label="Back" title="Back" onclick="'+back+'">'+I('chevL')+'</button>');
    };
    const existing=document.querySelector('#overlays .modal:not([data-sm-leaving]) > .source-contacts-dialog');
    if(existing){
      existing.onkeydown=null;
      existing.previousElementSibling.onclick=closeModal;
      existing.querySelector('[aria-label="Close dialog"]').onclick=closeModal;
      existing.classList.remove('source-campaign-conflict','source-campaign-picker','source-connector-outbound');existing.querySelector('.mo-lead').hidden=false;
      existing.querySelector('h3').textContent=title;existing.querySelector('.source-icon').innerHTML=I(icon);
      existing.querySelector('.mo-lead').textContent=lead;existing.querySelector('.mo-body').innerHTML=body;existing.querySelector('.mo-body').scrollTop=0;
      existing.querySelector('.mo-foot').innerHTML=footer;syncBack();existing.querySelector('.source-back,[aria-label="Close dialog"]').focus({preventScroll:true});return;
    }
    document.getElementById('overlays').innerHTML='<div class="modal"><div class="scrim" onclick="closeModal()" style="position:fixed"></div><div class="card source-contacts-dialog" role="dialog" aria-modal="true" aria-labelledby="sourceFlowTitle"><div class="mo-head"><div class="source-contacts-heading"><span class="source-icon ag-colored-glyph" data-tone="blue">'+I(icon)+'</span><h3 id="sourceFlowTitle">'+title+'</h3><button class="btn ghost sm" aria-label="Close dialog" onclick="closeModal()">'+I('x')+'</button></div><div class="mo-lead">'+E(lead)+'</div></div><div class="mo-body">'+body+'</div><div class="mo-foot">'+footer+'</div></div></div>';
    syncBack();
  }
  function check(label,detail,key,value){
    const disabled=key==='catchAll'&&!request.email;
    return '<label class="source-enrichment source-choice '+(value&&!disabled?'is-selected ':'')+(disabled?'is-disabled':'')+'"><input type="checkbox" aria-label="'+label+'" '+(value?'checked ':'')+(disabled?'disabled ':'')+'onchange="SourceContactsFlow.option(\''+key+'\',this.checked)"><span class="source-choice-icon">'+I(key==='phone'?'phone':key==='catchAll'?'warning':'mail')+'</span><span class="source-choice-copy"><strong>'+label+'</strong><small>'+detail+'</small></span><span class="us-checkbox" aria-hidden="true" '+(value?'data-checked':'')+'>'+I('check')+'</span></label>';
  }
  function companyMark(a){return a?.logo?'<img class="source-company-logo" src="'+E(a.logo)+'" alt="'+E(a.name)+' logo">':'<span class="source-company-logo">'+I('building')+'</span>';}
  function personRow(c,meta='',badge=''){
    const a=acctById(c.acct);
    return '<div class="source-review-row"><span class="source-person-avatar">'+contactAva(c)+companyMark(a)+'</span><span class="source-person-copy"><strong>'+E(c.name)+'</strong><small>'+E(a?.name||c.company||'Account')+'</small>'+(meta?'<small>'+E(meta)+'</small>':'')+'</span>'+badge+'</div>';
  }
  function conflictPersonRow(c,campaigns,compact=false){
    if(!c)return '';
    const company=acctById(c.acct)?.name||c.company||'Account';
    const membership=compact&&!campaigns.length?'':'<div class="source-conflict-campaigns" aria-label="Active campaigns">'+(campaigns.length?campaigns.map(x=>'<span>'+E(x.name)+'</span>').join('<span class="source-campaign-separator" aria-hidden="true"> · </span>'):'No active campaign')+'</div>';
    return '<div class="source-conflict-person"><span class="source-person-avatar">'+contactAva(c)+companyMark(acctById(c.acct))+'</span><div class="source-conflict-person-copy"><div class="source-conflict-identity"><strong>'+E(c.name)+'</strong><span aria-hidden="true">·</span><span>'+E(company)+'</span></div>'+membership+'</div></div>';
  }
  const warning=copy=>'<div class="source-risk" role="note">'+I('warning')+'<span><strong>Deliverability risk</strong><small>'+copy+'</small></span></div>';
  // The extra people are prototype fixtures, generated only for accounts the user opens.
  // Keep the account scope live so filters can narrow all 10, not an early-picked subset.
  function ensureAccountContacts(ids){
    const names=[['Maya','Patel'],['Ethan','Brooks'],['Sofia','Chen'],['Daniel','Reed'],['Aisha','Khan'],['Lucas','Morgan'],['Nina','Shah'],['Oliver','Hayes'],['Priya','Mehta'],['Marcus','Cole'],['Elena','Rivera'],['Arjun','Nair']];
    let nextId=CONTACTS.reduce((max,c)=>Math.max(max,c.id),0)+1;
    ids.forEach(id=>{
      const account=acctById(id);if(!account)return;
      const offset=String(id).split('').reduce((sum,char)=>sum+char.charCodeAt(0),0);
      const existing=CONTACTS.filter(c=>c.acct===id);
      const used=new Set(existing.map(c=>c.name.toLowerCase()));
      for(let i=existing.length;existing.length<10;i++){
        const pair=names[(i+offset)%names.length];
        const name=pair.join(' ');if(used.has(name))continue;
        const title=TITLES[(i+offset)%TITLES.length];
        const person={id:nextId++,acct:id,name,title:title[0],seniority:title[1],dept:title[2],
          subdept:title[2]==='Revenue Operations'?'GTM Systems':title[2]==='Finance'?'FP&A':'Field',
          city:account.hq.split(',')[0],state:account.country==='United States'?(account.hq.split(', ')[1]||'—'):'—',country:account.country,
          email:pair[0][0].toLowerCase()+'***@'+account.domain,verified:(i%3)!==0,color:AVA_COLORS[nextId%AVA_COLORS.length],photo:null};
        CONTACTS.push(person);existing.push(person);used.add(name);
      }
    });
  }
  function open(ids){
    ids=[...new Set(ids)].filter(id=>acctById(id));
    if(!ids.length){toast('Select accounts first.');return;}
    closePop();
    if(typeof sourceFlow!=='undefined'&&sourceFlow){sourceFlow.active=false;sourceFlow.job=null;}
    ensureAccountContacts(ids);
    const chip={dim:'source-accounts',sourceAccounts:true,memberIds:[...ids],label:ids.length===1?'Account is '+acctById(ids[0]).name:'Accounts · '+ids.length};
    S.query='Contacts at selected accounts';S.chips=[chip];S.persona=null;
    S.uploadMode=false;S.scope='total';S.contactScope='results';S.entity='contacts';S.view='results';S.page=1;S.rows=50;
    S.selection.clear();S.contactSelection.clear();S.searching=false;S.resolving=false;S.contactsResolved=true;
    S.rail='filters';S.railTab='filters';S.sourcingSummary=null;
    closeModal();goModule('discover');
  }
  function configure(){
    if(request.contactIds){
      const n=request.contactIds.length;
      modal('Source '+n+' '+(n===1?'contact':'contacts'),
        request.selected?'Enrich your selected contacts.':'Enrich the contacts in this filtered list.',
        '<div class="source-section-label">Choose what to enrich</div><div class="source-choice-group">'+
        check('Work email','Find and verify work email addresses.','email',request.email)+
        check('Include catch-all emails','Review unverified inboxes before including them.','catchAll',request.catchAll)+
        check('Phone number','Find direct dials where available.','phone',request.phone)+'</div>',
        button('Cancel','closeModal()')+button('Enrich '+n+' '+(n===1?'contact':'contacts'),'SourceContactsFlow.find()',true),'users');
      return;
    }
    const n=request.ids.length;
    modal('Find the right people','Source contacts from '+n+' selected '+(n===1?'account':'accounts')+'.',
      '<div class="field sx-field" data-us-root data-segments><label class="lbl" for="sourceFlowPersona">Persona ICP <span class="source-optional">Optional</span></label><button class="sx-select" id="sourceFlowPersona" aria-haspopup="menu" onclick="SourceContactsFlow.personaMenu(event)"><span>'+E(request.persona||'All personas')+'</span><span class="sx-icon">'+I('chevD')+'</span></button></div>'+
      '<div class="source-count-row"><div><label class="lbl">Contacts per account</label><small>Prioritize your best matches</small></div><div class="stepper source-stepper" role="group" aria-label="Contacts per account"><button type="button" title="Fewer contacts per account" aria-label="Fewer contacts per account" '+(request.per===1?'disabled':'')+' onclick="SourceContactsFlow.adjust(-1)">'+decreaseIcon()+'</button><span class="v num" aria-live="polite">'+request.per+'</span><button type="button" title="More contacts per account" aria-label="More contacts per account" '+(request.per===10?'disabled':'')+' onclick="SourceContactsFlow.adjust(1)">'+I('plus')+'</button></div></div>'+
      '<div class="source-section-label">Enrichment</div><div class="source-choice-group">'+
      check('Work email','Find and verify work email addresses.','email',request.email)+
      check('Include catch-all emails','Review unverified inboxes before including them.','catchAll',request.catchAll)+
      check('Phone number','Find direct dials where available.','phone',request.phone)+'</div>',
      button('Cancel','closeModal()')+button('Find contacts','SourceContactsFlow.find()',true),'users');
  }
  function syncConfiguration(){
    const dialog=document.querySelector('.source-contacts-dialog');if(!dialog)return;
    const labels={email:'Work email',catchAll:'Include catch-all emails',phone:'Phone number'};
    Object.entries(labels).forEach(([key,label])=>{
      const input=dialog.querySelector('input[aria-label="'+label+'"]');if(!input)return;
      input.checked=!!request[key];input.disabled=key==='catchAll'&&!request.email;
      input.closest('.source-choice').classList.toggle('is-selected',input.checked&&!input.disabled);
      input.closest('.source-choice').classList.toggle('is-disabled',input.disabled);
      input.closest('.source-choice').querySelector('.us-checkbox').toggleAttribute('data-checked',input.checked&&!input.disabled);
    });
    const persona=dialog.querySelector('#sourceFlowPersona');if(persona)persona.firstChild.textContent=request.persona||'All personas';
    const count=dialog.querySelector('.stepper .v');if(count)count.textContent=request.per;
    const less=dialog.querySelector('[aria-label="Fewer contacts per account"]'),more=dialog.querySelector('[aria-label="More contacts per account"]');
    if(less)less.disabled=request.per===1;if(more)more.disabled=request.per===10;
  }
  function option(k,v){request[k]=v;syncConfiguration();}
  function personaMenu(event){
    event.stopPropagation();const trigger=event.currentTarget,options=['',...personaIcpOptions()];
    popover(trigger,'<div class="pop-head">Persona ICPs</div>'+options.map((p,i)=>'<button class="pop-item '+(p===request.persona?'on':'')+'" role="menuitemradio" aria-checked="'+(p===request.persona)+'" onclick="SourceContactsFlow.persona('+i+')">'+I('users')+'<span>'+E(p||'All personas')+'</span><span class="rt">'+(p===request.persona?I('check'):'')+'</span></button>').join(''),trigger.offsetWidth);
    const menu=document.querySelector('#popRoot .pop');if(!menu)return;menu.classList.add('source-persona-menu');menu.setAttribute('role','menu');
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();e.stopPropagation();closePop();trigger.focus();return;}if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const items=[...menu.querySelectorAll('button')],i=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();});
    menu.querySelector('[aria-checked="true"]')?.focus();
  }
  function status(c){return c.emailStatus||(c.verified?'verified':'unverified');}
  function candidates(r){
    if(r.contactIds)return CONTACTS.filter(c=>r.contactIds.includes(c.id));
    return r.ids.flatMap(id=>CONTACTS.filter(c=>c.acct===id&&personaIcpMatches(c,r.persona)).slice(0,r.per));
  }
  function find(approved=false){
    if(!approved){
      if(!request.email&&!request.phone){toast('Choose work email or phone number to enrich.');return;}
      const count=candidates(request).length,credits=count*((request.email?1:0)+(request.phone?2:0));
      modal('Review enrichment',count+' contacts selected.',
        '<div class="df-credit-review"><span class="source-credit-label">'+creditIcon()+'Maximum credits</span><strong class="num">'+credits+'</strong></div><p class="df-credit-line">'+(request.email?'Work email · 1 credit per result':'')+(request.email&&request.phone?' · ':'')+(request.phone?'Phone number · 2 credits per result':'')+'</p><p class="df-credit-line">Only returned data is charged. Unavailable results are not charged.</p>',
        button('Back','SourceContactsFlow.configure()')+'<button class="btn primary sm" aria-label="Confirm enrichment, up to '+credits+' credits" onclick="SourceContactsFlow.find(true)">Confirm <span aria-hidden="true">·</span><span class="source-credit-label">'+creditIcon()+'<span class="num">'+credits+'</span></span></button>','sparkle');return;
    }
    if(!request.email&&!request.phone){toast('Choose work email or phone number to enrich.');return;}
    request.per=Math.max(1,Math.min(10,Number(request.per)||2));
    const r={...request,ids:[...request.ids]};
    // Deterministic fixture outcomes, not a live verification service.
    const found=candidates(r).map(c=>({c,outcome:r.email?(['verified','catch-all'].includes(c.emailStatus)?c.emailStatus:(c.id%5===0?'catch-all':'verified')):status(c)}));
    pending={request:r,found};
    const risky=found.filter(x=>x.outcome==='catch-all');
    if(r.email&&r.catchAll&&risky.length){
      modal('Include '+risky.length+' catch-all '+(risky.length===1?'email':'emails')+'?',
        'Choose whether to include these contacts in your results.',
        warning('These inboxes cannot be individually verified. Sending may increase bounces and affect sender reputation.')+'<div class="source-section-label">'+risky.length+' contacts to review</div><div class="source-review-list">'+risky.map(({c})=>personRow(c,'','<span class="source-status catch-all">Catch-all</span>')).join('')+'</div>',
        button('Verified emails only','SourceContactsFlow.finish(false)')+button('Include catch-all','SourceContactsFlow.finish(true)',true),'warning','SourceContactsFlow.configure()');
    }else finish(false);
  }
  function finish(includeCatchAll){
    if(!pending)return;
    const {request:r,found}=pending;pending=null;
    const included=found.filter(x=>!r.email||x.outcome==='verified'||(x.outcome==='catch-all'&&includeCatchAll));
    const enrichNeeded=r.email||r.phone;
    if(enrichNeeded)included.forEach(({c})=>running.set(c.id,r.email&&r.phone?'both':r.phone?'phone':'email'));
    const work=()=>{
      if(!included.length)return;
      const task=enqueueTask('Enrich contacts · '+included.length+(included.length===1?' contact':' contacts'),async ({report,retryIds})=>{
        const batch=retryIds.length?included.filter(x=>retryIds.includes(x.c.id)):included;
        let completed=0,credits=0;const failed=[];
        for(const {c,outcome} of batch){
          await new Promise(resolve=>setTimeout(resolve,Math.max(180,Math.min(500,8000/included.length))));
          if(r.email){
            // Preserve the phone's prior visibility when email verification changes.
            if(!c.phoneStatus)c.phoneStatus=c.verified?'available':'unverified';
            c.emailStatus=outcome;c.verified=outcome==='verified';c.catchAllConsent=outcome==='catch-all'&&includeCatchAll;
            c.email=c.email.replace('***',c.name.split(' ')[0].toLowerCase());
          }
          if(r.phone)applyPhoneResult(c);
          if(r.email&&(!retryIds.length||!c.enrichmentEmailCharged)){credits+=1;c.enrichmentEmailCharged=true;}
          if(r.phone&&c.phone){credits+=2;}
          if(r.phone&&!c.phone)failed.push({id:c.id,name:c.name,reason:'No phone number was found. Existing data is kept.'});
          running.delete(c.id);report(++completed/batch.length*100);
          if(S.module==='discover'&&S.entity==='contacts'){renderTable();renderStrip();}
          else if(S.module==='prospects'&&S.pView==='contacts')renderPTable();
        }
        saveOutcomes();r.onDone?.();
        return {total:batch.length,completed:batch.length-failed.length,credits,failed};
      },0,[...new Set(included.map(x=>x.c.acct))],{contactIds:included.map(x=>x.c.id),destination:{module:S.module==='prospects'?'prospects':'discover',entity:'contacts'}});
    };
    if(r.contactIds){closeModal();if(S.module==='prospects')renderPTable();else renderTable();if(enrichNeeded)work();return;}
    const chip={dim:'source-accounts',sourceAccounts:true,memberIds:[...r.ids],contactIds:included.map(x=>x.c.id),label:r.ids.length===1?'Account is '+acctById(r.ids[0]).name:'Accounts · '+r.ids.length};
    S.query='Contacts at selected accounts';S.chips=[chip];S.persona=r.persona||null;
    S.uploadMode=false;S.scope='total';S.contactScope='results';S.entity='contacts';S.view='results';S.page=1;
    S.selection.clear();S.contactSelection.clear();S.searching=false;S.resolving=false;S.contactsResolved=true;S.justLanded=true;
    S.sourcingSummary={...r,included:included.length,catchAll:included.filter(x=>x.outcome==='catch-all').length};
    closeModal();goModule('discover');
    requestAnimationFrame(()=>{S.justLanded=false;});
    if(enrichNeeded)work();else toast(included.length+' contacts found.');
  }
  function editAccounts(){
    const chip=S.chips.find(c=>c.sourceAccounts);if(!chip)return;
    modal('Account filter','Remove accounts to narrow this contact list.',
      '<div class="source-review-list">'+chip.memberIds.map(id=>'<label class="source-enrichment"><input type="checkbox" checked value="'+id+'" name="sourceAccount"><span>'+E(acctById(id).name)+'</span></label>').join('')+'</div>',
      button('Cancel','closeModal()')+'<span class="sp"></span>'+button('Apply filter','SourceContactsFlow.applyAccounts()',true));
  }
  function applyAccounts(){
    const chip=S.chips.find(c=>c.sourceAccounts);if(!chip)return;
    const ids=[...document.querySelectorAll('[name="sourceAccount"]:checked')].map(el=>chip.memberIds.find(id=>String(id)===el.value));
    if(!ids.length){toast('Keep at least one account, or remove the account filter.');return;}
    chip.memberIds=ids;chip.label=ids.length===1?'Account is '+acctById(ids[0]).name:'Accounts · '+ids.length;
    S.contactSelection.clear();S.page=1;closeModal();renderResults();
  }
  const priorChip=chipHTML;
  chipHTML=function(ch,i){return ch.sourceAccounts?'<span class="fchip explicit"><button class="fchip-main" onclick="SourceContactsFlow.editAccounts()" aria-label="Edit selected accounts">'+I('building')+' <b>'+E(ch.label)+'</b></button><button class="x" aria-label="Remove account filter" onclick="removeChip('+i+')">'+I('x')+'</button></span>':priorChip(ch,i);};
  const priorEmail=CCOLS.email[2];
  CCOLS.email[2]=c=>status(c)==='catch-all'?'<span class="em-cell"><span class="em-mask">'+E(c.email)+'</span><span class="pill" title="Address cannot be individually verified">Catch-all</span></span>':priorEmail(c);
  function sourceListTargets(){
    const visible=contactList();
    const selected=visible.filter(c=>S.contactSelection.has(c.id));
    return {ids:(selected.length?selected:visible).map(c=>c.id),selected:!!selected.length};
  }
  function openListEnrichment(){
    const targets=sourceListTargets();
    if(!targets.ids.length){toast('No contacts match the current filters.');return;}
    closePop();request={ids:[],contactIds:targets.ids,selected:targets.selected,email:true,phone:false,catchAll:true,per:2};
    configure();
  }
  openSource=()=>S.module==='discover'&&S.entity==='contacts'&&S.chips.some(c=>c.sourceAccounts)
    ?openListEnrichment():open(sourceSelectedAccountIds());
  openProspectSourceContacts=ids=>open(ids);
  function enrich(ids,onDone){ids=ids.filter(id=>!running.has(id));if(!ids.length)return;request={ids:[],contactIds:ids,email:true,phone:false,catchAll:true,per:2,onDone};find();}
  enrichSelectedContacts=()=>enrich([...S.contactSelection]);
  pEnrichContacts=()=>enrich([...S.pContactSel]);
  enrichContact=(id,btn,type,onDone)=>{
    if(type!=='phone'){enrich([id],onDone);return;}
    const c=CONTACTS.find(c=>c.id===id);
    if(!c||running.has(id)||c.phoneStatus==='available')return;
    running.set(id,'phone');
    btn.outerHTML='<span class="enr-run"><span class="dotpulse"></span>Enriching…</span>';
    enqueueTask('Enrich phone · 1 contact',()=>{
      applyPhoneResult(c);running.delete(id);saveOutcomes();refreshContactResults();onDone?.();
      return {total:1,completed:c.phone?1:0,credits:c.phone?2:0,failed:c.phone?[]:[{id:c.id,name:c.name,reason:'No phone number was found. Existing data is kept.'}]};
    },2200,[c.acct],{contactIds:[id],destination:{module:S.module==='prospects'?'prospects':'discover',entity:'contacts'}});
  };
  const oldContactField=prospectContactFieldMarkup;
  prospectContactFieldMarkup=(c,field,delegated,presentation)=>{
    if(presentation){
      const {value,loading,notFound,error,action,copyAction}=presentation;
      const label=field==='email'?'email':'phone number';
      if(loading)return '<span class="enr-run" role="status"><span class="dotpulse" aria-hidden="true"></span>Enriching…</span>';
      if(value)return '<span class="em-cell"><span class="em-mask">'+E(value)+'</span>'+(field==='email'&&status(c)==='catch-all'?'<span class="pill">Catch-all</span>':'')+'</span><button type="button" class="cp-icon cp-field-copy" '+copyAction+' aria-label="Copy '+label+'" title="Copy '+label+'">'+I('copy')+'</button>';
      if(notFound)return '<span class="muted" role="status">Not found</span>';
      return (error?'<span class="muted" role="status">Lookup failed</span>':'')+'<button type="button" class="enr-btn" '+action+' aria-label="'+(error?'Retry lookup for ':'Enrich ')+label+'">'+(error?'Retry':'Enrich')+'</button>';
    }
    if(running.get(c.id)===field||running.get(c.id)==='both')return '<span class="enr-run"><span class="dotpulse"></span>Enriching…</span>';
    if(field==='phone'){
      if(c.phoneStatus==='available')return '<span class="dim num">'+E(c.phone||phoneOf(c))+'</span>';
      if(c.phoneStatus==='not-found')return '<span class="muted">Not found</span>';
      if(c.phoneStatus==='unverified')return oldContactField({...c,verified:false},field,delegated);
    }
    return field==='email'&&status(c)==='catch-all'?'<span class="em-cell"><span class="em-mask">'+E(c.email)+'</span><span class="pill">Catch-all</span></span>':oldContactField(c,field,delegated);
  };
  const oldBulk=renderBulkBar;
  renderBulkBar=function(){oldBulk();const bar=document.querySelector('.bulkbar');if(bar&&S.entity==='contacts'&&!bar.querySelector('[data-source-campaign]'))bar.querySelector('.bulk-div').insertAdjacentHTML('beforebegin','<button class="bulk-act icon-only" data-source-campaign onclick="SourceContactsFlow.campaign()" aria-label="Add selected contacts to campaign" title="Add to campaign">'+I('send')+'</button>');};
  pCampaignContacts=()=>campaign('prospects');
  function campaign(origin='discover',selectedIds=null,onAdded=null,sourceSegment='',options={}){
    const ids=[...new Set(selectedIds || (origin==='prospects'?S.pContactSel:S.contactSelection))];
    if(!ids.length&&!options.segmentId)return;
    if(ids.some(id=>running.has(id))){toast('Enrichment is still running. Review the completed results before adding to a campaign.');return;}
    const trigger=document.activeElement;
    const returnFocus=options.returnFocus||(()=>options.segmentId?document.querySelector(`[aria-label="Actions for ${CSS.escape(sourceSegment)}"]`):trigger);
    campaignReview={ids,target:null,choices:{},origin,callback:onAdded,sourceSegment,returnFocus,...options};
    pickCampaign();
  }
  function campaignTargets(){return window.SproutsCampaigns.audienceTargets(true);}
  const sproutsPlatform={id:'sprouts',name:'Sprouts',logo:'assets/sprouts-logo.png'};
  const exampleDestinations={outreach:['Enterprise introductions','Closed-lost follow-up'],salesloft:['Inbound follow-up','Target account outreach']};
  function campaignPlatforms(){
    return campaignReview.origin==='prospects'?[sproutsPlatform,...Object.keys(exampleDestinations).map(engagementConnector).filter(Boolean)]:[sproutsPlatform];
  }
  const platformLogo=p=>p.logo?'<img src="'+E(p.logo)+'" alt="" aria-hidden="true">':'';
  function providerCampaigns(platforms){
    return platforms.filter(p=>p.id!=='sprouts').flatMap(platform=>[...new Set(recentOutboundCampaigns(platform.id).concat(exampleDestinations[platform.id]))]
      .map((name,index)=>({id:'connector-'+platform.id+'-'+index,name,platform,detail:platform.name+' · Demo campaign'})));
  }
  function filteredCampaignTargets(platforms,query){
    const r=campaignReview;
    const local=campaignTargets().map(c=>({...c,platform:sproutsPlatform,detail:[r.origin==='prospects'?'Sprouts':'',...c.channels].filter(Boolean).join(' · ')||'No channels yet'}));
    const keyword=query.trim().toLowerCase();
    return local.concat(providerCampaigns(platforms))
      .filter(c=>(!r.platform||r.platform==='all'||c.platform.id===r.platform)
        &&[c.name,c.status,c.detail].join(' ').toLowerCase().includes(keyword));
  }
  function platformPills(){
    return '<div class="seg source-campaign-platforms" role="group" aria-label="Filter campaigns by platform">'+
      [{id:'all',name:'All'},...campaignPlatforms()].map(p=>'<button type="button" data-platform="'+p.id+'" aria-pressed="'+(campaignReview.platform===p.id)+'" class="'+(campaignReview.platform===p.id?'on':'')+'" onclick="SourceContactsFlow.campaignPlatform(this.dataset.platform)">'+platformLogo(p)+E(p.name)+'</button>').join('')+'</div>';
  }
  function campaignPlatform(id){
    campaignReview.platform=id;
    document.querySelectorAll('.source-campaign-platforms button').forEach(button=>{
      const selected=button.dataset.platform===id;
      button.classList.toggle('on',selected);
      button.setAttribute('aria-pressed',selected);
    });
    searchCampaigns(campaignReview.query||'');
  }
  function campaignFlowFooter(primary,back=''){
    return (back?button(I('chevL')+'Back',back)+'<span class="sp"></span>':'')+
      button('Cancel','closeModal()')+primary;
  }
  function pickCampaign(){
    const r=campaignReview;
    r.segmentMode ||= 'static';
    r.platform ||= 'all';
    const flow=r.origin!=='discover';
    const attachment=r.attachment;
    const searchField='<label class="psearch"><span>'+I('search')+'</span><input type="search" aria-label="Search campaigns" placeholder="Search campaigns" oninput="SourceContactsFlow.searchCampaigns(this.value)"></label>'+
      (r.origin==='prospects'?platformPills():'')+'<div id="sourceCampaignTargets" class="segment-picker-list"></div>';
    const membership=r.segmentId&&!attachment&&!r.manualOnly?'<fieldset class="source-resolution"><legend>Segment membership</legend>'+[
      ['static','Current members only',flow?'Add the contacts in this segment today.':'Add a snapshot of this segment.'],
      ['dynamic','Keep adding new members',flow?'Enroll contacts as they join the segment.':'Link this segment to the campaign.']
    ].map(([mode,label,detail])=>'<label class="source-choice source-conflict-choice '+(r.segmentMode===mode?'is-selected':'')+'"><input type="radio" name="sourceSegmentMode" value="'+mode+'" '+(r.segmentMode===mode?'checked':'')+' onchange="SourceContactsFlow.segmentMode(this)"><span class="source-radio"></span><span class="source-choice-copy"><strong>'+label+'</strong><small>'+detail+'</small></span></label>').join('')+'</fieldset>':'';
    const attachmentTitle=attachment?.current?'Switch campaign':'Attach campaign';
    const attachmentLead=attachment?.current
      ?'New members of '+r.sourceSegment+' will join the selected campaign. Existing contacts stay in '+attachment.current.name+'.'
      :'Eligible new members of '+r.sourceSegment+' will join the selected campaign automatically.';
    const pickerAction=attachment
      ?'<button type="button" id="sourceCampaignAttach" class="btn primary sm" disabled onclick="SourceContactsFlow.commitSegmentAttachment()">'+attachmentTitle+'</button>'
      :button((flow?I('plus'):'')+'Create new campaign','SourceContactsFlow.newCampaign()');
    const selectedLead=r.ids.length+(r.ids.length===1?' contact selected.':' contacts selected.');
    modal(attachment?attachmentTitle:'Add contacts to campaign',attachment?attachmentLead:selectedLead,
      membership+(flow?'<section class="source-flow-section" aria-labelledby="sourceCampaignTargetLabel"><h4 id="sourceCampaignTargetLabel">Destination campaign</h4>'+searchField+'</section>':searchField),
      campaignFlowFooter(pickerAction),'send','',flow?'picker':'');
    document.querySelector('.source-contacts-dialog').classList.add('source-campaign-conflict','source-campaign-picker');
    const search=document.querySelector('.source-campaign-picker input[type="search"]');
    search.value=r.query||'';
    searchCampaigns(search.value);
    bindCampaignDialog(search);
  }
  function searchCampaigns(query){
    const r=campaignReview;
    r.query=query;
    const host=document.getElementById('sourceCampaignTargets');
    if(!host)return;
    const linked=r.attachment?.current?.id;
    const showBrands=r.origin==='prospects';
    const targets=r.visibleTargets=filteredCampaignTargets(campaignPlatforms(),query);
    if(r.attachment&&!targets.some(c=>c.id===r.target))r.target=null;
    host.innerHTML=targets.map(c=>{
      const selected=r.target===c.id;
      const state=r.attachment?' aria-pressed="'+selected+'"'+(linked===c.id?' disabled':''):'';
      const mark=showBrands?platformLogo(c.platform):E(window.SproutsCampaigns.campaignEmoji(c.name));
      const status=linked===c.id?'<span class="pill lo">Current</span>':c.status?window.SproutsCampaigns.statusChip(c.status):'';
      return '<button type="button" class="segment-picker-row'+(r.attachment&&selected?' is-selected':'')+'" data-campaign-target="'+E(c.id)+'"'+state+' onclick="SourceContactsFlow.chooseCampaign(this.dataset.campaignTarget)"><span class="picker-mark'+(showBrands?' source-campaign-brand':'')+'" aria-hidden="true">'+mark+'</span><span class="picker-copy"><strong>'+E(c.name)+'</strong><small>'+E(c.detail)+'</small></span>'+status+(r.attachment?'<span class="source-attach-selected" aria-hidden="true">'+(selected?I('check'):'')+'</span>':I('chevR'))+'</button>';
    }).join('')||'<p class="muted" role="status">'+(query.trim()?'No matching campaigns.':'No campaigns available.')+'</p>';
    const create=host.closest('.source-contacts-dialog')?.querySelector('[onclick="SourceContactsFlow.newCampaign()"]');
    if(create)create.hidden=r.platform!=='all'&&r.platform!=='sprouts';
    const attachButton=document.getElementById('sourceCampaignAttach');
    if(attachButton)attachButton.disabled=!r.target;
  }
  function newCampaign(){
    const flow=campaignReview.origin!=='discover';
    const name=flow?E(campaignReview.campaignName||''):'';
    const next='<button class="btn primary sm" id="sourceNewCampaignReview" '+(name?'':'disabled ')+'onclick="SourceContactsFlow.reviewNewCampaign()">Review contacts</button>';
    modal('Create a campaign','Save your selected contacts in a new draft.',
      '<label class="field"><span class="lbl">Campaign name</span><input class="textinput" id="sourceNewCampaign" maxlength="160" value="'+name+'" placeholder="e.g. Pricing follow-up" oninput="document.getElementById(\'sourceNewCampaignReview\').disabled=!this.value.trim()"></label>',
      campaignFlowFooter(next,flow?'SourceContactsFlow.backToCampaigns()':''),'send',flow?'':'SourceContactsFlow.backToCampaigns()',flow?'create':'');
    const input=document.getElementById('sourceNewCampaign');
    if(flow)input.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();reviewNewCampaign();}};
    bindCampaignDialog(input);
  }
  function reviewNewCampaign(){
    const name=document.getElementById('sourceNewCampaign')?.value.trim();
    if(!name)return;
    campaignReview.campaignName=name;
    chooseCampaign('new');
  }
  function chooseCampaign(id){
    const r=campaignReview;
    const target=r.visibleTargets?.find(c=>c.id===id);
    if(target&&target.platform.id!=='sprouts'){
      connectorOutbound={id:target.platform.id,kind:'campaign',ids:r.ids,target:target.name,choice:'enrich',owners:[],fromPicker:true};
      renderOutbound();
      return;
    }
    r.target=id;
    if(r.attachment){
      document.querySelectorAll('#sourceCampaignTargets [data-campaign-target]').forEach(row=>{
        const selected=row.dataset.campaignTarget===id;
        row.classList.toggle('is-selected',selected);
        row.setAttribute('aria-pressed',selected);
        row.querySelector('.source-attach-selected').innerHTML=selected?I('check'):'';
      });
      document.getElementById('sourceCampaignAttach').disabled=false;
      return;
    }
    if(r.origin==='discover'&&r.sourceSegment==='Website visitors')window.SproutsCampaigns.prepareVisitorConflictDemo(id,r.ids);
    r.choice='skip';r.choices={};r.consent=false;
    if(r.segmentId){
      const segment=window.SproutsCampaigns.intakeSegments().find(s=>s.id===r.segmentId);
      if(segment)r.ids=segment.contactIds;
    }
    review();
  }
  function commitSegmentAttachment(){
    const r=campaignReview;
    if(!r?.attachment||!r.target)return;
    const result=window.SproutsCampaigns.setSegmentCampaignAttachment(r.target,r.segmentId,r.attachment.current?.id||null);
    if(!result){
      toast('The attachment changed or could not be saved. Reopen the picker and try again.');
      return;
    }
    r.callback?.(result);
    cancelCampaignReview();
    toast('New segment members will join '+E(result.name)+'.');
  }
  function guard(ids,target,callback,back,options={}){
    const returnFocus=()=>document.querySelector('#campaigns [data-cp="add-contacts"]');
    campaignReview={ids:[...ids],target,choices:{},origin:'campaigns',callback,back,returnFocus,...options};
    review();
  }
  function intakeContext(r){
    return {...r,source:r.source||(r.origin==='segments'?{type:'Segment',name:r.sourceSegment||'Segment',segmentId:r.segmentId,mode:r.segmentMode||'static'}:{type:'Prospects',name:r.origin==='discover'?'Global Search':'Prospects'})};
  }
  function cancelCampaignReview(){
    const r=campaignReview;
    campaignReview=null;
    if(connectorOutbound?.fromPicker)connectorOutbound=null;
    closeModal();
    requestAnimationFrame(()=>r?.returnFocus?.()?.focus({preventScroll:true}));
  }
  function bindCampaignDialog(focus){
    const card=document.querySelector('#overlays .source-contacts-dialog');
    const close=card.querySelector('[aria-label="Close dialog"]');
    close.onclick=cancelCampaignReview;
    const cancel=[...card.querySelectorAll('.mo-foot button')].find(button=>button.textContent==='Cancel');
    cancel?.addEventListener('click',event=>{
      event.stopImmediatePropagation();
      cancelCampaignReview();
    },{capture:true});
    card.previousElementSibling.onclick=cancelCampaignReview;
    card.onkeydown=event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelCampaignReview();return;}
      if(event.key!=='Tab')return;
      const elements=[...card.querySelectorAll('button:enabled,input:enabled,summary')].filter(node=>node.getClientRects().length);
      const edge=event.shiftKey?elements[0]:elements.at(-1);
      if(document.activeElement!==edge&&!(event.shiftKey&&document.activeElement?.matches('h3[tabindex="-1"]')))return;
      event.preventDefault();
      (event.shiftKey?elements.at(-1):elements[0])?.focus();
    };
    (focus||close).focus({preventScroll:true});
    if(focus?.matches('h3'))queueMicrotask(()=>requestAnimationFrame(()=>{
      if(card.dataset.campaignStep==='review'&&focus.isConnected&&document.activeElement===close)focus.focus({preventScroll:true});
    }));
  }
  function review(){
    const r=campaignReview,api=window.SproutsCampaigns;
    const flow=r.origin!=='discover';
    const source=intakeContext(r).source;
    const attachment=source.mode==='dynamic'?api.segmentCampaignAttachments()[source.segmentId]:null;
    r.previousAttachment=attachment?.id||null;
    const attachmentNote=attachment&&attachment.id!==r.target
      ?'<div class="source-risk source-intake-summary">'+I('refresh')+'<span><strong>New members will switch to this campaign.</strong><small>Existing contacts keep their enrollment in '+E(attachment.name)+'.</small></span></div>':'';
    const records=new Map(api.audiencePeople().concat(r.records||[]).map(p=>[p.id,p]));
    const people=r.ids.map(id=>records.get(id)).filter(Boolean);
    const initial=api.planIntake(r.target,r.ids,{},r.consent,intakeContext(r));
    const conflictIds=new Set(initial.rejected.filter(row=>row.reason==='Already in an active campaign').map(row=>row.id));
    const memberships=initial.memberships.filter(row=>conflictIds.has(row.contactId));
    const byPerson=new Map(memberships.map(m=>[m.contactId,m.campaigns]));
    r.memberships=memberships;
    r.choice ||= 'skip';
    const sortedPeople=[...people].sort((a,b)=>Number(byPerson.has(b.id))-Number(byPerson.has(a.id)));
    const contactLabel=flow?'View '+people.length+(people.length===1?' contact':' contacts'):people.length+' selected · '+(memberships.length?memberships.length+' in active campaigns':'No active conflicts');
    const contactReview=people.length||!flow?'<details class="source-conflict-people '+(memberships.length?'':'source-no-conflicts')+'"><summary>'+(flow?I('users'):'')+'<span class="source-conflict-copy"><strong>'+contactLabel+'</strong></span><span class="source-conflict-expand">'+I('chevD')+'</span></summary><div class="source-review-list">'+sortedPeople.map(c=>conflictPersonRow(c,byPerson.get(c.id)||[],flow)).join('')+'</div></details>':'';
    const catchAll=people.filter(c=>status(c)==='catch-all');
    const target=campaignTargets().find(c=>c.id===r.target);
    const name=r.target==='new'?r.campaignName:target?.name||'this campaign';
    const runningTarget=target?.status==='Running';
    const lead=flow?(runningTarget?'New contacts can enter at the next eligible sending window.':'Review who can join this campaign.'):
      (runningTarget?'Adding to '+name+'. New contacts can enter the sequence at the next eligible sending window.':'Adding to '+name+'. Review who can join this campaign.');
    const consent=catchAll.length?warning(catchAll.length+' catch-all '+(catchAll.length===1?'email is':'emails are')+' awaiting consent.')+'<label class="source-enrichment source-consent"><input type="checkbox" id="campaignCatchAllConsent" onchange="SourceContactsFlow.refreshAudienceReview()"><span class="us-checkbox" aria-hidden="true">'+I('check')+'</span><span>Include catch-all emails in this campaign</span></label>':'';
    const resolution=memberships.length?'<div class="source-resolution-heading"><strong>'+(flow?'Contacts in active campaigns':'How should we handle these contacts?')+'</strong><span>Applies to all '+memberships.length+(memberships.length===1?' contact':' contacts')+' with active campaigns.</span></div><div class="source-resolution" role="radiogroup" aria-label="Resolve campaign conflicts">'+[
        ['skip','Skip these contacts','Leave their current campaigns as they are.'],
        ['move','Move to this campaign','Stop their current sequences and add them here.'],
        ['both','Keep in both campaigns','May cause duplicate outreach.']
      ].map(([value,label,detail])=>'<label class="source-choice source-conflict-choice '+(r.choice===value?'is-selected':'')+'"><input type="radio" name="sourceResolution" value="'+value+'" '+(r.choice===value?'checked':'')+' onchange="SourceContactsFlow.resolveAll(this.value)"><span class="source-radio"></span><span class="source-choice-copy"><strong>'+label+'</strong><small>'+detail+'</small></span></label>').join('')+'</div>':'';
    const targetStatus=target?.status||(r.target==='new'?'Draft':'');
    const destination=flow?'<div class="source-flow-destination"><span class="picker-mark" aria-hidden="true">'+E(api.campaignEmoji(name))+'</span><span class="source-flow-destination-name"><small>Destination</small><strong>'+E(name)+'</strong></span>'+(targetStatus?api.statusChip(targetStatus):'')+'</div>':'';
    const summary='<div id="sourceIntakeSummary" aria-live="polite"></div>';
    const forward='<button id="sourceIntakeCommit" class="btn primary sm" onclick="SourceContactsFlow.commit()">Add contacts</button>';
    const back=flow&&r.target==='new'?'SourceContactsFlow.newCampaign()':'SourceContactsFlow.backToCampaigns()';
    const reviewDetails=flow?(resolution?'<section class="source-flow-section">'+resolution+'</section>':'')+contactReview:contactReview+resolution;
    modal(!flow&&memberships.length?'Contacts already in a campaign':'Review campaign audience',lead,
      destination+attachmentNote+summary+consent+reviewDetails,
      campaignFlowFooter(forward,flow?back:''),'route',flow?'':back,flow?'review':'');
    const card=document.querySelector('.source-contacts-dialog');
    card.classList.add('source-campaign-conflict');
    const consentInput=document.getElementById('campaignCatchAllConsent');if(consentInput)consentInput.checked=!!r.consent;
    refreshAudienceReview();
    const heading=flow?card.querySelector('h3'):null;
    bindCampaignDialog(heading);
  }
  function refreshAudienceReview(){
    const r=campaignReview;
    r.consent=!!document.getElementById('campaignCatchAllConsent')?.checked;
    const plan=window.SproutsCampaigns.planIntake(r.target,r.ids,r.choices,r.consent,intakeContext(r));
    const reasons=new Map();
    for(const {reason} of plan.rejected)reasons.set(reason,(reasons.get(reason)||0)+1);
    const counts=plan.added+' to add'+(plan.updated?' · '+plan.updated+' to update':'')+' · '+plan.rejected.length+' to skip';
    const details='<strong>'+counts+'</strong>'+[...reasons].map(([reason,count])=>'<small>'+count+' · '+E(reason)+'</small>').join('');
    const summary=document.getElementById('sourceIntakeSummary');
    if(r.origin==='discover')summary.innerHTML=plan.accepted.length?'<div class="source-risk source-intake-summary">'+I('users')+'<span>'+details+'</span></div>':'<div class="source-risk" role="note">'+I('warning')+'<span><strong>No contacts can be added</strong>'+details+'</span></div>';
    else{
      const outcome=[['To add',plan.added],...(plan.updated?[['To update',plan.updated]]:[]),['To skip',plan.rejected.length]];
      const breakdown=[...reasons].map(([reason,count])=>'<li><span>'+E(reason)+'</span><strong>'+count+'</strong></li>').join('');
      const pending=plan.awaitingVerification.length;
      const verificationNote=pending?'<p class="df-credit-line">'+pending+(pending===1?' contact needs':' contacts need')+' email verification before outreach. Verify from the Contacts table.</p>':'';
      summary.innerHTML='<dl class="source-flow-outcome" aria-label="Enrollment outcome">'+outcome.map(([label,count])=>'<div><dt>'+label+'</dt><dd>'+count+'</dd></div>').join('')+'</dl>'+verificationNote+
        (!plan.accepted.length?'<p class="source-flow-no-add">'+I('warning')+'No contacts can be added</p>':'')+
        (breakdown?'<ul class="source-flow-reasons" aria-label="Reasons for skipped contacts">'+breakdown+'</ul>':'');
    }
    const button=document.getElementById('sourceIntakeCommit');
    const reportOnly=r.afterCommit&&plan.rejected.length>0;
    button.disabled=!plan.accepted.length&&!reportOnly;
    button.textContent=!plan.accepted.length&&reportOnly?'View skipped rows':r.target==='new'?'Create draft':plan.added?'Add '+plan.added+(plan.added===1?' contact':' contacts'):plan.updated?'Update contacts':'Add contacts';
  }
  function resolveAll(value){
    campaignReview.choice=value;campaignReview.memberships.forEach(x=>campaignReview.choices[x.contactId]=value);
    document.querySelectorAll('.source-resolution .source-choice').forEach(el=>el.classList.toggle('is-selected',el.querySelector('input').checked));
    refreshAudienceReview();
  }
  function commit(){
    const r=campaignReview;if(!r)return;
    const api=window.SproutsCampaigns;
    const plan=api.planIntake(r.target,r.ids,r.choices,r.consent,intakeContext(r));
    if(!plan.accepted.length){
      if(r.afterCommit&&plan.rejected.length){closeModal();campaignReview=null;r.callback?.({...plan,skipped:plan.rejected.length});}
      return;
    }
    const result=api.commitIntake(r.target,r.ids,r.choices,r.consent,intakeContext(r));
    if(!result){const summary=document.getElementById('sourceIntakeSummary');summary.innerHTML='<div class="source-risk" role="alert">'+I('warning')+'<span><strong>Contacts could not be saved</strong><small>Check whether the campaign is still available and try again.</small></span></div>';return;}
    campaignReview=null;closeModal();
    if(r.afterCommit)r.callback?.(result);
    else if(r.callback)r.callback(result.ids);
    else if(r.origin==='prospects')pClearSel();
    else if(r.origin==='discover')clearContactSelection();
    const link='SproutsCampaigns.openAudience(\''+E(result.id)+'\')';
    toast(result.added+' added · '+result.skipped+' skipped'+(result.updated?' · '+result.updated+' updated':''),{label:'Open campaign contacts',fn:link});
  }
  // Connected engagement destinations share the selected-contact action menu.
  // The Sprouts campaign action above keeps its own audience review and state.
  const engagementConnector=id=>window.SproutsConnectors?.get?.().find(x=>x.id===id&&x.connected);
  const outboundLabel=kind=>kind==='sequence'?'sequence':'campaign';
  const hasOutboundEmail=c=>!!c?.verified&&typeof c.email==='string'&&c.email.includes('@')&&!/^not verified$/i.test(c.email);
  const selectedOutboundContacts=()=>CONTACTS.filter(c=>S.pContactSel.has(c.id));
  const outboundStorageKey=()=> 'sprouts-engagement-outbound:'+(window.WorkspaceFlow?.active?.()?.id||'default');
  function recentOutboundCampaigns(connector){
    try{
      return (JSON.parse(localStorage.getItem(outboundStorageKey())||'[]')).filter(entry=>entry.connector===connector&&entry.kind==='campaign').map(entry=>entry.target);
    }catch{return [];}
  }
  function recordOutbound(entry){
    try{
      const existing=JSON.parse(localStorage.getItem(outboundStorageKey())||'[]');
      const without=existing.filter(item=>item.id!==entry.id);
      without.unshift(entry);
      localStorage.setItem(outboundStorageKey(),JSON.stringify(without.slice(0,30)));
      return true;
    }catch{return false;}
  }
  function outboundOwnerChoices(x){
    const mappings=window.SproutsConnectorMappings;
    const state=mappings?.ensure?.(x);
    const names=mappings?.ownerOptions?.(x)||[];
    const tool=state?.users?.tool||[];
    const connectedEmail=(x.account||'').trim().toLowerCase();
    const raw=names.map(item=>typeof item==='string'?tool.find(user=>user.name===item)||{name:item,email:''}:item);
    const connected=tool.find(user=>user.email?.trim().toLowerCase()===connectedEmail)||{id:'connected-account',name:x.connectedBy||connectedEmail||'Connected account',email:x.account||''};
    raw.unshift(connected);
    const seen=new Set();
    return raw.filter(user=>{const key=(user.email||user.name||'').trim().toLowerCase();if(!key||seen.has(key))return false;seen.add(key);return true;});
  }
  const outboundAvatar=user=>'<span class="cn-owner-avatar" data-tone="'+E(user?.tone||'blue')+'" aria-hidden="true"><span class="cn-owner-initials">'+E(user?.initials||user?.name?.split(/\s+/).map(part=>part[0]).join('').slice(0,2).toUpperCase()||'?')+'</span>'+(user?.photo?'<img src="'+E(user.photo)+'" alt="" onerror="this.remove()">':'')+'</span>';
  function outbound(id,kind){
    const x=engagementConnector(id),ids=selectedOutboundContacts().map(c=>c.id);
    if(!x){toast('Connect '+(id==='salesloft'?'Salesloft':'Outreach')+' before adding contacts.');return;}
    if(!ids.length){toast('Select contacts first.');return;}
    closePop();
    const owners=kind==='sequence'?outboundOwnerChoices(x):[];
    connectorOutbound={id,kind,ids,target:kind==='sequence'&&typeof x.resource==='string'?x.resource:'',choice:'enrich',owners,owner:owners[0]?.email||owners[0]?.name||''};
    renderOutbound();
  }
  function outboundOwner(){return connectorOutbound?.owners.find(user=>(user.email||user.name)===connectorOutbound.owner);}
  function renderOutbound(){
    const r=connectorOutbound;if(!r)return;
    const x=engagementConnector(r.id);if(!x){closeModal();toast('This connection is no longer available.');return;}
    const people=CONTACTS.filter(c=>r.ids.includes(c.id)),missing=people.filter(c=>!hasOutboundEmail(c));
    const noun=outboundLabel(r.kind),title=r.kind==='sequence'?'Send to Sequence':'Add to Campaign';
    const owner=outboundOwner();
    const target=r.fromPicker
      ?'<div class="source-flow-destination"><span class="picker-mark source-campaign-brand" aria-hidden="true">'+platformLogo(x)+'</span><span class="source-flow-destination-name"><small>'+E(x.name)+'</small><strong>'+E(r.target)+'</strong></span></div>'
      :'<label class="field source-outbound-target"><span class="lbl">'+(r.kind==='sequence'?'Sequence':'Campaign')+'</span><input class="textinput" id="sourceOutboundTarget" autocomplete="off" placeholder="Enter '+noun+' name" value="'+E(r.target)+'" oninput="SourceContactsFlow.outboundTarget(this.value)"></label>';
    const ownerPicker=r.kind==='sequence'?'<div class="field source-outbound-owner"><span class="lbl">Assign owner</span><button type="button" class="selectbox" id="sourceOutboundOwner" aria-haspopup="menu" onclick="SourceContactsFlow.outboundOwnerMenu(event)">'+outboundAvatar(owner)+'<span class="source-outbound-owner-copy"><strong>'+E(owner?.name||'Choose owner')+'</strong><small>'+E(owner?.email||'')+'</small></span>'+I('chevD')+'</button><small class="source-outbound-helper">Owners are users in your '+E(x.name)+' account.</small></div>':'';
    const choices=missing.length?'<div class="source-outbound-missing"><strong>'+missing.length+' '+(missing.length===1?'contact has':'contacts have')+' no email.</strong><span>Enrich '+missing.length+' '+(missing.length===1?'contact':'contacts')+' (uses '+missing.length+' '+(missing.length===1?'credit':'credits')+').</span></div><div class="source-choice-group source-outbound-choices" role="radiogroup" aria-label="Contacts without email">'+[
      ['enrich','Enrich and add when ready','Continue now. These contacts will be added when enrichment finishes.','sparkle'],
      ['skip','Skip them for now','Add only contacts that already have an email.','arrowR']
    ].map(([value,label,detail,icon])=>'<label class="source-choice '+(r.choice===value?'is-selected':'')+'"><input type="radio" name="sourceOutboundChoice" value="'+value+'" '+(r.choice===value?'checked':'')+' onchange="SourceContactsFlow.outboundChoice(this.value)"><span class="source-choice-icon">'+I(icon)+'</span><span class="source-choice-copy"><strong>'+label+'</strong><small>'+detail+'</small></span><span class="source-radio" aria-hidden="true"></span></label>').join('')+'</div>':'';
    const count=people.length+' selected '+(people.length===1?'contact':'contacts');
    const footerAction=button(r.kind==='sequence'?'Send to Sequence':r.fromPicker?'Add contacts':'Add to Campaign','SourceContactsFlow.commitOutbound()',true);
    modal(r.fromPicker?'Review '+x.name+' campaign':title,r.fromPicker?count+'. This preview saves the action locally.':count+' · '+x.name,
      target+ownerPicker+choices+'<p id="sourceOutboundError" class="s04-error" role="alert"></p>',
      r.fromPicker?campaignFlowFooter(footerAction):button('Cancel','closeModal()')+'<span class="sp"></span>'+footerAction,
      r.fromPicker||r.kind==='sequence'?'send':'users',r.fromPicker?'SourceContactsFlow.backFromProvider()':'',r.fromPicker?'outbound':'');
    const card=document.querySelector('.source-contacts-dialog');
    card?.classList.add('source-connector-outbound');
    if(r.fromPicker)bindCampaignDialog(card.querySelector('h3'));
  }
  function outboundTarget(value){if(connectorOutbound)connectorOutbound.target=value;}
  function outboundChoice(value){
    if(!connectorOutbound||!['enrich','skip'].includes(value))return;
    connectorOutbound.choice=value;
    document.querySelectorAll('.source-outbound-choices .source-choice').forEach(el=>el.classList.toggle('is-selected',el.querySelector('input').value===value));
  }
  function outboundOwnerMenu(event){
    if(!connectorOutbound)return;
    event.stopPropagation();const trigger=event.currentTarget;
    popover(trigger,connectorOutbound.owners.map((user,index)=>'<button type="button" class="pop-item source-outbound-owner-option '+((user.email||user.name)===connectorOutbound.owner?'on':'')+'" role="menuitemradio" aria-checked="'+((user.email||user.name)===connectorOutbound.owner)+'" onclick="SourceContactsFlow.chooseOutboundOwner('+index+')">'+outboundAvatar(user)+'<span><strong>'+E(user.name)+'</strong><small>'+E(user.email)+'</small></span>'+((user.email||'').toLowerCase()===String(engagementConnector(connectorOutbound.id)?.account||'').toLowerCase()?'<em>Connected account</em>':'')+((user.email||user.name)===connectorOutbound.owner?I('check'):'')+'</button>').join(''),Math.max(trigger.offsetWidth,290));
    const menu=document.querySelector('#popRoot .pop');if(menu){menu.setAttribute('role','menu');menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePop();trigger.focus();return;}if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const items=[...menu.querySelectorAll('button')],i=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();});menu.querySelector('[aria-checked="true"]')?.focus();}
  }
  function chooseOutboundOwner(index){
    const user=connectorOutbound?.owners[index];if(!user)return;
    connectorOutbound.owner=user.email||user.name;closePop();
    const button=document.getElementById('sourceOutboundOwner'),copy=button?.querySelector('.source-outbound-owner-copy');if(copy)copy.innerHTML='<strong>'+E(user.name)+'</strong><small>'+E(user.email)+'</small>';
    const avatar=button?.querySelector('.cn-owner-avatar');if(avatar)avatar.outerHTML=outboundAvatar(user);
    document.getElementById('sourceOutboundOwner')?.focus();
  }
  function commitOutbound(){
    const r=connectorOutbound;if(!r)return;
    const x=engagementConnector(r.id),error=document.getElementById('sourceOutboundError');
    if(!x){if(error)error.textContent='This connection is no longer available.';return;}
    if(!r.fromPicker)r.target=document.getElementById('sourceOutboundTarget')?.value.trim()||'';
    if(!r.target){if(error)error.textContent='Enter a '+outboundLabel(r.kind)+' name.';document.getElementById('sourceOutboundTarget')?.focus();return;}
    if(r.kind==='sequence'&&!outboundOwner()){if(error)error.textContent='Choose an owner.';return;}
    const people=CONTACTS.filter(c=>r.ids.includes(c.id)),ready=people.filter(hasOutboundEmail),missing=people.filter(c=>!hasOutboundEmail(c));
    const entry={id:'outbound-'+Date.now(),connector:r.id,kind:r.kind,target:r.target,owner:outboundOwner()?.email||null,addedIds:ready.map(c=>c.id),pendingIds:r.choice==='enrich'?missing.map(c=>c.id):[],skippedIds:r.choice==='skip'?missing.map(c=>c.id):[],at:new Date().toISOString()};
    if(!recordOutbound(entry)){if(error)error.textContent='The action could not be saved. Try again.';return;}
    connectorOutbound=null;campaignReview=null;closeModal();pClearSel();
    if(r.choice==='enrich'&&missing.length){
      missing.forEach(c=>running.set(c.id,'email'));
      enqueueTask('Enrich and add to '+x.name+' · '+missing.length+' '+(missing.length===1?'contact':'contacts'),async ({report})=>{
        let completed=0,credits=0;const failed=[];
        for(const c of missing){
          await new Promise(resolve=>setTimeout(resolve,450));
          const domain=acctById(c.acct)?.domain;
          if(!domain){failed.push({id:c.id,name:c.name,reason:'No company domain is available.'});}
          else{c.email=c.name.split(' ')[0].toLowerCase()+'@'+domain;c.verified=true;c.emailStatus='verified';entry.addedIds.push(c.id);entry.pendingIds=entry.pendingIds.filter(id=>id!==c.id);credits++;}
          running.delete(c.id);report(++completed/missing.length*100);refreshContactResults();
        }
        saveOutcomes();recordOutbound({...entry,at:new Date().toISOString()});
        return {total:missing.length,completed:missing.length-failed.length,credits,failed};
      },0,[...new Set(missing.map(c=>c.acct))],{contactIds:missing.map(c=>c.id),destination:{module:'prospects',entity:'contacts',connector:r.id}});
      toast(r.fromPicker?ready.length+' recorded locally · '+missing.length+' enriching.':ready.length+' added, '+missing.length+' enriching — they’ll be added when ready.');
    }else toast(r.fromPicker?ready.length+' recorded locally'+(missing.length?' · '+missing.length+' skipped':'')+'.':ready.length+' added'+(missing.length?', '+missing.length+' skipped':'')+' to '+x.name+'.');
  }
  const priorProspectBulkActions=openProspectBulkActions;
  openProspectBulkActions=function(event,entity){
    priorProspectBulkActions(event,entity);
    if(entity!=='contacts'||!S.pContactSel.size)return;
    const menu=document.querySelector('#popRoot .pop');if(!menu)return;
    const connectors=['salesloft','outreach'].map(engagementConnector).filter(Boolean);
    if(!connectors.length)return;
    menu.classList.add('source-outbound-actions');
    menu.insertAdjacentHTML('beforeend',connectors.map(x=>'<div class="pop-head">'+E(x.name)+'</div><button class="pop-item" onclick="SourceContactsFlow.outbound(\''+x.id+'\',\'campaign\')">'+I('users')+' Add to Campaign</button><button class="pop-item" onclick="SourceContactsFlow.outbound(\''+x.id+'\',\'sequence\')">'+I('send')+' Send to Sequence</button>').join(''));
  };
  window.SourceContactsFlow={configureAccounts:ids=>{ids=[...new Set(ids)].filter(id=>acctById(id));if(!ids.length)return;ensureAccountContacts(ids);request={ids,persona:'',per:2,email:true,phone:false,catchAll:false};configure();},open,configure,option,personaMenu,persona:i=>{request.persona=['',...personaIcpOptions()][i]||'';closePop();syncConfiguration();document.getElementById('sourceFlowPersona')?.focus();},adjust:d=>{request.per=Math.max(1,Math.min(10,request.per+d));syncConfiguration();},backToCampaigns:()=>{campaignReview.consent=!!document.getElementById('campaignCatchAllConsent')?.checked;if(campaignReview.back){closeModal();campaignReview.back();}else pickCampaign();},resolveAll,refreshAudienceReview,searchCampaigns,campaignPlatform,newCampaign,reviewNewCampaign,segmentMode(input){campaignReview.segmentMode=input.value;input.closest('fieldset').querySelectorAll('label').forEach(label=>label.classList.toggle('is-selected',label.contains(input)));},find,finish,editAccounts,applyAccounts,campaign,chooseCampaign,commitSegmentAttachment,guard,resolve:(id,v)=>campaignReview.choices[id]=v,commit,outbound,outboundTarget,outboundChoice,outboundOwnerMenu,chooseOutboundOwner,commitOutbound,backFromProvider(){connectorOutbound=null;pickCampaign();}};
})();
