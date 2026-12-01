/* Product-team visibility contract, 15 Oct 2026. Presentation scope, not
   authorization: View full record opens a separate, complete account surface. */
(() => {
  const matrix=Object.freeze({
    signals:['full','full','none'],icp:['percentage','percentage','band'],
    potentialOpportunities:['full','none','none'],crmOpportunities:['full','none','none'],
    intent:['confidence','full','full'],competitors:['full','none','none'],
    activities:['full','full','none'],technologies:['analysis','summary','summary'],
    workforce:['full','growth','none'],enrichment:['full','full','none'],
    personalize:['full','full','none'],websiteVisitors:['activities','activities','none'],
    similarCompanies:['full','full','full'],relationships:['full','none','none'],
    orgChart:['full','none','none'],financials:['full','summary','summary'],
    ecosystem:['full','none','none'],hierarchy:['full','none','none'],
    trends:['full','full','none'],patents:['full','none','none'],
    news:['full','none','none'],owner:['full','full','none'],
    contactSuggestions:['full','none','none']
  });
  const tabs={
    search:[['dna','Company','company'],['technologies','Technologies','software'],['capital','Financials','capital']],
    prospect:[['dna','Company','company'],['people','Contacts','team'],['signals','Signals','readiness'],['technologies','Technologies','software'],['activities','Activities','history'],['capital','Financials','capital'],['topics','Trends','research']]
  };
  const band=value=>{const score=Number.parseFloat(value);return !Number.isFinite(score)?'Not assessed':score>=85?'High':score>=70?'Medium':'Low';};
  function forSurface(value){
    const surface=['search','prospect'].includes(value)?value:'full',index=['full','prospect','search'].indexOf(surface);
    return Object.freeze({surface,restricted:surface!=='full',tabs:tabs[surface]||[],
      mode:feature=>matrix[feature]?.[index]||'none',allows:feature=>!!matrix[feature]&&matrix[feature][index]!=='none',
      route:view=>surface==='full'?view:tabs[surface].some(([key])=>key===view)?view:'dna',
      fit:value=>surface==='search'?band(value):value||'Not assessed'});
  }
  window.AccountSurfacePolicy=Object.freeze({matrix,forSurface,band});
  const params=new URL(location.href).searchParams;
  window.accountSurface=forSurface(params.get('drawer')==='1'?(params.get('surface')||'search'):'full');
  document.documentElement.dataset.accountSurface=accountSurface.surface;
})();
