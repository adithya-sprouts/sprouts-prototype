/* Adapter for the prototype's existing workspace actions. No legacy chat HTML is
   rendered by React. The hidden transcript is only the business-event transport. */
(() => {
  // Slow prototype replay to one word per 150 ms. This transport is only used
  // by Savant; durable workspace actions keep their existing timing.
  SAVANT_DEMO.word = 150;
  SAVANT_DEMO.wordBatch = 1;
  const originalStream = window.streamHTML;
  window.streamHTML = (host, html, onDone, pace) => originalStream(host, html, onDone,
    host.closest('#svMsgs') ? undefined : pace);
  const subscribers = new Set();
  const messageIds = new WeakMap();
  const actionNodes = new Map();
  let serial = 0, snapshot, signature = '', timer, returnModule = 'discover';
  const idFor = node => { if (!messageIds.has(node)) {node.dataset.elementMessageId ||= crypto.randomUUID();messageIds.set(node,node.dataset.elementMessageId);} return messageIds.get(node); };
  const text = node => {
    if (!node) return '';
    const copy = node.cloneNode(true);
    copy.querySelectorAll('.stream-word:not(.in),button,.sv-response-tools,.sv-thinking,.sv-actions,.sv-chips,.sv-followups').forEach(el => el.remove());
    copy.querySelectorAll('br').forEach(el => el.replaceWith('\n'));
    copy.querySelectorAll('p,li,tr,ol,ul,h1,h2,h3').forEach(el => {el.prepend('\n');el.append('\n');});
    return copy.textContent.trim();
  };
  function actions(nodes, prefix) {
    return [...nodes].filter(n => !n.disabled && n.textContent.trim()).map((node, i) => {
      const id = `${prefix}-a${i}`; actionNodes.set(id, node);
      return { id, label: node.textContent.trim() };
    });
  }
  function update() {
    clearTimeout(timer); timer = null;
    actionNodes.clear();
    const messages = [...$msgs().children].filter(n => n.matches('.sv-msg')).map(node => {
      const id = idFor(node), trace = node.querySelector('.sv-thinking');
      return {
        id, role: node.classList.contains('user') ? 'user' : 'assistant',
        text: text(node.querySelector('.bubble,.body,.sv-evt') || node),
        plan: /Here.s the plan/.test(node.textContent) ? [...node.querySelectorAll('.body ol li')].map(n=>text(n)) : [],
        streaming: !!node.querySelector('.streaming'),
        time: node.querySelector('time')?.textContent || '',
        stopped: node.dataset.stopped === 'true',
        actions: actions(node.querySelectorAll('.sv-actions button,.sv-chips button,.sv-followups button'), id),
        sources: [...node.querySelectorAll('.sv-src')].map(n => n.textContent.trim()),
        trace: trace ? { label: trace.querySelector('[data-thinking-label]')?.textContent || 'Working',
          duration: trace.querySelector('[data-elapsed]')?.textContent || '',
          status: trace.classList.contains('done') ? (trace.textContent.includes('Stopped') ? 'cancelled' : 'complete') : 'running',
          steps: [...trace.querySelectorAll('.sv-thinking-row')].map(n => ({text:n.textContent.trim(),status:n.classList.contains('done')?'complete':n.classList.contains('active')?'running':'pending'})) } : null
      };
    }).filter(m => m.text || m.trace || m.streaming);
    const data = {
      id: S.activeSessionId || '', title: document.getElementById('svSession')?.dataset.fullTitle || 'New session',
      context: sqContext(), module: S.module, messages, busy: sqBusy() || (messages.some(m=>m.role==='user') && messages.some(m => m.streaming)),
      plan: sqPlan, suggestions: actions(document.querySelectorAll('#svSuggest button'), 'suggest'),
      sessions: S.sessions.map(s => ({id:s.id,title:s.title,updatedAt:s.updatedAt || 0})),
      theme: document.documentElement.dataset.theme || 'light',
      dock: document.getElementById('app').dataset.savantDock || 'beside',
      placeholder: document.getElementById('svInput').placeholder,
      open: S.paneOpen
    };
    const next = JSON.stringify(data);
    if(next !== signature) { signature=next; snapshot=data; subscribers.forEach(fn=>fn()); }
  }
  const schedule = () => { if (!timer) timer=setTimeout(update, 50); };
  function cancel() {
    const hadWork=sqBusy() || !!$msgs().querySelector('.streaming');
    $msgs().querySelectorAll('.streaming').forEach(body=>{
      const job=streamJobs.get(body); if(job) job.cancelled=true;
      body.querySelectorAll('.stream-word:not(.in)').forEach(n=>n.remove());
      body.classList.remove('streaming'); streamJobs.delete(body);
      body.closest('.sv-msg').dataset.stopped='true';
    });
    sqCancel(false);
    if(hadWork&&!$msgs().querySelector('[data-stopped="true"]')){
      const node=document.createElement('div');node.className='sv-msg savant';node.dataset.stopped='true';
      const body=document.createElement('div');body.className='body';body.textContent='The run was stopped. Completed work has been kept.';node.append(body);$msgs().append(node);
    }
    saveCurrentSession(); update();
  }
  function forkBefore(id, q) {
    cancel(); saveCurrentSession();
    const current=S.sessions.find(s=>s.id===S.activeSessionId);
    if(current)S.sessions.unshift({...current,id:newSavantChatId(),title:current.title+' · Previous version',updatedAt:Date.now()});
    const nodes=[...$msgs().children];const at=nodes.findIndex(n=>idFor(n)===id);
    if(at<0)return;
    nodes.slice(at).forEach(n=>n.remove());stateEl=null;S.lastMsgKey='';
    routeSavant(q);saveCurrentSession();update();
  }
  window.SavantElementsBridge={
    subscribe(fn){subscribers.add(fn);return()=>subscribers.delete(fn);}, getSnapshot:()=>snapshot,
    send(q){if(!q.trim())return;if(/^(?:start|show|open) (?:the )?savant (?:demo|walkthrough)[.!]?$/i.test(q.trim())){window.dispatchEvent(new Event('savant-start-demo'));return;}S.lastMsgKey='';routeSavant(q.trim());saveCurrentSession();update();},
    cancel,
    act(id){const node=actionNodes.get(id);if(node?.isConnected){node.click();schedule();}},
    edit(id,q){if(q.trim())forkBefore(id,q.trim());},
    discard(id){
      saveCurrentSession();const current=S.sessions.find(s=>s.id===S.activeSessionId);
      if(current)S.sessions.unshift({...current,id:newSavantChatId(),title:current.title+' · Before discard',updatedAt:Date.now()});
      const node=[...$msgs().children].find(n=>idFor(n)===id);node?.remove();saveCurrentSession();sqPersist();update();
    },
    regenerate(id){const list=snapshot.messages;const at=list.findIndex(m=>m.id===id);const user=list.slice(0,at+1).findLast(m=>m.role==='user');if(user)forkBefore(user.id,user.text);},
    newChat(){cancel();newSession();update();}, load(id){cancel();loadSession(id);update();},
    rename(name){const title=name.trim();if(!title)return;setSessionTitle(title);const s=S.sessions.find(s=>s.id===S.activeSessionId);if(s){s.title=title;s.renamed=true;s.updatedAt=Date.now();}saveCurrentSession();sqPersist();update();},
    plan(on){sqPlan=on;update();},
    openSkills(){returnModule=S.module;goModule('personalization');pzeSetSection('skills');update();},
    openMemory(){returnModule=S.module;goModule('settings');window.SproutsSettings.openSection('savant-memory');requestAnimationFrame(()=>{const heading=document.querySelector('#settingsRoot h1');heading?.setAttribute('tabindex','-1');heading?.setAttribute('data-savant-memory-heading','');heading?.focus();});update();},
    returnToChat(){goModule(returnModule==='settings'?'discover':returnModule);openPane(true);requestAnimationFrame(()=>window.SavantElementsBridge.focusComposer());update();},
    dock(value){document.getElementById('app').dataset.savantDock=value;update();},
    collapse(){openPane(false);document.getElementById('railOrbBtn').focus();update();},
    focusComposer(){document.getElementById('savant-elements-root')?.shadowRoot?.querySelector('[data-slot="composer-input"]')?.focus();},
    retry(){sqRetry?.();update();},
    export(){return {chatId:snapshot.id,title:snapshot.title,messages:snapshot.messages.map(({role,text,time,sources})=>({role,text,time,sources}))};}
  };
  const start=()=>{
    if(!S.activeSessionId)S.activeSessionId=newSavantChatId();
    new MutationObserver(schedule).observe(document.getElementById('savant'),{childList:true,subtree:true,characterData:true,attributes:true});
    new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    const legacyOpen=window.openPane;window.openPane=function(open){const result=legacyOpen(open);if(open)requestAnimationFrame(()=>window.SavantElementsBridge.focusComposer());return result;};
    update();window.dispatchEvent(new Event('savant-elements-ready'));
    if(new URL(location.href).searchParams.has('savantReview')){goModule('discover');openPane(true);update();}
  };
  document.getElementById('svInput').addEventListener('input',event=>{window.dispatchEvent(new CustomEvent('savant-elements-fill',{detail:event.target.value}));});
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
