/* Listing presentation only. Deal roles are never inferred from account roles. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AccountIntelContactTaxonomy=api;})(typeof window==='object'?window:globalThis,function(){
  const ROLES=['Economic Buyer','Champion','Technical Buyer','User Buyer'];
  function role(value){return ROLES.find(item=>item.toLowerCase()===String(value||'').trim().toLowerCase())||null;}
  function seniority(contact={}){
    const value=String(contact.seniority||contact.sen||'').trim(),title=String(contact.title||'');
    // Explicit VP titles take precedence over a contradictory legacy C-Suite bucket.
    if(/\b(?:[SE]VP|VP|Vice President)\b/i.test(title))return 'VP';
    if(/\b(?:CEO|CFO|CTO|CIO|CMO|COO|CRO|CHRO)\b|\bChief\b/i.test(title))return 'CxO';
    if(/^(?:CxO|C-Suite)$/i.test(value))return 'CxO';
    if(/^(?:VP|SVP|EVP)$/i.test(value))return 'VP';
    if(/^Director$/i.test(value))return 'Director';
    if(/^(?:Manager(?: & below)?|Individual contributor|Associate)$/i.test(value))return 'Manager & below';
    return 'Unavailable';
  }
  function summarize(assignments=[]){
    const deals=[...new Map(assignments.filter(item=>item&&typeof item.dealKey==='string'&&item.dealKey&&typeof item.dealTitle==='string'&&item.dealTitle).map(item=>[item.dealKey,{...item,role:role(item.role)||'Unassigned'}])).values()];
    const assigned=[...new Set(deals.map(item=>item.role).filter(item=>item!=='Unassigned'))];
    const label=assigned.length>1?'Multiple':assigned[0]||'Unassigned';
    return {label,deals,assigned:assigned.length,unassigned:deals.filter(item=>item.role==='Unassigned').length,explanation:deals.length?deals.map(item=>item.dealTitle+': '+item.role).join('; '):'No deal-specific buying role is recorded. Account-level roles are not deal assignments.'};
  }
  return {ROLES,role,seniority,summarize};
});
