/* Personalisation cross-surface state stays visible when sellers move from
 * an ICP change to Prospects before score recalculation is confirmed. */
(()=>{
  const baseRenderProspects=renderProspects;
  renderProspects=function(){
    baseRenderProspects();
    pzeRenderProspectsSyncStatus();
  };
})();
