/* Campaign contact intake. The campaign host owns eligibility and persistence. */
(function () {
  'use strict';

  const fields = [
    {key:'firstName', label:'First name', aliases:['first name','firstname','given name']},
    {key:'lastName', label:'Last name', aliases:['last name','lastname','surname','family name']},
    {key:'email', label:'Email', aliases:['email','email address','work email','work email address'], type:'email'},
    {key:'linkedin', label:'LinkedIn URL', aliases:['linkedin','linkedin url','linkedin profile','linkedin profile url'], placeholder:'linkedin.com/in/name'},
    {key:'phone', label:'Phone', aliases:['phone','phone number','mobile','mobile number'], type:'tel'},
    {key:'title', label:'Title', aliases:['title','job title','role']},
    {key:'company', label:'Company', aliases:['company','company name','account','account name']}
  ];
  const methods = [
    ['manual','Add manually','Enter the details for one contact.','edit','blue'],
    ['csv','Import from CSV','Add contacts from a file.','upload','cyan'],
    ['segment','Add from segment','Choose contacts from a saved segment.','folder','violet'],
    ['prospects','Add from Prospects','Find and select existing contacts.','users','green']
  ];
  const sizeLimit = 10 * 1024 * 1024;
  const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
  const csvEscape = value => {
    let cell = String(value ?? '');
    if (/^[\s\uFEFF]*[=+@\-]|^[\t\r]/.test(cell)) cell = "'" + cell;
    return '"' + cell.replaceAll('"','""') + '"';
  };
  const csv = rows => rows.map(row=>row.map(csvEscape).join(',')).join('\r\n')+'\r\n';
  const download = (filename, rows) => csvImportDownload(filename, csv(rows));
  const number = value => Number(value).toLocaleString();
  const plural = (value, word) => number(value)+' '+word+(value===1?'':'s');
  const icon = name => ic(name,'ic sm');
  const button = (label, action, primary=false, disabled=false, glyph='') =>
    `<button type="button" class="btn ${primary?'primary':'ghost'} sm" data-intake-action="${action}" ${disabled?'disabled':''}>${glyph?icon(glyph):''}${esc(label)}</button>`;
  const closeButton = (label='Cancel') => `<button type="button" class="btn ghost sm" data-cp="dialog-close">${label}</button>`;
  const heading = (label, description='') => `<div class="cp-intake-intro"><h3>${esc(label)}</h3>${description?`<p>${esc(description)}</p>`:''}</div>`;
  const stepper = step => `<ol class="du-steps" aria-label="Import progress">${['Upload file','Map columns','Review'].map((label,index)=>`<li class="${index===step?'current':index<step?'complete':''}" ${index===step?'aria-current="step"':''}><span aria-hidden="true">${index<step?icon('check'):index+1}</span>${label}</li>`).join('')}</ol>`;
  const csvIcon = () => `<span class="du-csv-icon" aria-hidden="true">${icon('columns')}<b>CSV</b></span>`;
  const csvStage = (step,content) => `${stepper(step)}<div class="cp-intake-stage" data-intake-step="${step}">${content}</div>`;
  const field = (label, key, value='', type='text', placeholder='') =>
    `<label class="cp-field">${label}<input class="cp-input" type="${type}" data-intake-field="${key}" value="${esc(value)}" ${placeholder?`placeholder="${placeholder}"`:''} autocomplete="off" maxlength="500"></label>`;
  const errorField = () => '<p role="alert" class="cp-error" data-intake-error></p>';

  function linkedinProfile(value) {
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://'+value);
      if (!['http:','https:'].includes(url.protocol) || !/(^|\.)linkedin\.com$/i.test(url.hostname) || url.username || url.password || url.port) return '';
      const match = url.pathname.match(/^\/in\/([a-z0-9_%-]+)\/?$/i);
      return match ? 'https://www.linkedin.com/in/'+match[1] : '';
    } catch { return ''; }
  }
  function normalize(record){
    const normalized = Object.fromEntries(fields.map(({key})=>[key,String(record[key]??'').trim()]));
    if(normalized.email&&!emailPattern.test(normalized.email)) return {reason:'Email address is invalid.'};
    if(normalized.linkedin){
      const profile = linkedinProfile(normalized.linkedin);
      if(!profile) return {reason:'Enter a valid LinkedIn profile URL.'};
      normalized.linkedin = profile;
    }
    if(!normalized.email&&!normalized.linkedin) return {reason:'Add an email address or LinkedIn profile URL.'};
    return {record:{...normalized,customFields:record.customFields||{},sourceRow:record.sourceRow}};
  }
  function identityKeys(person){
    const email = String(person.email||'').trim().toLowerCase();
    const linkedin = linkedinProfile(String(person.linkedin||person.linkedinUrl||person.linkedinURL||'').trim()).toLowerCase();
    return [email&&'email:'+email,linkedin&&'linkedin:'+linkedin].filter(Boolean);
  }
  function automaticMapping(headers){
    const lowered = headers.map(header=>header.toLowerCase().trim().replaceAll(/[_-]+/g,' '));
    return Object.fromEntries(fields.map(({key,aliases})=>[key,lowered.findIndex(header=>aliases.includes(header))]));
  }
  function stageCSV(data,mapping,customize,knownPeople,policy){
    const used = new Set(Object.values(mapping));
    const known = new Set(knownPeople.flatMap(identityKeys));
    const seen = new Set();
    return data.rows.map((row,index)=>{
      const sourceRow = data.rowNumbers[index];
      if(row.length!==data.headers.length){
        return {sourceRow,reason:'Column count does not match the header.',kind:'invalid'};
      }
      const values = Object.fromEntries(fields.map(({key})=>[key,row[mapping[key]]||'']));
      const customFields = customize ? Object.fromEntries(data.headers.flatMap((header,col)=>
        !used.has(col)&&row[col].trim() ? [[data.headers.indexOf(header)===col?header:`${header} (column ${col+1})`,row[col].trim()]] : []
      )) : {};
      const result = normalize({...values,customFields,sourceRow});
      if(!result.record) return {sourceRow,reason:result.reason,kind:'invalid'};
      const record = result.record, keys = identityKeys(record);
      if(keys.some(key=>seen.has(key))) return {sourceRow,record,reason:'Another row in this file has the same email or LinkedIn URL.',kind:'duplicate-file'};
      keys.forEach(key=>seen.add(key));
      if(keys.some(key=>known.has(key))) return {
        sourceRow,record,kind:'duplicate-existing',
        reason:policy==='update'?'Matches an existing contact. Mapped details will be updated if eligible.':'Matches an existing contact and will be skipped.'
      };
      return {sourceRow,record,kind:'add'};
    });
  }

  function open(api) {
    let host;
    let manual = {};
    let custom = [];
    let manualEnrich = false;
    let manualDetailsOpen = false;
    let manualLinkedInOpen = false;
    let fileState = null;
    let uploadVersion = 0;
    const actions = {};

    function show(title, body, foot, focus, mode, description='') {
      const previousStep = host?.querySelector('[data-intake-step]')?.dataset.intakeStep;
      const glyph = mode==='csv' || mode==='summary' ? 'upload' : mode==='manual' ? 'edit' : 'users';
      const titleMarkup = `<div class="cp-intake-title cp-grow">
        <span class="ag-colored-glyph" data-tone="${mode==='csv'||mode==='summary'?'cyan':'blue'}" aria-hidden="true">${icon(glyph)}</span>
        <div><h2 id="cpDialogTitle">${esc(title)}</h2>${description?`<p id="cpIntakeDescription">${esc(description)}</p>`:''}</div>
      </div>`;
      host = api.show(title,`<div class="discover-upload cp-intake-panel" data-intake-mode="${mode}">${body}</div>`,foot,{title:titleMarkup})||document.querySelector('#cpDialog');
      if(description) host.setAttribute('aria-describedby','cpIntakeDescription');
      const stage = host.querySelector('[data-intake-step]');
      if(stage && previousStep!==stage.dataset.intakeStep) stage.dataset.enter = '';
      host.querySelectorAll('[data-intake-action]').forEach(el=>{
        el.onclick = () => actions[el.dataset.intakeAction]?.(el);
      });
      if(focus) host.querySelector(focus)?.focus({preventScroll:true});
      return host;
    }
    function showError(message){
      const target = host.querySelector('[data-intake-error]');
      if(target) target.textContent = message;
    }
    function chooser(){
      uploadVersion++;
      if(fileState?.busy) fileState.busy = false;
      show('Add contacts',`<div class="cp-intake-options">${methods.map(([value,label,copy,glyph,tone])=>`
        <button type="button" class="cp-intake-option" data-intake-action="${value}">
          <span class="ag-colored-glyph" data-tone="${tone}" aria-hidden="true">${icon(glyph)}</span>
          <span class="cp-intake-option-text"><strong>${label}</strong><small>${copy}</small></span>
          ${icon('chevR')}
        </button>`).join('')}</div>`,closeButton(),'[data-intake-action="manual"]','chooser','Choose where to get the contacts for this campaign.');
    }
    function captureManual(){
      const form=host.querySelector('[data-intake-manual]');
      if(!form)return;
      manual=Object.fromEntries([...form.querySelectorAll('[data-intake-field]')].map(el=>[el.dataset.intakeField,el.value]));
      manualEnrich=form.querySelector('[data-intake-enrich]').checked;
      manualDetailsOpen=form.querySelector('[data-intake-details]').open;
      manualLinkedInOpen=!form.querySelector('#cpManualLinkedIn').hidden;
      custom=[...form.querySelectorAll('[data-custom-key]')].map(el=>[el.value,form.querySelector(`[data-custom-value="${el.dataset.customKey}"]`).value]);
    }
    function manualForm(focus){
      const customFields = custom.map(([key,value],index)=>`<div class="cp-intake-custom-row">
        <label class="cp-field">Field name<input class="cp-input" data-custom-key="${index}" value="${esc(key)}" maxlength="80"></label>
        <label class="cp-field">Value<input class="cp-input" data-custom-value="${index}" value="${esc(value)}" maxlength="500"></label>
        <button type="button" class="cp-icon" data-intake-action="remove-custom" data-index="${index}" aria-label="Remove custom field ${index+1}">${icon('x')}</button>
      </div>`).join('');
      const renderField = ({label,key,type,placeholder}) => field(label,key,manual[key],type,placeholder);
      show('Add contact manually',`<form id="cp-intake-manual" data-intake-manual novalidate class="cp-stack">
        <div class="cp-fields cp-intake-names">${fields.slice(0,2).map(renderField).join('')}</div>
        <div class="cp-intake-identifiers">
          ${renderField(fields[2])}
          <button type="button" class="btn ghost sm cp-intake-linkedin-toggle" data-intake-action="toggle-linkedin"
            aria-controls="cpManualLinkedIn" aria-expanded="${manualLinkedInOpen}">${icon('li')}${manualLinkedInOpen?'Hide LinkedIn URL':'Use LinkedIn instead'}</button>
          <div id="cpManualLinkedIn" ${manualLinkedInOpen?'':'hidden'}>${renderField(fields[3])}</div>
        </div>
        <details class="cp-intake-optional" data-intake-details ${manualDetailsOpen?'open':''}>
          <summary><span>Optional details</span>${icon('chevD')}</summary>
          <div class="cp-intake-optional-body">
            <div class="cp-fields">${fields.slice(4).map(renderField).join('')}</div>
            <section class="cp-intake-section">
              ${custom.length?heading('Custom fields'):''}${customFields}
              <div class="cp-actions">${button('Add custom field','add-custom',false,false,'plus')}</div>
            </section>
            <label class="cp-check cp-intake-check"><input type="checkbox" data-intake-enrich ${manualEnrich?'checked':''} aria-labelledby="cpIntakeManualVerifyLabel" aria-describedby="cpIntakeManualVerify"><span><span id="cpIntakeManualVerifyLabel">Verify and enrich contact</span><small id="cpIntakeManualVerify">Uses sample verification and enrichment results.</small></span></label>
          </div>
        </details>
        ${errorField()}
      </form>`,button('Back','choose',false,false,'chevL')+'<button type="submit" form="cp-intake-manual" class="btn primary sm">Review contact</button>',focus||'[data-intake-field="firstName"]','manual','Use an email address or LinkedIn profile URL. Names are optional.');
      host.querySelector('[data-intake-manual]').onsubmit = event => {event.preventDefault(); reviewManual();};
    }
    function reviewManual(){
      captureManual();
      const customFields = {};
      const names = new Set();
      for(const [rawName,rawValue] of custom){
        const name = rawName.trim(), value = rawValue.trim();
        if(!name&&!value) continue;
        if(!name||!value){showError('Give every custom field a name and a value.');return;}
        if(names.has(name.toLowerCase())){showError('Use a different name for each custom field.');return;}
        names.add(name.toLowerCase());
        Object.defineProperty(customFields,name,{value,enumerable:true});
      }
      const result=normalize({...manual,customFields});
      if(!result.record){
        showError(result.reason);
        const invalidLinkedIn=result.reason.includes('LinkedIn') && manual.linkedin;
        if (invalidLinkedIn && !manualLinkedInOpen) host.querySelector('[data-intake-action="toggle-linkedin"]').click();
        host.querySelector(`[data-intake-field="${invalidLinkedIn?'linkedin':'email'}"]`)?.focus();
        return;
      }
      api.review({records:[result.record],type:'manual',name:'Manual entry',duplicatePolicy:'skip',enrich:manualEnrich},()=>manualForm());
    }
    function csvStart(){
      if(!fileState) fileState={file:'',data:null,mapping:{},busy:false,error:'',policy:'skip',customize:false,enrich:false,category:'all'};
      uploadPage();
    }
    function fileSummary(change=false){
      const file = fileState;
      return `<div class="cp-intake-file ${change?'can-replace':''}">
        ${csvIcon()}
        <div><strong title="${esc(file.file)}">${esc(file.file)}</strong><small>${plural(file.data.rows.length,'row')} · ${plural(file.data.headers.length,'column')}</small></div>
        ${change?button('Replace file','file'):''}
      </div>`;
    }
    function uploadPage(){
      const file = fileState;
      show('Import contacts from CSV',csvStage(0,`
        <input type="file" accept=".csv,text/csv" hidden data-intake-file>
        ${file.data?fileSummary(true):`<div class="du-drop" data-intake-drop ${file.busy?'aria-busy="true"':''}>
          <span class="du-upload-mark" aria-hidden="true">${csvIcon()}</span>
          <strong role="status">${file.busy?'Reading your file…':'Drop a CSV file here'}</strong>
          <p>CSV files up to 10 MB</p>
          ${button('Choose file','file',false,file.busy)}
        </div>`}
        ${file.error?`<p class="du-error" role="alert">${esc(file.error)}</p>`:''}
        <div class="cp-intake-template"><p>Start with a sample CSV.</p>${button('Download sample','sample',false,false,'download')}</div>`),
        button('Back','choose',false,false,'chevL')+button('Continue','mapping',true,!file.data||file.busy),
        file.data?'[data-intake-action="mapping"]':'[data-intake-action="file"]:not(:disabled)','csv','Upload a file with an email or LinkedIn URL for each contact.');
      host.querySelector('[data-intake-file]').onchange = event=>loadFile(event.target.files[0]);
      const drop = host.querySelector('[data-intake-drop]');
      if(drop){
        drop.ondragover = event=>{event.preventDefault();drop.classList.add('is-over');};
        drop.ondragleave = ()=>drop.classList.remove('is-over');
        drop.ondrop = event=>{event.preventDefault();loadFile(event.dataTransfer.files[0]);};
      }
    }
    async function loadFile(file){
      if(!file)return;
      const token = ++uploadVersion;
      Object.assign(fileState,{busy:true,error:'',data:null,file:file.name});
      uploadPage();
      try{
        if(!/\.csv$/i.test(file.name))throw Error('Choose a CSV file.');
        if(file.size>sizeLimit)throw Error('This file is larger than 10 MB. Split it into smaller CSV files.');
        const data = DiscoverUploadModel.parse(await file.text(),{allowRagged:true,rowLabel:'contact'});
        if(token!==uploadVersion||!host?.open||!host.querySelector('[data-intake-file]'))return;
        fileState.data = data;
        fileState.mapping = automaticMapping(data.headers);
      }catch(error){
        if(token!==uploadVersion||!host?.open||!host.querySelector('[data-intake-file]'))return;
        fileState.error = error.message;
      }
      fileState.busy = false;
      uploadPage();
    }
    function mappingPage(){
      const file = fileState;
      const mapField = ({key,label})=>`<label class="cp-field">${label}<select class="cp-input" data-intake-map="${key}">
        <option value="-1">Do not import</option>${file.data.headers.map((name,index)=>`<option value="${index}" ${file.mapping[key]===index?'selected':''}>${esc(name)}${file.data.headers.indexOf(name)!==file.data.headers.lastIndexOf(name)?' · Column '+(index+1):''}</option>`).join('')}
      </select></label>`;
      show('Import contacts from CSV',csvStage(1,`${fileSummary()}
        <section class="cp-intake-section">
          ${heading('Contact fields','Match the CSV columns to contact fields.')}
          <div class="cp-fields">${fields.map(mapField).join('')}</div>
        </section>
        <section class="cp-intake-section cp-intake-import-options">
          ${heading('Import options')}
          <label class="cp-field">Existing contacts<select class="cp-input" data-intake-policy><option value="skip">Skip duplicates</option><option value="update" ${file.policy==='update'?'selected':''}>Update duplicates</option></select></label>
          <label class="cp-check cp-intake-check"><input type="checkbox" data-intake-custom ${file.customize?'checked':''}><span>Import remaining columns as custom fields</span></label>
          <label class="cp-check cp-intake-check"><input type="checkbox" data-intake-enrich ${file.enrich?'checked':''} aria-labelledby="cpIntakeCSVVerifyLabel" aria-describedby="cpIntakeCSVVerify"><span><span id="cpIntakeCSVVerifyLabel">Verify and enrich contacts</span><small id="cpIntakeCSVVerify">Uses sample verification and enrichment results.</small></span></label>
        </section>
        ${errorField()}`),
        button('Back','upload',false,false,'chevL')+button('Preview rows','preview',true),
        '[data-intake-map="email"] + .cp-select-trigger, [data-intake-map="email"]:not([hidden])','csv','Map an Email or LinkedIn URL column to identify your contacts.');
      host.querySelector('.cp-intake-panel').onchange = captureMapping;
    }
    function captureMapping(){
      const file = fileState;
      const panel = host.querySelector('.cp-intake-panel');
      file.mapping = Object.fromEntries([...panel.querySelectorAll('[data-intake-map]')].map(el=>[el.dataset.intakeMap,Number(el.value)]));
      file.policy = panel.querySelector('[data-intake-policy]').value;
      file.customize = panel.querySelector('[data-intake-custom]').checked;
      file.enrich = panel.querySelector('[data-intake-enrich]').checked;
    }
    function preview(){
      const file = fileState;
      captureMapping();
      if(file.mapping.email<0&&file.mapping.linkedin<0){showError('Map an Email or LinkedIn URL column.');return;}
      const mapped = Object.values(file.mapping).filter(value=>value>=0);
      if(new Set(mapped).size!==mapped.length){showError('Use each CSV column only once.');return;}
      file.outcomes = stageCSV(file.data,file.mapping,file.customize,api.people(),file.policy);
      file.category = 'all';
      csvReview();
    }
    function rowList(outcomes){
      if(!outcomes.length) return '<tr><td colspan="3" class="cp-intake-empty">No rows in this view.</td></tr>';
      return outcomes.slice(0,50).map(({sourceRow,record,reason,kind})=>{
        const identity = record?.email || record?.linkedin || '';
        const name = [record?.firstName,record?.lastName].filter(Boolean).join(' ') || identity || 'Unidentified contact';
        const detail = reason || (name!==identity ? identity : '');
        const status = kind==='add' ? 'Ready' : kind==='invalid' ? 'Invalid' : kind==='duplicate-existing' && fileState.policy==='update' ? 'Will update' : 'Duplicate';
        return `<tr>
          <td class="cp-intake-row-number">${number(sourceRow)}</td>
          <td class="cp-intake-row-identity"><strong>${esc(name)}</strong>${detail?`<small>${esc(detail)}</small>`:''}</td>
          <td class="cp-intake-status-cell"><span class="cp-intake-row-status" data-kind="${kind}">${status}</span></td>
        </tr>`;
      }).join('');
    }
    function previewCount(rows){
      return rows.length > 50 ? `Showing the first 50 of ${plural(rows.length,'row')}.` : `${plural(rows.length,'row')} shown.`;
    }
    function csvReview(){
      const file = fileState, outcomes = file.outcomes;
      const add = outcomes.filter(row=>row.kind==='add');
      const duplicates = outcomes.filter(row=>row.kind.startsWith('duplicate'));
      const invalid = outcomes.filter(row=>row.kind==='invalid');
      const groups = [['all','All rows',outcomes],['ready','Ready',add],['duplicates','Duplicates',duplicates],['invalid','Invalid',invalid]];
      const shown = groups.find(([key])=>key===file.category)[2];
      const canReview = add.length>0||duplicates.some(row=>row.kind==='duplicate-existing'&&file.policy==='update');
      show('Import contacts from CSV',csvStage(2,`${fileSummary()}
        <section class="cp-intake-section">
          <div class="cp-intake-review-head">
            ${heading('Row preview')}
            <div class="seg cp-intake-filters" role="group" aria-label="Preview rows">${groups.map(([key,label,rows])=>`<button type="button" class="${file.category===key?'on':''}" aria-pressed="${file.category===key}" data-intake-action="filter" data-category="${key}">${label} <span class="n">${number(rows.length)}</span></button>`).join('')}</div>
          </div>
          ${canReview?'':'<p class="cp-intake-review-note" role="status">No rows can be added. Check your file or column mapping.</p>'}
          <div class="cp-intake-preview" tabindex="0" role="region" aria-label="CSV row preview">
            <table aria-label="CSV rows" data-column-dnd="off"><thead><tr><th scope="col">Row</th><th scope="col">Contact</th><th scope="col">Status</th></tr></thead>
            <tbody>${rowList(shown)}</tbody></table>
          </div>
          <p class="cp-intake-count" role="status">${previewCount(shown)}</p>
        </section>`),
        button('Back','mapping',false,false,'chevL')+(canReview?'':button('Download rejected rows','rejected',false,false,'download'))+button('Review enrollment','enrollment',true,!canReview),
        '[data-category="'+file.category+'"]','csv','Check for missing information and duplicates before enrollment.');
      actions.filter=element=>{
        file.category=element.dataset.category;
        const visible = groups.find(([key])=>key===file.category)[2];
        const preview = host.querySelector('.cp-intake-preview');
        if(!preview.style.minBlockSize) preview.style.minBlockSize = preview.offsetHeight+'px';
        host.querySelectorAll('[data-category]').forEach(filter=>{
          const selected = element===filter;
          filter.setAttribute('aria-pressed',String(selected));
          filter.classList.toggle('on',selected);
        });
        preview.querySelector('tbody').innerHTML = rowList(visible);
        preview.scrollTop=0;
        host.querySelector('.cp-intake-count').textContent = previewCount(visible);
      };
    }
    function rejectedDownload(rejected=[]){
      const file = fileState;
      const byLine = new Map((file.outcomes||[]).filter(row=>row.kind==='invalid'||row.kind==='duplicate-file'||row.kind==='duplicate-existing'&&file.policy==='skip').map(({sourceRow,reason})=>[sourceRow,reason]));
      rejected.forEach(row=>{if(row.sourceRow)byLine.set(row.sourceRow,row.reason);});
      const extra = file.data.rows.reduce((count,row)=>Math.max(count,row.length-file.data.headers.length),0);
      const headings = [...file.data.headers,...Array.from({length:extra},(_,index)=>`Extra column ${index+1}`)];
      const rows = file.data.rows.flatMap((row,index)=>{
        const sourceRow=file.data.rowNumbers[index];
        return byLine.has(sourceRow) ? [[sourceRow,byLine.get(sourceRow),...Array.from({length:headings.length},(_,col)=>row[col]||'')]] : [];
      });
      download((file.file.replace(/\.csv$/i,'')||'contacts')+'-rejected.csv',[['CSV row','Reason',...headings],...rows]);
    }
    function csvEnrollment(){
      const rows = fileState.outcomes;
      const records = rows.filter(row=>row.kind==='add'||row.kind==='duplicate-existing').map(row=>row.record);
      const preRejected = rows.filter(row=>!row.record||row.kind==='duplicate-file').map(({sourceRow,reason})=>({sourceRow,reason}));
      api.review({records,type:'csv',name:fileState.file,duplicatePolicy:fileState.policy,enrich:fileState.enrich,preRejected},csvReview,importSummary);
    }
    function importSummary(result){
      const rejected = result.rejected||[];
      const skipped = result.skipped ?? rejected.length;
      const details = [
        [result.added,'added to the campaign'],
        [result.updated||0,'existing contacts updated'],
        [skipped,'rows skipped']
      ];
      show('CSV import summary',`<div class="cp-stack">
        ${fileSummary()}
        <ul class="cp-intake-summary" aria-label="Import summary">${details.map(([count,label])=>`<li><strong>${number(count)}</strong><span>${label}</span></li>`).join('')}</ul>
        ${skipped?button('Download rejected rows','rejected',false,false,'download'):''}
      </div>`,closeButton('Done'),'[data-intake-action="rejected"], footer [data-cp="dialog-close"]','summary');
      actions.rejected=()=>rejectedDownload(rejected);
    }

    Object.assign(actions,{
      choose:chooser,
      manual:()=>manualForm(),
      'toggle-linkedin':element=>{
        const fieldGroup=host.querySelector('#cpManualLinkedIn');
        manualLinkedInOpen=fieldGroup.hidden;
        fieldGroup.hidden=!manualLinkedInOpen;
        element.setAttribute('aria-expanded',String(manualLinkedInOpen));
        element.lastChild.textContent=manualLinkedInOpen?'Hide LinkedIn URL':'Use LinkedIn instead';
        if (manualLinkedInOpen) fieldGroup.querySelector('input').focus();
      },
      csv:csvStart,
      segment:()=>api.openSegments(chooser),
      prospects:()=>api.openProspects(chooser),
      'add-custom':()=>{captureManual();custom.push(['','']);manualForm(`[data-custom-key="${custom.length-1}"]`);},
      'remove-custom':element=>{captureManual();custom.splice(Number(element.dataset.index),1);manualForm('[data-intake-action="add-custom"]');},
      upload:uploadPage,
      file:()=>host.querySelector('[data-intake-file]').click(),
      sample:()=>download('sprouts-contacts-sample.csv',[
        fields.map(item=>item.label),
        ['Jordan','Lee','jordan@example.com','https://www.linkedin.com/in/jordan-lee','415 555 0132','VP of Operations','Example Company']
      ]),
      mapping:mappingPage,
      preview,
      enrollment:csvEnrollment,
      rejected:()=>rejectedDownload()
    });
    chooser();
  }
  window.SproutsCampaignIntake = {open,identityKeys};
})();
