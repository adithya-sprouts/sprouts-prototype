/* Connector and source lifecycle is local to this interactive prototype. */
window.SproutsConnectors=(()=>{
  const E=esc,I=ic,U=Object.assign(Object.create(S04UI),{modal(config){S04UI.modal({...config,connector:true});}}),C=window.SproutsConnectorCapabilities,key='sprouts-connectors-v1';
  const SyncScenario=window.SproutsSyncScenario;
  const paint=(root,html)=>window.ConnectorMotion?ConnectorMotion.update(root,html):(root.innerHTML=html);
  const compactSelect=(...args)=>{
    const markup=U.select(...args,true);
    const icons=args[0]==='cn-level-filter'?levelIcons:args[0]==='cn-log-status'?logStatusIcons:null;
    const label=`<span id="${args[0]}-value">`;
    return icons?markup.replace(label,(icons[args[2]]||'')+label):markup;
  };
  // Lucide icons from the installed lucide-react package; approved for categories and filters.
  const categoryIcons={"All categories":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-grid2x2 lucide-grid-2x2 ic sm\" aria-hidden=\"true\"><path d=\"M12 3v18\"></path><path d=\"M3 12h18\"></path><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect></svg>","CRM & sales":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-building2 lucide-building-2 ic sm\" aria-hidden=\"true\"><path d=\"M10 12h4\"></path><path d=\"M10 8h4\"></path><path d=\"M14 21v-3a2 2 0 0 0-4 0v3\"></path><path d=\"M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2\"></path><path d=\"M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16\"></path></svg>","Meetings & conversations":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-video ic sm\" aria-hidden=\"true\"><path d=\"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5\"></path><rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\"></rect></svg>","Prospecting data":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-database ic sm\" aria-hidden=\"true\"><ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"></ellipse><path d=\"M3 5V19A9 3 0 0 0 21 19V5\"></path><path d=\"M3 12A9 3 0 0 0 21 12\"></path></svg>","Sales engagement":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-megaphone ic sm\" aria-hidden=\"true\"><path d=\"M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z\"></path><path d=\"M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14\"></path><path d=\"M8 6v8\"></path></svg>","Lists & files":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-files ic sm\" aria-hidden=\"true\"><path d=\"M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8\"></path><path d=\"M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z\"></path><path d=\"M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1\"></path></svg>","Mail & calendar":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-calendar-days ic sm\" aria-hidden=\"true\"><path d=\"M8 2v3\"></path><path d=\"M16 2v3\"></path><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect><path d=\"M3 9h18\"></path><path d=\"M8 13h.01\"></path><path d=\"M12 13h.01\"></path><path d=\"M16 13h.01\"></path><path d=\"M8 17h.01\"></path><path d=\"M12 17h.01\"></path><path d=\"M16 17h.01\"></path></svg>","Messaging":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-messages-square ic sm\" aria-hidden=\"true\"><path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\"></path><path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\"></path></svg>","Automation":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-workflow ic sm\" aria-hidden=\"true\"><rect width=\"8\" height=\"8\" x=\"3\" y=\"3\" rx=\"2\"></rect><path d=\"M7 11v4a2 2 0 0 0 2 2h4\"></path><rect width=\"8\" height=\"8\" x=\"13\" y=\"13\" rx=\"2\"></rect></svg>","Developer":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-code-xml ic sm\" aria-hidden=\"true\"><path d=\"m18 16 4-4-4-4\"></path><path d=\"m6 8-4 4 4 4\"></path><path d=\"m14.5 4-5 16\"></path></svg>"};
  const categoryTones={'All categories':'blue','CRM & sales':'blue','Meetings & conversations':'violet','Prospecting data':'cyan','Sales engagement':'pink','Lists & files':'amber','Mail & calendar':'orange','Messaging':'green','Automation':'violet','Developer':'cyan'};
  const coloredIcon=(svg,tone,plain=false)=>`<span class="ag-colored-glyph ${plain?'cn-filter-icon':'cn-category-icon'}" data-tone="${tone}" aria-hidden="true">${svg}</span>`;
  const categoryMenuIcons=Object.fromEntries(Object.entries(categoryIcons).map(([name,svg])=>[name,coloredIcon(svg,categoryTones[name],true)]));
  const personalIcon='<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user-round ic sm" aria-hidden="true"><circle cx="12" cy="8" r="5"></circle><path d="M20 21a8 8 0 0 0-16 0"></path></svg>';
  const levelIcons={'All levels':coloredIcon(categoryIcons['All categories'],'blue',true),Organization:coloredIcon(categoryIcons['CRM & sales'],'violet',true),Personal:coloredIcon(personalIcon,'pink',true)};
  const logStatusGlyphs={"All statuses":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-list-filter ic sm\" aria-hidden=\"true\"><path d=\"M2 5h20\"></path><path d=\"M6 12h12\"></path><path d=\"M9 19h6\"></path></svg>","Success":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-circle-check ic sm\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"m16 9-5.5 5.5L8 12\"></path></svg>","Partial":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-circle-alert ic sm\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\"></line><line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\"></line></svg>","Failed":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-circle-x ic sm\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"m15 9-6 6\"></path><path d=\"m9 9 6 6\"></path></svg>","Running":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-refresh-cw ic sm\" aria-hidden=\"true\"><path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"></path><path d=\"M21 3v5h-5\"></path><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"></path><path d=\"M8 16H3v5\"></path></svg>","Recovered":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" class=\"lucide lucide-rotate-ccw ic sm\" aria-hidden=\"true\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"></path><path d=\"M3 3v5h5\"></path></svg>"};
  const logStatusTones={'All statuses':'blue',Success:'green',Partial:'amber',Failed:'red',Running:'blue',Recovered:'green'};
  const logStatusIcons=Object.fromEntries(Object.entries(logStatusGlyphs).map(([name,svg])=>[name,coloredIcon(svg,logStatusTones[name],true)]));
  const categories=['All categories','CRM & sales','Meetings & conversations','Prospecting data','Sales engagement','Lists & files','Mail & calendar','Messaging','Automation','Developer'];
  const definitions=[
    ['salesforce','Salesforce','CRM & sales','Sync accounts, contacts, and opportunities in both directions.','OAuth 2.0','assets/ecosystem/salesforce.png'],
    ['hubspot','HubSpot','CRM & sales','Bring companies, contacts, and deals into your prospecting workflow.','OAuth 2.0'],
    ['dynamics','Microsoft Dynamics 365','CRM & sales','Connect your sales workspace and map its records to Sprouts.','OAuth 2.0','assets/ecosystem/microsoft.png'],
    ['pipedrive','Pipedrive','CRM & sales','Import organizations and people with their open deal context.','OAuth 2.0'],
    ['attio','Attio','CRM & sales','Keep your workspace objects and account lists in step.','OAuth 2.0'],
    ['close','Close','CRM & sales','Bring leads and opportunities in with their owner history.','OAuth 2.0'],
    ['zoho','Zoho CRM','CRM & sales','Map leads and accounts to your Sprouts workspace.','OAuth 2.0'],
    ['circleback','Circleback','Meetings & conversations','Turn meeting context into relevant accounts and people.','OAuth 2.0'],
    ['gong','Gong','Meetings & conversations','Connect buyer conversations and account context.','OAuth 2.0'],
    ['fireflies','Fireflies','Meetings & conversations','Use transcript mentions with their supporting source quotes.','OAuth 2.0'],
    ['fathom','Fathom','Meetings & conversations','Bring named accounts and people from meeting summaries.','OAuth 2.0'],
    ['granola','Granola','Meetings & conversations','Add account context from your team’s meeting notes.','OAuth 2.0'],
    ['readai','Read AI','Meetings & conversations','Connect intelligence from meetings, email, and chat.','OAuth 2.0'],
    ['apollo','Apollo','Prospecting data','Import saved searches and prospect lists you already use.','API key'],
    ['zoominfo','ZoomInfo','Prospecting data','Bring licensed company, contact, and intent data into Sprouts.','OAuth 2.0'],
    ['lusha','Lusha','Prospecting data','Connect your prospecting searches and enriched contacts.','API key'],
    ['leadiq','LeadIQ','Prospecting data','Import captured prospects with verified contact details.','API key'],
    ['clay','Clay','Prospecting data','Turn completed tables into prospecting sources.','OAuth 2.0'],
    ['outreach','Outreach','Sales engagement','Sync prospects and reply outcomes from your sequences.','OAuth 2.0'],
    ['salesloft','Salesloft','Sales engagement','Keep people and cadence history connected.','OAuth 2.0'],
    ['heyreach','HeyReach','Sales engagement','Bring LinkedIn campaign replies into your contact workflow.','API key'],
    ['sheets','Google Sheets','Lists & files','Keep a source up to date as new rows land in a sheet.','OAuth 2.0','assets/integrations/google-sheets.png'],
    ['airtable','Airtable','Lists & files','Sync a selected base and view on your schedule.','OAuth 2.0'],
    ['notion','Notion','Lists & files','Use target-account databases as living sources.','OAuth 2.0'],
    ['linkedin','LinkedIn Sales Navigator','Lists & files','Import a saved-search export and map its fields.','CSV export'],
    ['gmail','Gmail','Mail & calendar','Send outreach and track replies from your connected mailbox.','OAuth 2.0','assets/settings/providers/gmail.png'],
    ['outlook','Microsoft Outlook','Mail & calendar','Connect your mailbox for outreach and reply tracking.','OAuth 2.0','assets/ecosystem/microsoft.png'],
    ['calendar','Google Calendar','Mail & calendar','Use availability and meeting booking in your workflows.','OAuth 2.0','assets/settings/providers/google.png'],
    ['slack','Slack','Messaging','Receive notifications and review approvals with your team.','OAuth 2.0','assets/settings/providers/slack-mark.png'],
    ['zapier','Zapier','Automation','Bring qualified records into Sprouts from your Zaps.','OAuth 2.0'],
    ['make','Make','Automation','Use scenario outputs as an account and contact source.','OAuth 2.0'],
    ['webhooks','Webhooks','Developer','Receive qualified records from events in your own systems.','Webhook'],
    ['api','Sprouts API','Developer','Import and enrich records programmatically.','API'],
    ['mcp','Sprouts MCP','Developer','Connect your agents to Sprouts tools and account context.','MCP']
  ];
  const defaults=id=>({connected:['salesforce','gmail','calendar','slack'].includes(id),status:id==='salesforce'?'attention':'healthy',account:'dharam@sprouts.ai',instance:'Sprouts AI',direction:id==='salesloft'?'Export to CRM':'Import to Sprouts',cadence:'Every 15 minutes',objects:objectsFor(id).slice(0,id==='salesforce'?3:1),mappings:[{source:'Name',target:'Company name'},{source:'Website',target:'Website'},{source:'Industry',target:'Industry'},{source:'Number of employees',target:'Employee count'}],lastSync:['salesforce','gmail','calendar','slack'].includes(id)?'Today, 10:24 AM':'Not synced yet',records:id==='salesforce'?1284:0,history:['salesforce','gmail','calendar','slack'].includes(id)?[{title:'Connection authorized',detail:'Access approved for Sprouts AI.',timestamp:'2026-10-09T10:24:00+05:30',actor:'Dharam Chauhan'}]:[]});
  let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
  const brandLogos={"api":"assets/sprouts-logo.png","mcp":"assets/sprouts-logo.png","pipedrive":"assets/connectors/pipedrive.png","attio":"assets/connectors/attio.svg","circleback":"assets/connectors/circleback.png","gong":"assets/connectors/gong.svg","fireflies":"assets/connectors/fireflies.png","fathom":"assets/connectors/fathom.png","granola":"assets/connectors/granola.svg","readai":"assets/connectors/readai.png","apollo":"assets/connectors/apollo.svg","zoominfo":"assets/connectors/zoominfo.png","lusha":"assets/connectors/lusha.webp","leadiq":"assets/connectors/leadiq.png","clay":"assets/connectors/clay.png","outreach":"assets/connectors/outreach.png","salesloft":"assets/connectors/salesloft.svg","heyreach":"assets/connectors/heyreach.png","airtable":"assets/connectors/airtable.png","notion":"assets/connectors/notion.png","linkedin":"assets/connectors/linkedin.svg","zapier":"assets/connectors/zapier.ico","hubspot":"assets/connectors/hubspot.svg","zoho":"assets/connectors/zoho.svg","sheets":"assets/connectors/sheets.svg","gmail":"assets/connectors/gmail.svg","calendar":"assets/connectors/calendar.svg","salesforce":"assets/connectors/salesforce.svg","slack":"assets/connectors/slack.svg","outlook":"assets/connectors/outlook.svg","dynamics":"assets/connectors/dynamics.svg","close":"assets/connectors/close.png","make":"assets/connectors/make.svg"};
  const configKeys=['connected','status','account','instance','direction','cadence','objects','mappings','mappingsByObject','engagementMappings','fieldMappings','fieldRules','syncScenario','lastSync','records','history','automaticPaused','syncIssue','resource','url','level','permissions','destination','matchKey','userMapping','historical','logs','connectedBy','connectedOn','disconnectedOn','accessRequested'];
  configKeys.push('salesforceOwnerMapping');
  const items=definitions.map(([id,name,category,description,method,logo])=>{const prior=Object.fromEntries(configKeys.filter(k=>saved[id]?.[k]!==undefined).map(k=>[k,saved[id][k]]));const x={...defaults(id),...prior,id,name,category,description,method,logo:brandLogos[id]||logo};const cap=C.get(id,category);x.objects=x.objects.filter(v=>cap.objects.includes(v));if(!x.objects.length)x.objects=cap.objects.slice(0,1);if(!cap.directions.includes(x.direction))x.direction=cap.directions[0];if(!cap.cadences.includes(x.cadence))x.cadence=cap.cadences[0];x.mappingsByObject={...(x.mappingsByObject||{}),Accounts:x.mappings};return x;});
  const engagementMappings=window.SproutsConnectorMappings;
  const fieldEditor=window.SproutsSharedFieldMapping;
  const hasScenario=x=>!!x&&(['CRM & sales','Sales engagement'].includes(x.category)||M.advanced(x));
  const teamMappings=x=>x?.level==='Organization'&&capability(x).mapping;
  items.forEach(x=>engagementMappings?.ensure(x));
  const capability=x=>C.get(x.id,x.category);
  const recordConnection=x=>!['Mail & calendar','Messaging','Developer'].includes(x.category);
  const sourceSummary=x=>x.objects.join(' · ');
  const connectedBy=x=>M.actorLabel(x.connectedBy);
  const syncDirection=(x,value)=>M.directionLabel(x,value);
  const directionChoices=x=>M.directionOptions({...x,directions:capability(x).directions});
  function dirty(){const current=items.find(x=>x.id===detail);return current&&draft&&['objects','direction','cadence','mappings','mappingsByObject','engagementMappings','fieldMappings','fieldRules','syncScenario','matchKey','resource','userMapping'].some(k=>JSON.stringify(current[k])!==JSON.stringify(draft[k]));}

  items.forEach(x=>{x.automaticPaused=x.automaticPaused??x.status==='paused';if(x.status==='syncing'){x.status=x.automaticPaused?'paused':'attention';x.syncIssue='The sync was interrupted when this tab reloaded. Retry to resume with your saved configuration.';}});
  const syncRuns=new Map();
  let view='discover',query='',status='all',category='All categories',detail=null,detailTab='configuration',draft=null,wizard=null,centralFilter={};
  function objectsFor(id){return C.get(id,definitions.find(x=>x[0]===id)?.[2]).objects;}
  function persist(){try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(items.map(x=>[x.id,x]))));}catch{toast('Changes could not be saved for your next visit.');}if(window.SproutsGetStarted)queueMicrotask(renderNav);}
  const webhookIcon="<svg class=\"ic lucide lucide-webhook\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path d=\"M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2\" />\n  <path d=\"m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06\" />\n  <path d=\"m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8\" />\n</svg>\n";
  function logo(x){return `<span class="cn-logo ${x.id==='zoho'?'cn-logo-wordmark':''}" aria-hidden="true">${x.id==='webhooks'?webhookIcon:x.logo?`<img src="${x.logo}" alt="">`:I(({CRM:'building'}[x.category.split(' ')[0]])||'plug','ic')}</span>`;}
  function badge(x){return `<span class="pill ${!x.connected?'':x.status==='attention'?'md':x.status==='paused'?'':x.status==='syncing'?'stage':'hi'}">${!x.connected?'Available':x.status==='attention'?'Needs attention':x.status==='paused'?'Paused':x.status==='syncing'?'Syncing':'Connected'}</span>`;}
  function objectIcon(name){return ({Accounts:'building',Contacts:'users',Opportunities:'briefcase','Meeting notes':'text',Meetings:'cal',Mailbox:'mail','Reply activity':'message','Calendar availability':'cal',Notifications:'bell','Approval requests':'check'})[name]||'folder';}
  function objectGlyph(name){const tone=({Accounts:'blue',Contacts:'violet',Prospects:'violet',Opportunities:'amber',Mailbox:'cyan','Reply activity':'cyan','Calendar availability':'violet',Meetings:'violet',Notifications:'amber','Approval requests':'pink'})[name]||'blue';return `<span class="ag-colored-glyph cn-object-icon" data-tone="${tone}" aria-hidden="true">${I(objectIcon(name),'ic sm')}</span>`;}
  function sync(id){
    const x=items.find(x=>x.id===id);if(!x?.connected||!guard(x)||x.status==='reconnect'||syncRuns.has(id))return;
    const run=Symbol(id);syncRuns.set(id,run);x.status='syncing';persist();
    if(S.module==='sources'){if(detail===id)renderDetail();else if(!detail)results();}
    enqueueTask('Sync '+x.name+' · '+x.objects.join(', '),async()=>{
      if(!x.connected||syncRuns.get(id)!==run)return;
      syncRuns.delete(id);x.status=x.automaticPaused?'paused':'healthy';
      const scenario=hasScenario(x)?x.syncScenario:null,direction=scenario?(scenario.inbound&&scenario.outbound?'both':scenario.inbound?'inbound':scenario.outbound?'outbound':null):x.direction==='Export to CRM'?'outbound':x.direction==='Two-way sync'?'both':x.direction==='Import to Sprouts'?'inbound':null;
      const sides=direction==='both'?['inbound','outbound']:[direction];
      const scoped=scenario?sides.flatMap(side=>x.objects.filter(name=>scenario.entities[name]?.[side]?.enabled).map(name=>({name,side,policy:scenario.entities[name][side]}))):[];
      const sample=scoped.find(entry=>entry.name!=='Activities'&&!entry.policy.conditions.length)||scoped[0];
      const entity=sample?.name||x.objects[0],policy=sample?.policy,outboundOnly=sample?.side==='outbound'||direction==='outbound';
      const quantity=recordConnection(x)?x.id==='salesforce'?24:x.objects.length*12:0;
      const disabled=scenario&&!sample||policy&&!policy.create&&!policy.update,conditioned=!!policy?.conditions?.length;
      const processed=disabled||conditioned?0:quantity,skipped=quantity-processed;
      if(recordConnection(x)&&!outboundOnly)x.records+=processed;
      x.lastSync='Just now';
      const backfill=x.historical.status==='In progress',unresolved=x.logs.some(r=>r.failed>0&&r.status!=='Recovered');
      if(unresolved&&!x.automaticPaused)x.status='attention';else if(!unresolved)x.syncIssue='';
      const created=processed&&(policy?.create&&!policy?.update||outboundOnly&&(!policy||policy.create))?processed:0;
      const updated=processed&&!created?processed:0;
      const reason=disabled?'No record operations are enabled for this sync.':conditioned?'Conditions for '+entity+' need matching records before changes can be counted.':'';
      if(recordConnection(x))x.logs.unshift({id:'run-'+Date.now(),timestamp:new Date().toISOString(),event:backfill?'Historical import':'Manual sync',actor:'Dharam Chauhan',direction:outboundOnly?'Export':direction==='both'&&!(x.id==='salesforce'&&sample)?'Both':'Import',object:entity,fetched:outboundOnly?0:quantity,created,updated,skipped,failed:0,status:skipped?'Partial':'Success',trigger:backfill?'Backfill':'Manual',reason,records:[]});
      if(backfill)x.historical.status='Complete';
      x.logs=x.logs.slice(0,100);
      if(x.category==='CRM & sales'&&!outboundOnly&&processed>0&&x.status==='healthy')window.SproutsGetStarted?.complete('crm',{detail:`${x.name} · ${processed} records imported in this preview.`,source:x.id});
      if(!recordConnection(x))log(x,'Connection checked','Selected workflows are ready to use.');persist();
      if(S.module==='sources'){if(detail===id)renderDetail();else if(!detail)results();}
    },3600,[],{destination:{module:'sources',connector:id},onView:()=>{goModule('sources');manage(id);}});
  }
  const M=window.ConnectorExecution;
  const role=typeof location!=='undefined'&&new URLSearchParams(location.search).get('connectorRole')==='member'?'member':'admin';
  items.forEach(x=>{
    M.init(x);
    const connectionEvents=x.logs.filter(r=>r.object==='Connection');
    x.logs=x.logs.filter(r=>r.object!=='Connection');
    for(const r of connectionEvents){
      const title=r.event==='Connection check'?'Connection checked':r.event;
      if(!x.history.some(h=>h.title===title&&h.timestamp===r.timestamp))x.history.push({title,detail:'Account access event.',timestamp:r.timestamp,actor:r.actor||x.connectedBy});
    }
    x.history=x.history.filter((h,i,all)=>!all.slice(0,i).some(previous=>previous.title===h.title&&previous.timestamp===h.timestamp&&previous.detail===h.detail));
  });
  function scenarioDefault(x){
    const prior=x.historical?.range||'None',historic=prior!=='None';
    const months=/Last (3|6|12) months?/.test(prior)?prior.replace('Last ',''):'3 months';
    const names=capability(x).supportedEntities||capability(x).objects;
    const entities=Object.fromEntries(names.map(name=>{
      const enabled=['Accounts','Contacts'].includes(name)||x.objects.includes(name);
      const salesforceLead=x.id==='salesforce'&&name==='Leads';
      return [name,{
        enabled:enabled||salesforceLead,
        inbound:{enabled:enabled||salesforceLead,create:true,update:true,conditions:[]},
        outbound:{enabled:enabled||salesforceLead,create:enabled||!salesforceLead,update:true,conditions:[]}
      }];
    }));
    return SyncScenario.normalize({
      inbound:x.direction!=='Export to CRM',
      outbound:['Two-way sync','Export to CRM'].includes(x.direction),
      mode:x.cadence==='Manual'?'Manual':'Automatic',
      historic,months,newPersonRecordType:null,entities,
      activities:{Call:'Task',Meeting:'Event',Task:'Task',Email:'Task'},
      activityTypes:{Call:true,Meeting:true,Task:true,Email:true}
    },names);
  }
  const scenarioEntityEnabled=(scenario,name,direction)=>!!scenario?.[direction]&&!!scenario.entities[name]?.[direction]?.enabled;
  const scenarioObjects=scenario=>Object.keys(scenario.entities).filter(name=>(scenarioEntityEnabled(scenario,name,'inbound')||scenarioEntityEnabled(scenario,name,'outbound'))&&(name!=='Activities'||scenario.outbound));
  const scenarioValidation=target=>SyncScenario.validate(target.syncScenario,capability(target).supportedEntities||capability(target).objects);
  const scenarioAccountWarning=target=>{
    const warning=SyncScenario.contactAccountWarning(target.syncScenario);
    const leadsSelected=target.id==='salesforce'&&target.syncScenario.newPersonRecordType==='Leads';
    return warning&&(leadsSelected||!capability(target).supportedEntities?.includes('Leads'))?warning.split('. ')[0]+'.':warning;
  };
  let levelFilter='All levels', selected=new Set(), logFilter={}, context=null, pickerQuery='', pickerView='mine', pickerCategory='All categories', permissionDraft=null, permissionTarget=null, permissionReturn=null, permissionGroup='Read', destinationDraft=null;
  const editable=x=>M.canManage(x,role);
  const advanced=x=>M.advanced(x);
  items.forEach(x=>{
    if(!advanced(x)&&x.category!=='Sales engagement')return;
    const base=scenarioDefault(x),saved=x.syncScenario||{},names=capability(x).supportedEntities||capability(x).objects;
    const entities=Object.fromEntries(Object.entries(base.entities).map(([name,entry])=>{
      const prior=saved.entities?.[name]||{};
      return [name,{
        ...entry,...prior,
        inbound:{...entry.inbound,...prior.inbound,enabled:prior.inbound?.enabled??prior.enabled??entry.inbound.enabled},
        outbound:{...entry.outbound,...prior.outbound,enabled:prior.outbound?.enabled??prior.enabled??entry.outbound.enabled}
      }];
    }));
    x.syncScenario=SyncScenario.normalize({...base,...saved,entities,
      activities:{...base.activities,...saved.activities},activityTypes:{...base.activityTypes,...saved.activityTypes}},names);
    if(x.id==='salesforce'&&x.syncScenario.newPersonRecordType){
      SyncScenario.choosePersonType(x.syncScenario,x.syncScenario.newPersonRecordType,names);
    }
    x.fieldRules=x.fieldRules||{};
    x.objects=scenarioObjects(x.syncScenario);
  });
  const usesFor=x=>[...M.usedIn(x),...(window.SproutsAgents?.connectorUses?.(x.id)||[])];
  const button=(label,action,icon='',primary=false,disabled=false)=>`<button class="btn ${primary?'primary':'ghost'} sm" ${disabled?'disabled':''} onclick="${E(action)}">${icon?I(icon,'ic sm'):''}${E(label)}</button>`;
  const syncButton=x=>{const busy=x.status==='syncing',records=recordConnection(x),label=busy?records?'Syncing…':'Checking…':records?'Sync now':'Check connection';return `<button class="btn ghost sm cn-sync-action ${busy?'is-syncing':''}" type="button" aria-busy="${busy}" ${!editable(x)||busy?'disabled':''} onclick="SproutsConnectors.sync('${x.id}')">${I('refresh','ic sm')}${E(label)}</button>`;};
  const ownerAvatar=name=>{
    const photos={'Dharam Chauhan':'assets/avatars/arun-nair.png','Kartikay D.':'assets/avatars/ryan-mitchell.png','Rhea M.':'assets/avatars/sofia-duarte.png'};
    const initialsByName={'Dharam Chauhan':'DC','Kartikay D.':'KD','Rhea M.':'RM'};
    const tones={'Dharam Chauhan':'rose','Kartikay D.':'blue','Rhea M.':'pink'};
    const parts=name.includes('@')?name.split('@')[0].match(/[\p{L}\p{N}]+/gu)||[]:[];
    const initials=initialsByName[name]||(parts.length>1?parts.slice(0,2).map(part=>Array.from(part)[0]).join(''):Array.from(parts[0]||'').slice(0,2).join('')).toUpperCase();
    const tone=tones[name]||(initials?['rose','blue','pink'][Array.from(initials).reduce((sum,char)=>sum+char.codePointAt(0),0)%3]:'neutral');
    return `<span class="cn-owner-avatar" data-tone="${tone}" aria-hidden="true">${initials?`<span class="cn-owner-initials">${E(initials)}</span>`:I('user','ic xs')}${photos[name]?`<img src="${photos[name]}" alt="" onerror="this.remove()">`:''}</span>`;
  };
  const ownerSelect=(id,label,value,action)=>compactSelect(id,label,value,action).replace(`<span id="${id}-value">${E(value)}</span>`,`<span id="${id}-value" class="cn-owner-choice">${ownerAvatar(value)}<span>${E(value)}</span></span>`);
  const lucideMenuIcon=name=>{const icons={eye:['eye','<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>'],history:['rotate-ccw-clock','<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>'],pause:['pause','<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>'],play:['play','<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>'],unplug:['unplug','<path d="m19 5 3-3"/><path d="m2 22 3-3"/><path d="M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z"/><path d="M7.5 13.5 10 11"/><path d="M10.5 16.5 13 14"/><path d="m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z"/>'],route:['route','<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>']},[className,body]=icons[name];return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${className} ic sm" aria-hidden="true" focusable="false" data-icon-library="lucide">${body}</svg>`;};
  const exploreIcon='<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-compass ic sm" aria-hidden="true" data-icon-library="lucide"><circle cx="12" cy="12" r="10"></circle><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"></path></svg>';
  const chip=(text,tone='')=>`<span class="pill ${tone}">${E(text)}</span>`;
  const levelChip=x=>chip(x.level,x.level==='Organization'?'stage':'cn-personal');
  const checkBox=(label,on,action,disabled=false)=>`<button ${disabled?'disabled':''} class="cbox ${on?'on':''}" role="checkbox" aria-label="${E(label)}" aria-checked="${on}" onclick="${E(action)}">${on?I('check','ic xs'):''}</button>`;
  const switchControl=(label,on,action,disabled=false)=>`<button type="button" ${disabled?'disabled':''} class="cn-scenario-switch" role="switch" aria-label="${E(label)}" aria-checked="${on}" onclick="${E(action)}"><span class="sw ${on?'on':''}" aria-hidden="true"></span></button>`;
  const section=(title,copy,body,action='',icon='')=>`<section class="cn-section"><header class="cn-section-heading${icon?' st-group-title':''}">${icon?`<span aria-hidden="true">${I(icon,'ic')}</span>`:''}<div><h3>${E(title)}</h3>${copy?`<p>${E(copy)}</p>`:''}</div>${action}</header>${body}</section>`;
  const sectionIcons={'Connection details':'plug','Data & activity':'pulse','Historical data':'clock','Recent issue':'warning','Permissions & tools':'lock','Data destinations':'target','Sync scope':'refresh','Sync Scenario':'refresh','Field Mapping':'columns','Used in':'flow','Connection settings':'settings','Sync log':'clock','User mapping':'users','User Mapping':'users'};
  const panel=(title,copy,body,action='')=>section(title,copy,body,action,sectionIcons[title]);
  const row=(label,value,help='')=>`<div class="cn-setting"><div><strong>${E(label)}</strong>${help?`<small>${E(help)}</small>`:''}</div><span class="cn-setting-value">${value}</span></div>`;
  const timestamp=iso=>new Date(iso).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const runCount=r=>Math.max(0,Number(r.fetched||0),Number(r.created||0)+Number(r.updated||0)+Number(r.skipped||0)+Number(r.failed||0));
  const runRecordName=r=>{const first=r.records?.[0];return typeof first==='string'?first:first?.name||r.recordName||'';};
  const runRecordTarget=r=>{if(runCount(r)!==1)return null;const record=r.records?.[0];if(!record||typeof record!=='object'||record.id==null)return null;const kind=/^(Contacts|Leads|Prospects)$/i.test(r.object)?'contact':/^Accounts$/i.test(r.object)?'account':null;if(kind==='contact'&&typeof CONTACTS!=='undefined'&&CONTACTS.some(person=>String(person.id)===String(record.id))&&typeof openContactOverview==='function')return {kind,id:record.id};if(kind==='account'&&typeof acctById==='function'&&acctById(record.id)&&typeof openAccountIntelligence==='function')return {kind,id:record.id};return null;};
  const runRecordCell=(x,r)=>{const name=runRecordName(r),count=runCount(r),target=runRecordTarget(r);return count===1&&name?(target?`<button type="button" class="cn-record-link" onclick="SproutsConnectors.openRunRecord('${x.id}','${r.id}')" aria-label="Open ${E(name)} in Sprouts">${E(name)}</button>`:`<strong>${E(name)}</strong>`):`<strong>${count} ${count===1?'record':'records'}</strong>`;};
  function openRunRecord(connectorId,runId){const x=items.find(item=>item.id===connectorId),r=x?.logs.find(item=>item.id===runId),target=r&&runRecordTarget(r);if(!target)return false;U.close();if(target.kind==='contact'){goModule('prospects');S.pView='contacts';openContactOverview(target.id);}else{goModule('intelligence');openAccountIntelligence(target.id);}return true;}
  function badge(x){const value=M.status(x);return chip(value,({Active:'hi',Error:'md','Reconnect needed':'md',Syncing:'stage'})[value]||'');}
  function catalogBadge(x){return !x.connected?chip('Not connected','cn-catalog-idle'):['attention','reconnect'].includes(x.status)?chip('Needs attention','md'):chip('Connected','hi');}
  function guard(x){if(editable(x))return true;toast('An organization admin manages this connection.');return false;}
  function render(animateLibrary=false){if(detail)return renderDetail();if(view==='logs')return renderCentralLog();animateLibrary=animateLibrary||!document.querySelector('.cn-v2[data-cn-key="catalog"]');setCtx('Connectors');openPane(false);
    const count=items.filter(x=>x.connected).length;
    paint(document.getElementById('content'),`<main class="cn-page cn-v2" data-cn-key="catalog"><header class="cn-head"><div><h1>Connectors</h1><p>Connect your tools. Bring the right context into every workflow.</p></div><div class="cn-overview">${items.some(x=>x.connected&&['attention','reconnect'].includes(x.status))?button('Needs attention','SproutsConnectors.needsAttention()','warning'):''}</div></header><div class="cn-viewbar"><div class="seg" role="tablist" aria-label="Connector views">${[['discover','Discover'],['mine','My Connectors'],['logs','Sync log']].map(([v,label])=>`<button role="tab" aria-selected="${view===v}" class="${view===v?'on':''}" onclick="SproutsConnectors.view('${v}')">${E(label)}${v==='mine'?`<span class="badge num">${count}</span>`:''}</button>`).join('')}</div></div><div class="cn-toolbar-shell"><div class="cn-toolbar"><label class="psearch">${I('search','ic sm')}<input id="cn-search" aria-label="Search connectors" placeholder="Search connectors" value="${E(query)}" oninput="SproutsConnectors.search(this.value)"></label>${compactSelect('cn-level-filter','Connection level',levelFilter,'SproutsConnectors.filterMenu(event,"level")')}${view==='mine'?compactSelect('cn-status-filter','Connection status',status==='all'?'All statuses':status,'SproutsConnectors.filterMenu(event,"status")'):''}<span class="sp"></span><span id="cn-count" class="cn-result-count" role="status"></span></div><div id="cn-bulk-host"></div></div>${view==='discover'?`<nav class="cn-categories" aria-label="Connector categories">${categories.map(c=>`<button class="btn ghost sm ${category===c?'on':''}" aria-pressed="${category===c}" onclick="SproutsConnectors.category('${c.replaceAll("'","\\'")}')">${coloredIcon(categoryIcons[c],categoryTones[c])}<span>${E(c==='All categories'?'All':c)}</span></button>`).join('')}</nav>`:''}<div id="cn-results"></div></main>`);results(animateLibrary);}
  function filteredItems(){const q=query.trim().toLowerCase();return items.filter(x=>(view==='discover'||x.connected||x.disconnectedOn)&&(!q||`${x.name} ${x.category} ${x.description} ${x.instance} ${x.resource||''} ${x.objects.join(' ')}`.toLowerCase().includes(q))&&(levelFilter==='All levels'||(view==='discover'?M.levels(x).includes(levelFilter):x.level===levelFilter))&&(view==='mine'||category==='All categories'||x.category===category)&&(view!=='mine'||status==='all'||M.status(x)===status));}
  function results(animateLibrary=false){const root=document.getElementById('cn-results');if(!root)return;const present=html=>{paint(root,html);if(animateLibrary)window.ConnectorMotion?.library?.(root);};const list=filteredItems();document.getElementById('cn-count').textContent=`${list.length} ${list.length===1?'connector':'connectors'}`;
    if(!list.length){selected.clear();paint(document.getElementById('cn-bulk-host'),'');const firstConnection=view==='mine'&&!query&&status==='all';present(`<section class="s04-empty cn-empty${firstConnection?'':' cn-empty-search'}">${firstConnection?objectGlyph('Records'):'<img class="cn-empty-illustration" src="assets/empty-states/connectors-no-results-v1.png" width="128" height="128" alt="" aria-hidden="true" decoding="async">'}<h4>${firstConnection?'No connectors yet':'No connectors match'}</h4><p>${view==='mine'&&!query?'Connect a tool to make its data and actions available in Sprouts.':'Try another tool name, category, or connection level.'}</p>${button(view==='mine'&&!query?'Discover connectors':'Clear filters',view==='mine'&&!query?"SproutsConnectors.view('discover')":"SproutsConnectors.clear()",'search')}</section>`);return;}
    if(view==='mine'){present(myConnectors(list));return;}
    const featured=['salesforce','hubspot','gong','sheets'];const showFeatured=!query&&category==='All categories'&&levelFilter==='All levels';
    present((showFeatured?`<section class="cn-catalog-group"><div class="cn-group-title"><h2>Featured</h2><span>Start with the tools your team uses every day</span></div><div class="cn-grid cn-featured">${list.filter(x=>featured.includes(x.id)).map(card).join('')}</div></section>`:'')+`<section class="cn-catalog-group"><div class="cn-group-title"><h2>${category==='All categories'?'All connectors':E(category)}</h2><span>${list.length}</span></div><div class="cn-grid">${list.map(card).join('')}</div></section>`);
  }
  function centralRuns(){return items.flatMap(x=>x.logs.map(run=>({connector:x,run}))).filter(({connector:x,run:r})=>M.filterLogs([r],centralFilter).length&&(!query||`${x.name} ${r.event} ${r.object} ${r.reason||''} ${r.actor}`.toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>Date.parse(b.run.timestamp)-Date.parse(a.run.timestamp));}
  function renderCentralLog(){setCtx('Connectors · Sync log');openPane(false);const count=items.filter(x=>x.connected).length,rows=centralRuns();paint(document.getElementById('content'),`<main class="cn-page cn-v2" data-cn-key="central-log"><header class="cn-head"><div><h1>Connectors</h1><p>Connect your tools. Bring the right context into every workflow.</p></div></header><div class="cn-viewbar"><div class="seg" role="tablist" aria-label="Connector views">${[['discover','Discover'],['mine','My Connectors'],['logs','Sync log']].map(([v,label])=>`<button role="tab" aria-selected="${view===v}" class="${view===v?'on':''}" onclick="SproutsConnectors.view('${v}')">${E(label)}${v==='mine'?`<span class="badge num">${count}</span>`:''}</button>`).join('')}</div></div><section class="cn-catalog-group"><div class="cn-group-title"><h2>Sync log</h2><span>Runs across your connectors</span></div><div class="cn-toolbar-shell"><div class="cn-toolbar"><label class="psearch">${I('search','ic sm')}<input id="cn-search" aria-label="Search sync log" placeholder="Search sync log" value="${E(query)}" oninput="SproutsConnectors.centralSearch(this.value)"></label><span class="sp"></span><span class="cn-result-count" role="status">${rows.length} ${rows.length===1?'run':'runs'}</span></div></div><div class="cn-log-filters">${[['date','All time'],['status','All statuses'],['direction','All directions'],['object','All objects'],['trigger','All triggers']].map(([key,label])=>compactSelect('cn-central-'+key,'Filter by '+key,centralFilter[key]||label,`SproutsConnectors.centralFilterMenu(event,'${key}')`)).join('')}</div>${rows.length?`<div class="tablecard cn-log-table" role="region" tabindex="0" aria-label="Sync runs across connectors"><table class="grid" data-column-dnd="off"><thead><tr><th>Connector</th><th>Run</th><th>Object</th><th>Direction</th><th>Trigger</th><th>Records</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows.map(({connector:x,run:r})=>`<tr data-cn-key="${E(x.id+'-'+r.id)}"><td><span class="cn-central-connector">${logo(x)}<strong>${E(x.name)}</strong></span></td><td><strong>${E(r.event)}</strong><small>${timestamp(r.timestamp)} · ${E(M.actorLabel(r.actor))}</small></td><td><strong>${E(r.object)}</strong></td><td><span class="cn-direction-label">${E(syncDirection(x,r.direction))}</span></td><td>${E(r.trigger)}</td><td>${runRecordCell(x,r)}<small>${r.created} created · ${r.updated} updated · ${r.skipped} skipped · ${r.failed} failed</small></td><td>${chip(r.status,['Success','Recovered'].includes(r.status)?'hi':r.status==='Running'?'stage':'md')}</td><td>${button('View run',`SproutsConnectors.centralRun('${x.id}','${r.id}')`,'chevR')}</td></tr>`).join('')}</tbody></table></div>`:`<div class="s04-empty cn-empty-search"><img class="cn-empty-illustration" src="assets/empty-states/connectors-no-results-v1.png" width="128" height="128" alt="" aria-hidden="true"><h4>${items.some(x=>x.connected)?Object.keys(centralFilter).length||query?'No runs match':'No records sent yet':'No sync runs yet'}</h4><p>${items.some(x=>x.connected)?Object.keys(centralFilter).length||query?'Change your search or filters to see more runs.':'Data sync runs will appear here after records move between your tools and Sprouts.':'Connect a tool and its data sync runs will appear here.'}</p>${items.some(x=>x.connected)?button('Clear filters','SproutsConnectors.centralClear()','search'):button('Discover connectors',"SproutsConnectors.view('discover')",'search')}</div>`}</section></main>`);}
  function centralFilterMenu(e,key){const options={date:['All time','Last 24 hours','Last 7 days'],status:['All statuses','Success','Partial','Failed','Running','Recovered'],direction:['All directions','Import','Export','Both'],object:['All objects',...new Set(items.flatMap(x=>x.logs.map(r=>r.object)))],trigger:['All triggers','Manual','Scheduled','Backfill','Workflow']};U.menu(e,options[key],centralFilter[key]||options[key][0],v=>{centralFilter[key]=v;renderCentralLog();},false,key==='status'?logStatusIcons:{});}
  function centralRun(connectorId,runId){manage(connectorId);tab('logs');runDetail(runId);}
  function card(x){
    const levels=M.levels(x),memberNeedsAdmin=role!=='admin'&&!x.connected&&!levels.includes('Personal');
    const action=x.connected?'Manage':memberNeedsAdmin?'View details':levels.length>1?'Connect':x.level==='Organization'?'Connect for team':'Connect';
    const target=x.connected?'manage':memberNeedsAdmin?'info':'connect';
    return `<article class="cn-card" data-cn-key="${x.id}"><header class="cn-card-head">${logo(x)}<div class="cn-card-title"><h3><button class="cn-card-title-button" aria-label="View ${E(x.name)} details" onclick="SproutsConnectors.info('${x.id}')">${E(x.name)}</button></h3><small>${E(x.category)}</small></div><span class="cn-catalog-state">${catalogBadge(x)}</span></header><p>${E(x.description)}</p><footer><span class="cn-card-levels">${levels.map(l=>chip(l,l==='Organization'?'stage':'cn-personal')).join('')}</span><button class="btn ghost sm" aria-label="${E(action)} ${E(x.name)}" onclick="SproutsConnectors.${target}('${x.id}')">${E(action)} ${I('chevR','ic xs')}</button></footer></article>`;
  }
  function myConnectors(list){const eligible=list.filter(x=>x.connected&&editable(x));selected=new Set([...selected].filter(id=>eligible.some(x=>x.id===id)));paint(document.getElementById('cn-bulk-host'),`${selected.size?`<div class="cn-bulk" role="status"><strong>${selected.size} selected</strong>${button('Pause sync',"SproutsConnectors.bulk('pause')",'clock')}${button('Resume sync',"SproutsConnectors.bulk('resume')",'play')}${button('Clear selection','SproutsConnectors.clearSelection()')}</div>`:''}`);return `<div class="tablecard cn-managed-table" role="region" tabindex="0" aria-label="My Connectors table, scroll horizontally for all columns"><table class="grid" data-column-dnd="off"><thead><tr><th>${checkBox('Select all manageable connections',!!eligible.length&&eligible.every(x=>selected.has(x.id)),'SproutsConnectors.selectAll()')}</th><th>Connector</th><th>Level</th><th>Connected by</th><th>Status</th><th>Last sync</th><th>Records · 24h</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${list.map(x=>{const today=x.logs.filter(r=>Date.now()-Date.parse(r.timestamp)<86400000&&r.object!=='Connection');const incoming=today.filter(r=>r.direction==='Import').reduce((n,r)=>n+r.created+r.updated,0),outgoing=today.filter(r=>r.direction==='Export').reduce((n,r)=>n+r.created+r.updated,0);return `<tr data-cn-key="${x.id}" class="${selected.has(x.id)?'sel':''}"><td>${x.connected&&editable(x)?checkBox('Select '+x.name,selected.has(x.id),`SproutsConnectors.select('${x.id}')`):''}</td><td><button class="cn-identity" onclick="SproutsConnectors.manage('${x.id}')">${logo(x)}<span><strong>${E(x.name)}</strong><small>${E(x.instance)}</small></span></button></td><td>${levelChip(x)}</td><td><strong>${E(connectedBy(x))}</strong><small>${E(x.connectedOn)}</small></td><td>${badge(x)}</td><td><strong>${E(x.lastSync)}</strong><small>${x.automaticPaused?'Automatic sync paused':E(x.cadence)}</small></td><td><span class="cn-records">${I('arrowD','ic xs')} ${incoming.toLocaleString()} <span>in</span></span><small>${outgoing.toLocaleString()} out</small></td><td><div class="cn-row-actions">${button(!x.connected||x.status==='reconnect'?'Reconnect':'Manage',`SproutsConnectors.${!x.connected||x.status==='reconnect'?'connect':'manage'}('${x.id}')`,'',false,(!x.connected||x.status==='reconnect')&&!editable(x))}<button class="tool" aria-label="Actions for ${E(x.name)}" aria-haspopup="menu" onclick="SproutsConnectors.rowMenu(event,'${x.id}')">${I('dots','ic sm')}</button></div></td></tr>`;}).join('')}</tbody></table></div>`;}
  function rowMenu(e,id){const x=items.find(x=>x.id===id);const options=['View details','View sync log',...(x.connected&&editable(x)?[...(!advanced(x)&&recordConnection(x)?['Edit data routing']:[]),x.automaticPaused?'Resume sync':'Pause sync','Disconnect']:[])],iconNames={'View details':'eye','View sync log':'history','Edit data routing':'route','Pause sync':'pause','Resume sync':'play',Disconnect:'unplug'};U.menu(e,options,'',v=>{manage(id);if(v==='View sync log')tab('logs');else if(v==='Edit data routing')editDestination();else if(v==='Pause sync'||v==='Resume sync')pause();else if(v==='Disconnect')disconnect();},false,Object.fromEntries(options.map(label=>[label,lucideMenuIcon(iconNames[label])])));}
  function info(id){
    const x=items.find(x=>x.id===id),isAdvanced=advanced(x);
    U.modal({title:x.name,copy:x.category,leading:logo(x),frame:'preview',dismiss:()=>{context=null;},body:`
      <p class="cn-preview-purpose">${E(x.description)}</p>
      <dl class="cn-preview-meta">
        <div><dt>Available for</dt><dd>${M.levels(x).map(l=>chip(l,l==='Organization'?'stage':'cn-personal')).join('')}</dd></div>
        <div><dt>Use with</dt><dd><span class="cn-preview-setup-type">Savant · Agent workflows</span></dd></div>${x.connected&&x.level==='Organization'?`<div><dt>Connected by</dt><dd><span class="cn-preview-setup-type">${E(connectedBy(x))}</span></dd></div><div><dt>Connected on</dt><dd><span class="cn-preview-setup-type">${E(x.connectedOn)}</span></dd></div>`:''}
      </dl>
      <section class="cn-preview-tools" aria-labelledby="cn-preview-tools-title"><header><h3 id="cn-preview-tools-title">How it works</h3></header><p class="cn-preview-purpose">${isAdvanced?'Fetch CRM records and send approved updates. Choose the data types and fields during setup.':'Use this tool’s approved actions in Savant and workflows.'}</p></section>
      ${x.connected?'':`<div class="cn-preview-next"><h3>Set up ${E(x.name)}</h3><p>${isAdvanced?'Connect your account, choose a sync scenario, then review user and field mapping.':'Connect your account and review its access.'}</p></div>`}`,footer:`${button('Back',context?'SproutsConnectors.pickerBack()':'S04UI.close()')}<span class="sp"></span>${x.connected?button('Manage',`S04UI.close();SproutsConnectors.manage('${id}')`,'chevR',true):!editable(x)&&!M.levels(x).includes('Personal')?button(x.accessRequested?'Request pending':'Request access',`SproutsConnectors.requestAccess('${id}')`,'lock',true,!!x.accessRequested):button(role==='member'&&M.levels(x).includes('Personal')?'Connect personally':x.level==='Organization'?'Connect for team':'Connect',`SproutsConnectors.connect('${id}')`,'plus',true)}`});
  }
  function requestAccess(id){const x=items.find(x=>x.id===id);x.accessRequested=true;persist();U.modal({title:'Access request pending',copy:x.name+' · Organization',icon:'lock',body:'<p class="s04-subtitle">An organization admin needs to connect this tool. Your request is saved in this workspace.</p>',footer:button('Done','S04UI.close()','',true)});}
  function manage(id){const x=items.find(x=>x.id===id);if(!x)return;const previousPage=document.querySelector('.cn-page');if(previousPage)previousPage.scrollTop=0;detail=id;detailTab='overview';if(teamMappings(x))fieldEditor.ensure(x,{inheritDefaults:!saved[x.id]?.engagementMappings});draft=structuredClone(x);logFilter={};renderDetail();}
  const tabsFor=x=>[
    ['overview','Overview'],
    ...(!advanced(x)?[['permissions','Permissions & tools']]:[]),
    ...(hasScenario(x)?[['scenario','Sync Scenario']]:[]),
    ...(teamMappings(x)?[['users','User Mapping'],['mapping','Field Mapping']]:[]),
    ['logs','Sync log'],['settings','Settings']
  ];
  function renderDetail(reveal=false){const x=items.find(x=>x.id===detail);if(!x)return;setCtx('Connectors · '+x.name);const page=document.querySelector('.cn-page'),scroll=page?.scrollTop||0;
    paint(document.getElementById('content'),`<main class="cn-page cn-v2" data-cn-key="detail-${x.id}"><div class="cn-detail"><button class="btn ghost sm cn-back" onclick="SproutsConnectors.back()">${I('arrowL','ic xs')} ${view==='mine'?'My Connectors':'Discover connectors'}</button><header class="cn-detail-head">${logo(x)}<div><div class="cn-detail-title"><h1>${E(x.name)}</h1>${badge(x)}${levelChip(x)}</div><p>${E(x.instance)} <span>·</span> ${E(x.account)}</p></div>${!x.connected||x.status==='reconnect'?button('Reconnect',`SproutsConnectors.connect('${x.id}')`,'plug',true,!editable(x)):syncButton(x)}</header>${!editable(x)?`<div class="s04-note cn-readonly">${I('lock','ic sm')}<span>Managed by your organization. You can use allowed tools; an admin manages access and settings.</span></div>`:''}${x.connected&&['attention','reconnect'].includes(x.status)?`<div class="cn-attention" role="status"><span class="ag-colored-glyph cn-status-icon" data-tone="amber">${I('warning','ic sm')}</span><div><strong>${x.status==='reconnect'?'Reconnect to restore access':'Some records need attention'}</strong><p>${E(x.status==='reconnect'?'Your authorization has expired. Reconnect with the same account to keep your settings.':x.syncIssue)}</p></div>${button(x.status==='reconnect'?'Reconnect':'Review issue',x.status==='reconnect'?`SproutsConnectors.connect('${x.id}')`:"SproutsConnectors.tab('logs')",'chevR',false,x.status==='reconnect'&&!editable(x))}</div>`:''}<nav class="cn-detail-tabs"><div class="seg" role="tablist" aria-label="Connector detail">${tabsFor(x).map(([value,label])=>`<button type="button" id="cn-detail-tab-${value}" role="tab" aria-controls="cn-detail-panel" aria-selected="${detailTab===value}" tabindex="${detailTab===value?0:-1}" class="${detailTab===value?'on':''}" onclick="SproutsConnectors.tab('${value}')">${E(label)}</button>`).join('')}</div></nav><div class="cn-detail-panel" id="cn-detail-panel" role="tabpanel" aria-labelledby="cn-detail-tab-${detailTab}">${detailPanel(x)}</div></div></main>`);const fresh=document.querySelector('.cn-page');if(fresh){const inner=fresh.querySelector('.cn-detail');if(inner&&scroll)inner.style.minHeight=Math.max(0,scroll+fresh.clientHeight-48)+'px';fresh.scrollTop=scroll;}if(reveal)window.ConnectorMotion?.reveal(document.querySelector('.cn-detail-panel'));
  }
  function configurationFooter(target){
    if(!editable(target))return '';
    return `<p class="s04-error" id="cn-error" role="alert"></p><div class="cn-savebar"><span>${dirty()?'Unsaved changes':'All changes saved'}</span>${button('Cancel changes','SproutsConnectors.cancelConfig()','',false,!dirty())}${button('Save configuration','SproutsConnectors.saveConfig()','',true,!dirty())}</div>`;
  }
  function userMappingContent(target,inWizard){
    if(target.id==='salesforce')return salesforceUserMapping(target,inWizard);
    if(!engagementMappings?.supports(target))return userMappingPanel(target,inWizard);
    const content=engagementMappings.renderUserPanel(target,{editable:inWizard||editable(target),onChange:inWizard?wizardModal:renderDetail});
    return content+(inWizard?'':configurationFooter(target));
  }
  function detailPanel(x){
    if(detailTab==='scenario'&&hasScenario(x))return syncScenarioPanel(draft,false);
    if(detailTab==='mapping'&&teamMappings(x))return fieldMappingPanel(draft,false);
    if(detailTab==='users'&&teamMappings(x))return userMappingContent(draft,false);
    if(detailTab==='permissions'&&!advanced(x))return permissionPanel(x);
    if(detailTab==='logs')return logsPanel(x);
    if(detailTab==='settings')return settingsPanel(x);
    return overview(x);
  }
  function overview(x){const scenario=x.syncScenario;return `<div class="cn-detail-metrics"><div><small>Records imported</small><strong>${x.records.toLocaleString()}</strong></div><div><small>Data types</small><strong>${x.objects.length}</strong></div><div><small>Last successful sync</small><strong>${E(x.lastSync)}</strong></div><div><small>Connection</small><strong>${E(M.status(x))}</strong></div></div><div class="cn-overview-layout">${panel('Connection details','',row('Connected by',E(connectedBy(x)))+row('Connected on',E(x.connectedOn))+row('Authentication',E(x.method))+row('Connection level',levelChip(x))+row('Connected account',E(x.account)))}${panel('Data & activity','',row('Data types',E(x.objects.join(', ')))+row('Sync direction',E(syncDirection(x,scenario?(scenario.inbound&&scenario.outbound?'Two-way sync':scenario.inbound?'Import to Sprouts':'Export to CRM'):x.direction)))+row('Sync frequency',E(scenario?.mode||x.cadence)),button('Configure',hasScenario(x)?"SproutsConnectors.tab('scenario')":"SproutsConnectors.tab('settings')",'chevR'))}</div>${x.logs.some(r=>r.failed>0&&r.status!=='Recovered')?panel('Recent issue','Successful records are already available.',`<div class="cn-setting"><div><strong>${E(x.logs.find(r=>r.failed>0&&r.status!=='Recovered').reason||'Some records could not be updated.')}</strong><small>Open the run to review the affected records and retry only the failures.</small></div>${button('View sync log',"SproutsConnectors.tab('logs')",'chevR')}</div>`):''}`;}
  function historicalPanel(x){return panel('Historical data','Import older records without interrupting new updates.',row('Import range',E(x.historical.range))+row('Backfill',chip(x.historical.status,x.historical.status==='Complete'?'hi':x.historical.status==='In progress'?'stage':'')),button('Configure',"SproutsConnectors.historyEdit()",'chevR',false,!editable(x)));}
  const scenarioDisclosures=new WeakMap();
  function scenarioDisclosure(target){
    if(!scenarioDisclosures.has(target))scenarioDisclosures.set(target,{section:'',record:''});
    return scenarioDisclosures.get(target);
  }
  function scenarioDisclosureId(target,key){return `cn-scenario-${target===wizard?'setup':'details'}-${key}`;}
  function renderScenario(target){if(target===wizard)wizardModal();else renderDetail();}
  function closeScenarioCondition(target){
    if(conditionPending(target))return false;
    if(conditionContext?.target===target)conditionContext=null;
    return true;
  }
  function toggleScenarioSection(key){
    const target=wizard||draft;
    if(!target||!['inbound','outbound','timing'].includes(key)||!closeScenarioCondition(target))return;
    const disclosure=scenarioDisclosure(target);
    disclosure.section=disclosure.section===key?'':key;
    disclosure.record='';
    renderScenario(target);
  }
  function toggleScenarioRecord(name,direction){
    const target=wizard||draft;
    if(!target?.syncScenario.entities[name]?.[direction]||!closeScenarioCondition(target))return;
    const disclosure=scenarioDisclosure(target);
    disclosure.section=direction;
    disclosure.record=disclosure.record===name?'':name;
    renderScenario(target);
  }
  function scenarioOperationSummary(policy){
    if(!policy?.enabled)return policy?.autoDisabled?'No operations selected':'Off';
    const operations=policy.create&&policy.update?'Create and update':policy.create?'Create only':'Update only';
    const count=policy.conditions.length;
    return count?`${operations} · ${count} ${count===1?'condition':'conditions'}`:operations;
  }
  function scenarioEntityRow(target,scenario,name,direction,action,readOnly,{nested=false,below=''}={}){
    const policy=scenario.entities[name]?.[direction],conditions=policy?.conditions||[];
    const id=conditionId(target,name,direction),editing=conditionFor(target,name,direction);
    const expanded=scenarioDisclosure(target).record===name;
    const toggle=(verb,key)=>switchControl(
      nested?`${verb} contacts from Salesforce Leads`:`${verb} ${name} in ${direction==='inbound'?'Sprouts':target.name}`,
      policy?.[key],`${action}('${key}','${name}','${direction}')`,readOnly||(!policy?.enabled&&!policy?.autoDisabled)
    );
    const conditionAction=conditions.length?`Edit conditions · ${conditions.length}`:'Add condition';
    const directionLabel=direction==='inbound'?'inbound':'outbound';
    const title=nested?'Also fetch Salesforce Leads':name;
    const summary=nested?'Salesforce Leads come into Sprouts as contacts.':scenarioOperationSummary(policy);
    return `<div class="cn-scenario-entity-row${nested?' cn-scenario-child-row':''}" data-cn-key="${id}-row" ${nested?`role="group" aria-labelledby="${id}-label"`:''} ${editing?'data-conditions-open':''}>
      <div class="cn-scenario-entity-summary">
        <div class="cn-scenario-entity-title">${nested?'':objectGlyph(name)}<div><strong${nested?` id="${id}-label"`:''}>${E(title)}</strong><small>${E(summary)}</small></div></div>
        <div class="cn-scenario-row-actions">
          <div class="cn-scenario-use">${nested?'':'<span>Enabled</span>'}${switchControl(nested?title:`Enable ${name} ${directionLabel}`,policy?.enabled,`${action}('entity','${name}','${direction}')`,readOnly)}</div>
          <button type="button" id="${id}-configure" class="btn ghost sm cn-scenario-configure" aria-label="${readOnly?'View settings for':'Configure'} ${E(name)} ${directionLabel}" aria-expanded="${expanded}" aria-controls="${id}-settings" onclick="SproutsConnectors.toggleScenarioRecord('${name}','${direction}')">${readOnly?'Details':'Configure'}${I('chevD','ic xs')}</button>
        </div>
      </div>
      <div class="cn-scenario-record-settings" id="${id}-settings" ${expanded?'':'hidden'}>${expanded?`
        <div class="cn-scenario-operation-group">
          <div class="cn-scenario-setting"><div><strong>Create</strong><small>Add new records.</small></div>${toggle('Create','create')}</div>
          <div class="cn-scenario-setting"><div><strong>Update</strong><small>Change existing records.</small></div>${toggle('Update','update')}</div>
        </div>
        ${policy?.autoDisabled?`<p class="cn-scenario-disabled-note">Choose Create or Update to enable ${E(name)}.</p>`:''}
        ${!policy?.enabled&&!policy?.autoDisabled?'<p class="cn-scenario-disabled-note">Enable this record type to edit its sync settings.</p>':''}
        <div class="cn-scenario-rule-setting">
          <div><strong>Conditions</strong><small>${conditions.length?`${conditions.length} ${conditions.length===1?'rule':'rules'} · Match all rules`:'Sync all eligible records.'}</small></div>
          ${!readOnly&&policy?.enabled?`<button type="button" id="${id}-trigger" class="btn ghost sm" aria-expanded="${!!editing}" aria-controls="${id}" aria-label="${conditions.length?'Edit conditions':'Add condition'} for ${E(name)} ${directionLabel}" onclick="SproutsConnectors.scenarioCondition('${name}','${direction}',event.detail===0)">${I(conditions.length?'edit':'plus','ic xs')}${E(conditionAction)}</button>`:''}
        </div>
        ${readOnly&&conditions.length?`<ul class="cn-scenario-saved-rules">${conditions.map(rule=>`<li>${E(rule.field)} ${E(rule.operator)}${conditionNeedsValue(rule.operator)?` ${E(rule.value)}`:''}</li>`).join('')}</ul>`:''}
        <div id="${id}" class="cn-inline-conditions" ${editing?'':'hidden'}>${editing?conditionMarkup(editing):''}</div>`:''}
      </div>
      ${below}
    </div>`;
  }
  function scenarioPersonChoice(target,s,names,readOnly){
    if(!SyncScenario.needsPersonChoice(s,names))return '';
    const label=scenarioDisclosureId(target,'person-label'),help=scenarioDisclosureId(target,'person-help');
    const attributes=`role="radiogroup" aria-labelledby="${label}" aria-describedby="${help}" aria-required="true"`;
    const items=['Contacts','Leads'].map((type,index)=>{
      const selected=s.newPersonRecordType===type;
      const tabIndex=selected||(!s.newPersonRecordType&&index===0)?0:-1;
      return {
        label:type, icon:type==='Contacts'?'users':'user', selected,
        action:`SproutsConnectors.scenarioPersonType('${type}',event.detail===0)`,
        buttonAttributes:`type="button" role="radio" aria-checked="${selected}" tabindex="${tabIndex}" ${readOnly?'disabled':''}`
      };
    });
    const salesforce=target.id==='salesforce';
    const segments=salesforce?renderEntitySegments(items,attributes):`<div class="seg" ${attributes}>${items.map(item=>`<button ${item.buttonAttributes} class="${item.selected?'on':''}" onclick="${item.action}">${E(item.label)}</button>`).join('')}</div>`;
    return `<div class="cn-scenario-person-choice${salesforce?' cn-salesforce-person-choice':''}"><div class="cn-scenario-person-heading"><strong id="${label}">Create new people in ${E(target.name)} as Contacts or Leads?</strong>${s.newPersonRecordType?'':'<span class="cn-scenario-required">Required</span>'}</div><p id="${help}">Choose the record type for new people sent to ${E(target.name)}. Existing records can still be updated separately.</p>${segments}</div>`;
  }
  document.addEventListener('keydown',event=>{const radio=event.target.closest?.('.cn-scenario-person-choice [role="radio"]');if(!radio||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;event.preventDefault();const peers=[...radio.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]')],index=peers.indexOf(radio),next=event.key==='Home'?0:event.key==='End'?peers.length-1:(index+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)+peers.length)%peers.length;peers[next].click();});
  function scenarioSection(target,key,title,summary,body){
    const open=scenarioDisclosure(target).section===key,id=scenarioDisclosureId(target,key);
    return `<section class="cn-scenario-flow" data-cn-key="${id}-section"><h3 class="cn-scenario-flow-title"><button type="button" id="${id}-trigger" class="cn-scenario-section-trigger ${key==='timing'?'cn-scenario-timing-trigger':'cn-scenario-records-trigger'}" aria-labelledby="${id}-title" aria-describedby="${id}-summary" aria-expanded="${open}" aria-controls="${id}" onclick="SproutsConnectors.toggleScenarioSection('${key}')"><span class="cn-scenario-section-copy"><strong id="${id}-title">${E(title)}</strong><small id="${id}-summary">${E(summary)}</small></span>${I('chevD','ic sm')}</button></h3><div id="${id}" class="cn-scenario-section-content" ${open?'':'hidden'}>${open?body():''}</div></section>`;
  }
  function scenarioRecords(target,s,direction,names,action,select,readOnly){
    const inbound=direction==='inbound',salesforce=target.id==='salesforce';
    const title=inbound?'Fetch from '+target.name:'Send to '+target.name;
    const selectedPerson=!inbound&&salesforce?s.newPersonRecordType:null;
    const secondaryPerson=selectedPerson?(selectedPerson==='Contacts'?'Leads':'Contacts'):null;
    const nestedLead=inbound&&salesforce&&names.includes('Leads')&&names.includes('Contacts');
    const rows=names
      .filter(name=>!(inbound&&name==='Activities')&&!(nestedLead&&name==='Leads')&&!(selectedPerson&&name==='Leads'))
      .map(name=>selectedPerson&&name==='Contacts'?selectedPerson:name);
    const enabled=rows.filter(name=>s.entities[name]?.[direction]?.enabled
      ||(nestedLead&&name==='Contacts'&&s.entities.Leads?.inbound?.enabled)).length;
    const secondaryPolicy=secondaryPerson?s.entities[secondaryPerson]?.outbound:null;
    const updatesSecondary=secondaryPolicy?.enabled&&secondaryPolicy.update;
    const secondaryCopy=updatesSecondary
      ?`Existing ${secondaryPerson} in Salesforce are still updated${secondaryPolicy.conditions.length?' when conditions match':''}.`
      :`Updates to existing ${secondaryPerson} in Salesforce are off.`;
    const activitySettings=!inbound&&s.entities.Activities?.outbound?.enabled&&scenarioDisclosure(target).record==='Activities'?
      `<div class="cn-scenario-activity-settings"><h4>Send activities as</h4><p>Choose the matching ${E(target.name)} activity type.</p>${Object.entries(s.activities).map(([source,kind])=>row(source,`<span class="cn-activity-controls">${switchControl('Include '+source,s.activityTypes[source],`${action}('activity','${source}')`,readOnly)}${s.activityTypes[source]?(source==='Email'&&!readOnly?compactSelect('cn-activity-'+source,'Send '+source+' as',kind,`${select}(event,'activity','${source}')`):chip(kind)):chip('Off')}</span>`)).join('')}</div>`:'';
    return scenarioSection(target,direction,title,`${enabled} of ${rows.length} record types enabled`,()=>rows.map(name=>{
      const below=nestedLead&&name==='Contacts'
        ?scenarioEntityRow(target,s,'Leads',direction,action,readOnly,{nested:true})
        :name===selectedPerson?`<p class="cn-scenario-secondary-person">${E(secondaryCopy)}</p>`:'';
      return scenarioEntityRow(target,s,name,direction,action,readOnly,{below})+(name==='Activities'?activitySettings:'');
    }).join(''));
  }
  function scenarioContent(target,inWizard){
    const s=target.syncScenario,readOnly=!inWizard&&!editable(target),supported=capability(target).supportedEntities||capability(target).objects;
    const action='SproutsConnectors.scenarioToggle',select='SproutsConnectors.scenarioSelect',accountWarning=scenarioAccountWarning(target),validation=scenarioValidation(target);
    const timingSummary=s.mode==='Manual'?'Run sync manually':'Sync automatically';
    const historyRange=SyncScenario.effectiveHistoricalRange(s,target.historical?.range);
    const historicSummary=s.inbound?(s.historic?` · ${historyRange} of history`:' · No historical import'):'';
    const timing=()=>[row('Sync mode',readOnly?chip(s.mode):compactSelect('cn-sync-mode','Sync mode',s.mode,`${select}(event,'mode')`),s.mode==='Manual'?'Run a sync when you choose.':'Keep enabled data types up to date automatically.'),
      s.inbound?row('Migrate historic data?',switchControl('Migrate historic data',s.historic,`${action}('historic')`,readOnly)):'',
      s.inbound&&s.historic?row('Import range',readOnly?chip(s.months):compactSelect('cn-months','Import range',s.months,`${select}(event,'months')`),'Choose 3, 6 or 12 months of existing records. The first import may take longer.'):''].join('');
    return `<fieldset class="cn-scenario ${target.id==='salesforce'?'cn-scenario-salesforce':''} ${readOnly?'cn-scenario-readonly':''}">
      <div class="cn-scenario-directions">${[['inbound','Inbound',target.name+' → Sprouts'],['outbound','Outbound','Sprouts → '+target.name]].map(([key,title,copy])=>`<div class="cn-scenario-direction"><div><strong>${title}</strong><small>${E(copy)}</small></div>${checkBox(title,s[key],`${action}('${key}')`,readOnly)}</div>`).join('')}</div>
      ${(validation.directionError||validation.objectError)?`<p class="cn-scenario-inline-error" role="alert">${E(validation.directionError||validation.objectError)}</p>`:''}
      ${scenarioPersonChoice(target,s,supported,readOnly)}
      ${accountWarning?`<div class="cn-scenario-warning" role="status">${I('warning','ic sm')}<span>${E(accountWarning)}</span></div>`:''}
      ${(s.inbound||s.outbound)?`<div class="cn-scenario-sections">${s.inbound?scenarioRecords(target,s,'inbound',supported,action,select,readOnly):''}${s.outbound?scenarioRecords(target,s,'outbound',supported,action,select,readOnly):''}${scenarioSection(target,'timing','Sync timing',timingSummary+historicSummary,timing)}</div>`:''}
    </fieldset>${readOnly||inWizard?'':`<div class="cn-savebar"><span>${dirty()?'Unsaved changes':'All changes saved'}</span>${button('Cancel changes','SproutsConnectors.cancelConfig()','',false,!dirty())}${button('Save configuration','SproutsConnectors.saveConfig()','',true,!dirty()||!validation.valid)}</div>`}`;
  }
  function syncScenarioPanel(target,inWizard){return inWizard?scenarioContent(target,true):panel('Sync Scenario','Choose how records move between Sprouts and your CRM.',scenarioContent(target,false)+'<p class="s04-error" id="cn-error" role="alert"></p>');}
  function fieldMappingPanel(target,inWizard){
    const warning=target.syncScenario?scenarioAccountWarning(target):'';
    const warningNote=warning?`<div class="cn-scenario-warning" role="status">${I('warning','ic sm')}<span>${E(warning)}</span></div>`:'';
    const matchKey=advanced(target)&&target.id!=='salesforce'?row('Account matching key',inWizard||editable(target)?compactSelect('cn-match-key','Account matching key',target.matchKey,`SproutsConnectors.matchKey(event,${inWizard})`):E(target.matchKey)):'';
    const content=fieldEditor.render(target,{
      editable:inWizard||editable(target),
      beforeToolbar:matchKey+warningNote,
      hideHeading:inWizard,
      onChange({edited=false}={}){
        if(!inWizard){updateMappingSavebar(target);return;}
        if(edited){
          target.fieldMappingsEdited=true;
          const label=document.getElementById('cn-field-continue-label');
          if(label)label.textContent='Continue';
        }
      }
    });
    return content+(inWizard?'':configurationFooter(target));
  }
  function updateMappingSavebar(target){
    const footer=document.querySelector('.cn-detail-panel .cn-savebar');
    if(!footer||target!==draft)return;
    const changed=dirty();
    footer.querySelector('span').textContent=changed?'Unsaved changes':'All changes saved';
    footer.querySelectorAll('button').forEach(button=>button.disabled=!changed);
  }
  let conditionContext=null;
  const conditionOperators=['is','is not','contains','is empty','is not empty'];
  const conditionNeedsValue=operator=>!['is empty','is not empty'].includes(operator);
  const emptyCondition=()=>({field:'Status',operator:'is',value:''});
  function conditionId(target,name,direction){
    const surface=target===wizard?'setup':'details';
    return `cn-conditions-${surface}-${direction}-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`;
  }
  function conditionFields(name,selected){return [...new Set(['Status','Owner',...C.mappingFor(name).map(row=>row.source),selected])].filter(Boolean);}
  function conditionFor(target,name,direction){
    return conditionContext?.target===target&&conditionContext.name===name&&conditionContext.direction===direction?conditionContext:null;
  }
  function conditionChanged(editing){return JSON.stringify(editing.rules)!==editing.initial;}
  function conditionMarkup(editing){
    const {name,direction,target,rules,id}=editing;
    const role=direction==='inbound'?'Fetch from '+target.name:'Send to '+target.name;
    const addRule=`<button type="button" id="${id}-add" class="btn ghost sm" onclick="SproutsConnectors.conditionAdd(event.detail===0)">${I('plus','ic xs')} Add rule</button>`;
    const inHeader=target.id==='salesforce';
    return `<div class="cn-inline-condition-layout" role="group" aria-labelledby="${id}-heading" data-cn-condition-editor>
      <header${inHeader?' class="cn-condition-header"':''}><div><h4 id="${id}-heading" tabindex="-1">Conditions for ${E(name)}</h4><p>${E(role)} · Match all rules</p></div>${inHeader?addRule:''}</header>
      <p class="s04-error" id="${id}-error" role="alert">${E(editing.error||'')}</p>
      <div class="cn-condition-list">${rules.length?rules.map((rule,index)=>{
        const inputId=`${id}-value-${index}`,needsValue=conditionNeedsValue(rule.operator);
        return `<div class="cn-condition-rule" role="group" aria-label="Rule ${index+1}">
          ${compactSelect(`${id}-field-${index}`,'Field',rule.field,`SproutsConnectors.conditionSelect(event,${index},'field')`)}
          ${compactSelect(`${id}-operator-${index}`,'Operator',rule.operator,`SproutsConnectors.conditionSelect(event,${index},'operator')`)}
          <label class="field"><span class="lbl">Value</span><input id="${inputId}" class="textinput" placeholder="${needsValue?'Enter a value':'No value needed'}" value="${needsValue?E(rule.value):''}" ${needsValue?'':'disabled'} aria-describedby="${id}-error" onpointerdown="this.dataset.cnPointerFocus='true'" onblur="delete this.dataset.cnPointerFocus" oninput="SproutsConnectors.conditionValue(${index},this.value)"></label>
          <button type="button" class="btn ghost sm cn-inline-condition-remove" aria-label="Remove rule ${index+1}" onclick="SproutsConnectors.conditionRemove(${index})">${I('x','ic sm')}</button>
        </div>`;
      }).join(''):'<p class="cn-inline-condition-empty">No conditions. All enabled records can sync.</p>'}</div>
      <footer>${inHeader?'':addRule}<div>${button('Cancel','SproutsConnectors.conditionCancel()')}${button('Apply conditions','SproutsConnectors.conditionSave()','',true)}</div></footer>
    </div>`;
  }
  function paintCondition(editing,open){
    const {id}=editing,panel=document.getElementById(id);
    if(!panel)return;
    panel.hidden=!open;
    panel.innerHTML=open?conditionMarkup(editing):'';
    (panel.closest?.('.cn-scenario-entity-row')||panel.parentElement).toggleAttribute('data-conditions-open',open);
    document.getElementById(`${id}-trigger`)?.setAttribute('aria-expanded',String(open));
  }
  function focusCondition(id,{scroll=false}={}){
    const control=document.getElementById(id);
    if(!control)return;
    if(scroll)control.scrollIntoView?.({block:'nearest'});
    control.focus({preventScroll:true});
  }
  function conditionMessage(editing,message){
    editing.error=message;
    const error=document.getElementById(`${editing.id}-error`);
    if(error)error.textContent=message;
  }
  function conditionPending(target){
    const editing=conditionContext;
    if(!editing||editing.target!==target||!conditionChanged(editing))return false;
    const {id}=editing,panel=document.getElementById(id);
    if(!panel||panel.hidden)return false;
    conditionMessage(editing,'Apply or cancel these conditions before continuing.');
    focusCondition(`${id}-heading`,{scroll:true});
    return true;
  }
  function scenarioCondition(name,direction,keyboard=false){
    const target=wizard||draft,policy=target?.syncScenario?.entities[name]?.[direction];
    if(!policy?.enabled||!wizard&&!editable(target))return;
    if(conditionFor(target,name,direction)){
      if(!conditionPending(target))conditionCancel();
      return;
    }
    if(conditionPending(target))return;
    if(conditionContext)paintCondition(conditionContext,false);
    const rules=policy.conditions.length?structuredClone(policy.conditions):[emptyCondition()];
    const id=conditionId(target,name,direction);
    const editing={target,name,direction,id,rules,initial:JSON.stringify(rules),error:''};
    conditionContext=editing;
    const disclosure=scenarioDisclosure(target);
    if(disclosure.section!==direction||disclosure.record!==name){
      disclosure.section=direction;
      disclosure.record=name;
      renderScenario(target);
    }
    paintCondition(editing,true);
    if(keyboard)focusCondition(`${id}-field-0`,{scroll:true});
    else document.getElementById(`${id}-heading`)?.scrollIntoView?.({block:'nearest'});
  }
  function conditionAdd(keyboard=false){
    const editing=conditionContext;
    if(!editing)return;
    editing.rules.push(emptyCondition());
    editing.error='';
    paintCondition(editing,true);
    const {id}=editing;
    focusCondition(keyboard?`${id}-field-${editing.rules.length-1}`:`${id}-add`,{scroll:true});
  }
  function conditionRemove(index){
    const editing=conditionContext;
    if(!editing?.rules[index])return;
    editing.rules.splice(index,1);
    editing.error='';
    paintCondition(editing,true);
    const {id}=editing;
    focusCondition(editing.rules.length?`${id}-field-${Math.min(index,editing.rules.length-1)}`:`${id}-add`);
  }
  function conditionValue(index,value){
    const editing=conditionContext;
    if(!editing?.rules[index])return;
    editing.rules[index].value=value;
    document.getElementById(`${editing.id}-value-${index}`)?.removeAttribute('aria-invalid');
    if(editing.error)conditionMessage(editing,'');
  }
  function conditionSelect(event,index,key){
    const editing=conditionContext,rule=editing?.rules[index];
    if(!rule||!['field','operator'].includes(key))return;
    const options=key==='field'?conditionFields(editing.name,rule.field):conditionOperators;
    U.menu(event,options,rule[key],value=>{
      if(conditionContext!==editing)return;
      rule[key]=value;
      editing.error='';
      paintCondition(editing,true);
    },key==='field'&&options.length>8);
  }
  function conditionCancel(){
    const editing=conditionContext;
    if(!editing)return;
    conditionContext=null;
    paintCondition(editing,false);
    focusCondition(`${editing.id}-trigger`);
  }
  function conditionSave(){
    const editing=conditionContext;
    if(!editing||!validateConditionValues(editing))return;
    const {target,id}=editing;
    commitConditions(editing);
    if(target===wizard)wizardModal();else renderDetail();
    requestAnimationFrame(()=>focusCondition(`${id}-trigger`));
  }
  function validateConditionValues(editing){
    const {rules,id}=editing;
    const invalid=rules.findIndex(rule=>conditionNeedsValue(rule.operator)&&!String(rule.value??'').trim());
    if(invalid<0)return true;
    conditionMessage(editing,'Enter a value for each rule that needs one.');
    const invalidId=`${id}-value-${invalid}`;
    document.getElementById(invalidId)?.setAttribute('aria-invalid','true');
    focusCondition(invalidId,{scroll:true});
    return false;
  }
  function commitConditions(editing){
    const {target,name,direction,rules}=editing;
    target.syncScenario.entities[name][direction].conditions=rules.map(rule=>({...rule,value:conditionNeedsValue(rule.operator)?rule.value:''}));
    conditionContext=null;
  }
  window.addEventListener?.('keydown',event=>{
    if(event.key!=='Escape'||!conditionContext||document.querySelector('#popRoot .pop:not(.sm-exiting) .s04-options'))return;
    const {id}=conditionContext;
    if(event.target?.id!==`${id}-trigger`&&event.target?.closest?.('[data-cn-condition-editor]')?.parentElement.id!==id)return;
    event.preventDefault();
    event.stopPropagation();
    conditionCancel();
  },true);
  function permissionGuide(){return `<div class="s04-note cn-permission-guide" aria-label="Permission choices">${I('info','ic sm')}<span>${M.policies.map(policy=>`<span><strong>${E(policy)}</strong> · ${E(M.policyDescriptions[policy])}</span>`).join('')}</span></div>`;}
  function permissionRows(x,target,handler,disabled=false){return ['Read','Write'].map(group=>{const list=M.tools(x).filter(t=>t.group===group);return list.length?`<section class="cn-permission-group"><header><span class="ag-colored-glyph cn-object-icon" data-tone="${group==='Read'?'blue':'amber'}">${I(group==='Read'?'eye':'edit','ic sm')}</span><div><h3>${group} actions</h3><p>${group==='Read'?'Retrieve information from this tool.':'Create or change information in this tool.'}</p></div></header>${list.map(t=>{const active=target[t.id]!=='Blocked',toggle=handler==='SproutsConnectors.wizardPermission'?'SproutsConnectors.wizardTogglePermission':'SproutsConnectors.togglePermission';return `<div class="cn-setting cn-permission-action"><div class="cn-permission-action-name">${disabled?`<span class="cbox ${active?'on':''}" aria-hidden="true">${active?I('check','ic xs'):''}</span>`:checkBox((active?'Block ':'Allow ')+t.label,active,`${toggle}('${t.id}')`)}<strong>${E(t.label)}</strong></div>${disabled?chip(target[t.id],target[t.id]==='Blocked'?'md':target[t.id]==='Always allow'?'hi':'stage'):active?compactSelect('permission-'+t.id,t.label,target[t.id],`${handler}(event,'${t.id}')`):chip('Blocked','md')}</div>`;}).join('')}</section>`:'';}).join('');}
  function permissionImpact(x,selection,baseline=x.permissions){
    const blocked=M.tools(x).filter(t=>selection[t.id]==='Blocked'&&baseline[t.id]!=='Blocked');
    if(!blocked.length)return '';
    const uses=usesFor(x).filter(u=>blocked.some(t=>t.group.toLowerCase()===u.action));
    if(uses.length)return `<div class="cn-permission-impact"><strong>${blocked.length} action${blocked.length===1?'':'s'} will be blocked</strong><p>These uses will need another action or connection:</p>${uses.map(u=>`<div class="cn-permission-impact-row"><span>${E(u.name)}</span>${chip(u.type)}</div>`).join('')}</div>`;
    const actions=blocked.map(t=>t.label.toLowerCase()).join(blocked.length===2?' or ':', ');
    return `<div class="s04-note cn-permission-neutral">${I('info','ic sm')}<span>Savant and workflows won’t be able to ${E(actions)}. Nothing uses ${blocked.length===1?'this action':'these actions'} today.</span></div>`;
  }
  function permissionPanel(x){return panel('Permissions & tools','Decide when Savant and workflows may use each action.',permissionGuide()+permissionRows(x,x.permissions,'SproutsConnectors.editPermission',true),button('Edit permissions','SproutsConnectors.permissions()','lock',false,!editable(x)||!x.connected));}
  function permissions(id=null,onSave=null){const x=items.find(x=>x.id===(id||detail));if(!x||!guard(x))return;permissionTarget=x.id;permissionReturn=onSave;permissionDraft=structuredClone(x.permissions);permissionModal();}
  function permissionModal(){const x=items.find(x=>x.id===permissionTarget);U.modal({frame:'permissions',title:'Edit permissions',copy:x.name+' · '+x.level,icon:'lock',wide:true,body:`${permissionGuide()}${permissionRows(x,permissionDraft,'SproutsConnectors.editPermission')}${permissionImpact(x,permissionDraft)}<p class="s04-subtitle">Source-system permissions still apply. Changing these choices does not grant access in ${E(x.name)}.</p>`,footer:`${button('Cancel','S04UI.close()')}<span class="sp"></span>${button('Save permissions','SproutsConnectors.savePermissions()','',true)}`});}
  function savePermissions(){const x=items.find(x=>x.id===permissionTarget);if(!guard(x))return;x.permissions=structuredClone(permissionDraft);log(x,'Permissions updated','Tool access preferences saved.');persist();U.close();if(permissionReturn)permissionReturn();else if(S.module==='sources')renderDetail();permissionReturn=null;}
  function editDestination(){
    const x=items.find(x=>x.id===detail);
    if(!guard(x))return;
    destinationDraft={destination:x.destination,...(x.id==='salesforce'?{}:{matchKey:x.matchKey})};
    destinationModal();
  }
  let directionDraft=null;
  function directionFields(x,selected,onSelect){const options=directionChoices(x);return options.length===1?`<div class="cn-direction-single"><span>Sync direction</span><strong>${E(options[0].label)}</strong>${options[0].description?`<small>${E(options[0].description)}</small>`:''}</div>`:`<div class="cn-direction-options" role="radiogroup" aria-label="Sync direction">${options.map(option=>`<button type="button" class="cn-direction-card" role="radio" aria-checked="${option.value===selected}" onclick="${onSelect}('${option.value}')"><span class="cn-radio ${option.value===selected?'on':''}" aria-hidden="true"></span><span class="cn-direction-card-copy"><span class="cn-direction-kind">${E(option.title)}</span><strong>${E(option.label)}</strong><small>${E(option.description)}</small></span></button>`).join('')}</div>`;}
  function editDirection(){const x=items.find(x=>x.id===detail);if(!x||!guard(x)||!recordConnection(x))return;if(hasScenario(x)){tab('scenario');return;}directionDraft=x.direction;directionModal();}
  function directionModal(){const x=items.find(x=>x.id===detail);U.modal({frame:'direction',title:'Sync direction',copy:x.name+' · choose how records move',icon:'refresh',body:directionFields(x,directionDraft,'SproutsConnectors.chooseDirection'),footer:`${button('Cancel','S04UI.close()')}<span class="sp"></span>${button('Save direction','SproutsConnectors.saveDirection()','',true)}`});}
  function saveDirection(){const x=items.find(x=>x.id===detail);if(!x||hasScenario(x)||!guard(x)||!capability(x).directions.includes(directionDraft))return;x.direction=directionDraft;if(draft)draft.direction=directionDraft;log(x,'Sync direction updated',syncDirection(x,directionDraft));persist();U.close();renderDetail();}
  function destinationFields(target,handler,x){
    if(x.id==='salesforce')return `
      ${compactSelect('cn-destination','Destination',target.destination,`${handler}(event,'destination')`)}
      ${target.destination==='Do not store data'?'':'<section class="cn-match-preview" aria-labelledby="cn-match-preview-title"><header><h3 id="cn-match-preview-title">Matching behavior</h3></header><div class="cn-match-guidance"><p>Sprouts checks stored Salesforce IDs first. It then checks work email or LinkedIn URL for people, and website domain for accounts.</p><p>Unmatched records stay in review.</p></div></section>'}`;
    const byDomain=target.matchKey==='Website domain';
    return `${compactSelect('cn-destination','Destination',target.destination,`${handler}(event,'destination')`)}${target.destination!=='Do not store data'?`
      ${compactSelect('cn-match-key','Match existing accounts by',target.matchKey,`${handler}(event,'matchKey')`)}
      <section class="cn-match-preview" aria-labelledby="cn-match-preview-title"><header><h3 id="cn-match-preview-title">Matching behavior</h3></header><div class="cn-match-guidance"><p>Unmatched rows stay in review.</p><p>${byDomain?'Try Company name if website domains are missing.':'Use Website domain for a more precise match when available.'}</p></div></section>`:'<p class="s04-subtitle">Use this connector in Savant or a workflow without automatically adding records to Sprouts.</p>'}`;
  }
  function destinationModal(){const x=items.find(x=>x.id===detail);U.modal({frame:'destination',title:'Data destination',copy:x.name+' · choose where records appear',icon:'folder',body:destinationFields(destinationDraft,'SproutsConnectors.destinationSetting',x),footer:`${button('Cancel','S04UI.close()')}<span class="sp"></span>${button('Save destination','SproutsConnectors.saveDestination()','',true)}`});}
  function saveDestination(){const x=items.find(x=>x.id===detail);if(!guard(x))return;Object.assign(x,destinationDraft);Object.assign(draft,destinationDraft);log(x,'Destination updated',x.id==='salesforce'?x.destination:x.destination+' · '+x.matchKey);persist();U.close();renderDetail();}
  function usedPanel(x){const uses=usesFor(x);return panel('Used in','Review what depends on this connection before changing its access.',uses.length?uses.map(u=>`<div class="cn-setting"><span class="ag-colored-glyph cn-object-icon" data-tone="${u.action==='write'?'amber':'blue'}">${I(u.type==='Sync mapping'?'refresh':u.type==='Custom columns'?'columns':'flow','ic sm')}</span><div><strong>${E(u.name)}</strong><small>${E(u.type)}</small></div>${chip(M.readiness(x,u.action),M.readiness(x,u.action)==='Ready'?'hi':'md')}</div>`).join(''):'<div class="cn-activity-empty"><h4>No dependencies yet</h4><p>This connector is available for allowed actions in Savant and workflows.</p></div>');}
  function settingsPanel(x){return panel('Connection settings','Manage automatic updates and account access.',(recordConnection(x)?row('Sync direction',capability(x).directions.length>1?button('Edit direction','SproutsConnectors.editDirection()','chevR',false,!editable(x)||!x.connected):E(syncDirection(x,x.direction)),syncDirection(x,x.direction)):'')+row('Automatic sync',button(x.automaticPaused?'Resume sync':'Pause sync','SproutsConnectors.pause()',x.automaticPaused?'play':'clock',false,!editable(x)||!x.connected),x.automaticPaused?'Paused. Existing data stays available.':'New updates follow your saved frequency.')+row('Reconnect account',button('Reconnect',`SproutsConnectors.connect('${x.id}',true)`,'plug',false,!editable(x)),'Refresh account access and keep your saved configuration.')+row('Disconnect',button('Disconnect','SproutsConnectors.disconnect()','',false,!editable(x)||!x.connected),'Review the affected destinations and workflows first.'));}
  function salesforceSyncSummary(connector){
    const lastRun=connector.logs
      .filter(run=>run.object!=='Connection'&&run.status!=='Running')
      .reduce((latest,run)=>!latest||Date.parse(run.timestamp)>Date.parse(latest.timestamp)?run:latest,null);
    const cadence=!connector.connected?'Disconnected'
      :connector.status==='reconnect'?'Reconnect to resume'
      :connector.automaticPaused?'Paused'
      :connector.cadence;
    return `<dl class="cn-sync-log-summary">
      <div><dt>Last sync</dt><dd>${lastRun?E(timestamp(lastRun.timestamp)):'No runs yet'}</dd></div>
      <div><dt>Sync schedule</dt><dd>${E(cadence)}</dd></div>
    </dl>`;
  }
  function salesforceRunCells(connector,run){
    const count=value=>Number.isFinite(value)?value.toLocaleString():'—';
    const counts=[run.skipped?count(run.skipped)+' skipped':'',run.failed?count(run.failed)+' failed':''].filter(Boolean);
    const issue=run.reason||(run.failed?'Open the run for details.':'');
    return `<td><span class="cn-direction-label">${E(syncDirection(connector,run.direction))}</span>
      </td>
      <td><span class="cn-log-compact-label" aria-hidden="true">Created</span><strong>${count(run.created)}</strong></td>
      <td><span class="cn-log-compact-label" aria-hidden="true">Updated</span><strong>${count(run.updated)}</strong></td>
      <td>${chip(run.status,['Success','Recovered'].includes(run.status)?'hi':run.status==='Running'?'stage':'md')}
        ${counts.length?`<small>${E(counts.join(' · '))}</small>`:''}
        ${issue?`<small>${E(issue)}</small>`:''}</td>`;
  }
  function logsPanel(x){const filtered=M.filterLogs(x.logs,logFilter),isSalesforce=x.id==='salesforce';return panel('Sync log','Inspect a run, fix its configuration, or retry failed records.',`${isSalesforce?salesforceSyncSummary(x):''}<div class="cn-log-filters">${[['date','All time'],['status','All statuses'],['direction','All directions'],['object','All objects'],['trigger','All triggers']].map(([key,label])=>compactSelect('cn-log-'+key,'Filter by '+key,logFilter[key]||label,`SproutsConnectors.logFilter(event,'${key}')`)).join('')}</div>${filtered.length?`<div class="cn-log-table${isSalesforce?' cn-salesforce-log':''}" role="region" tabindex="0" aria-label="Sync runs"><table class="grid" data-column-dnd="off"><thead><tr><th>Run</th><th>Object</th><th>Direction</th>${isSalesforce?'<th>Created</th><th>Updated</th>':'<th>Trigger</th><th>Records</th>'}<th>Status</th><th aria-label="Actions"></th></tr></thead><tbody>${filtered.map(r=>`<tr><td><strong>${E(r.event)}</strong><small>${timestamp(r.timestamp)} · ${E(M.actorLabel(r.actor))}</small>${isSalesforce&&runCount(r)===1&&runRecordName(r)?`<small>${runRecordCell(x,r)}</small>`:''}</td><td><strong>${E(r.object)}</strong>${isSalesforce?`<small>${E(r.trigger)}</small>`:''}</td>${isSalesforce?salesforceRunCells(x,r):`<td><span class="cn-direction-label">${E(syncDirection(x,r.direction))}</span></td><td>${E(r.trigger)}</td><td>${runRecordCell(x,r)}<small>${r.created} created · ${r.updated} updated · ${r.skipped} skipped · ${r.failed} failed</small></td><td>${chip(r.status,['Success','Recovered'].includes(r.status)?'hi':r.status==='Running'?'stage':'md')}</td>`}<td>${button('View run',`SproutsConnectors.runDetail('${r.id}')`,'chevR')}</td></tr>`).join('')}</tbody></table></div>`:`<div class="cn-activity-empty"><h4>${Object.keys(logFilter).length?'No runs match':'No records sent yet'}</h4><p>${Object.keys(logFilter).length?'Change your filters to see more runs.':'Data sync runs will appear here when records move between '+E(x.name)+' and Sprouts.'}</p></div>`}<details class="cn-audit"><summary>Connection activity · ${connectionActivity(x).length} ${connectionActivity(x).length===1?'event':'events'}</summary>${activity(x)}</details>`,button('Export CSV','SproutsConnectors.exportLogs()','download',false,!filtered.length));}
  function connectionActivity(x){return x.history.filter(h=>!(/^(Sync completed|Failed records recovered|Manual .+ sync)$/i).test(h.title||''));}
  function activity(x){return `<ul class="cn-history">${connectionActivity(x).map(h=>`<li><span class="cn-event-icon">${I('clock','ic sm')}</span><div><strong>${E(h.title)}</strong><p>${E(h.detail)}</p><small>${E(M.actorLabel(h.actor||x.connectedBy))}</small></div><time datetime="${E(h.timestamp||'')}">${h.timestamp?timestamp(h.timestamp):E(h.at||x.connectedOn)}</time></li>`).join('')}</ul>`;}
  const fixedAccountMatchIssue=(connector,run)=>connector.id==='salesforce'&&run.fix==='destinations';
  function runDetail(id){const x=items.find(x=>x.id===detail),r=x.logs.find(r=>r.id===id);if(!r)return;U.modal({title:r.event,copy:x.name+' · '+timestamp(r.timestamp),icon:'refresh',wide:true,body:`<div class="cn-info-chips">${chip(r.status,r.failed?'md':'hi')}${chip(r.trigger)}${chip(r.object)}</div><div class="cn-run-metrics">${['fetched','created','updated','skipped','failed'].map(k=>`<div><strong>${r[k]}</strong><small>${k}</small></div>`).join('')}</div>${row('Actor',E(M.actorLabel(r.actor)))}${row('Direction',E(syncDirection(x,r.direction)))}${r.reason?`<div class="s04-note">${I('warning','ic sm')}<span>${E(r.reason)}</span></div>`:''}${r.failed?'<p class="s04-subtitle">Successful records are retained. Retry includes only the failed rows from this run.</p>':''}`,footer:`${button('Close','S04UI.close()')}${button('View records',`SproutsConnectors.runRecords('${id}')`)}<span class="sp"></span>${r.failed&&!fixedAccountMatchIssue(x,r)?button('Go to configuration',`SproutsConnectors.goToFix('${id}')`):''}${r.failed?button('Retry failed records',`SproutsConnectors.retryRun('${id}')`,'refresh',true,!editable(x)||!x.connected):''}`});}
  function runRecords(id){const x=items.find(x=>x.id===detail),r=x?.logs.find(run=>run.id===id);if(!r)return;const records=(r.records||[]).map(record=>typeof record==='string'?{name:record}:record);U.modal({title:'Run records',copy:x.name+' · '+r.object,icon:'building',wide:true,body:`<p class="s04-subtitle">${runCount(r)} ${runCount(r)===1?'record':'records'} in this run.</p>${records.length?`<div class="cn-record-list">${records.map(record=>row(record.name,chip(r.failed?'Needs matching':'Updated',r.failed?'md':'hi'),r.failed?(fixedAccountMatchIssue(x,r)?'Check the Salesforce ID or website domain.':'Review matching for this record.'):'Record processed in this run.')).join('')}</div>${runCount(r)>records.length?`<p class="s04-subtitle">${runCount(r)-records.length} more records in this run.</p>`:''}`:'<p class="s04-subtitle">Record names are unavailable for this run.</p>'}`,footer:`${button('Back to run',`SproutsConnectors.runDetail('${id}')`)}<span class="sp"></span>${r.failed&&!fixedAccountMatchIssue(x,r)?button('Go to configuration',`SproutsConnectors.goToFix('${id}')`,'',true):button('Done','S04UI.close()','',true)}`});}
  function goToFix(id){const x=items.find(x=>x.id===detail),r=x?.logs.find(run=>run.id===id);if(!r)return;const fix=r.fix||'scenario';U.close();tab(hasScenario(x)?['mapping','destinations'].includes(fix)?'mapping':fix==='reconnect'?'settings':'scenario':fix==='permissions'?'permissions':'settings');if(!editable(x))return;if(fix==='destinations'&&!advanced(x))editDestination();else if(fix==='permissions'&&!advanced(x))permissions();else if(fix==='reconnect')connect(x.id);}
  function retryRun(id){
    const x=items.find(item=>item.id===detail),r=x.logs.find(run=>run.id===id);
    if(!guard(x)||!x.connected||!r?.failed||syncRuns.has(x.id))return;
    if(x.id!=='salesforce'&&x.matchKey==='Website domain'&&r.fix==='destinations'){
      tab(teamMappings(x)?'mapping':'settings');
      toast('Choose an available matching key before retrying.');
      return;
    }
    const count=r.failed,run=Symbol(id);
    syncRuns.set(x.id,run);
    r.status='Running';
    x.status='syncing';
    persist();
    U.close();
    renderDetail();
    enqueueTask('Retry '+count+' '+x.name+' records',async()=>{
      if(!x.connected||syncRuns.get(x.id)!==run)return;
      syncRuns.delete(x.id);
      if(fixedAccountMatchIssue(x,r)){
        r.status='Failed';
        r.reason='These accounts still need a Salesforce ID or website domain to match.';
        x.status=x.automaticPaused?'paused':'attention';
        x.syncIssue=r.reason;
      }else{
        r.status='Recovered';
        r.updated+=count;
        r.failed=0;
        r.reason='Failed records matched and updated on retry.';
        x.records+=count;
        x.status=x.automaticPaused?'paused':'healthy';
        x.syncIssue='';
        x.lastSync='Just now';
      }
      persist();
      if(S.module==='sources'&&detail===x.id)renderDetail();
    },2400,[],{destination:{module:'sources',connector:x.id}});
  }
  function exportLogs(){const x=items.find(x=>x.id===detail),csv=M.csv(M.filterLogs(x.logs,logFilter));const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=x.id+'-sync-log.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function log(x,title,detailText){const timestamp=new Date().toISOString();if(x.history[0]?.title===title&&x.history[0]?.detail===detailText&&Date.parse(timestamp)-Date.parse(x.history[0].timestamp)<60000)return;x.history.unshift({title,detail:detailText,timestamp,actor:'Dharam Chauhan'});x.history=x.history.slice(0,40);}
  function pause(){const x=items.find(x=>x.id===detail);if(!guard(x)||!x.connected)return;x.automaticPaused=!x.automaticPaused;if(!syncRuns.has(x.id)&&!['attention','reconnect'].includes(x.status))x.status=x.automaticPaused?'paused':'healthy';log(x,x.automaticPaused?'Automatic sync paused':'Automatic sync resumed','Existing records remain available.');persist();renderDetail();}
  function disconnect(){const x=items.find(x=>x.id===detail);if(!guard(x))return;const uses=usesFor(x);U.modal({title:'Disconnect '+x.name+'?',copy:'Existing records stay in Sprouts. New updates and tool access will stop.',icon:'plug',body:`${uses.length?section('Affected dependencies','These uses will need another connection.',uses.map(u=>row(u.name,chip(u.type))).join('')):'<p class="s04-subtitle">No workflows or destinations currently depend on this connection.</p>'}<div class="s04-note">${I('info','ic sm')}<span>${x.objects.length} data types will stop updating. Saved mappings remain available if you reconnect.</span></div>`,footer:`${button('Cancel','S04UI.close()')}<span class="sp"></span>${button('Disconnect','SproutsConnectors.confirmDisconnect()','',true)}`});}
  function confirmDisconnect(){const x=items.find(x=>x.id===detail);if(!guard(x))return;x.connected=false;x.status='healthy';x.automaticPaused=false;x.disconnectedOn=new Date().toISOString();syncRuns.delete(x.id);log(x,'Disconnected','Updates stopped; configuration retained.');persist();U.close();detail=null;view='mine';render();toast(x.name+' disconnected.');}
  function applyScenario(target){if(!target.syncScenario)return '';const check=scenarioValidation(target);if(!check.valid)return check.errors[0];const s=target.syncScenario;target.objects=scenarioObjects(s);target.direction=s.inbound&&s.outbound?'Two-way sync':s.inbound?'Import to Sprouts':'Export to CRM';target.cadence=s.mode==='Manual'?'Manual':'Every 15 minutes';const previous=target.historical||{},range=SyncScenario.effectiveHistoricalRange(s,previous.range);target.historical={...previous,range,status:range==='None'?'Not requested':range===previous.range&&['In progress','Complete'].includes(previous.status)?previous.status:'In progress'};return '';}
  function saveConfig(){
    const x=items.find(x=>x.id===detail);
    if(!x||!draft||!guard(x))return;
    if(detailTab==='scenario'&&conditionPending(draft))return;
    const previousRange=x.historical?.range;
    const scenarioError=hasScenario(x)?scenarioValidation(draft).errors[0]:!draft.objects.length?'Select at least one data type.':'';
    const mappingError=teamMappings(x)?fieldEditor.validate(draft):'';
    if(scenarioError||mappingError){
      const error=document.getElementById('cn-error');
      if(error)error.textContent=scenarioError||mappingError;
      else toast(E(scenarioError||mappingError));
      return;
    }
    if(hasScenario(x))applyScenario(draft);
    if(teamMappings(x))Object.assign(draft,fieldEditor.legacy(draft));
    for(const key of ['objects','direction','cadence','mappings','mappingsByObject','engagementMappings','fieldMappings','fieldRules','syncScenario','historical','matchKey','resource','userMapping']){
      if(draft[key]!==undefined)x[key]=structuredClone(draft[key]);
    }
    log(x,'Configuration updated','Data scope, mapping, and sync preferences saved.');
    persist();
    renderDetail();
    if(x.connected&&x.historical?.range!=='None'&&x.historical?.range!==previousRange)sync(x.id);
    toast('Connection settings saved.');
  }
  function wizardSteps(x){
    const target=wizard?.id===x.id?wizard:x;
    return [
      'Authorize',
      ...(!advanced(x)?['Permissions']:[]),
      ...(hasScenario(x)?['Sync Scenario']:[]),
      ...(recordConnection(x)&&(!hasScenario(x)||M.destinations(x).length>1)?['Destination']:[]),
      ...(teamMappings(target)?['User Mapping','Field Mapping']:[]),
      'Review'
    ];
  }
  function connectInline(id,options={}){
    const x=items.find(item=>item.id===id);
    if(!x)return false;
    const personal=!x.connected&&M.levels(x).includes('Personal')&&role==='member';
    if(!personal&&!guard(x))return false;
    U.close();
    context={label:options.label||'your work',originModule:S.module,callback:options.onConnected};
    connect(id,!!x.connected);
    return true;
  }
  function connect(id,force=false){const x=items.find(x=>x.id===id);if(!x)return;const personal=!x.connected&&M.levels(x).includes('Personal')&&role==='member';if(!personal&&!guard(x))return;if(x.connected&&x.status!=='reconnect'&&!force){U.modal({title:x.name+' is already connected',copy:x.account,leading:logo(x),body:`<p class="s04-subtitle">This account is available in your workspace. Manage its sync settings or reconnect the account.</p>`,footer:`${button('Manage',`S04UI.close();SproutsConnectors.manage('${id}')`)}<span class="sp"></span>${button('Reconnect',`SproutsConnectors.connect('${id}',true)`,'refresh',true)}`});return;}wizard={...structuredClone(x),step:0,authorized:false,credentialTested:false,returnDetail:detail,level:personal?'Personal':x.level,objects:advanced(x)&&!x.history.length?objectsFor(x.id):[...x.objects],permissions:M.permissions(x),historical:{...x.historical},syncScenario:hasScenario(x)?structuredClone(x.syncScenario||scenarioDefault(x)):undefined,destination:x.destination==='Do not store data'&&recordConnection(x)?M.destination(x):x.destination};engagementMappings?.ensure(wizard);if(teamMappings(wizard))fieldEditor.ensure(wizard,{inheritDefaults:!saved[x.id]?.engagementMappings});if(context?.label==='Savant'&&wizard.level==='Organization'&&S.module!=='sources'){const origin=context;U.close();context=origin;view='discover';detail=null;goModule('sources');render();}wizardModal();}
  function wizardDirectionSummary(target){
    const s=target.syncScenario;
    const labels=[s.inbound?`Inbound (${target.name} → Sprouts)`:'',s.outbound?`Outbound (Sprouts → ${target.name})`:''].filter(Boolean);
    return `<div class="cn-review-line cn-review-direction"><div><strong>Sync direction</strong><ul>${labels.map(label=>`<li>${E(label)}</li>`).join('')}</ul></div>${button('Change','SproutsConnectors.changeWizardScenario()')}</div>`;
  }
  function changeWizardScenario(){
    if(!wizard||!hasScenario(wizard))return;
    wizard.step=wizardSteps(wizard).indexOf('Sync Scenario');
    wizard.showStepGuide=false;
    wizardModal();
  }
  function wizardStepGuide(steps){
    const open=!!wizard.showStepGuide;
    const items=steps.map((step,index)=>{
      const active=index===wizard.step, complete=index<wizard.step;
      return `<li ${active?'aria-current="step"':''}><span class="cn-step-marker" aria-hidden="true">${complete?I('check','ic xs'):index+1}</span><strong>${E(step)}</strong><small>${active?'Current':complete?'Complete':'Upcoming'}</small></li>`;
    }).join('');
    return `<nav class="cn-wizard-step-guide" aria-label="Setup steps"><ol id="cn-wizard-step-list" ${open?'':'hidden'}>${items}</ol></nav>`;
  }
  function wizardReviewDisclosure(key,title,copy,render){
    const open=!!wizard.openReviews?.[key];
    return `<section class="cn-wizard-review-disclosure">
      <button type="button" class="cn-wizard-review-trigger" id="cn-wizard-review-${key}" aria-expanded="${open}" aria-controls="cn-wizard-review-panel-${key}" onclick="SproutsConnectors.toggleWizardReview('${key}')">
        <span><strong>${E(title)}</strong><small>${E(copy)}</small></span>${I(open?'chevU':'chevD','ic sm')}
      </button>
      <div class="cn-wizard-review-panel" id="cn-wizard-review-panel-${key}" ${open?'':'hidden'}>${open?render():''}</div>
    </section>`;
  }
  function toggleWizardReview(key){
    if(!wizard||!['users','fields'].includes(key))return;
    wizard.openReviews??={};
    wizard.openReviews[key]=!wizard.openReviews[key];
    wizardModal();
  }
  function toggleWizardStepGuide(){
    if(!wizard)return;
    wizard.showStepGuide=!wizard.showStepGuide;
    const list=document.getElementById('cn-wizard-step-list');
    const trigger=document.getElementById('cn-wizard-step-trigger');
    if(list)list.hidden=!wizard.showStepGuide;
    trigger?.setAttribute?.('aria-expanded',String(wizard.showStepGuide));
  }
  function previous(){
    if(!wizard||wizard.step===0)return;
    if(wizardSteps(wizard)[wizard.step]==='Sync Scenario'&&conditionPending(wizard))return;
    wizard.step--;
    wizard.showStepGuide=false;
    wizardModal();
  }
  function wizardModal(){const x=items.find(x=>x.id===wizard.id),steps=wizardSteps(x),current=steps[wizard.step],cap=capability(x);let content='';
    if(current==='Authorize')content=`<p class="cn-authorize-purpose">${E(x.description)}</p><form id="cn-connect-form" onsubmit="event.preventDefault();SproutsConnectors.next()">${M.levels(x).length>1?compactSelect('cn-wizard-level','Connection level',wizard.level,'SproutsConnectors.wizardChoice(event,"level")'):`<div class="cn-review-line"><span>Level</span><strong>${E(wizard.level)}${wizard.level==='Organization'?' · shared with your team':' · only you'}</strong></div>`}${x.method!=='OAuth 2.0'&&advanced(x)?U.field('url','Workspace URL',wizard.url||'',{placeholder:'https://your-workspace.example.com'}):''}${x.method!=='OAuth 2.0'&&cap.scopeLabel&&!['gmail','calendar'].includes(x.id)?U.field('resource',cap.scopeLabel,wizard.resource||'',{placeholder:cap.scopePlaceholder,help:'You can choose this after connecting.'}):''}${x.method==='API key'?`${U.field('credential','API key','',{type:'password',placeholder:'Enter API key',help:'Your key is masked here.'}).replace('name="credential"','name="credential" oninput="SproutsConnectors.resetKeyTest()"')}<button type="button" class="btn ghost sm" onclick="SproutsConnectors.testKey()">${I('check','ic sm')} Test connection</button><p id="cn-key-result" role="status" class="s04-subtitle">${wizard.credentialTested?'Key format accepted':''}</p>`:''}</form><section class="cn-auth-guidance" aria-labelledby="cn-auth-guidance-title"><div class="cn-auth-guidance-main"><span class="ag-colored-glyph cn-object-icon" data-tone="blue" aria-hidden="true">${I('lock','ic sm')}</span><div><h3 id="cn-auth-guidance-title">${x.method==='OAuth 2.0'?'Authorize access':'Review your access'}</h3><p>${x.method==='OAuth 2.0'?`Sign in to ${E(providerName(x))}, then choose which actions Sprouts can use.`:'Review access and data preferences before activating this connection.'}</p></div></div></section>`;
    if(current==='Permissions')content=`<p class="s04-subtitle">Choose how Savant and workflows can use ${E(x.name)}.</p>${permissionGuide()}${permissionRows(x,wizard.permissions,'SproutsConnectors.wizardPermission')}${permissionImpact(x,wizard.permissions)}`;
    if(current==='Sync Scenario')content=syncScenarioPanel(wizard,true);
    if(current==='Field Mapping')content=wizardReviewDisclosure(
      'fields','Review field mappings',wizard.fieldMappingsEdited?'Review your changes.':'Review how fields sync or continue with the defaults.',
      ()=>fieldMappingPanel(wizard,true));
    if(current==='User Mapping')content=wizardReviewDisclosure(
      'users','Review user mappings','Match record owners across Sprouts and '+x.name+'.',
      ()=>userMappingContent(wizard,true));
    if(current==='Historical data')content=historicalFields(wizard.historical,'SproutsConnectors.wizardHistory');
    if(current==='Destination')content=`${hasScenario(x)?wizardDirectionSummary(wizard):directionFields(x,wizard.direction,'SproutsConnectors.wizardDirection')}${M.destinations(x).length>1?destinationFields(wizard,'SproutsConnectors.wizardChoice',x):''}`;
    if(current==='Review'){
      const summary=[['Data',wizard.objects.join(', ')]];
      if(hasScenario(x))summary.push(['Sync mode',wizard.syncScenario.mode],['Historic data',wizard.syncScenario.inbound&&wizard.syncScenario.historic?wizard.syncScenario.months:'No']);
      else summary.push(['Sync direction',syncDirection(x,wizard.direction)]);
      if(!advanced(x))summary.push(['Access',Object.values(wizard.permissions).filter(v=>v!=='Blocked').length+' actions allowed']);
      if(wizard.syncScenario?.outbound&&wizard.syncScenario.newPersonRecordType)summary.push(['New people',wizard.syncScenario.newPersonRecordType]);
      content=`<div class="cn-review-line"><span>Connection level</span><strong>${E(wizard.level)}</strong></div>${x.method==='OAuth 2.0'?`<div class="cn-review-line"><span>Connected account</span><strong>${E(wizard.account)}</strong></div>`:''}${hasScenario(x)?wizardDirectionSummary(wizard):''}<div class="cn-summary">${summary.map(([k,v])=>`<div><small>${E(k)}</small><strong>${E(v)}</strong></div>`).join('')}</div><p class="s04-subtitle">You can review the connection and its sync history from Manage.</p>`;
    }
    const progress=`<div class="cn-wizard-progress">
      <div><strong>${E(current)}</strong><div class="cn-wizard-progress-actions"><span>Step ${wizard.step+1} of ${steps.length}</span>
        <button type="button" class="btn ghost sm cn-wizard-step-trigger" id="cn-wizard-step-trigger" aria-expanded="${!!wizard.showStepGuide}" aria-controls="cn-wizard-step-list" onclick="SproutsConnectors.toggleWizardStepGuide()">Setup steps ${I('chevD','ic xs')}</button>
      </div></div>
      <div class="cn-progress-track" aria-label="${E(current)} — step ${wizard.step+1} of ${steps.length}" role="progressbar" aria-valuenow="${wizard.step+1}" aria-valuemin="1" aria-valuemax="${steps.length}">${steps.map((_,i)=>`<span class="${i<=wizard.step?'on':''}"></span>`).join('')}</div>
    </div>`;
    const pristineMapping=current==='Field Mapping'&&!wizard.fieldMappingsEdited;
    const scenarioIssue=current==='Sync Scenario'?scenarioValidation(wizard).errors[0]:'';
    const nextHint=scenarioIssue
      ? '<div class="cn-wizard-next-hint" role="status">'+E(scenarioIssue)+'</div>'
      : '';
    let proceed=button(current==='Review'?'Activate connection':'Continue',current==='Review'?'SproutsConnectors.finish()':'SproutsConnectors.next()',current==='Review'?'check':'arrowR',true);
    if(current==='Authorize'&&x.method==='OAuth 2.0')proceed=`<button class="btn primary sm" type="button" onclick="SproutsConnectors.next()">${E('Continue with '+providerName(x))}${I('arrowR','ic sm')}</button>`;
    if(current==='Field Mapping')proceed=`<button class="btn primary sm" type="button" onclick="SproutsConnectors.next()">${I('arrowR','ic sm')}<span id="cn-field-continue-label">${pristineMapping?'Continue with defaults':'Continue'}</span></button>`;
    U.modal({viewKey:'wizard:'+current,title:(x.connected?'Reconnect ':'Connect ')+x.name,copy:x.category,leading:logo(x),wide:hasScenario(x)||teamMappings(wizard),body:`<div class="cn-wizard-shell">${progress}${wizardStepGuide(steps)}<div class="cn-wizard-content">${content}<p class="s04-error" id="cn-wizard-error" role="alert"></p></div></div>`,dismiss:dismissFlow,footer:`${button(wizard.step?'Back':'Cancel',wizard.step?'SproutsConnectors.previous()':'S04UI.close()',wizard.step?'arrowL':'')}<span class="sp"></span>${nextHint}${proceed}`});
  }
  function readAuthForm(){const form=document.getElementById('cn-connect-form');if(!form?.reportValidity())return false;if(form.elements.account)wizard.account=form.elements.account.value.trim();if(form.elements.resource)wizard.resource=form.elements.resource.value.trim();if(form.elements.url){wizard.url=form.elements.url.value.trim();if(wizard.url&&!S04Model.domain(wizard.url)){wizardError('Enter a valid workspace URL or leave it blank.');return false;}}return true;}
  function wizardError(message){const el=document.getElementById('cn-wizard-error');if(el)el.textContent=message;}
  function testKey(){if(!readAuthForm())return;const value=document.getElementById('cn-connect-form').elements.credential.value.trim();wizard.credentialTested=value.length>=8;document.getElementById('cn-key-result').textContent=wizard.credentialTested?'Key format accepted':'Enter at least 8 characters before testing.';}
  function next(){
    if(!wizard)return;
    const x=items.find(x=>x.id===wizard.id),current=wizardSteps(x)[wizard.step];
    if(current==='Authorize'){
      if(!readAuthForm())return;
      if(x.method==='API key'&&!wizard.credentialTested){wizardError('Test the API key before continuing.');return;}
      if(x.method==='OAuth 2.0')return providerAuthorization();
      wizard.authorized=true;
    }
    if(current==='Sync Scenario'){
      const editing=conditionContext?.target===wizard?conditionContext:null;
      const finishingConditions=wizard.id==='salesforce'&&editing;
      if(finishingConditions){
        if(!validateConditionValues(editing))return;
        if(conditionChanged(editing))commitConditions(editing);
        conditionContext=null;
      }else if(wizard.id!=='salesforce'&&conditionPending(wizard))return;
      const result=scenarioValidation(wizard);
      if(!result.valid){
        if(finishingConditions)renderScenario(wizard);
        const selector=result.directionError?'.cn-scenario-directions [role="checkbox"]'
          :result.objectError?'.cn-scenario-records-trigger'
          :'.cn-scenario-person-choice [role="radio"][tabindex="0"]';
        const target=document.querySelector(`.cn-dialog ${selector}`);
        target?.scrollIntoView?.({block:'center'});
        target?.focus?.({preventScroll:true});
        return;
      }
      applyScenario(wizard);
    }
    if(current==='Field Mapping'){
      const error=fieldEditor?.validate(wizard);
      if(error){
        if(!wizard.openReviews?.fields){
          wizard.openReviews??={};
          wizard.openReviews.fields=true;
          wizardModal();
        }
        wizardError(error);
        document.getElementById('cn-wizard-error')?.scrollIntoView?.({block:'nearest'});
        return;
      }
    }
    wizard.showStepGuide=false;
    wizard.step++;
    wizardModal();
  }
  let authAttempt=0;
  function dismissFlow(){
    const restoreFields=wizard?.id==='salesforce'&&wizard.id===detail&&detailTab==='mapping'&&S.module==='sources';
    authAttempt++;
    leaveProviderPage();
    const origin=context?.originModule;
    wizard=null;
    context=null;
    if(origin&&S.module!==origin)goModule(origin);
    else if(restoreFields)renderDetail();
  }
  const providerName=x=>['gmail','calendar'].includes(x.id)?'Google':x.name;
  const authProviderName=x=>['gmail','calendar','sheets'].includes(x.id)?'Google':['outlook','dynamics'].includes(x.id)?'Microsoft':providerName(x);
  const providerLogo=x=>['gmail','calendar','sheets'].includes(x.id)?'<span class="cn-logo" aria-hidden="true"><img src="assets/settings/providers/google.png" alt=""></span>':logo(x);
  let providerStage='signin',providerReturnUrl='';
  if(typeof location!=='undefined'&&location.hash?.startsWith('#connectors-')&&typeof history!=='undefined')history.replaceState(null,'',location.pathname+location.search);
  function providerPage(x,consent){
    const provider=authProviderName(x),overlays=document.getElementById('overlays');
    if(!overlays)return;
    const account=E(wizard.account),brand=providerLogo(x),title=consent?'Review access to '+provider:'Sign in to '+provider;
    const accountLabel=provider==='Google'?'Google Account':provider==='Microsoft'?'Microsoft account':provider+' account';
    const body=consent?`<div class="cn-provider-request"><h1 id="cn-provider-page-title">Review access to ${E(provider)}</h1><p>Sprouts would like to connect to your ${E(provider)} account. ${E(x.description)}</p><div class="cn-provider-account-line"><span><small>${E(accountLabel)}</small><strong>${account}</strong></span></div><div class="cn-provider-scope"><strong>Access requested</strong><p>Use the connected data and actions you choose in Sprouts.</p></div></div>`:`<div class="cn-provider-signin"><h1 id="cn-provider-page-title">${E(title)}</h1><p>Continue with your ${E(provider)} account to connect it to Sprouts.</p><label class="field cn-provider-account-input"><span class="lbl">${E(accountLabel)}</span><input id="cn-provider-account" type="email" autocomplete="email" required value="${account}" aria-describedby="cn-provider-account-help"></label><p id="cn-provider-account-help" class="cn-provider-account-help">Choose the account to connect.</p><p id="cn-provider-account-error" class="s04-error" role="alert"></p></div>`;
    const previewNote=`<p class="cn-provider-prototype-note">Prototype preview · The real ${E(provider)} ${consent?'authorization':'sign-in'} page will appear here when the integration is enabled.</p>`;
    overlays.innerHTML=`<main class="cn-provider-page" data-cn-provider="${E(x.id)}" data-cn-stage="${consent?'consent':'signin'}"><header class="cn-provider-topbar"><button type="button" class="btn ghost sm" onclick="SproutsConnectors.authCancel()">${I('arrowL','ic sm')} Back to Sprouts</button><span>${E(provider)}</span></header><section class="cn-provider-card" aria-labelledby="cn-provider-page-title"><div class="cn-provider-card-body"><div class="cn-provider-brand">${brand}<span>${E(provider)}</span></div>${body}${previewNote}</div><footer class="cn-provider-footer"><button type="button" class="btn ghost sm" onclick="SproutsConnectors.authOutcome('denied')">${consent?'Decline access':'Cancel'}</button><button type="button" class="btn primary sm" onclick="${consent?'SproutsConnectors.authApprove()':'SproutsConnectors.authSignIn()'}">${consent?'Approve access':'Continue'}${I('arrowR','ic sm')}</button></footer></section><p class="cn-provider-help"><button type="button" onclick="SproutsConnectors.authIssue()">Trouble signing in?</button></p></main>`;
    const app=document.getElementById('app');if(app)app.inert=true;
    requestAnimationFrame(()=>overlays.querySelector?.('.cn-provider-footer .btn.primary')?.focus({preventScroll:true}));
  }
  function leaveProviderPage(){
    const overlays=document.getElementById('overlays');if(overlays?.querySelector?.('.cn-provider-page')||overlays?.innerHTML?.includes('cn-provider-page'))overlays.innerHTML='';
    const app=document.getElementById('app');if(app)app.inert=false;
    if(providerReturnUrl&&typeof history!=='undefined')history.replaceState(null,'',providerReturnUrl);
    providerReturnUrl='';
  }
  function providerAuthorization(stage='signin'){
    const x=items.find(x=>x.id===wizard.id),attempt=++authAttempt;
    providerStage=stage;
    if(typeof setTimeout==='function')setTimeout(()=>{if(attempt===authAttempt&&wizard?.id===x.id&&!wizard.authorized)authOutcome('timeout');},120000);
    const consent=stage==='consent';
    if(!providerReturnUrl&&typeof location!=='undefined')providerReturnUrl=(location.href||'').replace(/#connectors-[^#]*$/,'');
    if(typeof history!=='undefined')history[consent?'replaceState':'pushState']({connectorProvider:x.id},'',`#connectors-${x.id}-${stage}`);
    providerPage(x,consent);
  }
  function authSignIn(){if(!wizard||providerStage!=='signin')return;const input=document.getElementById('cn-provider-account');if(input?.reportValidity&&!input.reportValidity())return;const account=String(input?.value||wizard.account||'').trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account)){const error=document.getElementById('cn-provider-account-error');if(error)error.textContent='Enter an account email to continue.';input?.focus?.();return;}wizard.account=account;providerAuthorization('consent');}
  function authApprove(){if(!wizard||providerStage!=='consent')return;authAttempt++;leaveProviderPage();wizard.authorized=true;if(['gmail','calendar'].includes(wizard.id))wizard.resource=wizard.id==='gmail'?wizard.account:'Primary calendar';wizard.step++;wizardModal();}
  function authCancel(reason='cancelled'){authAttempt++;leaveProviderPage();wizardModal();wizardError({denied:'Access was declined. You can try again when you are ready.',failed:'Sign-in failed. Check the account and try again.',timeout:'Sign-in session expired. Try again to continue.',cancelled:'Authorization was cancelled. Continue with your provider when you are ready.'}[reason]||'Authorization was cancelled. Continue with your provider when you are ready.');}
  let signInHelpEmail='';
  function authIssue(){
    const x=items.find(item=>item.id===wizard?.id);
    if(!x)return;
    if(x.id!=='salesforce'){authOutcome('failed');return;}
    signInHelpEmail=document.getElementById('cn-provider-account')?.value??wizard.account;
    authAttempt++;
    leaveProviderPage();
    U.modal({
      frame:'salesforce-signin-help',title:'Having trouble signing in to Salesforce?',leading:logo(x),
      dismiss:()=>resumeSalesforceSignIn(false,true),
      body:`<div class="cn-signin-help">
        <ul>
          <li>Confirm you’re signing in to the right Salesforce org, production or sandbox.</li>
          <li>Check that your Salesforce edition includes API access.</li>
          <li>Ask your Salesforce admin to check your API permissions and access to the records Sprouts syncs.</li>
          <li>If your browser blocked the sign-in window, allow pop-ups and try again.</li>
        </ul>
        <a class="cn-signin-help-link" href="https://help.salesforce.com/s/articleView?id=000212767&amp;language=en_US&amp;type=1" target="_blank" rel="noopener noreferrer">Read Salesforce sign-in help ${I('external','ic xs')}</a>
      </div>`,
      footer:`${button('Use a different Salesforce account','SproutsConnectors.resumeSalesforceSignIn(true)')}<span class="sp"></span>${button('Try again','SproutsConnectors.resumeSalesforceSignIn(false)','refresh',true)}`
    });
  }
  function resumeSalesforceSignIn(differentAccount,restoreHelpFocus=false){
    if(wizard?.id!=='salesforce')return;
    providerAuthorization();
    const account=document.getElementById('cn-provider-account');
    if(account)account.value=differentAccount?'':signInHelpEmail;
    if(differentAccount||restoreHelpFocus)requestAnimationFrame(()=>{
      const focusTarget=differentAccount?account:document.querySelector('.cn-provider-help button');
      focusTarget?.focus({preventScroll:true});
    });
  }
  function authOutcome(kind){authAttempt++;leaveProviderPage();const x=items.find(x=>x.id===wizard.id),states={denied:['Access was declined','No connection was created. You can try again and approve access.'],failed:['Could not sign in','Check the account and try signing in again.'],timeout:['Sign-in session expired','Your settings are saved. Start sign-in again to continue.']},[title,copy]=states[kind]||states.failed;U.modal({frame:'provider-auth',dismiss:dismissFlow,title,copy:x.name,leading:logo(x),body:`<div class="cn-auth-error"><p>${E(copy)}</p></div>`,footer:`${button('Back',`SproutsConnectors.authCancel('${kind}')`)}<span class="sp"></span>${button('Try again','SproutsConnectors.providerAuthorization()','refresh',true)}`});}
  if(typeof window.addEventListener==='function')window.addEventListener('popstate',()=>{if(document.querySelector('.cn-provider-page')&&wizard)authCancel();});
  document.addEventListener('keydown',event=>{const page=document.querySelector('.cn-provider-page');if(!page)return;if(event.key==='Escape'){event.preventDefault();authCancel();return;}if(event.key!=='Tab')return;const controls=[...page.querySelectorAll('button')].filter(button=>!button.disabled&&button.getClientRects().length);if(!controls.length)return;const first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}},true);
  function finish(){if(!wizard)return;const x=items.find(x=>x.id===wizard.id);if(!guard(wizard)||!wizard.authorized||wizardSteps(x)[wizard.step]!=='Review'){wizardError('Complete authorization and review before activating.');return;}const error=(hasScenario(x)?scenarioValidation(wizard).errors[0]:'')||(teamMappings(wizard)?fieldEditor?.validate(wizard):'')||M.historicalError(wizard.historical);if(error){wizardError(error);return;}if(teamMappings(wizard)&&fieldEditor)Object.assign(wizard,fieldEditor.legacy(wizard));if(wizard.id==='salesforce')salesforceOwnerState(wizard);const savedWizard=structuredClone(wizard);for(const k of configKeys)if(savedWizard[k]!==undefined)x[k]=structuredClone(savedWizard[k]);x.connected=true;x.status='healthy';x.automaticPaused=false;x.connectedBy='Dharam Chauhan';x.connectedOn=new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});x.disconnectedOn=null;if(x.historical.range==='None')x.historical.status='Not requested';log(x,'Connection activated',x.objects.join(', ')+' enabled.');persist();wizard=null;if(context){context.callback?.(structuredClone(x));success(x,true);}else{manage(x.id);success(x,false);}if(x.historical.status==='In progress'||x.syncScenario?.mode!=='Manual'&&(x.destination!=='Do not store data'||!recordConnection(x)))sync(x.id);}
  function success(x,inline){
    if(inline&&context?.originModule==='get-started'){
      returnContext();
      goModule('sources');
      manage(x.id);
      toast(x.name+' is connected');
      return;
    }
    U.modal({dismiss:dismissFlow,title:x.name+' is connected',copy:x.level==='Organization'?'Available to your team’s allowed workflows.':'Ready for your personal workflows.',icon:'check',body:`<div class="cn-success">${logo(x)}${chip('Active','hi')}<p>${inline?'Your current work is preserved. Continue where you left off.':advanced(x)?'Review your sync scenario, mapping and connection activity.':'Review permissions and connection activity.'}</p></div>`,footer:`${inline?'':button('View sync log',"S04UI.close();SproutsConnectors.tab('logs')",'clock')}<span class="sp"></span>${button(inline?'Return to '+(context?.label||'your work'):'View connection',inline?'SproutsConnectors.returnContext()':'S04UI.close()','arrowR',true)}`});}
  const salesforceSproutsUsers = [
    {id:'dharam', name:'Dharam Chauhan', email:'dharam@example.com'},
    {id:'kartikay', name:'Kartikay D.', email:'kartikay@example.com'},
    {id:'rhea', name:'Rhea M.', email:'rhea@example.com'}
  ];
  const salesforceUserEmails = ['alex.morgan@example.com','jordan.lee@example.com','sam.taylor@example.com'];
  const salesforceUnassigned = 'Keep unassigned';
  const ownerEmailKey = value => value.trim().toLowerCase();
  let ownerView = null;
  const salesforceOwnerId = (name,view=ownerView) => `cn-sf-owner-${view?.inWizard?'wizard-':''}${name}`;

  function salesforceOwnerState(target){
    const prior=target.salesforceOwnerMapping;
    if(prior?.version===2)return prior;

    // Older previews saved separate maps. Carry over only reciprocal pairs
    // that can be identified without choosing between conflicting assignments.
    const candidates=new Map(), providerOwners=new Map(), review={}, unavailable=[];
    function addPair(id,provider){
      const key=ownerEmailKey(provider);
      if(!candidates.has(id))candidates.set(id,new Set());
      if(!providerOwners.has(key))providerOwners.set(key,new Set());
      candidates.get(id).add(key);
      providerOwners.get(key).add(id);
    }
    const oldOutbound=prior?.assignments||(target.connected?{dharam:salesforceUserEmails[0]}:{});
    for(const [id,provider] of Object.entries(oldOutbound)){
      if(typeof provider!=='string'||!provider.trim())continue;
      if(salesforceSproutsUsers.some(user=>user.id===id))addPair(id,provider);
      else unavailable.push(provider);
    }
    for(const [provider,localName] of Object.entries(target.userMapping||{})){
      if(provider==='Unassigned owner'||!localName||localName===salesforceUnassigned)continue;
      const user=salesforceSproutsUsers.find(person=>person.name===localName);
      if(user&&!provider.includes('@')&&provider===localName)continue; // Unchanged demo identities.
      if(!user)unavailable.push(provider);
      else if(provider.includes('@'))addPair(user.id,provider);
      else (review[user.id]||=[]).push(provider);
    }
    const assignments={};
    for(const [id,providers] of candidates){
      const [provider]=providers;
      if(providers.size===1&&providerOwners.get(provider).size===1&&!review[id])assignments[id]=provider;
      else review[id]=[...new Set([...(review[id]||[]),...providers])];
    }
    target.salesforceOwnerMapping={
      version:2, assignments, review, unavailable,
      knownProviders:[...providerOwners.keys()],
      refreshedAt:prior?.refreshedAt||null
    };
    return target.salesforceOwnerMapping;
  }

  function salesforceOwnerRows(){
    const state=ownerView.edits||salesforceOwnerState(ownerView.target);
    return salesforceSproutsUsers.map(user=>({
      ...user,value:state.assignments[user.id]||'',review:state.review[user.id]||[]
    }));
  }

  function salesforceOwnerRowsMarkup(rows){
    const editing=ownerView.inWizard||!!ownerView.edits;
    const filter=ownerView.query.trim().toLowerCase();
    const visible=rows.filter(({name,email,value,review})=>[name,email,value,...review].some(part=>part.toLowerCase().includes(filter)));
    if(!visible.length)return '<div class="cn-sf-owner-empty" role="row"><span role="cell" aria-colspan="3">No users match your search.</span></div>';
    return visible.map(({id,name,email,value,review})=>{
      const selectId=salesforceOwnerId(id);
      let control=`<span class="cn-owner-choice">${value?ownerAvatar(value):''}<span title="${E(value)}">${E(value||'Unassigned')}</span></span>`;
      if(editing){
        const select=(value?ownerSelect:compactSelect)(selectId,'Salesforce user for '+name,value||'Choose a Salesforce user',`SproutsConnectors.chooseSalesforceOwner(event,'${id}')`);
        control=value?`<div class="cn-mapping-choice">${select}<button class="btn ghost sm cn-mapping-clear" type="button" aria-label="Clear Salesforce mapping for ${E(name)}" title="Clear mapping" onclick="SproutsConnectors.clearSalesforceOwner('${id}')">${I('x','ic xs')}</button></div>`:select;
      }
      return `<div class="cn-sf-owner-row" data-cn-key="owner-${id}" role="row">
        <div class="cn-user-identity" role="cell">${ownerAvatar(name)}<span><strong>${E(name)}</strong><small title="${E(email)}">${E(email)}</small></span></div>
        <div class="cn-sf-owner-target" role="cell"><span class="cn-sf-owner-mobile-label">Salesforce user</span>${control}${review.length?`<small class="cn-sf-owner-review">Previously mapped to ${E(review.join(', '))}</small>`:''}</div>
        <div class="cn-sf-owner-status" role="cell">${chip(value?'Mapped':review.length?'Review needed':'Not mapped',value?'hi':review.length?'md':'')}</div>
      </div>`;
    }).join('');
  }

  function salesforceOwnerCoverage(rows){
    const mapped=rows.filter(row=>row.value).length;
    return `${mapped} of ${rows.length} users mapped`;
  }

  function salesforceOwnerHasChanges(){
    if(!ownerView?.edits)return false;
    const {target,edits}=ownerView,state=salesforceOwnerState(target);
    return JSON.stringify([state.assignments,state.review])!==JSON.stringify([edits.assignments,edits.review]);
  }

  function salesforceUserMapping(target,inWizard){
    if(ownerView?.target!==target)ownerView={target,inWizard,query:'',edits:null,refreshing:false,notice:''};
    const {edits,refreshing,notice,query}=ownerView;
    const state=salesforceOwnerState(target);
    const rows=salesforceOwnerRows();
    const canManage=inWizard||editable(target)&&target.connected;
    const copy='Used for record owners in both directions.';
    const body=`<div class="cn-sf-owner-map">${inWizard?`<p class="s04-subtitle cn-owner-guide">${E(copy)}</p>`:''}
      <div class="cn-sf-owner-toolbar">
        <div class="cn-sf-owner-summary"><strong id="${salesforceOwnerId('coverage')}" aria-live="polite">${E(salesforceOwnerCoverage(rows))}</strong>${state.refreshedAt?`<small>Users refreshed ${E(timestamp(state.refreshedAt))}</small>`:''}</div>
        <div class="cn-sf-owner-actions">
          <label class="cn-sf-owner-search psearch">${I('search','ic sm')}<input id="${salesforceOwnerId('search')}" type="search" aria-label="Search users" placeholder="Search users" value="${E(query)}" oninput="SproutsConnectors.searchSalesforceOwners(this.value)"></label>
          ${canManage?`<button id="${salesforceOwnerId('refresh')}" type="button" class="btn ghost sm cn-sync-action ${refreshing?'is-syncing':''}" aria-busy="${refreshing}" ${refreshing?'disabled':''} onclick="SproutsConnectors.refreshSalesforceOwners(event)">${I('refresh','ic sm')}${refreshing?'Refreshing…':'Refresh users'}</button>`:''}
          ${canManage&&!inWizard&&!edits?`<button id="cn-sf-owner-manage" type="button" class="btn ghost sm" onclick="SproutsConnectors.manageSalesforceOwners(event)">${I('settings','ic sm')}Manage mappings</button>`:''}
        </div>
      </div>
      ${state.unavailable.length?`<p class="s04-note cn-sf-owner-unavailable">Some previous assignments reference unavailable users. Records for those users follow the default owner rule.</p>`:''}
      <div class="cn-sf-owner-table" role="table" aria-label="User mappings">
        <div class="cn-sf-owner-head" role="row"><span role="columnheader">Sprouts user</span><span role="columnheader">Salesforce user</span><span role="columnheader">Status</span></div>
        <div id="${salesforceOwnerId('rows')}" role="rowgroup">${salesforceOwnerRowsMarkup(rows)}</div>
      </div>
      <span class="cn-sf-owner-announcement" role="status">${E(notice)}</span>
      ${edits?`<div class="cn-savebar"><span id="cn-sf-owner-edit-status">${salesforceOwnerHasChanges()?'Unsaved changes':'Edit user mappings'}</span><button class="btn ghost sm" type="button" onclick="SproutsConnectors.cancelSalesforceOwners(event)">Cancel</button><button class="btn primary sm" id="cn-sf-owner-save" type="button" ${salesforceOwnerHasChanges()?'':'disabled'} onclick="SproutsConnectors.saveSalesforceOwners(event)">Save mappings</button></div>`:''}
    </div>`;
    return inWizard?body:panel('User mapping',copy,body);
  }

  function rerenderSalesforceOwners(focusId,restoreFocus=false){
    if(!ownerView)return;
    if(ownerView.inWizard)wizardModal();
    else renderDetail();
    if(restoreFocus&&focusId)requestAnimationFrame(()=>document.getElementById(focusId)?.focus({preventScroll:true}));
  }

  function searchSalesforceOwners(value){
    const rows=document.getElementById(salesforceOwnerId('rows'));
    if(!ownerView||!rows)return;
    ownerView.query=String(value);
    rows.innerHTML=salesforceOwnerRowsMarkup(salesforceOwnerRows());
  }

  function manageSalesforceOwners(event){
    const target=ownerView?.target;
    if(!target?.connected||!editable(target)||ownerView.inWizard)return;
    const {assignments,review}=salesforceOwnerState(target);
    ownerView.edits=structuredClone({assignments,review});
    rerenderSalesforceOwners();
    if(event?.detail===0)requestAnimationFrame(()=>
      (document.querySelector('#cn-sf-owner-rows .s04-select-compact')||document.getElementById('cn-sf-owner-search'))?.focus({preventScroll:true})
    );
  }

  function cancelSalesforceOwners(event){
    if(!ownerView?.edits)return;
    ownerView.edits=null;
    rerenderSalesforceOwners('cn-sf-owner-manage',event?.detail===0);
  }

  function saveSalesforceOwners(event){
    const target=ownerView?.target, committed=items.find(item=>item.id===target?.id);
    if(!committed?.connected||!editable(committed)||!salesforceOwnerHasChanges())return;
    const {edits}=ownerView;
    Object.assign(salesforceOwnerState(target),structuredClone(edits));
    Object.assign(salesforceOwnerState(committed),structuredClone(edits));
    ownerView.edits=null;
    log(committed,'User mappings updated','Saved Salesforce owner assignments.');
    persist();
    rerenderSalesforceOwners('cn-sf-owner-manage',event?.detail===0);
    toast('User mappings saved.');
  }

  function refreshSalesforceOwners(event){
    const active=ownerView;
    if(!active||active.refreshing||!active.inWizard&&(!active.target.connected||!editable(active.target)))return;
    active.refreshing=true;
    active.notice='Refreshing users.';
    rerenderSalesforceOwners();
    setTimeout(()=>{
      if(active.inWizard&&wizard!==active.target)return;
      const refreshedAt=new Date().toISOString(), target=active.target;
      salesforceOwnerState(target).refreshedAt=refreshedAt;
      const committed=items.find(item=>item.id===target.id);
      if(!active.inWizard&&committed?.connected&&editable(committed)){
        salesforceOwnerState(committed).refreshedAt=refreshedAt;
        persist();
      }
      active.refreshing=false;
      active.notice='User list refreshed.';
      if(ownerView===active&&document.getElementById(salesforceOwnerId('rows',active))){
        const refreshId=salesforceOwnerId('refresh',active);
        const restoreTrigger=event?.detail===0&&(!document.activeElement?.id||document.activeElement.id===refreshId);
        rerenderSalesforceOwners(refreshId,restoreTrigger);
      }
    },550);
  }

  function salesforceOwnerEdit(){
    const active=ownerView;
    if(!active||!editable(active.target))return null;
    return active.inWizard?salesforceOwnerState(active.target):active.edits;
  }

  function chooseSalesforceOwner(event,id){
    const active=ownerView,edit=salesforceOwnerEdit();
    if(!edit)return;
    const row=salesforceOwnerRows().find(candidate=>candidate.id===id);
    if(!row)return;
    const state=salesforceOwnerState(active.target);
    const providerUsers=[...salesforceUserEmails,...state.knownProviders];
    if(state.refreshedAt)providerUsers.push('casey.reed@example.com');
    if(row.review.length)providerUsers.push(salesforceUnassigned);
    const options=[...new Set(providerUsers)];
    const owners=new Map(salesforceOwnerRows().filter(other=>other.id!==id&&other.value).map(other=>[other.value,other.name]));
    const details=Object.fromEntries(options.filter(option=>owners.has(option)).map(option=>[
      option,{disabled:true,description:'Mapped to '+owners.get(option)}
    ]));
    U.menu(event,options,row.value,value=>{
      if(ownerView!==active||salesforceOwnerEdit()!==edit)return;
      if(value===salesforceUnassigned){clearSalesforceOwner(id);return;}
      if(Object.entries(edit.assignments).some(([other,provider])=>other!==id&&provider===value))return;
      edit.assignments[id]=value;
      delete edit.review[id];
      rerenderSalesforceOwners();
    },true,Object.fromEntries(options.map(option=>[option,ownerAvatar(option)])),details);
  }

  function clearSalesforceOwner(id){
    const edit=salesforceOwnerEdit();
    if(!edit||!Object.hasOwn(edit.assignments,id)&&!Object.hasOwn(edit.review,id))return;
    delete edit.assignments[id];
    delete edit.review[id];
    rerenderSalesforceOwners(salesforceOwnerId(id),true);
  }

  function userMappingPanel(target,inWizard){
    const rows=Object.entries(target.userMapping).map(([name,value],i)=>`
      <div class="cn-setting cn-user-setting">
        <div class="cn-user-identity">${ownerAvatar(name)}<strong>${E(name)}</strong></div>
        <span class="cn-setting-value">${!inWizard&&!editable(target)?
          `<span class="cn-owner-choice">${ownerAvatar(value)}<span>${E(value)}</span></span>`:
          ownerSelect('cn-user-'+i,'Sprouts owner for '+name,value,`SproutsConnectors.userOwner(event,${i},${inWizard})`)}</span>
      </div>`).join('');
    const heading=inWizard?'':'User mapping';
    const copy='Match source owners to teammates in Sprouts.';
    const guide=inWizard?`<p class="s04-subtitle cn-owner-guide">${E(copy)}</p>`:'';
    const body=`<div class="cn-owner-grid"><div class="cn-owner-grid-head" aria-hidden="true"><span>${E(target.name)} owner</span><span>Sprouts owner</span></div>${rows}</div>`;
    return guide+(inWizard?body:panel(heading,copy,body)+configurationFooter(target));
  }
  function historicalFields(h,handler){return `<p class="s04-subtitle">Choose how far back to import. New updates continue while the backfill runs.</p><div class="cn-history-options" role="radiogroup" aria-label="Historical import range">${['None','Last 30 days','Last 6 months','Custom range'].map(value=>`<button class="cn-radio-row" role="radio" aria-checked="${h.range===value}" onclick="${handler}('${value}')"><span class="cn-radio ${h.range===value?'on':''}"></span><span><strong>${value}</strong><small>${value==='None'?'Start with new and updated records only.':value==='Custom range'?'Choose the dates that matter to your team.':'Import existing records from this period.'}</small></span></button>`).join('')}</div>${h.range==='Custom range'?`<div class="s04-form-grid"><label class="field"><span class="lbl">From</span><input type="date" value="${E(h.from)}" onchange="SproutsConnectors.historyDate('from',this.value)"></label><label class="field"><span class="lbl">To</span><input type="date" max="${new Date().toISOString().slice(0,10)}" value="${E(h.to)}" onchange="SproutsConnectors.historyDate('to',this.value)"></label></div>`:''}${h.range!=='None'?`<div class="s04-note">${I('clock','ic sm')}<span>Backfill runs in the background. Its progress and any failed records appear in the sync log.</span></div>`:''}`;}
  let historyDraft=null;
  function historyEdit(){const x=items.find(x=>x.id===detail);if(!guard(x))return;historyDraft=structuredClone(x.historical);historyModal();}
  function historyModal(){U.modal({frame:'history',title:'Historical data',copy:'Configure a background import of older records.',icon:'clock',body:historicalFields(historyDraft,'SproutsConnectors.setHistory')+'<p class="s04-error" id="cn-history-error" role="alert"></p>',footer:`${button('Cancel','S04UI.close()')}<span class="sp"></span>${button(historyDraft.range==='None'?'Save preference':'Start backfill','SproutsConnectors.saveHistory()','',true)}`});}
  function saveHistory(){const x=items.find(x=>x.id===detail);if(!guard(x))return;const error=M.historicalError(historyDraft);if(error){document.getElementById('cn-history-error').textContent=error;return;}x.historical={...historyDraft,status:historyDraft.range==='None'?'Not requested':'In progress'};persist();U.close();renderDetail();if(x.historical.range!=='None')sync(x.id);}
  let contactSyncDraft=[],accountSyncDraft=[];
  const outboundPolicy=(x,name)=>{const entity=x.syncScenario?.entities?.[name];return x.syncScenario?.outbound&&entity?.outbound?.enabled&&(entity.outbound.create||entity.outbound.update)?entity.outbound:null;};
  function conditionField(record,field){
    const names=String(record.name||'').trim().split(/\s+/),values={
      Name:record.name,Website:record.domain||record.website,Industry:record.industry,
      'Number of employees':record.empCount,Email:record.email,'First name':record.firstName||names[0],
      'Last name':record.lastName||names.slice(1).join(' '),'Account website':record.accountWebsite,
      Company:record.company,Status:record.status,Owner:record.owner
    };
    return Object.prototype.hasOwnProperty.call(values,field)?values[field]:record[field];
  }
  function matchesConditions(record,conditions=[]){return conditions.every(rule=>{
    const value=conditionField(record,rule.field),actual=String(value??'').trim().toLowerCase(),expected=String(rule.value??'').trim().toLowerCase();
    if(rule.operator==='is empty')return !actual;
    if(rule.operator==='is not empty')return !!actual;
    if(value===undefined||value===null)return false;
    if(rule.operator==='is not')return actual!==expected;
    if(rule.operator==='contains')return actual.includes(expected);
    return actual===expected;
  });}
  const manualTargets=()=>items.filter(x=>advanced(x)&&x.connected&&x.syncScenario?.outbound&&x.syncScenario.mode==='Manual'&&(outboundPolicy(x,'Contacts')||outboundPolicy(x,'Leads'))&&x.status!=='reconnect'&&x.status!=='attention'&&M.readiness(x,'write')!=='Blocked');
  const manualAccountTargets=()=>items.filter(x=>advanced(x)&&x.connected&&x.syncScenario?.outbound&&x.syncScenario.mode==='Manual'&&outboundPolicy(x,'Accounts')&&x.status!=='reconnect'&&x.status!=='attention'&&M.readiness(x,'write')!=='Blocked');
  function syncContacts(records){contactSyncDraft=records.filter(row=>row&&row.id&&row.name);const targets=manualTargets();if(!contactSyncDraft.length)return;if(!targets.length){toast('Connect a CRM with manual outbound sync to send these contacts.');return;}U.modal({title:'Sync to CRM',copy:contactSyncDraft.length===1?contactSyncDraft[0].name:contactSyncDraft.length+' contacts',icon:'refresh',body:`<p class="s04-subtitle">Choose a connected CRM for this sync.</p>${targets.map(x=>`<div class="cn-setting">${logo(x)}<div><strong>${E(x.name)}</strong><small>${E(x.account)}</small></div>${button('Choose',`SproutsConnectors.chooseContactSync('${x.id}')`,'chevR')}</div>`).join('')}`,footer:button('Cancel','S04UI.close()')});}
  function manualRun(x,entity,records,returnAction){
    const policy=outboundPolicy(x,entity);if(!policy)return;
    const matched=records.filter(record=>matchesConditions(record,policy.conditions)),skipped=records.length-matched.length;
    if(!matched.length){U.modal({title:'No records match',copy:x.name+' · '+entity,leading:logo(x),body:`<p class="s04-subtitle">The selected records do not match the ${E(entity)} conditions in Sync Scenario.</p>`,footer:button('Back',returnAction)});return;}
    const created=policy.create?matched.length:0,updated=policy.create?0:matched.length;
    const run={id:entity.toLowerCase()+'-'+Date.now(),timestamp:new Date().toISOString(),event:records.length===1?entity.slice(0,-1)+' sync':entity.slice(0,-1)+' list sync',actor:'Dharam Chauhan',direction:'Export',object:entity,records:matched.map(record=>({id:record.id,name:record.name})),fetched:records.length,created:0,updated:0,skipped,failed:0,status:'Running',trigger:'Manual',reason:skipped?skipped+' selected '+(skipped===1?'record did':'records did')+' not match the saved conditions.':''};
    x.logs.unshift(run);x.status='syncing';persist();U.close();toast('Syncing '+matched.length+' '+entity.toLowerCase()+' to '+x.name+'.');
    enqueueTask('Sync '+matched.length+' '+entity.toLowerCase()+' to '+x.name,async()=>{
      if(!x.connected||!x.logs.includes(run))return;
      run.created=created;run.updated=updated;run.status=skipped?'Partial':'Success';x.status='healthy';x.lastSync='Just now';
      persist();
      if(S.module==='sources'&&detail===x.id)renderDetail();
    },1800,[],{destination:{module:'sources',connector:x.id}});
  }
  function chooseContactSync(id,type){
    const x=manualTargets().find(item=>item.id===id);if(!x)return;
    const contact=outboundPolicy(x,'Contacts'),lead=outboundPolicy(x,'Leads');
    const configuredType=x.syncScenario.newPersonRecordType;
    if(!configuredType&&!type&&lead&&(contactSyncDraft.length===1||!contact)){
      U.modal({title:'Sync '+(contactSyncDraft.length===1?contactSyncDraft[0].name:contactSyncDraft.length+' contacts'),copy:'Choose the record type in '+x.name,leading:logo(x),body:`<div class="cn-sync-type-choice">${contact?button('Contact',`SproutsConnectors.chooseContactSync('${id}','Contact')`,'users'):''}${button('Lead',`SproutsConnectors.chooseContactSync('${id}','Lead')`,'user')}</div>`,footer:button('Back','SproutsConnectors.syncContactsDraft()')});return;
    }
    const entity=configuredType||(type==='Lead'?'Leads':'Contacts');if(!outboundPolicy(x,entity))return;
    manualRun(x,entity,[...contactSyncDraft],`SproutsConnectors.syncContactsDraft()`);
  }
  function syncAccounts(records){accountSyncDraft=records.filter(row=>row&&row.id&&row.name);const targets=manualAccountTargets();if(!accountSyncDraft.length)return;if(!targets.length){toast('Connect a CRM with manual outbound sync to send these accounts.');return;}U.modal({title:'Sync accounts to CRM',copy:accountSyncDraft.length+' '+(accountSyncDraft.length===1?'account':'accounts'),icon:'refresh',body:`<p class="s04-subtitle">Choose a connected CRM for this sync.</p>${targets.map(x=>`<div class="cn-setting">${logo(x)}<div><strong>${E(x.name)}</strong><small>${E(x.account)}</small></div>${button('Choose',`SproutsConnectors.chooseAccountSync('${x.id}')`,'chevR')}</div>`).join('')}`,footer:button('Cancel','S04UI.close()')});}
  function chooseAccountSync(id){const x=manualAccountTargets().find(item=>item.id===id);if(!x)return;manualRun(x,'Accounts',[...accountSyncDraft],'SproutsConnectors.syncAccountsDraft()');}
  function picker(options={}){context={label:options.label||'Savant',originModule:S.module,callback:options.onConnected,toggle:options.onToggle,enabled:new Set(options.selectedIds||[]),ids:options.ids||null};pickerQuery='';pickerCategory='All categories';pickerView='mine';if(context.label==='Savant')window.SavantHostUI?.focus?.();pickerModal();}
  function pickerModal(){
    const filters=categories.map(c=>`<button type="button" class="btn ghost sm ${pickerCategory===c?'on':''}" aria-pressed="${pickerCategory===c}" onclick="SproutsConnectors.pickerCategory('${c.replaceAll("'","\\'")}')">${coloredIcon(categoryIcons[c],categoryTones[c])}<span>${E(c==='All categories'?'All':c)}</span></button>`).join('');
    U.modal({dismiss:()=>{context=null;},frame:'picker',viewKey:'picker',title:'Connectors',copy:context?.label==='workflow'?'Choose tools for this workflow.':'Choose tools for this Savant conversation.',icon:'plug',body:`<div class="cn-picker-controls"><div class="seg cn-picker-tabs" role="tablist" aria-label="Inline connector views"><button role="tab" aria-selected="${pickerView==='mine'}" class="${pickerView==='mine'?'on':''}" onclick="SproutsConnectors.pickerView('mine')">Yours</button><button role="tab" aria-selected="${pickerView==='discover'}" class="${pickerView==='discover'?'on':''}" onclick="SproutsConnectors.pickerView('discover')">Discover</button></div><label class="psearch cn-picker-search">${I('search','ic sm')}<input aria-label="Search connector library" placeholder="Search tools" value="${E(pickerQuery)}" oninput="SproutsConnectors.pickerSearch(this.value)"></label><nav class="cn-picker-categories" aria-label="Filter connector categories">${filters}</nav></div><div id="cn-picker-results" class="cn-picker-results" role="region" aria-label="${pickerView==='mine'?'Your connected tools':'Discover connectors'}" tabindex="0"></div>`,footer:`<span class="sp"></span><button class="btn ghost sm" onclick="SproutsConnectors.exploreLibrary()">${exploreIcon}Explore library</button>`});
    pickerResults();
  }
  function pickerResults(reveal=false){
    const list=items.filter(x=>(!context?.ids||context.ids.includes(x.id))&&(pickerView==='mine'?x.connected:!x.connected)&&(pickerCategory==='All categories'||x.category===pickerCategory)&&(!pickerQuery||`${x.name} ${x.category} ${x.description}`.toLowerCase().includes(pickerQuery.toLowerCase())));
    const root=document.getElementById('cn-picker-results');if(!root)return;
    const firstConnection=pickerView==='mine'&&!pickerQuery&&pickerCategory==='All categories';
    const emptyTitle=pickerQuery?'No connectors match':firstConnection?'No connected tools here':'No tools in this category';
    const emptyCopy=pickerQuery?'Try another tool name or category.':firstConnection?`Connect a tool from Discover to use it with ${context?.label==='workflow'?'this workflow':'Savant'}.`:'Choose another category or clear the filter.';
    root.classList.toggle('is-empty',!list.length);
    paint(root,list.map(x=>{const ready=M.readiness(x),enabled=!!context?.enabled.has(x.id),issue=x.connected&&ready!=='Ready';return `<div class="cn-picker-row" data-cn-key="${x.id}">${logo(x)}<div><strong>${E(x.name)}</strong><small>${E(x.category)}${issue?' · '+E(x.syncIssue||ready):''}</small></div>${x.connected?`${issue?`${enabled?`<button type="button" class="cn-picker-switch" role="switch" aria-label="Disable ${E(x.name)} for ${context?.label==='workflow'?'this workflow':'Savant'}" aria-checked="true" onclick="SproutsConnectors.togglePickerConnector('${x.id}')"><span class="sw on" aria-hidden="true"></span></button>`:''}<div class="cn-picker-recovery">${button('Reconnect',`SproutsConnectors.connect('${x.id}',true)`,'refresh',false,!editable(x))}${button('View details',`SproutsConnectors.pickerIssue('${x.id}')`,'eye')}${button('Manage',`SproutsConnectors.pickerManage('${x.id}')`,'settings')}</div>`:`<button type="button" class="cn-picker-switch" role="switch" aria-label="${enabled?'Disable':'Enable'} ${E(x.name)} for ${context?.label==='workflow'?'this workflow':'Savant'}" aria-checked="${enabled}" onclick="SproutsConnectors.togglePickerConnector('${x.id}')"><span class="sw ${enabled?'on':''}" aria-hidden="true"></span></button>`}`:button('Connect',`SproutsConnectors.info('${x.id}')`,'plus')}</div>`;}).join('')||`<div class="s04-empty cn-picker-empty"><img class="cn-empty-illustration" src="assets/empty-states/connectors-no-results-v1.png" width="128" height="128" alt="" aria-hidden="true" decoding="async"><h4>${emptyTitle}</h4><p>${emptyCopy}</p>${firstConnection?button('Discover connectors',"SproutsConnectors.pickerView('discover')",'arrowR'):button('Clear filters','SproutsConnectors.pickerClear()','search')}</div>`);
    root.scrollTop=0;if(reveal)ConnectorMotion?.reveal(root);
  }
  function togglePickerConnector(id){const x=items.find(x=>x.id===id);if(!x?.connected||!context||!context.enabled.has(id)&&M.readiness(x)!=='Ready')return;const enabled=!context.enabled.has(id);if(enabled)context.enabled.add(id);else context.enabled.delete(id);if(context.toggle)context.toggle(structuredClone(x),enabled);else if(enabled)context.callback?.(structuredClone(x));pickerResults();requestAnimationFrame(()=>document.querySelector(`.cn-picker-row[data-cn-key="${id}"] .cn-picker-switch`)?.focus({preventScroll:true}));}
  function useConnector(id){togglePickerConnector(id);}
  function returnContext(){const origin=context?.originModule;U.close();context=null;if(origin&&S.module!==origin)goModule(origin);}
  function restoreCheckbox(name,inModal=false){requestAnimationFrame(()=>{const root=document.querySelector(inModal?'.s04-modal':'.cn-page');[...root?.querySelectorAll('[role="checkbox"]')||[]].find(x=>x.querySelector('strong')?.textContent===name)?.focus({preventScroll:true});});}
  function selectSetting(e,key,target,refresh){const x=items.find(x=>x.id===(target.id||detail)),cap=capability(x);U.menu(e,key==='direction'?cap.directions:cap.cadences,target[key],v=>{target[key]=v;refresh();});}
  function settingOptions(key,x){if(key==='level')return M.levels(x).filter(v=>v!=='Organization'||role==='admin');if(key==='matchKey')return ['Website domain','Company name'];return advanced(x)?[M.destination(x),'Do not store data']:M.destinations(x);}
  function tab(v){closePop();detailTab=['configuration','destinations','used'].includes(v)?hasScenario(items.find(x=>x.id===detail))?'scenario':'settings':v==='activity'?'logs':v;renderDetail(true);requestAnimationFrame(()=>document.querySelector('.cn-detail-tabs [aria-selected="true"]')?.focus({preventScroll:true}));}
  document.addEventListener('keydown',e=>{const radio=e.target.closest('.cn-history-options [role="radio"],.cn-direction-options [role="radio"]');if(!radio||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const list=[...radio.parentElement.querySelectorAll('[role="radio"]')],i=list.indexOf(radio),next=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+list.length)%list.length;const group=radio.closest('.cn-direction-options')?'.cn-direction-options':'.cn-history-options';list[next].click();requestAnimationFrame(()=>document.querySelector(group+' [aria-checked="true"]')?.focus());});
  document.addEventListener('keydown',e=>{const target=e.target.closest('.cn-v2 [role="tab"],.cn-map-tabs [role="tab"],.s04-modal [role="tab"]');if(!target||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const list=[...target.parentElement.querySelectorAll('[role="tab"]')],i=list.indexOf(target),next=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length;const name=list[next].textContent.trim();list[next].click();requestAnimationFrame(()=>[...document.querySelectorAll('.cn-v2 [role="tab"],.s04-modal [role="tab"]')].find(x=>x.textContent.trim()===name)?.focus());});
  return {render,manage,connect,info,next,finish,changeWizardScenario,sync,syncContacts,chooseContactSync,syncAccounts,chooseAccountSync,hasManualAccountSync(){return manualAccountTargets().length>0;},syncContactsDraft(){syncContacts(contactSyncDraft);},syncAccountsDraft(){syncAccounts(accountSyncDraft);},hasManualSync(){return manualTargets().length>0;},pause,disconnect,confirmDisconnect,permissions,savePermissions,saveConfig,editDirection,saveDirection,editDestination,saveDestination,runDetail,runRecords,goToFix,retryRun,exportLogs,historyEdit,saveHistory,testKey,providerAuthorization,authSignIn,authApprove,authCancel,authIssue,resumeSalesforceSignIn,authOutcome,toggleScenarioSection,toggleScenarioRecord,scenarioCondition,conditionSave,conditionAdd,conditionRemove,conditionValue,conditionSelect,conditionCancel,scenarioPersonType(type,keyboard=false){const target=wizard||draft;if(!target||!wizard&&!editable(target)||!closeScenarioCondition(target))return;const names=capability(target).supportedEntities||capability(target).objects;SyncScenario.choosePersonType(target.syncScenario,type,names);target.objects=scenarioObjects(target.syncScenario);wizard?wizardModal():renderDetail();if(keyboard)requestAnimationFrame(()=>document.querySelector('.cn-scenario-person-choice [role="radio"][aria-checked="true"]')?.focus({preventScroll:true}));},scenarioToggle(key,name,direction){const target=wizard||draft;if(!target||!wizard&&!editable(target))return;const changesActiveRow=conditionContext?.target===target
      &&(key===conditionContext.direction||(['entity','create','update'].includes(key)&&conditionFor(target,name,direction)));
      if(changesActiveRow){
        if(conditionPending(target))return;
        conditionContext=null;
      }const names=capability(target).supportedEntities||capability(target).objects;SyncScenario.transition(target.syncScenario,key,name,direction,names);target.objects=scenarioObjects(target.syncScenario);wizard?wizardModal():renderDetail();},scenarioSelect(e,key,name){const target=wizard||draft;if(!target||!wizard&&!editable(target))return;const s=target.syncScenario,options=key==='months'?SyncScenario.months:key==='mode'?['Automatic','Manual']:name==='Email'?['Task','Email message']:[s.activities[name]];U.menu(e,options,key==='activity'?s.activities[name]:s[key],v=>{if(key==='activity')s.activities[name]=v;else {s[key]=v;if(key==='months')s.historicRangeChanged=true;}wizard?wizardModal():renderDetail();});},centralRun,openRunRecord,centralFilterMenu,centralSearch(v){query=v;renderCentralLog();},centralClear(){query='';centralFilter={};renderCentralLog();const input=document.getElementById('cn-search');if(input)input.value='';requestAnimationFrame(()=>input?.focus?.({preventScroll:true}));},resetKeyTest(){wizard.credentialTested=false;const el=document.getElementById('cn-key-result');if(el)el.textContent='';},requestAccess,picker,pickerModal,returnContext,useConnector,togglePickerConnector,pickerManage(id){U.close();view='mine';goModule('sources');manage(id);},pickerIssue(id){const x=items.find(x=>x.id===id);if(!x)return;U.modal({title:x.name+' needs attention',copy:x.category,leading:logo(x),body:`<p class="s04-subtitle">${E(x.syncIssue||'This connection is unavailable. Reconnect or review the sync log.')}</p>`,footer:`${button('Back','SproutsConnectors.pickerModal()')}<span class="sp"></span>${button('Manage',`SproutsConnectors.pickerManage('${id}')`,'settings',true)}`});},
    connectInline,
    crm(){detail=null;draft=null;view='discover';query='';status='all';category='CRM & sales';render();},needsAttention(){const x=items.find(x=>x.connected&&['attention','reconnect'].includes(x.status));if(x)manage(x.id);},
    get:()=>structuredClone(items),logoFor:id=>items.find(x=>x.id===id)?.logo||'',canManage(id){const x=items.find(x=>x.id===id);return !!x&&editable(x);},readiness(id,action){return M.readiness(items.find(x=>x.id===id),action);},
    view(v){view=v==='connectors'?'discover':v==='sources'?'mine':v;detail=null;query='';status='all';category='All categories';selected.clear();render(true);requestAnimationFrame(()=>document.querySelector('.cn-viewbar [aria-selected="true"]')?.focus({preventScroll:true}));},search(v){query=v;selected.clear();results();},status(v){status=v;render();},clear(){query='';status='all';category='All categories';levelFilter='All levels';const input=document.getElementById('cn-search');if(input)input.value='';render(true);requestAnimationFrame(()=>document.getElementById('cn-search')?.focus?.({preventScroll:true}));},category(v){if(category===v)return;category=v;render(true);requestAnimationFrame(()=>document.querySelector('.cn-categories [aria-pressed="true"]')?.focus({preventScroll:true}));},categories(e){U.menu(e,categories,category,v=>{if(category===v)return;category=v;render(true);},false,categoryMenuIcons);},
    back(){detail=null;draft=null;render();},tab,
    filterMenu(e,key){U.menu(e,key==='level'?['All levels','Organization','Personal']:['All statuses','Active','Paused','Reconnect needed','Error','Disconnected'],key==='level'?levelFilter:status,v=>{if(key==='level')levelFilter=v;else status=v==='All statuses'?'all':v;selected.clear();render(true);},false,key==='level'?levelIcons:{});},
    rowMenu,select(id){selected.has(id)?selected.delete(id):selected.add(id);results();},selectAll(){const eligible=filteredItems().filter(x=>x.connected&&editable(x));const all=eligible.every(x=>selected.has(x.id));for(const x of eligible)all?selected.delete(x.id):selected.add(x.id);results();},clearSelection(){selected.clear();results();},bulk(action){for(const id of selected){const x=items.find(x=>x.id===id);if(x?.connected&&editable(x)){x.automaticPaused=action==='pause';if(!syncRuns.has(id)&&!['attention','reconnect'].includes(x.status))x.status=x.automaticPaused?'paused':'healthy';log(x,x.automaticPaused?'Automatic sync paused':'Automatic sync resumed','Bulk action by workspace admin.');}}persist();results();},
    object(name){if(!guard(draft))return;draft.objects=objectsFor(draft.id).filter(x=>x===name?!draft.objects.includes(name):draft.objects.includes(x));renderDetail();restoreCheckbox(name);},setting(e,key){if(guard(draft))selectSetting(e,key,draft,renderDetail);},cancelConfig(){draft=structuredClone(items.find(x=>x.id===detail));renderDetail();},
    editPermission(e,id){U.menu(e,M.policies,permissionDraft[id],v=>{permissionDraft[id]=v;permissionModal();});},togglePermission(id){permissionDraft[id]=permissionDraft[id]==='Blocked'?(id.startsWith('read')?'Always allow':'Needs approval'):'Blocked';permissionModal();},
    destinationSetting(e,key){const x=items.find(x=>x.id===detail);if(x.id==='salesforce'&&key==='matchKey')return;U.menu(e,settingOptions(key,x),destinationDraft[key],v=>{destinationDraft[key]=v;destinationModal();});},matchKey(e,inWizard=false){const target=inWizard?wizard:draft;if(!target||target.id==='salesforce'||!inWizard&&!editable(target))return;U.menu(e,['Website domain','Company name'],target.matchKey,v=>{target.matchKey=v;inWizard?wizardModal():renderDetail();});},
    wizardDirection(value){const x=items.find(x=>x.id===wizard?.id);if(!x||hasScenario(x)||!capability(x).directions.includes(value))return;wizard.direction=value;wizardModal();},chooseDirection(value){const x=items.find(x=>x.id===detail);if(!x||!capability(x).directions.includes(value))return;directionDraft=value;directionModal();},wizardPermission(e,id){U.menu(e,M.policies,wizard.permissions[id],v=>{wizard.permissions[id]=v;wizardModal();});},wizardTogglePermission(id){wizard.permissions[id]=wizard.permissions[id]==='Blocked'?(id.startsWith('read')?'Always allow':'Needs approval'):'Blocked';wizardModal();},
    wizardChoice(e,key){if(wizardSteps(items.find(x=>x.id===wizard.id))[wizard.step]==='Authorize')readAuthForm();const x=items.find(x=>x.id===wizard.id);U.menu(e,settingOptions(key,x),wizard[key],v=>{wizard[key]=v;wizardModal();});},
    wizardObject(name){wizard.objects=objectsFor(wizard.id).filter(x=>x===name?!wizard.objects.includes(name):wizard.objects.includes(x));wizardModal();restoreCheckbox(name,true);},wizardSetting(e,key){selectSetting(e,key,wizard,wizardModal);},previous,toggleWizardReview,toggleWizardStepGuide,
    clearSalesforceOwner,searchSalesforceOwners,manageSalesforceOwners,cancelSalesforceOwners,saveSalesforceOwners,refreshSalesforceOwners,chooseSalesforceOwner,
    userOwner(e,index,inWizard){const target=inWizard?wizard:draft;if(!inWizard&&!guard(target))return;const name=Object.keys(target.userMapping)[index],options=['Dharam Chauhan','Kartikay D.','Rhea M.','Keep unassigned'];U.menu(e,options,target.userMapping[name],v=>{target.userMapping[name]=v;inWizard?wizardModal():renderDetail();},false,Object.fromEntries(options.map(option=>[option,ownerAvatar(option)])));},
    wizardHistory(value){wizard.historical.range=value;wizardModal();},setHistory(value){historyDraft.range=value;historyModal();},historyDate(key,value){(document.querySelector('.cn-wizard-shell')&&wizard?wizard.historical:historyDraft)[key]=value;},
    logFilter(e,key){const x=items.find(x=>x.id===detail);const options={date:['All time','Last 24 hours','Last 7 days'],status:['All statuses','Success','Partial','Failed','Running','Recovered'],direction:['All directions','Import','Export','Both'],object:['All objects',...new Set(x.logs.map(r=>r.object))],trigger:['All triggers','Manual','Scheduled','Backfill','Workflow']};U.menu(e,options[key],logFilter[key]||options[key][0],v=>{logFilter[key]=v;renderDetail();},false,key==='status'?logStatusIcons:{});},
    pickerView(v){if(v===pickerView)return;pickerView=v;pickerModal();ConnectorMotion?.reveal(document.getElementById('cn-picker-results'));requestAnimationFrame(()=>document.querySelector('.cn-picker-tabs [aria-selected="true"]')?.focus({preventScroll:true}));},pickerSearch(v){pickerQuery=v;pickerResults(true);},pickerCategory(v){if(v===pickerCategory)return;pickerCategory=v;pickerModal();ConnectorMotion?.reveal(document.getElementById('cn-picker-results'));requestAnimationFrame(()=>document.querySelector('.cn-picker-categories [aria-pressed="true"]')?.focus({preventScroll:true}));},pickerClear(){pickerQuery='';pickerCategory='All categories';pickerModal();const input=document.querySelector('.cn-picker-search input');if(input)input.value='';document.querySelector('.cn-picker-categories')?.scrollTo({left:0});requestAnimationFrame(()=>input?.focus({preventScroll:true}));},pickerBack(){pickerModal();},exploreLibrary(){U.close();context=null;detail=null;view='discover';goModule('sources');render();}
  };
})();
