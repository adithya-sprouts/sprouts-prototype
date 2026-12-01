/* Ten scoped prototype signal columns: seven formats and three research states. */
(() => {
  const marker='sprouts:prospects:signal-ten-column-demo:v7';
  let attempted=false;
  function seed(){
    if(attempted||S.module!=='prospects'||S.pView!=='accounts'||!document.getElementById('pgrid'))return;
    if(localStorage.getItem(marker)==='1'&&ColumnStudio.columns.filter(column=>column.prototypeSignalId).length===10){attempted=true;return;}
    const accounts=prospects();
    const map=fn=>Object.fromEntries(accounts.map((a,index)=>[a.id,fn(a,index)]));
    const question='What competitive challenges is the account facing in its core markets or industries, including market-share declines, competitive pressure, and business impact?';
    const direct=map(()=>73),related=map(()=>42),relations=map(()=>'Direct'),relatedRelations=map(()=>'Related');
    const configs=[
      {prototypeSignalId:'paragraph',name:'Competitive pressure · Paragraph',type:'Long text',format:'Paragraph',prompt:question,confidence:direct,relation:relations},
      {prototypeSignalId:'bullets',name:'Competitive pressure · Bullets',type:'Long text',format:'Bullet points',prompt:question,confidence:direct,relation:relations},
      {prototypeSignalId:'yesno',name:'Competitive exposure · Yes / No',type:'Yes/No',format:'Yes/No',prompt:'Is this account exposed to competition in its core market?',confidence:direct,relation:relations},
      {prototypeSignalId:'related',name:'Financial impact · Related',type:'Yes/No',format:'Yes/No',prompt:'Has the account reported a financial impact from losing clients?',values:map(()=>'No'),confidence:related,relation:relatedRelations},
      {prototypeSignalId:'number',name:'Competitive themes · Number',type:'Number',format:'Number',unit:'competitive themes',prompt:'How many competitive themes are identified for this account?',values:map(()=>3),confidence:direct,relation:relations},
      {prototypeSignalId:'date',name:'Account review · Date',type:'Date',format:'Date',prompt:'When was this account last reviewed for competitive pressure?',confidence:direct,relation:relations},
      {prototypeSignalId:'custom',name:'Competitor profile · Custom',type:'Long text',format:'Custom format',prompt:'Who does this account compete with, how do they compete, and what business impact is known?',confidence:direct,relation:relations},
      {prototypeSignalId:'notfound',name:'Signal check · No result',type:'Long text',format:'Paragraph',prompt:question,values:map(()=>'No signal found'),subtext:map(()=>'Past 6 months · Lite')},
      {prototypeSignalId:'checking',name:'Signal check · Checking',type:'Long text',format:'Paragraph',prompt:question,values:map(()=>'Researching'),subtext:map(()=>'Standard research'),confidence:direct,relation:relations},
      {prototypeSignalId:'failed',name:'Signal check · Failed',type:'Long text',format:'Paragraph',prompt:question,values:map(()=>'Research failed'),subtext:map(()=>'Previous answer available'),confidence:direct,relation:relations}
    ];
    // Each fixture has a complete account-specific answer and supporting context.
    const knownMarkets={
      Philips:['connected care and medical devices','health systems'],BrowserStack:['browser and app testing','engineering teams'],Vanta:['security compliance automation','security teams'],Carta:['equity management','finance and people teams'],Deel:['global payroll and hiring','people teams'],Circle:['digital currency infrastructure','payments teams'],Paddle:['subscription billing','software companies'],Revolut:['digital banking','consumers and businesses'],Marqeta:['card issuing','payments teams'],Chargebee:['subscription management','finance teams'],Plaid:['financial data connectivity','developers and financial teams'],Nium:['cross-border payments','payments teams'],Stripe:['payments infrastructure','businesses'],Ramp:['corporate spend management','finance teams'],Brex:['corporate cards and spend management','finance teams'],Gusto:['payroll and benefits','people teams']
    };
    const research=(a,i)=>{
      const [focus,buyers]=knownMarkets[a.name]||[a.sub?.toLowerCase()||a.industry?.toLowerCase()||'its market','buyers'];
      const points=[`Alternative ${focus} platforms give ${buyers} more choices`,`${a.name} must show a clear advantage during product evaluations`,`Price, rollout effort, and ongoing support can influence the final decision`];
      const intro=`${a.name} faces competition as ${buyers} compare ${focus} providers on capabilities, price, and rollout effort.`;
      const detail=`The available account context identifies the market and buyer group, but does not confirm a specific customer loss or revenue impact.`;
      const profile=`${a.name} provides ${focus} for ${buyers}. Its account is being reviewed for competitive positioning and potential buying signals.`;
      return {focus,buyers,points,intro,detail,profile,date:`2026-10-${String(12+(i%17)).padStart(2,'0')}`};
    };
    const notes=map(research);
    const evidence=map(a=>[{title:`${a.name} account context`,domain:'Sprouts account data',date:'Oct 2026',quote:notes[a.id].profile}]);
    const common={evidence,checked:map((a,i)=>`${2+(i%3)} days ago`),window:'Past 6 months',region:'All locations',model:'Lite research'};
    configs.forEach(config=>Object.assign(config,common));
    Object.assign(configs[0],{values:map(a=>`${notes[a.id].intro} ${notes[a.id].detail}`)});
    Object.assign(configs[1],{values:map(a=>notes[a.id].points.map(point=>`• ${point}`).join('\n')),summary:map(a=>`Three factors shaping ${a.name}’s market`),subtext:map(()=>'3 findings · 1 source'),body:map(a=>'These findings combine the account profile with a review of the competitive landscape. They describe potential pressure, not confirmed customer losses.')});
    Object.assign(configs[2],{name:'Competitive exposure · Yes / No',prompt:'Is this account exposed to competition in its core market?',values:map(()=>'Yes'),subtext:map(a=>`Alternatives in ${notes[a.id].focus}`),body:map(a=>`${notes[a.id].intro} ${notes[a.id].detail}`)});
    Object.assign(configs[3],{subtext:map(()=>'No loss figure disclosed'),body:map(a=>`The available profile for ${a.name} describes its market and customer base, but gives no dollar amount for business lost to competitors. This related finding does not establish that the impact is zero.`)});
    Object.assign(configs[4],{name:'Competitive themes · Number',unit:'competitive themes',prompt:'How many competitive themes are identified for this account?',subtext:map(a=>notes[a.id].points[0]),body:map(a=>`The review identifies three themes for ${a.name}: alternative providers, product differentiation, and the role of price and rollout support in evaluations. This count is of research themes, not lost prospects.`)});
    Object.assign(configs[5],{name:'Account review · Date',prompt:'When was this account last reviewed for competitive pressure?',values:map(a=>notes[a.id].date),subtext:map(()=>'Competitive review'),body:map(a=>`This is the date of the competitive review attached to ${a.name}. The account profile and market context were considered together; it is not the date of a competitor dispute.`)});
    Object.assign(configs[6],{values:map(a=>`Competitive set: Other ${notes[a.id].focus} providers\nHow they compete: Capabilities, pricing, and rollout effort\nMarket exposure: ${notes[a.id].buyers} have alternative platforms\nFinancial impact: No loss figure disclosed`),summary:map(a=>`${a.name} · 3 of 4 fields`),subtext:map(()=>'3 of 4 fields · 1 source'),body:map(a=>`The account profile supports the market and scale details. No verified customer-loss or revenue figure is available for ${a.name}.`)});
    Object.assign(configs[7],{stateBody:map(a=>`No source in the selected window directly confirms that ${a.name} lost clients to a competitor. The account profile describes its market and scale, but not a specific loss. Try a longer time range or deeper research to look for more context.`)});
    Object.assign(configs[8],{stateBody:map(a=>`Research is checking recent market coverage and the account profile for ${a.name}. You can move to another account while it finishes; the saved result remains available below.`),previous:map(a=>notes[a.id].intro)});
    Object.assign(configs[9],{stateBody:map(a=>`The latest check for ${a.name} stopped before all sources could be read. The earlier competitive overview is still available. Retry the check to refresh it.`),previous:map(a=>`${notes[a.id].intro} ${notes[a.id].detail}`),subtext:map(()=>'Previous answer available')});
    if(typeof ColumnStudio.seedPrototypeColumns==='function')ColumnStudio.seedPrototypeColumns(configs);
    else {
      // Keep the preview compatible with earlier saved V2 script revisions.
      const columns=ColumnStudio.columns;
      let next=columns.reduce((max,column)=>Math.max(max,Number(column.key?.match(/^custom(\d+)$/)?.[1]||0)),0);
      for(const config of configs){
        if(columns.some(column=>column.prototypeSignalId===config.prototypeSignalId))continue;
        columns.push({...config,key:`custom${++next}`,module:'prospects',entity:'accounts',mode:'ai',studio:'CC-01',recipe:'signals',sampleData:true,route:'form'});
      }
      ColumnStudio.persist();
      renderPTable();
      renderPToolbar();
    }
    const fields=['name','type','format','unit','prompt','values','summary','subtext','body','evidence','confidence','relation','checked','window','region','model','qualityNote','stateBody','previous'];
    for(const config of configs){
      const column=ColumnStudio.columns.find(item=>item.prototypeSignalId===config.prototypeSignalId);
      if(!column)continue;
      for(const field of fields){if(Object.hasOwn(config,field))column[field]=config[field];else delete column[field];}
      column.sampleData=false;
    }
    ColumnStudio.persist();
    renderPTable();
    renderPToolbar();
    attempted=true;
    try{localStorage.setItem(marker,'1');}catch{}
  }
  let scheduled=false;
  new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;seed();});}).observe(document.getElementById('content'),{childList:true,subtree:true});
  seed();
})();
