/* Data adapters for the shared header controls. Sort before pagination, using
 * the same lists as select-page, filtering and export. No record data is changed. */
(()=>{
  const sorts=new Map();
  S.contactHidden ||= new Set();
  const plain=value=>{const el=document.createElement('span');el.innerHTML=String(value??'');return el.textContent.trim()};
  const normalize=value=>String(value).replace(/[↑↓↕]/g,'').trim().toLowerCase();
  const compare=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
  const numeric=new Set(['fit','revenue','empRange','empCount','totalF','latestF','founded','presence','prevenue','pemployees','contacts','contactsN','signals','headcount','pipeline']);
  const timeValue=value=>{const text=String(value||'').toLowerCase();if(/today|just now/.test(text))return 0;if(/yesterday/.test(text))return -24;const match=text.match(/(\d+)\s*(h|d|w|mo)\b/);if(match)return -Number(match[1])*({h:1,d:24,w:168,mo:720}[match[2]]);const date=Date.parse(text);return Number.isFinite(date)?date/36e5:null};
  const contactValue=(c,key)=>{
    const a=acctById(c.acct);
    return ({account:a?.name,primaryIndustry:a?.industry,subIndustry:a?.sub,
      persona:personaOf(c),location:pLocationOf(c),personafit:personaFitOf(c),
      changedjobs:changedJobsOf(c),linkedin:liActivityOf(c),lastactivity:lastActivityOf(c),
      phone:phoneOf(c),owner:a?prospectize(a,false).owner[0]:''})[key]??c[key]??(CCOLS[key]?plain(CCOLS[key][2](c)):'');
  };
  const accountValue=(a,key)=>({empRange:a.empCount,presence:a.presence?.n,eng:({High:3,Medium:2,Low:1})[a.eng]})[key]??a[key]??(COLS[key]?plain(COLS[key][2](a)):'');
  const prospectValue=(x,key)=>({name:x.a.name,owner:x.p.owner[0],contacts:x.p.contactsN,
    signal: key==='signal'?window.ProspectsAccountSignals?.sortValue(x.a):undefined,
    priority:({'Act now':4,Nurture:3,Monitor:2,Deprioritise:1})[x.p.priority],
    pindustry:x.a.industry,psub:x.a.sub,prevenue:x.a.revenue,pemployees:x.a.empCount,pstage:x.a.stage,phq:x.a.hq,
    fit:x.a.fit,eng:({High:3,Medium:2,Low:1})[x.a.eng]})[key]??x.p[key]??x.a[key]??'';
  function sorted(scope,list,getter){
    const sort=sorts.get(scope);if(!sort?.key)return list;
    return [...list].sort((a,b)=>{
      let av=getter(a,sort.key),bv=getter(b,sort.key);
      if(['fundDate','lastTouch','lastactivity','activity'].includes(sort.key)){av=timeValue(av);bv=timeValue(bv)}
      if(numeric.has(sort.key)){const parse=v=>{if(typeof v==='number')return v;const s=String(v).replace(/,/g,'');const n=parseFloat(s.replace(/^[^\d+.-]*/,''));return Number.isFinite(n)?n*(/B\b/i.test(s)?1e9:/M\b/i.test(s)?1e6:/K\b/i.test(s)?1e3:1):null};av=parse(av);bv=parse(bv)}
      if(av==null||av==='')return bv==null||bv===''?0:1;
      if(bv==null||bv==='')return -1;
      return (typeof av==='number'&&typeof bv==='number'?av-bv:compare.compare(String(av),String(bv)))*(sort.dir==='asc'?1:-1);
    });
  }
  // Wrap list providers, not rendered pages. All existing consumers see the
  // same ordering, including selection and subsequent pages.
  const originalSearch=sortedResults,originalContacts=personaContacts,originalProspects=prospectFiltered,originalPContacts=pContactList,originalAI=paiAI4Visible;
  const syncNative=(scope,native)=>{const selected=sorts.get(scope);if(selected&&(selected.key!==native.col||selected.key&&selected.dir!==native.dir))sorts.delete(scope)};
  sortedResults=function(){syncNative('search-accounts',S.sort);return sorted('search-accounts',sorts.has('search-accounts')?scopedResults():originalSearch(),accountValue)};
  personaContacts=function(...args){return sorted('search-contacts',originalContacts(...args),contactValue)};
  prospectFiltered=function(options){syncNative('prospects-accounts',S.pSort);return sorted('prospects-accounts',originalProspects(options),prospectValue)};
  pContactList=function(){return sorted('prospects-contacts',originalPContacts(),contactValue)};
  paiAI4Visible=function(){return sorted('intelligence-'+PAPER_AI.ai4View,originalAI(),(a,key)=>a[key])};

  window.SproutsTableColumnAdapter=(table,cell,label)=>{
    let scope,defs,hidden,render,columns,nativeSort;
    if(table.id==='grid'){
      const contact=S.entity==='contacts';scope='search-'+S.entity;
      defs=[['name',contact?'Contact name':'Company'],...(contact?[['account','Account name'],...Object.entries(CCOLS).map(([k,v])=>[k,v[0]])]:Object.entries(COLS).map(([k,v])=>[k,v[0]]))];
      hidden=contact?S.contactHidden:S.hidden;render=()=>{S.page=1;renderTable();renderToolbar()};columns=openColumns;
      nativeSort=contact?null:S.sort;
    }else if(table.id==='pgrid'&&S.pView!=='segments'){
      const contact=S.pView==='contacts';scope='prospects-'+S.pView;
      defs=[['name',contact?'Contact':'Company'],...(contact?P_CONTACT_COLS:P_ACCOUNT_COLS)];
      hidden=contact?S.pContactHidden:S.pHidden;render=()=>{S.pPage=1;renderPTable();renderPToolbar()};columns=openPColumns;
      nativeSort=contact?null:S.pSort;
    }else if(table.id==='paiAI4Table'){
      const contact=PAPER_AI.ai4View==='contacts';scope='intelligence-'+PAPER_AI.ai4View;
      defs=[['name',contact?'Contact':'Account name'],...(contact?PAI_AI4_CONTACT_COLUMNS:PAI_AI4_ACCOUNT_COLUMNS),['owner','Assign to'],['intel','Deep intel']];
      hidden=contact?PAPER_AI.ai4HiddenContacts:PAPER_AI.ai4HiddenAccounts;render=paperAI4RenderTable;columns=paiAI4Columns;
    }else return null;
    const key=defs.find(([,name])=>normalize(name)===normalize(label))?.[0];
    if(!key)return null;
    const current=sorts.get(scope),active=current?current.key===key?current.dir:null:nativeSort?.col===key?nativeSort.dir:null;
    const actions=[];
    if(scope.startsWith('search-')&&key==='name')actions.push({label:scope==='search-contacts'?'Select contacts…':'Select accounts…',icon:'check',run:openBulkMenu});
    if(scope==='prospects-accounts'&&['owner','priority','eng','stage','signal'].includes(key))actions.push({label:`Filter by ${key==='owner'?'owner':label.toLowerCase()}…`,icon:'filter',run:event=>openPFacetValues(event,key)});
    if((scope==='search-accounts'||scope==='prospects-accounts')&&NL_FIELDS[key])actions.push({label:`Filter by ${key==='fit'?'ICP fit':label.toLowerCase()}…`,icon:'filter',run:event=>{colMenuAnchor=event.currentTarget;askSavantFilter(key,scope==='prospects-accounts'?1:undefined)}});
    if(scope==='search-accounts'&&key==='eng'&&window.DiscoverFeedback)actions.push({label:'Filter engagement…',icon:'filter',run:DiscoverFeedback.engFilter});
    if(columns)actions.push({label:'Manage columns…',icon:'columns',run:columns});
    return {scope,key,sort:active,numeric:numeric.has(key),actions,required:key==='name'||scope==='search-contacts'&&key==='account',
      sortBy:dir=>{sorts.set(scope,{key:dir?key:null,dir});if(nativeSort){nativeSort.col=dir?key:null;nativeSort.dir=dir||'asc'}render()},
      hide:key==='name'||!hidden?null:()=>{hidden.add(key);render();if(table.id==='paiAI4Table'){const badge=document.querySelector('#paiAI4Columns .badge');if(badge)badge.textContent=defs.length-1-hidden.size}},
    };
  };
})();
