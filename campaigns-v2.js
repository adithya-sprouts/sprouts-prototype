(function () {
  'use strict';

  const M = window.SproutsCampaignModel,
    E = v => String(v ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
  const icon = (n, cls = 'ic sm') => n === 'li-neutral'
    ? '<span class="cp-linkedin-mark" aria-hidden="true"></span>'
    : n === 'li'
    ? `<img class="${cls} ic--li cp-brand-li" src="./assets/technology-logos/linkedin.svg" width="18" height="18" alt="" aria-hidden="true">`
    : typeof ic === 'function' ? ic(n, cls) : '';
  const btn = (label, act, kind = 'ghost', attrs = '') => `<button type="button" class="btn ${kind} sm" data-cp="${act}" ${attrs}>${label}</button>`;
  const tiny = (name, label, act, attrs = '') => `<button class="cp-icon" type="button" data-cp="${act}" aria-label="${E(label)}" title="${E(label)}" ${attrs}>${icon(name)}</button>`;
  const status = s => `<span class="cp-status ${E(s.toLowerCase().replace(/[^a-z0-9]+/g,'-'))}">${E(s)}</span>`;
  const campaignEmoji = name => /pricing|intent/i.test(name)?'🎯':/closed.lost|re.engag|win.back/i.test(name)?'🔄':/fintech|finance/i.test(name)?'🏦':/event|webinar/i.test(name)?'🎟️':/inbound|qualif/i.test(name)?'📥':/onboard|welcome/i.test(name)?'👋':/research|intelligence/i.test(name)?'🔎':'📣';
  const input = (label, value, attrs = '', type = 'text') => `<label class="cp-field">${E(label)}<input class="cp-input" type="${type}" value="${E(value)}" ${attrs}></label>`;
  const select = (label, value, options, attrs = '') => `<label class="cp-field">${E(label)}<select class="cp-input" ${attrs}>${options.map(o => {
    let v = Array.isArray(o) ? o[0] : o,
      n = Array.isArray(o) ? o[1] : o;
    return `<option value="${E(v)}" ${String(v) === String(value) ? 'selected' : ''}>${E(n)}</option>`;
  }).join('')}</select></label>`;
  const checkbox = (label, on, attrs = '') => `<label class="cp-check"><input type="checkbox" ${on ? 'checked' : ''} ${attrs}><span>${E(label)}</span></label>`;
  const section = (name, html, actions = '') => `<section class="cp-section"><div class="cp-section-head"><h2>${name}</h2>${actions}</div>${html}</section>`;
  const empty = (title, copy, action = '') => `<div class="cp-empty"><img src="assets/segment-empty-states/campaign-v1.png" alt=""><h2>${E(title)}</h2><p>${E(copy)}</p>${action}</div>`;
  let db = null,
    key = '',
    root = null,
    persistError = '',
    persistedCampaignState = null,
    storageBlocked = false,
    saveTimer,
    jobTimer,
    returnFocus = null,
    modalAction = null,
    draftNavigation = null,
    modalSelection = new Set(),
    active = null,
    tab = 'audience',
    listTab = 'all',
    homeTab = 'overview',
    handoffContacts = [],
    taskFilter = 'open',
    audienceSelection = new Set(),
    audienceSearch = '',
    audienceFilter = 'In campaign',
    audienceReplyFilter = 'all',
    audienceMessagesFilter = 'all',
    audienceStepFilter = 'all',
    audiencePage = 1,
    funnelScope = 'mine',
    filter = 'All',
    ownerFilter = 'mine',
    typeFilters = [],
    sortBy = 'newest',
    search = '',
    page = 1,
    pageSize = 10,
    selected = new Set(),
    stepId = null,
    messagePersonId = null,
    messageScope = 'All',
    messageSearch = '',
    messageSegment = 'all',
    messageStepId = null,
    messageVariantStepId = null,
    view = 'sequence',
    dragId = null,
    libraryOpen = null,
    insertAt = null,
    zoom = .75,
    inspectorTab = 'configure',
    mailboxPage = false,
    textDraft = null,
    textPurposeDraft = null,
    textMode = 'preview',
    composerDraft = null,
    composerRichEditor = null,
    channelsApi = null,
    settingsCategoryToRestore = null,
    reportingApi = null,
    flowTemplatesApi = null,
    overviewApi = null,
    proposalDraft = null;
  let campaignScheduleGrid=null, openAIOnMount=false;
  const $ = s => root?.querySelector(s),
    $$ = s => Array.from(root?.querySelectorAll(s) || []);
  let messageContactScope = null;
  function people() {
    return (typeof CONTACTS !== 'undefined' ? CONTACTS : []).map(c => ({
      ...c,
      company: c.company || (typeof acctById === 'function' ? acctById(c.acct)?.name || 'Account' : 'Account'),
      signal: 'recent account activity'
    })).map(c=>{
      // The shared seed stores masked demo addresses. Resolve healthy Campaigns fixtures
      // without changing Global Search/Prospects records or real supplied values.
      if(!String(c.email||'').includes('*'))return c;
      const email=sampleContactResult(c,'email',2),phone=sampleContactResult(c,'phone',2);
      return {...c,email:[13,37].includes(c.id)?'':email.value,verified:c.id!==17&&!([13,37].includes(c.id)),emailStatus:c.id===17?'unverified':'verified',phone:c.phone||(c.id===41?'':phone.value),sampleFields:{email:true,phone:!c.phone}};
    }).concat(Object.values(db?.importedPeople||{}),(db?.campaigns || []).flatMap(c => c.sourcePeople || [])).filter((p, i, all) => all.findIndex(x => x.id === p.id) === i).map(p=>({...p,...db?.contactEnrichment?.[p.id]?.values}));
  }
  function segments() {
    return (typeof S !== 'undefined' ? S.pSegments || [] : []).map(s => {
      let list = [];
      try {
        list = window.SproutsSegments?.ready ? window.SproutsSegments.members(s.id).people : typeof pSegmentContacts === 'function' ? pSegmentContacts(s) : [];
      } catch {}
      return {
        id: s.id,
        name: s.name,
        kind: s.segmentKind || 'Contact',
        type: s.type || 'Static',
        contactIds: (list || []).map(p => p.id)
      };
    });
  }
  function load() {
    let wk = window.WorkspaceFlow?.active?.()?.id || 'default',
      next = 'sprouts-campaigns-v2:' + wk;
    if (db && key === next) return;
    key = next;
    persistError = '';
    persistedCampaignState = null;
    storageBlocked = false;
    active = null;
    messageContactScope=null;
    selected.clear();
    try {
      let raw = localStorage.getItem(key);
      if (raw) {
        let parsed = JSON.parse(raw);
        if (parsed.version !== 1 || !Array.isArray(parsed.campaigns) || !Array.isArray(parsed.mailboxes) || parsed.campaigns.some(c => !c.id || !c.settings || !Array.isArray(c.steps) || !Array.isArray(c.contactIds) || !c.metrics)) throw Error('Unrecognised format');
        for (const campaign of parsed.campaigns) {
          for (const step of campaign.steps) {
            if (step.channel === 'LinkedIn' && step.options?.type === 'LinkedIn') {
              step.options.type = 'Message';
            }
          }
        }
        db = parsed;
        persistedCampaignState = raw;
        syncImportedPeople();
        if(seedPeopleReview())save();
        restoreListPreferences();
        queueMicrotask(restoreCallingSchedules);
        return;
      }
    } catch {
      storageBlocked = true;
      persistError = 'Stored campaign data could not be read. It has not been overwritten. Export or restore your browser data before saving.';
    }
    db = {
      version: 1,
      campaigns: M.seed(people().map(p => p.id), segments().map(s => s.id)),
      mailboxes: M.clone(M.mailboxes)
    };
    syncImportedPeople();
    seedPeopleReview();
    restoreListPreferences();
    if (!storageBlocked) save();
  }
  function seedPeopleReview(){
    if(storageBlocked||!window.SproutsCampaignPeople)return false;
    const campaign=db.campaigns.find(c=>c.id==='campaign-2'&&c.demo);
    if(!campaign||campaign.peopleReviewVersion)return false;
    const protectedIds=[];
    for(const step of campaign.steps.filter(step=>step.channel==='Call')){
      let stored={};
      try{stored=JSON.parse(localStorage.getItem('calling-studio.v1.'+key+':'+campaign.id+':'+step.id))||{};}catch{return false;}
      if(stored.records&&!Array.isArray(stored.records))return false;
      protectedIds.push(...(stored.records||[]).map(record=>record.id));
      if(stored.session?.id)protectedIds.push(stored.session.id);
    }
    const eligible=new Set(M.eligible(campaign,audience(campaign)).map(person=>String(person.id)));
    const call=campaign.steps.find(step=>step.channel==='Call'),rules=channelControls().getState();
    const callable=person=>{
      const reason=callRestriction(person,rules);
      if(['dnc','unavailable'].includes(reason))return false;
      if(isAutopilotStep(call))return !reason;
      return rules.calling.liveRules?.[person.country]?.allowed??rules.calling.liveRules?.['All other countries']?.allowed??true;
    };
    return window.SproutsCampaignPeople.seedReview(campaign,audience(campaign).filter(person=>eligible.has(String(person.id))),{protectedIds,callable});
  }
  const campaignTypes = c => [...new Set(c.steps.map(s=>s.channel).filter(ch=>['Email','LinkedIn','Call','WhatsApp','SMS'].includes(ch)))];
  const validTypes = values => [...new Set((Array.isArray(values)?values:[]).filter(ch=>['Email','LinkedIn','Call','WhatsApp','SMS'].includes(ch)))];
  function restoreListPreferences(){
    const prefs=db.viewPreferences||{};
    ownerFilter=prefs.ownerFilter||'mine';funnelScope=prefs.funnelScope==='all'?'all':'mine';typeFilters=validTypes(prefs.typeFilters);
  }
  function saveListPreferences(){db.viewPreferences={...db.viewPreferences,ownerFilter,funnelScope,typeFilters:[...typeFilters]};save();}
  function save() {
    if (!db || storageBlocked) return false;
    try {
      const serialized = JSON.stringify(db);
      localStorage.setItem(key, serialized);
      persistedCampaignState = serialized;
      persistError = '';
      const warning = $('#cpPersist');
      if (warning) {
        warning.hidden = true;
        warning.textContent = '';
      }
      const label = $('#cpSave');
      if (label) label.textContent = 'Saved';
      return true;
    } catch {
      persistError = 'Changes are in memory only. Browser storage is unavailable; keep this tab open or download a backup.';
      const label = $('#cpSave');
      if (label) label.textContent = 'Not saved';
      const warning = $('#cpPersist');
      if (warning) {
        warning.hidden = false;
        warning.textContent = persistError;
      }
      return false;
    }
  }
  const camp = () => db.campaigns.find(c => c.id === active);
  const audience = c => {
    const ids = M.recipientIds(c, segmentsFor(c));
    return people().filter(p => ids.includes(p.id));
  };
  const editable = c => ['Draft', 'Paused', 'Failed'].includes(c.status) && !c.archived;
  const canRequestEdit = c => !c.archived && (editable(c) || ['Running','Scheduled'].includes(c.status));
  function invalidate(c) {
    c.messages = {};
    c.subjects = {};
    c.variantSubjects = {};
    c.editorDetails = {};
    c.senders = {};c.messageVariants={};c.linkedinSenders={};
  }
  function touch(c, text) {
    c.updated = new Date().toISOString();
    if (text) c.log.unshift({
      at: c.updated,
      text
    });
    save();
    const reviewSave=$('[data-review-save]');if(reviewSave)reviewSave.textContent=persistError?'Not saved':'Saved';
  }
  function notify(text) {
    const live = $('#cpLive');
    if (live) live.textContent = text;
    if (typeof toast === 'function') toast(text);
  }
  function ava(p) {
    return typeof contactAva === 'function' ? contactAva(p) : `<span class="cp-avatar">${E(p.name.slice(0, 1))}</span>`;
  }
  function advanceCallStep(c,sid,id){
    if(c.contactPositions?.[id]!==sid)return false;
    const next=c.steps[c.steps.findIndex(s=>s.id===sid)+1];
    if(next)c.contactPositions[id]=next.id;
    else{delete c.contactPositions[id];(c.contactStates||={})[id]='Finished';}
    return true;
  }
  function callRestriction(p,rules){
    const prefixes={'United States':'+1',Canada:'+1',Singapore:'+65',Australia:'+61','United Kingdom':'+44',India:'+91',Germany:'+49','United Arab Emirates':'+971'};
    const account=p.acct!=null&&typeof acctById==='function'?acctById(p.acct):null;
    const dnc=M.isCallBlocked(p,rules.calling.blocked||[],account?.domain);
    return dnc?'dnc':!usablePhone(p.phone)?'unavailable':rules.calling.countries.includes(p.country)&&prefixes[p.country]&&String(p.phone).trim().startsWith(prefixes[p.country])?'':'region';
  }
  function checkAutopilot(c,step){
    if(step.options?.callPanel)return window.SproutsCallPanel.readiness(step.options.callPanel,callPanelPeople(c),callPanelRules())[0]||'';
    let stored;try{stored=JSON.parse(localStorage.getItem('calling-studio.v1.'+key+':'+c.id+':'+step.id));}catch{}
    const a=stored?.auto,rules=channelControls().getState();
    if(!a?.saved||!a.prompt?.trim()||!a.calendar||!rules.numbers.some(n=>n.status==='Connected'&&n.number===a.from))return 'Complete Autopilot setup and number checks for '+step.name+'.';
    const pending=audience(c).filter(p=>!stored.records?.some(r=>r.id===String(p.id)));
    const unresolved=pending.some(p=>{const reason=callRestriction(p,rules),d=a.decisions?.[p.id];return reason&&!(d?.reason===reason&&(d.action==='skip'||reason==='region'&&d.action==='live'));});
    return unresolved?'Review restricted numbers in '+step.name+' before launch.':'';
  }
  function callingSampleContacts(){
    const names=[
         ['Priya Sharma','Razorpay','VP of Revenue Operations','priya-sharma','Viewed the pricing page twice after opening your introduction.','US'],
         ['Kenji Watanabe','Ramp','Director of Sales','kenji-watanabe','Asked how Sprouts compares with the team’s current data provider.','US'],
         ['Sofia Duarte','Brex','Head of Growth','sofia-duarte','Replied to your email about expanding the outbound team.','US'],
         ['Sam Whitfield','Linear','Revenue Operations Lead','sam-whitfield','Returned to the integrations page after your LinkedIn message.','US'],
         ['Daniel Cohen','Vercel','Director of Partnerships','daniel-cohen','Requested a follow-up on account prioritization.','DE'],
         ['Claire Donovan','Notion','Sales Operations Lead','claire-donovan','Downloaded the outbound planning guide.','US'],
         ['Alan Prescott','Loom','Sales Director','alan-prescott','Opted out of further phone outreach.','DNC']];
    return names.map(([name,company,title,portrait,signal,region],i)=>({id:953101+i,name,company,title,photo:'assets/avatars/'+portrait+'.png',signal,verified:true,country:region==='DE'?'Germany':'United States',phone:region==='DE'?'+49 30 5550 0105':'+1 (415) 555-010'+(i+1),optedOut:region==='DNC',email:'buyer'+i+'@example.test'}));
  }
  const isAutopilotStep=step=>['AI agent','Autopilot'].includes(step.options?.callMode);

  function checkLiveAssist(c, step, rules) {
    if(step.options?.callPanel)return window.SproutsCallPanel.readiness(step.options.callPanel,callPanelPeople(c),rules).map(text=>({tab:'call-setup-'+step.id,text}));
    const issues=[];
    if(!rules.numbers.some(n=>n.status==='Connected'&&n.number===step.options.callFrom)){
      issues.push({tab:'call-setup-'+step.id,text:'Choose a connected caller number for Live Assist.'});
    }
    if(!M.eligible(c,audience(c)).some(p=>!['dnc','unavailable'].includes(callRestriction(p,rules)))){
      issues.push({tab:'audience',text:'Add at least one contact with a callable number for Live Assist.'});
    }
    return issues;
  }

  function currentChecks(c) {
    const assignmentSteps=c.steps.filter(s=>s.channel==='Call'&&!isAutopilotStep(s)&&s.options?.callPanel?.liveSetupVersion===2).map(s=>s.id);
    let validation=c;
    if(assignmentSteps.length){
      validation=M.clone(c);
      validation.steps.filter(s=>assignmentSteps.includes(s.id)).forEach(s=>{s.body='Assigned BDRs call from Dialer.';s.options.ab=false;});
      for(const field of ['messages','messageVariants'])for(const copies of Object.values(validation[field]||{}))for(const id of assignmentSteps)delete copies[id];
    }
    const issues = M.checks(validation, audience(c), db.mailboxes);
    {
      const rules=channelControls().getState();
      for(const step of c.steps.filter(step=>step.channel==='Call'&&!isAutopilotStep(step)))issues.push(...checkLiveAssist(c,step,rules));
    }
    for(const step of c.steps.filter(s=>s.channel==='Call'&&['Autopilot','AI agent'].includes(s.options?.callMode))){
      const message=checkAutopilot(c,step);if(message)issues.push({tab:'calling-'+step.id,text:message});
    }
    if(db.sendingEnabled===false)issues.unshift({text:'Workspace sending is paused. Turn sending on in Channel readiness before starting a campaign.',tab:'workspace'});
    issues.push(...(channelControls()?.readiness(c)||[]).filter(issue=>!assignmentSteps.length||c.steps.some(s=>s.channel==='Call'&&isAutopilotStep(s))||!/calling country|connected number with an agent/i.test(issue.text)).map(issue=>({...issue,tab:/seat/i.test(issue.text)?'channels-linkedin':/country/i.test(issue.text)?'channels-rules':'channels-phone'})));
    const pinnedSeats=c.steps.filter(s=>s.channel==='LinkedIn'&&s.options?.linkedinSeat);
    if(pinnedSeats.length){
      const seats=channelControls()?.getState().seats||[];
      const available=seat=>seat.active!==false&&['Healthy','Warming','Active'].includes(seat.status);
      const invalid=pinnedSeats.some(s=>!c.settings.linkedinSeats.includes(s.options.linkedinSeat)||
        !seats.some(seat=>available(seat)&&[seat.id,seat.name,seat.owner].includes(s.options.linkedinSeat)));
      if(invalid)issues.push({text:'A LinkedIn step uses an unavailable account. Choose an active campaign account in the step.',tab:'flow'});
    }
    if(c.steps.some(s=>s.channel==='Action'&&s.action==='Move to another campaign'&&s.target&&!db.campaigns.some(x=>x.id===s.target&&!x.archived)))issues.push({text:'An action destination was deleted or archived. Choose another campaign.',tab:'flow'});
    return issues;
  }
  function open(id, newTab = 'audience') {
    audienceSelection.clear();
    audienceSearch='';audienceFilter='In campaign';audienceMessagesFilter='all';audienceStepFilter='all';audiencePage=1;
    if(active !== id) handoffContacts = [];
    active = id;
    messageContactScope=null;
    tab = newTab;
    stepId = null;
    view = 'sequence';
    textDraft = null;
    textPurposeDraft=null;textMode='preview';
    composerDraft = null;
    libraryOpen = null;
    mailboxPage = false;
    zoom = .75;
    const context=db.reviewContexts?.[id]||{};
    messagePersonId=context.person??null;messageStepId=context.step??null;messageScope='All';
    messageSearch=context.search||'';messageSegment=context.segment||'all';messageVariantStepId=context.variantStep??(context.variant==='b'?context.step:null);
    selected.clear();
    render();
    $('.cp-head h1')?.setAttribute('tabindex', '-1');
    $('.cp-head h1')?.focus({
      preventScroll: true
    });
  }
  function external() {
    const d = typeof S !== 'undefined' ? S.campaignDetail : null;
    if (!d) return;
    if (d.source === 'message-flow') {
      active = null;
      listTab = 'all';
      S.campaignDetail = null;
      return;
    }
    if (d.segmentId) {
      let c = db.campaigns.find(c => d.id && c.externalCampaign === d.id || c.externalSegment === d.segmentId && c.name === d.name);
      if (!c) {
        c = M.create(d.name || 'Segment campaign');
        c.externalCampaign = d.id || '';
        c.externalSegment = d.segmentId;
        c.sourceSegmentName=d.segmentName||'Segment';
        c.segmentIds = [d.segmentId];
        c.steps = (d.steps || []).map(s => M.step(M.channels.includes(s.channel) ? s.channel : 'Email', s.name));
        Object.entries(d.segmentDrafts||{}).forEach(([personId,drafts])=>{
          if(!Array.isArray(drafts))return;
          c.messages[personId]={};c.subjects[personId]={};
          c.steps.forEach((step,i)=>{const draft=drafts[i];if(draft&&draft.channel===step.channel){c.messages[personId][step.id]=String(draft.body||'');c.subjects[personId][step.id]=String(draft.subject||step.subject);}});
        });
        c.log.unshift({at:c.created,text:'Draft imported from '+c.sourceSegmentName+'. Existing segment enrollment is unchanged; review campaign setup before use.'});
        db.campaigns.unshift(c);
        save();
      }
      active = c.id;
      tab = 'audience';
    }
    S.campaignDetail = null;
  }
  function mount() {
    load();
    external();
    root = document.getElementById('campaigns');
    if (!root) {
      restoreCampaignRoute();
      document.getElementById('content').innerHTML = '<div id="campaigns"></div>';
      root = document.getElementById('campaigns');
      root.addEventListener('click', click);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onChange);
      root.addEventListener('keydown', onKey);
      root.addEventListener('dragstart', e => {
        let row = e.target.closest('[data-step-row]');
        if (row && editable(camp())) {
          dragId = row.dataset.stepRow;
          e.dataTransfer.setData('text/plain', dragId);
          e.dataTransfer.effectAllowed = 'move';
        }
      });
      root.addEventListener('dragover', e => {
        if (e.target.closest('[data-step-row]') && dragId) e.preventDefault();
      });
      root.addEventListener('drop', e => {
        let row = e.target.closest('[data-step-row]');
        if (row && dragId) {
          e.preventDefault();
          reorder(dragId, row.dataset.stepRow);
          dragId = null;
        }
      });
    }
    render();
    return true;
  }
  let canvasController, inspectorSelectSerial=0, closeChoiceMenu = () => {};
  function positionDialogChoice(pop, trigger) {
    const r=trigger.getBoundingClientRect();
    pop.style.left=Math.max(8,Math.min(r.left,innerWidth-pop.offsetWidth-8))+'px';
    const below = r.bottom+6, above = r.top-pop.offsetHeight-6;
    const preferred = below+pop.offsetHeight<=innerHeight-8 ? below : above;
    pop.style.top=Math.max(8,Math.min(preferred,innerHeight-pop.offsetHeight-8))+'px';
  }
  function choicePopover(trigger, html, width = trigger.offsetWidth) {
    closeChoiceMenu();
    const dialogHost=trigger.closest('dialog[open]');
    if(!dialogHost){
      popover(trigger,html,width);
      return document.querySelector('#popRoot .cp-choice-menu');
    }
    // A dialog is in the browser top layer; keep its menu in that same owner.
    const pop=document.createElement('div');pop.className='pop pai-component-menu cp-dialog-choice';
    pop.innerHTML=html;pop.setAttribute('popover','manual');dialogHost.append(pop);
    pop.style.margin='0';pop.style.position='fixed';pop.style.minWidth=width+'px';
    pop.showPopover();
    positionDialogChoice(pop,trigger);
    const outside=e=>{if(!pop.contains(e.target)&&!trigger.contains(e.target))closeChoiceMenu();};
    const close=()=>{pop.remove();trigger.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outside,true);window.removeEventListener('resize',close);closeChoiceMenu=()=>{};};
    closeChoiceMenu=close;document.addEventListener('pointerdown',outside,true);window.addEventListener('resize',close);
    return pop.querySelector('.cp-choice-menu');
  }
  function enhanceInspectorSelect(select) {
    const callSelect=!!select.closest('.cp-call-panel');
    const callPointPicker=select.hasAttribute('data-call-point-picker');
    const ownerSelector=select.closest('#campaigns')?'#campaigns':select.closest('.out-workspace')?'.out-workspace':null;
    const label=select.closest('label');
    if(select.hidden)return;
    const name=select.getAttribute('aria-label') || label?.firstChild?.textContent.trim() || 'Choose an option';
    const signatureKey = select.dataset.signatureOption;
    const signature = signatureKey ? window.SproutsCampaignSignature : null;
    const settingsOwner=select.matches('[data-campaign-field="owner"]');
    const linkedinOwner=select.hasAttribute('data-linkedin-owner');
    const wrap=document.createElement('span');wrap.className='cp-select-shell';
    select.before(wrap);wrap.append(select);select.hidden=true;
    const trigger=document.createElement('button');trigger.type='button';trigger.className='tool cp-select-trigger';
    trigger.disabled=select.disabled;trigger.setAttribute('aria-label',name);trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
    if(callSelect&&label){trigger.id='cp-call-select-'+(++inspectorSelectSerial);label.htmlFor=trigger.id;}
    const audienceGlyphs={'In campaign':['users','blue'],'No drafts':['edit','slate'],'Ready':['check','green'],'Active':['play','blue'],'Paused':['pause','amber'],'Replied':['message','cyan'],'Finished':['check','green'],'Excluded':['minusCircle','red']};
    const choiceLabel=(o,compact=false)=>{
      if(select.id==='cpAudienceStepFilter'){
        const channel=o?.dataset.channel,glyph=channel?channelIcon({channel}):'flow';
        return `<span class="cp-filter-choice cp-people-filter-choice"><span class="cp-type-channel" data-channel="${E(channel||'Email')}">${icon(glyph)}</span><span>${E(o?.textContent)}</span></span>`;
      }
      if(select.id==='cpOwner'&&o?.value!=='all')return ownerIdentity(o.value);
      if(linkedinOwner && o){
        const seat = channelControls()?.ownerDetails(o.value);
        return ownerIdentity(seat?.name || o.value, o.textContent, seat?.photo);
      }
      if(settingsOwner)return ownerIdentity(o?.value,o?.value==='You'?'You':undefined);
      if(select.id==='cpAudienceFilter'){
        const value=o?.textContent||'', [glyph,tone]=audienceGlyphs[value]||['users','slate'];
        return `<span class="cp-filter-choice"><span class="cp-filter-icon" data-tone="${tone}">${icon(glyph,'ic sm')}</span><span>${E(value)}</span></span>`;
      }
      return E(o?.textContent);
    };
    let renderedValue;
    const renderTrigger = () => {
      const selected = select.selectedOptions[0];
      if (signature && renderedValue === selected?.value) return;
      renderedValue = selected?.value;
      trigger.innerHTML = signature
        ? `<span class="cp-format-value">${signature.formatChoice(signatureKey, selected, true)}</span>${signature.formatGlyph('chevron-down')}`
        : `<span>${choiceLabel(selected,true)}</span>${icon('chevD')}`;
    };
    if (signature) {
      trigger.dataset.formatHint = name;
      trigger.dataset.formatChoice = signatureKey;
      select.addEventListener('signature-choice-refresh', renderTrigger);
    }
    select.addEventListener('campaign-choice-refresh',renderTrigger);
    renderTrigger();
    wrap.append(trigger);
    trigger.addEventListener('click',()=>{
      const decorated = signature || ['cpAudienceFilter','cpAudienceStepFilter'].includes(select.id) || settingsOwner || linkedinOwner;
      const rows = [...select.options].map((option, i) => {
        if ((signature||callPointPicker) && !option.value) return '';
        const lead = decorated ? '' : icon(option.selected||callPointPicker&&option.disabled ? 'check' : 'minus');
        const content = signature ? signature.formatChoice(signatureKey, option) : choiceLabel(option);
        const tick = decorated && option.selected ? icon('check','ic sm cp-choice-selected') : '';
        return `<button type="button" class="pop-item ${option.selected?'on':''}" role="option" aria-selected="${option.selected}" data-option="${i}" ${(callPointPicker||callSelect)&&(option.disabled||option.parentElement?.disabled)?'disabled':''}>${lead}<span${signature?' class="cp-format-option"':''}>${content}</span>${tick}</button>`;
      }).join('');
      const classes = ['cp-choice-menu',select.closest('.cp-step-inspector')?'cp-step-choice-menu':'',callSelect?'cp-call-choice-menu':'', callPointPicker?'cp-call-point-menu':'',['cpAudienceFilter','cpAudienceStepFilter'].includes(select.id)?'cp-status-choice-menu':'',
        settingsOwner||linkedinOwner?'cp-settings-owner-menu':'', signature?'cp-format-choice-menu':''].join(' ');
      const width=signature?(signatureKey==='fontName'?194:166)
        : select.id==='cpAudienceStepFilter'?288:callPointPicker?Math.min(340,Math.max(trigger.offsetWidth,280)):select.dataset.conditionField?Math.max(trigger.offsetWidth,200):trigger.offsetWidth;
      const menu=choicePopover(trigger,`<div class="${classes}" role="listbox" aria-label="${E(name)}">${rows}</div>`,width);
      if(!menu){trigger.setAttribute('aria-expanded','false');return;}
      menu.closest('.pop').classList.add('pai-component-menu');trigger.setAttribute('aria-expanded','true');
      const choices=[...menu.querySelectorAll('button')].filter(button=>!button.disabled);
      choices.forEach(b=>b.addEventListener('click',()=>{select.selectedIndex=Number(b.dataset.option);renderTrigger();closeChoiceMenu();closePop();select.dispatchEvent(new Event('change',{bubbles:true}));if(select.dataset.conditionField||select.hasAttribute('data-step-timing'))return;[...(document.querySelector(ownerSelector||'#campaigns')?.querySelectorAll('.cp-select-trigger')||[])].find(b=>b.getAttribute('aria-label')===name)?.focus({preventScroll:true});}));
      menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeChoiceMenu();closePop();trigger.focus({preventScroll:true});}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();if(!choices.length)return;const i=choices.indexOf(document.activeElement);choices[e.key==='Home'?0:e.key==='End'?choices.length-1:(i+(e.key==='ArrowDown'?1:choices.length-1))%choices.length].focus();}});
      (choices.find(button => button.getAttribute('aria-selected') === 'true') || choices[0])?.focus({preventScroll:true});
    });
    trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();trigger.click();}});
  }
  const canvasActivityState = new Map();
  const settingsDisclosureState = new Map();
  const disclosureRevealBindings = new WeakMap();
  function bindDisclosureReveal(host) {
    // Bind after restored open/scroll state. Native/AX keyboard activation need
    // not dispatch click; queued restoration toggles match this initial state.
    const selector='details.cpo-report-details,details.cpo-domain-checks,details.cp-channel-disclosure,details.cp-settings-disclosure,details.cp-inspector-disclosure';
    host.querySelectorAll(selector).forEach(section=>{
      const existing=disclosureRevealBindings.get(section);
      if(existing){existing.open=section.open;existing.revision++;return;}
      const state={open:section.open,revision:0};
      disclosureRevealBindings.set(section,state);
      section.addEventListener('toggle',()=>{
        if(section.open===state.open)return;
        state.open=section.open;const revision=++state.revision;
        const reveal=()=>{
          if(!section.isConnected||revision!==state.revision)return;
          const summary=section.querySelector(':scope > summary');if(!summary)return;
          let scroller=section.parentElement;
          while(scroller){
            // An auto scroller may not overflow until the newly opened body
            // finishes layout; choose its scroll policy, not its old extent.
            if(/auto|scroll/.test(getComputedStyle(scroller).overflowY))break;
            scroller=scroller.parentElement;
          }
          if(!scroller)return;
          const bounds=scroller.getBoundingClientRect(),head=summary.getBoundingClientRect(),body=section.getBoundingClientRect();
          const available=Math.max(0,bounds.height-24);
          const bottom=section.open?Math.min(body.bottom,head.top+available):head.bottom;
          if(head.top<bounds.top+12||bottom>bounds.bottom-12){
            scroller.scrollTo({top:Math.max(0,scroller.scrollTop+head.top-bounds.top-12),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
          }
        };
        requestAnimationFrame(()=>{
          if(!section.isConnected||revision!==state.revision)return;
          // The shared disclosure motion temporarily fixes the section to its
          // summary height. Measure only after its active height animation settles.
          const animations=(section.getAnimations?.()||[]).filter(animation=>animation.playState==='running'||animation.pending);
          if(animations.length)Promise.allSettled(animations.map(animation=>animation.finished)).then(()=>requestAnimationFrame(reveal));
          else reveal();
        });
      });
    });
  }
  function render() {
    if (!root?.isConnected) return;
    peopleCallCache.clear();
    for(const campaign of db.campaigns){window.SproutsCampaignReview.syncSchedule(campaign.settings,channelControls().getState().schedules);let emailIndex=0;for(const step of campaign.steps)if(step.channel==='Email')step.options.thread=emailIndex++?'Reply in thread':'New thread';}
    campaignScheduleGrid?.dispose();campaignScheduleGrid=null;
    releasePeopleAudio($('#cpDialog'));
    const formerMoment=root.querySelector('[data-cj-moment]')?.dataset.cjMoment;
    reconcileLinkedAudience();
    closeChoiceMenu();
    const activity=$('.cp-canvas-activity');
    if(activity)canvasActivityState.set(activity.dataset.campaign,activity.open);
    const activityFocused=!!activity&&document.activeElement===activity.querySelector('summary');
    const oldSettings=root.querySelector('.cp-settings-workspace[data-campaign]');
    if(oldSettings) settingsDisclosureState.set(oldSettings.dataset.campaign,new Map([...oldSettings.querySelectorAll('[data-settings-disclosure]')].map(d=>[d.dataset.settingsDisclosure,d.open])));
    const focused=document.activeElement?.closest('#campaigns')?document.activeElement:null;
    const focusAction=focused?.dataset.cp,focusId=focused?.dataset.id,focusValue=focused?.dataset.value;
    const previousMailKey=root.dataset.mailKey;
    const panelKey=active+':'+stepId+':'+inspectorTab;
    const retainPanel=root.dataset.panelKey===panelKey;
    const panelScroll=retainPanel?($('.cp-editor-body')?.scrollTop||0):0;
    const inboxKey=JSON.stringify([active,messageScope,messageSearch,messageSegment]);
    const inboxScroll=root.dataset.inboxKey===inboxKey?($('.cp-inbox-list')?.scrollTop||0):0;
    const mailKey=[active,messagePersonId,messageStepId].join(':');
    const mailScroll=root.dataset.mailKey===mailKey?($('.cp-mail-scroll')?.scrollTop||0):0;
    const detailKey=d=>d.querySelector('summary')?.dataset.detailKey||'';
    const openDetails=new Map(retainPanel?[...root.querySelectorAll('.cp-editor details')].map(d=>[detailKey(d),d.open]):[]);
    let c = camp(),
      scroll = $('.cp-main')?.scrollTop || 0;
    canvasController?.dispose();
    window.SproutsMessageFlow?.unmountCampaignEditor();
    root.innerHTML = `<div id="cpPersist" class="cp-persist-error" ${persistError ? '' : 'hidden'}>${E(persistError)}</div>${mailboxPage ? mailboxesView() : c ? detail(c) : campaignHome()}<div id="cpLive" class="sr-only" role="status" aria-live="polite"></div><dialog id="cpDialog" class="cp-dialog" aria-labelledby="cpDialogTitle"></dialog>`;
    canvasController = $('.cp-canvas') ? CampaignCanvas.attach($('.cp-canvas'), key + ':' + active) : null;
    if(c&&canRequestEdit(c)&&!editable(c)){
      const notice=`<div class="cp-edit-notice"><img src="assets/campaign-running-blue.png" alt=""><strong>${c.status==='Running'?'Campaign is running':'Campaign is scheduled'}</strong><p>${c.status==='Running'?'Pause sending to make changes to this flow.':'Cancel the schedule to make changes to this flow.'}</p>${btn(c.status==='Running'?'Pause to edit':'Cancel schedule to edit','unlock-flow')}</div>`;
      $('.cp-step-library .cp-lib-list')?.insertAdjacentHTML('beforebegin',notice);
      if($('.cp-editor-body')&&!$('.cp-editor-body .cp-editor-lock'))$('.cp-editor-body').insertAdjacentHTML('afterbegin',`<div class="cp-editor-lock" role="note"><span class="cp-editor-lock-icon">${icon('pause')}</span><div><strong>${c.status==='Running'?'Campaign is running':'Campaign is scheduled'}</strong>${$('.cp-call-panel')?'':`<p>${c.status==='Running'?'Pause sending to edit this flow.':'Cancel the schedule to edit this flow.'}</p>`}</div>${btn(c.status==='Running'?'Pause to edit':'Cancel schedule','unlock-flow','ghost')}</div>`);
    }
    const all = $('[data-select-all]');
    if (c && $('.cp-audience-workspace')) syncAudienceSelection(c);
    root.querySelectorAll('.cp-editor summary,.cp-library-more>summary').forEach(summary=>{
      if(summary.dataset.detailKey||summary.closest('[data-signature-editor]')||summary.querySelector('.cp-disclosure-label'))return;
      summary.dataset.detailKey=[...summary.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
      const label=summary.textContent.toLowerCase();
      const glyph=/sender|account|channel/.test(label)?'mail':/delivery|schedule|timing/.test(label)?'clock':/check/.test(label)?'check':/condition/.test(label)?'filter':/action/.test(label)?'play':'settings';
      summary.innerHTML=icon(glyph)+`<span class="cp-disclosure-label">${summary.innerHTML}</span>`+icon('chevR','ic sm cp-disclosure-chevron');
    });
    root.querySelectorAll('select').forEach(enhanceInspectorSelect);
    if(document.documentElement.classList.contains('calling-preview'))document.title=(c?c.name+' · Campaigns':'Campaigns')+' · Sprouts';
    const guide=root.querySelector('[data-cj-moment]');
    if(guide&&formerMoment!==guide.dataset.cjMoment){
      guide.dataset.arriving='true';
      if(guide.dataset.cjMoment==='configure'){
        root.querySelector('.cj-inspector')?.setAttribute('data-arriving','true');
        root.querySelector('.cp-canvas-node[aria-current="true"]')?.setAttribute('data-cj-inserted','true');
      }
    }
    composerRichEditor = null;
    const composing = composerDraft?.value || c?.steps.find(step => step.id === stepId);
    if (c && composing && (inspectorTab==='composer'||['Email','LinkedIn'].includes(composing.channel)) && window.CampaignsP1Composer?.supports(composing)) {
      composerRichEditor=window.CampaignsP1Composer.mount(root,composing,{
        plain: c.settings.plain, campaign:c,people:audience(c),
        disabled: !editable(c),
        notify,
        onChange:()=>root.isConnected&&editable(c)&&camp()===c&&(!!composerDraft||['Email','LinkedIn'].includes(composing.channel)),
        onPersist:()=>{if(!composerDraft&&root.isConnected&&editable(c)&&camp()===c){invalidate(c);touch(c);}}
      });
    } else if (c && composing?.channel === 'Email' && inspectorTab === 'composer') {
      composerRichEditor = window.SproutsCampaignSignature?.mountMessage(root, composing, (body, bodyHtml) => {
        if (!root.isConnected || !editable(c) || camp() !== c) return false;
        const previous = {body:composing.body, bodyHtml:composing.bodyHtml};
        Object.assign(composing, {body, bodyHtml});
        if (composerDraft) return true;
        if (save()) return true;
        Object.assign(composing, previous);
        return false;
      }, c.settings.plain || composing.options.plain);
    }
    if(openAIOnMount&&composerRichEditor){composerRichEditor.showAI?.();openAIOnMount=false;}
    const scheduleHost=root.querySelector('.cp-campaign-custom [data-schedule-timeline]');
    if(scheduleHost&&c){const schedule=window.SproutsCampaignReview.customSchedule(c.settings);if(editable(c)){c.settings.customSchedule=schedule;campaignScheduleGrid=window.SproutsScheduleGrid.mount(scheduleHost,schedule.windows,()=>{window.SproutsCampaignReview.syncSchedule(c.settings,channelControls().getState().schedules);touch(c);});}else{scheduleHost.querySelectorAll('input').forEach(el=>el.disabled=true);scheduleHost.style.pointerEvents='none';}}
    const nextActivity=$('.cp-canvas-activity');
    if(nextActivity&&canvasActivityState.has(nextActivity.dataset.campaign))nextActivity.open=canvasActivityState.get(nextActivity.dataset.campaign);
    if(activityFocused&&nextActivity?.dataset.campaign===activity.dataset.campaign)nextActivity.querySelector('summary')?.focus({preventScroll:true});
    root.dataset.panelKey=panelKey;
    if(retainPanel)root.querySelectorAll('.cp-editor details').forEach(d=>{if(openDetails.has(detailKey(d)))d.open=openDetails.get(detailKey(d));});
    if($('.cp-editor-body'))$('.cp-editor-body').scrollTop=panelScroll;
    if($('.cp-inbox-list'))$('.cp-inbox-list').scrollTop=inboxScroll;
    if($('.cp-mail-scroll'))$('.cp-mail-scroll').scrollTop=mailScroll;
    root.dataset.inboxKey=inboxKey;root.dataset.mailKey=[active,messagePersonId,messageStepId].join(':');
    const nextSettings=root.querySelector('.cp-settings-workspace[data-campaign]');
    const savedSettings=nextSettings&&settingsDisclosureState.get(nextSettings.dataset.campaign);
    if(savedSettings)nextSettings.querySelectorAll('[data-settings-disclosure]').forEach(d=>{if(savedSettings.has(d.dataset.settingsDisclosure))d.open=savedSettings.get(d.dataset.settingsDisclosure);});
    if(nextSettings&&settingsCategoryToRestore)window.SproutsCampaignSettings.activate(nextSettings,settingsCategoryToRestore);
    settingsCategoryToRestore=null;
    if(previousMailKey&&previousMailKey!==root.dataset.mailKey&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('.cp-mail-scroll')?.animate([{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:140,easing:'ease-out'});
    }
    if(c&&tab==='messages'){
      db.reviewContexts ||= {};db.reviewContexts[c.id]={person:messagePersonId,step:messageStepId,filter:messageScope,search:messageSearch,segment:messageSegment,variantStep:messageVariantStepId};save();
    }
    if (all) {
      let ids = filtered().slice((page - 1) * pageSize, page * pageSize).map(c => c.id);
      all.indeterminate = ids.some(id => selected.has(id)) && !ids.every(id => selected.has(id));
    }
    if ($('.cp-main')) $('.cp-main').scrollTop = scroll;
    bindDisclosureReveal(root);
    const resultsDashboard = $('.crd-results');
    if (resultsDashboard && c) {
      window.SproutsResultsDashboard.mount(resultsDashboard, layout => {
        db.viewPreferences ||= {};
        db.viewPreferences.resultLayouts ||= {};
        db.viewPreferences.resultLayouts[c.id] = layout;
        return save();
      });
    }
    const messageHost=$('.cp-shared-message-host');
    if(messageHost&&c){mountCampaignMessageEditor(c,messageHost);const list=$('.cp-inbox-list');if(list)list.scrollTop=inboxScroll;}
    if(focusAction&&['message-scope','message-variant'].includes(focusAction)){
      [...root.querySelectorAll('[data-cp]')].find(el=>el.dataset.cp===focusAction&&el.dataset.id===focusId&&el.dataset.value===focusValue)?.focus({preventScroll:true});
    }
    syncCampaignRoute();
    $('#cpDialog').addEventListener('close', event => {
      closeChoiceMenu();
      releasePeopleAudio(event.currentTarget);
      if (draftNavigation?.dialog === event.currentTarget) {
        draftNavigation = null;
        window.SproutsMessageFlow?.locateCampaignEdit();
      } else if(event.currentTarget.dataset.refreshContactAfterClose && tab==='audience'){
        const trigger=returnFocus?.dataset.id;
        render();
        if(trigger)$('[data-cp="journey"][data-id="'+CSS.escape(trigger)+'"]')?.focus({preventScroll:true});
      } else if (returnFocus?.isConnected) returnFocus.focus();
    });
  }
  const entryCampaignParams=new URLSearchParams(location.search);
  let entryCampaignPending=entryCampaignParams.get('campaigns')==='1';
  let routeRestoring=false, routeReady=false, routeIndex=history.state?.sproutsCampaignIndex||0, dirtyHistoryReturn=false, allowDirtyHistory=false, priorModule=typeof S!=='undefined'?S.module:'discover';
  const workspaceTabs = ['overview','campaigns','results','channels','tasks','settings'];
  const settingsCategory=()=>$('[data-settings-category][aria-current="true"]')?.dataset.settingsCategory||null;
  const routeView=()=>({active,tab,messageContactScope:tab==='messages'?messageContactScope:null,messageScope,stepId,inspectorTab,homeTab,listTab,mailboxPage,filter,ownerFilter,typeFilters,funnelScope,sortBy,search,page,pageSize,view,audienceMessagesFilter,audienceStepFilter,audiencePage,audienceSearch,audienceFilter,channelTab:channelsApi?.getTab(),reportingPeriod:reportingApi?.getPeriod(),reportingFilters:reportingApi?.getState(),generalSection:homeTab==='settings'?channelsApi?.getGeneralSection?.():null,generalAccount:homeTab==='settings'?channelsApi?.getGeneralAccount?.():null,settingsCategory:active&&tab==='settings'?settingsCategory():null});
  const routeKey=v=>[v.active,v.tab,v.homeTab,v.listTab,v.mailboxPage,v.view,v.channelTab,v.reportingPeriod,v.generalSection,v.generalAccount,v.settingsCategory].join(':');
  const readRoute=params=>({active:params.get('campaignId'),tab:params.get('campaignTab'),stepId:params.get('campaignStep'),audienceStepFilter:params.get('campaignPeopleStep'),homeTab:params.get('campaignHome'),generalSection:params.get('campaignSettings'),generalAccount:params.get('campaignAccount'),settingsCategory:params.get('campaignCategory')});
  function routeUrl(v){
    const url=new URL(location.href);url.searchParams.set('campaigns','1');
    ['dialerCampaign','dialerStep','callRecord'].forEach(k=>url.searchParams.delete(k));
    if(v.active){url.searchParams.set('campaignId',v.active);url.searchParams.set('campaignTab',v.tab);if(v.stepId)url.searchParams.set('campaignStep',v.stepId);else url.searchParams.delete('campaignStep');}else{url.searchParams.delete('campaignId');url.searchParams.delete('campaignTab');url.searchParams.delete('campaignStep');}
    url.searchParams.set('campaignHome',v.homeTab);
    if(v.active&&v.tab==='audience'&&v.audienceStepFilter&&v.audienceStepFilter!=='all')url.searchParams.set('campaignPeopleStep',v.audienceStepFilter);
    else url.searchParams.delete('campaignPeopleStep');
    if(v.active&&v.tab==='settings'&&v.settingsCategory)url.searchParams.set('campaignCategory',v.settingsCategory);
    else url.searchParams.delete('campaignCategory');
    for(const [name,value] of [['campaignSettings',v.generalSection],['campaignAccount',v.generalAccount]]){
      if(!v.active&&v.homeTab==='settings'&&value)url.searchParams.set(name,value);
      else url.searchParams.delete(name);
    }
    return url;
  }
  function applyRoute(v){
    active=db.campaigns.some(c=>c.id===v.active)?v.active:null;
    const requestedTab = v.tab === 'approvals' ? 'messages' : v.tab==='people'?'audience':v.tab;
    audienceStepFilter=active&&camp().steps.some(step=>step.id===v.audienceStepFilter)?v.audienceStepFilter:'all';
    tab=['audience','flow','messages','results','settings'].includes(requestedTab)?requestedTab:'audience';
    settingsCategoryToRestore=active&&tab==='settings'?v.settingsCategory:null;
    audienceMessagesFilter=audienceMessageOptions.some(([key])=>key===v.audienceMessagesFilter)?v.audienceMessagesFilter:'all';
    audiencePage = v.audiencePage || 1;
    audienceSearch = v.audienceSearch || '';
    audienceFilter = v.audienceFilter || 'In campaign';
    homeTab=workspaceTabs.includes(v.homeTab)?v.homeTab:'overview';
    listTab=v.listTab==='archived'?'archived':'all';mailboxPage=!!v.mailboxPage;
    filter=v.filter||'All';ownerFilter=v.ownerFilter||db.viewPreferences?.ownerFilter||'mine';typeFilters=validTypes(v.typeFilters??db.viewPreferences?.typeFilters);funnelScope=v.funnelScope||db.viewPreferences?.funnelScope||'mine';sortBy=['newest','replies','enrolled'].includes(v.sortBy)?v.sortBy:'newest';search=v.search||'';page=v.page||1;pageSize=v.pageSize||10;view=v.view||'sequence';
    if(v.reportingFilters)reportingControls()?.setState(v.reportingFilters);
    if(v.reportingPeriod)reportingControls()?.setPeriod(v.reportingPeriod);
    if(v.channelTab){const api=channelControls();api?.getState();api?.setTab(v.channelTab);}
    if(homeTab==='settings'){
      channelControls()?.setGeneralSection?.(v.generalSection||'mailboxes');
      channelControls()?.setGeneralAccount?.(v.generalAccount||null);
    }
    if(active&&tab==='messages'){const context=db.reviewContexts?.[active]||{};messagePersonId=context.person??null;messageStepId=context.step??null;messageScope='All';messageSearch=context.search||'';messageSegment=context.segment||'all';messageVariantStepId=context.variantStep??(context.variant==='b'?context.step:null);}
    messageContactScope=tab==='messages'&&v.messageContactScope?.campaign===active?v.messageContactScope:null;
    if(messageContactScope?.ids?.length && v.messageScope!=='All'){messageScope='Selected';messageSearch='';messageSegment='all';}
    stepId=active&&camp().steps.some(s=>s.id===v.stepId)?v.stepId:null;inspectorTab=v.inspectorTab||'configure';composerDraft=null;textDraft=null;textPurposeDraft=null;textMode='preview';selected.clear();audienceSelection.clear();
  }
  function restoreCampaignRoute(){
    if(routeReady||routeRestoring)return;
    routeReady=true;
    const params=new URLSearchParams(location.search);
    if(params.get('campaigns')==='1')applyRoute(history.state?.sproutsCampaignView||readRoute(params));
  }
  function syncCampaignRoute(){
    if(routeRestoring)return;
    const v=routeView(),previous=history.state?.sproutsCampaignView;
    const state={...history.state,sproutsCampaignView:v,sproutsCampaignIndex:routeIndex};delete state.sproutsCampaignModule;
    if(previous&&routeKey(previous)===routeKey(v))history.replaceState(state,'',routeUrl(v));
    else if(!previous&&new URLSearchParams(location.search).get('campaigns')==='1')history.replaceState(state,'',routeUrl(v));
    else{
      if(!previous&&!history.state?.sproutsOutreachView)history.replaceState({...history.state,sproutsCampaignModule:priorModule||'discover',sproutsCampaignIndex:routeIndex},'',location.href);
      state.sproutsCampaignIndex=++routeIndex;history.pushState(state,'',routeUrl(v));
    }
  }
  window.addEventListener('popstate',event=>{
    if(!event.state?.sproutsCampaignView&&!event.state?.sproutsCampaignModule)return;
    if(dirtyHistoryReturn){dirtyHistoryReturn=false;return;}
    const targetIndex=event.state.sproutsCampaignIndex??routeIndex;
    const c=camp(),messageEdit=window.SproutsMessageFlow?.campaignEditInfo();
    const dirty=c&&((composerDraft&&JSON.stringify(composerDraft.value)!==JSON.stringify(c.steps.find(s=>s.id===composerDraft.stepId)))||hasTextDraft(c));
    if((dirty||messageEdit?.dirty)&&!allowDirtyHistory&&targetIndex!==routeIndex){
      const delta=targetIndex-routeIndex;dirtyHistoryReturn=true;history.go(-delta);
      const continueHistory=()=>{allowDirtyHistory=true;history.go(delta);};
      if (messageEdit?.dirty) guardDraftNavigation(continueHistory, 'leave Messages');
      else confirm('Discard unsaved changes?','Your saved campaign is kept. Changes in this editor have not been applied.',continueHistory,'Discard changes');
      return;
    }
    if(messageEdit)window.SproutsMessageFlow.finishCampaignEdit(false, {leaving:true});
    allowDirtyHistory=false;routeIndex=targetIndex;
    routeRestoring=true;closeChoiceMenu();closeDialog();
    if(event.state.sproutsCampaignView){load();applyRoute(event.state.sproutsCampaignView);if(typeof S!=='undefined'&&S.module!=='campaigns')goModule('campaigns');else render();}
    else if(typeof goModule==='function'){
      if(event.state.sproutsCampaignModule==='dialer')window.callStudioEntry=event.state.callingEntry;
      goModule(event.state.sproutsCampaignModule);
    }
    routeRestoring=false;
  });
  new MutationObserver(()=>{
    if(entryCampaignPending||typeof S==='undefined'||S.module==='campaigns')return;
    window.SproutsMessageFlow?.unmountCampaignEditor();
    priorModule=S.module;
    if(!routeRestoring&&history.state?.sproutsCampaignView){
      const url=new URL(location.href);['campaigns','campaignId','campaignTab','campaignStep','campaignPeopleStep','campaignHome','campaignSettings','campaignAccount','campaignCategory'].forEach(k=>url.searchParams.delete(k));
      const state={...history.state,sproutsCampaignModule:S.module,sproutsCampaignIndex:++routeIndex};delete state.sproutsCampaignView;
      if(S.module==='dialer'&&window.callStudioEntry?.id){
        const entry=window.callStudioEntry;
        state.callingEntry={id:entry.id,step:entry.step,mode:entry.mode,record:entry.record};
        url.searchParams.set('dialerCampaign',entry.id);url.searchParams.set('dialerStep',entry.step);
        if(entry.record)url.searchParams.set('callRecord',entry.record);
      }
      history.pushState(state,'',url);
    }
  }).observe(document.getElementById('content'),{childList:true});
  const campaignOwner = c => c.owner || ({'campaign-1':'Priya Natarajan','campaign-2':'You','campaign-3':'Marcus Hale','campaign-4':'You'}[c.id]) || 'You';
  const owners = () => [...new Set(db.campaigns.map(campaignOwner))];
  const ownerLabel = name => name;
  function ownerIdentity(name,labelName,seatPhoto) {
    let profile;try{profile=window.SproutsProfile?.get?.();}catch(_){}
    const matching=profile&&(name==='You'||name===profile.name||name===profile.email);
    const display=matching?(profile.name||name):name;
    const initials=String(display).trim().split(/\s+/).slice(0,2).map(part=>part[0]||'').join('').toUpperCase()||'?';
    const tones=['blue','violet','green','amber','pink'];
    const hash=[...String(display)].reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,0);
    const avatar = seatPhoto || (matching ? profile.avatar : '');
    const photo = typeof avatar === 'string' && /^(https?:\/\/|data:image\/(?:png|jpeg|webp|gif);|\.?\/?assets\/)/i.test(avatar) ? avatar : '';
    return `<span class="cp-owner-identity"><span class="cp-owner-avatar" data-tone="${tones[hash%tones.length]}" aria-hidden="true">${photo?`<img src="${E(photo)}" alt="">`:E(initials)}</span><span class="cp-owner-name">${E(labelName||display)}</span></span>`;
  }
  function campaignsMatchingFilters(ignoreTypes = false) {
    return db.campaigns.filter(c =>
      (filter === 'All' || c.status === filter) &&
      (ownerFilter === 'all' || campaignOwner(c) === (ownerFilter === 'mine' ? 'You' : ownerFilter)) &&
      c.name.toLowerCase().includes(search.toLowerCase()) &&
      (ignoreTypes || !typeFilters.length || campaignTypes(c).some(ch => typeFilters.includes(ch)))
    );
  }
  function filtered(ignoreTypes = false, matches = campaignsMatchingFilters(ignoreTypes)) {
    return matches.filter(c => Boolean(c.archived) === (listTab === 'archived')).sort((a,b)=>{
      const delta = sortBy === 'replies' ? (Number(b.metrics.replies)||0) - (Number(a.metrics.replies)||0)
        : sortBy === 'enrolled' ? audience(b).length - audience(a).length : 0;
      return delta || (b.created||b.updated).localeCompare(a.created||a.updated) || a.name.localeCompare(b.name);
    });
  }
  function openTypeFilter(focusValue){
    const trigger=$('#cpTypeFilter');if(!trigger)return;
    const options=['Email','LinkedIn','Call','WhatsApp','SMS'],rows=filtered(true);
    popover(trigger,`<div class="cp-type-menu" role="dialog" aria-label="Campaign types"><div class="cp-type-menu-head"><strong>Campaign types</strong><button type="button" class="btn ghost sm" data-type-clear ${typeFilters.length?'':'disabled'}>Clear</button></div>${options.map(ch=>`<label class="cp-type-option"><span class="cbox"><input type="checkbox" data-type-choice="${ch}" aria-label="${ch} campaigns" ${typeFilters.includes(ch)?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><span class="cp-type-channel" data-channel="${ch}" aria-hidden="true">${icon(channelIcon({channel:ch}))}</span><span>${ch}</span><small>${rows.filter(c=>campaignTypes(c).includes(ch)).length}</small></label>`).join('')}<div class="cp-type-menu-footer"><span>${filtered().length} campaigns</span><button type="button" class="btn ghost sm" data-type-done>Done</button></div></div>`,260);
    const menu=document.querySelector('#popRoot .cp-type-menu');if(!menu)return;menu.closest('.pop').classList.add('pai-component-menu');trigger.setAttribute('aria-expanded','true');
    const finish=()=>{closePop();$('#cpTypeFilter')?.focus({preventScroll:true});};
    const update=value=>{page=1;selected.clear();saveListPreferences();closePop(true);render();openTypeFilter(value);};
    menu.addEventListener('change',e=>{const ch=e.target.dataset.typeChoice;if(!ch)return;typeFilters=e.target.checked?validTypes([...typeFilters,ch]):typeFilters.filter(x=>x!==ch);update(ch);});
    menu.querySelector('[data-type-clear]').addEventListener('click',()=>{typeFilters=[];update('clear');});
    menu.querySelector('[data-type-done]').addEventListener('click',finish);
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){const inputs=[...menu.querySelectorAll('input')],i=inputs.indexOf(document.activeElement);e.preventDefault();inputs[e.key==='Home'?0:e.key==='End'?inputs.length-1:(i+(e.key==='ArrowDown'?1:inputs.length-1))%inputs.length]?.focus();}});
    (focusValue==='clear'?menu.querySelector('[data-type-choice]'):menu.querySelector(`[data-type-choice="${focusValue||options[0]}"]`))?.focus({preventScroll:true});
  }
  function homeNavigation(selectedTab = homeTab) {
    const tabs = [['overview', 'Overview', 'grid'], ['campaigns', 'Campaigns', 'send'], ['results', 'Results', 'trend'], ['channels', 'Channels', 'mail'], ['tasks', 'Tasks', 'check']];
    return `<div class="res-tools cp-home-tools"><nav class="seg" role="tablist" aria-label="Campaigns workspace">${tabs.map(([id, label, glyph]) => `<button class="${selectedTab === id ? 'on' : ''}" role="tab" aria-selected="${selectedTab === id}" tabindex="${selectedTab === id || (selectedTab==='settings'&&id==='campaigns') ? 0 : -1}" aria-controls="cpMain" data-campaign-workspace="${id}" data-cp="home-tab" data-value="${id}">${icon(glyph)}${label}</button>`).join('')}</nav></div>`;
  }
  function workspaceMetrics() {
    return db.campaigns.filter(c => !c.archived).reduce((sum, c) => {
      Object.keys(sum).forEach(k => sum[k] += Number(c.metrics[k]) || 0);
      return sum;
    }, {sent:0, delivered:0, replies:0, meetings:0, bounced:0});
  }
  function dashboardIcon(glyph) {
    const family = ({send:'outreach', users:'discovery', message:'enrichment', cal:'approval', check:'enrichment', warning:'logic', trend:'ai', roleShield:'integration', layers:'discovery', mail:'outreach', globe:'integration', clock:'logic'})[glyph] || 'discovery';
    return `<span class="cp-dash-icon ag-step-tile" data-family="${family}">${icon(glyph)}</span>`;
  }
  const stageIcon = glyph => dashboardIcon(glyph).replace('cp-dash-icon', 'cp-stage-tile');
  function metricTile(label, value, glyph, tone, detail) {
    return `<div class="cp-kpi"><div class="cp-kpi-top">${dashboardIcon(glyph)}<span>${label}</span></div><strong>${E(value)}</strong><small>${detail}</small></div>`;
  }
  function dashboardHeading(glyph, title, description, action = '') {
    return `<header>${dashboardIcon(glyph)}<div><h2>${title}</h2><p>${description}</p></div>${action}</header>`;
  }
  const leadStages = [
    ['captured','Captured',4120,1895,null,'users'],
    ['qualified','Qualified',2260,1040,45,'check'],
    ['outreach','In outreach',1284,591,50,'send'],
    ['replied','Replied',142,65,9,'message'],
    ['positive','Positive reply',41,19,30,'message'],
    ['meeting','Meeting booked',18,8,40,'cal']
  ];
  function overviewControls() {
    if(!overviewApi&&window.SproutsCampaignOverview)overviewApi=window.SproutsCampaignOverview.create({getDb:()=>db,E,icon,btn,getFunnelScope:()=>funnelScope,leadStages,audience,workspaceMetrics,stageIcon,dialog,save,closeDialog,rerender:render});return overviewApi;
  }
  function leadFunnelRows() {
    if(overviewControls())return overviewControls().renderFunnelRows();
    const col = funnelScope === 'mine' ? 3 : 2;
    return leadStages.map(([id,label,all,mine,benchmark,glyph],i) => {
      const pref = db.funnelStages?.[id] || {}, value = funnelScope === 'mine' ? mine : all;
      if(pref.hidden) return '';
      const rate = i ? Math.round(value / leadStages[i-1][col] * 100) : null;
      return `<div class="cp-lead-row"><span class="cp-chart-label">${stageIcon(glyph)}<span data-stage-label="${id}">${E(pref.name || label)}</span></span><span class="cp-lead-track"><i class="${rate !== null && rate < benchmark ? 'below' : ''}" style="width:${value/leadStages[0][col]*100}%"></i></span><strong>${value.toLocaleString()}</strong><span class="cp-lead-rate ${rate !== null && rate < benchmark ? 'below' : ''}">${rate === null ? '' : `<strong>${rate}%</strong><small>benchmark ${benchmark}%</small>`}</span></div>`;
    }).join('');
  }
  function editLeadStages(el) {
    popover(el,`<div class="cp-stage-editor"><header><strong>Stages</strong><span>Choose names and visibility</span><button type="button" class="cp-icon" aria-label="Close stages">${icon('x')}</button></header>${leadStages.map(([id,label,all,mine,benchmark,glyph])=>`<div class="cp-stage-edit-row">${stageIcon(glyph)}<input class="cp-input" aria-label="${label} stage name" data-stage-name="${id}" value="${E(db.funnelStages?.[id]?.name || label)}" maxlength="48"><label class="cp-stage-visibility"><input type="checkbox" aria-label="Show ${label} stage" data-stage-visible="${id}" ${db.funnelStages?.[id]?.hidden ? '' : 'checked'}><span>${icon('eye')}</span></label></div>`).join('')}<p>Stage names can change. Benchmarks stay the same.</p></div>`,380);
    const menu = document.querySelector('#popRoot .pop');
    if(!menu){el.setAttribute('aria-expanded','false');return;}
    menu.setAttribute('role','dialog');
    menu.setAttribute('aria-label','Edit funnel stages');
    const close = () => {closePop(); el.setAttribute('aria-expanded','false'); el.focus({preventScroll:true});};
    el.setAttribute('aria-expanded','true');
    menu.querySelector('button').addEventListener('click',close);
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});
    menu.addEventListener('input',e=>{
      const id = e.target.dataset.stageName || e.target.dataset.stageVisible;
      if(!id) return;
      db.funnelStages ||= {}; db.funnelStages[id] ||= {};
      if(e.target.dataset.stageName) db.funnelStages[id].name = e.target.value.trim();
      else db.funnelStages[id].hidden = !e.target.checked;
      save();
      root.querySelector('.cp-lead-funnel').innerHTML = leadFunnelRows();
    });
    menu.querySelector('input').focus();
  }
  function sendingControl() {
    // Daily reference snapshot is distinct from lifetime campaign-result totals.
    const usedByMailbox = {kartikay:18, ankit:11, sales:22};
    const healthy = db.mailboxes.filter(box => box.status === 'Healthy');
    const capacity = healthy.reduce((sum,box)=>sum+Number(box.cap),0);
    const used = healthy.reduce((sum,box)=>sum+(usedByMailbox[box.id] || 0),0);
    const domains = [...new Set(db.mailboxes.map(box=>box.email.split('@')[1]))];
    const needsSetup = domains.filter(domain=>db.mailboxes.some(box=>box.email.endsWith('@'+domain)&&!box.dns)).length;
    const sending = db.sendingEnabled !== false;
    return `<section class="cp-overview-card cp-control-card">${dashboardHeading('roleShield','Sending control','Daily sending health',btn('Manage '+icon('arrowR'),'manage-mailboxes'))}
      <div class="cp-sending-summary"><div><strong>Sending ${sending?'on':'off'}</strong><small>${used} of ${capacity} sends used today across ${healthy.length} mailboxes</small></div><button type="button" class="cp-sending-toggle" role="switch" aria-label="Enable workspace sending" aria-checked="${sending}" data-cp="sending-toggle"><span></span></button></div>
      <div class="cp-control-stats"><div><span>Bounce · 30 days</span><strong>1.1%</strong><small>under the 2% line</small></div><div><span>Setup</span><strong class="cp-setup-warning">${needsSetup ? `${needsSetup} setup check${needsSetup===1?'':'s'} ${needsSetup===1?'needs':'need'} you` : 'Setup checks pass'}</strong></div></div>
      <div class="cp-control-mailboxes"><h3>Mailboxes · daily limit</h3>${db.mailboxes.map(box=>{
        const healthy=box.status==='Healthy', warming=box.status==='Warming', used=usedByMailbox[box.id]||0;
        return `<div class="cp-daily-mailbox"><div class="cp-daily-name">${icon('mail')}<strong>${E(box.email)}</strong></div><span class="cp-daily-status ${warming?'warming':!healthy||!sending?'paused':''}">${warming?'Warm-up':healthy&&sending?'Sending':'Paused'}</span><span class="cp-daily-track"><i style="width:${healthy?Math.min(100,used/box.cap*100):0}%"></i></span><small>${warming?'day 5 of 14':healthy?`${Math.max(0,box.cap-used)} of ${box.cap} left today`:'Auto-paused · bounce 5.4% after 212 sends'}</small></div>`;
      }).join('')}</div>
      <div class="cp-control-domains"><h3>Domains</h3>${domains.map(domain=>`<div>${icon('globe')}<span>${E(domain)}</span><small class="${db.mailboxes.some(box=>box.email.endsWith('@'+domain)&&!box.dns)?'warning':''}">${db.mailboxes.some(box=>box.email.endsWith('@'+domain)&&!box.dns)?'DMARC p=none':'SPF · DKIM · DMARC'}</small></div>`).join('')}</div>
    </section>`;
  }
  function campaignOverview() {
    if(overviewControls())return overviewControls().render();
    const live = db.campaigns.filter(c => !c.archived), m = workspaceMetrics(),
      enrolled = live.reduce((n, c) => n + audience(c).length, 0),
      running = live.filter(c => c.status === 'Running').length,
      paused = live.filter(c => c.status === 'Paused').length;
    return `<div class="cp-dashboard-page"><section class="cp-kpi-band" aria-label="Campaign summary">
      ${metricTile('Running campaigns',running,'send','blue',`${live.length} total · ${paused} paused`)}
      ${metricTile('Enrolled contacts',enrolled,'users','neutral','Across current campaigns')}
      ${metricTile('Replies',m.replies,'message','positive','Across your campaigns')}
      ${metricTile('Meetings booked',m.meetings,'cal','positive','Across your campaigns')}
    </section><div class="cp-dashboard" aria-label="Campaign overview">
      <section class="cp-overview-card cp-performance-card">${dashboardHeading('trend','Lead funnel','Where your leads are · last 30 days')}
        <div class="cp-funnel-tools"><div class="seg" role="group" aria-label="Funnel owner">${['all','mine'].map(scope=>`<button class="${funnelScope===scope?'on':''}" aria-pressed="${funnelScope===scope}" data-cp="funnel-scope" data-value="${scope}">${scope==='all'?'All':'Mine'}</button>`).join('')}</div>${btn('Edit stages','edit-stages','ghost','aria-haspopup="dialog" aria-expanded="false"')}</div>
        <div class="cp-lead-funnel">${leadFunnelRows()}</div>
        <footer class="cp-dashboard-caption">${icon('info')}Amber marks conversion below the Sprouts benchmark.</footer>
      </section>
    </div></div>`;
  }
  function channelControls(){
    if(!channelsApi&&window.SproutsCampaignChannels)channelsApi=window.SproutsCampaignChannels.create({getDb:()=>db,getStorageKey:()=>key,E,icon,btn,input,select,checkbox,section,status,dialog,closeDialog,save,render,notify,people,mailboxRemovalImpact,removeMailbox,updateMailbox,openGeneral,readableTime,campaignEmoji,openCampaign(id,category){
      if(!db.campaigns.some(c=>c.id===id))return;
      settingsCategoryToRestore=category||null;
      open(id,category?'settings':'audience');
    }});
    return channelsApi;
  }
  function openGeneral(section='mailboxes',accountId=null){
    const c=camp();
    if(c)try{sessionStorage.setItem('sprouts-campaign-return',JSON.stringify({id:c.id,tab,stepId,view,settingsCategory:settingsCategory()}));}catch{}
    closeDialog();active=null;mailboxPage=false;homeTab='settings';
    channelControls()?.setGeneralSection?.(section);
    channelControls()?.setGeneralAccount?.(accountId);
    render();
    $('.cp-home-intro h1')?.focus({preventScroll:true});
  }
  function campaignChannels() {
    const readiness = overviewControls()?.renderSending() ?? sendingControl();
    return channelControls()?.render(readiness) || readiness;
  }
  function callingJourneyEntry(){
    const steps=[
      ['users','Choose an audience','Pick the contacts you want to reach.'],
      ['phone','Add a Call step','Choose Live Assist or Autopilot.'],
      ['play','Review and launch','Open Dialer when calls are due.']
    ];
    return `<section class="cj-entry" aria-labelledby="cj-entry-title"><div class="cj-entry-copy">
      <span class="cj-symbol">${icon('phone')}</span><h2 id="cj-entry-title">Start a calling campaign</h2>
      <p>Choose who to call and who makes the call. Contacts enter the Dialer when they reach your campaign’s Call step.</p>
      ${btn('New calling campaign '+icon('arrowR'),'calling-create','primary')}</div>
      <ol class="cj-entry-path" aria-label="Calling campaign journey">${steps.map(([glyph,title,description])=>`<li>${icon(glyph)}<div><strong>${title}</strong><span>${description}</span></div></li>`).join('')}</ol></section>`;
  }

  function callingJourneyProgress(c){
    const members=audience(c);
    const count=members.length;
    const call=c.steps.find(step=>step.id===stepId&&step.channel==='Call') || c.steps.find(step=>step.channel==='Call');
    const running=c.status==='Running';
    const pane=tab==='flow';
    const configured=call && (isAutopilotStep(call)?!checkAutopilot(c,call):!checkLiveAssist(c,call,channelControls().getState()).length);
    const stages=[['audience','Audience',!!count],['flow','Call step',!!configured],['launch','Launch',running]];
    const path=`<ol class="cj-stages" aria-label="Calling campaign setup">${stages.map(([id,label,done])=>`<li ${id===(running?'launch':tab)?'aria-current="step"':''} class="${done?'is-done':''}">${label}</li>`).join('')}</ol>`;
    let title, body, actions='';
    if(running){
      title='Campaign running';
      body='Contacts enter the queue when they reach the Call step.';
      if(call&&(!pane||stepId!==call.id))actions=btn('View Call step','calling-step','primary',`data-id="${E(call.id)}"`);
    }else if(!editable(c)){
      title='Campaign '+c.status.toLowerCase();
      body='Review the Call step from the flow.';
    }else if(!pane){
      title=count?`${count} ${count===1?'contact':'contacts'} in this campaign`:'Choose who to call';
      body=count?'Choose who will make the calls in your next step.':'Add the people you want to reach, or try the flow with a sample audience.';
      actions=count?btn('Continue to Flow '+icon('arrowR'),'tab','primary','data-value="flow"'):
        btn('Add contacts','add-contacts','primary')+btn('Use sample contacts','calling-sample');
    }else if(!call){
      title='Who should make the calls?';
      body='Choose who speaks to the contact. You can change this while the campaign is a draft.';
      actions=`<div class="cj-mode-options">${callingModeButton('Live Assist','Follow your script with a private Whisper beside the live transcript.','phone',members)}
        ${callingModeButton('Autopilot','Give the agent a prompt and calendar. It calls eligible contacts during calling hours.','bot',members)}</div>`;
    }else{
      title=configured?'Call step ready for review':isAutopilotStep(call)?'Configure Autopilot':'Prepare Live Assist';
      body=configured?'Review the audience, calling mode and delivery window before launch.':isAutopilotStep(call)?'Set up the agent and review restricted numbers before launch.':'Choose the number contacts will see, then review the call script.';
      if(stepId!==call.id)actions=btn('Open Call step','edit-step','primary',`data-id="${E(call.id)}"`);
    }
    const moment=running?'running':!pane?(count?'audience-ready':'audience-empty'):!call?'mode':configured?'configured':'configure';
    if(moment==='audience-empty'&&editable(c))return `<section data-cj-moment="audience-empty" class="cj-guide cj-empty" aria-labelledby="cj-audience-title">${path}
      <div class="cj-empty-body"><span class="cj-symbol" aria-hidden="true">${icon('users')}</span><h2 id="cj-audience-title">${title}</h2><p>${body}</p>
        <div class="cj-guide-actions">${actions}</div><small>${icon('phone')} Only contacts with a callable number can enter the queue. Do Not Call contacts are held back.</small></div></section>`;
    const showAudience=!pane&&count&&editable(c);
    let preview='';
    if(showAudience){
      const rules=channelControls().getState();
      const enrolled=new Set(M.eligible(c,members).map(p=>p.id));
      const held=members.filter(p=>!enrolled.has(p.id)||['dnc','unavailable'].includes(callRestriction(p,rules)));
      const callable=count-held.length;
      preview=`<aside class="cj-audience-preview" aria-label="Calling eligibility">
        <div class="cj-portrait-line"><div class="cj-portraits" aria-hidden="true">${members.slice(0,4).map(ava).join('')}</div><span>Calling eligibility</span></div>
        <div class="cj-availability"><span><b>${callable}</b> callable</span><span><b>${held.length}</b> held back</span></div>
        <div class="cj-meter" aria-hidden="true"><i style="--share:${callable/count}"></i></div>
        ${held.length?`<details class="cj-held"><summary>See held contacts ${icon('chevD')}</summary><ul>${held.map(p=>`<li><strong>${E(p.name)}</strong><span>${E(({dnc:'Do Not Call',unavailable:'No callable number'})[callRestriction(p,rules)]||'Campaign exclusion')}</span></li>`).join('')}</ul></details>`:''}
      </aside>`;
    }
    return `<section data-cj-moment="${moment}" class="cj-guide${!call&&pane&&editable(c)?' cj-pick-mode':''}${showAudience?' cj-has-audience':''}">
      <div class="cj-guide-body"><div class="cj-guide-copy">${path}<h2>${title}</h2><p>${body}</p></div>${actions?`<div class="cj-guide-actions">${actions}</div>`:''}</div>${preview}</section>`;
  }

  function callingModeButton(label,description,glyph,members){
    const auto=label==='Autopilot';
    const contacts=members.filter(p=>!p.optedOut).slice(0,3);
    const endpoints=auto?`<span class="cj-auto-path"><span class="cj-path-chip">${stepPickerIcon('bot')}</span><i></i><span class="cj-path-chip">${stepPickerIcon('phone')}</span><i></i><span class="cj-path-chip">${icon('cal')}</span></span>`:
      `<span class="cj-call-path"><span class="cj-mode-people">${contacts.length?contacts.map(ava).join(''):icon('users')}</span><i></i><span class="cj-wave">${[4,8,15,9,22,13,6,17,11,5,9,4].map(n=>`<b style="--bar:${n}px"></b>`).join('')}</span><i></i><span class="cj-path-chip">${stepPickerIcon('phone')}</span></span>`;
    return `<button class="cj-mode" type="button" data-cp="add-step" data-value="Call" data-name="${label}"><span class="cj-mode-visual" aria-hidden="true">${endpoints}</span>
      <span class="cj-mode-copy"><small>${auto?'AI-led calling':'Rep-led calling'}</small><strong>${label}</strong><span>${description}</span></span><span class="cj-mode-arrow">${icon('arrowR')}</span></button>`;
  }

  function newCallingCampaign(){
    const title='<div class="cp-grow sx-segment-picker-title"><span class="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true">'+icon('phone')+'</span><h2 id="cpDialogTitle">New calling campaign</h2></div>';
    dialog('New calling campaign',`<div class="cp-stack"><p class="cp-sub" id="cj-new-description">Name your campaign, then choose your audience.</p>
      ${input('Campaign name','','id="cj-name" maxlength="160" placeholder="e.g. Pricing enquiry follow-up"')}
      <label class="cp-field"><span class="cp-field-label">Campaign goal <span class="cp-muted">Optional</span></span><textarea rows="2" id="cj-goal" class="cp-input" placeholder="What do you want to learn or agree on during the call?"></textarea></label>
      <p id="cpDialogError" class="cp-error" role="alert"></p></div>`,
      btn('Cancel','dialog-close','ghost')+btn('Create draft','calling-create-save','primary'),
      {title,descriptionId:'cj-new-description',className:'cp-draft-navigation-dialog'});
    $('#cj-name')?.focus();
  }

  function callingStepInspector(c,s){
    const auto=isAutopilotStep(s);
    const rules=channelControls().getState();
    const people=audience(c);
    const callable=p=>{
      const reason=callRestriction(p,rules);
      return !reason || !auto&&reason==='region';
    };
    const previewContact=people.find(callable);
    const ready=people.filter(p=>c.contactPositions?.[p.id]===s.id&&callable(p)&&!['Excluded','Finished','Paused','Replied'].includes(c.contactStates?.[p.id])).length;
    const logged=Object.values(c.dialerRecords||{}).filter(r=>r.step===s.id).length;
    const pending=people.some(p=>{
      const position=c.steps.findIndex(step=>step.id===c.contactPositions?.[p.id]);
      return position>=0 && position<c.steps.indexOf(s);
    });
    const canAdvance=c.sampleCallingAudience && pending && !c.steps.some(step=>step.branchOf||step.channel==='Condition');
    const mode=auto?'Autopilot':'Live Assist';
    const header=`<header class="cj-inspector-heading"><span class="cj-symbol">${stepPickerIcon(auto?'bot':'phone')}</span><div><h3>${mode}</h3><p>${auto?'AI agent calls eligible contacts.':'A rep calls one contact at a time.'}</p></div></header>`;
    const switcher=c.status==='Draft'&&editable(c)?select('Calling mode',mode,['Live Assist','Autopilot'],'data-calling-mode'):'';
    let body;
    if(c.status==='Running'){
      const summary=ready?`${ready} ${ready===1?'contact has':'contacts have'} reached this step`:logged?`${logged} ${logged===1?'call':'calls'} logged`:'No calls are due yet';
      const description=ready?(auto?'The agent calls one eligible contact at a time during calling hours.':'Open this queue to review each contact and make the first call.'):pending?'Contacts join this queue after the earlier steps finish.':logged?'Open Dialer to review the outcomes and call records.':'Contacts appear here as they reach this step.';
      body=`<div class="cj-inspector-state"><strong>${summary}</strong><p>${description}</p></div>
        ${canAdvance?btn('Advance sample contacts to Call','calling-advance'):''}
        ${btn((auto?'Open Autopilot':'Open Live Assist queue')+' '+icon('arrowR'),'studio-open','primary')}`;
    }else if(auto){
      const configured=!checkAutopilot(c,s);
      body=`<div class="cj-inspector-state"><strong>${configured?'Autopilot checked':'Set up the calling agent'}</strong><p>${configured?'The calendar and number checks are ready for review.':'Set the agent instructions, connect the calendar and check numbers.'}</p></div>
        ${btn(configured?'Edit Autopilot setup':'Set up Autopilot','studio-open',configured?'ghost':'primary',editable(c)?'':'disabled')}
        ${configured&&editable(c)?btn('Review campaign','review','primary'):''}`;
    }else{
      const numbers=rules.numbers.filter(n=>n.status==='Connected');
      const disabled=editable(c)?'':'disabled';
      const number=select('Caller number',s.options.callFrom||'',[['','Choose number'],...numbers.map(n=>[n.number,n.number+' · '+n.location.split(' · ')[0]])],`data-calling-from ${disabled}`);
      const script=previewContact?M.personalize(c.messages?.[previewContact.id]?.[s.id]||s.body,previewContact,c,s):'';
      body=number+(script?inspectorSection('Call script','Preview for '+previewContact.name,'edit',`<p class="cj-script">${E(script)}</p>`):'')
        +`<div class="cj-inspector-buttons">${btn('Edit call script','open-composer','ghost',disabled)}${btn('Review campaign','review','primary',disabled)}</div>`;
    }
    return inspectorShell('Call step',`<div class="cj-inspector">${header}${body}${switcher?inspectorSection('Calling mode','Change who makes these calls','settings',switcher):''}</div>`);
  }

  function campaignHome() {
    let returnContext;
    try {
      const saved = sessionStorage.getItem('sprouts-campaign-return');
      returnContext = saved?.startsWith('{') ? JSON.parse(saved) : {id:saved};
    } catch {}
    const resumeCampaign = db.campaigns.find(c => c.id === returnContext?.id);
    const resume = resumeCampaign
      ? `<div class="cp-note cp-actions"><span class="cp-grow">${returnContext.source === 'linkedin-seats' ? 'Opened from ' : 'Continue setting up '}${E(resumeCampaign.name)}</span>${btn('Return to campaign','resume-setup','ghost')}</div>` : '';
    const content = homeTab === 'overview' ? campaignOverview() : homeTab === 'campaigns' ? list() : homeTab === 'results' ? reports() : homeTab === 'settings' ? channelControls()?.renderGeneral() : homeTab === 'tasks' ? campaignTasksView() : campaignChannels();
    const guidedEntry=homeTab==='campaigns'&&new URLSearchParams(location.search).has('callingJourney');
    const title={campaigns:listTab==='archived'?'Archived campaigns':'Your campaigns',channels:'Channels',settings:'General settings',tasks:'Tasks'}[homeTab];
    return `<header class="res-head cp-workspace-head"><span class="crumb"><span class="ent">${icon('send')} Campaigns</span></span><span class="cp-grow"></span>${btn(icon('settings') + ' Settings','general-settings','ghost',homeTab==='settings'?'aria-current="page"':'')}${btn(icon('plus') + (guidedEntry?' Other campaign types':' New campaign'), 'new', guidedEntry?'ghost':'primary')}</header>${homeNavigation()}<main class="cp-main cp-home-main" id="cpMain" role="tabpanel">${title?`<div class="cp-home-intro"><div><h1 tabindex="-1">${title}</h1>${homeTab==='settings'?'<p>Manage the accounts and schedules your campaigns share.</p>':''}</div></div>`:''}${resume}${guidedEntry?callingJourneyEntry():''}${content||''}</main>`;
  }
  function campaignTasksView(){
    const tasks=db.tasks||[];
    const visible=tasks.filter(task=>taskFilter==='all'||(taskFilter==='completed')===!!task.completedAt);
    const sampleSources=db.campaigns.filter(c=>editable(c)&&c.steps.some(s=>s.channel==='Task')&&audience(c).length);
    const directory=new Map(visible.length?people().map(person=>[person.id,person]):[]);
    const filtered=`<div class="seg" role="group" aria-label="Task status">${[['open','Open',tasks.filter(t=>!t.completedAt).length],['completed','Completed',tasks.filter(t=>t.completedAt).length],['all','All',tasks.length]].map(([id,label,count])=>`<button type="button" class="${id===taskFilter?'on':''}" data-cp="task-filter" data-value="${id}" aria-pressed="${id===taskFilter}">${label}<span class="badge num">${count}</span></button>`).join('')}</div>`;
    const taskRow = task => {
      const p=directory.get(task.contactId);
      const current=db.campaigns.find(c=>c.id===task.campaignId);
      const due=task.due?new Date(task.due.length===10?task.due+'T12:00:00':task.due):null;
      return `<tr><td><div class="cp-p1-task-name"><span class="cp-dash-icon">${icon(task.type==='Meeting'?'cal':'check')}</span><div><strong>${E(task.name)}</strong><small>${E(task.type)}${task.sample?' · Sample task':''}</small></div></div></td><td>${p?`<div class="cp-p1-task-person">${ava(p)}<span>${E(p.name)}</span></div>`:E(task.contactName)}</td><td>${current?`<button type="button" class="btn ghost sm" data-cp="open" data-id="${E(current.id)}">${E(current.name)} ${icon('chevR','ic xs')}</button>`:E(task.campaignName)}</td><td>${task.assignee==='Unassigned'?E(task.assignee):ownerIdentity(task.assignee,task.assignee)}</td><td>${due&&!isNaN(due.valueOf())?E(due.toLocaleDateString(undefined,{month:'short',day:'numeric'})):'—'}</td><td>${status(task.completedAt?'Completed':'Open')}</td><td>${btn('View task','task-open','ghost',`data-id="${E(task.id)}"`)}</td></tr>`;
    };
    return `<section class="cp-p1-task-page" aria-label="Campaign tasks"><header class="cp-toolbar">${filtered}<span class="cp-grow"></span>${sampleSources.length?btn(icon('eye')+' Preview a task','task-preview') : ''}</header><div class="tablecard">${visible.length?`<div class="cp-table" tabindex="0" aria-label="Task list"><table class="grid"><thead><tr><th>Task</th><th>Contact</th><th>Campaign</th><th>Assignee</th><th>Due</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${visible.map(taskRow).join('')}</tbody></table></div>`:empty(tasks.length?'No tasks in this view':'No campaign tasks',tasks.length?'Choose another status to see your other tasks.':'To-dos and meetings appear here as contacts reach a Task step.')}</div></section>`;
  }
  function previewTask(){
    const campaigns=db.campaigns.filter(c=>editable(c)&&c.steps.some(s=>s.channel==='Task')&&audience(c).length);
    if(!campaigns.length)return;
    const options=campaigns.flatMap(c=>c.steps.filter(s=>s.channel==='Task').map(s=>[c.id+':'+s.id,c.name+' · '+s.name]));
    dialog('Preview a task',`<div class="cp-stack"><p class="cp-sub">Create a sample task using the first contact in the selected campaign.</p>${select('Task step',options[0][0],options,'id="cpPreviewTaskStep"')}</div>`,btn('Cancel','dialog-close')+btn('Create sample','task-preview-create','primary'));
  }
  function taskDetail(task){
    const body=`<div class="cp-stack"><p class="cp-sub">${E(task.campaignName)} · ${E(task.contactName)}</p><div class="cp-actions">${status(task.completedAt?'Completed':'Open')}<span class="cp-muted">${E(task.assignee)} · ${E(task.type)}${task.sample?' · Sample task':''}</span></div><p class="cp-p1-task-instructions">${E(task.instructions||'No instructions added.')}</p></div>`;
    const actions=btn('Close','dialog-close')+(task.completedAt?'':btn(icon('check')+' Mark as completed','task-complete','primary',`data-id="${E(task.id)}"`));
    dialog(task.name,body,actions);
  }
  function recordCampaignTasks(c,{started=false}={}){
    if(storageBlocked||c.status!=='Running'||!c.steps.some(step=>step.channel==='Task'))return;
    const first=c.steps.find(step=>!step.branchOf);
    const next=started&&first?.channel==='Task'&&M.stepWaitHours(first)===0?first.id:undefined;
    const people=M.eligible(c,audience(c)).filter(p=>!['Paused','Finished'].includes(c.contactStates?.[p.id]));
    const candidates=next?people.filter(p=>c.contactPositions?.[p.id]).concat(people.filter(p=>!c.contactPositions?.[p.id]).slice(0,c.settings.daily)):people;
    const fresh=window.SproutsCampaignTasks.collect(db,c,candidates,{firstStep:next});
    if(!fresh.length)return;
    db.tasks=[...(db.tasks||[]),...fresh];
  }
  function campaignRowActions(c) {
    const attrs = 'data-id="' + E(c.id) + '"';
    const launchAction = c.status === 'Draft' && !c.archived
      ? btn('Launch campaign', 'review-from-list', 'primary', attrs + ' aria-haspopup="dialog"')
      : '';
    return '<div class="cp-list-actions">' + launchAction + tiny('more','Campaign actions','row-menu',attrs) + '</div>';
  }
  function list() {
    const matches = campaignsMatchingFilters();
    const archivedCount = matches.filter(c => c.archived).length;
    const rows=filtered(false, matches), pages=Math.max(1,Math.ceil(rows.length/pageSize));
    page=Math.min(page,pages);
    const shown=rows.slice((page-1)*pageSize,page*pageSize), narrowed=!!search||filter!=='All'||ownerFilter!=='mine'||typeFilters.length>0;
    const check=c=>`<label class="cbox"><input type="checkbox" ${c?`data-select="${E(c.id)}" aria-label="Select ${E(c.name)}" ${selected.has(c.id)?'checked':''}`:`data-select-all aria-label="Select this page" ${shown.length&&shown.every(c=>selected.has(c.id))?'checked':''}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></label>`;
    const choice=(id,label,value,options)=>`<select id="${id}" class="cp-select" aria-label="${label}">${options.map(([v,l])=>`<option value="${E(v)}" ${v===value?'selected':''}>${E(l)}</option>`).join('')}</select>`;
    let msg=false;try{msg=!!localStorage.getItem('sprouts-message-campaign-draft');}catch{}
    return `${msg?`<div class="cp-note cp-actions"><span class="cp-grow">Your message draft is ready for review.</span>${btn('Review saved messages','message-draft')}${btn('Use in a campaign','import-messages')}</div>`:''}
      <div class="cp-toolbar cp-list-toolbar"><div class="seg cp-owner-scope" role="group" aria-label="Campaign owner">${[['all','All'],['mine','Mine']].map(([v,n])=>`<button class="${ownerFilter===v?'on':''}" aria-pressed="${ownerFilter===v}" data-cp="owner-filter" data-value="${v}">${n}</button>`).join('')}</div>${choice('cpOwner','Campaign owner',ownerFilter==='mine'?'all':ownerFilter,[['all','All owners'],...owners().filter(n=>n!=='You').map(n=>[n,n])])}<span class="cp-grow"></span><label class="psearch cp-search">${icon('search')}<input id="cpSearch" aria-label="Search campaigns" placeholder="Search campaigns" value="${E(search)}"></label>${btn((typeFilters.length?typeFilters.join(' + '):'All campaign types')+icon('chevD'),'type-filter','ghost','id="cpTypeFilter" aria-haspopup="dialog" aria-expanded="false"')}${choice('cpFilter','Campaign status',filter,['All','Running','Paused','Draft','Scheduled','Completed','Failed'].map(v=>[v,v==='All'?'All statuses':v]))}${choice('cpSort','Sort campaigns',sortBy,[['newest','Newest'],['replies','Most replies'],['enrolled','Most enrolled']])}</div>
      <div class="cp-toolbar cp-owner-toolbar cp-list-meta"><div class="seg cp-list-view-toggle" role="tablist" aria-label="Campaign list views">${[['all','Active',matches.length - archivedCount],['archived','Archived',archivedCount]].map(([id,label,count])=>`<button type="button" class="${listTab===id?'on':''}" role="tab" aria-selected="${listTab===id}" aria-controls="cpListTable" tabindex="${listTab===id?0:-1}" data-cp="list-tab" data-value="${id}">${label} <span class="n">(${count})</span></button>`).join('')}</div><span class="cp-grow"></span>${selected.size?`<span class="cp-muted">${selected.size} selected</span>${btn('Pause','bulk-pause')}${btn(listTab==='archived'?'Restore':'Archive','bulk-archive')}${btn('Delete','bulk-delete','danger')}${btn('Clear','clear-selected')}`:''}</div>
      <div id="cpListTable" role="tabpanel" aria-label="${listTab==='archived'?'Archived campaigns':'Active campaigns'}">${rows.length?`<div class="cp-table tablecard"><div class="cp-list-scroll"><table class="grid cp-list-grid" data-column-dnd="off"><thead><tr><th class="col-check">${check()}</th>${[['Campaign','send'],['Status','check'],['Owner','users'],['In campaign','users'],['Need drafts','edit'],['Replies','message'],['Meetings','cal']].map(([label,glyph])=>`<th class="${label==='Campaign'?'col-company':['In campaign','Need drafts','Replies','Meetings'].includes(label)?'cp-list-number':''}"><span class="hwrap">${icon(glyph)}${label}</span></th>`).join('')}<th data-column-dnd-fixed>Actions</th></tr></thead><tbody>${shown.map(c=>`<tr class="${selected.has(c.id)?'cp-selected':''}"><td class="col-check">${check(c)}</td><td class="col-company"><button class="cp-title-button" title="${E(c.name)}" data-cp="open" data-id="${E(c.id)}"><span class="cp-list-identity-icon" aria-hidden="true">${icon(c.steps.some(s=>s.channel==='LinkedIn')?'users':'send')}</span><span>${E(c.name)}</span></button><span class="cp-list-sequence"><span class="cp-channel-stack">${[...new Set(c.steps.filter(s=>!['Wait','Condition','Action'].includes(s.channel)).map(s=>s.channel))].map(ch=>`<span title="${ch}">${icon(channelIcon({channel:ch}))}</span>`).join('')}</span><span>${campaignMessageSteps(c).length} touches · ${c.steps.length} steps</span></span></td><td>${status(c.status)}</td><td><span class="co-cell cp-owner">${ownerIdentity(campaignOwner(c))}</span></td><td>${audience(c).length}</td><td><button class="cp-value-link" data-cp="open-draft-contacts" data-id="${E(c.id)}" aria-label="Open contacts needing drafts for ${E(c.name)}">${contactsNeedingDrafts(c).length}</button></td><td>${c.metrics.replies||'—'}</td><td>${c.metrics.meetings||'—'}</td><td>${campaignRowActions(c)}</td></tr>`).join('')}</tbody></table></div><div class="cp-footer"><span>${(page-1)*pageSize+1}–${Math.min(page*pageSize,rows.length)} of ${rows.length}</span><div class="cp-actions">${choice('cpPageSize','Rows per page',String(pageSize),[['10','10 rows'],['25','25 rows'],['50','50 rows']])}${tiny('chevL','Previous page','prev',page===1?'disabled':'')}<span>${page} / ${pages}</span>${tiny('chevR','Next page','next',page===pages?'disabled':'')}</div></div></div>`:empty(narrowed?'No matching campaigns':listTab==='archived'?'No archived campaigns':ownerFilter==='mine'?'No campaigns assigned to you':'Create your first campaign',narrowed?'Try a different search or clear your filters.':ownerFilter==='mine'?'View all campaigns or create one of your own.':'Start with a goal, a template or a blank flow.',btn(narrowed?'Clear filters':ownerFilter==='mine'?'View all campaigns':'New campaign',narrowed?'reset-filter':ownerFilter==='mine'?'owner-filter':'new','primary',!narrowed&&ownerFilter==='mine'?'data-value="all"':''))}</div>`;
  }
  function legacyDetail(c) {
    const issues = currentChecks(c);
    const contactCount = audience(c).length;
    const stepCount = c.steps.length;
    return `<header class="cp-head">${tiny('chevL', 'Back to campaigns', 'back')}<h1 class="cp-grow" title="${E(c.name)}"><span aria-hidden="true">${campaignEmoji(c.name)}</span> ${E(c.name)}</h1>${status(c.status)}<span id="cpSave" class="cp-saved" role="status">${persistError ? 'Not saved' : 'Saved'}</span>${editable(c) ? btn('Review campaign', 'review', c.callingJourney&&['audience','flow'].includes(tab)?'ghost':'primary') : c.status === 'Running' ? btn('Pause to edit', 'pause') : c.status === 'Scheduled' ? btn('Cancel schedule', 'unschedule') : ''}${tiny('more', 'Campaign actions', 'row-menu', `data-id="${c.id}"`)}</header><nav class="cp-tabs" role="tablist" aria-label="Campaign sections">${[['audience', 'People'], ['flow', 'Flow'], ['results', 'Results'], ['settings', 'Settings']].map(([id, label]) => `<button role="tab" aria-selected="${tab === id}" tabindex="${tab === id ? 0 : -1}" aria-controls="cpMain" data-cp="tab" data-value="${id}">${label}</button>`).join('')}</nav><div class="cp-meta"><span class="cp-muted">${contactCount} ${contactCount === 1 ? 'contact' : 'contacts'} · ${stepCount} ${stepCount === 1 ? 'step' : 'steps'}</span><span class="cp-grow"></span><span class="cp-muted"></span></div><main class="cp-main" id="cpMain">${c.status === 'Scheduled' ? '<div class="cp-note">Scheduled for ' + E(new Date(c.scheduledAt).toLocaleString()) + '.</div>' : ''}${c.status === 'Running' ? '<div class="cp-note">Pause the campaign to change its sequence, audience or delivery settings. Messages remain available.</div>' : ''}${c.archived ? '<div class="cp-note">Archived. Restore this campaign to continue editing.</div>' : ''}${tab === 'flow' ? flow(c) : tab === 'audience' ? audienceView(c) : tab === 'messages' ? contextualMessages() : tab === 'results' ? results(c) : settingsView(c)}${issues.length && editable(c) && tab === 'flow' ? `<div class="cp-note" style="margin-top:20px">${issues.length} setup ${issues.length === 1 ? 'check' : 'checks'} remaining. ${btn('Review checks', 'review')}</div>` : ''}</main>`;
  }
  const channelIcon = s => ({
    Email: 'mail',
    LinkedIn: 'li',
    Call: 'phone',
    SMS: 'message',
    WhatsApp: 'message',
    Wait: 'clock',
    Condition: 'route',
    Action: 'check',
    Task: 'edit'
  })[s.channel] || 'send';
  function setupProgress(c) {
    if(c.callingJourney)return tab==='audience'&&(audience(c).length||!editable(c))?callingJourneyProgress(c):'';
    if (!editable(c) || tab === 'messages') return '';
    if(c.status==='Draft'&&!c.steps.length&&!audience(c).length&&['audience','flow'].includes(tab))return '';
    const checks=currentChecks(c);
    const pending=campaignMessageSteps(c).length?contactsNeedingDrafts(c).length:0;
    const next=checks[0];
    const stages=[['audience','Audience',audience(c).length>0],['flow','Sequence',c.steps.length>0&&!checks.some(x=>x.tab==='flow')],['settings','Accounts',!checks.some(x=>['settings','workspace'].includes(x.tab)||x.tab.startsWith('channels-'))]];
    const draftsNeeded=!checks.length&&pending>0;
    const title=checks.length?`${checks.length} setup ${checks.length===1?'check':'checks'} to resolve`:draftsNeeded?`${pending} ${pending===1?'contact needs':'contacts need'} message drafts`:'Ready for campaign review';
    const action=checks.length
      ? btn('Resolve next check '+icon('arrowR'),'fix-check','ghost',`data-value="${E(next.tab)}" data-check-index="0"`)
      : draftsNeeded ? btn('Generate messages '+icon('arrowR'),'results-generate-messages') : '';
    return `<section class="cp-setup-progress cp-readiness-card" aria-label="Campaign setup" data-campaign="${E(c.id)}" data-state="${checks.length?'blocked':draftsNeeded?'drafts':'ready'}">
      <div class="cp-readiness-main">
        <span class="cp-setup-symbol" aria-hidden="true">${icon(checks.length?'info':draftsNeeded?'mail':'check')}</span>
        <div class="cp-readiness-copy"><strong>${E(title)}</strong>${next?`<p>${E(next.text)}</p>`:''}</div>
        <details class="cp-readiness-disclosure">
          <summary>Setup details ${icon('chevD')}</summary>
          <nav class="cp-setup-stages" aria-label="Setup progress">
            ${stages.map(([id,label,ready])=>`<button type="button" data-cp="tab" data-value="${id}" class="${tab===id?'is-current':''}" ${tab===id?'aria-current="step"':''}><span class="cp-stage-number ${ready?'is-complete':''}">${icon(ready?'check':'clock')}</span>${label} ${ready?'ready':'needs attention'}</button>`).join('')}
          </nav>
        </details>
        ${action}
      </div>
    </section>`;
  }
  function channelStopNotice(c) {
    return c.channelNotice ? `<div class="cp-note cp-channel-stop-notice" role="status">${icon('info')}<span>${E(c.channelNotice.text)}</span></div>` : '';
  }
  function detail(c) {
    return legacyDetail(c)
      .replace(/<header class="cp-head">[\s\S]*?<\/h1>/, `<header class="cp-head res-head"><div class="crumb cp-grow"><button class="ent" data-cp="back">${icon('send')}Campaigns</button>${icon('chevR')}<h1 class="sr-only">${E(c.name)}</h1><button type="button" class="qchip cp-campaign-switcher" data-cp="campaign-switcher" aria-haspopup="dialog" aria-expanded="false" aria-label="Switch campaign, current campaign: ${E(c.name)}" title="Switch campaign"><span aria-hidden="true">${campaignEmoji(c.name)}</span><span class="qtxt">${E(c.name)}</span>${icon('chevD','ic xs')}</button></div>`)
      .replace(/<nav class="cp-tabs"[\s\S]*?<\/nav>/, `<nav class="res-tools cp-detail-tools${c.callingJourney?' cj-campaign-nav':''}" aria-label="Campaign navigation"><div class="seg cp-detail-tabs" role="tablist" aria-label="Campaign sections">${[['audience','People','users'],['flow','Flow','flow'],['results','Results','chart'],['settings','Settings','settings']].map(([id,label,symbol])=>`<button class="${(tab===id||(id==='audience'&&tab==='messages'))?'on':''}" role="tab" aria-selected="${tab===id||(id==='audience'&&tab==='messages')}" tabindex="${tab===id||(id==='audience'&&tab==='messages')?0:-1}" aria-controls="cpMain" data-cp="tab" data-value="${id}">${icon(symbol)}${label}</button>`).join('')}</div></nav>`)
      .replace(/<div class="cp-meta">[\s\S]*?<\/div>/, match => ['results','audience','messages'].includes(tab) ? '' : match)
      .replace('>Audience</button>', '>People</button>')
      .replace(`${icon('chart')}Results`, `${icon('trend')}Results`)
      .replace(status(c.status), emailLimit(c)+status(c.status))
      .replace('<main class="cp-main"', `<main class="cp-main ${tab === 'flow' ? 'cp-builder-main' : ''}"`)
      .replace(/<div class="cp-note">(?:This campaign is running|Pause the campaign)[\s\S]*?<\/div>/, '')
      .replace(/<div class="cp-note" style="margin-top:20px">[\s\S]*?<\/div>/, '')
      .replace('<main class="cp-main', setupProgress(c)+channelStopNotice(c)+'<main class="cp-main');
  }
  function emailLimit(c){
    if(!c.steps.some(s=>s.channel==='Email'))return '';
    const eligible=db.mailboxes.filter(mailbox=>c.settings.pool.includes(mailbox.id)&&mailbox.status==='Healthy'&&mailbox.dns);
    const total=eligible.reduce((sum,mailbox)=>sum+(Number(mailbox.cap)||0),0);
    const recorded=c.metrics.emailSentToday;
    const used=Number.isFinite(recorded)?recorded:c.metrics.sent>0?'—':0;
    return `<span class="cp-p1-email-limit" title="Today’s campaign email sends and combined daily capacity of its eligible mailboxes">${icon('mail')}<span>Email limit <strong>${used}/${total}</strong></span></span>`;
  }
  const stepGroups = [
    ['Channels', [
      ['Email', 'Email', 'mail', 'Send an email'],
      ['Call', 'Call', 'phone', 'Call a contact'],
      ['SMS', 'SMS', 'message-circle', 'Send a text message'],
      ['WhatsApp', 'WhatsApp', 'whatsapp', 'Send a WhatsApp message'],
      ['LinkedIn', 'LinkedIn', 'linkedin', 'Choose a LinkedIn action']
    ]],
    ['Flow control', [
      ['Task', 'Task', 'square-pen', 'Assign a to-do or meeting'],
      ['Condition', 'Condition', 'workflow', 'Split the flow by contact activity']
    ]]
  ];
  const stepOperations = [
    ['Action', 'Notify account owner', 'bell'],
    ['Action', 'Savant instruction', 'sparkles'],
    ['Action', 'Move to another campaign', 'arrow-right']
  ];
  // Lucide geometry from the Sprouts handoff, the Agents network icon, and Lucide's message-circle.
  const stepGlyphs = {
    'search': '<path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" />',
    'phone': '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />',
    'bot': '<path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" />',
    'clock': '<circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />',
    'workflow': '<rect width="8" height="8" x="3" y="3" rx="2" /><path d="M7 11v4a2 2 0 0 0 2 2h4" /><rect width="8" height="8" x="13" y="13" rx="2" />',
    'bell': '<path d="M10.268 21a2 2 0 0 0 3.464 0" /><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />',
    'square-pen': '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />',
    'arrow-right': '<path d="M5 12h14" /><path d="m12 5 7 7-7 7" />',
    'network': '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    'message-circle': '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />',
    'circle-alert': '<circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/>',
  };
  function stepPickerIcon(glyph) {
    if (glyph === 'linkedin') return icon('li');
    if (glyph === 'whatsapp') return '<img class="ic sm cp-brand-whatsapp" src="./assets/technology-logos/whatsapp.svg" width="18" height="18" alt="" aria-hidden="true">';
    return lucideIcon(glyph, stepGlyphs[glyph] ?? bulkGlyphs[glyph]);
  }
  const stepTones = {
    Email:'blue', LinkedIn:'blue', Call:'green', SMS:'pink', WhatsApp:'green',
    Task:'violet', Condition:'violet', Wait:'amber', Action:'cyan', Start:'blue'
  };
  const flowSymbol = (tone, graphic) => `<span class="ag-colored-glyph cp-step-symbol" data-tone="${tone}" aria-hidden="true">${graphic}</span>`;
  const stepSymbol = (channel, graphic) => flowSymbol(stepTones[channel] || 'blue', graphic);
  function libraryItems(c, {afterFirst = false, branch = false, menu = false} = {}) {
    const disabled = canRequestEdit(c) ? '' : 'disabled';
    const renderRow = ([channel, name, glyph, description = '']) => `<button type="button" class="cp-lib-item ag-catalog-item" data-channel="${channel}" data-cp="add-step" data-value="${channel}" data-name="${E(name)}" data-step-search="${E(name + ' ' + description)}" ${disabled}>${stepSymbol(channel,stepPickerIcon(glyph))}<span class="cp-step-choice-label"><strong>${E(name)}</strong>${!menu && description ? `<small>${E(description)}</small>` : ''}</span></button>`;
    const groups = stepGroups.map(([label, steps]) => `
      <section class="cp-lib-group ${menu?'cp-insert-group':''}" role="group" aria-label="${label}">
        <h3>${label}</h3>
        ${steps.filter(([channel])=>!branch||channel!=='Condition').map(renderRow).join('')}
      </section>`).join('');
    const operations = afterFirst ? `<details class="cp-lib-group cp-library-more"><summary data-detail-key="Operations">${icon('chevR','ic sm cp-library-chevron')}<span>Operations</span></summary>${stepOperations.map(renderRow).join('')}</details>` : '';
    return groups + operations + '<p class="cp-insert-empty" role="status" hidden>No matching steps.</p>';
  }
  function filterLibrary(container, query) {
    const q = query.trim().toLowerCase();
    let any = false;
    container.querySelectorAll('.cp-lib-group').forEach(group => {
      const category = group.classList.contains('cp-insert-group') ? group.getAttribute('aria-label') : '';
      const rows = [...group.querySelectorAll('.cp-lib-item')];
      rows.forEach(row => {
        const search = `${row.dataset.stepSearch} ${category}`.toLowerCase();
        row.hidden = !search.includes(q);
      });
      group.hidden = rows.every(row => row.hidden);
      any ||= !group.hidden;
      if (group.tagName === 'DETAILS') group.open = !!q && !group.hidden;
    });
    const empty = container.querySelector('.cp-insert-empty');
    if (empty) empty.hidden = any;
  }
  function flowStepContacts(c) {
    const counts = new Map(c.steps.map(step => [step.id, 0]));
    if (!['Running', 'Paused'].includes(c.status) || c.archived) return counts;
    for (const person of audience(c)) {
      const stepId = c.contactPositions?.[person.id];
      if (!counts.has(stepId) || ['Excluded','Finished','Replied'].includes(contactState(c,person))) continue;
      counts.set(stepId, counts.get(stepId) + 1);
    }
    return counts;
  }
  function flowCount(count) {
    const label = count === 1 ? '1 contact' : count.toLocaleString() + ' contacts';
    return '<span class="cp-flow-contact-count" title="' + label + ' at this step">' + icon('users') + label + '</span>';
  }
  function waitLabel(step) {
    const hours=M.stepWaitHours(step);
    if (!hours) return 'Right away';
    if (step.waitHours===undefined) return `Wait ${step.wait} ${Number(step.wait)===1?'day':'days'}`;
    return `Wait ${hours} ${hours===1?'hour':'hours'}`;
  }
  function flowLabels(c) {
    return window.SproutsCampaignReview.flowLabels(c.steps,M.stepWaitHours);
  }

  function canvasStart(c) {
    const senders=db.mailboxes.filter(m=>c.settings.pool.includes(m.id)&&m.status==='Healthy');
    const issues=currentChecks(c);
    return `<button class="cp-start-node" data-cp="start-config" aria-current="${stepId==='start'}">
      ${issues.length?`<small class="cp-start-warning">${issues.length} ${issues.length===1?'check needs':'checks need'} your attention</small>`:''}
      <div class="cp-node-title"><span class="cp-start-icon" aria-hidden="true">${icon('play')}</span><strong>Start</strong><span>Settings ${icon('chevR')}</span></div>
      <dl><dt>Enroll</dt><dd>${c.settings.daily} contacts/day</dd><dt>Schedule</dt><dd>${E(c.settings.days.join(', '))} · ${E(readableTime(c.settings.start))} – ${E(readableTime(c.settings.end))}</dd><dt>Sending</dt><dd>${senders.length} ${senders.length===1?'sending account':'sending accounts in rotation'}</dd></dl>
    </button>`;
  }
  function canvasNode(c,s,i,sequence,labels,stepContacts) {
    const can=canRequestEdit(c), id=E(s.id);
    const summary=s.description||(s.channel==='Email'?s.subject:s.channel==='Action'?s.action:s.channel==='Wait'?'Continue after the wait':s.channel==='LinkedIn'?s.options.type:s.channel==='Call'?s.options.callMode:s.channel==='Task'?s.options.taskType:s.mode);
    const glyph=s.channel==='WhatsApp'?stepPickerIcon('whatsapp'):icon(channelIcon(s));
    return `<article class="cp-step cp-canvas-node" data-step-row="${id}" data-channel="${s.channel}" data-route-yes="${E(s.channel==='Condition'?s.yes:'')}" data-route-no="${E(s.channel==='Condition'?s.no:'')}" draggable="${editable(c)}" aria-current="${s.id===stepId}">
      <div class="cp-node-top"><span class="cp-step-index">${glyph}</span><button class="cp-step-copy" data-cp="edit-step" data-id="${id}"><small>${E(labels.get(s.id))} · ${E(s.channel)}</small><strong>${E(s.name)}</strong></button><div class="cp-step-actions">${tiny('copy','Duplicate step','duplicate-step',`data-id="${id}" ${can?'':'disabled'}`)}${tiny('trash','Remove step','remove-step',`data-id="${id}" ${can?'':'disabled'}`)}</div></div>
      ${s.channel==='Condition'?conditionNode(s,stepContacts.get(s.id)):c.callingJourney&&s.channel==='Call'?callingCanvasNode(c,s,Math.floor(sequence.slice(0,i+1).reduce((hours,step)=>hours+M.stepWaitHours(step),0)/24)+1,stepContacts.get(s.id)):`<button class="cp-node-summary" data-cp="edit-step" data-id="${id}">${E(summary)}<span class="cp-flow-step-meta"><span>${icon('clock')}${E(waitLabel(s))}</span>${flowCount(stepContacts.get(s.id))}</span></button>`}
      <div class="cp-node-reorder">${tiny('chevU','Move step up','step-up',`data-id="${id}" ${can&&i?'':'disabled'}`)}${tiny('chevD','Move step down','step-down',`data-id="${id}" ${can&&i<sequence.length-1?'':'disabled'}`)}</div>
    </article>`;
  }
  function canvasActivity(c) {
    const recipients=audience(c);
    const activeCount=c.demo?Math.max(0,recipients.length-c.metrics.replies):c.status==='Running'?recipients.filter(p=>!['Paused','Finished','Excluded'].includes(contactState(c,p))&&campaignContactHasMessages(c,p)).length:0;
    const metrics=[['In campaign',recipients.length],['Active',activeCount],['Replied',c.metrics.replies],['Meetings',c.metrics.meetings],['Errors',c.metrics.bounced],['Reply rate',c.metrics.delivered?Math.round(c.metrics.replies/c.metrics.delivered*100)+'%':'0%']];
    return `<details class="cp-canvas-activity" data-campaign="${E(c.id)}" ${editable(c)?'':'open'}><summary>${icon('trend')} Campaign activity<span>${c.metrics.sent||0} sent · ${c.metrics.replies||0} replies</span></summary><section class="cp-canvas-metrics"><h3>Metrics <small>${c.demo?'':'Awaiting activity'}</small></h3><div>${metrics.map(([k,v])=>`<span><strong>${v||0}</strong><small>${k}</small></span>`).join('')}</div></section></details>`;
  }
  const flowWidth = () => Math.min(root.clientWidth, window.innerWidth);
  function callAudienceSplit(c,s){
    const members=audience(c),eligible=new Set(M.eligible(c,members).map(p=>p.id)),rules=channelControls().getState();
    let agent;
    try{agent=JSON.parse(localStorage.getItem('calling-studio.v1.'+key+':'+c.id+':'+s.id))?.auto;}catch{}
    const split={rep:0,ai:0,held:0,review:0,agent};
    for(const raw of members){
      const person=window.SproutsCallPanel?.effectivePeople(s.options?.callPanel,[{...raw,restriction:callRestriction(raw,rules)}])[0]||raw;
      const reason=person.restriction||callRestriction(person,rules);
      if(!eligible.has(person.id)||reason==='unavailable'||reason==='dnc'){split.held++;continue;}
      if(!isAutopilotStep(s)){split.rep++;continue;}
      if(!reason){split.ai++;continue;}
      const decision=s.options?.callPanel?s.options.callPanel.decisions?.[person.id]:agent?.decisions?.[person.id];
      if(decision?.reason!==reason)split.review++;
      else if(decision.action==='live')split.rep++;
      else if(decision.action==='skip')split.held++;
      else split.review++;
    }
    return split;
  }
  function callingMetrics(calls){
    const unanswered=calls.filter(([,record])=>record.outcome==='Call not answered').length;
    const meetings=calls.filter(([,record])=>record.outcome==='Meeting booked').length;
    return [['Calls logged',calls.length],['Connected',calls.length-unanswered],['Unanswered',unanswered],['Meetings booked',meetings]];
  }
  function callingCanvasActivity(c,callOnly){
    const metrics=callOnly?callingMetrics(Object.entries(c.dialerRecords||{})):[['In campaign',audience(c).length],['Active',c.demo?Math.max(0,audience(c).length-c.metrics.replies):c.status==='Running'?audience(c).filter(p=>!['Paused','Finished','Excluded'].includes(contactState(c,p))&&campaignContactHasMessages(c,p)).length:0],['Replied',c.metrics.replies],['Meetings',c.metrics.meetings],['Errors',c.metrics.bounced],['Reply rate',c.metrics.delivered?Math.round(c.metrics.replies/c.metrics.delivered*100)+'%':'0%']];
    const total=metrics[0][1];
    const summary=callOnly?`${total} ${total===1?'call':'calls'} logged · ${metrics[1][1]} connected`:`${c.metrics.sent||0} sent · ${c.metrics.replies||0} replies`;
    return `<details class="cp-canvas-activity" data-campaign="${E(c.id)}" ${callOnly?'data-calling':''} ${editable(c)?'':'open'}>
      <summary>${icon(callOnly?'phone':'trend')} ${callOnly?'Calling activity':'Campaign activity'}<span>${summary}</span></summary>
      <section class="cp-canvas-metrics"><h3>Metrics <small>${c.demo||callOnly&&total?'':'Awaiting activity'}</small></h3><div>${metrics.map(([k,v])=>`<span><strong>${v||0}</strong><small>${k}</small></span>`).join('')}</div></section></details>`;
  }
  function callingCanvasNode(c,step,day,count){
    const split=callAudienceSplit(c,step),auto=isAutopilotStep(step);
    const from=auto?split.agent?.from:step.options?.callFrom;
    const number=channelControls().getState().numbers.find(n=>n.status==='Connected'&&n.number===from);
    const callable=split.rep+split.ai;
    const hasLaunched=c.status!=='Draft';
    const contacts=hasLaunched?(count===1?'1 contact':count+' contacts')+' at step':callable+' callable';
    const custom=step.description?.trim();
    return `<button type="button" class="cp-node-summary cj-canvas-call" data-cp="edit-step" data-id="${E(step.id)}">
      ${custom&&custom!==step.name&&custom!==step.options?.callMode?`<span class="cj-canvas-description">${E(custom)}</span>`:''}
      <span class="cj-canvas-line"><small>Caller number</small><strong>${E(number?.number||(auto?'Set up agent':'Choose a number'))}</strong></span>
      <span class="cp-flow-step-meta"><span>Day ${day}</span><span class="cp-flow-contact-count">${icon('users')}${E(contacts)}</span></span></button>`;
  }
  function flowTemplateControls(){
    if(!flowTemplatesApi)flowTemplatesApi=window.SproutsFlowTemplates.create({M,E,icon,btn,dialog,closeDialog,notify,
      getDb:()=>db,getCampaign:camp,save,editable,blocked:()=>storageBlocked,query:selector=>$(selector),stepIcon:channelIcon,waitLabel,
      onApplied(){stepId=null;view='sequence';libraryOpen=false;textDraft=null;textPurposeDraft=null;textMode='preview';render();}
    });
    return flowTemplatesApi;
  }
  function flow(c) {
    const sequence=c.steps.filter(s=>!s.branchOf);
    const showLibrary=libraryOpen??(view==='sequence'&&flowWidth()>(stepId?1000:700));
    const labels=flowLabels(c), stepContacts=flowStepContacts(c), can=canRequestEdit(c);
    const selected=c.steps.find(s=>s.id===stepId);
    const context=view==='outline'?'Campaign brief':`${c.steps.length} ${c.steps.length===1?'step':'steps'}`;
    const connector = i => `<div class="cp-node-connector">${tiny('plus','Insert step '+(i+1),'insert-step',`data-value="${i}" aria-haspopup="dialog" aria-expanded="false" ${can?'':'disabled'}`)}</div>`;
    const nodes = sequence.length
      ? canvasStart(c)+connector(0)+sequence.map((step,i)=>canvasNode(c,step,i,sequence,labels,stepContacts)+(step.channel==='Condition'?conditionBranches(c,step,i,stepContacts,labels):'')+connector(i+1)).join('')+'<span class="cp-end-node">End of journey</span>'
      : `<section class="cp-flow-empty"><span class="cp-flow-empty-icon" aria-hidden="true">${stepPickerIcon('workflow')}</span><h3>Add your first step</h3><p>Choose a step, or start from a saved template.</p>${can?flowTemplateControls().emptyAction():''}${can&&!showLibrary?btn(icon('plus')+' Choose a step','step-library','ghost'):''}</section>`;
    return `<div class="cp-flow-toolbar">
      <div class="seg"><button class="${view==='sequence'?'on':''}" data-cp="flow-view" data-value="sequence">Canvas</button><button class="${view==='outline'?'on':''}" data-cp="flow-view" data-value="outline">Text</button></div>
      <span class="cp-muted cp-grow">${context}</span>${view==='sequence'&&c.sampleContactPositions?'<span class="cp-muted cp-flow-count-source">Sample step counts</span>':''}
      ${showLibrary?'':btn(icon('plus')+' Add step','library-toggle','ghost','aria-controls="cpStepsLibrary" aria-expanded="false"')}
    </div>
    <div class="cp-workbench cp-flow-workbench ${view==='outline'?'cp-document-workbench':''} ${showLibrary?'library-open':''} ${stepId?'inspector-open':''} ${inspectorTab==='composer'?'cp-composer-open':''}">
      <aside id="cpStepsLibrary" class="cp-step-library" aria-label="Steps library" ${showLibrary?'':'hidden'}>${showLibrary?`<header><h2 class="cp-grow">Add a step</h2>${tiny('x','Close steps library','library-toggle','aria-controls="cpStepsLibrary" aria-expanded="true"')}</header><label class="cp-search">${icon('search')}<input id="cpLibrarySearch" placeholder="Search steps" aria-label="Search steps"></label><div class="cp-lib-list">${libraryItems(c,{afterFirst:sequence.length>0})}</div>`:''}</aside>
      ${view==='outline'?textView(c):`<div class="cp-canvas-wrap">${c.callingJourney?callingCanvasActivity(c,true):canvasActivity(c)}<div class="cp-canvas${sequence.length?'':' cp-canvas-empty'}" aria-label="Campaign canvas">${flowTemplateControls().canvasTools(c)}<div class="cp-canvas-nodes" style="zoom:${zoom}">${nodes}</div></div><div class="cp-zoom">${btn('−','zoom-out')}<output aria-label="Canvas zoom">${Math.round(zoom*100)}%</output>${btn('+','zoom-in')}</div></div>`}
      ${stepId==='start'?startInspector(c):selected?editor(c,selected):''}
    </div>`;
  }
  function inspectorShell(title,body,foot='',{channel='Start',graphic=icon('play'),meta='',back=''}={}) {
    return `<aside class="cp-editor cp-step-inspector" aria-label="Step editor">
      <header class="cp-editor-head">${back}${stepSymbol(channel,graphic)}<div class="cp-grow cp-inspector-identity"><h2>${E(title)}</h2>${meta?`<span>${E(meta)}</span>`:''}</div>${tiny('x','Close step editor','close-editor')}</header>
      <div class="cp-editor-body">${body}</div>${foot?`<footer class="cp-inspector-footer">${foot}</footer>`:''}
    </aside>`;
  }
  function openStepInspector(id, mode='configure') {
    stepId=id;
    inspectorTab=mode;
    if (libraryOpen && flowWidth()<=1000) libraryOpen=null;
  }
  function stepIdentity(c, s, back='') {
    const graphic=s.channel==='WhatsApp'?stepPickerIcon('whatsapp'):icon(channelIcon(s));
    const location=flowLabels(c).get(s.id);
    return {channel:s.channel,graphic,meta:s.name===s.channel?location:`${location} · ${s.channel}`,back};
  }
  function readableTime(value) {
    const [h,m]=String(value).split(':').map(Number);
    return Number.isFinite(h)?`${h%12||12}${m?':'+String(m).padStart(2,'0'):''} ${h>=12?'PM':'AM'}`:value;
  }
  function senderRows(c,choose=false) {
    const rows=choose?db.mailboxes:db.mailboxes.filter(m=>c.settings.pool.includes(m.id));
    return `<div class="cp-sender-list">${rows.map(m=>`<label class="cp-sender-row">${choose?`<input type="checkbox" data-mailbox="${E(m.id)}" ${c.settings.pool.includes(m.id)?'checked':''} ${editable(c)?'':'disabled'}>`:icon('mail')}<span><strong>${E(m.email)}</strong><small>${E(m.status)} · ${m.cap} emails/day limit</small></span></label>`).join('')||'<p class="cp-muted">No sending accounts selected.</p>'}</div>`;
  }
  function startCheckList(issues) {
    if (!issues.length) return `<p class="cp-launch-ready cp-start-ready">${icon('check')} All launch checks pass.</p>`;
    const heading = issues.length === 1 ? '1 check blocks launch' : `${issues.length} checks block launch`;
    return `<section class="cp-launch-checks cp-start-checks" aria-labelledby="cpStartCheckTitle">
      <h3 id="cpStartCheckTitle">${stepPickerIcon('circle-alert')} ${heading}</h3>
      <ul>${issues.map((issue,index)=>`<li><span id="cpStartCheck${index}">${E(issue.text)}</span>
        ${btn('Fix '+icon('arrowR'),'fix-check','ghost',`data-value="${E(issue.tab)}" data-check-index="${index}" aria-describedby="cpStartCheck${index}"`)}
      </li>`).join('')}</ul>
    </section>`;
  }
  function startInspector(c) {
    const dis=editable(c)?'':'disabled',attr=k=>`data-setting="${k}" ${dis}`,issues=currentChecks(c);
    const tabs=`<div class="seg cp-start-tabs">${['configure','checks'].map(v=>`<button data-cp="inspector-tab" data-value="${v}" class="${inspectorTab===v?'on':''}">${v==='configure'?'Setup':'Checks · '+issues.length}</button>`).join('')}</div>`;
    const setup=`${input('New contacts per day',c.settings.daily,attr('daily')+' min="1" max="1000"','number')}
      <div class="cp-inspector-window"><strong>${E(window.SproutsCampaignSettingsModel.scheduleSummary(window.SproutsCampaignReview.resolveSchedule(c.settings,channelControls().getState().schedules)))}</strong>${btn('Schedule & delivery','campaign-delivery','ghost')}</div>
      <details class="cp-inspector-disclosure"><summary>Sending accounts<span>${c.settings.pool.length} ${c.settings.pool.length===1?'account':'accounts'} selected</span></summary>
        <div class="cp-stack"><p class="cp-muted">Emails are sent from these accounts. Contacts keep the same sender throughout the campaign.</p>${senderRows(c)}<details class="cp-mailbox-choices"><summary>Change sending accounts</summary>${senderRows(c,true)}</details></div></details>`;
    return inspectorShell('Start',tabs+(inspectorTab==='checks'?startCheckList(issues):setup));
  }
  function inspectorSection(title,summary,glyph,body,tone='slate') {
    return `<details class="cp-inspector-disclosure"><summary data-detail-key="${E(title)}">${flowSymbol(tone,glyph==='circle-alert'?stepPickerIcon(glyph):icon(glyph))}<span class="cp-disclosure-label"><strong>${E(title)}</strong>${summary?`<small>${E(summary)}</small>`:''}</span>${icon('chevR','ic sm cp-disclosure-chevron')}</summary><div class="cp-stack cp-inspector-section-body">${body}</div></details>`;
  }
  function inspectorCheck(ready, message) {
    return `<div class="cp-inspector-check" data-ready="${ready}">${ready?icon('check'):stepPickerIcon('circle-alert')}<span>${E(message)}</span></div>`;
  }
  function editor(c,s) {
    if(s.channel==='Call')return inlineCallInspector(c,s);
    if(s.channel==='Condition') return conditionInspector(c,s);
    if (inspectorTab === 'composer') return composerEditor(c, composerDraft?.value || s);
    const dis=editable(c)?'':'disabled',attr=k=>`data-step-field="${k}" ${dis}`;
    if (['Wait','Action'].includes(s.channel)) {
      const readiness=inspectorSection('Readiness checks','','check',btn('All campaign checks','start-checks'));
      return composerEditor(c,s).replace('</div><footer class="cp-inspector-footer">',readiness+'</div><footer class="cp-inspector-footer">');
    }
    if(['Email','LinkedIn'].includes(s.channel)){
      const linkedin=s.channel==='LinkedIn',connection=linkedin&&(s.options.type||'Connection request')==='Connection request';
      const ui={E,icon,input,select,checkbox,btn,disabled:!editable(c),linkedinSeats:channelControls().getState().seats,inlineLinkedIn:linkedin,separateOptions:linkedin};
      const content=window.CampaignsP1Composer.render(c,s,ui);
      const hasMessage=s.channel==='Email'||(connection?(s.options.connectionNote??!!s.body?.trim()):['Message','InMail','Voice note'].includes(s.options.type));
      const title=connection?'Connection note':'Edit message';
      const message=hasMessage
        ? `<details class="cp-inspector-disclosure cp-message-disclosure"><summary data-detail-key="${title}">${icon('edit')}<strong>${title}</strong>${icon('chevR','ic cp-disclosure-chevron')}</summary><div class="cp-message-disclosure-body">${content}</div></details>`
        : connection?'':content;
      const action=linkedin?window.CampaignsP1Composer.renderLinkedInAction(s,ui):'';
      const options=linkedin?window.CampaignsP1Composer.renderStepOptions(c,s,ui):'';
      const footer=(s.channel==='Email'?btn('Delete step','remove-step','ghost',`data-id="${s.id}" ${canRequestEdit(c)?'':'disabled'}`):'')+btn('Done','close-editor','primary');
      const ready=!!s.body?.trim()&&!!s.subject?.trim();
      const mailboxes=db.mailboxes.filter(m=>c.settings.pool.includes(m.id)&&m.status==='Healthy');
      const readiness=s.channel==='Email'?inspectorSection('Readiness checks',ready?'Content added':'Needs attention',ready?'check':'circle-alert',
        inspectorCheck(!!s.body?.trim(),s.body?.trim()?'Message content is ready.':'Add message content before launch.')+
        inspectorCheck(!!s.subject?.trim(),s.subject?.trim()?'Subject is ready.':'Add an email subject.')+
        inspectorCheck(mailboxes.length>0,`${mailboxes.length} healthy ${mailboxes.length===1?'mailbox':'mailboxes'} in the sender pool.`)+btn('All campaign checks','start-checks'),ready?'green':'red'):'';
      return inspectorShell(s.name,input('Step name',s.name,attr('name'))+stepTiming(c,s)+action+message+options+readiness,footer,stepIdentity(c,s));
    }
    const pool=db.mailboxes.filter(m=>c.settings.pool.includes(m.id)&&m.status==='Healthy');
    const sender=s.channel==='Email'?pool.map(m=>m.email).join(', ')||'No healthy mailbox selected':s.channel==='LinkedIn'?c.settings.linkedinSeats.join(', ')||'No LinkedIn seats selected':c.settings.phone;
    const linkedInControls=s.channel==='LinkedIn'&&!window.CampaignsP1Composer?.supports(s)
      ? `<section class="cp-linkedin-step"><div class="cp-linkedin-step-heading"><span aria-hidden="true">${icon('li')}</span><div><h3>LinkedIn action</h3><p>Choose what this step does.</p></div></div>
          ${select('Action',s.options.type,['Connection request','Message','InMail','Voice note'],`data-step-option="type" ${dis}`)}
          ${select('Warm up first',s.options.warmup,['Nothing','View profile','Like a post','Comment'],`data-step-option="warmup" ${dis}`)}
          ${checkbox('Skip if already connected',s.options.skipConnected,`data-step-option="skipConnected" ${dis}`)}
          ${checkbox('Advance when the connection is accepted',s.options.advanceOnAccept,`data-step-option="advanceOnAccept" ${dis}`)}
        </section>`
      : '';
    const content = {
      Email:['Message',s.subject || 'Add a subject and message','Edit message'],
      LinkedIn:['Action',s.options.type || 'Connection request','Edit message'],
      Call:['Call brief',s.options.callMode || 'Live Assist','Edit call'],
      Task:['Task details',`${s.options.taskType || 'To-do'} · ${s.options.assignee || 'You'}`,'Edit task'],
    }[s.channel] || ['Message',s.body?.trim() || 'Add a message','Edit message'];
    const hasMessage=!M.channelNeedsMessage(s)||!!s.body?.trim();
    const hasSubject=s.channel!=='Email'||!!s.subject?.trim();
    const scheduleTitle=readableTime(c.settings.start)+' – '+readableTime(c.settings.end);
    const main=`<section class="cp-step-primary"><div class="cp-step-primary-heading"><h3>${content[0]}</h3>${btn(content[2],'open-composer','ghost')}</div>
      <p class="cp-step-content-preview">${E(content[1])}</p>
      ${!hasMessage||!hasSubject?`<p class="cp-step-missing">${icon('alert')}${!hasMessage?'Message content needed':'Subject needed'}</p>`:''}
      </section>`;
    const options=inspectorSection('Step options','','settings',select('If they reply',s.options.reply,['Stop everything','Ignore auto-replies'],`data-step-option="reply" ${dis}`));
    const contentReady=hasMessage&&hasSubject;
    const readiness=inspectorSection('Readiness checks',contentReady?'Content added':'Needs attention',contentReady?'check':'circle-alert',
      inspectorCheck(hasMessage,hasMessage?(!M.channelNeedsMessage(s)?'Step configuration is ready.':'Message content is ready.'):'Add message content before launch.')+
      (s.channel==='Email'?inspectorCheck(hasSubject,hasSubject?'Subject is ready.':'Add an email subject.')+
        inspectorCheck(pool.length>0,`${pool.length} healthy ${pool.length===1?'mailbox':'mailboxes'} in the sender pool.`):'')+
      btn('All campaign checks','start-checks'),contentReady?'green':'red');
    const footer=btn('Delete step','remove-step','ghost',`data-id="${s.id}" ${canRequestEdit(c)?'':'disabled'}`)+btn('Done','close-editor','primary');
    return inspectorShell(s.name,input('Step name',s.name,attr('name'))+main+(s.channel==='Email'?btn(icon('sparkle')+' Write with AI','write-with-ai','ghost',dis):'')+linkedInControls+stepTiming(c,s)+`<div class="cp-inspector-sections">${options}${readiness}</div>`,footer,stepIdentity(c,s));
  }
  function callPanelPeople(c){
    const rules=channelControls().getState(),eligible=new Set(M.eligible(c,audience(c)).map(p=>p.id));
    return audience(c).map(p=>{const restriction=callRestriction(p,rules);return {...p,restriction:restriction==='dnc'||eligible.has(p.id)?restriction:'excluded'};});
  }
  function callPanelRules(){const rules=channelControls().getState();rules.publishedAgentRecords=(db.dialerAgents||window.SproutsDialerModel.defaultAgents()).filter(a=>a.published);rules.publishedAgents=rules.publishedAgentRecords.map(a=>a.name+' · v'+a.version);return rules;}
  function inlineCallInspector(c,s){
    let stored;try{stored=JSON.parse(localStorage.getItem('calling-studio.v1.'+key+':'+c.id+':'+s.id));}catch{}
    return window.SproutsCallPanel.render({campaign:c,step:s,people:callPanelPeople(c),rules:callPanelRules(),legacy:stored?.auto,
      editable:editable(c),sampleChecks:true,E,icon,avatar:ava,visualIcon:stepPickerIcon,savantIcon:()=>savantOrbMarkup('orb sm'),identity:stepSymbol('Call',icon('phone')),label:flowLabels(c).get(s.id),
      nameField:input('Step name',s.name,`data-step-field="name" ${editable(c)?'':'disabled'}`),timing:stepTiming(c,s),
      checks:()=>currentChecks(c),notify,refresh:render,
      persist(state){
        if(!editable(c)||storageBlocked)return false;
        s.options.callPanel=state;s.options.callMode=state.mode;s.options.callFrom=state.mode==='Autopilot'?state.from:state.liveFrom;
        if(state.mode==='Autopilot')s.body=window.SproutsCallPanel.campaignBody(state.brief);
        c.updated=new Date().toISOString();
        return save();
      },
      launch:()=>launch(c,{step:s.id,ack:true,mode:'now',openDialer:s.options.callPanel?.mode==='Live Assist'}),
      syncStudio(state){
        const cacheKey='calling-studio.v1.'+key+':'+c.id+':'+s.id;
        try{
          const stored=JSON.parse(localStorage.getItem(cacheKey))||{};
          if(state.mode==='Autopilot')stored.auto={...stored.auto,saved:true,prompt:state.brief,from:state.from,calendar:state.calendar,voice:stored.auto?.voice||'Samantha',phase:'ready',
            decisions:state.decisions,routedIds:window.SproutsCallPanel.effectivePeople(state,callPanelPeople(c)).filter(p=>p.restriction==='region'&&state.countryAction==='live').map(p=>String(p.id))};
          stored.number=state.liveFrom;
          localStorage.setItem(cacheKey,JSON.stringify(stored));return true;
        }catch{notify('Call settings could not be saved. Try again.');return false;}
      }
    });
  }
  function hasTextDraft(c) {
    return (textDraft!==null&&textDraft.trim()!==M.flowText(c.steps).trim())||(textPurposeDraft!==null&&textPurposeDraft.trim()!==c.goal);
  }
  function briefSections(c) {
    const rules=[['stopReply','A contact replies'],['stopAccount','Someone at the account replies'],['stopMeeting','A meeting is booked'],['stopBounce','An email bounces'],['stopOpen','An email is opened'],['stopClick','A link is clicked']].filter(([key])=>c.settings[key]).map(([,label])=>label);
    const tools=[...new Set(c.steps.filter(s=>!['Wait','Condition'].includes(s.channel)).map(s=>s.channel==='Action'?s.action:s.channel))];
    const sequence=c.steps.filter(step=>!step.branchOf);
    return [
      ['Purpose',[c.goal||'Add a goal for this campaign.']],
      ['When not to act',[...rules.map(rule=>'Stop when '+rule.charAt(0).toLowerCase()+rule.slice(1)+'.'),...(c.settings.verify?['Skip addresses that fail verification.']:[]),'Do not contact opted-out or suppressed contacts.',...(c.settings.suppression.trim()?['Also suppress: '+c.settings.suppression.trim().split('\n').join('; ')]:[])]],
      ['Steps',sequence.length?M.flowText(sequence).split('\n').map((line,index)=>{
        const step=sequence[index];
        if(step.channel!=='Condition')return line;
        const branches=[['yes','If'],['no','Else']].map(([path,label])=>{
          const action=c.steps.find(child=>child.branchOf===step.id&&child.branchPath===path);
          const destination=routeOptions(c,index).find(option=>Array.isArray(option)?option[0]===step[path]:option===step[path]);
          return `${label}: ${action?action.name+' → ':''}${Array.isArray(destination)?destination[1]:destination||'Choose a destination'}`;
        });
        return line+' · '+branches.join(' · ');
      }):['No steps yet.']],
      ['Tools',tools.length?tools:['No channel steps configured.']],
      ['Uses skills',[...new Set(c.steps.filter(s=>!['Wait','Condition','Action'].includes(s.channel)).map(s=>s.mode==='AI per contact'?'Personalized message drafting':s.mode==='Message parts'?'Reusable message parts':'Shared message template'))]],
      ['Output',['Contact message drafts.','Campaign and contact status.',...(c.steps.length?['Activity and results when delivery data is available.']:[])]],
      ['Delivery',[c.settings.days.join(', ')+' · '+readableTime(c.settings.start)+' – '+readableTime(c.settings.end)+' · '+c.settings.timezone,c.settings.daily+' new contacts per day · '+c.settings.gap+' minute email spacing',c.settings.pool.length+' sending accounts · '+c.settings.rotation]]
    ];
  }
  function previewCampaign(c) {
    return {...c,goal:textPurposeDraft??c.goal,steps:textDraft===null?c.steps:M.parseFlowText(textDraft,c.steps)};
  }
  function briefMarkdown(c) {
    return '# '+c.name+'\n\n'+briefSections(c).map(([title,lines])=>'## '+title+'\n'+lines.map(line=>title==='Purpose'?line:'- '+line).join('\n')).join('\n\n')+'\n';
  }
  function textView(c) {
    let preview=c;try{preview=previewCampaign(c);}catch(_){}
    const sections=briefSections(preview);
    return `<div class="cp-text-view cp-document-studio"><header class="cp-document-toolbar"><span>${icon('text')}<strong>Campaign brief</strong><span class="cp-muted">${hasTextDraft(c)?'Unsaved changes':'Saved'}</span></span><div class="cp-actions"><div class="seg">${['preview','edit'].map(mode=>`<button data-cp="text-mode" data-value="${mode}" class="${textMode===mode?'on':''}" aria-pressed="${textMode===mode}">${mode==='preview'?'Preview':'Edit'}</button>`).join('')}</div>${btn(icon('copy')+' Copy','copy-brief')}</div></header><div class="cp-document-scroll"><article class="cp-document-page"><header class="cp-document-title"><span class="cp-eyebrow">CAMPAIGN BRIEF · ${c.steps.length} STEPS</span><h2>${E(c.name)}</h2><p>Purpose, sequence and delivery rules</p></header>${textMode==='edit'?`<label class="cp-field cp-document-field">Purpose<textarea id="cpTextPurpose" class="cp-input" ${editable(c)?'':'readonly'}>${E(textPurposeDraft??c.goal)}</textarea></label><label class="cp-field cp-document-field">Sequence<textarea id="cpFlowText" class="cp-input cp-flow-text" aria-label="Campaign text" spellcheck="false" ${editable(c)?'':'readonly'}>${E(textDraft??M.flowText(c.steps))}</textarea></label><p class="cp-muted cp-document-hint">One step per line: name — description @assignee. Keep a step’s name to preserve its message and settings.</p>`:`<div class="cp-brief-preview">${sections.filter(([title])=>['Purpose','Steps'].includes(title)).map(([title,lines])=>`<section><h3>${E(title==='Steps'?'Sequence':title)}</h3>${title==='Purpose'?`<p>${E(lines.join(' '))}</p>`:`<ol>${lines.map(line=>`<li>${E(line.replace(/^\d+\.\s*/,''))}</li>`).join('')}</ol>`}</section>`).join('')}</div>`}<details class="cp-document-rules"><summary>Operating rules & delivery<span>${E(c.settings.days.join(', '))} · ${E(readableTime(c.settings.start))} – ${E(readableTime(c.settings.end))}</span></summary>${sections.filter(([title])=>!['Purpose','Steps'].includes(title)).map(([title,lines])=>`<section><h3>${E(title)}</h3><ul>${lines.map(line=>`<li>${E(line)}</li>`).join('')}</ul></section>`).join('')}</details><p id="cpTextError" class="cp-error" role="alert"></p></article></div>${textMode==='edit'||hasTextDraft(c)?`<footer class="cp-document-footer"><span class="cp-muted">${hasTextDraft(c)?'Changes have not been saved':'Editing campaign brief'}</span><div class="cp-actions">${btn('Cancel','cancel-text')}${btn('Save changes','apply-text','primary',editable(c)?'':'disabled')}</div></footer>`:''}</div>`;
  }
  function applyTextDraft() {
    const c=camp();if(!c||!editable(c))return true;
    if(!hasTextDraft(c)){textDraft=null;textPurposeDraft=null;return true;}
    try{const next=previewCampaign(c);if(JSON.stringify(next.steps)!==JSON.stringify(c.steps)){c.steps=next.steps;invalidate(c);}c.goal=next.goal.trim();touch(c,'Updated campaign brief.');textDraft=null;textPurposeDraft=null;return true;}catch(e){if($('#cpTextError'))$('#cpTextError').textContent=e.message;notify(e.message);return false;}
  }
  function routeOptions(c, index) {
    const following=c.steps.filter(s=>!s.branchOf).slice(index+1);
    return [
      ['Next step', following.length ? 'Next step · '+following[0].name : 'End of journey'],
      'Exit campaign',
      ...following.map((step,offset)=>[step.id, `Step ${index+offset+2} · ${step.name}`])
    ];
  }
  function routeSelect(c, s, index, branch, label, attrs) {
    const options=routeOptions(c,index);
    if(!options.some(option=>(Array.isArray(option)?option[0]:option)===s[branch])) {
      options.unshift([s[branch],'Choose a destination']);
    }
    return select(label,s[branch],options,attrs);
  }
  function conditionTitle(step) {
    if (!step.conditionRules?.length) return step.condition;
    const [first,...remaining]=step.conditionRules;
    const label=M.conditionProperties[first.property]?.label||'Choose a property';
    return remaining.length?`${label} + ${remaining.length} ${remaining.length===1?'rule':'rules'}`:label;
  }
  function conditionNode(s,count) {
    return `<button class="cp-node-summary cp-condition-rule" type="button" data-cp="edit-step" data-id="${E(s.id)}">
      <strong>${E(conditionTitle(s))}</strong><span class="cp-flow-step-meta"><span>${icon('clock')}${s.monitorHours?`Monitor for ${Number(s.monitorHours)} ${Number(s.monitorHours)===1?'hour':'hours'}`:E(waitLabel(s))}</span>${flowCount(count)}</span>
    </button>`;
  }
  let previewConditionId = null;
  function conditionBranches(c,s,index,stepContacts,labels) {
    const recipients=audience(c).filter(p=>contactState(c,p)!=='Excluded');
    const preview=previewConditionId===s.id&&editable(c)?M.previewConditionSplit(c,s,recipients):null;
    const split=preview||M.conditionSplit(c,s,recipients);
    const total=split.yes+split.no, yesRate=total?Math.round(split.yes/total*100):0;
    return `<div class="cp-condition-branches" data-condition-id="${E(s.id)}">${[['yes','Yes'],['no','No']].map(([branch,label])=>{
      const action=c.steps.find(step=>step.branchOf===s.id&&step.branchPath===branch);
      const dis=canRequestEdit(c)?'':'disabled';
      const branchAction=action
        ? `<div class="cp-branch-action" data-branch-action-id="${E(action.id)}">${btn(icon(channelIcon(action))+` <span><strong>${E(action.name)}</strong><small>${E(labels.get(action.id))} · ${E(waitLabel(action))}</small></span>`,'edit-step','ghost',`data-id="${E(action.id)}"`)}${tiny('trash','Remove '+label+' branch step','remove-step',`data-id="${E(action.id)}" ${dis}`)}</div>`
        : btn(icon('plus')+' Add step','branch-add','ghost',`data-id="${E(s.id)}" data-branch="${branch}" aria-label="Add step to ${label} branch" aria-haspopup="dialog" aria-expanded="false" ${dis}`);
      return `<section class="cp-branch-node" data-branch="${branch}" aria-label="${label} branch">
        <div class="cp-branch-heading"><strong>${label}</strong><span>${branch==='yes'?'Conditions met':'Conditions not met'}</span></div>
        <div class="cp-branch-count" aria-label="${preview?'Preview':'Recorded'} branch count">${icon('users')}<span>${split[branch]} (${total?(branch==='yes'?yesRate:100-yesRate):0}%)</span><small>${preview?'Preview':total?'Evaluated':'No data yet'}</small></div>
        ${branchAction}
        ${action&&stepContacts.get(action.id)?flowCount(stepContacts.get(action.id)):''}
        ${routeSelect(c,s,index,branch,`Continue after ${label}`,`data-route-condition="${E(s.id)}" data-route-branch="${branch}" ${editable(c)?'':'disabled'}`)}
      </section>`;
    }).join('')}</div>`;
  }
  function stepTiming(c,s) {
    const disabled=editable(c)?'':'disabled',hours=M.stepWaitHours(s),unit=s.waitUnit||(hours>=24&&hours%24===0?'days':'hours');
    return `<div class="cp-inspector-delay cp-step-timing">${select('Timing',hours>0?'wait':'now',[['now','Right away'],['wait','Wait after previous…']],`data-step-timing ${disabled}`)}${hours>0?`<div class="cp-delay-amount">${input('Wait',unit==='days'?hours/24:hours,`data-step-wait-amount inputmode="numeric" min="1" max="${unit==='days'?90:2160}" step="1" required ${disabled}`,'number')}${select('Unit',unit,[['hours','Hours'],['days','Days']],`data-step-wait-unit ${disabled}`)}</div>`:''}</div>`;
  }

  function ruleValue(c,rule,attrs) {
    const meta=M.conditionProperties[rule.property];
    if (meta?.type==='boolean') return select('Value',rule.value,[['true','Yes'],['false','No']],attrs);
    if (meta?.type==='choice') return select('Value',rule.value,meta.values,attrs);
    if (meta?.type==='step') return select('Value',rule.value,[['','Choose step'],...c.steps.map(step=>[step.id,step.name])],attrs);
    const date=meta?.type==='date';
    return input('Value',rule.value,attrs+(date?' placeholder="YYYY-MM-DD"':''),meta?.type==='number'?'number':'text');
  }
  function conditionRows(c,s,dis) {
    return s.conditionRules.map((rule,i)=>{
      const attrs=key=>`data-condition-row="${i}" data-condition-field="${key}" ${dis}`;
      const choices=Object.entries(M.conditionProperties).map(([key,property])=>[key,property.label]);
      return `<div class="cp-condition-row" role="group" aria-label="Condition ${i+1}">
        ${select('Property',rule.property,choices,attrs('property'))}
        ${select('Operator',rule.operator,M.conditionOperators(rule.property),attrs('operator'))}
        <div class="cp-condition-value">${ruleValue(c,rule,attrs('value'))}${tiny('trash',`Remove condition ${i+1}`,'condition-remove',`data-value="${i}" ${i===0&&s.conditionRules.length===1?'disabled':dis}`)}</div>
      </div>`;
    }).join('');
  }
  function conditionInspector(c,s) {
    const index=c.steps.filter(step=>!step.branchOf).indexOf(s), dis=editable(c)?'':'disabled';
    const field=key=>`data-step-field="${key}" ${dis}`;
    const routes=inspectorSection('Branch destinations','','route',
      routeSelect(c,s,index,'yes','Yes destination',field('yes'))+routeSelect(c,s,index,'no','No destination',field('no')));
    const options='';
    const recipients=audience(c).filter(p=>contactState(c,p)!=='Excluded');
    const preview=previewConditionId===s.id?M.previewConditionSplit(c,s,recipients):null;
    const previewStatus=preview?`Preview · ${preview.yes+preview.no} evaluated${preview.pending?` · ${preview.pending} awaiting data`:''}`:'';
    const rows=s.conditionRules
      ? `<div class="cp-condition-rows">${conditionRows(c,s,dis)}</div><div class="cp-actions">${btn(icon('plus')+' Add condition','condition-add','ghost',dis)}${btn('Preview split','condition-preview','ghost',dis)}</div>
         <p class="cp-muted cp-condition-preview" role="status">${E(previewStatus)}</p>${input('Monitor for (hours)',s.monitorHours,field('monitorHours')+' min="1" max="2160" step="1" required','number')}`
      : select('Condition',s.condition,M.conditions,field('condition'))+(!dis?btn('Use condition rows','condition-upgrade'): '');
    const content=`<section class="cp-step-primary cp-condition-config"><div class="cp-step-primary-heading"><h3>Rules</h3></div>
      <p class="cp-sub">Send contacts to Yes when every rule matches.</p>${rows}</section>`;
    return inspectorShell(s.name,input('Step name',s.name,field('name'))+stepTiming(c,s)+content+`<div class="cp-inspector-sections">${routes}${options}</div>`,btn('Delete step','remove-step','ghost',`data-id="${s.id}" ${editable(c)?'':'disabled'}`)+btn('Done','close-editor','primary'),stepIdentity(c,s));
  }
  function composerEditor(c, s) {
    const module=window.CampaignsP1Composer, readOnly=!editable(c);
    if(inspectorTab==='composer'&&module?.supports(s)) {
      const body=module.render(c,s,{E,icon,input,select,checkbox,btn,disabled:readOnly,linkedinSeats:channelControls()?.getState().seats});
      const footer=btn('Cancel','cancel-composer')+btn('Save changes','save-composer','primary',readOnly?'disabled':'');
      const back=`<button type="button" class="cp-icon cp-composer-back" data-cp="inspector-tab" data-value="configure" aria-label="Back to step settings" title="Back to step settings">${lucideIcon('arrow-left','<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>')}</button>`;
      const title={Task:'Edit task',Call:'Edit call',LinkedIn:'Edit message',Email:'Edit message',SMS:'Edit SMS',WhatsApp:'Edit WhatsApp message'}[s.channel]||'Edit message';
      return inspectorShell(title,input('Step name',s.name,`data-step-field="name" ${readOnly?'disabled':''}`)+body,footer,stepIdentity(c,s,back));
    }
    const dis = editable(c) ? '' : 'disabled',
      stepAttr = k => `data-step-field="${k}" ${dis}`,
      optAttr = k => `data-step-option="${k}" ${dis}`;
    let idx = c.steps.findIndex(x=>x.id===s.id),
      message = !['Wait', 'Condition', 'Action'].includes(s.channel),
      options = '';
    if (s.channel === 'Email') options = select('Thread', s.options.thread, ['New thread', 'Reply in thread'], optAttr('thread')) + checkbox('A/B test variants (50/50)', s.options.ab, optAttr('ab')) + (s.options.ab ? `<label class="cp-field">Variant B<textarea class="cp-input" ${stepAttr('variant')}>${E(s.variant)}</textarea></label>` : '') + checkbox('Plain text for this step', s.options.plain, optAttr('plain'));
    if (s.channel === 'LinkedIn') options = select('Type', s.options.type, ['Connection request', 'Message', 'InMail', 'Voice note'], optAttr('type')) + select('Warm up first', s.options.warmup, ['Nothing', 'View profile', 'Like a post', 'Comment'], optAttr('warmup')) + checkbox('Skip if already connected', s.options.skipConnected, optAttr('skipConnected')) + checkbox('Acceptance advances sequence', s.options.advanceOnAccept, optAttr('advanceOnAccept'));
    if (s.channel === 'Call') options = select('Call mode', ['AI agent','Autopilot'].includes(s.options.callMode)?'Autopilot':'Live Assist', ['Live Assist','Autopilot'], optAttr('callMode'));
    if (s.channel === 'WhatsApp') options = select('Message', s.options.template, ['Approved template', 'Free text'], optAttr('template')) + checkbox('Only opted-in contacts', s.options.optIn, optAttr('optIn')) + checkbox('Attach one-pager', s.options.media, optAttr('media')) + '<p class="cp-muted">Free text requires an inbound conversation. Template approval and consent need real channel integration.</p>';
    if (s.channel === 'SMS') options = select('Number', s.options.number, ['Local presence', 'Fixed business number'], optAttr('number')) + checkbox('STOP opts out on every channel', s.options.stop, optAttr('stop'));
return `<aside class="cp-editor" aria-label="Step editor"><header class="cp-editor-head">
      ${inspectorTab === 'composer' ? `<button type="button" class="cp-icon cp-composer-back" data-cp="inspector-tab" data-value="configure" aria-label="Back to step settings" title="Back to step settings">${lucideIcon('arrow-left','<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>')}</button>
        <div class="cp-grow cp-composer-heading"><h2>${s.channel === 'Call' ? 'Edit call brief' : 'Edit message'}</h2><span class="cp-muted">Step ${idx+1} of ${c.steps.length} · ${E(s.channel)}</span></div>`
        : `<h2 class="cp-grow">Step ${idx+1} of ${c.steps.length} · ${E(s.channel)}</h2>`}
      ${tiny('x', 'Close step editor', 'close-editor')}
    </header><div class="cp-editor-body">${message?'':input('Step name', s.name, stepAttr('name'))+stepTiming(c,s)}${s.channel === 'Action' ? select('Action', s.action, ['Notify account owner', 'Manual task', 'Savant instruction', 'Move to another campaign'], stepAttr('action')) + (s.action === 'Move to another campaign' ? select('Destination campaign', s.target, [['', 'Choose a campaign'], ...db.campaigns.filter(x => x.id !== c.id && !x.archived).map(x => [x.id, x.name])], stepAttr('target')) : '') + select('Assignee', s.assignee, ['Savant', 'You', 'SDR pod', 'Unassigned'], stepAttr('assignee')) + `<label class="cp-field">Instructions<textarea class="cp-input" ${stepAttr('body')}>${E(s.body)}</textarea></label>` : message ? `${select('Message mode', s.mode, ['AI per contact', 'Message parts', ['Shared','Shared template']], stepAttr('mode'))}${s.mode==='Message parts'?`<details open><summary>Message parts</summary><div class="cp-stack">${[['opener','Opener'],['why_now','Why now'],['proof','Proof'],['ask','Ask']].map(([key,label])=>`<label class="cp-field">${label}<textarea class="cp-input" data-step-part="${key}" ${dis}>${E(s.parts?.[key]||'')}</textarea></label>`).join('')}${btn('Use parts in message','use-message-parts','ghost',dis)}</div></details>`:''}${s.mode==='AI per contact'?`<details><summary>Writing guidance</summary><div class="cp-stack"><div class="cp-fields">${select('Tone',s.options.tone||c.settings.voice,['Professional','Conversational','Concise'],optAttr('tone'))}${select('Length',s.options.length||'Short',['Short','Medium','Detailed'],optAttr('length'))}${select('Angle',s.options.angle||'Relevant question',['Relevant question','Useful insight','Proof point'],optAttr('angle'))}${select('Call to action',s.options.cta||'Start a conversation',['Start a conversation','Book a meeting','Share a resource'],optAttr('cta'))}</div>${select('Personalize from',s.options.signal||'Account activity',['Account activity','Role change','Hiring','Funding'],optAttr('signal'))}</div></details>`:''}${s.channel === 'Email' ? input('Subject', s.subject, stepAttr('subject')) : ''}${s.channel === 'Email' ? window.SproutsCampaignSignature.renderMessage(s,!editable(c),{E,icon,select}) : `<label class="cp-field">${s.channel === 'Call' ? 'Call brief' : 'Message'}<textarea id="cpStepBody" class="cp-input" ${stepAttr('body')}>${E(s.body)}</textarea></label>`}<div class="cp-actions">${btn('Generate draft', 'generate', 'ghost', dis)}${btn('Preview', 'preview-step')}</div><details><summary>Variables & fallback values</summary><div class="cp-actions" style="margin-top:12px">${['{first|there}', '{company|your team}', '{signal|your recent activity}', '{opener}', '{why_now}', '{proof}', '{ask}', '{signature}'].map(v => btn(E(v), 'variable', 'ghost', `data-value="${E(v)}" ${dis}`)).join('')}</div></details><details><summary>${E(s.channel)} settings</summary><div class="cp-stack">${options}${select('On reply', s.options.reply, ['Stop everything', 'Ignore auto-replies'], optAttr('reply'))}</div></details>` : '<p class="cp-muted">This step delays progress without sending a message.</p>'}<span class="cp-muted">${editable(c) ? (composerDraft?'Review your changes before saving.':'Changes save automatically.') : 'Pause the campaign to edit this step.'}</span></div><footer class="cp-inspector-footer">${composerDraft?btn('Cancel','cancel-composer')+btn('Save changes','save-composer','primary',dis):btn('Done','close-editor','primary')}</footer></aside>`;
  }
  function contactState(c,p){
    const state=c.contactStates?.[p.id];
    if(state&&state!=='Waiting approval')return state;
    if(!M.eligible(c,[p]).length)return 'Excluded';
    if(c.steps.length&&c.steps.every(step=>['Call','Wait','Condition','Action','Task'].includes(step.channel)))return c.status==='Running'?'Active':c.status==='Paused'?'Paused':'Ready';
    const position=c.steps.findIndex(step=>step.id===c.contactPositions?.[p.id]);
    if(position>0||Object.values(c.dialerRecords||{}).some(record=>String(record.person)===String(p.id))||Object.keys(c.peopleActivity?.[p.id]||{}).length)return c.status==='Running'?'Active':c.status==='Paused'?'Paused':'Ready';
    if(!campaignContactHasMessages(c,p))return 'No drafts';
    return c.status==='Running'?'Active':'Ready';
  }
  const campaignMessageSteps = c => c.steps.filter(M.stepAuthorsMessage);
  function draftMailbox(c, person, recipientIds) {
    const id = M.senderForContact(c,person,db.mailboxes,recipientIds);
    return db.mailboxes.find(mailbox=>mailbox.id===id);
  }
  const campaignContactMessageCount = (c,p) => campaignMessageSteps(c).filter(s=>
    c.messages?.[p.id]?.[s.id]?.trim() || (s.options.ab && c.messageVariants?.[p.id]?.[s.id]?.trim())
  ).length;
  const campaignContactHasMessages = (c,p) => campaignContactMessageCount(c,p)>0;
  const contactsNeedingDrafts = c => M.eligible(c,audience(c)).filter(p=>!campaignContactHasMessages(c,p));
  function campaignContactMessageAction(c,p){
    const count=campaignContactMessageCount(c,p);
    return window.ProspectMessageLibrary.messageButton(p,count,`data-cp="${count?'contact-view-messages':'contact-generate-messages'}" data-id="${p.id}" ${!count&&(c.archived||c.status==='Completed'||!campaignMessageSteps(c).length)?'disabled':''}`);
  }
  const selectedMessageIds = c => messageContactScope?.campaign===c.id ? messageContactScope.ids : [];
  function campaignContactMessageSelection(action,ids){
    const c=camp();
    if(!c)return;
    const rows=audience(c).filter(p=>ids.includes(p.id));
    let targets=rows.filter(p=>campaignContactHasMessages(c,p)===(action==='view'));
    closePop();
    if(!targets.length)return;
    campaignEnrichmentOpen=false;
    if(action==='generate'){
      if(c.archived||c.status==='Completed')return;
      const steps=campaignMessageSteps(c).filter(s=>s.body?.trim());
      if(!steps.length){notify('Add message copy to a sequence step before generating drafts.');return;}
      c.messages ||= {};c.subjects ||= {};c.messageVariants ||= {};
      const recipientIds = audience(c).map(person=>person.id);
      const usesEmail = steps.some(step=>step.channel==='Email');
      for(const p of targets){
        const mailbox = usesEmail ? draftMailbox(c,p,recipientIds) : undefined;
        if (mailbox) (c.senders ||= {})[p.id] = mailbox.id;
        const messages=c.messages[p.id] ||= {},subjects=c.subjects[p.id] ||= {};
        for(const s of steps){
          if(!messages[s.id]?.trim())messages[s.id]=M.draftBody(s.body,p,c,s,mailbox);
          if(s.channel==='Email'&&!subjects[s.id]?.trim())subjects[s.id]=M.personalize(s.subject,p,c,s,mailbox);
          if(s.options.ab&&s.variant?.trim()){
            const variants=c.messageVariants[p.id] ||= {};
            if(!variants[s.id]?.trim())variants[s.id]=M.draftBody(s.variant,p,c,s,mailbox);
          }
        }
      }
      targets=targets.filter(p=>campaignContactHasMessages(c,p));
      if(!targets.length){notify('No drafts were generated. Check the message copy in Flow.');return;}
      touch(c,`Drafts generated for ${targets.length} contact${targets.length===1?'':'s'}.`);
    }
    messageContactScope={campaign:c.id,ids:targets.map(p=>p.id)};
    messageScope='Selected';messageSearch='';messageSegment='all';messagePersonId=targets[0].id;
    messageStepId=campaignMessageSteps(c).find(s=>c.messages?.[messagePersonId]?.[s.id]?.trim()||c.messageVariants?.[messagePersonId]?.[s.id]?.trim())?.id||null;
    messageVariantStepId=messageStepId&&!c.messages?.[messagePersonId]?.[messageStepId]?.trim()&&c.messageVariants?.[messagePersonId]?.[messageStepId]?.trim()?messageStepId:null;
    audienceSelection.clear();tab='messages';stepId=null;render();
    $('.cp-contact-message-heading button')?.focus({preventScroll:true});
    if(action==='generate')notify(`Drafts ready for ${targets.length} contact${targets.length===1?'':'s'}.`);
  }
  function contactActions(el,id){
    const c=camp(),p=people().find(p=>p.id===Number(id));if(!p)return;
    const state=contactState(c,p),locked=c.archived||c.status==='Completed';
    const item=(label,action)=>`<button class="pop-item" role="menuitem" data-cp="${action}" data-id="${p.id}" ${locked?'disabled':''}>${label}</button>`;
    popover(el,`<div role="menu" aria-label="Contact actions">${item('View journey','journey')}${item(state==='Paused'?'Resume contact':'Pause contact',state==='Paused'?'contact-resume':'contact-pause')}${item('Skip remaining steps','contact-skip')}<div class="pop-sep"></div>${item('Remove from campaign','contact-remove')}</div>`,220);
    const menu=document.querySelector('#popRoot .pop');if(!menu)return;menu.classList.add('pai-component-menu');menu.addEventListener('click',click);
    menu.addEventListener('keydown',e=>{const items=[...menu.querySelectorAll('button:not(:disabled)')],i=items.indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePop();el.focus();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:items.length-1))%items.length]?.focus();}});menu.querySelector('button')?.focus();
  }
  const fieldLookups = new Set();
  function sampleContactResult(p,field,attempt=1){
    // Explicit deterministic prototype fixtures, never a provider fallback.
    const explicit=p.enrichmentSample?.[field];
    const outcome=explicit||(p.id===37&&field==='email'?'not-found':p.id===41&&field==='phone'?'error':'available');
    if(outcome==='not-found')return {status:'not-found'};
    if(outcome==='error'&&attempt===1)return {status:'error'};
    const slug=value=>String(value||'contact').toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'');
    const hash=[...String(p.id)].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
    return {status:'available',value:field==='email'?`${slug(p.name)}@${slug(p.company||'sample')}.example`:`+1 (202) 555-01${String(hash%100).padStart(2,'0')}`,verified:true,sample:true};
  }
  function contactField(p,field){
    const result=db.contactEnrichment?.[p.id],value=(field==='email'?usableEmail(p.email):usablePhone(p.phone))?p[field]:'';
    const state={value,loading:fieldLookups.has(key+':'+p.id+':'+field),notFound:result?.demoVersion===1&&result?.fields?.[field]==='not-found',error:result?.fields?.[field]==='error',sample:!!(result?.samples?.[field]||p.sampleFields?.[field]),action:`data-cp="enrich-field" data-id="${p.id}" data-value="${field}"`,copyAction:`data-cp="copy-contact-field" data-id="${p.id}" data-value="${field}"`};
    return prospectContactFieldMarkup(p,field,true,state);
  }
  function enrichField(id,field){
    if(!['email','phone'].includes(field))return;
    const person=people().find(p=>p.id===id);if(!person)return;
    const store=db,storeKey=key,token=key+':'+id+':'+field;
    if(fieldLookups.has(token))return;
    fieldLookups.add(token);
    const hadFocus=document.activeElement?.matches(`[data-cp="enrich-field"][data-id="${id}"][data-value="${field}"]`);
    const selector=`[data-contact-field="${field}"][data-person="${id}"]`;
    const focusedCell=hadFocus?document.activeElement.closest(selector):null;
    const updateCells=(record,loading)=>{
      root?.querySelectorAll(selector).forEach(cell=>{
        cell.innerHTML=cell.matches('td[data-audience-column]')?`<div class="cp-people-contact-value">${field==='email'?audienceEmailCell(camp(),record):contactField(record,field)}</div>`:contactField(record,field);
        if(loading)cell.setAttribute('aria-busy','true');else cell.removeAttribute('aria-busy');
      });
    };
    updateCells(person,true);
    if(focusedCell)focusedCell.focus({preventScroll:true});
    setTimeout(()=>{
      const records=[...(typeof CONTACTS!=='undefined'?CONTACTS:[]),...store.campaigns.flatMap(c=>c.sourcePeople||[])];
      const valid=value=>field==='email'?usableEmail(value):usablePhone(value);
      const existing=store.contactEnrichment?.[id]?.values?.[field];
      const found=valid(person[field])?{[field]:person[field],verified:person.verified}:valid(existing)?{[field]:existing,verified:store.contactEnrichment[id].values.verified}:records.find(p=>p.id===id&&valid(p[field]));
      store.contactEnrichment ||= {};const result=store.contactEnrichment[id] ||= {values:{}};result.fields ||= {};result.attempts ||= {};result.samples ||= {};
      const attempt=result.attempts[field]=(result.attempts[field]||0)+1;
      const fixture=found?{status:'available',value:found[field],verified:!!found.verified,sample:!!(result.samples[field]||person.sampleFields?.[field])}:sampleContactResult(person,field,attempt);
      result.fields[field]=fixture.status;result.demoVersion=1;result.updated=new Date().toISOString();result.source=fixture.sample?'demo-fixture':'local-record';
      if(fixture.status==='available'){result.values[field]=fixture.value;result.samples[field]=!!fixture.sample;if(field==='email'){result.values.verified=fixture.verified;result.values.emailStatus=fixture.verified?'verified':'unverified';}
      }
      fieldLookups.delete(token);
      // Persist only to the originating workspace, even if navigation happened during lookup.
      if(key===storeKey&&db===store){
        save();
        const record=people().find(p=>p.id===id)||person;
        if(root?.isConnected&&!$('#cpDialog')?.open&&tab==='audience'){
          const restoreFocus=document.activeElement===focusedCell;
          render();
          if(restoreFocus)(root.querySelector(selector)?.querySelector('[data-cp]')||root.querySelector(selector))?.focus({preventScroll:true});
        }else{
          updateCells(record,false);
          const detail=$('#cpDialog[open].cp-contact-dialog');
          if(detail?.querySelector(`[data-campaign-journey-person="${id}"]`)){
            const campaign=camp();
            const state=contactState(campaign,record);
            detail.querySelector('.cp-journey-status').innerHTML=status(state);
            releasePeopleAudio(detail);
            detail.querySelector('.cp-journey-body').innerHTML=profileJourneyBody(campaign,record,state);
            attachPeopleRecordings(detail,campaign,record);
            if(tab==='audience')detail.dataset.refreshContactAfterClose='true';
          }
          if(focusedCell&&document.activeElement===focusedCell)focusedCell.querySelector('[data-cp]')?.focus({preventScroll:true});
        }
      }
      else try{localStorage.setItem(storeKey,JSON.stringify(store));}catch{}
    },450);
  }
  function profileContactFields(p){
    return [['email','Work email','mail'],['phone','Phone number','phone']].map(([field,label,glyph])=>
      `<div class="cp-profile-field">
        <dt>${icon(glyph)}<span>${label}</span></dt>
        <dd data-contact-field="${field}" data-person="${p.id}" tabindex="-1" ${fieldLookups.has(key+':'+p.id+':'+field)?'aria-busy="true"':''}>${contactField(p,field)}</dd>
      </div>`
    ).join('');
  }
  const peopleCallCache=new Map();
  let peopleAudioRevision=0,peopleAudioUrls=[],peopleAudioCleanup=null;
  function campaignPeopleCalls(c){
    if(peopleCallCache.has(c.id))return peopleCallCache.get(c.id);
    const records=[];
    for(const step of c.steps.filter(step=>step.channel==='Call')){
      let saved={};
      try{saved=JSON.parse(localStorage.getItem('calling-studio.v1.'+key+':'+c.id+':'+step.id))||{};}catch{}
      const rows=window.SproutsAutopilot.records(c,step.id,saved);
      records.push(...rows.map(record=>({...record,step:step.id,person:String(record.person??record.id)})));
    }
    peopleCallCache.set(c.id,records);return records;
  }
  function replyAssignment(c,p){
    for(const step of c.steps){const replies=(c.peopleActivity?.[p.id]?.[step.id]||[]).filter(event=>event.type==='replied'||event.direction==='inbound');if(replies.length)window.SproutsReplyStatuses.ensure(p,step.channel,c.id,replies.at(-1).body);}
    return window.SproutsReplyStatuses.assignment(p);
  }
  window.addEventListener('sprouts-reply-status-update',()=>{if(root?.isConnected)render();});
  function peopleJourney(c,p){return window.SproutsCampaignPeople.journey(c,p,{calls:campaignPeopleCalls(c),state:contactState(c,p),personalize:M.personalize});}
  function peopleActivityPill(row){
    if(!row)return '<span class="cp-sub">Not started</span>';
    const label=String(row.label).trim().toLowerCase();
    const glyph=({sent:'send','request sent':'send',invited:'send',opened:'eye',delivered:'mail',received:'message',replied:'message',
      connected:'link',accepted:'link','connection accepted':'link',failed:'warning',bounced:'warning',
      'draft ready':'edit',paused:'pause',excluded:'minusCircle',skipped:'minusCircle','stopped after reply':'pause',
      'yet to call':'phone','not reached':'minusCircle','next step':'arrowR',waiting:'clock'})[label]||
      (row.event?.direction==='inbound'?'message':row.phase==='done'?'check':row.phase==='current'?'clock':'minusCircle');
    const mark=row.call?window.SproutsCallHistory.outcomeIcon(row.call.outcome||'Called','ch-icon cp-people-outcome-icon'):icon(glyph,'ic xs');
    return `<span class="cp-people-outcome" data-tone="${E(row.tone)}">${mark}${E(row.label)}</span>`;
  }
  function peopleAccountCell(person){
    const brand=E(String(person.company||'').trim().toLowerCase());
    const account=window.SproutsCampaignPeople.companyAccount(person,typeof ACCTS==='undefined'?[]:ACCTS);
    if(account?.logo&&typeof acctAva==='function')return `<span class="co-cell" data-people-company="${brand}">${acctAva(account)}<span class="co-nm">${E(person.company)}</span></span>`;
    if(window.SproutsDialerIdentity)return `<span class="cp-people-account-identity" data-people-company="${brand}">${window.SproutsDialerIdentity.company(person.company)}</span>`;
    return `<span class="co-cell" data-people-company="${brand}"><span class="co-ava">${E(String(person.company||'').slice(0,2).toUpperCase())}</span><span class="co-nm">${E(person.company)}</span></span>`;
  }
  function peopleStepCell(row){
    if(!row)return '—';
    return `<span class="cp-people-current-step">${icon(channelIcon(row.step))}<span>Step ${E(row.number)}</span></span>`;
  }
  function peopleActivityCell(c,p,rows){
    const summary=window.SproutsCampaignPeople.summary(rows),row=audienceStepFilter==='all'?(summary.latest||summary.current):rows.find(item=>item.step.id===audienceStepFilter);
    const specific=audienceStepFilter!=='all';
    const label=specific?(row?.step.channel==='Call'?'View call':row?.step.channel==='Email'?'View email':row?.step.channel==='LinkedIn'?'View LinkedIn activity':'View activity'):row?.label||'View journey';
    const detail=row?.at?window.SproutsCampaignPeople.relative(row.at):specific?(row?.draft?'Draft ready':'No activity yet'):'';
    return `<button type="button" class="cp-people-activity-link" data-cp="journey" data-id="${p.id}" data-step="${E(row?.step.id||'all')}"><span>${E(label)}${detail?`<small>${E(detail)}</small>`:''}</span>${icon('chevR','ic sm')}</button>`;
  }
  const plainPeopleText=text=>String(text||'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(p|div)>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ');
  function peopleMessage(row,p){
    const {step,event,outbound,body,subject,replies}=row;
    const email=step.channel==='Email',connection=step.channel==='LinkedIn'&&/connection|invite/i.test(step.name+' '+step.options?.type);
    const sent=row.events.some(event=>event.type!=='replied'&&event.direction!=='inbound');
    const label=connection?'Connection request':email?(sent?'Sent email':'Email draft'):(sent?'Sent message':'Message draft');
    const message=body?`<div class="cp-people-message"><header><span>${icon(email?'mail':channelIcon(step))}${label}</span>${outbound?.time?`<time title="${E(window.SproutsCampaignPeople.absolute(outbound.time))}">${E(window.SproutsCampaignPeople.relative(outbound.time))}</time>`:''}</header>${email&&subject?`<strong>${E(plainPeopleText(subject))}</strong>`:''}<p>${E(plainPeopleText(body))}</p></div>`:
      `<p class="cp-people-quiet">${connection&&event?'Connection accepted. No message was attached.':row.phase==='done'?'This step is complete. Message content is unavailable.':row.phase==='upcoming'?'This step will begin after the earlier steps finish.':'No message has been sent for this step.'}</p>`;
    const reply=replies.length?replies.map(reply=>`<div class="cp-people-reply"><header>${icon('message')}<strong>Reply from ${E(p.name.split(' ')[0])}</strong>${reply.time?`<time>${E(window.SproutsCampaignPeople.relative(reply.time))}</time>`:''}</header><p>${E(plainPeopleText(reply.body||reply.text||''))}</p></div>`).join(''):sent&&!connection?'<p class="cp-people-quiet cp-people-reply-empty">No reply yet.</p>':'';
    return message+reply;
  }
  function peopleCallEvidence(row,p){
    if(!row.records.length)return `<p class="cp-people-quiet">${row.phase==='current'?'This person is waiting for a call.':row.phase==='upcoming'?'The call is queued after the earlier steps finish.':'No call recording or transcript is available for this step.'}</p>`;
    return [...row.records].sort((a,b)=>new Date(b.time)-new Date(a.time)).map((record,index)=>{
      const source=window.SproutsCampaignPeople.mediaUrl(record.recording||window.SproutsAutopilot.recording(record));
      const hasAudio=!!source||!!record.recordingPlan?.length;
      const account=document.querySelector('#nav .nv-user'),accountPhoto=account?.querySelector('.nv-avatar img');
      let profile;try{profile=window.SproutsProfile?.get?.();}catch{}
      const member=window.SproutsDialerModel?.team.find(person=>person.id===(record.bdrId||'you'));
      const ownCall=!record.bdrId||record.bdrId==='you';
      const caller={...member,name:ownCall?(profile?.name||account?.title||'You'):(member?.fullName||record.bdrName||'Caller'),
        displayName:ownCall?'You':member?.name||record.bdrName||'Caller',
        photo:ownCall?(accountPhoto?.currentSrc||accountPhoto?.src||profile?.avatar||''):member?.photo||''};
      const transcript=record.transcript?window.SproutsCallHistory.transcriptRows(record,{contact:p,agent:{name:record.agentName||'Voice agent'},caller}):'';
      return `<details class="cp-people-call" ${index===0?'open':''}><summary><span>${window.SproutsCallHistory.outcome(record.outcome)}</span><time>${E(window.SproutsCampaignPeople.absolute(record.time))}</time>${icon('chevD','ic sm')}</summary><div class="cp-people-call-body">${hasAudio?`<section class="cp-people-recording"><h4>${icon('mic')}Call recording<span>${E(window.SproutsCallHistory.duration(record.duration))}</span></h4><audio controls preload="metadata" aria-label="Call recording for ${E(p.name)}" ${source?`src="${E(source)}"`:''} data-people-audio="${E(record.key||index)}"></audio></section>`:''}<section class="cp-people-transcript"><h4>${icon('text')}Transcript</h4>${transcript?`<div class="cp-people-transcript-scroll" role="region" aria-label="Call transcript for ${E(p.name)}" tabindex="0"><ol class="call-turns">${transcript}</ol></div>`:`<p class="cp-people-quiet">${/not answered|no answer/i.test(record.outcome)?'The call was not answered. There is no conversation to replay.':'No transcript was saved for this call.'}</p>`}</section>${record.notes?`<div class="cp-people-followup"><strong>Call notes</strong><p>${E(record.notes)}</p></div>`:''}</div></details>`;
    }).join('');
  }
  function profileJourneyBody(c,p,state,selectedStep='all',{heading=true,showDates=false}={}){
    const rows=peopleJourney(c,p),summary=window.SproutsCampaignPeople.summary(rows);
    return window.SproutsReplyStatuses.timeline(p)+`${heading?`<div class="cp-people-journey-heading"><span>${icon('flow')}<h3>Campaign journey</h3></span><small>${summary.completed} of ${summary.total} completed</small></div><p class="cp-people-campaign-name">${E(c.name)}</p>`:''}${rows.length?`<ol class="cp-people-journey" aria-label="Campaign journey steps">${rows.map(row=>{
      const open=selectedStep==='all'?row.step.id===summary.current?.step.id:row.step.id===selectedStep;
      const hours=M.stepWaitHours(row.step),timing=hours?`Wait ${hours>=24&&hours%24===0?hours/24+' days':hours+' hours'}`:'Right away';
      const evidence=['Email','LinkedIn','SMS','WhatsApp'].includes(row.step.channel)?peopleMessage(row,p):row.step.channel==='Call'?peopleCallEvidence(row,p):`<p class="cp-people-quiet">${E(row.step.channel==='Wait'?timing:row.step.body||row.step.name)}</p>`;
      return `<li class="cp-people-journey-step" data-phase="${row.phase}" data-step="${E(row.step.id)}"><span class="cp-people-journey-marker" aria-hidden="true">${row.phase==='done'?icon('check','ic sm'):icon(channelIcon(row.step),'ic sm')}</span><details class="cp-people-step" ${open?'open':''} ${row.phase==='current'?'aria-current="step"':''}><summary><div class="cp-people-step-copy"><small>Step ${E(row.number)} · ${E(row.step.channel)}${row.step.branchOf?' · '+(row.step.branchPath==='yes'?'Yes':'No')+' branch':''}</small><strong>${E(row.step.name)}</strong><span>${E(timing)}${showDates&&row.at?` · <time datetime="${E(row.at)}">${E(window.SproutsCampaignPeople.absolute(row.at))}</time>`:''}</span></div><span class="cp-people-step-trailing">${peopleActivityPill(row)}${icon('chevD','ic sm cp-people-chevron')}</span></summary><div class="cp-people-step-content">${evidence}</div></details></li>`;
    }).join('')}</ol>`:'<p class="cp-people-quiet">No steps have been added to this campaign.</p>'}`;
  }
  function releasePeopleAudio(scope){
    peopleAudioRevision++;
    peopleAudioCleanup?.();peopleAudioCleanup=null;
    scope?.querySelectorAll('audio').forEach(player=>player.pause());
    peopleAudioUrls.forEach(url=>URL.revokeObjectURL(url));peopleAudioUrls=[];
  }
  async function attachPeopleRecordings(d,c,p){
    const revision=peopleAudioRevision;
    const records=campaignPeopleCalls(c).filter(record=>record.person===String(p.id));
    const players=[...d.querySelectorAll('audio[data-people-audio]')];
    const onToggle=event=>{if(event.target.tagName==='DETAILS'&&!event.target.open)event.target.querySelectorAll('audio').forEach(player=>player.pause());};
    const onPlay=event=>{if(event.target.tagName==='AUDIO')players.filter(player=>player!==event.target).forEach(player=>player.pause());};
    d.addEventListener('toggle',onToggle,true);d.addEventListener('play',onPlay,true);
    peopleAudioCleanup=()=>{d.removeEventListener('toggle',onToggle,true);d.removeEventListener('play',onPlay,true);};
    for(const player of players.filter(player=>!player.getAttribute('src'))){
      const record=records.find(record=>String(record.key)===player.dataset.peopleAudio);
      if(!record?.recordingPlan?.length)continue;
      try{
        const blob=await window.SproutsCampaignPeople.captureAudio(record.recordingPlan);
        if(revision!==peopleAudioRevision||!d.open||!player.isConnected)return;
        const url=URL.createObjectURL(blob);peopleAudioUrls.push(url);player.src=url;
      }catch{if(player.isConnected){const text=document.createElement('p');text.className='cp-people-quiet';text.textContent='Recording unavailable.';player.replaceWith(text);}}
    }
  }
  function showContactJourney(c,p,selectedStep='all'){
    const state=contactState(c,p);
    const title=`<div class="cp-profile-identity cp-grow">${ava(p)}<div class="cp-profile-identity-copy"><h2 id="cpDialogTitle">${E(p.name)}</h2><p>${[p.title,p.company].filter(Boolean).map(E).join(' at ')}</p></div></div>`;
    const body=`<div class="cp-people-person-status"><span>In this campaign</span><span class="cp-journey-status">${status(state)}</span></div><dl class="cp-profile-contact" aria-label="Contact methods">${profileContactFields(p)}</dl><section class="cp-people-journey-section" data-campaign-journey-person="${p.id}"><div class="cp-journey-body">${profileJourneyBody(c,p,state,selectedStep)}</div></section>`;
    const foot=btn('Done','dialog-close','primary');
    const d=dialog(p.name,body,foot,{className:'cp-contact-dialog',title});
    attachPeopleRecordings(d,c,p);
    if(selectedStep!=='all')requestAnimationFrame(()=>{
      const step=[...d.querySelectorAll('.cp-people-journey-step')].find(item=>item.dataset.step===selectedStep),body=d.querySelector('.cp-dialog-body');
      if(step&&body)body.scrollTop=Math.max(0,step.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop-12);
    });
  }
  let enrichmentDraft=null;
  const {usableEmail}=M;
  const usablePhone=value=>{const text=String(value||'').trim(),digits=text.replace(/\D/g,'');return /^\+?[\d ()-]+$/.test(text)&&digits.length>=7&&digits.length<=15;};
  function openEnrichment(ids){
    closePop();const rows=people().filter(p=>ids.includes(p.id));if(!rows.length)return;
    enrichmentDraft={ids:rows.map(p=>p.id),email:true,phone:true,results:[]};
    dialog(rows.length===1?'Enrich '+rows[0].name:'Enrich '+rows.length+' contacts',`<div class="cp-stack"><p class="cp-muted">Choose the contact details to look up. LinkedIn steps do not require email or phone.</p>${checkbox('Work email',true,'id="cpEnrichEmail"')}${checkbox('Phone number',true,'id="cpEnrichPhone"')}<p id="cpEnrichError" class="cp-error" role="alert"></p></div>`,btn('Cancel','dialog-close')+btn('Preview results','enrichment-preview','primary'));
  }
  function previewEnrichment(){
    if(!enrichmentDraft)return;
    const email=$('#cpEnrichEmail').checked,phone=$('#cpEnrichPhone').checked;
    if(!email&&!phone){$('#cpEnrichError').textContent='Choose email, phone or both.';return;}
    Object.assign(enrichmentDraft,{email,phone});
    enrichmentDraft.results=people().filter(p=>enrichmentDraft.ids.includes(p.id)).map(p=>{
      const e=usableEmail(p.email)?{value:p.email,verified:p.verified}:sampleContactResult(p,'email'),ph=usablePhone(p.phone)?{value:p.phone}:sampleContactResult(p,'phone');
      return {id:p.id,name:p.name,email:email?(e.value||''):'',phone:phone?(ph.value||''):'',verified:!!e.verified,samples:{email:!!e.sample,phone:!!ph.sample}};
    });
    dialog('Review enrichment results',`<div class="cp-stack"><p class="cp-muted">Review suggested contact details or enter a known value.</p>${enrichmentDraft.results.map(p=>`<section class="cp-enrichment-result" data-enrichment-person="${p.id}"><h3>${E(p.name)}</h3>${email?input('Work email',p.email,`data-enrich-email="${p.id}" placeholder="Not found — enter a known email"`,'email')+checkbox('I have verified this email',p.verified,`data-enrich-verified="${p.id}"`):''}${phone?input('Phone number',p.phone,`data-enrich-phone="${p.id}" placeholder="Not found — enter a known number"`,'tel'):''}</section>`).join('')}<p id="cpEnrichError" class="cp-error" role="alert"></p></div>`,btn('Cancel','dialog-close')+btn('Save contact details','enrichment-save','primary'));
  }
  function saveEnrichment(){
    if(!enrichmentDraft)return;
    const updates=[];
    for(const row of enrichmentDraft.results){
      const values={},email=root.querySelector(`[data-enrich-email="${row.id}"]`),phone=root.querySelector(`[data-enrich-phone="${row.id}"]`);
      if(email?.value.trim()){
        if(!usableEmail(email.value)){$('#cpEnrichError').textContent='Enter a complete email address or leave it blank.';email.focus();return;}
        values.email=email.value.trim();
        values.verified=root.querySelector(`[data-enrich-verified="${row.id}"]`).checked;
        const person=people().find(p=>p.id===row.id);
        const sameAddress=String(person?.email || '').toLowerCase()===values.email.toLowerCase();
        values.emailStatus=values.verified?'verified':sameAddress&&['verification-failed','catch-all'].includes(person.emailStatus)?person.emailStatus:'unverified';
      }
      if(phone?.value.trim()){if(!usablePhone(phone.value)){$('#cpEnrichError').textContent='Enter a complete phone number or leave it blank.';phone.focus();return;}values.phone=phone.value.trim();}
      if(Object.keys(values).length)updates.push({id:row.id,values,samples:Object.fromEntries(Object.keys(values).filter(f=>['email','phone'].includes(f)).map(f=>[f,!!row.samples?.[f]&&values[f]===row[f]]))});
    }
    if(!updates.length){$('#cpEnrichError').textContent='No contact details found. Add a known value, or cancel to keep the contacts unchanged.';return;}
    db.contactEnrichment ||= {};
    for(const update of updates){
      db.contactEnrichment[update.id]={...db.contactEnrichment[update.id],samples:{...db.contactEnrichment[update.id]?.samples,...update.samples},values:{...db.contactEnrichment[update.id]?.values,...update.values},updated:new Date().toISOString(),source:'local-record'};
    }
    save();enrichmentDraft=null;closeDialog();render();notify(updates.length+' contact'+(updates.length===1?'':'s')+' updated. Campaign reply and pause states are unchanged.');
  }
  function draftInitialMessages(c,ids){
    const first=c.steps.find(M.stepAuthorsMessage);if(!first)return;
    c.addedAt ||= {};c.subjects ||= {};
    const recipientIds=audience(c).map(person=>person.id);
    people().filter(p=>ids.includes(p.id)).forEach(p=>{
      c.addedAt[p.id] ||= new Date().toISOString();c.messages[p.id] ||= {};c.subjects[p.id] ||= {};
      const mailbox = first.channel==='Email' && c.messages[p.id][first.id]==null ? draftMailbox(c,p,recipientIds) : undefined;
      if (mailbox) (c.senders ||= {})[p.id] = mailbox.id;
      c.messages[p.id][first.id] ??= M.draftBody(first.body,p,c,first,mailbox);
      c.subjects[p.id][first.id] ??= M.personalize(first.subject,p,c,first,mailbox);
    });
  }
  function updateContacts(action,ids){
    const c=camp();if(!c||c.archived||c.status==='Completed')return;
    const rows=audience(c).filter(p=>ids.includes(p.id));
    c.contactStates ||= {};
    for(const p of rows){
      if(action==='pause')c.contactStates[p.id]='Paused';
      if(action==='resume')delete c.contactStates[p.id];
      if(action==='skip')c.contactStates[p.id]='Finished';
      if(action==='remove'){c.excluded=[...new Set(c.excluded.concat(p.id))];delete c.contactStates[p.id];}
    }
    touch(c,`${rows.length} contacts: ${action}.`);audienceSelection.clear();closePop();render();notify(`${rows.length} contacts updated.`);
  }
  const audienceColumns = [
    ['contact','Person','users',236,'col-company'],
    ['account','Account name','building',168],
    ['replyStatus','Reply status','message',176],
    ['messages','Latest activity','flow',200,'cp-people-activity-col'],
    ['drafts','Message drafts','mail',168,'cp-audience-message-col'],
    ['status','Campaign status','check',148],
    ['step','Current step','flow',120],
    ['email','Email','mail',252,'cp-email-col'],
    ['phone','Phone','phone',196,'cp-phone-col'],
    ['owner','Owner','users',134],
    ['added','Added','cal',92]
  ];
  function peopleAudienceColumns(c=camp()){
    if(audienceStepFilter==='all')return c?.steps.some(step=>['Email','LinkedIn','SMS','WhatsApp'].includes(step.channel))?audienceColumns:audienceColumns.filter(([key])=>key!=='drafts');
    const step=c?.steps.find(step=>step.id===audienceStepFilter);
    if(!step){audienceStepFilter='all';return audienceColumns;}
    const type=step.channel==='Call'?'Call':step.channel==='Email'?'Email':step.channel;
    return audienceColumns.filter(([key])=>key!=='step'&&(key!=='drafts'||['Email','LinkedIn','SMS','WhatsApp'].includes(step.channel))).map(column=>{
      if(column[0]==='messages')return [...column.slice(0,1),type==='Call'?'Call details':type==='Email'?'Email & replies':type+' activity',...column.slice(2)];
      if(column[0]==='status')return ['status',type+' status',channelIcon(step),164];
      return column;
    });
  }
  const fixedAudienceColumns = ['contact','messages'];
  const audienceMessageOptions = [
    ['all','All contacts'],
    ['generated','Generated'],
    ['not-generated','Not generated']
  ];
  const audienceHasFilters = () => audienceStepFilter !== 'all' || audienceMessagesFilter !== 'all' || audienceFilter !== 'In campaign' || !!audienceSearch.trim();
  function visibleAudienceColumns() {
    return peopleAudienceColumns().filter(([key])=>fixedAudienceColumns.includes(key)||!db.viewPreferences?.audienceHidden?.includes(key));
  }
  function audiencePageRows(c, all = audience(c)) {
    const query = audienceSearch.trim().toLowerCase();
    const matching = all.filter(p=>(audienceReplyFilter==='all'||(replyAssignment(c,p)?.status||'unassigned')===audienceReplyFilter)&&(audienceFilter==='In campaign'||contactState(c,p)===audienceFilter)&&
      [p.name,p.company,p.email].join(' ').toLowerCase().includes(query));
    const filtered = audienceMessagesFilter === 'all' ? matching : matching.filter(person =>
      campaignContactHasMessages(c,person) === (audienceMessagesFilter === 'generated'));
    if(handoffContacts.length)filtered.sort((a,b)=>Number(handoffContacts.includes(b.id))-Number(handoffContacts.includes(a.id)));
    const pages=Math.max(1,Math.ceil(filtered.length/10));
    audiencePage=Math.min(audiencePage,pages);
    return { matching, filtered, pages, shown:filtered.slice((audiencePage-1)*10,audiencePage*10) };
  }
  function audienceGrid(c, shown) {
    const columns = visibleAudienceColumns();
    const check=p=>`<label class="cbox cp-contact-check"><input type="checkbox" ${p?`data-audience-select="${p.id}" aria-label="Select ${E(p.name)}"`:'data-audience-all aria-label="Select all contacts"'} ${!p&&!shown.length?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path class="cp-check-mark" d="m5 12.5 4.5 4.5L19 7.5"/><path class="cp-check-minus" d="M6 12h12"/></svg></label>`;
    const headers=columns.map(([key,label,glyph,width,cls=''])=>{
      const caption=`<span class="hwrap">${icon(glyph)}${E(label)}</span>`;
      const heading=key==='drafts'?`<div class="sx-member-head table-column-head cp-message-column-head">${caption}<button type="button" class="sx-column-menu-trigger ${audienceMessagesFilter!=='all'?'on':''}" data-cp="audience-messages-filter" aria-haspopup="menu" aria-expanded="false" aria-label="Message draft options">${icon('chevD','ic sm')}</button></div>`:caption;
      return `<th scope="col" data-audience-column="${key}" class="${cls}" style="--cp-col-width:${width}px">${heading}</th>`;
    }).join('');
    const minWidth=columns.reduce((total,column)=>total+column[3],32+80);
    const rows=shown.map(p=>{
      const state=contactState(c,p),journey=peopleJourney(c,p),summary=window.SproutsCampaignPeople.summary(journey),selectedStep=journey.find(row=>row.step.id===audienceStepFilter);
      const cells={
        contact:()=>`<button class="co-cell cp-audience-person" data-cp="journey" data-id="${p.id}">${ava(p)}<span><span class="co-nm">${E(p.name)}</span><small class="cp-sub">${E(p.title)}</small></span></button>`,
        messages:()=>peopleActivityCell(c,p,journey),
        drafts:()=>campaignContactMessageAction(c,p),
        replyStatus:()=>{const assigned=replyAssignment(c,p);return window.SproutsReplyStatuses.selector(p,`data-campaign-reply-person="${p.id}"`,assigned?.status);},
        account:()=>peopleAccountCell(p),
        email:()=>`<div class="cp-people-contact-value">${audienceEmailCell(c,p)}</div>`,
        phone:()=>`<div class="cp-people-contact-value">${contactField(p,'phone')}</div>`,
        status:()=>audienceStepFilter==='all'?status(state):peopleActivityPill(selectedStep),
        step:()=>state==='Finished'?'Finished':state==='Excluded'?'Excluded':peopleStepCell(summary.current),
        owner:()=>ownerIdentity(campaignOwner(c)),
        added:()=>new Date(c.addedAt?.[p.id]||c.created).toLocaleDateString(undefined,{month:'short',day:'numeric'})
      };
      return `<tr class="${handoffContacts.includes(p.id)?'cp-selected':''}"><td class="col-check">${check(p)}</td>${columns.map(([key,,,,cls=''])=>`<td data-audience-column="${key}" class="${cls}" ${['email','phone'].includes(key)?`data-contact-field="${key}" data-person="${p.id}" tabindex="-1"`:''}>${cells[key]()}</td>`).join('')}<td>${tiny('more','Contact actions','contact-menu',`data-id="${p.id}"`)}</td></tr>`;
    }).join('');
    return `<table class="grid cp-audience-grid" data-column-dnd="off" style="--cp-grid-min-width:${minWidth}px"><thead><tr><th scope="col" class="col-check" data-column-dnd-fixed>${check()}</th>${headers}<th scope="col" data-column-dnd-fixed>Actions</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  // Campaign bulk actions use the Sprouts handoff's Lucide geometry.
  const bulkGlyphs = {
    'mail': '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'sparkles': '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />  <path d="M20 2v4" />  <path d="M22 4h-4" />  <circle cx="4" cy="20" r="2" />',
    'inbox': '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />  <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />',
    'circle-user-round': '<path d="M17.925 20.056a6 6 0 0 0-11.851.001" />  <circle cx="12" cy="11" r="4" />  <circle cx="12" cy="12" r="10" />',
    'ellipsis': '<circle cx="12" cy="12" r="1" />  <circle cx="19" cy="12" r="1" />  <circle cx="5" cy="12" r="1" />',
    'x': '<path d="M18 6 6 18" />  <path d="m6 6 12 12" />',
    'play': '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />',
    'pause': '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    'plus': '<path d="M12 5v14"/><path d="M5 12h14"/>',
    'user-round-minus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11h-6"/>',
  };
  const lucideIcon = (name, glyph) => `<svg class="ic sm lucide" data-lucide="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyph}</svg>`;
  const bulkIcon = name => lucideIcon(name, bulkGlyphs[name]);
  const canVerifyAudience = c => !!c && tab==='audience' && !c.archived && c.status!=='Completed';
  function audienceEmailCell(c, person) {
    const field=contactField(person,'email');
    if (!M.suppliedCampaignEmail(person) || person.emailStatus==='catch-all') return field;
    const failed=person.emailStatus==='verification-failed';
    const verified=person.verified || person.emailStatus==='verified';
    const label=failed?'Verification failed':verified?'Verified':'Not verified';
    const tone=failed?'failed':verified?'ready':'';
    const verify=canVerifyAudience(c)&&M.canVerifyEmail(person)
      ? btn('Verify email','verify-email','ghost',`data-id="${person.id}" aria-label="Verify email for ${E(person.name)}"`) : '';
    return `<div class="cp-verify-cell"><div class="cp-verify-address">${field}</div><div class="cp-verify-actions"><span class="cp-status ${tone}">${label}</span>${verify}</div></div>`;
  }
  function openEmailVerification(c, ids, trigger) {
    if (!canVerifyAudience(c)) return;
    const selected=new Set(ids.map(Number));
    const selectedPeople=()=>audience(c).filter(p=>selected.has(p.id));
    const rows=selectedPeople();
    const quote=M.emailVerificationQuote(rows);
    if (!quote.length) return;
    const count=quote.length;
    const singular=count===1;
    const cost=`${count} credit${singular?'':'s'}`;
    const name=trigger.dataset.id?rows[0].name:null;
    const title=singular?'Verify email?':'Verify emails?';
    const skipped=rows.filter(p=>!M.canVerifyEmail(p)).length;
    const skippedCopy=skipped
      ? `<p class="cp-sub">${skipped} selected contact${skipped===1?' will':'s will'} be skipped.</p>` : '';
    const description=name? `Verify the email address for <strong>${E(name)}</strong>.`
      : `Verify <strong>${count} eligible email${singular?'':'s'}</strong> from your selection.`;
    const body=`<div class="cp-stack"><p id="cpVerifyEmailDescription" class="cp-sub">${description} This will use <strong>${cost}</strong>.</p>${skippedCopy}<p class="cp-error" data-verify-error role="alert"></p></div>`;
    const heading=`<h2 id="cpDialogTitle" class="cp-grow sx-segment-picker-title" tabindex="-1" autofocus><span class="ag-colored-glyph sx-segment-picker-icon" data-tone="blue">${bulkIcon('mail')}</span>${title}</h2>`;
    const dialogHost=dialog(title,body,btn('Cancel','dialog-close')
      +btn(singular?'Verify email':'Verify emails','verify-emails-confirm','primary'),
    {className:'cp-email-verification-dialog',descriptionId:'cpVerifyEmailDescription',title:heading});
    const report=message=>{dialogHost.querySelector('[data-verify-error]').textContent=message;};
    modalAction=()=>{
      if (camp()!==c || !canVerifyAudience(c) || JSON.stringify(M.emailVerificationQuote(selectedPeople()))!==JSON.stringify(quote)) {
        report('The eligible emails changed. Close this dialog and review your selection again.');
        return;
      }
      if (!verifyEmailStorageIsCurrent(report)) return;
      applyEmailVerification(quote, trigger, report);
    };
  }
  function verifyEmailStorageIsCurrent(report) {
    try {
      if (!storageBlocked && localStorage.getItem(key)===persistedCampaignState) return true;
    } catch {
      report('Browser storage is unavailable. Try again when changes can be saved.');
      return false;
    }
    report('Stored campaign data has changed or is unavailable. Reload this tab before verifying.');
    return false;
  }
  function applyEmailVerification(quote, trigger, report) {
    const previous=db.contactEnrichment;
    const previousCredits=db.emailVerificationCreditsUsed;
    db.contactEnrichment={...previous};
    let verified=0;
    const updated=new Date().toISOString();
    for (const {email,ids} of quote) {
      const emailStatus=M.sampleEmailVerification(email);
      const passed=emailStatus==='verified';
      verified+=Number(passed);
      for (const id of ids) {
        const existing=previous?.[id];
        db.contactEnrichment[id]={...existing, values:{...existing?.values, verified:passed, emailStatus}, updated};
      }
    }
    db.emailVerificationCreditsUsed=(previousCredits||0)+quote.length;
    if (!save()) {
      db.contactEnrichment=previous;
      db.emailVerificationCreditsUsed=previousCredits;
      report('Verification could not be saved. No credits were used. Try again.');
      return;
    }
    const scrollLeft=$('.cp-audience-scroll').scrollLeft;
    const personId=trigger.dataset.id;
    closeDialog();
    render();
    $('.cp-audience-scroll').scrollLeft=scrollLeft;
    const target=personId?$('[data-contact-field="email"][data-person="'+CSS.escape(personId)+'"]')
      : $('[data-cp="verify-emails"]') || $('[data-cp="enrich-selected"]');
    (target || $('#cpAudienceSearch'))?.focus({preventScroll:true});
    const failed=quote.length-verified;
    const summary=[verified&&`${verified} verified`,failed&&`${failed} failed verification`].filter(Boolean).join(' · ');
    notify(`${summary}. ${quote.length} credit${quote.length===1?'':'s'} used.`);
  }
  function syncAudienceSelection(c) {
    const {filtered,shown}=audiencePageRows(c);
    const matchingIds=new Set(filtered.map(person=>String(person.id)));
    for(const id of audienceSelection){
      if(!matchingIds.has(id))audienceSelection.delete(id);
    }
    const rows=$$('[data-audience-select]');
    rows.forEach(box=>{
      box.checked=audienceSelection.has(box.dataset.audienceSelect);
      box.closest('tr').classList.toggle('cp-selected',box.checked||handoffContacts.includes(Number(box.dataset.audienceSelect)));
    });
    const master=$('[data-audience-all]'),scope=audienceHasFilters()?filtered:shown;
    const count=scope.filter(person=>audienceSelection.has(String(person.id))).length;
    if(master){
      master.checked=count===scope.length&&count>0;
      master.indeterminate=count>0&&count<scope.length;
      const action=master.checked?'Deselect':'Select';
      master.setAttribute('aria-label',audienceHasFilters()?`${action} all ${scope.length} matching contacts`:`${action} all contacts on this page`);
    }
    const previous=$('.cp-audience-bulk');
    if(!audienceSelection.size){previous?.remove();return;}
    const contacts=filtered.filter(p=>audienceSelection.has(String(p.id)));
    const generated=contacts.filter(p=>campaignContactHasMessages(c,p)).length;
    const pending=contacts.filter(p=>!campaignContactHasMessages(c,p)).length;
    const locked=c.archived||c.status==='Completed';
    const hasMessageSteps=c.steps.some(M.stepAuthorsMessage);
    const action=(label,glyph,key)=>`<button type="button" class="bulk-act icon-only" aria-label="${label}" data-cp="${key}">${bulkIcon(glyph)}</button>`;
    const bar=previous||document.createElement('div');
    bar.className='bulkbar cp-audience-bulk';
    bar.setAttribute('role','group');bar.setAttribute('aria-label','Selected contact actions');
    const verify=canVerifyAudience(c)&&contacts.some(M.canVerifyEmail)
      ? `<button type="button" class="bulk-act" data-cp="verify-emails">${bulkIcon('check')}<span>Verify emails</span></button>`:'';
    bar.innerHTML=`<span class="cnt num" role="status">${contacts.length} contact${contacts.length===1?'':'s'} selected</span>${pending&&!locked&&hasMessageSteps?action(`Generate messages${generated?` for ${pending} selected contact${pending===1?'':'s'}`:''}`,'sparkles','contact-bulk-generate-messages'):''}${generated?action(`View messages${pending?` for ${generated} selected contact${generated===1?'':'s'}`:''}`,'inbox','contact-bulk-view-messages'):''}${action('Enrich selected contacts','circle-user-round','enrich-selected')}${verify}${locked?'':action('More selected contact actions','ellipsis','contact-bulk-menu')}<span class="bulk-div"></span><button type="button" class="bulk-x" aria-label="Clear selection" data-cp="audience-clear-selection">${bulkIcon('x')}</button>`;
    if(!previous)root.append(bar);
  }
  function audienceView(c) {
    const all=audience(c),good=M.eligible(c,all),can=editable(c);
    if(c.callingJourney&&can&&!all.length){
      return callingJourneyProgress(c);
    }
    const {filtered,pages,shown}=audiencePageRows(c,all);
    const countBadge=count=>`<span class="badge num">${count}</span>`;
    const onboarding=!all.length&&!c.steps.length&&c.status==='Draft'&&can;
    const guidance=onboarding?empty('Set up your campaign','Add contacts or build your flow to get started.',`<div class="cp-p1-draft-actions">${btn('Add contacts','add-contacts','primary')}${btn('Build flow','tab','ghost','data-value="flow"')}</div>${btn('Use a starting sequence','starter')}`):'';
    return `<div class="cp-audience-workspace"><div class="res-tools cp-audience-tools"><strong>People ${countBadge(all.length)}</strong><span class="cp-audience-eligibility">${good.length} eligible · ${all.length-good.length} excluded</span><span class="cp-grow"></span>${btn('Add contacts','add-contacts',c.callingJourney?'ghost':'primary',canAddContacts(c)?'':'disabled')}</div>
      <div class="cp-toolbar cp-contact-toolbar"><label class="psearch cp-search">${icon('search')}<input id="cpAudienceSearch" aria-label="Search campaign people" placeholder="Search people" value="${E(audienceSearch)}"></label><select id="cpAudienceFilter" aria-label="Contact status">${['In campaign','No drafts','Ready','Active','Paused','Replied','Finished','Excluded'].map(v=>`<option ${audienceFilter===v?'selected':''}>${v}</option>`).join('')}</select><select id="cpAudienceStepFilter" aria-label="Campaign step"><option value="all" ${audienceStepFilter==='all'?'selected':''}>All steps</option>${window.SproutsCampaignPeople.orderedSteps(c).map(step=>`<option value="${E(step.id)}" data-channel="${E(step.channel)}" data-step-name="${E(step.name)}" ${audienceStepFilter===step.id?'selected':''}>Step ${E(step.number)}</option>`).join('')}</select><select class="cp-reply-filter" id="cpAudienceReplyFilter" aria-label="Filter reply status">${window.SproutsReplyStatuses.options(audienceReplyFilter,{all:true,custom:false})}</select><span class="cp-grow"></span><div class="cp-audience-table-tools"><button type="button" class="tool" id="cpAudienceSources" data-cp="audience-sources" aria-haspopup="dialog" aria-expanded="false" title="Manage contact sources">${icon('users')} Sources ${sourceRecords(c).length?countBadge(sourceRecords(c).length):''}${icon('chevD','ic xs')}</button><button type="button" class="tool" id="cpAudienceColumns" data-cp="audience-columns" aria-haspopup="dialog" aria-expanded="false" title="Show or hide columns">${icon('columns')} Columns ${countBadge(visibleAudienceColumns().length)}</button></div></div>
      <div class="cp-audience-data tablecard">${all.length?`<div class="cp-table cp-audience-scroll" tabindex="0" aria-label="Campaign people">${audienceGrid(c,shown)}</div>`:''}
      ${shown.length?'':guidance||empty(all.length?'No matching contacts':'No contacts in this audience',all.length?'Try another name or campaign status.':'Attach a segment or add contacts.',btn(all.length?'Clear filters':'Add contacts',all.length?'audience-reset':'add-contacts','primary',can||all.length?'':'disabled'))}
      <div class="cp-footer"><span>${filtered.length?(audiencePage-1)*10+1:0}–${Math.min(audiencePage*10,filtered.length)} of ${filtered.length}</span><div class="cp-actions">${tiny('chevL','Previous contact page','audience-prev',audiencePage===1?'disabled':'')}<span>${audiencePage} / ${pages}</span>${tiny('chevR','Next contact page','audience-next',audiencePage===pages?'disabled':'')}</div></div><div class="cp-audience-footer" ${!handoffContacts.length&&!c.excluded.length?'hidden':''}>${handoffContacts.length?'<span data-audience-handoff>Selected contacts shown first</span>':''}${c.excluded.length?`<span>${c.excluded.length} manually excluded</span>${btn('Restore excluded contacts','restore-excluded','ghost',can?'':'disabled')}`:''}</div></div>
      </div>`;
  }
  function focusAudiencePopover(menu, trigger, initial = null) {
    if(!menu)return;
    menu.closest('.pop').classList.add('pai-component-menu');
    trigger.setAttribute('aria-expanded','true');
    menu.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePop();trigger.focus({preventScroll:true});return;}
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
      const buttons=[...menu.querySelectorAll('button:not(:disabled)')];
      if(!buttons.length)return;
      e.preventDefault();
      const index=buttons.indexOf(document.activeElement);
      const forward=e.key==='ArrowDown';
      const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:
        index<0?(forward?0:buttons.length-1):(index+(forward?1:buttons.length-1))%buttons.length;
      buttons[next]?.focus({preventScroll:true});
    });
    (initial||menu.querySelector('.pop-item.on')||menu.querySelector('button:not(:disabled)')||menu).focus({preventScroll:true});
  }
  function openAudienceMessagesFilter(trigger) {
    const findAnchor=()=> $('[data-cp="audience-messages-filter"]');
    window.PersistentFilters.open({currentTarget:trigger,stopPropagation(){}},()=>({
      label:'Message status',
      multiple:false,
      options:audienceMessageOptions.map(([key,label])=>({
        label,
        on:key===audienceMessagesFilter,
        select:()=>{
          if(key===audienceMessagesFilter)return;
          const scrollLeft=$('.cp-audience-scroll')?.scrollLeft||0;
          audienceMessagesFilter=key;
          audiencePage=1;
          audienceSelection.clear();
          render();
          $('.cp-audience-scroll').scrollLeft=scrollLeft;
        }
      }))
    }),findAnchor);
  }
  function openAudienceColumns(trigger, c) {
    const visible=new Set(visibleAudienceColumns().map(([key])=>key));
    const options=peopleAudienceColumns(c).filter(([key])=>!fixedAudienceColumns.includes(key));
    popover(trigger,`<div class="cp-audience-columns-menu" role="dialog" aria-label="Show columns"><div class="pop-head">Show columns</div>${options.map(([key,label,glyph])=>`<button type="button" class="switchrow" role="switch" aria-checked="${visible.has(key)}" data-audience-toggle-column="${key}">${icon(glyph)} ${label}<span class="sw ${visible.has(key)?'on':''}" aria-hidden="true"></span></button>`).join('')}<div class="pop-foot">Person, activity and Actions are always shown.</div></div>`,250);
    const menu=document.querySelector('#popRoot .cp-audience-columns-menu');
    if(!menu||popAnchor!==trigger)return;
    focusAudiencePopover(menu,trigger);
    menu.addEventListener('click',e=>{
      const item=e.target.closest('[data-audience-toggle-column]');
      if(!item)return;
      const key=item.dataset.audienceToggleColumn,hidden=new Set(db.viewPreferences?.audienceHidden||[]);
      if(hidden.has(key))hidden.delete(key);else hidden.add(key);
      db.viewPreferences={...db.viewPreferences,audienceHidden:[...hidden]};
      save();
      item.setAttribute('aria-checked',String(!hidden.has(key)));
      item.querySelector('.sw').classList.toggle('on',!hidden.has(key));
      trigger.querySelector('.badge').textContent=visibleAudienceColumns().length;
      const grid=$('.cp-audience-grid');
      if(grid){grid.outerHTML=audienceGrid(c,audiencePageRows(c).shown);syncAudienceSelection(c);}
    });
  }
  function openAudienceSources(trigger,c,focusAction=true) {
    const can=canAddContacts(c),present=new Set(audience(c).map(p=>p.id));
    const known=new Map(segmentsFor(c).map(segment=>[segment.id,segment]));
    const rows=sourceRecords(c).map(source=>{
      const dynamic=source.mode==='dynamic',paused=dynamic&&c.pausedSegments.includes(source.segmentId);
      const segment=dynamic&&known.get(source.segmentId);
      const count=source.ids.filter(id=>present.has(id)).length;
      const details=[source.type,dynamic?'Dynamic':source.type==='Segment'?'Static':'',count+' '+(count===1?'contact':'contacts')].filter(Boolean).join(' · ');
      const glyph=source.type==='CSV'?'file':source.type==='Manual'?'edit':source.type==='Segment'?'folder':'users';
      const removeAction=dynamic?'segment-detach':'remove-audience-source';
      const pause=segment&&can?tiny(paused?'play':'pause',paused?'Resume enrollment':'Pause enrollment','segment-pause',`data-id="${E(source.segmentId)}"`):'';
      const remove=can?tiny('x',dynamic?'Detach segment':'Remove source',removeAction,`data-id="${E(source.id)}"`):'';
      return `<li class="cp-audience-source">
        <span class="cp-source-icon" aria-hidden="true">${icon(glyph)}</span>
        <div class="cp-source-copy">
          <strong title="${E(source.name)}">${E(source.name)}</strong>
          <div class="cp-source-meta"><small>${E(details)}</small>${paused?status('Paused'):''}</div>
        </div>
        ${pause||remove?`<div class="cp-source-actions">${pause}${remove}</div>`:''}
      </li>`;
    }).join('');
    popover(trigger,`<div class="cp-audience-sources-menu" role="dialog" aria-labelledby="cpAudienceSourcesTitle" tabindex="-1"><h2 id="cpAudienceSourcesTitle" class="cp-source-title">Contact sources</h2>${rows?`<ul class="cp-source-list" role="list">${rows}</ul>`:'<p class="cp-source-empty">No sources recorded.</p>'}</div>`,Math.min(384,innerWidth-24));
    const menu=document.querySelector('#popRoot .cp-audience-sources-menu');
    if(!menu||popAnchor!==trigger)return;
    focusAudiencePopover(menu,trigger,focusAction?null:menu);
    menu.addEventListener('click',e=>{
      const action=e.target.closest('[data-cp]');
      if(!action)return;
      const reopen=action.dataset.cp==='segment-pause';
      closePop(true);
      trigger.focus({preventScroll:true});
      click(e);
      if(reopen){
        openAudienceSources($('#cpAudienceSources'),c);
        [...document.querySelectorAll('#popRoot [data-cp="segment-pause"]')].find(button=>button.dataset.id===action.dataset.id)?.focus({preventScroll:true});
      }
    });
  }
  function openAudienceBulkMenu(trigger) {
    popover(trigger,`<div class="cp-audience-bulk-menu" role="dialog" aria-label="Selected contact actions"><div class="pop-head">Selected contacts</div><button class="pop-item" data-cp="contact-bulk-pause">${bulkIcon('pause')} Pause contacts</button><button class="pop-item" data-cp="contact-bulk-resume">${bulkIcon('play')} Resume contacts</button><button class="pop-item" data-cp="contact-bulk-new-campaign">${bulkIcon('plus')} Add to new campaign</button><div class="pop-div"></div><button class="pop-item cp-audience-remove" data-cp="contact-bulk-remove">${bulkIcon('user-round-minus')} Remove from campaign</button></div>`,220);
    const menu=document.querySelector('#popRoot .cp-audience-bulk-menu');
    if(!menu||popAnchor!==trigger)return;
    focusAudiencePopover(menu,trigger);
    menu.addEventListener('click',e=>{
      if(!e.target.closest('[data-cp]'))return;
      closePop(true);
      trigger.focus({preventScroll:true});
      click(e);
    });
  }
  function channelWarning(c,p,s){
    if(p.optedOut)return 'This contact has opted out.';
    if(s.channel==='Email'&&!usableEmail(p.email))return 'Add a work email to use this email step.';
    if(s.channel==='Email'&&c.settings.verify&&!p.verified)return 'Verify this email before using this email step.';
    if(['Call','SMS','WhatsApp'].includes(s.channel)&&!usablePhone(p.phone))return 'Add a phone number to use this '+s.channel+' step.';
    return '';
  }
  function campaignEditorContact(c, person) {
    const sampleIndex = c.demo ? c.contactIds.indexOf(person.id) : -1;
    const linkedInUrl = person.linkedinUrl || person.linkedin || '';
    const hasProfile = /^https?:\/\/(?:[\w-]+\.)?linkedin\.com\/in\/[^/?#]+/i.test(linkedInUrl);
    return {
      ...person,
      campaignLinkedInReady: hasProfile || sampleIndex === 0,
      campaignPartialSample: sampleIndex === 2,
      campaignSampleContext: sampleIndex === 0 || sampleIndex === 2
        ? ['Contact and company: ' + person.title + ' at ' + person.company]
        : []
    };
  }
  let campaignEnrichmentOpen = false;
  function mountCampaignMessageEditor(c, host) {
    const steps = campaignMessageSteps(c);
    const scope = selectedMessageIds(c);
    const campaignAudience = audience(c);
    const sources = segments();
    const memberIds = new Set(campaignAudience.map(person => person.id));
    const savedDraftContacts = scope.length
      ? people().filter(person => scope.includes(person.id) && !memberIds.has(person.id) &&
        !c.excluded.includes(person.id) && campaignContactHasMessages(c, person))
      : [];
    const selectedSource = sources.find(source => source.id === messageSegment);
    const all = [...campaignAudience, ...savedDraftContacts].filter(person => messageSegment === 'all' ||
      selectedSource?.contactIds.includes(person.id));
    const locked = c.archived || c.status === 'Completed';
    const scoped=messageScope==='Selected'&&scope.length>0;
    const selected = scoped ? all.filter(person=>scope.includes(person.id)) : all;
    const recipients = selected.map(person => campaignEditorContact(c, person));
    const store = db;
    const filters = () => {
      const scopeControl = scope.length ? `<div class="seg" role="group" aria-label="Contacts shown in Messages">${['Selected','All'].map(value => `<button type="button" class="${value===messageScope?'on':''}" aria-pressed="${value===messageScope}" data-cp="message-scope" data-value="${value}">${value}<span>${value==='Selected'?scope.length:all.length}</span></button>`).join('')}</div>` : '';
      const sourceControl = c.segmentIds.length
        ? select('Message source',messageSegment,[['all','All sources'],...c.segmentIds.map(id=>[id,sources.find(segment=>segment.id===id)?.name||'Unavailable segment'])],'id="cpMessageSegment"') : '';
      return scopeControl+sourceControl;
    };
    const remember = () => {
      db.reviewContexts ||= {};
      db.reviewContexts[c.id] = {person:messagePersonId,step:messageStepId,filter:messageScope,search:messageSearch,segment:messageSegment,variantStep:messageVariantStepId};
      save();
    };
    const updateSelection = (id, step) => {
      if(id==null || (messagePersonId===id&&messageStepId===step))return;
      messagePersonId=id;messageStepId=step;remember();
    };
    const ordinals = {};
    const activeVariant = steps.some(step=>step.id===messageVariantStepId&&step.options.ab)?messageVariantStepId:null;
    const editorSteps = steps.map(step => {
      const channel = step.channel.toLowerCase();
      const number = ordinals[channel] = (ordinals[channel] || 0) + 1;
      return {
        id: step.id, channel, group: step.channel,
        label: step.name + (step.id === activeVariant ? ' · Variant B' : ''),
        templateId: channel + '-' + Math.min(number, 3)
      };
    });
    const recipientIds = audience(c).map(person=>person.id);
    const mailboxesByPerson = new Map(recipients.map(person=>[person.id,draftMailbox(c,person,recipientIds)]));
    const content = Object.fromEntries(recipients.map(person => [person.id, Object.fromEntries(steps.map(step => {
      const variant = step.id === activeVariant ? 'b' : 'a';
      const mailbox = mailboxesByPerson.get(person.id);
      const storedSubject=variant==='b'?c.variantSubjects?.[person.id]?.[step.id]:c.subjects?.[person.id]?.[step.id];
      const baseSubject=variant==='b'?step.options.variantSubject??step.subject:step.subject;
      const subject=storedSubject??M.personalize(baseSubject,person,c,step,mailbox);
      const body = variant === 'b'
        ? c.messageVariants?.[person.id]?.[step.id] ?? (scoped?'':M.draftBody(step.variant || '', person, c, step,mailbox))
        : c.messages?.[person.id]?.[step.id] ?? (scoped?'':M.draftBody(step.body, person, c, step,mailbox));
      const saved = c.editorDetails?.[person.id]?.[step.id]?.[variant];
      const details = saved?.body === body ? saved : null;
      const variantMarkup=variant==='b'?step.variantHtml:step.bodyHtml;
      const plain=c.settings.plain||step.options.plain;
      const fromTemplate=step.channel==='Email'&&step.mode==='Shared'&&variantMarkup&&body===M.draftBody(variant==='b'?(step.variant||''):step.body,person,c,step,mailbox);
      const rich=details?.rich||(!plain&&fromTemplate?window.SproutsCampaignSignature.personalize(variantMarkup,text=>M.personalize(text,person,c,step,mailbox)):'');
      return [step.id, {subject, body, context: details?.context ?? (step.channel === 'LinkedIn' && person.campaignPartialSample ? [] : person.campaignSampleContext), rich, structuredCall: details?.structuredCall, edited: details?.edited ?? (variant === 'b' ? c.messageVariants?.[person.id]?.[step.id] != null : c.messages?.[person.id]?.[step.id] != null)}];
    }))]));
    const prior = Object.fromEntries(Object.entries(content).map(([id, copies]) => [id, {...copies}]));
    window.SproutsMessageFlow.openCampaignEditor(recipients, {
      host, person: messagePersonId, step: messageStepId, steps: editorSteps, content,
      renderEmailMessage: copy => window.SproutsCampaignSignature.renderMessage({body:copy.body,bodyHtml:copy.rich},false,{E,icon,select}),
      mountEmailMessage: (node,copy,onChange) => window.SproutsCampaignSignature.mountMessage(node,{body:copy.body,bodyHtml:copy.rich},onChange,c.settings.plain),

      emailIdentity: person => {
        const mailbox = draftMailbox(c,person,recipientIds);
        return {voice:mailbox?.voice || c.settings.voice,signature:mailbox?.signature ?? c.settings.signature,senderId:mailbox?.id};
      },
      search: messageSearch, readOnly: locked, enrichmentOpen: campaignEnrichmentOpen,
      filters,
      enhance: node => node.querySelectorAll('select').forEach(enhanceInspectorSelect),
      onSearch: value => {messageSearch=value;remember();},
      onSelection: updateSelection,
      guardNavigation: guardDraftNavigation,
      onEnrichment: open => {campaignEnrichmentOpen=open;},
      readerTools: person => {
        const contact = `data-id="${person.id}"`;
        return btn('Journey','journey','ghost',contact) + btn('Enrich contact','enrich-contact','ghost',contact);
      },
      messageTools: () => locked ? '' : `<button type="button" class="btn primary sm" data-action="assistant" aria-expanded="${campaignEnrichmentOpen}">${icon('sparkle')} Enrich message</button>`,
      empty: () => `<div class="pm-inbox-workspace"><div class="pm-inbox-shell"><div class="cp-approval-inbox"><aside class="cp-approval-queue"><header class="cp-inbox-heading"><h2>Contacts</h2></header><div class="cp-inbox-filters">${filters()}</div></aside><section class="cp-mail-reader cp-mail-empty">${empty(!steps.length?'Add a message step':'No contacts to show',!steps.length?'Add a message step in Flow to get started.':'Try another source or add contacts to this campaign.',!steps.length?btn('Open flow','tab','primary','data-value="flow"'):'')}</section></div></div></div>`,
      stepControls: (person, message) => campaignMessageStepControls(c,person,steps.find(step=>step.id===message.id),locked,activeVariant,steps.find(step=>step.channel.toLowerCase()===message.channel)?.id===message.id),

      onSave(next) {
        if (!host.isConnected || db !== store || camp() !== c || tab !== 'messages' || c.archived || c.status === 'Completed' || storageBlocked) return false;
        const writes = [];
        for (const person of recipients) {
          for (const step of steps) {
            const copy = next[person.id]?.[step.id];
            if (!copy || prior[person.id][step.id] === copy || !c.steps.some(current => current.id === step.id)) continue;
            const variant = step.id === activeVariant ? 'b' : 'a';
            writes.push({person:person.id, step, variant, copy});
          }
        }
        if (!writes.length) return true;
        const fields = ['messages','messageVariants','subjects','variantSubjects','editorDetails','senders','updated'];
        const previous = Object.fromEntries(fields.map(field => [field, c[field]]));
        for (const field of fields.slice(0,-1)) c[field] = M.clone(c[field] || {});
        for (const {person, step, variant, copy} of writes) {
          const bodies = variant === 'b' ? c.messageVariants : c.messages;
          (bodies[person] ||= {})[step.id] = copy.body;
          if (step.channel === 'Email') {
            const subjects=variant==='b'?c.variantSubjects:c.subjects;
            (subjects[person] ||= {})[step.id] = copy.subject;
            if (copy.senderId) c.senders[person] = copy.senderId;
          }
          const details = ((c.editorDetails[person] ||= {})[step.id] ||= {});
          details[variant] = {body: copy.body, context: copy.context, rich: copy.rich, edited: copy.edited, structuredCall: copy.structuredCall};
        }
        c.updated = new Date().toISOString();
        if (!save()) {
          Object.assign(c, previous);
          return false;
        }
        for (const {person,step,copy} of writes) prior[person][step.id] = copy;
        return true;
      }
    });
  }
  function campaignMessageStepControls(c,p,step,locked,activeVariant,firstOfChannel) {
    const disabled=locked?'disabled':'';
    const sender=c.senders[p.id]||M.senderForContact(c,p,db.mailboxes,audience(c).map(person=>person.id))||'';
    const mailboxes=db.mailboxes.filter(box=>c.settings.pool.includes(box.id)&&box.status==='Healthy'&&box.dns).map(box=>[box.id,box.email]);
    if(sender&&!mailboxes.some(([id])=>id===sender))mailboxes.push([sender,'Unavailable · '+(db.mailboxes.find(box=>box.id===sender)?.email||sender)]);
    const seat=c.linkedinSenders?.[p.id]||c.settings.linkedinSeats[0]||'';
    const seats=[...c.settings.linkedinSeats];
    if(seat&&!seats.includes(seat))seats.push(seat);
    const senderControl=!firstOfChannel?'':step.channel==='Email'
      ? select('From',sender,[['','Choose a sender'],...mailboxes],`data-person-sender="${p.id}" ${disabled}`)
      : step.channel==='LinkedIn'
        ? select('LinkedIn seat',seat,[['','Choose a seat'],...seats],`data-person-linkedin="${p.id}" ${disabled}`)
        : '';
    const variant=step.id===activeVariant?'b':'a';
    const warning=channelWarning(c,p,step);
    return `<div class="cp-message-step-controls">${senderControl}${step.options.ab?`<div class="seg" role="group" aria-label="Message variant">${['a','b'].map(value=>`<button type="button" class="${variant===value?'on':''}" aria-pressed="${variant===value}" data-cp="message-variant" data-id="${E(step.id)}" data-value="${value}">Variant ${value.toUpperCase()}</button>`).join('')}</div>`:''}${warning?`<p class="cp-note warning">${E(warning)}</p>`:''}</div>`;
  }
  function contextualMessages() {
    return `<div class="cp-contact-message-heading">${btn(icon('chevL')+' Back to contacts','tab','ghost','data-value="audience"')}<h2>Message drafts</h2></div><div class="cp-shared-message-host"></div>`;
  }
  function settingsView(c) {
    const seats = channelControls()?.settingsSeats() || [];
    return window.SproutsCampaignSettings.render(c,{E,icon,btn,input,select,checkbox,status,db,editable,campaignOwner,owners,ownerLabel,seats});
  }

  function openCallSchedule(){
    const c=camp();if(!c)return;stepId=null;tab='settings';settingsCategoryToRestore='delivery';render();
  }

  function campaignResultsEmpty(c) {
    const canGenerate = !c.archived && c.status !== 'Completed';
    return empty('No results yet','Generate messages for your contacts to get started. Results appear after the campaign sends.',canGenerate?btn('Generate messages','results-generate-messages','ghost'):'');
  }
  function results(c) {return window.SproutsCampaignReports.render(c,{E,icon,people:audience(c),overview:()=>resultsDashboard(c)});}
  function resultsDashboard(c) {
    const snapshot = M.resultsSnapshot(c);
    const reporting = window.SproutsCampaignReporting;
    const dashboard = window.SproutsResultsDashboard;
    const deps = {E,icon};
    const metrics = reporting.summarise([c]);
    const hasActivity = Object.values(metrics).some(value => value > 0);
    const widgets = {summary:reporting.renderMetrics(c.metrics||{},deps)};
    if (hasActivity) {
      widgets.outcomes = reporting.renderOutcomeChart(c.metrics||{},deps,{showHeader:false});
    }
    if (snapshot) Object.assign(widgets, historicalResultWidgets(snapshot));
    if (hasActivity) widgets.delivery = deliveryRateWidget(metrics);
    const callResults=c.callingJourney?callingResults(c):'';
    if(callResults&&!hasActivity&&!snapshot)return callResults;
    return callResults+dashboard.render({
      widgets,
      empty:hasActivity || snapshot ? '' : campaignResultsEmpty(c),
      layout:db.viewPreferences?.resultLayouts?.[c.id],
      ...deps
    });
  }

  function callingResults(c){
    const calls=Object.entries(c.dialerRecords||{}).sort((a,b)=>b[1].time.localeCompare(a[1].time));
    const contacts=new Map(people().map(p=>[String(p.id),p]));
    const metrics=callingMetrics(calls);
    const rows=calls.map(([key,r])=>{
      const person=r.contact?{...r.contact,photo:r.contact.photo?.replace(/^\.\.\//,'')}:contacts.get(String(r.person));
      const label=new Date(r.time).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
      return `<button type="button" class="cj-result-row" data-cp="studio-record" data-id="${E(key)}" data-value="${E(r.step)}">
        <span class="cj-result-person">${ava(person||{name:'Contact'})}<span><strong>${E(person?.name||'Contact')}</strong><small>${person?.company?SproutsDialerIdentity.company(person.company):''}</small></span></span>
        ${window.SproutsCallHistory.outcome(r.outcome)}<time datetime="${E(r.time)}"><span class="cj-result-when">Called </span>${E(label)}</time>${icon('chevR')}</button>`;
    }).join('');
    const columns=rows?'<div class="cj-result-labels" aria-hidden="true"><span>Contact</span><span>Outcome</span><span>Called at</span></div>':'';
    return `<section class="cj-results" aria-label="Calling results"><header><h2>Calling results</h2><p>${E(c.name)}</p></header>
      <dl>${metrics.map(([label,n])=>`<div><dt>${label}</dt><dd>${n}</dd></div>`).join('')}</dl>
      <section class="cj-results-list"><h3>Call activity</h3>${columns}${rows||'<p>Each completed call will appear here with its outcome and next step.</p>'}</section></section>`;
  }
  window.addEventListener('sprouts-autopilot-update',event=>{
    if(!event.detail?.recorded||!root?.isConnected)return;
    const c=camp();
    if(c?.id!==event.detail.id||c.status!=='Running')return;
    const existing=root.querySelector('.cj-results');
    const activity=root.querySelector('.cp-canvas-activity[data-calling]');
    if(!existing&&!activity)return;
    const template=document.createElement('template');
    if(activity){
      template.innerHTML=callingCanvasActivity(c,true);
      activity.querySelector('summary span').textContent=template.content.querySelector('summary span').textContent;
      activity.querySelector('.cp-canvas-metrics').replaceChildren(...template.content.querySelector('.cp-canvas-metrics').childNodes);
      const count=flowStepContacts(c).get(event.detail.step);
      const label=root.querySelector(`[data-step-row="${CSS.escape(event.detail.step)}"] .cj-canvas-call .cp-flow-contact-count`);
      if(label&&count!=null)label.lastChild.textContent=(count===1?'1 contact':count+' contacts')+' at step';
    }else if(existing){
      template.innerHTML=callingResults(c);
      const priorFocus=document.activeElement?.closest('.cj-result-row')?.dataset.id;
      existing.replaceWith(template.content);
      if(priorFocus)root.querySelector('.cj-result-row[data-id="'+CSS.escape(priorFocus)+'"]')?.focus({preventScroll:true});
    }
  });

  function deliveryRateWidget(m) {
    const rows = [
      ['Delivery',m.delivered,m.sent,'sent','pos'],
      ['Reply',m.replies,m.delivered,'delivered','accent'],
      ['Bounce',m.bounced,m.sent,'sent','warn']
    ];
    return `<div class="cp-result-funnel">${rows.map(([label,count,total,denominator,tone])=>{
      const rate = total ? 100 * count / total : null;
      const value = rate === null ? '—' : rate.toFixed(1)+'%';
      const detail = total ? count.toLocaleString()+' of '+total.toLocaleString()+' '+denominator : 'No '+denominator+' messages recorded';
      const bar = window.SproutsCampaignReporting.renderBar(rate,label+' rate: '+value,detail,{E},tone);
      return `<div><div class="cp-funnel-label"><span>${label} rate</span><strong>${value}</strong></div>${bar}</div>`;
    }).join('')}</div>`;
  }

  function historicalResultWidgets(r) {
    const bar = (value, label, detail, tone='accent') => window.SproutsCampaignReporting.renderBar(value,label,detail,{E},tone);
    const chip = ch => `<span class="cp-result-channel"><span class="cpr-channel-icon" data-channel="${E(ch)}">${icon(ch==='Email'?'mail':ch==='LinkedIn'?'li':'phone')}</span>${E(ch)}</span>`;
    return {
      snapshot:`<div class="cp-result-stats">${[['Enrolled',r.enrolled,'users','Contacts in this campaign'],['Reply rate',r.replyRate+'%','message','Of enrolled contacts'],['Meetings booked',r.meetings,'cal','From this campaign'],['Avg. first response',r.response,'clock','Time to first reply']].map(([label,value,glyph,help])=>`<div class="cp-result-stat"><span class="cp-stat-label">${icon(glyph)}${label}</span><strong>${value}</strong><small>${help}</small></div>`).join('')}</div>`,
      funnel:`<div class="cp-result-funnel">${r.funnel.map((f,i)=>`<div><div class="cp-funnel-label"><span>${icon(['users','mail','eye','message','cal'][i])}${f.label}</span><span><strong>${f.value}</strong><span class="cp-funnel-percent">${f.percent}%</span></span></div>${bar(f.percent,f.label+' · '+f.value,f.percent+'% of enrolled contacts')}</div>`).join('')}</div>`,
      channels:`<div class="cp-result-channels">${r.channels.map(ch=>`<div class="cp-result-channel-row">${chip(ch.channel)}${[['Sent',ch.sent],['Open',ch.open],['Reply',ch.reply]].map(([label,value])=>`<div><strong>${value}</strong><small>${label}</small></div>`).join('')}</div>`).join('')}</div>`,
      dropoff:`<div class="cp-drop-list" tabindex="0" role="region" aria-label="Sequence step metrics"><div class="cp-drop-row cp-drop-columns"><span>#</span><span>Channel</span><span>Step / reach</span><span>Reached</span><span>Drop-off</span><span>Reply rate</span></div>${r.steps.map((s,i)=>`<div class="cp-drop-row"><span class="cp-drop-index">${i+1}</span>${chip(s.channel)}<div class="cp-drop-step"><span title="${E(s.name)}">${E(s.name)}</span>${bar(s.reach,s.name,s.reached+' contacts reached · '+s.drop+'% drop-off · '+s.reply+'% reply rate')}</div><span class="cp-drop-count" aria-label="${s.reached} contacts reached" title="Contacts reached">${s.reached}</span><span class="cp-drop-change ${s.drop>=30?'is-high':''}" aria-label="${s.drop}% drop-off" title="Drop-off from previous step">${s.drop?'−'+s.drop+'%':'—'}</span><span class="cp-drop-reply" aria-label="${s.reply}% reply rate" title="Reply rate">${s.reply}%</span></div>`).join('')}</div>`
    };
  }
  function reportingControls(){
    if(!reportingApi&&window.SproutsCampaignWorkspaceResults)reportingApi=window.SproutsCampaignWorkspaceResults.create({getDb:()=>db,E,icon,campaignEmoji,render,getCalls:campaignPeopleCalls,openMenu:choicePopover,closeMenu:()=>{closeChoiceMenu();closePop();},notify:message=>toast(message)});
    return reportingApi;
  }
  function reports(){return reportingControls()?.render()||'';}
  function dialog(title, body, foot, options = {}) {
    const d = $('#cpDialog');
    releasePeopleAudio(d);
    if(!d.open)returnFocus = document.activeElement;
    d.classList.remove('cp-contact-dialog', 'cp-remove-dialog', 'cp-channel-dialog', 'cp-confirm-dialog', 'cp-tracking-dialog', 'cp-draft-navigation-dialog', 'cp-delete-dialog', 'cp-email-verification-dialog', 'cp-p1-create-dialog', 'cp-call-schedule-dialog', 'cp-flow-template-dialog', 'cp-flow-template-save-dialog');
    if(options.descriptionId)d.setAttribute('aria-describedby',options.descriptionId);
    else d.removeAttribute('aria-describedby');
    delete d.dataset.channelForm;
    delete d.dataset.refreshContactAfterClose;
    if(options.className)d.classList.add(options.className);
    d.innerHTML = `<div class="cp-dialog-inner"><header class="cp-dialog-head">${options.title || `<h2 id="cpDialogTitle" class="cp-grow">${E(title)}</h2>`}${tiny('x', 'Close dialog', 'dialog-close')}</header><div class="cp-dialog-body">${body}</div><footer class="cp-dialog-foot">${foot || btn('Done', 'dialog-close')}</footer></div>`;
    if(!d.open)d.showModal();
    d.querySelectorAll('select').forEach(enhanceInspectorSelect);
    return d;
  }
  function closeDialog() {
    rememberCampaignName();
    closeChoiceMenu();
    const d = $('#cpDialog');
    releasePeopleAudio(d);
    if (d?.open) d.close();
    modalAction = null;
    if (typeof closePop === 'function') closePop();
  }
  function confirm(title, body, action, label = 'Confirm') {
    modalAction = action;
    dialog(title, `<p class="cp-sub">${E(body)}</p>`, btn('Cancel', 'dialog-close') + btn(label, 'confirm', 'primary'));
    $('#cpDialog').classList.add('cp-confirm-dialog');
  }
  function guardDraftNavigation(continueTo, destination = 'leave Campaigns') {
    const flow = window.SproutsMessageFlow;
    const edit = flow?.campaignEditInfo();
    if (!edit) return false;
    if (!edit.dirty) {
      flow.finishCampaignEdit(false, {leaving:true});
      return false;
    }
    if (draftNavigation?.dialog.open) return true;
    const title = 'Save changes to this draft?';
    const heading = `<div class="cp-grow sx-segment-picker-title">
      <span class="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true">${bulkIcon('mail')}</span>
      <h2 id="cpDialogTitle">${E(title)}</h2>
    </div>`;
    const body = `
      <p class="mo-lead" id="cpDraftNavigationDescription">You’re about to ${E(destination)}. Discarding keeps the last saved version.</p>
      <div class="cp-draft-modal-context">
        <span class="cp-draft-modal-person" aria-hidden="true">${edit.contactAvatar}</span>
        <div><strong>${E(edit.contact)}</strong><span>${E(edit.step)}</span></div>
      </div>
      <p class="cp-error" data-draft-save-error role="alert">${edit.valid ? '' : 'Add message text before saving.'}</p>`;
    const actions = btn('Discard and continue', 'leave-message-draft', 'ghost')
      + `<div class="cp-draft-modal-actions">${btn('Keep editing', 'dialog-close', 'ghost', 'autofocus')}
        ${btn('Save and continue', 'save-message-draft', 'primary', edit.valid ? '' : 'disabled')}</div>`;
    closePop();
    const draftDialog = dialog(title, body, actions, {
      title: heading,
      className: 'cp-draft-navigation-dialog',
      descriptionId: 'cpDraftNavigationDescription'
    });
    draftNavigation = {dialog:draftDialog, continueTo};
    return true;
  }
  function finishDraftNavigation(saveDraft) {
    const navigation = draftNavigation;
    if (!navigation) return;
    if (!window.SproutsMessageFlow.finishCampaignEdit(saveDraft, {leaving:true})) {
      navigation.dialog.querySelector('[data-draft-save-error]').textContent = persistError || 'Could not save this draft. Keep editing to try again.';
      return;
    }
    draftNavigation = null;
    returnFocus = null;
    closeDialog();
    navigation.continueTo();
  }
  function templatePreview(type) {
    const sample=M.create('Preview',type), steps=sample.steps;
    const destination=id=>steps.find(step=>step.id===id)?.name||id;
    return `<details class="cp-inspector-disclosure cp-template-preview"><summary>Preview starting sequence<span>${steps.length} steps</span></summary><div class="cp-preview-sequence">${steps.length?steps.map((step,i)=>`<article class="cp-preview-step" data-channel="${E(step.channel)}"><span class="cp-preview-icon">${icon(channelIcon(step))}</span><div><span class="cp-preview-meta">Step ${i+1} · ${E(step.channel)}${step.wait?` · Wait ${step.wait} days`:''}</span><strong>${E(step.name)}</strong>${step.channel==='Condition'?`<p class="cp-muted">${E(step.condition)}</p><div class="cp-preview-routes"><span>Yes → ${E(destination(step.yes))}</span><span>No → ${E(destination(step.no))}</span></div>`:step.body?`<details class="cp-preview-copy"><summary>Message preview</summary><p>${E(step.body)}</p></details>`:''}</div></article>`).join(''):'<p class="cp-sub">Start with an empty flow and add your own steps.</p>'}</div></details>`;
  }
  function refreshTemplatePreview() { const preview=$('#cpTemplatePreview');if(preview)preview.innerHTML=templatePreview($('#cpNewTemplate').value); }
  function rememberCampaignName(){
    const name=$('#cpNewName')?.value;
    if(name!==undefined)try{sessionStorage.setItem('sprouts-campaign-creation',JSON.stringify({name}));}catch{}
  }
  function creationContacts(rows=[]){
    return [...new Map(rows.filter(person=>person?.id!=null).map(person=>[String(person.id),M.clone(person)])).values()];
  }
  function newDialog(proposal = {}) {
    const contacts=creationContacts(proposal.contacts);
    let name=proposal.name||'';
    if(!name)try{name=JSON.parse(sessionStorage.getItem('sprouts-campaign-creation')||'{}').name||'';}catch{}
    const title=`<div class="cp-p1-create-title cp-grow">${dashboardIcon('send')}<h2 id="cpDialogTitle">Create a campaign</h2></div>`;
    const contactStrip=contacts.length?`<div class="cp-create-contact-strip"><div class="cp-create-contact-avatars" aria-hidden="true">${contacts.slice(0,3).map(person=>`<span class="cp-create-contact-avatar" title="${E(person.name)}">${ava(person)}</span>`).join('')}${contacts.length>3?`<span class="cp-create-contact-avatar cp-create-contact-extra">+${contacts.length-3}</span>`:''}</div><span><strong>${contacts.length} ${contacts.length===1?'contact':'contacts'}</strong> will be added</span></div>`:'';
    const body=`<form id="cpCreateCampaignForm" class="cp-stack" novalidate><p id="cpCreateDescription" class="cp-sub">${contacts.length?'Start with a draft. Build your flow when you’re ready.':'Start with a draft. Add contacts and build your flow when you’re ready.'}</p>${input('Campaign name',name,'id="cpNewName" placeholder="e.g. Pricing follow-up" maxlength="160" required aria-describedby="cpDialogError"')}${contactStrip}<p class="cp-error" id="cpDialogError" role="alert"></p></form>`;
    const foot=btn('Cancel','dialog-close')+'<button type="submit" form="cpCreateCampaignForm" class="btn primary sm">Create draft</button>';
    const d=dialog('Create a campaign',body,foot,{className:'cp-p1-create-dialog',title,descriptionId:'cpCreateDescription'});
    d.querySelector('form').addEventListener('submit',event=>{
      event.preventDefault();
      const field=$('#cpNewName'), value=field.value.trim(), error=$('#cpDialogError');
      if(!value){error.textContent='Enter a campaign name.';field.setAttribute('aria-invalid','true');field.focus();return;}
      const next=createBlank({...proposal,contacts,name:value},proposal.type||'blank');
      if(!next)error.textContent=persistError||'This draft could not be saved.';
      else notify('Draft created.');
    });
    $('#cpNewName').focus();
  }
  function useStarter(c){
    if(!c||!editable(c)||c.steps.length)return;
    dialog('Choose a starting sequence',`<div class="cp-stack">${select('Sequence','email',[['email','Email follow-up'],['signal','Signal-led outreach'],['event','Event follow-up']],'id="cpNewTemplate"')}<div id="cpTemplatePreview">${templatePreview('email')}</div></div>`,btn('Cancel','dialog-close')+btn('Use sequence','starter-apply','primary'));
  }
  function insertMenu(el, branch = '') {
    const c=camp();
    const afterFirst=!!branch||insertAt>0;
    const title=branch?`Add a step to ${branch==='yes'?'Yes':'No'}`:'Add a step';
    const sequence=c.steps.filter(step=>!step.branchOf);
    const context=branch?c.steps.find(step=>step.id===el.dataset.id)?.name
      :insertAt===0?'First step':sequence[insertAt]?`Before ${sequence[insertAt].name}`:`After ${sequence[insertAt-1]?.name || 'the previous step'}`;
    const branchAttrs=branch?`data-condition-id="${E(el.dataset.id)}" data-branch="${branch}"`:'';
    popover(el, `<div class="cp-insert-pop" role="dialog" aria-label="${title}" ${branchAttrs}>
      <header>${stepSymbol('Start',stepPickerIcon('workflow'))}<div><strong>${title}</strong><span>${E(context)}</span></div></header>
      <label class="cp-insert-search">${stepPickerIcon('search')}<input type="search" placeholder="Search steps" aria-label="Search steps to insert"></label>
      <div class="cp-insert-list">${libraryItems(c, {afterFirst, branch:!!branch, menu:true})}</div>
    </div>`, Math.min(414, innerWidth - 24));
    const menu = document.querySelector('#popRoot .pop:has(.cp-insert-pop)');
    if (!menu || popAnchor !== el) return;
    menu.classList.add('pai-component-menu');
    el.setAttribute('aria-expanded', 'true');
    menu.addEventListener('click', click);
    const search = menu.querySelector('input');
    const list = menu.querySelector('.cp-insert-list');
    search.addEventListener('input', () => {
      filterLibrary(menu, search.value);
      list.scrollTop = 0;
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closePop();
        el.focus({preventScroll:true});
        insertAt = null;
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      if (event.target === search && ['Home', 'End'].includes(event.key)) return;
      const rows = [...list.querySelectorAll('.cp-lib-item:not([hidden]):not(:disabled)')].filter(row=>!row.closest('details:not([open])'));
      if (!rows.length) return;
      const current = rows.indexOf(event.target);
      let next;
      if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = rows.length - 1;
      else if (current === -1) next = event.key === 'ArrowDown' ? 0 : rows.length - 1;
      else next = (current + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      event.preventDefault();
      rows[next].focus({preventScroll:true});
      rows[next].scrollIntoView({block:'nearest'});
    });
    search.focus({preventScroll:true});
  }
  function segmentsFor(c, all=segments()){
    const links=new Map((c.audienceSources||[]).filter(source=>source.mode==='dynamic').map(source=>[source.segmentId,source.ids]));
    return links.size?all.map(segment=>links.has(segment.id)?{...segment,contactIds:links.get(segment.id)}:segment):all;
  }
  function reconcileLinkedAudience(){
    if(storageBlocked||!db)return;
    const links=db.campaigns.filter(canAddContacts).flatMap(c=>(c.audienceSources||[])
      .filter(source=>source.mode==='dynamic'&&c.segmentIds.includes(source.segmentId)&&!c.pausedSegments.includes(source.segmentId))
      .map(source=>({c,source})));
    if(!links.length)return;
    links.sort((a,b)=>String(a.source.linkedAt||'').localeCompare(String(b.source.linkedAt||'')));
    const all=segments(),directory=people(),activeCampaigns=db.campaigns.filter(c=>!c.archived&&['Running','Scheduled'].includes(c.status));
    let snapshot;
    for(const {c,source} of links){
      const segment=all.find(s=>s.id===source.segmentId);
      if(!segment)continue;
      const reviewed=new Set(source.ids.concat(source.baselineIds||[])),excluded=new Set(c.excluded);
      const candidates=new Set(segment.contactIds.filter(id=>!reviewed.has(id)&&!excluded.has(id)));
      if(!candidates.size)continue;
      const enrolled=new Set(activeCampaigns.filter(other=>other.id!==c.id)
        .flatMap(other=>M.recipientIds(other,segmentsFor(other,all))));
      const fresh=M.eligible(c,directory.filter(p=>candidates.has(p.id)&&!enrolled.has(p.id)
        &&(p.emailStatus!=='catch-all'||c.catchAllApproved?.includes(p.id)))).map(p=>p.id);
      if(!fresh.length)continue;
      snapshot ||= M.clone(db);
      const existing=new Set(M.recipientIds(c,segmentsFor(c,all)));
      source.ids.push(...fresh);
      c.contactIds=[...new Set(c.contactIds.concat(fresh))];
      const added=fresh.filter(id=>!existing.has(id));
      const now=new Date().toISOString();
      for(const id of added)(c.addedAt ||= {})[id] ||= now;
      draftInitialMessages(c,added);
      c.updated=now;
      if(added.length)c.log.unshift({at:now,text:'Contacts added from a linked segment.'});
    }
    if(snapshot&&!save())db=snapshot;
  }
  const canAddContacts = c => !!c && !c.archived && ['Draft','Paused','Failed','Running'].includes(c.status);
  const segmentAttachment=(c,id)=>({
    id:c.id,name:c.name,status:c.status,paused:c.pausedSegments.includes(id)
  });
  function segmentCampaignAttachments(){
    const attachments=Object.create(null);
    for(const c of db.campaigns.filter(c=>!c.archived)){
      for(const id of c.segmentIds) attachments[id] ||= segmentAttachment(c,id);
    }
    return attachments;
  }
  function segmentCampaignAssociations(){
    const associations=Object.create(null);
    for(const [id,campaign] of Object.entries(segmentCampaignAttachments())){
      associations[id]=[{...campaign,automatic:true}];
    }
    for(const c of db.campaigns){
      const contactIds=new Set(c.contactIds),excluded=new Set(c.excluded);
      for(const source of c.audienceSources||[]){
        if(source.type!=='Segment'||source.mode!=='static'||!source.segmentId||
          !source.ids?.some(id=>contactIds.has(id)&&!excluded.has(id)))continue;
        const campaigns=associations[source.segmentId] ||= [];
        if(!campaigns.some(campaign=>campaign.id===c.id)){
          campaigns.push({id:c.id,name:c.name,archived:!!c.archived,automatic:false});
        }
      }
    }
    return associations;
  }
  function clearSegmentAttachment(c,id,now){
    const all=segments();
    const enrolled=M.recipientIds(c,segmentsFor(c,all));
    c.segmentIds=c.segmentIds.filter(value=>value!==id);
    c.pausedSegments=c.pausedSegments.filter(value=>value!==id);
    c.audienceSources=(c.audienceSources||[]).filter(source=>source.segmentId!==id||source.mode!=='dynamic');
    const remaining=new Set(M.recipientIds(c,segmentsFor(c,all)));
    c.contactIds.push(...enrolled.filter(personId=>!remaining.has(personId)));
    c.updated=now;
    c.log.unshift({at:now,text:'Segment detached. Existing contacts were kept.'});
  }
  function replaceSegmentAttachment(target,id,expected){
    if(storageBlocked)return false;
    const current=segmentCampaignAttachments()[id];
    if((current?.id||null)!==expected)return false;
    const links=db.campaigns.filter(c=>c.segmentIds.includes(id));
    const destination=target&&db.campaigns.find(c=>c.id===target);
    const segment=target&&segments().find(s=>s.id===id);
    if(target&&(!segment||!canAddContacts(destination)||current?.id===target))return false;
    if(!target&&!current)return false;
    const snapshot=M.clone(db),now=new Date().toISOString();
    links.filter(c=>c!==destination).forEach(c=>clearSegmentAttachment(c,id,now));
    if(destination){
      destination.segmentIds=[...new Set(destination.segmentIds.concat(id))];
      destination.pausedSegments=destination.pausedSegments.filter(value=>value!==id);
      destination.audienceSources=(destination.audienceSources||[]).filter(source=>source.segmentId!==id||source.mode!=='dynamic');
      destination.audienceSources.push({id,segmentId:id,name:segment.name,type:'Segment',mode:'dynamic',linkedAt:now,ids:[],baselineIds:[...segment.contactIds]});
      destination.updated=now;
      destination.log.unshift({at:now,text:'Segment attached for new contacts.'});
    }
    if(!save()){db=snapshot;return false;}
    if(root?.isConnected&&S.module==='campaigns')render();
    return target?segmentAttachment(destination,id):true;
  }
  function sourceRecords(c) {
    const known = segments();
    return (c.audienceSources || []).concat(c.segmentIds.filter(id=>!(c.audienceSources||[]).some(s=>s.segmentId===id&&s.mode==='dynamic')).map(id=>({
      id,segmentId:id,mode:'dynamic',type:'Segment',name:known.find(s=>s.id===id)?.name||'Segment no longer available',ids:known.find(s=>s.id===id)?.contactIds||[]
    })));
  }
  function planIntake(target,ids,choices={},consent=false,context={}) {
    const c=target==='new'?M.create(context.campaignName||'New campaign','blank'):db.campaigns.find(item=>item.id===target);
    const existing=c?new Set(M.recipientIds(c,segmentsFor(c))):new Set();
    const records=new Map(people().concat(context.records||[]).map(p=>[p.id,p]));
    const memberships=window.SproutsCampaigns.audienceConflicts(ids,target);
    const conflicts=new Set(memberships.map(row=>row.contactId));
    const importedIds=new Set((context.records||[]).map(p=>p.id));
    const accepted=[],rejected=[...(context.rejected||[])],awaitingVerification=[];
    const withConsent=c&&{...c,catchAllApproved:[...(c.catchAllApproved||[]),...(consent?ids:[])]};
    const suppression=c?.settings.suppression.split(/[\n,]+/).map(x=>x.trim().toLowerCase()).filter(Boolean)||[];
    for(const id of new Set(ids)){
      const p=records.get(id),email=String(p?.email||'').trim().toLowerCase();
      let reason='';
      if(!p)reason='Contact is no longer available';
      else if(p.optedOut)reason='Contact opted out';
      else if(suppression.some(x=>email.includes(x)||String(p.company||'').toLowerCase()===x))reason='Campaign suppression rule';
      else if(existing.has(id)&&!context.updateIds?.includes(id))reason='Already in this campaign';
      else if(conflicts.has(id)&&!['move','both'].includes(choices[id]))reason='Already in an active campaign';
      else if(p.emailStatus==='catch-all'&&!consent&&!c?.catchAllApproved?.includes(id))reason='Catch-all email needs consent';
      else if(withConsent&&!M.eligible(withConsent,[p]).length){
        if(editable(c)&&importedIds.has(id)&&M.canVerifyEmail(p))awaitingVerification.push(id);
        else reason=!email?'Email required for this sequence':'Email verification required';
      }
      if(reason)rejected.push({id,sourceRow:p?.sourceRow,reason});
      else accepted.push(id);
    }
    return {accepted,rejected,awaitingVerification,added:accepted.filter(id=>!existing.has(id)).length,updated:accepted.filter(id=>context.updateIds?.includes(id)).length,memberships};
  }
  function commitIntake(target,ids,choices,consent,context={}) {
    reconcileLinkedAudience();
    const c=target==='new'?M.create(context.campaignName,'blank'):db.campaigns.find(item=>item.id===target);
    if(!canAddContacts(c)||storageBlocked)return false;
    if(context.source?.mode==='dynamic'&&'previousAttachment' in context){
      const current=segmentCampaignAttachments()[context.source.segmentId]?.id||null;
      if(current!==context.previousAttachment)return false;
    }
    const plan=planIntake(target,ids,choices,consent,context);
    if(!plan.accepted.length)return false;
    const snapshot=M.clone(db),previousIds=new Set(M.recipientIds(c,segmentsFor(c)));
    if(target==='new')db.campaigns.unshift(c);
    for(const {contactId,campaigns} of plan.memberships){
      if(!plan.accepted.includes(contactId)||choices[contactId]!=='move')continue;
      for(const item of campaigns){
        const old=db.campaigns.find(campaign=>campaign.id===item.id);
        old.excluded=[...new Set(old.excluded.concat(contactId))];
        old.contactIds=old.contactIds.filter(id=>id!==contactId);
        old.updated=new Date().toISOString();
        old.log.unshift({at:old.updated,text:'Contact removed after campaign conflict review.'});
      }
    }
    const accepted=new Set(plan.accepted),sourceId=context.source?.mode==='dynamic'?context.source.segmentId:crypto.randomUUID();
    if(context.records?.length){
      db.importedPeople ||= {};
      for(const p of context.records.filter(person=>accepted.has(person.id))){
        const {sourceRow,replaceEmail,...record}=p;
        db.importedPeople[p.id]=record;
        const enrichment=db.contactEnrichment?.[p.id];
        if(replaceEmail&&enrichment) {
          for(const field of ['email','emailStatus','verified']) delete enrichment.values?.[field];
          for(const group of ['fields','attempts','samples']) delete enrichment[group]?.email;
        }
      }
    }
    c.audienceSources ||= [];
    const source={type:'Prospects',name:'Prospects',linkedAt:new Date().toISOString(),...context.source,id:sourceId,ids:plan.accepted};
    const oldSource=c.audienceSources.find(item=>item.id===sourceId);
    if(oldSource)Object.assign(oldSource,{...source,ids:[...new Set(oldSource.ids.concat(source.ids))]});
    else c.audienceSources.push(source);
    if(source.mode==='dynamic'){
      const now=new Date().toISOString();
      for(const other of db.campaigns.filter(other=>other!==c&&other.segmentIds.includes(source.segmentId))){
        clearSegmentAttachment(other,source.segmentId,now);
      }
      c.segmentIds=[...new Set(c.segmentIds.concat(source.segmentId))];
      const blocked=new Set(plan.rejected.filter(row=>row.id&&!previousIds.has(row.id)).map(row=>row.id));
      c.excluded=[...new Set(c.excluded.concat([...blocked]))];
    }
    c.contactIds=[...new Set(c.contactIds.concat(plan.accepted))];
    c.excluded=c.excluded.filter(id=>!accepted.has(id));
    if(consent)c.catchAllApproved=[...new Set((c.catchAllApproved||[]).concat(plan.accepted))];
    for(const id of plan.accepted)(c.addedAt ||= {})[id] ||= new Date().toISOString();
    const awaitingVerification=new Set(plan.awaitingVerification);
    draftInitialMessages(c,plan.accepted.filter(id=>!previousIds.has(id)&&!awaitingVerification.has(id)));
    c.updated=new Date().toISOString();
    c.log.unshift({at:c.updated,text:'Contacts added after audience review.'});
    if(!save()){db=snapshot;return false;}
    syncImportedPeople();
    if(active===c.id&&root?.isConnected)render();
    return {...plan,id:c.id,ids:plan.accepted,skipped:plan.rejected.length,openContacts:()=>window.SproutsCampaigns.openAudience(c.id,plan.accepted)};
  }
  const hostImportedIds = new Set();
  const hostOriginalPeople = new Map();
  function syncImportedPeople(){
    if(typeof CONTACTS==='undefined')return;
    for(let index=CONTACTS.length-1;index>=0;index--){
      const id=CONTACTS[index].id;
      if(!hostImportedIds.has(id))continue;
      if(hostOriginalPeople.has(id))CONTACTS[index]=hostOriginalPeople.get(id);
      else CONTACTS.splice(index,1);
    }
    hostImportedIds.clear();
    hostOriginalPeople.clear();
    for(const p of Object.values(db?.importedPeople||{})){
      const index=CONTACTS.findIndex(contact=>contact.id===p.id);
      if(index<0)CONTACTS.push(p);
      else {hostOriginalPeople.set(p.id,CONTACTS[index]);CONTACTS[index]={...CONTACTS[index],...p};}
      hostImportedIds.add(p.id);
    }
  }
  function reviewImported(c,request,back,done){
    const directory=people();
    const keyOf=window.SproutsCampaignIntake.identityKeys;
    const keys=new Map();
    for(const person of directory){
      for(const key of keyOf(person)){
        if(!keys.has(key))keys.set(key,[]);
        keys.get(key).push(person);
      }
    }
    const staged=new Set(),updated=new Set(),records=[],updateIds=[],rejected=[...(request.preRejected||[])];
    let nextId=directory.reduce((max,p)=>Math.max(max,Number(p.id)||0),1000000)+1;
    for(const input of request.records){
      const identity=keyOf(input),matches=new Set(identity.flatMap(key=>keys.get(key)||[]));
      const match=[...matches][0];
      const reason=matches.size>1?'Identifiers match different contacts':(identity.some(key=>staged.has(key))||updated.has(match?.id))?'Duplicate row in file':match&&request.duplicatePolicy!=='update'?'Duplicate contact':'';
      if(reason){rejected.push({sourceRow:input.sourceRow,reason});continue;}
      identity.forEach(key=>staged.add(key));
      const matchedAccount=typeof ACCTS!=='undefined'&&input.company?ACCTS.find(a=>a.name.toLowerCase()===input.company.toLowerCase()):null;
      const p={...match,id:match?.id||nextId++,acct:matchedAccount?.id||match?.acct,importedFromCampaign:true,sourceRow:input.sourceRow};
      const name=[input.firstName,input.lastName].filter(Boolean).join(' ');
      for(const [field,value] of Object.entries({name,email:input.email,linkedin:input.linkedin,phone:input.phone,title:input.title,company:input.company}))if(value)p[field]=value;
      p.name ||= p.email || 'LinkedIn contact';
      p.company ||= 'Independent';
      p.title ||= '';
      p.email ||= '';
      p.phone ||= '';
      p.phoneStatus=p.phone?'available':'not-found';
      p.customFields={...match?.customFields,...input.customFields};
      p.campaignSuppliedEmail=input.email||(M.suppliedCampaignEmail(match||{})?match.email:'');
      if(input.email&&input.email!==match?.email){
        p.emailStatus='unverified';p.verified=false;p.replaceEmail=true;
        delete p.sampleVerification;
        p.sampleFields={...p.sampleFields,email:false};
      }
      // The prototype uses a simulated verification result for well-formed input.
      if(request.enrich&&p.email&&p.emailStatus!=='catch-all'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)){p.verified=true;p.emailStatus='verified';p.sampleVerification=true;p.replaceEmail=true;}
      if(match){updated.add(p.id);updateIds.push(p.id);}
      records.push(p);
    }
    closeDialog();
    window.SourceContactsFlow.guard(records.map(p=>p.id),c.id,done,back,{records,updateIds,rejected,source:{type:request.type==='manual'?'Manual':'CSV',name:request.name||'Manual entry'},afterCommit:true});
  }
  function showIntake(c){
    if(!canAddContacts(c)||!window.SproutsCampaignIntake)return;
    window.SproutsCampaignIntake.open({
      show:dialog,
      close:closeDialog,
      people:()=>people(),
      openProspects:back=>picker('contact',[],back),
      openSegments:back=>chooseIntakeSegment(c,back),
      review:(request,back,done)=>reviewImported(c,request,back,done)
    });
  }
  function chooseIntakeSegment(c,back,selectedId='',mode='static'){
    const choices=segments().filter(segment=>segment.contactIds.length||segment.type.toLowerCase()==='dynamic');
    const body=choices.length?'<div class="cp-stack">'+select('Segment',selectedId||choices[0].id,choices.map(s=>[s.id,s.name+' · '+s.contactIds.length+' contacts']),'id="cpIntakeSegment"')+select('Membership',mode,[['static','Current members only'],['dynamic','Keep adding new members']],'id="cpIntakeMode"')+'</div>':'<p class="cp-sub">No segments are available.</p>';
    const d=dialog('Add from segment',body,'<button type="button" class="btn ghost sm" data-intake-back>Back</button>'+btn('Review contacts','review-intake-segment','primary',choices.length?'':'disabled'));
    d.querySelector('[data-intake-back]').addEventListener('click',()=>back?.(),{once:true});
    intakeReturn=back;
  }
  let intakeReturn=null;
  function reviewContactIds(c,ids,source,back){
    closeDialog();
    window.SourceContactsFlow.guard(ids,c.id,null,back,{source});
  }
  function picker(kind, selection, back) {
    intakeReturn=back||null;
    let c = camp();
    if(kind==='segment'){
      chooseIntakeSegment(c,back||(()=>showIntake(c)),selection?.[0], 'dynamic');
      return;
    }
    modalSelection = new Set(selection || (kind === 'segment' ? c.segmentIds : []));
    dialog(kind === 'segment' ? 'Add segments' : 'Add contacts', `<label class="cp-search">${icon('search')}<input id="cpPickerSearch" placeholder="Search ${kind === 'segment' ? 'segments' : 'contacts'}" aria-label="Search audience"></label><div id="cpPickerRows" class="cp-picker-list">${pickerRows(kind, '')}</div><p class="cp-muted" id="cpPickerCount">${modalSelection.size} selected</p>`, btn('Cancel', 'dialog-close') + btn('Apply audience', 'apply-audience', 'primary', `data-kind="${kind}"`));
    $('#cpPickerSearch').dataset.kind = kind;
    if(kind==='contact'){
      const button=$('[data-cp="apply-audience"]');
      button.textContent='Review contacts';
      button.disabled=!modalSelection.size;
      if(back){const cancel=$('#cpDialog .cp-dialog-foot [data-cp="dialog-close"]');cancel.textContent='Back';cancel.dataset.cp='intake-back';}
    }
  }
  function pickerRows(kind, q) {
    let rows = kind === 'segment' ? segments() : people();
    return rows.filter(p => (p.name + ' ' + (p.company || '')).toLowerCase().includes(q.toLowerCase())).map(p => `<label class="cp-check"><input type="checkbox" data-picker="${E(p.id)}" ${modalSelection.has(p.id) ? 'checked' : ''}><span class="cp-grow">${E(p.name)}<small class="cp-sub" style="display:block">${kind === 'segment' ? p.contactIds.length + ' contacts · ' + p.type : E(p.company) + ' · ' + E(p.title)}</small></span>${kind === 'contact' ? status(p.verified ? 'Verified' : 'Unverified') : ''}</label>`).join('') || '<div class="cp-empty"><h3>No matches</h3><p>Try another name.</p></div>';
  }
  function review(c = camp()) {
    if (!c) {
      notify('Open a campaign to review its setup.');
      return;
    }
    const errors = currentChecks(c);
    const contacts = audience(c);
    const eligible = M.eligible(c, contacts).length;
    const canEdit = editable(c);
    const paused = c.status === 'Paused';
    const title = canEdit ? 'Review campaign' : 'Campaign setup';
    const description = canEdit
      ? 'Review who can enter the flow and when it can start.'
      : c.archived ? 'Restore this campaign to make changes.'
      : c.status === 'Completed' ? 'Duplicate this campaign to start a new draft.'
      : 'Pause the campaign or cancel its schedule before changing setup.';
    const heading = `<div class="cp-grow sx-segment-picker-title">
      <span class="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true">${icon('send')}</span>
      <h2 id="cpDialogTitle">${title}</h2>
    </div>`;
    const deliveryDays = c.settings.days.join(', ') || 'No days selected';
    const deliveryHours = `${readableTime(c.settings.start)} – ${readableTime(c.settings.end)}`;
    const groups = (c.callingJourney?c.steps.filter(s=>s.channel==='Call').map(step=>{
      const split=callAudienceSplit(c,step),auto=isAutopilotStep(step);
      const from=auto?split.agent?.from:step.options.callFrom;
      return `<section class="cj-review-call"><span class="cj-symbol">${stepPickerIcon(auto?'bot':'phone')}</span><div><strong>${auto?'Autopilot':'Live Assist'}</strong><p>${auto?split.ai+' AI-led · '+split.rep+' routed to Live Assist':split.rep+' rep-led'} · ${split.held} held back${split.review?' · '+split.review+' to review':''}</p><small>${E(from||'Caller number required')}${auto&&split.agent?.calendar?' · Demo calendar':''}</small></div></section>`;
    }).join(''):'')+`<div class="cp-launch-facts">
      <section aria-labelledby="cpLaunchAudience">
        <h3 id="cpLaunchAudience">Audience and flow</h3>
        <dl>
          <div><dt>Eligible contacts</dt><dd>${eligible}</dd></div>
          <div><dt>Excluded at launch</dt><dd>${contacts.length - eligible}</dd></div>
          <div><dt>Flow steps</dt><dd>${c.steps.length}</dd></div>
        </dl>
      </section>
      <section aria-labelledby="cpLaunchDelivery">
        <h3 id="cpLaunchDelivery">Delivery</h3>
        <dl>
          <div><dt>New contacts per day</dt><dd>${E(c.settings.daily)}</dd></div>
          <div><dt>Sending days</dt><dd>${E(deliveryDays)}</dd></div>
          <div><dt>Delivery window</dt><dd>${E(deliveryHours)}<small>${E(c.settings.timezone)}</small></dd></div>
        </dl>
      </section>
    </div>`;
    const readiness = errors.length ? `<section class="cp-launch-checks" aria-labelledby="cpLaunchCheckTitle">
      <h3 id="cpLaunchCheckTitle">${icon('warning')} ${errors.length === 1 ? '1 check needs attention' : `${errors.length} checks need attention`}</h3>
      <ul>${errors.map((issue, checkIndex) => `<li><span>${E(issue.text)}</span>
        ${canEdit ? btn('Fix ' + icon('arrowR'), 'fix-check', 'ghost', `data-id="${E(c.id)}" data-value="${E(issue.tab)}" data-check-index="${checkIndex}" aria-label="Fix: ${E(issue.text)}"`) : ''}
      </li>`).join('')}</ul>
    </section>` : `<p class="cp-launch-ready">${icon('check')} ${canEdit ? paused ? 'Ready to resume' : 'Ready to launch' : 'Setup checks pass'}</p>`;
    const start = canEdit && !errors.length ? `<div class="cp-launch-scheduling">
      ${select('Start', 'now', [['now', 'Start now'], ['schedule', 'Schedule for later']], 'id="cpLaunchMode"')}
      ${window.SproutsLaunchSchedule.field()}
    </div>
    ${checkbox('I have reviewed the audience, copy and delivery settings.', false, 'id="cpLaunchAck"')}` : '';
    const label = paused ? 'Resume campaign' : 'Launch campaign';
    const footer = canEdit
      ? btn(paused ? 'Keep paused' : c.status === 'Draft' ? 'Keep draft' : 'Cancel', 'dialog-close', 'ghost', 'autofocus') +
        btn(label, 'launch', 'primary', `disabled id="cpLaunchButton" data-id="${E(c.id)}"`)
      : btn('Done', 'dialog-close', 'ghost', 'autofocus');
    const d = dialog(title, `<div class="cp-launch-review">
      <p id="cpLaunchReviewDescription">${description}</p>
      <div class="cp-draft-modal-context cp-launch-identity">
        <span class="cp-launch-mark" aria-hidden="true">${campaignEmoji(c.name)}</span>
        <strong>${E(c.name)}</strong>${status(c.status)}
      </div>
      ${groups}${readiness}${start}
      <p id="cpDialogError" class="cp-error" role="alert"></p>
    </div>`, footer, {title: heading, descriptionId: 'cpLaunchReviewDescription', className: 'cp-draft-navigation-dialog'});
    const inlineError = d.querySelector('#cpDialogError');
    d.querySelector('#cpLaunchMode')?.addEventListener('change', event => {
      d.querySelector('#cpLaunchButton').textContent = event.target.value === 'schedule' ? 'Schedule campaign' : label;
      inlineError.textContent = '';
    });
    d.querySelector('#cpScheduleDate')?.addEventListener('input', () => { inlineError.textContent = ''; });
    window.SproutsLaunchSchedule.mount(d,{open:choicePopover,close:()=>closeChoiceMenu(),position:positionDialogChoice,icon});
  }
  function mailboxLog(text) {
    db.mailboxLog=db.mailboxLog||[];db.mailboxLog.unshift({text,at:new Date().toISOString()});db.mailboxLog=db.mailboxLog.slice(0,30);
  }
  function updateMailbox(mailbox) {
    const index = db.mailboxes.findIndex(box=>box.id===mailbox.id);
    if (index < 0) return {ok:false,message:'This mailbox is no longer available.'};
    const previous = db.mailboxes[index], previousLog = db.mailboxLog?.slice();
    db.mailboxes[index] = mailbox;
    mailboxLog('Updated settings for '+mailbox.email+'.');
    if (save()) return {ok:true};
    db.mailboxes[index] = previous;
    db.mailboxLog = previousLog;
    return {ok:false,message:'Could not save mailbox settings. Try again.'};
  }
  function mailboxRemovalImpact(id) {
    const mailbox = db.mailboxes.find(box=>box.id===id);
    if (!mailbox) return null;
    const campaigns = db.campaigns.filter(c=>c.settings.pool.includes(id)||Object.values(c.senders || {}).includes(id));
    const active = campaigns.filter(c=>!c.archived && ['Running','Scheduled'].includes(c.status));
    const paused = active.filter(c=>{
      if (!c.steps.some(step=>step.channel==='Email')) return false;
      if (Object.values(c.senders || {}).includes(id)) return true;
      const remaining = db.mailboxes.filter(box=>box.id!==id && c.settings.pool.includes(box.id) && box.status==='Healthy' && box.dns);
      return !remaining.length || remaining.reduce((capacity,box)=>capacity+Number(box.cap),0) < c.settings.daily;
    });
    return {mailbox,campaigns,paused,continuing:active.filter(c=>!paused.includes(c))};
  }
  function removeMailbox(id) {
    const impact = mailboxRemovalImpact(id);
    if (!impact) return {ok:false,message:'This mailbox is no longer available.'};
    const previous = {mailboxes:db.mailboxes,campaigns:db.campaigns,mailboxLog:db.mailboxLog?.slice()};
    db.mailboxes = db.mailboxes.filter(box=>box.id!==id);
    db.campaigns = db.campaigns.map(c=>{
      if (!impact.campaigns.includes(c)) return c;
      const updated = M.clone(c);
      updated.settings.pool = updated.settings.pool.filter(mailboxId=>mailboxId!==id);
      if (updated.settings.weights) delete updated.settings.weights[id];
      updated.senders = Object.fromEntries(Object.entries(updated.senders || {}).filter(([,mailboxId])=>mailboxId!==id));
      if (impact.paused.includes(c)) {
        M.transition(updated,c.status==='Running'?'Paused':'Draft');
        if (c.status==='Scheduled') delete updated.scheduledAt;
      }
      return updated;
    });
    mailboxLog('Removed '+impact.mailbox.email+'.');
    if (save()) return {ok:true,message:impact.paused.length?'Mailbox removed. Review the affected campaigns before restarting them.':'Mailbox removed.'};
    Object.assign(db,previous);
    return {ok:false,message:'Could not remove the mailbox. Try again.'};
  }
  function trackingDomain(domain) {
    return `<div class="cp-domain-tracking"><small class="cp-muted">Tracking domain</small><span>${E(db.domainTracking?.[domain]||'Not configured')}</span>${btn(db.domainTracking?.[domain]?'Edit':'Set up','tracking-setup','ghost',`data-value="${E(domain)}"`)}</div>`;
  }
  function mailboxActivity() {
    return section('Activity',`<div class="cp-panel">${(db.mailboxLog||[]).map(l=>`<div class="cp-line"><time class="cp-muted">${E(new Date(l.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}))}</time><span>${E(l.text)}</span></div>`).join('')||'<div class="cp-line cp-muted">Mailbox changes will appear here.</div>'}</div>`);
  }
  function mailboxesView() {
    return `<header class="cp-head">${tiny('chevL',camp()?'Back to campaign':'Back to Campaigns','mailbox-return')}<h1 class="cp-grow" tabindex="-1" id="cpMailboxTitle">Mailboxes & domains</h1>${btn('Add mailbox','channel-mailbox-provider')}</header><main class="cp-main">${channelControls()?.renderMailboxContent()||''}</main>`;
  }
  function previewStep(personId) {
    const c=camp(),s=composerDraft?.value||c.steps.find(x=>x.id===stepId),list=audience(c).length?audience(c):people(),p=list.find(x=>String(x.id)===String(personId))||list[0];
    if(!p)return notify('Add a contact to preview this message.');
    const email = s.channel === 'Email';
    const mailbox = email ? draftMailbox(c,p,list.map(person=>person.id)) : undefined;
    const resolve = text => M.personalize(text,p,c,s,mailbox);
    const draft = (source, toSubject, html, files) => ({
      subject: resolve(toSubject),
      body: M.draftBody(source,p,c,s,mailbox),
      rich: email && html && !c.settings.plain && !s.options.plain
        ? window.SproutsCampaignSignature.personalize(html, resolve) : '',
      files: files || []
    });
    const primary = draft(s.body, s.subject, s.bodyHtml, s.options.attachments);
    const variant = email && s.options.ab ? draft(s.variant, s.options.variantSubject ?? s.subject, s.variantHtml, s.options.variantAttachments) : null;
    const unresolved = [...new Set([primary, variant].filter(Boolean).flatMap(copy => (copy.subject+' '+copy.body).match(/\{[^{}]+\}/g) || []))];
    const copyView = copy => `${copy.subject ? `<h3>${E(copy.subject)}</h3>` : ''}
      <div class="cp-preview ${copy.rich ? 'cp-rich-message-preview' : ''}">${copy.rich || E(copy.body)}</div>
      ${copy.files.length ? `<ul class="cp-preview-attachments" aria-label="Attachments">${copy.files.map(file => `<li>${E(file.name)}</li>`).join('')}</ul>` : ''}`;
    const alreadyOpen=$('#cpDialog')?.open,previousFocus=returnFocus;
    dialog('Message preview',`<div class="cp-stack">${select('Preview as',String(p.id),list.map(x=>[String(x.id),x.name+' · '+x.company]),'id="cpPreviewContact"')}${unresolved.length?`<p class="cp-error" role="alert">Add a value or fallback for ${unresolved.map(E).join(', ')}.</p>`:''}
      ${copyView(primary)}${variant ? `<details><summary>Variant B</summary><div class="cp-stack">${copyView(variant)}</div></details>` : ''}</div>`);
    if(alreadyOpen)returnFocus=previousFocus;
  }
  function canEdit() {
    if (!camp() || !editable(camp())) {
      notify('Pause or restore the campaign before editing.');
      return false;
    }
    return true;
  }
  function reorder(from, to) {
    let c = camp();
    if (!canEdit()) return;
    let a = c.steps.findIndex(s => s.id === from),
      b = c.steps.findIndex(s => s.id === to);
    if (a < 0 || b < 0 || a === b || c.steps[a].branchOf || c.steps[b].branchOf) return;
    const moved = c.steps.splice(a, 1)[0];
    c.steps.splice(b, 0, moved);
    invalidate(c);
    touch(c, 'Sequence reordered.');
    render();
    notify('Step moved. Review any condition routes before launch.');
  }
  function switchCampaign(id) {
    const next=id?db.campaigns.find(c=>c.id===id):null;
    if(id&&!next)return;
    closePop();
    if(id===active){$('.cp-campaign-switcher')?.focus({preventScroll:true});return;}
    const current=camp();
    if(composerDraft){
      const changed=JSON.stringify(composerDraft.value)!==JSON.stringify(current?.steps.find(s=>s.id===composerDraft.stepId));
      if(changed){
        confirm('Discard message changes?','Your saved message is kept. Changes in this editor have not been applied.',()=>{composerDraft=null;inspectorTab='configure';switchCampaign(id);},'Discard changes');
        return;
      }
      composerDraft=null;
    }
    if(current&&view==='outline'&&!applyTextDraft())return;
    if(next)open(next.id);
    else{active=null;stepId=null;homeTab='campaigns';render();}
  }
  function campaignSwitcher(el) {
    if(el.getAttribute('aria-expanded')==='true'){closePop();return;}
    const rows=db.campaigns.map(c=>`<button type="button" class="list-switcher-row ${c.id===active?'on':''}" data-cp="switch-campaign" data-id="${E(c.id)}" ${c.id===active?'aria-current="true"':''}><span class="list-switcher-mark" aria-hidden="true">${campaignEmoji(c.name)}</span><span class="list-switcher-label">${E(c.name)}</span>${c.id===active?`<span class="check" aria-hidden="true">${icon('check')}</span>`:''}</button>`).join('');
    popover(el,`<div class="list-switcher cp-campaign-switcher-menu" role="dialog" aria-label="Switch campaign"><label class="pop-search">${icon('search')}<input aria-label="Search campaigns" placeholder="Search campaigns…" autocomplete="off"></label><div class="list-switcher-rows">${rows}</div><div class="sr-empty cp-switch-empty" hidden>No matching campaigns.</div><div class="pop-div"></div><button type="button" class="pop-item list-switcher-new" data-cp="switch-campaign-all">${icon('send')} Open campaign list</button></div>`,342);
    const menu=document.querySelector('#popRoot .pop');
    if(!menu?.querySelector('.cp-campaign-switcher-menu'))return;
    menu.classList.add('pai-component-menu');
    el.setAttribute('aria-expanded','true');
    menu.addEventListener('click',click);
    const search=menu.querySelector('input'),empty=menu.querySelector('.cp-switch-empty');
    const visibleRows=()=>[...menu.querySelectorAll('[data-cp="switch-campaign"]')].filter(row=>!row.hidden);
    search.addEventListener('input',()=>{
      const query=search.value.trim().toLocaleLowerCase();
      menu.querySelectorAll('[data-cp="switch-campaign"]').forEach(row=>row.hidden=!row.querySelector('.list-switcher-label').textContent.toLocaleLowerCase().includes(query));
      empty.hidden=visibleRows().length>0;
    });
    menu.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closePop();el.focus({preventScroll:true});return;}
      if(event.target===search&&event.key==='Enter'){
        const first=visibleRows()[0];if(first){event.preventDefault();switchCampaign(first.dataset.id);}return;
      }
      if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
      const items=[...visibleRows(),menu.querySelector('[data-cp="switch-campaign-all"]')],index=items.indexOf(document.activeElement);
      if(!items.length)return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(index+1)%items.length:(index-1+items.length)%items.length;
      items[next].focus({preventScroll:true});
    });
    search.focus({preventScroll:true});
  }
  function rowMenu(el, id) {
    const c = db.campaigns.find(c => c.id === id);
    if (!c) return;
    const item = (label, action, glyph) => '<button class="pop-item cp-campaign-menu-item" role="menuitem" data-cp="' + action + '" data-id="' + E(c.id) + '">' + icon(glyph) + '<span>' + label + '</span></button>';
    popover(el, '<div role="menu" aria-label="Campaign actions">' + item('Open campaign', 'open','arrowR') + item('Duplicate as draft', 'duplicate','copy') + (c.status === 'Running' ? item('Pause campaign', 'row-pause','pause') : c.status === 'Paused' ? item('Review before resuming', 'row-review','eye') : '') + (!c.archived && ['Running', 'Paused'].includes(c.status) ? item('End campaign', 'end-campaign','x') : '') + item(c.archived ? 'Restore campaign' : 'Archive campaign', 'archive',c.archived?'refresh':'lock') + '<div class="pop-sep"></div>' + item('Delete campaign', 'delete','trash') + '</div>', 220);
    const menu = document.querySelector('#popRoot .pop');
    menu.addEventListener('click', click);
    menu.addEventListener('keydown', e => {
      const items = [...menu.querySelectorAll('button')],
        i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closePop();
        el.focus();
      } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        items[e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
      }
    });
    menu.querySelector('button').focus();
  }
  function download(name, data) {
    const a = document.createElement('a'),
      url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json'
      }));
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function click(e) {
    if (e.target.matches?.(':is(.cp-email-verification-dialog,.cp-draft-navigation-dialog,.cp-contact-dialog)[open]')) {
      closeDialog();
      return;
    }
    let el = e.target.closest('[data-cp]');
    if (!el || el.disabled) return;
    let a = el.dataset.cp,
      v = el.dataset.value,
      id = el.dataset.id,
      c = camp();
    if(a==='studio-record'){closeDialog();window.callStudioEntry={id:c.id,step:v,record:id};goModule('dialer');return;}
    if(a==='studio-open'){window.callStudioEntry={id:c.id,step:stepId,mode:['Autopilot','AI agent'].includes(c.steps.find(s=>s.id===stepId)?.options?.callMode)?'Autopilot':'Live Assist'};goModule('dialer');return;}
    const messageFlow = window.SproutsMessageFlow;
    if (messageFlow?.campaignEditInfo() && !['dialog-close','confirm','leave-message-draft','save-message-draft','campaign-switcher'].includes(a)) {
      if ((a === 'tab' && v === tab) || (a === 'switch-campaign' && id === active)) return;
      const tabLabel = {flow:'Flow',audience:'People',results:'Results',settings:'Settings'}[v];
      const destination = a === 'tab' && tabLabel ? `open ${tabLabel}`
        : ['switch-campaign','switch-campaign-all','back','open','open-results','open-draft-contacts'].includes(a) ? 'leave this campaign'
        : ['message-scope','message-variant'].includes(a) ? 'change this view' : null;
      if (!destination) return messageFlow.locateCampaignEdit();
      if (guardDraftNavigation(() => {
        click({target:el});
        if (a === 'tab' && v !== 'audience') $(`[data-cp="tab"][data-value="${v}"]`)?.focus({preventScroll:true});
      }, destination)) return;
    }
    if(channelControls()?.click(a,el)||reportingControls()?.click(a,el)||overviewControls()?.click?.(a,el))return;
    if(composerDraft&&['tab','back','flow-view','edit-step','start-config','start-checks','review','close-editor','inspector-tab','add-step','duplicate-step','remove-step','step-up','step-down','starter-apply','unlock-flow','flow-templates','flow-template-save','flow-template-apply'].includes(a)){
      if(JSON.stringify(composerDraft.value)!==JSON.stringify(c.steps.find(s=>s.id===composerDraft.stepId))){
        confirm('Discard message changes?','Your saved message is kept. Changes in this editor have not been applied.',()=>{composerDraft=null;inspectorTab='configure';click({target:el});},'Discard changes');return;
      }
      composerDraft=null;
    }
    if(c && canRequestEdit(c) && !editable(c) && ['add-step','duplicate-step','remove-step','step-up','step-down','unlock-flow'].includes(a)){
      confirm(c.status==='Running'?'Pause to edit this flow?':'Cancel schedule to edit?', 'Your content is kept. Review the campaign before resuming.',()=>{
        M.transition(c,c.status==='Running'?'Paused':'Draft');delete c.scheduledAt;touch(c,'Unlocked flow for editing.');render();
        if(a!=='unlock-flow')click({target:el});
      },c.status==='Running'?'Pause and edit':'Cancel schedule and edit');
      return;
    }
    if(c&&view==='outline'&&['tab','back','add-step','start-config','start-checks'].includes(a)&&!applyTextDraft())return;
    if(c&&view==='outline'&&['flow-templates','flow-template-save','flow-template-apply'].includes(a)&&!applyTextDraft())return;
    if(c&&flowTemplateControls().click(a,el))return;
    if(c&&window.SproutsCampaignReports.click(a,el,c,{render,people:audience(c)}))return;
    if(a==='focus-step-message'){const field=$('.cp-p1-message');if(field)field.focus();else{const note=$('[data-step-option="connectionNote"]');if(note&&!note.checked)note.click();}return;}
    if(a==='campaign-delivery'){openCallSchedule();return;}
    if(a==='edit-saved-schedule'){const id=el.dataset.id;openGeneral('schedules');channelControls().click('schedule-edit',{dataset:{id}});return;}
    if(a==='write-with-ai'){openAIOnMount=true;composerDraft={campaignId:c.id,stepId,value:M.clone(c.steps.find(s=>s.id===stepId))};openStepInspector(stepId,'composer');render();return;}
    if (c && (c.archived || c.status === 'Completed') && a === 'regenerate-person') {
      notify('Restore or duplicate this campaign before editing messages.');
      return;
    }
    if(a==='contact-bulk-generate-messages'||a==='contact-bulk-view-messages'){
      campaignContactMessageSelection(a==='contact-bulk-generate-messages'?'generate':'view',[...audienceSelection].map(Number));
      return;
    }
    if(a==='contact-bulk-menu'){openAudienceBulkMenu(el);return;}
    if(a==='contact-bulk-new-campaign'){const contacts=audience(c).filter(person=>audienceSelection.has(String(person.id)));if(contacts.length)newDialog({contacts});return;}
    if(['contact-bulk-pause','contact-bulk-resume','contact-bulk-skip','contact-bulk-remove'].includes(a)||['contact-pause','contact-resume','contact-skip','contact-remove'].includes(a)){
      const action=a.replace(/^contact-(bulk-)?/,''),ids=a.includes('-bulk-')?[...audienceSelection].map(Number):[Number(id)];
      if(action==='remove'||action==='skip')confirm(action==='remove'?'Remove contacts?':'Skip remaining steps?',action==='remove'?'These contacts leave the campaign. Their records remain in Prospects.':'Selected contacts stop progressing through this campaign.',()=>updateContacts(action,ids),action==='remove'?'Remove':'Skip steps');
      else updateContacts(action,ids);return;
    }
    switch (a) {
      case 'general-settings':openGeneral('mailboxes');break;
      case 'task-filter':
        taskFilter=v;render();$(`[data-cp="task-filter"][data-value="${CSS.escape(v)}"]`)?.focus({preventScroll:true});break;
      case 'task-preview':previewTask();break;
      case 'task-preview-create': {
        const [campaignId,stepId]=$('#cpPreviewTaskStep')?.value?.split(':')||[];
        const campaign=db.campaigns.find(c=>editable(c)&&c.id===campaignId);
        const step=campaign?.steps.find(s=>s.id===stepId&&s.channel==='Task');
        if(!step)break;
        const previous=db.tasks||[];
        const fresh=window.SproutsCampaignTasks.collect(db,campaign,audience(campaign).slice(0,1),{preview:step});
        if(!fresh.length){notify('A sample task already exists.');break;}
        db.tasks=[...previous,...fresh];
        if(!save()){db.tasks=previous;break;}
        taskFilter='open';closeDialog();render();notify('Sample task created.');
        break;
      }
      case 'task-open': {
        const task=db.tasks?.find(task=>task.id===id);
        if(task)taskDetail(task);
        break;
      }
      case 'task-complete': {
        const task=db.tasks?.find(task=>task.id===id&&!task.completedAt);
        if(!task)break;
        task.completedAt=new Date().toISOString();
        if(!save()){delete task.completedAt;break;}
        closeDialog();render();$('[data-cp="task-filter"][aria-pressed="true"]')?.focus({preventScroll:true});
        notify('Task completed.');
        break;
      }
      case 'campaign-switcher':campaignSwitcher(el);break;
      case 'switch-campaign':switchCampaign(id);break;
      case 'switch-campaign-all':switchCampaign(null);break;
      case 'type-filter':openTypeFilter();break;
      case 'contact-menu':contactActions(el,id);break;
      case 'results-generate-messages': {
        if(!c||c.archived||c.status==='Completed')break;
        const rows=audience(c);
        const needsDraft=contactsNeedingDrafts(c)[0];
        if(!campaignMessageSteps(c).length){
          open(c.id,'flow');
          notify('Add a message step before generating messages.');
        }else if(needsDraft){
          open(c.id,'audience');
          const i=audiencePageRows(c).filtered.findIndex(person=>person.id===needsDraft.id);
          if(i>=10){audiencePage=Math.floor(i/10)+1;render();}
          $(`[data-cp="contact-generate-messages"][data-id="${needsDraft.id}"]`)?.focus();
        }else if(rows.length){
          open(c.id,'audience');
        }else{
          open(c.id,'audience');
          $('[data-cp="add-contacts"]:not(:disabled)')?.focus();
        }
        break;
      }
      case 'contact-view-messages':campaignContactMessageSelection('view',[Number(id)]);break;
      case 'contact-generate-messages':campaignContactMessageSelection('generate',[Number(id)]);break;
      case 'verify-email':openEmailVerification(c,[id],el);break;
      case 'verify-emails':openEmailVerification(c,[...audienceSelection],el);break;
      case 'verify-emails-confirm':
        if($('#cpDialog')?.matches('.cp-email-verification-dialog[open]'))modalAction?.();
        break;
      case 'enrich-field':enrichField(Number(id),el.dataset.value);break;
      case 'copy-contact-field': {
        const p=people().find(p=>p.id===Number(id)),value=p?.[v];
        if(value)navigator.clipboard?.writeText(value).then(()=>notify((v==='email'?'Email':'Phone number')+' copied.')).catch(()=>notify('Clipboard unavailable. Select the value to copy it.'));
        break;
      }
      case 'enrich-contact':openEnrichment([Number(id)]);break;
      case 'enrich-selected':openEnrichment([...audienceSelection].map(Number));break;
      case 'enrichment-preview':previewEnrichment();break;
      case 'enrichment-save':saveEnrichment();break;
      case 'audience-columns':openAudienceColumns(el,c);break;
      case 'audience-messages-filter':openAudienceMessagesFilter(el);break;
      case 'audience-sources':openAudienceSources(el,c,!e.detail);break;
      case 'audience-clear-selection':
        audienceSelection.clear();
        syncAudienceSelection(c);
        $('[data-audience-all]')?.focus({preventScroll:true});
        break;
      case 'audience-reset':audienceFilter='In campaign';audienceStepFilter='all';audienceMessagesFilter='all';audienceSearch='';audiencePage=1;audienceSelection.clear();render();$('#cpAudienceSearch')?.focus();break;
      case 'audience-prev':audiencePage=Math.max(1,audiencePage-1);render();$('[data-cp="audience-prev"]:not(:disabled), [data-cp="audience-next"]:not(:disabled)')?.focus({preventScroll:true});break;
      case 'audience-next':audiencePage++;render();($('[data-cp="audience-next"]:not(:disabled)')||$('[data-cp="audience-prev"]:not(:disabled)'))?.focus({preventScroll:true});break;
      case 'calling-create':
        newCallingCampaign();break;
      case 'calling-create-save': {
        const field=$('#cj-name');
        const name=field?.value.trim();
        if(!name){$('#cpDialogError').textContent='Enter a campaign name.';field?.focus();break;}
        const draft=M.create(name);
        draft.goal=$('#cj-goal')?.value.trim()||'';
        draft.callingJourney=true;
        db.campaigns.unshift(draft);
        if(!save()){
          db.campaigns.shift();
          $('#cpDialogError').textContent='Could not save the draft. Try again.';
          break;
        }
        closeDialog();
        open(draft.id);
        break;
      }
      case 'calling-sample': {
        if(!c?.callingJourney||!editable(c)||audience(c).length)break;
        c.sourcePeople=callingSampleContacts();
        c.sampleCallingAudience=true;
        c.contactIds=c.sourcePeople.map(person=>person.id);
        touch(c,'Added sample audience.');
        render();
        $('.cj-guide [data-value="flow"]')?.focus({preventScroll:true});
        break;
      }
      case 'calling-advance': {
        const step=c?.steps.find(item=>item.id===stepId&&item.channel==='Call');
        if(!c?.sampleCallingAudience||c.status!=='Running'||!step||c.steps.some(item=>item.branchOf||item.channel==='Condition'))break;
        const index=c.steps.indexOf(step);
        const sampleIds=new Set(c.sourcePeople.map(person=>person.id));
        for(const person of audience(c)){
          const previous=c.steps.findIndex(item=>item.id===c.contactPositions?.[person.id]);
          if(previous>=0&&previous<index&&sampleIds.has(person.id))c.contactPositions[person.id]=step.id;
        }
        touch(c,'Advanced sample contacts to the Call step.');
        watchCallingSteps(c);
        render();
        $('.cp-call-stage-heading')?.focus({preventScroll:true});
        break;
      }
      case 'new':
        newDialog();
        break;
      case 'starter':useStarter(c);break;
      case 'starter-apply':
        if(c&&editable(c)&&!c.steps.length&&$('#cpNewTemplate')){
          c.steps=M.create(c.name,$('#cpNewTemplate').value).steps;
          if(!save()){c.steps=[];break;}
          closeDialog();open(c.id,'flow');notify('Starting sequence added.');
        }
        break;
      case 'back':
        mailboxPage = false;
        closeDialog();
        active = null;
        stepId = null;
        render();
        break;
      case 'open':
      case 'open-results':
      case 'open-draft-contacts':
        closeDialog();
        open(id, a === 'open-results' ? 'results' : 'audience');
        if (a === 'open-draft-contacts') {
          audienceMessagesFilter = 'not-generated';
          render();
          $('[data-cp="audience-messages-filter"]')?.focus();
        }
        break;
      case 'call-schedule':openCallSchedule();break;
      case 'tab':
        {
          const returningToContacts = tab === 'messages' && v === 'audience';
          tab = v;
          stepId = null;
          render();
          if (returningToContacts) {
            const contactAction = root.querySelector(`[data-cp="contact-view-messages"][data-id="${CSS.escape(String(messagePersonId))}"]`);
            (contactAction || $('[data-cp="tab"][data-value="audience"]'))?.focus();
          }
        }
        break;
      case 'home-tab':
        homeTab = v;
        if(v==='tasks'){
          const previous=db.tasks;
          db.campaigns.forEach(c=>recordCampaignTasks(c));
          if(db.tasks!==previous&&!save())db.tasks=previous;
        }
        listTab = 'all';
        page = 1;
        selected.clear();
        render();
        break;
      case 'funnel-scope':
        funnelScope = v === 'mine' ? 'mine' : 'all';
        saveListPreferences();render();root.querySelector(`[data-cp="funnel-scope"][data-value="${funnelScope}"]`)?.focus({preventScroll:true});
        break;
      case 'sending-toggle':
        db.sendingEnabled = db.sendingEnabled === false;
        save();render();root.querySelector('[data-cp="sending-toggle"]')?.focus({preventScroll:true});
        break;
      case 'edit-stages':
        editLeadStages(el);
        break;
      case 'owner-filter':
        ownerFilter=v;page=1;selected.clear();saveListPreferences();render();root.querySelector(`[data-cp="owner-filter"][data-value="${v}"]`)?.focus({preventScroll:true});break;
      case 'list-tab':
        listTab = v;
        page = 1;
        selected.clear();
        render();
        break;
      case 'prev':
        page = Math.max(1, page - 1);
        render();
        break;
      case 'next':
        page++;
        render();
        break;
      case 'reset-filter':
        ownerFilter = 'mine';
        typeFilters = [];
        filter = 'All';
        search = '';
        page = 1;
        selected.clear();saveListPreferences();render();
        break;
      case 'clear-selected':
        selected.clear();
        render();
        break;
      case 'bulk-pause':
        db.campaigns.filter(x => selected.has(x.id) && x.status === 'Running').forEach(x => M.transition(x, 'Paused'));
        save();
        render();
        notify('Selected running campaigns paused. Other statuses unchanged.');
        break;
      case 'bulk-archive':
        confirm(listTab === 'archived' ? 'Restore campaigns?' : 'Archive selected campaigns?', `${selected.size} selected. Archiving pauses running campaigns and preserves drafts.`, () => {
          db.campaigns.filter(x => selected.has(x.id)).forEach(x => {
            if (x.status === 'Running') M.transition(x, 'Paused');
            if (x.status === 'Scheduled') M.transition(x, 'Draft');
            x.archived = listTab !== 'archived';
          });
          selected.clear();
          save();
          render();
        }, listTab === 'archived' ? 'Restore' : 'Archive');
        break;
      case 'row-menu':
        rowMenu(el, id);
        break;
      case 'duplicate':
        {
          let next = M.duplicate(db.campaigns.find(x => x.id === id));
          db.campaigns.unshift(next);
          save();
          closeDialog();
          open(next.id);
          notify('Copied as a draft.');
          break;
        }
      case 'archive':
        {
          let target = db.campaigns.find(x => x.id === id);
          closeDialog();
          confirm(target.archived ? 'Restore campaign?' : 'Archive campaign?', target.archived ? 'The campaign returns in its current status.' : 'The campaign is paused and moved to the archive. Its content is kept.', () => {
            if (target.status === 'Running') M.transition(target, 'Paused');
            if (target.status === 'Scheduled') M.transition(target, 'Draft');
            target.archived = !target.archived;
            touch(target);
            render();
          }, target.archived ? 'Restore' : 'Archive');
          break;
        }
      case 'end-campaign':
        {
          const target = db.campaigns.find(x => x.id === id);
          closeDialog();
          confirm('End campaign?', 'No further contacts will progress. History is kept. Duplicate this campaign if you want to use it again.', () => {
            M.transition(target, 'Completed');
            touch(target);
            render();
          }, 'End campaign');
          break;
        }
      case 'bulk-delete':
        deleteCampaigns([...selected]);
        break;
      case 'delete':
        closeDialog();
        deleteCampaigns([id]);
        break;
      case 'row-pause':
        M.transition(db.campaigns.find(x => x.id === id), 'Paused');
        save();
        closeDialog();
        render();
        break;
      case 'row-review':
        closeDialog();
        open(id);
        review();
        break;
      case 'pause':
        M.transition(c, 'Paused');
        touch(c);
        render();
        notify('Paused. Configuration is now editable.');
        break;
      case 'unschedule':
        M.transition(c, 'Draft');
        delete c.scheduledAt;
        touch(c);
        render();
        break;
      case 'calling-step':
        if(tab==='flow'&&view==='outline'&&!applyTextDraft())break;
        tab='flow';view='sequence';inspectorTab='configure';
        stepId=c.steps.find(s=>s.channel==='Call'&&s.id===(id||stepId))?.id||c.steps.find(s=>s.channel==='Call')?.id||null;
        render();
        {const heading=$('.cp-call-stage-heading,.cp-editor h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}break;
      case 'flow-view':
        if(view==='outline'&&!applyTextDraft())break;
        view = v;
        stepId=null;
        if(v==='outline'&&root?.clientWidth<700)libraryOpen=false;
        render();
        break;
      case 'copy-brief':
        try{const text=briefMarkdown(previewCampaign(c));navigator.clipboard.writeText(text).then(()=>notify('Campaign brief copied.')).catch(()=>notify('Clipboard access is unavailable. Select and copy the campaign text.'));}catch(error){notify(error.message);}break;
      case 'text-mode':
        if(v==='preview'){try{previewCampaign(c);}catch(error){$('#cpTextError').textContent=error.message;break;}}textMode=v;render();break;
      case 'cancel-text':textDraft=null;textPurposeDraft=null;textMode='preview';render();break;
      case 'apply-text':
        if(applyTextDraft()){textMode='preview';render();notify('Changes applied to the canvas.');}break;
      case 'step-library':
        if (canRequestEdit(c)) {
          libraryOpen=true;
          render();
          $('#cpLibrarySearch')?.focus({preventScroll:true});
        }
        break;
      case 'library-toggle':
        libraryOpen=!$('.cp-workbench')?.classList.contains('library-open');
        render();
        (libraryOpen?$('#cpLibrarySearch'):$('.cp-flow-toolbar [data-cp="library-toggle"]'))?.focus({preventScroll:true});
        break;
      case 'insert-step':
        insertAt=Number(v); insertMenu(el); break;
      case 'branch-add':
        insertAt=null;insertMenu(el,el.dataset.branch);break;
      case 'start-config':
      case 'start-checks':
        openStepInspector('start', a==='start-checks'?'checks':'configure'); render(); break;
      case 'start-schedule': {
        openStepInspector('start');render();
        const delivery=$('.cp-editor details.cp-inspector-disclosure');
        if(delivery){delivery.open=true;delivery.querySelector('summary')?.focus({preventScroll:true});delivery.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
        break;
      }
      case 'inspector-tab':
        composerDraft=null;inspectorTab=v; render();
        if (el.classList.contains('cp-composer-back')) $('[data-cp="open-composer"]')?.focus({preventScroll:true});
        break;
      case 'open-composer':
        composerDraft={campaignId:c.id,stepId,value:M.clone(c.steps.find(s=>s.id===stepId))};openStepInspector(stepId,'composer');render();break;
      case 'cancel-composer':
        clearTimeout(jobTimer);composerDraft=null;inspectorTab='configure';render();break;
      case 'save-composer': {
        if (!canEdit() || !composerDraft || composerRichEditor?.flush() === false) break;
        const index=c.steps.findIndex(step=>step.id===composerDraft.stepId);
        if (index<0) break;
        if (JSON.stringify(c.steps[index])!==JSON.stringify(composerDraft.value)) {
          const previous=M.clone(c);
          c.steps[index]=M.clone(composerDraft.value);
          if(c.steps[index].channel!=='Task')invalidate(c);
          c.updated=new Date().toISOString();
          c.log.unshift({at:c.updated,text:'Updated message content.'});
          if (!save()) {
            Object.assign(c,previous);
            notify('Message changes could not be saved. Try saving again.');
            break;
          }
        }
        composerDraft=null;
        inspectorTab='configure';
        render();
        notify('Message changes saved.');
        break;
      }
      case 'condition-add':
      case 'condition-remove':
      case 'condition-upgrade':
      case 'condition-preview': {
        const condition=c?.steps.find(s=>s.id===stepId&&s.channel==='Condition');
        if(!condition||!editable(c))break;
        if(a==='condition-preview'){
          if(!condition.conditionRules?.every(rule=>M.validConditionRule(rule,c.steps))){
            notify('Complete each condition before previewing the split.');
            break;
          }
          previewConditionId=condition.id;
        }else{
          if(a==='condition-upgrade'){
            condition.conditionRules=[M.conditionRule()];
            condition.monitorHours=1;
          }else if(a==='condition-add'){
            condition.conditionRules.push(M.conditionRule());
          }else if(condition.conditionRules.length>1){
            condition.conditionRules.splice(Number(v),1);
          }
          touch(c);
        }
        render();
        if(a==='condition-add')$('.cp-condition-row:last-child .cp-select-trigger')?.focus({preventScroll:true});
        else $(`.cp-editor [data-cp="${a}"]`)?.focus({preventScroll:true});
        break;
      }
      case 'zoom-in':
      case 'zoom-out':
      case 'zoom-reset':
        zoom=a==='zoom-reset'?1:Math.max(.55,Math.min(1.6,Math.round((zoom+(a==='zoom-in'?.15:-.15))*100)/100)); render();break;
      case 'add-step':
        if (!canEdit()) break;
        {
          const menu=el.closest('.cp-insert-pop'), sequence=c.steps.filter(step=>!step.branchOf);
          const branch=menu?.dataset.branch;
          const owner=branch&&sequence.find(step=>step.id===menu.dataset.conditionId&&step.channel==='Condition');
          if(branch&&(!owner||c.steps.some(step=>step.branchOf===owner.id&&step.branchPath===branch)))break;
          const position=menu&&insertAt!==null?insertAt:sequence.length;
          if(v==='Condition'&&branch || v==='Action'&&!owner&&position===0)break;
          const following=sequence[position];
          const index=owner?c.steps.indexOf(owner)+1:following?c.steps.indexOf(following):c.steps.length;
          if(!M.stepFamilies.includes(v)&&v!=='Action')break;
          const s=M.step(v,el.dataset.name);
          s.waitHours=0;
          if(owner){s.branchOf=owner.id;s.branchPath=branch;}
          if(v==='Call'&&['Live Assist','Autopilot'].includes(el.dataset.name)){
            s.name=el.dataset.name;
            s.options.callMode=s.name;
            if(c.callingJourney)s.body='Hi {first|there}, this is Dharam from Sprouts. Is now a good time for a quick question?\n\nHow does your team at {company|your company} decide which accounts to reach out to? What takes the most time today?\n\nIf there’s interest, suggest a 15-minute follow-up about the priority they shared.';
          }
          if(v==='Condition'){
            s.conditionRules=[M.conditionRule()];
            s.monitorHours=1;
          }
          if(v==='Action')s.action=s.name;
          c.steps.splice(index,0,s);
          insertAt=null;
          openStepInspector(s.id);
          if(c.callingJourney&&v==='Call'){libraryOpen=false;}
          touch(c, 'Added ' + v + ' step.');
          closeDialog();closePop(true);
          render();
          if(v==='Condition')canvasController?.revealBranches(s.id);
          $('.cp-editor')?.scrollIntoView({
            block: 'nearest'
          });
          const nextFocus=c.callingJourney&&v==='Call'
            ? $('[data-calling-from]')?.parentElement.querySelector('.cp-select-trigger')||$('.cj-inspector [data-cp="studio-open"]')
            : $('.cp-editor [data-cp="close-editor"]');
          nextFocus?.focus({preventScroll:true});
          break;
        }
      case 'edit-step':
        openStepInspector(id);
        render();
        if(root.clientWidth<780)$('.cp-editor')?.scrollIntoView({block:'start'});
        if(['yes','no'].includes(el.dataset.branch)){
          const route=$(`.cp-editor [data-step-field="${el.dataset.branch}"]`);
          if(route){
            const disclosure=route.closest('details');
            disclosure.open=true;
            const trigger=route.parentElement.querySelector('.cp-select-trigger');
            (trigger?.disabled?disclosure.querySelector('summary'):trigger)?.focus();
          }
        }
        break;
      case 'close-editor':
        stepId = null;
        render();
        break;
      case 'duplicate-step':
        if (canEdit()) {
          const original=c.steps.find(x => x.id === id);
          if(!original||original.branchOf)break;
          const s=M.clone(original);
          s.id = M.uid();
          s.name += ' (copy)';
          const branchSteps=c.steps.filter(step=>step.branchOf===id).map(step=>({...M.clone(step),id:M.uid(),branchOf:s.id}));
          c.steps.splice(c.steps.indexOf(original)+1,0,s,...branchSteps);
          invalidate(c);
          stepId = s.id;
          touch(c);
          render();
        }
        break;
      case 'remove-step':
        if (canEdit()) {
          const target=c.steps.find(s=>s.id===id);
          if(!target)break;
          const warning=target.branchOf?'This branch will go directly to its selected destination.':target.channel==='Condition'?'This removes the condition and any steps attached to its branches.':'This also clears any condition routes targeting this step.';
          confirm('Remove step?', warning, () => {
            const removedIds=c.steps.filter(s=>s.id===id||s.branchOf===id).map(s=>s.id);
            c.steps = c.steps.filter(s => !removedIds.includes(s.id));
            c.steps.forEach(s => {
              if (s.yes === id) s.yes = 'Next step';
              if (s.no === id) s.no = 'Exit campaign';
            });
            for(const field of ['messages','subjects','messageVariants','editorDetails']){
              for(const byStep of Object.values(c[field]||{})){
                for(const removedId of removedIds)delete byStep[removedId];
              }
            }
            stepId = target.branchOf || null;
            touch(c, 'Removed a step.');
            render();
            if(target.branchOf){
              $(`.cp-branch-node [data-cp="branch-add"][data-id="${CSS.escape(target.branchOf)}"][data-branch="${target.branchPath}"]`)?.focus({preventScroll:true});
            }
          }, 'Remove step');
        }
        if($('#cpDialog')?.open){$('#cpDialog').classList.add('cp-remove-dialog');$('#cpDialog .cp-dialog-head').insertAdjacentHTML('afterbegin',`<span class="cp-danger-icon">${icon('trash')}</span>`);$('#cpDialog [data-cp="confirm"]').classList.add('cp-danger-button');$('#cpDialog .cp-dialog-body').insertAdjacentHTML('afterbegin',`<div class="cp-remove-target">${icon(channelIcon(c.steps.find(s=>s.id===id)))}<strong>${E(c.steps.find(s=>s.id===id)?.name)}</strong></div>`);}
        break;
      case 'step-up':
      case 'step-down':
        {
          const sequence=c.steps.filter(s=>!s.branchOf);
          const i=sequence.findIndex(s => s.id === id);
          const other=sequence[i + (a === 'step-up' ? -1 : 1)];
          if (other) reorder(id, other.id);
          break;
        }
      case 'use-message-parts':
        if(canEdit()){const step=composerDraft?.value||c.steps.find(s=>s.id===stepId);step.body='{opener}\n\n{why_now}\n\n{proof}\n\n{ask}\n\n{signature}';delete step.bodyHtml;if(!composerDraft){invalidate(c);touch(c);}render();}break;
      case 'variable':
        if (canEdit()) {
          let s = composerDraft?.value || c.steps.find(x => x.id === stepId);
          if (composerRichEditor) composerRichEditor.insertText(v);
          else {
            s.body += ' ' + v;
            if(!composerDraft)invalidate(c);
            $('#cpStepBody').value = s.body;
            if(!composerDraft)touch(c);
          }
        }
        break;
      case 'generate':
        if (!canEdit()) break;
        {
          let s = composerDraft?.value || c.steps.find(x => x.id === stepId);
          generate(c, s);
          break;
        }
      case 'cancel-generation':
        clearTimeout(jobTimer);
        render();
        notify('Generation cancelled. Your previous copy is unchanged.');
        break;
      case 'preview-step':
        previewStep();
        break;
      case 'add-segment':
        if(canAddContacts(c))chooseIntakeSegment(c,()=>showIntake(c));
        break;
      case 'add-contacts':
        showIntake(c);
        break;
      case 'intake-back':
        intakeReturn?.();
        break;
      case 'review-intake-segment': {
        const segment=segments().find(item=>item.id===$('#cpIntakeSegment')?.value);
        const mode=$('#cpIntakeMode')?.value,back=intakeReturn;
        if(segment)reviewContactIds(c,segment.contactIds,{type:'Segment',name:segment.name,segmentId:segment.id,mode},()=>chooseIntakeSegment(c,back,segment.id,mode));
        break;
      }
      case 'apply-audience': {
        if(!canAddContacts(c))break;
        const ids=[...modalSelection],back=intakeReturn;
        if(el.dataset.kind==='contact'&&ids.length)reviewContactIds(c,ids,{type:'Prospects',name:'Prospects'},()=>picker('contact',ids,back));
        else if(el.dataset.kind==='segment'){
          const segment=segments().find(item=>item.id===ids[0]);
          if(segment)reviewContactIds(c,segment.contactIds,{type:'Segment',name:segment.name,segmentId:segment.id,mode:'dynamic'},()=>chooseIntakeSegment(c,()=>showIntake(c),segment.id,'dynamic'));
        }
        break;
      }
      case 'segment-pause':
        if(canAddContacts(c)){
          c.pausedSegments=c.pausedSegments.includes(id)?c.pausedSegments.filter(value=>value!==id):[...c.pausedSegments,id];
          touch(c,'Segment enrollment updated.');
          render();
        }
        break;
      case 'segment-detach':
        if(canAddContacts(c))confirm('Detach segment?', 'This segment will stop enrolling new contacts. Contacts already enrolled stay in this campaign.',()=>{
          const snapshot=M.clone(db);
          clearSegmentAttachment(c,id,new Date().toISOString());
          if(!save())db=snapshot;
          render();
        },'Detach');
        break;
      case 'remove-audience-source': {
        const source=(c.audienceSources||[]).find(item=>item.id===id);
        if(canAddContacts(c)&&source)confirm('Remove source?', 'This removes the source from the list. Contacts already added remain in the campaign.',()=>{
          c.audienceSources=c.audienceSources.filter(item=>item.id!==id);
          touch(c,'Contact source removed.');
          render();
        },'Remove source');
        break;
      }
      case 'exclude-contact':
        if (canEdit()) {
          c.excluded.push(+id);
          touch(c);
          render();
          notify('Contact excluded from this campaign.');
        }
        break;
      case 'restore-excluded':
        if (canEdit()) {
          c.excluded = [];
          touch(c);
          render();
        }
        break;
      case 'message-variant':messageStepId=id;messageVariantStepId=v==='b'?id:null;render();break;
      case 'message-scope':
        messageStepId=null;messageScope = v;
        render();
        break;
      case 'regenerate-person':
        {
          let p = people().find(x => x.id === messagePersonId),
            s = c.steps.find(x => x.id === id);
          c.messages[p.id] = c.messages[p.id] || {};
          const mailbox = s.channel==='Email' ? draftMailbox(c,p,audience(c).map(person=>person.id)) : undefined;
          if (mailbox) (c.senders ||= {})[p.id] = mailbox.id;
          if(messageVariantStepId===id&&s.options.ab){c.messageVariants ||= {};c.messageVariants[p.id] ||= {};c.messageVariants[p.id][id]=M.draftBody(s.variant||'',p,c,s,mailbox);}else c.messages[p.id][id] = M.draftBody(s.body,p,c,s,mailbox);
          touch(c);
          render();
          notify('Draft generated.');
          break;
        }
      case 'journey': {
        const person=people().find(p=>p.id===Number(id));
        if(c&&person)showContactJourney(c,person,el.dataset.step||audienceStepFilter);
        break;
      }
      case 'contact-profile':
        closeDialog();
        if(db.contactEnrichment?.[id]&&typeof openPaperPersonDrawer==='function'&&typeof PAPER_AI!=='undefined'){
          const p=people().find(x=>x.id===+id);PAPER_AI.externalContact={sourceContactId:p.id,limitedProfile:true,name:p.name,title:p.title,role:p.title,email:p.email||'Not available',verified:!!p.verified,phone:p.phone||'Not available',photo:p.photo||'',dept:p.dept||'—',sen:p.seniority||'—',accountName:p.company,segment:p.company,tags:[]};openPaperPersonDrawer(p.name,'overview','external');
        }else if (typeof openContactOverview === 'function') openContactOverview(+id);else {
          let p = people().find(x => x.id === +id);
          dialog(p.name, `<p class="cp-sub">${E(p.title)} at ${E(p.company)}<br>${E(p.email)}</p>`);
        }
        break;
      case 'day':
        if (canEdit()) {
          c.settings.days = c.settings.days.includes(v) ? c.settings.days.filter(d => d !== v) : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].filter(d => d === v || c.settings.days.includes(d));
          touch(c);
          render();
        }
        break;
      case 'review':
        review();
        break;
      case 'review-from-list': {
        const draft = db.campaigns.find(item => item.id === id && item.status === 'Draft' && !item.archived);
        if (draft) review(draft);
        break;
      }
      case 'fix-check': {
        const target = id ? db.campaigns.find(item => item.id === id) : c;
        const issue = target ? currentChecks(target)[Number(el.dataset.checkIndex || 0)] : null;
        closeDialog();
        if (target && target.id !== active) open(target.id);
        if(v.startsWith('call-setup-')){
          tab='flow';stepId=v.slice('call-setup-'.length);view='sequence';inspectorTab='configure';
          render();
          $('[data-calling-from]')?.parentElement.querySelector('.cp-select-trigger')?.focus({preventScroll:true});
          return;
        }
        if(v.startsWith('calling-')){tab='flow';stepId=v.slice(8);view='sequence';inspectorTab='configure';render();return;}
        if(v==='workspace'||v.startsWith('channels-')) { try { sessionStorage.setItem('sprouts-campaign-return',JSON.stringify({id:active,tab,stepId,view})); } catch (_) {} }
        if(v==='workspace'){active=null;homeTab='channels';channelControls()?.setTab('mailboxes');}else if(v.startsWith('channels-')){active=null;homeTab='channels';channelControls()?.setTab(v.slice(9));}else tab = v;
        render();
        if (v === 'workspace') {
          const readiness = $('#cpoChannelReadiness');
          if (readiness) readiness.open = true;
          const toggle = $('[data-cp="sending-toggle"]');
          toggle?.focus({preventScroll: true});
          readiness?.scrollIntoView({block: 'start'});
        }
        if(v==='settings'&&issue){
          const text=issue.text;
          const field=/unsubscribe/i.test(text)?'unsubscribe':/gap between emails/i.test(text)?'gap':/invitations per seat/i.test(text)?'invites':/daily enrollment|daily.*cap/i.test(text)?'daily':/sending days|delivery window/i.test(text)?'start':/domain share/i.test(text)?'domainShare':null;
          let target=field?root.querySelector(`[data-setting="${field}"]`):/LinkedIn seat/i.test(text)?root.querySelector('[data-seat]'):root.querySelector('[data-mailbox]');
          if(target){window.SproutsCampaignSettings.showField(target);const disclosure=target.closest('details');if(disclosure)disclosure.open=true;target=target.closest('.cp-select-shell')?.querySelector('.cp-select-trigger')||target;target.focus({preventScroll:true});const pane=$('#cpMain');if(pane)pane.scrollTop=Math.max(0,pane.scrollTop+target.getBoundingClientRect().top-pane.getBoundingClientRect().top-80);}
        }
        break;
      }
      case 'resume-setup': { let context;try{const saved=sessionStorage.getItem('sprouts-campaign-return');context=saved?.startsWith('{')?JSON.parse(saved):{id:saved};sessionStorage.removeItem('sprouts-campaign-return');}catch(_){} if(context&&db.campaigns.some(c=>c.id===context.id)){settingsCategoryToRestore=context.settingsCategory;open(context.id,context.tab);stepId=camp().steps.some(s=>s.id===context.stepId)?context.stepId:null;view=context.view||'sequence';render();}break;}
      case 'launch':
        launch(id ? db.campaigns.find(item => item.id === id) : c);
        break;
      case 'linkedin-seats':
        openGeneral('linkedin');break;
      case 'mailboxes':
      case 'manage-mailboxes':
        openGeneral('mailboxes');break;
      case 'settings-category':
        window.SproutsCampaignSettings.activate(el.closest('.cp-settings-workspace'),el.dataset.settingsCategory,true);
        syncCampaignRoute();
        break;
      case 'review-sending-domains': {
        channelControls()?.setTab('mailboxes');
        render();
        const heading = $('#cpSendingDomains');
        heading?.focus({preventScroll: true});
        heading?.scrollIntoView({block: 'start'});
        break;
      }
      case 'mailbox-return':
        mailboxPage=false;render();
        [...root.querySelectorAll('[data-cp="mailboxes"],[data-cp="manage-mailboxes"]')].find(button=>
          button.dataset.cp === root.dataset.mailboxReturnAction && button.getClientRects().length
        )?.focus({preventScroll:true});
        delete root.dataset.mailboxReturnAction;
        break;
      case 'mailbox-pause':
        {
          const mailbox=db.mailboxes.find(box=>box.id===id);
          if(!mailbox)break;
          if(mailbox.status==='Paused') {
            mailbox.status=mailbox.previousStatus || 'Healthy';
            delete mailbox.previousStatus;
          } else {
            mailbox.previousStatus=mailbox.status;
            mailbox.status='Paused';
          }
          mailboxLog(mailbox.email+(mailbox.status==='Paused'?' paused.':' resumed.'));
          save();render();
          [...root.querySelectorAll('[data-cp="mailbox-pause"]')].find(button=>button.dataset.id===id)?.focus({preventScroll:true});
        }break;
      case 'mailbox-connect':
        channelControls()?.click('channel-connect',{dataset:{kind:'mailbox',provider:v}});break;
      case 'mailbox-add':
        {const email=$('#cpMailboxEmail').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||db.mailboxes.some(m=>m.email.toLowerCase()===email.toLowerCase())){$('#cpMailboxError').textContent='Enter a valid email that is not already connected.';break;}db.mailboxes.push({id:M.uid(),email,status:'Warming',dns:false,cap:2,provider:v});save();closeDialog();render();}break;
      case 'domain-fix':
        dialog('Set up DMARC',`<p class="cp-sub">Add this TXT record at your domain provider.</p><dl class="cp-dns-record"><dt>Host</dt><dd>_dmarc.${E(v)}</dd><dt>Value</dt><dd>v=DMARC1; p=none;</dd></dl>`,btn('Cancel','dialog-close')+btn('Simulate verified record','domain-verify','primary',`data-value="${E(v)}"`));break;
      case 'tracking-setup':
        dialog('Tracking domain',`<div class="cp-tracking-form"><p class="cp-sub">Use a dedicated subdomain for open and click tracking on <strong>${E(v)}</strong>.</p>${input('Tracking hostname',db.domainTracking?.[v]||'go.'+v,'id="cpTrackingHost"')}<p class="cp-error" id="cpTrackingError"></p></div>`,btn('Cancel','dialog-close')+btn('Save tracking domain','tracking-save','primary',`data-value="${E(v)}"`));
        $('#cpDialog')?.classList.add('cp-tracking-dialog');
        $('#cpDialog .cp-dialog-head')?.insertAdjacentHTML('afterbegin',`<span class="cp-dialog-context-icon" aria-hidden="true">${icon('globe')}</span>`);
        break;
      case 'tracking-save':
        {const host=$('#cpTrackingHost').value.trim().toLowerCase();if(!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(host)||!host.endsWith('.'+v)){$('#cpTrackingError').textContent='Enter a subdomain of '+v+'.';break;}db.domainTracking=db.domainTracking||{};db.domainTracking[v]=host;mailboxLog('Tracking hostname saved for '+v+'.');save();closeDialog();render();}break;
      case 'domain-verify':
        db.mailboxes.filter(m=>m.email.split('@')[1]===v).forEach(m=>m.dns=true);mailboxLog('DNS verification simulated for '+v+'.');save();if(db.mailboxes.every(m=>m.dns))window.SproutsGetStarted?.complete('domains');closeDialog();render();
        break;
      case 'savant':
        savant(c);
        break;
      case 'import-messages':
        {
          try {
            const d = JSON.parse(localStorage.getItem('sprouts-message-campaign-draft'));
            const existing = db.campaigns.find(x => x.sourceDraft === d?.createdAt);
            if (existing) {
              open(existing.id, 'audience');
              notify('Opened the campaign already created from this draft.');
              break;
            }
            const next = M.fromMessageDraft(d, people());
            db.campaigns.unshift(next);
            save();
            open(next.id, 'audience');
            notify('Messages and recipients copied into an editable campaign.');
          } catch (err) {
            notify(err.message);
          }
          break;
        }
      case 'message-draft':
        window.SproutsMessageFlow?.openSavedDraft();
        break;
      case 'backup':
        download('sprouts-campaigns-backup.json', db);
        notify('Campaign backup downloaded.');
        break;
      case 'dialog-close':
        closeDialog();
        break;
      case 'leave-message-draft':
      case 'save-message-draft':
        finishDraftNavigation(a === 'save-message-draft');
        break;
      case 'confirm':
        {
          const fn = modalAction;
          closeDialog();
          if (fn) fn();
          break;
        }
    }
  }
  function generate(c, s) {
    const target = $('[data-cp="generate"]');
    target.disabled = true;
    target.textContent = 'Preparing draft…';
    target.insertAdjacentHTML('afterend',btn('Cancel','cancel-generation'));
    clearTimeout(jobTimer);
    jobTimer = setTimeout(() => {
      if(!db.campaigns.includes(c)||(!c.steps.includes(s)&&composerDraft?.value!==s)||!editable(c))return;
      try {
      const tone=s.options.tone||c.settings.voice, length=s.options.length||'Short';
      const opening=tone==='Concise'?'Quick question for {company}.':tone==='Conversational'?'I was looking at {company} and thought I would reach out.':'I wanted to reach out to {company} about your team’s priorities.';
      const angle=s.options.angle==='Proof point'?'We help teams connect account research with relevant outreach.':s.options.angle==='Useful insight'?'A useful place to start is connecting account signals with your next conversation.':c.goal||'Could a more connected approach to prospect research help your team?';
      const ask=s.options.cta==='Book a meeting'?'Would you be open to a short meeting next week?':s.options.cta==='Share a resource'?'May I send a short resource your team could use?':'Would a short conversation be useful?';
      const signal=s.options.signal&&s.options.signal!=='Account activity'?`I’m reaching out with your ${s.options.signal.toLowerCase()} priorities in mind.`:'';
      s.body = s.mode==='Message parts'?'Hi {first|there},\n\n{opener}\n\n{why_now}\n\n{proof}\n\n{ask}\n\n{signature}':`Hi {first|there},\n\n${opening}${length==='Short'?'':' '+signal}\n\n${angle}${length==='Detailed'?' We can compare where the work is manual today and decide whether a more connected workflow is useful.':''}\n\n${ask}\n\n{signature}`;
      delete s.bodyHtml;
      if(!composerDraft){invalidate(c);touch(c, 'Generated draft copy.');}
      if (camp()?.id === c.id) {
        render();
        notify('Sample copy is ready. Review it in the message editor.');
      }
      } catch(error) {
        if(camp()?.id===c.id){render();notify('Could not prepare the draft. Your draft is still available; try Generate draft again.');}
      }
    }, 600);
  }
  function enrollCallingAudience(c){
    if(c.contactPositions)return;
    const first=c.steps.find(step=>!step.branchOf);
    if(first)c.contactPositions=Object.fromEntries(M.eligible(c,audience(c)).map(p=>[p.id,first.id]));
  }
  function watchCallingSteps(c){
    if(c.status!=='Running'||c.archived||storageBlocked)return;
    for(const s of c.steps.filter(s=>s.channel==='Call'&&isAutopilotStep(s))){
      window.SproutsAutoScheduler?.watch(c.id,s.id);
    }
  }
  let scheduledCallingTimer;
  function restoreCallingSchedules(){
    clearTimeout(scheduledCallingTimer);
    if(!db||storageBlocked)return;
    let next=Infinity,changed=false;
    for(const c of db.campaigns){
      if(c.archived||!c.callingJourney)continue;
      if(c.status==='Scheduled'){
        const dueAt=Date.parse(c.scheduledAt);
        if(Number.isFinite(dueAt)&&dueAt<=Date.now()){
          const error=currentChecks(c)[0];
          M.transition(c,error?'Draft':'Running');
          delete c.scheduledAt;
          if(!error)enrollCallingAudience(c);
          touch(c,error?'Scheduled start held. '+error.text:'Scheduled calling campaign started.');
          changed=true;
        }else if(Number.isFinite(dueAt))next=Math.min(next,dueAt);
      }
      watchCallingSteps(c);
    }
    if(changed&&root?.isConnected&&!$('#cpDialog')?.open)render();
    if(next<Infinity)scheduledCallingTimer=setTimeout(restoreCallingSchedules,Math.min(2147483647,Math.max(20,next-Date.now())));
  }
  function launch(c,inline) {
    if (!c || !editable(c) || currentChecks(c).length) return;
    let ack = $('#cpLaunchAck');
    if (!(inline?.ack||ack?.checked)) return;
    let mode = inline?.mode||$('#cpLaunchMode').value,
      date = inline?'':$('#cpScheduleDate').value;
    if (mode === 'schedule' && (!date || !Number.isFinite(new Date(date).getTime()) || new Date(date).getTime() <= Date.now())) {
      $('#cpDialogError').textContent = 'Choose a future date and time.';
      return;
    }
    const previous={status:c.status,updated:c.updated,scheduledAt:c.scheduledAt,tasks:db.tasks};
    if (c.status === 'Failed') M.transition(c, 'Paused');
    if (mode === 'schedule' && c.status === 'Paused') {
      c.status = 'Draft';
    }
    M.transition(c, mode === 'schedule' ? 'Scheduled' : 'Running');
    if (mode === 'schedule') c.scheduledAt = new Date(date).toISOString();
    else recordCampaignTasks(c,{started:true});
    const liveHandoff=inline?.openDialer&&c.steps.find(step=>step.id===inline.step&&step.channel==='Call'&&!isAutopilotStep(step));
    const call=liveHandoff||c.callingJourney&&c.steps.find(step=>step.channel==='Call');
    const priorPositions=c.contactPositions;
    if(liveHandoff&&mode!=='schedule'){
      // Populate the local prototype's explicit launch-to-Dialer handoff only.
      c.contactPositions={...c.contactPositions};
      for(const person of callPanelPeople(c)){
        if(!['dnc','unavailable','excluded'].includes(person.restriction)&&!['Excluded','Finished','Paused','Replied'].includes(c.contactStates?.[person.id]))c.contactPositions[person.id]=liveHandoff.id;
      }
    }else if(call&&mode!=='schedule')enrollCallingAudience(c);
    c.updated=new Date().toISOString();
    if(!save()){
      if(call){if(priorPositions)c.contactPositions=priorPositions;else delete c.contactPositions;}
      c.status=previous.status;
      c.updated=previous.updated;
      if(previous.scheduledAt===undefined)delete c.scheduledAt;else c.scheduledAt=previous.scheduledAt;
      if(previous.tasks===undefined)delete db.tasks;else db.tasks=previous.tasks;
      if($('#cpDialogError'))$('#cpDialogError').textContent=persistError;
      return;
    }
    if(call){if(mode==='schedule')restoreCallingSchedules();else watchCallingSteps(c);}
    closeDialog();
    if(liveHandoff&&mode!=='schedule'){
      window.SproutsDialerManager.open({id:c.id,step:liveHandoff.id});
      notify('Campaign is running. Your team’s assignments are ready.');return true;
    }
    if(inline){
      tab='flow';stepId=inline.step;view='sequence';inspectorTab='configure';
      render();notify('Campaign is running.');return true;
    }
    if(call&&mode!=='schedule'){
      if(c.id!==active)open(c.id,'flow');
      tab='flow';stepId=call.id;view='sequence';inspectorTab='configure';libraryOpen=false;
      render();
      $('.cp-call-stage-heading')?.focus({preventScroll:true});
    }else if (c.id === active) { tab = 'results'; render(); }
    else open(c.id, 'results');
    notify(mode === 'schedule' ? 'Campaign scheduled.' : 'Campaign is running.');
  }
  function proposeCampaign(goal,segmentId){
    const type=/event|webinar|conference/i.test(goal)?'event':/signal|intent|pricing|linkedin|multi.channel|job.change|champion/i.test(goal)?'signal':'email';
    const source=segments().find(s=>s.id===segmentId)||segments().find(s=>goal.toLowerCase().includes(s.name.toLowerCase()));
    proposalDraft={name:source?'Follow up · '+source.name:'New outreach campaign',goal,type,segmentId:source?.id||''};
    return proposalDraft;
  }
  function campaignDeletionBlock(c){
    const profile=window.SproutsProfile?.get?.();
    if(campaignOwner(c)!=='You'&&![profile?.name,profile?.email].includes(campaignOwner(c)))return 'You do not have permission to delete this campaign';
    if(c.status==='Running')return 'Pause this campaign first';
    if(c.status==='Scheduled')return 'Cancel its schedule first';
    return '';
  }
  function deleteCampaigns(ids){
    const targets=db.campaigns.filter(c=>ids.includes(c.id));
    if(!targets.length)return;
    const candidates=targets.map(c=>({campaign:c,reason:campaignDeletionBlock(c)}));
    const blocked=candidates.filter(item=>item.reason);
    const allowed=candidates.filter(item=>!item.reason).map(item=>item.campaign);
    const count=targets.length;
    const title=count===1?'Delete campaign?':'Delete campaigns?';
    const header=`<span class="cp-delete-icon" aria-hidden="true">${icon('trash')}</span><div class="cp-delete-heading cp-grow"><h2 id="cpDialogTitle">${title}</h2><p id="cpDeleteDescription">${allowed.length?'Deletion cannot be undone.':'Resolve the issues below before deleting.'}</p></div>`;
    const body=`<div class="cp-delete-groups">
      ${allowed.length?`<section aria-labelledby="cpDeleteReady"><h3 id="cpDeleteReady">${allowed.length} ${allowed.length===1?'campaign':'campaigns'} to delete</h3><ul class="cp-delete-list">${allowed.slice(0,4).map(c=>`<li><span>${E(c.name)}</span>${status(c.status)}</li>`).join('')}${allowed.length>4?`<li class="cp-delete-extra">+${allowed.length-4} more</li>`:''}</ul></section>`:''}
      ${blocked.length?`<section aria-labelledby="cpDeleteBlocked"><h3 id="cpDeleteBlocked">${blocked.length} cannot be deleted</h3><ul class="cp-delete-list cp-delete-blocked">${blocked.map(({campaign,reason})=>`<li><span>${E(campaign.name)}</span><small>${E(reason)}</small></li>`).join('')}</ul></section>`:''}
      ${allowed.some(c=>!c.archived)?`<p class="cp-delete-alternative">${icon('lock')}<span>Archive campaigns to keep their history and drafts.</span></p>`:''}
    </div>`;
    const label=count===1?'Delete campaign':allowed.length?'Delete '+allowed.length+(allowed.length===1?' campaign':' campaigns'):'Delete campaigns';
    modalAction=()=>{
      if(storageBlocked)return;
      const current=db.campaigns.filter(c=>allowed.some(item=>item.id===c.id));
      if(current.length!==allowed.length||current.some(c=>campaignDeletionBlock(c))){
        deleteCampaigns(ids);
        return;
      }
      const previous=db.campaigns;
      db.campaigns=previous.filter(c=>!current.includes(c));
      if(!save()){db.campaigns=previous;return;}
      current.forEach(c=>selected.delete(c.id));
      if(current.some(c=>c.id===active))active=null;
      render();
      notify(current.length+' '+(current.length===1?'campaign deleted':'campaigns deleted')+'.');
    };
    dialog(title,body,btn('Cancel','dialog-close','ghost','autofocus')+btn(label,'confirm','danger',allowed.length?'':'disabled'),{
      title:header,className:'cp-delete-dialog',descriptionId:'cpDeleteDescription'
    });
  }
  function createBlank(proposal={},type='blank') {
    const next=M.create(proposal.name||'Untitled campaign',type);
    next.goal=proposal.goal||'';
    const contacts=creationContacts(proposal.contacts);
    if(contacts.length){
      next.contactIds=contacts.map(person=>person.id);
      next.sourcePeople=contacts;
      next.addedAt=Object.fromEntries(next.contactIds.map(id=>[id,next.created]));
      next.audienceSources=[{id:M.uid(),name:'Selected contacts',type:'Manual',mode:'static',linkedAt:next.created,ids:[...next.contactIds]}];
    }
    db.campaigns.unshift(next);
    if(!save()){db.campaigns.shift();return null;}
    closeDialog();
    try{sessionStorage.removeItem('sprouts-campaign-creation');}catch{}
    open(next.id);
    if(proposal.segmentId)picker('segment',[proposal.segmentId]);
    return next;
  }
  function savant(c,proposal) {
    if(typeof setCtx==='function')setCtx(c?.name||'Campaigns','');
    if(typeof queueSavantContextPrompt!=='function')return;
    if(!c){
      const sources=segments().filter(s=>s.contactIds.length).slice(0,3);
      if(proposal&&(proposal.goal||proposal.segmentId)){queueSavantContextPrompt('<p><strong>'+E(proposal.name)+'</strong></p><p>'+E(proposal.goal||'Start a conversation with this audience.')+'</p><p>A '+(proposal.type==='signal'?'cross-channel':proposal.type==='event'?'post-event':'three-email')+' sequence is ready to review.</p>',{followups:[{label:'Review campaign proposal',fn:'SproutsCampaigns.reviewProposal()'},{label:'Open blank builder',fn:'SproutsCampaigns.blank()'}]},'Refine this campaign…');return;}
      queueSavantContextPrompt('<p><strong>Build a campaign</strong></p><p>Tell me who you want to reach and the conversation you want to start. I can propose a starting sequence for you to review.</p>',{followups:[...sources.map(s=>({label:s.name,fn:`SproutsCampaigns.proposeForSegment(${JSON.stringify(s.id)})`})),{label:'Open the builder instead',fn:'SproutsCampaigns.blank()'}]},'Who do you want to reach?');return;
    }
    queueSavantContextPrompt('<p><strong>'+E(c.name)+'</strong> has '+c.steps.length+' steps and '+audience(c).length+' contacts.</p><p>'+currentChecks(c).length+' setup checks remain. Review the copy and delivery settings before starting.</p>',{followups:[{label:'Review campaign checks',fn:'SproutsCampaigns.review()'}]},'Ask about this campaign…');
  }
  function handlePrompt(q){
    const c=camp();
    pushUser(q);
    if(!c){const proposal=proposeCampaign(q);pushSavant('A '+(proposal.type==='signal'?'cross-channel':proposal.type==='event'?'post-event':'three-email')+' sequence is a starting point for this goal. Review the audience, timing and copy before starting.',{followups:[{label:'Review campaign proposal',fn:'SproutsCampaigns.reviewProposal()'},{label:'Open blank builder',fn:'SproutsCampaigns.blank()'}]});return true;}
    let text,section='flow';
    if(/audience|contact|segment|eligible|excluded/i.test(q)){
      const all=audience(c),good=M.eligible(c,all);section='audience';
      text=`${all.length} contacts are in this audience; ${good.length} pass the current checks. ${all.length-good.length} are held by verification, opt-out or suppression rules. The audience combines selected segments and individual contacts without duplicates.`;
    }else if(/results|performance|repl|meeting|sent/i.test(q)){
      section='results';text=c.demo?`Example results: ${c.metrics.delivered} deliveries, ${c.metrics.replies} replies and ${c.metrics.meetings} meetings.`:'No delivery activity is recorded for this campaign yet.';
    }else if(/check|launch|sender|setting|issue/i.test(q)){
      section='settings';const issues=currentChecks(c);text=issues.length?issues.map(x=>x.text).join(' '):'The setup checks pass. Review your audience, copy and delivery settings before launch.';
    }else{
      text='Open a sequence step to edit its copy, variables or channel settings. Generate a draft to get started, then review and refine it.';
    }
    pushSavant(E(text),{followups:[{label:'Open '+section,fn:`SproutsCampaigns.showTab('${section}')`},{label:'Review campaign checks',fn:'SproutsCampaigns.review()'}]});
    return true;
  }
  function onInput(e) {
    if(flowTemplatesApi?.input(e.target))return;
    if(window.SproutsCampaignSettings.filterSenders(e.target))return;
    if(channelsApi?.change(e.target)||reportingApi?.change?.(e.target))return;
    if(e.target.id==='cpNewTemplate')refreshTemplatePreview();
    if(e.target.id==='cpNewName'){
      rememberCampaignName();
      e.target.removeAttribute('aria-invalid');
      $('#cpDialogError').textContent='';
    }
    if(e.target.id==='cpFlowText'){textDraft=e.target.value;return;}
    if(e.target.id==='cpTextPurpose'){textPurposeDraft=e.target.value;return;}
    if(e.target.id==='cpLibrarySearch'){
      filterLibrary($('.cp-lib-list'),e.target.value.toLowerCase());return;
    }
    let el = e.target,
      c = camp();
    if(el.id==='cpAudienceSearch'){audienceSearch=el.value;audiencePage=1;audienceSelection.clear();const pos=el.selectionStart;render();$('#cpAudienceSearch')?.focus();$('#cpAudienceSearch')?.setSelectionRange(pos,pos);return;}
    if (el.id === 'cpSearch') {
      search = el.value;
      page = 1;
      const pos = el.selectionStart;
      render();
      $('#cpSearch')?.focus();
      $('#cpSearch')?.setSelectionRange(pos, pos);
      return;
    }
    if (el.id === 'cpPickerSearch') {
      $('#cpPickerRows').innerHTML = pickerRows(el.dataset.kind, el.value);
      return;
    }
    if (el.dataset.subject && c && !c.archived && c.status !== 'Completed') {
      c.subjects = c.subjects || {};
      c.subjects[el.dataset.person] = c.subjects[el.dataset.person] || {};
      c.subjects[el.dataset.person][el.dataset.subject] = el.value;
      touch(c);
      return;
    }
    if (el.dataset.message && c && !c.archived && c.status !== 'Completed') {
      c.messages[el.dataset.person] = c.messages[el.dataset.person] || {};
      if(el.dataset.variant==='b'){c.messageVariants ||= {};c.messageVariants[el.dataset.person] ||= {};c.messageVariants[el.dataset.person][el.dataset.message]=el.value;}else c.messages[el.dataset.person][el.dataset.message] = el.value;
      const words=$('.cp-word-count');if(words)words.textContent=(el.value.trim()?el.value.trim().split(/\s+/).length:0)+' words';
      touch(c);
      return;
    }
    if (el.dataset.conditionField === 'value' && el.tagName !== 'SELECT') {
      if(setConditionField(c,el))touch(c);
      return;
    }
    if (['waitHours','monitorHours'].includes(el.dataset.stepField)) {
      el.setCustomValidity('');
      return;
    }
    if (el.tagName === 'SELECT' || el.type === 'checkbox') return;
    updateField(el, false);
  }
  function setConditionField(c,el) {
    if(!c||!editable(c))return false;
    const s=c.steps.find(step=>step.id===stepId&&step.channel==='Condition');
    const index=Number(el.dataset.conditionRow), rule=s?.conditionRules?.[index];
    if(!rule)return false;
    const field=el.dataset.conditionField;
    if(field==='property'&&Object.hasOwn(M.conditionProperties,el.value)){
      s.conditionRules[index]=M.conditionRule(el.value);
    }else if(field==='operator'&&M.conditionOperators(rule.property).some(([key])=>key===el.value)){
      rule.operator=el.value;
    }else if(field==='value'){
      rule.value=el.value;
    }else return false;
    return true;
  }
  function updateField(el, repaint) {
    let c = camp();
    if (!c || !editable(c)) return;
    let value = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value;
    let s = composerDraft?.value || c.steps.find(s => s.id === stepId),
      changed = false;
    if (el.dataset.campaignField) {
      c[el.dataset.campaignField] = value;
      changed = true;
    }
    if (el.dataset.setting) {
      c.settings[el.dataset.setting] = value;
      if (el.dataset.setting === 'signature') invalidate(c);
      changed = true;
    }
    if (el.dataset.stepField && s) {
      s[el.dataset.stepField] = value;
      changed = true;
      if(!composerDraft&&s.channel!=='Condition'&&!['waitHours','wait','monitorHours'].includes(el.dataset.stepField))invalidate(c);
    }
    if(el.dataset.stepPart&&s){s.parts ||= {};s.parts[el.dataset.stepPart]=value;changed=true;if(!composerDraft)invalidate(c);}
    if (el.dataset.stepOption && s) {
      s.options[el.dataset.stepOption] = value;
      changed = true;
      if(!composerDraft)invalidate(c);
    }
    if (changed) {
      if(!composerDraft||(!el.dataset.stepField&&!el.dataset.stepOption&&!el.dataset.stepPart))touch(c);
      if (repaint) render();
    }
  }
  function onChange(e) {
    const campaign=camp(),target=e.target;
    if(target.hasAttribute('data-linkedin-action')){
      const step=composerDraft?.value||campaign?.steps.find(s=>s.id===stepId);
      if(!campaign||!editable(campaign)||!step||!window.CampaignsP1Composer.setLinkedInAction(step,target.value))return;
      if(!composerDraft){invalidate(campaign);touch(campaign);}
      render();
      root.querySelector('[data-linkedin-action]')?.parentElement.querySelector('.cp-select-trigger')?.focus({preventScroll:true});
      return;
    }
    if(window.SproutsCampaignReports.change(target,campaign,render))return;
    if(target.id==='cpAudienceReplyFilter'){audienceReplyFilter=target.value;audiencePage=1;render();return;}
    if(target.dataset.campaignReplyPerson&&campaign){if(target.value==='unassigned')return;const person=audience(campaign).find(p=>String(p.id)===target.dataset.campaignReplyPerson);if(!person)return;const apply=id=>{if(!window.SproutsReplyStatuses.set(person,id,{campaignId:campaign.id,channel:replyAssignment(campaign,person)?.channel||'Email',actor:window.SproutsProfile?.get?.()?.name||'Dharam Chauhan'}))notify('Could not save the reply status.');render();};if(target.value==='custom')window.SproutsReplyStatuses.openForm(null,record=>apply(record.id));else apply(target.value);return;}
    if(target.hasAttribute('data-campaign-schedule')&&campaign&&editable(campaign)){const saved=channelControls().getState().schedules;campaign.settings.scheduleId=target.value;campaign.settings.customSchedule||=window.SproutsCampaignReview.customSchedule(campaign.settings);window.SproutsCampaignReview.syncSchedule(campaign.settings,saved);touch(campaign);render();return;}
    if(target.dataset.campaignCustom&&campaign&&editable(campaign)){const custom=campaign.settings.customSchedule||=window.SproutsCampaignReview.customSchedule(campaign.settings);custom[target.dataset.campaignCustom]=target.type==='checkbox'?target.checked:target.value;if(target.dataset.campaignCustom==='country')custom.timezone=window.SproutsCampaignSettingsModel.countries.find(c=>c.code===custom.country).zones[0];window.SproutsCampaignReview.syncSchedule(campaign.settings,channelControls().getState().schedules);touch(campaign);render();return;}
    if(target.hasAttribute('data-step-wait-amount')||target.hasAttribute('data-step-wait-unit')){const step=campaign?.steps.find(s=>s.id===stepId);if(!step||!editable(campaign))return;const amount=root.querySelector('[data-step-wait-amount]'),unit=root.querySelector('[data-step-wait-unit]').value;if(!amount.checkValidity()){amount.reportValidity();return;}const value=Number(amount.value)*(unit==='days'?24:1);if(value<1||value>2160){notify('Choose a wait of up to 90 days.');render();return;}step.waitHours=value;step.waitUnit=unit;touch(campaign);render();return;}
    if(channelsApi?.change(e.target)||reportingApi?.change?.(e.target))return;
    if(e.target.id==='cpNewTemplate')refreshTemplatePreview();
    if(e.target.id==='cpNewName')rememberCampaignName();
    if(e.target.dataset.mailboxCap){const m=db.mailboxes.find(m=>m.id===e.target.dataset.mailboxCap);m.cap=Math.min(100,Math.max(1,Number(e.target.value)||1));save();render();return;}
    if(e.target.dataset.protection){db.protection=db.protection||{};db.protection[e.target.dataset.protection]=e.target.type==='checkbox'?e.target.checked:e.target.value;save();return;}
    let el = e.target,
      c = camp();
    if(el.hasAttribute('data-step-timing')){
      const step=c?.steps.find(s=>s.id===stepId);
      if(!step||!editable(c))return;
      const waiting=el.value==='wait';
      step.waitHours=waiting?M.stepWaitHours(step)||1:0;
      touch(c);
      render();
      if(waiting)$('[data-step-field="waitHours"]')?.focus({preventScroll:true});
      return;
    }
    if(['waitHours','monitorHours'].includes(el.dataset.stepField)){
      if(!el.value||!el.checkValidity()){
        el.reportValidity();
        return;
      }
      updateField(el,false);
      const step=c?.steps.find(s=>s.id===stepId);
      const row=step&&$(`[data-step-row="${CSS.escape(step.id)}"]`);
      if(step){
        const labels=flowLabels(c);
        for(const card of root.querySelectorAll('.cp-canvas-node[data-step-row],.cp-branch-action[data-branch-action-id]')) {
          const edited=c.steps.find(s=>s.id===(card.dataset.stepRow||card.dataset.branchActionId));
          const caption=card.querySelector('.cp-step-copy small, .cp-branch-action button small');
          if(caption&&edited)caption.textContent=labels.get(edited.id)+' · '+(edited.branchOf?waitLabel(edited):edited.channel);
        }
        const heading=$('.cp-editor-head h2');
        if(heading)heading.textContent=labels.get(step.id)+' · '+step.channel;
        const label=row?.querySelector('.cp-flow-step-meta>span:first-child');
        if(label)label.innerHTML=icon('clock')+E(step.channel==='Condition'&&step.monitorHours?`Monitor for ${step.monitorHours} ${step.monitorHours===1?'hour':'hours'}`:waitLabel(step));
      }
      return;
    }
    if(el.dataset.conditionField){
      if(el.tagName==='SELECT'&&setConditionField(c,el)){
        touch(c);
        const selector=`[data-condition-row="${el.dataset.conditionRow}"][data-condition-field="${el.dataset.conditionField}"]`;
        render();
        $(selector)?.parentElement.querySelector('.cp-select-trigger')?.focus({preventScroll:true});
      }
      return;
    }
    if(el.hasAttribute('data-calling-mode')){
      const step=c?.steps.find(s=>s.id===stepId&&s.channel==='Call');
      if(!step||!editable(c)||c.status!=='Draft'||!['Live Assist','Autopilot'].includes(el.value))return;
      if(['Live Assist','Autopilot','Call'].includes(step.name))step.name=el.value;
      step.options.callMode=el.value;
      touch(c,'Changed calling mode to '+el.value+'.');
      render();
      const field=$('[data-calling-mode]');
      if(field){field.closest('details').open=true;field.parentElement.querySelector('.cp-select-trigger')?.focus({preventScroll:true});}
      return;
    }
    if(el.hasAttribute('data-calling-from')){
      const step=c?.steps.find(item=>item.id===stepId&&item.channel==='Call');
      if(!step||!editable(c))return;
      if(el.value&&!channelControls().getState().numbers.some(n=>n.status==='Connected'&&n.number===el.value))return;
      step.options.callFrom=el.value;
      touch(c,'Updated the caller number.');
      render();
      $('[data-calling-from]')?.parentElement.querySelector('.cp-select-trigger')?.focus({preventScroll:true});
      return;
    }
    if(el.dataset.routeCondition){
      const step=c?.steps.find(s=>s.id===el.dataset.routeCondition&&s.channel==='Condition');
      const branch=el.dataset.routeBranch;
      if(!step||!editable(c)||!['yes','no'].includes(branch)||step[branch]===el.value)return;
      step[branch]=el.value;
      touch(c,'Updated a branch destination.');
      render();
      return;
    }
    if (el.id === 'cpOverviewPeriod') {
      overviewControls()?.setPeriod(el.value);
      render();
      return;
    }
    if(el.id==='cpOwner'){ownerFilter=el.value;page=1;selected.clear();saveListPreferences();render();return;}
    if(el.id==='cpMessageSegment'){
      const source = el.value;
      const applySource = () => {messageSegment=source;messagePersonId=null;render();};
      if (window.SproutsMessageFlow?.campaignEditInfo()?.dirty) {
        el.value = messageSegment;
        const label = el.parentElement.querySelector('.cp-select-trigger > span');
        if (label) label.textContent = el.selectedOptions[0]?.textContent || '';
      }
      if (!guardDraftNavigation(applySource, 'change the message source')) applySource();
      return;
    }
    if(el.id==='cpPreviewContact'){previewStep(el.value);return;}
    if(el.id==='cpAudienceStepFilter'){audienceStepFilter=c.steps.some(step=>step.id===el.value)?el.value:'all';audienceMessagesFilter='all';audiencePage=1;audienceSelection.clear();render();return;}
    if(el.id==='cpAudienceFilter'){audienceFilter=el.value;audiencePage=1;audienceSelection.clear();render();return;}
    if (el.id === 'cpSort' || el.id === 'cpPageSize') {
      if(el.id==='cpSort')sortBy=el.value;else pageSize=Number(el.value);
      page=1;selected.clear();render();return;
    }
    if (el.id === 'cpFilter') {
      filter = el.value;
      page = 1;
      selected.clear();
      render();
      return;
    }
    if (el.dataset.select) {
      el.checked ? selected.add(el.dataset.select) : selected.delete(el.dataset.select);
      render();
      return;
    }
    if (el.hasAttribute('data-select-all')) {
      filtered().slice((page - 1) * pageSize, page * pageSize).forEach(c => el.checked ? selected.add(c.id) : selected.delete(c.id));
      render();
      return;
    }
    if(el.hasAttribute('data-audience-select')||el.hasAttribute('data-audience-all')){
      if(el.hasAttribute('data-audience-all')){
        const {filtered,shown}=audiencePageRows(c);
        const scope=audienceHasFilters()?filtered:shown;
        scope.forEach(person=>el.checked?audienceSelection.add(String(person.id)):audienceSelection.delete(String(person.id)));
      }
      else el.checked?audienceSelection.add(el.dataset.audienceSelect):audienceSelection.delete(el.dataset.audienceSelect);
      handoffContacts=[];
      syncAudienceSelection(c);
      const footer=$('.cp-audience-footer');
      if(footer){
        if(!c.excluded.length)footer.hidden=true;
        footer.querySelector('[data-audience-handoff]')?.remove();
      }
      return;
    }
    if (el.dataset.picker) {
      let kind = $('#cpPickerSearch').dataset.kind,
        id = kind === 'contact' ? +el.dataset.picker : el.dataset.picker;
      el.checked ? modalSelection.add(id) : modalSelection.delete(id);
      $('#cpPickerCount').textContent = modalSelection.size + ' selected';
      if(kind==='contact')$('[data-cp="apply-audience"]').disabled=!modalSelection.size;
      return;
    }
    if (el.dataset.mailboxHealth || el.dataset.mailboxDns) {
      let m = db.mailboxes.find(m => m.id === (el.dataset.mailboxHealth || el.dataset.mailboxDns));
      if (el.dataset.mailboxHealth) m.status = el.value;else m.dns = el.checked;
      save();
      return;
    }
    if (el.id === 'cpLaunchAck') {
      $('#cpLaunchButton').disabled = !el.checked;
      return;
    }
    if (el.id === 'cpLaunchMode') {
      $('#cpScheduleWrap').hidden = el.value !== 'schedule';
      return;
    }
    if(el.dataset.personLinkedin&&c&&!c.archived&&c.status!=='Completed'){c.linkedinSenders ||= {};c.linkedinSenders[el.dataset.personLinkedin]=el.value;touch(c);return;}
    if (el.dataset.personSender && c && !c.archived && c.status !== 'Completed') {
      c.senders[el.dataset.personSender] = el.value;
      touch(c);
      return;
    }
    if (c && editable(c)) {
      if (el.dataset.mailbox) {
        c.settings.pool = el.checked ? [...new Set([...c.settings.pool, el.dataset.mailbox])] : c.settings.pool.filter(x => x !== el.dataset.mailbox);
        touch(c);
        const mailboxId=el.dataset.mailbox;
        if(el.closest('.cp-editor,.cp-settings-workspace')){render();[...root.querySelectorAll('[data-mailbox]')].find(box=>box.dataset.mailbox===mailboxId)?.focus({preventScroll:true});}
        return;
      }
      if (el.dataset.seat) {
        const seatKey = el.dataset.seat;
        c.settings.linkedinSeats = el.checked
          ? [...new Set([...c.settings.linkedinSeats, seatKey])]
          : c.settings.linkedinSeats.filter(name => name !== seatKey);
        touch(c);
        if (el.closest('.cp-seat-options')) {
          render();
          root.querySelector(`.cp-seat-options [data-seat="${CSS.escape(seatKey)}"]`)?.focus({preventScroll:true});
        }
        return;
      }
      if (el.dataset.weight) {
        c.settings.weights[el.dataset.weight] = Number(el.value);
        touch(c);
        return;
      }
    }
    updateField(el, el.tagName === 'SELECT' || !!el.dataset.stepOption);
  }
  function onKey(e) {
    if(e.defaultPrevented)return;
    if(e.key==='Tab'&&$('#cpDialog')?.matches('.cp-email-verification-dialog[open]')){
      const buttons=$$('#cpDialog button:enabled');
      const edge=e.shiftKey?buttons[0]:buttons.at(-1);
      if(e.target===edge || (e.shiftKey && e.target===$('#cpDialogTitle'))){
        e.preventDefault();
        (e.shiftKey?buttons.at(-1):buttons[0]).focus();
      }
    }
    if (e.target.matches('[role=tab]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      const items = [...e.target.parentElement.querySelectorAll('[role=tab]')],
        i = items.indexOf(e.target),
        next = items[e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length];
      e.preventDefault();
      const a = next.dataset.cp,
        v = next.dataset.value;
      next.click();
      if (!$('#cpDialog')?.open) $('[data-cp="' + a + '"][data-value="' + v + '"]')?.focus();
      return;
    }
    if (e.key === 'Escape' && !$('#cpDialog')?.open && stepId) {
      e.preventDefault();$('[data-cp="close-editor"]')?.click();
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      if ($('#cpDialog')?.open) return;
      if (window.SproutsMessageFlow?.campaignEditInfo()) {
        root.querySelector('[data-action="save-edit"]')?.click();
        return;
      }
      if(composerDraft){$('[data-cp="save-composer"]')?.click();return;}
      if(camp()&&hasTextDraft(camp())){if(applyTextDraft()){textMode='preview';render();notify('Campaign brief saved.');}return;}
      save();
      notify(persistError || 'Draft saved in this browser.');
    }
  }
  window.addEventListener('storage', e => {
    if (e.key === key && e.newValue) {
      storageBlocked = true;
      persistError = 'This campaign workspace changed in another tab. Reload before continuing to avoid overwriting it.';
      if (root?.isConnected) {
        const n = $('#cpPersist');
        n.hidden = false;
        n.textContent = persistError;
      }
    }
  });
  function callingRecordIdentity(person){
    if(!person)return null;
    return {name:person.name,role:person.title||'',company:person.company||'',photo:person.photo?'../'+person.photo:''};
  }
  function historicalCallContacts(c,step){
    const snapshots=Object.create(null);
    let directory;
    for(const [key,receipt] of Object.entries(c.dialerRecords||{})){
      if(receipt.step!==step)continue;
      if(receipt.contact){
        const contact=receipt.contact;
        snapshots[key]=key.startsWith('people-review-')&&contact.photo&&!/^(?:\.\.\/|https?:|data:)/i.test(contact.photo)?{...contact,photo:'../'+contact.photo}:contact;
        continue;
      }
      // Older call receipts only recorded the prospect id. The prospect can outlive enrollment.
      directory??=new Map(people().map(person=>[String(person.id),person]));
      snapshots[key]=callingRecordIdentity(directory.get(String(receipt.person)));
    }
    return snapshots;
  }
  function callingContext(c,s,rules){
      const currentAudience=audience(c),callEligible=new Set(M.eligible(c,currentAudience).map(person=>String(person.id)));
      const whisperSources=c.id==='nov23-calling'||c.sampleCallingAudience?{
        953102:{title:'Demo playbook · CRM onboarding',answer:'Let’s review which CRM holds your lists and who maintains them. Then we can estimate the setup work.',excerpt:'Start with a 15-minute CRM discovery call. Confirm the list owner and current workflow before giving an implementation estimate.'}
      }:{};
      return {id:c.id,step:s.id,stepName:s.name,status:c.status,requiresReload:storageBlocked,team:window.SproutsDialerModel?.validTeam(s.options?.callPanel?.assigneeIds)||[],assignmentOnly:s.options?.callPanel?.liveSetupVersion===2&&(!isAutopilotStep(s)||s.options.callPanel.countryAction==='live'),whisperSources,recordContacts:historicalCallContacts(c,s.id),sampleCallingAudience:c.sampleCallingAudience||c.id==='nov23-calling',callerNumber:s.options.callFrom,
        mode:c.id==='nov23-calling'?'':isAutopilotStep(s)?'Autopilot':'Live Assist',goal:c.goal||'',voiceAgent:isAutopilotStep(s)?window.SproutsAutopilot.agent(s,db.dialerAgents||window.SproutsDialerModel.defaultAgents()):null,autopilotSample:!!c.autopilotSample,
        schedule:{days:c.settings.days,start:c.settings.start,end:c.settings.end,timezone:c.settings.timezone},
        liveAssistFirst:c.callingJourney&&!isAutopilotStep(s),windowLabel:[c.settings.days?.join(', '),c.settings.start+'–'+c.settings.end,c.settings.timezone].filter(Boolean).join(' · '),name:c.name,key:key+':'+c.id+':'+s.id,numbers:rules.numbers.filter(n=>n.status==='Connected'&&(isAutopilotStep(s)?n.usedFor!=='Live Assist only':n.usedFor!=='Autopilot only')).map(n=>n.number),people:currentAudience.map(p=>{
        p=window.SproutsCallPanel.effectivePeople(s.options?.callPanel,[{...p,restriction:callRestriction(p,rules)}])[0];
        const restriction=p.restriction;
        const noAnswer=String(p.id)==='953101';
        const authored=s.options?.callPanel?.mode==='Live Assist'&&s.options.callPanel.liveSetupVersion!==2?window.SproutsCallPanel.liveBrief(s.options.callPanel,p):{};
        const savedBrief=c.callBriefs?.[s.id]?.[p.id],liveAllowed=(rules.calling.liveRules?.[p.country]?.allowed??rules.calling.liveRules?.['All other countries']?.allowed??true);
        return {...authored,id:String(p.id),name:p.name,role:p.title,company:p.company,email:p.email||'',timezone:p.timezone||p.timeZone||p.tz||'',location:typeof p.location==='string'?p.location:[p.city,p.country].filter(Boolean).join(', '),photo:p.photo?'../'+p.photo:'',why:p.signal||c.goal||'Campaign follow-up',assigneeId:s.options?.callPanel?.assignments?.[p.id]||'',callBrief:savedBrief||null,importableScript:true,talkingPoints:savedBrief?.points?.map(point=>point.text)||authored.talkingPoints,objections:savedBrief?.objections||authored.objections,close:savedBrief?.close||authored.close,brief:savedBrief?.script||c.messages?.[p.id]?.[s.id]||authored.brief||(c.callingJourney&&!s.options?.callPanel?.liveSetupVersion?M.personalize(s.body,p,c,s):''),phone:p.phone||'',country:p.country||'',restriction,liveAllowed,atStep:c.contactPositions?.[p.id]===s.id,due:window.SproutsDialerModel.callStepReady({status:c.status,autopilot:isAutopilotStep(s),archived:c.archived,atStep:c.contactPositions?.[p.id]===s.id,state:c.contactStates?.[p.id],eligible:isAutopilotStep(s)||callEligible.has(String(p.id)),restriction}),noAnswer};
      })};
  }

  function dueLiveContacts(ctx,stored,bdrId=''){
    if(bdrId&&!ctx.assignmentOnly&&bdrId!=='you')return [];
    const done=new Set((stored.records||[]).map(record=>record.id));
    const auto=stored.auto||{};
    const routed=new Set(auto.saved?auto.routedIds||[]:[]);
    const aiInProgress=!ctx.mode&&['scheduled','running','paused'].includes(auto.phase)?new Set(auto.runIds||[]):new Set();
    return window.SproutsDialerModel.prioritizeWorkingHours(ctx.people.filter(person=>{
      if(!person.due||person.liveAllowed===false||bdrId&&ctx.assignmentOnly&&person.assigneeId!==bdrId||done.has(person.id)||aiInProgress.has(person.id))return false;
      if(ctx.mode==='Autopilot')return person.restriction==='region' && routed.has(person.id);
      return !person.restriction || (person.restriction==='region' && (ctx.mode==='Live Assist'||routed.has(person.id)));
    }),ctx.schedule);
  }

  function ensureSampleCallQueue(){
      let pilot=db.campaigns.find(c=>c.id==='nov23-calling');
      if(!pilot){
        pilot=M.create('Pricing intent follow-up');pilot.id='nov23-calling';pilot.status='Running';
        pilot.steps=[M.step('Email','Pricing follow-up'),M.step('Call','Call interested buyers')];
        pilot.sourcePeople=callingSampleContacts();
        pilot.contactIds=pilot.sourcePeople.map(p=>p.id);pilot.contactPositions=Object.fromEntries(pilot.contactIds.map(id=>[id,pilot.steps[1].id]));
        pilot.sourcePeople.slice(0,3).forEach(p=>{pilot.messages[p.id]={[pilot.steps[1].id]:window.SproutsMessageFlow.callingScript({...p,account:p.company})};});
        db.campaigns.push(pilot);
      }
      return pilot;
  }

  // Reset simulated call progress only. Campaign configuration, independent channel
  // activity, workspace opt-outs and manually excluded contacts retain their owners.
  async function resetDemoCalls(){
    load();
    const workspace=window.WorkspaceFlow?.active?.()?.id || 'default';
    const locks=navigator.locks;
    const reset=()=>{
      if(storageBlocked || localStorage.getItem(key)!==persistedCampaignState)throw Error('Reload the Dialer to use the latest campaign data.');
      const before=JSON.stringify(db);
      const changes=[];
      try{
        const rules=channelControls().getState();
        const sample=ensureSampleCallQueue();
        const sampleStep=sample.steps.find(step=>step.channel==='Call');
        // Rotate in a real workspace demo contact on each refill while the catalogue has more.
        const known=new Set((sample.contactIds||[]).map(String));
        const newContact=sampleStep && M.eligible(sample,people()).find(person=>!known.has(String(person.id)) &&
          !sample.sourcePeople.some(member=>member.name===person.name) && !callRestriction(person,rules));
        if(newContact){
          sample.contactIds.push(newContact.id);
          sample.contactPositions[newContact.id]=sampleStep.id;
        }
        for(const campaign of db.campaigns){
          const members=audience(campaign);
          const eligible=new Set(M.eligible(campaign,members).filter(person=>!['dnc','unavailable'].includes(callRestriction(person,rules))).map(person=>String(person.id)));
          const excluded=new Set((campaign.excluded||[]).map(String));
          const restored=new Set();
          for(const step of campaign.steps.filter(item=>item.channel==='Call')){
            const briefs=campaign.callBriefs?.[step.id];
            if(briefs)for(const [personId,brief] of Object.entries(briefs))if(brief.generatedInDialer!==false)delete briefs[personId];
            const generated=campaign.dialerGeneratedScripts?.[step.id];
            if(generated){for(const [personId,original] of Object.entries(generated))if(campaign.messages?.[personId]&&original?.generated!=null&&campaign.messages[personId][step.id]===original.generated){if(original.previous!=null)campaign.messages[personId][step.id]=original.previous;else delete campaign.messages[personId][step.id];}delete campaign.dialerGeneratedScripts[step.id];}
            const store='calling-studio.v1.'+key+':'+campaign.id+':'+step.id;
            const previous=localStorage.getItem(store);
            const state=JSON.parse(previous)||{};
            const auto=state.auto||{};
            const receipts=Object.entries(campaign.dialerRecords||{}).filter(([,record])=>record.step===step.id);
            const ids=[...receipts.map(([,record])=>record.person),...(state.records||[]).map(record=>record.id),
              state.session?.id,...(auto.consumedSkipIds||[])];
            if(campaign===sample && sampleStep===step)ids.push(...sample.contactIds);
            for(const id of ids.map(String)){
              if(restored.has(id)||campaign.archived||!eligible.has(id)||excluded.has(id)||
                ['Paused','Replied','Excluded'].includes(campaign.contactStates?.[id]))continue;
              (campaign.contactPositions||={})[id]=step.id;
              if(campaign.contactStates?.[id]==='Finished')delete campaign.contactStates[id];
              restored.add(id);
            }
            for(const [receipt] of receipts)delete campaign.dialerRecords[receipt];
            if(previous){
              if(auto.scheduledAt || ['results','scheduled','running','paused'].includes(auto.phase)){
                const {prompt,voice,from,calendar,decisions}=auto;
                state.auto={prompt,voice,from,calendar,decisions,saved:false,phase:'setup'};
              }
              Object.assign(state,{session:null,records:[],batch:null,summary:false,index:0,firstUnansweredId:null});
            }
            changes.push({store,previous,next:previous?JSON.stringify(state):null});
          }
        }
        for(const change of changes)if(change.next!==change.previous)localStorage.setItem(change.store,change.next);
        if(!save())throw Error('Browser storage could not save the reset. Try again.');
      }catch(error){
        db=JSON.parse(before);
        for(const {store,previous,next} of changes){
          if(previous && next!==previous && localStorage.getItem(store)===next)localStorage.setItem(store,previous);
        }
        throw error;
      }
      for(const {store} of changes){
        sessionStorage.removeItem(store+'.view');
        sessionStorage.removeItem(store+'.opened');
      }
      return window.SproutsCampaigns.dialerOverview().steps.reduce((total,step)=>total+step.due,0);
    };
    if(!locks)throw Error('Open the local preview in a browser that supports calling sessions.');
    return locks.request('sprouts.live-call.'+workspace,{ifAvailable:true},lock=>{
      if(!lock)throw Error('An active call is open in another tab. End or leave that call, then reset.');
      const stepLocks=db.campaigns.flatMap(c=>c.steps.filter(s=>s.channel==='Call').map(s=>'sprouts.autopilot.'+c.id+'.'+s.id)).sort();
      const take=index=>index===stepLocks.length?reset():locks.request(stepLocks[index],()=>take(index+1));
      return take(0);
    });
  }

  window.SproutsCampaigns = {
    campaignEmoji,statusChip:status,enhanceSelect:enhanceInspectorSelect,guardDraftNavigation,
    dueLiveContacts,resetDemoCalls,
    callingStudio(requested,step){
      load();if(String(requested).startsWith('sample-autopilot-'))this.ensureAutopilotSamples();
      const c=db.campaigns.find(campaign=>campaign.id===requested);
      const s=c?.steps.find(item=>item.channel==='Call'&&(!step||item.id===step));
      return s?{...callingContext(c,s,channelControls().getState()),sampleRecords:window.SproutsAutopilot.records(c,s.id)}:null;
    },
    openSampleCallingQueue(){
      load();
      const pilot=ensureSampleCallQueue();
      save();
      const step=pilot.steps.find(item=>item.channel==='Call');
      if(step)window.SproutsDialerHome.open({id:pilot.id,step:step.id,mode:'Live Assist'});
    },
    newDialerCampaign(){this.openWorkspace('campaigns');newCallingCampaign();},
    ensureAutopilotSamples(){
      load();if(storageBlocked)return false;
      let changed=window.SproutsAutopilot.seed(db,M);
      if(!db.autopilotPresentationVersion){
        const rules=channelControls().getState();
        const contexts=db.campaigns.flatMap(c=>c.steps.filter(s=>s.channel==='Call'&&isAutopilotStep(s)).map(s=>{
          const ctx=callingContext(c,s,rules),eligible=new Set(M.eligible(c,audience(c)).map(p=>String(p.id))),excluded=new Set((c.excluded||[]).map(String));
          let saved={};try{saved=JSON.parse(localStorage.getItem('calling-studio.v1.'+ctx.key))||{};}catch{}
          return {...ctx,history:window.SproutsAutopilot.records(c,s.id,saved),activeId:saved.session?.id,people:ctx.people.map(p=>({...p,presentationEligible:eligible.has(p.id)&&!excluded.has(p.id)&&!['Paused','Replied','Excluded','Finished'].includes(c.contactStates?.[p.id])}))};
        }));
        changed=window.SproutsAutopilot.restorePresentation(db,contexts)||changed;
      }
      return changed?save():true;
    },
    dialerOverview(){
      load();
      const rules=channelControls().getState();
      const steps=[],records=[];
      for(const campaign of db.campaigns){
        for(const step of campaign.steps.filter(s=>s.channel==='Call')){
          const ctx=callingContext(campaign,step,rules);
          let saved={};
          try{saved=JSON.parse(localStorage.getItem('calling-studio.v1.'+ctx.key))||{};}catch{}
          saved.records=window.SproutsAutopilot.records(campaign,step.id,saved);
          const personById=new Map(ctx.people.map(p=>[p.id,p]));
          const auto=saved.auto||{};
          const session=saved.session;
          for(const record of saved.records||[]){
            const person=ctx.recordContacts[record.key]||personById.get(String(record.id));
            records.push({id:ctx.id,step:ctx.step,campaign:ctx.name,key:record.key,outcome:record.outcome,time:record.time,mode:record.mode,duration:record.duration,meeting:record.meeting,nextAction:record.nextAction,nextDate:record.nextDate,agentName:record.agentName,agentId:record.agentId,bdrId:record.bdrId||person?.assigneeId||'you',
              name:person?.name||'Contact',company:person?.company||'',photo:(person?.photo||'').replace(/^\.\.\//,'')});
          }
          if(!campaign.archived || session){
            const due=dueLiveContacts(ctx,saved);
            const contactSummary=person=>person?{name:person.name,company:person.company,role:person.role,photo:(person.photo||'').replace(/^\.\.\//,'')}:null;
            const contact=session?contactSummary(personById.get(session.id)):null;
            steps.push({id:ctx.id,step:ctx.step,campaign:ctx.name,name:step.name,voiceAgent:ctx.voiceAgent,autopilotSample:ctx.autopilotSample,mode:ctx.mode||'Live Assist',assignmentOnly:ctx.assignmentOnly,members:ctx.team,assigned:SproutsDialerModel.stepContacts(ctx.people,saved.records||[],session).length,called:ctx.mode==='Autopilot'?new Set(saved.records.map(r=>String(r.id))).size:(saved.records||[]).length,
              bdrQueues:SproutsDialerModel.team.map(b=>({id:b.id,name:b.name,due:dueLiveContacts(ctx,saved,b.id).length,first:contactSummary(dueLiveContacts(ctx,saved,b.id)[0])})),
              status:ctx.status,due:due.length,first:contactSummary(due[0]),phase:auto.phase||'setup',
              next:session?contact?.name||'Contact':'',session:session?.phase||'',sessionBdr:session?.bdrId||'you',
              draft:session?{contact,outcome:session.outcome||'',nextAction:session.nextAction||'',nextDate:session.nextDate||'',
                hasNotes:!!session.notes?.trim(),duration:session.duration||0,startedAt:session.startedAt||0}:null});
          }
        }
      }
      records.sort((a,b)=>String(b.time).localeCompare(String(a.time)));
      return {steps,records};
    },
    recordStudioOptOut(cid,sid,id){
      load();
      const campaign=db.campaigns.find(c=>c.id===cid);
      if(!campaign?.steps.some(step=>step.id===sid&&step.channel==='Call'))return false;
      const person=audience(campaign).find(p=>String(p.id)===id);
      return !!person && channelControls().recordCallOptOut(person,campaign.name);
    },
    skipStudioContacts(cid,sid,ids){
      load();const c=db.campaigns.find(c=>c.id===cid);
      if(!c||c.status!=='Running'||!c.steps.some(s=>s.id===sid&&s.channel==='Call'))return false;
      let changed=false;const wanted=new Set(ids.map(String)),rules=channelControls().getState();
      for(const p of audience(c)){
        if(wanted.has(String(p.id))&&callRestriction(p,rules)&&advanceCallStep(c,sid,p.id))changed=true;
      }
      return changed?save():true;
    },
    logStudioCalls(cid,sid,records){
      load();const c=db.campaigns.find(c=>c.id===cid),stepIndex=c?.steps.findIndex(s=>s.id===sid);
      if(!c||stepIndex<0)return;
      c.dialerRecords ||= {};let changed=false, directory;
      for(const r of records){
        if(c.dialerRecords[r.key])continue;
        directory??=new Map(people().map(person=>[String(person.id),person]));
        const contact=callingRecordIdentity(directory.get(String(r.id)));
        c.dialerRecords[r.key]={person:r.id,step:sid,outcome:r.outcome,time:r.time,bdrId:r.bdrId||c.steps[stepIndex].options?.callPanel?.assignments?.[r.id]||'',contact};
        advanceCallStep(c,sid,r.id);
        changed=true;
      }
      if(changed)save();
    },
    generateCallScript(cid,sid,id){load();const c=db.campaigns.find(c=>c.id===cid),p=people().find(p=>String(p.id)===id);if(!p||!c?.steps.some(s=>s.id===sid&&s.channel==='Call'))return '';const copy=window.SproutsMessageFlow.callingScript({...p,account:p.company});const originals=((c.dialerGeneratedScripts||={})[sid]||={});if(!Object.hasOwn(originals,p.id))originals[p.id]={previous:c.messages?.[p.id]?.[sid]??null};originals[p.id].generated=copy;(c.messages[p.id]||={})[sid]=copy;touch(c,'Generated call script for '+p.name);return copy;},
    callManager(cid,sid){
      load();if(String(cid).startsWith('sample-autopilot-'))this.ensureAutopilotSamples();const c=db.campaigns.find(c=>c.id===cid),s=c?.steps.find(s=>s.id===sid&&s.channel==='Call');if(!s)return null;
      const ctx=callingContext(c,s,channelControls().getState());let stored={};try{stored=JSON.parse(localStorage.getItem('calling-studio.v1.'+ctx.key))||{};}catch{}
      const records=window.SproutsAutopilot.records(c,sid,stored);
      const map=ctx.assignmentOnly?s.options?.callPanel?.assignments||{}:Object.fromEntries(ctx.people.map(p=>[p.id,'you'])),members=window.SproutsDialerModel.validTeam(s.options?.callPanel?.assigneeIds);
      const eligible=new Set(M.eligible(c,audience(c)).map(p=>String(p.id)));
      return {...ctx,assignments:map,members,records,session:stored.session,readyIds:dueLiveContacts(ctx,{...stored,records}).map(p=>p.id),progress:window.SproutsDialerModel.progress(window.SproutsDialerModel.stepContacts(ctx.people,records,stored.session),records,map),people:ctx.people.map(p=>({...p,managerEligible:eligible.has(p.id),record:window.SproutsDialerModel.latestRecord(records,p.id),callStatus:stored.session?.id===p.id?'On call':window.SproutsDialerModel.callStatus(window.SproutsDialerModel.latestRecord(records,p.id))}))};
    },
    assignVoiceAgent(cid,sid,agentId){
      load();const campaign=db.campaigns.find(c=>c.id===cid),step=campaign?.steps.find(s=>s.id===sid&&s.channel==='Call');
      const agent=(db.dialerAgents||window.SproutsDialerModel.defaultAgents()).find(a=>a.id===agentId&&a.published);
      if(!step||!isAutopilotStep(step)||campaign.archived||!agent)return {error:'Choose a published voice agent.'};
      if(storageBlocked)return {error:'The voice agent could not be saved. Reload and try again.'};
      const previous=step.options,updated=campaign.updated;
      step.options={...previous,callPanel:{...previous?.callPanel,agentId:agent.id,agent:agent.name+' · v'+agent.version}};
      campaign.updated=new Date().toISOString();
      if(!save()){step.options=previous;campaign.updated=updated;return {error:'The voice agent could not be saved. Try again.'};}
      return {saved:true,agent:M.clone(agent)};
    },
    reassignCallContacts(cid,sid,ids,bdrId){
      load();const c=db.campaigns.find(c=>c.id===cid),s=c?.steps.find(s=>s.id===sid&&s.channel==='Call'),panel=s?.options?.callPanel;
      if(!panel||!panel.assigneeIds?.includes(bdrId)||storageBlocked)return {changed:0,error:'Choose a BDR assigned to this campaign.'};
      const ctx=callingContext(c,s,channelControls().getState());let stored={};try{stored=JSON.parse(localStorage.getItem('calling-studio.v1.'+ctx.key))||{};}catch{}
      const completed=new Set([...(stored.records||[]).map(r=>r.id),...Object.values(c.dialerRecords||{}).filter(r=>r.step===sid).map(r=>String(r.person))]);
      let changed=0;for(const id of ids.map(String))if(ctx.people.some(p=>p.id===id)&&!completed.has(id)&&stored.session?.id!==id){panel.assignments[id]=bdrId;changed++;}
      if(changed&&!save())return {changed:0,error:'Assignments could not be saved.'};
      window.dispatchEvent(new CustomEvent('sprouts-call-assignment',{detail:{id:cid,step:sid}}));return {changed};
    },
    getCallBrief(cid,sid,id){load();const c=db.campaigns.find(c=>c.id===cid);return M.clone(c?.callBriefs?.[sid]?.[id]||null);},
    generateCallBrief(cid,sid,id,importExisting=false){
      load();const c=db.campaigns.find(c=>c.id===cid),s=c?.steps.find(s=>s.id===sid&&s.channel==='Call'),p=c&&audience(c).find(p=>String(p.id)===String(id));if(!s||!p||storageBlocked)return null;
      const generated=()=>window.SproutsMessageFlow.callingScript({...p,account:p.company});
      const copy=importExisting?(c.messages?.[p.id]?.[sid]||generated()):generated();
      const brief={...window.SproutsDialerModel.brief(p,copy),generatedInDialer:true,origin:importExisting?'personalization':'generated'};((c.callBriefs||={})[sid]||={})[p.id]=brief;
      if(!save())return null;return M.clone(brief);
    },
    saveCallBrief(cid,sid,id,brief){
      load();const c=db.campaigns.find(c=>c.id===cid);if(storageBlocked||!c?.steps.some(s=>s.id===sid&&s.channel==='Call')||!audience(c).some(p=>String(p.id)===String(id))||typeof brief.script!=='string'||brief.script.length>20000)return false;
      const clean={generatedInDialer:c.callBriefs?.[sid]?.[id]?.generatedInDialer!==false,origin:brief.origin==='personalization'?'personalization':'generated',script:brief.script,points:(brief.points||[]).slice(0,30).map(p=>({text:String(p.text||'').slice(0,3000),kind:p.kind==='Outcome'?'Outcome':'Feature'})),objections:(brief.objections||[]).slice(0,20).map(o=>({trigger:String(o.trigger||'').slice(0,200),answer:String(o.answer||'').slice(0,3000)})),close:String(brief.close||'').slice(0,3000),approved:!!brief.approved,reviewStage:Math.max(0,Math.min(2,Number(brief.reviewStage)||0))};
      ((c.callBriefs||={})[sid]||={})[id]=clean;return save();
    },
    dialerSettings(){load();const settings=channelControls().getState();return {...settings,agents:M.clone(db.dialerAgents||window.SproutsDialerModel.defaultAgents())};},
    updateDialerSettings(action,payload){
      if(action==='recording-retention'&&(window.SproutsDialerHome?.role||'manager')!=='manager')return {error:'Only managers can change recording retention.'};
      if(['buy-number','number-use','release-number'].includes(action)&&!window.SproutsDialerModel.canManageNumbers(window.SproutsDialerHome?.role||'manager'))return {error:'Only managers can manage phone numbers.'};
      load();if(storageBlocked)return {error:'Changes could not be saved.'};channelControls().getState();
      const state=db.channelSettings,normalized=value=>String(value||'').replace(/\D/g,'');
      if(action==='buy-number'){
        if(!/^\+?[\d ()-]{8,24}$/.test(payload.number||'')||state.numbers.some(n=>normalized(n.number)===normalized(payload.number)))return {error:'Choose an available phone number.'};
        state.numbers.push({id:M.uid(),number:payload.number,country:payload.country,location:payload.location,capabilities:payload.capabilities||'Voice',usedFor:payload.usedFor,agent:payload.usedFor==='Live Assist only'?'Rep dialer pool':payload.usedFor==='Decide later'?'':'Ridge · outbound qualifier',status:payload.usedFor==='Decide later'?'Not connected':'Connected',acquired:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short'}),cost:'15 cr'});
      }else if(action==='number-use'){
        const row=state.numbers.find(n=>n.id===payload.id);if(!row)return {error:'Number unavailable.'};row.usedFor=payload.value;row.status=payload.value==='Not connected'?'Not connected':'Connected';row.agent=row.status==='Connected'?(payload.value==='Live Assist only'?'Rep dialer pool':row.agent||'Ridge · outbound qualifier'):'';
      }else if(action==='release-number'){
        const number=state.numbers.find(n=>n.id===payload.id);
        for(const campaign of db.campaigns)for(const step of campaign.steps.filter(s=>s.channel==='Call')){let stored;try{stored=JSON.parse(localStorage.getItem('calling-studio.v1.'+key+':'+campaign.id+':'+step.id));}catch{}if(stored?.session?.from===number?.number)return {error:'Finish the active call before releasing its caller number.'};}
        state.numbers=state.numbers.filter(n=>n.id!==payload.id);
      }else if(action==='recording-retention'){
        if(!['30 days','90 days','1 year'].includes(payload.value))return {error:'Choose a recording retention period.'};
        state.calling.recordingRetention=payload.value;
      }else if(action==='rule'){
        const country=String(payload.country||'').slice(0,80);if(!country)return {error:'Choose a country.'};
        if(payload.mode==='Autopilot'){state.calling.countries=state.calling.countries.filter(c=>c!==country);if(payload.allowed)state.calling.countries.push(country);}
        if(payload.mode==='Live Assist')((state.calling.liveRules||={})[country]||={}).allowed=!!payload.allowed;
        if(payload.note!==undefined)((state.calling.liveRules||={})[country]||={}).note=String(payload.note).slice(0,500);
      }else if(action==='block-number'){
        const phone=normalized(payload.number);if(phone.length<8)return {error:'Include a valid number and country code.'};
        if(!state.calling.blocked.some(b=>b.key==='phone:+'+phone))state.calling.blocked.push({id:M.uid(),key:'phone:+'+phone,label:'+'+phone,detail:'Phone number',type:'Phone',scope:'Company-wide',reason:'Added from Dialer',added:new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short'})});
      }else if(action==='agent-draft'||action==='agent-publish'){
        db.dialerAgents||=window.SproutsDialerModel.defaultAgents();const existing=db.dialerAgents.find(a=>a.id===payload.id),clean=M.clone(payload);
        if(!clean.name?.trim())return {error:'Give the agent a name.'};clean.id||=M.uid();clean.record=true;delete clean.retention;
        if(action==='agent-draft'){const record=existing||{id:clean.id,name:clean.name,version:0,published:false};record.draft=clean;if(!existing)db.dialerAgents.push(record);}
        else {clean.version=(existing?.version||0)+1;clean.published=true;delete clean.draft;if(existing)Object.assign(existing,clean,{draft:null});else db.dialerAgents.push(clean);}
      }else return {error:'That action is unavailable.'};
      state.audit.unshift({id:M.uid(),at:new Date().toISOString(),actor:'You',text:'Updated Dialer '+action.replace(/-/g,' ')+'.'});
      return save()?{saved:true}:{error:'Changes could not be saved.'};
    },
    openStudioCampaign(cid,sid){goModule('campaigns');open(cid,'flow');stepId=sid;inspectorTab='configure';render();},
    channelState:()=>{load();return M.clone(channelControls().getState());},
    openWorkspace(destination='overview') {
      if (guardDraftNavigation(() => this.openWorkspace(destination))) return;
      load();active=null;mailboxPage=false;homeTab=workspaceTabs.includes(destination)?destination:'overview';goModule('campaigns');
    },
    openChannels(channel='rules') {
      if (guardDraftNavigation(() => this.openChannels(channel))) return;
      load();active=null;homeTab='channels';mailboxPage=false;channelControls().setTab(channel);goModule('campaigns');
    },
    prepareVisitorConflictDemo:(target,ids)=>{
      load();
      const destination=db.campaigns.find(c=>c.id===target);
      if(!destination?.demo||destination.name!=='Enterprise FinTech outbound'||storageBlocked)return;
      const source=db.campaigns.find(c=>c.demo&&c.name==='Pricing-intent fast follow'&&!c.archived&&c.status==='Running');
      if(!source)return;
      // Deliberate local prototype fixture: restore conflicts on each walkthrough.
      source.contactIds=[...new Set(source.contactIds.concat(ids))];
      source.excluded=source.excluded.filter(id=>!ids.includes(id));
      save();
    },
    contactCampaignJourneys(contact){
      load();const person=window.SproutsCampaignPeople.resolveContact(contact,people());
      if(!person)return [];
      peopleCallCache.clear();
      return db.campaigns.flatMap(c=>{
        const enrolled=audience(c).find(p=>String(p.id)===String(person.id));if(!enrolled)return [];
        const state=contactState(c,enrolled),rows=peopleJourney(c,enrolled),summary=window.SproutsCampaignPeople.summary(rows);
        return [{id:c.id,name:c.name,status:c.archived?'Archived':c.status,state,completed:summary.completed,total:summary.total,lastAt:summary.latest?.at||'',
          journey:profileJourneyBody(c,enrolled,state,'all',{heading:false,showDates:true}),
          recordings:campaignPeopleCalls(c).filter(record=>String(record.person??record.id)===String(enrolled.id)&&record.recordingPlan?.length).map(record=>({key:String(record.key),plan:M.clone(record.recordingPlan)}))}];
      });
    },
    audiencePeople:()=>{load();return people();},
    audienceTargets:(includeActive=false)=>{load();return db.campaigns.filter(c=>editable(c)||(includeActive&&!c.archived&&c.status==='Running')).map(c=>({id:c.id,name:c.name,status:c.status,channels:campaignTypes(c)}));},
    audienceConflicts:(ids,target)=>{
      load();
      const all=segments();
      const activeCampaigns=db.campaigns.filter(c=>c.id!==target&&!c.archived&&['Running','Scheduled'].includes(c.status)).map(c=>({
        campaign:{id:c.id,name:c.name},members:new Set(M.recipientIds(c,typeof segmentsFor==='function'?segmentsFor(c,all):all))
      }));
      return ids.map(contactId=>({contactId,campaigns:activeCampaigns.filter(item=>item.members.has(contactId)).map(item=>item.campaign)})).filter(row=>row.campaigns.length);
    },
    planIntake:(...args)=>{load();reconcileLinkedAudience();return planIntake(...args);},
    commitIntake:(...args)=>{load();return commitIntake(...args);},
    intakeSegments:()=>{load();return segments();},
    segmentCampaignAttachments:()=>{load();return segmentCampaignAttachments();},
    segmentCampaignAssociations:()=>{load();return segmentCampaignAssociations();},
    setSegmentCampaignAttachment:(target,id,expected=null)=>{load();return replaceSegmentAttachment(target,id,expected);},
    syncSegmentCampaignAttachments:()=>{load();reconcileLinkedAudience();},
    commitReviewedAudience:(target,ids,choices,consent,includeActive=false)=>{
      load();const c=db.campaigns.find(c=>c.id===target);
      if(!c||!(editable(c)||(includeActive&&!c.archived&&c.status==='Running'))||storageBlocked)return false;
      const conflicts=window.SproutsCampaigns.audienceConflicts(ids,target);
      if(conflicts.some(x=>!['move','both'].includes(choices[x.contactId])))return false;
      if(people().some(p=>ids.includes(p.id)&&p.emailStatus==='catch-all')&&!consent)return false;
      const before=M.recipientIds(c,segments());
      conflicts.filter(x=>choices[x.contactId]==='move').forEach(x=>x.campaigns.forEach(old=>{
        const previous=db.campaigns.find(p=>p.id===old.id);
        previous.excluded=[...new Set(previous.excluded.concat(x.contactId))];
        previous.contactIds=previous.contactIds.filter(id=>id!==x.contactId);
        touch(previous,'Contact removed after campaign conflict review.');
      }));
      c.contactIds=[...new Set(c.contactIds.concat(ids))];c.excluded=c.excluded.filter(id=>!ids.includes(id));
      c.catchAllApproved=[...new Set((c.catchAllApproved||[]).concat(consent?people().filter(p=>ids.includes(p.id)&&p.emailStatus==='catch-all').map(p=>p.id):[]))];
      draftInitialMessages(c,ids.filter(id=>!before.includes(id)));
      touch(c,'Contacts added after audience review.');
      return {added:ids.filter(id=>!before.includes(id)).length};
    },
    handlePrompt,
    start:newDialog,
    reviewProposal:()=>newDialog(proposalDraft||{}),
    proposeForSegment:id=>newDialog(proposeCampaign('Start a relevant conversation with '+(segments().find(s=>s.id===id)?.name||'this audience'),id)),
    blank:()=>{load();createBlank(proposalDraft||{});},
    showTab:value=>{
      if (!camp() || tab === value) return;
      const openTab = () => {tab=value;render();};
      if (!guardDraftNavigation(openTab, 'leave Messages')) openTab();
    },
    openAudience(id,ids=[]) {
      if (guardDraftNavigation(() => this.openAudience(id, ids), 'open Contacts')) return;
      load();
      active=id;
      handoffContacts=[...ids];
      tab='audience';
      mailboxPage=false;
      if(typeof goModule==='function')goModule('campaigns');
      open(id,'audience');
      const list=root?.querySelector('.cp-table');
      // Scroll only the content pane; scrollIntoView also moves its ancestors
      // and can pull the table flush against the fixed metadata/header.
      const pane = root?.querySelector('#cpMain');
      if (pane && list) pane.scrollTop = Math.max(0, list.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 16);
      // Reuse Global Search's results-build animation, then mark the transferred contacts.
      requestAnimationFrame(async()=>{
        if(active!==id||tab!=='audience'||!list?.isConnected)return;
        const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const arrivals=[...list.querySelectorAll('tbody tr.cp-selected')];
        const rows=[...list.querySelectorAll('tbody tr')];
        arrivals.forEach(row=>row.classList.remove('cp-selected'));
        if(!reduced){
          rows.forEach((row,i)=>{row.classList.add('row-build');row.style.animationDelay=Math.min(i,13)*105+'ms';});
          await Promise.all(rows.flatMap(row=>row.getAnimations()).map(animation=>animation.finished.catch(()=>{})));
          rows.forEach(row=>{row.classList.remove('row-build');row.style.animationDelay='';});
        }
        if(active!==id||tab!=='audience'||!list.isConnected)return;
        arrivals.forEach(row=>{
          row.classList.add('cp-selected');
          row.querySelectorAll('td').forEach(cell=>cell.animate([
            {backgroundColor:'var(--surface)'},
            {backgroundColor:'var(--sel)'}
          ],{duration:160,easing:'cubic-bezier(.4,0,.2,1)'}));
        });
      });
    },
    mount,
    review,
    open(id) {
      if (guardDraftNavigation(() => this.open(id), 'leave this campaign')) return;
      load();
      if (!db.campaigns.some(c => c.id === id)) return;
      if (typeof goModule === 'function') goModule('campaigns');
      open(id);
    },
    getState: () => {load();return M.clone({
      db,
      active,
      tab
    });},
    resetView: () => {
      handoffContacts = [];
      active = null;
      homeTab = 'overview';
      tab = 'audience';
      mailboxPage=false;
      textDraft=null;textPurposeDraft=null;textMode='preview';
      view='sequence';
    },
    destroy: () => {
      releasePeopleAudio($('#cpDialog'));
      clearTimeout(jobTimer);
      clearTimeout(saveTimer);
    }
  };
  window.addEventListener('load',load,{once:true});
  if (entryCampaignPending) {
    const restoreEntry=()=>{
      entryCampaignPending=false;load();
      const urlView=readRoute(entryCampaignParams);
      const prior=history.state?.sproutsCampaignView;
      const matching=prior&&prior.active===urlView.active&&prior.tab===urlView.tab&&prior.homeTab===urlView.homeTab&&(prior.generalSection||null)===urlView.generalSection&&(prior.generalAccount||null)===urlView.generalAccount&&(prior.settingsCategory||null)===urlView.settingsCategory;
      applyRoute(matching?prior:urlView);
      goModule('campaigns');
    };
    if(document.readyState==='complete')restoreEntry();else window.addEventListener('load',restoreEntry,{once:true});
  }
})();
