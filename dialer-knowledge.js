/* Agent-scoped knowledge. Reuse the company library's assets and card anatomy. */
(function(host){
  'use strict';
  const E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const providers=[
    {id:'drive',name:'Google Drive',asset:'google-drive.png',count:'184 files',scope:'Sales enablement · Customer proof',hint:'Folders this agent can use',on:true},
    {id:'slides',name:'Google Slides',asset:'presentations.png',count:'27 decks',scope:'Product and sales decks',hint:'Decks this agent can use',on:true},
    {id:'onedrive',name:'OneDrive',asset:'onedrive.png',count:'2 files',scope:'Sales enablement',hint:'Folders this agent can use',on:false},
    {id:'slack',name:'Slack',asset:'slack.png',count:'2 channels',scope:'#sales-enablement, #product-updates',hint:'Channels this agent can use',on:false}
  ];
  const files=[
    ['product','PDF','Product overview.pdf','upload','12 Aug 2026','1.2 MB',12],
    ['cases','PDF','Razorpay case studies.pdf','drive','03 Aug 2026','4.8 MB',8],
    ['integration','DOC','Developer integration guide.docx','upload','28 Jul 2026','320 KB',5],
    ['pricing','XLS','Pricing & packaging.xlsx','upload','19 Jul 2026','88 KB',3],
    ['operations','PDF','Payment operations handbook.pdf','drive','07 Jul 2026','2.1 MB',2],
    ['finance','DOC','Finance automation playbook.docx','drive','24 Jun 2026','450 KB',1],
    ['security','PDF','Security & compliance overview.pdf','drive','20 Nov 2026','860 KB',0],
    ['demo','PDF','Product demo deck.pdf','slides','24 Nov 2026','2.8 MB',0],
    ['onedrive-overview','PDF','Enterprise product guide.pdf','onedrive','20 Nov 2026','2.4 MB',0],
    ['onedrive-proof','DOC','Customer success stories.docx','onedrive','18 Nov 2026','420 KB',0],
    ['slack-sales','DOC','Sales enablement answers','slack','26 Nov 2026','24 messages',0],
    ['slack-product','DOC','Product updates','slack','26 Nov 2026','18 messages',0]
  ].map(([id,kind,name,source,date,size,cites])=>({id,kind,name,source,date,size,cites}));
  function config(agent){
    if(!agent.knowledgeConfig){
      const sources=Object.fromEntries(providers.map(p=>[p.id,{connected:p.on,scope:p.scope,cadence:'Daily',account:'dharam@sprouts.ai',lastSynced:p.on?'12 min ago':''}]));
      agent.knowledgeConfig={sources,fileIds:agent.knowledge===false?[]:files.slice(0,6).filter(f=>f.source==='upload'||sources[f.source].connected).map(f=>f.id),uploads:[]};
    }
    return agent.knowledgeConfig;
  }
  function available(agent){const c=config(agent);return [...files,...c.uploads].filter(file=>file.source==='upload'||c.sources[file.source]?.connected);}
  function selectFile(agent,id){const c=config(agent);if(!available(agent).some(f=>f.id===id))return false;c.fileIds=c.fileIds.includes(id)?c.fileIds.filter(key=>key!==id):[...c.fileIds,id];return true;}
  function removeFile(agent,id){const c=config(agent);if(!c.fileIds.includes(id))return false;c.fileIds=c.fileIds.filter(key=>key!==id);return true;}
  function createPicker(agent){
    config(agent);
    const staged=JSON.parse(JSON.stringify(agent)),existing=new Set(config(agent).fileIds),selected=new Set();
    return {
      staged,selected,existing,
      toggle(id){if(existing.has(id)||!available(staged).some(file=>file.id===id))return false;selected.has(id)?selected.delete(id):selected.add(id);return true;},
      upload(uploads){const added=addUploads(staged,uploads);added.forEach(file=>selected.add(file.id));return added;},
      commit(){
        const c=config(agent),oldUploads=new Set(c.uploads.map(file=>file.id));
        c.uploads=config(staged).uploads.filter(file=>oldUploads.has(file.id)||selected.has(file.id)).map(file=>({...file}));
        const allowed=new Set(available(agent).map(file=>file.id)),ids=[...selected].filter(id=>allowed.has(id)&&!c.fileIds.includes(id));
        c.fileIds=[...new Set([...c.fileIds,...ids])];return ids.length;
      }
    };
  }
  function addUploads(agent,uploads){
    const c=config(agent),added=[];
    for(const file of uploads){
      const ext=file.name.split('.').at(-1).toLowerCase();
      if(!['pdf','doc','docx','ppt','pptx','xls','xlsx','csv','txt','md'].includes(ext)||file.size>20*1024*1024||!file.size)continue;
      const id='upload-'+encodeURIComponent(file.name)+'-'+file.size+'-'+(file.lastModified||0);
      if(c.uploads.some(item=>item.id===id))continue;
      const item={id,name:file.name,kind:ext==='pdf'?'PDF':['xls','xlsx','csv'].includes(ext)?'XLS':'DOC',source:'upload',date:'Just now',size:file.size>=1024*1024?(file.size/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(file.size/1024))+' KB',cites:0};
      c.uploads.push(item);c.fileIds.push(id);added.push(item);
    }
    return added;
  }
  const origin=file=>providers.find(p=>p.id===file.source)?.name||'Upload';
  function create({getAgent,getRoot,onChange,notify}){
    let query='',modal=null,returnFocus=null;
    const icon=name=>ic(name,'ic sm');
    const action=(label,key,attrs='',primary=false)=>`<button type="button" class="btn ${primary?'primary':'ghost'} sm" data-kb="${key}" ${attrs}>${label}</button>`;
    const searchField=(value,attrs,label)=>`<label class="ds-search ds-kb-search">${icon('search')}<input type="search" ${attrs} value="${E(value)}" placeholder="Search documents" aria-label="${label}"></label>`;
    function fileRow(file,side){
      return `<article class="pze-kb-file" data-kb-document="${E(file.id)}"><span class="pze-kb-file-kind"><img src="assets/personalization/file-icons/${file.kind.toLowerCase()}.png" alt="${file.kind}"></span><span class="pze-kb-file-copy"><strong title="${E(file.name)}">${E(file.name)}</strong><span class="pze-kb-file-meta"><em class="pze-kb-origin">${origin(file)}</em>${E(file.date)} · ${E(file.size)}</span></span><span class="pze-kb-file-side">${side}</span></article>`;
    }
    const matches=(file,value)=>[file.name,origin(file)].join(' ').toLowerCase().includes(value.trim().toLowerCase());
    function view(extra=''){
      const agent=getAgent(),c=config(agent),connected=available(agent).filter(file=>c.fileIds.includes(file.id)),rows=connected.filter(file=>matches(file,query));
      return `<div class="ds-agent-content ds-knowledge"><header class="ds-agent-section-heading ds-knowledge-heading"><div><h2>Knowledge</h2><p>Choose the documents this agent can use to answer questions.</p></div>${action(icon('plus')+' Connect source','sources','',true)}</header>
        <section class="ds-card pze-kb-library" aria-labelledby="ds-kb-connected"><header class="pze-kb-library-head"><div class="pze-kb-heading"><h3 id="ds-kb-connected">${icon('sources')}Connected sources</h3><span>${query?rows.length+' of ':''}${connected.length} ${connected.length===1?'document':'documents'}</span></div>${searchField(query,'data-kb-search','Search connected sources')}</header><div class="pze-kb-files">${rows.map(file=>fileRow(file,`<span class="ds-kb-indexed">Indexed</span>${action(icon('x'),'remove',`data-file="${E(file.id)}" aria-label="Disconnect ${E(file.name)}"` )}`)).join('')||`<div class="ds-kb-empty">${icon(query?'search':'sources')}<strong>${query?'No documents match your search':'No sources connected'}</strong><p>${query?'Try a document name or source.':'Choose documents from the content library or upload a new one.'}</p>${query?action('Clear search','clear-search'):action(icon('plus')+' Connect source','sources')}</div>`}</div></section>${extra}</div>`;
    }
    function openDialog(trigger){
      modal?.close();returnFocus=trigger;
      const owner=getAgent(),picker=createPicker(owner),dialog=document.createElement('dialog');modal=dialog;let pickerQuery='';
      dialog.className='ds ds-dialog ds-knowledge-dialog';dialog.setAttribute('aria-labelledby','ds-kb-dialog-title');document.body.append(dialog);
      const validOwner=()=>getAgent()===owner&&getRoot()?.isConnected;
      function close(){dialog.close();}
      const observer=host.MutationObserver?new host.MutationObserver(()=>{if(!getRoot()?.isConnected)close();}):null;
      const content=document.getElementById('content');if(content)observer?.observe(content,{childList:true});
      function renderDialog({reset=false,reveal=''}={}){
        const listScroll=dialog.querySelector('.ds-kb-picker-files')?.scrollTop||0,bodyScroll=dialog.querySelector('.ds-kb-dialog-body')?.scrollTop||0;
        const library=available(picker.staged),rows=library.filter(file=>matches(file,pickerQuery)).sort((a,b)=>Number(picker.existing.has(a.id)||picker.selected.has(a.id))-Number(picker.existing.has(b.id)||picker.selected.has(b.id))),count=picker.selected.size;
        dialog.innerHTML=`<header><div><h2 id="ds-kb-dialog-title">Connect source</h2><p>Choose documents from your content library or upload a new document.</p></div>${action(icon('x'),'close','aria-label="Close document picker"')}</header><div class="ds-kb-dialog-body"><div class="ds-kb-picker-toolbar">${searchField(pickerQuery,'data-kb-picker-search','Search content library')}${action(icon('export')+' Upload document','upload')}<input type="file" data-kb-upload hidden multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.md"></div><div class="pze-kb-heading"><h3>Browse documents</h3><span>${pickerQuery?rows.length+' of ':''}${library.length} documents</span></div><div class="pze-kb-files ds-kb-picker-files" aria-label="Library documents">${rows.map(file=>{
          const connected=picker.existing.has(file.id);
          return fileRow(file,`${connected?'<span class="ds-kb-connected-label">Connected</span>':''}${host.SproutsCheckbox.render('Select '+file.name,connected||picker.selected.has(file.id),false,`data-kb-choice="${E(file.id)}" ${connected?'disabled':''}`)}`);
        }).join('')||`<div class="ds-kb-empty">${icon('search')}<strong>No documents match your search</strong><p>Try another name or upload a document.</p>${action('Clear search','clear-picker-search')}</div>`}</div><p class="ds-kb-upload-error" role="alert" hidden></p></div><footer><span class="ds-kb-selection" role="status">${count} ${count===1?'document':'documents'} selected</span><span class="ds-fill"></span>${action('Cancel','close')}${action(count>1?'Connect '+count+' sources':'Connect source','apply',count?'':'disabled',true)}</footer>`;
        const list=dialog.querySelector('.ds-kb-picker-files'),body=dialog.querySelector('.ds-kb-dialog-body');
        if(list)list.scrollTop=reset?0:listScroll;if(body)body.scrollTop=reset?0:bodyScroll;
        if(reveal)dialog.querySelector(`[data-kb-document="${CSS.escape(reveal)}"]`)?.scrollIntoView({block:'nearest'});
      }
      dialog.addEventListener('click',event=>{
        const target=event.target.closest('button');if(!target||target.disabled)return;
        if(!validOwner())return close();
        if(target.hasAttribute('data-kb-choice')){if(picker.toggle(target.dataset.kbChoice)){const id=target.dataset.kbChoice;renderDialog();dialog.querySelector(`[data-kb-choice="${CSS.escape(id)}"]`)?.focus({preventScroll:true});}return;}
        if(target.dataset.kb==='close')return close();
        if(target.dataset.kb==='upload')return dialog.querySelector('[data-kb-upload]').click();
        if(target.dataset.kb==='clear-picker-search'){pickerQuery='';renderDialog({reset:true});dialog.querySelector('[data-kb-picker-search]')?.focus({preventScroll:true});return;}
        if(target.dataset.kb==='apply'&&picker.selected.size){const count=picker.commit();onChange();close();notify(count+' '+(count===1?'document connected':'documents connected')+' to this agent.');}
      });
      dialog.addEventListener('input',event=>{
        const input=event.target;if(!input.hasAttribute('data-kb-picker-search'))return;
        pickerQuery=input.value;const start=input.selectionStart,end=input.selectionEnd;renderDialog({reset:true});
        const next=dialog.querySelector('[data-kb-picker-search]');next?.focus({preventScroll:true});if(start!=null)next?.setSelectionRange(start,end);
      });
      dialog.addEventListener('change',event=>{
        if(!event.target.matches('[data-kb-upload]'))return;
        if(!validOwner())return close();
        const added=picker.upload(Array.from(event.target.files||[]));
        if(added.length){pickerQuery='';renderDialog({reveal:added[0].id});dialog.querySelector(`[data-kb-choice="${CSS.escape(added[0].id)}"]`)?.focus({preventScroll:true});}
        else {const error=dialog.querySelector('[role=alert]');error.hidden=false;error.textContent='Choose a supported file under 20 MB that is not already in this library.';event.target.value='';}
      });
      dialog.addEventListener('close',()=>{observer?.disconnect();dialog.remove();if(modal===dialog)modal=null;if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});else getRoot()?.querySelector('[data-kb="sources"]')?.focus({preventScroll:true});},{once:true});
      renderDialog();dialog.showModal();
    }
    function click(target){
      if(!target.dataset.kb)return false;
      if(target.dataset.kb==='sources')openDialog(target);
      if(target.dataset.kb==='remove'&&removeFile(getAgent(),target.dataset.file)){onChange();getRoot()?.querySelector('[data-kb="sources"]')?.focus({preventScroll:true});}
      if(target.dataset.kb==='clear-search'){query='';onChange(false);getRoot().querySelector('[data-kb-search]')?.focus({preventScroll:true});}
      return true;
    }
    function search(el){if(!el.hasAttribute('data-kb-search'))return false;query=el.value;const start=el.selectionStart,end=el.selectionEnd;onChange(false);const input=getRoot().querySelector('[data-kb-search]');input?.focus({preventScroll:true});if(start!=null)input?.setSelectionRange(start,end);return true;}
    return {view,click,search,close(){modal?.close();}};
  }
  host.SproutsAgentKnowledge={create,config,available,selectFile,removeFile,createPicker,addUploads};
  if(typeof module!=='undefined')module.exports=host.SproutsAgentKnowledge;
})(typeof window!=='undefined'?window:globalThis);
