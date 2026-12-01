(function(host){
  'use strict';
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=name=>ic(name,'ic sm');
  const agentAvatar=value=>{const identity=host.SproutsDialerModel.agentIdentity(value);return `<span class="ds-agent-avatar" style="--member:${E(identity.color)}" aria-hidden="true">${E(identity.initials)}</span>`;};
  const button=(label,action,primary=false,attrs='')=>`<button type="button" class="btn ${primary?'primary':'ghost'} sm" data-ds="${action}" ${attrs}>${label}</button>`;
  const select=(label,key,value,choices)=>`<label class="ds-field"><span>${label}</span><select data-ds-field="${key}">${choices.map(c=>`<option ${String(c)===String(value)?'selected':''}>${E(c)}</option>`).join('')}</select></label>`;
  const tableHead=(label,glyph,classes='')=>`<th class="${classes}"><span class="hwrap">${icon(glyph)}<span>${E(label.toUpperCase())}</span></span></th>`;
  const input=(label,key,value='',type='text')=>`<label class="ds-field"><span>${label}</span><input type="${type}" data-ds-field="${key}" value="${E(value)}"></label>`;
  let knowledge,root,section='phone',settings,backEntry,query='',dialog,purchase,inventory=[],searching=false,searchRevision=0,chosen='',agentId='',agent,group=0,topic=0,dirty=false,testOpen=false,placeholderDraft={name:'',source:'default',defaultValue:''};
  const countryList=['United States','Canada','United Kingdom','Singapore','Australia','India','Germany','United Arab Emirates'];
  const defaultRules=['United States','Singapore','India','Germany','United Kingdom','All other countries'];
  const inventoryRows=[
    ['+1 (415) 555 0126','San Francisco, CA','California','94105','Voice · SMS · MMS'],['+1 (415) 555 0184','San Francisco, CA','California','94105','Voice · SMS · MMS'],['+1 (628) 555 0111','San Francisco, CA','California','94105','Voice · SMS'],['+1 (510) 555 0173','Oakland, CA','California','94612','Voice · SMS · MMS'],['+1 (213) 555 0149','Los Angeles, CA','California','90012','Voice · SMS · MMS'],['+1 (212) 555 0162','New York, NY','New York','10001','Voice · SMS · MMS'],['+1 (646) 555 0105','New York, NY','New York','10001','Voice · SMS'],['+1 (615) 555 0190','Nashville, TN','Tennessee','37203','Voice · SMS · MMS'],['+1 (512) 555 0138','Austin, TX','Texas','78701','Voice · SMS · MMS'],['+1 (312) 555 0157','Chicago, IL','Illinois','60601','Voice · SMS · MMS'],['+1 (617) 555 0121','Boston, MA','Massachusetts','02108','Voice · SMS · MMS'],['+1 (206) 555 0166','Seattle, WA','Washington','98101','Voice · SMS · MMS']
  ];
  function notice(text){if(typeof toast==='function')toast(text);}
  function back(){if(backEntry?.id)host.SproutsDialerHome.open(backEntry);else home();}
  function home(){host.SproutsDialerHome.showHome();}
  function open(next='phone',targetAgent=''){
    knowledge?.close();knowledge=host.SproutsAgentKnowledge?.create({getAgent:()=>agent,getRoot:()=>root,onChange(dirtyChange=true){if(dirtyChange)markDirty();render();},notify:notice});
    backEntry=host.callStudioEntry?{...host.callStudioEntry}:null;section=next;query='';agentId=targetAgent;agent=null;group=0;topic=0;dirty=false;host.callStudioEntry=null;goModule('dialer');const content=document.getElementById('content');content.innerHTML='<div id="dialer-settings" class="ds"></div>';root=content.firstElementChild;root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('input',onInput);render();
  }
  const canManageRecordingRetention=()=>(host.SproutsDialerHome?.role||'manager')==='manager';
  const canManageNumbers=()=>host.SproutsDialerModel.canManageNumbers(host.SproutsDialerHome?.role||'manager');
  function update(action,payload){if(action==='recording-retention'&&!canManageRecordingRetention()){notice('Only managers can change recording retention.');return false;}if(['buy-number','number-use','release-number'].includes(action)&&!canManageNumbers()){notice('Only managers can manage phone numbers.');return false;}const result=host.SproutsCampaigns.updateDialerSettings(action,payload);if(result.error){notice(result.error);return false;}settings=host.SproutsCampaigns.dialerSettings();return true;}
  function render(){
    if(!root?.isConnected)return;settings=host.SproutsCampaigns.dialerSettings();root.dataset.section=section;
    const title={phone:'Phone numbers',agents:'Voice agents',rules:'Calling rules'}[section];
    const content=section==='phone'?phones():section==='rules'?rules():agents();
    const inAgent=section==='agents'&&agentId&&agent;
    root.innerHTML=`<header class="res-head ds-head"><nav class="crumb ds-breadcrumb" aria-label="Breadcrumb"><button type="button" class="ent">${icon('phone')}Dialer</button><span class="ds-crumb-chevron" aria-hidden="true">${icon('chevR')}</span>${inAgent?`<button type="button" class="qchip" data-ds="agent-list">Voice agents</button><span class="ds-crumb-chevron" aria-hidden="true">${icon('chevR')}</span><span class="qchip" aria-current="page" data-ds-agent-crumb><span class="qtxt">${E(agent.name||'New voice agent')}</span></span>`:`<span class="qchip" aria-current="page"><span class="qtxt">${title}</span></span>`}</nav><span class="ds-fill"></span>${inAgent&&backEntry?.id?button(['autopilot','bdr-autopilot'].includes(backEntry.view)?'Back to summary':'Back to campaign','back'):''}<div class="ds-header-links">${[['agents','Voice agents'],['phone','Phone numbers'],['rules','Calling rules']].filter(([key])=>key!==section).map(([key,label])=>button(label,'section',false,`data-section="${key}"`)).join('')}</div></header><main class="ds-main">${content}</main>`;
  }

  function phones(){
    const manage=canManageNumbers();
    const rows=settings.numbers.filter(n=>[n.number,n.location,n.usedFor,n.agent].join(' ').toLowerCase().includes(query.toLowerCase()));
    const usage=n=>n.usedFor||(n.status==='Connected'?'Autopilot and Live Assist':'Not connected');
    return `<div class="ds-title"><div><h1>Phone numbers</h1><p>${manage?'Manage your calling numbers and choose which mode can use each one.':'View your team’s calling numbers and how each one is assigned.'}</p></div>${manage?button(icon('plus')+' Buy a number','buy',true):''}</div>
      <section class="ds-card ds-phone-card tablecard"><div class="ds-card-head"><h2>Your numbers <small>${settings.numbers.length}</small></h2><span>${settings.numbers.filter(n=>n.status==='Connected').length} connected · ${new Set(settings.numbers.map(n=>n.country)).size} countries</span></div>
      <div class="ds-toolbar"><label class="ds-search">${icon('search')}<input type="search" data-ds-search placeholder="Search a number, city or mode" aria-label="Search phone numbers" value="${E(query)}"></label></div>
      <div class="ds-table-scroll tscroll"><table id="dialerNumbersGrid" class="grid" aria-label="Your phone numbers"><thead><tr>${tableHead('Number','phone','col-company ds-number-col')}${tableHead('Location','mappin')}${tableHead('Used for','users')}${tableHead('Number health','roleShield')}${tableHead('Supports','mic')}${manage?'<th><span class="ds-sr">Actions</span></th>':''}</tr></thead><tbody>${rows.map(n=>`<tr>
        <td class="col-company ds-number-col"><strong class="co-nm">${E(n.number)}</strong><small class="co-dm">Added ${E(n.acquired)}</small></td>
        <td><span>${E(n.location.split(' · ')[0])}</span><small class="co-dm">${E(n.country)}</small></td>
        <td>${manage?`<select aria-label="Used for ${E(n.number)}" data-ds-number-use="${E(n.id)}">${['Autopilot and Live Assist','Autopilot only','Live Assist only','Not connected'].map(value=>`<option ${value===usage(n)?'selected':''}>${value}</option>`).join('')}</select>`:`<span>${E(usage(n))}</span>`}${n.agent?`<small class="co-dm">${E(n.agent)}</small>`:''}</td>
        <td><span class="ds-status" data-ready="${n.status==='Connected'}"><i></i>${n.status==='Connected'?'Healthy':'Not connected'}</span></td><td><span class="ds-capabilities">${E(n.capabilities)}</span></td>${manage?`<td>${button('Release','release',false,`data-id="${E(n.id)}" aria-label="Release ${E(n.number)}"`)}</td>`:''}</tr>`).join('')||`<tr><td colspan="${manage?6:5}" class="ds-empty">No numbers match your search.</td></tr>`}</tbody></table></div>
      <p class="ds-card-note">${manage?'A number set to Not connected stays yours but makes no calls. Your calling rules apply to every number.':'Your manager handles number purchases and assignment changes.'}</p></section>`;
  }
  function rules(){
    const countries=[...new Set([...defaultRules,...settings.calling.countries,...Object.keys(settings.calling.liveRules||{})])];
    const registries={'United States':'US Do Not Call registry',Singapore:'Singapore DNC Registry'};
    return `<div class="ds-title"><div><h1>Calling rules</h1><p>Manage where each mode can call and the lists that apply to your team.</p></div></div><section class="ds-card"><div class="ds-card-head"><h2>${icon('globe')}Where each mode can call</h2>${button(icon('plus')+' Add a country','add-country')}</div><p class="ds-card-note ds-rule-intro">A number counts as in a country if its dialling code or the contact’s location is there.</p><div class="ds-table-scroll"><table aria-label="Calling rules by country"><thead><tr><th>Country</th><th>Autopilot · AI calls</th><th>Live Assist · BDR calls</th><th>Do Not Call register</th><th>Your note</th></tr></thead><tbody>${countries.map(country=>`<tr><td><strong>${E(country)}</strong></td><td><select data-ds-rule="${E(country)}" data-mode="Autopilot" aria-label="Autopilot calls to ${E(country)}">${['Allowed','Not allowed'].map(v=>`<option ${settings.calling.countries.includes(country)===(v==='Allowed')?'selected':''}>${v}</option>`).join('')}</select></td><td><select data-ds-rule="${E(country)}" data-mode="Live Assist" aria-label="Live Assist calls to ${E(country)}">${['Allowed','Not allowed'].map(v=>`<option ${(settings.calling.liveRules?.[country]?.allowed!==false)===(v==='Allowed')?'selected':''}>${v}</option>`).join('')}</select></td><td><span class="ds-registry">${registries[country]?E(registries[country])+'<small>Connected</small>':'Sprouts list only'}</span></td><td><input class="ds-rule-note" data-ds-rule-note="${E(country)}" aria-label="Your note for ${E(country)}" placeholder="Add a note" value="${E(settings.calling.liveRules?.[country]?.note||'')}"></td></tr>`).join('')}</tbody></table></div><p class="ds-card-note">Do Not Call lists apply in both modes, regardless of country settings.</p></section><section class="ds-card"><div class="ds-card-head"><h2>${icon('roleShield')}Sprouts Do Not Call list <small>${settings.calling.blocked.length}</small></h2></div><p class="ds-card-note ds-rule-intro">Contacts on this list are not called in either mode.</p><div class="ds-blocked-list">${settings.calling.blocked.map(b=>`<div><span>${icon(b.type==='Company'?'building':'phone')}</span><div><strong>${E(b.label)}</strong><small>${E(b.reason)}</small></div><small>${E(b.scope)}</small></div>`).join('')}</div><div class="ds-block-form"><label class="ds-field"><span>Add a number</span><input type="tel" data-ds-block placeholder="+1 415 555 0100" aria-label="Add number to Do Not Call list"></label>${button('Add number','block-number')}</div></section><section class="ds-card ds-hours"><h2>${icon('clock')}Calling hours</h2><dl><div><dt>Autopilot</dt><dd>Calls inside the campaign schedule, in each contact’s own time.</dd></div><div><dt>Live Assist</dt><dd>BDRs see the contact’s local time before calling.</dd></div></dl><p>${E(settings.calling.days.join(', '))} · ${E(settings.calling.start)}–${E(settings.calling.end)} · ${E(settings.calling.timezone)}</p></section>${canManageRecordingRetention()?`<section class="ds-card"><div class="ds-card-head"><h2>${icon('clock')}Recording retention</h2></div><div class="ds-agent-fields">${select('Keep recordings for','recording-retention',settings.calling.recordingRetention||'90 days',['30 days','90 days','1 year'])}</div><p class="ds-card-note">Applies to all call recordings across your team.</p></section>`:''}`;
  }
  const agentGroups=[
    {name:'Behavior',icon:'message',description:'What the agent says first, how it behaves and what it is trying to achieve.',fields:[['name','Agent name','input'],['opening','Opening line','textarea'],['onTopic','Keep the agent on topic','switch'],['greeting','Wait for the person to say hello','switch']]},
    {name:'Voice and engine',icon:'mic',description:'Choose the voice, language, and models behind the agent.',fields:[['voice','Voice',['Maya · warm','Arjun · steady','Ava · bright']],['language','Conversation language',['English','Hindi','English + Hindi']],['speed','Speaking speed',['0.95×','1.0×','1.05×','1.1×']],['expressive','Expressive speech','switch'],['ambience','Background ambience',['Off','Office','Call centre']],['ambienceVolume','Background ambience volume','range'],['model','Language model',['Sprouts default','Faster','Most capable']],['temperature','Temperature',['Sprouts default','Lower','Higher']]]},
    {name:'Knowledge',icon:'sources',description:'The sources the agent uses to answer questions.',fields:[['talking','Use company talking points','switch'],['testimonials','Use customer testimonials','switch'],['knowledge','Use connected sources during calls','switch'],['lookup','Look up answers during the call','switch'],['citations','Save the source of each answer','switch']]},
    {name:'Ending and outcomes',icon:'target',description:'How calls end and outcomes are recorded.',fields:[['ending','When should the agent hang up?','textarea'],['silence','End call after silence',['10 s','15 s','20 s','30 s']],['maxLength','Maximum call length',['5 min','8 min','10 min','15 min']]]},
  ];
  const ambienceVolume=value=>Math.max(0,Math.min(36,Number.isFinite(Number(value??18))?Math.round(Number(value??18)):18));
  function ambienceVolumeField(){
    const value=ambienceVolume(agent.ambienceVolume);
    return `<label class="ds-field ds-range-field"><span class="ds-volume-caption"><span>Background ambience volume</span><output data-ds-volume-output aria-hidden="true">${value}</output></span><input type="range" min="0" max="36" step="1" data-ds-field="agent:ambienceVolume" value="${value}" style="--volume-level:${value/36*100}%" aria-label="Background ambience volume" aria-valuetext="${value} of 36"><span class="ds-volume-scale" aria-hidden="true"><span>0</span><span>36</span></span></label>`;
  }
  const endingRules=[
    {id:'caller-stop',label:'Caller asks to stop',text:'End the call if the caller asks to stop or wants to hang up.'},
    {id:'goal-reached',label:'Goal reached',text:'End the call once the goal is reached and the next step is confirmed.'},
    {id:'wrong-person',label:'Wrong person',text:'End the call if you reach the wrong person and they cannot direct you to the right contact.'},
    {id:'no-response',label:'No response',text:'End the call if the person does not respond after a brief check-in.'},
    {id:'voicemail',label:'Hang up on voicemail',text:'End the call when voicemail is detected.'},
    {id:'caller-key',label:'Caller presses a key',text:'End the call when the caller presses a key.'}
  ];
  const endingRuleActive=rule=>String(agent.ending||'').includes(rule.text);
  const endingRuleLabel=rule=>icon(endingRuleActive(rule)?'check':'plus')+E(rule.label);
  function endingField(label){
    return `<div class="ds-ending-instructions"><label class="ds-field"><span>${label}</span><textarea rows="4" data-ds-field="agent:ending">${E(agent.ending)}</textarea></label><div class="ds-ending-quick-add" role="group" aria-label="Quick add hang-up instructions"><span>Quick add</span><div class="ds-ending-chips">${endingRules.map(rule=>`<button type="button" class="btn ghost sm ds-ending-chip" data-ds="toggle-ending-rule" data-ds-ending-rule="${rule.id}" aria-pressed="${endingRuleActive(rule)}">${endingRuleLabel(rule)}</button>`).join('')}</div></div></div>`;
  }
  function refreshEndingChips(){
    root.querySelectorAll?.('[data-ds-ending-rule]').forEach(chip=>{
      const rule=endingRules.find(rule=>rule.id===chip.dataset.dsEndingRule);if(!rule)return;
      chip.setAttribute('aria-pressed',String(endingRuleActive(rule)));chip.innerHTML=endingRuleLabel(rule);
    });
  }
  function toggleEndingRule(id){
    const rule=endingRules.find(rule=>rule.id===id);if(!rule)return;
    let text=String(agent.ending||'');
    if(endingRuleActive(rule)){
      while(text.includes(rule.text)){
        let start=text.indexOf(rule.text),end=start+rule.text.length;
        if(start>0&&text[start-1]===' '&&(end===text.length||text[end]===' '))start--;
        else if(start===0&&text[end]===' ')end++;
        text=text.slice(0,start)+text.slice(end);
      }
      agent.ending=text.trim();
    }else agent.ending=text.trim()+(text.trim()?' ':'')+rule.text;
    markDirty();render();root.querySelector(`[data-ds-ending-rule="${id}"]`)?.focus({preventScroll:true});
  }
  function agentField([key,label,type]){
    const value=agent[key];
    if(key==='ending')return endingField(label);
    if(type==='range')return agent.ambience&&agent.ambience!=='Off'?ambienceVolumeField():'';
    if(Array.isArray(type))return select(label,'agent:'+key,value,type);
    if(type==='switch')return `<label class="ds-toggle"><span>${label}</span><input role="switch" type="checkbox" data-ds-field="agent:${key}" ${value?'checked':''}><i></i></label>`;
    return type==='textarea'?`<label class="ds-field"><span>${label}</span><textarea rows="4" data-ds-field="agent:${key}">${E(value)}</textarea></label>`:input(label,'agent:'+key,value);
  }
  const instructionTopics=['Who the agent is','How it speaks','Its goal','Call flow','Rules to follow','Facts it can use'];
  const instructionIcons=['user','message','target','flow','roleShield','sources'];
  const instructionLabels=['Who the agent is','How it speaks','What it should achieve','How the call should go','Rules to follow','Facts it can use'];
  const placeholderSources=[['default','Fixed default'],['csv','Campaign CSV']];
  function placeholderSource(value,attrs){
    return `<select ${attrs}>${placeholderSources.map(([key,label])=>`<option value="${key}" ${value===key?'selected':''}>${label}</option>`).join('')}</select>`;
  }
  function personalization(){
    return `<section class="ds-card ds-agent-section-card" aria-labelledby="ds-personalization-title"><header><h3 id="ds-personalization-title">${icon('code')}Personalization</h3><p>Use placeholders such as <code>{{customer_name}}</code> in the opening line or instructions. Choose a fixed default or a campaign CSV value. Empty CSV cells use the default. Save draft to keep your changes.</p></header>
      <div class="ds-personalization-body"><div class="ds-placeholder-table" role="table" aria-label="Agent placeholders"><div class="ds-placeholder-head" role="row"><span role="columnheader">Placeholder</span><span role="columnheader">Source</span><span role="columnheader">Default value</span><span role="columnheader" class="ds-sr">Actions</span></div>
      ${agent.personalization.map((row,i)=>`<div class="ds-placeholder-row" role="row"><div role="cell" data-label="Placeholder"><input class="ds-placeholder-name" aria-label="Placeholder ${E(row.name)}" value="${E(row.name)}" readonly></div><div role="cell" data-label="Source">${row.source==='automatic'?'<span class="ds-source-badge">Automatic</span>':placeholderSource(row.source,`data-ds-placeholder-source="${i}" aria-label="Source for ${E(row.name)}"`)}</div><div role="cell" class="ds-placeholder-default" data-label="Default value"><input data-ds-placeholder-default="${i}" aria-label="Default value for ${E(row.name)}" value="${E(row.defaultValue)}" placeholder="${row.source==='automatic'?'No default value':'Default value (optional)'}" ${row.source==='automatic'?'disabled':''}></div><div role="cell" class="ds-placeholder-action">${button(icon('trash'),'remove-placeholder',false,`data-index="${i}" aria-label="Remove ${E(row.name)} placeholder"`)}</div></div>`).join('')}
      </div><div class="ds-placeholder-add"><input class="ds-placeholder-name" data-ds-placeholder-draft="name" aria-label="New placeholder name" placeholder="customer_name" value="${E(placeholderDraft.name)}" autocomplete="off" spellcheck="false">${placeholderSource(placeholderDraft.source,'data-ds-placeholder-draft="source" aria-label="New placeholder source"')}<input data-ds-placeholder-draft="defaultValue" aria-label="New placeholder default value" placeholder="Default value (optional)" value="${E(placeholderDraft.defaultValue)}">${button(icon('plus')+' Add placeholder','add-placeholder',false,placeholderDraft.name.trim()?'':'disabled')}</div></div></section>`;
  }
  function behaviorView(active){
    return `<div class="ds-agent-content ds-behavior"><header class="ds-agent-section-heading"><h2>${active.name}</h2><p>${active.description}</p></header>
      <section class="ds-card ds-agent-test ds-behavior-test" aria-labelledby="ds-published-agent-title"><div><h3 id="ds-published-agent-title">${icon('phone')}Hear the published agent</h3><p>Preview the voice before using it in a campaign.</p></div>${button(icon('phone')+' Test call','test-agent')}${testOpen?'<audio controls src="./studio/audio/call-samantha-followup.wav" preload="none"></audio>':''}</section>
      <section class="ds-card ds-agent-section-card" aria-labelledby="ds-basics-title"><header><h3 id="ds-basics-title">${icon('grid')}Basics</h3></header><div class="ds-agent-fields">${active.fields.filter(([, ,type])=>type!=='switch').map(agentField).join('')}</div></section>
      <section class="ds-card ds-agent-section-card" aria-labelledby="ds-instructions-title"><header><h3 id="ds-instructions-title">${icon('text')}Instructions</h3></header><div class="ds-instructions-body"><div class="ds-topic-tabs" role="tablist" aria-label="Instruction topics">${instructionTopics.map((label,i)=>`<button type="button" id="ds-instruction-tab-${i}" role="tab" aria-selected="${topic===i}" aria-controls="ds-instruction-panel" data-ds-topic="${i}">${icon(instructionIcons[i])}${label}</button>`).join('')}</div><div id="ds-instruction-panel" role="tabpanel" aria-labelledby="ds-instruction-tab-${topic}"><label class="ds-field"><span>${instructionLabels[topic]}</span><textarea rows="6" data-ds-instruction="${topic}">${E(agent.instructions?.[topic]||'')}</textarea></label></div><div class="ds-instruction-settings">${active.fields.filter(([, ,type])=>type==='switch').map(agentField).join('')}</div></div></section>
      ${personalization()}
    </div>`;
  }
  const agentSectionHeading=active=>`<header class="ds-agent-section-heading"><h2>${active.name}</h2><p>${active.description}</p></header>`;
  function agentCard(title,glyph,body,id){return `<section class="ds-card ds-agent-section-card" aria-labelledby="${id}"><header><h3 id="${id}">${icon(glyph)}${title}</h3></header><div class="ds-agent-fields">${body}</div></section>`;}
  const outcomeIcon=value=>({'meeting booked':'calendar-days','interested, follow up':'handshake','interested':'handshake','call back later':'clock','callback later':'clock','not interested':'phone-off','wrong person':'circle-user-round','do not call again':'flag'})[String(value||'').trim().toLowerCase()]||'tag';
  function outcomesFields(){return `<div class="ds-outcome-fields">${(agent.outcomes||[]).map((value,i)=>`<label><span class="ds-outcome-input"><i class="ds-outcome-icon" data-ds-outcome-icon aria-hidden="true" style="--outcome-icon:url('./studio/icons/${outcomeIcon(value)}.svg')"></i><input data-ds-outcome="${i}" value="${E(value)}" aria-label="Call outcome ${i+1}"></span><button class="btn ghost sm" type="button" data-ds="remove-outcome" data-index="${i}" aria-label="Remove ${E(value)}">${icon('x')}</button></label>`).join('')}${button(icon('plus')+' Add outcome','add-outcome')}<p>Call not answered, Voicemail, Phone menu and No clear outcome are detected automatically.</p></div>`;}
  function agentSectionView(active){
    if(group===2&&knowledge)return knowledge.view();
    const layouts={
      1:[['Voice','mic',['voice','language','speed','expressive']],['Engine','chip',['model','temperature','ambience','ambienceVolume']]],
      2:[['Sources','sources',['talking','testimonials','knowledge']],['Answers','help',['lookup','citations']]],
      3:[['Ending','phone',['ending','silence','maxLength']],['Outcomes','target',[]]]
    };
    const cards=layouts[group].map(([title,glyph,keys],index)=>agentCard(title,glyph,group===3&&index===1?outcomesFields():keys.map(key=>active.fields.find(field=>field[0]===key)).map(agentField).join(''),`ds-agent-section-${group}-${index}`)).join('');
    return `<div class="ds-agent-content">${agentSectionHeading(active)}${cards}</div>`;
  }
  function agents(){
    if(!agentId)return `<div class="ds-title"><div><h1>Voice agents</h1><p>Configure the agents your campaigns use for Autopilot calls.</p></div>${button(icon('plus')+' New agent','new-agent',true)}</div><section class="ds-card"><table aria-label="Voice agents"><thead><tr><th>Agent</th><th>Voice</th><th>Language</th><th>Status</th><th></th></tr></thead><tbody>${settings.agents.map(a=>`<tr><td><div class="ds-agent-name">${agentAvatar(a)}<div><strong>${E(a.name)}</strong><small>${a.published?'Published v'+a.version:'Draft'}${a.draft?' · Unsaved draft changes':''}</small></div></div></td><td>${E(a.voice||a.draft?.voice||'Maya · warm')}</td><td>${E(a.language||a.draft?.language||'English')}</td><td><span class="ds-status" data-ready="${a.published}">${a.published?'Published':'Draft'}</span></td><td>${button('Edit agent '+icon('arrowR'),'edit-agent',false,`data-id="${E(a.id)}"`)}</td></tr>`).join('')}</tbody></table></section>`;
    if(!agent){const base=settings.agents.find(a=>a.id===agentId);agent=structuredClone(base?.draft||base);placeholderDraft={name:'',source:'default',defaultValue:''};}
    if(!agent)return '';
    agent.personalization??=host.SproutsDialerModel.defaultPersonalization();
    agent.ambienceVolume=ambienceVolume(agent.ambienceVolume);
    const base=settings.agents.find(a=>a.id===agentId),version=base?.version||0,active=agentGroups[group];
    const form=group===0?behaviorView(active):agentSectionView(active);
    return `<div class="ds-title ds-agent-title"><div><h1>${E(agent.name||'New voice agent')}</h1><p>${version?'Published v'+version:'New agent'}${dirty?' · Draft changes':''}</p></div><div class="ds-agent-save">${button('Save draft','save-agent',false,dirty?'':'disabled')}${button('Publish v'+(version+1),'publish-agent',true,dirty||base?.draft||!base?.published?'':'disabled')}</div></div><div class="ds-agent-layout"><aside class="ds-agent-nav"><h2>Settings</h2>${agentGroups.map((g,i)=>`<button type="button" data-ds-group="${i}" aria-current="${i===group?'page':'false'}">${icon(g.icon==='headphones'?'mic':g.icon)}${g.name}${icon('chevR')}</button>`).join('')}</aside>${form}</div>`;
  }
  function addPlaceholder(){
    const name=placeholderDraft.name.trim();
    if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)){notice('Use letters, numbers and underscores for the placeholder name.');return;}
    if(agent.personalization.some(row=>row.name.toLowerCase()===name.toLowerCase())){notice('This placeholder already exists.');return;}
    if(agent.personalization.length>=30){notice('You can add up to 30 placeholders.');return;}
    agent.personalization.push({...placeholderDraft,name});placeholderDraft={name:'',source:'default',defaultValue:''};markDirty();render();root.querySelector('[data-ds-placeholder-draft="name"]')?.focus({preventScroll:true});
  }
  function placeholderInput(el){
    if(el.dataset.dsPlaceholderDraft!==undefined){placeholderDraft[el.dataset.dsPlaceholderDraft]=el.value;root.querySelector('[data-ds="add-placeholder"]')?.toggleAttribute('disabled',!placeholderDraft.name.trim());return true;}
    if(el.dataset.dsPlaceholderDefault!==undefined){const row=agent.personalization[Number(el.dataset.dsPlaceholderDefault)];if(row&&row.source!=='automatic'){row.defaultValue=el.value;markDirty();}return true;}
    if(el.dataset.dsPlaceholderSource!==undefined){const row=agent.personalization[Number(el.dataset.dsPlaceholderSource)];if(row&&row.source!=='automatic'){row.source=el.value;markDirty();}return true;}
    return false;
  }
  function markDirty(){dirty=true;const crumb=root.querySelector('[data-ds-agent-crumb] .qtxt');if(crumb)crumb.textContent=agent.name||'New voice agent';root.querySelector('[data-ds="save-agent"]')?.removeAttribute('disabled');root.querySelector('[data-ds="publish-agent"]')?.removeAttribute('disabled');}
  function makePurchase(){if(!canManageNumbers())return;purchase={country:'United States',type:'Local',state:'Any state',city:'',area:'',contains:'',sms:false,mms:false,zip:'',miles:'',near:'',rate:'',lata:'',noAddress:false,beta:false,use:'Autopilot and Live Assist'};inventory=[];chosen='';searching=false;searchRevision++;dialog=document.createElement('dialog');dialog.className='ds ds-dialog';dialog.setAttribute('aria-labelledby','ds-buy-title');document.body.append(dialog);renderPurchase();dialog.addEventListener('click',purchaseClick);dialog.addEventListener('input',purchaseChange);dialog.addEventListener('change',purchaseChange);const opened=dialog;opened.addEventListener('close',()=>{opened.remove();if(dialog===opened)dialog=null;},{once:true});opened.showModal();}
  function renderPurchase(){
    const selected=inventory.find(n=>n.number===chosen);
    const inventoryScroll=dialog.querySelector('.ds-inventory-scroll')?.scrollTop||0;
    const bodyScroll=dialog.querySelector('.ds-purchase-body')?.scrollTop||0;
    dialog.innerHTML=`<header><div><h2 id="ds-buy-title">Buy a number</h2><p>Choose a country and find the right number for your team.</p></div>${button(icon('x'),'purchase-close',false,'aria-label="Close number purchase"')}</header><div class="ds-purchase-body"><section class="ds-purchase-filters"><h3>Where and what kind</h3><div class="ds-form-grid">${select('Country','country',purchase.country,countryList.slice(0,5))}${select('Number type','type',purchase.type,['Local','Toll-free'])}${purchase.country==='United States'?select('State','state',purchase.state,['Any state','California','Illinois','Massachusetts','New York','Tennessee','Texas','Washington']):''}${input('City','city',purchase.city)}${input('Area code','area',purchase.area)}${input('Number contains','contains',purchase.contains)}</div><fieldset class="ds-cap-filter"><legend>Must support</legend><label><input type="checkbox" checked disabled>Voice</label><label><input type="checkbox" data-ds-field="sms" ${purchase.sms?'checked':''}>SMS</label><label><input type="checkbox" data-ds-field="mms" ${purchase.mms?'checked':''}>MMS</label></fieldset><details class="ds-advanced"><summary>Advanced filters ${icon('chevD')}</summary><div class="ds-form-grid">${input('Postal code','zip',purchase.zip)}${input('Within, miles','miles',purchase.miles,'number')}${input('Near this phone number','near',purchase.near)}${input('Rate center','rate',purchase.rate)}${input('LATA','lata',purchase.lata)}</div><label><input type="checkbox" data-ds-field="noAddress" ${purchase.noAddress?'checked':''}>Only numbers that need no address</label><label><input type="checkbox" data-ds-field="beta" ${purchase.beta?'checked':''}>Include beta numbers</label></details><div class="ds-purchase-search">${button(icon('search')+(searching?' Searching…':' Search numbers'),'purchase-search',true,searching?'disabled':'')}${button('Reset','purchase-reset')}</div></section><section class="ds-inventory"><h3>Available numbers <small>${inventory.length||''}</small></h3>${searching?'<div class="ds-purchase-empty"><span class="ds-spinner"></span><strong>Searching available numbers…</strong></div>':inventory.length?`<div class="ds-inventory-scroll tablecard tscroll" role="radiogroup" aria-label="Available phone numbers"><table id="dialerNumberInventory" class="grid" data-column-dnd="off" aria-label="Available numbers"><thead><tr>${tableHead('Number','phone','col-company ds-number-col')}${tableHead('Location','mappin')}${tableHead('Supports','mic')}</tr></thead><tbody>${inventory.map(n=>`<tr class="${chosen===n.number?'sel':''}" data-ds-inventory-row="${E(n.number)}"><td class="col-company ds-number-col"><label class="ds-inventory-option"><input type="radio" name="phone-inventory" data-ds-choose value="${E(n.number)}" aria-label="Select ${E(n.number)}" ${chosen===n.number?'checked':''}><strong class="co-nm">${E(n.number)}</strong></label></td><td><span>${E(n.location)}</span><small class="co-dm">No address needed</small></td><td><span class="ds-capabilities">${E(n.capabilities)}</span></td></tr>`).join('')}</tbody></table></div>`:`<div class="ds-purchase-empty">${icon('search')}<strong>${purchase.searched?'No numbers match these filters':'Find a number for your team'}</strong><p>${purchase.searched?'Try another city, area code or number type.':'Set your filters, then search available numbers.'}</p></div>`}</section></div><footer><div><strong>${selected?E(selected.number):'Select a number to continue'}</strong><small>${selected?E(selected.location):'You can change how the number is used later.'}</small></div>${select('Use it for','use',purchase.use,['Autopilot and Live Assist','Autopilot only','Live Assist only','Decide later'])}${button('Cancel','purchase-close')}${button('Buy this number','purchase-buy',true,!selected?'disabled':'')}</footer>`;
    dialog.querySelector('.ds-purchase-body').scrollTop=bodyScroll;
    const results=dialog.querySelector('.ds-inventory-scroll');if(results)results.scrollTop=inventoryScroll;
  }
  function purchaseChange(e){
    const field=e.target,key=field.dataset.dsField;
    if(field.matches('[data-ds-choose]')){chosen=field.value;renderPurchase();dialog.querySelector('[data-ds-choose]:checked')?.focus({preventScroll:true});return;}
    if(!key)return;
    purchase[key]=field.type==='checkbox'?field.checked:field.value;
    if(key==='use')return;
    const refresh=inventory.length||purchase.searched||searching||key==='country'||key==='type';
    inventory=[];chosen='';searching=false;purchase.searched=false;searchRevision++;
    if(key==='country'||key==='type')purchase.state='Any state';
    if(refresh){
      const start=field.selectionStart,end=field.selectionEnd;
      renderPurchase();
      requestAnimationFrame(()=>{const next=dialog?.querySelector(`[data-ds-field="${key}"]`);if(next?.matches('input:not([type=checkbox])')){next.focus({preventScroll:true});if(start!==null)next.setSelectionRange(start,end);}});
    }
  }
  function searchInventory(){
    searching=true;chosen='';renderPurchase();const ownerDialog=dialog,revision=++searchRevision;
    setTimeout(()=>{if(!ownerDialog?.isConnected||ownerDialog!==dialog||revision!==searchRevision)return;
      const other={Canada:[['+1 (416) 555 0136','Toronto, ON'],['+1 (604) 555 0178','Vancouver, BC']],'United Kingdom':[['+44 20 7946 0128','London'],['+44 161 496 0141','Manchester']],Singapore:[['+65 6011 2268','Singapore'],['+65 6011 2283','Singapore']],Australia:[['+61 2 5550 0128','Sydney'],['+61 3 5550 0147','Melbourne']]};
      let pool=purchase.country==='United States'?inventoryRows.map(([number,location,state,zip,capabilities])=>({number,location,state,zip,capabilities,country:purchase.country})):(other[purchase.country]||[]).map(([number,location])=>({number,location,country:purchase.country,capabilities:'Voice · SMS',state:'',zip:''}));
      if(purchase.type==='Toll-free')pool=[1,2,3].map((n,i)=>({number:(purchase.country==='United Kingdom'?'+44 800':purchase.country==='Australia'?'+61 1800':purchase.country==='Singapore'?'+65 800':'+1 (800)')+' 555 01'+(27+i),location:'Toll-free',country:purchase.country,state:'',zip:'',capabilities:'Voice · SMS'}));
      inventory=pool.filter(n=>(purchase.state==='Any state'||n.state===purchase.state)&&(!purchase.city||n.location.toLowerCase().includes(purchase.city.toLowerCase()))&&(!purchase.area||n.number.replace(/\D/g,'').includes(purchase.area.replace(/\D/g,'')))&&(!purchase.contains||n.number.replace(/\D/g,'').includes(purchase.contains.replace(/\D/g,'')))&&(!purchase.zip||n.zip===purchase.zip)&&(!purchase.sms||n.capabilities.includes('SMS'))&&(!purchase.mms||n.capabilities.includes('MMS'))&&!settings.numbers.some(owned=>owned.number.replace(/\D/g,'')===n.number.replace(/\D/g,'')));
      searching=false;purchase.searched=true;renderPurchase();
    },450);
  }
  function purchaseClick(e){const row=e.target.closest('[data-ds-inventory-row]');if(row&&!e.target.closest('label,input,button')){chosen=row.dataset.dsInventoryRow;renderPurchase();dialog.querySelector('[data-ds-choose]:checked')?.focus({preventScroll:true});return;}const action=e.target.closest('[data-ds]')?.dataset.ds;if(action==='purchase-close'){dialog.close();return;}if(action==='purchase-search'){searchInventory();return;}if(action==='purchase-reset'){dialog.close();makePurchase();return;}if(action==='purchase-buy'){const chosenNumber=inventory.find(n=>n.number===chosen);if(chosenNumber&&update('buy-number',{...chosenNumber,usedFor:purchase.use})){dialog.close();render();notice('Phone number added to your calling numbers.');}}}
  function confirmRelease(id){if(!canManageNumbers())return;const number=settings.numbers.find(n=>n.id===id);if(!number)return;const modal=document.createElement('dialog');modal.className='ds ds-confirm';modal.setAttribute('aria-labelledby','ds-release-title');modal.innerHTML=`<h2 id="ds-release-title">Release ${E(number.number)}?</h2><p>The number will be removed from your calling numbers and will no longer be available for calls.</p><footer><button type="button" class="btn ghost sm" data-release-cancel>Cancel</button><button type="button" class="btn ghost sm" data-release-confirm>Release number</button></footer>`;document.body.append(modal);modal.addEventListener('close',()=>modal.remove(),{once:true});modal.querySelector('[data-release-cancel]').onclick=()=>modal.close();modal.querySelector('[data-release-confirm]').onclick=()=>{if(update('release-number',{id})){modal.close();render();notice('Phone number released.');}};modal.showModal();}
  function click(event){
    const target=event.target.closest('button');if(!target||target.disabled)return;
    if(knowledge?.click(target))return;
    if(target.hasAttribute('data-ds-group')){group=Number(target.dataset.dsGroup);render();return;}
    if(target.hasAttribute('data-ds-topic')){topic=Number(target.dataset.dsTopic);render();return;}
    switch(target.dataset.ds){
      case 'back':back();break;
      case 'section':section=target.dataset.section;query='';agentId='';agent=null;group=0;topic=0;dirty=false;render();break;
      case 'buy':makePurchase();break;
      case 'release':confirmRelease(target.dataset.id);break;
      case 'add-country':{const modal=document.createElement('dialog');modal.className='ds ds-confirm';modal.innerHTML='<h2>Add a country</h2>'+select('Country','country','Canada',countryList)+'<footer><button class="btn ghost sm" type="button" data-cancel>Cancel</button><button class="btn primary sm" type="button" data-add>Add country</button></footer>';document.body.append(modal);modal.querySelector('[data-cancel]').onclick=()=>modal.close();modal.querySelector('[data-add]').onclick=()=>{update('rule',{country:modal.querySelector('select').value,mode:'Live Assist',allowed:true});modal.close();render();};modal.addEventListener('close',()=>modal.remove(),{once:true});modal.showModal();break;}
      case 'block-number':{const input=root.querySelector('[data-ds-block]');if(update('block-number',{number:input.value})){render();notice('Number added to the Do Not Call list.');}break;}
      case 'edit-agent':agentId=target.dataset.id;agent=null;group=0;topic=0;dirty=false;testOpen=false;render();break;
      case 'new-agent':agent={...SproutsDialerModel.defaultAgents()[0],id:'agent-'+Date.now().toString(36),name:'',published:false,version:0};placeholderDraft={name:'',source:'default',defaultValue:''};agentId=agent.id;group=0;topic=0;dirty=true;render();root.querySelector('[data-ds-field="agent:name"]')?.focus();break;
      case 'agent-list':agentId='';agent=null;dirty=false;group=0;topic=0;render();break;
      case 'save-agent':if(update('agent-draft',agent)){dirty=false;render();notice('Agent draft saved.');}break;
      case 'publish-agent':if(!agent.name.trim()||agent.instructions.some(text=>!text.trim())){notice('Add an agent name and complete its instructions.');break;}if(update('agent-publish',agent)){agent=null;dirty=false;render();notice('Voice agent published.');}break;
      case 'test-agent':testOpen=!testOpen;render();break;
      case 'toggle-ending-rule':toggleEndingRule(target.dataset.dsEndingRule);break;
      case 'add-placeholder':addPlaceholder();break;
      case 'remove-placeholder':agent.personalization.splice(Number(target.dataset.index),1);markDirty();render();break;
      case 'add-outcome':agent.outcomes.push('');markDirty();render();root.querySelector(`[data-ds-outcome="${agent.outcomes.length-1}"]`)?.focus();break;
      case 'remove-outcome':agent.outcomes.splice(Number(target.dataset.index),1);markDirty();render();break;
    }
  }
  function updateAgentField(el,redraw=false){
    const key=el.dataset.dsField;if(!key?.startsWith('agent:'))return;
    const field=key.slice(6);agent[field]=el.type==='checkbox'?el.checked:el.type==='range'?ambienceVolume(el.value):el.value;
    if(field==='ending')refreshEndingChips();
    if(field==='ambienceVolume'){
      const output=root.querySelector('[data-ds-volume-output]');if(output)output.textContent=agent[field];
      el.style?.setProperty('--volume-level',agent[field]/36*100+'%');el.setAttribute?.('aria-valuetext',agent[field]+' of 36');
    }
    markDirty();if(redraw&&field==='ambience')render();
  }
  function change(e){const el=e.target;if(placeholderInput(el))return;
    if(el.matches('[data-ds-number-use]')){if(update('number-use',{id:el.dataset.dsNumberUse,value:el.value}))notice('Number usage saved.');return;}
    if(el.matches('[data-ds-rule]')){update('rule',{country:el.dataset.dsRule,mode:el.dataset.mode,allowed:el.value==='Allowed'});return;}
    if(el.matches('[data-ds-rule-note]')){update('rule',{country:el.dataset.dsRuleNote,note:el.value});return;}
    const key=el.dataset.dsField;if(key==='recording-retention'){if(update('recording-retention',{value:el.value}))notice('Recording retention saved.');return;}updateAgentField(el,true);
  }
  function onInput(e){const el=e.target;if(knowledge?.search(el)||placeholderInput(el))return;
    if(el.matches('[data-ds-search]')){query=el.value;render();const input=root.querySelector('[data-ds-search]');input.focus();input.setSelectionRange(query.length,query.length);return;}
    if(el.hasAttribute('data-ds-instruction')){agent.instructions[Number(el.dataset.dsInstruction)]=el.value;markDirty();return;}
    if(el.hasAttribute('data-ds-outcome')){agent.outcomes[Number(el.dataset.dsOutcome)]=el.value;el.closest?.('.ds-outcome-input')?.querySelector('[data-ds-outcome-icon]')?.style.setProperty('--outcome-icon',`url('./studio/icons/${outcomeIcon(el.value)}.svg')`);markDirty();return;}
    updateAgentField(el);
  }
  host.SproutsDialerSettings={open,home,openAgent(id){open('agents',id);}};
})(window);
