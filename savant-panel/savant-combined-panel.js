/* Assembly only: move the live component nodes, preserving their listeners and IDs.
   The individual studies remain available; chat drafts are isolated by context. */
(() => {
  const panel=document.querySelector('#panel-component');
  const input=document.querySelector('#input-component');
  const mentions=document.querySelector('#mentions-component');
  const topbar=document.querySelector('#topbar-component');
  const frame=document.querySelector('#topbar-frame');
  const conversation=document.querySelector('#topbar-conversation');
  const attachmentTransfer=window.SavantAttachmentTransfer.create(input,conversation,topbar);
  const homes=new Map([input,mentions,topbar].map(node=>{
    const marker=document.createComment(node.id+' home');node.before(marker);return [node,marker];
  }));
  let mounted=false,motionPreviewStarted=false;
  const fullPreview=document.documentElement.dataset.preview==='full';
  const embeddedDemo=new URLSearchParams(location.search).get('showcase')==='embed';
  const motionPreview=new URLSearchParams(location.search).get('motionPreview')==='1';
  panel.innerHTML=`
    <div class="panel-review-controls">
      <span class="motion-preview-label">Global Search <span aria-hidden="true">·</span> Savant 384 px</span>
      <div class="motion-state-picker" role="group" aria-label="Combined panel preview state">
        <button type="button" data-panel-action="example" aria-pressed="true">Conversation</button>
        <button type="button" data-panel-action="new" aria-pressed="false">New chat</button>
        <button type="button" data-panel-action="working" aria-pressed="false">Working</button>
      </div>
      <div class="motion-state-picker panel-scale-picker" role="group" aria-label="Preview scale">
        <button type="button" data-panel-scale="fit" aria-pressed="false">Fit</button>
        <button type="button" data-panel-scale="actual" aria-pressed="true">100%</button>
      </div>
      <div class="motion-state-picker" role="group" aria-label="Input glow placement">
        <button type="button" data-glow-choice="inside" aria-pressed="true">Inside</button>
        <button type="button" data-glow-choice="behind" aria-pressed="false">Behind</button>
      </div>
      <a class="panel-open-full" target="_blank" rel="noopener" aria-label="Open full preview in a new tab"><i data-lucide="external-link" aria-hidden="true"></i>Open full preview</a>
    </div>
    <div class="panel-scene-scroll"><div class="panel-scene-space"><div class="panel-scene" id="panel-scene">
      <iframe class="panel-search-context" title="Global Search results" src="${embeddedDemo?'about:blank':'./savant-global-search-scene.html?studio=20261102-14'}"></iframe>
      <div id="panel-mount"></div>
    </div></div></div>
    <p class="panel-preview-note">Global Search context · interactive Savant preview · messages stay on this page.</p>
    <div id="panel-announcement" class="sr-only" role="status" aria-live="polite"></div>`;
  const fullLink=panel.querySelector('.panel-open-full');
  function updateFullLink(){
    const url=new URL(location.href);url.searchParams.set('view','full');url.hash='panel';
    url.searchParams.delete('qa');url.searchParams.delete('review');url.searchParams.delete('motionPreview');
    fullLink.href=url.href;
  }
  updateFullLink();
  fullLink.addEventListener('pointerdown',updateFullLink);
  fullLink.addEventListener('focus',updateFullLink);
  window.lucide?.createIcons({root:fullLink});
  const dispatch=(target,name,detail)=>target.dispatchEvent(new CustomEvent(name,{detail}));
  const scene=panel.querySelector('#panel-scene'),sceneScroll=panel.querySelector('.panel-scene-scroll'),sceneSpace=panel.querySelector('.panel-scene-space');
  let scaleMode='actual';
  function sizeScene(){
    if(panel.hidden)return;
    const availableHeight=fullPreview?sceneScroll.clientHeight:Math.max(450,innerHeight-sceneScroll.getBoundingClientRect().top-70);
    const narrow=innerWidth<600;
    const scale=!fullPreview&&scaleMode==='fit'&&!narrow?Math.min(1,sceneScroll.clientWidth/1280):1;
    const height=fullPreview?availableHeight:Math.min(800,availableHeight/scale);
    const sceneWidth=fullPreview?sceneScroll.clientWidth:scaleMode==='fit'&&!narrow?1280:Math.min(1280,sceneScroll.clientWidth);
    scene.style.width=sceneWidth+'px';
    scene.style.zoom=scale;
    scene.style.height=height+'px';
    scene.style.setProperty('--panel-scene-scale',scale);
    sceneSpace.style.width=sceneWidth*scale+'px';sceneSpace.style.height=height*scale+'px';
  }
  panel.querySelectorAll('[data-panel-scale]').forEach(button=>button.addEventListener('click',()=>{
    scaleMode=button.dataset.panelScale;
    panel.querySelectorAll('[data-panel-scale]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    sizeScene();
  }));
  new ResizeObserver(sizeScene).observe(sceneScroll);
  window.addEventListener('resize',sizeScene);
  const context=panel.querySelector('.panel-search-context');
  function syncLayout(){
    const spatial=window.SavantSpatial?.getState();
    const dock=spatial?.dock||document.querySelector('#topbar-stage').dataset.dock;
    const collapsed=spatial?spatial.mode!=='docked':frame.hidden;
    const width=spatial?.width||384;
    scene.dataset.dock=dock;scene.dataset.collapsed=String(collapsed);
    context.contentWindow?.postMessage({type:'savant-preview-layout',dock,collapsed,width},location.origin);
  }
  document.addEventListener('savant-spatial-change',syncLayout);
  new MutationObserver(syncLayout).observe(frame,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(syncLayout).observe(document.querySelector('#topbar-stage'),{attributes:true,attributeFilter:['data-dock']});
  let resultSnapshot={key:'initial',query:'',count:0,filters:[]};
  const syncResults=()=>context.contentWindow?.postMessage({type:'savant-preview-results',snapshot:resultSnapshot},location.origin);
  const syncWork=()=>context.contentWindow?.postMessage({type:'savant-preview-working',active:frame.dataset.workState==='working'},location.origin);
  context.addEventListener('load',()=>{syncLayout();syncResults();syncWork();});
  document.addEventListener('savant-results-change',event=>{resultSnapshot=event.detail;syncResults();});
  const returnHome=node=>homes.get(node).after(node);
  function parkMentions(){
    dispatch(mentions,'savant-hide');returnHome(mentions);
    mentions.hidden=location.hash!=='#mentions';
  }
  topbar.addEventListener('savant-before-render',()=>{if(mounted)parkMentions();});
  topbar.addEventListener('savant-chat-render',event=>{
    if(!mounted||!event.detail.panelMode)return;
    const {chat,workState}=event.detail;
    syncWork();
    const slot=conversation.querySelector('[data-rich-response]');
    if(slot){slot.append(mentions);mentions.hidden=false;}
    frame.dataset.empty=String(!chat.messages.length&&workState!=='working');
    input.querySelector('.input-suggestions').hidden=chat.messages.length>0||workState==='working';
    dispatch(input,'savant-composer-context',{
      key:'panel-'+chat.id,
      attachments:chat.messages.some(message=>message.rich),
      value:chat.messages.some(message=>message.rich)?'Use these references to tailor the outreach.':'',
      reply:chat.messages.some(message=>message.rich)?{id:'sample-response',text:'I can help draft a tailored follow-up for each contact.'}:null
    });
    panel.querySelectorAll('[data-panel-action]').forEach(button=>button.setAttribute('aria-pressed',String(
      button.dataset.panelAction===(workState==='working'?'working':!chat.messages.length?'new':'example')
    )));
    panel.querySelector('.panel-preview-note').textContent='Interactive design prototype · sample data and simulated AI · no live changes.';
    conversation.querySelectorAll('[data-message-index]').forEach(row=>{
      const message=chat.messages[Number(row.dataset.messageIndex)];
      if(message.files?.length){
        const files=document.createElement('div');files.className='panel-sent-attachments';
        files.setAttribute('role','group');files.setAttribute('aria-label',`${message.files.length} attachment${message.files.length===1?'':'s'}`);
        [5,4,3].forEach((limit,index)=>files.style.setProperty(['--sent-wide-columns','--sent-mid-columns','--sent-narrow-columns'][index],Math.min(message.files.length,limit)));
        message.files.forEach(file=>{
          if(file.text){
            const disclosure=document.createElement('details');disclosure.className='panel-sent-text';disclosure.dataset.attachmentId=file.id;
            const summary=document.createElement('summary');summary.textContent=file.name;summary.dataset.tooltip=file.name;
            const text=document.createElement('pre');text.textContent=file.text;
            disclosure.append(summary,text);files.append(disclosure);return;
          }
          if(window.SavantComposer?.fileKind(file)!=='image'&&window.SavantComposer?.fileCard){
            const card=SavantComposer.fileCard(file,{sent:true,onOpen:trigger=>SavantComposer.previewFile(file,message.files,trigger)});card.dataset.attachmentId=file.id;files.append(card);return;
          }
          const item=document.createElement(file.url||file.art?'button':'span');item.dataset.tooltip=file.name;item.dataset.attachmentId=file.id;
          if(file.url||file.art){
            item.type='button';item.className='input-attachment-art input-image-preview'+(file.art?' input-art-'+file.art:'');
            item.setAttribute('aria-label','Preview attached '+file.name);
            if(file.url){const img=document.createElement('img');img.src=file.url;img.alt='';item.append(img);}
            const badge=document.createElement('span');badge.className='sv-attachment-type';badge.textContent=SavantComposer.fileTypeLabel?.(file)||file.name?.split('.').pop()?.toUpperCase()||'IMAGE';badge.setAttribute('aria-hidden','true');item.append(badge);item.title=file.name;
            item.addEventListener('click',()=>dispatch(input,'savant-preview-image',{files:message.files,file,trigger:item}));
          }else{item.className='panel-sent-file';item.textContent=file.name;}
          files.append(item);
        });
        row.prepend(files);
      }
      if(message.skill){
        const skill=document.createElement('span');skill.className='panel-sent-skill';
        skill.innerHTML=SavantLucide['notebook-pen']||'';
        const label=document.createElement('span');label.textContent=message.skill.name;skill.append(label);row.prepend(skill);
      }
      if(message.reply){
        const quote=document.createElement('blockquote');quote.className='panel-sent-reply';
        const source=chat.messages.find((item,index)=>item.id===message.reply.id||chat.id+'-'+index===message.reply.id);
        if(source){const jump=document.createElement('button');jump.type='button';jump.dataset.replySource=source.id;jump.textContent=message.reply.text;jump.setAttribute('aria-label','Go to quoted message: '+message.reply.text);quote.append(jump);}
        else quote.textContent=message.reply.text;
        row.prepend(quote);
      }
      if(message.role==='user'&&message.files?.length){
        // One message envelope; only its text/context receives a bubble surface.
        row.classList.add('has-sent-attachments');
        const attachments=row.querySelector('.panel-sent-attachments');
        const bubble=document.createElement('div');bubble.className='panel-sent-bubble';
        [...row.childNodes].filter(node=>node!==attachments).forEach(node=>bubble.append(node));
        if(bubble.textContent.trim()||bubble.querySelector('[data-rich-response]'))row.append(bubble);
      }
      if(message.role!=='assistant')return;
      if(chat.messages.at(-1)?.id!==message.id)return;
      const reply=document.createElement('button');reply.type='button';reply.className='panel-reply-action';
      reply.innerHTML=SavantLucide.reply;reply.dataset.tooltip='Reply';
      reply.setAttribute('aria-label','Reply to Savant message');
      reply.addEventListener('click',()=>{if(!row.isConnected||window.SavantChat?.getCurrent()?.id!==chat.id||window.SavantChat?.getCurrent()?.messages.at(-1)?.id!==message.id)return;dispatch(input,'savant-reply',{id:message.id,text:window.SavantStudio?.presentation?.(message)?.text||message.text});});
      row.append(reply);
    });
  });
  input.addEventListener('savant-submit',event=>{
    if(!mounted)return;
    attachmentTransfer.prepare(event.detail.files||[]);
    try{
      dispatch(topbar,'savant-panel-action',{action:'send',message:event.detail});
      attachmentTransfer.play([...conversation.querySelectorAll('[data-role="user"]')].at(-1));
    }catch(error){attachmentTransfer.cancel();throw error;}
    panel.querySelector('#panel-announcement').textContent='Message added. Savant is preparing a response.';
  });
  panel.querySelectorAll('[data-panel-action]').forEach(button=>button.addEventListener('click',()=>{
    dispatch(topbar,'savant-panel-action',{action:button.dataset.panelAction});
  }));
  function route(){
    const active=location.hash==='#panel';
    if(active===mounted)return;
    if(active){
      mounted=true;panel.querySelector('#panel-mount').append(topbar);frame.append(input);
      topbar.hidden=input.hidden=false;
      dispatch(topbar,'savant-panel-context',{active:true});
      sizeScene();syncLayout();
      if(motionPreview&&!motionPreviewStarted){
        motionPreviewStarted=true;
        dispatch(topbar,'savant-panel-action',{action:'new'});
        dispatch(topbar,'savant-panel-action',{action:'working'});
      }
    }else{
      parkMentions();returnHome(input);returnHome(topbar);mounted=false;
      dispatch(topbar,'savant-panel-context',{active:false});
      dispatch(input,'savant-composer-context',{restore:true});
      input.querySelector('.input-suggestions').hidden=false;
    }
  }
  window.addEventListener('hashchange',route);route();
})();
