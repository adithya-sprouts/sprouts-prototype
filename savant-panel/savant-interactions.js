/* assistant-ui Elements interaction patterns, adapted to the standalone Savant runtime.
 * One bridge to existing product actions; no second model/runtime or network requests. */
(function(){
'use strict';
const M=SavantInteractionModel, $=id=>document.getElementById(id), E=M.escape;
const state={files:[],quote:null,queue:[],paused:false,stick:true,picker:[],pick:0,mode:'',historyArchive:false,filter:'',searchHits:[],hit:0,blocked:'',offline:false,utterance:null,branches:[],branch:0};
const prefix='sprouts-savant-interactions-v1:', blobCache=new Map();
let initialized=false,syncFrame=0,drainTimer=0,priorBusy=false,editing=null,saveTimer=0,voiceDraft='';
const input=()=>$('svInput'), host=()=>$('svMsgs');
const id=()=>S.activeSessionId||(S.activeSessionId=newSavantChatId());
const uid=()=>crypto.randomUUID();
const icon=(name)=>ic(({reply:'message',volume:'play',file:'sources',image:'sources',archive:'bookmark',bolt:'sparkle',flag:'roleFlag'})[name]||name,'ic xs');
function button(label,name,action,extra=''){return `<button type="button" class="sx-icon" aria-label="${E(label)}" title="${E(label)}" onclick="${action}" ${extra}>${icon(name)}</button>`;}
function busy(){return sqBusy()||!!host()?.querySelector('.streaming');}
function announce(text){if($('sxAnnounce'))$('sxAnnounce').textContent=text;}
function notice(text){$('sxComposerStatus').textContent=text;$('sxComposerStatus').hidden=!text;announce(text);}
function persist(){if(!initialized)return;try{localStorage.setItem(prefix+id(),JSON.stringify({draft:input().value,files:state.files.map(({blob,...f})=>f),quote:state.quote,queue:state.queue,paused:state.paused,branches:state.branches,branch:state.branch,plan:sqPlan}));}catch{notice('This browser could not save the draft. Keep this tab open.');}}
function restore(){
  let saved={};try{saved=JSON.parse(localStorage.getItem(prefix+id())||'{}');}catch{}
  input().value=saved.draft||'';state.files=saved.files||[];state.quote=saved.quote||null;state.queue=saved.queue||[];state.paused=!!state.queue.length;state.branches=saved.branches||[];state.branch=saved.branch||0;sqPlan=!!saved.plan;$('sqPlan').setAttribute('aria-checked',String(sqPlan));
  state.files.forEach(f=>{if(f.status==='reading'){f.status='error';f.error='Reading was interrupted. Remove and attach the file again.';}});
  renderDraft();renderQueue();renderBranches();sync();
}
function beforeSwitch(){persist();stopAudio();closeSearch();closePicker();state.paused=true;}
function afterSwitch(){state.stick=true;restore();decorate();scroll(true);}
function composerState(){
  if(!initialized)return;
  const running=busy(),offline=state.offline||!navigator.onLine;
  const c=M.composerState({text:input().value,files:state.files,busy:running,offline,blocked:!!state.blocked,queueLength:state.queue.length,dictating:!!sqRecognition});
  input().readOnly=!!sqRecognition;input().setAttribute('aria-busy',String(running));
  $('svSend').hidden=running||c.showVoice;$('svSend').disabled=!c.canSend;$('svSend').setAttribute('aria-label','Send message');
  $('sxQueueSend').hidden=!running||(!input().value.trim()&&!state.files.length);$('sxQueueSend').disabled=!c.canSend;
  $('sqStop').hidden=!running;$('sqVoiceMode').hidden=!c.showVoice;$('svMic').hidden=running;$('svMic').disabled=running||!!state.blocked;
  $('sqPlan').disabled=running;$('svSkills').disabled=!!sqRecognition;$('svAttach').disabled=!!sqRecognition;
  const over=input().value.length>M.LIMITS.textChars;$('sxCount').hidden=input().value.length<10000;$('sxCount').textContent=input().value.length.toLocaleString()+' / 12,000';$('sxCount').classList.toggle('sx-danger',over);
  input().style.height='auto';input().style.height=Math.min(Math.max(input().scrollHeight,32),160)+'px';
  $('sxConnection').hidden=!offline&&!state.blocked;$('sxConnection').innerHTML=offline?'You’re offline. Your draft is saved.':state.blocked?E(state.blocked)+` <button onclick="SavantUI.clearBlock()">Try again</button>`:'';
}
function sync(){
  if(!initialized)return;composerState();decorate();
  const running=busy();if(priorBusy&&!running){saveCurrentSession();announce('Savant has finished.');scheduleDrain();}priorBusy=running;
  $('sxJump').hidden=state.stick||$('svScroll').scrollHeight<=$('svScroll').clientHeight+64;
}
function changed(){clearTimeout(saveTimer);saveTimer=setTimeout(persist,150);composerState();updatePicker();}
function clearDraft(){input().value='';state.files=[];state.quote=null;renderDraft();closePicker();notice('');persist();composerState();}
function send(){
  const text=input().value.trim();const c=M.composerState({text,files:state.files,busy:busy(),offline:state.offline||!navigator.onLine,blocked:!!state.blocked,queueLength:state.queue.length,dictating:!!sqRecognition});
  if(!c.canSend){if(text.length>M.LIMITS.textChars)notice('Shorten this message to 12,000 characters.');return;}
  const item={id:uid(),text:text||'Review the attached files',files:state.files.map(f=>({...f})),quote:state.quote,context:(S.svAttach||[]).map(f=>({...f}))};
  if(busy()){
    const result=M.enqueue(state.queue,item);if(result.error){notice(result.error);return;}state.queue=result.queue;clearDraft();renderQueue();persist();announce('Message queued. It will run after the current response.');return;
  }
  clearDraft();execute(item);
}
function execute(item){
  if(busy())return;state.stick=true;state.paused=false;state.pending=item;S.lastMsgKey='';S.nudgeKey='';sqLastQuery=item.text;
  // Context is a per-turn snapshot, rather than an accidental future attachment.
  S.svAttach=item.context||[];renderSvContext();
  if(item.files.length){pushUser(item.text);respondToFiles(item);}
  else if(/^\/help\b/i.test(item.text)){pushUser(item.text);sqHelp();}
  else if(/^\/summari[sz]e\b/i.test(item.text)){pushUser(item.text);summarize();}
  else if(/^\/draft\b/i.test(item.text)){pushUser(item.text);draftOutreach(item.text);}
  else if(/^\/explain\b/i.test(item.text)){pushUser(item.text);sqExplainView();}
  else routeSavant(item.text.replace(/^\/find\s*/i,'Find '));
  state.pending=null;S.svAttach=[];renderSvContext();scroll(true);composerState();persist();
}
function onUser(msg){
  if(!msg)return;msg.dataset.sxId=msg.dataset.sxId||uid();msg.dataset.timestamp=msg.dataset.timestamp||new Date().toISOString();
  const item=state.pending;if(item){msg.dataset.context=JSON.stringify(item.context||[]);if(item.quote)msg.querySelector('.bubble').insertAdjacentHTML('beforebegin',`<blockquote class="sx-sent-quote">${E(item.quote.text)}</blockquote>`);if(item.files.length)msg.insertAdjacentHTML('beforeend',filesMarkup(item.files,false));msg.dataset.files=JSON.stringify(item.files);}
  decorate();
}
function onAnswer(msg){if(msg){msg.dataset.sxId=msg.dataset.sxId||uid();msg.dataset.timestamp=new Date().toISOString();}composerState();}
function onComplete(msg){if(msg?.isConnected){decorate();saveCurrentSession();}composerState();scheduleDrain();}
function scheduleDrain(){clearTimeout(drainTimer);if(state.paused||!state.queue.length||state.blocked||state.offline||!navigator.onLine)return;drainTimer=setTimeout(()=>{if(!busy()&&state.queue.length&&!state.paused){const next=state.queue.shift();renderQueue();persist();execute(next);}},400);}
function renderQueue(){
  $('sxQueue').hidden=!state.queue.length;$('sxQueue').innerHTML=state.queue.length?`<div class="sx-subhead">${state.paused?'Paused queue':'Up next'} · ${state.queue.length}${state.paused?'<button onclick="SavantUI.resumeQueue()">Send next</button>':''}</div>`+state.queue.map((q,i)=>`<div class="sx-queue-row"><span>${E(q.text)}</span>${button('Edit queued message','edit',`SavantUI.editQueue(${i})`)}${button('Remove queued message','x',`SavantUI.removeQueue(${i})`)}</div>`).join(''):'';
}
function removeQueue(i){state.queue.splice(i,1);renderQueue();persist();composerState();}
function editQueue(i){if(input().value.trim()||state.files.length){notice('Send or clear your current draft before editing a queued message.');return;}const q=state.queue.splice(i,1)[0];input().value=q.text;state.files=q.files;state.quote=q.quote;renderDraft();renderQueue();changed();input().focus();}
function resumeQueue(){state.paused=false;scheduleDrain();renderQueue();}
function cancel(announceStop=true){
  state.paused=true;clearTimeout(drainTimer);host().querySelectorAll('.streaming').forEach(el=>{const job=streamJobs.get(el);if(job)job.cancelled=true;el.querySelectorAll('.stream-word:not(.in)').forEach(n=>n.remove());el.classList.remove('streaming');el.closest('.sv-msg')?.setAttribute('data-stopped','true');});
  sqCancel(announceStop);renderQueue();composerState();decorate();saveCurrentSession();persist();
}
function scroll(force=false){if(!initialized)return false;const sc=$('svScroll');if(force)state.stick=true;if(state.stick)requestAnimationFrame(()=>sc.scrollTo({top:sc.scrollHeight,behavior:'auto'}));else $('sxJump').hidden=false;return true;}
function decorate(){
  host().querySelectorAll('.sv-msg').forEach(msg=>{
    msg.dataset.sxId=msg.dataset.sxId||uid();
    if(msg.classList.contains('user')){if(!msg.querySelector('[data-sx-edit]'))msg.querySelector('.sv-user-meta')?.insertAdjacentHTML('beforeend',button('Edit message','edit',"SavantUI.editMessage(this)",'data-sx-edit'));return;}
    const body=msg.querySelector('.body');if(!body||body.classList.contains('streaming')||(!host().querySelector('.sv-msg.user')&&msg.classList.contains('sv-state')))return;
    let tools=msg.querySelector('.sv-response-tools');if(!tools){msg.insertAdjacentHTML('beforeend',savantResponseTools(0));tools=msg.querySelector('.sv-response-tools');}
    if(!tools.dataset.sx){tools.dataset.sx='true';tools.innerHTML=`<div class="sx-actions">${button('Copy response','copy','copySavantResponse(this)')}${button('Helpful','thumbUp',"SavantUI.rate(this,'up')",'aria-pressed="false"')}${button('Needs improvement','thumbDown',"SavantUI.rate(this,'down')",'aria-pressed="false"')}${button('Retry response','refresh','SavantUI.regenerate(this)')}${button('More response actions','more','SavantUI.messageMenu(event,this)')}</div>`;}
    if(msg.dataset.stopped&&!msg.querySelector('.sx-stopped'))msg.insertAdjacentHTML('beforeend','<div class="sx-stopped">Response stopped. '+`<button onclick="SavantUI.retryLast()">Try again</button></div>`);
    body.querySelectorAll('pre').forEach(pre=>{if(!pre.querySelector('button'))pre.insertAdjacentHTML('beforeend',button('Copy code','copy',"SavantUI.copyCode(this)"));});
  });
}
async function copyText(text,buttonEl){try{await navigator.clipboard.writeText(text);if(buttonEl){const old=buttonEl.innerHTML;buttonEl.innerHTML=icon('check');buttonEl.setAttribute('aria-label','Copied');setTimeout(()=>{if(buttonEl.isConnected){buttonEl.innerHTML=old;buttonEl.setAttribute('aria-label','Copy');}},1800);}announce('Copied.');}catch{notice('Could not copy. Select the text and use your keyboard to copy.');}}
function copyMessage(b,user=false){copyText(b.closest('.sv-msg')?.querySelector(user?'.bubble':'.body')?.innerText||'',b);}
function messageMenu(e,b){popover(b,`<div class="pop-head">Response</div><button class="pop-item" onclick="SavantUI.quoteResponse('${b.closest('.sv-msg').dataset.sxId}')">${icon('reply')}Quote in reply</button><button class="pop-item" onclick="SavantUI.readAloud('${b.closest('.sv-msg').dataset.sxId}')">${icon('volume')}Read aloud</button><button class="pop-item" onclick="SavantUI.savePromptFromResponse('${b.closest('.sv-msg').dataset.sxId}')">${icon('star')}Save request as prompt</button>`,220);}
function messageById(mid){return [...host().querySelectorAll('.sv-msg')].find(m=>m.dataset.sxId===mid);}
function quoteResponse(mid){const msg=messageById(mid);state.quote={id:mid,text:(msg?.querySelector('.body')?.innerText||'').slice(0,500)};closePop();renderDraft();persist();input().focus();}
function removeQuote(){state.quote=null;renderDraft();persist();}
function rate(b,value){const msg=b.closest('.sv-msg');if(value==='up'){msg.dataset.rating=msg.dataset.rating==='up'?'':value;applyRating(msg);saveCurrentSession();announce(msg.dataset.rating?'Marked helpful.':'Rating removed.');return;}
  dialog('Improve this response',`<p>What went wrong? This feedback is saved with this chat on this device.</p><form id="sxFeedbackForm"><fieldset class="sx-choices"><legend class="sx-sr">Feedback reason</legend>${['Inaccurate information','Missed my request','Too much detail','Something else'].map(t=>`<label><input type="radio" name="reason" value="${E(t)}" required>${E(t)}</label>`).join('')}</fieldset><label class="sx-label">More detail (optional)<textarea name="detail" rows="3" maxlength="1000" placeholder="What would have helped?"></textarea></label><footer><button type="button" class="sv-act" onclick="SavantUI.closeDialog()">Cancel</button><button class="sv-act primary">Save feedback</button></footer></form>`,b);
  $('sxFeedbackForm').onsubmit=e=>{e.preventDefault();const data=new FormData(e.currentTarget);msg.dataset.rating='down';msg.dataset.feedback=JSON.stringify({reason:data.get('reason'),detail:data.get('detail')});applyRating(msg);saveCurrentSession();closeDialog();announce('Feedback saved with this chat.');};
}
function applyRating(msg){msg.querySelector('[aria-label="Helpful"]')?.setAttribute('aria-pressed',String(msg.dataset.rating==='up'));msg.querySelector('[aria-label="Needs improvement"]')?.setAttribute('aria-pressed',String(msg.dataset.rating==='down'));}
function editMessage(b){if(busy()){notice('Stop the current response before editing a message.');return;}if(editing)cancelEdit();const msg=b.closest('.sv-msg'),bubble=msg.querySelector('.bubble');editing={msg,bubble,text:bubble.innerText};bubble.hidden=true;
  const later=[...host().children].slice([...host().children].indexOf(msg)+1).filter(n=>n.classList.contains('sv-msg')).length;
  msg.insertAdjacentHTML('afterbegin',`<form class="sx-edit-form"><textarea aria-label="Edit message" rows="3" maxlength="12000">${E(editing.text)}</textarea><p>Creates a new version of this chat. ${later?`${later} later message${later===1?'':'s'} stay in the original version.`:'The original stays available.'}</p><div><button type="button" class="sv-act" onclick="SavantUI.cancelEdit()">Cancel</button><button class="sv-act primary">Save & send</button></div></form>`);
  msg.querySelector('form').onsubmit=e=>{e.preventDefault();const text=e.currentTarget.querySelector('textarea').value.trim();if(!text)return;const target=editing.msg;cancelEdit();forkBefore(target);execute({id:uid(),text,files:[],context:[],quote:null});};msg.querySelector('textarea').focus();
}
function cancelEdit(){if(!editing)return;editing.msg.querySelector('form')?.remove();editing.bubble.hidden=false;editing=null;}
function snapshotBranch(){if(state.branches.length)state.branches[state.branch]={html:host().innerHTML,time:Date.now()};}
function forkBefore(target){snapshotBranch();if(!state.branches.length)state.branches=[{html:host().innerHTML,time:Date.now()}];while(target.nextSibling)target.nextSibling.remove();target.remove();stateEl=null;S.lastMsgKey='';state.branches.push({html:host().innerHTML,time:Date.now()});state.branch=state.branches.length-1;renderSuggest([]);renderBranches();persist();}
function renderBranches(){$('sxBranches').hidden=state.branches.length<2;$('sxBranches').innerHTML=state.branches.length<2?'':button('Previous chat version','chevL','SavantUI.switchBranch(-1)',state.branch===0?'disabled':'')+`<span>Chat version ${state.branch+1} of ${state.branches.length}</span>`+button('Next chat version','chevR','SavantUI.switchBranch(1)',state.branch===state.branches.length-1?'disabled':'');}
function switchBranch(delta){if(busy())return;const next=state.branch+delta;if(next<0||next>=state.branches.length)return;snapshotBranch();state.branch=next;host().innerHTML=state.branches[next].html;stateEl=null;S.lastMsgKey='';renderSuggest([]);renderBranches();decorate();saveCurrentSession();persist();scroll(true);}
function regenerate(b){if(busy()){notice('Wait for the current response or stop it first.');return;}const msg=b.closest('.sv-msg'),body=msg.querySelector('.body');let versions=[];try{versions=JSON.parse(msg.dataset.versions||'[]');}catch{}if(!versions.length)versions.push(body.innerHTML);versions.push(body.innerHTML);msg.dataset.versions=JSON.stringify(versions);msg.dataset.version=String(versions.length-1);
  // Replay the stored answer only. Rerunning the original tool could repeat a mutation.
  msg.querySelector('.sx-versions')?.remove();b.disabled=true;streamHTML(body,versions.at(-1),()=>{b.disabled=false;renderVersions(msg);saveCurrentSession();scheduleDrain();});composerState();announce('Replaying this response. Workspace actions are not repeated.');}
function renderVersions(msg){let versions=JSON.parse(msg.dataset.versions||'[]');msg.querySelector('.sx-versions')?.remove();if(versions.length<2)return;const i=Number(msg.dataset.version||0);msg.insertAdjacentHTML('beforeend',`<div class="sx-versions">${button('Previous response','chevL',`SavantUI.responseVersion(this,-1)`,i===0?'disabled':'')}<span>${i+1} / ${versions.length}</span>${button('Next response','chevR',`SavantUI.responseVersion(this,1)`,i===versions.length-1?'disabled':'')}</div>`);}
function responseVersion(b,d){const msg=b.closest('.sv-msg'),v=JSON.parse(msg.dataset.versions),i=Number(msg.dataset.version)+d;if(i<0||i>=v.length||busy())return;msg.dataset.version=i;msg.querySelector('.body').innerHTML=v[i];renderVersions(msg);saveCurrentSession();}
function retryLast(){let user=[...host().querySelectorAll('.sv-msg.user')].at(-1);if(user&&!busy())execute({id:uid(),text:user.querySelector('.bubble').innerText,files:[],context:[],quote:null});}
let database;
function db(){if(!database)database=new Promise((resolve,reject)=>{const req=indexedDB.open('sprouts-savant-local-files',1);req.onupgradeneeded=()=>req.result.createObjectStore('files',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});return database;}
async function putBlob(file){blobCache.set(file.id,file);const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction('files','readwrite');tx.objectStore('files').put(file);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
async function getBlob(fid){if(blobCache.has(fid))return blobCache.get(fid);const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('files').objectStore('files').get(fid);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function chooseFiles(){const f=$('sxFileInput');f.value='';f.click();}
async function addFiles(list){
  for(const file of [...list]){
    const error=M.validateFile(file,state.files);if(error){notice(file.name+': '+error);continue;}
    const item={id:uid(),name:file.name,size:file.size,type:file.type,status:'reading',progress:0};state.files.push(item);renderDraft();composerState();
    try{await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onprogress=e=>{if(e.lengthComputable){item.progress=Math.round(e.loaded/e.total*100);renderDraft();}};reader.onerror=()=>reject(reader.error);reader.onload=resolve;reader.readAsArrayBuffer(file);});await putBlob({id:item.id,blob:file,name:file.name,type:file.type});item.status='ready';item.progress=100;}
    catch{item.status='error';item.error='Could not read or save this file. Remove it and try again.';}
    renderDraft();persist();composerState();
  }
}
function filesMarkup(files,staged=true){return `<div class="sx-files" aria-label="${staged?'Attached files':'Message attachments'}">`+files.map(f=>`<div class="sx-file" data-status="${E(f.status)}"><button class="sx-file-open" onclick="SavantUI.previewFile('${f.id}')" ${f.status!=='ready'?'disabled':''}>${icon(/image/.test(f.type)?'image':'file')}<span><strong>${E(f.name)}</strong><small>${E(M.fileSize(f.size))} · ${f.status==='reading'?`Reading ${f.progress||0}%`:f.status==='error'?E(f.error):'Local file'}</small></span></button>${staged?button('Remove '+f.name,'x',`SavantUI.removeFile('${f.id}')`):''}</div>`).join('')+'</div>';}
function renderDraft(){
  $('sxFiles').innerHTML=filesMarkup(state.files);$('sxFiles').hidden=!state.files.length;
  $('sxQuote').hidden=!state.quote;$('sxQuote').innerHTML=state.quote?`<span><small>Replying to Savant</small>${E(state.quote.text)}</span>${button('Remove quote','x','SavantUI.removeQuote()')}`:'';
  composerState();
}
function removeFile(fid){state.files=state.files.filter(f=>f.id!==fid);renderDraft();persist();input().focus();}
async function previewFile(fid){
  let file;try{file=await getBlob(fid);}catch{}if(!file){notice('This file is no longer available on this device. Attach it again.');return;}
  const image=/^image\//.test(file.type),text=/\.(txt|md|csv|json)$/i.test(file.name),url=URL.createObjectURL(file.blob);
  let content=image?`<img class="sx-preview-image" src="${url}" alt="${E(file.name)}">`:text?`<pre class="sx-file-text">${E((await file.blob.text()).slice(0,30000))}</pre>`:'<p>Preview is not available for this file type. Download the original to open it.</p>';
  dialog(file.name,content+`<footer><span>${E(M.fileSize(file.blob.size))} · Stored on this device</span><a class="sv-act primary" href="${url}" download="${E(file.name)}">Download</a></footer>`);$('sxDialog').addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
}
async function respondToFiles(item){
  sqWorking=true;composerState();const generation=sqGeneration;const parts=[];
  for(const f of item.files){let data;try{data=await getBlob(f.id);}catch{}if(!data){parts.push(`<p><b>${E(f.name)}</b> is no longer available. Attach it again.</p>`);continue;}
    if(/\.(txt|md|csv|json)$/i.test(f.name)){const text=await data.blob.text(),lines=text.split(/\r?\n/).filter(Boolean);parts.push(`<p><b>${E(f.name)}</b> has ${lines.length} non-empty lines. Here’s the opening excerpt:</p><blockquote>${E(lines.slice(0,3).join('\n').slice(0,550))}</blockquote>`);}
    else parts.push(`<p><b>${E(f.name)}</b> is attached. Content analysis for this format needs the QA file service.</p>`);
  }
  if(generation!==sqGeneration)return;sqWorking=false;pushSavant(parts.join(''),{sources:item.files.map(f=>f.name)});composerState();
}
function attachMenu(e){
  popover(e.currentTarget,`<div class="pop-head">Add to your message</div><button class="pop-item" onclick="closePop();SavantUI.chooseFiles()">${icon('upload')}Attach files <small>Up to 5 · 20 MB each</small></button><button class="pop-item" onclick="SavantUI.urlForm()">${icon('link')}Add a link</button><button class="pop-item" onclick="SavantUI.contextPicker()">${icon('building')}Account or contact</button><button class="pop-item" onclick="SavantUI.attachView()">${icon('columns')}${selCount()?'Selected records':'This view'}</button><button class="pop-item" onclick="SavantUI.promptLibrary()">${icon('star')}Saved prompts</button>`,280);
}
function urlForm(){closePop();dialog('Add a link',`<p>Add a reference for this message. Web reading requires a connected source.</p><form id="sxUrlForm"><label class="sx-label">URL<input name="url" type="url" placeholder="https://example.com" required></label><p id="sxUrlError" class="sx-danger" role="alert"></p><footer><button type="button" class="sv-act" onclick="SavantUI.closeDialog()">Cancel</button><button class="sv-act primary">Add link</button></footer></form>`);$('sxUrlForm').onsubmit=e=>{e.preventDefault();const url=M.safeURL(new FormData(e.currentTarget).get('url'));if(!url){$('sxUrlError').textContent='Enter a valid http or https URL.';return;}S.svAttach=S.svAttach||[];if(!S.svAttach.some(x=>x.url===url))S.svAttach.push({type:'url',icon:'link',label:new URL(url).hostname,url});renderSvContext();persist();closeDialog();input().focus();};}
function attachView(){closePop();svAddAttach('view');persist();input().focus();}
function contextOptions(query=''){
  let accounts=[];try{accounts=typeof scopedResults==='function'?scopedResults():[];}catch{}
  return accounts.filter(a=>(a.name+' '+a.domain).toLowerCase().includes(query.toLowerCase())).slice(0,8).map(a=>({label:a.name,detail:a.domain||'Account',id:a.id,icon:'building'}));
}
function contextPicker(){closePop();dialog('Add a record',`<input id="sxContextSearch" class="sx-search-input" aria-label="Search records" placeholder="Search accounts in this view…"><div id="sxContextResults"></div><p class="sx-muted">Use an account’s People tab to choose a contact in the workspace.</p>`);$('sxContextSearch').oninput=()=>renderContextResults();renderContextResults();}
function renderContextResults(){const items=contextOptions($('sxContextSearch').value);$('sxContextResults').innerHTML=items.length?items.map(x=>`<button class="pop-item" onclick="SavantUI.addContext('${E(String(x.id))}')">${icon('building')}<span>${E(x.label)}<small>${E(x.detail)}</small></span></button>`).join(''):'<p class="sx-empty">No matching accounts in this view. Try another name.</p>';}
function addContext(recordId){const account=acctById(recordId)||contextOptions().find(x=>String(x.id)===recordId);if(!account)return;S.svAttach=S.svAttach||[];if(!S.svAttach.some(x=>String(x.recordId)===String(recordId)))S.svAttach.push({type:'account',recordId,icon:'building',label:account.name||account.label});renderSvContext();persist();closeDialog();input().focus();}
const commands=[{key:'find',label:'Find accounts',detail:'Search the sample company dataset',text:'/find '},{key:'explain',label:'Explain this view',detail:'Understand the current workspace',text:'/explain '},{key:'summarize',label:'Summarize this chat',detail:'Review the requests in this session',text:'/summarize '},{key:'draft',label:'Draft outreach',detail:'Prepare text for review',text:'/draft '},{key:'help',label:'What can Savant do?',detail:'See relevant next steps',text:'/help'}];
function updatePicker(){const value=input().value.slice(0,input().selectionStart),match=/(?:^|\s)([/@])([^\s]*)$/.exec(value);if(!match){closePicker();return;}state.mode=match[1];state.tokenStart=value.length-match[2].length-1;
  state.picker=state.mode==='/'?commands.filter(c=>(c.key+' '+c.label).toLowerCase().includes(match[2].toLowerCase())):contextOptions(match[2]);state.pick=0;renderPicker();
}
function renderPicker(){const el=$('sxPicker');el.hidden=false;input().setAttribute('aria-expanded','true');input().setAttribute('aria-controls','sxPicker');el.innerHTML=`<div class="sx-subhead">${state.mode==='/'?'Commands':'Accounts in this view'}</div>`+(state.picker.length?state.picker.map((c,i)=>`<button role="option" id="sxPick${i}" aria-selected="${i===state.pick}" onmousedown="event.preventDefault()" onclick="SavantUI.choosePicker(${i})"><span>${E(c.label)}<small>${E(c.detail)}</small></span>${icon(state.mode==='/'?'bolt':'building')}</button>`).join(''):'<div class="sx-empty">No matches. Keep typing or press Escape.</div>');input().setAttribute('aria-activedescendant',state.picker.length?'sxPick'+state.pick:'');}
function closePicker(){if(!$('sxPicker'))return;$('sxPicker').hidden=true;state.mode='';input().removeAttribute('aria-expanded');input().removeAttribute('aria-activedescendant');}
function choosePicker(i){const c=state.picker[i];if(!c)return;const end=input().selectionStart,before=input().value.slice(0,state.tokenStart),after=input().value.slice(end);if(state.mode==='/')input().value=before+c.text+after;else{S.svAttach=S.svAttach||[];S.svAttach.push({type:'account',recordId:c.id,label:c.label,icon:'building'});renderSvContext();input().value=before+'@'+c.label+' '+after;}closePicker();changed();closePicker();input().focus();}
function summarize(){const turns=[...host().querySelectorAll('.sv-msg.user .bubble')].map(e=>e.innerText).filter(t=>!/^\/summarize/.test(t));pushSavant(turns.length?'<p>Here’s what you’ve asked for in this chat:</p><ul>'+turns.slice(-8).map(t=>'<li>'+E(t)+'</li>').join('')+'</ul>':'This chat has no earlier requests to summarize.');}
function draftOutreach(text){const name=(S.svAttach||[]).find(x=>x.type==='account')?.label;const subject=name?`A question about ${name}’s growth`:'A question about your team’s growth';const body=`Hi there,\n\nI’m reaching out to understand how ${name||'your team'} keeps account and contact data current as the business grows. Are duplicate records or manual updates slowing down your team?\n\nWould a short conversation next week be useful?`;
  pushSavant(`<p>Here’s a starting draft${name?' for <b>'+E(name)+'</b>':''}. Review the claims and personalize it before sending.</p><div class="sx-artifact"><span class="sx-subhead">Outreach draft</span><h4>${E(subject)}</h4><pre>${E(body)}</pre><button class="sv-act" onclick="SavantUI.copyDraft(this)">Copy draft</button></div>`);
}
function promptLibrary(){closePop();let saved=[];try{saved=JSON.parse(localStorage.getItem(prefix+'prompts')||'[]');}catch{}state.prompts=saved;dialog('Saved prompts',`<input id="sxPromptSearch" class="sx-search-input" aria-label="Search saved prompts" placeholder="Search prompts…"><div id="sxPromptList"></div><form id="sxPromptForm"><label class="sx-label">Save a reusable prompt<textarea name="prompt" rows="3" maxlength="4000" placeholder="Find companies in…" required></textarea></label><footer><button class="sv-act primary">Save prompt</button></footer></form>`);$('sxPromptSearch').oninput=renderPrompts;$('sxPromptForm').onsubmit=e=>{e.preventDefault();let text=new FormData(e.currentTarget).get('prompt').trim();if(!text)return;state.prompts.unshift({id:uid(),text});localStorage.setItem(prefix+'prompts',JSON.stringify(state.prompts));e.currentTarget.reset();renderPrompts();};renderPrompts();}
function renderPrompts(){let q=$('sxPromptSearch').value.toLowerCase();const list=state.prompts.filter(x=>x.text.toLowerCase().includes(q));$('sxPromptList').innerHTML=list.length?list.map(p=>`<div class="sx-prompt-row"><button onclick="SavantUI.insertPrompt('${p.id}')">${E(p.text)}</button>${button('Remove saved prompt','x',`SavantUI.removePrompt('${p.id}')`)}</div>`).join(''):'<p class="sx-empty">'+(q?'No matching prompts.':'Save a prompt you use often, then insert it into any chat.')+'</p>';}
function insertPrompt(pid){const p=state.prompts.find(p=>p.id===pid);if(!p)return;input().value=[input().value,p.text].filter(Boolean).join('\n');closeDialog();changed();input().focus();}
function removePrompt(pid){state.prompts=state.prompts.filter(p=>p.id!==pid);localStorage.setItem(prefix+'prompts',JSON.stringify(state.prompts));renderPrompts();}
function savePromptFromResponse(mid){let msg=messageById(mid),prev=msg.previousElementSibling;while(prev&&!prev.classList.contains('user'))prev=prev.previousElementSibling;const text=prev?.querySelector('.bubble')?.innerText;if(!text)return;let prompts=[];try{prompts=JSON.parse(localStorage.getItem(prefix+'prompts')||'[]');}catch{}prompts.unshift({id:uid(),text});localStorage.setItem(prefix+'prompts',JSON.stringify(prompts));closePop();announce('Request saved to your prompt library.');}
let dialogReturn;
function dialog(title,html,returnTo=document.activeElement){
  closePop();let d=$('sxDialog');if(!d){d=document.createElement('dialog');d.id='sxDialog';d.className='sx-dialog';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});d.addEventListener('close',()=>{if(dialogReturn?.isConnected)dialogReturn.focus();});}
  dialogReturn=returnTo;d.innerHTML=`<header><h2 id="sxDialogTitle">${E(title)}</h2>${button('Close dialog','x','SavantUI.closeDialog()')}</header><div class="sx-dialog-body">${html}</div>`;d.setAttribute('aria-labelledby','sxDialogTitle');if(!d.open)d.showModal();requestAnimationFrame(()=>d.querySelector('input,textarea,button')?.focus());
}
function closeDialog(){const d=$('sxDialog');if(d?.open)d.close();}
function history(e){persist();saveCurrentSession();state.historyAnchor=e.currentTarget;state.filter='';state.historyArchive=false;popover(e.currentTarget,`<div class="sx-history-head"><strong>Chats</strong><button class="sv-act" onclick="newSession()">New chat</button></div><input class="sq-history-search" aria-label="Search chats" placeholder="Search title or chat ID…" oninput="SavantUI.filterHistory(this.value)"><div class="sx-history-tabs"><button aria-pressed="true" onclick="SavantUI.historyMode(false,this)">Recent</button><button aria-pressed="false" onclick="SavantUI.historyMode(true,this)">Archived</button></div><div id="sqHistoryRows" class="sq-history-rows"></div>`,320);filterHistory('');}
function historyMode(archived,b){state.historyArchive=archived;b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filterHistory(state.filter);}
function filterHistory(q){state.filter=q;let rows=M.filterSessions(S.sessions,q,state.historyArchive);$('sqHistoryRows').innerHTML=rows.length?rows.map(s=>`<div class="sq-history-row ${s.id===S.activeSessionId?'current':''}"><button class="sq-history-load" onclick="loadSession('${s.id}')" ${s.id===S.activeSessionId?'aria-current="true"':''}><span><strong>${s.pinned?'★ ':''}${E(s.title)}</strong><small>${s.id===S.activeSessionId?'Current · ':''}${M.relativeTime(s.updatedAt||Date.now())}</small></span></button>${button('Chat actions for '+s.title,'more',`SavantUI.sessionMenu(event,'${s.id}')`)}</div>`).join(''):`<div class="sx-empty">${q?'No chats match this title or ID.':state.historyArchive?'No archived chats.':'Your conversations will appear here.'}</div>`;}
function sessionMenu(e,sid){const s=S.sessions.find(x=>x.id===sid);if(!s)return;popover(e.currentTarget,`<div class="pop-head">${E(s.title)}</div><button class="pop-item" onclick="SavantUI.renameSession('${sid}')">${icon('edit')}Rename</button><button class="pop-item" onclick="SavantUI.toggleSession('${sid}','pinned')">${icon('star')}${s.pinned?'Unpin':'Pin chat'}</button><button class="pop-item" onclick="SavantUI.copySessionId('${sid}')">${icon('copy')}Copy chat ID</button><button class="pop-item" onclick="SavantUI.exportSession('${sid}')">${icon('download')}Export transcript</button><button class="pop-item" onclick="SavantUI.toggleSession('${sid}','archived')">${icon('archive')}${s.archived?'Restore chat':'Archive chat'}</button>`,220);}
function renameSession(sid){const s=S.sessions.find(x=>x.id===sid);if(!s)return;dialog('Rename chat',`<form id="sxRenameForm"><label class="sx-label">Chat name<input name="title" maxlength="80" value="${E(s.title)}" required></label><footer><button type="button" class="sv-act" onclick="SavantUI.closeDialog()">Cancel</button><button class="sv-act primary">Save</button></footer></form>`);$('sxRenameForm').onsubmit=e=>{e.preventDefault();let title=new FormData(e.currentTarget).get('title').trim();if(!title)return;s.title=title;s.renamed=true;s.updatedAt=Date.now();if(sid===S.activeSessionId)setSessionTitle(title);sqPersist();closeDialog();announce('Chat renamed.');};}
function toggleSession(sid,key){const s=S.sessions.find(x=>x.id===sid);if(!s)return;s[key]=!s[key];s.updatedAt=Date.now();sqPersist();closePop();announce(key==='archived'?(s.archived?'Chat archived. You can restore it from Archived chats.':'Chat restored.'):(s.pinned?'Chat pinned.':'Chat unpinned.'));if(key==='archived'&&s.archived&&sid===S.activeSessionId)newSession();}
function copySessionId(sid){copyText(sid);closePop();}
function exportSession(sid,support=false){saveCurrentSession();const s=S.sessions.find(x=>x.id===sid);if(!s){notice('Start a conversation before exporting.');return;}const temp=document.createElement('div');temp.innerHTML=s.html;const messages=[...temp.querySelectorAll('.sv-msg')].map(m=>({role:m.classList.contains('user')?'user':'assistant',content:(m.querySelector('.bubble,.body,.sv-evt')?.textContent||'').trim(),timestamp:m.dataset.timestamp||null})).filter(m=>m.content);
  const text=support?JSON.stringify({chatId:s.id,title:s.title,exportedAt:new Date().toISOString(),environment:'local prototype',messages},null,2):`# ${s.title}\n\nChat ID: ${s.id}\n\n`+messages.map(m=>`## ${m.role==='user'?'You':'Savant'}\n\n${m.content}`).join('\n\n');download(text,support?'savant-support-'+s.id+'.json':'savant-'+s.id+'.md',support?'application/json':'text/markdown');closePop();}
function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);announce('Download prepared.');}
function addDetailActions(){const details=document.querySelector('#popRoot .sv-chat-details');if(!details||details.querySelector('.sx-detail-actions'))return;details.insertAdjacentHTML('beforeend',`<div class="sx-detail-actions"><button onclick="SavantUI.openSearch()">${icon('search')}Find in chat</button><button onclick="SavantUI.exportSession('${id()}')">${icon('download')}Export</button><button onclick="SavantUI.supportBundle()">${icon('flag')}Report a bug</button></div>`);}
function supportBundle(){closePop();dialog('Report a chat issue',`<p>Download this chat’s ID and transcript to share with Sprouts support. Review the file before sending it.</p><label class="sx-label">What went wrong?<textarea id="sxBugDescription" rows="3" maxlength="2000" placeholder="What happened, and what did you expect?"></textarea></label><footer><button class="sv-act" onclick="SavantUI.closeDialog()">Cancel</button><button class="sv-act primary" onclick="SavantUI.downloadSupport()">Download report</button></footer>`);}
function downloadSupport(){saveCurrentSession();const s=S.sessions.find(x=>x.id===id());const description=$('sxBugDescription').value;const temp=document.createElement('div');temp.innerHTML=s?.html||'';download(JSON.stringify({chatId:id(),title:s?.title,description,transcript:temp.innerText||temp.textContent},null,2),'savant-issue-'+id()+'.json','application/json');closeDialog();}
function openSearch(){closePop();$('sxSearch').hidden=false;$('sxSearchInput').focus();}
function clearMarks(){host().querySelectorAll('mark.sx-hit').forEach(m=>m.replaceWith(document.createTextNode(m.textContent)));host().normalize();}
function searchConversation(){clearMarks();const q=$('sxSearchInput').value.trim().toLowerCase();state.searchHits=[];state.hit=0;
  if(q)host().querySelectorAll('.bubble,.body').forEach(container=>{const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const node of nodes){let text=node.textContent,pos=0,index=text.toLowerCase().indexOf(q);if(index<0)continue;const f=document.createDocumentFragment();while(index>=0){f.append(text.slice(pos,index));const mark=document.createElement('mark');mark.className='sx-hit';mark.textContent=text.slice(index,index+q.length);f.append(mark);state.searchHits.push(mark);pos=index+q.length;index=text.toLowerCase().indexOf(q,pos);}f.append(text.slice(pos));node.replaceWith(f);}});
  showHit();
}
function showHit(){state.searchHits.forEach((el,i)=>el.classList.toggle('current',i===state.hit));$('sxSearchCount').textContent=state.searchHits.length?`${state.hit+1} of ${state.searchHits.length}`:$('sxSearchInput').value?'No matches':'';if(state.searchHits.length){state.stick=false;state.searchHits[state.hit].scrollIntoView({block:'center',behavior:'auto'});}}
function nextHit(d){if(state.searchHits.length){state.hit=(state.hit+d+state.searchHits.length)%state.searchHits.length;showHit();}}
function closeSearch(){if(!$('sxSearch'))return;clearMarks();$('sxSearch').hidden=true;$('sxSearchInput').value='';state.searchHits=[];}
function readAloud(mid){closePop();const msg=messageById(mid);if(!msg)return;dialog('Read aloud',`<p id="sxSpeechStatus" role="status">Ready to read this response.</p><div class="sx-speech-controls"><button class="sv-act primary" id="sxSpeak">Play</button><button class="sv-act" id="sxPause" disabled>Pause</button><button class="sv-act" id="sxSpeechStop" disabled>Stop</button><button class="sv-act" id="sxSpeed">1×</button></div><p class="sx-muted">Uses your browser’s available voice.</p>`);if(!('speechSynthesis' in window)){$('sxSpeechStatus').textContent='Read aloud isn’t available in this browser.';$('sxSpeak').disabled=true;return;}state.speechText=msg.querySelector('.body').innerText;state.speed=1;$('sxSpeak').onclick=startAudio;$('sxPause').onclick=()=>{if(speechSynthesis.paused){speechSynthesis.resume();$('sxPause').textContent='Pause';}else{speechSynthesis.pause();$('sxPause').textContent='Resume';}};$('sxSpeechStop').onclick=()=>{stopAudio();$('sxSpeechStatus').textContent='Playback stopped.';$('sxSpeak').disabled=false;$('sxPause').disabled=true;$('sxSpeechStop').disabled=true;};$('sxSpeed').onclick=()=>{state.speed=state.speed===1?1.25:state.speed===1.25?1.5:1;$('sxSpeed').textContent=state.speed+'×';if(state.utterance)startAudio();};$('sxDialog').addEventListener('close',stopAudio,{once:true});}
function startAudio(){stopAudio();const utterance=new SpeechSynthesisUtterance(state.speechText);utterance.rate=state.speed;state.utterance=utterance;utterance.onend=()=>{state.utterance=null;if($('sxSpeechStatus')){$('sxSpeechStatus').textContent='Playback complete.';$('sxSpeak').disabled=false;$('sxPause').disabled=true;}};utterance.onerror=()=>{if($('sxSpeechStatus')){$('sxSpeechStatus').textContent='Playback could not start. Try again.';$('sxSpeak').disabled=false;}};$('sxSpeechStatus').textContent='Reading aloud…';$('sxSpeak').disabled=true;$('sxPause').disabled=false;$('sxSpeechStop').disabled=false;speechSynthesis.speak(utterance);}
function stopAudio(){if(state.utterance&&'speechSynthesis'in window)speechSynthesis.cancel();state.utterance=null;}
function openVoice(){voiceDraft=input().value;sqOpenVoice();const panel=$('sqVoicePanel');panel.insertAdjacentHTML('beforeend','<div class="sx-voice-actions"><button class="sv-act" onclick="SavantUI.discardVoice()">Discard transcript</button><button class="sv-act" onclick="SavantUI.keepVoice()">Use transcript</button></div>');$('sqVoiceStatus').textContent='Dictate your message, then review it before sending. Live voice replies are not connected.';}
function discardVoice(){sqEndDictation();input().value=voiceDraft;sqCloseVoice();changed();input().focus();}
function keepVoice(){sqEndDictation();sqCloseVoice();changed();input().focus();}
function keydown(e){
  if(e.isComposing||e.keyCode===229)return;
  if(!$('sxPicker').hidden&&['ArrowDown','ArrowUp','Enter','Escape'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape')closePicker();else if(e.key==='Enter')choosePicker(state.pick);else if(state.picker.length){state.pick=(state.pick+(e.key==='ArrowDown'?1:-1)+state.picker.length)%state.picker.length;renderPicker();}return;}
  if(e.key==='Escape'){if(editing){e.preventDefault();cancelEdit();}else if(!$('sxSearch').hidden){closeSearch();input().focus();}return;}
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();send();}
}
function clearBlock(){state.blocked='';state.offline=false;sync();scheduleDrain();}
function init(){
  if(initialized)return;const pane=$('savant'),composer=pane.querySelector('.sv-composer'),box=pane.querySelector('.sv-cbox');
  pane.querySelector('.sv-head').insertAdjacentHTML('afterend',`<div id="sxConnection" class="sx-connection" role="status" hidden></div><div id="sxBranches" class="sx-branches" hidden></div><div id="sxSearch" class="sx-find" hidden><input id="sxSearchInput" aria-label="Find in chat" placeholder="Find in chat…"><span id="sxSearchCount"></span>${button('Previous match','chevU','SavantUI.nextHit(-1)')}${button('Next match','chevD','SavantUI.nextHit(1)')}${button('Close search','x','SavantUI.closeSearch()')}</div>`);
  composer.insertAdjacentHTML('afterbegin',`<div id="sxQueue" class="sx-queue" hidden></div><button id="sxJump" class="sx-jump" hidden onclick="SavantUI.scroll(true)">${icon('chevD')}Back to latest</button><div id="sxPicker" class="sx-picker" role="listbox" aria-label="Composer suggestions" hidden></div>`);
  box.insertAdjacentHTML('afterbegin','<div id="sxQuote" class="sx-quote" hidden></div><div id="sxFiles" hidden></div>');
  box.insertAdjacentHTML('beforeend','<div id="sxCount" class="sx-count" hidden></div>');
  $('sqStop').insertAdjacentHTML('afterend',`<button id="sxQueueSend" class="sv-send" aria-label="Queue message" title="Queue message" hidden onclick="SavantUI.send()">${icon('plus')}</button>`);
  composer.insertAdjacentHTML('beforeend','<p id="sxComposerStatus" class="sx-composer-status" role="status" hidden></p><input id="sxFileInput" type="file" multiple accept=".txt,.md,.csv,.json,.pdf,.doc,.docx,.xlsx,.png,.jpg,.jpeg,.webp" hidden><div id="sxAnnounce" role="status" aria-live="polite" class="sx-sr"></div>');
  input().addEventListener('keydown',keydown,true);input().addEventListener('input',changed);input().addEventListener('click',updatePicker);
  $('sxFileInput').onchange=e=>addFiles(e.target.files);$('svAttach').onclick=attachMenu;$('sqVoiceMode').onclick=openVoice;$('sqStop').onclick=()=>cancel();$('svHistory').onclick=history;
  $('sxSearchInput').oninput=searchConversation;$('sxSearchInput').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();nextHit(e.shiftKey?-1:1);}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeSearch();input().focus();}};
  $('svScroll').addEventListener('scroll',()=>{const sc=$('svScroll');state.stick=sc.scrollHeight-sc.scrollTop-sc.clientHeight<80;$('sxJump').hidden=state.stick;},{passive:true});
  let dragDepth=0;box.addEventListener('dragenter',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();dragDepth++;box.classList.add('sx-dragging');}});box.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy';}});box.addEventListener('dragleave',()=>{if(--dragDepth<=0)box.classList.remove('sx-dragging');});box.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();dragDepth=0;box.classList.remove('sx-dragging');addFiles(e.dataTransfer.files);}});input().addEventListener('paste',e=>{if(e.clipboardData.files.length){e.preventDefault();addFiles(e.clipboardData.files);}});
  const observer=new MutationObserver(()=>{if(!syncFrame)syncFrame=requestAnimationFrame(()=>{syncFrame=0;sync();});});observer.observe(host(),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  new MutationObserver(addDetailActions).observe($('popRoot'),{childList:true,subtree:true});
  window.addEventListener('offline',()=>{sync();announce('You’re offline. Your draft is saved.');});window.addEventListener('online',()=>{sync();scheduleDrain();});window.addEventListener('beforeunload',persist);
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='f'&&pane.contains(document.activeElement)){e.preventDefault();openSearch();}if(e.key==='Escape'&&editing){cancelEdit();}if(e.key==='Escape'&&!$('sxPicker').hidden)closePicker();});
  const resize=$('svResize');resize.tabIndex=0;resize.setAttribute('role','separator');resize.setAttribute('aria-label','Resize Savant panel');resize.setAttribute('aria-orientation','vertical');resize.setAttribute('aria-valuemin','320');resize.setAttribute('aria-valuemax','600');resize.setAttribute('aria-valuenow','384');resize.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();let width=e.key==='Home'?320:e.key==='End'?600:Math.max(320,Math.min(600,pane.getBoundingClientRect().width+(e.key==='ArrowRight'?20:-20)));pane.style.width=width+'px';pane.style.minWidth=width+'px';resize.setAttribute('aria-valuenow',String(width));};
  initialized=true;restore();decorate();
  if(new URL(location.href).searchParams.has('savantScenario'))setTimeout(()=>scenario(new URL(location.href).searchParams.get('savantScenario')),200);
}
function recordDecision(label){const user=[...host().querySelectorAll('.sv-msg.savant')].at(-1);if(user&&!user.querySelector('.sx-receipt'))user.insertAdjacentHTML('beforeend','<div class="sx-receipt">'+icon('check')+E(label)+'</div>');}
function scenario(name){
  if(!new URL(location.href).searchParams.has('savantScenario'))return;
  goModule('discover');openPane(true);newSession();state.offline=false;state.blocked='';
  if(name==='empty')return;
  if(name==='composer'){input().value='Find fintech companies in the US\nFocus on teams hiring in revenue operations.';changed();return;}
  if(name==='commands'){input().value='/';changed();return;}
  if(name==='mentions'){input().value='@';changed();return;}
  if(name==='attachments'){addFiles([new File(['Account,Industry\nAcme,Fintech\nExample,Software'],'target-accounts.csv',{type:'text/csv'})]);return;}
  if(name==='attachment-error'){state.files=[{id:uid(),name:'accounts.csv',size:1200,status:'error',error:'Reading was interrupted. Remove and attach the file again.'}];renderDraft();return;}
  if(name==='offline'){input().value='Find healthcare companies';state.offline=true;sync();return;}
  if(name==='quota'){state.blocked='Your workspace limit has been reached. Contact your administrator.';sync();return;}
  if(name==='permission'){pushUser('Export the current account list');pushSavant('You need export access for this workspace. Ask your administrator for access; your current results are preserved.');return;}
  if(name==='voice'){openVoice();return;}
  if(name==='plan'){sqPlan=true;$('sqPlan').setAttribute('aria-checked','true');execute({id:uid(),text:'Find fintech companies',files:[],context:[],quote:null});return;}
  if(name==='working'||name==='queue'){execute({id:uid(),text:'Find fintech companies',files:[],context:[],quote:null});if(name==='queue'){input().value='Explain this view';send();input().value='What can you do here?';send();}return;}
  if(name==='error'){pushUser('Find fintech companies');sqFailure('Search could not finish. Your previous results are preserved.',()=>sqRunSearch('Find fintech companies'));return;}
  if(name==='stopped'){execute({id:uid(),text:'Find fintech companies',files:[],context:[],quote:null});setTimeout(()=>cancel(),300);return;}
  if(name==='needs-input'){pushUser('Find the right people');pushSavant('Which roles would you like to reach?',{actions:[{label:'Revenue leaders',fn:"SavantUI.answerChoice('Revenue leaders')"},{label:'Operations leaders',fn:"SavantUI.answerChoice('Operations leaders')"}]});return;}
  if(name==='partial'){pushUser('Review these accounts');pushSavant('<p>Two account records are ready. One record could not be read.</p><details class="sx-tool"><summary>Account lookup · Partial result</summary><p>Completed: 2 records<br>Unavailable: 1 record</p></details>',{actions:[{label:'Retry failed record',fn:'SavantUI.retryFixture()'}]});return;}
  if(name==='draft'){pushUser('Draft a first touch for these accounts');draftOutreach('');return;}
  if(name==='long-thread'){for(let i=1;i<=10;i++){pushUser('Review account group '+i);pushSavant('<p>Group '+i+' is ready for review. Check the account fit, recent signals, and contact coverage before choosing your next action.</p>');}return;}
  pushUser('What can you do here?');sqHelp();
}
function retryFixture(){recordDecision('Retry requested');pushSavant('The remaining record is ready in this interaction example. The two completed records were preserved.');}
function answerChoice(choice){pushUser(choice);pushSavant('Choose an account in the workspace, then use Source contacts to review '+E(choice.toLowerCase())+'.',{actions:[{label:'Open contacts',fn:"S.entity='contacts';renderResults()"}]});}
function cancelStreams(){host()?.querySelectorAll('.streaming').forEach(el=>{const job=streamJobs.get(el);if(job)job.cancelled=true;el.querySelectorAll('.stream-word:not(.in)').forEach(n=>n.remove());el.classList.remove('streaming');});}
window.SavantUI={send,busy,composerState,scroll,onUser,onAnswer,onComplete,beforeSwitch,afterSwitch,changed,cancel,cancelStreams,copyMessage,copyText,copyCode:b=>copyText(b.parentElement.querySelector('code')?.innerText||'',b),copyDraft:b=>copyText(b.closest('.sx-artifact').innerText.replace(/Copy draft$/,''),b),messageMenu,quoteResponse,removeQuote,rate,editMessage,cancelEdit,switchBranch,regenerate,responseVersion,retryLast,editQueue,removeQueue,resumeQueue,chooseFiles,addFiles,removeFile,previewFile,attachMenu,urlForm,contextPicker,addContext,attachView,choosePicker,promptLibrary,insertPrompt,removePrompt,savePromptFromResponse,closeDialog,history,filterHistory,historyMode,sessionMenu,renameSession,toggleSession,copySessionId,exportSession,supportBundle,downloadSupport,openSearch,searchConversation,nextHit,closeSearch,readAloud,openVoice,discardVoice,keepVoice,clearBlock,recordDecision,scenario,retryFixture,answerChoice};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
