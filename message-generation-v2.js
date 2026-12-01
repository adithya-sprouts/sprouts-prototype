/* Sprouts V2 · message generation journey. Prototype-only: no credits or outreach are sent. */
(() => {
  'use strict';
  const STEPS = [
    {id:'email-1', group:'Email', label:'Email', channel:'email', icon:'mail'},
    {id:'email-2', group:'Email', label:'Follow up', channel:'email', icon:'undo'},
    {id:'email-3', group:'Email', label:'Second follow up', channel:'email', icon:'refresh'},
    {id:'linkedin-1', group:'LinkedIn', label:'LinkedIn message', channel:'linkedin'},
    {id:'linkedin-2', group:'LinkedIn', label:'Follow up', channel:'linkedin'},
    {id:'linkedin-3', group:'LinkedIn', label:'Second follow up', channel:'linkedin'},
    {id:'call', group:'Call script', label:'Call script', channel:'call'}
  ];
  const SETTINGS = {
    'Primary settings':['Offerings','Insights','Pain points','Features','Outcomes','Testimonials'],
    'Advanced settings':['Active customers']
  };
  const CONTEXT = {
    'Offerings':['GTM Audit','Purchase Prediction Model','Automated Outreach','Intent Signal Mapping','Marketing OS','AI Data Enrichment','Discover','Sprouts Platform'],
    'Insights':['Account growth and expansion','Buying committee changes'],
    'Pain points':['Disconnected GTM tools','Unclear purchase readiness','Manual prospect research','Low-quality account data','Unpredictable pipeline'],
    'Features':['Intent signal mapping','Contact enrichment','Account prioritization','Personalized outreach','Unified account workspace'],
    'Outcomes':['Focus on ready-to-buy accounts','Reduce manual research','Improve pipeline visibility','Align sales and marketing'],
    'Testimonials':['Sales and marketing alignment — customer story'],
    'Active customers':['Razorpay','BrowserStack','Aon']
  };
  const PROMPTS=['New prompt','Relevant introduction','Follow-up after a meeting','Invite to a working session','Saved prompt'];
  const DEFAULT_MODEL='Claude 4.5 Sonnet';
  const MODELS=[DEFAULT_MODEL];
  const FIELD_NAMES = ['Offerings','Active customers','Knowledge base','Insights','Pain points','Features','Testimonials','Outcomes','Accounts','Contacts'];
  const audienceDraftKey=()=> 'sprouts-prospect-messages:'+state.selected.slice().sort().join('|');
  const DRAFT_KEY = 'sprouts-message-campaign-draft';
  const html = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icon = name => typeof ic === 'function' ? ic(name,'ic sm') : '';
  const creditIcon = () => '<svg class="ic sm pm-credit-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 16C5.68629 16 3 13.3137 3 10C3 6.68629 5.68629 4 9 4C11.4597 4 13.5737 5.48012 14.5 7.59829M21 14C21 17.3137 18.3137 20 15 20C12.3841 20 10.1591 18.3259 9.33811 15.9906C9.11911 15.3677 9 14.6978 9 14C9 10.7998 11.5055 8.1847 14.6619 8.00937C14.7738 8.00315 14.8865 8 15 8C18.3137 8 21 10.6863 21 14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const state = {
    screen:'choose', method:'smart', people:[], selected:[], index:0, enabled:new Set(STEPS.map(s=>s.id)),
    tone:'Professional', prompt:'', improved:'', model:DEFAULT_MODEL, library:'New prompt', outputSteps:new Set(),
    assistant:false, assistantTab:'smart', settings:new Set(['Offerings','Insights','Pain points']),
    settingsOpen:'Primary settings', settingMenu:'', menuSearch:'', expanded:'email-1', reasonOpen:'',
    content:{}, edit:null, confirm:null, processing:false, processingLabel:'', synced:false,
    notice:'', generation:0, priorFocus:null, timer:null, processingReturn:'choose', inertBefore:[], savedDraft:null, regenerationResult:null, ownerDialog:false, ownerChoice:null
  };
  let root,sequenceResizeObserver,campaignEmailEditor;
  state.context=Object.fromEntries(Object.entries(CONTEXT).map(([k,v])=>[k,v.slice(0,k==='Testimonials'?0:2)]));
  state.contextOpen=new Set();
  state.promptCursor=0;
  state.disclosures=new Set(['profile-work']);
  state.profileOpen=false;
  state.enrichmentTab='context';state.enrichmentGroup='';state.enrichmentQuery='';state.enrichmentScope='all';state.keepEdited=true;
  const SETTING_ICONS={Offerings:'briefcase',Insights:'sparkle','Pain points':'target',Features:'settings',Outcomes:'check',Testimonials:'text','Active customers':'users'};
  // User-requested Lucide category glyphs, rendered from the installed lucide-react package.
  // Tile colors and material reuse the shared Agents treatment.
  const ENRICHMENT_ICONS={
    "Contact & company": {
      "tone": "blue",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-contact-round ic\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M16 2v2\"></path><path d=\"M17.915 21a6 6 0 10-12 0\"></path><path d=\"M8 2v2\"></path><circle cx=\"12\" cy=\"11\" r=\"4\"></circle><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect></svg>"
    },
    "Offerings": {
      "tone": "violet",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-tag ic\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z\"></path><circle cx=\"7.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"></circle></svg>"
    },
    "Insights": {
      "tone": "amber",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-lightbulb ic\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"></path><path d=\"M9 18h6\"></path><path d=\"M10 22h4\"></path></svg>"
    },
    "Pain points": {
      "tone": "orange",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-circle-alert ic\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\"></line><line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\"></line></svg>"
    },
    "Features": {
      "tone": "cyan",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-puzzle ic\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z\"></path></svg>"
    },
    "Outcomes": {
      "tone": "green",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-goal ic\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 13V2l8 4-8 4\"></path><path d=\"M20.561 10.222a9 9 0 1 1-12.55-5.29\"></path><path d=\"M8.002 9.997a5 5 0 1 0 8.9 2.02\"></path></svg>"
    },
    "Testimonials": {
      "tone": "pink",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-message-square-quote ic\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14 14a2 2 0 0 0 2-2V8h-2\"></path><path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\"></path><path d=\"M8 14a2 2 0 0 0 2-2V8H8\"></path></svg>"
    },
    "Active customers": {
      "tone": "violet",
      "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-handshake ic\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m11 17 2 2a1 1 0 1 0 3-3\"></path><path d=\"m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4\"></path><path d=\"m21 3 1 11h-2\"></path><path d=\"M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3\"></path><path d=\"M3 4h8\"></path></svg>"
    }
  };
  function enrichmentIcon(key){
    const glyph=ENRICHMENT_ICONS[key];
    return `<span class="pm-source-icon ag-colored-glyph enrichment-icon" data-tone="${glyph.tone}" aria-hidden="true">${glyph.svg}</span>`;
  }
  const channelIcon=channel=>channel==='email'?'mail':channel==='linkedin'?'li':channel==='call'?'phone':'message';
  const orb=()=>typeof savantOrbMarkup==='function'?savantOrbMarkup('mg-savant-orb','idle'):icon('sparkle');
  function disclosure(key,label,summary,body,glyph='tag'){
    const open=state.disclosures.has(key);
    return `<section class="mg-disclosure"><button class="mg-disclosure-trigger" data-action="disclosure" data-value="${html(key)}" aria-expanded="${open}" aria-controls="mg-section-${html(key)}">${icon(glyph)}<span><strong>${html(label)}</strong><small>${html(summary)}</small></span>${icon(open?'chevU':'chevD')}</button><div id="mg-section-${html(key)}" class="mg-disclosure-body" ${open?'':'hidden'}>${body}</div></section>`;
  }

  function normalizePerson(p, fallbackCompany='Philips') {
    const account = p.accountName || p.company || (typeof ACCTS!=='undefined'?ACCTS.find(a=>a.id===p.acct)?.name:null) || fallbackCompany;
    const profile = typeof paperAIProfileFor === 'function' ? paperAIProfileFor({...p,accountName:account,limitedProfile:!!p.limitedProfile||p.acct!=null}) : null;
    return {name:p.name || 'Contact', title:p.title || 'Contact', account,
      photo:p.photo || '', email:p.email || '', phone:p.phone||'Not available', verified:p.verified, activity:p.activity||'Not available', dept:p.dept||'', profile, sourcePerson:p, location:profile?.location||p.location || p.city || '',
      role:p.role || '', score:p.score, about:profile?.limitedProfile?'':profile?.about||'', history:profile?.history||[],education:profile?.education||[],signal:profile?.hooks?.[0]?.[0]||'', id:`${account}:${p.name}`};
  }
  function availablePeople(name) {
    const paper = typeof PAI_CONTACTS !== 'undefined' && Array.isArray(PAI_CONTACTS) ? PAI_CONTACTS : [];
    const all = typeof CONTACTS !== 'undefined' && Array.isArray(CONTACTS) ? CONTACTS : [];
    const ext = typeof PAPER_AI !== 'undefined' ? PAPER_AI.externalContact : null;
    let source = (ext?.name===name ? ext : null) || paper.find(p=>p.name===name) || all.find(p=>p.name===name);
    if (!source) source = {name:name||'Anita Rao',title:'VP RevOps',accountName:'Philips'};
    const first = normalizePerson(source, source.accountName || (paper.includes(source)?'Philips':'Account'));
    const related = [...paper.map(p=>normalizePerson(p,'Philips')),...all.map(p=>normalizePerson(p,'Account'))].filter(p=>p.account===first.account&&p.name!==first.name);
    const unique = [first,...related].filter((p,i,items)=>items.findIndex(x=>x.id===p.id)===i);
    return unique;
  }
  function current(){return state.people.find(p=>p.id===state.selected[state.index]) || state.people[0]}
  function selectedPeople(){return state.selected.map(id=>state.people.find(p=>p.id===id)).filter(Boolean)}
  function audienceMarkup(){
    const account=state.people[0]?.account||'this account';
    return `<div class="mg-section-heading"><div class="mg-section-title"><span class="mg-section-number" aria-hidden="true">01</span><h2 id="mg-audience-title">Audience</h2><span data-audience-count>${state.selected.length} selected</span></div><button class="btn ghost sm mg-add-people" data-action="add-people" aria-haspopup="dialog" aria-expanded="false">${icon('plus')} Add people from ${html(account)}</button></div><div class="mg-recipient-list">${selectedPeople().map(p=>`<label class="mg-recipient selected"><input type="checkbox" data-recipient="${html(p.id)}" checked>${avatar(p)}<span><strong>${html(p.name)}</strong><small>${html(p.title)} · ${html(p.account)}</small></span></label>`).join('')||'<p class="mg-audience-empty">No recipients selected. Add people to start your sequence.</p>'}</div>`;
  }
  function applyAudienceSelection(next,candidates){
    const allowed=new Set(candidates.map(p=>p.id));
    candidates.forEach(p=>{if(!state.people.some(existing=>existing.id===p.id))state.people.push(p)});
    state.selected=[...new Set([...state.selected.filter(id=>!allowed.has(id)),...next.filter(id=>allowed.has(id))])];
    state.index=0;
  }
  function editorSteps(){return state.campaign?.steps||STEPS}
  function chosenSteps(){return editorSteps().filter(step=>state.enabled.has(step.id))}
  const campaignReadOnly = person => !!(state.campaign?.readOnly || state.campaign?.isReadOnly?.(person?.sourcePerson));
  function visibleSteps(){return editorSteps().filter(step=>state.outputSteps.has(step.id))}
  function channelPosition(step,steps){
    const channelSteps=steps.filter(item=>item.channel===step.channel);
    return {number:channelSteps.findIndex(item=>item.id===step.id)+1,total:channelSteps.length};
  }
  function stepCredits(step){return state.confirm==='regenerate'||state.regenerating?(state.prospects?enrichmentTargets().filter(t=>t.step.id===step.id).length:state.selected.length):selectedPeople().filter(p=>!state.content[p.id]?.[step.id]?.body).length}
  function draftCount(){return selectedPeople().reduce((n,p)=>n+Object.values(state.content[p.id]||{}).filter(c=>c.body?.trim()).length,0)}
  function credits(){return chosenSteps().reduce((sum,step)=>sum+stepCredits(step),0)}
  function avatar(p, cls='mg-avatar'){
    return p.photo ? `<img class="${cls}" src="${html(p.photo)}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="${cls} mg-initials" hidden>${html(p.name.split(' ').map(x=>x[0]).slice(0,2).join(''))}</span>` : `<span class="${cls} mg-initials">${html(p.name.split(' ').map(x=>x[0]).slice(0,2).join(''))}</span>`;
  }
  function accountLogo(p){
    const name=p.account||'Account',initials=name.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase();
    const sourceLogo=typeof LOGO_PNG!=='undefined'?LOGO_PNG[name]:'';
    const accountLogo=typeof ACCTS!=='undefined'?ACCTS.find(account=>account.name===name)?.logo:'';
    const logo=sourceLogo||accountLogo||(name==='Philips'?'assets/companies/philips.png':'');
    return `<span class="pm-account-logo" aria-hidden="true">${logo?`<img src="${html(logo)}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="pm-account-logo-fallback" hidden>${html(initials)}</span>`:`<span class="pm-account-logo-fallback">${html(initials)}</span>`}</span>`;
  }
  function notify(message){state.notice=message;render();clearTimeout(state.noticeTimer);state.noticeTimer=setTimeout(()=>{state.notice='';renderNotice()},3600)}
  function renderNotice(){const n=root?.querySelector('.mg-notice');if(n){n.textContent=state.notice;n.hidden=!state.notice}}
  const enrichmentStartsOpen=()=>!window.matchMedia||window.matchMedia('(min-width:1101px)').matches;
  function open(name, options={}){
    document.querySelectorAll('#sprouts-message-flow.sm-exiting').forEach(el=>el.remove());
    if(root) close();
    clearTimeout(state.timer);
    state.campaign=options.campaign||null;
    state.priorFocus=options.returnFocus?.isConnected?options.returnFocus:document.activeElement;
    Object.assign(state,{screen:'choose',method:'smart',people:availablePeople(name),index:0,prompt:'',improved:'',assistant:false,assistantTab:'smart',expanded:'email-1',reasonOpen:'',content:{},edit:null,confirm:null,processing:false,synced:false,notice:'',generation:0,savedDraft:null,ownerDialog:false,ownerChoice:null});
    state.disclosures=new Set(['profile-work']);state.profileOpen=false;state.assistantTab='smart';
    state.enrichmentTab='context';state.enrichmentGroup='';state.enrichmentQuery='';state.enrichmentScope='all';state.keepEdited=true;
    state.model=DEFAULT_MODEL;state.library='New prompt';state.tone=state.campaign?'Mailbox voice':'Professional';state.context=Object.fromEntries(Object.entries(CONTEXT).map(([k,v])=>[k,v.slice(0,k==='Testimonials'?0:2)]));state.contextOpen=new Set();state.settings=new Set(Object.keys(CONTEXT).filter(k=>state.context[k].length));
    state.selected=[state.people[0].id];state.enabled=new Set(STEPS.map(s=>s.id));
    state.outputSteps=new Set();
    state.contactSearch='';state.prospects=!!options.people;state.regenerating=false;state.prospectsSetup=state.prospects;state.setupGenerating=false;state.origin=options.origin||'prospects';
    if(state.prospects&&!state.campaign){
      state.people=options.people.map(p=>normalizePerson(p,'Account'));
      state.selected=state.people.map(p=>p.id);
      state.method=options.method==='prompt'||options.method==='manual'?'prompt':'smart';
      state.screen=state.method==='prompt'?'prompt':'preview';state.assistant=enrichmentStartsOpen();state.disclosures.add('context');state.disclosures.add('instructions');state.contextOpen.add('Offerings');
      state.outputSteps=new Set(STEPS.map(s=>s.id));
      state.content=Object.fromEntries(state.people.map(p=>[p.id,Object.fromEntries(STEPS.map(s=>[s.id,{subject:'',body:'',context:[],edited:false}]))]));
      try{const saved=JSON.parse(localStorage.getItem(audienceDraftKey())||'null');if(saved?.content){state.content=saved.content;state.outputSteps=new Set(saved.stepIds);state.context=saved.context||state.context;state.tone=saved.tone||state.tone;state.prompt=saved.prompt||'';state.model=normalizeModel(saved.model);state.assistantTab=saved.method==='prompt'?'prompt':'smart';}}catch(_){}
      if(window.ProspectMessageLibrary){
        for(const person of state.people){
          const existing=window.ProspectMessageLibrary.rowsFor(person.sourcePerson||person);
          const copies=state.content[person.id]||(state.content[person.id]={});
          for(const row of existing){
            if(copies[row.id]?.body?.trim())continue;
            copies[row.id]={...copies[row.id],subject:row.subject||'',body:row.body,context:[],edited:false};
          }
        }
      }
      if(state.method==='smart')state.confirm='generate';
    }
    if(state.campaign){
      state.people=options.people.map(person=>({...normalizePerson(person,'Account'),id:String(person.id)}));
      state.selected=state.people.map(person=>person.id);
      state.index=Math.max(0,state.selected.indexOf(String(state.campaign.person)));
      state.enabled=new Set(editorSteps().map(step=>step.id));
      state.outputSteps=new Set(state.enabled);
      state.content=state.campaign.content;
      state.expanded=editorSteps().find(step=>step.id===state.campaign.step)?.id||editorSteps()[0]?.id||'';
      state.screen='preview';state.confirm=null;state.prospectsSetup=false;state.assistant=false;
      state.enrichmentScope='current';
      state.contactSearch=state.campaign.search||'';
      state.assistant=!!state.campaign.enrichmentOpen&&!campaignReadOnly(current());
    }
    state.enrichmentBaseline=enrichmentSnapshot();
    root=document.createElement('div');root.id='sprouts-message-flow';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','AI message generation');
    if(state.prospects){root.classList.add('mg-prospects-page');root.setAttribute('aria-label','Generate messages');}
    if(state.origin==='account-intelligence')root.classList.add('mg-account-intel-message');
    const host=state.campaign?.host;
    state.inertBefore=[];
    if(host){
      root.classList.add('mg-campaign-inline');
      host.append(root);
    }else{
      state.inertBefore=[document.getElementById('app'),document.getElementById('overlays')].filter(Boolean).map(el=>[el,el.inert]);
      state.inertBefore.forEach(([el])=>{el.inert=true});
      document.body.append(root);document.body.classList.add('mg-open');
    }
    root.addEventListener('click',onClick);root.addEventListener('input',onInput);root.addEventListener('change',onChange);root.addEventListener('keydown',onKeydown);
    render();root.querySelector('[data-action="close"]')?.focus({preventScroll:true});
  }
  function close(){
    if(!root)return;
    sequenceResizeObserver?.disconnect();
    window.SproutsMessageControls?.close();
    clearTimeout(state.timer);
    clearTimeout(state.noticeTimer);
    const embedded=!!state.campaign?.host;
    if(!embedded&&window.SproutsMotion)window.SproutsMotion.leave(root);else root.remove();
    root=null;state.campaign=null;
    if(embedded)return;
    document.body.classList.remove('mg-open');
    state.inertBefore.forEach(([el,wasInert])=>{el.inert=wasInert});
    if(state.origin==='prospects'&&typeof renderPBulk==='function')renderPBulk();
    if(state.origin==='account-intelligence')window.restoreAccountIntelMessageScroll?.();
    const fallback=state.origin==='segments'?document.querySelector('.sx-bulk [aria-label^="Generate messages for"]'):document.querySelector('#content > .bulkbar [aria-label="Generate messages"]');
    (state.priorFocus?.isConnected?state.priorFocus:fallback)?.focus?.({preventScroll:true});
  }
  function header(){
    if(state.prospects){
      const accountFlow=state.origin==='account-intelligence';
      const source=state.campaign?'Campaigns':state.origin==='segments'?'Segments':accountFlow?'Account Intelligence':'Prospects';
      const location=accountFlow?`<button class="pm-workspace-back" data-action="close" aria-label="Back to People & Hiring">${icon('arrowL')}<span>Back to people</span></button><span class="pm-workspace-divider" aria-hidden="true"></span><h1 class="mg-header-title">Generate messages</h1>`:`<button class="mg-icon-btn" data-action="close" aria-label="Back to ${source}">${icon('arrowL')}</button><span class="pm-header-parent">${source}</span>${icon('chevR')}<span class="mg-header-title">${state.campaign?'Message editor':'Generate messages'}</span>`;
      return `<header class="mg-header pm-page-header"><div class="mg-header-start">${location}</div><div class="mg-header-end">${(state.screen==='preview'||state.screen==='processing'&&state.regenerating)&&(!state.confirm||state.confirm==='regenerate')?`<span class="pm-workspace-status">${icon(state.edit?'edit':'check')} ${state.edit?'Editing draft':state.campaign?`${draftCount()} drafts`:`${draftCount()} drafts saved`}</span>${accountFlow||state.campaign?'':`<button class="btn ghost sm" data-action="contact-actions" aria-haspopup="dialog">${icon('users')} Contact actions ${icon('chevD')}</button>`}<button class="btn ghost sm pm-enrichment-trigger" data-action="assistant" aria-label="Message enrichment" aria-expanded="${state.assistant}">${icon('sparkle')} Enrichment</button><button class="btn primary sm" data-action="export-menu" aria-haspopup="dialog" aria-expanded="false" ${!draftCount()||state.processing?'disabled':''}>${icon('download')} Export messages ${icon('chevD')}</button>`:''}</div></header>`;
    }

    const back = state.prospects?'close':state.screen==='choose' ? 'close' : state.screen==='prompt' ? 'choose' : state.screen==='preview' ? 'choose' : state.screen==='synced' ? 'preview' : 'choose';
    const title=state.prospects?'Generate messages':state.screen==='choose'?'Sequence studio':state.screen==='prompt'?'Write your own prompt':state.screen==='preview'?'Sequence studio':state.screen==='processing'?'Sequence studio':'Campaign Manager';
    return `<header class="mg-header"><div class="mg-header-start"><button class="mg-icon-btn" data-action="${back}" aria-label="${state.prospects?'Back to Prospects':back==='close'?'Close':'Back'}">${icon(state.prospects?'arrowL':back==='close'?'x':'arrowL')}</button><span class="mg-header-title">${title}</span>${state.screen==='preview'&&!state.confirm?'<span class="mg-step-label">1 Preview <span>›</span> 2 Sync to Campaign Manager</span>':''}</div><div class="mg-header-end">${state.screen==='preview'&&!state.confirm?`<span class="mg-quiet">${state.selected.length} recipient${state.selected.length===1?'':'s'}</span><button class="btn primary sm" data-action="sync-confirm" ${state.prospects&&(!draftCount()||state.confirm||state.processing)?'disabled':''}>Send to Campaign Manager ${icon('arrowR')}</button>`:''}${state.screen==='synced'?`<button class="btn ghost sm" data-action="open-campaign">View in Campaigns</button>`:''}${back!=='close'?`<button class="mg-icon-btn mg-header-close" data-action="close" aria-label="Close flow">${icon('x')}</button>`:''}</div></header>`;
  }
  function chooseScreen(){
    return `<div class="mg-choose mg-scroll">
      <div class="mg-studio-intro"><h1>Create your sequence</h1><p>Choose your audience and how you’d like Savant to draft your outreach.</p></div>
      <section class="mg-studio-audience" aria-labelledby="mg-audience-title">${audienceMarkup()}</section>
      <section class="mg-studio-methods" aria-labelledby="mg-methods-title">
        <div class="mg-section-heading"><div class="mg-section-title"><span class="mg-section-number" aria-hidden="true">02</span><h2 id="mg-methods-title">Creation method</h2></div><span>Every draft is yours to review and edit</span></div>
        <div class="mg-methods">
          <section class="mg-method mg-method-smart" aria-labelledby="mg-smart-title">
            <div class="mg-method-top"><span class="mg-method-kicker">${orb()} Built with Savant</span><em>Recommended</em></div>
            <div class="mg-method-composition"><h3 id="mg-smart-title">Start with intelligence</h3><img class="mg-method-art" src="./assets/message-generation/smart-generation-glass-v1.png" width="64" height="64" alt="" draggable="false"></div>
            <p>Turn account and contact context into a personalized, multichannel sequence.</p>
            <div class="mg-method-detail" aria-label="Supported channels"><span>${icon('mail')} Email</span><span>${icon('li')} LinkedIn</span><span>${icon('phone')} Call script</span></div>
            <div class="mg-method-bottom"><button class="btn primary" data-action="start-smart" ${!state.selected.length?'disabled':''}>Build with Savant ${icon('arrowR')}</button><span>Choose your channels and review credits next.</span></div>
          </section>
          <section class="mg-method mg-method-custom" aria-labelledby="mg-custom-title">
            <div class="mg-method-top"><span class="mg-method-kicker">${icon('edit')} Guided by you</span></div>
            <div class="mg-method-composition"><h3 id="mg-custom-title">Start with a prompt</h3><img class="mg-method-art" src="./assets/message-generation/write-your-own-glass-v1.png" width="64" height="64" alt="" draggable="false"></div>
            <p>Give Savant your instructions, or use a saved prompt to shape the first draft.</p>
            <div class="mg-method-detail"><span>${icon('bookmark')} Saved prompts</span><span>${icon('plus')} Dynamic fields</span></div>
            <div class="mg-method-bottom"><button class="btn ghost" data-action="prompt" ${!state.selected.length?'disabled':''}>Write your own prompt ${icon('arrowR')}</button><span>Set your instructions and context next.</span></div>
          </section>
        </div>
      </section>
      <p class="mg-studio-assurance">${icon('lock')} Nothing is sent automatically. Review every draft before syncing.</p>
    </div>`;
  }
  function messageTypeOptions(){return `<div class="mg-types">${['Email','LinkedIn','Call script'].map(group=>`<section class="mg-type-group"><div class="mg-type-heading">${icon(group==='Email'?'mail':group==='LinkedIn'?'li':'phone')} ${group}</div><div class="mg-type-options">${STEPS.filter(s=>s.group===group).map(s=>`<label class="mg-check-row ${state.enabled.has(s.id)?'checked':''}"><input type="checkbox" data-step="${s.id}" ${state.enabled.has(s.id)?'checked':''}><span>${s.label}</span></label>`).join('')}</div></section>`).join('')}</div>`}
  function selectField(label,key,value){return `<div class="mg-field"><span>${label}</span><button class="${state.prospects?'selectbox pm-selectbox':'mg-select'}" data-action="select-menu" data-value="${key}" aria-label="${label}" aria-haspopup="dialog" aria-expanded="false">${state.prospects?(key==='model'?modelProviderLogo(value):icon('folder')):''}<span>${html(value)}</span>${icon('chevD')}</button></div>`}
  function modelProviderLogo(name){return window.EnrichmentStudio?.providerLogo?.(name)||icon('settings')}
  function availableModels(){return [...new Set([...MODELS,...(window.EnrichmentStudio?.models?.map(([name])=>name)||[])])].filter(name=>typeof name==='string'&&!/haiku/i.test(name))}
  function normalizeModel(name){return availableModels().includes(name)?name:DEFAULT_MODEL}
  function promptEditor(){return `<label class="mg-field"><span>Your instructions</span><textarea data-field="prompt" rows="8" placeholder="${state.prospects?'Write instructions…':'Write your instructions. Type / to insert account or contact context.'}">${html(state.prompt)}</textarea></label><div class="mg-prompt-tools"><button class="btn ghost sm" data-action="field-menu">${icon('plus')} Insert field</button><button class="btn ghost sm" data-action="improve-prompt" ${!state.prompt.trim()?'disabled':''}>${icon('sparkle')} ${state.prospects?'Improve with Savant':'Improve prompt'}</button></div>`}

  function promptScreen(){
    return `<div class="mg-prompt mg-scroll"><div class="mg-page-intro"><div class="mg-eyebrow">WRITE YOUR OWN</div><h1>Set the instructions for your sequence</h1><p>Start from a prompt or write your own. Choose the messages to create.</p></div>${selectField('Prompt library','library',state.library)}<div class="mg-prompt-grid"><div class="mg-prompt-main">${promptEditor()}<p class="mg-helper">Dynamic fields use each recipient’s account and contact context.</p></div><aside class="mg-prompt-side">${selectField('LLM model','model',state.model)}<h2>Message types</h2>${messageTypeOptions()}</aside></div><div class="mg-page-actions"><button class="btn ghost" data-action="save-prompt">Save prompt</button><span class="mg-quiet">${credits()} estimated credits</span><button class="btn primary" data-action="generate-confirm" ${!state.prompt.trim()||!chosenSteps().length?'disabled':''}>Generate all & proceed ${icon('arrowR')}</button></div></div>`;
  }
  function fieldMenu(){return `<div class="mg-field-menu" role="menu" aria-label="Dynamic fields">${FIELD_NAMES.map(name=>`<button role="menuitem" data-action="insert-field" data-value="${html(name)}">${icon('plus')} ${html(name)}</button>`).join('')}</div>`}
  function contextLine(p){return `${p.title} at ${p.account}`}
  function callingScript(p,offering='your team’s priorities'){const first=p.name.split(' ')[0];return `Opening\n“Hi ${first}, this is [your name] from Sprouts. Is now a bad time?”\n\nReason for calling\nI’m reaching out because ${p.account} may be looking for ${offering}. Your work as ${p.title} seemed especially relevant.\n\nDiscovery question\nHow is your team identifying the right accounts and next actions today?\n\nIf there’s interest\nSuggest a 15-minute working session focused on one current priority.\n\nVoicemail\n“Hi ${first}, I’ll send a short note with why I reached out. No need to call back unless it feels useful.”`;}
  function generatedCopy(p,step,variant=0){
    const identity = step.channel === 'email' ? state.campaign?.emailIdentity?.(p.sourcePerson) : null;
    const voice = state.tone === 'Mailbox voice' ? identity?.voice || 'Professional' : state.tone;
    const tone = voice === 'Conversational' ? 'Friendly' : voice === 'Concise' ? 'Casual' : voice;
    const first=p.name.split(' ')[0], offering=state.context.Offerings?.length?state.context.Offerings.join(' and '):'your team’s priorities';
    const promptTheme=/pricing/i.test(state.prompt)?'pricing and account prioritization':/outcome|revenue/i.test(state.prompt)?'commercial outcomes':/customer|case study/i.test(state.prompt)?'a relevant customer example':'your current priorities';
    const greeting=tone==='Casual'?`Hey ${first},`:`Hi ${first},`;
    const context=p.signal&&/unified signal layer/i.test(p.signal)?`Your team’s recent RevOps hiring mentions a “unified signal layer.”`:`Your work as ${p.title} at ${p.account} stood out.`;
    const custom=state.method==='prompt'&&state.prompt.trim()?` I’m reaching out about ${promptTheme}.`:'';
    const kind=step.templateId||step.id;
    const subjectBase=kind==='email-1'?`${p.account}: account prioritization`:kind==='email-2'?`Following up on ${p.account}`:`A final thought for ${p.account}`;
    let body;
    if(step.channel==='call') body=callingScript(p,offering);
    else if(kind==='linkedin-1') body=`${greeting}\n\n${context} We help GTM teams connect buying signals to the right next action.${custom}\n\nWould you be open to comparing notes?`;
    else if(kind==='linkedin-2') body=`${greeting}\n\nFollowing up on my note about account signals. I can share a short example of how a team moved from scattered intent data to a prioritized seller view.\n\nWould that be relevant to what you’re working on?`;
    else if(kind==='linkedin-3') body=`${greeting}\n\nOne last thought: if prioritizing the next best account action is on your roadmap, I’d be glad to send a two-minute overview.\n\nNo pressure if the timing is off.`;
    else if(kind==='email-1') body=`${greeting}\n\n${context}${custom} Sprouts helps teams turn account context into clearer priorities and more relevant outreach, without another disconnected workflow.\n\nWould a 15-minute conversation next week be useful to see if this maps to your team’s plans?\n\nBest,\n[Your name]`;
    else if(kind==='email-2') body=`${greeting}\n\nFollowing up on my note about ${offering}. I thought this might be timely for your work at ${p.account}.\n\nIf it is useful, I can share a concise example of how another team made its account signals actionable. Is that worth sending over?\n\nBest,\n[Your name]`;
    else body=`${greeting}\n\nOne last note from me. If improving how your team prioritizes accounts is on the roadmap, I’d be happy to share a short working example.\n\nIf the timing isn’t right, no need to reply.\n\nBest,\n[Your name]`;
    if(['sms','whatsapp'].includes(step.channel))body=`${greeting} ${context}${custom} Open to comparing notes?`;
    if(variant>0&&step.channel!=='call') body=body.replace('Would you be open to comparing notes?','Could we find 15 minutes to compare notes?').replace('Would it be useful','Open to').replace('I noticed','I saw');
    const selectedContext=Object.entries(state.context).filter(([,v])=>v.length).map(([k,v])=>`${k}: ${v.join(', ')}`);
    if(state.method==='smart'){
      const pain=state.context['Pain points']?.[0],outcome=state.context.Outcomes?.[0];
      const detail=[pain?`The question is whether ${pain.toLowerCase()} is slowing the team down.`:'',outcome?`A useful starting point could be to ${outcome.toLowerCase()}.`:''].filter(Boolean).join(' ');
      if(detail)body=body.replace('\n\nBest,',`\n\n${detail}\n\nBest,`);
      if(tone==='Friendly')body=body.replace('Would a 15-minute conversation next week be useful to see if this maps to your team’s plans?','Happy to compare notes—would a short chat next week help?');
      if(tone==='Casual')body=body.replace('Would a 15-minute conversation next week be useful to see if this maps to your team’s plans?','Worth a quick chat next week?');
    }
    if(state.method==='prompt'&&/short|concise|brief/i.test(state.prompt)&&step.channel!=='call')body=body.replace('Sprouts helps teams turn account context into clearer priorities and more relevant outreach, without another disconnected workflow.','Sprouts connects account signals to the next best action.');
    if(identity && typeof identity.signature === 'string') {
      const closing = identity.signature.trim();
      body = body.replace(/\n\nBest,\n\[Your name\]$/,()=>closing ? '\n\n'+closing : '');
    }
    return {subject:step.channel==='email'?subjectBase:'',body,context:selectedContext,tone:voice,...(identity?.senderId?{senderId:identity.senderId}:{}),prompt:state.method==='prompt'?state.prompt:'',model:state.model};
  }
  function fillContent(){if(state.prospects&&state.regenerating){for(const {person,step} of enrichmentTargets()){state.content[person.id] ||= {};state.content[person.id][step.id]=generatedCopy(person,step,state.generation);state.outputSteps.add(step.id)}return;}for(const p of selectedPeople()){state.content[p.id] ||= {};for(const step of chosenSteps())if(state.regenerating||!state.content[p.id][step.id]?.body)state.content[p.id][step.id]=generatedCopy(p,step,state.generation)}for(const step of chosenSteps())state.outputSteps.add(step.id)}
  function loadDraft(){
    try {
      const draft=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');
      return draft && Array.isArray(draft.recipients) && draft.recipients.length && Array.isArray(draft.stepIds) && draft.content ? draft : null;
    } catch (_) { return null }
  }
  function persistDraft(){
    const draft={version:1,origin:state.prospects?'prospects':'account',createdAt:new Date().toISOString(),recipients:selectedPeople(),stepIds:visibleSteps().map(s=>s.id),content:state.content,
      method:state.method,prompt:state.prompt,model:state.model,tone:state.tone,settings:[...state.settings],context:state.context};
    state.savedDraft=draft;
    if(state.campaign){state.campaign.onSave(state.content);return draft;}
    try {localStorage.setItem(state.prospects?audienceDraftKey():DRAFT_KEY,JSON.stringify(draft))} catch (_) {notify('Draft is ready, but this browser could not save it locally.')}
    if(state.prospects)window.ProspectMessageLibrary?.saveDraft(draft);
    return draft;
  }
  function openSavedDraft(){
    const draft=loadDraft();if(!draft)return;
    open(draft.recipients[0].name,draft.origin==='prospects'?{people:draft.recipients,method:'manual'}:{});
    state.people=draft.recipients;state.selected=draft.recipients.map(p=>p.id);
    state.enabled=new Set(draft.stepIds);state.outputSteps=new Set(draft.stepIds);state.content=draft.content;
    state.method=draft.method||'smart';state.assistantTab=state.method;state.prompt=draft.prompt||'';
    state.model=normalizeModel(draft.model);state.tone=draft.tone||'Professional';state.settings=new Set(draft.settings||[]);
    state.context=draft.context||state.context;
    state.screen='preview';state.prospectsSetup=false;state.confirm=null;state.synced=true;state.savedDraft=draft;state.expanded=draft.stepIds[0]||'';state.enrichmentBaseline=enrichmentSnapshot();
    render();root.querySelector('[data-action="sync-confirm"]')?.focus({preventScroll:true});
  }
  function exportRows(){const steps=visibleSteps();return selectedPeople().flatMap(person=>steps.flatMap(step=>{const copy=state.content[person.id]?.[step.id];return copy?.body?.trim()?[{contact:person.name,title:person.title,company:person.account,email:person.email||'',channel:step.group,step:channelPosition(step,steps).number,subject:copy.subject||'',message:copy.body}]:[]}))}
  function exportPayload(format){
    const rows=exportRows();
    if(format==='copy')return rows.map(row=>`${row.contact} · ${row.company}\n${row.channel} · Message ${row.step}${row.subject?'\nSubject: '+row.subject:''}\n\n${row.message}`).join('\n\n————————————————————\n\n');
    const cell=value=>{let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"'};
    return '\uFEFF'+[['Contact','Title','Company','Email','Channel','Step','Subject','Message'],...rows.map(row=>Object.values(row))].map(row=>row.map(cell).join(',')).join('\r\n');
  }
  async function exportMessages(format){
    const count=exportRows().length;if(!count)return notify('Write or generate a draft to export.');
    if(format==='copy'){try{await navigator.clipboard.writeText(exportPayload('copy'));notify(`${count} message drafts copied.`)}catch(_){notify('Could not copy messages. Try downloading the CSV instead.')}return;}
    const url=URL.createObjectURL(new Blob([exportPayload('csv')],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');
    link.href=url;link.download='sprouts-message-drafts.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    notify(`${count} message drafts exported as CSV.`);
  }
  function openCampaign(){
    const draft=state.savedDraft||loadDraft();if(!draft)return notify('No campaign draft is available yet.');
    close();
    if(typeof closeDrawer==='function')closeDrawer();
    if(typeof S!=='undefined')S.campaignDetail={source:'message-flow',name:'AI message draft'};
    if(typeof goModule==='function')goModule('campaigns');
  }
  function renderCampaignPage(){
    const draft=loadDraft();
    if(typeof S==='undefined'||!draft||S.campaignDetail?.source && S.campaignDetail.source!=='message-flow'||S.campaignDetail&&!S.campaignDetail.source)return false;
    if(!S.campaignDetail)S.campaignDetail={source:'message-flow',name:'AI message draft'};
    const steps=STEPS.filter(step=>draft.stepIds.includes(step.id));
    const people=draft.recipients;
    document.getElementById('content').innerHTML=`<main class="ai-list-view"><div class="ai-list-wrap"><header class="ai-list-head"><div><h1>Campaigns</h1><p>Sequences and message drafts for outreach.</p></div></header><section class="campaign-detail-card mg-campaign-draft" aria-label="AI message campaign draft"><div class="campaign-detail-top"><span>${icon('send')}</span><div><span class="campaign-detail-kicker">${icon('check')} Draft ready for review</span><h2>AI message draft</h2><p>${people.length} recipient${people.length===1?'':'s'} · ${people.reduce((n,p)=>n+Object.values(draft.content[p.id]||{}).filter(c=>c.body?.trim()).length,0)} message draft${people.length*steps.length===1?'':'s'} · Nothing sent</p></div><div class="campaign-detail-actions"><button class="btn primary sm" onclick="window.SproutsMessageFlow.openSavedDraft()">Review messages ${icon('arrowR')}</button></div></div><div class="mg-campaign-note">Draft saved in this browser. Review your copy before launching the campaign.</div><div class="mg-campaign-grid"><div class="campaign-detail-steps"><h3>Message steps</h3><p>Sequence structure for each selected recipient.</p>${steps.map(step=>`<article class="campaign-detail-step"><span class="campaign-detail-index">${channelPosition(step,steps).number}</span><span class="campaign-detail-channel">${icon(step.channel==='email'?'mail':step.channel==='linkedin'?'li':'phone')}</span><div><strong>${html(step.label)}</strong><small>${html(step.group)} touch</small></div><time>Timing not set</time></article>`).join('')}</div><div class="mg-campaign-audience"><h3>Recipients</h3><p>Drafts ready to review.</p>${people.map(p=>`<div class="mg-campaign-person">${avatar(p)}<span><strong>${html(p.name)}</strong><small>${html(p.title)} · ${html(p.account)}</small></span><span class="mg-status ready">Ready</span></div>`).join('')}</div></div></section></div></main>`;
    return true;
  }
  function processing(label,next){
    state.processing=true;state.processingLabel=label;state.processingReturn=state.screen;state.screen='processing';state.confirm=null;render();
    clearTimeout(state.timer);state.timer=setTimeout(()=>{if(!root?.isConnected)return;state.processing=false;next();render()},1650);
  }
  function confirm(kind){state.dialogTrigger=document.activeElement?.dataset.action;state.confirm=kind;render();root.querySelector('.pm-review-back,.mg-dialog button[data-action="cancel-confirm"]')?.focus({preventScroll:true})}
  function prospectPromptDialog(){
    return `<div class="mg-modal-scrim pm-setup-scrim" data-action="close"><div class="mg-dialog pm-prompt-dialog" role="dialog" aria-modal="true" aria-labelledby="pm-prompt-title"><header class="pm-setup-head"><span class="ag-colored-glyph pm-review-mark" data-family="ai" aria-hidden="true">${icon('sparkle')}</span><div><h2 id="pm-prompt-title">Write with a prompt</h2><p>${state.selected.length} selected contact${state.selected.length===1?'':'s'}</p></div><button class="mg-icon-btn" data-action="close" aria-label="Close prompt">${icon('x')}</button></header><div class="pm-prompt-content">${selectField('Prompt library','library',state.library)}${promptEditor()}<p class="pm-prompt-hint">Use / or Insert field to personalize each contact’s draft.</p>${selectField('Model','model',state.model)}<button class="btn ghost sm pm-save-prompt" data-action="save-prompt" ${!state.prompt.trim()?'disabled':''}>${icon('bookmark')} Save prompt</button></div><footer class="pm-setup-foot"><button class="btn ghost" data-action="close">Cancel</button><button class="btn primary" data-action="prompt-next" ${!state.prompt.trim()?'disabled':''}>Choose messages ${icon('arrowR')}</button></footer></div></div>`;
  }
  function shapeSequenceDialog(){
    const channels=['email','linkedin','call'];
    const descriptions={email:'Introduction + two follow-ups',linkedin:'Message + two follow-ups',call:'Talking points for your call'};
    return `<div class="mg-modal-scrim" data-action="cancel-confirm"><div class="mg-dialog mg-credit-dialog mg-shape-dialog" role="dialog" aria-modal="true" aria-labelledby="mg-dialog-title">
      <header class="mg-shape-hero">${state.prospects?`<span class="ag-colored-glyph pm-review-mark" data-family="ai" aria-hidden="true">${icon('sparkle')}</span>`:''}<button class="mg-icon-btn" data-action="cancel-confirm" aria-label="Close confirmation">${icon('x')}</button><img src="./assets/message-generation/shape-sequence-glass-v1.png" width="220" height="100" alt="" class="mg-shape-art"><h2 id="mg-dialog-title">${state.prospects?'Choose messages':'Shape your sequence'}</h2><p>${state.prospects?`${state.selected.length} contact${state.selected.length===1?'':'s'}`:`Choose the touches Savant will draft for ${state.selected.length} recipient${state.selected.length===1?'':'s'}.`}</p></header>
      ${state.prospects?'':'<div class="mg-shape-section-heading"><h3>Choose your channels</h3></div>'}
      <div class="mg-credit-list mg-shape-channels">${channels.map(channel=>{
        const steps=STEPS.filter(s=>s.channel===channel),enabled=steps.filter(s=>state.enabled.has(s.id));
        const key='credit-'+channel,expanded=state.disclosures.has(key);
        return `<section class="mg-shape-channel ${enabled.length?'has-selection':''}">
          <button class="mg-disclosure-trigger" data-action="disclosure" data-value="${key}" aria-expanded="${expanded}" aria-controls="mg-section-${key}"><span class="mg-channel-icon">${icon(channelIcon(channel))}</span><span class="mg-channel-copy"><strong>${steps[0].group}<em>${enabled.length} selected</em></strong><small>${descriptions[channel]}</small></span>${icon('chevD')}</button>
          <div id="mg-section-${key}" class="mg-channel-reveal" ${expanded?'':'hidden'}><div class="mg-disclosure-body">${steps.map(s=>`<label class="mg-credit-row"><input type="checkbox" data-step="${s.id}" ${state.enabled.has(s.id)?'checked':''}><span>${html(s.label)}</span></label>`).join('')}</div></div>
        </section>`;
      }).join('')}</div>
      <footer class="mg-shape-footer"><div class="mg-credit-summary"><span>Total credits</span><strong aria-live="polite" aria-atomic="true">${creditIcon()} ${credits()}</strong></div>${state.prospects?'':`<p class="mg-shape-note">${icon('info')} Only new messages use credits. Existing drafts are kept.</p>`}<div class="mg-dialog-actions"><button class="btn ghost" data-action="cancel-confirm">Cancel</button><button class="btn primary" data-action="confirm-generate" ${!chosenSteps().length?'disabled':''}>${state.prospects?(credits()===0&&draftCount()?'Review saved drafts':'Generate'):'Confirm & generate'} ${icon('arrowR')}</button></div></footer>
    </div></div>`;
  }
  function confirmDialog(){
    if(!state.confirm)return '';
    if(state.confirm==='generate')return shapeSequenceDialog();
    if(state.prospects&&state.confirm==='regenerate')return enrichmentReview();
    if(state.prospects&&state.confirm==='regenerate-complete')return enrichmentResult();
    const sync=state.confirm==='sync',regen=state.confirm==='regenerate';
    const groups=['Email','LinkedIn','Call script'];
    return `<div class="mg-modal-scrim" data-action="cancel-confirm"><div class="mg-dialog mg-credit-dialog" role="dialog" aria-modal="true" aria-labelledby="mg-dialog-title"><div class="mg-dialog-heading"><div class="mg-dialog-icon">${icon(sync?'send':'sparkle')}</div><button class="mg-icon-btn" data-action="cancel-confirm" aria-label="Close confirmation">${icon('x')}</button></div><h2 id="mg-dialog-title">${sync?'Send drafts to Campaign Manager':regen?'Regenerate selected messages':'Shape your sequence'}</h2><p>${sync?'Your drafts will be ready for review in Campaign Manager. Nothing is sent automatically.':`Choose your channels and touches for ${state.selected.length} recipient${state.selected.length===1?'':'s'}. Expand a channel to adjust its messages.`}</p>${sync?`<div class="mg-credit-summary"><span>${state.selected.length} recipients · ${draftCount()} drafts</span><strong>0 credits</strong></div>`:`<div class="mg-credit-list">${groups.map(group=>{const steps=STEPS.filter(s=>s.group===group),enabled=steps.filter(s=>state.enabled.has(s.id));return disclosure('credit-'+steps[0].channel,group,`${enabled.length} of ${steps.length} selected · ${enabled.reduce((n,s)=>n+stepCredits(s),0)} credit${enabled.reduce((n,s)=>n+stepCredits(s),0)===1?'':'s'}`,steps.map(s=>`<label class="mg-credit-row"><input type="checkbox" data-step="${s.id}" ${state.enabled.has(s.id)?'checked':''}><span>${html(s.label)}</span><b>${state.enabled.has(s.id)?stepCredits(s):0}</b></label>`).join(''),channelIcon(steps[0].channel))}).join('')}</div><div class="mg-credit-summary"><span>Total credits <small>${chosenSteps().length} message type${chosenSteps().length===1?'':'s'} · ${state.selected.length} recipient${state.selected.length===1?'':'s'}</small></span><strong>${credits()}</strong></div><p class="mg-credit-warning">${icon('info')} ${regen?'Only selected messages will be replaced. Other drafts and edits stay unchanged.':'Only new messages use credits. Existing drafts are kept.'}</p>`}<div class="mg-dialog-actions"><button class="btn ghost" data-action="cancel-confirm">Cancel</button><button class="btn primary" data-action="confirm-${state.confirm}" ${!sync&&!chosenSteps().length?'disabled':''}>${sync?'Send drafts':regen?'Regenerate':'Confirm & generate'}</button></div></div></div>`;
  }
  function processingScreen(){if(state.prospects&&state.regenerating)return `${previewScreen()}<div class="mg-modal-scrim pm-review-scrim"><div class="mg-dialog pm-review-dialog pm-review-progress" role="dialog" aria-modal="true" aria-labelledby="pm-progress-title"><div class="pm-review-modal-head"><span class="ag-colored-glyph pm-review-mark" data-family="ai" aria-hidden="true">${icon('sparkle')}</span><div><h2 id="pm-progress-title">Generating messages</h2><p>${state.regenerationResult.count} drafts · ${state.regenerationResult.people} contact${state.regenerationResult.people===1?'':'s'}</p></div></div><div class="pm-review-progress-body" role="status"><div class="mg-spinner" aria-hidden="true"></div><span>Updating drafts…</span></div><footer class="pm-review-modal-foot"><button class="btn ghost sm" data-action="cancel-processing">Cancel</button></footer></div></div>`;return `${state.setupGenerating?'':state.processingReturn==='preview'?previewScreen():state.processingReturn==='prompt'?promptScreen():chooseScreen()}<div class="mg-modal-scrim"><div class="mg-dialog mg-processing-dialog" role="status"><div class="mg-spinner" aria-hidden="true"></div><h2>${html(state.processingLabel)}</h2><p>${state.processingLabel.includes('Campaign')?'Preparing your reviewed drafts. Nothing is sent automatically.':`Creating ${chosenSteps().length} message type${chosenSteps().length===1?'':'s'} for ${state.selected.length} recipient${state.selected.length===1?'':'s'}.`}</p><button class="btn ghost sm" data-action="cancel-processing">Cancel</button></div></div>`}
  function editableAttrs(field,label,multiline=true){return ` contenteditable="${state.prospects&&field==='data-edit-body'?'true':'plaintext-only'}" role="textbox" tabindex="0" aria-label="${html(label)}" aria-multiline="${multiline}" ${field}`}
  // Browser editing may represent a new line with either text, BR or DIV.
  // Read those boundaries explicitly; innerText can double blank lines in pre-line copy.
  function editorText(node){
    if(node.nodeType===3)return node.nodeValue||'';
    if(node.nodeName==='BR')return '\n';
    let text='';
    [...node.childNodes].forEach((child,index,children)=>{
      const block=child.nodeName==='DIV'||child.nodeName==='P';
      if(block&&text&&!text.endsWith('\n'))text+='\n';
      text+=editorText(child);
      if(block&&index<children.length-1&&!text.endsWith('\n'))text+='\n';
    });
    return text;
  }
  function safeRich(markup,email=false){
    if(email&&window.SproutsCampaignSignature)return window.SproutsCampaignSignature.cleanMarkup(markup).html;
    const node=document.createElement('div');node.innerHTML=markup;
    for(const el of [...node.querySelectorAll('*')].reverse()){
      if(!['B','STRONG','I','EM','U','P','BR','DIV','UL','OL','LI'].includes(el.tagName)){el.replaceWith(document.createTextNode(el.textContent));continue;}
      for(const attr of [...el.attributes])el.removeAttribute(attr.name);
    }
    return node.innerHTML;
  }
  function messageFormatToolbar(){
    return `<div class="pm-format" role="toolbar" aria-label="Message formatting">${[['bold','Bold'],['italic','Italic'],['insertUnorderedList','Bullet list'],['removeFormat','Clear formatting']].map(([command,label])=>`<button class="btn ghost sm" data-action="format" data-value="${command}" aria-label="${label}" title="${label}" onmousedown="event.preventDefault()">${command==='bold'?'<b>B</b>':command==='italic'?'<i>I</i>':command==='insertUnorderedList'?icon('list'):icon('text')}</button>`).join('')}</div>`;
  }
  function usesCallSections(step, copy) {
    if (step.channel !== 'call') return false;
    if (!state.campaign) return true;
    if (copy.structuredCall !== undefined) return copy.structuredCall;
    const blocks = copy.body.trim().split(/\r?\n\s*\r?\n/);
    return blocks.length > 1 && blocks.every(block => {
      const [title, ...lines] = block.split(/\r?\n/);
      return title.length <= 60 && !/[,.!?]$/.test(title) && lines.join('').trim();
    });
  }
  function copyMarkup(step,copy,editing=false){
    if(!usesCallSections(step,copy))return `<div class="mg-copy"${editing?editableAttrs('data-edit-body',step.channel==='call'?'Call script':'Message'):''}>${copy.rich?safeRich(copy.rich,!!state.campaign&&step.channel==='email'):html(copy.body)}</div>`;
    return `<div class="mg-call-sections">${copy.body.trim().split(/\r?\n[ \t]*\r?\n/).map((block,index)=>{
      const [title,...lines]=block.split(/\r?\n/);
      return `<section${editing?' data-edit-call-section':''}><h3${editing?editableAttrs('data-edit-call-title','Section '+(index+1)+' title',false):''}>${html(title)}</h3><p${editing?editableAttrs('data-edit-call-body','Section '+(index+1)+' script'):''}>${html(lines.join('\n'))}</p></section>`;
    }).join('')}</div>`;
  }
  function reason(step,p){const copy=state.content[p.id]?.[step.id];return `Built for ${p.name}’s role as ${p.title} at ${p.account}.${p.signal?` Contact context: ${p.signal}`:''}\n\n${(copy?.context||[]).join('\n')}\n\nTone: ${copy?.tone||state.tone}.${copy?.prompt?`\nInstructions: ${copy.prompt}`:''} Review claims before sending.`}
  function prospectDraftInsight(step,p){
    const copy=state.content[p.id]?.[step.id]||{},body=(copy.body||'').toLowerCase();
    const used=(group)=>{const line=(copy.context||[]).find(item=>item.startsWith(group+': '));return line?line.slice(group.length+2).split(', ').find(value=>body.includes(value.toLowerCase())):''};
    const pain=used('Pain points'),outcome=used('Outcomes'),offering=used('Offerings');
    const first=p.name.split(' ')[0],roleUsed=body.includes((p.title||'').toLowerCase())&&body.includes((p.account||'').toLowerCase());
    const outcomeGoal=outcome.replace(/^Focus on /,'').replace(/^Reduce /,'reducing ').replace(/^Improve /,'improving ').replace(/^Align /,'aligning ');
    const summary=pain&&outcome?`Focuses on ${pain[0].toLowerCase()+pain.slice(1)} and ${outcomeGoal}.`:offering?`Leads with ${offering} for ${first}.`:roleUsed?`Uses ${first}’s role at ${p.account}.`:step.channel==='call'?'Frames a discovery question around account priorities.':'Keeps this touch focused on one next step.';
    const signals=[roleUsed?{label:'Recipient',value:`${p.title} · ${p.account}`,kind:'Contact & company'}:null,offering?{label:'Offering',value:offering,kind:'Offerings'}:null,pain?{label:'Pain point',value:pain,kind:'Pain points'}:null,outcome?{label:'Outcome',value:outcome,kind:'Outcomes'}:null].filter(Boolean).slice(0,3);
    return `<div class="pm-draft-insight"><p class="pm-insight-summary">${html(summary)}</p>${signals.length?`<div class="pm-insight-evidence" aria-label="Inputs reflected in this draft">${signals.map(item=>`<div class="pm-insight-signal">${enrichmentIcon(item.kind)}<small>${html(item.label)}</small><strong>${html(item.value)}</strong></div>`).join('')}</div>`:''}</div>`;
  }
  function profileContext(p){
    if(typeof paiContactProfileHeader!=='function'||typeof paperAIContactOverview!=='function')return `<h2>${html(p.name)}</h2><p>${html(contextLine(p))}</p>`;
    const person={...(p.sourcePerson||{}),name:p.name,title:p.title,accountName:p.account,photo:p.photo,email:p.email||'Not available',phone:p.phone||'Not available',score:p.score,role:p.role,activity:p.activity||'Not available',verified:p.verified};
    const profile=p.profile||{about:p.about||'',history:p.history||[],education:p.education||[],hooks:[],opportunities:[],location:p.location,tenure:'Not available'};
    return paiContactProfileHeader(person,profile,p.account,'',{embedded:true})+profileLinks(p)+`<div class="mg-shared-profile-body"><h3 class="mg-profile-category">Contact details</h3>${paperAIContactOverview(person,profile)}${!profile.education?.length?'<section class="pai-contact-sheet-section"><h3>Education</h3><p>Not available</p></section>':''}${profileSkills(p)}${accountContext(p)}</div>`;
  }
  function profileAccount(p){return (typeof ACCTS!=='undefined'?ACCTS.find(a=>String(a.name).toLowerCase()===String(p.account).toLowerCase()):null)||{}}
  function safeProfileUrl(value){try{const url=new URL(value);return /^https?:$/.test(url.protocol)?url.href:''}catch{return ''}}
  function profileLinks(p){
    const source=p.sourcePerson||{},account=profileAccount(p);
    const website=safeProfileUrl(source.website||account.website||(account.domain?'https://'+account.domain:''));
    const linkedin=safeProfileUrl(source.linkedinUrl||source.linkedin||'');
    const email=/^[^@\s*]+@[^@\s]+\.[^@\s]+$/.test(p.email||'')?'mailto:'+p.email:'';
    return `<div class="mg-profile-links">${[['Website','globe',website],['Email','mail',email],['LinkedIn','li',linkedin]].map(([label,glyph,url])=>url?`<a class="btn ghost sm" href="${html(url)}" ${label==='Email'?'':'target="_blank" rel="noopener noreferrer"'}>${icon(glyph)} ${label}</a>`:`<button class="btn ghost sm" disabled title="${label} is not available">${icon(glyph)} ${label}</button>`).join('')}</div>`;
  }
  function profileSkills(p){
    const skills=p.sourcePerson?.skills||p.profile?.skills||[];
    const values=Array.isArray(skills)?skills.filter(x=>typeof x==='string'&&x.trim()):[];
    const expanded=state.disclosures.has('profile-skills');
    return `<section class="pai-contact-sheet-section mg-profile-skills"><h3>Skills</h3>${values.length?`<div class="mg-profile-tags">${(expanded?values:values.slice(0,3)).map(s=>`<span>${html(s)}</span>`).join('')}</div>${values.length>3?`<button class="mg-profile-more" data-action="profile-skills" aria-expanded="${expanded}">${expanded?'Show less':`Show ${values.length-3} more`}</button>`:''}`:'<p>Not available</p>'}</section>`;
  }
  function accountContext(p){
    const account=profileAccount(p),show=value=>Array.isArray(value)?value.join(', '):value;
    const fields=[['Account ICP',account.accountIcp??(Number.isFinite(account.fit)?`${account.fit}% fit`:null)],['Intent Topics',show(account.intentTopics)],['Intent Score',account.intentScore],['Industry',account.industry],['Employee Count',account.empRange??account.empCount]];
    const techs=Array.isArray(account.techs)?account.techs:[],signals=Array.isArray(account.aiSignals)?account.aiSignals:[];
    return `<section class="mg-account-context"><h3 class="mg-profile-category">Account details <span>${html(p.account)}</span></h3><dl class="mg-account-facts">${fields.map(([label,value])=>`<div><dt>${html(label)}</dt><dd>${html(value??'Not available')||'Not available'}</dd></div>`).join('')}</dl>${disclosure('profile-tech','Tech Stack',techs.length?`${techs.length} technologies`:'Not available',techs.length?`<div class="mg-profile-tags">${techs.map(t=>`<span>${html(t)}</span>`).join('')}</div>`:'<p>Not available</p>','tag')}${disclosure('profile-signals','AI Signals',signals.length?`${signals.length} signals`:'Not available',signals.length?`<ul class="mg-profile-signals">${signals.map(s=>`<li>${html(typeof s==='string'?s:s.summary||s.title||'Not available')}</li>`).join('')}</ul>`:'<p>Not available</p>','sparkle')}</section>`;
  }
  function groupContactProfile(){
    const host=root.querySelector('.mg-shared-profile-body');
    if(!host)return;
    host.querySelectorAll(':scope > .pai-contact-sheet-section').forEach(section=>{
      const heading=section.querySelector(':scope > h3');
      if(!heading)return;
      const title=heading.textContent,key=title==='Work experience'?'profile-work':title==='Education'?'profile-education':null;
      const glyph=key==='profile-work'?'briefcase':key==='profile-education'?'education':title==='Skills'?'target':title.startsWith('About ')?'user':'sparkle';
      const label=`<span class="mg-profile-heading-label">${icon(glyph)}<span>${html(title)}</span></span>`;
      if(!key){heading.innerHTML=label;return;}
      const body=document.createElement('div'),open=state.disclosures.has(key);
      body.id='mg-section-'+key;body.hidden=!open;body.className='mg-profile-section-body';
      heading.innerHTML=`<button class="mg-profile-section-trigger" data-action="disclosure" data-value="${key}" aria-expanded="${open}" aria-controls="${body.id}">${label}${icon('chevD')}</button>`;
      [...section.childNodes].filter(node=>node!==heading).forEach(node=>body.append(node));
      section.replaceChildren(heading,body);
    });
    host.querySelectorAll('.mg-disclosure-body,.mg-profile-section-body').forEach(body=>{
      const inner=document.createElement('div');inner.className='mg-profile-reveal-inner';
      inner.append(...body.childNodes);body.append(inner);body.classList.add('mg-channel-reveal');
    });
    host.querySelectorAll('[data-action="disclosure"]>.ic:last-child').forEach(chevron=>{chevron.outerHTML=icon('chevD')});
  }
  function messageCard(step,p){
    const key=step.id, content=state.content[p.id]?.[key] || {subject:'',body:'',context:[]};
    const number=channelPosition(step,visibleSteps()).number;
    const expanded=state.expanded===key, edit=state.edit?.person===p.id&&state.edit?.step===key;
    const draft=edit?state.edit:content;
    const wordCount=draft.body.trim().split(/\s+/).filter(Boolean).length;
    return `<article class="mg-message ${expanded?'expanded':''}">${step.channel!=='email'?`<span class="mg-step-node" aria-label="${html(step.group)} message ${number}">${String(number).padStart(2,'0')}</span>`:''}<div class="mg-message-header"><button class="mg-message-head" data-action="expand" data-step-id="${key}" aria-expanded="${expanded}" aria-controls="mg-draft-${key}"><span class="mg-message-head-main"><span class="mg-message-channel">${icon(step.icon || channelIcon(step.channel))}</span><span><strong>${step.channel==='email'?`<span class="mg-step-inline">${String(number).padStart(2,'0')}</span><span> · </span>${html(step.id==='email-1'?'Initial email':step.id==='email-2'?'Follow-up':'Second follow-up')}`:html(step.label)}</strong>${!expanded?`<small>${step.channel==='email'?html(content.subject):`${wordCount} words · ${content.body?'Ready to review':'Not written'}`}</small>`:''}</span></span><span class="mg-message-head-end">${content.edited?'<span class="mg-status">Edited</span>':''}${expanded?`<span class="mg-edit-slot ${edit?'is-editing':''}" aria-hidden="true"></span>`:''}${icon(expanded?'chevU':'chevD')}</span></button>${expanded?edit?`<div class="mg-edit-actions"><button class="btn ghost sm" data-action="cancel-edit">Cancel</button><button class="btn primary sm" data-action="save-edit" ${!state.edit.body.trim()?'disabled':''}>Save changes</button></div>`:`<button class="btn ghost sm mg-header-edit" data-action="edit" data-step-id="${key}">${icon('edit')} Edit</button>`:''}</div>${expanded?`<div class="mg-message-body" id="mg-draft-${key}">${step.channel==='email'?`<div class="mg-subject"><span>Subject</span><strong${edit?editableAttrs('data-edit-subject','Subject',false):''}>${html(draft.subject)}</strong></div>`:''}${!draft.body&&!edit?'<p class="mg-quiet">No draft yet. Write your message or use Savant to generate one.</p>':copyMarkup(step,draft,edit)}<div class="mg-copy-foot"><span data-word-count>${wordCount} words</span></div><div class="mg-reason"><button data-action="reason" data-step-id="${key}" aria-expanded="${state.reasonOpen===key}">${orb()} Why this message? ${icon(state.reasonOpen===key?'chevU':'chevD')}</button>${state.reasonOpen===key?`<p>${html(reason(step,p))}</p>`:''}</div></div>`:''}</article>`;
  }
  function sequenceChapters(steps,p){
    // Group adjacent channels only: the original draft order remains authoritative.
    const chapters=[];
    steps.forEach(step=>{
      let chapter=chapters.at(-1);
      if(!chapter||chapter.channel!==step.channel){chapter={channel:step.channel,label:step.group,steps:[]};chapters.push(chapter)}
      chapter.steps.push(step);
    });
    return chapters.map((chapter,index)=>`<section class="mg-sequence-chapter" data-channel="${chapter.channel}" aria-labelledby="mg-chapter-${index}"><div class="mg-chapter-heading"><span class="mg-chapter-mark">${icon(channelIcon(chapter.channel))}</span><h2 id="mg-chapter-${index}">${html(chapter.label)}</h2><span>${chapter.steps.length} ${chapter.steps.length===1?'touch':'touches'}</span></div>${chapter.channel==='email'?'<div class="mg-email-touches">':''}${chapter.steps.map(step=>messageCard(step,p)).join('')}${chapter.channel==='email'?'</div>':''}</section>`).join('');
  }
  function prospectSequenceMessage(step,p,at,steps){
    const editing=state.edit?.person===p.id&&state.edit?.step===step.id;
    const readOnly=campaignReadOnly(p);
    const saved=state.content[p.id]?.[step.id]||{subject:'',body:''},copy=editing?state.edit:saved;
    const wordCount=copy.body.trim().split(/\s+/).filter(Boolean).length;
    const sequenceLabel=state.campaign?step.label:step.channel==='email'?(step.id==='email-1'?'Initial email':step.label+' email'):step.channel==='linkedin'&&step.id!=='linkedin-1'?'LinkedIn '+step.label.toLowerCase():step.label;
    const position=channelPosition(step,steps);
    return `<article class="pm-letter pm-sequence-message ${steps[at+1]?.channel!==step.channel?'is-channel-last':''}" id="pm-message-${step.id}" data-sequence-step="${step.id}" aria-labelledby="pm-title-${step.id}"><div class="pm-letter-heading"><div class="pm-reader-tools"><span class="pm-sequence-step"><span class="pm-sequence-channel" data-channel="${step.channel}">${icon(channelIcon(step.channel))}</span><span><strong${step.channel!=='email'?` id="pm-title-${step.id}"`: ''}>${html(sequenceLabel)}</strong><small>${position.number} of ${position.total}</small></span></span><div class="pm-edit-tools">${readOnly?'':editing?(step.channel==='call'||(step.channel==='email'&&state.campaign?.renderEmailMessage)?'':messageFormatToolbar()):`<button class="mg-icon-btn pm-edit-pencil" data-action="edit" data-step-id="${step.id}" aria-label="Edit ${html(sequenceLabel.toLowerCase())}" title="Edit message">${icon('edit')}</button>`}</div></div>
      ${step.channel==='email'?`<h2 id="pm-title-${step.id}" class="pm-message-title" data-placeholder="Add a subject"${editing?editableAttrs('data-edit-subject','Subject',false):''}>${html(copy.subject)}</h2>`:''}</div>
      ${state.campaign?.stepControls?.(p.sourcePerson,step)||''}
      <div class="pm-editor ${editing?'is-editing':''}"><div class="pm-reader-copy">${!copy.body&&!editing?`<div class="pm-blank-message">${icon('edit')}<h2>No draft yet</h2>${readOnly?'':`<button class="btn ghost sm" data-action="edit" data-step-id="${step.id}">${icon('edit')} Write message</button>`}</div>`:editing&&step.channel==='email'&&state.campaign?.renderEmailMessage?state.campaign.renderEmailMessage(copy):copyMarkup(step,copy,editing)}</div>
      ${editing&&!state.campaign?.host?`<div class="pm-save-actions"><span data-word-count>${wordCount} words</span><button class="btn ghost sm" data-action="cancel-edit">Cancel</button><button class="btn primary sm" data-action="save-edit" ${!copy.body.trim()?'disabled':''}>${icon('check')} Save changes</button></div>`:''}</div>

      ${!editing&&saved.context?.length?`<section class="pm-context-note"><button data-action="reason" data-step-id="${step.id}" aria-expanded="${state.reasonOpen===step.id}">${icon('sparkle')} Draft context${icon(state.reasonOpen===step.id?'chevU':'chevD')}</button>${state.reasonOpen===step.id?`<div id="pm-insight-${step.id}">${prospectDraftInsight(step,p)}</div>`:''}</section>`:''}</article>`;
  }
  function sequenceChannelGroups(){
    const groups=[];
    visibleSteps().forEach(step=>{
      let group=groups.find(item=>item.channel===step.channel);
      if(!group){group={channel:step.channel,label:step.group,steps:[]};groups.push(group)}
      group.steps.push(step);
    });
    return groups;
  }
  // Scrolling only updates navigation, so it never replaces an in-progress editor.
  function setSequenceAnchor(id){
    const steps=visibleSteps(),at=steps.findIndex(step=>step.id===id);if(at<0||!root)return;
    state.expanded=id;
    state.campaign?.onSelection?.(current()?.sourcePerson.id,id);
    root.querySelectorAll('.cp-draft-navigation [data-action="inbox-step"]').forEach(button=>{
      const active=button.dataset.channel===steps[at].channel;button.classList.toggle('on',active);button.setAttribute('aria-current',active?'location':'false');
    });
    const position=root.querySelector('.pm-message-position');
    if(position){
      const channel=channelPosition(steps[at],steps);
      position.textContent=`${channel.number} / ${channel.total}`;
      position.setAttribute('aria-label',`${steps[at].group} message ${channel.number} of ${channel.total}`);
    }
    const previous=root.querySelector('[aria-label="Previous message"]'),next=root.querySelector('[aria-label="Next message"]');
    if(previous){previous.disabled=at===0;previous.dataset.value=steps[at-1]?.id||''}
    if(next){next.disabled=at===steps.length-1;next.dataset.value=steps[at+1]?.id||''}
  }
  function scrollToSequenceMessage(id){
    const scroller=root?.querySelector('.pm-sequence-scroll'),message=scroller?.querySelector('[data-sequence-step="'+id+'"]');if(!message)return;
    setSequenceAnchor(id);
    const target=message.previousElementSibling?.matches('.pm-channel-divider')?message.previousElementSibling:message;
    const top=scroller.scrollTop+target.getBoundingClientRect().top-scroller.getBoundingClientRect().top-parseFloat(getComputedStyle(scroller).paddingTop);
    scroller.scrollTo({top,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function bindSequenceScroll(position){
    sequenceResizeObserver?.disconnect();
    const scroller=root?.querySelector('.pm-sequence-scroll');if(!scroller||!scroller.clientHeight)return;
    const messages=[...scroller.querySelectorAll('[data-sequence-step]')];
    if(position?.person===scroller.dataset.sequencePerson){
      const anchor=messages.find(message=>message.dataset.sequenceStep===position.step);
      if(anchor)scroller.scrollTop+=anchor.getBoundingClientRect().top-scroller.getBoundingClientRect().top-position.offset;
    }else{
      const anchor=state.campaign&&messages.find(message=>message.dataset.sequenceStep===state.expanded);
      scroller.scrollTop=anchor&&anchor!==messages[0]?anchor.offsetTop-messages[0].offsetTop:0;
    }
    const track=()=>{
      const threshold=scroller.getBoundingClientRect().top+Math.min(100,scroller.clientHeight*.22);
      const atEnd=scroller.scrollTop>0&&scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight<=2;
      const active=atEnd?messages.at(-1):messages.filter(message=>message.getBoundingClientRect().top<=threshold).at(-1)||messages[0];
      if(active&&active.dataset.sequenceStep!==state.expanded)setSequenceAnchor(active.dataset.sequenceStep);
    };
    scroller.addEventListener('scroll',track,{passive:true});track();
    if(window.ResizeObserver){sequenceResizeObserver=new ResizeObserver(track);sequenceResizeObserver.observe(scroller);messages.forEach(message=>sequenceResizeObserver.observe(message))}
  }
  function focusMessageEdit(step){
    root.querySelector(state.prospects?'#pm-message-'+step+' [data-action="edit"]':'.mg-message.expanded [data-action="edit"]')?.focus({preventScroll:true});
  }
  function campaignEditInfo() {
    const edit = state.campaign?.host && state.edit;
    if (!edit) return null;
    const contact = state.people.find(person => person.id === edit.person);
    const step = editorSteps().find(step => step.id === edit.step);
    const saved = state.content[edit.person]?.[edit.step];
    const dirty = edit.body.trim() !== (saved?.body || '').trim()
      || edit.subject.trim() !== (saved?.subject || '').trim()
      || (edit.rich !== (saved?.rich || '') && (/<(?:b|strong|i|em|u|ul|ol|s|strike|a|img|table|blockquote)\b|\bstyle\s*=/i.test(edit.rich) || !!saved?.rich));
    return { contact: contact.name, contactAvatar: avatar(contact), step: step.label, dirty, valid: !!edit.body.trim() };
  }
  function campaignDraftFooter() {
    const edit = campaignEditInfo();
    if (!edit) return '';
    return `<footer class="cp-mail-actions cp-draft-edit-bar" aria-label="Message edit actions">
      <div class="cp-draft-edit-context"><strong role="status">Editing draft</strong>
        <button type="button" class="cp-draft-locate" data-action="locate-edit" title="Go to draft"><span>${html(edit.contact)} · ${html(edit.step)}</span></button></div>
      <div class="cp-actions">
        <button type="button" class="btn ghost sm" data-action="cancel-edit">Cancel</button>
        <button type="button" class="btn primary sm" data-action="save-edit" ${edit.valid?'':'disabled'}>${icon('check')} Save changes</button>
      </div></footer>`;
  }
  function locateCampaignEdit() {
    if (!state.campaign?.host || !state.edit) return false;
    const article = root.querySelector('#pm-message-' + state.edit.step);
    const field = article?.querySelector('[data-signature-content], [data-edit-body], [data-edit-call-body], [data-edit-subject]');
    if (!field) return false;
    const scroller = article.closest('.pm-sequence-scroll');
    if (scroller) {
      const fieldTop = field.getBoundingClientRect().top;
      const scrollerTop = scroller.getBoundingClientRect().top;
      scroller.scrollTop += fieldTop - scrollerTop - Math.min(72, scroller.clientHeight / 4);
    }
    field.focus({preventScroll:true});
    return true;
  }
  function finishMessageEdit(save, { leaving = false } = {}) {
    if (!state.edit) return false;
    if(save&&campaignEmailEditor?.flush()===false)return false;
    const edit = state.edit;
    const { person, step, subject, body, rich, structuredCall } = edit;
    if (save) {
      if (!body.trim()) return false;
      const prior = state.content[person][step];
      const copy = {...prior, subject:subject.trim(), body:body.trim(), rich:rich||'', edited:true};
      if (structuredCall !== undefined) copy.structuredCall = structuredCall;
      state.content[person][step] = copy;
      if (state.campaign?.host) {
        if (!state.campaign.onSave(state.content)) {
          state.content[person][step] = prior;
          if (!leaving) notify('Could not save this draft. Your edit is still open.');
          return false;
        }
      } else if (state.prospects || state.synced) persistDraft();
    }
    state.edit = null;
    if (leaving) return true;
    if (save) notify('Changes saved to this draft.');
    else render();
    if (state.campaign?.host) {
      const pencil = root.querySelector('#pm-message-' + step + ' [data-action="edit"]');
      pencil?.focus();
    } else focusMessageEdit(step);
    return true;
  }
  function beginMessageEdit(stepId,target=null){
    if(campaignReadOnly(current()))return;
    if(state.edit){
      if(state.campaign?.host)return locateCampaignEdit();
      return notify('Save or cancel your current edit before editing another message.');
    }
    const p=current(),copy=state.content[p.id]?.[stepId];
    const steps=visibleSteps(),step=steps.find(s=>s.id===stepId);
    state.edit={person:p.id,step:stepId,subject:copy?.subject||'',body:copy?.body||'',rich:copy?.rich||''};
    if (state.campaign?.host && step.channel === 'call') {
      state.edit.structuredCall = usesCallSections(step, {body:'', ...copy});
    }
    const article=state.prospects&&root.querySelector('#pm-message-'+stepId);
    const closeCompanion = state.campaign?.host && (state.assistant || state.profileOpen);
    if (closeCompanion) {
      state.assistant = false;
      state.profileOpen = false;
      state.campaign.onEnrichment?.(false);
    }
    if(!article||!copy?.body||closeCompanion||(step.channel==='email'&&state.campaign?.renderEmailMessage)){
      const field=!state.prospects||target?.matches('.pm-message-title')?'[data-edit-subject], [data-edit-body], [data-edit-call-title]':'[data-edit-body], [data-edit-call-body]';
      render();(root.querySelector('[data-message-editor] [data-signature-content]')||root.querySelector(field))?.focus({preventScroll:true});return;
    }
    // Upgrade existing text nodes so the click position and native text selection stay intact.
    const selection=window.getSelection(),range=selection?.rangeCount?selection.getRangeAt(0).cloneRange():null;
    const template=document.createElement('template');
    template.innerHTML=prospectSequenceMessage(step,p,steps.indexOf(step),steps);
    const updated=template.content.firstElementChild;
    article.querySelector('.pm-edit-tools').replaceWith(updated.querySelector('.pm-edit-tools'));
    for(const selector of ['.pm-message-title','.mg-copy','.mg-call-sections section','.mg-call-sections h3','.mg-call-sections p']){
      const originals=article.querySelectorAll(selector);
      updated.querySelectorAll(selector).forEach((next,index)=>{
        for(const attr of next.attributes)originals[index].setAttribute(attr.name,attr.value);
      });
    }
    article.querySelector('.pm-editor').classList.add('is-editing');
    const inlineActions = updated.querySelector('.pm-save-actions');
    if (inlineActions) article.querySelector('.pm-editor').append(inlineActions);
    if (state.campaign?.host) root.querySelector('.cp-mail-reader').insertAdjacentHTML('beforeend', campaignDraftFooter());
    article.querySelector('.pm-context-note')?.remove();
    const status=root.querySelector('.pm-workspace-status');if(status)status.innerHTML=icon('edit')+'Editing draft';
    const field=target?.closest('[contenteditable]')||article.querySelector('[data-edit-body], [data-edit-call-body], [data-edit-subject]');
    field?.focus({preventScroll:true});
    if(field&&selection){
      const caret=target&&range&&field.contains(range.startContainer)?range:document.createRange();
      if(caret!==range){caret.selectNodeContents(field);caret.collapse(true);}
      selection.removeAllRanges();selection.addRange(caret);
    }
  }
  function campaignContactStatus(person){
    if(!state.campaign)return '';
    const hasContext=editorSteps().some(step=>state.content[person.id]?.[step.id]?.context?.length);
    const hasLinkedIn=editorSteps().some(step=>step.channel==='linkedin');
    const missingLinkedIn=hasLinkedIn&&!person.sourcePerson.campaignLinkedInReady;
    const label=!hasContext?'Messages not enriched':missingLinkedIn?'Messages enriched · LinkedIn missing':'Messages enriched';
    return `<small class="cp-contact-enrichment">${label}</small>`;
  }
  function prospectInbox(){
    const people=selectedPeople(),p=current(),steps=visibleSteps();
    const step=steps.find(s=>s.id===state.expanded)||steps[0];
    if(!p||!step)return state.campaign?.empty()||chooseScreen();
    const at=steps.indexOf(step),position=channelPosition(step,steps),query=(state.contactSearch||'').toLowerCase();
    const singleAccountRecipient=state.origin==='account-intelligence'&&people.length===1;
    const channels=[...new Set(steps.map(step=>step.channel))];
    const detail=state.profileOpen?`<aside class="pm-contact-panel pai-contact-sheet"><header><h2>Contact details</h2><button class="mg-icon-btn" data-action="profile-toggle" aria-label="Close contact details">${icon('x')}</button></header><div class="mg-scroll">${profileContext(p)}</div></aside>`:'';
    const companion=state.assistant||detail?`<div class="pm-companion-stack">${state.assistant?`<div class="pm-enrichment-layer" ${detail?'inert aria-hidden="true"':''}>${assistantPanel()}</div>`:''}${detail}</div>`:'';
    const channelNavigation = `<nav class="cp-draft-navigation" aria-label="Message sequence anchors">${sequenceChannelGroups().map(group=>`<button aria-current="${group.channel===step.channel?'location':'false'}" aria-controls="${group.steps.map(message=>'pm-message-'+message.id).join(' ')}" data-action="inbox-step" data-channel="${group.channel}" data-value="${group.steps[0].id}" class="${group.channel===step.channel?'on':''}" aria-label="${html(group.label)}, ${group.steps.length} ${group.steps.length===1?'message':'messages'} for ${html(p.name.split(' ')[0])}" title="Jump to ${html(group.label)} messages">${icon(channelIcon(group.channel))}<span class="pm-channel-name">${html(group.label)}</span><span class="pm-channel-count">${group.steps.length}</span></button>`).join('')}</nav>`;
    return `<div class="pm-inbox-workspace ${companion?'with-companion':''}"><div class="pm-inbox-shell">
      <div class="cp-approval-inbox ${singleAccountRecipient?'pm-single-recipient':''}">${singleAccountRecipient?'':`<aside class="cp-approval-queue"><header class="cp-inbox-heading"><div><h2>Contacts <span class="cp-inbox-count">${people.length}</span></h2></div></header>
        <div class="cp-inbox-filters">${state.campaign?.filters?.()||''}<label class="psearch">${icon('search')}<input aria-label="Find a contact" placeholder="Search contacts" data-contact-search value="${html(state.contactSearch||'')}"></label></div>
        <div class="cp-inbox-list mg-scroll" aria-label="Selected contacts">${people.map((person,index)=>{
          const draft=state.content[person.id]?.[steps[0].id]||{},written=Object.values(state.content[person.id]||{}).filter(c=>c.body?.trim()).length;
          const preview=(draft.body||'No draft yet.').replace(/\s+/g,' ').trim();
          return `<button class="cp-inbox-person" data-action="inbox-person" data-value="${index}" data-person-search="${html((person.name+' '+person.account).toLowerCase())}" aria-label="${html(person.name)} at ${html(person.account)}" aria-current="${person.id===p.id}" ${!(person.name+' '+person.account).toLowerCase().includes(query)?'hidden':''}>${avatar(person)}<span class="cp-inbox-person-copy"><span class="pm-person-name"><strong>${html(person.name)}</strong><span class="pm-person-count">${written}/${steps.length}</span></span><span class="pm-person-company">${accountLogo(person)}<span>${html(person.account)}</span></span><b class="pm-person-subject">${html(draft.subject||steps[0].label)}</b><small>${html(preview)}</small>${campaignContactStatus(person)}<span class="pm-person-channels">${channels.map(c=>`<span class="${c===steps[0].channel?'on':''}">${icon(channelIcon(c))}</span>`).join('')}</span></span></button>`;
        }).join('')}<div class="cp-inbox-empty" data-contact-empty ${people.some(x=>(x.name+' '+x.account).toLowerCase().includes(query))?'hidden':''}>${icon('search')}<strong>No matching contacts</strong><p>Try another name or company.</p></div></div>
        ${state.campaign?.queueFooter?.()||''}</aside>`}
      <section class="cp-mail-reader">${singleAccountRecipient?'':`<nav class="pm-reader-commandbar" aria-label="Message navigation"><strong>${steps.length} messages for ${html(p.name.split(' ')[0])}</strong><div class="cp-actions"><button class="mg-icon-btn" data-action="inbox-step" data-value="${steps[at-1]?.id||''}" aria-label="Previous message" ${at===0?'disabled':''}>${icon('chevL')}</button><span class="pm-message-position" aria-label="${html(step.group)} message ${position.number} of ${position.total}">${position.number} / ${position.total}</span><button class="mg-icon-btn" data-action="inbox-step" data-value="${steps[at+1]?.id||''}" aria-label="Next message" ${at===steps.length-1?'disabled':''}>${icon('chevR')}</button></div></nav>`}
      <header class="cp-mail-person"><div class="cp-mail-identity">${avatar(p)}<div><h2>${html(p.name)}</h2><p>${html(p.title)} <span>at</span> ${html(p.account)}</p>${campaignContactStatus(p)}</div></div><div class="pm-recipient-actions" ${state.campaign?.host?'role="group" aria-label="Contact actions"':''}>${state.campaign?.readerTools?.(p.sourcePerson)||''}${singleAccountRecipient?`<span class="pm-recipient-message-count">${steps.length} messages</span>`:''}<button class="btn ghost sm" data-action="profile-toggle" aria-expanded="${state.profileOpen}">${icon('users')} Contact details</button></div></header>
      ${state.campaign?.host ? `<div class="cp-message-toolbar">${channelNavigation}${state.campaign.messageTools?.()||''}</div>` : channelNavigation}
      <div class="cp-mail-scroll mg-scroll pm-sequence-scroll" data-sequence-person="${html(p.id)}" tabindex="0" role="region" aria-label="${html(p.name)}’s message sequence">${steps.map((message,index)=>`${index&&steps[index-1].channel!==message.channel?`<div class="pm-channel-divider" role="separator" aria-label="${html(message.group)} messages"><span class="pm-channel-divider-icon">${icon(channelIcon(message.channel))}</span><strong>${html(message.group)}</strong><small>${steps.filter(step=>step.channel===message.channel).length} ${steps.filter(step=>step.channel===message.channel).length===1?'message':'messages'}</small></div>`:''}${prospectSequenceMessage(message,p,index,steps)}`).join('')}<div class="pm-sequence-end"><span class="pm-sequence-end-mark">${icon('check')}</span><span>End of sequence</span></div></div>
      ${state.campaign?.host?campaignDraftFooter():''}</section></div>${companion}</div></div>`;
  }
  function previewScreen(){
    if(state.prospects)return prospectInbox();
    const p=current();if(!p)return chooseScreen();
    const steps=visibleSteps();
    return `<div class="mg-preview ${state.assistant?'with-assistant':''} ${state.profileOpen?'profile-open':''}"><aside class="mg-person-rail pai-contact-sheet" aria-label="Recipient profile"><div class="mg-rail-top"><span class="mg-eyebrow">CONTACT</span><div class="mg-recipient-nav"><button class="mg-icon-btn" data-action="prev-person" aria-label="Previous recipient" ${state.index===0?'disabled':''}>${icon('chevL')}</button><span>${state.index+1} of ${state.selected.length}</span><button class="mg-icon-btn" data-action="next-person" aria-label="Next recipient" ${state.index===state.selected.length-1?'disabled':''}>${icon('chevR')}</button><button class="mg-icon-btn mg-profile-close" data-action="profile-toggle" aria-label="Close contact profile">${icon('x')}</button></div></div>${profileContext(p)}</aside><main class="mg-preview-main mg-scroll"><div class="mg-preview-intro"><div class="mg-preview-heading"><div class="mg-eyebrow">YOUR OUTREACH SEQUENCE</div><div class="mg-sequence-title">${avatar(p)}<h1>${html(p.name)}’s sequence</h1></div></div><div class="mg-preview-tools"><button class="btn ghost sm mg-profile-toggle" data-action="profile-toggle">${icon('users')} Contact</button><button class="btn ghost sm ${state.assistant?'on':''}" data-action="assistant" aria-expanded="${state.assistant}">${orb()} Savant</button></div></div><div class="mg-sequence-path" aria-label="Draft sequence">${sequenceChapters(steps,p)}<div class="mg-sequence-end"><span>${icon('check')}</span>Ready for your review<small>${state.campaign?'Sending begins when you launch the campaign.':'Nothing sends until you approve it in Campaign Manager.'}</small></div></div></main>${state.assistant?assistantPanel():''}</div>`;
  }
  function contextSettings(){
    return Object.entries(SETTINGS).map(([group,items])=>`<section class="mg-context-section"><h3>${group}</h3><div class="mg-context-list">${items.map(item=>{const selected=state.context[item]||[],open=state.contextOpen.has(item);return `<div class="mg-context-item"><button class="mg-context-heading" data-action="context-expand" data-value="${html(item)}" aria-expanded="${open}"><span class="mg-setting-label">${icon(SETTING_ICONS[item]||'tag')}${html(item)}</span><small>${selected.length}/${CONTEXT[item].length}</small>${icon(open?'minus':'plus')}</button>${open?`<div class="mg-context-body"><button class="mg-select" data-action="context-menu" data-value="${html(item)}" aria-haspopup="dialog" aria-expanded="false">Select ${item.toLowerCase()}${icon('chevD')}</button><div class="mg-context-chips">${selected.map(v=>`<button data-action="context-remove" data-value="${html(v)}" data-group="${html(item)}" aria-label="Remove ${html(v)}"><span>${html(v)}</span>${icon('x')}</button>`).join('')}${!selected.length?'<span class="mg-quiet">No context selected</span>':''}</div></div>`:''}</div>`}).join('')}</div></section>`).join('');
  }
  // A draft change has one explicit audience and message scope. Context edits never mutate drafts.
  function enrichmentPeople(){
    const contacts=state.enrichmentScope==='current'?[current()].filter(Boolean):selectedPeople();
    return contacts.filter(person=>!campaignReadOnly(person));
  }
  function enrichmentTargets(){return enrichmentPeople().flatMap(person=>chosenSteps().filter(step=>!state.keepEdited||!state.content[person.id]?.[step.id]?.edited).map(step=>({person,step,copy:state.content[person.id]?.[step.id]})))}
  function enrichmentEditedCount(){return enrichmentPeople().reduce((n,p)=>n+chosenSteps().filter(step=>state.content[p.id]?.[step.id]?.edited).length,0)}
  function enrichmentSnapshot(){return JSON.stringify({context:state.context,tone:state.tone,prompt:state.prompt,library:state.library,model:state.model,assistantTab:state.assistantTab,enabled:[...state.enabled],enrichmentScope:state.enrichmentScope,keepEdited:state.keepEdited})}
  function resetEnrichment(){if(!state.enrichmentBaseline)return;const saved=JSON.parse(state.enrichmentBaseline);Object.assign(state,saved,{model:normalizeModel(saved.model)});state.enabled=new Set(saved.enabled);state.settings=new Set(Object.keys(state.context).filter(k=>state.context[k].length));}
  function enrichmentContext(){
    return `<p class="pm-context-auto">${enrichmentIcon('Contact & company')}<span><strong>Contact & company</strong> is included in every draft.</span></p>
      <div class="pm-context-catalog">${Object.keys(CONTEXT).map(key=>{const values=state.context[key]||[];return `<button class="pm-context-source" data-action="enrichment-context" data-value="${html(key)}" aria-label="Edit ${html(key.toLowerCase())}, ${values.length} selected">${enrichmentIcon(key)}<span class="pm-source-copy"><strong>${html(key)}</strong>${values.length?`<small>${html(values.join(' · '))}</small>`:''}</span>${values.length?`<span class="pm-source-count">${values.length}</span>`:''}${icon('chevR')}</button>`}).join('')}</div>
      `;
  }
  function enrichmentSearchMatches(value,query=state.enrichmentQuery){return value.toLowerCase().includes((query||'').trim().toLowerCase())}
  function enrichmentContextPicker(){
    const key=state.enrichmentGroup,values=state.context[key]||[],query=state.enrichmentQuery||'',hasQuery=!!query.trim(),matches=CONTEXT[key].filter(v=>enrichmentSearchMatches(v,query));
    return `<div class="pm-context-picker">
      <div class="pm-context-picker-heading"><button class="mg-icon-btn" data-action="enrichment-context-back" aria-label="Back to context">${icon('arrowL')}</button><div><h3>${html(key)}</h3></div></div>
      ${CONTEXT[key].length>6?`<div class="psearch pm-context-search" role="search">${icon('search')}<input data-enrichment-search aria-label="Search ${html(key.toLowerCase())}" placeholder="Search ${html(key.toLowerCase())}" autocomplete="off" value="${html(query)}"><button class="pm-search-clear" data-action="enrichment-search-clear" aria-label="Clear search" ${!query?'hidden':''}>${icon('x')}</button></div>`:''}
      <div class="pm-context-selection" ${!matches.length?'hidden':''}><span data-context-result-count>${hasQuery?`${matches.length} ${matches.length===1?'result':'results'}`:''}</span><button data-action="enrichment-clear" ${!values.length?'disabled':''}>Clear selection</button></div>
      <div class="pm-context-options">${CONTEXT[key].map((v,i)=>`<label class="pm-context-option" data-context-search="${html(v.toLowerCase())}" ${enrichmentSearchMatches(v,query)?'':'hidden'}><input type="checkbox" data-context-item="${i}" data-context-group="${html(key)}" ${values.includes(v)?'checked':''}><span>${html(v)}</span></label>`).join('')}</div>
      <div class="pm-context-empty" ${matches.length?'hidden':''}><span class="pm-context-empty-icon" aria-hidden="true">${icon('search')}</span><div role="status"><h3>No matching ${html(key.toLowerCase())}</h3></div><button class="btn ghost sm" data-action="enrichment-search-clear">Clear search</button></div>
    </div>`;
  }
  function updateEnrichmentSearch(query){
    state.enrichmentQuery=query;
    let shown=0;
    root.querySelectorAll('[data-context-search]').forEach(row=>{row.hidden=!enrichmentSearchMatches(row.dataset.contextSearch,query);if(!row.hidden)shown++});
    root.querySelector('.pm-context-empty').hidden=!!shown;
    root.querySelector('.pm-context-selection').hidden=!shown;
    root.querySelector('[data-context-result-count]').textContent=query.trim()?`${shown} ${shown===1?'result':'results'}`:'';
    const clear=root.querySelector('.pm-search-clear');if(clear)clear.hidden=!query;
  }
  function updateEnrichmentSelection(){
    root.querySelector('[data-action="enrichment-clear"]').disabled=!state.context[state.enrichmentGroup].length;
    root.querySelector('.pm-enrich-footer').outerHTML=enrichmentFooter();
  }
  function enrichmentWriting(){
    const smart=state.assistantTab==='smart';
    const tones=state.campaign ? ['Mailbox voice','Professional','Conversational','Concise'] : ['Professional','Friendly','Casual'];
    return `<div class="seg pm-writing-mode" role="group" aria-label="Writing approach"><button aria-pressed="${smart}" class="${smart?'on':''}" data-action="assistant-smart">${icon('sparkle')} Use context</button><button aria-pressed="${!smart}" class="${!smart?'on':''}" data-action="assistant-prompt">${icon('edit')} Custom prompt</button></div>
      ${smart?`<section class="pm-writing-section"><h4>Tone</h4><div class="seg pm-tone-seg" role="group" aria-label="Tone">${tones.map(t=>`<button class="${state.tone===t?'on':''}" aria-pressed="${state.tone===t}" data-action="tone" data-value="${t}">${t}</button>`).join('')}</div></section>`:`<div class="pm-custom-prompt">${selectField('Prompt library','library',state.library)}${promptEditor()}<button class="mg-save-prompt" data-action="save-prompt">${icon('bookmark')} Save prompt</button></div>`}
      <div class="pm-model-setting">${selectField('Model','model',state.model)}</div>`;
  }
  function enrichmentMessages(){
    const channels=[...new Set(editorSteps().map(step=>step.channel))];
    return `<div class="pm-channel-settings">${channels.map(channel=>{const steps=editorSteps().filter(s=>s.channel===channel),count=steps.filter(s=>state.enabled.has(s.id)).length,open=state.disclosures.has('enrich-'+channel);return `<section class="pm-channel-setting"><div class="pm-channel-setting-head"><label class="pm-channel-check"><input type="checkbox" data-enrichment-channel="${channel}" aria-label="Select all ${steps[0].group} messages" ${count===steps.length?'checked':''} ${count&&count<steps.length?'data-mixed="true" aria-checked="mixed"':''}>${icon(channelIcon(channel))}<strong>${steps[0].group}</strong></label><button data-action="disclosure" data-value="enrich-${channel}" aria-expanded="${open}" aria-controls="pm-channel-${channel}" aria-label="Choose ${steps[0].group} messages"><span>${count} of ${steps.length}</span>${icon(open?'chevU':'chevD')}</button></div><div id="pm-channel-${channel}" class="pm-channel-steps" ${open?'':'hidden'}>${steps.map((step,i)=>`<label><input type="checkbox" data-step="${step.id}" ${state.enabled.has(step.id)?'checked':''}><span>${channel==='call'?'Call script':i===0?channel==='email'?'Initial email':'Initial message':i===1?'First follow-up':'Second follow-up'}</span></label>`).join('')}</div></section>`}).join('')}</div><label class="pm-keep-edits"><input type="checkbox" data-keep-edited ${state.keepEdited?'checked':''}><span><strong>Keep manual edits</strong></span></label>`;
  }
  function enrichmentFooter(){
    if(state.enrichmentGroup)return `<footer class="pm-enrich-footer"><div class="pm-enrich-total"><span>${state.context[state.enrichmentGroup].length} selected</span><button class="btn primary sm" data-action="enrichment-context-back">Done ${icon('check')}</button></div></footer>`;
    const targets=enrichmentTargets(),edited=enrichmentEditedCount(),changed=state.enrichmentBaseline&&state.enrichmentBaseline!==enrichmentSnapshot(),invalid=!targets.length||(state.assistantTab==='prompt'&&!state.prompt.trim());
    const issue=!chosenSteps().length?'Select a message type.':state.assistantTab==='prompt'&&!state.prompt.trim()?'Add a custom prompt.':!targets.length&&state.keepEdited&&edited?'Turn off “Keep manual edits” to update these drafts.':'';
    return `<footer class="pm-enrich-footer"><div class="pm-enrich-total"><span class="pm-enrich-estimate"><strong>${targets.length} message${targets.length===1?'':'s'}</strong><small>· ${targets.length} credit${targets.length===1?'':'s'}</small></span><div class="pm-enrich-actions">${changed?`<button class="pm-reset-settings" data-action="enrichment-reset" aria-label="Reset settings">Reset</button>`:''}<button class="btn primary sm" data-action="regenerate-confirm" ${invalid?'disabled':''}>Review ${icon('arrowR')}</button></div></div>${issue?`<p class="pm-enrich-validation">${issue}</p>`:''}</footer>`;
  }
  function messageEnrichmentPanel(){
    const p=current(),tab=state.enrichmentTab||'context',group=state.enrichmentGroup;
    return `<aside class="mg-assistant pm-enrichment-panel" aria-label="Message enrichment"><header class="mg-assistant-head"><div class="mg-savant-identity"><span class="pm-enrichment-mark">${icon('sparkle')}</span><div><h2>Message enrichment</h2></div></div><button class="mg-icon-btn" data-action="assistant" aria-label="Close message enrichment" ${state.processing?'disabled':''}>${icon('x')}</button></header>
      ${!group?`${state.selected.length>1?`<div class="pm-enrich-scope"><div class="seg pm-scope-seg" role="group" aria-label="Contacts to update"><button class="${state.enrichmentScope==='current'?'on':''}" aria-pressed="${state.enrichmentScope==='current'}" data-action="enrichment-scope" data-value="current" title="${html(p.name)}">${avatar(p)} ${html(p.name.split(' ')[0])} only</button><button class="${state.enrichmentScope==='all'?'on':''}" aria-pressed="${state.enrichmentScope==='all'}" data-action="enrichment-scope" data-value="all">${icon('users')} All ${state.selected.length} contacts</button></div></div>`:''}<div class="pm-enrich-tabs" role="tablist" aria-label="Enrichment settings">${[['context','Context'],['writing','Writing'],['messages','Messages']].map(([key,label])=>`<button role="tab" id="pm-enrich-tab-${key}" aria-controls="pm-enrich-content" aria-selected="${tab===key}" tabindex="${tab===key?0:-1}" data-action="enrichment-tab" data-value="${key}">${label}</button>`).join('')}</div>`:''}
      <div class="mg-assistant-scroll mg-scroll" id="pm-enrich-content" ${group?'':`role="tabpanel" aria-labelledby="pm-enrich-tab-${tab}"`} data-enrichment-view="${group||tab}">${group?enrichmentContextPicker():tab==='context'?enrichmentContext():tab==='writing'?enrichmentWriting():enrichmentMessages()}</div>${enrichmentFooter()}</aside>`;
  }
  function enrichmentReview(){
    const targets=enrichmentTargets(),people=enrichmentPeople(),existing=targets.filter(t=>t.copy?.body?.trim()).length;
    return `<div class="mg-modal-scrim pm-review-scrim" data-action="cancel-confirm"><div class="mg-dialog pm-review-dialog" role="dialog" aria-modal="true" aria-labelledby="pm-review-title" aria-describedby="pm-review-description"><header class="pm-review-modal-head"><span class="ag-colored-glyph pm-review-mark" data-family="ai" aria-hidden="true">${icon('sparkle')}</span><div><h2 id="pm-review-title">Review messages</h2><p id="pm-review-description">${people.length===1?`For ${html(people[0].name)} at ${html(people[0].account)}`:`For all ${people.length} selected contacts`}</p></div><button class="mg-icon-btn" data-action="cancel-confirm" aria-label="Close review">${icon('x')}</button></header><div class="pm-review-modal-body"><div class="pm-review-channels">${['email','linkedin','call'].map(channel=>{const matches=targets.filter(t=>t.step.channel===channel),steps=editorSteps().filter(step=>matches.some(t=>t.step.id===step.id)).map(step=>state.campaign?step.label:step.channel==='call'?'Talking points':step.id.endsWith('-1')?step.channel==='email'?'Initial email':'Initial message':step.id.endsWith('-2')?'First follow-up':'Second follow-up');return matches.length?`<div>${icon(channelIcon(channel))}<span>${channel==='email'?'Email':channel==='linkedin'?'LinkedIn':'Call script'}<small>${steps.map(html).join(' · ')}</small></span><strong>${matches.length}</strong></div>`:''}).join('')}</div></div><footer class="pm-review-modal-foot"><span class="pm-review-credit">${creditIcon()}${targets.length} credit${targets.length===1?'':'s'}</span><button class="btn ghost sm" data-action="cancel-confirm">Cancel</button><button class="btn primary sm" data-action="confirm-regenerate" ${!targets.length?'disabled':''}>${existing?'Regenerate':'Generate'} ${icon('sparkle')}</button></footer></div></div>`;
  }
  function enrichmentResult(){const result=state.regenerationResult;return `<div class="mg-modal-scrim pm-review-scrim" data-action="complete-regenerate"><div class="mg-dialog pm-review-dialog pm-review-complete" role="dialog" aria-modal="true" aria-labelledby="pm-complete-title"><header class="pm-review-modal-head"><span class="ag-colored-glyph pm-review-mark" data-tone="green" aria-hidden="true">${icon('check')}</span><div><h2 id="pm-complete-title">Messages ready</h2><p>${result.count} draft${result.count===1?'':'s'} updated for ${result.people} contact${result.people===1?'':'s'}</p></div><button class="mg-icon-btn" data-action="complete-regenerate" aria-label="Close result">${icon('x')}</button></header><div class="pm-review-modal-body"><p>Your updated messages are ready to review and export.</p></div><footer class="pm-review-modal-foot"><button class="btn primary sm" data-action="complete-regenerate">View messages ${icon('arrowR')}</button></footer></div></div>`}
  function assistantPanel(){
    if(state.prospects)return messageEnrichmentPanel();
    const smart=state.assistantTab==='smart',p=current(),contextCount=Object.values(state.context).reduce((n,v)=>n+v.length,0);
    return `<aside class="mg-assistant" aria-label="Savant sequence assistant"><div class="mg-assistant-head"><div class="mg-savant-identity">${orb()}<div><h2>Savant</h2><p>Your sequence partner</p></div></div><button class="mg-icon-btn" data-action="assistant" aria-label="Close Savant">${icon('x')}</button></div><div class="mg-assistant-scroll mg-scroll"><div class="mg-savant-brief"><span class="mg-eyebrow">LET’S MAKE IT RELEVANT</span><p>Shape the next draft around <strong>${html(p?.name.split(' ')[0]||'your recipient')}</strong>’s role${p?.account?` at ${html(p.account)}`:''}. Choose what to emphasize; I’ll update only the messages you select.</p><span class="mg-savant-context">${icon('users')} Contact + account context</span></div><div class="mg-assistant-tabs" role="tablist" aria-label="Generation method"><button role="tab" aria-selected="${smart}" class="${smart?'on':''}" data-action="assistant-smart">${icon('sparkle')} Smart generation</button><button role="tab" aria-selected="${!smart}" class="${!smart?'on':''}" data-action="assistant-prompt">${icon('edit')} Your instructions</button></div>${disclosure('types','Message types',`${chosenSteps().length} selected for regeneration`,messageTypeOptions(),'tag')}${smart?disclosure('tone','Tone',state.tone,`<div class="mg-tone">${['Professional','Friendly','Casual'].map(t=>`<button class="${state.tone===t?'on':''}" aria-pressed="${state.tone===t}" data-action="tone" data-value="${t}">${t}</button>`).join('')}</div>`,'text'):disclosure('instructions','Your instructions',state.prompt?'Custom prompt added':'Choose a prompt or write your own',selectField('Prompt library','library',state.library)+promptEditor()+`<button class="mg-save-prompt" data-action="save-prompt">${icon('bookmark')} Save prompt</button>`,'edit')}${smart?disclosure('context','Context',`${contextCount} items selected`,contextSettings(),'briefcase'):''}${disclosure('advanced','Advanced','Model & generation details',selectField('LLM model','model',state.model)+`<p class="mg-helper">The selected model will be used for your next generation.</p>`,'settings')}<p class="mg-assistant-help">${icon('info')} Settings apply to your next generation. Your current drafts stay unchanged until you confirm.</p></div><div class="mg-assistant-foot"><span><strong>${chosenSteps().length*state.selected.length} credit${chosenSteps().length*state.selected.length===1?'':'s'}</strong><small>${chosenSteps().length} type${chosenSteps().length===1?'':'s'} · ${state.selected.length} recipient${state.selected.length===1?'':'s'}</small></span><button class="btn primary" data-action="regenerate-confirm" ${!chosenSteps().length||(!smart&&!state.prompt.trim())?'disabled':''}>${icon('refresh')} Regenerate</button></div></aside>`;
  }
  function syncedScreen(){
    return `<div class="mg-synced mg-scroll"><img class="mg-ready-art" src="./assets/message-generation/drafts-ready-glass-v1.png" width="128" height="128" alt="" draggable="false"><div class="mg-eyebrow">CAMPAIGN MANAGER</div><h1>Drafts are ready in Campaign Manager</h1><p>${state.selected.length} recipient${state.selected.length===1?'':'s'} and ${draftCount()} message draft${visibleSteps().length*state.selected.length===1?'':'s'} were added to a campaign draft. Nothing has been sent.</p><div class="mg-sync-table"><div class="mg-sync-head"><span>Recipient</span><span>Sequence</span><span>Status</span></div>${selectedPeople().map(p=>`<div class="mg-sync-row"><span>${avatar(p)}<span><strong>${html(p.name)}</strong><small>${html(p.account)} · ${html(p.title)}</small></span></span><span>${Object.values(state.content[p.id]||{}).filter(c=>c.body?.trim()).length} messages</span><span class="mg-status ready">Ready for review</span></div>`).join('')}</div><div class="mg-page-actions"><button class="btn ghost" data-action="preview">Back to preview</button><button class="btn primary" data-action="open-campaign">View in Campaigns ${icon('arrowR')}</button></div></div>`;
  }
  function improvedDialog(){if(!state.improved)return '';return `<div class="mg-modal-scrim"><div class="mg-dialog mg-refined" role="dialog" aria-modal="true" aria-labelledby="mg-refined-title"><div class="mg-dialog-icon">${icon('sparkle')}</div><h2 id="mg-refined-title">Refined prompt</h2><p>Review the clearer instruction before replacing your original.</p><div class="mg-refined-copy">${html(state.improved)}</div><div class="mg-dialog-actions"><button class="btn ghost" data-action="dismiss-improved">Keep original</button><button class="btn primary" data-action="replace-prompt">Replace prompt</button></div></div></div>`}
  function ownerDialog(){
    if(!state.ownerDialog)return '';
    const owners=typeof OWNERS!=='undefined'?OWNERS:[];
    return `<div class="mg-modal-scrim pm-owner-scrim" data-action="owner-cancel"><div class="mg-dialog pm-owner-dialog" role="dialog" aria-modal="true" aria-labelledby="pm-owner-title"><header class="pm-setup-head"><span class="ag-colored-glyph pm-review-mark" data-tone="blue" aria-hidden="true">${icon('users')}</span><div><h2 id="pm-owner-title">Assign owner</h2><p>${selectedPeople().length===1?'For this contact':`For all ${selectedPeople().length} contacts`} in this draft group</p></div><button class="mg-icon-btn" data-action="owner-cancel" aria-label="Close owner assignment">${icon('x')}</button></header><div class="pm-owner-list" role="radiogroup" aria-label="Team members">${owners.map((owner,index)=>{const photo=owner[3]||owner.photo,initial=owner[1]||owner[0].charAt(0),selected=state.ownerChoice===index;return `<button type="button" class="pm-owner-option ${selected?'on':''}" role="radio" aria-checked="${selected}" data-action="owner-select" data-value="${index}"><span class="pm-owner-avatar" style="--pm-owner-color:${html(owner[2]||'#9299a6')}">${photo?`<img src="${html(photo)}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${html(initial)}</span>`:`<span>${html(initial)}</span>`}</span><span>${html(owner[0])}</span><span class="pm-owner-check">${selected?icon('check'):''}</span></button>`}).join('')}</div><footer class="pm-setup-foot"><button class="btn ghost" data-action="owner-cancel">Cancel</button><button class="btn primary" data-action="owner-apply" ${state.ownerChoice===null?'disabled':''}>Assign owner</button></footer></div></div>`;
  }
  function render(){
    if(!root?.isConnected)return;
    window.SproutsMessageControls?.close();
    const sequence=root.querySelector('.pm-sequence-scroll'),anchor=sequence?.querySelector('[data-sequence-step="'+state.expanded+'"]');
    const sequencePosition=sequence&&anchor?{person:sequence.dataset.sequencePerson,step:anchor.dataset.sequenceStep,offset:anchor.getBoundingClientRect().top-sequence.getBoundingClientRect().top}:null;
    const scrollKey=el=>el.dataset.enrichmentView?'enrichment:'+el.dataset.enrichmentView:el.className;
    const scrolls=[...root.querySelectorAll('.mg-scroll,.mg-person-rail')].map(el=>[scrollKey(el),el.scrollTop]);
    const focus=document.activeElement;
    const focusKey=focus&&root.contains(focus)?['data-context-item','data-enrichment-channel','data-step','data-recipient','data-step-id','data-action'].map(k=>focus.hasAttribute(k)?[k,focus.getAttribute(k)]:null).find(Boolean):null;
    const focusValue=focus?.getAttribute?.('data-value'),focusAction=focus?.getAttribute?.('data-action');
    root.classList.toggle('pm-setup-overlay',!!state.prospectsSetup);
    root.setAttribute('role',state.campaign?.host?'region':state.prospectsSetup?'presentation':'main');
    root.removeAttribute('aria-modal');
    if(state.prospectsSetup)root.removeAttribute('aria-label');else root.setAttribute('aria-label',state.campaign?'Message editor':'Generate messages');
    root.innerHTML=state.prospectsSetup?`${state.improved?improvedDialog():state.confirm?confirmDialog():prospectPromptDialog()}<div class="mg-notice" role="status" ${state.notice?'':'hidden'}>${html(state.notice)}</div>`:`${state.campaign?.host?'':header()}${state.screen==='choose'?chooseScreen():state.screen==='prompt'?promptScreen():state.screen==='preview'?previewScreen():state.screen==='synced'?syncedScreen():processingScreen()}${confirmDialog()}${improvedDialog()}${ownerDialog()}<div class="mg-notice" role="status" ${state.notice?'':'hidden'}>${html(state.notice)}</div>`;
    groupContactProfile();
    state.campaign?.enhance?.(root);
    campaignEmailEditor = null;
    if(state.edit&&editorSteps().find(step=>step.id===state.edit.step)?.channel==='email'&&state.campaign?.mountEmailMessage){
      const edit=state.edit;
      campaignEmailEditor=state.campaign.mountEmailMessage(root,edit,(body,markup)=>{
        if(state.edit!==edit||!root.isConnected)return false;
        edit.body=body;
        edit.rich=markup;
        root.querySelector('[data-action="save-edit"]')?.toggleAttribute('disabled',!body.trim());
        const count=root.querySelector('[data-word-count]');
        if(count)count.textContent=body.trim().split(/\s+/).filter(Boolean).length+' words';
        return true;
      });
    }

    root.querySelectorAll('[data-mixed]').forEach(input=>{input.indeterminate=true});
    scrolls.forEach(([cls,top])=>[...root.querySelectorAll('.mg-scroll,.mg-person-rail')].find(el=>scrollKey(el)===cls)?.scrollTo(0,top));
    if(focusKey){const target=[...(root.querySelector('.mg-modal-scrim')||root).querySelectorAll('['+focusKey[0]+']')].find(el=>el.getAttribute(focusKey[0])===focusKey[1]&&(!focusValue||el.getAttribute('data-value')===focusValue)&&(!focusAction||el.getAttribute('data-action')===focusAction));target?.focus({preventScroll:true})}
    bindSequenceScroll(sequencePosition);
    const modal=root.querySelector('.mg-modal-scrim');
    [...root.children].forEach(el=>{if(!el.classList.contains('mg-modal-scrim')&&!el.classList.contains('mg-notice'))el.inert=!!modal});
    if(modal&&!modal.contains(document.activeElement))modal.querySelector('button,input,textarea')?.focus({preventScroll:true});
    if(!modal&&state.dialogTrigger){root.querySelector('[data-action="'+state.dialogTrigger+'"]')?.focus({preventScroll:true});state.dialogTrigger=''}
  }
  function startGeneration(regenerate=false){
    if(!state.selected.length||!chosenSteps().length)return notify('Choose at least one recipient and one message type.');
    if(state.method==='prompt'&&!state.prompt.trim())return notify('Add instructions before generating.');
    if(regenerate&&state.prospects&&!enrichmentTargets().length)return notify('Select messages that are not protected, or turn off Keep manual edits.');
    const wasAssistant=state.assistant;
    if(regenerate&&state.prospects)state.regenerationResult={count:enrichmentTargets().length,people:enrichmentPeople().length};
    state.setupGenerating=!!state.prospectsSetup;state.prospectsSetup=false;
    state.regenerating=regenerate;
    state.generation+=regenerate?1:0;
    if(!regenerate)state.assistantTab=state.method;
    processing(regenerate?'Regenerating selected messages…':'Generating personalized messages…',()=>{
      fillContent();state.regenerating=false;state.setupGenerating=false;state.enrichmentBaseline=enrichmentSnapshot();if(state.synced)persistDraft();state.screen='preview';state.assistant=state.prospects?wasAssistant:true;state.index=Math.min(state.index,state.selected.length-1);state.expanded=chosenSteps()[0]?.id||'';state.edit=null;
      if(state.prospects)persistDraft();
      if(regenerate&&state.prospects)state.confirm='regenerate-complete';
      else{state.notice=regenerate?'Selected messages regenerated. Review the new drafts.':state.prospects?'Drafts ready. Review each message before exporting.':'Drafts ready. Review each message before syncing.';setTimeout(()=>{state.notice='';renderNotice()},3500)}
    });
  }
  function onClick(event){
    const surface=state.prospects&&event.target.closest('.pm-message-title,.pm-reader-copy');
    if(surface&&root?.contains(surface)&&!event.target.closest('[data-action],[data-cp],[contenteditable],[data-message-editor]')){
      // Dragging to select/copy readable text should not open an editor.
      if(window.getSelection()?.isCollapsed===false)return;
      return beginMessageEdit(surface.closest('[data-sequence-step]').dataset.sequenceStep,event.target);
    }
    const button=event.target.closest('[data-action]');if(!button||!root?.contains(button))return;
    const action=button.dataset.action, value=button.dataset.value, stepId=button.dataset.stepId;
    if(action==='close'&&button.classList.contains('mg-modal-scrim')&&event.target!==button)return;
    if(state.processing&&action!=='cancel-processing')return;
    if(['cancel-confirm','complete-regenerate'].includes(action)&&button.classList.contains('mg-modal-scrim')&&event.target!==button)return;
    if(action==='owner-cancel'&&button.classList.contains('mg-modal-scrim')&&event.target!==button)return;
    if(action==='owner-cancel'){state.ownerDialog=false;state.ownerChoice=null;state.dialogTrigger='contact-actions';render();return}
    if(action==='owner-select'){state.ownerChoice=Number(value);render();root.querySelector(`.pm-owner-option[data-value="${state.ownerChoice}"]`)?.focus({preventScroll:true});return}
    if(action==='owner-apply'){
      const owner=typeof OWNERS!=='undefined'?OWNERS[state.ownerChoice]:null;
      if(!owner)return;
      const people=selectedPeople();
      people.forEach(person=>{if(person.sourcePerson)person.sourcePerson.owner=owner});
      state.ownerDialog=false;state.ownerChoice=null;state.dialogTrigger='contact-actions';
      if(state.origin==='prospects'&&typeof renderPTable==='function')renderPTable();
      state.notice=`Assigned ${people.length} contact${people.length===1?'':'s'} to ${owner[0]}.`;
      render();clearTimeout(state.noticeTimer);state.noticeTimer=setTimeout(()=>{state.notice='';renderNotice()},3600);
      return;
    }
    if (state.edit && state.campaign?.host) {
      if (action === 'assistant' || action === 'profile-toggle') return locateCampaignEdit();
      if (action === 'inbox-person') {
        if (Number(value) === state.index) return locateCampaignEdit();
        const selectContact = () => root.querySelector(`[data-action="inbox-person"][data-value="${value}"]`)?.click();
        if (state.campaign.guardNavigation?.(selectContact, 'switch contacts')) return;
      }
    }
    if(state.edit&&['inbox-person','inbox-read','close','choose','prev-person','next-person','expand','regenerate-confirm','confirm-regenerate','sync-confirm','export-menu'].includes(action))return notify('Save or cancel your current edit before continuing.');
    if(action==='inbox-person'){if(state.confirm==='regenerate')state.confirm=null;state.index=Number(value);state.expanded=visibleSteps()[0]?.id||'';state.campaign?.onSelection?.(current()?.sourcePerson.id,state.expanded);state.profileOpen=false;if(campaignReadOnly(current())){state.assistant=false;state.campaign?.onEnrichment?.(false);}render();return;}
    if(action==='inbox-step'){scrollToSequenceMessage(value);return;}
    if(action==='inbox-read')return;
    if(action==='disclosure'){
      const expanded=!state.disclosures.has(value);
      expanded?state.disclosures.add(value):state.disclosures.delete(value);
      if(button.closest('.mg-shape-dialog')){
        button.setAttribute('aria-expanded',String(expanded));
        const content=root.querySelector('#'+button.getAttribute('aria-controls'));
        if(window.SproutsMessageMotion)window.SproutsMessageMotion.revealChannel(content,expanded);
        else {content.hidden=!expanded;content.inert=!expanded}
        return;
      }
      if(button.closest('.mg-person-rail')){
        button.setAttribute('aria-expanded',String(expanded));
        const content=root.querySelector('#'+button.getAttribute('aria-controls'));
        if(window.SproutsMessageMotion)window.SproutsMessageMotion.revealChannel(content,expanded);
        else content.hidden=!expanded;
        return;
      }
      render();return;
    }
    if(action==='profile-skills'){state.disclosures.has('profile-skills')?state.disclosures.delete('profile-skills'):state.disclosures.add('profile-skills');render();return}
    if(action==='profile-toggle'){state.profileOpen=!state.profileOpen;render();if(state.prospects&&state.profileOpen)root.querySelector('.pm-contact-panel [aria-label="Close contact details"]')?.focus({preventScroll:true});else if(state.prospects)root.querySelector('[data-action="profile-toggle"]')?.focus({preventScroll:true});return}
    if(action==='format'&&state.edit){const editor=root.querySelector('[data-edit-body]');editor?.focus();document.execCommand(value,false);state.edit.body=editorText(editor);state.edit.rich=safeRich(editor.innerHTML);return;}
    if(action==='close')return close();
    if(action==='prompt-next'){if(!state.prompt.trim())return notify('Write instructions first.');return confirm('generate')}
    if(action==='contact-actions'){
      const people=selectedPeople(),ids=people.map(person=>Number(person.sourcePerson?.id)).filter(Number.isInteger),scope=people.length===1?'This contact':`All ${people.length} contacts`;
      return window.SproutsMessageControls.open({container:root,anchor:button,title:scope,description:'Actions apply to this draft group.',variant:'actions',searchable:false,iconMarkup:icon,items:[{value:'owner',label:'Assign owner',description:scope,icon:'user'},{value:'segment',label:'Add to segments',description:scope,icon:'folder'}],selected:[],onSelect:choice=>queueMicrotask(()=>{if(choice==='owner'){state.ownerDialog=true;state.ownerChoice=null;render();return}if(!ids.length)return notify('No contacts available for segments.');window.SproutsSegments?.picker({kind:'people',ids,motionOrigin:'global-search',overlayContext:'message-flow',returnFocus:button})})});
    }
    if(action==='add-people'){
      const first=state.people[0],candidates=availablePeople(first.name).filter(p=>p.account===first.account);
      const known=new Map([...candidates,...state.people.filter(p=>p.account===first.account)].map(p=>[p.id,p]));
      const people=[...known.values()];
      return window.SproutsMessageControls.open({container:root,anchor:button,title:`People from ${first.account}`,variant:'people',items:people.map(p=>({value:p.id,label:p.name,description:p.title,photo:p.photo})),selected:state.selected.filter(id=>known.has(id)),multiple:true,emptyLabel:`No matching people at ${first.account}`,onSelect:(_,next)=>applyAudienceSelection(next,people),selectionSummary:()=>`${credits()} estimated credits · ${chosenSteps().length} message types`,onClose:render});
    }
    if(action==='choose'&&state.prospects){state.screen='preview';state.confirm=null;render();return}
    if(action==='choose'){state.screen='choose';state.confirm=null;state.assistant=false;render();return}
    if(action==='start-smart'){state.method='smart';return confirm('generate')}
    if(action==='prompt'){state.method='prompt';state.screen='prompt';render();return}
    if(action==='preview'){state.screen='preview';render();return}
    if(action==='method-smart'||action==='method-prompt'){state.method=action.split('-')[1];if(state.method==='prompt')state.enabled.delete('call');else state.enabled.add('call');render();return}
    if(state.processing&&action!=='cancel-processing')return;
    if(action==='generate-confirm'){if(!state.selected.length||!chosenSteps().length)return notify('Choose a recipient and a message type.');if(state.method==='prompt'&&!state.prompt.trim())return notify('Write instructions before generating.');return confirm('generate')}
    if(action==='regenerate-confirm'){if(state.prospects&&(!enrichmentTargets().length||(state.assistantTab==='prompt'&&!state.prompt.trim())))return;state.method=state.assistantTab==='prompt'?'prompt':'smart';return confirm('regenerate')}
    if(action==='export-menu'){return window.SproutsMessageControls.open({container:root,anchor:button,title:`Export ${exportRows().length} drafts`,variant:'actions',searchable:false,items:[{value:'csv',label:'Download CSV',description:'One row per message · All contacts'},{value:'copy',label:'Copy messages',description:'Formatted text · All contacts'}],selected:[],onSelect:format=>exportMessages(format),onClose:render})}
    if(action==='sync-confirm'){if(!draftCount())return notify('Write or generate a message first.');return confirm('sync');}
    if(action==='cancel-confirm'){if(state.prospectsSetup&&state.method==='smart')return close();state.confirm=null;render();if(state.prospects)root.querySelector(state.prospectsSetup?'[data-field="prompt"]':'[data-action="regenerate-confirm"]')?.focus({preventScroll:true});return}
    if(action==='complete-regenerate'){state.confirm=null;state.regenerationResult=null;render();return}
    if(action==='confirm-generate'){if(state.prospectsSetup&&credits()===0&&draftCount()){state.prospectsSetup=false;state.confirm=null;state.screen='preview';render();return}return startGeneration()}
    if(action==='confirm-regenerate')return startGeneration(true);
    if(action==='confirm-sync'){state.confirm=null;return processing('Preparing Campaign Manager drafts…',()=>{state.synced=true;state.screen='synced';persistDraft()})}
    if(action==='open-campaign')return openCampaign();
    if(action==='cancel-processing'){clearTimeout(state.timer);state.processing=false;state.regenerating=false;state.prospectsSetup=!!state.setupGenerating;state.setupGenerating=false;state.screen=state.processingReturn;if(state.prospectsSetup&&state.method==='smart')state.confirm='generate';render();return}
    if(action==='prev-person'||action==='next-person'){state.index=Math.max(0,Math.min(state.selected.length-1,state.index+(action==='next-person'?1:-1)));state.edit=null;state.expanded=chosenSteps()[0]?.id||'';render();return}
    if(action==='expand'){state.expanded=state.expanded===stepId?'':stepId;state.edit=null;render();return}
    if(action==='reason'){state.reasonOpen=state.reasonOpen===stepId?'':stepId;render();return}
    if(action==='edit')return beginMessageEdit(stepId);
    if(action==='locate-edit')return locateCampaignEdit();
    if(action==='cancel-edit')return finishMessageEdit(false);
    if(action==='save-edit')return finishMessageEdit(true);
    if(action==='assistant'){state.assistant=!state.assistant;state.campaign?.onEnrichment?.(state.assistant);if(!state.assistant&&state.confirm==='regenerate')state.confirm=null;if(state.prospects&&state.assistant)state.profileOpen=false;state.settingMenu='';render();if(state.campaign?.host)root.querySelector(state.assistant?'[aria-label="Close message enrichment"]':'.cp-message-toolbar [data-action="assistant"]')?.focus({preventScroll:true});return}
    if(action==='assistant-smart'||action==='assistant-prompt'){state.assistantTab=action.split('-')[1];state.settingMenu='';render();return}
    if(action==='enrichment-tab'){state.enrichmentTab=value;state.enrichmentGroup='';render();root.querySelector('.pm-enrichment-panel .mg-scroll')?.scrollTo(0,0);return}
    if(action==='enrichment-scope'){state.enrichmentScope=value;render();return}
    if(action==='enrichment-context'){state.enrichmentGroup=value;state.enrichmentQuery='';render();root.querySelector('.pm-enrichment-panel .mg-scroll')?.scrollTo(0,0);root.querySelector('[data-enrichment-search], [data-action="enrichment-context-back"]')?.focus({preventScroll:true});return}
    if(action==='enrichment-context-back'){const key=state.enrichmentGroup;state.enrichmentGroup='';render();[...root.querySelectorAll('[data-action="enrichment-context"]')].find(el=>el.dataset.value===key)?.focus({preventScroll:true});return}
    if(action==='enrichment-search-clear'){const input=root.querySelector('[data-enrichment-search]');if(input){input.value='';updateEnrichmentSearch('');input.focus({preventScroll:true})}return}
    if(action==='enrichment-clear'){state.context[state.enrichmentGroup]=[];state.settings.delete(state.enrichmentGroup);root.querySelectorAll('[data-context-item]').forEach(input=>{input.checked=false});updateEnrichmentSelection();root.querySelector('[data-enrichment-search], [data-context-item]')?.focus({preventScroll:true});return}
    if(action==='enrichment-reset'){resetEnrichment();render();return}
    if(action==='tone'){state.tone=value;render();return}
    if(action==='context-expand'){state.contextOpen.has(value)?state.contextOpen.delete(value):state.contextOpen.add(value);render();return}
    if(action==='context-remove'){state.context[button.dataset.group]=state.context[button.dataset.group].filter(x=>x!==value);render();return}
    if(action==='context-menu'){return window.SproutsMessageControls.open({container:root,anchor:button,title:value,items:CONTEXT[value],selected:state.context[value],multiple:true,onSelect:(_,next)=>{state.context[value]=next;next.length?state.settings.add(value):state.settings.delete(value)},onClose:render})}
    if(action==='select-menu'){return window.SproutsMessageControls.open({container:root,anchor:button,title:value==='library'?'Prompt library':'Model',items:value==='library'?PROMPTS:availableModels(),selected:[state[value]],variant:value==='model'&&state.prospects?'model':undefined,providerLogo:modelProviderLogo,searchable:value==='model'?false:undefined,onSelect:v=>{state[value]=value==='model'?normalizeModel(v):v;if(value==='library'){if(v==='Saved prompt'){state.prompt=localStorage.getItem('sprouts-message-saved-prompt')||''}else if(v==='New prompt'){state.prompt=''}else state.prompt=`Create a concise ${v.toLowerCase()} for {{Contacts}} at {{Accounts}}. Connect the message to their role and close with one clear question.`}},onClose:render})}
    if(action==='settings-open'){state.settingsOpen=state.settingsOpen===value?'':value;render();return}
    if(action==='field-menu'){
      const textarea=root.querySelector('[data-field="prompt"]');
      const start=textarea?.selectionStart??state.prompt.length,end=textarea?.selectionEnd??start;
      return window.SproutsMessageControls.open({container:root,anchor:button,title:'Insert dynamic field',items:FIELD_NAMES,selected:[],onSelect:v=>{const at=start>0&&state.prompt[start-1]==='/'?start-1:start;const token=`{{${v}}}`;state.prompt=state.prompt.slice(0,at)+token+state.prompt.slice(end);state.promptCursor=at+token.length},onClose:()=>{render();const next=root.querySelector('[data-field="prompt"]');next?.focus();next?.setSelectionRange(state.promptCursor,state.promptCursor)}})
    }
    if(action==='improve-prompt'){state.dialogTrigger='improve-prompt';if(!state.prompt.trim())return notify('Write a prompt first.');state.improved=`Write a concise, personalized message for {{Contacts}} at {{Accounts}}. ${state.prompt.trim()} Use only verified account and contact context, avoid unsupported claims, and finish with one clear, low-friction question.`;render();return}
    if(action==='dismiss-improved'){state.improved='';render();return}
    if(action==='replace-prompt'){state.prompt=state.improved;state.improved='';notify('Refined prompt applied.');return}
    if(action==='save-prompt'){if(!state.prompt.trim())return notify('Write a prompt before saving.');try{localStorage.setItem('sprouts-message-saved-prompt',state.prompt)}catch(e){return notify('Could not save this prompt in your browser.')}state.library='Saved prompt';notify('Prompt saved for this browser.');return}
  }
  function onInput(event){
    const el=event.target;
    if(el.matches('[data-enrichment-search]')){updateEnrichmentSearch(el.value);return;}
    if(el.matches('[data-contact-search]')){state.contactSearch=el.value;state.campaign?.onSearch?.(el.value);let shown=0;root.querySelectorAll('[data-person-search]').forEach(button=>{button.hidden=!button.dataset.personSearch.includes(el.value.toLowerCase());if(!button.hidden)shown++});root.querySelector('[data-contact-empty]').hidden=shown>0;return;}
    if(el.matches('[data-field="prompt"]')){state.prompt=el.value;root.querySelectorAll('[data-action="improve-prompt"], [data-action="generate-confirm"], [data-action="regenerate-confirm"], [data-action="prompt-next"], [data-action="save-prompt"]').forEach(button=>{button.disabled=!state.prompt.trim()||(!state.prospectsSetup&&!chosenSteps().length)});if(state.prospects){const foot=root.querySelector('.pm-enrich-footer');if(foot)foot.outerHTML=enrichmentFooter()}if(el.value[el.selectionStart-1]==='/'){root.querySelector('[data-action="field-menu"]')?.click()}return}
    const editable=el.closest('[contenteditable]');
    if(editable&&state.edit){
      if(editable.matches('[data-edit-subject]'))state.edit.subject=editorText(editable).replace(/\r?\n/g,' ');
      else if(editable.matches('[data-edit-body]')){state.edit.body=editorText(editable);if(state.prospects)state.edit.rich=safeRich(editable.innerHTML);}
      else if(editable.matches('[data-edit-call-title],[data-edit-call-body]'))state.edit.body=[...root.querySelectorAll('[data-edit-call-section]')].map(section=>editorText(section.querySelector('[data-edit-call-title]')).replace(/\r?\n/g,' ')+'\n'+editorText(section.querySelector('[data-edit-call-body]'))).join('\n\n');
      root.querySelector('[data-action="save-edit"]')?.toggleAttribute('disabled',!state.edit.body.trim());
      const count=root.querySelector('[data-word-count]');if(count)count.textContent=state.edit.body.trim().split(/\s+/).filter(Boolean).length+' words';
      return;
    }
  }
  function updateShapeSelection(){
    const dialog=root.querySelector('.mg-shape-dialog');
    dialog.querySelectorAll('.mg-shape-channel').forEach(section=>{
      const channel=section.querySelector('[data-value]').dataset.value.slice('credit-'.length);
      const steps=editorSteps().filter(s=>s.channel===channel),enabled=steps.filter(s=>state.enabled.has(s.id));
      section.classList.toggle('has-selection',!!enabled.length);
      section.querySelector('.mg-channel-copy em').textContent=`${enabled.length} selected`;
    });
    dialog.querySelector('.mg-credit-summary>strong').textContent=credits();
    dialog.querySelector('[data-action="confirm-generate"]').disabled=!chosenSteps().length;
  }
  function onChange(event){
    const el=event.target;
    if(el.matches('[data-context-item]')){const key=el.dataset.contextGroup,value=CONTEXT[key][Number(el.dataset.contextItem)];state.context[key]=el.checked?[...new Set([...state.context[key],value])]:state.context[key].filter(v=>v!==value);state.context[key].length?state.settings.add(key):state.settings.delete(key);updateEnrichmentSelection();return}
    if(el.matches('[data-enrichment-channel]')){editorSteps().filter(s=>s.channel===el.dataset.enrichmentChannel).forEach(s=>el.checked?state.enabled.add(s.id):state.enabled.delete(s.id));render();return}
    if(el.matches('[data-keep-edited]')){state.keepEdited=el.checked;render();return}
    if(el.matches('[data-recipient]')){const id=el.dataset.recipient;if(el.checked&&!state.selected.includes(id))state.selected.push(id);else if(!el.checked)state.selected=state.selected.filter(x=>x!==id);state.index=0;render();return}
    if(el.matches('[data-step]')){el.checked?state.enabled.add(el.dataset.step):state.enabled.delete(el.dataset.step);if(el.closest('.mg-shape-dialog'))updateShapeSelection();else render();return}
    if(el.matches('[data-setting]')){el.checked?state.settings.add(el.dataset.setting):state.settings.delete(el.dataset.setting);render();return}
    if(el.matches('[data-field="model"]')){state.model=normalizeModel(el.value);return}
    if(el.matches('[data-field="library"]')){state.library=el.value;if(el.value==='Saved prompt'){try{state.prompt=localStorage.getItem('sprouts-message-saved-prompt')||state.prompt}catch(e){}}else if(el.value!=='New prompt'){state.prompt=`Create a concise ${el.value.toLowerCase()} for {{Contacts}} at {{Accounts}}. Connect the message to their role and close with one clear question.`}render();return}
  }
  function onKeydown(event){
    if(event.key==='Enter'&&event.target.matches('[contenteditable][aria-multiline="false"]')){event.preventDefault();return}
    if(event.target.closest('.mg-picker'))return;
    if(state.ownerDialog&&event.key==='Escape'){event.preventDefault();state.ownerDialog=false;state.ownerChoice=null;state.dialogTrigger='contact-actions';render();return}
    if(state.ownerDialog&&event.target.matches('.pm-owner-option')&&['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const owners=[...root.querySelectorAll('.pm-owner-option')],at=owners.indexOf(event.target),next=event.key==='Home'?0:event.key==='End'?owners.length-1:(at+(event.key==='ArrowDown'?1:-1)+owners.length)%owners.length;state.ownerChoice=next;render();root.querySelector('.pm-owner-option[data-value="'+next+'"]')?.focus({preventScroll:true});return}
    if(event.key==='Escape'&&state.prospectsSetup){event.preventDefault();if(state.improved){state.improved='';render();return}if(state.confirm&&state.method==='prompt'){state.confirm=null;render();root.querySelector('[data-field="prompt"]')?.focus({preventScroll:true});return}close();return}
    if(event.target.matches('.cp-draft-navigation [data-channel]')&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();const groups=sequenceChannelGroups(),at=groups.findIndex(group=>group.channel===event.target.dataset.channel);
      const next=groups[event.key==='Home'?0:event.key==='End'?groups.length-1:(at+(event.key==='ArrowRight'?1:-1)+groups.length)%groups.length];
      scrollToSequenceMessage(next.steps[0].id);root.querySelector('.cp-draft-navigation [data-channel="'+next.channel+'"]')?.focus({preventScroll:true});return;
    }
    if(event.target.matches('[data-action="enrichment-tab"]')&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const tabs=['context','writing','messages'],at=tabs.indexOf(state.enrichmentTab);state.enrichmentTab=tabs[event.key==='Home'?0:event.key==='End'?2:(at+(event.key==='ArrowRight'?1:-1)+3)%3];render();root.querySelector('[data-action="enrichment-tab"][data-value="'+state.enrichmentTab+'"]')?.focus({preventScroll:true});return;}
    if(event.target.matches('[role="tab"]')&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();
      const next=event.key==='Home'?'smart':event.key==='End'?'prompt':state.assistantTab==='smart'?'prompt':'smart';
      state.assistantTab=next;render();root.querySelector('[data-action="assistant-'+next+'"]')?.focus();return;
    }
    if(event.key==='Escape'&&state.campaign?.host&&!state.confirm&&!state.processing&&!state.improved&&!state.settingMenu&&!state.enrichmentGroup){
      if(state.edit){event.preventDefault();locateCampaignEdit();}
      else if(state.profileOpen){event.preventDefault();root.querySelector('[aria-label="Close contact details"]')?.click();}
      else if(state.assistant){event.preventDefault();root.querySelector('[aria-label="Close message enrichment"]')?.click();}
      return;
    }
    if(event.key==='Escape'){if(state.enrichmentGroup&&!state.confirm&&!state.improved){event.preventDefault();root.querySelector('[data-action="enrichment-context-back"]')?.click();return}if(state.processing){root.querySelector('[data-action="cancel-processing"]')?.click();return}if(state.edit){notify('Save or cancel your current edit before leaving.');return}if(state.confirm){if(state.prospectsSetup&&state.method==='smart')return close();state.confirm=null;render();if(state.prospects)root.querySelector(state.prospectsSetup?'[data-field="prompt"]':'[data-action="regenerate-confirm"]')?.focus({preventScroll:true})}else if(state.improved){state.improved='';render()}else if(state.settingMenu){state.settingMenu='';render()}else if(state.assistant){state.assistant=false;render()}else close();return}
    if(event.key==='Tab'){
      const modal=root.querySelector('.mg-modal-scrim');
      if(state.campaign?.host&&!modal)return;
      const scope=modal||root;
      const focusable=Array.from(scope.querySelectorAll('button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,[contenteditable="plaintext-only"],[contenteditable="true"]')).filter(el=>el.offsetParent!==null);
      const first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    }
  }
  // Both the Account Intelligence and contact-drawer entry points used the old one-message modal.
  // Keep the original modal for other types, but route generation into this complete flow.
  const previousModal=window.openPaperModal;
  window.openPaperModal=function(type,subject){if((type==='message'||type==='generate')&&subject&&window.openAccountIntelMessageChoice)return window.openAccountIntelMessageChoice(subject);if(type==='message'||type==='generate')return open(subject);return previousModal?.apply(this,arguments)};
  window.paperAIGenerateMessage=open;
  window.SproutsMessageFlow={callingScript,open,openCampaignEditor:(people,campaign)=>open(people[0]?.name,{people,origin:'campaigns',campaign}),unmountCampaignEditor:()=>{if(state.campaign?.host)close()},campaignEditInfo,locateCampaignEdit,finishCampaignEdit:(save,options)=>state.campaign?.host&&finishMessageEdit(save,options),openSelected:(people,method,origin,returnFocus)=>open(people[0]?.name,{people,method,origin,returnFocus}),close,openSavedDraft,renderCampaignPage,getState:()=>({screen:state.screen,method:state.method,recipients:state.selected.length,steps:chosenSteps().length,credits:credits(),synced:state.synced,setup:!!state.prospectsSetup})};
})();
