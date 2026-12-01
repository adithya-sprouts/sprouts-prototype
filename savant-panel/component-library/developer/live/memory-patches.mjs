/** Change only the data boundary of the approved Memory dialog. Fail if its source changes. */
export function patchMemory(source) {
  function once(before, after) {
    if (source.split(before).length !== 2) throw Error('Memory source changed: ' + before.slice(0, 90));
    source = source.replace(before, after);
  }
  once("const store=SavantMemoryModel.createStore({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});", "const store=window.SavantLiveMemory; if(!store)throw Error('Install the live memory adapter before the Memory dialog.');\n  let serverLoading=false,serverSaving=false,viewGeneration=0;");
  const detailStart=source.indexOf('  // Local preparation delay');
  const detailEnd=source.indexOf('  // Escaped, deliberately small document grammar');
  if(detailStart<0||detailEnd<=detailStart)throw Error('Memory detail boundary changed.');
  source=source.slice(0,detailStart)+`  const MAX_TEXT=12000;
  let detailPending=false;
  function cancelDetail(){detailPending=false;}
  function openDetail(id){
    const item=state().items.find(x=>x.id===id&&x.scope===scope);if(!item)return;
    selected=id;editing=null;confirmDelete=false;notice='';error='';render();focus('#sm-heading');
  }
`+source.slice(detailEnd);
  once("function commit(fn,message){try{fn();announce(message);document.dispatchEvent(new CustomEvent('savant-memory-change'));return true;}catch(e){error=e.message;notice='';return false;}}", `async function commit(fn,message){
    if(serverSaving)return false;
    const owner=viewGeneration;serverSaving=true;render();
    try{await fn();if(owner!==viewGeneration)return false;role=state().role;announce(message);document.dispatchEvent(new CustomEvent('savant-memory-change'));return true;}
    catch(e){if(owner===viewGeneration&&e.name!=='AbortError'){error=e.message;notice='';}return false;}
    finally{serverSaving=false;}
  }`);
  once('function openSettings(prefill){','async function openSettings(prefill){');
  once("    clearView();scope='personal';mode='settings';restoreDraft();", "    const owner=++viewGeneration;clearView();scope='personal';mode='settings';serverLoading=true;");
  once("    render();if(!dialog.open)dialog.showModal();focus(editing?'[name=\"title\"]':'#sm-heading');", `    render();if(!dialog.open)dialog.showModal();
    try{await store.refresh();if(owner!==viewGeneration)return;role=state().role;restoreDraft();if(typeof prefill==='string'&&prefill)editing={title:prefill.slice(0,80),text:prefill,source:'Saved from chat'};}
    catch(e){if(owner!==viewGeneration)return;if(e.name!=='AbortError')error=e.message;}
    finally{if(owner===viewGeneration){serverLoading=false;render();focus(editing?'[name="title"]':'#sm-heading');}}
`);
  once("if(!mode)return;cancelDetail();stashDraft();dialog.close();mode='';clearView();", "if(!mode)return;viewGeneration++;cancelDetail();stashDraft();dialog.close();mode='';serverLoading=false;clearView();");
  once("const content=editing?form():selected?detail():scope==='policy'?policy():list();", `const content=serverLoading?loadingBook():!store.isLoaded()?'<h2 id="sm-heading" tabindex="-1">Saved memory</h2>'+btn('refresh','Try again'):editing?form():selected?detail():scope==='policy'?policy():list();`);
  const footerStart=source.indexOf('<footer class="sm-preview">');
  const footerEnd=source.indexOf('</footer>',footerStart);
  if(footerStart<0||footerEnd<0)throw Error('Memory preview footer changed.');
  source=source.slice(0,footerStart)+source.slice(footerEnd+'</footer>'.length);
  once("  function click(event){", "  async function click(event){");
  once("    if(a==='close')return close();if(a==='settings')return openSettings();", "    if(a==='close')return close();if(serverLoading||serverSaving)return;if(a==='refresh'||a==='settings')return openSettings();");
  const roleLine="    if(a==='role'){stashDraft();role=target.dataset.role;scope='personal';clearView();restoreDraft();render();focus(`[data-role=\"${role}\"]`);return;}\n";
  once(roleLine,'');
  once('  function submit(event){','  async function submit(event){');
  once("event.preventDefault();if(!validDraft())return;if(commit", "event.preventDefault();if(serverSaving||serverLoading||!validDraft())return;if(commit");
  // Each mutating path waits for server acceptance; no success state is optimistic.
  const count=(source.match(/commit\(\(\)=>store\./g)||[]).length;
  if(count!==5)throw Error('Memory mutation count changed: '+count);
  source=source.replaceAll('commit(()=>store.','await commit(()=>store.');
  once("    dialog.innerHTML=", "    dialog.setAttribute('aria-busy',String(serverLoading||serverSaving));\n    dialog.innerHTML=");
  once("\n\n  }\n\n  function goList(){", "\n    if(serverLoading||serverSaving)for(const control of dialog.querySelectorAll('button,input,textarea'))if(control.dataset.sm!=='close')control.disabled=true;\n\n  }\n\n  function goList(){");
  const storageStart=source.indexOf("  window.addEventListener('storage'");
  const storageEnd=source.indexOf('\n',storageStart);
  if(storageStart<0||storageEnd<0)throw Error('Memory storage boundary changed.');
  source=source.slice(0,storageStart)+source.slice(storageEnd+1);
  const handleStart=source.indexOf('  function handleRequest(message){');
  const handleEnd=source.indexOf("  window.addEventListener('message'",handleStart);
  if(handleStart<0||handleEnd<0)throw Error('Memory request boundary changed.');
  source=source.slice(0,handleStart)+"  function handleRequest(){return false;} // The provider handles conversational memory requests.\n"+source.slice(handleEnd);
  // Server role is authoritative. The UI never sends the selected role as permission.
  if(source.includes('SavantMemoryModel')||source.includes('localStorage')||source.includes('Local preview'))throw Error('A local memory boundary survived the live build.');
  return source;
}
