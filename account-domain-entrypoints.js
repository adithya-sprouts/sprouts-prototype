/* Keep the existing Account Intelligence credit review as the consequential step. */
(() => {
  'use strict';
  const creditReview=window.paiAI4OpenCreditConfirmation;
  const manualRefresh=window.paiAI4OpenManualRefresh;
  let resuming=false;
  window.paiAI4OpenCreditConfirmation=function(source,message='') {
    if(source!=='add'||resuming||message)return creditReview(source,message);
    const selected=[...paiAddAccountSelected.values()];
    if(!selected.length)return creditReview(source,message);
    const trigger=document.activeElement;
    const checked=[];
    const next=index=>{
      if(index>=selected.length){
        resuming=true;
        try { creditReview(source,message); } finally { resuming=false; }
        const review=document.querySelector('.pai-ai4-credit-card .mo-body .pai-ai4-credit-selection');
        if(review){
          const note=document.createElement('div');
          note.className='dc-review-identity';
          note.innerHTML='<strong>'+checked.length+' company '+(checked.length===1?'identity':'identities')+' checked</strong><span>Review credits before adding. No research has started.</span>';
          review.after(note);
        }
        return;
      }
      const account=selected[index];
      AccountDomainCheck.start({name:account.name,website:account.domain,trigger,source:'Account Intelligence',onResolved:identity=>{
        const replacement={...account,name:identity.name,domain:identity.domain||account.domain,linkedin:identity.linkedin||''};
        paiAddAccountSelected.delete(account.name);
        paiAddAccountSelected.set(replacement.name,replacement);
        checked.push(identity);
        next(index+1);
      }});
    };
    next(0);
  };
  window.paiAI4OpenManualRefresh=function() {
    const selected=window.paiAI4RefreshSelection?.()||[];
    if(selected.length!==1)return manualRefresh();
    const item=selected[0],trigger=document.activeElement;
    AccountDomainCheck.start({name:item.name,website:item.domain,trigger,source:'Account Intelligence',continueToReview:()=>manualRefresh()});
  };
})();
