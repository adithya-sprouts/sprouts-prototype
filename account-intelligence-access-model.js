/* Reversible local visibility state. No scheduler, recurring debit or live billing. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AccountIntelAccessModel=api;})(typeof window==='object'?window:globalThis,function(){
  const STATES=['Queued','Running','Ready','Failed','Paused','Disabled'],DAY=86400000;
  const key=account=>String(account.domain||account.name||'').trim().toLowerCase();
  function status(account,state){const value=state.intelligence?.[key(account)]?.status||account.intel;return STATES.includes(value)?value:value==='Review'?'Ready':'Queued';}
  function describe(account,state,now=Date.now()){
    if(!state)return {status:'Unavailable',canRefresh:false,canDisable:false,canRestore:false,explanation:'Local intelligence state is unavailable.'};
    const id=key(account),record=state.intelligence?.[id]||{},value=status(account,state),last=state.refreshes?.[id],nextAvailable=last===undefined?null:last+DAY;
    return {status:value,nextAvailable,canRefresh:['Ready','Failed'].includes(value)&&!(nextAvailable&&now<nextAvailable),canDisable:value!=='Disabled',canRestore:value==='Disabled'&&STATES.includes(record.previousStatus)&&record.previousStatus!=='Disabled',billingRestartPending:!!record.billingRestartPending,monthlyChargeEnabled:record.monthlyChargeEnabled!==false,explanation:value==='Disabled'?'Saved intelligence is hidden, not deleted. Simulated ongoing monitoring and monthly billing are off.':record.billingRestartPending?'Saved intelligence restored. Ongoing monitoring and monthly billing remain off until their restart policy is configured.':''};
  }
  function version(account,state){const id=key(account);return JSON.stringify([status(account,state),state.intelligence?.[id]||null,state.refreshes?.[id]??null]);}
  function transition(action,account,state,reviewVersion,now=Date.now()){
    if(!state)return {error:'unavailable'};
    if(version(account,state)!==reviewVersion)return {error:'changed'};
    const info=describe(account,state,now),id=key(account),record=state.intelligence?.[id]||{};
    if(action==='disable'&&!info.canDisable||action==='restore'&&!info.canRestore||!['disable','restore'].includes(action))return {error:'ineligible'};
    const next=action==='disable'?{...record,status:'Disabled',previousStatus:info.status,disabledAt:now,monthlyChargeEnabled:false,billingRestartPending:false}:{...record,status:record.previousStatus,restoredAt:now,monthlyChargeEnabled:false,billingRestartPending:true};
    return {state:{...state,intelligence:{...state.intelligence,[id]:next}},status:next.status};
  }
  return {STATES,DAY,key,status,describe,version,transition};
});
