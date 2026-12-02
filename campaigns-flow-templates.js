/* Reusable flow definitions. Campaign audiences and activity never enter a template. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SproutsFlowTemplates=api;})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const channels=['Email','LinkedIn','Call','SMS','WhatsApp','Task','Wait','Condition','Action'];
  const fields=['id','channel','name','description','wait','waitHours','mode','subject','body','variant','condition','conditionRules','conditionMatch','monitorHours','yes','no','action','target','assignee','branchOf','branchPath','options'];
  function capture(steps){
    if(!Array.isArray(steps)||!steps.length)throw Error('Add at least one step before saving a template.');
    const ids=new Set();
    return steps.map(step=>{
      if(!step.id||ids.has(step.id)||!channels.includes(step.channel))throw Error('This flow contains an invalid step. Review it before saving.');
      ids.add(step.id);
      const copy=Object.fromEntries(fields.filter(key=>step[key]!==undefined).map(key=>[key,clone(step[key])]));
      if(copy.options){
        for(const key of ['callFrom','senderId','mailboxId','seatId','linkedinSeat','calendarId'])delete copy.options[key];
        const panel=copy.options.callPanel;
        if(panel){
          for(const key of ['from','liveFrom','calendar','queue','checkedAgainst','checkedAt','sampleFlags','countryAction','dncReviewed'])delete panel[key];
          Object.assign(panel,{assignments:{},assigneeIds:[],decisions:{},ready:false});
        }
      }
      return copy;
    });
  }
  function instantiate(steps,M){
    const clean=capture(steps),ids=new Map(clean.map(step=>[step.id,M.uid()]));
    const route=value=>ids.get(value)||value;
    return clean.map(step=>{
      if(step.branchOf&&!ids.has(step.branchOf))throw Error('A template branch points to a missing step.');
      const defaults=M.step(step.channel,step.name);
      return {...defaults,...step,id:ids.get(step.id),options:{...defaults.options,...step.options},yes:route(step.yes||defaults.yes),no:route(step.no||defaults.no),
        ...(step.branchOf?{branchOf:ids.get(step.branchOf)}:{}),
        ...(step.conditionRules?{conditionRules:step.conditionRules.map(rule=>({...rule,...(rule.id?{id:M.uid()}:{}),...(rule.property==='currentStep'?{value:route(rule.value)}:{})}))}:{})};
    });
  }
  function upsert(library,{id='',name='',description='',goal='',steps},M){
    const captured=capture(steps),now=new Date().toISOString(),existing=library.find(item=>item.id===id);
    if(id&&!existing)throw Error('This template is no longer available. Choose another template.');
    const title=(existing?.name||name).trim();
    if(!title)throw Error('Enter a template name.');
    if(title.length>80)throw Error('Use a name with 80 characters or fewer.');
    if(!existing&&library.some(item=>item.name.toLowerCase()===title.toLowerCase()))throw Error('That name is already in use. Choose a new name or update the existing template.');
    const record={description:description.trim()||existing?.description||'',goal:goal.trim()||existing?.goal||'',id:existing?.id||'flow-template-'+M.uid(),name:title,steps:captured,createdAt:existing?.createdAt||now,updatedAt:now,version:(existing?.version||0)+1};
    return {record,library:existing?library.map(item=>item.id===id?record:item):[record,...library]};
  }
  function exampleTemplates(M){
    const definitions=[
      ['multichannel','Email, LinkedIn & call',[
        ['Email','Personalized introduction',0],['Email','Share a useful insight',48],['LinkedIn','Connect on LinkedIn',24],['Call','Qualify interest',48]]],
      ['sms-call','Email, SMS & call',[
        ['Email','Introduce your team',0],['SMS','Send a short follow-up',24],['Call','Continue the conversation',24]]],
      ['webinar','Webinar follow-up',[
        ['Email','Thanks for joining',0],['LinkedIn','Continue the conversation',24],['Email','Share the recording',48],['Call','Discuss next steps',48]]],
      ['reengagement','Closed-lost re-engagement',[
        ['Email','Revisit their priorities',0],['Email','Share what’s new',72],['Call','Reconnect with the buyer',48]]],
      ['demo','Demo request follow-up',[
        ['Email','Confirm the demo request',0],['Call','Qualify the request',0],['Task','Arrange the walkthrough',0]]]
    ];
    return definitions.map(([id,name,sequence])=>({id:'flow-template-example-'+id,name,version:1,example:true,createdAt:'2026-11-30T00:00:00.000Z',updatedAt:'2026-11-30T00:00:00.000Z',steps:capture(sequence.map(([channel,name,hours])=>{
      const step=M.step(channel,name);step.waitHours=hours;
      if(channel==='Email')step.subject=name==='Thanks for joining'?'Thanks for joining us, {first|there}':'A thought for {company}';
      if(channel==='LinkedIn')step.options.type='Connection request';
      if(channel==='SMS')step.body='Hi {first|there}, following up on my note. Is this a useful time to connect?';
      if(channel==='Call'){step.options.callMode='Live Assist';step.options.callPanel={mode:'Live Assist',liveSetupVersion:2};}
      if(channel==='Task')step.options.taskType='Meeting';
      return step;
    }))}));
  }
  function seedExamples(db,M){
    if(db.flowTemplateExamplesVersion>=1||db.flowTemplates!==undefined&&!Array.isArray(db.flowTemplates))return false;
    const current=db.flowTemplates||[],ids=new Set(current.map(item=>item.id)),names=new Set(current.map(item=>item.name.toLowerCase()));
    db.flowTemplates=[...current,...exampleTemplates(M).filter(item=>!ids.has(item.id)&&!names.has(item.name.toLowerCase()))];
    db.flowTemplateExamplesVersion=1;
    return true;
  }
  function create(deps){
    const {M,E,icon,btn,dialog,closeDialog,notify}=deps;
    const $=selector=>deps.query(selector);
    let source='saved',query='',selected='',saveMode='new',templateName='',existingId='',snapshot=null,sourceName='',templateDescription='',templateGoal='';
    const saved=()=>Array.isArray(deps.getDb().flowTemplates)?deps.getDb().flowTemplates:[];
    const writable=()=>!deps.blocked()&&(deps.getDb().flowTemplates===undefined||Array.isArray(deps.getDb().flowTemplates));
    const starters=()=>[['email','Email follow-up'],['signal','Multichannel outreach'],['event','Event follow-up']].map(([id,name])=>({id:'starter-'+id,name,steps:M.create(name,id).steps}));
    let starterCache;
    const collection=()=>source==='saved'?saved():(starterCache||=starters());
    const matches=()=>collection().filter(item=>item.name.toLowerCase().includes(query.toLowerCase()));
    const summary=steps=>[...new Set(steps.filter(s=>!s.branchOf).map(s=>s.channel))].join(' · ');
    function preview(item){
      if(!item)return `<div class="cp-flow-template-empty">${icon('folder')}<strong>${query?'No matching templates':'No saved templates yet'}</strong><p>${query?'Try another template name.':'Use Save as template on any existing flow, or choose a starter.'}</p></div>`;
      const names=new Map(item.steps.map(step=>[step.id,step.name]));
      let elapsed=0,index=0;
      const connector=()=>`<div class="cp-node-connector cp-flow-template-connector" aria-hidden="true"><span class="cp-icon">${icon('plus')}</span></div>`;
      const port=position=>`<span class="cp-layout-port ${position}" aria-hidden="true"></span>`;
      const nodes=item.steps.map(step=>{
        if(!step.branchOf){elapsed+=M.stepWaitHours(step);index++;}
        const position=step.branchOf?(step.branchPath==='yes'?'Yes branch':'No branch'):'Step '+index+' · Day '+(Math.floor(elapsed/24)+1);
        const description=step.description||(step.channel==='Email'?step.subject||'Email message':step.channel==='Call'?step.options?.callMode||'Live Assist':step.channel==='LinkedIn'?step.options?.type||'Message':step.channel==='Task'?step.options?.taskType||'To-do':step.channel==='Condition'?step.condition||'Check contact activity':step.channel==='Wait'?'Continue after the wait':step.channel==='Action'?step.action:step.mode||'AI per contact');
        return connector()+`<article class="cp-step cp-canvas-node cp-flow-template-node ${step.branchOf?'is-branch':''}" data-channel="${E(step.channel)}">${port('is-in')}<div class="cp-node-top"><span class="cp-step-index">${icon(deps.stepIcon(step))}</span><div class="cp-step-copy"><strong>${E(step.name)}</strong><small>${E(position)} · ${E(step.channel)}</small></div></div><div class="cp-node-summary"><div class="cp-flow-template-node-copy">${E(description)}</div>${step.channel==='Condition'?`<div class="cp-flow-template-routes">Yes → ${E(names.get(step.yes)||step.yes)}<br>No → ${E(names.get(step.no)||step.no)}</div>`:''}${step.body?`<details class="cp-preview-copy"><summary>Message preview</summary><p>${E(step.body)}</p></details>`:''}<span class="cp-flow-step-meta"><span>${icon('clock')}${E(deps.waitLabel(step))}</span><span class="cp-flow-contact-count">${icon('users')}0 contacts</span></span></div>${port('is-out')}</article>`;
      }).join('');
      return `<header class="cp-flow-template-preview-head"><h3>${E(item.name)}</h3><span>${item.steps.length} steps</span></header><div class="cp-flow-template-canvas" aria-label="Read-only flow canvas preview"><div class="cp-flow-template-nodes"><article class="cp-start-node cp-flow-template-start"><div class="cp-node-title"><span class="cp-start-icon" aria-hidden="true">${icon('play')}</span><strong>Start</strong></div><dl><dt>Enroll</dt><dd>Campaign contacts</dd><dt>Schedule</dt><dd>Campaign settings</dd></dl>${port('is-out')}</article>${nodes}${connector()}<span class="cp-end-node">End of journey</span></div></div>`;
    }
    function libraryParts(){
      const list=matches();
      if(!list.some(item=>item.id===selected))selected=list[0]?.id||'';
      const item=list.find(item=>item.id===selected),campaign=deps.getCampaign();
      const listNode=$('#cpFlowTemplateList');
      if(listNode)listNode.innerHTML=list.map(item=>`<button type="button" class="cp-flow-template-item" data-cp="flow-template-select" data-id="${E(item.id)}" aria-pressed="${item.id===selected}"><span>${icon('copy')}</span><span><strong>${E(item.name)}</strong><small>${item.steps.length} steps · ${E(summary(item.steps))}</small></span>${item.id===selected?icon('check'):''}</button>`).join('')||'<p class="cp-muted cp-flow-template-no-results">'+(query?'No matching templates.':'No saved templates yet.')+'</p>';
      const previewNode=$('#cpFlowTemplatePreview');if(previewNode)previewNode.innerHTML=preview(item);
      const apply=$('[data-cp="flow-template-apply"]');if(apply)apply.disabled=!item||!deps.editable(campaign)||!writable();
    }
    function ensureExamples(){
      if(!writable())return;
      const db=deps.getDb(),before=db.flowTemplates,version=db.flowTemplateExamplesVersion;
      if(seedExamples(db,M)&&!deps.save()){
        if(before===undefined)delete db.flowTemplates;else db.flowTemplates=before;
        if(version===undefined)delete db.flowTemplateExamplesVersion;else db.flowTemplateExamplesVersion=version;
      }
    }
    function openLibrary(){
      const c=deps.getCampaign();if(!c)return;
      ensureExamples();
      source=saved().length?'saved':'starters';query='';selected='';
      renderLibrary();
    }
    function renderLibrary(){
      const c=deps.getCampaign();
      dialog('Flow templates',`<p class="cp-sub">${c.steps.length?'Add reusable steps after your current flow. Your existing steps and messages stay in place.':'Start with a saved flow or a starter, then customize its steps for this campaign.'}</p><div class="cp-flow-template-library"><aside><div class="seg" role="group" aria-label="Template library">${[['saved','Saved templates'],['starters','Starters']].map(([id,label])=>`<button type="button" data-cp="flow-template-source" data-value="${id}" class="${source===id?'on':''}" aria-pressed="${source===id}">${label}${id==='saved'?' ('+saved().length+')':''}</button>`).join('')}</div><label class="cp-search">${icon('search')}<input id="cpFlowTemplateSearch" type="search" placeholder="Search templates" aria-label="Search templates" value="${E(query)}"></label><div id="cpFlowTemplateList" class="cp-flow-template-list" role="group" aria-label="Templates"></div></aside><section id="cpFlowTemplatePreview" class="cp-flow-template-preview" aria-label="Template preview"></section></div>${!deps.editable(c)?'<p class="cp-muted cp-flow-template-note">Pause this campaign before adding template steps.</p>':''}<p id="cpFlowTemplateError" class="cp-error" role="alert"></p>`,btn('Cancel','dialog-close')+btn(c.steps.length?'Add steps to flow':'Use template','flow-template-apply','primary'),{className:'cp-flow-template-dialog'});
      libraryParts();
    }
    function openSave(){
      const c=deps.getCampaign();if(!c?.steps.length)return;
      try{snapshot=capture(c.steps);}catch(error){notify(error.message);return;}
      sourceName=c.name;saveMode='new';templateName='';templateDescription='';templateGoal=c.goal||'';existingId=saved()[0]?.id||'';
      renderSave();$('#cpFlowTemplateName')?.focus();
    }
    function rememberSave(){templateDescription=$('#cpFlowTemplateDescription')?.value??templateDescription;templateGoal=$('#cpFlowTemplateGoal')?.value??templateGoal;templateName=$('#cpFlowTemplateName')?.value??templateName;existingId=$('#cpFlowTemplateExisting')?.value??existingId;}
    function renderSave(){
      dialog('Save as template',`<form id="cpFlowTemplateSaveForm" class="cp-stack"><p class="cp-sub">Reuse these steps, timing and default messages in other campaigns.</p><div class="cp-flow-template-from"><strong>${E(sourceName)}</strong><span>${snapshot.length} steps · ${E(summary(snapshot))}</span></div><div class="seg" role="group" aria-label="Save template as">${[['new','New template'],['existing','Update existing']].map(([id,label])=>`<button type="button" data-cp="flow-template-save-mode" data-value="${id}" class="${saveMode===id?'on':''}" aria-pressed="${saveMode===id}" ${id==='existing'&&!saved().length?'disabled':''}>${label}</button>`).join('')}</div>${saveMode==='new'?`<label class="cp-field">Template name<input class="cp-input" id="cpFlowTemplateName" maxlength="80" placeholder="e.g. Revisit lost opportunities" value="${E(templateName)}" required></label>`:`<label class="cp-field">Existing template<select class="cp-input" id="cpFlowTemplateExisting">${saved().map(item=>`<option value="${E(item.id)}" ${item.id===existingId?'selected':''}>${E(item.name)} · ${item.steps.length} steps</option>`).join('')}</select></label><p class="cp-muted">Replace this template’s steps with the current flow. Campaigns already using it stay unchanged.</p>`}<label class="cp-field">Description<textarea class="cp-input" id="cpFlowTemplateDescription" maxlength="240" rows="3" placeholder="What does this flow help with?">${E(templateDescription)}</textarea></label><label class="cp-field">Goal<input class="cp-input" id="cpFlowTemplateGoal" maxlength="120" value="${E(templateGoal)}" placeholder="e.g. Book a first meeting"></label><p id="cpFlowTemplateSaveError" class="cp-error" role="alert"></p></form>`,btn('Cancel','dialog-close')+`<button type="submit" form="cpFlowTemplateSaveForm" class="btn primary sm">${saveMode==='new'?'Save template':'Update template'}</button>`,{className:'cp-flow-template-save-dialog'});
      $('#cpFlowTemplateSaveForm')?.addEventListener('submit',event=>{event.preventDefault();commitSave();});
    }
    function commitSave(){
      rememberSave();const error=$('#cpFlowTemplateSaveError');
      if(!writable()){error.textContent='Templates could not be saved. Reload this workspace and try again.';return;}
      try{
        if(saveMode==='new'&&![3,4].includes(templateName.trim().split(/\s+/).length))throw Error('Use a short name with 3 or 4 words.');
        if(!templateDescription.trim()||!templateGoal.trim())throw Error('Add a short description and goal.');
        const db=deps.getDb(),before=db.flowTemplates,result=upsert(saved(),{id:saveMode==='existing'?existingId:'',name:templateName,description:templateDescription,goal:templateGoal,steps:snapshot},M);
        db.flowTemplates=result.library;
        if(!deps.save()){if(before===undefined)delete db.flowTemplates;else db.flowTemplates=before;error.textContent='The template could not be saved. Try again.';return;}
        closeDialog();notify(saveMode==='new'?'Template saved.':'Template updated.');
      }catch(problem){error.textContent=problem.message;$('#cpFlowTemplateName')?.focus();}
    }
    function apply(){
      const c=deps.getCampaign(),item=collection().find(item=>item.id===selected),error=$('#cpFlowTemplateError');
      if(!item||!deps.editable(c)||!writable()){if(error)error.textContent='This flow cannot be changed right now.';return;}
      try{
        const added=instantiate(item.steps,M),before={steps:c.steps,updated:c.updated,log:c.log};
        c.steps=[...c.steps,...added];c.updated=new Date().toISOString();c.log=[{at:c.updated,text:'Added '+item.name+' template ('+added.length+' steps).'},...(c.log||[])];
        if(!deps.save()){Object.assign(c,before);error.textContent='The flow could not be saved. Try again.';return;}
        closeDialog();deps.onApplied(added);notify(added.length+' steps added from '+item.name+'.');
      }catch(problem){if(error)error.textContent=problem.message;}
    }
    return {
      canvasTools(c){return `<div class="cp-layout-tools cp-flow-template-actions" role="group" aria-label="Flow templates">${btn(icon('folder')+' Templates','flow-templates','ghost','aria-haspopup="dialog"')}${c.steps.length?btn(icon('plus')+' Save as template','flow-template-save','ghost',`aria-haspopup="dialog" ${writable()?'':'disabled'}`):''}</div>`;},
      emptyAction(){return btn(icon('folder')+' Use a template','flow-templates','ghost','aria-haspopup="dialog"');},
      click(action,el){
        if(!action.startsWith('flow-template'))return false;
        if(action==='flow-templates')openLibrary();
        else if(action==='flow-template-save')openSave();
        else if(action==='flow-template-source'){source=el.dataset.value;query='';selected='';renderLibrary();}
        else if(action==='flow-template-select'){selected=el.dataset.id;libraryParts();$(`[data-cp="flow-template-select"][data-id="${CSS.escape(selected)}"]`)?.focus({preventScroll:true});}
        else if(action==='flow-template-save-mode'){rememberSave();saveMode=el.dataset.value;renderSave();}
        else if(action==='flow-template-apply')apply();
        return true;
      },
      input(el){if(el.id==='cpFlowTemplateSearch'){query=el.value;selected='';libraryParts();return true;}return false;}
    };
  }
  return {capture,instantiate,upsert,exampleTemplates,seedExamples,create};
});
