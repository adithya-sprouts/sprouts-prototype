/* Pipeline summaries consume explicit source records; they never infer dates or CRM connection. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AccountIntelPipelineModel=api;})(typeof window==='object'?window:globalThis,function(){
  function date(value){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
    const time=Date.parse(value+'T00:00:00Z');return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value?time:null;
  }
  function summarize({connection='unknown',deals=null,provenance='crm',now=Date.now()}={}){
    const result=(state,label,detail,explanation,extra={})=>({state,label,detail,explanation,...extra});
    if(connection==='disconnected')return result('disconnected','CRM not connected','Connect a CRM','No CRM is connected. Pipeline data is unavailable.');
    const demo=provenance==='local-demo';
    if(connection!=='connected'&&!demo)return result('unknown','CRM unavailable','Connection unknown','CRM connection status and account-linked deal records are not available in this prototype.');
    if(!Array.isArray(deals))return result('unavailable','Pipeline unavailable','Data not loaded','The CRM deal dataset is unavailable; this is not evidence that there are no open deals.');
    if(deals.some(deal=>!deal||typeof deal!=='object'||typeof deal.open!=='boolean'))return result('unavailable','Pipeline unavailable','Deal status unknown','At least one supplied deal lacks an explicit open or closed status. No open-deal count has been inferred.');
    const open=deals.filter(deal=>deal&&deal.open===true&&!/^closed\b/i.test(String(deal.stage||''))),context=demo?'demo':'CRM';
    if(!open.length)return result('empty','No open deals',demo?'Local demo records':'Connected CRM','No open deals are present in the supplied '+context+' records.');
    const missing=open.filter(deal=>date(deal.closeDate)===null),count=`${open.length} open ${context} deal${open.length===1?'':'s'}`;
    if(missing.length)return result('incomplete',missing.length===open.length?'Close date missing':'Dates incomplete',count,`${missing.length} of ${open.length} open ${context} deals lack a complete close date. The earliest-closing deal cannot be determined.`,{missingDates:missing.length});
    const today=date(new Date(now).toISOString().slice(0,10)),overdue=open.filter(deal=>date(deal.closeDate)<today);
    if(overdue.length)return result('overdue','Close dates overdue',count,`${overdue.length} open ${context} deal${overdue.length===1?' has':'s have'} a past close date. Update the dates before identifying the next-closing deal.`,{overdue:overdue.length});
    const next=[...open].sort((a,b)=>date(a.closeDate)-date(b.closeDate)||String(a.id||a.title||'').localeCompare(String(b.id||b.title||'')))[0];
    if(!String(next.stage||'').trim()||!String(next.amountLabel||'').trim())return result('incomplete-deal','Deal data missing',count,'The next-closing deal is missing its stage or amount. No amount has been inferred.');
    return result('ready',next.stage,next.amountLabel,`${next.title||'Open deal'} · Close ${next.closeDate} · ${demo?'Local prototype records':'Connected CRM'}`,{deal:next,closeDate:next.closeDate});
  }
  return {date,summarize};
});
