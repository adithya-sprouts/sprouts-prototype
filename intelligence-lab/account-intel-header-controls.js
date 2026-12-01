/* Full Intelligence header controls. Country coverage is unavailable in this
   handoff; headquarters/offices are never treated as completed country runs. */
(() => {
  if(window.intelligenceNavigationEnabled===false||window.accountSurface?.restricted)return;
  function render(name){
    let controls=document.querySelector('.account-intel-header-controls');
    if(!name){controls?.remove();return;}
    const navigation=document.getElementById('navigation');if(!navigation)return;
    if(!controls){controls=document.createElement('div');controls.className='account-intel-header-controls';controls.setAttribute('role','region');controls.setAttribute('aria-label','Intelligence country scope');navigation.before(controls);}
    controls.dataset.account=name;
    controls.innerHTML=`<div class="account-intel-context"><span class="account-intel-scope" title="Country-specific insights aren't available yet">${icon('world')} Global coverage</span></div><div class="account-intel-account-actions"></div>`;
    window.parent?.AccountIntelControls?.renderButtons(controls.querySelector('.account-intel-account-actions'),name);
  }
  const sync=window.syncIntelligenceCompany;
  window.syncIntelligenceCompany=function(name){const result=sync.apply(this,arguments);render(name);return result;};
  window.IntelligenceHeaderControls={render};
  window.addEventListener('storage',event=>{if(event.key==='sprouts-ai4-demo-credits-v1'){render(document.querySelector('.identity:not([hidden]) h1')?.textContent.trim());window.refreshIntelligenceAccess?.();}});
  render(document.querySelector('.identity:not([hidden]) h1')?.textContent.trim());
})();
