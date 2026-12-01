/* Shared inline field mapping for record-capable team connectors. */
window.SproutsSharedFieldMapping=(()=>{
  const C=window.SproutsConnectorCapabilities;
  const E=value=>typeof esc==='function'?esc(String(value??'')):String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const I=(name,size='ic sm')=>typeof ic==='function'?ic(name,size):'';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const keyOf=value=>String(value||'').trim().toLowerCase();
  const normalizeValues=value=>Array.isArray(value)?value.map(pair=>typeof pair==='string'?{from:pair,to:pair}:{from:String(pair.from??''),to:String(pair.to??'')}):value&&typeof value==='object'?Object.entries(value).map(([from,to])=>({from:String(from),to:String(to??'')})):[];
  const uniqueValues=values=>{const seen=new Set();return values.filter(value=>{const key=keyOf(value);if(!key||seen.has(key))return false;seen.add(key);return true;});};
  const id=()=>`field-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  const typeOf=name=>/email/i.test(name)?'Email':/url|website|linkedin/i.test(name)?'URL':/date|time|at$/i.test(name)?'Date':/amount|revenue|count|number|employees|score/i.test(name)?'Number':/seniority|department|stage/i.test(name)?'Picklist':'Text';
  const engagementCatalog={
    salesloft:{Accounts:['Account name','Website','Industry','Annual revenue','Employee count','Stage','Owner'],Contacts:['Email address','First name','Last name','Phone','Title','Seniority','Department','Person score','LinkedIn URL','Owner']},
    outreach:{Accounts:['Account name','Website','Industry','Annual revenue','Employee count','Stage','Owner'],Contacts:['Email','First name','Last name','Phone','Title','Seniority','Department','Prospect score','LinkedIn URL','Owner']}
  };
  const directionKeys=['inbound','outbound'];
  let context=null,object='Accounts',filter='',unmappedOnly=false,addOpen=false,addName='',addType='Text',addProvider='',addAI=false,undoState=null,keyboardFocus=false;
  if(typeof document!=='undefined'){
    document.addEventListener('pointerdown',()=>setKeyboardFocus(false),true);
    document.addEventListener('keydown',event=>{
      if(['Tab','Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(event.key))setKeyboardFocus(true);
    },true);
    window.addEventListener?.('keydown',event=>{
      if(event.key!=='Escape'||!event.target?.closest?.('.cn-sfm-row-settings')||document.querySelector('#popRoot .pop:not(.sm-exiting) .s04-options'))return;
      event.preventDefault();
      event.stopPropagation();
      setKeyboardFocus(true);
      if(context?.valueRow&&event.target.closest('.cn-sfm-inline-editor'))closeValues();
      else if(context?.settingsRow)toggleSettings(context.settingsRow);
    },true);
  }

  function setKeyboardFocus(value){
    keyboardFocus=value;
    const section=root()?.querySelector?.('.cn-sfm');
    if(section) section.dataset.keyboardFocus=String(value);
  }

  function directions(target){
    const s=target.syncScenario;
    if(s)return directionKeys.filter(side=>!!s[side]);
    const value=target.direction;
    return value==='Two-way sync'?directionKeys:value==='Export to CRM'?['outbound']:['inbound'];
  }
  const isSalesforce=target=>target.id==='salesforce';
  const salesforceRoutes={
    Inbound:['inbound'],
    Outbound:['outbound'],
    Bidirectional:['inbound','outbound']
  };
  function allowedDirections(target,row,name){
    const entity=isSalesforce(target)&&(target.syncScenario?.entities?.[name]||
      (['Call','Meeting','Task','Email'].includes(name)?target.syncScenario?.entities?.Activities:null));
    return directions(target).filter(side=>!(row.ai&&side==='inbound')&&(!entity||entity[side]?.enabled!==false));
  }
  function effectiveDirections(row,target,name){
    if(!row.providerField)return [];
    const allowed=allowedDirections(target,row,name);
    if(row.directions===null)return allowed;
    return Array.isArray(row.directions)?allowed.filter(side=>row.directions.includes(side)):[];
  }
  function objectsFor(target){
    const category=target.category||'';
    const core=['CRM & sales','Sales engagement'].includes(category)?['Accounts','Contacts']:[];
    const configured=target.syncScenario?.entities&&Object.keys(target.syncScenario.entities).length
      ?Object.entries(target.syncScenario.entities).filter(([name,entry])=>target.syncScenario.inbound&&entry.inbound?.enabled||target.syncScenario.outbound&&entry.outbound?.enabled).map(([name])=>name)
      :target.objects||[];
    const expanded=configured.flatMap(name=>name==='Prospects'&&core.includes('Contacts')?['Contacts']:name==='Activities'&&target.syncScenario?.outbound
      ?Object.entries(target.syncScenario.activityTypes||{}).filter(([,on])=>on).map(([type])=>type).concat(Object.values(target.syncScenario.activityTypes||{}).some(Boolean)?[]:['Activities'])
      :[name]);
    return [...new Set([...core,...expanded])].filter(name=>C.mappingFor(name).length||name==='Accounts'||name==='Contacts');
  }
  function legacyRows(target,name){
    const regular=target.mappingsByObject?.[name]||(name==='Accounts'?target.mappings:null)||C.mappingFor(name);
    const engagement=target.engagementMappings?.fields?.[name];
    if(Array.isArray(engagement)&&engagement.length)return engagement.map(row=>({source:row.toolField||'',target:row.sproutsField||'',custom:!!row.custom,sproutsType:row.sproutsType,providerType:row.toolType,required:!!row.required,ai:!!row.ai,directions:row.directions,conflict:row.conflict,overwrite:row.overwrite,values:row.values,valueSide:'sprouts-to-provider'}));
    return Array.isArray(regular)?regular:[];
  }
  function initialRows(target,name,inheritDefaults){
    const legacy=legacyRows(target,name).filter(row=>row.target&&row.target!=='Skip field');
    const suggested=C.targetsFor(name).filter(value=>value!=='Skip field');
    const fieldNames=[];for(const value of [...legacy.map(row=>row.target),...suggested])if(!fieldNames.some(existing=>keyOf(existing)===keyOf(value)))fieldNames.push(value);
    return fieldNames.map(sproutsField=>{
      const source=legacy.find(row=>keyOf(row.target)===keyOf(sproutsField));
      const rule=target.fieldRules?.[`${name}:${source?.source}`]||{};
      const raw=Array.isArray(rule.directions)?rule.directions:rule.direction?[rule.direction]:inheritDefaults?null:source?.directions;
      const stored=Array.isArray(raw)?raw.map(value=>value==='CRM to Sprouts'||value==='inbound'?'inbound':'outbound'):null;
      const selected=source?stored??null:[];
      return {id:id(),sproutsField,providerField:source?.source||'',sproutsType:source?.sproutsType||typeOf(sproutsField),providerType:source?.providerType||typeOf(source?.source||sproutsField),required:!!source?.required,custom:!!source?.custom,ai:!!source?.ai,directions:selected,conflict:rule.conflict||source?.conflict||(source?.overwrite==='Always overwrite'?'Always':'Blank in CRM'),values:normalizeValues(rule.values||source?.values),valueSide:source?.valueSide||'provider-to-sprouts'};
    });
  }
  function ensure(target,{inheritDefaults=false}={}){
    if(!target.fieldMappings||target.fieldMappings.version!==1){
      target.fieldMappings={version:1,objects:{},fetchedAt:Date.now()-2*60*60*1000,newFields:{}};
    }
    for(const name of objectsFor(target))if(!target.fieldMappings.objects[name])target.fieldMappings.objects[name]=initialRows(target,name,inheritDefaults);
    if(!object||!objectsFor(target).includes(object))object=objectsFor(target)[0]||'Accounts';
    return target.fieldMappings;
  }
  function providerFields(target,name){
    const rows=ensure(target).objects[name]||[];
    const fromLegacy=legacyRows(target,name).map(row=>row.source);
    const extra=target.fieldMappings.newFields?.[name]||[];
    return uniqueValues([...C.mappingFor(name).map(row=>row.source),...(engagementCatalog[target.id]?.[name]||[]),...fromLegacy,...rows.map(row=>row.providerField),...extra]);
  }
  function providerFieldOwner(target,name,value,excludedId){
    if(!isSalesforce(target)||!value)return null;
    return (ensure(target).objects[name]||[]).find(row=>row.id!==excludedId&&keyOf(row.providerField)===keyOf(value));
  }
  function providerFieldDetails(target,name,options,excludedId){
    if(!isSalesforce(target))return {};
    const owners=new Map();
    for(const row of ensure(target).objects[name]||[]){
      const key=keyOf(row.providerField);
      if(row.id!==excludedId&&key&&!owners.has(key))owners.set(key,row.sproutsField);
    }
    return Object.fromEntries(options.flatMap(value=>{
      const owner=owners.get(keyOf(value));
      return owner?[[value,{disabled:true,description:`Mapped to ${owner}`}]]:[];
    }));
  }
  function notify(edited=true){context?.onChange?.({edited});}
  function root(){
    if(context?.hideHeading)return document.querySelector('.cn-wizard-content [data-cn-shared-field-mapping]');
    return document.querySelector('[data-cn-shared-field-mapping]');
  }
  const fieldId=id=>context?.hideHeading&&isSalesforce(context.target)?'wizard-'+id:id;
  function fieldElement(id){return root()?.querySelector('#'+CSS.escape(fieldId(id)));}
  function refresh(focusId,changed=true,edited=changed){
    const node=root();if(!node||!context)return;
    node.innerHTML=markup(context.target,context.editable);
    if(focusId&&keyboardFocus)requestAnimationFrame(()=>{
      if(root()===node)fieldElement(focusId)?.focus({preventScroll:true});
    });
    if(changed)notify(edited);
  }
  function rowFor(rowId){return ensure(context.target).objects[object]?.find(row=>row.id===rowId);}
  const action=(name,args='')=>`SproutsSharedFieldMapping.${name}(${args})`;
  const selector=(label,value,fn,disabled=false,buttonId='')=>`<button type="button" ${buttonId?`id="${E(fieldId(buttonId))}"`:''} class="btn ghost sm s04-select-compact cn-sfm-select" aria-label="${E(label)}" aria-haspopup="menu" ${disabled?'disabled':''} onclick="${fn}"><span>${E(value||'Choose field')}</span>${I('chevD','ic xs')}</button>`;
  function directionInfo(target, side){
    return side==='inbound'
      ?{label:isSalesforce(target)?'Inbound':'Import',from:target.name,to:'Sprouts'}
      :{label:isSalesforce(target)?'Outbound':'Export',from:'Sprouts',to:target.name};
  }
  function directionControl(target, row, side, checked, disabled){
    const {label,from,to}=directionInfo(target,side);
    const id=`cn-sfm-direction-${row.id}-${side}`;
    const onClick=action('toggleDirection',`${E(JSON.stringify(row.id))},'${side}'`);
    return `<button type="button" id="${E(fieldId(id))}" class="cn-sfm-direction-choice" role="checkbox"
      aria-label="${E(`${label} ${row.sproutsField} from ${from} to ${to}`)}" aria-checked="${checked}" ${disabled?'disabled':''} onclick="${onClick}">
      <span class="cn-sfm-check cbox ${checked?'on':''}" aria-hidden="true">${checked?I('check','ic xs'):''}</span><span>${label}<small>${E(from)} to ${E(to)}</small></span>
    </button>`;
  }
  function directionKey(target, selected){
    const entries=selected.map(side=>{
      const {label,from,to}=directionInfo(target,side);
      return `<span><strong>${label}</strong><span>${E(from)} to ${E(to)}</span></span>`;
    });
    return entries.join('');
  }
  const salesforceRouteDetails={
    Inbound:{description:'Salesforce → Sprouts'},
    Outbound:{description:'Sprouts → Salesforce'},
    Bidirectional:{description:'Salesforce ↔ Sprouts'}
  };
  function salesforceRouteName(sides){
    return sides.length===2?'Bidirectional':sides[0]==='inbound'?'Inbound':sides[0]==='outbound'?'Outbound':'Not synced';
  }
  function fieldSelector(target,row,editable,rowId){
    const control=selector(`${target.name} field for ${row.sproutsField}`,row.providerField,
      action('chooseProvider',`event,${rowId}`),!editable,`cn-sfm-provider-${row.id}`);
    if(!isSalesforce(target)||!editable||!row.providerField)return control;
    return `<div class="cn-mapping-choice">${control}<button type="button" class="btn ghost sm cn-mapping-clear" aria-label="Clear mapping for ${E(row.sproutsField)}" title="Clear mapping" onclick="${action('remove',rowId)}">${I('x','ic xs')}</button></div>`;
  }
  function salesforceRouteControl(target,name,row,editable,effective,rowId){
    if(!row.providerField)return '<span class="pill md">Unmapped</span>';
    const current=salesforceRouteName(effective);
    if(!editable||!allowedDirections(target,row,name).length)return `<span class="cn-sfm-route" title="${E(salesforceRouteDetails[current]?.description||'')}">${current}</span>`;
    return selector(`Sync direction for ${row.sproutsField}: ${current}`,current,
      action('chooseDirection',`event,${rowId}`),false,`cn-sfm-route-${row.id}`);
  }
  function rowMarkup(target,name,row,editable){
    const mapped=!!row.providerField,effective=effectiveDirections(row,target,name),synced=effective.length>0;
    const expanded=context?.settingsRow===row.id;
    const route=effective.length===2?'Import + export':effective[0]==='inbound'?'Import only':'Export only';
    const routeDescription=effective.map(side=>{
      const {from,to}=directionInfo(target,side);
      return `${from} to ${to}`;
    }).join(' and ');
    const rowId=E(JSON.stringify(row.id));
    const status=isSalesforce(target)?salesforceRouteControl(target,name,row,editable,effective,rowId):synced
      ?`<span class="cn-sfm-route" title="${E(routeDescription)}">${E(route)}</span>`
      :`<span class="pill ${mapped?'md':''}">${mapped?'Not synced':'Unmapped'}</span>`;
    return `<div class="cn-sfm-row ${!synced?'is-muted':''}${isSalesforce(target)&&!mapped?' is-unmapped':''} ${expanded?'is-expanded':''}" data-row-id="${E(row.id)}" role="row">
      <div class="cn-sfm-source" role="cell" data-label="Sprouts field"><strong>${E(row.sproutsField)}</strong><small>${E(row.sproutsType)}${row.required?' · Required':''}${row.ai?' · AI':''}</small></div>
      <div class="cn-sfm-provider" role="cell" data-label="${E(target.name)} field">${fieldSelector(target,row,editable,rowId)}${mapped&&row.providerType!==row.sproutsType?`<small class="cn-eng-map-warning">${I('warning','ic xs')} Check field types: ${E(row.sproutsType)} → ${E(row.providerType)}</small>`:''}</div>
      <div class="cn-sfm-status" role="cell"${isSalesforce(target)&&mapped?' data-label="Sync direction"':''}>${status}</div>
      <div class="cn-sfm-settings-cell" role="cell">${mapped?`<button type="button" id="${E(fieldId(`cn-sfm-settings-${row.id}`))}" class="btn ghost sm cn-sfm-settings-toggle" aria-label="Mapping settings for ${E(row.sproutsField)}" aria-expanded="${expanded}" aria-controls="${E(fieldId(`cn-sfm-settings-panel-${row.id}`))}" onclick="${action('toggleSettings',rowId)}">Settings ${I(expanded?'chevU':'chevD','ic xs')}</button>`:''}</div>
    </div>${mapped?rowSettings(target,name,row,editable,effective,expanded):''}`;
  }
  function rowSettings(target,name,row,editable,effective,expanded){
    const panelId=E(fieldId(`cn-sfm-settings-panel-${row.id}`));
    if(!expanded)return `<div id="${panelId}" hidden></div>`;
    const allowed=allowedDirections(target,row,name),salesforce=isSalesforce(target);
    const rowId=E(JSON.stringify(row.id)),valuesOpen=context?.valueRow===row.id;
    const valuesId=E(fieldId(`cn-sfm-values-${row.id}`));
    return `<div class="cn-sfm-detail-row" role="row">
      <div id="${panelId}" class="cn-sfm-row-settings" role="cell" aria-colspan="4">
        ${!salesforce||effective.includes('outbound')?`<div class="cn-sfm-settings-grid" role="group" aria-label="Mapping settings for ${E(row.sproutsField)}">
          ${salesforce?'':`<div class="cn-sfm-setting"><strong>Sync direction</strong>
            ${allowed.length?`<div class="cn-sfm-directions">${allowed.map(side=>directionControl(target,row,side,effective.includes(side),!editable)).join('')}</div>`:'<small>No directions are available for this field.</small>'}
          </div>`}
          ${effective.includes('outbound')?`<div class="cn-sfm-setting"><strong>Update CRM when</strong>${selector(`Update ${target.name} when ${row.sproutsField}`,row.conflict,action('chooseConflict',`event,${rowId}`),!editable,`cn-sfm-conflict-${E(row.id)}`)}</div>`:''}
        </div>`:''}
        <div class="cn-sfm-row-actions">
          <button type="button" id="${valuesId}" class="btn ghost sm" aria-expanded="${valuesOpen}" aria-controls="${valuesId}-panel" aria-label="Edit value mapping for ${E(row.sproutsField)}" onclick="${action('editValues',rowId)}">${I('list','ic xs')} ${row.values.length?`Value mapping · ${row.values.length}`:'Value mapping'} ${I(valuesOpen?'chevU':'chevD','ic xs')}</button>
          ${editable&&!salesforce?`<button type="button" class="btn ghost sm cn-sfm-remove" aria-label="Unmap ${E(row.sproutsField)}; it will stop syncing in both directions" title="Stop syncing this field in both directions" onclick="${action('remove',rowId)}">${I('x','ic xs')} Unmap field</button>`:''}
        </div>
        ${valuesOpen?valueEditor(target,name,editable,`${valuesId}-panel`):`<div id="${valuesId}-panel" hidden></div>`}
      </div>
    </div>`;
  }
  function valueEditor(target,name,editable,panelId){
    const editing=context?.valueRow,entry=editing&&ensure(target).objects[name]?.find(row=>row.id===editing);
    if(!entry)return '';
    const sproutsFirst=entry.valueSide==='sprouts-to-provider',fromLabel=sproutsFirst?'Sprouts value':`${target.name} value`,toLabel=sproutsFirst?`${target.name} value`:'Sprouts value';
    const pairs=entry.values.map((pair,index)=>`<div class="cn-sfm-value-pair"><span>${E(pair.from)}</span>${I('arrowR','ic xs')}<span>${E(pair.to)}</span>${editable?`<button type="button" class="btn ghost sm" aria-label="Remove ${E(pair.from)} value" onclick="${action('removeValue',`${E(JSON.stringify(entry.id))},${index}`)}">${I('x','ic xs')}</button>`:''}</div>`).join('');
    return `<div id="${panelId}" class="cn-sfm-inline-editor" role="group" aria-label="Value mapping for ${E(entry.sproutsField)}">
      <p>Match ${E(fromLabel)} to ${E(toLabel)}.</p>
      ${pairs||(!editable?'<p>No values mapped.</p>':'')}
      ${editable?`<div class="cn-sfm-value-inputs"><label class="field"><span class="lbl">${E(fromLabel)}</span><input class="textinput cn-sfm-textinput" id="${fieldId('cn-sfm-value-from')}"></label><label class="field"><span class="lbl">${E(toLabel)}</span><input class="textinput cn-sfm-textinput" id="${fieldId('cn-sfm-value-to')}"></label><button type="button" class="btn ghost sm" onclick="${action('addValue',E(JSON.stringify(entry.id)))}">${I('plus','ic xs')} Add value</button></div><p class="s04-error" id="${fieldId('cn-sfm-value-error')}" role="alert"></p>`:''}
    </div>`;
  }
  function addForm(target){
    return `<div class="cn-sfm-add" role="group" aria-label="Add custom field mapping">
      <div class="cn-sfm-add-heading"><strong>Add a field mapping</strong><span>Choose a Sprouts field and its ${E(target.name)} match.</span></div>
      <div class="cn-sfm-add-grid">
        <label class="field"><span class="lbl">Sprouts field</span><input class="textinput cn-sfm-textinput" id="${fieldId('cn-sfm-add-name')}" placeholder="Field name" value="${E(addName)}" oninput="${action('setAddName','this.value')}"></label>
        <div class="cn-sfm-add-field"><span class="lbl">Sprouts type</span>${selector('Sprouts field type',addType,action('chooseAddType','event'),false,'cn-sfm-add-type')}</div>
        <div class="cn-sfm-add-field"><span class="lbl">${E(target.name)} field</span>${selector(`${target.name} custom field`,addProvider,action('chooseAddProvider','event'),false,'cn-sfm-add-provider')}</div>
      </div>
      <div class="cn-sfm-add-footer"><button type="button" id="${fieldId('cn-sfm-add-ai')}" class="btn ghost sm cn-sfm-ai" role="checkbox" aria-checked="${addAI}" onclick="${action('toggleAddAI')}"><span class="cbox ${addAI?'on':''}" aria-hidden="true">${addAI?I('check','ic xs'):''}</span> AI field</button><button type="button" class="btn primary sm" onclick="${action('addMapping')}">Add mapping</button></div>
      <p class="s04-error" id="${fieldId('cn-sfm-add-error')}" role="alert"></p>
    </div>`;
  }
  function fieldTools(target,state,editable,hasExport){
    const fetched=new Date(state.fetchedAt);
    const fetchLabel=`Fields last fetched ${new Intl.DateTimeFormat('en',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(fetched)}`;
    if(!context?.toolsOpen)return `<div id="${fieldId('cn-sfm-field-tools-panel')}" hidden></div>`;
    return `<div class="cn-sfm-field-tools" id="${fieldId('cn-sfm-field-tools-panel')}" role="group" aria-label="Field tools">
      <div class="cn-sfm-tools-row">
        <button type="button" id="${fieldId('cn-sfm-refresh')}" class="btn ghost sm" ${editable?'':'disabled'} onclick="${action('refreshFields')}">${I('refresh','ic xs')} Refresh fields</button>
        ${editable?`<button type="button" id="${fieldId('cn-sfm-add-toggle')}" class="btn ghost sm" aria-expanded="${addOpen}" onclick="${action('toggleAdd')}">${I(addOpen?'x':'plus','ic xs')} ${addOpen?'Close form':'Add mapping'}</button>`:''}
        ${hasExport&&editable&&!isSalesforce(target)?`<button type="button" id="${fieldId('cn-sfm-send-all')}" class="btn ghost sm" onclick="${action('sendAll')}">Send all mapped fields to ${E(target.name)}</button>`:''}
      </div>
      <span class="cn-sfm-fetched">${E(fetchLabel)}</span>
      ${addOpen&&editable?addForm(target):''}
    </div>`;
  }
  function markup(target,editable){
    const state=ensure(target),objects=objectsFor(target),name=object,rows=state.objects[name]||[];
    const visible=rows.filter(row=>(!unmappedOnly||!row.providerField)&&(!filter||`${row.sproutsField} ${row.providerField}`.toLowerCase().includes(filter)));
    const salesforce=isSalesforce(target);
    const mappedCount=(entries,objectName)=>entries.filter(row=>salesforce?row.providerField:effectiveDirections(row,target,objectName).length).length;
    const mapped=mappedCount(rows,name);
    const selectedDirections=directions(target),hasExport=selectedDirections.includes('outbound');
    const toolsOpen=!!context?.toolsOpen;
    const header=context?.hideHeading?'':`<header class="cn-section-heading st-group-title"><span aria-hidden="true">${I('columns','ic')}</span><div><h3>Field Mapping</h3><p>Match Sprouts fields to ${E(target.name)} fields.</p></div></header>`;
    const undoVisible=undoState?.target===target&&undoState.object===name;
    const undoOwner=undoVisible&&providerFieldOwner(target,name,undoState.before.providerField,undoState.rowId);
    const undoNote=undoVisible
      ?`<div class="cn-sfm-undo" role="status"><span>${undoOwner?`${E(undoState.before.providerField)} is now mapped to ${E(undoOwner.sproutsField)}.`:`${E(undoState.before.sproutsField)} will no longer sync in either direction.`}</span><button type="button" class="tact" id="${fieldId('cn-sfm-undo')}" ${undoOwner?'disabled':''} onclick="${action('undo')}">Undo</button><button type="button" class="tool" aria-label="Dismiss notification" onclick="${action('dismissUndo')}">${I('x','ic xs')}</button></div>`
      :'';
    return `<section class="cn-section cn-sfm${salesforce?' cn-sfm-salesforce':''}" data-keyboard-focus="${keyboardFocus}">
      ${header}
      ${context?.beforeToolbar||''}
      <nav class="cn-sfm-objects" aria-label="Mapped record types">${objects.map((item,index)=>{
        const fields=state.objects[item]||[],count=mappedCount(fields,item);
        const missing=fields.length-count;
        return `<button type="button" id="${fieldId(`cn-sfm-object-${index}`)}" class="cn-eng-object-item ${item===name?'active':''}" aria-current="${item===name?'true':'false'}" ${salesforce?`aria-label="${E(item)}, ${count} mapped, ${missing} unmapped"`:''} onclick="${action('setObject',E(JSON.stringify(item)))}"><span>${E(item)}</span><span class="cn-eng-object-count">${count}</span>${salesforce?`<span class="cn-sfm-unmapped-count"><span aria-hidden="true">· </span>${missing} unmapped</span>`:''}</button>`;
      }).join('')}</nav>
      <div class="cn-sfm-toolbar">
        <label class="cn-sfm-search psearch">${I('search','ic sm')}<input type="search" aria-label="Search fields" placeholder="Search fields" value="${E(filter)}" oninput="${action('search','this.value, this.selectionStart')}" /></label>
        <div class="cn-sfm-toolbar-actions">
          <button type="button" id="${fieldId('cn-sfm-unmapped')}" class="btn ghost sm" aria-pressed="${unmappedOnly}" onclick="${action('toggleUnmapped')}">${I('filter','ic xs')} Unmapped</button>
          <button type="button" id="${fieldId('cn-sfm-field-tools')}" class="btn ghost sm" aria-expanded="${toolsOpen}" aria-controls="${fieldId('cn-sfm-field-tools-panel')}" onclick="${action('toggleTools')}">Field tools ${I(toolsOpen?'chevU':'chevD','ic xs')}</button>
        </div>
      </div>
      ${fieldTools(target,state,editable,hasExport)}
      ${undoNote}
      <div class="cn-sfm-top">
        <strong>${mapped} of ${rows.length} mapped</strong>
        ${!salesforce&&selectedDirections.length?`<div class="cn-sfm-direction-key" role="group" aria-label="Sync directions">${directionKey(target,selectedDirections)}</div>`:''}
      </div>
      <div class="cn-sfm-table-scroll">
        <div class="cn-sfm-table" role="table" aria-label="${E(name)} field mappings">
          <div class="cn-sfm-head" role="row"><span role="columnheader">Sprouts field</span><span role="columnheader">${E(target.name)} field</span><span role="columnheader">${salesforce?'Sync direction':'Sync route'}</span><span role="columnheader" aria-label="Settings"></span></div>
          ${visible.map(row=>rowMarkup(target,name,row,editable)).join('')}
          ${visible.length?'':'<div class="cn-sfm-empty" role="row"><span role="cell" aria-colspan="4">No fields match this view.</span></div>'}
        </div>
      </div>
    </section>`;
  }
  function render(target,{editable=true,onChange=()=>{},beforeToolbar='',hideHeading=false}={}){
    const previous=context?.target===target?context:null;
    if(!previous){object='Accounts';filter='';unmappedOnly=false;addOpen=false;undoState=null;}
    context={target,editable,onChange,beforeToolbar,hideHeading,settingsRow:previous?.settingsRow||null,valueRow:previous?.valueRow||null,toolsOpen:!!previous?.toolsOpen};
    ensure(target);
    return `<div data-cn-shared-field-mapping>${markup(target,editable)}</div>`;
  }
  function setObject(name){
    if(!context||!objectsFor(context.target).includes(name))return;
    object=name;
    addOpen=false;
    context.settingsRow=null;
    context.valueRow=null;
    refresh(`cn-sfm-object-${objectsFor(context.target).indexOf(name)}`,false);
  }
  function search(value,caret){
    if(!context)return;
    filter=String(value).toLowerCase();
    const node=root();
    if(!node)return;
    node.innerHTML=markup(context.target,context.editable);
    const input=node.querySelector('input[type=search]');
    if(input){input.value=value;input.focus({preventScroll:true});input.setSelectionRange(caret??value.length,caret??value.length);}
  }
  function toggleUnmapped(){unmappedOnly=!unmappedOnly;refresh('cn-sfm-unmapped',false);}
  function toggleTools(){
    if(!context)return;
    context.toolsOpen=!context.toolsOpen;
    if(!context.toolsOpen)addOpen=false;
    if(context.toolsOpen){context.settingsRow=null;context.valueRow=null;}
    refresh('cn-sfm-field-tools',false);
  }
  function toggleSettings(rowId){
    if(!context||!rowFor(rowId)?.providerField)return;
    const opening=context.settingsRow!==rowId;
    context.settingsRow=opening?rowId:null;
    context.valueRow=null;
    if(opening){context.toolsOpen=false;addOpen=false;}
    refresh(`cn-sfm-settings-${rowId}`,false);
  }
  function chooseProvider(event,rowId){
    if(!context?.editable)return;
    const {target}=context,name=object,row=rowFor(rowId);
    if(!row)return;
    const options=providerFields(target,name);
    const icons=Object.fromEntries((ensure(target).newFields[name]||[]).map(value=>[value,'<span class="pill hi cn-sfm-new">New</span>']));
    S04UI.menu(event,options,row.providerField,value=>{
      if(context?.target!==target||object!==name||providerFieldOwner(target,name,value,row.id))return;
      const wasUnmapped=!row.providerField;
      if(isSalesforce(target)&&row.providerField!==value){
        row.conflict='Blank in CRM';
        row.values=[];
        if(undoState?.target===target&&undoState.rowId===row.id)undoState=null;
      }
      row.providerField=value;row.providerType=typeOf(value);
      if(wasUnmapped)row.directions=null;
      refresh(`cn-sfm-provider-${row.id}`);
    },true,icons,providerFieldDetails(target,name,options,row.id));
  }
  function chooseDirection(event,rowId){
    if(!context?.editable||!isSalesforce(context.target))return;
    const {target}=context,name=object,row=rowFor(rowId);
    if(!row?.providerField)return;
    const allowed=allowedDirections(target,row,name);
    const options=Object.entries(salesforceRoutes).filter(([,sides])=>sides.every(side=>allowed.includes(side))).map(([label])=>label);
    if(!options.length)return;
    const current=salesforceRouteName(effectiveDirections(row,target,name));
    S04UI.menu(event,options,current,value=>{
      if(context?.target!==target||object!==name||!options.includes(value)||value===current)return;
      row.directions=salesforceRoutes[value].slice();
      refresh(`cn-sfm-route-${row.id}`);
    },false,{},salesforceRouteDetails);
  }
  function toggleDirection(rowId,side){if(!context?.editable||!directions(context.target).includes(side))return;const row=rowFor(rowId);if(!row?.providerField||row.ai&&side==='inbound')return;const before=row.directions===null?directions(context.target):row.directions;row.directions=before.includes(side)?before.filter(value=>value!==side):directionKeys.filter(value=>value===side||before.includes(value));refresh(`cn-sfm-direction-${row.id}-${side}`);}
  function chooseConflict(event,rowId){if(!context?.editable)return;const row=rowFor(rowId);if(!row)return;S04UI.menu(event,['Blank in CRM','Always'],row.conflict,value=>{row.conflict=value;refresh(`cn-sfm-conflict-${row.id}`);});}
  function sendAll(){if(!context?.editable||isSalesforce(context.target)||!directions(context.target).includes('outbound'))return;const target=context.target,state=ensure(target);for(const name of objectsFor(target)){
    const policy=target.syncScenario?.entities?.[name]||(['Call','Meeting','Task','Email'].includes(name)?target.syncScenario?.entities?.Activities:null);
    if(policy&&policy.outbound?.enabled===false)continue;
    for(const row of state.objects[name]||[])if(row.providerField){const current=row.directions===null?directions(target):row.directions;if(!current.includes('outbound'))row.directions=[...current,'outbound'];}
  }refresh('cn-sfm-send-all');}
  function remove(rowId){
    if(!context?.editable)return;
    const row=rowFor(rowId);
    if(!row?.providerField)return;
    undoState={target:context.target,object,rowId,before:clone(row)};
    row.providerField='';
    row.directions=[];
    context.settingsRow=null;
    context.valueRow=null;
    const rowStaysVisible=!filter||row.sproutsField.toLowerCase().includes(filter);
    refresh(isSalesforce(context.target)&&rowStaysVisible?`cn-sfm-provider-${rowId}`:'cn-sfm-undo');
  }
  function undo(){
    if(!undoState)return;
    const {target,object:name,rowId,before}=undoState;
    if(providerFieldOwner(target,name,before.providerField,rowId))return;
    const row=ensure(target).objects[name]?.find(item=>item.id===rowId);
    if(row)Object.assign(row,clone(before));
    undoState=null;
    if(context?.target===target){object=name;refresh(`cn-sfm-provider-${rowId}`);}else notify();
  }
  function dismissUndo(){const rowId=undoState?.rowId;undoState=null;refresh(rowId?`cn-sfm-provider-${rowId}`:null,false);}
  function refreshFields(){if(!context?.editable)return;const state=ensure(context.target);for(const name of objectsFor(context.target)){const existing=new Set(providerFields(context.target,name)),examples=name==='Accounts'?['Customer tier','Territory']:name==='Contacts'?['Customer status','Lead source']:['Custom status','External reference'];state.newFields[name]=[...new Set([...(state.newFields[name]||[]),...examples.filter(value=>!existing.has(value))])];}state.fetchedAt=Date.now();refresh('cn-sfm-refresh',true,false);if(typeof toast==='function')toast(`${E(context.target.name)} fields refreshed.`);}
  function toggleAdd(){if(!context?.editable)return;addOpen=!addOpen;addName='';addType='Text';addProvider='';addAI=false;refresh(addOpen?'cn-sfm-add-name':'cn-sfm-add-toggle',false);}
  function setAddName(value){addName=value;}
  function chooseAddType(event){if(!context?.editable)return;S04UI.menu(event,['Text','Email','Number','Date','Boolean','URL','Picklist'],addType,value=>{addType=value;refresh('cn-sfm-add-type',false);});}
  function toggleAddAI(){if(!context?.editable)return;addAI=!addAI;refresh('cn-sfm-add-ai',false);}
  function chooseAddProvider(event){
    if(!context?.editable)return;
    const {target}=context,name=object,options=providerFields(target,name);
    S04UI.menu(event,options,addProvider,value=>{
      if(context?.target!==target||object!==name||providerFieldOwner(target,name,value))return;
      addProvider=value;
      refresh('cn-sfm-add-provider',false);
    },true,{},providerFieldDetails(target,name,options));
  }
  function addMapping(){
    if(!context?.editable)return;
    const {target}=context,name=addName.trim(),error=fieldElement('cn-sfm-add-error'),rows=ensure(target).objects[object];
    if(!name||!addProvider){if(error)error.textContent='Choose both fields.';return;}
    if(rows.some(row=>keyOf(row.sproutsField)===keyOf(name))){if(error)error.textContent='This Sprouts field is already listed.';return;}
    const owner=providerFieldOwner(target,object,addProvider);
    if(owner){if(error)error.textContent=`${addProvider} is already mapped to ${owner.sproutsField}.`;return;}
    rows.push({id:id(),sproutsField:name,providerField:addProvider,sproutsType:addType,providerType:typeOf(addProvider),required:false,custom:true,ai:addAI,directions:null,conflict:'Blank in CRM',values:[],valueSide:['salesloft','outreach'].includes(target.id)?'sprouts-to-provider':'provider-to-sprouts'});
    addOpen=false;addName='';addProvider='';addAI=false;
    refresh('cn-sfm-add-toggle');
  }
  function editValues(rowId){
    if(!context||!rowFor(rowId)?.providerField)return;
    context.settingsRow=rowId;
    context.valueRow=context.valueRow===rowId?null:rowId;
    refresh(`cn-sfm-values-${rowId}`,false);
  }
  function closeValues(){
    const rowId=context?.valueRow;
    if(!rowId)return;
    context.valueRow=null;
    refresh(`cn-sfm-values-${rowId}`,false);
  }
  function addValue(rowId){if(!context?.editable)return;const from=fieldElement('cn-sfm-value-from')?.value.trim(),to=fieldElement('cn-sfm-value-to')?.value.trim(),error=fieldElement('cn-sfm-value-error'),row=rowFor(rowId);if(!from||!to){if(error)error.textContent='Enter both values.';return;}if(row.values.some(pair=>keyOf(pair.from)===keyOf(from))){if(error)error.textContent='This source value is already mapped.';return;}row.values.push({from,to});refresh('cn-sfm-value-from');}
  function removeValue(rowId,index){if(!context?.editable)return;rowFor(rowId)?.values.splice(index,1);refresh('cn-sfm-value-from');}
  function validate(target){const state=ensure(target);for(const name of objectsFor(target)){
    const entity=target.syncScenario?.entities?.[name];
    const activeObject=!entity||!!(target.syncScenario.inbound&&entity.inbound?.enabled||target.syncScenario.outbound&&entity.outbound?.enabled);
    if(!activeObject&&!isSalesforce(target))continue;
    const rows=state.objects[name]||[],active=rows.filter(row=>effectiveDirections(row,target,name).length);
    const mappedRows=isSalesforce(target)?rows.filter(row=>row.providerField):active;
    const keys=mappedRows.map(row=>keyOf(row.sproutsField));
    if(keys.length!==new Set(keys).size)return `Map each Sprouts ${name.toLowerCase()} field only once.`;
    if(isSalesforce(target)){
      const used=new Set();
      for(const row of mappedRows){
        const key=keyOf(row.providerField);
        if(used.has(key))return `${name}: map the Salesforce field ${row.providerField} only once.`;
        used.add(key);
      }
    }
    if(!activeObject)continue;
    for(const row of rows){
      if(row.required&&!row.providerField)return `${name}: ${row.sproutsField} needs a ${target.name} field.`;
      if(row.custom&&row.providerField&&!row.sproutsField.trim())return `${name}: complete both field names.`;
    }
    const mapped=new Set(active.map(row=>keyOf(row.sproutsField)));
    if(name==='Accounts'&&!['company name','website'].some(field=>mapped.has(field)))return isSalesforce(target)
      ?'Map Company name or Website to sync account details.'
      :'Map Company name or Website to identify each account.';
    if(['Contacts','Prospects','Leads'].includes(name)&&!mapped.has('email'))return `Map Email to identify each ${name==='Contacts'?'contact':name==='Prospects'?'prospect':'lead'}.`;
    if(name==='Opportunities'&&!mapped.has('opportunity name'))return 'Map Opportunity name to identify each deal.';
    if(name==='Opportunities'&&!['account website','company name'].some(field=>mapped.has(field)))return 'Map Account website or Company name to associate each deal.';
    if(name==='Sequence activity'&&!mapped.has('contact email'))return 'Map Contact email to associate each activity.';
    if(name==='Meeting notes'&&!mapped.has('meeting title'))return 'Map Meeting title to identify each note.';
  }return '';}
  function legacy(target){const state=ensure(target),groups={},rules={};for(const [name,rows] of Object.entries(state.objects)){groups[name]=rows.map(row=>({source:row.providerField||row.sproutsField,target:effectiveDirections(row,target,name).length?row.sproutsField:'Skip field'}));for(const row of rows)if(row.providerField)rules[`${name}:${row.providerField}`]={directions:effectiveDirections(row,target,name).map(value=>value==='inbound'?'CRM to Sprouts':'Sprouts to CRM'),conflict:row.conflict,values:clone(row.values)};}
    const output={mappingsByObject:groups,fieldRules:rules,mappings:groups.Accounts||[]};
    if(target.engagementMappings?.fields){
      const engagement=clone(target.engagementMappings);
      for(const name of ['Accounts','Contacts']){
        const oldRows=engagement.fields[name]||[],next=state.objects[name]||[];
        for(const row of next){
          let old=oldRows.find(item=>keyOf(item.sproutsField)===keyOf(row.sproutsField));
          if(!old){if(!row.providerField)continue;old={id:row.id,sproutsField:row.sproutsField};oldRows.push(old);}
          old.toolField=row.providerField;old.toolType=row.providerType;old.sproutsType=row.sproutsType;old.required=row.required;old.ai=row.ai;old.custom=row.custom;
          old.directions=effectiveDirections(row,target,name);old.overwrite=row.conflict==='Always'?'Always overwrite':'Only if blank';
          old.values=Object.fromEntries(row.values.map(pair=>[pair.from,pair.to]));
        }
        engagement.fields[name]=oldRows;
      }
      output.engagementMappings=engagement;
    }
    return output;
  }
  return {render,validate,ensure,legacy,objectsFor,setObject,search,toggleUnmapped,toggleTools,toggleSettings,chooseProvider,chooseDirection,toggleDirection,chooseConflict,sendAll,remove,undo,dismissUndo,refreshFields,toggleAdd,setAddName,chooseAddType,toggleAddAI,chooseAddProvider,addMapping,editValues,closeValues,addValue,removeValue};
})();
