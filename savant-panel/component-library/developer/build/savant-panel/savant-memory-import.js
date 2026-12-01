/* Local text extraction for reviewed Memory drafts. No upload, OCR or automatic save. */
(function(root,factory){
  const api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SavantMemoryImport=api;
})(typeof window==='undefined'?globalThis:window,function(root){
  'use strict';
  const limits=Object.freeze({maxBytes:10*1024*1024,maxChars:100000,maxPages:100,timeoutMs:30000});
  const accept='.txt,.md,.pdf,.docx';
  const types={txt:'text/plain',md:'text/markdown',pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
  const wordNamespaces=new Set(['http://schemas.openxmlformats.org/wordprocessingml/2006/main','http://purl.oclc.org/ooxml/wordprocessingml/main']);
  function failure(message,name='Error'){const error=new Error(message);error.name=name;return error;}
  function checkLength(length){if(length>limits.maxChars)throw failure('This file contains more than 100,000 characters. Choose a shorter file or copy the relevant section.');}
  function bound(text){checkLength(text.length);return text;}
  async function defaultPdfEngine(){const engine=await import('./assets/file-preview/pdf.min.mjs');engine.GlobalWorkerOptions.workerSrc='./assets/file-preview/pdf.worker.min.mjs';return engine;}
  function documentText(source,check){
    if(!source)throw failure('No readable text was found in this DOCX file.');
    if(/<!DOCTYPE|<!ENTITY/i.test(source))throw failure('This document structure is not supported. Save it as a new DOCX or text file.');
    if(typeof root.DOMParser!=='function')throw failure('This browser cannot read DOCX files. Try a TXT or Markdown file.');
    const doc=new root.DOMParser().parseFromString(source,'application/xml');
    if(doc.getElementsByTagNameNS('*','parsererror').length)throw failure('The DOCX document structure could not be read.');
    const paragraphs=Array.from(doc.getElementsByTagNameNS('*','p')).filter(node=>wordNamespaces.has(node.namespaceURI));
    const result=[];let length=0;
    for(const paragraph of paragraphs){
      check();let text='';
      for(const node of paragraph.getElementsByTagNameNS('*','*')){
        if(!wordNamespaces.has(node.namespaceURI))continue;
        // Text boxes can contain their own paragraphs; do not duplicate their text in the outer paragraph.
        let parent=node.parentNode;while(parent&&parent!==paragraph&&parent.localName!=='p')parent=parent.parentNode;
        if(parent!==paragraph)continue;
        if(node.localName==='t')text+=node.textContent;
        else if(node.localName==='br'||node.localName==='cr')text+='\n';
        else if(node.localName==='tab')text+='\t';
        bound(text);
      }
      if(text){length+=text.length+(result.length?2:0);checkLength(length);result.push(text);}
    }
    return result.join('\n\n');
  }
  async function read(file,{signal,zip,pdfEngine}={}){
    if(signal?.aborted)throw failure('File import cancelled.','AbortError');
    const name=String(file?.name||''),extension=name.split('.').pop().toLowerCase();
    if(!name.includes('.')||!Object.hasOwn(types,extension))throw failure('Choose a TXT, Markdown, PDF or DOCX file.');
    if(!Number.isFinite(file.size)||file.size<0||file.size>limits.maxBytes)throw failure('Choose a file up to 10 MB.');
    if(!file.size)throw failure('This file is empty. Choose a file containing text.');
    let reason=null,timer,stopReject;const cleanups=new Set(),deadline=Date.now()+limits.timeoutMs;
    const timeoutError=()=>failure('Reading this file took too long. Try a smaller file or a text version.','TimeoutError');
    const stopped=new Promise((_,reject)=>{stopReject=reject;});
    const check=()=>{if(!reason&&Date.now()>=deadline)stop(timeoutError());if(reason)throw reason;};
    const stop=error=>{if(reason)return;reason=error;for(const cleanup of cleanups)cleanup();stopReject(error);};
    const abort=()=>stop(failure('File import cancelled.','AbortError'));
    signal?.addEventListener('abort',abort,{once:true});
    timer=setTimeout(()=>stop(timeoutError()),limits.timeoutMs);
    const work=async()=>{
      check();let text='';
      if(extension==='txt'||extension==='md'){
        const data=new Uint8Array(await file.arrayBuffer());check();
        if(data.byteLength>limits.maxBytes)throw failure('Choose a file up to 10 MB.');
        try{text=new TextDecoder('utf-8',{fatal:true}).decode(data);}catch{throw failure('This text file is not valid UTF-8. Save it as UTF-8 and try again.');}
        if(/[\u0000-\u0008\u000b\u000e-\u001f\u007f]/.test(text))throw failure('This looks like a binary file. Choose a UTF-8 text or Markdown file.');
        text=bound(text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n'));
      }else if(extension==='docx'){
        const unpack=zip||root.SavantFiles?.zip;
        if(typeof unpack!=='function')throw failure('The document reader is unavailable. Refresh and try again.');
        const archive=await unpack({blob:file});check();
        const source=await archive.read('word/document.xml');check();text=documentText(source,check);
      }else{
        const engine=typeof pdfEngine==='function'?await pdfEngine():pdfEngine||await defaultPdfEngine();check();
        const data=new Uint8Array(await file.arrayBuffer());check();
        if(data.byteLength>limits.maxBytes)throw failure('Choose a file up to 10 MB.');
        const task=engine.getDocument({data,isEvalSupported:false,enableXfa:false,cMapUrl:'./assets/file-preview/cmaps/',cMapPacked:true,wasmUrl:'./assets/file-preview/wasm/',standardFontDataUrl:'./assets/file-preview/standard_fonts/'});
        let destroyed=false;
        const destroy=()=>{if(destroyed)return;destroyed=true;try{Promise.resolve(task.destroy()).catch(()=>{});}catch{}};
        cleanups.add(destroy);
        try{
          const doc=await task.promise;check();
          if(!Number.isInteger(doc.numPages)||doc.numPages<1||doc.numPages>limits.maxPages)throw failure('Choose a PDF with 100 pages or fewer.');
          const pages=[];let length=0;
          for(let number=1;number<=doc.numPages;number++){
            check();const page=await doc.getPage(number);check();
            try{
              const content=await page.getTextContent();check();let pageText='',separator='';
              for(const item of content.items){if(typeof item.str!=='string')continue;pageText+=separator+item.str;separator=item.hasEOL?'\n':' ';bound(pageText);}
              pageText=pageText.trim();if(pageText){length+=pageText.length+(pages.length?2:0);checkLength(length);pages.push(pageText);}
            }finally{page.cleanup?.();}
          }
          text=pages.join('\n\n');
          if(!text.trim())throw failure('No selectable text was found in this PDF. Scanned PDFs need OCR first; try a text version.');
        }catch(error){
          if(error.name==='PasswordException')throw failure('This PDF is password protected. Unlock it and try again.');
          throw error;
        }finally{destroy();cleanups.delete(destroy);}
      }
      check();text=bound(text).trim();
      if(!text)throw failure('No readable text was found in this file. Choose a file containing text.');
      return {text,name,size:file.size,type:types[extension],title:name.replace(/\.[^.]*$/,'').trim().slice(0,80)||'Imported memory'};
    };
    try{return await Promise.race([work(),stopped]);}
    finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);for(const cleanup of cleanups)cleanup();}
  }
  return Object.freeze({read,limits,accept});
});
