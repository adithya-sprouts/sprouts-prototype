/* Direct workspace computer-use adapter.
   The isolated Savant runtime owns the cursor, phases, Stop and conversation.
   This module provides only current record targets and native workspace actions;
   it does not read, generate, observe or retain a legacy chat DOM. */
(() => {
  'use strict';
  const hostState=()=>typeof S==='object'?S:null;
  const main=()=>document.querySelector('main#content');
  const visible=node=>!!node?.isConnected&&node.getBoundingClientRect().width>0&&node.getBoundingClientRect().height>0;
  const recordRows=()=>[...(main()?.querySelectorAll('tbody tr[data-cid],tbody tr[data-aid]')||[])].filter(visible);
  function onScreen(node){
    if(!visible(node))return false;
    const r=node.getBoundingClientRect(),bounds=main()?.getBoundingClientRect();
    if(!bounds)return false;
    let top=Math.max(0,bounds.top),bottom=Math.min(innerHeight,bounds.bottom),left=Math.max(0,bounds.left),right=Math.min(innerWidth,bounds.right);
    for(let parent=node.parentElement;parent&&parent!==main();parent=parent.parentElement){
      const style=getComputedStyle(parent);
      if(/auto|scroll|hidden|clip/.test(style.overflowY)){const p=parent.getBoundingClientRect();top=Math.max(top,p.top);bottom=Math.min(bottom,p.bottom);}
      if(/auto|scroll|hidden|clip/.test(style.overflowX)){const p=parent.getBoundingClientRect();left=Math.max(left,p.left);right=Math.min(right,p.right);}
    }
    return r.bottom>top+8&&r.top<bottom-8&&r.right>left+8&&r.left<right-8;
  }
  function scope(){
    const s=hostState();if(!s)return '';
    return JSON.stringify({module:s.module,view:s.view,entity:s.entity,query:s.query,chips:s.chips,page:s.page,rows:s.rows,sort:s.sort,scope:s.scope,contactScope:s.contactScope,persona:s.persona,
      pView:s.pView,pPage:s.pPage,pSort:s.pSort,pFilter:s.pFilter,pNL:s.pNL,pFacets:s.pFacets,pContactAccountScope:s.pContactAccountScope,pContactSegmentScope:s.pContactSegmentScope,pContactPersonaFilter:s.pContactPersonaFilter,pAccountSegmentFilter:s.pAccountSegmentFilter,pContactSegmentFilter:s.pContactSegmentFilter,
      pSearch:typeof pSearch==='string'?pSearch:''},(_key,value)=>value&&typeof value.size==='number'&&typeof value.values==='function'?[...value.values()]:value);
  }
  function createRun(onInvalidated){
    const s=hostState(),surface=main(),rows=recordRows();
    if(!s||!surface||!['discover','prospects'].includes(s.module)||!rows.length)return null;
    // A user-owned dialog is never closed or borrowed by a new run.
    if(document.querySelector('#overlays .drawer,#overlays [role="dialog"],dialog[open]'))return null;
    const kind=rows[0].hasAttribute('data-cid')?'contact':'account',attr=kind==='contact'?'data-cid':'data-aid';
    const records=rows.filter(row=>row.hasAttribute(attr)&&onScreen(row)).slice(0,2).map(row=>({id:row.getAttribute(attr),name:row.querySelector('.co-nm')?.textContent?.trim()||`${kind} ${row.getAttribute(attr)}`}));
    if(!records.length)return null;
    const initialScope=scope(),initialIds=rows.map(row=>`${row.hasAttribute('data-cid')?'c':'a'}:${row.getAttribute('data-cid')||row.getAttribute('data-aid')}`).join('|');
    const reviewed=new Set(),selected=new Set();let alive=true,invalidated=false,ownedRecord=null,ownedDrawer=null,closingDrawer=null,overlay=null,inertObserver=null;
    const keyWindows=new Set(),frameLoads=new Map();
    const layoutObserver=new ResizeObserver(syncBounds);
    const rowFor=record=>main()?.querySelector(`tr[${attr}="${CSS.escape(record.id)}"]`);
    const drawer=()=>document.querySelector('#overlays .drawer');
    const drawerMatches=()=>!!ownedRecord&&!!ownedDrawer&&ownedDrawer===drawer()&&(
      ownedDrawer.querySelector('.pai-contact-sheet-body')?.dataset.contact===ownedRecord.name ||
      ownedDrawer.getAttribute('aria-label')?.includes(ownedRecord.name) ||
      (ownedDrawer.dataset.kind===kind&&ownedDrawer.querySelector('#rdTitle')?.textContent?.trim()===ownedRecord.name));
    function syncBounds(){
      if(!overlay)return;
      const active=!!ownedDrawer&&drawerMatches();overlay.dataset.nativeDrawer=String(active);
      if(!active)return;
      const rect=ownedDrawer.getBoundingClientRect(),left=Math.max(0,rect.left),top=Math.max(0,rect.top);
      overlay.style.setProperty('--native-left',left+'px');overlay.style.setProperty('--native-top',top+'px');
      overlay.style.setProperty('--native-width',Math.max(0,Math.min(innerWidth,rect.right)-left)+'px');
      overlay.style.setProperty('--native-height',Math.max(0,Math.min(innerHeight,rect.bottom)-top)+'px');
    }
    function escapeKey(event){
      if(event.key!=='Escape'||event.isComposing||event.defaultPrevented||!alive||invalidated)return;
      event.preventDefault();invalidate();
    }
    function bindKeys(target){if(target&&!keyWindows.has(target)){target.addEventListener('keydown',escapeKey,true);keyWindows.add(target);}}
    function bindFrame(frame){if(!frame)return;bindKeys(frame.contentWindow);if(!frameLoads.has(frame)){const handler=()=>bindKeys(frame.contentWindow);frame.addEventListener('load',handler);frameLoads.set(frame,handler);}}
    bindKeys(window);bindFrame(document.getElementById('savant-studio-frame'));
    window.addEventListener('resize',syncBounds);
    function closeOwned(){
      if(!drawerMatches())return;
      const accountFrame=ownedDrawer.querySelector('#account-intelligence-drawer-frame');
      layoutObserver.unobserve(ownedDrawer);closingDrawer=ownedDrawer;ownedRecord=null;ownedDrawer=null;syncBounds();
      if(accountFrame)window.accountIntelDrawerClose();
      else if(window.SproutsRecordDrawer)window.SproutsRecordDrawer.close();
      else window.closePaperAIOverlay();
    }
    function closeTarget(){
      const frame=ownedDrawer?.querySelector('#account-intelligence-drawer-frame');
      if(frame){
        const node=frame.contentDocument?.querySelector('[aria-label="Close account"]');if(!node)return null;
        return {node,rect(){const r=node.getBoundingClientRect(),f=frame.getBoundingClientRect();return {left:r.left+f.left,top:r.top+f.top,width:r.width,height:r.height};}};
      }
      return ownedDrawer?.querySelector('.rd-close,button[aria-label="Close"],button[title="Close"]');
    }
    const valid=()=>alive&&!invalidated&&main()===surface&&scope()===initialScope&&recordRows().map(row=>`${row.hasAttribute('data-cid')?'c':'a'}:${row.getAttribute('data-cid')||row.getAttribute('data-aid')}`).join('|')===initialIds&&(ownedRecord?drawerMatches():(!drawer()||drawer()===closingDrawer));
    function invalidate(){if(!alive||invalidated)return;invalidated=true;onInvalidated?.();}
    const watch=new MutationObserver(()=>{if(!valid())invalidate();});watch.observe(surface,{childList:true,subtree:true});watch.observe(document.getElementById('overlays'),{childList:true,subtree:true});
    const timer=setInterval(()=>{if(!valid())invalidate();},200);
    const unsubscribeRoute=window.SavantWorkspaceHost?.subscribeRoute?.(()=>{if(!valid())invalidate();});
    const steps=[{label:`Reviewing your current ${kind==='contact'?'contacts':'accounts'}`,target:()=>surface.querySelector('.crumb .ent')||surface.querySelector('thead')},
      {label:'Checking the current search and filters',target:()=>surface.querySelector('#toolbar2 .fchip,#toolbar2,#toolbar,.res-head')}];
    records.forEach(record=>{
      steps.push({label:`Opening ${record.name}`,target:()=>rowFor(record)?.querySelector('.co-nm')||rowFor(record),action(){
        if(!valid()||!visible(rowFor(record)))return false;
        ownedRecord=record;
        if(window.SproutsRecordDrawer)window.SproutsRecordDrawer.open(kind,record.id);
        else rowFor(record).click();
        ownedDrawer=drawer();
        if(!ownedDrawer){ownedRecord=null;return false;}
        layoutObserver.observe(ownedDrawer);ownedDrawer.addEventListener?.('animationend',syncBounds,{once:true});bindFrame(ownedDrawer.querySelector('#account-intelligence-drawer-frame'));syncBounds();
        // Native drawer owns app modality. Only the independent Stop surface is exempt.
        if(overlay)overlay.inert=false;
        return drawerMatches();
      }});
      steps.push({label:`Reviewing ${record.name}'s details`,target:()=>{const node=ownedDrawer?.querySelector('.pai-contact-sheet-body,.rd-facts,.rd-body,#account-intelligence-drawer-frame');if(valid()&&visible(node))reviewed.add(record.id);return node;}});
      steps.push({label:'Returning to your results',target:closeTarget,action(){
        if(!valid()||!drawerMatches())return false;
        closeOwned();return true;
      }});
    });
    records.forEach(record=>steps.push({label:`Selecting ${record.name} for review`,target:()=>rowFor(record)?.querySelector('[role="checkbox"]'),action(){
      if(!valid())return false;
      const checkbox=rowFor(record)?.querySelector('[role="checkbox"]');if(!visible(checkbox)||checkbox.closest('[inert]'))return false;
      // Native checkboxes are spans, not inputs. Never toggle an already-selected row off.
      if(checkbox.getAttribute('aria-checked')!=='true')checkbox.click();
      const fresh=rowFor(record)?.querySelector('[role="checkbox"]');
      if(fresh?.getAttribute('aria-checked')==='true')selected.add(record.id);
      return fresh?.getAttribute('aria-checked')==='true';
    }}));
    return {
      document,surface,steps,kind,valid,
      getBounds:()=>drawerMatches()?ownedDrawer.getBoundingClientRect():surface.getBoundingClientRect(),
      mount(root){overlay=root;root.dataset.nativeTakeover='true';document.body.append(root);syncBounds();inertObserver=new MutationObserver(()=>{if(alive&&root.inert)root.inert=false;});inertObserver.observe(root,{attributes:true,attributeFilter:['inert']});},
      outcome:()=>({native:true,recordKind:kind,reviewed:reviewed.size,selected:records.filter(record=>selected.has(record.id)&&rowFor(record)?.querySelector('[role="checkbox"]')?.getAttribute('aria-checked')==='true').length,found:false}),
      dispose(){if(!alive)return;alive=false;clearInterval(timer);if(typeof unsubscribeRoute==='function')unsubscribeRoute();watch.disconnect();inertObserver?.disconnect();layoutObserver.disconnect();keyWindows.forEach(target=>target.removeEventListener('keydown',escapeKey,true));frameLoads.forEach((handler,frame)=>frame.removeEventListener('load',handler));window.removeEventListener('resize',syncBounds);closeOwned();overlay=null;}
    };
  }
  window.SavantWorkspaceTakeover={createRun};
})();
