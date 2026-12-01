/* Standalone Inbox and Dialer destinations; preserve URLs and browser history. */
(() => {
  'use strict';
  const original=window.goModule;
  let restoring=false;
  const initialUrl=new URL(location.href),initialState=history.state;
  const entryOutreach=initialUrl.searchParams.get('outreach');
  let entryPending=entryOutreach==='inbox'||entryOutreach==='dialer';
  const isOutreach=value=>value==='inbox'||value==='dialer';
  const clean=state=>{const next={...state};delete next.sproutsOutreachView;delete next.sproutsOutreachReturn;delete next.callingEntry;delete next.dialerHomeTab;return next;};
  function restoreDialer(url,state){
    window.callStudioEntry=url.searchParams.has('dialerCampaign')?{id:url.searchParams.get('dialerCampaign'),step:url.searchParams.get('dialerStep'),record:url.searchParams.get('callRecord'),view:url.searchParams.get('dialerView'),bdrId:url.searchParams.get('dialerBdr'),readOnly:state?.callingEntry?.id===url.searchParams.get('dialerCampaign')&&state?.callingEntry?.step===url.searchParams.get('dialerStep')?!!state.callingEntry.readOnly:false}:null;
    if(!window.callStudioEntry)window.SproutsDialerHome.restoreTab(state?.dialerHomeTab);
  }
  function route(module){
    const state=clean(history.state),url=new URL(location.href);
    delete state.sproutsCampaignView;delete state.sproutsCampaignModule;
    ['campaigns','campaignId','campaignTab','campaignHome','campaignStep','dialerCampaign','dialerStep','callRecord','dialerView','dialerBdr'].forEach(key=>url.searchParams.delete(key));
    if(module==='dialer'&&window.callStudioEntry?.id){
      const entry=window.callStudioEntry;state.callingEntry={...entry};
      url.searchParams.set('dialerCampaign',entry.id);url.searchParams.set('dialerStep',entry.step);
      if(entry.record)url.searchParams.set('callRecord',entry.record);if(entry.view)url.searchParams.set('dialerView',entry.view);if(entry.bdrId)url.searchParams.set('dialerBdr',entry.bdrId);
    }
    if(module==='dialer'&&!window.callStudioEntry?.id)state.dialerHomeTab=window.SproutsDialerHome.tab;
    if(isOutreach(module)){state.sproutsOutreachView=module;url.searchParams.set('outreach',module);}
    else{state.sproutsOutreachReturn=module;url.searchParams.delete('outreach');}
    history.pushState(state,'',url);
  }
  window.goModule=function(module){
    const previous=typeof S!=='undefined'?S.module:null;
    if(!restoring&&isOutreach(module)&&!history.state?.sproutsCampaignView&&!history.state?.sproutsOutreachView&&!history.state?.sproutsOutreachReturn){history.replaceState({...history.state,sproutsOutreachReturn:previous||'discover'},'',location.href);}
    const result=original.apply(this,arguments);
    revealActiveTab();
    if(restoring||entryPending)return result;
    if(module==='campaigns'&&isOutreach(previous)){
      const url=new URL(location.href);url.searchParams.delete('outreach');history.replaceState(clean(history.state),'',url);
    }else if(isOutreach(module)&&(previous!==module || module==='dialer' && (history.state?.callingEntry?.id!==window.callStudioEntry?.id || history.state?.callingEntry?.step!==window.callStudioEntry?.step || history.state?.callingEntry?.record!==window.callStudioEntry?.record || history.state?.callingEntry?.view!==window.callStudioEntry?.view || history.state?.callingEntry?.bdrId!==window.callStudioEntry?.bdrId)))route(module);
    else if(isOutreach(previous)&&!isOutreach(module))route(module);
    else if(module==='dialer'&&previous===module&&!window.callStudioEntry?.id&&history.state?.dialerHomeTab!==window.SproutsDialerHome.tab){
      history.replaceState({...history.state,dialerHomeTab:window.SproutsDialerHome.tab},'',location.href);
    }
    return result;
  };
  addEventListener('popstate',()=>{restoring=true;queueMicrotask(()=>{restoring=false;});},{capture:true});
  addEventListener('popstate',event=>{
    const module=event.state?.sproutsOutreachView||event.state?.sproutsOutreachReturn;
    if(!module||event.state?.sproutsCampaignView)return;
    restoring=true;try{if(module==='dialer')restoreDialer(new URL(location.href),event.state);window.goModule(module);}finally{restoring=false;}
  });
  function revealActiveTab(){
    const button=document.querySelector('[data-campaign-workspace][aria-selected="true"]');if(!button)return;
    const strip=button.parentElement,b=button.getBoundingClientRect(),r=strip.getBoundingClientRect();
    if(b.left<r.left)strip.scrollLeft-=r.left-b.left;
    else if(b.right>r.right)strip.scrollLeft+=b.right-r.right;
  }
  addEventListener('resize',()=>requestAnimationFrame(revealActiveTab));
  function openWorkspaceTab(destination){
    window.SproutsCampaigns?.openWorkspace(destination);
    document.querySelector(`[data-campaign-workspace="${destination}"]`)?.focus({preventScroll:true});
    revealActiveTab();
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-campaign-workspace]');if(!button)return;
    event.preventDefault();event.stopImmediatePropagation();openWorkspaceTab(button.dataset.campaignWorkspace);
  },true);
  document.addEventListener('keydown',event=>{
    const button=event.target.closest('[data-campaign-workspace]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const tabs=[...button.parentElement.querySelectorAll('[data-campaign-workspace]')],i=tabs.indexOf(button);
    const next=tabs[event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:tabs.length-1))%tabs.length];
    event.preventDefault();event.stopImmediatePropagation();openWorkspaceTab(next.dataset.campaignWorkspace);
  },true);
  if(entryPending){
    const restoreEntry=()=>{
      entryPending=false;restoring=true;
      try{
        if(entryOutreach==='dialer'){
          restoreDialer(initialUrl,initialState);
          if(window.callStudioEntry)window.callStudioEntry.restoreOngoing=performance.getEntriesByType('navigation')[0]?.type==='reload';
        }
        window.goModule(entryOutreach);revealActiveTab();
        const state=clean(history.state),url=new URL(location.href);
        delete state.sproutsCampaignView;delete state.sproutsCampaignModule;
        ['campaigns','campaignId','campaignTab','campaignHome','campaignStep'].forEach(key=>url.searchParams.delete(key));
        url.searchParams.set('outreach',entryOutreach);
        if(entryOutreach==='dialer'&&!window.callStudioEntry?.id)state.dialerHomeTab=window.SproutsDialerHome.tab;
        if(entryOutreach==='dialer'&&window.callStudioEntry?.id){
          state.callingEntry={...window.callStudioEntry};
          url.searchParams.set('dialerCampaign',state.callingEntry.id);
          url.searchParams.set('dialerStep',state.callingEntry.step);
          if(state.callingEntry.record)url.searchParams.set('callRecord',state.callingEntry.record);
        }
        history.replaceState({...state,sproutsOutreachView:entryOutreach},'',url);
      }finally{restoring=false;}
    };
    // Restore after the host's parser-time Daily Brief boot and wrapper setup.
    // Waiting for window.load also waits for Savant's embedded resources, which
    // need not finish before this locally rendered workspace is usable.
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restoreEntry,{once:true});
    else restoreEntry();
  }
})();
