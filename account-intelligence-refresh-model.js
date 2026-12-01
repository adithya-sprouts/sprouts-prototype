/* Manual refresh is a local credit-wallet simulation. No external job is implied. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AccountIntelRefreshModel=api;})(typeof window==='object'?window:globalThis,function(){
  const COST=20,COOLDOWN=24*60*60*1000;
  const key=account=>String(account.domain||account.name||'').trim().toLowerCase();
  function validHistory(history){return history===undefined||!!history&&typeof history==='object'&&!Array.isArray(history)&&Object.values(history).every(value=>Number.isSafeInteger(value)&&value>=0);}
  function quote(accounts,state,now=Date.now()){
    const selected=[...new Map(accounts.map(account=>[key(account),account])).values()];
    const eligible=[],cooldown=[],unavailable=[];
    for(const account of selected){
      const last=state.refreshes?.[key(account)],nextAvailable=last===undefined?null:last+COOLDOWN;
      if(nextAvailable!==null&&now<nextAvailable){cooldown.push({account,nextAvailable});continue;}
      const status=state.intelligence?.[key(account)]?.status||account.intel;
      if(['Queued','Running','Paused','Disabled'].includes(status)){unavailable.push({account,status});continue;}
      eligible.push(account);
    }
    const cost=eligible.length*COST;
    return {selected,eligible,cooldown,unavailable,cost,balance:state.balance,remaining:state.balance-cost};
  }
  function quoteKey(value){return JSON.stringify([value.balance,value.eligible.map(key),value.cooldown.map(row=>[key(row.account),row.nextAvailable]),value.unavailable.map(row=>[key(row.account),row.status])]);}
  function commit(accounts,state,reviewKey,now=Date.now()){
    const current=quote(accounts,state,now);
    if(quoteKey(current)!==reviewKey)return {error:'changed',quote:current};
    if(!current.eligible.length)return {error:'empty',quote:current};
    if(current.remaining<0)return {error:'funds',quote:current};
    const refreshes={...state.refreshes},intelligence={...state.intelligence};
    current.eligible.forEach(account=>{refreshes[key(account)]=now;intelligence[key(account)]={...intelligence[key(account)],status:'Queued',reason:'manual-refresh',queuedAt:now};});
    return {state:{...state,balance:current.remaining,refreshes,intelligence},quote:current};
  }
  return {COST,COOLDOWN,key,validHistory,quote,quoteKey,commit};
});
