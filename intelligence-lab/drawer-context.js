/* Drawer mode reuses every final renderer; only navigation ownership changes. */
(() => {
  // A full-record handoff can target a company outside the curated demo list.
  // Resolve it from the originating account store, never fall back to Philips.
  if(window.parent!==window){
    const name=new URL(location.href).searchParams.get('company');
    const record=name&&window.parent.SproutsAccountDrawerContext?.get(name);
    if(record&&!intelligenceCompanyCatalog.accounts.some(account=>account.name===name))intelligenceCompanyCatalog.accounts.push({name,domain:record.domain});
  }
  if(new URL(location.href).searchParams.get('drawer')!=='1'||window.parent===window)return;
  const bridge=window.parent.SproutsAccountDrawerContext;
  if(!bridge)return;
  const records=bridge.records();
  if(records.length){
    intelligenceCompanyCatalog.accounts=records.map(({name,domain})=>({name,domain}));
    records.forEach(a=>{if(a.logo)intelligenceCompanyCatalog.logos[a.name]=a.logo;});
  }
  document.addEventListener('DOMContentLoaded',()=>{
    window.intelligenceRouteChanged=()=>bridge.changed(new URL(location.href).searchParams.get('company')||'Philips');
    window.intelligenceRouteChanged();
    // Escape belongs to the deepest open dialog/popover before closing the sheet.
    const handleEscape=event=>{
      const doc=event.target.ownerDocument;
      if(event.key!=='Escape'||event.defaultPrevented||doc.querySelector('dialog[open],.account-company-picker,.owner-menu,#overlays>* ,#paperAIOverlay>*,#popRoot>*'))return;
      event.preventDefault();window.parent.accountIntelDrawerClose();
    };
    window.addEventListener('keydown',handleEscape);
    const bound=new WeakSet();
    const bind=()=>document.querySelectorAll('iframe#native-people').forEach(frame=>{
      if(bound.has(frame))return;bound.add(frame);
      const attach=()=>frame.contentWindow?.addEventListener('keydown',handleEscape);
      frame.addEventListener('load',attach);attach();
    });
    new MutationObserver(bind).observe(document.body,{childList:true,subtree:true});bind();
  },{once:true});
})();
