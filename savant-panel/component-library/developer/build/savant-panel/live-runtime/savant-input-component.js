/* Standalone input study. Preview state only: no model calls, microphone access or uploads. */
(() => {
  const inputIcons=SavantLucide;
  // Lucide user-search, matching the rest of the outline controls.
  const host=document.querySelector('#input-component');
  const icon=name=>inputIcons[name]||'';
  const suggestions=[
    {label:'Draft an outreach message',icon:'wand-sparkles'},
    {label:'Summarize this account',icon:'scan-text'},
    {label:'Find relevant contacts',icon:'user-search'}
  ];
  host.innerHTML=`
    <div class="motion-preview-controls">
      <span class="motion-preview-label">Input state</span>
      <div class="motion-state-picker" role="group" aria-label="Input preview state">
        <button type="button" data-input-example="empty" aria-pressed="false">Empty</button>
        <button type="button" data-input-example="attachments" aria-pressed="true">With attachments</button>
      </div>
      <div class="motion-state-picker" role="group" aria-label="Input glow placement">
        <button type="button" data-glow-choice="inside" aria-pressed="true">Inside</button>
        <button type="button" data-glow-choice="behind" aria-pressed="false">Behind</button>
      </div>
    </div>
    <div class="input-suggestions" role="group" aria-label="Suggested prompts">
      ${suggestions.map(item=>`<button class="input-suggestion" type="button" data-suggestion="${item.label}">${icon(item.icon)}<span>${item.label}</span></button>`).join('')}
    </div>
    <div class="input-composer-shell has-notice" id="input-composer-shell">
      <div class="input-notice" id="input-notice" role="status" aria-live="polite">
        <svg class="input-notice-ring" viewBox="0 0 24 24" role="img" aria-label="90 percent of AI credits used"><circle class="input-notice-track" cx="12" cy="12" r="9"/><circle class="input-notice-progress" cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="90 100" transform="rotate(-90 12 12)"/></svg>
        <div class="input-notice-copy"><strong>90% AI credits used.</strong><span>You’re nearing your limit.</span></div>
        <button class="input-notice-dismiss" id="input-notice-dismiss" type="button" aria-label="Dismiss credit notice" title="Dismiss notice">${icon('x')}</button>
      </div>
    <div class="input-composer" id="input-composer">
      <div class="savant-idle-wash" aria-hidden="true"></div>
      <div class="input-attachments" id="input-attachments" aria-label="Attachments"></div>
      <div class="input-reply" id="input-reply" role="group" aria-label="Replying to Savant" hidden>
        <span class="input-reply-icon" aria-hidden="true">${icon('reply')}</span>
        <span class="input-reply-copy"><span class="input-reply-label">Replying to Savant</span><span class="input-reply-preview" id="input-reply-preview"></span></span>
        <button class="input-reply-dismiss" id="input-reply-dismiss" type="button" aria-label="Cancel reply" title="Cancel reply">${icon('x')}</button>
      </div>
      <textarea class="input-message" id="input-message" rows="1" aria-label="Message Savant" placeholder="Ask Savant…" spellcheck="false">Generate JSON from these visual references</textarea>
      <div class="input-bottom">
        <div class="input-bottom-left">
          <button class="input-tool" id="input-add" aria-label="Add context" title="Add files, skills or connectors" aria-haspopup="menu" aria-expanded="false" aria-controls="input-add-menu">${icon('plus')}</button>
          <span class="input-divider" aria-hidden="true"></span>
          <button class="input-tool input-plan" type="button" aria-label="Plan first" data-tooltip="Create a plan" aria-pressed="false" data-input-mode="Plan first"><span class="input-plan-light" aria-hidden="true">${icon('lightbulb')}<span class="input-plan-rays"><i></i><i></i><i></i><i></i><i></i></span></span></button>
        </div>
        <div class="input-bottom-right">
          <button class="input-tool" aria-label="Dictation" title="Dictate a message" aria-pressed="false" data-input-mode="Dictation">${icon('mic')}</button>
          <button class="input-tool" aria-label="Voice mode" title="Start a voice conversation" aria-pressed="false" data-input-mode="Voice mode">${icon('audio-lines')}</button>
          <button class="input-send" id="input-send" aria-label="Send message" title="Send message">${icon('arrow-up')}</button>
        </div>
      </div>
      <input type="file" id="input-files" multiple hidden>
    </div>
    </div>
    <div class="add-menu input-add-menu" id="input-add-menu" hidden><div class="menu-scroll" id="input-add-list" role="menu" aria-label="Add to Savant"></div></div>
    <p class="input-caption">Component preview · messages and control selections stay on this page.</p>
    <p class="input-status" id="input-status" role="status" aria-live="polite"></p>
    <dialog class="input-image-viewer sv-file-dialog" data-kind="image" id="input-image-viewer" aria-labelledby="input-viewer-title" aria-describedby="input-viewer-help">
      <p class="input-viewer-a11y" id="input-viewer-help">Use the left and right arrow keys to browse. Press Escape to close.</p>
      <header class="sv-file-header">
        <span class="sv-file-format" id="input-viewer-format" aria-hidden="true">IMAGE</span>
        <div class="sv-file-heading"><h2 id="input-viewer-title"></h2><p id="input-viewer-meta"></p></div>
        <a class="sv-file-control" id="input-viewer-download" aria-label="Download original image" title="Download original image" hidden>${icon('download')}</a>
        <button class="sv-file-control input-viewer-close" type="button" aria-label="Close image preview" title="Close image preview (Esc)" autofocus>${icon('x')}</button>
      </header>
      <div class="sv-file-body"><div class="input-viewer-stage" id="input-viewer-stage"></div></div>
      <footer class="sv-file-footer">
        <span class="sv-file-local">Available in this chat</span>
        <div class="sv-file-navigation">
          <button class="sv-file-control" id="input-viewer-previous" type="button" aria-label="Previous image" title="Previous image (←)">${icon('chevron-left')}</button>
          <span class="sv-file-count" id="input-viewer-count" role="status" aria-live="polite" aria-atomic="true"></span>
          <button class="sv-file-control" id="input-viewer-next" type="button" aria-label="Next image" title="Next image (→)">${icon('chevron-right')}</button>
        </div>
      </footer>
    </dialog>`;

  const message=host.querySelector('#input-message'),send=host.querySelector('#input-send'),fileInput=host.querySelector('#input-files');
  const attachments=host.querySelector('#input-attachments'),composer=host.querySelector('#input-composer'),feedback=host.querySelector('#input-status');
  const replyStrip=host.querySelector('#input-reply'),replyPreview=host.querySelector('#input-reply-preview');
  const composerMotion=window.SavantComposerMotion.create(composer);
  let resizeFrame=0,composerWidth=0,composerBusy=false;
  function resizeMessage(){composerMotion.change(resizeMessageContent);}
  function resizeMessageContent(){
    if(!message.getClientRects().length||composer.classList.contains('is-dictating'))return;
    const scrollTop=message.scrollTop;
    composer.prepareTextLayout?.();
    // Measure content at the current width; the one-line minimum never changes on focus.
    message.style.height='0px';
    const contentHeight=message.scrollHeight,height=Math.max(28,Math.min(120,contentHeight));
    message.style.height=height+'px';message.style.overflowY=contentHeight>120?'auto':'hidden';
    message.scrollTop=contentHeight>height?(document.activeElement===message&&message.selectionEnd===message.value.length?message.scrollHeight:scrollTop):0;
  }
  function scheduleMessageResize(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resizeMessage();});}
  new ResizeObserver(entries=>{
    const width=entries[0].contentRect.width;
    if(width!==composerWidth){composerWidth=width;scheduleMessageResize();}
  }).observe(composer);
  window.addEventListener('resize',scheduleMessageResize);
  document.fonts?.ready.then(scheduleMessageResize);
  const skillContext=document.createElement('div');
  skillContext.className='input-skill-context';skillContext.hidden=true;
  skillContext.setAttribute('role','group');skillContext.setAttribute('aria-label','Selected skill');
  const skillLabel=document.createElement('span');skillLabel.className='input-skill-context-label';
  const skillRemove=document.createElement('button');skillRemove.className='input-skill-context-remove';skillRemove.type='button';
  skillRemove.innerHTML=icon('x');skillRemove.setAttribute('aria-label','Remove selected skill');
  skillContext.append(skillLabel,skillRemove);message.before(skillContext);
  let selectedSkill=null;
  const skillSlug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  function renderSkill(){composerMotion.change(renderSkillContent);}
  function renderSkillContent(){
    skillContext.hidden=!selectedSkill;skillLabel.textContent=selectedSkill?.name||'';
    skillRemove.setAttribute('aria-label',selectedSkill?'Remove '+selectedSkill.name+' skill':'Remove selected skill');
    composer.classList.toggle('has-skill',!!selectedSkill);updateSendState();
  }
  function stageSkill(skill){
    if(window.__SAVANT_LIVE__&&!window.SavantLiveBridge?.capabilities.skills){feedback.textContent='Skills have not been connected for this workspace.';return;}
    if(!skill||typeof skill.name!=='string'||!skill.name.trim())return;
    selectedSkill={name:skill.name.trim(),slug:skillSlug(String(skill.slug||skill.name))};renderSkill();
    feedback.textContent=selectedSkill.name+' selected. Add details or send when ready.';
    focusComposer();return {...selectedSkill};
  }
  function clearSkill(){selectedSkill=null;renderSkill();}
  skillRemove.addEventListener('click',()=>{clearSkill();feedback.textContent='Skill removed. Your draft is unchanged.';focusComposer();});
  host.querySelector('#input-notice-dismiss').addEventListener('click',()=>{
    host.querySelector('#input-notice').hidden=true;host.querySelector('#input-composer-shell').classList.remove('has-notice');message.focus();
  });
  let replyTarget=null;
  function setReply(target,focus=false){composerMotion.change(()=>setReplyContent(target,focus));}
  function setReplyContent(target,focus=false){
    replyTarget=target&&typeof target.text==='string'&&target.text.trim()?{id:target.id||null,text:target.text}:null;
    replyStrip.hidden=!replyTarget;composer.classList.toggle('has-reply',!!replyTarget);
    replyPreview.textContent=replyTarget?.text||'';replyPreview.title=replyTarget?.text||'';
    if(replyTarget)message.setAttribute('aria-describedby','input-reply-preview');else message.removeAttribute('aria-describedby');
    syncIdleWash();
    if(focus)message.focus();
  }
  host.querySelector('#input-reply-dismiss').addEventListener('click',()=>{setReply(null,true);feedback.textContent='Reply removed. Your draft and attachments are unchanged.';});
  // A conversation's Reply action can provide its original message without changing the draft.
  host.addEventListener('savant-reply',event=>setReply(event.detail,true));
  const exampleText=`Savant review notes

Improve the existing Savant experience with the missing Sprouts interactions. Keep this a focused UI pass.

Plan first should feel like an interactive mode. Clearly distinguish the available, inactive and active states, and make the active mode visible around the composer.

Screenshots should be easy to paste and inspect. Provide useful attachment previews and an expanded view with previous and next navigation.

Skills belong directly in the plus menu. Give users a discoverable entry point to Memory from inside Savant.

Add usable in-chat controls for permission requests, one-click confirmations and questions. Undo should restore the earlier query and result set, with a clear acknowledgement.

Preserve the existing computer-use presentation and animations. Use the current Global Search typography and keep the interactions consistent with Sprouts.`;
  let files=[{id:'rose',name:'Reference 1',art:'rose'},{id:'blue',name:'Reference 2',art:'blue'},{id:'sun',name:'Reference 3',art:'sun'},{id:'pasted-example',name:'Savant review notes',text:exampleText}];
  const imageViewer=host.querySelector('#input-image-viewer'),viewerStage=host.querySelector('#input-viewer-stage');
  const viewerTitle=host.querySelector('#input-viewer-title'),viewerCount=host.querySelector('#input-viewer-count');
  const viewerPrevious=host.querySelector('#input-viewer-previous'),viewerNext=host.querySelector('#input-viewer-next');
  let viewedImageId=null,viewerTrigger=null,backdropPointerDown=false,viewerRestoreFocus=true;
  let conversationGallery=null;
  // Keep original bytes and a usable typed card even if the preview bundle fails to load.
  function fileKind(file){
    if(window.SavantFiles)return SavantFiles.kind(file);
    if(file.kind)return file.kind;
    const ext=(file.extension||file.name?.split('.').pop()||'').toLowerCase(),type=file.type||'';
    if((file.url&&!file.blob&&!file.extension&&!type&&!file.name?.includes('.'))||file.art||type.startsWith('image/')||/^(png|jpe?g|webp|gif|svg|avif|bmp|heic)$/.test(ext))return 'image';
    if(type==='application/pdf'||ext==='pdf')return 'pdf';
    if(type.startsWith('video/')||/^(mp4|mov|webm|m4v|avi|mkv)$/.test(ext))return 'video';
    if(type.startsWith('audio/')||/^(mp3|wav|m4a|ogg|aac|flac|aiff)$/.test(ext))return 'audio';
    if(/^(xlsx|xls|xlsm|csv|tsv|ods)$/.test(ext))return 'sheet';
    if(/^(docx|doc|odt|rtf)$/.test(ext))return 'document';
    if(/^(pptx|ppt|odp)$/.test(ext))return 'slides';
    if(/^(zip|rar|7z|gz|tar)$/.test(ext))return 'archive';
    if(type.startsWith('text/')||/^(txt|md|json|yaml|yml|xml|html|css|js|ts|py|log|sql)$/.test(ext))return 'text';
    return 'file';
  }
  function fileTypeLabel(file){return window.SavantFiles?.typeLabel?.(file)||(file.extension||(/\./.test(file.name||'')?file.name.split('.').pop():'')||({image:'IMAGE',sheet:'SHEET',document:'DOC',slides:'SLIDES',video:'VIDEO',audio:'AUDIO',archive:'ZIP',text:'TXT',pdf:'PDF'}[fileKind(file)]||'FILE')).toUpperCase();}
  let previewBundle=null,previewRequest=0;
  function ensureFilePreview(){
    if(window.SavantFiles)return Promise.resolve(window.SavantFiles);
    if(previewBundle)return previewBundle;
    previewBundle=new Promise((resolve,reject)=>{
      const script=document.createElement('script');let timer;
      const finish=error=>{clearTimeout(timer);script.onload=script.onerror=null;if(error){script.remove();previewBundle=null;reject(error);}else resolve(window.SavantFiles);};
      script.src='./savant-files.js?v=20261104-family-8';
      script.onload=()=>finish(window.SavantFiles?null:new Error('File preview could not start. Select the file to try again.'));
      script.onerror=()=>finish(new Error('File preview could not load. Select the file to try again.'));
      timer=setTimeout(()=>finish(new Error('File preview is taking too long. Select the file to try again.')),8000);document.head.append(script);
    });return previewBundle;
  }
  function previewFile(file,gallery,trigger){
    closeAddMenu();const request=++previewRequest,owner=inputExample;
    trigger?.setAttribute('aria-busy','true');
    ensureFilePreview().then(service=>{
      if(request!==previewRequest||owner!==inputExample||!trigger?.isConnected)return;
      service.open(file,gallery,trigger);
    }).catch(error=>{if(request===previewRequest&&owner===inputExample)feedback.textContent=error.message;})
      .finally(()=>trigger?.removeAttribute('aria-busy'));
  }
  function fileCard(file,{sent=false,onOpen}={}){
    if(window.SavantFiles)return SavantFiles.card(file,{sent,onOpen});
    const button=document.createElement('button');button.type='button';button.className='sv-file-card'+(sent?' sv-file-sent':'');button.setAttribute('aria-label','Preview '+file.name);button.setAttribute('aria-haspopup','dialog');button.title=file.name;
    button.classList.add('sv-attachment-card');button.dataset.kind=fileKind(file);button.dataset.tooltip=file.name;
    const glyphName={pdf:'file-text',sheet:'table-2',video:'play',audio:'audio-lines',archive:'file-archive',slides:'panel-bottom',text:'scan-text'}[fileKind(file)]||'file-text';
    const makeGlyph=()=>{const glyph=document.createElement('span');glyph.className='sv-file-icon';glyph.dataset.kind=fileKind(file);glyph.setAttribute('aria-hidden','true');glyph.innerHTML=icon(glyphName)||icon('file-text');return glyph;};
    const cover=document.createElement('span');cover.className='sv-attachment-cover';cover.append(makeGlyph());
    const caption=document.createElement('span');caption.className='sv-attachment-caption';const name=document.createElement('span');name.className='sv-file-name';name.textContent=file.name;
    caption.append(makeGlyph(),name);const badge=document.createElement('span');badge.className='sv-attachment-type';badge.textContent=fileTypeLabel(file);badge.setAttribute('aria-hidden','true');button.append(cover,caption,badge);button.addEventListener('click',()=>onOpen?.(button));return button;
  }
  const imageFiles=()=>(conversationGallery||files).filter(file=>fileKind(file)==='image');
  host.addEventListener('savant-preview-image',event=>{conversationGallery=event.detail.files;openImageViewer(event.detail.file,event.detail.trigger);});
  // Navigation belongs to the shared footer; no media-relative positioning.
  function positionViewerNavigation() {}
  let viewerGeneration=0,viewerMedia=null,viewerAnimations=[],viewerPending=null;
  function cancelViewerTransition(){
    viewerAnimations.forEach(animation=>animation.cancel());viewerAnimations=[];
  }
  function resetViewerMedia(){
    viewerGeneration++;if(viewerPending){viewerPending.onload=viewerPending.onerror=null;viewerPending=null;}
    cancelViewerTransition();viewerMedia=null;viewerStage.removeAttribute('aria-busy');
  }
  function renderViewedImage(direction=0){
    const images=imageFiles(),index=images.findIndex(file=>file.id===viewedImageId),file=images[index];
    if(!file){closeImageViewer();return;}
    const token=++viewerGeneration;
    if(viewerPending){viewerPending.onload=viewerPending.onerror=null;viewerPending=null;}
    viewerStage.querySelectorAll('.input-viewer-loading').forEach(node=>node.remove());
    viewerPrevious.disabled=index===0;viewerNext.disabled=index===images.length-1;
    // Optional chrome queries keep the standalone rendering contract usable.
    const chrome=typeof imageViewer==='undefined'?null:imageViewer;
    const format=chrome?.querySelector?.('#input-viewer-format'),metadata=chrome?.querySelector?.('#input-viewer-meta'),download=chrome?.querySelector?.('#input-viewer-download');
    const extension=/\./.test(file.name||'')?file.name.split('.').pop().toUpperCase():file.type?.split('/')[1]?.toUpperCase()||'IMAGE';
    if(format){format.textContent=extension;format.dataset.kind='image';}
    if(metadata){const size=Number.isFinite(file.size)?(file.size<1024?file.size+' B':file.size<1048576?(file.size/1024).toFixed(1)+' KB':(file.size/1048576).toFixed(1)+' MB'):'';metadata.textContent=[extension,size].filter(Boolean).join(' · ');}
    if(download){download.hidden=!file.url;if(file.url){download.href=file.url;download.download=file.name;}else{download.removeAttribute('href');download.removeAttribute('download');}}
    viewerTitle.textContent=file.name;viewerTitle.title=file.name;

    const current=()=>token===viewerGeneration&&viewedImageId===file.id&&imageFiles().some(item=>item.id===file.id);
    const commit=media=>{
      if(!current())return;
      viewerPending=null;viewerStage.removeAttribute('aria-busy');
      viewerStage.querySelectorAll('.input-viewer-loading').forEach(node=>node.remove());
      // Retarget from the strongest visible layer during rapid navigation.
      const previous=[...viewerStage.querySelectorAll('[data-viewer-media]')].map(node=>({node,opacity:Number(getComputedStyle(node).opacity),transform:getComputedStyle(node).transform})).sort((a,b)=>b.opacity-a.opacity)[0];
      cancelViewerTransition();
      [...viewerStage.children].forEach(node=>{if(node!==previous?.node)node.remove();});
      viewerMedia=media;media.dataset.viewerMedia='true';viewerStage.append(media);
      viewerTitle.textContent=file.name;viewerTitle.title=file.name;
      viewerCount.textContent=`Image ${index+1} / ${images.length}`;viewerCount.setAttribute('aria-label',`Image ${index+1} of ${images.length}`);
      positionViewerNavigation();
      if(previous&&direction&&media.animate&&!document.hidden){
        previous.node.setAttribute('aria-hidden','true');
        const options={duration:200,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'};
        const outgoing=previous.node.animate([{opacity:previous.opacity,transform:previous.transform},{opacity:0,transform:`translateX(${-direction*12}px)`}],options);
        const incoming=media.animate([{opacity:0,transform:`translateX(${direction*12}px)`},{opacity:1,transform:'translateX(0)'}],options);
        viewerAnimations=[outgoing,incoming];
        incoming.onfinish=()=>{if(!current())return;previous.node.remove();cancelViewerTransition();};
      }else if(previous)previous.node.remove();
    };
    if(file.url){
      const image=document.createElement('img');image.alt=file.name;image.draggable=false;viewerPending=image;
      viewerStage.setAttribute('aria-busy','true');
      const loading=document.createElement('p');loading.className='input-viewer-state input-viewer-loading';loading.textContent='Loading image…';loading.setAttribute('role','status');viewerStage.append(loading);
      let resolving=false;
      const fail=()=>{if(!current())return;const error=document.createElement('p');error.className='input-viewer-state';error.textContent='This image couldn’t be displayed.';error.setAttribute('role','status');commit(error);};
      image.onload=async()=>{
        if(resolving||!current())return;resolving=true;
        try{await image.decode?.();}catch(_){if(!image.naturalWidth){fail();return;}}
        if(current())image.naturalWidth?commit(image):fail();
      };
      image.onerror=fail;image.src=file.url;
      if(image.complete)image.naturalWidth?image.onload():fail();
    }else{
      const art=document.createElement('div');art.className='input-viewer-art input-art-'+file.art;art.setAttribute('role','img');art.setAttribute('aria-label',file.name);commit(art);
    }
  }
  function openImageViewer(file,trigger){
    closeAddMenu();resetViewerMedia();viewerRestoreFocus=true;viewerStage.replaceChildren();viewedImageId=file.id;viewerTrigger=trigger;
    delete imageViewer.dataset.arrowNavigation;renderViewedImage();imageViewer.showModal();positionViewerNavigation();
  }
  function closeImageViewer(options={}){resetViewerMedia();viewerRestoreFocus=options.restoreFocus!==false;if(imageViewer.open)imageViewer.close();}
  function moveViewedImage(direction){
    const images=imageFiles(),index=images.findIndex(file=>file.id===viewedImageId),next=images[index+direction];
    if(next){const focused=document.activeElement===viewerPrevious||document.activeElement===viewerNext;viewedImageId=next.id;renderViewedImage(direction);if(focused)(direction>0?(viewerNext.disabled?viewerPrevious:viewerNext):(viewerPrevious.disabled?viewerNext:viewerPrevious)).focus({preventScroll:true});}
  }
  viewerPrevious.addEventListener('click',()=>moveViewedImage(-1));
  viewerNext.addEventListener('click',()=>moveViewedImage(1));
  host.querySelector('.input-viewer-close').addEventListener('click',closeImageViewer);
  imageViewer.addEventListener('keydown',event=>{
    if(event.altKey||event.metaKey||event.ctrlKey)return;
    if(event.key==='Tab')delete imageViewer.dataset.arrowNavigation;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){imageViewer.dataset.arrowNavigation='true';event.preventDefault();moveViewedImage(event.key==='ArrowLeft'?-1:1);}
    // The native dialog owns Tab, including the original-download link.

  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){viewerAnimations.forEach(animation=>animation.finish());}});
  window.addEventListener('pagehide',closeImageViewer);
  const isViewerBackdrop=event=>event.target===imageViewer||event.target===viewerStage;
  imageViewer.addEventListener('pointerdown',event=>{backdropPointerDown=isViewerBackdrop(event);});
  imageViewer.addEventListener('click',event=>{if(backdropPointerDown&&isViewerBackdrop(event))closeImageViewer();backdropPointerDown=false;});
  imageViewer.addEventListener('close',()=>{if(imageViewer.open)return;resetViewerMedia();viewerStage.replaceChildren();viewedImageId=null;conversationGallery=null;if(viewerRestoreFocus)(viewerTrigger?.isConnected?viewerTrigger:message).focus({preventScroll:true});viewerTrigger=null;});
  function renderAttachments(focusIndex){composerMotion.change(()=>renderAttachmentNodes(focusIndex));}
  function scrollAttachmentIntoStrip(item){
    if(!item)return;const left=item.offsetLeft,right=left+item.offsetWidth;
    if(left<attachments.scrollLeft)attachments.scrollLeft=left;
    else if(right>attachments.scrollLeft+attachments.clientWidth)attachments.scrollLeft=right-attachments.clientWidth;
  }
  const attachmentRevocations=new Map();
  function removeAttachment(file){
    const index=files.findIndex(item=>item.id===file.id);if(index<0)return;
    const previewIndex=imageFiles().findIndex(item=>item.id===file.id);
    files=files.filter(item=>item.id!==file.id);
    if(imageViewer.open&&!conversationGallery){
      if(viewedImageId===file.id){const images=imageFiles();viewedImageId=images[Math.min(previewIndex,images.length-1)]?.id||null;}
      renderViewedImage();
    }
    if(file.ownedURL||file.url?.startsWith('blob:'))attachmentRevocations.set(file.id,file.url);
    renderAttachments(index);feedback.textContent=file.name+' removed.';
  }
  function renderAttachmentNodes(focusIndex){
    const nodes=new Map([...attachments.children].map(node=>[node.dataset.attachmentId,node]));
    const ids=new Set(files.map(file=>file.id));
    for(const [id,node] of nodes)if(!ids.has(id)){const url=attachmentRevocations.get(id);attachmentRevocations.delete(id);composerMotion.exit(node,()=>{if(url)URL.revokeObjectURL(url);});node.remove();}
    attachments.hidden=!files.length;
    files.forEach((file,index)=>{
      const existing=nodes.get(file.id);
      if(existing){if(attachments.children[index]!==existing)attachments.insertBefore(existing,attachments.children[index]||null);return;}
      const item=document.createElement('div');item.dataset.attachmentId=file.id;item.dataset.tooltip=file.name;item.className='input-attachment'+(file.text?' input-attachment-text':'');
      if(!file.text&&fileKind(file)!=='image'){
        item.classList.add('sv-file-attachment');if(fileKind(file)==='pdf')item.classList.add('sv-pdf-attachment');
        const card=fileCard(file,{onOpen:trigger=>previewFile(file,files,trigger)});
        const remove=document.createElement('button');remove.className='input-attachment-remove';remove.type='button';remove.setAttribute('aria-label','Remove '+file.name);remove.title='Remove '+file.name;remove.innerHTML=icon('x');
        remove.addEventListener('click',()=>removeAttachment(file));item.append(card,remove);
        attachments.insertBefore(item,attachments.children[index]||null);host.dispatchEvent(new CustomEvent('savant-attachment-added'));composerMotion.enter(item);
        item.addEventListener('focusin',()=>scrollAttachmentIntoStrip(item));return;
      }
      const isImage=!!(file.url||file.art),art=document.createElement(isImage?'button':'span');art.className='input-attachment-art'+(file.art?' input-art-'+file.art:'');
      if(isImage){art.type='button';art.classList.add('input-image-preview');art.setAttribute('aria-label','Preview '+file.name);art.setAttribute('aria-haspopup','dialog');art.setAttribute('aria-controls','input-image-viewer');art.title=file.name;art.dataset.tooltip=file.name;art.addEventListener('click',()=>openImageViewer(file,art));}
      if(file.text){
        art.className='input-text-card';art.setAttribute('role','group');art.setAttribute('aria-label','Pasted text: '+file.name);
        const glyph=document.createElement('span');glyph.className='input-text-icon';glyph.setAttribute('aria-hidden','true');glyph.innerHTML=icon('scan-text');
        const copy=document.createElement('span');copy.className='input-text-copy';
        const title=document.createElement('span');title.className='input-text-title';title.textContent=file.name;title.title=file.name+' · '+file.text.length.toLocaleString()+' characters';
        const expand=document.createElement('button');expand.className='input-text-expand';expand.type='button';expand.textContent='Show in text field';expand.insertAdjacentHTML('beforeend',icon('chevron-right'));expand.setAttribute('aria-label','Show '+file.name+' in text field');
        expand.addEventListener('click',()=>{
          const draft=message.value,separator=draft.length?(draft.endsWith('\n\n')?'':draft.endsWith('\n')?'\n':'\n\n'):'';
          message.value=draft+separator+file.text;files=files.filter(f=>f.id!==file.id);renderAttachments();
          message.classList.add('is-expanded');message.focus();message.setSelectionRange(draft.length+separator.length,draft.length+separator.length);message.scrollTop=0;
          feedback.textContent='Pasted text moved into the field. Your existing draft is preserved.';
        });
        copy.append(title,expand);art.append(glyph,copy);
      }
      else if(file.url){const image=document.createElement('img');image.src=file.url;image.alt=file.name;art.append(image);}
      else if(file.extension){const label=document.createElement('span');label.className='input-file-label';label.textContent=file.extension;art.title=file.name;art.setAttribute('aria-label',file.name);art.append(label);}
      else if(!isImage){art.setAttribute('role','img');art.setAttribute('aria-label',file.name);}
      if(isImage){const badge=document.createElement('span');badge.className='sv-attachment-type';badge.textContent=fileTypeLabel(file);badge.setAttribute('aria-hidden','true');art.append(badge);}
      const remove=document.createElement('button');remove.className='input-attachment-remove';remove.type='button';remove.setAttribute('aria-label','Remove '+file.name);remove.title='Remove '+file.name;remove.innerHTML=icon('x');
      remove.addEventListener('click',()=>removeAttachment(file));
      item.append(art,remove);attachments.insertBefore(item,attachments.children[index]||null);host.dispatchEvent(new CustomEvent("savant-attachment-added"));composerMotion.enter(item);
      item.addEventListener('focusin',()=>scrollAttachmentIntoStrip(item));
    });
    updateSendState();
    if(focusIndex!==undefined){const items=attachments.querySelectorAll('.input-attachment');(items[Math.min(focusIndex,items.length-1)]?.querySelector('button')||host.querySelector('#input-add')).focus({preventScroll:true});}
  }
  function syncIdleWash(){composer.classList.toggle('is-empty',!message.value.trim()&&!files.length&&!replyTarget&&!selectedSkill);}
  const hasMessageContent=()=>!!message.value.trim()||files.length>0||!!selectedSkill;
  function updateSendState(){
    send.disabled=!composerBusy&&!hasMessageContent();
    send.classList.toggle('is-stop',composerBusy);
    send.setAttribute('aria-label',composerBusy?'Stop response':'Send message');
    send.title=composerBusy?'Stop response':'Send message';
    send.innerHTML=icon(composerBusy?'square':'arrow-up');
    composer.dataset.busy=String(composerBusy);
    host.querySelector('[data-input-mode="Dictation"]').disabled=window.__SAVANT_LIVE__||composerBusy||['transcribing','error'].includes(composer.dataset.dictation);
    host.querySelector('[data-input-mode="Voice mode"]').disabled=composerBusy||(window.__SAVANT_LIVE__&&!window.SavantLiveBridge?.capabilities.voice);
    syncIdleWash();resizeMessage();
  }
  function setBusy(active){
    composerBusy=!!active;
    if(composerBusy&&composer.classList.contains('is-dictating'))host.dispatchEvent(new CustomEvent('savant-dictation-reset'));
    updateSendState();
  }
  function isLongText(text){return text.length>=500||text.split(/\r?\n/).filter(line=>line.trim()).length>=6;}
  function addPastedText(text){
    const firstLine=text.split(/\r?\n/).find(line=>line.trim())||'Pasted text';
    files.push({id:crypto.randomUUID(),name:firstLine.replace(/^\s*[#>*-]+\s*/,'').trim().slice(0,120)||'Pasted text',text});
    renderAttachments();scrollAttachmentIntoStrip(attachments.lastElementChild);
    feedback.textContent='Long text added as an attachment. Choose “Show in text field” to edit it.';
  }
  function addImages(newFiles){
    let count=0;
    for(const file of Array.from(newFiles||[])){files.push(window.SavantFiles?SavantFiles.fromFile(file):{id:crypto.randomUUID(),name:file.name,type:file.type,size:file.size,blob:file,url:URL.createObjectURL(file),ownedURL:true});count++;}
    renderAttachments();feedback.textContent=count?`${count} attachment${count===1?'':'s'} added locally.`:'Choose a file to attach.';message.focus();
  }
  const addButton=host.querySelector('#input-add'),addMenu=host.querySelector('#input-add-menu'),addList=host.querySelector('#input-add-list');
  const planButton=host.querySelector('[data-input-mode="Plan first"]');
  // Pointer activation must not retain a keyboard focus ring (including after
  // programmatic focus restoration). Keep native focus and keyboard access.
  host.dataset.inputModality='pointer';
  document.addEventListener('pointerdown',()=>{host.dataset.inputModality='pointer';},true);
  document.addEventListener('keydown',event=>{
    if(['Tab','Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))host.dataset.inputModality='keyboard';
  },true);
  function hidePlanHint(){window.SavantTooltip?.hide();}
  function setPlanMode(on,animate=false){
    if(window.__SAVANT_LIVE__&&!window.SavantLiveBridge?.capabilities.plans)on=false;
    planButton.classList.remove('is-igniting');
    planButton.setAttribute('aria-pressed',String(on));
    planButton.dataset.tooltip=on?'Cancel creating a plan':'Create a plan';
    if(on&&animate)planButton.classList.add('is-igniting');
  }
  planButton.addEventListener('animationend',()=>planButton.classList.remove('is-igniting'));
  const {close:closeAddMenu}=window.SavantAddMenu.mount({
    host, trigger:addButton, root:addMenu, list:addList, icon,
    groups:()=>window.SavantSkillCatalog?.groups()||sprouts,
    choose(button){
      const {name,kind,slug}=button.dataset;
      if(name==='Files and screenshots'){fileInput.click();return;}
      const detail={name,kind};
      if(kind==='skill'){detail.slug=slug||skillSlug(name);stageSkill(detail);}
      document.dispatchEvent(new CustomEvent('savant-add-action',{detail}));
    }
  });
  fileInput.addEventListener('change',()=>{addImages(fileInput.files);fileInput.value='';});
  composer.addEventListener('dragover',event=>{event.preventDefault();composer.classList.add('is-dragging');});
  composer.addEventListener('dragleave',event=>{if(!composer.contains(event.relatedTarget))composer.classList.remove('is-dragging');});
  composer.addEventListener('drop',event=>{event.preventDefault();composer.classList.remove('is-dragging');addImages(event.dataTransfer.files);});
  message.addEventListener('paste',event=>{
    const images=Array.from(event.clipboardData.files).filter(file=>file.type.startsWith('image/'));
    if(images.length){event.preventDefault();addImages(images);return;}
    const text=event.clipboardData.getData('text/plain');
    if(isLongText(text)&&!host.classList.contains('si-merged')){event.preventDefault();addPastedText(text);}
  });
  message.addEventListener('input',()=>{updateSendState();if(!isLongText(message.value))message.classList.remove('is-expanded');});
  planButton.addEventListener('click',()=>{
    const on=planButton.getAttribute('aria-pressed')!=='true';setPlanMode(on,true);
    feedback.textContent=on?'Plan first is on for this chat.':'Plan first is off for this chat.';
  });
  host.querySelector('[data-input-mode="Voice mode"]').addEventListener('click',()=>{
    closeAddMenu();document.dispatchEvent(new CustomEvent('savant-voice-request',{detail:{context:getContext()}}));
  });
  function getContext(){
    return {text:message.value.trim(),files:files.map(file=>({...file})),reply:replyTarget?{...replyTarget}:null,
      plan:planButton.getAttribute('aria-pressed')==='true',skill:selectedSkill?{...selectedSkill}:null};
  }
  function takeVoiceContext(){
    // A completed spoken turn owns these attachments and context. Keep the
    // unsent typed draft and Plan preference; transferred blob URLs stay alive.
    const context=getContext();files=[];setReply(null);clearSkill();renderAttachments();
    return context;
  }
  function submit(){
    if(composerBusy){feedback.textContent='Stop the current response before sending. Your draft is saved.';return;}
    if(composer.classList.contains('is-dictating'))return;
    if(!hasMessageContent())return;
    const combined=location.hash==='#panel';
    if(combined)host.dispatchEvent(new CustomEvent('savant-submit',{detail:getContext()}));
    feedback.textContent='Message submitted in this preview. Nothing was sent to a model.';
    message.value='';message.classList.remove('is-expanded');setReply(null);clearSkill();files=combined?[]:files.filter(file=>!file.text);renderAttachments();message.focus();
  }
  send.addEventListener('click',()=>{if(composerBusy)document.dispatchEvent(new CustomEvent('savant-stop-request'));else submit();});
  let messageComposing=false;
  message.addEventListener('compositionstart',()=>{messageComposing=true;});
  message.addEventListener('compositionend',()=>{messageComposing=false;});
  message.addEventListener('keydown',event=>{
    // The slash picker handles selection in capture phase; composition and
    // modified newlines must remain native textarea input.
    if(event.key!=='Enter'||event.defaultPrevented||messageComposing||event.isComposing||event.keyCode===229||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(!event.repeat)submit();
  });
  window.addEventListener('beforeunload',()=>files.forEach(file=>{if(file.url)URL.revokeObjectURL(file.url);}));

  // Review fixtures keep separate drafts, attachments and reply context.
  let inputExample='attachments';
  const inputExamples={empty:{value:'',files:[],reply:null,notice:false,expanded:false,plan:false,skill:null}};
  const attachmentFixture=files.map(file=>({...file}));
  let standaloneExample=null;
  // Reuse this composer in the assembled panel, retaining a separate draft for each chat.
  host.addEventListener('savant-composer-context',event=>{
    const detail=event.detail;
    if(detail.restore){if(standaloneExample){switchInputExample(standaloneExample);standaloneExample=null;}return;}
    if(!standaloneExample)standaloneExample=inputExample;
    if(!inputExamples[detail.key])inputExamples[detail.key]={value:detail.value||'',files:detail.attachments?attachmentFixture.map(file=>({...file})):[],reply:detail.reply||null,notice:!!detail.attachments,expanded:false,plan:!!detail.plan,skill:detail.skill?{...detail.skill}:null};
    switchInputExample(detail.key);
  });
  function switchInputExample(next){if(next===inputExample)return;composerMotion.suspend(()=>restoreInputExample(next));}
  function restoreInputExample(next){
    if(next===inputExample)return;
    host.dispatchEvent(new CustomEvent('savant-dictation-reset'));
    inputExamples[inputExample]={value:message.value,files,reply:replyTarget,notice:!host.querySelector('#input-notice').hidden,expanded:message.classList.contains('is-expanded'),plan:planButton.getAttribute('aria-pressed')==='true',skill:selectedSkill?{...selectedSkill}:null};
    const saved=inputExamples[next];if(!saved)return;
    previewRequest++;closeAddMenu();closeImageViewer();window.SavantFiles?.close();
    inputExample=next;files=saved.files;message.value=saved.value;
    hidePlanHint();setPlanMode(!!saved.plan);selectedSkill=saved.skill?{...saved.skill}:null;renderSkill();
    setReply(saved.reply);message.classList.toggle('is-expanded',saved.expanded);
    host.querySelector('#input-notice').hidden=!saved.notice;host.querySelector('#input-composer-shell').classList.toggle('has-notice',saved.notice);
    host.querySelectorAll('[data-input-example]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.inputExample===next)));
    feedback.textContent='';renderAttachments();
  }
  host.querySelectorAll('[data-input-example]').forEach(button=>button.addEventListener('click',()=>switchInputExample(button.dataset.inputExample)));

  const componentLinks=[...document.querySelectorAll('.component-nav a')];
  function showComponent(){
    const component=['#input','#mentions','#topbar','#panel','#chat-input'].includes(location.hash)?location.hash.slice(1):'menu';document.body.dataset.component=component;
    host.hidden=component!=='input'&&component!=='panel';document.querySelector('#component-preview').hidden=component!=='menu';document.querySelector('.view-switch').hidden=component!=='menu';
    document.querySelector('#mentions-component').hidden=component!=='mentions';
    document.querySelector('#topbar-component').hidden=component!=='topbar'&&component!=='panel';
    document.querySelector('#panel-component').hidden=component!=='panel';
    document.querySelector('.subtitle').textContent=component==='chat-input'?'06 · Chat input reference':component==='panel'?'05 · Combined Savant panel':component==='input'?'02 · Input field':component==='mentions'?'03 · Response mentions':component==='topbar'?'04 · Top bar':'01 · Add menu';
    componentLinks.forEach(link=>{if(link.hash==='#'+component)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
    previewRequest++;closeAddMenu();closeImageViewer();window.SavantFiles?.close();scheduleMessageResize();
  }
  window.addEventListener('hashchange',showComponent);
  function focusComposer(){
    const focusDraft=()=>message.focus({preventScroll:true});
    if(location.hash!=='#input'&&location.hash!=='#panel'){
      window.addEventListener('hashchange',focusDraft,{once:true});location.hash='input';
    }else{closeAddMenu();focusDraft();}
  }
  function insertText(text){
    if(typeof text!=='string'||!text.trim())return message.value;
    host.dispatchEvent(new CustomEvent('savant-dictation-reset'));
    const draft=message.value,separator=draft.length?(draft.endsWith('\n\n')?'':draft.endsWith('\n')?'\n':'\n\n'):'';
    message.value=draft+separator+text;message.classList.toggle('is-expanded',isLongText(message.value));
    message.dispatchEvent(new Event('input',{bubbles:true}));message.setSelectionRange(message.value.length,message.value.length);focusComposer();
    return message.value;
  }
  function stageDemoImages(){
    for(const [name,url] of [['Voice study.png','./assets/get-started/voice-v1.png'],['Voice glass.png','./assets/get-started/voice-glass-v2.png']])files.push({id:crypto.randomUUID(),name,url});
    renderAttachments();feedback.textContent='Two sample images added.';focusComposer();
  }
  function stageDemoFiles(){
    if(!window.SavantFiles)return;
    files.push(...SavantFiles.samples());renderAttachments();feedback.textContent='Six sample files added. Select any file to preview it.';focusComposer();
  }
  function closePreview(options){previewRequest++;closeImageViewer(options);window.SavantFiles?.close(options);}
  function submitVoice(text){
    if(typeof text!=='string'||!text.trim()||composerBusy||composer.classList.contains('is-dictating')||location.hash!=='#panel')return false;
    insertText(text.trim());submit();return true;
  }
  function useSuggestedPrompt(text,source='Suggestion'){
    if(typeof text!=='string'||!text.trim())return false;
    if(composerBusy){feedback.textContent='Wait for the current response or stop it first. Your draft is saved.';return false;}
    if(composer.classList.contains('is-dictating'))return false;
    const voice=window.SavantInlineVoice?.inspect();
    if(voice?.active&&!voice.typing){feedback.textContent='Switch to Type to use a suggested message.';return false;}
    // Suggestions replace the staged text; attachments, reply and Plan remain owned by this composer.
    message.value=text.trim();message.classList.toggle('is-expanded',isLongText(message.value));
    message.dispatchEvent(new Event('input',{bubbles:true}));message.setSelectionRange(message.value.length,message.value.length);focusComposer();
    feedback.textContent=source+' added. Edit it before sending.';return true;
  }
  function submitSuggestion(text){
    if(location.hash!=='#panel'||!useSuggestedPrompt(text))return false;
    submit();return true;
  }
  document.addEventListener('savant-spatial-change',event=>{if(event.detail?.mode==='minimized')closePreview({restoreFocus:false});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)previewRequest++;});
  window.addEventListener('pagehide',()=>previewRequest++);
  window.SavantComposer={fileKind,fileTypeLabel,fileCard,previewFile,stageSkill,clearSkill,insertText,stageSuggestion:useSuggestedPrompt,submitSuggestion,submitVoice,stageDemoImages,stageDemoFiles,closePreview,focus:focusComposer,getContext,takeVoiceContext,resize:resizeMessage,setBusy};
  host.addEventListener('savant-follow-up',event=>useSuggestedPrompt(event.detail?.text,'Follow-up'));
  host.addEventListener('savant-dictation-start',()=>closeAddMenu());
  host.querySelectorAll('[data-suggestion]').forEach(button=>button.addEventListener('click',()=>useSuggestedPrompt(button.dataset.suggestion)));
  setReply({id:'example-visual-reference-message',text:'These visual references use a compact composer with image previews, clear planning controls, and a single menu for skills.'});
  renderAttachments();showComponent();
})();
