/* Selected Prospects are the audience; filtering and selection stay owned by Prospects. */
let prospectMessageAudience=null;
let accountIntelReturnScroll=null;
let accountIntelOverlay=null;
function alignAccountIntelMessageWorkspace(){
  try{
    const doc=window.parent.document,host=window.frameElement,scroll=doc.scrollingElement;
    if(!host||!scroll)return;
    accountIntelReturnScroll=scroll.scrollTop;
    doc.querySelector('#view[data-route-view="people"]')?.classList.add('ai02-message-workflow');
    const siblings=[...doc.querySelectorAll('body > header, #main > :not(#view), #view > :not(.native-people)')].filter(el=>!el.inert&&!el.contains(host));
    accountIntelOverlay={host,height:host.style.height,overflow:doc.documentElement.style.overflow,siblings};
    siblings.forEach(el=>{el.inert=true});
    doc.documentElement.style.overflow='hidden';
    document.documentElement.classList.add('people-overlay');
    host.classList.add('viewport-overlay');
    host.style.height='100dvh';
    host.dataset.messageWorkspace='true';
  }catch(error){console.warn('[Message navigation] Could not promote the People workspace.',error)}
}
window.restoreAccountIntelMessageScroll=function(){
  try{
    const doc=window.parent.document;
    accountIntelOverlay?.host.classList.remove('viewport-overlay');
    if(accountIntelOverlay){
      delete accountIntelOverlay.host.dataset.messageWorkspace;
      accountIntelOverlay.host.style.height=accountIntelOverlay.height;
      doc.documentElement.style.overflow=accountIntelOverlay.overflow;
      accountIntelOverlay.siblings.forEach(el=>{el.inert=false});
    }
    document.documentElement.classList.remove('people-overlay');
    doc.querySelector('#view.ai02-message-workflow')?.classList.remove('ai02-message-workflow');
    if(accountIntelReturnScroll!=null)doc.scrollingElement.scrollTop=accountIntelReturnScroll;
  }catch(_){}
  accountIntelOverlay=null;
  accountIntelReturnScroll=null;
};
window.openProspectMessageChoice=function(audience,origin){
  const people=Array.isArray(audience)?audience:pSelectedContacts();
  if(!people.length)return toast('Select contacts first.');
  prospectMessageAudience={people,origin:origin||(Array.isArray(audience)?'segments':'prospects'),returnFocus:document.activeElement};
  S04UI.modal({title:'Generate messages',icon:'mail',wide:true,copy:`${people.length} selected contact${people.length===1?'':'s'}`,body:`<div class="pm-methods"><button class="pm-method pm-method-ai" onclick="startProspectMessages('smart')"><span class="pm-method-art" aria-hidden="true"><img src="./assets/message-generation/prospect-ai-choice-v2.png" width="76" height="76" alt="" draggable="false"></span><span class="pm-method-copy"><strong>Generate using AI</strong><small>Draft with contact and company context.</small></span><span class="pm-method-action">Choose messages ${ic('arrowR','ic sm')}</span></button><button class="pm-method pm-method-manual" onclick="startProspectMessages('prompt')"><span class="pm-method-art" aria-hidden="true"><img src="./assets/message-generation/prospect-manual-choice-v2.png" width="76" height="76" alt="" draggable="false"></span><span class="pm-method-copy"><strong>Write with a prompt</strong><small>Guide Savant with your own instructions.</small></span><span class="pm-method-action">Write prompt ${ic('arrowR','ic sm')}</span></button></div>`});
  document.querySelector('.s04-modal')?.classList.add('pm-choice-modal');
};
// Account Intelligence uses the same choice and message workspace, with its
// selected Philips contact(s) carried through rather than starting a new audience.
window.openAccountIntelMessageChoice=function(names){
  const selected=(Array.isArray(names)?names:[names]).filter(Boolean);
  if(!selected.length)return;
  const paper=typeof PAI_CONTACTS!=='undefined'&&Array.isArray(PAI_CONTACTS)?PAI_CONTACTS:[];
  const directory=typeof CONTACTS!=='undefined'&&Array.isArray(CONTACTS)?CONTACTS:[];
  const relationships=typeof PAI_RELATIONSHIPS!=='undefined'&&Array.isArray(PAI_RELATIONSHIPS)?PAI_RELATIONSHIPS:[];
  const external=typeof PAPER_AI!=='undefined'?PAPER_AI.externalContact:null;
  const audience=selected.map(name=>{
    const person=[external,...paper,...directory,...relationships].find(record=>record?.name===name)||{name,title:'Contact'};
    const account=person.accountName||person.company||(typeof ACCTS!=='undefined'?ACCTS.find(item=>item.id===person.acct)?.name:null)||'Philips';
    return {...person,accountName:account};
  });
  return window.openProspectMessageChoice(audience,'account-intelligence');
};
window.startProspectMessages=function(method){
  const audience=prospectMessageAudience;
  const people=audience?.people||pSelectedContacts();if(!people.length)return;
  closeModal();closePop();
  document.querySelector('.s04-modal')?.remove();
  if(audience?.origin==='account-intelligence')alignAccountIntelMessageWorkspace();
  SproutsMessageFlow.openSelected(people,method,audience?.origin||'prospects',audience?.returnFocus);
  prospectMessageAudience=null;
};

/* Saved Prospects drafts belong to each contact, including drafts from older bulk selections. */
window.ProspectMessageLibrary=(()=>{
  const STORAGE_KEY='sprouts-prospect-contact-messages:v1';
  const AUDIENCE_PREFIX='sprouts-prospect-messages:';
  const STEPS=[
    {id:'email-1',group:'Email',label:'Initial email',icon:'mail'},
    {id:'email-2',group:'Email',label:'First follow-up',icon:'mail'},
    {id:'email-3',group:'Email',label:'Second follow-up',icon:'mail'},
    {id:'linkedin-1',group:'LinkedIn',label:'Initial message',icon:'li'},
    {id:'linkedin-2',group:'LinkedIn',label:'First follow-up',icon:'li'},
    {id:'linkedin-3',group:'LinkedIn',label:'Second follow-up',icon:'li'},
    {id:'call',group:'Call script',label:'Talking points',icon:'phone'}
  ];
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const glyph=name=>typeof ic==='function'?ic(name,'ic sm'):'';
  const contactKey=person=>{
    const id=Number(person?.sourcePerson?.id??person?.id);
    if(Number.isInteger(id)&&id>0)return `contact:${id}`;
    return `name:${String(person?.account||person?.accountName||'').toLowerCase()}:${String(person?.name||'').toLowerCase()}`;
  };
  let store;
  function mergeDraft(data,draft){
    if(!draft||!Array.isArray(draft.recipients)||!draft.content)return;
    const savedAt=draft.createdAt||new Date(0).toISOString(),time=Date.parse(savedAt)||0;
    for(const person of draft.recipients){
      const key=contactKey(person),copies=draft.content[person.id]||{};
      const record=data.contacts[key]||{name:person.name||'Contact',company:person.account||person.accountName||'',title:person.title||'',email:person.email||'',messages:{}};
      for(const step of STEPS){
        const copy=copies[step.id];if(!copy?.body?.trim())continue;
        const prior=record.messages[step.id];
        if(!prior||time>=(Date.parse(prior.savedAt)||0))record.messages[step.id]={subject:copy.subject||'',body:copy.body,edited:!!copy.edited,savedAt};
      }
      if(Object.keys(record.messages).length){
        record.name=person.name||record.name;record.company=person.account||person.accountName||record.company;
        record.title=person.title||record.title;record.email=person.email||record.email;
        data.contacts[key]=record;
      }
    }
  }
  function load(){
    if(store)return store;
    try{const parsed=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');store=parsed?.version===1&&parsed.contacts?parsed:{version:1,contacts:{}}}
    catch(_){store={version:1,contacts:{}}}
    try{
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);if(!key?.startsWith(AUDIENCE_PREFIX))continue;
        try{mergeDraft(store,JSON.parse(localStorage.getItem(key)||'null'))}catch(_){}
      }
    }catch(_){}
    return store;
  }
  function saveDraft(draft){
    const data=load();mergeDraft(data,draft);
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data))}catch(_){}
    refreshVisibleRows();
    window.dispatchEvent?.(new Event('prospect-messages-updated'));
  }
  function recordFor(contact){
    const data=load(),record=data.contacts[contactKey(contact)];
    return record&&STEPS.some(step=>record.messages[step.id]?.body?.trim())?record:null;
  }
  function rowsFor(contact){
    const record=recordFor(contact);if(!record)return [];
    const rows=STEPS.flatMap(step=>record.messages[step.id]?.body?.trim()?[{...step,subject:record.messages[step.id].subject,body:record.messages[step.id].body}]:[]);
    const counts={};
    for(const row of rows)counts[row.group]=(counts[row.group]||0)+1;
    const positions={};
    return rows.map(row=>({...row,number:positions[row.group]=(positions[row.group]||0)+1,channelTotal:counts[row.group]}));
  }
  function messageButton(contact,count,attributes,generateLabel='Generate message'){
    return count?`<button type="button" class="btn ghost sm pm-view-messages" aria-label="View ${count} ${count===1?'message':'messages'} for ${escape(contact.name)}" ${attributes}>${glyph('mail')} View messages <span class="pm-view-count">${count}</span></button>`:`<button type="button" class="btn ghost sm pm-generate-message" aria-label="${escape(generateLabel)} for ${escape(contact.name)}" ${attributes}>${glyph('sparkle')} ${escape(generateLabel)}</button>`;
  }
  function columnCell(contact){
    const count=rowsFor(contact).length;
    return count?`<button type="button" class="btn ghost sm pm-view-messages" aria-label="View ${count} messages for ${escape(contact.name)}" onclick="event.stopPropagation();ProspectMessageLibrary.open(${Number(contact.id)})">${glyph('mail')} View messages <span class="pm-view-count">${count}</span></button>`:`<button type="button" class="btn ghost sm pm-generate-message" aria-label="Generate message for ${escape(contact.name)}" onclick="event.stopPropagation();ProspectMessageLibrary.generate(${Number(contact.id)},'prospects')">${glyph('sparkle')} Generate message</button>`;
  }
  function generate(contactId,origin='prospects'){
    const contact=CONTACTS.find(person=>person.id===Number(contactId));
    if(contact)window.openProspectMessageChoice([contact],origin);
  }
  function refreshVisibleRows(){
    document.querySelectorAll('#pgrid tbody tr[data-cid]').forEach(row=>{
      const contact=CONTACTS.find(person=>person.id===Number(row.dataset.cid)),cell=row.querySelector('.pm-messages-col');
      if(contact&&cell)cell.innerHTML=columnCell(contact);
    });
  }
  function open(contactId){
    const contact=CONTACTS.find(person=>person.id===Number(contactId));if(!contact)return;
    const record=recordFor(contact),rows=rowsFor(contact);
    if(!record||!rows.length){toast('No saved messages for this contact yet.');return}
    const groups=['Email','LinkedIn','Call script'].map(group=>({name:group,rows:rows.filter(row=>row.group===group)})).filter(group=>group.rows.length);
    const anchors=groups.map(group=>`<a href="#pm-saved-${group.name.toLowerCase().replace(/\W+/g,'-')}" onclick="ProspectMessageLibrary.jump(event,this)">${glyph(group.rows[0].icon)} ${escape(group.name)} <span>${group.rows.length}</span></a>`).join('');
    const timeline=rows.map((row,index)=>{
      const startsChannel=index>0&&rows[index-1].group!==row.group;
      const endsChannel=rows[index+1]?.group!==row.group;
      const group=groups.find(item=>item.name===row.group);
      const anchorId=`pm-saved-${row.group.toLowerCase().replace(/\W+/g,'-')}`;
      const divider=startsChannel?`<div id="${anchorId}" class="pm-channel-divider" role="separator" aria-label="${escape(row.group)} messages"><span class="pm-channel-divider-icon">${glyph(row.icon)}</span><strong>${escape(row.group)}</strong><small>${group.rows.length} ${group.rows.length===1?'message':'messages'}</small></div>`:'';
      return `${divider}<article ${index===0?`id="${anchorId}"`:''} class="pm-sequence-message pm-saved-message ${endsChannel?'is-channel-last':''}" aria-labelledby="pm-saved-step-${row.id}"><div class="pm-reader-tools"><span class="pm-sequence-step"><span class="pm-sequence-channel" data-channel="${row.id.split('-')[0]}">${glyph(row.icon)}</span><span><strong id="pm-saved-step-${row.id}">${escape(row.label)}</strong><small>${row.number} of ${row.channelTotal}</small></span></span></div>${row.subject?`<h5 class="pm-message-title">${escape(row.subject)}</h5>`:''}<div class="pm-reader-copy"><div class="mg-copy">${escape(row.body)}</div></div></article>`;
    }).join('');
    const body=`<div class="pm-saved-sequence"><nav class="pm-saved-anchors" aria-label="Message channels">${anchors}</nav><div class="pm-saved-timeline" role="region" aria-label="${escape(contact.name)}’s message sequence">${timeline}<div class="pm-sequence-end"><span class="pm-sequence-end-mark">${glyph('check')}</span><span>End of sequence</span></div></div></div>`;
    const footer=`<button class="btn ghost sm" onclick="S04UI.close()">Close</button><span class="sp"></span><button class="btn ghost sm" onclick="ProspectMessageLibrary.copy(${Number(contactId)})">${glyph('copy')} Copy all</button><button class="btn primary sm" onclick="ProspectMessageLibrary.exportCSV(${Number(contactId)})">${glyph('download')} Download CSV</button>`;
    S04UI.modal({title:`Messages for ${contact.name}`,copy:`${record.company} · ${rows.length} saved draft${rows.length===1?'':'s'}`,icon:'mail',wide:true,body,footer});
    const modal=document.querySelector('.s04-modal');modal?.classList.add('pm-saved-modal');
    const heading=modal?.querySelector('.s04-modal-heading');
    if(heading){
      const account=typeof acctById==='function'?acctById(contact.acct):null;
      const avatar=typeof contactAva==='function'?contactAva(contact):'';
      const logo=account&&typeof acctAva==='function'?acctAva(account):'';
      heading.querySelector('.ag-colored-glyph')?.replaceWith(Object.assign(document.createElement('span'),{className:'pm-saved-avatar',innerHTML:avatar}));
      const lead=heading.querySelector('.mo-lead');
      if(lead)lead.innerHTML=`<span class="pm-saved-company">${logo}<span>${escape(record.company)}</span></span><span aria-hidden="true">·</span><span>${rows.length} saved draft${rows.length===1?'':'s'}</span>`;
    }
  }
  function jump(event,anchor){
    event.preventDefault();document.querySelector(anchor.getAttribute('href'))?.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  function copyText(contactId){
    const contact=CONTACTS.find(person=>person.id===Number(contactId)),record=contact&&recordFor(contact);if(!record)return '';
    return rowsFor(contact).map(row=>`${row.group} · ${row.label}${row.subject?`\nSubject: ${row.subject}`:''}\n\n${row.body}`).join('\n\n————————————————————\n\n');
  }
  async function copy(contactId){
    const value=copyText(contactId);if(!value)return;
    try{await navigator.clipboard.writeText(value);toast('Messages copied.')}catch(_){toast('Copy unavailable. Download the CSV instead.')}
  }
  function csvFor(contact){
    const record=recordFor(contact);if(!record)return '';
    const cell=value=>{let text=String(value??'');if(/^[\s]*[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"'};
    const rows=rowsFor(contact).map(row=>[record.name,record.title,record.company,record.email,row.group,row.number,row.subject,row.body]);
    return '\uFEFF'+[['Contact','Title','Company','Email','Channel','Step','Subject','Message'],...rows].map(row=>row.map(cell).join(',')).join('\r\n');
  }
  function exportCSV(contactId){
    const contact=CONTACTS.find(person=>person.id===Number(contactId));if(!contact)return;
    const csv=csvFor(contact);if(!csv)return;
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');
    link.href=url;link.download=`${contact.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-messages.csv`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast(`${rowsFor(contact).length} messages exported.`);
  }
  window.addEventListener?.('storage',event=>{if(event.key===STORAGE_KEY||event.key?.startsWith(AUDIENCE_PREFIX)){store=null;refreshVisibleRows();window.dispatchEvent?.(new Event('prospect-messages-updated'))}});
  refreshVisibleRows();
  return {saveDraft,recordFor,rowsFor,columnCell,messageButton,generate,open,jump,copy,csvFor,exportCSV};
})();
window.addEventListener?.('prospect-messages-updated',()=>{
  if(typeof S==='undefined'||S.module!=='prospects'||S.pView!=='contacts'||!document.getElementById('pgrid'))return;
  renderPToolbar();renderPTable();if(S.pRail)renderPRail();
});
