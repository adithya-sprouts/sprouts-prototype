/* Native sections render inside content-height frames; dock their navigation in
   the owning scroll document and forward actions to the original controls. */
(()=>{
 const dock=document.createElement('div');dock.className='account-subtab-dock';dock.hidden=true;
 const nav=document.createElement('nav');nav.className='ai02-research';dock.append(nav);document.body.append(dock);
 let pending=false,source=null,signature='',buttons=[];
 const watched=new WeakSet();
 function queue(){if(!pending){pending=true;requestAnimationFrame(update);}}
 function observeFrame(frame){let doc;try{doc=frame.contentDocument;}catch{return;}if(!doc?.body||watched.has(doc))return;watched.add(doc);new MutationObserver(queue).observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-selected','hidden']});doc.addEventListener('scroll',queue,true);}
 function update(){pending=false;
 const root=document.documentElement;
 // A reserved scrollbar gutter remains outside the content box while scrolling is locked.
 const viewportWidth=document.querySelector('iframe.priority-synopsis-viewport')?root.getBoundingClientRect().width:root.clientWidth;
 root.style.setProperty('--account-viewport-width',viewportWidth+'px');const header=document.querySelector('.account-header-shell'),main=document.querySelector('#navigation'),view=document.querySelector('#view');if(!header||!main||!view||header.hidden){dock.hidden=true;return;}
 // Only the primary tabs stay pinned. The identity and coverage rail scroll away together.
 const offset=main.getBoundingClientRect().top-header.getBoundingClientRect().top;header.style.top=-offset+'px';
 let candidate=view.querySelector(':scope > .ai02-research'),frame=null;
 if(!candidate){for(const f of view.querySelectorAll('iframe')){observeFrame(f);if(f.classList.contains('viewport-overlay')||f.closest('[hidden]'))continue;try{const c=f.contentDocument?.querySelector('.pai-ai-stacked-subnav');if(c){candidate=c;frame=f;break;}}catch{}}}
 if(!candidate){dock.hidden=true;source=null;return;}
 const rect=candidate.getBoundingClientRect(),frameRect=frame?.getBoundingClientRect(),top=rect.top+(frameRect?.top||0),mainRect=main.getBoundingClientRect(),viewRect=view.getBoundingClientRect();
 const shouldDock=top<mainRect.bottom&&viewRect.bottom>mainRect.bottom+56&&!document.querySelector('dialog[open]')&&!view.querySelector('iframe.viewport-overlay:not(.priority-synopsis-viewport)');
 dock.hidden=!shouldDock;if(!shouldDock)return;
 buttons=[...candidate.querySelectorAll('button')];
 const next=buttons.map(b=>[b.textContent,b.getAttribute('aria-selected'),b.getAttribute('aria-current'),b.className].join('|')).join(';');
 if(source!==candidate||signature!==next){source=candidate;signature=next;nav.setAttribute('aria-label',candidate.getAttribute('aria-label')||'Section tabs');nav.setAttribute('role',candidate.getAttribute('role')||'navigation');nav.replaceChildren(...buttons.map((original,index)=>{const button=document.createElement('button');button.type='button';button.textContent=original.textContent;const active=original.matches('.on,[aria-selected="true"],[aria-current="page"]');button.setAttribute('aria-current',active?'page':'false');if(original.getAttribute('role')==='tab'){button.setAttribute('role','tab');button.setAttribute('aria-selected',String(active));}button.onclick=()=>{buttons[index]?.click();queue();};return button;}));}
 dock.style.top=Math.max(0,mainRect.bottom)+'px';dock.style.left='0px';dock.style.width=viewportWidth+'px';dock.style.paddingLeft=Math.max(16,viewRect.left)+'px';dock.style.paddingRight=Math.max(16,viewportWidth-viewRect.right)+'px';
 }
 document.addEventListener('scroll',queue,true);window.addEventListener('resize',queue);document.addEventListener('load',queue,true);
 new MutationObserver(queue).observe(document.querySelector('#main'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});
 const sizes=new ResizeObserver(queue);sizes.observe(document.querySelector('.account-header-shell'));sizes.observe(document.documentElement);queue();
})();
