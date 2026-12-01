/* Local attachment previews. Original bytes stay in this browser; no upload or conversion service. */
(() => {
  'use strict';
  const LIMIT=16*1024*1024, MAX_ROWS=200, MAX_COLS=30;
  const extension=name=>String(name||'').split('.').length>1?String(name).split('.').pop().toLowerCase():'';
  function kind(file){
    if(file.kind)return file.kind;
    const ext=extension(file.name),type=file.type||'';
    if(type.startsWith('image/')||/^(png|jpe?g|gif|webp|avif|heic|bmp|svg)$/.test(ext)||file.art||(!type&&!ext&&file.url))return 'image';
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
  const size=n=>!Number.isFinite(n)?'':n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(n<10240?1:0)} KB`:`${(n/1048576).toFixed(1)} MB`;
  const labels={pdf:'PDF',sheet:'Spreadsheet',document:'Document',slides:'Presentation',video:'Video',audio:'Audio',archive:'Archive',text:'Text',file:'File',image:'Image'};
  const glyphs={pdf:'file-text',sheet:'table-2',document:'file-text',slides:'panel-bottom',video:'play',audio:'audio-lines',archive:'file-archive',text:'scan-text',file:'file-text'};
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const glyph=(name)=>(typeof SavantLucide!=='undefined'?(SavantLucide[name]||SavantLucide['scan-text']||''):'');
  function icon(file){const n=el('span','sv-file-icon');n.dataset.kind=kind(file);n.innerHTML=glyph(glyphs[kind(file)]||'file-text');n.setAttribute('aria-hidden','true');return n;}
  const typeLabel=file=>extension(file.name).toUpperCase()||({sheet:'SHEET',document:'DOC',slides:'SLIDES',video:'VIDEO',audio:'AUDIO',archive:'ZIP',text:'TXT',image:'IMAGE'}[kind(file)]||labels[kind(file)]).toUpperCase();
  function meta(file){return [extension(file.name).toUpperCase()||labels[kind(file)],size(file.size)].filter(Boolean).join(' · ');}
  function fromFile(blob){return {id:crypto.randomUUID(),name:blob.name,type:blob.type,size:blob.size,kind:kind(blob),blob,url:URL.createObjectURL(blob),ownedURL:true};}
  const thumbCache=new Map(),thumbQueue=[];let thumbActive=0;
  async function pdfEngine(){const engine=await import('./assets/file-preview/pdf.min.mjs');engine.GlobalWorkerOptions.workerSrc='./assets/file-preview/pdf.worker.min.mjs';return engine;}
  const pdfOptions=data=>({data,isEvalSupported:false,enableXfa:false,cMapUrl:'./assets/file-preview/cmaps/',cMapPacked:true,wasmUrl:'./assets/file-preview/wasm/',standardFontDataUrl:'./assets/file-preview/standard_fonts/'});
  function thumbnail(file,target){
    const key=file.blob||file.url||file.id;
    if(!file.blob&&!file.url)return;
    target.dataset.loading='true';target.setAttribute('aria-busy','true');
    let job=thumbCache.get(key);
    if(!job){job={key,file,targets:new Set(),ready:false,url:null};thumbCache.set(key,job);thumbQueue.push(job);}
    job.targets.add(target);
    const apply=()=>{target.removeAttribute('aria-busy');delete target.dataset.loading;if(job.url&&target.isConnected){const image=el('img','sv-pdf-thumbnail');image.alt='';image.src=job.url;target.replaceChildren(image);target.dataset.ready='true';}job.targets.delete(target);};
    if(job.ready){Promise.resolve().then(apply);return;}
    target._pdfThumbApply=apply;pumpThumbnails();
  }
  function pumpThumbnails(){
    while(thumbActive<2&&thumbQueue.length){
      const job=thumbQueue.shift();thumbActive++;
      (async()=>{
        let task,renderTask;
        try{
          // Wait one microtask for the keyed card to be inserted into its owning strip.
          await Promise.resolve();if(![...job.targets].some(t=>t.isConnected))return;
          if(kind(job.file)==='pdf'){
          const engine=await pdfEngine(),blob=await bytes(job.file);if(blob.size>32*1024*1024)return;
          const data=new Uint8Array(await blob.arrayBuffer());if(![...job.targets].some(t=>t.isConnected))return;
          task=engine.getDocument(pdfOptions(data));const doc=await task.promise;if(![...job.targets].some(t=>t.isConnected))return;
          const page=await doc.getPage(1),base=page.getViewport({scale:1}),vp=page.getViewport({scale:320/base.width});
          if(vp.height>2400)return;
          const canvas=el('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
          renderTask=page.render({canvasContext:canvas.getContext('2d'),viewport:vp});await renderTask.promise;job.url=canvas.toDataURL('image/jpeg',.82);
          }else{
            const {renderThumbnail}=await import('./savant-file-thumbnails.mjs?v=20261104-thumbs-2');
            job.url=await renderThumbnail(job.file,{kind,extension,bytes,workbook,zip,xml,nodes,content});
          }
        }catch(_){/* Keep the typed fallback when decoding or content extraction is unsupported. */}
        finally{
          renderTask?.cancel();try{await task?.destroy();}catch(_){}job.ready=true;thumbActive--;if(!job.url&&thumbCache.get(job.key)===job)thumbCache.delete(job.key);
          for(const target of job.targets){target._pdfThumbApply?.();delete target._pdfThumbApply;}
          while(thumbCache.size>24){const entry=[...thumbCache].find(([,value])=>value.ready);if(!entry)break;thumbCache.delete(entry[0]);}
          pumpThumbnails();
        }
      })();
    }
  }
  function card(file,{sent=false,onOpen}={}){
    const button=el('button','sv-file-card'+(sent?' sv-file-sent':''));button.type='button';
    button.setAttribute('aria-label','Preview '+file.name);button.setAttribute('aria-haspopup','dialog');button.title=file.name;
    button.classList.add('sv-attachment-card');button.dataset.kind=kind(file);button.title=file.name;button.dataset.tooltip=file.name;
    const name=el('span','sv-file-name',file.name),art=el('span','sv-attachment-cover'),caption=el('span','sv-attachment-caption'),badge=el('span','sv-attachment-type',typeLabel(file));badge.setAttribute('aria-hidden','true');
    art.append(icon(file));caption.append(icon(file),name);button.append(art,caption,badge);
    const k=kind(file),ext=extension(file.name);
    if(k==='pdf'){button.classList.add('sv-pdf-card');art.classList.add('sv-pdf-cover');caption.classList.add('sv-pdf-caption');thumbnail(file,art);}
    else if(k==='video'||k==='text'||(k==='sheet'&&/^(xlsx|xlsm|csv|tsv)$/.test(ext))||(k==='document'&&ext==='docx')||(k==='slides'&&ext==='pptx')){
      if(k!=='video'){art.dataset.preview='excerpt';}
      thumbnail(file,art);
    }
    if(kind(file)==='video'){const play=el('span','sv-attachment-play');play.innerHTML=glyph('play');play.setAttribute('aria-hidden','true');button.append(play);}
    button.addEventListener('click',()=>onOpen?.(button));return button;
  }
  async function bytes(file){
    if(file.blob)return file.blob;
    if(!file.url)throw Error('This attachment was added in an older preview. Attach the file again to open it.');
    const url=new URL(file.url,location.href);
    if(url.origin!==location.origin)throw Error('This file is not available locally.');
    const r=await fetch(url);if(!r.ok)throw Error('This file could not be loaded.');return r.blob();
  }
  async function textFile(file){const b=await bytes(file);if(b.size>2*1024*1024)throw Error('This file is too large for a text preview. Download it to read the full file.');return b.text();}
  function csv(text,delimiter=','){
    const rows=[],row=[];let cell='',quoted=false;
    text=String(text).replace(/^\uFEFF/,'');
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else if(quoted||cell==='')quoted=!quoted;else cell+=c;}
      else if(!quoted&&(c===delimiter||c==='\n'||c==='\r')){
        row.push(cell);cell='';if(c!==delimiter){if(c==='\r'&&text[i+1]==='\n')i++;rows.push(row.splice(0));if(rows.length>MAX_ROWS)return {rows:rows.slice(0,MAX_ROWS),truncated:true};}
      }else cell+=c;
    }
    if(quoted)throw Error('The CSV has an unfinished quoted field. Download it to inspect the original.');
    if(cell||row.length) {row.push(cell);rows.push(row);}
    return {rows:rows.slice(0,MAX_ROWS),truncated:rows.length>MAX_ROWS||rows.some(r=>r.length>MAX_COLS)};
  }
  const xml=s=>{const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('The document structure could not be read.');return d;};
  const nodes=(root,name)=>Array.from(root.getElementsByTagNameNS('*',name));
  const content=root=>Array.from(root.getElementsByTagNameNS('*','*')).filter(n=>['t','br','tab'].includes(n.localName)).map(n=>n.localName==='br'?'\n':n.localName==='tab'?'\t':n.textContent).join('');
  // Bounded ZIP reader for OOXML and archive inventories. Nothing is executed or extracted to disk.
  async function zip(file){
    const blob=await bytes(file);if(blob.size>LIMIT)throw Error('Preview supports documents and archives up to 16 MB. Download this file to open it.');
    const data=new Uint8Array(await blob.arrayBuffer()),v=new DataView(data.buffer);let end=-1;
    for(let i=data.length-22;i>=Math.max(0,data.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}
    if(end<0)throw Error('This file is not a readable ZIP-based document.');
    const count=v.getUint16(end+10,true);if(count>2000)throw Error('This archive has too many entries to preview.');
    const entries=new Map();let pos=v.getUint32(end+16,true);
    for(let i=0;i<count;i++){
      if(pos+46>data.length||v.getUint32(pos,true)!==0x02014b50)throw Error('The archive directory is incomplete.');
      const nameLen=v.getUint16(pos+28,true),extra=v.getUint16(pos+30,true),comment=v.getUint16(pos+32,true);
      const name=new TextDecoder().decode(data.slice(pos+46,pos+46+nameLen));
      entries.set(name,{name,flags:v.getUint16(pos+8,true),method:v.getUint16(pos+10,true),packed:v.getUint32(pos+20,true),size:v.getUint32(pos+24,true),offset:v.getUint32(pos+42,true)});pos+=46+nameLen+extra+comment;
    }
    let expanded=0;
    async function read(name){
      const e=entries.get(name);if(!e)return '';
      if(e.flags&1)throw Error('This file is password protected. Download it to unlock it.');
      if(e.size>LIMIT||expanded+e.size>32*1024*1024)throw Error('The expanded document is too large to preview.');
      const p=e.offset;if(p+30>data.length||v.getUint32(p,true)!==0x04034b50)throw Error('This file is damaged.');
      const start=p+30+v.getUint16(p+26,true)+v.getUint16(p+28,true);if(start+e.packed>data.length)throw Error('This file is incomplete.');
      let chunk=data.slice(start,start+e.packed);
      if(e.method===8){
        if(typeof DecompressionStream==='undefined')throw Error('This browser cannot unpack this document. Download it to open it.');
        const reader=new Blob([chunk]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[];let total=0;
        try{while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>e.size||total>LIMIT){await reader.cancel();throw Error('The expanded document exceeds the preview limit.');}parts.push(value);}}finally{reader.releaseLock();}
        chunk=new Uint8Array(total);let at=0;for(const part of parts){chunk.set(part,at);at+=part.length;}
      }else if(e.method!==0)throw Error('This compression format cannot be previewed.');
      if(chunk.length!==e.size||expanded+chunk.length>32*1024*1024)throw Error('The archive has inconsistent sizes or exceeds the preview limit.');
      expanded+=chunk.length;return new TextDecoder().decode(chunk);
    }
    return {entries,read};
  }
  function column(ref){let n=0;for(const c of (ref.match(/^[A-Z]+/i)?.[0]||'A').toUpperCase())n=n*26+c.charCodeAt(0)-64;return n-1;}
  async function workbook(file){
    const ext=extension(file.name);
    if(ext==='csv'||ext==='tsv')return [{name:ext.toUpperCase(),...csv(await textFile(file),ext==='tsv'?'\t':',')}];
    if(!['xlsx','xlsm'].includes(ext))throw Error('Preview is available for XLSX, XLSM, CSV and TSV. Download this file to open it in your spreadsheet app.');
    const z=await zip(file),book=xml(await z.read('xl/workbook.xml')),rels=xml(await z.read('xl/_rels/workbook.xml.rels'));
    const targets=new Map(nodes(rels,'Relationship').map(n=>[n.getAttribute('Id'),n.getAttribute('Target')]));
    const sharedSource=await z.read('xl/sharedStrings.xml'),shared=sharedSource?nodes(xml(sharedSource),'si').map(content):[];
    const sheets=[];
    for(const sheet of nodes(book,'sheet').slice(0,20)){
      const target=targets.get(sheet.getAttribute('r:id')||sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'));
      if(!target)continue;
      const path=target.startsWith('/')?target.slice(1):new URL(target,'https://local/xl/').pathname.slice(1);
      const sheetXML=await z.read(path);if(!sheetXML)continue;
      const allRows=nodes(xml(sheetXML),'row'),rows=[];let truncated=allRows.length>MAX_ROWS;
      for(const [rowIndex,r] of allRows.entries()){
        const position=Number(r.getAttribute('r')||rowIndex+1)-1;if(!Number.isInteger(position)||position<0)continue;if(position>=MAX_ROWS){truncated=true;continue;}
        while(rows.length<=position)rows.push([]);
        const values=[];for(const c of nodes(r,'c')){
          const idx=column(c.getAttribute('r')||'A');if(idx>=MAX_COLS){truncated=true;continue;}
          const type=c.getAttribute('t'),value=nodes(c,'v')[0]?.textContent||'';
          values[idx]=type==='s'?(shared[Number(value)]||''):type==='inlineStr'?content(c):type==='b'?(value==='1'?'TRUE':'FALSE'):value||(nodes(c,'f').length?'[No cached value]':'');
        }rows[position]=values;
      }sheets.push({name:sheet.getAttribute('name')||'Sheet',rows,truncated});
    }
    if(!sheets.length)throw Error('No readable worksheets were found.');return sheets;
  }
  function table(rows){
    const wrap=el('div','sv-file-table-scroll');wrap.tabIndex=0;wrap.setAttribute('aria-label','File table; scroll to view more columns');
    const t=el('table','sv-file-table'),thead=el('thead'),head=el('tr');head.append(el('th','','#'));
    const cols=Math.min(MAX_COLS,Math.max(1,...rows.map(r=>r.length)));
    for(let i=0;i<cols;i++)head.append(el('th','',i<26?String.fromCharCode(65+i):'A'+String.fromCharCode(65+i-26)));thead.append(head);t.append(thead);
    const body=el('tbody');rows.forEach((row,i)=>{const tr=el('tr');tr.append(el('th','',String(i+1)));for(let c=0;c<cols;c++)tr.append(el('td','',String(row[c]??'')));body.append(tr);});t.append(body);wrap.append(t);return wrap;
  }
  let dialog,header,body,title,subtitle,format,download,prev,next,counter,trigger,gallery=[],index=0,generation=0,cleanup=()=>{},restoreFocus=true;
  function button(label,iconName,action){const b=el('button','sv-file-control');b.type='button';b.setAttribute('aria-label',label);b.title=label;b.innerHTML=glyph(iconName);b.addEventListener('click',action);return b;}
  function ensureDialog(){
    if(dialog)return;
    dialog=el('dialog','sv-file-dialog');dialog.id='savant-file-preview';dialog.setAttribute('aria-labelledby','sv-file-title');
    header=el('header','sv-file-header');format=el('span','sv-file-format');format.setAttribute('aria-hidden','true');const heading=el('div','sv-file-heading');title=el('h2','','');title.id='sv-file-title';subtitle=el('p');heading.append(title,subtitle);
    download=el('a','sv-file-control');download.innerHTML=glyph('download');download.setAttribute('aria-label','Download original file');download.title='Download original file';
    const closeButton=button('Close file preview','x',()=>close());header.append(format,heading,download,closeButton);
    body=el('div','sv-file-body');
    const footer=el('footer','sv-file-footer');footer.append(el('span','sv-file-local','Available in this chat'));
    const nav=el('div','sv-file-navigation');prev=button('Previous file','chevron-left',()=>move(-1));next=button('Next file','chevron-right',()=>move(1));counter=el('span','sv-file-count');counter.setAttribute('aria-live','polite');nav.append(prev,counter,next);footer.append(nav);
    dialog.append(header,body,footer);document.body.append(dialog);
    dialog.addEventListener('close',()=>{if(dialog.open)return;generation++;cleanup();cleanup=()=>{};body.replaceChildren();gallery=[];const target=trigger?.isConnected?trigger:document.querySelector('#input-message');if(restoreFocus)target?.focus({preventScroll:true});trigger=null;});
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    let down=false;dialog.addEventListener('pointerdown',e=>down=e.target===dialog);dialog.addEventListener('click',e=>{if(down&&e.target===dialog)close();down=false;});
    // Native dialog owns Tab. Arrow keys are kept available for media, tables and reading.
    dialog.addEventListener('keydown',e=>{if(e.key==='Tab')delete dialog.dataset.arrowNavigation;if((e.target===prev||e.target===next)&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){dialog.dataset.arrowNavigation='true';e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)body.querySelectorAll('video,audio').forEach(m=>m.pause());});
    document.addEventListener('savant-spatial-change',e=>{if(e.detail?.mode==='minimized')close({restoreFocus:false});});
    window.addEventListener('pagehide',()=>close({restoreFocus:false}));
  }
  function close(options={}){restoreFocus=options.restoreFocus!==false;if(dialog?.open){generation++;cleanup();cleanup=()=>{};dialog.close();}}
  function open(file,files,source){ensureDialog();trigger=source;gallery=files.filter(f=>!f.text&&kind(f)!=='image');index=Math.max(0,gallery.findIndex(f=>f.id===file.id));if(!gallery.length)gallery=[file];restoreFocus=true; if(!dialog.open){delete dialog.dataset.arrowNavigation;dialog.showModal();}render();}
  function move(dir){const target=index+dir;if(target<0||target>=gallery.length)return;index=target;render();(dir>0?(next.disabled?prev:next):(prev.disabled?next:prev)).focus({preventScroll:true});}
  function fallback(message){const box=el('div','sv-file-fallback');box.append(icon(gallery[index]),el('h3','','Preview unavailable'),el('p','',message),el('p','sv-file-muted',gallery[index].url||gallery[index].blob?'The original file is still attached. Use Download to open it in its app.':'Add it again with + → Files and screenshots.'));body.replaceChildren(box);}
  async function render(){
    const file=gallery[index],token=++generation;cleanup();cleanup=()=>{};const current=()=>dialog.open&&generation===token;
    dialog.dataset.kind=kind(file);format.dataset.kind=kind(file);format.textContent=typeLabel(file);title.textContent=file.name;title.title=file.name;subtitle.textContent=meta(file);download.href=file.url||'#';download.download=file.name;download.hidden=!file.url;prev.disabled=index===0;next.disabled=index===gallery.length-1;counter.textContent=`File ${index+1} / ${gallery.length}`;
    body.dataset.kind=kind(file);body.setAttribute('aria-busy','true');const loading=el('div','sv-file-loading','Preparing preview…');loading.setAttribute('role','status');body.replaceChildren(loading);
    try{
      const k=kind(file),ext=extension(file.name);
      if(!file.url&&!file.blob)throw Error('This attachment was added in an older preview. Attach the file again to open it.');
      if(k==='video'||k==='audio'){
        const shell=el('div','sv-file-media'),media=el(k);media.controls=true;media.preload='metadata';media.src=file.url;media.setAttribute('aria-label',file.name);if(k==='video')media.playsInline=true;else shell.append(icon(file),el('h3','',file.name));
        const hint=el('p','sv-file-muted','Playback stays on your device.');shell.append(media,hint);body.replaceChildren(shell);
        media.addEventListener('error',()=>{if(current())fallback('This browser cannot play this media format.');},{once:true});
        cleanup=()=>{media.pause();media.removeAttribute('src');media.load();};
      }else if(k==='pdf'){
        const pdfjs=await pdfEngine();if(!current())return;
        const blob=await bytes(file);if(blob.size>80*1024*1024)throw Error('This PDF is too large for an inline preview.');if(!current())return;
        const pdfBytes=new Uint8Array(await blob.arrayBuffer());if(!current())return;
        const task=pdfjs.getDocument(pdfOptions(pdfBytes));let observer,resizeObserver,zoomGeneration=0,closed=false;
        const active=new Set();let queue=[],wrappers=[],pageDims=new Map(),zoom='fit',pageNumber=1;
        const tools=el('div','sv-pdf-toolbar');tools.setAttribute('role','group');tools.setAttribute('aria-label','PDF controls');
        cleanup=()=>{closed=true;zoomGeneration++;observer?.disconnect();resizeObserver?.disconnect();queue=[];active.forEach(job=>job.render?.cancel());Promise.resolve(task.destroy()).catch(()=>{});tools.remove();};
        const doc=await task.promise;if(!current())return;if(doc.numPages>1000)throw Error('This PDF has more than 1,000 pages. Download it to read the full document.');
        const first=await doc.getPage(1);if(!current())return;
        const base=first.getViewport({scale:1});pageDims.set(1,base);
        const viewport=el('div','sv-pdf-scroll');viewport.tabIndex=0;viewport.setAttribute('aria-label','PDF pages');
        const pages=el('div','sv-pdf-document');viewport.append(pages);body.replaceChildren(viewport);
        const pageLabel=el('span','sv-pdf-page-count'),zoomLabel=el('span','sv-pdf-zoom-label');pageLabel.setAttribute('aria-live','polite');
        const jump=direction=>{const n=Math.max(1,Math.min(doc.numPages,pageNumber+direction));wrappers[n-1]?.scrollIntoView({block:'start',behavior:'smooth'});};
        const previousPage=button('Previous PDF page','chevron-left',()=>jump(-1)),nextPage=button('Next PDF page','chevron-right',()=>jump(1));
        const minus=button('Zoom out','minus',()=>setZoom(Math.max(25,(zoom==='fit'?Math.round(scale()*75):zoom)-25)));
        const plus=button('Zoom in','plus',()=>setZoom(Math.min(200,(zoom==='fit'?Math.round(scale()*75):zoom)+25)));
        const fit=el('button','sv-pdf-fit','Fit');fit.type='button';fit.setAttribute('aria-label','Fit page width');fit.addEventListener('click',()=>setZoom('fit'));
        const actual=el('button','sv-pdf-actual');actual.type='button';actual.setAttribute('aria-label','Set zoom to 100 percent');actual.append(zoomLabel);actual.addEventListener('click',()=>setZoom(100));
        tools.append(previousPage,pageLabel,nextPage,minus,actual,plus,fit);header.insertBefore(tools,download);
        function scale(){return zoom==='fit'?Math.max(160,Math.min(900,body.clientWidth-64))/base.width:zoom/75;}
        function updatePage(){
          const top=viewport.scrollTop+Math.min(120,viewport.clientHeight*.25);let closest=0;for(let i=0;i<wrappers.length;i++){if(wrappers[i].offsetTop<=top)closest=i;else break;}
          pageNumber=closest+1;pageLabel.textContent=`Page ${pageNumber} / ${doc.numPages}`;previousPage.disabled=pageNumber===1;nextPage.disabled=pageNumber===doc.numPages;
        }
        function setZoom(value){
          const anchorNumber=pageNumber,anchor=wrappers[anchorNumber-1],fraction=anchor?(viewport.scrollTop-anchor.offsetTop)/Math.max(1,anchor.offsetHeight):0;
          zoom=value;layout();const nextAnchor=wrappers[anchorNumber-1];if(nextAnchor)viewport.scrollTop=nextAnchor.offsetTop+fraction*nextAnchor.offsetHeight;updatePage();
          if(!observer)enqueue(wrappers[pageNumber-1]);
        }
        function layout(){
          const generation=++zoomGeneration;observer?.disconnect();queue=[];active.forEach(job=>job.render?.cancel());pages.replaceChildren();wrappers=[];
          zoomLabel.textContent=(zoom==='fit'?Math.round(scale()*75):zoom)+'%';minus.disabled=zoom!== 'fit'&&zoom<=25;plus.disabled=zoom!== 'fit'&&zoom>=200;fit.setAttribute('aria-pressed',String(zoom==='fit'));
          const s=scale();
          for(let n=1;n<=doc.numPages;n++){
            const dim=pageDims.get(n)||base,wrap=el('section','sv-pdf-page'),sheet=el('div','sv-pdf-sheet');wrap.dataset.page=String(n);wrap.dataset.generation=String(generation);wrap.setAttribute('aria-label',`Page ${n} of ${doc.numPages}`);
            sheet.style.width=Math.ceil(dim.width*s)+'px';sheet.style.height=Math.ceil(dim.height*s)+'px';sheet.setAttribute('aria-busy','true');sheet.append(el('span','sv-pdf-page-placeholder',`Page ${n}`));
            const caption=el('div','sv-pdf-page-caption',`Page ${n} of ${doc.numPages}`);wrap.append(sheet,caption);pages.append(wrap);wrappers.push(wrap);
          }
          if(typeof IntersectionObserver!=='undefined'){
            observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)enqueue(entry.target);},{root:viewport,rootMargin:'700px 0px'});wrappers.forEach(w=>observer.observe(w));
          }else enqueue(wrappers[pageNumber-1]||wrappers[0]);
          updatePage();
        }
        function enqueue(wrap){if(!wrap||wrap.dataset.renderState||Number(wrap.dataset.generation)!==zoomGeneration)return;wrap.dataset.renderState='queued';queue.push(wrap);pump();}
        function evictPages(){
          const ready=wrappers.filter(w=>w.dataset.renderState==='ready').sort((a,b)=>Math.abs(Number(b.dataset.page)-pageNumber)-Math.abs(Number(a.dataset.page)-pageNumber));
          while(ready.length>6){const candidate=ready.findIndex(w=>w.offsetTop+w.offsetHeight<viewport.scrollTop||w.offsetTop>viewport.scrollTop+viewport.clientHeight);if(candidate<0)break;const [wrap]=ready.splice(candidate,1),sheet=wrap.querySelector('.sv-pdf-sheet'),canvas=sheet.querySelector('canvas');if(canvas){canvas.width=0;canvas.height=0;}sheet.replaceChildren(el('span','sv-pdf-page-placeholder',`Page ${wrap.dataset.page}`));delete wrap.dataset.renderState;}
        }
        function pump(){
          queue.sort((a,b)=>Math.abs(Number(a.dataset.page)-pageNumber)-Math.abs(Number(b.dataset.page)-pageNumber));
          while(active.size<2&&queue.length){
            const wrap=queue.shift(),turn=zoomGeneration,n=Number(wrap.dataset.page),job={render:null};if(wrap.offsetTop+wrap.offsetHeight<viewport.scrollTop-700||wrap.offsetTop>viewport.scrollTop+viewport.clientHeight+700){delete wrap.dataset.renderState;continue;}active.add(job);
            const alive=()=>current()&&!closed&&turn===zoomGeneration&&wrap.isConnected;
            (async()=>{
              try{
                const page=await doc.getPage(n);if(!alive())return;const dim=page.getViewport({scale:1});pageDims.set(n,dim);
                const vp=page.getViewport({scale:scale()}),density=Math.min(devicePixelRatio||1,2,Math.sqrt(6000000/(vp.width*vp.height))),sheet=wrap.querySelector('.sv-pdf-sheet');
                if(vp.width*density>16000||vp.height*density>16000)throw Error('Page dimensions exceed the preview limit.');
                sheet.style.width=Math.ceil(vp.width)+'px';sheet.style.height=Math.ceil(vp.height)+'px';
                const canvas=el('canvas');canvas.width=Math.ceil(vp.width*density);canvas.height=Math.ceil(vp.height*density);canvas.style.width=vp.width+'px';canvas.style.height=vp.height+'px';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`${file.name}, page ${n}`);
                job.render=page.render({canvasContext:canvas.getContext('2d'),viewport:vp,transform:[density,0,0,density,0,0]});await job.render.promise;if(!alive())return;
                sheet.replaceChildren(canvas);sheet.removeAttribute('aria-busy');wrap.dataset.renderState='ready';evictPages();
                const text=await page.getTextContent();if(!alive())return;wrap.querySelector('.sv-pdf-page-text')?.remove();const details=el('details','sv-pdf-page-text');details.append(el('summary','',`Read page ${n} text`),el('p','',text.items.map(i=>i.str).join(' ')));wrap.append(details);
              }catch(error){if(alive()&&error.name!=='RenderingCancelledException'){const sheet=wrap.querySelector('.sv-pdf-sheet');sheet.removeAttribute('aria-busy');sheet.replaceChildren(el('p','sv-pdf-page-error','This page couldn’t be rendered. Download the original to view it.'));}}
              finally{active.delete(job);if(current()&&!closed)pump();}
            })();
          }
        }
        viewport.addEventListener('scroll',()=>{updatePage();evictPages();for(const wrap of wrappers)if(wrap.offsetTop+wrap.offsetHeight>=viewport.scrollTop&&wrap.offsetTop<=viewport.scrollTop+viewport.clientHeight)enqueue(wrap);},{passive:true});
        layout();let lastWidth=body.clientWidth;
        if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(()=>{if(zoom==='fit'&&body.clientWidth!==lastWidth){lastWidth=body.clientWidth;setZoom('fit');}});resizeObserver.observe(body);}
      }else if(k==='sheet'){
        const sheets=await workbook(file);if(!current())return;
        const shell=el('div','sv-file-workbook'),tabs=el('div','sv-file-tabs'),view=el('div','sv-file-sheet');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Worksheets');shell.append(view,tabs);
        function select(i,focus=false){view.replaceChildren(table(sheets[i].rows));view.append(el('p','sv-file-note',`${sheets[i].rows.length} rows shown${sheets[i].truncated?' · Preview limited to 200 rows and 30 columns':''} · Values only; formatting and formulas are not recalculated.`));Array.from(tabs.children).forEach((t,j)=>{t.setAttribute('aria-selected',String(i===j));t.tabIndex=i===j?0:-1;});if(focus)tabs.children[i].focus();}
        sheets.forEach((sheet,i)=>{const b=el('button','',sheet.name);b.type='button';b.setAttribute('role','tab');b.addEventListener('click',()=>select(i));b.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%sheets.length;if(e.key==='ArrowLeft')n=(i+sheets.length-1)%sheets.length;if(e.key==='Home')n=0;if(e.key==='End')n=sheets.length-1;if(n!==undefined){e.preventDefault();select(n,true);}});tabs.append(b);});select(0);body.replaceChildren(shell);
      }else if(k==='text'){
        const text=await textFile(file);if(!current())return;const pre=el('pre','sv-file-text',text||'This file is empty.');pre.tabIndex=0;body.replaceChildren(pre);
      }else if(k==='document'&&ext==='docx'){
        const z=await zip(file),source=await z.read('word/document.xml');if(!source)throw Error('No document content was found.');const doc=xml(source);if(!current())return;
        const paper=el('article','sv-file-document');paper.append(el('p','sv-file-note','Text preview · Download for original layout and images'));
        nodes(doc,'p').slice(0,1000).forEach(p=>{const t=content(p);if(!t)return;const style=nodes(p,'pStyle')[0]?.getAttribute('w:val')||'';paper.append(el(/^Title$/i.test(style)?'h2':/^Heading/i.test(style)?'h3':'p','',t));});body.replaceChildren(paper);
      }else if(k==='slides'&&ext==='pptx'){
        const z=await zip(file),paths=[...z.entries.keys()].filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>Number(a.match(/(\d+)\.xml$/)[1])-Number(b.match(/(\d+)\.xml$/)[1]));const paper=el('article','sv-file-document');paper.append(el('p','sv-file-note','Slide text preview · Download for original layout and media'));
        for(const [i,path]of paths.slice(0,100).entries()){const doc=xml(await z.read(path));paper.append(el('h3','',`Slide ${i+1}`));nodes(doc,'p').forEach(p=>paper.append(el('p','',content(p))));}if(!current())return;body.replaceChildren(paper);
      }else if(k==='archive'&&ext==='zip'){
        const z=await zip(file);if(!current())return;const list=el('div','sv-file-archive');list.append(el('p','sv-file-note',`${z.entries.size} items · Contents are not extracted`));const ul=el('ul');[...z.entries.values()].slice(0,200).forEach(e=>{const li=el('li');li.append(el('span','',e.name),el('span','',size(e.size)));ul.append(li);});list.append(ul);body.replaceChildren(list);
      }else fallback(`There isn’t an inline viewer for ${ext?'.'+ext:'this file type'} yet.`);
      if(current()){body.removeAttribute('aria-busy');body.animate?.([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'cubic-bezier(.16,1,.3,1)'});}
    }catch(error){if(current()){fallback(error.name==='PasswordException'?'This PDF is password protected.':error.message||'This file could not be previewed.');body.removeAttribute('aria-busy');}}
  }
  const sampleSizes={"Campaign brief.pdf": 2232, "Audio sample.wav": 176444, "Campaign assets.zip": 6262, "Outreach notes.docx": 37069, "Savant motion.mp4": 367215, "AI shortlist.xlsx": 5171};
  const samples=()=>[
    ['Campaign brief.pdf','pdf','application/pdf'],['AI shortlist.xlsx','sheet','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],['Outreach notes.docx','document','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],['Savant motion.mp4','video','video/mp4'],['Audio sample.wav','audio','audio/wav'],['Campaign assets.zip','archive','application/zip']
  ].map(([name,k,type])=>({size:sampleSizes[name],id:crypto.randomUUID(),name,kind:k,type,url:'./assets/file-samples/'+encodeURIComponent(name),sample:true}));
  window.SavantFiles={kind,size,meta,typeLabel,fromFile,card,open,close,samples,csv,zip,workbook,extension};
})();
