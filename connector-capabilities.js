/* UI configuration for the local connector prototype, not a declaration of live provider API support. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SproutsConnectorCapabilities=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const clone=value=>JSON.parse(JSON.stringify(value));
  const descriptions={
    Accounts:'Company identity, website, and firmographic information.',
    Contacts:'People, work email addresses, and account relationships.',
    Opportunities:'Deal names, stages, amounts, and their related accounts.',
    Prospects:'People selected for your sales engagement workflows.',
    'Sequence activity':'Sequence membership, replies, and engagement outcomes.',
    'Meeting notes':'Conversation summaries and their supporting source links.',
    Mailbox:'The connected mailbox used by your outreach workflows.',
    'Reply activity':'Replies associated with messages from the connected mailbox.',
    'Calendar availability':'Availability used when arranging meetings.',
    Meetings:'Scheduled meetings and their participant context.',
    Notifications:'Updates delivered to your selected Slack channel.',
    'Approval requests':'Review requests delivered to your selected Slack channel.',
    'API requests':'Access configured for applications using Sprouts APIs.',
    'Agent tools':'Sprouts tools made available to a connected agent.',
    Records:'The records selected for this connection.'
  };
  const base={objects:[],directions:['Import to Sprouts'],cadences:['Hourly','Daily','Manual'],scopeLabel:'',scopePlaceholder:'',mapping:false,workflowLabel:'Sync',descriptions};
  const crmEntities={salesforce:['Accounts','Contacts','Opportunities','Leads','Activities'],hubspot:['Accounts','Contacts','Opportunities','Activities'],dynamics:['Accounts','Contacts','Opportunities','Activities'],pipedrive:['Accounts','Contacts','Opportunities','Activities'],attio:['Accounts','Contacts','Opportunities','Activities'],close:['Accounts','Contacts','Opportunities','Activities'],zoho:['Accounts','Contacts','Opportunities','Leads','Activities']};
  const families={
    crm:{objects:['Accounts','Contacts','Opportunities'],directions:['Import to Sprouts','Export to CRM','Two-way sync'],cadences:['Every 15 minutes','Hourly','Daily','Manual'],mapping:true,workflowLabel:'Sync'},
    meetings:{objects:['Meeting notes','Contacts','Accounts'],directions:['Import to Sprouts'],cadences:['Hourly','Daily','Manual'],mapping:true,workflowLabel:'Import'},
    prospecting:{objects:['Accounts','Contacts'],directions:['Import to Sprouts'],cadences:['Hourly','Daily','Manual'],scopeLabel:'Saved list or search',scopePlaceholder:'Choose the list or saved search to import',mapping:true,workflowLabel:'Import'},
    engagement:{objects:['Prospects','Sequence activity'],directions:['Export to CRM','Import to Sprouts','Two-way sync'],cadences:['Every 15 minutes','Hourly','Daily','Manual'],scopeLabel:'Sequence or prospect list',scopePlaceholder:'Choose the sequence or list to use',mapping:true,workflowLabel:'Sync'},
    lists:{objects:['Accounts','Contacts'],directions:['Import to Sprouts'],cadences:['Hourly','Daily','Manual'],mapping:true,workflowLabel:'Import'},
    mailbox:{objects:['Mailbox','Reply activity'],directions:['Use connected mailbox'],cadences:['As activity occurs'],scopeLabel:'Mailbox',scopePlaceholder:'name@company.com',mapping:false,workflowLabel:'Check connection'},
    calendar:{objects:['Calendar availability','Meetings'],directions:['Use connected calendar'],cadences:['As activity occurs'],scopeLabel:'Calendar',scopePlaceholder:'Choose the calendar used for scheduling',mapping:false,workflowLabel:'Check connection'},
    messaging:{objects:['Notifications','Approval requests'],directions:['Deliver to Slack'],cadences:['Event-driven'],scopeLabel:'Slack channel',scopePlaceholder:'e.g. #sales-updates',mapping:false,workflowLabel:'Check connection'},
    automation:{objects:['Accounts','Contacts'],directions:['Receive in Sprouts'],cadences:['Event-driven'],scopeLabel:'Automation name',scopePlaceholder:'Name the automation that sends records',mapping:true,workflowLabel:'Check connection'},
    webhook:{objects:['Accounts','Contacts'],directions:['Receive in Sprouts'],cadences:['Event-driven'],scopeLabel:'Event source',scopePlaceholder:'Name the system sending events',mapping:true,workflowLabel:'Check connection'},
    api:{objects:['API requests'],directions:['Application access'],cadences:['On request'],scopeLabel:'Application name',scopePlaceholder:'Name the application using this connection',mapping:false,workflowLabel:'Check connection'},
    mcp:{objects:['Agent tools'],directions:['Agent access'],cadences:['On request'],scopeLabel:'Agent or client name',scopePlaceholder:'Name the agent using Sprouts tools',mapping:false,workflowLabel:'Check connection'}
  };
  const categoryFamilies={'CRM & sales':'crm','Meetings & conversations':'meetings','Prospecting data':'prospecting','Sales engagement':'engagement','Lists & files':'lists','Mail & calendar':'mailbox',Messaging:'messaging',Automation:'automation',Developer:'api'};
  const idFamilies={salesforce:'crm',hubspot:'crm',dynamics:'crm',pipedrive:'crm',attio:'crm',close:'crm',zoho:'crm',circleback:'meetings',gong:'meetings',fireflies:'meetings',fathom:'meetings',granola:'meetings',readai:'meetings',apollo:'prospecting',zoominfo:'prospecting',lusha:'prospecting',leadiq:'prospecting',clay:'lists',outreach:'engagement',salesloft:'engagement',heyreach:'engagement',sheets:'lists',airtable:'lists',notion:'lists',linkedin:'lists',gmail:'mailbox',outlook:'mailbox',calendar:'calendar',slack:'messaging',zapier:'automation',make:'automation',webhooks:'webhook',api:'api',mcp:'mcp'};
  const overrides={
    sheets:{scopeLabel:'Spreadsheet and worksheet',scopePlaceholder:'Spreadsheet URL and worksheet name'},
    airtable:{scopeLabel:'Base and view',scopePlaceholder:'Choose an Airtable base and view'},
    notion:{scopeLabel:'Database',scopePlaceholder:'Choose the Notion database to import'},
    clay:{scopeLabel:'Table',scopePlaceholder:'Choose the Clay table to import'},
    linkedin:{directions:['Import to Sprouts'],cadences:['Manual'],scopeLabel:'CSV export',scopePlaceholder:'Choose a saved-search CSV export',workflowLabel:'Import CSV'}
  };
  function get(id,category){const family=idFamilies[id]||categoryFamilies[category];return clone({...base,...(families[family]||{objects:['Records']}),...(overrides[id]||{}),...(family==='crm'?{objects:crmEntities[id]||['Accounts','Contacts','Opportunities','Activities'],supportedEntities:crmEntities[id]||['Accounts','Contacts','Opportunities','Activities']}:{} )});}
  const schemas={
    Accounts:[['Name','Company name'],['Website','Website'],['Industry','Industry'],['Number of employees','Employee count']],
    Contacts:[['Email','Email'],['First name','First name'],['Last name','Last name'],['Account website','Account website']],
    Opportunities:[['Deal name','Opportunity name'],['Stage','Stage'],['Amount','Amount'],['Account website','Account website']],
    Leads:[['Email','Email'],['First name','First name'],['Last name','Last name'],['Company','Company name']],
    Activities:[['Subject','Subject'],['Type','Type'],['Occurred at','Occurred at'],['Owner','Owner']],
    Call:[['Subject','Subject'],['Date','Date'],['Owner','Owner']],
    Meeting:[['Title','Title'],['Start time','Start time'],['Participants','Participants']],
    Task:[['Subject','Subject'],['Due date','Due date'],['Owner','Owner']],
    Email:[['Subject','Subject'],['Sent at','Sent at'],['Recipient','Recipient']],
    'Sequence activity':[['Contact email','Contact email'],['Sequence name','Sequence name'],['Activity type','Activity type'],['Occurred at','Occurred at']],
    'Meeting notes':[['Meeting title','Meeting title'],['Summary','Summary'],['Source URL','Source URL'],['Meeting date','Meeting date']]
  };
  const extraTargets={Accounts:['Annual revenue'],Contacts:['Job title','Phone','LinkedIn URL','Company name'],Opportunities:['Close date','Owner','Company name'],Activities:['Description','Related contact'],'Sequence activity':['Reply content'],'Meeting notes':['Participant emails']};
  const schemaKey=object=>object==='Prospects'?'Contacts':object;
  function mappingFor(object){return (schemas[schemaKey(object)]||[]).map(([source,target])=>({source,target}));}
  function targetsFor(object){const key=schemaKey(object);return [...new Set([...(schemas[key]||[]).map(([,target])=>target),...(extraTargets[key]||[]),'Skip field'])];}
  function validateMappings(rows,object){
    const key=schemaKey(object),allowed=targetsFor(object),selected=rows.filter(row=>row.target&&row.target!=='Skip field'),targets=selected.map(row=>row.target);
    if(targets.some(target=>!allowed.includes(target)))return 'Choose a valid '+String(object||'record').toLowerCase()+' field.';
    if(targets.length!==new Set(targets).size)return 'Map each Sprouts field only once.';
    if(key==='Accounts'&&!targets.some(target=>['Company name','Website'].includes(target)))return 'Map Company name or Website to identify each account.';
    if(key==='Contacts'&&!targets.includes('Email'))return 'Map Email to identify each contact.';
    if(key==='Opportunities'&&!targets.includes('Opportunity name'))return 'Map Opportunity name to identify each deal.';
    if(key==='Opportunities'&&!targets.some(target=>['Account website','Company name'].includes(target)))return 'Map Account website or Company name to associate each deal.';
    if(key==='Sequence activity'&&!targets.includes('Contact email'))return 'Map Contact email to associate each activity.';
    if(key==='Meeting notes'&&!targets.includes('Meeting title'))return 'Map Meeting title to identify each note.';
    return '';
  }
  return {get,mappingFor,targetsFor,validateMappings};
});
