/* Selected Account Intelligence text is a quoted context, never an instruction. */
(() => {
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const relevant=(text,question)=>{const words=question.toLowerCase().match(/[a-z0-9]{3,}/g)||[];const stop=new Set(['the','and','what','this','that','with','does','how','can','you','about','explain']);const keys=words.filter(w=>!stop.has(w));const sentences=text.match(/[^.!?]+[.!?]*/g)||[text];return sentences.map((s,i)=>({s:s.trim(),i,score:keys.filter(w=>s.toLowerCase().includes(w)).length})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,3).sort((a,b)=>a.i-b.i).map(x=>x.s).join(' ');};
 if(typeof module!=='undefined'&&module.exports){module.exports={escape,relevant};return;}
 // Only the real workspace host owns chat; embedded copies do not install another bridge.
 if(new URL(location.href).searchParams.has('intelligenceRuntime'))return;
 const installed=new WeakSet();let context=null;
 const originalQueue=window.queueSavantContextPrompt;
 window.queueSavantContextPrompt=function(html,opts={},placeholder){if(!opts.selectionScope){context=null;if(S.nlScope?.mode==='accountSelection')S.nlScope=null;}return originalQueue.call(this,html,opts,placeholder);};
 window.clearAccountSelectionContext=()=>{context=null;if(S.nlScope?.mode==='accountSelection')S.nlScope=null;window.resetComposerPlaceholder?.();window.setCtx?.('Account Intelligence','');document.querySelectorAll('[data-selection-context]').forEach(el=>el.classList.add('selection-context-cleared'));pushEvt('Selected-text context cleared.');};
 function add(text,doc){
   const account=doc.querySelector('.identity h1')?.textContent||document.querySelector('#account-intelligence-surface')?.contentDocument?.querySelector('.identity h1')?.textContent||'Account';
   const source=doc.querySelector('.comp-identity h1,.wf-title h1,#view>.section-head h2,.pai-body-head h1')?.textContent||'Account Intelligence';
   context={text,account,source};S.nlScope={mode:'accountSelection'};window.endAccountTabConversation?.();
   setCtx(account+' · Selected text','');
   queueSavantContextPrompt(`<div data-selection-context><strong>${escape(account.trim())} · ${escape(source.replace(/\s+/g,' ').trim())}</strong><blockquote style="margin:10px 0;padding:10px 12px;border-left:3px solid var(--accent);background:var(--softer);white-space:pre-wrap;max-height:220px;overflow:auto">${escape(text)}</blockquote><p>Ask about this passage. Follow-up questions stay scoped to the selected text.</p><button class="btn ghost sm" onclick="clearAccountSelectionContext()">Clear selected context</button></div>`,{selectionScope:true},'Ask about the selected text…');
   requestAnimationFrame(()=>window.SavantHostUI?.focus?.());
 }
 const originalRoute=window.routeSavant;
 window.routeSavant=function(question){
   if(!context||S.nlScope?.mode!=='accountSelection')return originalRoute.apply(this,arguments);
   const frame=document.getElementById('account-intelligence-surface');if(!frame||frame.closest('[hidden]')){context=null;S.nlScope=null;return originalRoute.apply(this,arguments);}
   pushUser(question);
   if(/^(clear|cancel|stop|exit)( context)?[.!]?$/i.test(question.trim())){clearAccountSelectionContext();return;}
   const passage=relevant(context.text,question);
   pushSavant(`<strong>From your selected passage</strong><blockquote style="margin:10px 0;padding-left:12px;border-left:3px solid var(--accent);white-space:pre-wrap">${escape(passage)}</blockquote><p>This prototype can retrieve relevant wording from your selection. AI answers are not connected, so it cannot infer details beyond the passage.</p>`);
 };
 function install(doc){
   if(!doc||installed.has(doc))return;installed.add(doc);
   const style=doc.createElement('style');style.textContent='.account-selection-orb{position:fixed;z-index:2147483000;display:flex;align-items:center;gap:6px;padding:5px 9px 5px 5px;border:1px solid var(--border,#dce1eb);border-radius:9px;background:var(--surface,#fff);color:var(--ink,#182238);box-shadow:0 4px 18px #17213b24;font:600 11px/18px Manrope,sans-serif;cursor:pointer}.account-selection-orb[hidden]{display:none}.account-selection-orb img{width:26px;height:26px;object-fit:contain}.account-selection-orb:focus-visible{outline:2px solid #315ff4;outline-offset:2px}';doc.head.append(style);
   const button=doc.createElement('button');button.type='button';button.className='account-selection-orb';button.hidden=true;button.setAttribute('aria-label','Ask Savant about selected text');button.innerHTML=`<img src="${new URL('assets/savant-orb-paused.png',location.href).href}" alt=""><span>Ask Savant</span>`;doc.body.append(button);let captured='';
   function update(){const selection=doc.getSelection();if(!selection||selection.isCollapsed||!selection.rangeCount){if(doc.activeElement!==button)button.hidden=true;return;}
     const anchor=selection.anchorNode?.parentElement,focus=selection.focusNode?.parentElement;
     if(!anchor||!focus||anchor.closest('input,textarea,[contenteditable=true],#svPane,.sv-pane,.account-selection-orb')||focus.closest('input,textarea,[contenteditable=true],#svPane,.sv-pane')){button.hidden=true;return;}
     const text=selection.toString().trim();if(!text){button.hidden=true;return;}
     const r=selection.getRangeAt(0).getBoundingClientRect();if(!r.width&&!r.height){button.hidden=true;return;}
     captured=text;button.hidden=false;const w=button.offsetWidth,h=button.offsetHeight;button.style.left=Math.max(8,Math.min(r.right-w,doc.documentElement.clientWidth-w-8))+'px';button.style.top=Math.max(8,Math.min(r.top>h+12?r.top-h-8:r.bottom+8,doc.documentElement.clientHeight-h-8))+'px';
   }
   button.addEventListener('pointerdown',e=>e.preventDefault());button.onclick=()=>{const text=captured;if(!text)return;button.hidden=true;add(text,doc);doc.getSelection()?.removeAllRanges();};
   doc.addEventListener('selectionchange',()=>requestAnimationFrame(update));doc.addEventListener('pointerup',()=>requestAnimationFrame(update));doc.addEventListener('keyup',e=>{if(e.key==='Escape')button.hidden=true;else update();});doc.addEventListener('scroll',()=>button.hidden=true,true);doc.defaultView.addEventListener('resize',()=>button.hidden=true);
   const scan=()=>doc.querySelectorAll('iframe').forEach(f=>{if(f.dataset.selectionBridge)return;f.dataset.selectionBridge='true';const attach=()=>{try{if(f.contentDocument?.body)install(f.contentDocument);}catch(_){}};f.addEventListener('load',attach);attach();});
   new MutationObserver(scan).observe(doc.body,{childList:true,subtree:true});scan();
 }
 function connect(){const f=document.getElementById('account-intelligence-surface');if(!f||f.dataset.selectionBridge)return;f.dataset.selectionBridge='true';const attach=()=>{try{if(f.contentDocument?.body)install(f.contentDocument);}catch(_){}};f.addEventListener('load',attach);attach();}
 new MutationObserver(connect).observe(document.getElementById('content'),{childList:true,subtree:true});connect();
})();
