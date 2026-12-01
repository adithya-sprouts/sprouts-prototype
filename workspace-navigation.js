/* Per-tab navigation only. Authentication here is a prototype convenience,
   not a production authentication or authorization mechanism. */
(()=>{
  // Account Intelligence frames share this origin, not the outer workspace route.
  if(new URLSearchParams(location.search).get('intelligenceRuntime')==='1')return;
  const key='sprouts-prototype-view-v1';
  const transient=new Set(['modal','drawer','pDrawer','codrive','searching','resolving','diRunning','wakePending','peopleProfileSheet']);
  const modules=new Set(['get-started','discover','prospects','sources','visitors','partners','campaigns','inbox','dialer','agents','intelligence','opportunities','personalization']);
  function save(){
    if(!document.getElementById('authGate')?.hidden)return;
    try{
      const state={};
      for(const [name,value] of Object.entries(S)){
        if(transient.has(name)||typeof value==='function')continue;
        state[name]=value;
      }
      sessionStorage.setItem(key,JSON.stringify({version:1,state,agents:window.SproutsAgents?.getViewState(),scroll:document.getElementById('content')?.scrollTop||0},(name,value)=>value instanceof Set?{__sproutsSet:[...value]}:value));
    }catch(error){console.warn('Unable to save prototype navigation',error);}
  }
  function restore(){
    if(!document.getElementById('authGate')?.hidden)return;
    try{
      const saved=JSON.parse(sessionStorage.getItem(key)||'null',(name,value)=>value&&Array.isArray(value.__sproutsSet)?new Set(value.__sproutsSet):value);
      if(saved?.version!==1||!modules.has(saved.state?.module))return;
      const route=new URLSearchParams(location.search);
      // Dialer restores its campaign, step and optional record from this URL after the shell loads.
      if(route.has('agents')||route.get('start')==='1'||route.get('outreach')==='dialer')return;
      if(saved.state.module==='dialer'){
        // Explicit campaign and preview destinations have their own startup handlers.
        if(route.has('callingStudio')||route.has('callingJourney')||route.get('campaigns')==='1'||route.has('outreach'))return;
        // The parser mounts Daily Brief later. Restore the saved Dialer once the host is ready.
        if(document.readyState==='loading'){
          document.addEventListener('DOMContentLoaded',restore,{once:true});
          return;
        }
      }
      for(const [name,value] of Object.entries(saved.state)){
        if(name==='__proto__'||name==='constructor'||transient.has(name))continue;
        if(Object.prototype.hasOwnProperty.call(S,name))S[name]=value;
      }
      window.SproutsAgents?.restoreViewState(saved.agents);
      goModule(saved.state.module);
      requestAnimationFrame(()=>{const content=document.getElementById('content');if(content)content.scrollTop=saved.scroll||0;});
    }catch(error){console.warn('Unable to restore prototype navigation',error);}
  }
  addEventListener('pagehide',save);
  addEventListener('beforeunload',save);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();});
  restore();
})();
