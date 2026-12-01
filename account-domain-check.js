/* Shared, fixture-only company identity resolution. No provider lookup or production writes. */
(() => {
  'use strict';
  const companies = {
    philips: {id:'philips',name:'Philips',domain:'philips.com',linkedin:'linkedin.com/company/philips/',description:'Health technology · Amsterdam',mark:'assets/companies/philips.png',capture:'assets/domain-previews/philips-healthcare.jpg',source:'Philips Healthcare regional site'},
    phillips66: {id:'phillips66',name:'Phillips 66',domain:'phillips66.com',linkedin:'linkedin.com/company/phillips-66/',description:'Energy · Houston',initials:'66',capture:'assets/domain-previews/phillips-66.jpg',source:'phillips66.com'},
    healthcare: {id:'healthcare',name:'Philips Healthcare',domain:'philips.com/healthcare',linkedin:'linkedin.com/showcase/philips-healthcare/',description:'Healthcare business · Philips',mark:'assets/companies/philips.png',capture:'assets/domain-previews/philips-ultrasound.jpg',source:'Philips Healthcare ultrasound page'},
    long: {id:'long',name:'Philips Healthcare Europe',domain:'european-medical-imaging-and-healthtech-division.philips.example',linkedin:'linkedin.com/company/philips-healthcare-europe-imaging-and-clinical-solutions/',description:'Illustrative regional identity',initials:'PH'}
  };
  const escape = value => esc(String(value ?? ''));
  let current = null, timer = null, bulk = null, transitionTimer = null;
  const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function changeStep(render){
    clearTimeout(transitionTimer);
    const card=document.querySelector('.dc-modal .dc-card');
    if(!card||reducedMotion()){render();return;}
    card.classList.add('dc-step-leaving');
    transitionTimer=setTimeout(()=>{card.classList.remove('dc-step-leaving');render();},130);
  }
  const params = () => new URLSearchParams(location.search);
  const modeFor = name => {
    const override = params().get('domainCheck');
    if(['two','three','missing','none','clear','long','linkedins','both','website-missing','linkedin-missing','neither'].includes(override)) return override;
    return /^philip/i.test(name || '') ? 'two' : 'clear';
  };
  const candidates = mode => mode === 'three' ? [companies.philips,companies.phillips66,companies.healthcare] :
    mode === 'long' ? [companies.philips,companies.phillips66,companies.long] : [companies.philips,companies.phillips66];
  function website(value) {
    const text = String(value || '').trim();
    if(!text || /[\s<>"']/u.test(text)) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
      if(!['http:','https:'].includes(url.protocol) || !url.hostname.includes('.') || url.username || url.password) return null;
      return url.hostname.toLowerCase() + (url.pathname === '/' ? '' : url.pathname.replace(/\/$/,''));
    } catch { return null; }
  }
  function linkedIn(value) {
    const text = String(value || '').trim();
    if(!text) return '';
    try {
      const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
      return /(^|\.)linkedin\.com$/i.test(url.hostname) && /^\/(company|showcase)\/[^/]+\/?$/i.test(url.pathname) ? url.hostname.toLowerCase() + url.pathname : null;
    } catch { return null; }
  }
  function close() {
    clearTimeout(timer);
    clearTimeout(transitionTimer);
    if(current?.source==='CRM import' && bulk){renderBulk();return;}
    const trigger = current?.trigger;
    current = null;
    closeModal();
    const fallback=document.querySelector('#pHeadActions button[onclick*="openImportMenu"]');
    if(trigger?.isConnected||fallback) setTimeout(()=>(trigger?.isConnected?trigger:fallback)?.focus({preventScroll:true}),0);
  }
  function keydown(event) {
    if(event.key === 'Escape'){event.preventDefault();event.stopPropagation();close();return;}
    const dialog = event.currentTarget.querySelector('[role="dialog"]');
    if(event.key === 'Tab'){
      const elements=[...dialog.querySelectorAll('button:not([disabled]),input:not([disabled])')];
      if(event.shiftKey && document.activeElement === elements[0]){event.preventDefault();elements.at(-1)?.focus();}
      else if(!event.shiftKey && document.activeElement === elements.at(-1)){event.preventDefault();elements[0]?.focus();}
    }
    if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(event.key) && document.activeElement.matches('[data-dc-choice]')){
      const rows=[...dialog.querySelectorAll('[data-dc-choice]')],index=rows.indexOf(document.activeElement);
      event.preventDefault();
      rows[(index+(event.key === 'ArrowDown'||event.key === 'ArrowRight' ? 1 : -1)+rows.length)%rows.length]?.focus();
    }
  }
  function focusAfterOpen(element){
    requestAnimationFrame(()=>requestAnimationFrame(()=>element?.isConnected&&element.focus({preventScroll:true})));
  }
  function shell(title,description,body,footer,icon='building',large=false) {
    S.modal='ai4-domain-check';
    const existing=document.querySelector('.dc-modal');
    if(!existing)document.getElementById('overlays').innerHTML='<div class="modal dc-modal"><div class="scrim" data-dc-cancel></div><section class="card pai-ai4-add-card dc-card" role="dialog" aria-modal="true" aria-labelledby="dcTitle" aria-describedby="dcSubtitle"></section></div>';
    const root=document.querySelector('.dc-modal'),card=root.querySelector('.dc-card');
    const before=existing?card.getBoundingClientRect().height:0;
    card.classList.remove('dc-acknowledging');
    card.classList.toggle('dc-card-wide',large);
    card.innerHTML='<header class="mo-head">'+paiAI4DialogHeading('dcTitle',title,description,icon)+'<button type="button" class="btn ghost icon pai-ai4-dialog-close" aria-label="Close" data-dc-cancel>'+ic('x','ic sm')+'</button></header><div class="mo-body">'+body+'</div><footer class="mo-foot">'+footer+'</footer>';
    if(before&&!reducedMotion()){
      card.style.height='auto';
      const after=card.getBoundingClientRect().height;
      card.style.height=before+'px';
      requestAnimationFrame(()=>{if(card.isConnected)card.style.height=after+'px';});
      setTimeout(()=>{if(card.isConnected)card.style.height='';},270);
    }
    card.classList.remove('dc-step-entering');
    void card.offsetWidth;
    card.classList.add('dc-step-entering');
    root.querySelector('.pai-ai4-dialog-copy p')?.setAttribute('id','dcSubtitle');
    root.querySelectorAll('[data-dc-cancel]').forEach(button=>button.addEventListener('click',close));
    if(!existing)root.addEventListener('keydown',keydown);
    return root;
  }
  function preview(candidate,unavailable=false,kind='company') {
    if(kind==='linkedin') return '<span class="dc-preview dc-preview-linkedin" role="img" aria-label="Illustrative LinkedIn company page cover for '+escape(candidate.name)+'; screenshot unavailable"><span class="dc-linkedin-cover" aria-hidden="true"><span class="dc-linkedin-cover-brand"><img src="assets/technology-logos/linkedin.svg" alt=""></span></span><span class="dc-linkedin-cover-body" aria-hidden="true"><span class="dc-linkedin-cover-avatar">'+(candidate.mark?'<img src="'+escape(candidate.mark)+'" alt="">':escape(candidate.initials||candidate.name[0]))+'</span><span class="dc-linkedin-cover-lines"><i></i><i></i></span></span></span>';
    if(unavailable || !candidate.capture) return '<span class="dc-preview dc-preview-empty" aria-label="Website screenshot unavailable">'+ic('globe','ic sm')+'<span>Website preview unavailable</span></span>';
    return '<span class="dc-preview" title="Captured from '+escape(candidate.source)+'"><img src="'+escape(candidate.capture)+'" alt="Website hero for '+escape(candidate.name)+'"><span class="dc-preview-label">Website</span></span>';
  }
  function choice(candidate,kind='company',unavailable=false) {
    const label=kind==='linkedin' ? candidate.linkedin : candidate.domain;
    return '<button type="button" class="dc-candidate'+(kind==='linkedin'?' dc-linkedin-choice':'')+'" data-dc-choice="'+escape(candidate.id)+'" aria-label="Choose '+escape(candidate.name)+'. Website '+escape(candidate.domain)+'. LinkedIn '+escape(candidate.linkedin)+'"><span class="dc-radio" aria-hidden="true"></span><span class="dc-preview-wrap">'+preview(candidate,unavailable,kind)+'</span><span class="dc-candidate-info"><span class="dc-candidate-main"><span class="dc-candidate-mark">'+(candidate.mark?'<img src="'+escape(candidate.mark)+'" alt="">':escape(candidate.initials||candidate.name[0]))+'</span><span class="dc-candidate-copy"><strong>'+escape(candidate.name)+'</strong><small>'+escape(candidate.description)+'</small></span></span><span class="dc-identity-lines"><span><b>Website</b><span title="'+escape(candidate.domain)+'">'+escape(candidate.domain)+'</span></span><span><b>LinkedIn</b><span title="'+escape(candidate.linkedin)+'">'+escape(candidate.linkedin)+'</span></span></span></span></button>';
  }
  function done(identity) {
    const action=current;
    if(!action)return;
    current=null;
    clearTimeout(timer);
    clearTimeout(transitionTimer);
    if(action.source==='CRM import' && bulk){action.onResolved?.(identity);return;}
    closeModal();
    if(action.onResolved) action.onResolved(identity);
    else if(action.continueToReview) {
      action.continueToReview(identity);
      const review=document.querySelector('.pai-ai4-credit-card .mo-body .pai-ai4-credit-selection');
      if(review && identity){
        const note=document.createElement('div');
        note.className='dc-review-identity';
        note.innerHTML='<strong>Company checked: '+escape(identity.name)+' · '+escape(identity.domain)+'</strong><span>Review credits before continuing. Saved account details are unchanged.</span>';
        review.after(note);
      }
    }
  }
  function acknowledge(identity,button){
    if(!current||document.querySelector('.dc-resolution'))return;
    if(button){
      button.classList.add('is-selected');
      button.setAttribute('aria-pressed','true');
      button.querySelector('.dc-radio').innerHTML=ic('check','ic sm');
    }
    document.querySelectorAll('.dc-modal button,.dc-modal input').forEach(item=>item.disabled=true);
    const destination=current.source==='CRM import'?'Updating your review…':current.continueToReview?'Opening credit review…':'Adding to Prospects…';
    const showAcknowledgement=()=>{
      if(!current)return;
      const root=shell(identity.name+' selected',identity.domain,'<div class="dc-resolution" role="status" aria-live="polite" tabindex="-1"><span class="dc-spinner" aria-hidden="true"></span><strong>'+destination+'</strong></div>','', 'building');
      const mark=root.querySelector('.pai-ai4-dialog-heading .ag-colored-glyph');
      if(mark){mark.classList.add('dc-identity-mark');mark.innerHTML=identity.mark?'<img src="'+escape(identity.mark)+'" alt="">':'<span>'+escape(identity.initials||identity.name.slice(0,2).toUpperCase())+'</span>';}
      root.querySelector('.dc-card').classList.add('dc-acknowledging');
      focusAfterOpen(root.querySelector('.dc-resolution'));
      timer=setTimeout(()=>done(identity),reducedMotion()?450:850);
    };
    timer=setTimeout(showAcknowledgement,reducedMotion()?80:260);
  }
  function showChecking() {
    const root=shell('Checking company','Comparing the available company records.','<div class="dc-resolution" role="status" aria-live="polite"><span class="dc-spinner" aria-hidden="true"></span><strong>Looking for the right company…</strong></div>','<span class="sp"></span><button type="button" class="btn ghost sm" data-dc-cancel>Cancel</button>','building');
    const companyMark=Object.values(companies).find(company=>company.name.toLowerCase()===current?.name?.toLowerCase() && company.mark);
    const mark=root.querySelector('.pai-ai4-dialog-heading .ag-colored-glyph');
    if(mark && companyMark){mark.classList.add('dc-identity-mark');mark.innerHTML='<img src="'+escape(companyMark.mark)+'" alt="">';}
    root.querySelector('.mo-foot [data-dc-cancel]').addEventListener('click',close);
    root.querySelector('.pai-ai4-dialog-close').focus({preventScroll:true});
  }
  function showCandidates() {
    if(!current)return;
    const mode=current.mode;
    if(mode==='none'||mode==='neither'||mode==='website-missing'){showCustom();return;}
    const linkedinStep=current.stage==='linkedin';
    const entries=linkedinStep
      ? current.website.id==='phillips66' ? [companies.phillips66] : [companies.philips,companies.healthcare]
      : mode==='linkedins' ? [companies.philips,companies.healthcare] : candidates(mode);
    const title=linkedinStep||mode==='linkedins'?'Choose the LinkedIn page':'Confirm the right company';
    const description=linkedinStep?'Choose the page that belongs to this website.':mode==='linkedins'?'We found more than one company page.':'The website and company record point to different businesses.';
    const root=shell(title,description,'<div class="dc-candidates" role="group" aria-label="'+(linkedinStep||mode==='linkedins'?'LinkedIn pages':'Candidate companies')+'">'+entries.map((item,index)=>choice(item,linkedinStep||mode==='linkedins'?'linkedin':'company',mode==='missing'&&index===1)).join('')+'</div><div class="dc-fixture-note">'+(linkedinStep||mode==='linkedins'?'Example records · LinkedIn previews unavailable':'Example records · website captures where available')+'</div>',
      '<button type="button" class="btn ghost sm" data-dc-none>None of these</button><span class="sp"></span><button type="button" class="btn ghost sm" data-dc-cancel>Cancel</button>', 'building');
    root.querySelector('.mo-foot [data-dc-cancel]').addEventListener('click',close);
    root.querySelector('[data-dc-none]').addEventListener('click',()=>changeStep(()=>showCustom()));
    root.querySelectorAll('[data-dc-choice]').forEach(button=>button.addEventListener('click',()=>{
      const selected=entries.find(item=>item.id===button.dataset.dcChoice);
      if(!selected)return;
      if(mode==='both' && !linkedinStep){button.classList.add('is-selected');button.querySelector('.dc-radio').innerHTML=ic('check','ic sm');root.querySelectorAll('[data-dc-choice]').forEach(item=>item.disabled=true);current.website=selected;current.stage='linkedin';timer=setTimeout(()=>changeStep(()=>showCandidates()),reducedMotion()?80:440);return;}
      if(linkedinStep)acknowledge({...current.website,linkedin:selected.linkedin},button);
      else if(mode==='linkedins')acknowledge({...companies.philips,linkedin:selected.linkedin},button);
      else acknowledge(selected,button);
    }));
    focusAfterOpen(root.querySelector('[data-dc-choice]'));
  }
  function showCustom(error='') {
    if(!current)return;
    const linkedinOnly=current.stage==='linkedin'||current.mode==='linkedins';
    current.manualFrom=current.stage;
    current.stage='manual';
    const fixedLinkedin=current.mode==='website-missing'?current.linkedinInput||companies.philips.linkedin:'';
    const chosenWebsite=current.website?.domain||website(current.websiteInput)||companies.philips.domain;
    const enteredWebsite=['two','three','missing','long','none','both','neither'].includes(current.mode)?'':current.websiteInput||'';
    const websiteField=linkedinOnly?'<div class="dc-field dc-field-readonly"><span>Website</span><strong title="'+escape(chosenWebsite)+'">'+escape(chosenWebsite)+'</strong></div>':'<label class="dc-field"><span>Website domain</span><input id="dcDomainInput" type="text" inputmode="url" autocomplete="url" placeholder="company.com" value="'+escape(enteredWebsite)+'" aria-describedby="dcInputHelp"></label><p id="dcInputHelp" class="dc-help">We check the format here; ownership is not verified.</p>';
    const root=shell(linkedinOnly?'Enter the LinkedIn page':'Enter the company website',linkedinOnly?'Enter the company page you recognise.':'None of these? Add the website you trust.','<form id="dcManualForm" novalidate>'+websiteField+'<label class="dc-field"><span>LinkedIn company page '+(linkedinOnly?'':'<small>Optional</small>')+'</span><input id="dcLinkedinInput" type="url" inputmode="url" placeholder="linkedin.com/company/…" value="'+escape(fixedLinkedin||current.linkedinInput||'')+'"></label>'+(error?'<p class="dc-error" role="alert">'+escape(error)+'</p>':'')+'</form>',
      '<button type="button" class="btn ghost sm" data-dc-back>Back</button><span class="sp"></span><button type="button" class="btn ghost sm" data-dc-cancel>Cancel</button><button type="submit" form="dcManualForm" class="btn primary sm">'+(linkedinOnly?'Use this page':'Use this website')+'</button>','globe');
    root.querySelector('.mo-foot [data-dc-cancel]').addEventListener('click',close);
    root.querySelector('[data-dc-back]').addEventListener('click',()=>{if(current.mode==='none'||current.mode==='neither'||current.mode==='website-missing'){close();return;}current.stage=current.manualFrom;changeStep(()=>showCandidates());});
    root.querySelector('#dcManualForm').addEventListener('submit',event=>{
      event.preventDefault();
      const domain=linkedinOnly?chosenWebsite:website(root.querySelector('#dcDomainInput').value),linkedin=linkedIn(root.querySelector('#dcLinkedinInput').value);
      if(!domain||linkedin===null||(linkedinOnly&&!linkedin)){root.querySelector('.dc-error')?.remove();const message=document.createElement('p');message.className='dc-error';message.setAttribute('role','alert');message.textContent=!domain?'Enter a valid website domain.':'Enter a LinkedIn company or showcase URL.';root.querySelector('#dcManualForm').append(message);(!domain?root.querySelector('#dcDomainInput'):root.querySelector('#dcLinkedinInput')).focus();return;}
      acknowledge({...(current.website||{}),id:'entered',name:current.website?.name||current.name,domain,linkedin,description:'Entered by user'});
    });
    focusAfterOpen(root.querySelector(linkedinOnly?'#dcLinkedinInput':'#dcDomainInput'));
  }
  const api=window.AccountDomainCheck={
    start({name,trigger,source='Account Intelligence',website:websiteInput='',linkedin:linkedinInput='',onResolved,continueToReview}) {
      if(!name||(!onResolved&&!continueToReview))return;
      clearTimeout(timer);clearTimeout(transitionTimer);
      const requested=params().get('domainCheck');
      const mode=requested ? modeFor(name) : !websiteInput && source!=='Account Intelligence' ? 'website-missing' : modeFor(name);
      current={name,trigger,source,mode,websiteInput,linkedinInput,onResolved,continueToReview,stage:'company',website:null};
      showChecking();
      timer=setTimeout(()=>{if(!current)return;if(current.mode==='clear'){const domain=website(websiteInput),linkedin=linkedIn(linkedinInput);if(domain&&linkedin!==null)done({id:'existing',name,domain,linkedin});else changeStep(()=>showCustom());}else if(current.mode==='linkedin-missing')done({...companies.philips,domain:website(websiteInput)||companies.philips.domain,linkedin:''});else changeStep(()=>showCandidates());},450);
    },
    bulk(){openBulk();},
    fixtureModes:['two','three','missing','none','clear','long','linkedins','both','website-missing','linkedin-missing','neither']
  };
  const sampleNames=['Philips','Phillips 66','Philips Healthcare','Northstar Medical','Mercury Energy','Blue Lake Health','Vector Systems','Atlas Energy','Pioneer Medical','Cedar Labs'];
  const makeRows=()=>Array.from({length:50},(_,index)=>({id:'CRM-'+String(index+1).padStart(3,'0'),name:sampleNames[index%sampleNames.length]+(index>=10?' '+(Math.floor(index/10)+1):''),domain:'',linkedin:'',status:'Needs review'}));
  function csvCell(value){const raw=String(value??'');return /[",\n]/.test(raw)?'"'+raw.replace(/"/g,'""')+'"':raw;}
  function download(){
    const columns=['account_id','account_name','website_domain','linkedin_url'];
    const data=[columns.join(','),...bulk.rows.map(row=>[row.id,row.name,row.domain,row.linkedin].map(csvCell).join(','))].join('\r\n');
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));
    link.href=url;link.download='company-identity-review-demo.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function parseCSV(text){
    const rows=[];let row=[],cell='',quoted=false;
    for(let i=0;i<text.length;i++){const char=text[i];if(char==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(char===','&&!quoted){row.push(cell);cell='';}else if((char==='\n'||char==='\r')&&!quoted){if(char==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=char;}
    row.push(cell);if(row.some(Boolean))rows.push(row);return rows;
  }
  async function upload(file){
    if(!file)return;
    const rows=parseCSV(await file.text()),columns=rows.shift()?.map(value=>value.trim().toLowerCase())||[];
    if(!['account_id','website_domain','linkedin_url'].every(column=>columns.includes(column))){bulk.report='Use the downloaded CSV columns: account_id, website_domain, linkedin_url.';renderBulk();return;}
    let updated=0,errors=0;
    for(const cells of rows){const record=Object.fromEntries(columns.map((column,index)=>[column,cells[index]||''])),target=bulk.rows.find(row=>row.id===record.account_id),domain=website(record.website_domain),linkedin=linkedIn(record.linkedin_url);if(!target||!domain||linkedin===null){errors++;continue;}target.domain=domain;target.linkedin=linkedin;target.status='Resolved';updated++;}
    bulk.report=updated+' '+(updated===1?'row':'rows')+' updated · '+errors+' '+(errors===1?'row needs':'rows need')+' correction. No accounts were imported.';renderBulk();
  }
  function renderBulk() {
    current={trigger:bulk.trigger};
    const end=Math.min(bulk.page*6,bulk.rows.length),start=(bulk.page-1)*6;
    const resolved=bulk.rows.filter(row=>row.status==='Resolved').length;
    const list=bulk.rows.slice(start,end).map(row=>{const isDone=row.status==='Resolved',philips=/^Philips(?: |$)/i.test(row.name),parts=row.name.split(' '),initials=/^Phillips 66/i.test(row.name)?'66':parts.length>1?parts[0][0]+parts[1][0]:row.name.slice(0,2),tone=(Number(row.id.slice(4))-1)%5;return '<div class="dc-bulk-row'+(isDone?' is-resolved':'')+'" data-bulk-row="'+escape(row.id)+'"><span class="dc-bulk-ident"><span class="dc-bulk-logo'+(philips?'':' dc-bulk-logo-tone-'+tone)+'" aria-hidden="true">'+(philips?'<img src="assets/companies/philips.png" alt="">':escape(initials.toUpperCase()))+'</span><span class="dc-bulk-name"><strong>'+escape(row.name)+'</strong><small>'+escape(row.id)+'</small></span></span><span class="dc-bulk-domain" title="'+escape(row.domain||'No domain selected')+'">'+escape(row.domain||'No domain selected')+'</span><span class="dc-bulk-status'+(isDone?' is-done':'')+'">'+(isDone?ic('check','ic sm'):'')+escape(row.status)+'</span><button type="button" class="btn ghost sm'+(isDone?' dc-bulk-edit':'')+'" data-bulk-id="'+escape(row.id)+'"'+(isDone?' aria-label="Change '+escape(row.name)+' identity" title="Change identity"':'')+'>'+(isDone?ic('edit','ic sm'):'Resolve')+'</button></div>';}).join('');
    const summary='<div class="dc-bulk-summary"><div class="dc-bulk-summary-copy"><strong>'+resolved+' of '+bulk.rows.length+' resolved</strong><span>CRM example · no accounts imported</span></div><div class="dc-bulk-tools"><button type="button" class="btn ghost sm" data-bulk-download>'+ic('download','ic sm')+' Download CSV</button><button type="button" class="btn ghost sm" data-bulk-upload>'+ic('upload','ic sm')+' Upload CSV</button><input type="file" accept=".csv,text/csv" data-bulk-file hidden></div></div>';
    const pager='<div class="dc-bulk-pager"><button type="button" class="pgbtn" data-page-back aria-label="Previous page" title="Previous page" '+(bulk.page===1?'disabled':'')+'>'+ic('chevL','ic xs')+'</button><span>'+(start+1)+'–'+end+' of '+bulk.rows.length+'</span><button type="button" class="pgbtn" data-page-next aria-label="Next page" title="Next page" '+(end===bulk.rows.length?'disabled':'')+'>'+ic('chevR','ic xs')+'</button></div>';
    const root=shell('Review company identities','Resolve in Sprouts or take the CSV to your Data Ops team.',summary+'<div class="dc-bulk-progress" role="progressbar" aria-label="Companies resolved" aria-valuemin="0" aria-valuemax="'+bulk.rows.length+'" aria-valuenow="'+resolved+'"><span style="width:'+resolved/bulk.rows.length*100+'%"></span></div><div class="dc-bulk-list"><div class="dc-bulk-head" aria-hidden="true"><span>Company</span><span>Website</span><span>Status</span><span></span></div>'+list+'</div>'+pager+(bulk.report?'<p class="dc-bulk-report" role="status">'+escape(bulk.report)+'</p>':''),
      '<span class="sp"></span><button type="button" class="btn primary sm" data-dc-cancel>Done</button>','building',true);
    root.querySelector('.mo-foot [data-dc-cancel]').addEventListener('click',close);
    root.querySelectorAll('[data-bulk-id]').forEach(button=>button.addEventListener('click',()=>{
      const row=bulk.rows.find(item=>item.id===button.dataset.bulkId);
      bulk.activeId=row.id;
      api.start({name:row.name.replace(/ \d+$/,''),trigger:button,source:'CRM import',onResolved:identity=>{row.domain=identity.domain;row.linkedin=identity.linkedin||'';row.status='Resolved';bulk.report='';renderBulk();}});
    }));
    root.querySelector('[data-page-back]').addEventListener('click',()=>{bulk.page--;renderBulk();});
    root.querySelector('[data-page-next]').addEventListener('click',()=>{bulk.page++;renderBulk();});
    root.querySelector('[data-bulk-download]').addEventListener('click',download);
    root.querySelector('[data-bulk-upload]').addEventListener('click',()=>root.querySelector('[data-bulk-file]').click());
    root.querySelector('[data-bulk-file]').addEventListener('change',event=>upload(event.target.files[0]));
    focusAfterOpen(root.querySelector(bulk.activeId?'[data-bulk-id="'+bulk.activeId+'"]':'[data-bulk-id], [data-bulk-download]'));
  }
  function openBulk(){bulk={page:1,rows:makeRows(),report:'',trigger:document.activeElement,activeId:null};renderBulk();}
})();
