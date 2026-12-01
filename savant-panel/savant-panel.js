/* Savant companion panel. Prototype searches use the existing sample dataset.
   No model, speech transcript, external work, or source evidence is fabricated here. */
let sqGeneration=0,sqWorking=false,sqPlan=false,sqLastQuery='',sqSearchPrevious=null,sqRetry=null,sqRecognition=null;
const sqSessionKey='sprouts-savant-review-sessions-v1';
function sqClassify(q){
  const t=String(q).trim();
  if(/^(what can (you|i)|what do you do|help\b|show (me )?(your )?capabilities)/i.test(t))return 'help';
  if(/^(hi|hey|hello|thanks|thank you)[!.?\s]*$/i.test(t))return 'greeting';
  if(/^(find|search|show|list|look for)\b.*\b(compan(y|ies)|accounts?|contacts?|people|fintechs?|platforms?|businesses|startups?)\b/i.test(t)||/^(fintech|saas|series [a-f]|payments?|healthcare)\b.*(compan|account|platform|startup|fintech)/i.test(t))return 'search';
  return 'question';
}
function sqContext(){return ({discover:'Global Search',prospects:'Prospects',visitors:'Website Visitors',intelligence:'Account Intelligence',agents:'Agents',campaigns:'Campaigns',personalization:'Personalization',connectors:'Connectors'})[S.module]||'this workspace';}
function sqHelp(){
  const name=sqContext();
  const actions=S.module==='discover'?[{label:'Find fintech companies',fn:"routeSavant('Find fintech companies')"},{label:'Search with filters',fn:'enterFilterMode()'}]:[{label:'Find companies',fn:"routeSavant('Find fintech companies')"},{label:'Explain the current view',fn:'sqExplainView()'}];
  pushSavant(`You’re in <b>${esc(name)}</b>. I can help you find companies, understand the current view, or prepare a focused list. Choose a starting point, or describe your task.`,{followups:actions});
}
function sqConversation(q){
  if(sqBusy()){return true;}
  const kind=sqClassify(q);
  if(kind==='help'){pushUser(q);sqHelp();return true;}
  if(kind==='greeting'){pushUser(q);pushSavant(/^thank/i.test(q)?'You’re welcome. What would you like to work on next?':`Hi. What would you like to work on in ${esc(sqContext())}?`);return true;}
  if(/\b(chat|session)\s*(id|identifier)\b/i.test(q)){pushUser(q);pushSavant('Open the chat title above to copy this chat’s ID or rename the session.');return true;}
  if(/^(explain|what is|tell me about) (this|the current) (view|page|screen)/i.test(q)){pushUser(q);sqExplainView();return true;}
  return false;
}
function sqExplainView(){
  if(S.module==='discover'&&S.view==='results')pushSavant(`This view contains <b>${fmtN(scopedResults().length)}</b> sample accounts with ${S.chips.length} active filter${S.chips.length===1?'':'s'}. Open Filters to review the criteria; select accounts to work with a smaller group.`,{followups:[{label:'Review filters',fn:"openRail('filters')"}]});
  else sqHelp();
}
function sqClarify(){pushSavant('What would you like to work with: companies, contacts, or the current view?',{followups:[{label:'Find companies',fn:"routeSavant('Find fintech companies')"},{label:'Explain this view',fn:'sqExplainView()'}]});}
function sqWelcome(){stateMsg(`What would you like to work on in <b>${esc(sqContext())}</b>?`,[]);if(stateEl)stateEl.dataset.state='blank';renderSuggest([{label:'Find fintech companies',fn:"routeSavant('Find fintech companies')"},{label:'What can I do here?',fn:'sqHelp()'}]);}
function sqBusy(){return sqWorking||typeof S!=='undefined'&&!!S.searching;}
function sqComposerState(force=false){
  const input=document.getElementById('svInput');if(!input)return;
  const busy=force||sqBusy(),typed=!!input.value.trim();
  document.getElementById('svSend').hidden=busy||!typed;
  document.getElementById('sqVoiceMode').hidden=busy||typed;
  document.getElementById('sqStop').hidden=!busy;
  input.readOnly=busy;input.setAttribute('aria-busy',String(busy));
  document.getElementById('svMic').disabled=busy;
}
function sqTogglePlan(){sqPlan=!sqPlan;document.getElementById('sqPlan').setAttribute('aria-checked',String(sqPlan));}
function sqSearchAction(q){return "sqRunSearch(decodeURIComponent('"+encodeURIComponent(q).replace(/'/g,'%27')+"'))";}
function sqRequestSearch(q){
  sqLastQuery=q;
  if(!sqPlan){sqRunSearch(q);return;}
  pushSavant(`Here’s the plan for <b>${esc(q)}</b>:<ol><li>Turn your request into editable search criteria.</li><li>Apply them to the sample account dataset.</li><li>Open the matching records for you to review.</li></ol>`,{actions:[{label:'Run search',fn:sqSearchAction(q)},{label:'Cancel',fn:'sqCancelPlan()'}]});
}
function sqCancelPlan(){pushSavant('Plan cancelled. Your current view is unchanged.');}
function sqRunSearch(q){
  sqSearchPrevious={module:S.module,view:S.view,query:S.query,chips:S.chips.map(c=>({...c})),entity:S.entity,scope:S.scope,page:S.page,selection:new Set(S.selection),contactSelection:new Set(S.contactSelection),contactsResolved:S.contactsResolved,persona:S.persona,nlScope:S.nlScope,uploadMode:S.uploadMode,interpreted:S.interpreted,filterHistoryId:S.filterHistoryId};
  try{S.module='discover';renderNav();runQuery(q);}
  catch{sqCancel(false);sqFailure('The search could not finish. Your previous view is preserved.',()=>sqRunSearch(q));}
}
function sqCancel(announce=true){
  const active=sqBusy();sqGeneration++;sqWorking=false;
  if(typeof discoverQueryVersion!=='undefined')discoverQueryVersion++;
  if(typeof searchTicker!=='undefined')clearInterval(searchTicker);
  if(typeof savantElapsedTimers!=='undefined'){savantElapsedTimers.forEach(clearInterval);savantElapsedTimers.clear();}
  document.querySelectorAll('#svMsgs .sv-thinking:not(.done)').forEach(el=>{const completed=[...el.querySelectorAll('.sv-thinking-row')].map(row=>row.classList.contains('done'));settleSavantThinking(el.id,'Stopped');el.querySelectorAll('.sv-thinking-row').forEach((row,i)=>row.className='sv-thinking-row'+(completed[i]?' done':''));});
  if(S.searching){S.searching=false;if(sqSearchPrevious){Object.assign(S,sqSearchPrevious);sqSearchPrevious=null;}renderNav();if(S.module==='discover'){S.view==='landing'?renderLanding():renderResults();}}
  sqComposerState();setSavantOrbState('idle');sqEndDictation();
  if(active&&announce)pushSavant('Stopped. You can adjust your request and try again.',{actions:sqLastQuery?[{label:'Retry search',fn:sqSearchAction(sqLastQuery)}]:[]});
}
function sqFailure(message,retry){sqWorking=false;S.searching=false;sqRetry=retry;sqComposerState();setSavantOrbState('idle');pushSavant(esc(message),{actions:[{label:'Retry',fn:'sqRetry?.()'},{label:'Edit request',fn:"sqEditRequest()"}]});}
function sqEditRequest(){const input=document.getElementById('svInput'),last=[...document.querySelectorAll('#svMsgs .sv-msg.user .bubble')].pop();input.value=sqLastQuery||last?.textContent||'';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}
function sqPersist(){try{
  const previous=JSON.parse(localStorage.getItem(sqSessionKey)||'[]'), merged=new Map();
  for(const item of [...(Array.isArray(previous)?previous:[]),...S.sessions]){
    if(!item||typeof item.title!=='string'||typeof item.html!=='string'||!/^[\da-f-]{36}$/.test(item.id))continue;
    if(!merged.has(item.id)||(item.updatedAt||0)>=(merged.get(item.id).updatedAt||0))merged.set(item.id,item);
  }
  S.sessions=[...merged.values()].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,40);
  localStorage.setItem(sqSessionKey,JSON.stringify(S.sessions));
  if(S.activeSessionId)sessionStorage.setItem(sqSessionKey+'-active',S.activeSessionId);
}catch{/* Keep the current session usable when storage is full or disabled. */}}
function sqEnsureSession(){let id=S.activeSessionId;try{if(!S.sessions.some(s=>s.id===id))id=sessionStorage.getItem(sqSessionKey+'-active')||id;}catch{}const session=S.sessions.find(s=>s.id===id);if(session&&!$msgs().querySelector('.sv-msg.user')){S.activeSessionId=id;$msgs().innerHTML=sqNormalizeLegacyHTML(session.html);stateEl=null;S.lastMsgKey='';setSessionTitle(session.title);renderSuggest([]);}}
function sqFilterHistory(query){
  const host=document.getElementById('sqHistoryRows');if(!host)return;
  const rows=S.sessions.filter(s=>s.title.toLowerCase().includes(query.toLowerCase()));
  host.innerHTML=rows.length?rows.map(s=>`<div class="sq-history-row ${s.id===S.activeSessionId?'current':''}"><button class="sq-history-load" onclick="loadSession('${s.id}')" ${s.id===S.activeSessionId?'aria-current="true"':''}><span title="${esc(s.title)}">${esc(s.title)}</span><small>${s.id===S.activeSessionId?'Current':s.when||'Earlier'}</small></button><button class="sv-hbtn" aria-label="Rename ${esc(s.title)}" onclick="sqRenameHistory('${s.id}')">${ic('edit','ic xs')}</button></div>`).join(''):'<div class="pop-foot">'+(query?'No matching chats.':'Your chats will appear here.')+'</div>';
}
function sqRenameHistory(id){const session=S.sessions.find(s=>s.id===id);if(!session)return;const host=document.getElementById('sqHistoryRows');host.innerHTML=`<form class="sq-history-edit" onsubmit="sqSaveHistoryName(event,'${id}')"><label for="sqHistoryName">Chat name</label><input id="sqHistoryName" maxlength="80" value="${esc(session.title)}" required><div><button type="button" class="sv-act" onclick="sqFilterHistory('')">Cancel</button><button class="sv-act primary">Save</button></div></form>`;host.querySelector('input').focus();host.querySelector('input').select();}
function sqSaveHistoryName(e,id){e.preventDefault();const name=e.currentTarget.querySelector('input').value.trim();if(!name)return;const s=S.sessions.find(s=>s.id===id);s.title=name;s.renamed=true;s.updatedAt=Date.now();if(S.activeSessionId===id)setSessionTitle(name);sqPersist();sqFilterHistory('');}
function sqDockMenu(e){popover(e.currentTarget,`<div class="pop-head">Dock Savant</div>${[['beside','Beside navigation'],['left','Dock to left'],['right','Dock to right'],['bottom','Dock to bottom']].map(([key,label])=>`<button class="pop-item" role="menuitemradio" aria-checked="${(document.getElementById('app').dataset.savantDock||'beside')===key}" onclick="sqSetDock('${key}')">${ic('columns','ic sm')}<span>${label}</span>${(document.getElementById('app').dataset.savantDock||'beside')===key?ic('check','ic sm'):''}</button>`).join('')}`,220);}
function sqSetDock(position){document.getElementById('app').dataset.savantDock=position;closePop();document.getElementById('svDock').focus();}
function sqChooseFile(){const file=document.createElement('input');file.type='file';file.accept='.pdf,.csv,.txt,.doc,.docx,.xlsx,.png,.jpg,.jpeg';file.onchange=()=>{const selected=file.files?.[0];if(!selected)return;if(selected.size>20*1024*1024){toast('Choose a file smaller than 20 MB.');return;}S.svAttach=S.svAttach||[];S.svAttach.push({type:'file',icon:'upload',label:selected.name});renderSvContext();toast('File selected locally. File analysis is not connected in this preview.');};file.click();}
function sqOpenVoice(){
  const panel=document.getElementById('sqVoicePanel');panel.hidden=false;
  panel.innerHTML=`<div class="sq-voice-heading"><strong>Voice input</strong><button class="sv-hbtn" aria-label="Close voice input" onclick="sqCloseVoice()">${ic('x','ic sm')}</button></div><p id="sqVoiceStatus" role="status">Speak your request, then review the text before sending.</p><button class="sv-act" id="sqVoiceStart" onclick="sqStartDictation()">Start listening</button>`;
  panel.querySelector('#sqVoiceStart').focus();
}
function sqCloseVoice(){sqEndDictation();document.getElementById('sqVoicePanel').hidden=true;document.getElementById('sqVoiceMode').focus();}
function sqStartDictation(){
  if(sqRecognition){sqEndDictation();return;}
  if(document.getElementById('sqVoicePanel').hidden)sqOpenVoice();
  const status=document.getElementById('sqVoiceStatus'),button=document.getElementById('sqVoiceStart');
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){status.textContent='Voice input isn’t available in this browser. You can type your request below.';button.textContent='Use keyboard';button.onclick=()=>{sqCloseVoice();document.getElementById('svInput').focus();};return;}
  const recognition=new Recognition();sqRecognition=recognition;recognition.lang='en-US';recognition.interimResults=true;
  const input=document.getElementById('svInput'),original=input.value;
  recognition.onstart=()=>{status.textContent='Listening… Your words will appear in the composer.';button.textContent='Stop listening';setSavantOrbState('listening');document.getElementById('svMic').setAttribute('aria-pressed','true');};
  recognition.onresult=event=>{const words=Array.from(event.results).map(r=>r[0].transcript).join(' ');input.value=[original,words].filter(Boolean).join(' ');input.dispatchEvent(new Event('input',{bubbles:true}));};
  recognition.onerror=event=>{status.textContent=event.error==='not-allowed'?'Microphone access was denied. Allow access in your browser or type your request.':'Couldn’t hear that clearly. Try again or type your request.';};
  recognition.onend=()=>{sqRecognition=null;button.textContent='Try again';document.getElementById('svMic').setAttribute('aria-pressed','false');setSavantOrbState('idle');if(input.value!==original)status.textContent='Your transcript is ready. Review it before sending.';};
  try{recognition.start();}catch{sqRecognition=null;status.textContent='Voice input could not start. Try again or type your request.';}
}
function sqEndDictation(){if(sqRecognition){sqRecognition.stop();sqRecognition=null;}document.getElementById('svMic')?.setAttribute('aria-pressed','false');}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>{
  // Move existing controls into the QA composer anatomy; their handlers remain intact.
  const row=document.querySelector('#savant .sv-crow');row.prepend(document.getElementById('svAttach'));
  document.getElementById('sqPlan').insertAdjacentHTML('afterbegin',ic('check','ic xs'));
  document.getElementById('svHistory').setAttribute('aria-haspopup','dialog');
  try{const saved=JSON.parse(localStorage.getItem(sqSessionKey)||'[]');if(Array.isArray(saved))S.sessions=saved.filter(x=>typeof x.title==='string'&&typeof x.html==='string'&&/^[\da-f-]{36}$/.test(x.id));}catch{}
  sqComposerState();
  if(new URL(location.href).searchParams.get('savantState')==='error')setTimeout(()=>{openPane(true);pushUser('Find fintech companies');sqFailure('Search could not finish. Your current view is preserved.',()=>sqRunSearch('Find fintech companies'));},300);
  window.addEventListener('beforeunload',()=>saveCurrentSession());
});
if(typeof module!=='undefined')module.exports={sqClassify};

function sqNormalizeLegacyHTML(html){const t=document.createElement('template');t.innerHTML=html;t.content.querySelectorAll('.sv-response-tools[data-sx]').forEach(el=>{el.outerHTML=savantResponseTools(0);});t.content.querySelectorAll('[data-sx-edit],.sx-versions,.sx-detail-actions,.sx-stopped').forEach(el=>el.remove());return t.innerHTML;}
