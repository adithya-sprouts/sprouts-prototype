/* Agents prototype. All execution and persistence are local demo interactions. */
(() => {
  'use strict';
  const KEY='sprouts-agents-v1';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Category vectors are scoped to Agents: cached Central + user-authorized Lucide replacements.
  // Lucide v1.41.0 attribution: assets/lucide-agents/LICENSE and source.json.
  const agentCategoryIcons={
    canvasWorkflow:{source:'assets/central-icons/branch.svg',body:"<circle cx=\"6.5\" cy=\"6\" r=\"2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"6.5\" cy=\"18\" r=\"2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"17.5\" cy=\"6\" r=\"2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M6.5 8V16\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M17.5 8V12H6.5V16\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    tidyBroom:{source:'assets/lucide-agents/broom.svg',library:'lucide',body:'<path d="M13.5 10.5 22 2"/><path d="M14.734 13.841a2 2 0 00-.314-2.42L12.58 9.58a2 2 0 00-2.421-.314l-7.657 4.461A1 1 0 002.3 15.3l6.403 6.403a1 1 0 001.571-.204z"/><path d="m5 18 2-2"/><path d="m7.699 10.7 5.602 5.601"/>'},
    zoomMinus:{source:'assets/lucide-agents/minus.svg',library:'lucide',body:'<path d="M5 12h14" />'},
    dataExpand:{source:'assets/lucide-agents/maximize-2.svg',library:'lucide',body:'<path d="M15 3h6v6" /><path d="m21 3-7 7" /><path d="m3 21 7-7" /><path d="M9 21H3v-6" />'},
    dataRestore:{source:'assets/lucide-agents/minimize-2.svg',library:'lucide',body:'<path d="m14 10 7-7" /><path d="M20 10h-6V4" /><path d="m3 21 7-7" /><path d="M4 14h6v6" />'},
    webhook:{source:'assets/lucide-agents/webhook.svg',library:'lucide',body:'<path d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2" /><path d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06" /><path d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8" />'},
    agentBot:{"source": "assets/lucide-agents/bot.svg", "library": "lucide", "body": "<path d=\"M12 8V4H8\" />\n  <rect width=\"16\" height=\"12\" x=\"4\" y=\"8\" rx=\"2\" />\n  <path d=\"M2 14h2\" />\n  <path d=\"M20 14h2\" />\n  <path d=\"M15 13v2\" />\n  <path d=\"M9 13v2\" />"},
  "categoryFit": {
    "source": "assets/central-icons/filters/target.svg",
    "body": "<path d=\"M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path d=\"M17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C14.7614 7 17 9.23858 17 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path d=\"M13 12C13 12.5523 12.5523 13 12 13C11.4477 13 11 12.5523 11 12C11 11.4477 11.4477 11 12 11C12.5523 11 13 11.4477 13 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"
  },
  "categoryLocation": {
    "source": "assets/central-icons/map-pin.svg",
    "body": "<path d=\"M14.4961 10C14.4961 11.3807 13.3768 12.5 11.9961 12.5C10.6154 12.5 9.49609 11.3807 9.49609 10C9.49609 8.61929 10.6154 7.5 11.9961 7.5C13.3768 7.5 14.4961 8.61929 14.4961 10Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path d=\"M19 10C19 15.866 12 21 12 21C12 21 5 15.866 5 10C5 6.13401 8.13401 3 12 3C15.866 3 19 6.13401 19 10Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"
  },
  "categoryTechnology": {
    "source": "assets/central-icons/filters/chip.svg",
    "body": "<path d=\"M20 4H4V20H20V4Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M15 9H9V15H15V9Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M10 4V2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M14 4V2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M10 22V20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M14 22V20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M4 10H2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M4 14H2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M22 10H20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M22 14H20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
  },
  "categoryFunding": {
    "source": "assets/central-icons/filters/coins.svg",
    "body": "<path d=\"M9 16C5.68629 16 3 13.3137 3 10C3 6.68629 5.68629 4 9 4C11.4597 4 13.5737 5.48012 14.5 7.59829M21 14C21 17.3137 18.3137 20 15 20C12.3841 20 10.1591 18.3259 9.33811 15.9906C9.11911 15.3677 9 14.6978 9 14C9 10.7998 11.5055 8.1847 14.6619 8.00937C14.7738 8.00315 14.8865 8 15 8C18.3137 8 21 10.6863 21 14Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\"/>"
  },
  "categorySignals": {
    "source": "assets/central-icons/electrocardiogram-pulse.svg",
    "body": "<path d=\"M2 12H6L9 5L13 19L16 12H22\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
  },
  "categoryBusiness": {
    "source": "assets/central-icons/filters/tag.svg",
    "body": "<path d=\"M3 12V3H12L21 12L12 21L3 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\" stroke-linejoin=\"round\"/>\n<path d=\"M8 7.5C8 7.77614 7.77614 8 7.5 8C7.22386 8 7 7.77614 7 7.5C7 7.22386 7.22386 7 7.5 7C7.77614 7 8 7.22386 8 7.5Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\"/>\n<path d=\"M7.39844 7.5H7.59844\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\"/>"
  },
  "categoryRole": {
    "source": "assets/central-icons/suitcase-work.svg",
    "body": "<path d=\"M21 7H3V20H21V7Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M8.00391 7V3H16.0039V7\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
  },
  "categoryData": {
    "source": "assets/lucide-agents/database.svg",
    "library": "lucide",
    "body": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/>\n<path d=\"M3 5V19A9 3 0 0 0 21 19V5\"/>\n<path d=\"M3 12A9 3 0 0 0 21 12\"/>"
  },
  "categoryProductivity": {
    "source": "assets/lucide-agents/list-checks.svg",
    "library": "lucide",
    "body": "<path d=\"M13 5h8\"/>\n<path d=\"M13 12h8\"/>\n<path d=\"M13 19h8\"/>\n<path d=\"m3 17 2 2 4-4\"/>\n<path d=\"m3 7 2 2 4-4\"/>"
  },
  "categoryIndustry": {
    "source": "assets/lucide-agents/factory.svg",
    "library": "lucide",
    "body": "<path d=\"M12 16h.01\"/>\n<path d=\"M16 16h.01\"/>\n<path d=\"M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z\"/>\n<path d=\"M8 16h.01\"/>"
  },
  "categoryDepartments": {
    "source": "assets/lucide-agents/network.svg",
    "library": "lucide",
    "body": "<rect x=\"16\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/>\n<rect x=\"2\" y=\"16\" width=\"6\" height=\"6\" rx=\"1\"/>\n<rect x=\"9\" y=\"2\" width=\"6\" height=\"6\" rx=\"1\"/>\n<path d=\"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3\"/>\n<path d=\"M12 12V8\"/>"
  },
  "categoryWebsite": {
    "source": "assets/lucide-agents/mouse-pointer-click.svg",
    "library": "lucide",
    "body": "<path d=\"M14 4.1 12 6\"/>\n<path d=\"m5.1 8-2.9-.8\"/>\n<path d=\"m6 12-1.9 2\"/>\n<path d=\"M7.2 2.2 8 5.1\"/>\n<path d=\"M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z\"/>"
  },
  "categoryCustom": {
    "source": "assets/lucide-agents/text-cursor-input.svg",
    "library": "lucide",
    "body": "<path d=\"M12 20h-1a2 2 0 0 1-2-2 2 2 0 0 1-2 2H6\"/>\n<path d=\"M13 8h7a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-7\"/>\n<path d=\"M5 16H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h1\"/>\n<path d=\"M6 4h1a2 2 0 0 1 2 2 2 2 0 0 1 2-2h1\"/>\n<path d=\"M9 6v12\"/>"
  },
  "categoryPlatform": {
    "source": "assets/lucide-agents/panels-top-left.svg",
    "library": "lucide",
    "body": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/>\n<path d=\"M3 9h18\"/>\n<path d=\"M9 21V9\"/>"
  },
  "categoryAnnotation": {
    "source": "assets/lucide-agents/sticky-note.svg",
    "library": "lucide",
    "body": "<path d=\"M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z\"/>\n<path d=\"M15 3v5a1 1 0 0 0 1 1h5\"/>"
  },
  "categoryLists": {
    "source": "assets/lucide-agents/list.svg",
    "library": "lucide",
    "body": "<path d=\"M3 5h.01\"/>\n<path d=\"M3 12h.01\"/>\n<path d=\"M3 19h.01\"/>\n<path d=\"M8 5h13\"/>\n<path d=\"M8 12h13\"/>\n<path d=\"M8 19h13\"/>"
  },
  "categoryIntent": {
    "source": "assets/lucide-agents/radar.svg",
    "library": "lucide",
    "body": "<path d=\"M19.07 4.93A10 10 0 0 0 6.99 3.34\"/>\n<path d=\"M4 6h.01\"/>\n<path d=\"M2.29 9.62A10 10 0 1 0 21.31 8.35\"/>\n<path d=\"M16.24 7.76A6 6 0 1 0 8.23 16.67\"/>\n<path d=\"M12 18h.01\"/>\n<path d=\"M17.99 11.66A6 6 0 0 1 15.77 16.67\"/>\n<circle cx=\"12\" cy=\"12\" r=\"2\"/>\n<path d=\"m13.41 10.59 5.66-5.66\"/>"
  }
};
  const providerBrands={slackBrand:'slack',sheetsBrand:'sheets',hubspotBrand:'hubspot'};
  const toolBrands={toolSlack:'slackBrand',toolSheets:'sheetsBrand',toolHubspot:'hubspotBrand'};
  const brandIcons={slackBrand:'assets/connectors/slack.svg',sheetsBrand:'assets/connectors/sheets.svg',hubspotBrand:'assets/connectors/hubspot.svg',savantBrand:'assets/savant-orb-paused.png',openaiBrand:'assets/integrations/openai-black.svg',claudeBrand:'assets/integrations/claude.png'};
  const brandImage=(src,brand)=>`<img class="ag-brand-icon" data-brand="${E(brand)}" src="${E(src)}" width="24" height="24" alt="" aria-hidden="true" draggable="false">`;
  const I=(n,cls='ic')=>brandIcons[n]?brandImage(window.SproutsConnectors?.logoFor?.(providerBrands[n])||brandIcons[n],n):agentCategoryIcons[n]?`<svg class="${cls} ic--${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-icon-library="${agentCategoryIcons[n].library||'central'}" data-icon-source="${agentCategoryIcons[n].source}">${agentCategoryIcons[n].body}</svg>`:typeof ic==='function'?ic(n==='layers'?'building':n,cls):'';
  const runCompanies=[{name:'Ramp',domain:'ramp.com',logo:'assets/company-logos/01-ramp.png'},{name:'GoCardless',domain:'gocardless.com',logo:'assets/company-logos/50-gocardless.png'},{name:'Stripe',domain:'stripe.com',logo:'assets/company-logos/06-stripe.png'}];
  const legacyRunNames=['Aster Labs','Northstar Cloud','Seedling Apps'];
  const runCompany=x=>runCompanies.find(c=>c.name===x.name)||runCompanies[legacyRunNames.indexOf(x.name)]||x;
  const runCopy=text=>legacyRunNames.reduce((copy,name,i)=>copy.replaceAll(name,runCompanies[i].name),String(text))
    .replace(/(\d+) accounts visited \/pricing\. (\d+) kept: ICP fit ≥ 80 with an active signal, not in CRM\./g,'$2 of $1 companies matched. Good fit, recent interest, and not already in your CRM.')
    .replace(/(\d+) accounts visited \/pricing\. (\d+) kept\. (\d+) already in pipeline\./g,'$2 of $1 companies matched. $3 were already in your sales pipeline.')
    .replace(/2 per account: economic buyer and champion\. (\d+) found, (\d+) more from saved contacts\./g,'$1 new people + $2 saved contacts. Budget decision-makers and internal supporters.')
    .replace(/(\d+) contacts across (\d+) accounts\./g,'Found $1 people across $2 companies.')
    .replace(/Verified email for (\d+) of (\d+), phone for (\d+)\./g,'Confirmed $1 of $2 email addresses. $3 phone numbers available.')
    .replace(/Verified email for (\d+) of (\d+)\./g,'Confirmed $1 of $2 email addresses.')
    .replace(/(\d+) added to Pricing-intent fast follow\./g,'Added $1 people to the campaign. Pricing-intent fast follow.')
    .replace(/(\d+) skipped: no verified email\./g,'$1 skipped: email not confirmed.')
    .replace(/pricing-intent accounts added to campaign/g,'companies with contacts added to campaign')
    .replace(/Account changed · website visit/g,'A company visited your website')
    .replace(/Opportunity stage changed/g,'A deal moved to a new stage')
    .replace(/Manual start/g,'Started manually')
    .replace(/illustrative contacts across the sample accounts/g,'people across the sample companies')
    .replace(/the saved ICP/g,'your saved ideal-customer profile')
    .replace(/sample records/g,'sample entries')
    .replace(/Headcount by department and recent hires for (\d+) accounts\./g,'Checked team sizes and recent hires at $1 companies.')
    .replace(/Up to 5 per account: buyer, champion, finance, IT, procurement\. (\d+) found\./g,'Found $1 people involved in buying decisions. Up to 5 per company, across key teams.')
    .replace(/Posted the (\d+) names to #deal-desk with account owners tagged\./g,'Shared $1 names in #deal-desk. Company owners notified.')
    .replace(/(\d+) contacts found across (\d+) top opportunities/g,'Found $1 people across $2 priority deals')
    .replace(/Not reached in this sample run\./g,'Not run. An earlier step stopped or needs approval.')
    .replace(/Validated (\d+) records for /g,'Checked $1 entries for ')
    .replace(/Previewed (\d+) accounts matching /g,'Found $1 sample companies matching ')
    .replace(/Sample run · (\d+) steps/g,'Test run · $1 steps');
  const uid=()=>`ag${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`;
  const groups={
    'Find':['Discover accounts','Find contacts','Look up'],
    'Enrich & save':['Enrich contact','Save account','Save contact','Add to list','Assign owner'],
    'Route':['Account criteria','Contact criteria','If / else','Switch','Filter','For each','Merge','Wait','Approval'],
    'Campaign':['Add to campaign','Generate personalized message'],
    'Act':['Post to Slack','Update Google Sheet','HTTP request'],
    'AI':['AI step','OpenAI · your key','Anthropic · your key'],
    'Canvas':['Note']
  };
  const groupIcons={'Find':'search','Enrich & save':'building','Route':'route','Campaign':'send','Act':'zap','AI':'sparkle','Canvas':'text'};
  const triggers=['Pricing page visit','Intent surge','Champion changed jobs','Opportunity stage changed','Closed-lost reactivation','Manual start','Schedule · daily 8:00am','Webhook','Google Sheet row added','Account added','Account changed','Contact added','Contact changed','Campaign reply'];
  // New workflows use the documented event families. Existing preset/manual workflows remain readable.
  const triggerChoices=[['Webhook','Webhook','Receive an event from another tool','webhook'],['Schedule · daily 8:00am','Schedule','Start at a chosen time','clock'],['Google Sheet row added','Google Sheets','When a spreadsheet changes','sheetsBrand'],['Account added','Account created','When an account enters Sprouts','building'],['Account changed','Account updated','When an account matches a new signal','refresh'],['Contact added','Contact created','When a contact enters Sprouts','user'],['Contact changed','Contact updated','When a contact changes','users'],['Campaign reply','CMP Engagement','When a contact replies to a campaign','mail']];

  const nodeLabels={'If / else':'IF','For each':'Loop','Approval':'Wait for Approval','Find contacts':'Source Contact','Look up':'Database Search','Save account':'Add Account to TAL','Save contact':'Add Contact to TAL','Assign owner':'Assign Contact Owner','AI step':'AI Agent','OpenAI · your key':'OpenAI','Anthropic · your key':'Anthropic','Post to Slack':'Slack','Update Google Sheet':'Google Sheets','Note':'Sticky Note','Social signal':'Social Signal','HTTP request':'HTTP Request','Add to campaign':'Add to Campaign','Add to list':'Add to List','Account criteria':'Account Criteria','Contact criteria':'Contact Criteria','Discover accounts':'Discover Accounts','Enrich contact':'Enrich Contact','Generate personalized message':'Generate personalized message'};
  const nodeLabel=n=>nodeLabels[n]||n;
  const catalogGroups={Logic:['If / else','Filter','For each','Wait','Approval','Switch'],Data:['Merge'],Communication:['HTTP request','Post to Slack'],Productivity:['Update Google Sheet'],AI:['AI step','OpenAI · your key','Anthropic · your key','Generate personalized message'],Platform:['Add to campaign','Enrich contact','Save contact','Save account','Discover accounts','Account criteria','Contact criteria','Find contacts','Assign owner','Add to list','Look up','Social signal'],Annotation:['Note']};
  const catalogIcons={Logic:'route',Data:'categoryData',Communication:'mail',Productivity:'categoryProductivity',AI:'sparkle',Platform:'categoryPlatform',Annotation:'categoryAnnotation'};
  const catalogFamilies={Logic:'logic',Data:'discovery',Communication:'outreach',Productivity:'enrichment',AI:'ai',Platform:'discovery',Annotation:'logic'};
  const nodeCategory=n=>Object.keys(catalogGroups).find(g=>catalogGroups[g].includes(n))||'Platform';
  const nodeTag=n=>['HTTP request','Post to Slack','Update Google Sheet','OpenAI · your key','Anthropic · your key'].includes(n)?'External':'Internal';
  const triggerTag=t=>t==='Google Sheet row added'?'External':'Internal';
  const triggerFamily=t=>({'Webhook':'outreach','Schedule · daily 8:00am':'approval','Google Sheet row added':'enrichment','Account added':'discovery','Account changed':'ai','Contact added':'enrichment','Contact changed':'logic','Campaign reply':'outreach'}[t]||'discovery');
  const triggerIcon=t=>triggerChoices.find(x=>x[0]===t)?.[3]||'zap';
  const tagMarkup=tag=>`<span class="ag-origin-tag" data-origin="${tag.toLowerCase()}">${tag}</span>`;
  // Keep node identity consistent across library, canvas, editor, saved cards, and runs.
  const nodeTones={
    'If / else':'blue','Filter':'amber','For each':'cyan','Wait':'orange','Approval':'pink','Switch':'violet','Merge':'blue',
    'HTTP request':'cyan','Post to Slack':'pink','Update Google Sheet':'green',
    'AI step':'violet','OpenAI · your key':'green','Anthropic · your key':'orange','Generate personalized message':'pink',
    'Discover accounts':'cyan','Find contacts':'blue','Look up':'cyan','Enrich contact':'green',
    'Save account':'blue','Save contact':'green','Add to list':'violet','Assign owner':'pink',
    'Account criteria':'amber','Contact criteria':'amber','Add to campaign':'pink','Social signal':'orange','Note':'amber'
  };
  const triggerTones={'Webhook':'cyan','Schedule · daily 8:00am':'orange','Google Sheet row added':'green','Account added':'blue','Account changed':'violet','Contact added':'green','Contact changed':'pink','Campaign reply':'pink'};
  const catalogTones={Logic:'violet',Data:'blue',Communication:'pink',Productivity:'green',AI:'violet',Platform:'cyan',Annotation:'amber'};
  const nodeTone=type=>nodeTones[type]||'blue';
  const triggerTone=type=>triggerTones[type]||(type.startsWith('Schedule')?'orange':'blue');
  const glyph=(icon,family,tone)=>`<span class="ag-colored-glyph" data-family="${family}"${tone?` data-tone="${tone}"`:''}>${I(icon)}</span>`;
  const triggerNeedsSetup=a=>a.triggerConfigured===false||Object.keys(settingsErrors(savedSettings(a,'trigger'))).length>0;

  const triggerLabel=value=>triggerChoices.find(t=>t[0]===value)?.[1]||value;
  const triggerInitial=value=>({rules:[],match:'All conditions',...(value.startsWith('Schedule')?{frequency:'Interval',interval:1,unit:'Hours',cron:'0 0 * * *',date:'',enabled:'Disabled',timezone:'Asia/Kolkata',time:'08:00'}:value==='Webhook'?{method:'POST',sampleJson:'{"account":{"domain":"sample.example"}}',responseJson:'{"accepted":true}',path:'',origins:'*',blockBots:'Yes'}:value==='Account changed'?{eventType:'Website visit',visitCount:1,recency:'7',page:'',funnel:'Any'}:value==='Contact changed'?{eventType:'Any field changed'}:value==='Account added'?{creationTemplate:'Account added to TAL'}:value==='Contact added'?{contactSource:'Any source'}:value==='Google Sheet row added'?{sheetName:'Sheet1',sheetEvent:'Row added',polling:'5 minutes',sampleRow:'{}'}:{replyType:'Any'})});
  const templates={
    'Lead generation':[['Pricing-intent → outreach','Detect pricing-page visitors, score ICP fit, and prepare campaign enrollment for approval.'],['Inbound lead qualification','Score and route inbound leads by ICP fit and buying signals. Auto-enrich and assign.'],['De-anonymize website visitors','Identify anonymous traffic, match to accounts, and surface qualified visitors daily.']],
    'Outreach':[['Multi-thread top accounts','Map the buyer committee and launch personalized sequences to each stakeholder.'],['Event attendee follow-up','Enrich event attendees, score fit, and trigger a warm follow-up sequence within 24h.'],['LinkedIn engagement cadence','Monitor target account activity on LinkedIn and auto-engage with relevant content.']],
    'Account intelligence':[['Account deep research','Pull signals, funding, org chart, and tech stack into a single intelligence brief.'],['Buyer committee mapping','Resolve economic buyer, champion, and blockers from org-chart and LinkedIn data.'],['Tech stack monitor','Track technology changes across target accounts and alert when a competitor is added or removed.']],
    'Pipeline':[['Pipeline velocity monitor','Flag stalled deals, surface risk signals, and recommend next-best-actions daily.'],['Deal room prep','Compile competitive intel, stakeholder map, and talk tracks before every prospect call.']],
    'Re-engagement':[['Re-engage closed-lost accounts','Monitor lost deals for new signals and auto-trigger a re-engagement workflow.'],['Churned account re-activation','Detect buying signals on churned accounts and route them back to the assigned rep.']],
    'Ops & routing':[['AI lead routing','Score, enrich, and route leads to the right rep based on territory, fit, and capacity.'],['CRM data hygiene','Detect stale records, missing fields, and duplicates. Auto-enrich or flag for review.']]
  };
  const stepFamily=n=>n==='Approval'?'approval':n==='Trigger'?'ai':({'Find':'discovery','Enrich & save':'enrichment','Route':'logic','Campaign':'outreach','Act':'integration','AI':'ai','Canvas':'neutral'}[Object.keys(groups).find(k=>groups[k].includes(n))]||'neutral');
  const stepIcon=n=>n==='Approval'?'check':groupIcons[Object.keys(groups).find(k=>groups[k].includes(n))]||'flow';
  const makeStep=(name,description='')=>({id:uid(),type:name,name,description});
  const inspectorDrafts=new Map();
  // AG-02 pilot: keep all other step editors and the Agents home unchanged.
  const contactDefaults={quantity:2,sourceOrder:'Saved contacts first',persona:'Any',icp:'Any ICP',seniority:[],departments:[],jobTitle:'',location:'',skipCampaign:true,list:'',onError:'Stop the agent',continueEmpty:false};
  const contactSamples=[
    {name:'Alex Morgan',title:'Chief Revenue Officer',seniority:'C-Suite',department:'Sales',persona:'Revenue leader',location:'United States',source:'Saved',inCampaign:false},
    {name:'Taylor Reed',title:'VP Revenue Operations',seniority:'VP',department:'Operations',persona:'Revenue leader',location:'United States',source:'Database',inCampaign:false},
    {name:'Jordan Lee',title:'Chief Financial Officer',seniority:'C-Suite',department:'Finance',persona:'CFO / finance',location:'United Kingdom',source:'Saved',inCampaign:true},
    {name:'Casey Patel',title:'Director of IT',seniority:'Director / Head',department:'IT',persona:'CIO / IT',location:'United States',source:'Database',inCampaign:false},
    {name:'Sam Rivera',title:'Operations Manager',seniority:'Manager',department:'Operations',persona:'Operations leader',location:'Netherlands',source:'Database',inCampaign:false}
  ];
  const contactInput={'account.name':'Sample account','account.domain':'sample.example','account.country':'United States','account.industry':'Software','account.noOfEmployee':1200};
  const contactOutputs=new Map();
  const stepTestTimers=new Map();
  const accountSample={'account.name':'Coupa','account.domain':'coupa.com','account.industry':'Computer Software','account.noOfEmployee':3757,'account.revenue':'$1B–$10B','account.country':'United States','account.icpFitmentScore':'Medium','account.icpPredictionScore':52,'account.intentScore':'HIGH-4','account.intentTopics':'Salesforce Data Cloud, MMS API','account.listName':'atl acc','account.latestFundingStage':'Series G'};
  const personSample={'contact.firstName':'Alex','contact.lastName':'Morgan','contact.title':'Chief Revenue Officer','contact.emailId':'alex@example.com','contact.department':'Sales','contact.country':'United States','contact.phone':'+1 415 555 0142','contact.emailVerified':true,'contact.linkedinUrl':'https://www.linkedin.com/in/sample-contact','contact.designation':'Chief Revenue Officer','contact.companyName':'Sample account','contact.owner':null,'contact.history':[],'contact.companyDomain':null,'contact.contactOwner':null,'contact.skills':[],'contact.education':[],'contact.listName':null,'contact.primaryKey':null,'contact.pastCompanies':[]};
  function nestedFields(fields){
    const result={};
    for(const [path,value] of Object.entries(fields)){const keys=path.split('.');let target=result;keys.forEach((key,i)=>{if(['__proto__','constructor','prototype'].includes(key))return;if(i===keys.length-1)target[key]=value;else target=target[key]??={};});}
    return result;
  }
  function stepFields(type){
    if(['Find contacts','Save contact','Contact criteria'].includes(type))return personSample;
    if(type==='Enrich contact')return {'contact.emailId':personSample['contact.emailId'],'contact.phone':personSample['contact.phone'],'contact.emailVerified':true};
    if(type==='Add to campaign')return {'push.status':'PREVIEW','push.sequenceName':'Sample outreach','push.action':'Would evaluate enrollment safeguards'};
    if(type==='Generate personalized message')return {'message.subject':'A relevant introduction','message.body':'Sample personalized message for Alex.'};
    if(type==='Approval')return {'approval.status':'Pending review'};
    if(['Post to Slack','Update Google Sheet','HTTP request'].includes(type))return {'action.type':type,'action.status':'Preview only — nothing sent'};
    if(['AI step','OpenAI · your key','Anthropic · your key'].includes(type))return {'response.text':'Illustrative generated response','response.status':'Sample'};
    return agent()?.referenceVersion==='pricing-v2'?{...accountSample,'account.icpFitmentScore':'High','account.icpPredictionScore':95,'account.lastVisitedPath':'/pricing','account.daysSinceVisit':2,'account.hasActiveIntent':true,'account.inCRM':false}:accountSample;
  }
  function previewFields(d){
    const fields=stepFields(d.type||'Trigger');
    if(d.type!=='Enrich contact')return fields;
    if(d.config.enrich==='Phone')return {'contact.phone':fields['contact.phone']};
    if(d.config.enrich==='Email and phone')return fields;
    return {'contact.emailId':fields['contact.emailId'],'contact.emailVerified':fields['contact.emailVerified']};
  }
  function schemaRows(inputs){
    const tree=(value,prefix,group,types={},depth=0)=>Object.entries(value).map(([name,v])=>{
      const path=prefix?prefix+'.'+name:name;
      if(v!==null&&typeof v==='object'&&!Array.isArray(v)){
        const count=Object.keys(v).length;
        return `<details class="ag-schema-object" data-disclosure="${E(group+':'+path)}" style="--ag-tree-depth:${depth}" open><summary>${I('chevD')}<strong>${E(name)}</strong><small>object · ${count} ${count===1?'field':'fields'}</small></summary><div class="ag-schema-children">${tree(v,path,group,types,depth+1)}</div></details>`;
      }
      const type=types[path]||(v===null?'unknown':Array.isArray(v)?'array':typeof v),sample=v===null?'Unavailable':Array.isArray(v)?JSON.stringify(v):String(v);
      return `<button type="button" class="ag-schema-row" style="--ag-tree-depth:${depth}" draggable="true" data-ag="editor-copy-field" data-path="${E(path)}" title="Copy {{ ${E(path)} }}"><span class="ag-schema-key"><span class="ag-schema-type" aria-label="${E(type)}">${v===null?'—':Array.isArray(v)?'[]':typeof v==='number'?'#':typeof v==='boolean'?'◦':'Aa'}</span><span class="ag-schema-name">${E(name)}</span></span><span class="ag-schema-value" title="${E(sample)}">${E(sample)}</span>${I('copy')}</button>`;
    }).join('');
    return inputs.map((g,i)=>{const source=g.source,count=Object.keys(g.fields).length;return `<details class="ag-schema-group" data-disclosure="${E(g.name)}" ${i===0?'open':''}><summary aria-label="${E(source?source.label+', '+source.context:g.name)}, ${count} fields">${source?glyph(source.icon,source.family,source.tone):''}<span class="ag-schema-source"><strong>${E(source?.label||g.name)}</strong>${source?`<span>${E(source.context)}</span>`:''}</span><small>${count} fields</small>${I('chevD')}</summary><div class="ag-schema-table">${tree(nestedFields(g.fields),'',g.name,g.types)}</div></details>`;}).join('');
  }
  function outputContent(out,stale){
    if(!out)return `<div class="ag-contact-empty" data-empty-step="${E(settingsDraft(agent()).type||'Trigger')}"><span class="ag-empty-mark">${I(settingsDraft(agent()).type==='Find contacts'?'users':libraryIcons[settingsDraft(agent()).type]||'play')}</span><h3>No results yet</h3><p>Run this step to see its output.</p></div>`;
    if(out.status==='running'){
      const d=settingsDraft(agent()),trigger=!d.type;
      const mark=glyph(trigger?triggerIcon(d.trigger):libraryIcons[d.type]||stepIcon(d.type),trigger?triggerFamily(d.trigger):stepFamily(d.type),trigger?triggerTone(d.trigger):nodeTone(d.type));
      return `<div class="ag-test-loading" role="status" aria-atomic="true"><div class="ag-test-flow" aria-hidden="true"><span class="ag-test-endpoint"></span><span class="ag-test-track"></span><span class="ag-test-core">${mark}</span><span class="ag-test-track"></span><span class="ag-test-endpoint"></span></div><strong>Preparing local sample results…</strong></div>`;
    }
    return `<p class="ag-settings-hint">${E(out.message||'Local sample preview — no external operation was executed.')}</p>${stale?'<p class="ag-contact-caption">Settings changed. Test again to refresh this result.</p>':''}${contactOutputView==='json'?editorJson(out.records.map(nestedFields)):out.records.map((record,index)=>`<div class="ag-result-record">${out.records.length>1?`<h4>Record ${index+1} of ${out.records.length}</h4>`:''}<div class="ag-result-table-wrap"><table class="ag-result-table" data-column-dnd="off"><thead><tr><th scope="col">Field</th><th scope="col">Sample</th></tr></thead><tbody>${Object.entries(record).map(([key,value])=>value!==null&&typeof value==='object'?`<tr class="ag-result-nested"><td colspan="2"><details data-disclosure="output-${index}-${E(key)}"><summary><span>${E(key)}</span><small>${Array.isArray(value)?value.length+' records':Object.keys(value).length+' fields'}</small>${I('chevD')}</summary><pre tabindex="0" aria-label="${E(key)} data">${E(JSON.stringify(value,null,2))}</pre></details></td></tr>`:`<tr><td>${E(key)}</td><td>${E(value===null?'Unavailable':value)}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}`;
  }
  let editorMapping=null;
  let inspectedField=null;
  function editorJson(value){
    const rows=JSON.stringify(value,null,2).split('\n').map((line,i)=>`<div class="ag-json-line"><span class="ag-json-number" aria-hidden="true">${i+1}</span><code>${line.split(/("(?:[^"\\]|\\.)*"\s*:|"(?:[^"\\]|\\.)*"|\b(?:true|false|null|-?\d+(?:\.\d+)?)\b)/g).map(token=>`<span class="${/^".*:\s*$/.test(token)?'ag-json-key':/^"/.test(token)?'ag-json-string':/^(true|false|null|-?\d)/.test(token)?'ag-json-value':''}">${E(token)}</span>`).join('')}</code></div>`).join('');
    return `<div class="ag-json-view">${iconBtn('Copy JSON','editor-copy-json','copy')}<div class="ag-json-code" data-scroll-key="${editorDataView}-json-code" tabindex="0" aria-label="JSON data">${rows}</div></div>`;
  }
  let contactView='parameters',contactInputView='schema',contactOutputView='records',contactNotice='',editorDataView='input',editorExpanded=false;
  const editorViewState=new Map();
  const contactPilot=()=>!!s.selected;
  // One editor contract for the whole Agents library. Field catalogs remain step-specific.
  const editorCatalog={
    'Discover accounts':[['Saved ICP','icp',['Mid-market hospitals · US','Health systems · 1k–5k beds','Ambulatory networks','Payer-provider systems'],'Mid-market hospitals · US'],['How many accounts (0 means no limit)','limit','number',0]],
    'Account criteria':[['Match','match',['All conditions','Any condition'],'All conditions']],
    'Contact criteria':[['Match','match',['All conditions','Any condition'],'All conditions']],
    'If / else':[['Match','match',['All conditions'],'All conditions']],
    'Switch':[['Field','switchField','text','{{ account.icpFitmentScore }}'],['Cases (JSON value to path)','cases','area','{"High":"Path 1","Medium":"Path 2"}'],['Use a default path','useDefault','check',true],['Default path','defaultPath','text','Default']],
    'Filter':[['Match','match',['All conditions','Any condition'],'All conditions']],
    'Look up':[['Record type','recordType',['Account','Contact'],'Account'],['Domain','lookup','text','{{ account.domain }}']],
    'Enrich contact':[['Enrich','enrich',['Email','Phone','Email and phone'],'Email'],['Refresh existing values','refresh','check',false]],
    'Save account':[['Save to','destination',['Prospects'],'Prospects'],['If the account already exists','duplicates',['Skip existing accounts','Fill missing fields'],'Skip existing accounts']],
    'Save contact':[['Save to','destination',['Prospects'],'Prospects'],['Existing contact','duplicates',['Skip existing contacts','Fill missing fields'],'Skip existing contacts'],['Match contact by','matchBy',['Email','LinkedIn URL'],'Email']],
    'Add to list':[['List name','list','text',''],['Create list if missing','createList','check',false]],
    'Assign owner':[['Assignment','assignment',['One person','Round robin'],'One person'],['Owners','owners','text','Account owner']],
    'For each':[['List field (optional)','items','text',''],['Maximum iterations','maxItems','number',1000]],
    'Merge':[],
    'Wait':[['Duration','duration','number',1],['Unit','unit',['Minutes','Hours','Days'],'Minutes'],['Only during business hours','businessHours','check',false]],
    'Approval':[['Approver','approver',['Agent owner','Account owner'],'Agent owner'],['Notify via','notification',['In app','In app and email','Slack'],'In app'],['If there is no response','timeout',['Keep waiting','Stop after 24 hours','Stop after 72 hours'],'Keep waiting']],
    'Add to campaign':[['Campaign manager','manager',['Sprouts','Outreach'],'Sprouts'],['Campaign','campaign','text',''],['Only contacts with verified emails','verifiedOnly','check',true],['If already in another campaign','existingCampaign',['Skip','Move','Ask each time'],'Skip'],['Require review (external actions always held locally)','holdForApproval','check',true]],
    'Generate personalized message':[['Channel','channel',['Email','LinkedIn','Call script'],'Email'],['Sender','sender','text','Account owner'],['Instructions','prompt','area','']],
    'Post to Slack':[['Channel','channel','text',''],['Message','message','area','']],
    'Update Google Sheet':[['Spreadsheet URL','sheet','text',''],['Worksheet','worksheet','text','Sheet1'],['Row mapping','mapping','area','']],
    'HTTP request':[['Method','method',['GET','POST','PUT','PATCH','DELETE'],'GET'],['URL','url','text',''],['Authentication','auth',['None','Connected credential'],'None'],['Headers / body','body','area','']],
    'AI step':[['Instructions','prompt','area',''],['Model','model',['Workspace default','OpenAI','Anthropic'],'Workspace default'],['Output format','format',['Text','Structured JSON'],'Text'],['Save response as','outputKey','text','response.text']],
    'OpenAI · your key':[['Credential name','credential','text',''],['Model','model','text',''],['Prompt','prompt','area','']],
    'Anthropic · your key':[['Credential name','credential','text',''],['Model','model','text',''],['Prompt','prompt','area','']],
    'Note':[['Markdown','markdown','area',''],['Shade','shade',['Neutral','Lilac','Amber'],'Neutral']]
  };
  Object.entries({
    'Look up':[['First name (contact lookup)','firstName','text','{{ contact.firstName }}'],['LinkedIn URL (contact lookup)','linkedinUrl','text','{{ contact.linkedinUrl }}'],['Last name (contact lookup)','lastName','text','{{ contact.lastName }}']],
    'Save account':[['Domain','domain','text','{{ account.domain }}'],['Company name','companyName','text','{{ account.name }}'],['LinkedIn URL','linkedinUrl','text',''],['Custom fields (JSON)','customFields','area','{}'],['Optional list','list','text','']],
    'Save contact':[['First name','firstName','text','{{ contact.firstName }}'],['Last name','lastName','text','{{ contact.lastName }}'],['Company domain','domain','text','{{ account.domain }}'],['Email','email','text','{{ contact.emailId }}'],['LinkedIn URL','linkedinUrl','text','{{ contact.linkedinUrl }}'],['Title','title','text','{{ contact.title }}'],['Custom fields (JSON)','customFields','area','{}'],['Optional list','list','text','']],
    'Approval':[['Email recipients (preview)','notificationEmails','text',''],['Slack channel (preview)','notificationChannel','text',''],['Review message','message','area','Review the sample before continuing.']],
    'For each':[['Execution order','execution',['Sequential','Parallel'],'Sequential'],['Batch size','batchSize','number',1],['Item variable name','itemVariable','text','item'],['Continue if an iteration fails','continueIteration','check',true]],
    'Generate personalized message':[['Message selection','messageMode',['Single message','Multiple messages'],'Single message'],['Email introduction','emailIntro','check',true],['Email follow-up','emailFollowup','check',false],['Email second follow-up','emailSecond','check',false],['LinkedIn introduction','linkedinIntro','check',false],['LinkedIn follow-up','linkedinFollowup','check',false],['LinkedIn second follow-up','linkedinSecond','check',false],['Call script','callScript','check',false],['Context sources','context','area','Account and contact sample fields'],['Model','model',['Workspace default','Fast','Smart'],'Workspace default']],
    'Update Google Sheet':[['Operation','operation',['Read rows','Get row','Update row','Append row','Append or update row','Delete row','Clear range','Delete sheet','Create spreadsheet','Get spreadsheet','Update matching row'],'Append row'],['Match column (for updates)','matchColumn','text','']],
    'HTTP request':[['Query parameters (JSON)','query','area','{}'],['Headers (JSON, no secrets)','headers','area','{}'],['Response format','response',['JSON','Text'],'JSON'],['Timeout (seconds)','timeoutSeconds','number',30],['Pagination','pagination',['None','Cursor — unsupported'],'None']]
  }).forEach(([type,fields])=>editorCatalog[type].push(...fields));
  const triggerPresets={
    'Pricing page visit':[['Audience','audience',['Any ICP','Tier A only','Tier A and B'],'Tier A and B'],['Visits in 14 days, at least','visitCount','number',2],['Page contains','page','text','/pricing'],['Daily cap','dailyCap','number',20]],
    'Intent surge':[['Topics (comma separated)','topics','text',''],['Minimum score','minimumScore',['Medium','High'],'High'],['Audience','audience',['Any ICP','Tier A only','Tier A and B'],'Tier A and B'],['Daily cap','dailyCap','number',20]],
    'Champion changed jobs':[['Champion definition','champion',['Closed-won contacts','Anyone who replied before'],'Closed-won contacts'],['New role seniority','seniority','text','C-Suite, VP, Director / Head'],['New company','companyFit',['Any','ICP fit only'],'ICP fit only'],['Daily cap','dailyCap','number',10]],
    'Opportunity stage changed':[['From stage','fromStage',['Any','Discovery','Evaluation','Proposal'],'Any'],['To stage','toStage',['Any','Evaluation','Proposal','Closed won','Closed lost'],'Closed lost'],['Owner','owner',['Anyone','Me'],'Anyone']],
    'Closed-lost reactivation':[['Closed lost at least (days)','lostDays','number',90],['Loss reasons (comma separated)','lossReasons','text','Timing, No decision'],['Audience','audience',['Any ICP','Tier A only','Tier A and B'],'Tier A and B'],['Daily cap','dailyCap','number',15]]
  };
  const aiSections={
    'Model & memory':[['Model routing','routing',['Workspace default','Fast','Balanced','Thorough'],'Workspace default'],['Fallback','fallback',['Stop with error','Use workspace fallback'],'Stop with error'],['Memory','memory',['None','Recent records','Per account','Across this run'],'None'],['Recent record limit','memoryLimit','number',5],['Account memory scope','memoryScope',['This agent','All agents'],'This agent']],
    'Output contract':[['Output fields (JSON array)','outputs','area','[{"name":"answer","type":"Text","description":"Answer based on provided context"},{"name":"source","type":"URL","description":"Evidence URL, or unavailable"}]']],
    'Tools & context':[['Web search','toolWeb','check',false],['Read web pages','toolPages','check',false],['Sprouts database','toolDatabase','check',false],['Knowledge base','toolKnowledge','check',false],['Offerings','toolOfferings','check',false],['Delegate to agent','toolAgent','check',false],['HTTP tool','toolHTTP','check',false],['Code tool (configuration only)','toolCode','check',false],['Google Sheets tool','toolSheets','check',false],['Slack tool','toolSlack','check',false],['HubSpot tool','toolHubspot','check',false],['MCP tool','toolMCP','check',false],['Tool options (JSON, no secrets)','toolOptions','area','{}'],['Additional context','context','area','']],
    'Guardrails':[['Require evidence citations','requireCitations','check',true],['Allow Not found','allowNotFound','check',true],['Type validation failure','typeFailure',['Stop with error','Mark record as error','Repair once, then error'],'Stop with error'],['Maximum tool calls','maxToolCalls','number',10],['Maximum iterations','maxIterations','number',5],['Maximum output tokens','maxTokens','number',5000],['Batch size','batchSize','number',10],['Stop at error percentage','errorThreshold','number',20]]
  };
  Object.entries({
    'Save contact':[['Refresh existing contact','refresh','check',false]],
    'Assign owner':[['List name','list','text',''],['Only assign when no owner is set','onlyUnassigned','check',true]],
    'Approval':[['Approvers (comma separated)','approvers','text','Agent owner'],['Timeout duration (0 waits indefinitely)','timeoutDuration','number',0],['Timeout unit','timeoutUnit',['Hours','Days'],'Hours'],['On configured timeout','timeoutAction',['Reject','Approve locally'],'Reject']],
    'Generate personalized message':[['List name','list','text',''],['Follow-up','followUp',['First message','Follow-up 1','Follow-up 2'],'First message'],['Prompt source','promptSource',['Custom','Prompt library'],'Custom'],['Prompt library entry','promptLibrary',['Signal-led opener','Persona pain and proof','Short close'],'Signal-led opener']],
    'Add to campaign':[['Campaign selection','campaignMode',['Fixed','From a field'],'Fixed']],
    'Post to Slack':[['Connection','connection',['Not connected'],'Not connected']],
    'Update Google Sheet':[['Match value','matchValue','text',''],['Range','range','text','A1:Z1000'],['Row number','rowNumber','number',1],['Spreadsheet title','newTitle','text',''],['Connection','connection',['Not connected'],'Not connected']],
    'HTTP request':[['On HTTP error','httpError',['Stop the run','Continue with error'],'Stop the run'],['Include headers and status','includeResponseMetadata','check',false]],
    'AI step':Object.values(aiSections).flat()
  }).forEach(([type,fields])=>editorCatalog[type].push(...fields));
  editorCatalog['Update Google Sheet'].push(['Read direction','majorDimension',['ROWS','COLUMNS'],'ROWS'],['First row contains headers','hasHeaders','check',true],['Row limit (0 reads all)','readLimit','number',0],['Skip rows','skipRows','number',0],['Read filters (JSON)','readFilters','area','{}'],['Match mode','matchMode',['First match','All matches'],'First match']);
  editorCatalog['Approval'].find(f=>f[1]==='timeout')[2].push('Configured duration');
  editorCatalog['Note'].find(f=>f[1]==='shade')[2].push('White');
  function visibleSpec(type,spec,d){
    const key=spec[1],c=d.config;
    if(type==='Generate personalized message'){if(['emailIntro','emailFollowup','emailSecond','linkedinIntro','linkedinFollowup','linkedinSecond','callScript'].includes(key))return c.messageMode==='Multiple messages';if(['channel','followUp'].includes(key))return c.messageMode!=='Multiple messages';}
    if(type==='HTTP request'){if(['pageParameter','firstPage'].includes(key))return c.pagination==='Page number';if(['cursorParameter','cursorPath','cursorStop'].includes(key))return c.pagination==='Cursor';if(key==='pageLimit')return ['Page number','Cursor'].includes(c.pagination);if(key==='credentialLabel')return c.auth!=='None';}
    if(type==='Update Google Sheet'){if(['majorDimension','hasHeaders','readLimit','skipRows','readFilters'].includes(key))return c.operation==='Read rows';if(key==='matchMode')return ['Get row','Update row','Append or update row','Update matching row'].includes(c.operation);if(key==='mapping')return ['Append row','Update row','Append or update row','Update matching row'].includes(c.operation);if(['matchColumn','matchValue'].includes(key))return ['Get row','Update row','Append or update row','Update matching row'].includes(c.operation);if(key==='range')return ['Read rows','Clear range'].includes(c.operation);if(key==='rowNumber')return c.operation==='Delete row';if(key==='newTitle')return c.operation==='Create spreadsheet';if(['sheet','worksheet'].includes(key)&&c.operation==='Create spreadsheet')return false;}
    if(type==='Add to list'&&key==='createList')return c.createList===true;
    if(type==='Switch'&&key==='cases')return false;
    if(type==='Add to campaign'&&key==='campaignField')return c.campaignMode==='From a field';if(type==='Add to campaign'&&key==='campaign')return c.campaignMode!=='From a field';
    if(type==='Generate personalized message'&&key==='prompt')return c.promptSource!=='Prompt library';
    if(type==='Approval'&&key==='approver')return false;
    if(type==='Approval'&&key==='notificationEmails')return /email/i.test(c.notification);if(type==='Approval'&&key==='notificationChannel')return /slack/i.test(c.notification);
    if(['Assign owner','Generate personalized message','Add to campaign'].includes(type)&&key==='list'&&upstreamList(agent(),s.selected))return false;
    if(type==='Look up'&&key==='companyLinkedinUrl')return c.recordType!=='Contact';
    if(type==='Look up'&&['firstName','lastName','linkedinUrl'].includes(key))return c.recordType==='Contact';
    if(type==='Approval'&&['timeoutDuration','timeoutUnit','timeoutAction'].includes(key))return c.timeout==='Configured duration'&&(key!=='timeoutAction'||Number(c.timeoutDuration)>0);
    if(type==='Generate personalized message'&&key==='promptLibrary')return c.promptSource==='Prompt library';
    if(type==='HTTP request'&&key==='body')return !['GET','DELETE'].includes(c.method);
    return true;
  }
  const aiToolSettings={
    toolWeb:[['Maximum search results','webResults','number',5],['Freshness','webFreshness',['Any time','Past week','Past month'],'Past month']],
    toolPages:[['Allowed pages','pageScope',['Account website only','Any public URL'],'Account website only'],['Maximum pages','maxPages','number',3]],
    toolDatabase:[['Search records','databaseEntity',['Accounts','Contacts','Both'],'Accounts']],
    toolKnowledge:[['Knowledge bases (names)','knowledgeBases','text','']],
    toolOfferings:[['Offering names','offeringNames','text','']],
    toolAgent:[['Agent name','delegateAgent','text',''],['Task description','delegateTask','area','']],
    toolHTTP:[['Tool method','toolMethod',['GET','POST'],'GET'],['Tool URL','toolUrl','text','']],
    toolCode:[['Language','codeLanguage',['JavaScript','Python'],'JavaScript'],['Code description (not executed)','codeDescription','area','']],
    toolSheets:[['Spreadsheet reference','toolSheet','text','']],
    toolSlack:[['Slack channel','toolChannel','text','']],
    toolHubspot:[['HubSpot operation','hubspotOperation',['Read','Create','Update'],'Read']],
    toolMCP:[['MCP server URL','mcpUrl','text',''],['Exposed tool names','mcpTools','text','']]
  };
  Object.values(aiToolSettings).flat().forEach(spec=>editorCatalog['AI step'].push(spec));
  function jsonRows(value){try{const rows=JSON.parse(value);return Array.isArray(rows)?rows:[];}catch{return [];}}
  const aiModelNames=['Workspace default','OpenAI','Anthropic','Google Gemini'];
  function aiAttachments(d){const c=d.config,toolNames=aiSections['Tools & context'].filter(f=>f[2]==='check');return `<section class="ag-ai-attachments" aria-label="AI attachments">${[['model','Chat model',c.model==='Not attached'?'':c.model||'Workspace default','sparkle'],['memory','Memory',c.memory==='None'?'':c.memory,'clock'],['tools','Tools',toolNames.filter(f=>c[f[1]]).length+' attached','wrench']].map(([key,label,value,icon])=>`<div class="ag-ai-attachment"><span class="ag-ai-port"></span><strong>${label}</strong><button class="btn ghost" data-ag="ai-attachment" data-key="${key}" aria-label="Configure ${label.toLowerCase()}">${I(icon==='wrench'?'settings':icon)}<span>${E(value||'Add '+label.toLowerCase())}</span>${I(value?'chevR':'plus')}</button></div>`).join('')}</section>`;}
  function aiConfiguration(d,field){
    const c=d.config,section=d.aiAttachment;
    if(section){let content='';
      if(section==='model')content=field('Chat model','model',[...aiModelNames,'Not attached'],'Workspace default')+(c.model!=='Not attached'?(c.model==='Workspace default'?field('Model tier','routing',['Fast','Balanced','Thorough'],'Balanced'):field('Credential label (no secrets)','aiCredential','text','')+field('Model identifier','aiModelId','text',''))+field('Creativity','creativity',['Precise','Balanced','Creative'],'Precise')+field('Fallback','fallback',['Stop with error','Use workspace fallback'],'Stop with error'):'');
      if(section==='memory')content=aiSections['Model & memory'].filter(f=>f[1].startsWith('memory')).filter(f=>!(f[1]==='memoryLimit'&&c.memory!=='Recent records')&&!(f[1]==='memoryScope'&&c.memory!=='Per account')).map(f=>field(...f)).join('');
      if(section==='tools')content=`<div class="ag-ai-tool-picker">${aiSections['Tools & context'].filter(f=>f[2]==='check').map(f=>`<button class="btn ghost ${c[f[1]]?'on':''}" data-ag="ai-tool-open" data-key="${f[1]}" aria-pressed="${!!c[f[1]]}">${toolBrands[f[1]]?I(toolBrands[f[1]]):''}<span>${E(f[0])}</span>${I(c[f[1]]?'check':'plus')}</button>`).join('')}</div>`;
      if(aiToolSettings[section])content=`<h3>${E(aiSections['Tools & context'].find(f=>f[1]===section)[0])}</h3>`+aiToolSettings[section].map(f=>field(...f)).join('')+field('Description for the agent',section+'Description','area','')+btn('Remove tool','ai-tool-remove','ghost','trash',`data-key="${section}"`);
      return `<div class="ag-attachment-editor">${btn('Back to AI step','ai-attachment','ghost','chevL','data-key=""')}${content}<p class="ag-settings-hint">Local configuration only. Connections are disconnected; no model, memory or tool is used.</p></div>`;
    }
    const base=field('Prompt source','inputMode',['Define below','Each input record'],'Define below')+field('Instructions','prompt','area','')+field('Output format','format',['Text','Structured JSON','Markdown'],'Text')+(c.format!=='Structured JSON'?field('Save response as','outputKey','text','response.text'):'');
    const outputs=c.format==='Structured JSON'?`<section class="ag-output-contract"><h3>Output fields</h3>${jsonRows(c.outputs).map((r,i)=>`<div class="ag-contract-row" data-patch-key="output-${i}"><div class="ag-rule-heading"><strong>Field ${i+1}</strong>${iconBtn('Remove output field '+(i+1),'ai-output-remove','x',`data-index="${i}"`)}</div><label>Name<input class="ag-input" data-output="${i}" data-part="name" value="${E(r.name||'')}"></label><label>Type<select class="ag-input" data-output="${i}" data-part="type">${['Text','Yes / No','Number','URL','Date','Score 0–100','Pick one'].map(t=>`<option ${r.type===t?'selected':''}>${t}</option>`).join('')}</select></label><label class="ag-contract-wide">Description<input class="ag-input" data-output="${i}" data-part="description" value="${E(r.description||'')}"></label>${r.type==='Pick one'?`<label class="ag-contract-wide">Choices, comma separated<input class="ag-input" data-output="${i}" data-part="options" value="${E((r.options||[]).join(', '))}"></label>`:''}</div>`).join('')}${btn('Add output field','ai-output-add','ghost','plus')}<details class="ag-editor-disclosure"><summary>Schema preview${I('chevD')}</summary><pre>${E(JSON.stringify(Object.fromEntries(jsonRows(c.outputs).map(r=>[r.name,{type:r.type,value:null,...(r.options?{options:r.options}:{})}])),null,2))}</pre></details></section>`:'';
    return base+outputs+`<details class="ag-editor-disclosure ag-ai-section" data-disclosure="aiSection3" ${d.aiSection3?'open':''}><summary><strong>Options & guardrails</strong>${I('chevD')}</summary><div>${aiSections.Guardrails.filter(f=>f[1]!=='inputMode').map(f=>field(...f)).join('')}</div></details>`;
  }
  function switchConfiguration(d,field){const rows=jsonRows(d.config.caseRules);return field('Field','switchField','text','{{ account.icpFitmentScore }}')+`<h3>Cases</h3>${rows.map((r,i)=>`<div class="ag-contract-row" data-patch-key="case-${i}"><div class="ag-rule-heading"><strong>Case ${i+1}</strong>${iconBtn('Remove case '+(i+1),'switch-remove','x',`data-index="${i}"`)}</div><label>Operator<select class="ag-input" data-case="${i}" data-part="operator">${['Equals','Not equal','Contains','Not contains','Greater than','Less than','Is set','Matches regex','Starts with','Ends with'].map(t=>`<option ${r.operator===t?'selected':''}>${t}</option>`).join('')}</select></label><label>Value<input class="ag-input" data-case="${i}" data-part="value" value="${E(r.value||'')}" ${r.operator==='Is set'?'disabled':''}></label><label class="ag-contract-wide">Output path<input class="ag-input" data-case="${i}" data-part="path" value="${E(r.path||'')}"></label></div>`).join('')}${btn('Add case','switch-add','ghost','plus')}${field('Use a default path','useDefault','check',true)}${d.config.useDefault!==false?field('Default path','defaultPath','text','Default'):''}`;}
  function configureTemplate(a){
    if(a.name==='Pricing-intent → outreach'){configurePricing(a);return;}
    const plans={
      'Inbound lead qualification':['Contact added',['Look up','Account criteria','Enrich contact','Add to list','Assign owner']],
      'De-anonymize website visitors':['Account changed',['Look up','Account criteria','Save account']],
      'Multi-thread top accounts':['Manual start',['Find contacts','Enrich contact','Generate personalized message','Approval','Add to campaign']],
      'Event attendee follow-up':['Manual start',['Enrich contact','Contact criteria','Generate personalized message','Approval','Add to campaign']],
      'LinkedIn engagement cadence':['Manual start',['Find contacts','Generate personalized message','Approval','Wait']],
      'Account deep research':['Manual start',['AI step','Save account']],
      'Buyer committee mapping':['Manual start',['Find contacts','AI step','Save contact']],
      'Tech stack monitor':['Account changed',['Look up','AI step','Post to Slack']],
      'Pipeline velocity monitor':['Schedule · daily 8:00am',['Look up','AI step','Approval']],
      'Deal room prep':['Manual start',['Look up','Find contacts','AI step']],
      'Re-engage closed-lost accounts':['Closed-lost reactivation',['AI step','Find contacts','Generate personalized message','Approval','Add to campaign']],
      'Churned account re-activation':['Intent surge',['Look up','Find contacts','Add to list','Assign owner']],
      'AI lead routing':['Contact added',['Look up','AI step','Add to list','Assign owner']],
      'CRM data hygiene':['Contact changed',['Look up','Enrich contact','Approval','Save contact']]
    };
    const [trigger,names]=plans[a.name];a.trigger=trigger;
    a.triggerConfig={...Object.fromEntries((triggerPresets[trigger]||[]).map(f=>[f[1],f[3]]))};
    if(trigger==='Account changed')a.triggerConfig=a.name==='Tech stack monitor'?{eventType:'Tech stack found',technologies:'Choose target technologies'}:{eventType:'Website visit',visitCount:2,recency:'7',page:'/pricing',funnel:'Any'};
    if(trigger==='Intent surge')a.triggerConfig.topics='Choose intent topics';
    if(trigger.startsWith('Schedule'))a.triggerConfig={frequency:'Weekdays',time:'08:00',timezone:'Asia/Kolkata'};
    a.steps=names.map(type=>{const c={...stepDefaults(type)};
      if(type==='Find contacts')Object.assign(c,contactDefaults);
      if(type==='Account criteria')c.rules=[{field:'account.icpPredictionScore',operator:'Greater than',value:'79'}];
      if(type==='Contact criteria')c.rules=[{field:'contact.emailVerified',operator:'Equals',value:'true'}];
      if(['AI step','Generate personalized message'].includes(type))c.prompt=a.description+' Use only provided evidence; return Not found for unavailable facts.';
      if(['Add to list','Generate personalized message','Assign owner'].includes(type))c.list=a.name+' · review';
      if(type==='Generate personalized message'&&a.name==='LinkedIn engagement cadence')c.channel='LinkedIn';
      if(type==='Add to campaign')c.campaign='Choose a campaign';
      if(type==='Post to Slack'){c.channel='#choose-channel';c.message='Review {{ account.name }}: technology signal requires verification.';}
      if(type==='Look up'&&trigger.startsWith('Contact'))c.recordType='Contact';
      return {...makeStep(type),config:c};
    });
  }
  Object.entries({
    'HTTP request':[['Credential label (no secrets)','credentialLabel','text',''],['Page parameter','pageParameter','text','page'],['First page','firstPage','number',1],['Maximum pages','pageLimit','number',10],['Cursor query parameter','cursorParameter','text','cursor'],['Next cursor response path','cursorPath','text','pagination.nextCursor'],['Stop when cursor is empty','cursorStop','check',true]],
    'Add to campaign':[['Campaign name field','campaignField','text','{{ row.Campaign }}']],
    'AI step':[['System message','systemMessage','area',''],['Return intermediate steps','intermediateSteps','check',false],['Prompt source','inputMode',['Define below','Each input record'],'Define below']],
    'Switch':[['Case conditions (JSON array)','caseRules','area','[]']]
  }).forEach(([type,fields])=>editorCatalog[type].push(...fields));
  editorCatalog['HTTP request'].find(f=>f[1]==='pagination')[2].push('Page number','Cursor');
  editorCatalog['HTTP request'].find(f=>f[1]==='auth')[2].push('Bearer token reference','Basic credential reference','API key header reference');
  editorCatalog['Approval'].find(f=>f[1]==='notification')[2].push('Email','In app and Slack','Email and Slack','In app, email and Slack');
  aiSections['Guardrails'].push(...editorCatalog['AI step'].slice(-3));
  editorCatalog['AI step'].find(f=>f[1]==='model')[2].push('Google Gemini','Not attached');
  editorCatalog['AI step'].push(['Credential label','aiCredential','text',''],['Model identifier','aiModelId','text',''],['Creativity','creativity',['Precise','Balanced','Creative'],'Precise']);
  aiToolSettings.toolCode.push(['Code (not executed)','codeSource','area','']);
  aiToolSettings.toolMCP.push(['Tools to expose','mcpMode',['All','Pick'],'All'],['Credential label (no secrets)','mcpCredential','text','']);
  for(const key of ['toolSheets','toolSlack','toolHubspot'])aiToolSettings[key].push(['Action',key+'Action',['Let the agent choose','Read','Create','Update'],'Read'],['Connection label (disconnected)',key+'Connection','text','']);
  for(const type of ['OpenAI · your key','Anthropic · your key'])editorCatalog[type].push(['Operation','providerOperation',['Chat completion'],'Chat completion'],['Maximum output tokens','providerMaxTokens','number',1000],['Temperature','temperature','number',0.7]);
  editorCatalog['AI step'].find(f=>f[1]==='format')[2].push('Markdown');
  editorCatalog['Social signal']=[['Query','socialQuery','area',''],['Keywords (up to 10, comma separated)','keywords','text',''],['Maximum posts','maxPosts','number',20]];
  Object.entries({'HTTP request':[['Ignore SSL errors','ignoreSsl','check',false],['Follow redirects','followRedirects','check',true],['Maximum redirects','maxRedirects','number',21],['Request retries','requestRetries','number',3],['Request batch size (0 means no batching)','httpBatchSize','number',0],['Proxy URL (optional)','proxy','text','']],'Look up':[['Company LinkedIn URL','companyLinkedinUrl','text','']],'Save contact':[['Companies','companies','text','']],'Add to campaign':[['List name','list','text','']]}).forEach(([type,fields])=>editorCatalog[type].push(...fields));
  function stepDefaults(type){return {...Object.fromEntries((editorCatalog[type]||[]).map(spec=>[spec[1],spec[3]])),...(type==='Add to campaign'?{portContract:'success-error'}:{})};}
  function upstreamList(a,id){
    if(!a)return null;if(a.graph)return graphList(a,id);const index=a.steps.findIndex(st=>st.id===id);
    for(let i=index-1;i>=0;i--){const st=a.steps[i],type=st.type||st.name;if(['If / else','Switch','Merge','For each'].includes(type))return null;if(['Add to list','Save account','Save contact','Find contacts','Generate personalized message','Assign owner'].includes(type)&&String(st.config?.list||'').trim())return st.config.list;}
    return a.triggerConfig?.eventType==='Added to list'?a.triggerConfig.list||null:null;
  }
  function outputTypes(st){if(st.type==='Find contacts')return {contacts:'Array'};if(st.type==='If / else')return {result:'Boolean'};if(st.type==='AI step'&&st.config?.format==='Structured JSON')try{return Object.fromEntries(JSON.parse(st.config.outputs).map(o=>['response.'+o.name,o.type]));}catch{}return {};}
  function outputFields(st){
    const c=st.config||{};if(st.type==='Social signal')return {};if(st.type==='If / else')return {result:null};if(st.type==='Find contacts')return {...personSample,contacts:null};if(st.type==='For each')return {[`${c.itemVariable||'item'}.value`]:null,[`${c.itemVariable||'item'}.index`]:null};const contract={'Save account':['account.primaryKey','account.name','account.domain'],'Save contact':['contact.primaryKey','contact.firstName','contact.lastName','contact.title','contact.emailId','contact.linkedinUrl'],'Add to list':['status','listName','contactId','customerId','addedAt','list.id','list.name'],'Assign owner':['contact.contactOwner'],'For each':['item.value','item.index'],'Approval':['approval.decision','approval.approver','approval.decidedAt'],'Post to Slack':['slack.ts'],'Update Google Sheet':['sheet.row'],'HTTP request':c.includeResponseMetadata?['response.status','response.body','response.headers']:['response.body'],'Add to campaign':['push.status','push.sequenceName','push.pushedTime'],'Generate personalized message':['message.subject','message.body','message.type']};if(contract[st.type])return Object.fromEntries(contract[st.type].map(k=>[k,null]));
    if(st.type==='Look up')return c.recordType==='Contact'?personSample:{...accountSample,'account.technologies':[],'account.summary':null,'account.employeesByDept':{}};
    if(st.type==='AI step'){if(st.config?.format==='Structured JSON')try{return {...Object.fromEntries(JSON.parse(st.config.outputs).map(o=>['response.'+o.name,null])),model:null,query:st.config.prompt||null,timestamp:null};}catch{}return {[st.config?.outputKey||'response.text']:null,'response.status':'Not executed',model:null,query:st.config?.prompt||null,timestamp:null};}
    return stepFields(st.type||st.name);
  }
  function triggerInputFields(a){
    if(a.trigger==='Campaign reply')return {};
    if(a.trigger==='Webhook'){try{const fields={};const flatten=(o,p='')=>Object.entries(o).forEach(([k,v])=>{if(['__proto__','constructor','prototype'].includes(k))return;const path=p?p+'.'+k:k;if(v&&typeof v==='object'&&!Array.isArray(v))flatten(v,path);else fields[path]=v;});const payload=JSON.parse(a.triggerConfig?.sampleJson||'{}');flatten(payload);flatten(payload,'body');fields['headers.user-agent']=null;return fields;}catch{return {};}}
    if(a.trigger.startsWith('Contact')||a.trigger==='Champion changed jobs'||a.triggerConfig?.scope==='Selected contacts')return {...accountSample,...personSample};
    if(a.trigger.startsWith('Schedule'))return {triggeredAt:null,scheduleType:a.triggerConfig?.frequency||null,nextExecution:null,'trigger.scheduledTime':null,'trigger.runCount':null};
    if(a.trigger==='Google Sheet row added'){let row;try{row=JSON.parse(a.triggerConfig?.sampleRow||'{}');}catch{row={};}return Object.fromEntries(Object.entries(Object.keys(row).length?row:{'First Name':null,'Last Name':null,'Account Name':null,'Domain':null,'Job Title':null,'Email ID':null,'Contact LinkedIn URL':null,'Industry':null,'Contact Country':null,'Campaign':null}).map(([k,v])=>['row.'+k,v]));}
    return {...accountSample,...(a.referenceVersion==='pricing-v2'?stepFields('Trigger'):{}),...(a.trigger==='Pricing page visit'||a.triggerConfig?.eventType==='Website visit'?{'account.visits':null,'account.lastVisited':null,'account.pagesVisited':[]}:{}),...(a.trigger==='Account changed'?{'account.updatedEvent':[]}:{}),...(a.triggerConfig?.eventType==='AI signal found'?{'account.aiSignalSentiment':null}:{}),...(a.triggerConfig?.eventType==='Tech stack found'?{'account.technologies':[]}: {})};
  }
  function editorInput(a){
    if(s.selected==='trigger')return [];
    const index=a.steps.findIndex(st=>st.id===s.selected),prior=a.graph?a.steps.filter(st=>graphAncestors(a,s.selected).has(st.id)):a.steps.slice(0,index);
    return prior.map((st,i)=>({name:`${i+1} · ${st.name}`,source:{label:st.name===st.type?nodeLabel(st.type):st.name,context:'Step '+(a.steps.indexOf(st)+1)+' output',icon:libraryIcons[st.type]||stepIcon(st.type),family:stepFamily(st.type),tone:nodeTone(st.type)},fields:outputFields(st),types:outputTypes(st)})).reverse().concat([{name:'Trigger · '+a.trigger,source:{label:triggerLabel(a.trigger),context:'Workflow trigger',icon:triggerIcon(a.trigger),family:triggerFamily(a.trigger),tone:triggerTone(a.trigger)},fields:triggerInputFields(a)}]);
  }
  function connectorReferenceValid(key,value){return (key==='connection'||key.endsWith('Connection'))&&typeof value==='string'&&/^[a-z][a-z0-9-]*$/.test(value)&&(!window.SproutsConnectors||window.SproutsConnectors.get().some(x=>x.id===value));}
  function resourceSpec(d,key,type){
    const fixtures={list:['Pricing-intent · US','Q4 health systems','Events · demo','Closed-lost review'],owners:['Account owner','Agent owner','Demo owner A','Demo owner B'],approvers:['Agent owner','Account owner','Demo reviewer'],sender:['Account owner','Demo sender'],campaign:['Pricing-intent fast follow','Demo nurture campaign','Closed-lost review'],channel:['#demo-revenue','#demo-reviews','#demo-signals'],toolChannel:['#demo-revenue','#demo-reviews'],knowledgeBases:['Product docs','Case studies','Competitive notes','Pricing FAQ'],offeringNames:['Offerings','Pain points','Proof points'],delegateAgent:agents.filter(x=>x.id!==agent()?.id).map(x=>x.name),credential:['Demo OpenAI reference','Demo Anthropic reference'],aiCredential:['Demo '+(d.config.model||'model')+' reference'],credentialLabel:['Demo HTTP credential reference'],mcpCredential:['Demo MCP reference'],sheet:['https://docs.google.com/spreadsheets/d/demo-accounts'],toolSheet:['Demo accounts sheet']};
    if(key==='source'&&d.trigger==='Campaign reply')return {items:fixtures.campaign};
    if(key==='source'&&d.trigger==='Google Sheet row added')return {items:fixtures.sheet};
    if(key==='context'&&d.type==='Generate personalized message')return {items:['Offerings','Knowledge base','Pain points'],multi:true};
    if(key==='signal')return {items:['Hiring a revenue-cycle leader','New EHR rollout','Competitive pressure','Denials rising','Expansion or M&A']};
    if(key==='technologies')return {items:['Epic','Cerner','Meditech','Salesforce','Workday','Snowflake'],multi:true};
    if(key==='topics')return {items:['Revenue cycle management','Denials management','Patient access','Prior authorization','Coding automation'],multi:true};
    if(key==='channel'&&d.type==='Generate personalized message')return null;
    if(key==='connection'||key.endsWith('Connection'))return {items:['Not connected'],connection:true};
    if(key==='icp')return {items:Array.isArray(type)?type:['Any ICP','Mid-market hospitals · US','Health systems · 1k–5k beds'],strict:Array.isArray(type)};
    if(!fixtures[key])return null;return {items:fixtures[key],multi:['owners','approvers','knowledgeBases','offeringNames'].includes(key)};
  }
  function resourceField(label,key,value,d,spec){const v=String(d.config[key]??value??''),values=v.split(',').map(x=>x.trim()).filter(Boolean),open=d.resourceKey===key;
    if(spec.connection){const connection=window.SproutsConnectors?.get().find(x=>x.id===v),action=/Post to Slack|Update Google Sheet/.test(d.type||'')?'write':/create|update|write/i.test(d.config[key.replace('Connection','Action')]||'')?'write':'read',status=connection?window.SproutsConnectors.readiness(connection.id,action):'Needs connection';return `<section class="ag-resource-connection"><span class="ag-resource-provider" aria-hidden="true">${connection?.logo?brandImage(connection.logo,connection.id):I('plug')}</span><div><strong>${E(label.replace(' (disconnected)',''))}</strong><p>${connection?E(connection.name)+' · ':''}<span class="pill ${status==='Ready'?'hi':status==='Needs permission'?'stage':'md'}">${E(status)}</span></p></div>${connection&&['Needs permission','Blocked'].includes(status)&&window.SproutsConnectors.canManage(connection.id)?`<button class="btn ghost sm" data-ag="connector-permissions" data-connector="${connection.id}">Review permissions</button>`:''}<button class="btn ghost sm" data-ag="connector-choose" data-key="${key}">${connection?'Change connector':'Connect a tool'}</button></section>`;}

    return `<div class="ag-contact-field ag-resource-field" data-patch-key="resource-${key}"><label><span>${E(label)}</span><div class="ag-resource-control"><input class="ag-input" data-setting="${key}" data-editor-field="${key}" value="${E(v)}" ${spec.strict?'readonly':''} placeholder="Choose a demo resource or enter a reference"><button class="btn ghost sm" data-ag="resource-toggle" data-key="${key}" aria-label="Choose ${E(label)}" aria-expanded="${open}">${I('chevD')}</button></div></label>${spec.multi&&values.length?`<div class="ag-resource-chips">${values.map(x=>`<button class="btn ghost sm" data-ag="resource-remove" data-key="${key}" data-value="${E(x)}" aria-label="Remove ${E(x)}">${E(x)}${I('x')}</button>`).join('')}</div>`:''}${open?`<div class="ag-resource-picker" role="group" aria-label="${E(label)} demo resources"><header><strong>Demo resources</strong><span>Not connected</span></header><input class="ag-input" data-resource-search="${key}" aria-label="Search ${E(label)}" placeholder="Search demo resources"><div class="ag-resource-options">${spec.items.map(x=>`<button class="pop-item" data-ag="resource-choice" data-key="${key}" data-value="${E(x)}" data-multi="${!!spec.multi}" aria-pressed="${spec.multi?values.includes(x):v===x}"><span>${E(x)}</span>${I((spec.multi?values.includes(x):v===x)?'check':'plus')}</button>`).join('')}</div><p class="ag-resource-no-match" hidden>No matching demo resources. You can enter a reference above.</p><button class="btn ghost sm" data-ag="resource-toggle" data-key="${key}">Done</button></div>`:''}</div>`;
  }
  const mapKeys=['customFields','query','headers','mapping'];
  function mappingRows(d,key){d.mappingRows??={};if(!d.mappingRows[key]){try{const obj=JSON.parse(d.config[key]||'{}');if(!obj||typeof obj!=='object'||Array.isArray(obj))return null;d.mappingRows[key]=Object.entries(obj).map(([name,value])=>({name,type:typeof value==='number'?'Number':typeof value==='boolean'?'Boolean':typeof value==='object'?'JSON':'Text',value:typeof value==='object'?JSON.stringify(value):String(value??'')}));}catch{return null;}}return d.mappingRows[key];}
  function mappingValue(row){return row.type==='Number'?Number(row.value):row.type==='Boolean'?row.value==='true':row.type==='JSON'?JSON.parse(row.value):row.value;}
  function syncMapping(d,key){const rows=mappingRows(d,key);if(!rows)return;const entries=rows.map(r=>{try{return [r.name,mappingValue(r)];}catch{return [r.name,r.value];}});d.config[key]=JSON.stringify(Object.fromEntries(entries));}
  function mappingErrors(d){const errors={};for(const [key,rows] of Object.entries(d.mappingRows||{})){const names=rows.map(r=>r.name.trim());if(names.some(n=>!n||['__proto__','constructor','prototype'].includes(n))||new Set(names).size!==names.length)errors[key]='Use unique, nonempty field names.';for(const r of rows){if(r.type==='Number'&&(!r.value.trim()||!Number.isFinite(Number(r.value))))errors[key]='Enter a valid number for '+(r.name||'this field')+'.';if(r.type==='Boolean'&&!['true','false'].includes(r.value))errors[key]='Use true or false for '+(r.name||'this field')+'.';if(r.type==='JSON')try{JSON.parse(r.value);}catch{errors[key]='Enter valid JSON for '+(r.name||'this field')+'.';}}}return errors;}
  function mappingEditor(label,key,d){const rows=mappingRows(d,key);if(!rows)return null;const inputs=editorInput(agent());return `<section class="ag-mapping-editor" data-patch-key="mapping-${key}"><h3>${E(label.replace(/ \(JSON.*\)/,''))}</h3>${rows.length?'':'<p class="ag-settings-hint">No fields mapped.</p>'}${rows.map((r,i)=>`<div class="ag-mapping-row" data-patch-key="map-${key}-${i}"><label>Field<input class="ag-input" data-map-key="${key}" data-map-index="${i}" data-map-part="name" value="${E(r.name)}" aria-label="${E(label)} field ${i+1}"></label><label>Type<select class="ag-input" data-map-key="${key}" data-map-index="${i}" data-map-part="type">${['Text','Number','Boolean','JSON'].map(t=>`<option ${t===r.type?'selected':''}>${t}</option>`).join('')}</select></label><label class="ag-mapping-value">Value<div class="ag-resource-control"><input class="ag-input" data-map-key="${key}" data-map-index="${i}" data-map-part="value" value="${E(r.value)}" aria-label="${E(label)} value ${i+1}"><button class="btn ghost sm" data-ag="mapping-picker" data-key="${key}" data-index="${i}" aria-label="Map ${E(label)} value ${i+1}" aria-expanded="${d.mappingPick===key+':'+i}">{ }</button></div></label>${iconBtn('Remove '+label+' field '+(i+1),'mapping-remove','x',`data-key="${key}" data-index="${i}"`)}${d.mappingPick===key+':'+i?`<div class="ag-mapping-choices"><strong>Use an input field</strong>${inputs.map(g=>`<span>${E(g.name)}</span>${Object.keys(g.fields).map(path=>btn(E(path),'mapping-value','ghost sm','',`data-key="${key}" data-index="${i}" data-path="${E(path)}"`)).join('')}`).join('')}${btn('Cancel','mapping-picker','ghost sm','','data-key=""')}</div>`:''}</div>`).join('')}${btn(key==='mapping'?'Add column':key==='query'?'Add parameter':key==='headers'?'Add header':'Add custom field','mapping-add','ghost sm','plus',`data-key="${key}"`)}<details class="ag-mapping-json"><summary>JSON preview</summary><pre>${E(JSON.stringify(JSON.parse(d.config[key]||'{}'),null,2))}</pre></details></section>`;}

  function editorField(label,key,type,value,d){
    if(mapKeys.includes(key)){const mapped=mappingEditor(label,key,d);if(mapped!==null)return mapped;}
    const resource=resourceSpec(d,key,type);if(resource)return resourceField(label,key,value,d,resource);
    const v=d.config[key]??value,attrs=`data-setting="${key}" data-editor-field="${key}"`;
    if(key==='onError')return `<fieldset class="ag-contact-field"><legend>${E(label)}</legend><div class="ag-editor-error-options" role="group" aria-label="On error">${type.map((x,i)=>`<button type="button" class="${v===x?'on':''}" data-ag="editor-error-choice" data-value="${E(x)}" aria-label="${E(x)}" aria-pressed="${v===x}"><span class="ag-runtime-icon tone-${['stop','skip','retry'][i]}">${I(['x','arrowR','refresh'][i])}</span><span>${['Stop agent','Skip record','Retry + skip'][i]}</span></button>`).join('')}</div></fieldset>`;
    if(key==='sourceOrder')return `<fieldset class="ag-contact-field ag-source-preference"><legend>${E(label)}</legend><div class="ag-contact-choices">${type.map(x=>`<button class="btn ghost sm" data-ag="settings-choice" data-key="sourceOrder" data-value="${E(x)}" aria-pressed="${v===x}">${E(x)}</button>`).join('')}</div></fieldset>`;
    if(key==='enrich')return `<fieldset class="ag-contact-field"><legend>${E(label)}</legend><div class="ag-enrich-options" role="group" aria-label="Enrich">${type.map((x,i)=>`<button type="button" class="${v===x?'on':''}" data-ag="settings-choice" data-key="enrich" data-value="${E(x)}" aria-pressed="${v===x}">${I(['mail','phone','mail'][i])}<span>${E(x)}</span></button>`).join('')}</div></fieldset>`;
    if(type==='check')return `<label class="ag-contact-check"><input type="checkbox" ${attrs} ${v?'checked':''}><span>${E(label)}</span></label>`;
    if(Array.isArray(type))return settingsSelect(label,key,v,type,'');
    const control=type==='area'?`<textarea class="ag-input" ${attrs} rows="4">${E(v)}</textarea>`:`<input class="ag-input" ${attrs} type="${type}" ${type==='number'?'min="1" step="1"':''} value="${E(v)}">`;
    const mapping=!d.trigger&&['text','area'].includes(type)?`<button type="button" class="ag-editor-map-button" data-ag="editor-map-menu" data-key="${key}" aria-label="Map ${E(label)} from an input field" aria-expanded="${editorMapping===key}">{ }</button>`:'';
    const picker=editorMapping===key?`<div class="ag-editor-field-picker"><strong>Use an input field</strong>${editorInput(agent()).map(g=>`<span>${E(g.name)}</span>${Object.keys(g.fields).map(path=>btn(E(path),'editor-map-field','ghost sm','',`data-key="${key}" data-path="${E(path)}"`)).join('')}`).join('')}</div>`:'';
    return `<div class="ag-contact-field"><label><span>${E(label)}</span>${control}</label>${mapping}${picker}</div>`;
  }
  function conditionEditor(d,inputs,field,optional=false){const type=d.type||'Trigger';
      const rows=d.config.rules||(optional?[]:[{field:type==='Contact criteria'?'contact.department':'account.country',operator:'Equals',value:''}]);
      return `<div class="ag-conditions-intro"><div><h3>Conditions</h3><p>Choose which records continue to the next step.</p></div>${field('Match','match',type==='If / else'?['All conditions']:['All conditions','Any condition'],'All conditions')}</div><div class="ag-condition-list">`+rows.map((r,i)=>`<div class="ag-editor-rule" data-patch-key="rule-${i}"><div class="ag-rule-heading"><span class="ag-editor-rule-number">${i+1}</span><strong>${i===0?'When':d.config.match==='Any condition'?'Or':'And'}</strong>${iconBtn('Remove condition '+(i+1),'editor-remove-rule','x',`data-index="${i}"`)}</div><div class="ag-rule-field"><label>Field path<input class="ag-input" aria-label="Condition ${i+1} field" aria-describedby="agFieldHelp${i}" data-rule="${i}" data-part="field" value="${E(r.field)}" placeholder="e.g. account.lastVisitedPath"></label><div class="ag-field-help"><div class="ag-field-picker ag-select-wrap"><button class="ag-link" data-ag="settings-menu" data-key="ruleField${i}" aria-expanded="${s.dropdown==='ruleField'+i}">Choose field${I('chevD')}</button>${s.dropdown==='ruleField'+i?`<div class="ag-dropdown ag-field-choices" role="dialog" aria-label="Choose an available field"><label class="ag-search fr-search">${I('search')}<input id="agFieldSearch" aria-label="Search available fields" placeholder="Search field names" autocomplete="off"></label><div role="listbox" aria-label="Available fields">${[...new Set(inputs.flatMap(g=>Object.keys(g.fields)))].map(path=>`<button class="pop-item" role="option" aria-selected="${path===r.field}" data-ag="rule-field-choice" data-index="${i}" data-value="${E(path)}">${E(path)}</button>`).join('')}</div><span class="ag-field-no-match" hidden>No matching fields. You can type a custom path.</span></div>`:''}</div><small id="agFieldHelp${i}">or enter a custom path.</small></div></div><div class="ag-editor-pair">${settingsSelect('Operator','ruleOperator'+i,r.operator,['Equals','Not equal','Contains','Not contains','Greater than','Less than','Is set','Matches regex'],'')}<label>Value<input class="ag-input" aria-label="Condition ${i+1} value" data-rule="${i}" data-part="value" value="${E(r.value)}" ${r.operator==='Is set'?'disabled placeholder="No value needed"':''}></label></div></div>`).join('')+`</div>`+btn('Add condition','editor-add-rule','ghost','plus');
  }
  const accountFilterGroups=[['Account fit','categoryFit',[['ICP fit','account.icpFitmentScore'],['ICP score','account.icpPredictionScore','number']]],['Lists & companies','categoryLists',[['List','account.listName'],['Company name','account.name'],['Domain','account.domain']]],['Location','categoryLocation',[['Country','account.country']]],['Industry','categoryIndustry',[['Industry','account.industry']]],['Employee count','users',[['Employees','account.noOfEmployee','number']]],['Technology','categoryTechnology',[['Technology','account.technologies']]],['Revenue & funding','categoryFunding',[['Revenue','account.revenue'],['Funding stage','account.latestFundingStage']]],['Website activity','categoryWebsite',[['Visited page','account.lastVisitedPath'],['Days since visit','account.daysSinceVisit','number'],['Visit count','account.visits','number']]],['Buying intent','categoryIntent',[['Intent topic','account.intentTopics'],['Active intent','account.hasActiveIntent'],['Intent score','account.intentScore']]],['Ownership & CRM','user',[['Owner','account.owner'],['Already in CRM','account.inCRM']]]];
  const contactFilterGroups=[['Persona & fit','categoryFit',[['Persona','contact.persona'],['ICP fit','contact.icpFitmentScore']]],['Location','categoryLocation',[['Country','contact.country']]],['Role','categoryRole',[['Job title','contact.title'],['Department','contact.department'],['Seniority','contact.seniority']]],['Contact details','mail',[['Email','contact.emailId'],['Verified email','contact.emailVerified'],['LinkedIn URL','contact.linkedinUrl']]],['Company','building',[['Company name','contact.companyName'],['Company domain','contact.companyDomain']]],['Lists & owner','user',[['List','contact.listName'],['Owner','contact.contactOwner']]]];
  accountFilterGroups.push(['LinkedIn presence','li',[['Company LinkedIn URL','account.linkedinUrl']]],['Employee by department','categoryDepartments',[['Department','account.employeeDepartment'],['Department employees','account.departmentEmployeeCount','number']]],['Signals','categorySignals',[['AI signal','account.aiSignal'],['Signal sentiment','account.signalSentiment']]],['Business type','categoryBusiness',[['B2B or B2C','account.businessType'],['Government organization','account.isGovernment'],['Product or service','account.productOrService'],['For profit','account.isForProfit']]],['Custom fields','categoryCustom',[['Custom field value','account.customFields.value']]]);
  contactFilterGroups.push(['Contact history','clock',[['Last activity','contact.lastActivity'],['Campaign membership','contact.inCampaign']]],['Custom fields','categoryCustom',[['Custom field value','contact.customFields.value']]]);
  function productCriteria(d,inputs,field){
    if(d.criteriaMode==='advanced')return `<div class="ag-criteria-back">${btn('Back to account filters','criteria-mode','ghost','chevL','data-value="filters"')}</div>`+conditionEditor(d,inputs,field);
    const groups=d.type==='Contact criteria'||d.trigger?.startsWith('Contact')?contactFilterGroups:accountFilterGroups,rows=d.config.rules||[],known=new Set(groups.flatMap(g=>g[2].map(f=>f[1])));
    const renderRule=(r,i,label,kind)=>`<div class="ag-editor-rule ag-product-rule" data-patch-key="rule-${i}"><div class="ag-rule-heading"><span class="ag-editor-rule-number">${i+1}</span><strong>${E(label)}</strong></div><div class="ag-editor-pair">${settingsSelect('Operator','ruleOperator'+i,r.operator,kind==='number'?['Equals','Not equal','Greater than','Less than','Is set']:['Equals','Not equal','Contains','Not contains','Is set','Matches regex'],'')}<label><span class="ag-rule-control-label">Value</span><input class="ag-input" data-rule="${i}" data-part="value" aria-label="Condition ${i+1} value" value="${E(r.value)}" ${r.operator==='Is set'?'disabled placeholder="No value needed"':''}></label></div>${iconBtn('Remove condition '+(i+1),'editor-remove-rule','x',`data-index="${i}"`)}</div>`;
    return `<div class="ag-conditions-intro"><div><h3>${groups===contactFilterGroups?'Contact':'Account'} filters</h3><p>Choose the records that should continue. Fields absent from the input have no assumed value.</p></div>${field('Match','match',['All conditions','Any condition'],'All conditions')}</div><div class="ag-product-filters">${groups.map(([name,icon,fields])=>{const active=rows.map((r,i)=>({r,i,spec:fields.find(f=>f[1]===r.field)})).filter(x=>x.spec);return `<details class="ag-filter-category" data-disclosure="filter-${E(name)}" ${active.length?'open':''}><summary>${I(icon)}<strong>${E(name)}</strong>${active.length?`<span class="pill">${active.length}</span>`:''}${I('chevD')}</summary><div>${active.map(({r,i,spec})=>renderRule(r,i,spec[0],spec[2])).join('')}<div class="ag-filter-additions">${fields.map(([label,path,kind])=>btn('Add '+E(label.toLowerCase()),'criteria-add','ghost sm','plus',`data-field="${path}" data-kind="${kind||'text'}"`)).join('')}</div></div></details>`;}).join('')}</div><div class="ag-criteria-actions">${rows.some(r=>!known.has(r.field))?'<p class="ag-settings-hint">Custom conditions are also active. Review them in Advanced conditions.</p>':''}${btn('Advanced conditions & field mapping','criteria-mode','ghost sm','settings','data-value="advanced"')}</div>`;
  }

  function sharedEditor(a,d,legacyFields=''){
    const trigger=s.selected==='trigger',type=trigger?'Trigger':d.type,name=trigger?triggerLabel(d.trigger):d.name===d.type?nodeLabel(d.type):d.name,inputs=editorInput(a),out=contactOutputs.get(a.id+':'+s.selected),stale=out&&out.signature!==settingsSignature(d);
    const field=(...args)=>editorField(...args,d),rules=['Account criteria','Contact criteria','If / else','Filter'].includes(type);
    let params='';
    if(trigger)params='<div class="ag-trigger-properties">'+legacyFields+'</div>'+(['Account added','Account changed','Contact added','Contact changed','Google Sheet row added'].includes(d.trigger)?(d.trigger==='Google Sheet row added'?conditionEditor:productCriteria)(d,[{name:'Trigger fields',fields:triggerInputFields({...a,trigger:d.trigger,triggerConfig:d.config})}],field,true):'');
    else if(type==='Find contacts'){
      const c=contactConfig(d),choices=(label,key,values)=>`<fieldset class="ag-contact-field"><legend>${label}</legend><div class="ag-contact-choices">${values.map(value=>`<button class="btn ghost sm" data-ag="contact-choice" data-key="${key}" data-value="${E(value)}" aria-pressed="${c[key].includes(value)}">${E(value)}</button>`).join('')}</div></fieldset>`;
      params=`<div class="ag-editor-pair ag-editor-contact-pair">${field('Contacts per account','quantity','number',2)}${field('Source preference','sourceOrder',['Saved contacts first','Sprouts database first','Database only','Saved contacts only'],'Saved contacts first')}</div>${field('Persona','persona',['Any','Revenue leader','Revenue cycle leader','CFO / finance','CIO / IT','Operations leader','Patient access'],'Any')}${field('Saved ICP','icp',['Any ICP','Mid-market hospitals · US','Health systems · 1k–5k beds','Ambulatory networks'],'Any ICP')}<div class="ag-contact-audience">${choices('Seniority','seniority',['C-Suite','VP','Director / Head','Manager','IC'])}${choices('Department','departments',['Sales','Revenue cycle','Finance','IT','Operations','Clinical','Marketing'])}${field('Job title contains','jobTitle','text','')}${field('Location','location','text','')}</div>${['Saved contacts first','Saved contacts only'].includes(c.sourceOrder)?field('Skip contacts already in a campaign','skipCampaign','check',true):''}${field('Add sourced contacts to list (optional)','list','text','')}`;
    }else if(rules){
      params=['Account criteria','Contact criteria'].includes(type)?productCriteria(d,inputs,field):conditionEditor(d,inputs,field);
    }else {const specs=(editorCatalog[type]||[]).filter(spec=>visibleSpec(type,spec,d));if(type==='Approval')specs.sort((a,b)=>(a[1]==='approvers'?-1:0)-(b[1]==='approvers'?-1:0));params=type==='Discover accounts'||type==='Wait'?`<div class="ag-editor-pair ag-editor-primary-pair">${specs.map(spec=>field(...spec)).join('')}</div>`:specs.map(spec=>field(...spec)).join('');}
    if(type==='Switch')params=switchConfiguration(d,field);
    if(type==='Add to list')params+='<p class="ag-settings-hint">Use an existing list name. This disconnected preview cannot verify workspace lists or create one.</p>';
    if(type==='Social signal')params+=btn('Suggest keywords from query','social-keywords','ghost','refresh')+'<p class="ag-settings-hint">Local configuration only. Social search is disconnected; post data is unavailable.</p>';
    if(type==='Merge')params+='<p class="ag-settings-hint">Joins branches into one path. No parameters to configure.</p>';
    if(type==='HTTP request')params+=btn('Use URL query parameters','http-import-query','ghost','plus')+'<p class="ag-settings-hint">Request preview only. No network request or credentials are used. Pagination is configured locally; no pages are fetched.</p>';
    if(['If / else','Switch','For each','Merge'].includes(type))params+='<p class="ag-settings-hint">Local routing preview. Branches and loops can be tested with local records. Services remain disconnected.</p>';
    if(type==='AI step')params=aiConfiguration(d,field);
    if(['Assign owner','Generate personalized message','Add to campaign'].includes(type)&&upstreamList(a,s.selected))params+=`<p class="ag-settings-hint">List inherited from this path: ${E(upstreamList(a,s.selected))}</p>`;
    if(['OpenAI · your key','Anthropic · your key'].includes(type))params+='<p class="ag-settings-hint">Disconnected. Enter a credential label only, never a key. No model is called or account billed.</p>';
    const settings=trigger?'<p class="ag-settings-hint">Trigger configuration is available in Parameters.</p>':'<div class="ag-step-settings">'+field('On runtime error','onError',['Stop the agent','Skip the record','Retry, then skip'],'Stop the agent')+(d.config.onError==='Retry, then skip'?field('Retry attempts (runtime only)','retryAttempts','number',3):'')+field('Continue with an empty result','continueEmpty','check',false)+`<div class="ag-editor-divider"></div><label class="ag-contact-field"><span>Step name</span><input id="agStepName" class="ag-input" value="${E(name)}"></label><label class="ag-contact-field"><span>Note on the canvas</span><textarea id="agStepDescription" class="ag-input" rows="3">${E(d.description||'')}</textarea></label></div>`;
    const data=nestedFields(Object.assign({},...inputs.slice().reverse().map(g=>g.fields)));
    const density=(['Look up','Merge','Wait','Note','Enrich contact'].includes(type)||(trigger&&d.trigger==='Manual start'))?'compact':(['AI step','HTTP request','Update Google Sheet','Find contacts'].includes(type)||(d.config.rules||[]).length>2)?'roomy':'standard';
    const dataContent=editorDataView==='input'?(trigger?'<div class="ag-data-intro"><h3>Workflow input</h3><p>This trigger starts the workflow. Configure it here, then preview a local sample.</p></div>':contactInputView==='json'?editorJson(data):schemaRows(inputs)):(type==='Note'?`<p class="ag-contact-result">${E(d.config.markdown||'Your note will appear on the canvas.')}</p>`:outputContent(out,stale));
    return `<div class="ag-contact-backdrop" data-ai-ui><section class="ag-inspector ag-contact-editor ag-shared-editor ${trigger?'ag-trigger-editor':''} ${trigger&&d.showTriggerData?'ag-trigger-show-data':''} ${editorExpanded?'ag-data-expanded':''}" data-density="${density}" data-step-type="${E(type)}" data-trigger="${E(d.trigger||'')}" role="dialog" aria-modal="true" aria-labelledby="ag-contact-title"><header class="ag-contact-header ${type==='AI step'&&out?.status==='running'?'ag-processor-preview':''}" data-patch-key="editor-header">${iconBtn('Back to canvas','contact-close','chevL')}<div class="ag-contact-heading">${glyph(trigger?triggerIcon(d.trigger):libraryIcons[type]||stepIcon(type),trigger?triggerFamily(d.trigger):stepFamily(type),trigger?triggerTone(d.trigger):nodeTone(type))}<div><h2 id="ag-contact-title">${E(name)}</h2><span>${trigger?'Workflow trigger':'Step '+(a.steps.findIndex(st=>st.id===s.selected)+1)+' of '+a.steps.length}</span></div></div><span class="ag-editor-local">${type==='AI step'&&out?.status==='running'?'Checking local preview · no model call':'Local preview'}</span>${trigger?btn(d.showTriggerData?'Hide sample data':'Sample data','trigger-data','ghost','columns'):''}${type==='Note'?'':btn(out?.status==='running'?'Running…':out?'Test again':trigger?'Preview sample':'Test step','contact-test','ghost','play',out?.status==='running'||Object.keys(settingsErrors(d)).length?'disabled':'')}</header><div class="ag-contact-grid" data-patch-key="editor-body"><aside class="ag-contact-data ag-data-workspace ${editorDataView==='output'?'ag-contact-output':''}" data-patch-key="data" aria-label="${editorDataView==='input'?'Available fields':out?(stale?'Result out of date':'Sample result'):'No sample yet'}"><header><div class="seg sm-tab-group" role="tablist" aria-label="Step data">${(trigger?['output']:['input','output']).map(v=>`<button role="tab" aria-selected="${editorDataView===v}" data-ag="editor-data" data-value="${v}" class="${editorDataView===v?'on':''}">${v==='input'?'Input':'Output'}${v==='output'&&out?'<span class="ag-data-dot" aria-label="Result available"></span>':''}</button>`).join('')}</div><div class="ag-data-toolbar" data-patch-key="data-toolbar"><div class="seg sm-tab-group" role="tablist" aria-label="${editorDataView==='input'?'Input':'Output'} view">${(editorDataView==='input'?['schema','json']:['records','json']).map(v=>`<button type="button" role="tab" aria-selected="${(editorDataView==='input'?contactInputView:contactOutputView)===v}" data-ag="${editorDataView==='input'?'contact-input':'contact-output'}" data-value="${v}" class="${(editorDataView==='input'?contactInputView:contactOutputView)===v?'on':''}">${v==='schema'?'Fields':v==='records'?'Data':'JSON'}</button>`).join('')}</div></div>${iconBtn(editorExpanded?'Restore split view':'Expand data view','editor-expand',editorExpanded?'dataRestore':'dataExpand',`aria-pressed="${editorExpanded}"`)}</header><div class="ag-contact-pane" data-scroll-key="${editorDataView}-${editorDataView==='input'?contactInputView:contactOutputView}" aria-live="polite">${dataContent}</div><div class="ag-schema-hint">${editorDataView==='input'?'Drag a field into the configuration, or use its mapping button':'Local simulation · nothing sent, enrolled or written'}</div></aside><main class="ag-contact-config" data-patch-key="configuration"><header><div class="seg sm-tab-group" role="tablist" aria-label="Step configuration">${(trigger?['parameters']:['parameters','settings']).map(v=>`<button role="tab" aria-selected="${contactView===v}" data-ag="contact-tab" data-value="${v}" class="${contactView===v?'on':''}">${v==='parameters'?'Parameters':'Settings'}</button>`).join('')}</div></header><div class="ag-contact-pane" data-scroll-key="config-${contactView}" role="tabpanel">${contactView==='parameters'?params:settings}</div>${type==='AI step'&&contactView==='parameters'&&!d.aiAttachment?aiAttachments(d):''}</main></div><footer class="ag-contact-footer" data-patch-key="editor-footer"><span id="agContactStatus" role="status">${E(contactNotice||s.settingsNotice||Object.values(settingsErrors(d)).join(' ')||(settingsDirty(d)?'Unsaved changes':'All changes saved'))}</span>${btn('Cancel','contact-discard','ghost')}${btn('Save configuration','contact-save','primary','',(!settingsDirty(d)&&!a.triggerPending&&a.triggerConfigured!==false)||Object.keys(settingsErrors(d)).length?'disabled':'')}</footer></section></div>`;
  }
  function contactConfig(d){return {...contactDefaults,...d.config};}
  function contactTest(d){
    const c=contactConfig(d),resolve=value=>String(value||'').replace(/\{\{\s*([^}]+?)\s*\}\}/g,(_,key)=>contactInput[key]??'');
    const unknown=[c.jobTitle,c.location].some(value=>[...String(value).matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)].some(m=>!(m[1] in contactInput)));
    if(unknown)return {status:'error',message:'A mapped field is unavailable. Use a field from the input schema.',records:[],signature:settingsSignature(d)};
    const candidates=contactSamples.filter(p=>(c.persona==='Any'||p.persona===c.persona)&&(!c.seniority.length||c.seniority.includes(p.seniority))&&(!c.departments.length||c.departments.includes(p.department))&&p.title.toLowerCase().includes(resolve(c.jobTitle).toLowerCase())&&p.location.toLowerCase().includes(resolve(c.location).toLowerCase())&&(!c.skipCampaign||!p.inCampaign)&&(c.sourceOrder!=='Database only'||p.source==='Database')&&(c.sourceOrder!=='Saved contacts only'||p.source==='Saved'));
    const preferred=c.sourceOrder==='Saved contacts first'?'Saved':'Database';
    const records=candidates.slice().sort((a,b)=>Number(b.source===preferred)-Number(a.source===preferred)).slice(0,Number(c.quantity));
    return {status:records.length?'success':'empty',records,signature:settingsSignature(d),message:records.length?`${records.length} sample contacts matched.`:c.continueEmpty?'No matches. This step would continue with an empty result.':'No matches. This step would stop with an empty result.'};
  }
  document.addEventListener('toggle',e=>{if(e.target.dataset?.disclosure&&e.target.closest?.('.ag-inspector')&&agent()){settingsDraft(agent())[e.target.dataset.disclosure]=e.target.open;for(const animation of e.target.getAnimations?.()||[])animation.finished.then(()=>{if(animation.playState==='finished')animation.cancel();}).catch(()=>{});}},true);
  const zones=['Asia/Kolkata','UTC','America/New_York','America/Chicago','America/Los_Angeles','Europe/London'];
  function cronParts(expression){
    const parts=String(expression||'').trim().split(/\s+/),bounds=[[0,59],[0,23],[1,31],[1,12],[0,6]];
    if(parts.length!==5)return null;
    const result=parts.map((part,i)=>{const set=new Set(),[min,max]=bounds[i];for(const item of part.split(',')){const m=item.match(/^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/);if(!m)return null;const step=Number(m[2]||1),range=m[1]==='*'?[min,max]:m[1].split('-').map(Number);if(range.length===1)range.push(range[0]);if(step<1||range[0]<min||range[1]>max||range[0]>range[1])return null;for(let n=range[0];n<=range[1];n+=step)set.add(n);}return set;});
    return result.every(Boolean)?result:null;
  }
  function scheduleSummary(c){return c.frequency==='Interval'?`Every ${c.interval||1} ${c.unit||'Hours'}`:c.frequency==='Cron'?`Cron ${c.cron||'not configured'} · ${c.timezone||'UTC'}`:c.frequency==='Once'?`Once ${c.date||'choose date'} ${c.time||'08:00'} · ${c.timezone||'UTC'}`:`${c.frequency||'Daily'} at ${c.time||'08:00'} · ${c.timezone||'Asia/Kolkata'}`;}
  function schedulePreview(c,now=Date.now()){
    if(c.enabled==='Disabled')return 'Schedule disabled. Nothing is queued.';
    if(c.frequency==='Interval')return `Next simulated run: ${new Date(now+Number(c.interval||1)*({Minutes:60000,Hours:3600000,Days:86400000}[c.unit||'Hours'])).toISOString()}`;
    const errors=contractErrors({trigger:'Schedule',config:c});if(Object.keys(errors).length)return Object.values(errors).join(' ');
    const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:c.timezone||'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}),cron=c.frequency==='Cron'?cronParts(c.cron):null;
    // Bounded preview; never registers a timer or a backend job. DST is resolved by IANA zone.
    for(let stamp=Math.floor(now/60000)*60000+60000,end=stamp+32*86400000;stamp<end;stamp+=60000){const p=Object.fromEntries(formatter.formatToParts(stamp).map(x=>[x.type,x.value])),day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),clock=p.hour+':'+p.minute,date=p.year+'-'+p.month+'-'+p.day;
      const match=cron?cron[0].has(+p.minute)&&cron[1].has(+p.hour)&&cron[3].has(+p.month)&&(c.cron.trim().split(/\s+/)[2]!=='*'&&c.cron.trim().split(/\s+/)[4]!=='*'?(cron[2].has(+p.day)||cron[4].has(day)):(cron[2].has(+p.day)&&cron[4].has(day))):clock===(c.time||'08:00')&&(c.frequency==='Once'?date===c.date:c.frequency==='Weekdays'?day>0&&day<6:c.frequency==='Weekly'?p.weekday===(c.day||'Monday').slice(0,3):true);
      if(match)return `Next simulated run: ${date} ${clock} ${c.timezone||'Asia/Kolkata'} (${new Date(stamp).toISOString()}).`;
    }return 'No occurrence in the next 32 days. Past or nonexistent local times are skipped; repeated DST times are separate occurrences. No job is scheduled.';
  }
  function triggerFields(d){
    const c=d.config,f=(label,key,value='',type='text')=>{if(c[key]===undefined)c[key]=value;return resourceSpec(d,key,type)?editorField(label,key,type,c[key],d):settingsField(label,key,c[key],type);},select=(label,key,values,value=values[0])=>{if(c[key]===undefined)c[key]=value;return settingsSelect(label,key,c[key],values,'');},notice='<p class="ag-settings-hint">Local sample configuration only. No listener, polling job or external connection is active.</p>';
    if(d.trigger.startsWith('Schedule'))return select('Schedule state','enabled',['Enabled','Disabled'])+select('Schedule type','frequency',['Interval','Cron','Once'].concat(['Daily','Weekdays','Weekly'].includes(c.frequency)?[c.frequency]:[]),'Interval')+(c.frequency==='Interval'?f('Every','interval',1,'number')+select('Unit','unit',['Minutes','Hours','Days'],'Hours'):c.frequency==='Cron'?f('Cron (five fields)','cron','0 8 * * *')+'<p class="ag-settings-hint">Minute hour day month weekday (0–6). Numbers, *, ranges, lists and steps are supported.</p>':(c.frequency==='Once'?f('Date','date','','date'):'')+(c.frequency==='Weekly'?select('On','day',['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']):'')+f('Time','time','08:00','time'))+'<details class="ag-editor-disclosure" data-disclosure="schedule-advanced"><summary>Advanced settings</summary>'+select('Time zone','timezone',zones,'Asia/Kolkata')+'</details>'+btn('Test schedule','schedule-preview','ghost','clock')+'<p class="ag-settings-hint">Preview horizon: 32 days. DST gaps are skipped; repeated local times are separate occurrences.</p>'+notice;
    if(d.trigger==='Manual start')return select('Run for','scope',['Selected accounts','Selected contacts','All saved accounts'])+'<p class="ag-settings-hint">Runs use five local fixture records, never your saved customer data.</p>';
    if(d.trigger==='Webhook')return '<p class="ag-settings-hint">A connected runtime will generate the receiving URL and API key. Neither is created in this local prototype.</p>'+select('HTTP method','method',['POST','GET','PUT','DELETE'].concat(c.method==='PATCH'?['PATCH']:[]))+editorField('Sample event data','sampleJson','area','{"account":{"domain":"sample.example"}}',d)+'<p class="ag-settings-hint">Use sample data to make fields available to later steps. Do not include secrets.</p><details class="ag-editor-disclosure" data-disclosure="webhook-advanced"><summary>Response & access settings</summary>'+f('Custom path (optional alias)','path','')+editorField('Response template (JSON)','responseJson','area','{"accepted":true}',d)+f('Allowed origins (preview)','origins','*')+f('IP allowlist (preview)','ipAllowlist')+select('Block bots (preview)','blockBots',['Yes','No'])+'<p class="ag-settings-hint">Access settings describe the intended runtime behavior; they are not enforced here.</p></details>'+notice;
    if(d.trigger==='Google Sheet row added')return resourceField('Google account','connection','Not connected',d,{connection:true})+f('Spreadsheet URL','source')+f('Sheet','sheetName','Sheet1')+f('Range (optional)','range')+f('Sample row (JSON, local)','sampleRow','{}')+select('Event','sheetEvent',['Row added','Row updated','Row added or updated','Cell changed','Sheet modified'])+(c.sheetEvent==='Cell changed'?f('Watch column','watchColumn'):'')+select('Polling (preview)','polling',['1 minute','5 minutes','10 minutes','15 minutes','30 minutes','1 hour'],'5 minutes')+notice;
    if(d.trigger==='Campaign reply')return select('Engagement event','engagementEvent',['Email replied'])+f('Campaign name (optional filter)','source')+select('Reply type (optional filter)','replyType',['Any','Interested','Referral','Not now','Not interested','Out of office'])+notice+'<p class="ag-settings-hint">Reply payload is unsupported. The sample runner stops here; no incoming reply is invented.</p>';
    if(triggerPresets[d.trigger])return triggerPresets[d.trigger].map(spec=>editorField(...spec,d)).join('')+notice;
    let fields=d.trigger==='Account added'?select('Template type','creationTemplate',['Account added to TAL'].concat(c.creationTemplate==='Account created'?['Account created']:[])):'';
    if(d.trigger==='Account changed'){
      fields+=select('Template type','eventType',[...(c.eventType==='Any change'?['Any change']:[]),'AI signal found','Firmographics changed','Tech stack found','Website visit','Intent signal','Added to list']);
      if(c.eventType==='AI signal found')fields+=f('Signal','signal')+select('Sentiment','sentiment',['Positive','Negative','Neutral']);
      if(c.eventType==='Firmographics changed')fields+=f('Changed field','changedField','account.icpPredictionScore')+select('Direction','direction',['Any','Went up','Went down']);
      if(c.eventType==='Tech stack found')fields+=f('Technologies (comma separated)','technologies');
      if(c.eventType==='Website visit')fields+=f('At least this many visits','visitCount',1,'number')+select('Within (days)','recency',['1','7','30'],'7')+f('Page contains','page')+select('Funnel','funnel',['Any','Awareness','Consideration','Decision']);
      if(c.eventType==='Intent signal')fields+=f('Intent topics','topics')+select('Minimum score','minimumScore',['Low','Medium','High'],'Medium');
      if(c.eventType==='Added to list')fields+=f('List','list');
    }else if(d.trigger==='Contact changed')fields+=select('Template type','eventType',['Any field changed','Added to list'])+(c.eventType==='Added to list'?f('List','list'):'');
    else if(d.trigger==='Contact added')fields+=select('Template type','contactSource',['Any source','New CRM lead','Visitor account revealed']);
    return fields+notice;
  }
  function configLabel(d,key){return ((editorCatalog[d.type]||[]).find(f=>f[1]===key)?.[0]||({sampleJson:'Sample payload',sampleRow:'Sample row',responseJson:'Response template',eventType:'Change type',aiCredential:'Credential label',aiModelId:'Model identifier'})[key]||key.replace(/([a-z])([A-Z])/g,'$1 $2')).replace(/ \(.*\)$/,'');}
  function contractErrors(d){
    const c={...stepDefaults(d.type),...Object.fromEntries((triggerPresets[d.trigger]||[]).map(f=>[f[1],f[3]])),...d.config},e={},positive=(key,max=10000)=>{if(c[key]!==undefined&&(!Number.isInteger(Number(c[key]))||Number(c[key])<1||Number(c[key])>max))e[key]=`${configLabel(d,key)}: enter a whole number from 1 to ${max}.`;},required=keys=>keys.forEach(key=>{if(!String(c[key]??'').trim()||/^(Choose |#choose-)/.test(String(c[key])))e[key]=`Set ${configLabel(d,key).toLowerCase()} before continuing.`;});
    ['quantity','maxItems','duration','interval','visitCount','timeoutSeconds','dailyCap','lostDays','pageLimit','firstPage','memoryLimit','maxToolCalls','maxIterations','maxTokens','batchSize','errorThreshold'].forEach(key=>positive(key,key==='quantity'?100:key==='timeoutSeconds'?120:10000));
    if(d.trigger?.startsWith('Schedule')){if(c.frequency&&!['Daily','Weekdays','Weekly','Interval','Cron','Once'].includes(c.frequency))e.frequency='Choose a supported recurrence.';if(!['Interval','Cron'].includes(c.frequency)&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(c.time||'08:00'))e.time='Choose a valid time.';if(c.timezone&&!zones.includes(c.timezone))e.timezone='Choose a supported time zone.';if(c.frequency==='Cron'&&!cronParts(c.cron))e.cron='Enter a valid five-field numeric cron expression.';if(c.frequency==='Once'&&(!/^\d{4}-\d{2}-\d{2}$/.test(c.date||'')||Number.isNaN(Date.parse(c.date))||new Date(c.date).toISOString().slice(0,10)!==c.date))e.date='Choose a valid date.';}
    if(d.trigger&&c.rules!==undefined){if(!Array.isArray(c.rules))e.rules='Trigger conditions must be a list.';else if(c.rules.length)Object.assign(e,contractErrors({type:'Filter',config:{rules:c.rules,match:c.match||'All conditions'}}));}
    if(d.trigger==='Webhook'){if(c.path&&!/^\/[\w/.-]*$/.test(c.path))e.path='Use a local path beginning with /.';}
    if(d.trigger==='Account changed'){if(!c.eventType)e.eventType='Choose an account update template.';required(({ 'AI signal found':['signal'],'Firmographics changed':['changedField'],'Tech stack found':['technologies'],'Intent signal':['topics'],'Added to list':['list']})[c.eventType]||[]);}
    if(d.trigger==='Contact changed'&&c.eventType==='Added to list')required(['list']);
    if(d.trigger==='Google Sheet row added'){required(['sheetName']);if(c.sheetEvent==='Cell changed')required(['watchColumn']);}
    if(d.trigger==='Account added'&&(!Array.isArray(c.rules)||!c.rules.length))e.rules='Add an account matching condition before continuing.';
    if(c.rules===undefined&&c.filterField&&c.filterOperator!=='Is set')required(['filterValue']);
    for(const key of ['sampleJson','sampleRow','responseJson','customFields','query','headers','cases','toolOptions','mapping','readFilters'])if(c[key])try{const value=JSON.parse(c[key]);if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>['__proto__','constructor','prototype'].includes(k)))throw Error();}catch{e[key]=`${configLabel(d,key)}: enter a JSON object.`;}
    if(d.trigger?.startsWith('Schedule')&&c.frequency==='Once'&&!e.date&&c.date<new Intl.DateTimeFormat('en-CA',{timeZone:zones.includes(c.timezone)?c.timezone:'UTC',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))e.date='Choose today or a future date.';
    for(const [label,key,kind] of triggerPresets[d.trigger]||[])if(Array.isArray(kind)&&!kind.includes(c[key])&&!connectorReferenceValid(key,c[key]))e[key]='Choose a supported '+label.toLowerCase()+'.';
    if(d.trigger==='Intent surge'){required(['topics']);if(c.topics==='Choose intent topics')e.topics='Choose intent topics before continuing.';}
    if(d.trigger==='Account changed'&&c.technologies==='Choose target technologies')e.technologies='Choose target technologies before continuing.';
    if(d.trigger==='Opportunity stage changed'&&c.fromStage!=='Any'&&c.fromStage===c.toStage)e.toStage='Choose a different destination stage.';
    if(c.retryAttempts!==undefined)positive('retryAttempts',5);
    if(d.type==='AI step'){
      if(c.model==='Not attached')e.model='Attach a chat model before continuing.';
      if(['OpenAI','Anthropic','Google Gemini'].includes(c.model))required(['aiCredential','aiModelId']);
      if(c.format==='Text'&&(!/^[a-zA-Z_]\w*(\.[a-zA-Z_]\w*)*$/.test(c.outputKey)||c.outputKey.split('.').some(k=>['__proto__','constructor','prototype'].includes(k))))e.outputKey='Choose a valid output field path.';
      positive('errorThreshold',100);positive('maxToolCalls',50);positive('maxIterations',50);positive('webResults',20);positive('maxPages',20);
      for(const [flag,key] of [['toolHTTP','toolUrl'],['toolMCP','mcpUrl']])if(c[flag])try{if(!['https:','http:'].includes(new URL(c[key]).protocol))throw Error();}catch{e[key]='Enter a valid HTTP or HTTPS URL for the configured tool.';}
      if(c.format==='Structured JSON')try{const outs=JSON.parse(c.outputs);if(!Array.isArray(outs)||!outs.length||new Set(outs.map(o=>o.name)).size!==outs.length||outs.some(o=>!o||['__proto__','constructor','prototype'].includes(o.name)||!/^[a-zA-Z_]\w*$/.test(o.name)||!['Text','Yes / No','Number','URL','Date','Score 0–100','Pick one'].includes(o.type)||o.type==='Pick one'&&(!Array.isArray(o.options)||!o.options.length)))throw Error();}catch{e.outputs='Define unique output names and valid types; Pick one needs options.';}
    }
    if(d.type){
      if(d.type==='Approval'){required(['approvers','message']);if(c.timeout==='Configured duration'&&(!Number.isInteger(Number(c.timeoutDuration))||Number(c.timeoutDuration)<0||Number(c.timeoutDuration)>10000))e.timeoutDuration='Enter 0 to wait indefinitely, or a whole number up to 10000.';if(/email/i.test(c.notification))required(['notificationEmails']);if(/slack/i.test(c.notification))required(['notificationChannel']);}
      if(d.type==='Switch'&&c.useDefault!==false)required(['defaultPath']);
      if(d.type==='Add to campaign'&&c.campaignMode==='From a field')c.campaign=c.campaignField;
      if(d.type==='Generate personalized message'&&c.promptSource==='Prompt library')c.prompt=c.promptLibrary;
      if(d.type==='HTTP request'){if(c.pagination==='Page number')required(['pageParameter']);if(c.pagination==='Cursor')required(['cursorParameter','cursorPath']);if(c.auth!=='None')required(['credentialLabel']);}
      if(d.type==='Switch'&&c.caseRules&&c.caseRules!=='[]')try{const rows=JSON.parse(c.caseRules);if(!Array.isArray(rows)||!rows.length||rows.some(r=>!r.path||!['Equals','Not equal','Contains','Not contains','Is set','Matches regex','Greater than','Less than','Starts with','Ends with'].includes(r.operator)||r.operator!=='Is set'&&!String(r.value??'').trim()||r.operator==='Matches regex'&&!safeRegex(r.value)))throw Error();if(new Set(rows.map(r=>r.path)).size!==rows.length)throw Error();}catch{e.caseRules='Define unique case paths, supported operators and comparison values.';}
      for(const [label,key,kind] of editorCatalog[d.type]||[]){if(Array.isArray(kind)&&!kind.includes(c[key])&&!connectorReferenceValid(key,c[key]))e[key]=`Choose a supported ${label.toLowerCase()}.`;if(kind==='check'&&typeof c[key]!=='boolean')e[key]=`${label} must be true or false.`;}
      if(d.type==='Find contacts'){for(const key of ['seniority','departments'])if(c[key]!==undefined&&!Array.isArray(c[key]))e[key]=`${key} must be a list.`;}
      if(d.type==='Generate personalized message'&&c.messageMode==='Multiple messages'&&!['emailIntro','emailFollowup','emailSecond','linkedinIntro','linkedinFollowup','linkedinSecond','callScript'].some(k=>c[k]))e.messageMode='Choose at least one message type.';
      if(d.type==='Discover accounts'&&(!Number.isInteger(Number(c.limit))||Number(c.limit)<0||Number(c.limit)>10000))e.limit='Enter 0 for no limit, or a whole number up to 10000.';
      if(['OpenAI · your key','Anthropic · your key'].includes(d.type)){positive('providerMaxTokens',100000);if(!Number.isFinite(Number(c.temperature))||Number(c.temperature)<0||Number(c.temperature)>2)e.temperature='Temperature must be between 0 and 2.';}
      if(d.type==='Social signal'){if(!String(c.socialQuery||'').trim()&&!String(c.keywords||'').trim())e.socialQuery='Enter a query or keywords.';if(String(c.keywords||'').split(',').filter(x=>x.trim()).length>10)e.keywords='Use at most 10 keywords.';positive('maxPosts',50);}
      if(d.type==='Wait'){const minutes=Number(c.duration)*({Minutes:1,Hours:60,Days:1440}[c.unit]||1);if(minutes<1||minutes>1440)e.duration='Wait between 1 minute and 24 hours.';}
      if(d.type==='For each')positive('batchSize',500);
      if(d.type==='For each'&&!/^[A-Za-z_]\w*$/.test(c.itemVariable))e.itemVariable='Use a simple variable name.';
      required(({'Switch':['switchField','cases'],'Look up':['lookup'],'Save account':['domain'],'Save contact':['firstName'],'For each':[],'Add to list':['list'],'Assign owner':['owners'],'Add to campaign':['campaign'],'Generate personalized message':['prompt'],'AI step':['prompt'],'Post to Slack':['channel','message'],'Update Google Sheet':['sheet','worksheet','mapping'],'HTTP request':['url']})[d.type]||[]);
      if(['Account criteria','Contact criteria','If / else','Filter'].includes(d.type)){
        if(!Array.isArray(c.rules)||!c.rules.length)e.rules='Add a complete condition to '+(d.name||d.type)+'.';
        for(const r of Array.isArray(c.rules)?c.rules:[]){if(!r||typeof r!=='object'){e.rules='Conditions must be objects.';continue;}if(!r.field?.trim()||r.operator!=='Is set'&&!String(r.value??'').trim())e.rules='Every condition needs a field and value (except Is set).';if(['Greater than','Less than'].includes(r.operator)&&!Number.isFinite(Number(r.value)))e.rules='Numeric comparisons need a numeric value.';if(r.operator==='Matches regex'&&!safeRegex(r.value))e.rules='Use a simple regex up to 120 characters; groups, backreferences and repeated wildcards are unsupported.';if(!['Equals','Not equal','Contains','Not contains','Greater than','Less than','Is set','Matches regex'].includes(r.operator))e.rules='Choose a supported condition operator.';}
      }
      if(d.type==='HTTP request'){for(const key of ['maxRedirects','requestRetries','httpBatchSize'])if(!Number.isInteger(Number(c[key]))||Number(c[key])<0||Number(c[key])>10000)e[key]='Enter a whole number from 0 to 10000.';if(c.proxy)try{if(!['http:','https:'].includes(new URL(c.proxy).protocol))throw Error();}catch{e.proxy='Enter an HTTP or HTTPS proxy URL.';}try{if(!['https:','http:'].includes(new URL(c.url).protocol))throw Error();}catch{e.url='Enter a valid HTTP or HTTPS URL.';}if(c.pagination==='Cursor — unsupported')e.pagination='Cursor pagination is unsupported. Choose None.';}
      if(d.type==='Look up'&&c.recordType==='Contact'){if(String(c.linkedinUrl||'').trim()){delete e.lookup;}else required(['firstName','lastName','lookup']);}
      if(d.type==='Add to list'&&c.createList)e.createList='Choose an existing list. Creating lists is not supported by this node.';
      if(d.type==='Save contact'){required(['firstName']);if(!String(c.companies||c.domain||'').trim())e.domain='Map Companies or Domain.';if(!String(c.lastName||c.email||c.linkedinUrl||'').trim())e.lastName='Map Last Name, Corporate Email or LinkedIn URL.';}
      if(d.type==='Update Google Sheet'){
        if(c.operation==='Read rows'){required(['range']);for(const key of ['readLimit','skipRows'])if(!Number.isInteger(Number(c[key]))||Number(c[key])<0||Number(c[key])>100000)e[key]='Enter a whole number from 0 to 100000.';}
        delete e.mapping;
        if(c.operation==='Create spreadsheet'){delete e.sheet;delete e.worksheet;required(['newTitle']);}
        else if(!String(c.sheet||'').startsWith('https://docs.google.com/spreadsheets/d/'))e.sheet='Enter a Google Sheets spreadsheet URL.';
        if(['Get row','Update row','Append or update row','Update matching row'].includes(c.operation))required(['matchColumn','matchValue']);
        if(['Append row','Update row','Append or update row','Update matching row'].includes(c.operation)){required(['mapping']);try{if(!Object.keys(JSON.parse(c.mapping)).length)e.mapping='Map at least one column.';}catch{e.mapping='Use valid row data.';}}
        if(c.operation==='Clear range')required(['range']);
        if(c.operation==='Delete row')positive('rowNumber');
      }

    }
    return e;
  }

  function settingsDraft(a){const key=a.id+':'+s.selected;if(!inspectorDrafts.has(key)){const st=a.steps.find(x=>x.id===s.selected);inspectorDrafts.set(key,JSON.parse(JSON.stringify(s.selected==='trigger'?{trigger:a.trigger,config:{frequency:'Daily',time:'08:00',timezone:'Asia/Kolkata',source:'',...a.triggerConfig}}:{name:st.name,description:st.description,type:st.type||st.name,config:{approver:'Agent owner',notification:'In app',timeout:'Keep waiting',destination:'Prospects',duplicates:'Skip existing accounts',...stepDefaults(st.type||st.name),...st.config}})));}const d=inspectorDrafts.get(key);if(d.trigger&&!d.baseline&&d.config.rules===undefined){d.config.rules=d.config.filterField?[{field:d.config.filterField,operator:d.config.filterOperator||'Equals',value:d.config.filterValue||''}]:[];d.config.match='All conditions';}if(d.type==='Switch'&&!d.baseline&&(!d.config.caseRules||d.config.caseRules==='[]'))try{d.config.caseRules=JSON.stringify(Object.entries(JSON.parse(d.config.cases)).map(([value,path])=>({operator:'Equals',value,path})),null,2);}catch{}if(d.type==='Approval'&&!d.baseline&&!a.steps.find(st=>st.id===s.selected)?.config?.approvers)d.config.approvers=d.config.approver||'Agent owner';if(!d.baseline)d.baseline=settingsSignature(d);return d;}
  const settingsSignature=d=>JSON.stringify([d.trigger,d.name,d.description,d.config]);
  function settingsErrors(d){
    const errors={};
    if(d.type&&!d.name?.trim())errors.name='Give this step a name.';
    if(d.trigger?.startsWith('Schedule')&&!['Interval','Cron'].includes(d.config.frequency)&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(d.config.time||''))errors.time='Choose a valid time.';
    if(d.trigger==='Google Sheet row added'&&!(d.config.source||'').startsWith('https://docs.google.com/spreadsheets/d/'))errors.source='Enter a Google Sheets spreadsheet URL.';

    if(d.type==='Save account'&&!d.name?.trim())errors.name='Give this step a name.';
    if(d.type==='Find contacts'){
      const c=contactConfig(d);
      if(!Number.isInteger(Number(c.quantity))||Number(c.quantity)<1||Number(c.quantity)>100)errors.quantity='Enter a whole number from 1 to 100.';
      if(!d.name?.trim())errors.name='Give this step a name.';
    }
    if(['Assign owner','Generate personalized message','Add to campaign'].includes(d.type)&&!String(d.config.list||'').trim()&&!upstreamList(agent(),d.stepId||s.selected))errors.list='Choose a list; no list is established on this path.';
    Object.assign(errors, contractErrors(d),mappingErrors(d));
    return errors;
  }
  function savedSettings(a,id){const st=a.steps.find(x=>x.id===id);return id==='trigger'?{trigger:a.trigger,config:{time:'08:00',...a.triggerConfig}}:{stepId:id,type:st?.type||st?.name,name:st?.name,config:st?.config||{}};}
  const settingsDirty=d=>settingsSignature(d)!==d.baseline||!!(d.trigger&&(agent()?.triggerPending||agent()?.triggerConfigured===false));
  function updateSettingsSave(){const d=settingsDraft(agent()),scoped=s.selected==='trigger'||d.type==='Save account';if(!scoped)return;const button=root.querySelector('[data-ag="save-step"]'),status=root.querySelector('#agDraftStatus');const errors=settingsErrors(d);if(button)button.disabled=!settingsDirty(d)||Object.keys(errors).length>0;if(status)status.textContent=settingsDirty(d)?'Unsaved changes':'';for(const key of ['time','source','name']){const field=root.querySelector(key==='name'?'#agStepName':'[data-setting="'+key+'"]'),hint=root.querySelector('[data-setting-error="'+key+'"]');if(field){field.setAttribute('aria-invalid',String(!!errors[key]));}if(hint)hint.textContent=errors[key]||'';}}
  document.addEventListener('input',e=>{if(!e.target.closest?.('.ag-inspector')||!agent())return;const d=settingsDraft(agent());if(e.target.dataset.setting)d.config[e.target.dataset.setting]=e.target.type==='checkbox'?e.target.checked:e.target.value;if(e.target.id==='agStepName')d.name=e.target.value;if(e.target.id==='agStepDescription')d.description=e.target.value;updateSettingsSave();});
  document.addEventListener('input',e=>{
    if(!e.target.closest?.('.ag-contact-editor')||!root?.contains(e.target)||!contactPilot())return;
    const d=settingsDraft(agent()),key=e.target.dataset.contactSetting;
    if(key)d.config[key]=e.target.type==='checkbox'?e.target.checked:e.target.value;
    if(e.target.dataset.editorField)d.config[e.target.dataset.editorField]=e.target.type==='checkbox'?e.target.checked:e.target.value;
    if(e.target.dataset.rule!==undefined){const rows=d.config.rules||[{field:d.type==='Contact criteria'?'contact.department':'account.country',operator:'Equals',value:''}];rows[Number(e.target.dataset.rule)][e.target.dataset.part]=e.target.value;d.config.rules=rows;}
    if(e.target.dataset.mapKey){const key=e.target.dataset.mapKey,rows=mappingRows(d,key);rows[Number(e.target.dataset.mapIndex)][e.target.dataset.mapPart]=e.target.value;syncMapping(d,key);const pre=e.target.closest('.ag-mapping-editor')?.querySelector('pre');if(pre)pre.textContent=JSON.stringify(JSON.parse(d.config[key]),null,2);}
    if(e.target.dataset.resourceSearch){const container=e.target.closest('.ag-resource-picker'),q=e.target.value.toLowerCase(),buttons=[...container.querySelectorAll('[data-ag="resource-choice"]')];buttons.forEach(b=>b.hidden=!b.dataset.value.toLowerCase().includes(q));container.querySelector('.ag-resource-no-match').hidden=buttons.some(b=>!b.hidden);}
    if(e.target.dataset.output!==undefined||e.target.dataset.case!==undefined){const output=e.target.dataset.output!==undefined,rows=jsonRows(d.config[output?'outputs':'caseRules']),i=Number(e.target.dataset[output?'output':'case']),part=e.target.dataset.part;rows[i][part]=part==='options'?e.target.value.split(',').map(v=>v.trim()).filter(Boolean):e.target.value;d.config[output?'outputs':'caseRules']=JSON.stringify(rows);if(e.target.tagName==='SELECT')renderContact();}
    contactNotice='';refreshContactValidation();if(e.target.type==='checkbox'&&e.target.dataset.editorField?.startsWith('tool')){const key=e.target.dataset.editorField;renderContact();root.querySelector('[data-editor-field="'+key+'"]')?.focus({preventScroll:true});}
  });
  function refreshContactValidation(){
    const d=settingsDraft(agent()),errors=settingsErrors(d),save=root.querySelector('[data-ag="contact-save"]');
    if(save)save.disabled=!settingsDirty(d)||!!Object.keys(errors).length;
    root.querySelectorAll('[data-ag="contact-test"]').forEach(b=>b.disabled=!!Object.keys(errors).length||contactOutputs.get(agent().id+':'+s.selected)?.status==='running');
    const status=root.querySelector('#agContactStatus');if(status)status.textContent=Object.values(errors).join(' ')||contactNotice||s.settingsNotice||(settingsDirty(d)?'Unsaved changes':'All changes saved');
    for(const key of ['quantity','name']){const field=root.querySelector(key==='name'?'#agStepName':'[data-editor-field="quantity"]'),hint=root.querySelector('#ag-contact-'+key+'-error');if(field)field.setAttribute('aria-invalid',String(!!errors[key]));if(hint)hint.textContent=errors[key]||'';}
    const output=root.querySelector('.ag-contact-output header .ag-contact-caption');if(output&&contactOutputs.has(agent().id+':'+s.selected))output.textContent='Test again to refresh';
  }
  function closeContactEditor(discard=true){
    const id=s.selected;if(discard)inspectorDrafts.delete(agent().id+':'+id);
    s.selected=null;contactNotice='';draw();
    root.querySelector('[data-ag="select-step"][data-id="'+id+'"]')?.focus({preventScroll:true});
  }
  function patchEditorNode(current,next){
    if(current.nodeType!==next.nodeType||current.nodeName!==next.nodeName){current.replaceWith(next.cloneNode(true));return;}
    if(current.nodeType===3){if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;return;}
    if(current.nodeType!==1)return;
    const isDetails=current.tagName==='DETAILS',open=current.open;
    for(const attr of [...current.attributes])if(!next.hasAttribute(attr.name)&&!(isDetails&&attr.name==='open'))current.removeAttribute(attr.name);
    for(const attr of [...next.attributes])if(!(isDetails&&attr.name==='open')&&current.getAttribute(attr.name)!==attr.value)current.setAttribute(attr.name,attr.value);
    if(isDetails)current.open=open;
    if(['INPUT','TEXTAREA'].includes(current.tagName)){if(current.value!==next.value)current.value=next.value;if(current.tagName==='INPUT')current.checked=next.checked;return;}
    const key=node=>node?.nodeType!==1?null:node.id||node.getAttribute('data-patch-key')||(node.dataset.ag?node.dataset.ag+':'+(node.dataset.key||node.dataset.value||node.dataset.path||node.dataset.index||''):null)||(node.dataset.setting?'setting:'+node.dataset.setting:null);
    const desired=[...next.childNodes];
    desired.forEach((child,index)=>{let old=current.childNodes[index],k=key(child);if(k&&key(old||{})!==k){const match=[...current.childNodes].slice(index).find(x=>key(x)===k);if(match){current.insertBefore(match,old||null);old=match;}else{current.insertBefore(child.cloneNode(true),old||null);return;}}if(!old)current.appendChild(child.cloneNode(true));else patchEditorNode(old,child);});
    while(current.childNodes.length>desired.length)current.lastChild.remove();
  }
  function positionEditorDropdown(editor=root?.querySelector('.ag-contact-editor')){
    for(const menu of editor?.querySelectorAll('.ag-select-wrap>.ag-dropdown')||[]){
      const pane=menu.closest('.ag-contact-pane'),grid=menu.closest('.ag-contact-grid'),anchor=menu.parentElement;
      if(!pane||!grid||!anchor.getBoundingClientRect)continue;
      const p=pane.getBoundingClientRect(),g=grid.getBoundingClientRect(),a=anchor.getBoundingClientRect();
      const above=Math.max(0,a.top-Math.max(p.top,g.top)-8),below=Math.max(0,Math.min(p.bottom,g.bottom)-a.bottom-8);
      const upward=below<Math.min(260,menu.scrollHeight)&&above>below;
      menu.style.top=upward?'auto':'calc(100% + 4px)';
      menu.style.bottom=upward?'calc(100% + 4px)':'auto';
      menu.style.maxHeight=Math.min(260,upward?above:below)+'px';
      menu.dataset.placement=upward?'above':'below';
    }
  }
  function revealEditorPanel(panel){
    const pane=panel?.closest('.ag-contact-pane');
    if(!pane?.getBoundingClientRect||!panel.getBoundingClientRect)return;
    const p=pane.getBoundingClientRect(),r=panel.getBoundingClientRect();
    // Scroll only the owning form, keeping the modal header and footer stationary.
    if(r.height>p.height-16||r.top<p.top+8)pane.scrollTop+=r.top-p.top-8;
    else if(r.bottom>p.bottom-8)pane.scrollTop+=r.bottom-p.bottom+8;
  }
  function renderContact(){
    const current=root?.querySelector('.ag-contact-editor');
    // The DOM-less unit harness retains draw() as a rendering adapter.
    if(!current||typeof document.createElement!=='function'){draw();return;}
    const key=agent().id+':'+s.selected,memory=editorViewState.get(key)||new Map();
    current.querySelectorAll('[data-disclosure]').forEach(el=>memory.set('disclosure:'+el.dataset.disclosure,el.open));
    current.querySelectorAll('[data-scroll-key]').forEach(el=>memory.set(el.dataset.scrollKey,{top:el.scrollTop,left:el.scrollLeft}));editorViewState.set(key,memory);
    const active=document.activeElement,selection=active&&['INPUT','TEXTAREA'].includes(active.tagName)?[active.selectionStart,active.selectionEnd]:null;
    const shell=document.createElement('template');shell.innerHTML=inspector(agent());patchEditorNode(current,shell.content.querySelector('.ag-contact-editor'));
    current.querySelectorAll('[data-disclosure]').forEach(el=>{const open=memory.get('disclosure:'+el.dataset.disclosure);if(open!==undefined)el.open=open;});
    current.querySelectorAll('[data-scroll-key]').forEach(el=>{const state=memory.get(el.dataset.scrollKey);if(state){el.scrollTop=state.top;el.scrollLeft=state.left;}});
    if(active?.isConnected&&current.contains(active)){active.focus({preventScroll:true});if(selection&&selection[0]!==null)try{active.setSelectionRange(...selection);}catch{}}
    refreshContactValidation();
    positionEditorDropdown(current);
  }
  const settingsField=(label,key,value,type='text')=>`<label class="ag-field"><span>${label}</span><input class="ag-input" data-setting="${key}" type="${type}" value="${E(value)}" aria-describedby="ag-error-${key}"><small id="ag-error-${key}" class="ag-field-error" data-setting-error="${key}">${E(settingsErrors(settingsDraft(agent()))[key]||'')}</small></label>`;
  const choiceLabel=(key,value)=>key==='trigger'?triggerLabel(value):key==='contactSource'?({'Any source':'Contact added to TAL','New CRM lead':'Lead added to TAL','Visitor account revealed':'WAL account reveal'}[value]||value):key==='eventType'?({'AI signal found':'AI signal enriched','Firmographics changed':'Firmographic data changed','Tech stack found':'Tech stack enriched','Any field changed':'Contact updated'}[value]||value):value;
  function settingsSelect(label,key,value,options,icon='clock'){return `<div class="ag-field"><span>${label}</span><div class="ag-select-wrap"><button class="ag-input ag-select" data-ag="settings-menu" data-key="${key}" aria-label="${label}" aria-expanded="${s.dropdown===key}">${icon?I(icon):''}<span>${E(choiceLabel(key,value))}</span>${I('chevD')}</button>${s.dropdown===key?`<div class="ag-dropdown" role="listbox" aria-label="${label}">${options.map(v=>`<button class="pop-item ${v===value?'on':''}" role="option" aria-selected="${v===value}" data-ag="settings-choice" data-key="${key}" data-value="${E(v)}"><span>${E(choiceLabel(key,v))}</span>${v===value?I('check'):''}</button>`).join('')}</div>`:''}</div></div>`;}
  const defaultSteps=()=>[makeStep('Discover accounts','Find accounts matching your ideal customer profile.'),makeStep('Account criteria','Keep accounts that match your qualification criteria.'),makeStep('Generate personalized message','Draft a relevant first touch using account context.'),makeStep('Approval','Hold the draft for your approval before outreach.')];
  const makeAgent=(name,description,status='Draft')=>({id:uid(),name,description,status,trigger:'Manual start',model:'smart',cost:'~1 credit per account',guards:['The account is already in a running campaign.','The contact replied in the last 30 days.'],steps:defaultSteps(),tools:['Global Search · 1 credit per result: allow once','Enrichment · 2 credits each: allow once','Gmail · send: ask each time'],skills:['Email voice and tone','Outreach compliance check'],runs:[]});
  // New reference drafts only: never overwrite a user's saved configuration.
  function configurePricing(a){
    a.referenceVersion='pricing-v2';a.trigger='Account changed';a.triggerConfig={eventType:'Website visit',visitCount:1,recency:7,page:'/pricing',funnel:'Decision'};
    a.description='Qualify recent pricing-page visitors and prepare verified contacts for campaign enrollment approval.';
    a.guards=['Skip contacts already in a campaign.','Only verified emails; hold enrollment for approval.'];
    a.tools=['Website Visitors · account signals','Find contacts · sample records','Enrichment · verified email','Sprouts campaigns · enrollment requires approval'];a.skills=[];
    const configured=(name,config)=>({...makeStep(name),config,summaryFromConfig:true});
    a.steps=[
      configured('Account criteria',{match:'All conditions',rules:[{field:'account.lastVisitedPath',operator:'Contains',value:'/pricing'},{field:'account.daysSinceVisit',operator:'Less than',value:'8'}]}),
      configured('Account criteria',{match:'All conditions',rules:[{field:'account.icpPredictionScore',operator:'Greater than',value:'79'},{field:'account.hasActiveIntent',operator:'Equals',value:'true'},{field:'account.inCRM',operator:'Equals',value:'false'}]}),
      configured('Find contacts',{...contactDefaults,quantity:2,persona:'Revenue leader',skipCampaign:true}),
      configured('Enrich contact',{enrich:'Email',refresh:false}),
      configured('Add to campaign',{manager:'Sprouts',campaign:'Pricing-intent fast follow',list:'Pricing-intent · US',verifiedOnly:true,existingCampaign:'Skip',holdForApproval:true})
    ];
    a.steps.forEach(st=>st.description=stepSummary(st));
    a.runHistory=[{id:uid(),example:true,referenceVersion:a.referenceVersion,name:'Reference workflow · enrollment held for approval',time:'Example · not executed',duration:'—',status:'Example',trigger:a.trigger,records:5,trace:a.steps.map(st=>[st.name,stepSummary(st),'—',null,st.id,'Example'])}];
    return a;
  }
  function stepSummary(st){
    if(!st.summaryFromConfig)return st.description||'Click to configure this step';
    const c=st.config||{},type=st.type||st.name;
    if(c.rules&&type!=='Switch')return (c.match==='Any condition'?'Any: ':'All: ')+c.rules.map(r=>({'account.lastVisitedPath':'Page','account.daysSinceVisit':'Days since visit','account.icpPredictionScore':'ICP score','account.hasActiveIntent':'Active intent','account.inCRM':'In CRM'}[r.field]||r.field)+' '+({'Greater than':'>','Less than':'<','Equals':'=','Contains':'contains'}[r.operator]||r.operator)+' '+r.value).join(' · ');
    if(type==='AI step')return String(c.prompt||'Configure instructions').slice(0,100)+' · '+(c.model||'Workspace default')+' · '+aiSections['Tools & context'].filter(f=>f[2]==='check'&&c[f[1]]).length+' tools';
    if(type==='Merge')return 'Joins incoming paths';
    if(type==='Find contacts')return `Up to ${c.quantity} per account · ${c.persona} · ${c.sourceOrder}${c.skipCampaign?' · skip campaign members':''}`;
    if(type==='Enrich contact')return `${c.enrich} · ${c.refresh?'refresh existing values':'keep existing values'}`;
    if(type==='Add to campaign')return `${c.campaign||'Choose campaign'} · ${c.verifiedOnly?'verified emails only':'all emails'} · ${c.existingCampaign||'Skip'} existing campaign members · hold for local approval`;
    return (editorCatalog[type]||[]).filter(spec=>c[spec[1]]!==undefined).map(spec=>`${spec[0]}: ${typeof c[spec[1]]==='boolean'?(c[spec[1]]?'Yes':'No'):c[spec[1]]}`).join(' · ')||st.description||'Click to configure this step';
  }
  const seed=()=>[
    makeAgent('Pricing-intent accounts → outreach','Turns pricing-page visitors into qualified accounts with a drafted first touch, held for your approval.','Live'),
    makeAgent('Buyer committees for top opportunities','Re-maps the buying committee whenever an opportunity changes stage; flags thin deals.','Live'),
    makeAgent('De-anonymize this week’s visitors','De-anonymizes site sessions and lands ICP fits in Prospects, ready to work.'),
    makeAgent('Re-engage closed-lost accounts','Watches lost accounts for fresh signals and queues a win-back that names what changed.')
  ];
  const suggestedAgents=[
    ['Pricing-intent accounts → outreach','Turn pricing-page visitors into qualified accounts and prepare outreach for approval.'],
    ['Buyer committees for top opportunities','Map the buying committee for your top opportunities and flag missing stakeholders.'],
    ['De-anonymize this week’s visitors','Identify visiting companies and save the accounts that fit your ICP.'],
    ['Re-engage closed-lost accounts','Watch for fresh signals and prepare a win-back that names what changed.'],
    ['Inbound lead qualification','Qualify new inbound leads and route the right accounts to your team.'],
    ['CRM data hygiene','Keep account and contact records clean and useful.']
  ];
  let agents;try{agents=JSON.parse(localStorage.getItem(KEY));}catch{}
  const referenceSteps=[
    [['Website Visitors','Visitors who viewed /pricing in the last 7 days, de-anonymized to account + contact.'],['Segments','Keep ICP fit ≥ 80 with an active buying-intent signal; dedupe against CRM.'],['Find contacts','Two contacts per account: the economic buyer and a champion, verified emails.'],['Sequence','Multi-channel sequence. LinkedIn + email, 4 touches, personalized per signal.'],['Savant','Run daily at 8am, notify on reply, sync outcomes to CRM.']],
    [['Opportunities','Top 25 open opportunities by value and stage.'],['Look up','Pull headcount by department and recent hires for each account.'],['Find contacts','Up to five per account: buyer, champion, finance, IT, procurement.'],['Sequence','Role-specific sequence for each committee member.'],['Savant','Re-run on every opportunity stage change.']],
    [['Website Visitors','Identify all anonymous traffic this week; match to company + contact.'],['Segments','Score against ICP, drop existing customers, dedupe vs CRM.'],['Network Path Finder','Find warmest intro path for each account and route to the owner.']],
    [['Database Search','Closed-lost accounts from the last two quarters.'],['Segments','Surface accounts with a new buying signal since the loss.'],['Sequence','Win-back sequence referencing what changed.'],['Savant','Check monthly; re-trigger on fresh signal.']]
  ];
  const referenceStepNames={'Website Visitors':'Account criteria','Segments':'Account criteria','Sequence':'Add to campaign','Network Path Finder':'Look up','Database Search':'Look up','Opportunities':'Account criteria'};
  if(!Array.isArray(agents)||!agents.length){agents=seed();agents.forEach((a,i)=>{a.steps=referenceSteps[i].filter(t=>t[0]!=='Savant').map(([name,description])=>makeStep(referenceStepNames[name]||name,description));a.trigger=i===1?'Account changed':'Manual start';});}
  // Only the exact shipped, unconfigured seed is replaceable. Preserve identity and history.
  agents.forEach(a=>{
    const legacy=referenceSteps[0].filter(row=>row[0]!=='Savant');
    if(a.name==='Pricing-intent accounts → outreach' && a.trigger==='Manual start' && !a.triggerConfig && !a.referenceVersion && a.steps.length===legacy.length && a.steps.every((st,i)=>st.name===(referenceStepNames[legacy[i][0]]||legacy[i][0]) && st.description===legacy[i][1] && !st.config)){
      const history=a.runHistory,runs=a.runs,id=a.id,status=a.status;
      configurePricing(a);a.id=id;a.status=status;a.runs=runs||[];if(history!==undefined)a.runHistory=history;else delete a.runHistory;
      a.migration='pricing-seed-v3';
    }
    // An invalid legacy Live card must not claim readiness. Configurations remain editable.
    if(a.status==='Live' && a.steps.some(st=>stepSetupIssue(st)))a.status='Draft';
  });
  let s={view:'home',id:null,tab:'canvas',selected:'trigger',canvasSelected:[],library:true,query:'',templateQuery:'',templateCategory:'All',insert:null,dropdown:false,modal:null,zoom:1,x:0,y:0,run:null,textError:'',testing:false};
  let root=null,abort=null,timer=null,space=false,drag=null,presentedPlan=null,tidyFeedbackTimer=null,tidyAudioContext=null;
  function playTidySound(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    try{
      const context=tidyAudioContext&&tidyAudioContext.state!=='closed'?tidyAudioContext:(tidyAudioContext=new Context());
      if(context.state==='suspended')void context.resume().catch(()=>{});
      const duration=.18,start=context.currentTime,buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate),samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      const source=context.createBufferSource(),filter=context.createBiquadFilter(),volume=context.createGain();
      source.buffer=buffer;filter.type='bandpass';filter.Q.value=.7;
      filter.frequency.setValueAtTime(2200,start);filter.frequency.exponentialRampToValueAtTime(850,start+duration);
      volume.gain.setValueAtTime(.0001,start);volume.gain.exponentialRampToValueAtTime(.06,start+.035);volume.gain.exponentialRampToValueAtTime(.0001,start+duration);
      source.connect(filter);filter.connect(volume);volume.connect(context.destination);
      source.onended=()=>{source.disconnect();filter.disconnect();volume.disconnect();};
      source.start(start);source.stop(start+duration);
    }catch{/* Audio support is optional; tidying and visual feedback still work. */}
  }
  function playTidyFeedback(){
    const canvas=root?.querySelector('#agCanvas');if(!canvas)return;
    clearTimeout(tidyFeedbackTimer);
    canvas.classList.add('ag-tidy-feedback');
    tidyFeedbackTimer=setTimeout(()=>{canvas.classList.remove('ag-tidy-feedback');tidyFeedbackTimer=null;},480);
    playTidySound();
  }
  document.addEventListener('input',e=>{if(e.target.id!=='agInstructions'||!root?.contains(e.target)||(!s.uploadedMdName&&!s.uploadError))return;s.uploadedMdName='';s.uploadError='';const note=root.querySelector('.ag-instruction-footer>span');if(note){note.textContent='Savant will update the canvas from your instructions.';note.classList.remove('ag-upload-error');note.setAttribute('role','status');}});
  const agent=()=>agents.find(a=>a.id===s.id);
  // Ephemeral canvas work belongs to one request and one agent; it is never saved.
  let canvasWork=null,canvasWorkVersion=0,canvasWorkTimer=null;
  const currentCanvasWork=()=>canvasWork?.id===s.id&&s.view==='builder'&&s.tab==='canvas'?canvasWork:null;
  function paintCanvasWork(){
    const el=root?.querySelector('#agCanvas'),work=currentCanvasWork();
    if(!el)return;
    el.dataset.work=work?.phase||'idle';el.dataset.workStage=work?.stage||'';
    el.setAttribute('aria-busy',String(work?.phase==='working'));
    const label=el.querySelector('.ag-canvas-work-label');if(label)label.textContent=work?.label||'';
  }
  function cancelCanvasWork(){clearTimeout(canvasWorkTimer);canvasWorkTimer=null;canvasWork=null;canvasWorkVersion++;paintCanvasWork();}
  function beginCanvasWork(label='Preparing your workflow',stage='planning'){
    if(!root||s.view!=='builder'||!agent()||agent().status==='Live')return null;
    clearTimeout(canvasWorkTimer);canvasWorkTimer=null;
    const token=++canvasWorkVersion;canvasWork={token,id:s.id,phase:'working',stage,label};
    if(s.tab!=='canvas'){s.tab='canvas';draw();}else paintCanvasWork();
    return token;
  }
  function endCanvasWork(token){
    if(!token||canvasWork?.token!==token)return;
    canvasWork.phase='settling';canvasWork.label='';paintCanvasWork();
    clearTimeout(canvasWorkTimer);canvasWorkTimer=setTimeout(()=>{if(canvasWork?.token!==token)return;canvasWork=null;canvasWorkTimer=null;paintCanvasWork();},480);
  }
  function revealCanvasDraft(ids=[]){
    const token=beginCanvasWork('Arranging your workflow','arranging');if(!token)return;
    for(const id of ids)root?.querySelector('[data-node="'+id+'"]')?.classList.add('ag-draft-arrival');
    canvasWorkTimer=setTimeout(()=>endCanvasWork(token),1050);
  }
  function canvasWorkMarkup(){return `<div class="ag-canvas-work" aria-hidden="true"><div class="ag-canvas-work-aura"></div><div class="ag-canvas-work-bloom"></div></div>`;}

  const canvasHistories=new Map();let restoringCanvasHistory=false,canvasClipboard=null;
  const canvasSnapshot=a=>JSON.stringify(Object.fromEntries(['name','description','status','trigger','triggerConfig','triggerPending','triggerConfigured','steps','graph','model','guards'].filter(key=>Object.hasOwn(a,key)).map(key=>[key,a[key]])));
  const canvasHistory=a=>{if(!a)return null;if(!canvasHistories.has(a.id))canvasHistories.set(a.id,{past:[],future:[],current:canvasSnapshot(a)});return canvasHistories.get(a.id);};
  function updateCanvasHistoryControls(){const h=canvasHistories.get(s.id);for(const [action,enabled] of [['history-undo',!!h?.past.length],['history-redo',!!h?.future.length]]){const control=root?.querySelector('[data-ag="'+action+'"]');if(control)control.disabled=!enabled;}}
  function recordCanvasHistory(a){if(restoringCanvasHistory||!a)return;const h=canvasHistory(a),next=canvasSnapshot(a);if(next===h.current)return;h.past.push(h.current);if(h.past.length>60)h.past.shift();h.current=next;h.future=[];updateCanvasHistoryControls();}
  function restoreCanvasHistory(direction){const a=agent(),h=canvasHistory(a),from=direction==='undo'?h?.past:h?.future,to=direction==='undo'?h?.future:h?.past;if(!a||!from?.length)return;to.push(h.current);const snapshot=JSON.parse(from.pop());for(const key of ['name','description','status','trigger','triggerConfig','triggerPending','triggerConfigured','steps','graph','model','guards']){if(Object.hasOwn(snapshot,key))a[key]=snapshot[key];else delete a[key];}h.current=JSON.stringify(snapshot);restoringCanvasHistory=true;delete a.textDraft;persist();restoringCanvasHistory=false;s.selected=null;s.canvasSelected=[];s.graphNotice='';draw();const status=root.querySelector('.ag-canvas-live-status');if(status)status.textContent=direction==='undo'?'Change undone.':'Change redone.';root.querySelector('#agCanvas')?.focus({preventScroll:true});}
  const persist=()=>{agents.forEach(a=>{if(a.status==='Live'&&(graphProblem(a)||!a.steps.length||Object.keys(settingsErrors(savedSettings(a,'trigger'))).length||a.steps.some(st=>stepSetupIssue(st))))a.status='Draft';});if(s.view==='builder')recordCanvasHistory(agent());try{localStorage.setItem(KEY,JSON.stringify(agents));}catch{}};
  const status=a=>`<span class="ag-status ${a.status.toLowerCase()}" title="Local prototype only; no background execution">${E(a.status==='Live'?'Live · local':a.status)}</span>`;
  const btn=(label,action,kind='ghost',icon='',attrs='')=>`<button type="button" class="btn sm ${kind}" data-ag="${action}" ${attrs}>${icon?I(icon):''}${label}</button>`;
  const iconBtn=(label,action,icon,attrs='')=>`<button type="button" class="ag-icon" aria-label="${E(label)}" title="${E(label)}" data-ag="${action}" ${attrs}>${I(icon)}</button>`;
  const homeArt=name=>/pricing/i.test(name)?'pricing-outreach':/committee/i.test(name)?'buyer-committee':/visitor|anonym/i.test(name)?'visitor-identification':/closed.lost|re.engage/i.test(name)?'closed-lost':/hygiene|CRM/i.test(name)?'crm-hygiene':'inbound-qualification';
  function homeCard(a){return `<button class="ag-card ag-agent-card" data-ag="open" data-id="${a.id}" aria-label="Open ${E(a.name)}"><div class="ag-agent-copy"><div class="ag-card-title"><h3>${E(a.name)}</h3>${status(a)}</div><p>${E(a.description)}</p></div></button>`;}
  function home(){
    return `${btn('Saved agents <span class="n">'+agents.length+'</span>','saved-agents','ghost ag-home-saved','robot')}<div class="ag-scroll ag-home-scroll"><div class="ag-home">
      <div class="ag-home-intro">
        <div class="land-hero">
          <span class="orb land-orb" aria-hidden="true"><span class="savant-orb handoff-orb" data-state="idle"><span class="savant-orb-motion"><span class="savant-orb-pulse"><span class="savant-orb-glow"><img src="assets/savant-orb-paused.png" alt=""></span><span class="savant-orb-visual"><img src="assets/savant-orb-paused.png" alt=""></span></span></span></span></span>
          <span class="eyebrow">Agents</span><h1>Ready to put your agents to work?</h1>
          <div class="sub">Tell Savant what you want to automate. It builds the workflow for you.</div>
        </div>
        <form class="land-composer" data-ag-form="create">
          <textarea id="agPrompt" rows="2" aria-label="Describe your agent" placeholder="e.g. When a champion changes jobs, re-engage the account and hold the draft for me…"></textarea>
          <div class="land-crow"><span class="spacer"></span><button type="button" class="sv-hbtn" data-ag="voice" title="Voice input" aria-label="Voice input">${I('mic','ic sm')}</button>${btn('Create','create','primary','sparkle')}</div>
        </form>
        <div class="ag-hero-links"><button class="ag-link" data-ag="blank">${I('canvas')}Open the canvas</button><button class="ag-link" data-ag="library">${I('list')}Start from the library</button></div>
      </div>

      <section class="ag-home-agents" aria-label="Suggested agents"><div class="ag-section-head"><span class="eyebrow">Suggested agents</span></div><div class="ag-cards">${suggestedAgents.map(([name,description],index)=>`<button class="ag-card ag-agent-card" data-ag="suggested" data-index="${index}"><div class="ag-agent-art"><img src="assets/agents/${homeArt(name)}-v1.png" alt="" width="64" height="64"></div><div class="ag-agent-copy"><h3>${E(name)}</h3><p>${E(description)}</p><span class="ag-agent-cta">Use agent${I('arrowR')}</span></div></button>`).join('')}</div></section>
    </div></div>`;
  }
  function savedAgentAttention(a){
    const localRuns=(a.runs||[]).filter(run=>!run.example);
    const waiting=localRuns.find(run=>run.status==='Awaiting approval');
    if(waiting)return {run:waiting,tone:'warning',label:'Sample run awaiting approval'};
    const latest=localRuns[0];
    if(latest&&['error','warning'].includes(runTone(latest.status)))return {run:latest,tone:runTone(latest.status),label:`Last sample run: ${latest.status.toLowerCase()}`};
    return null;
  }
  const savedAgentTone=a=>{
    const name=a.name||'';
    if(name==='Untitled agent')return 'violet';
    if(/pricing|buying.intent/i.test(name))return 'amber';
    if(/committee|stakeholder|multi.thread/i.test(name))return 'blue';
    if(/visitor|anonym/i.test(name))return 'cyan';
    if(/closed.lost|re.engage|win.back/i.test(name))return 'pink';
    if(/hygiene|crm/i.test(name))return 'green';
    return triggerTone(a.trigger);
  };
  function savedAgentCards(){
    const list=agents.filter(a=>(!s.savedStatus||s.savedStatus==='All'||a.status===s.savedStatus)&&`${a.name} ${a.description} ${a.trigger}`.toLowerCase().includes((s.savedQuery||'').toLowerCase()));
    return list.length?list.map(a=>{
      const attention=savedAgentAttention(a),description=(a.description||'').trim();
      const purpose=description&&description!=='Describe what this agent should do.'?description:a.triggerPending?'Choose a trigger to get started.':`Starts with ${a.trigger.startsWith('Schedule')?scheduleSummary(a.triggerConfig||{}):triggerLabel(a.trigger)||'a manual start'}`;
      return `<article class="ag-saved-card">
        <div class="ag-saved-identity"><span aria-hidden="true">${glyph(a.name==='Untitled agent'?'agentBot':triggerIcon(a.trigger),a.name==='Untitled agent'?'ai':triggerFamily(a.trigger),savedAgentTone(a))}</span><div><div class="ag-saved-title"><h2><button type="button" class="ag-saved-open" data-ag="open" data-id="${E(a.id)}" aria-label="Open ${E(a.name)}">${E(a.name)}</button></h2>${status(a)}</div><p title="${E(purpose)}">${E(purpose)}</p>${attention?`<button type="button" class="ag-saved-attention" data-tone="${attention.tone}" data-ag="saved-run" data-id="${E(a.id)}" data-run="${E(attention.run.id)}" aria-label="Review ${E(attention.label.toLowerCase())} for ${E(a.name)}">${I(attention.tone==='warning'?'clock':'info')}<span>${E(attention.label)}</span>${I('arrowR')}</button>`:''}</div></div>
        <span class="ag-saved-open-hint" aria-hidden="true">${I('arrowR')}</span>
      </article>`;
    }).join(''):`<div class="ag-saved-empty">${I('search')}<h2>No agents match</h2><p>Try a different name or status.</p>${btn('Clear filters','saved-clear','ghost')}</div>`;
  }
  function savedAgents(){return `<header class="ag-header">${iconBtn('Back to agents','home','chevL')}<span class="ag-header-title">Saved agents</span><div class="ag-header-actions">${btn('New agent','blank','primary','plus')}</div></header><div class="ag-scroll ag-saved-workspace"><div class="ag-saved-intro"><div><h1>Your workflows</h1><p>Find an agent or pick up where you left off.</p></div><span>${agents.length} saved agents</span></div><div class="ag-saved-tools"><div class="seg sm-tab-group" role="group" aria-label="Filter saved agents">${['All','Live','Draft','Paused'].map(v=>`<button class="${(s.savedStatus||'All')===v?'on':''}" data-ag="saved-status" data-value="${v}" aria-pressed="${(s.savedStatus||'All')===v}">${v}<span class="n">${v==='All'?agents.length:agents.filter(a=>a.status===v).length}</span></button>`).join('')}</div><label class="ag-search fr-search">${I('search')}<input id="agSavedQuery" aria-label="Search saved agents" placeholder="Search saved agents" value="${E(s.savedQuery||'')}"></label></div><div class="ag-saved-grid" id="agSavedCards">${savedAgentCards()}</div></div>`;}
  const templateIcons={'All':'list','Lead generation':'search','Outreach':'send','Account intelligence':'building','Pipeline':'flow','Re-engagement':'refresh','Ops & routing':'route'};
  const templateArt={
    'Pricing-intent → outreach':'pricing-outreach','Inbound lead qualification':'inbound-qualification','De-anonymize website visitors':'visitor-identification',
    'Multi-thread top accounts':'multi-thread','Event attendee follow-up':'event-follow-up','LinkedIn engagement cadence':'engagement-cadence',
    'Account deep research':'account-research','Buyer committee mapping':'buyer-committee','Tech stack monitor':'tech-stack',
    'Pipeline velocity monitor':'pipeline-velocity','Deal room prep':'deal-room','Re-engage closed-lost accounts':'closed-lost',
    'Churned account re-activation':'account-reactivation','AI lead routing':'lead-routing','CRM data hygiene':'crm-hygiene'
  };
  function library(){return `<header class="ag-header">${iconBtn('Back to agents','home','chevL')}<span class="ag-header-title">Agent library</span></header><div class="ag-scroll ag-library-scroll"><div class="ag-library"><div class="ag-library-toolbar"><div class="ag-library-intro"><h1>Find your next agent</h1><p>Start with a template. Make it yours with Savant.</p></div><label class="ag-search fr-search">${I('search')}<input id="agTemplateQuery" aria-label="Search templates" placeholder="Search templates" value="${E(s.templateQuery)}"></label></div><div class="ag-library-categories" role="group" aria-label="Template categories">${['All',...Object.keys(templates)].map(c=>btn(E(c),'template-category',s.templateCategory===c?'primary':'ghost',templateIcons[c],`data-name="${E(c)}" aria-pressed="${s.templateCategory===c}"`)).join('')}</div><div id="agTemplateResults">${templateResults()}</div></div></div>`;}
  function templateResults(){
    let count=0;
    const html=Object.entries(templates).map(([category,items])=>{
      if(s.templateCategory!=='All'&&category!==s.templateCategory)return '';
      const query=s.templateQuery.trim().toLowerCase();
      const found=items.filter(t=>`${t[0]} ${t[1]} ${category}`.toLowerCase().includes(query));
      count+=found.length;
return found.length?`<section class="ag-category" aria-label="${E(category)}"><div class="ag-category-heading"><h2 class="eyebrow">${E(category)}</h2><span>${found.length}</span></div><div class="ag-cards">${found.map(t=>`<button type="button" class="ag-card ag-agent-card ag-template-card" data-ag="template" data-name="${E(t[0])}"><div class="ag-agent-art"><img src="assets/agents/${templateArt[t[0]]}-v1.png" alt="" width="64" height="64" loading="lazy"></div><div class="ag-agent-copy"><h3>${E(t[0])}</h3><p>${E(t[1])}</p></div></button>`).join('')}</div></section>`:'';
    }).join('');
    return (count?html:`<div class="ag-empty ag-library-empty">${I('search')}<strong>No matching templates</strong><span>Try another search or browse all templates.</span>${btn('Clear filters','template-clear','ghost','refresh')}</div>`);
  }
  const libraryLabels={'Find':'Find people & accounts','Enrich & save':'Enrich & save','Route':'Logic & timing','Campaign':'Outreach','Act':'Integrations','AI':'AI','Canvas':'Canvas'};
const libraryIcons={'Discover accounts':'globe','Find contacts':'users','Look up':'search','Enrich contact':'sparkle','Save account':'building','Save contact':'user','Add to list':'list','Assign owner':'user','Account criteria':'filter','Contact criteria':'filter','If / else':'route','Switch':'route','Filter':'filter','For each':'refresh','Merge':'flow','Wait':'clock','Approval':'check','Add to campaign':'send','Generate personalized message':'mail','Post to Slack':'slackBrand','Update Google Sheet':'sheetsBrand','HTTP request':'globe','AI step':'savantBrand','OpenAI · your key':'openaiBrand','Anthropic · your key':'claudeBrand','Note':'text'};
  const stepHelp=['Find companies that match your market.','Find the people you want to reach.','Find a specific record.','Fill in missing contact details.','Save an account to Prospects.','Save a contact to Prospects.','Organize records in a list.','Route a record to a teammate.','Keep accounts that meet your criteria.','Keep contacts that meet your criteria.','Split the workflow into two paths.','Route records across multiple paths.','Keep only matching records.','Repeat work for each item.','Bring workflow paths together.','Pause before the next step.','Ask a person to review before continuing.','Enroll contacts in an outreach campaign.','Draft a message using account context.','Send an update to Slack.','Write results to a spreadsheet.','Call an external service.','Describe a task for AI to complete.','Use OpenAI with your own API key.','Use Anthropic with your own API key.','Add an annotation to the workflow.'];
  const helpByType=Object.fromEntries(Object.values(groups).flat().map((n,i)=>[n,stepHelp[i]]));helpByType['Social signal']='Find relevant social posts from a query or keywords.';groups.Find.push('Social signal');libraryIcons['Social signal']='search';const helpFor=n=>helpByType[n]||'';
  function stepOption(n){return `<button class="ag-catalog-item" data-family="${stepFamily(n)}" data-ag="add-step" data-name="${E(n)}" aria-label="Add ${E(nodeLabel(n))}">${glyph(libraryIcons[n]||stepIcon(n),stepFamily(n),nodeTone(n))}<span class="ag-catalog-copy"><span class="ag-catalog-name">${E(nodeLabel(n))}</span><span class="ag-catalog-description">${E(helpFor(n))}</span></span>${tagMarkup(nodeTag(n))}</button>`;}
  function insertionIndex(){return s.insert===null?agent().steps.length:s.insert;}
  function stepList(){
    const a=agent(),query=s.query.trim().toLowerCase();
    if(a?.triggerPending){const choices=triggerChoices.filter(t=>t.join(' ').toLowerCase().includes(query));return `<div class="ag-catalog-section-label">Triggers <span>8</span></div>${choices.map(([value,label,help])=>`<button class="ag-catalog-item" data-ag="choose-trigger" data-value="${E(value)}" aria-label="Add ${E(label)} trigger">${glyph(triggerIcon(value),triggerFamily(value),triggerTone(value))}<span class="ag-catalog-copy"><span class="ag-catalog-name">${E(label)}</span><span class="ag-catalog-description">${E(help)}</span></span>${tagMarkup(triggerTag(value))}</button>`).join('')||'<p class="ag-catalog-empty">No matching triggers. Try another search.</p>'}`;}
    return Object.entries(catalogGroups).map(([group,names])=>{const found=names.filter(n=>!query||`${n} ${nodeLabel(n)} ${helpFor(n)} ${group}`.toLowerCase().includes(query));return found.length?`<details class="ag-catalog-group" ${query||group==='Logic'?'open':''}><summary>${glyph(catalogIcons[group],catalogFamilies[group],catalogTones[group])}<strong>${group}</strong><span class="ag-catalog-count">${found.length}</span>${I('chevD')}</summary><div>${found.map(stepOption).join('')}</div></details>`:'';}).join('')||'<p class="ag-catalog-empty">No matching nodes. Try another search.</p>';
  }
  function stepsPanel(){const pending=agent()?.triggerPending;return `<aside class="ag-catalog" aria-label="${pending?'Trigger catalog':'Node library'}"><header><div><strong>${pending?'Start with a trigger':'Node library'}</strong><span>${pending?'Choose what starts your workflow':'27 nodes · build your next step'}</span></div></header><label class="ag-search fr-search">${I('search')}<input id="agStepQuery" placeholder="${pending?'Search triggers':'Search nodes'}" aria-label="Search steps" value="${E(s.query)}"></label><div class="ag-catalog-list" id="agStepList">${stepList()}</div><footer>${I(pending?'info':'check')}<span>${pending?'One trigger starts each workflow.':'Trigger placed. Configure it anytime.'}</span></footer></aside>`;}
  function node(a,step,index){const trigger=step===null;const id=trigger?'trigger':step.id;return `<div class="ag-node ${trigger?'trigger':''} ${s.selected===id?'selected':''}" data-node="${id}" data-family="${stepFamily(trigger?'Trigger':step.type||step.name)}"><button class="ag-node-main" data-ag="select-step" data-id="${id}"><span class="ag-node-symbol">${trigger?'<img class="ag-trigger-orb" src="assets/savant-orb-paused.png" alt="">':I(libraryIcons[step.type||step.name]||stepIcon(step.type||step.name))}</span><span class="ag-node-content"><strong>${trigger?'Trigger':E(step.name)}</strong><span>${Object.keys(settingsErrors(savedSettings(a,id))).length?'<em class="ag-config-warning">Needs setup</em>':''}${E(trigger?(a.trigger.startsWith('Schedule')&&a.triggerConfig?scheduleSummary(a.triggerConfig):a.trigger):(step.type||step.name)==='Save account'&&step.config?`Save to ${step.config.destination} · ${step.config.duplicates}`:stepSummary(step))}</span></span>${I('chevR')}</button>${!trigger?`<div class="ag-node-actions">${iconBtn('Duplicate step','duplicate','copy',`data-id="${id}"`)}${iconBtn('Delete step','delete','trash',`data-id="${id}"`)}</div>`:''}</div><div class="ag-connector ${index<a.steps.length-1?'ag-connected':''}"><button class="ag-insert" data-ag="insert" data-index="${index+1}" aria-label="Add step ${trigger?'after trigger':`after ${E(step.name)}`}">${I('plus')}</button></div>`;}
  const aiOrb=()=>'<img class="ag-ai-orb" src="assets/savant-orb-paused.png" alt="">';
  let pickerTrigger=null;
  function closeStepPicker(restoreFocus=false){
    s.graphInsert=null;root?.querySelector('.ag-pending-wire')?.remove();
    const picker=root?.querySelector('#agStepPicker');if(picker){picker.removeAttribute('id');if(window.SproutsMotion)window.SproutsMotion.leave(picker);else picker.remove();}pickerTrigger?.setAttribute?.('aria-expanded','false');
    if(restoreFocus)pickerTrigger?.focus();pickerTrigger=null;s.insert=null;s.query='';
  }
  function openStepPicker(trigger){
    closeStepPicker(false);s.insert=+trigger.dataset.index;s.query='';
    if(!trigger.getBoundingClientRect)return;
    pickerTrigger=trigger;trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-haspopup','dialog');
    const c=root.querySelector('#agCanvas'),bounds=c.getBoundingClientRect(),anchor=trigger.getBoundingClientRect();
    const width=Math.min(320,bounds.width-24),availableBelow=bounds.bottom-anchor.bottom-20,availableAbove=anchor.top-bounds.top-20;
    const below=availableBelow>=360||availableBelow>=availableAbove;
    const height=Math.min(440,Math.max(160,below?availableBelow:availableAbove));
    const left=Math.max(bounds.left+12,Math.min(anchor.left+anchor.width/2-width/2,bounds.right-width-12));
    const top=below?anchor.bottom+8:Math.max(bounds.top+12,anchor.top-height-8);
    c.insertAdjacentHTML('beforeend',`<section id="agStepPicker" class="ag-step-picker" role="dialog" aria-label="Add a step" data-ai-ui style="left:${left}px;top:${top}px;width:${width}px;height:${height}px"><header><strong>Add a step</strong>${iconBtn('Close step picker','close-picker','x')}</header><label class="ag-search fr-search">${I('search')}<input id="agPickerQuery" aria-label="Search steps to insert" placeholder="Search all 27 nodes" autocomplete="off"></label><div id="agPickerResults" class="ag-picker-results">${stepList()}</div></section>`);
    root.querySelector('#agPickerQuery').focus();
  }
  function graphPorts(st){
    const type=st?.type||st?.name;if(type==='Note')return [];
    if(type==='If / else')return ['True','False'];
    if(type==='Add to campaign'&&st.config?.portContract==='success-error')return ['Success','Error'];
    if(type==='For each')return ['Each item','Done'];
    if(type==='Switch'){const c={...stepDefaults('Switch'),...st.config};let cases=[];try{cases=JSON.parse(c.caseRules||'[]').map(r=>r.path);}catch{}if(!cases.length)try{cases=Object.values(JSON.parse(c.cases));}catch{}return [...new Set([...cases,...(c.useDefault!==false?[c.defaultPath||'Default']:[])])];}
    return ['Next'];
  }
  function graphDefinition(a){
    const nodes=[{id:'trigger'},...a.steps.filter(st=>st.type!=='Note')];
    return {enabled:true,positions:Object.fromEntries([{id:'trigger'},...a.steps].map((st,i)=>[st.id,{x:0,y:i*230}])),edges:nodes.slice(0,-1).map((st,i)=>({from:st.id,port:graphPorts(st)[0],to:nodes[i+1].id}))};
  }
  function ensureGraph(a){if(!a.graph)a.graph=graphDefinition(a);return a.graph;}
  function graphLayout(a,sizes={}){
    const ids=['trigger',...a.steps.map(st=>st.id)],edges=a.graph?.edges||[],depth={trigger:0};
    for(let pass=0;pass<ids.length;pass++)for(const edge of edges)if(depth[edge.from]!==undefined)depth[edge.to]=Math.max(depth[edge.to]??0,depth[edge.from]+1);
    const last=Math.max(0,...Object.values(depth))+1,rows=new Map(),seen=new Set(),order=[];
    function visit(id){if(seen.has(id))return;seen.add(id);order.push(id);for(const port of graphPorts(a.steps.find(st=>st.id===id)))for(const edge of edges.filter(e=>e.from===id&&e.port===port))visit(edge.to);}
    visit('trigger');ids.forEach(visit);
    for(const id of order){const row=depth[id]??last;if(!rows.has(row))rows.set(row,[]);rows.get(row).push(id);}
    const positions={},rowY=new Map();let y=0;
    for(const row of [...rows.keys()].sort((a,b)=>a-b)){rowY.set(row,y);y+=Math.max(...rows.get(row).map(id=>sizes[id]?.h||140))+80;}
    for(const [row,nodes] of rows)nodes.forEach((id,col)=>{positions[id]={x:col*440,y:rowY.get(row)};});
    return positions;
  }
  const selectedCanvasSteps=a=>(s.canvasSelected||[]).filter(id=>a?.steps.some(step=>step.id===id));
  function setCanvasSelection(ids,focus=true){s.canvasSelected=[...new Set(ids)].filter(id=>agent()?.steps.some(step=>step.id===id));s.selected=null;draw();if(focus)root.querySelector('#agCanvas')?.focus({preventScroll:true});}
  function copyCanvasSelection(a){const ids=selectedCanvasSteps(a);if(!ids.length){s.graphNotice='Select a step to copy.';draw();return false;}const selected=new Set(ids),positions=Object.fromEntries(ids.map(id=>[id,{...graphPosition(a,id)}])),subPositions=Object.fromEntries(Object.entries(a.graph?.subPositions||{}).filter(([id])=>ids.some(parent=>id.startsWith(parent+':'))));canvasClipboard={steps:a.steps.filter(step=>selected.has(step.id)).map(step=>structuredClone(step)),edges:(a.graph?.edges||[]).filter(edge=>selected.has(edge.from)&&selected.has(edge.to)).map(edge=>({...edge})),positions,subPositions};s.graphNotice=ids.length+' step'+(ids.length===1?'':'s')+' copied. Paste in this or another agent.';draw();return true;}
  function pasteCanvasSelection(a){if(!canvasClipboard?.steps.length){s.graphNotice='Copy a step first.';draw();return;}const g=ensureGraph(a),oldIds=canvasClipboard.steps.map(step=>step.id),ids=new Map(oldIds.map(id=>[id,uid()])),points=oldIds.map(id=>canvasClipboard.positions[id]),minX=Math.min(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),occupied=['trigger',...a.steps.map(step=>step.id)].map(id=>graphPosition(a,id));let offset=null;for(let tryIndex=0;tryIndex<40;tryIndex++){const candidate={x:420+(tryIndex%5)*440,y:160+Math.floor(tryIndex/5)*230};const collision=points.some(p=>occupied.some(q=>Math.abs(p.x-minX+candidate.x-q.x)<400&&Math.abs(p.y-minY+candidate.y-q.y)<200));if(!collision){offset=candidate;break;}}if(!offset){s.graphNotice='No clear space to paste these steps. Tidy the workflow or move existing steps and try again.';draw();return;}const added=canvasClipboard.steps.map(step=>({...structuredClone(step),id:ids.get(step.id)}));a.steps.push(...added);for(const oldId of oldIds){const p=canvasClipboard.positions[oldId];g.positions[ids.get(oldId)]={x:Math.max(0,p.x-minX+offset.x),y:Math.max(0,p.y-minY+offset.y)};}for(const [key,p] of Object.entries(canvasClipboard.subPositions||{})){const parent=oldIds.find(id=>key.startsWith(id+':'));if(parent){g.subPositions??={};g.subPositions[ids.get(parent)+key.slice(parent.length)]={x:Math.max(0,p.x-minX+offset.x),y:Math.max(0,p.y-minY+offset.y)};}}g.edges.push(...canvasClipboard.edges.map(edge=>({...edge,from:ids.get(edge.from),to:ids.get(edge.to)})));delete a.textDraft;persist();s.canvasSelected=added.map(step=>step.id);s.selected=null;s.graphNotice=added.length+' step'+(added.length===1?'':'s')+' pasted. Connect the new path to the trigger when ready.';draw();root.querySelector('#agCanvas')?.focus({preventScroll:true});}
  function graphAncestors(a,id,seen=new Set()){
    for(const edge of a.graph?.edges||[])if(edge.to===id&&!seen.has(edge.from)){seen.add(edge.from);graphAncestors(a,edge.from,seen);}return seen;
  }
  function graphList(a,id,seen=new Set()){
    if(seen.has(id))return null;seen=new Set(seen).add(id);
    const incoming=(a.graph?.edges||[]).filter(e=>e.to===id);if(!incoming.length)return null;
    const values=incoming.map(e=>{if(e.from==='trigger')return a.triggerConfig?.eventType==='Added to list'?a.triggerConfig.list||null:null;const st=a.steps.find(st=>st.id===e.from);return ['Add to list','Save account','Save contact','Find contacts','Generate personalized message','Assign owner'].includes(st?.type)&&st.config?.list?st.config.list:graphList(a,e.from,seen);});
    return values.every(v=>v&&v===values[0])?values[0]:null;
  }
  function graphProblem(a){
    if(!a.graph)return '';const g=a.graph,ids=new Set(['trigger',...a.steps.map(st=>st.id)]);
    if(!Array.isArray(g.edges)||g.edges.length>500||!g.positions||typeof g.positions!=='object'||Array.isArray(g.positions)||Object.values(g.positions).some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0))return 'Connections need a valid edges array and node positions.';
    if(g.subPositions&&(typeof g.subPositions!=='object'||Array.isArray(g.subPositions)||Object.values(g.subPositions).some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0)))return 'Attachment positions must be finite, nonnegative coordinates.';
    const connections=new Set();for(const e of g.edges){if(!e||!ids.has(e.from)||!ids.has(e.to)||e.to==='trigger'||e.from===e.to)return 'A connection references an unavailable node.';if(!graphPorts(a.steps.find(st=>st.id===e.from)).includes(e.port))return 'A connection uses a removed output path. Reconnect that path.';const key=JSON.stringify([e.from,e.port,e.to]);if(connections.has(key))return 'This connection already exists.';connections.add(key);}
    const visiting=new Set(),visited=new Set();function cycle(id){if(visiting.has(id))return true;if(visited.has(id))return false;visiting.add(id);for(const e of g.edges.filter(e=>e.from===id))if(cycle(e.to))return true;visiting.delete(id);visited.add(id);return false;}
    if([...ids].some(cycle))return 'Circular connections are unsupported. Use For each for iteration.';
    for(const st of a.steps)if(st.type!=='Note'&&!graphAncestors(a,st.id).has('trigger'))return st.name+' is disconnected from the trigger.';
    return '';
  }
  let graphFeedback=null;
  function connectGraph(a,from,port,to){
    const g=ensureGraph(a),before=g.edges;g.edges=[...g.edges,{from,port,to}];
    const issue=graphProblem(a);if(issue&&!issue.includes('disconnected')){g.edges=before;return issue;}delete a.textDraft;persist();graphFeedback={from,port,to};return '';
  }
  function graphPosition(a,id){const i=id==='trigger'?0:a.steps.findIndex(st=>st.id===id)+1,p=a.graph?.positions?.[id];return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?p:{x:0,y:Math.max(0,i)*230};}
  function aiSubnodes(a){return a.steps.filter(st=>st.type==='AI step').flatMap(st=>{const c={...stepDefaults('AI step'),...st.config},items=[];if(c.model!=='Not attached')items.push({key:'model',name:c.model==='Workspace default'?'Sprouts AI Router':c.model,kind:'Chat model',icon:c.model.startsWith('OpenAI')?'openaiBrand':c.model.startsWith('Anthropic')?'claudeBrand':c.model==='Workspace default'?'savantBrand':'sparkle'});if(c.fallback==='Use workspace fallback')items.push({key:'fallback',name:'Workspace fallback',kind:'Fallback model',icon:'refresh'});if(c.memory!=='None')items.push({key:'memory',name:c.memory,kind:'Memory',icon:'clock'});for(const f of aiSections['Tools & context'].filter(f=>f[2]==='check'&&c[f[1]]))items.push({key:f[1],name:f[0],kind:'Tool',icon:toolBrands[f[1]]||'settings'});return items.map((item,index)=>{const id=st.id+':'+item.key,p=graphPosition(a,st.id),pos=a.graph?.subPositions?.[id]||{x:p.x+470+Math.floor(index/4)*280,y:p.y+index%4*130};return {...item,id,parent:st.id,pos};});});}
  // Keep a moved card (and its automatic AI attachments) clear of the rest of the graph.
  // Search nearby obstacle boundaries; never move neighbours or rewrite connections.
  function graphMovePosition(a,id,requested,{sub=false,snap=10,sizes={}}={}){
    const origin=sub?aiSubnodes(a).find(n=>n.id===id).pos:graphPosition(a,id);
    const attachments=aiSubnodes(a);
    const cards=['trigger',...a.steps.map(st=>st.id)].map(key=>({id:key,...graphPosition(a,key),w:sizes[key]?.w||360,h:sizes[key]?.h||140}));
    cards.push(...attachments.map(n=>({id:n.id,...n.pos,w:sizes[n.id]?.w||250,h:sizes[n.id]?.h||96})));
    const follows=new Set([id,...(!sub?attachments.filter(n=>n.parent===id&&!a.graph?.subPositions?.[n.id]).map(n=>n.id):[])]);
    const parts=cards.filter(n=>follows.has(n.id)).map(n=>({...n,x:n.x-origin.x,y:n.y-origin.y}));
    const obstacles=cards.filter(n=>!follows.has(n.id)),gapX=40,gapY=64;
    const wanted={x:Math.max(0,Math.round(requested.x/snap)*snap),y:Math.max(0,Math.round(requested.y/snap)*snap)};
    const clear=p=>parts.every(n=>p.x+n.x>=0&&p.y+n.y>=0&&obstacles.every(o=>p.x+n.x+n.w+gapX<=o.x||p.x+n.x>=o.x+o.w+gapX||p.y+n.y+n.h+gapY<=o.y||p.y+n.y>=o.y+o.h+gapY));
    if(clear(wanted))return wanted;
    const xs=new Set([wanted.x,0]),ys=new Set([wanted.y,0]);
    for(const n of parts)for(const o of obstacles){
      xs.add(Math.ceil((o.x+o.w+gapX-n.x)/snap)*snap);xs.add(Math.floor((o.x-n.w-gapX-n.x)/snap)*snap);
      ys.add(Math.ceil((o.y+o.h+gapY-n.y)/snap)*snap);ys.add(Math.floor((o.y-n.h-gapY-n.y)/snap)*snap);
    }
    let best=null,distance=Infinity;
    for(const x of xs)for(const y of ys){if(x<0||y<0)continue;const d=(x-wanted.x)**2+(y-wanted.y)**2;if(d<distance&&clear({x,y})){best={x,y};distance=d;}}
    return best||{...origin};
  }
  function graphGroupClear(a,ids,sizes={}){const moved=new Set(ids),cards=['trigger',...a.steps.map(st=>st.id)].map(id=>({id,...graphPosition(a,id),w:sizes[id]?.w||360,h:sizes[id]?.h||140}));cards.push(...aiSubnodes(a).map(n=>({id:n.id,parent:n.parent,...n.pos,w:sizes[n.id]?.w||250,h:sizes[n.id]?.h||96})));for(const card of cards){if(!moved.has(card.id)&&!moved.has(card.parent))continue;if(card.x<0||card.y<0)return false;for(const other of cards){if(other===card||moved.has(other.id)||moved.has(other.parent))continue;if(!(card.x+card.w+40<=other.x||card.x>=other.x+other.w+40||card.y+card.h+64<=other.y||card.y>=other.y+other.h+64))return false;}}return true;}
  function aiSubLines(a){return aiSubnodes(a).map(n=>{const p=graphPosition(a,n.parent),slot=n.key==='model'||n.key==='fallback'?28:n.key==='memory'?70:112,x=p.x+360,y=p.y+slot,endX=n.pos.x,endY=n.pos.y+48,m=(x+endX)/2;return `<path class="ag-ai-attachment-line" d="M ${x} ${y} C ${m} ${y},${m} ${endY},${endX} ${endY}"/>`;}).join('');}
  function aiGraphPorts(st){if(st.id==='trigger')return `<div class="ag-node-actions" data-ai-ui>${iconBtn('Remove trigger','delete-trigger','trash')}</div>`;if(st.type!=='AI step')return '';return `<div class="ag-ai-graph-ports" data-ai-ui>${[['model','Model'],['memory','Memory'],['tools','Tools']].map(([key,label])=>`<button data-ag="ai-canvas-edit" data-id="${st.id}" data-key="${key}" aria-label="Configure ${label.toLowerCase()} for ${E(st.name)}"><span>${label}</span><i></i>${I('plus')}</button>`).join('')}</div>`;}
  function aiSubcanvas(a){return aiSubnodes(a).map(n=>`<section class="ag-ai-subnode" data-subnode="${E(n.id)}" style="left:${n.pos.x}px;top:${n.pos.y}px" aria-label="${E(n.kind+' · '+n.name)}"><button class="ag-sub-drag" data-sub-drag="${E(n.id)}" aria-label="Move ${E(n.name)} attachment. Drag or use arrow keys." data-ai-ui></button><span class="ag-sub-input" aria-hidden="true"></span><button class="ag-sub-main" data-ag="ai-canvas-edit" data-id="${n.parent}" data-key="${n.key}" data-ai-ui><span class="ag-node-symbol" data-family="ai">${I(n.icon)}</span><span><small>${E(n.kind)}</small><strong>${E(n.name)}</strong><small>Local configuration</small></span></button>${iconBtn('Remove '+n.name+' attachment','ai-canvas-remove','x',`data-id="${n.parent}" data-key="${n.key}" data-ai-ui`)}</section>`).join('');}
  function aiDetachDialog(a){if(!s.aiDetach)return '';const st=a.steps.find(x=>x.id===s.aiDetach.id);return `<div class="ag-sub-confirm-backdrop" data-ai-ui><section role="dialog" aria-modal="true" aria-labelledby="agSubRemoveTitle" class="ag-sub-confirm"><h3 id="agSubRemoveTitle">Remove attachment?</h3><p>Remove this configuration from ${E(st?.name||'the AI step')}. You can add it again from its canvas port.</p><div>${btn('Cancel','ai-canvas-cancel','ghost')}${btn('Remove attachment','ai-canvas-confirm','primary')}</div></section></div>`;}

  function graphSize(a){const points=['trigger',...a.steps.map(st=>st.id)].map(id=>graphPosition(a,id)).concat(aiSubnodes(a).map(n=>n.pos));return {w:Math.max(...points.map(p=>p.x))+420,h:Math.max(...points.map(p=>p.y))+220};}
  function notePreview(value){return E(String(value||'Add a note')).split('\n').map(line=>'<div>'+line.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/^[-*] /,'• ')+'</div>').join('');}
  function graphConnections(a){
    const feedback=graphFeedback;graphFeedback=null;
    return aiSubLines(a)+(a.graph?.edges||[]).map((e,i)=>{const from=graphPosition(a,e.from),to=graphPosition(a,e.to),ports=graphPorts(a.steps.find(st=>st.id===e.from)),x1=from.x+360*(ports.indexOf(e.port)+1)/(ports.length+1),y1=from.y+140,x2=to.x+180,y2=to.y,m=(y1+y2)/2;return `<path class="${feedback&&feedback.from===e.from&&feedback.port===e.port&&feedback.to===e.to?'ag-connection-new':''}" pathLength="100" d="M ${x1} ${y1} C ${x1} ${m},${x2} ${m},${x2} ${y2}"/>`;}).join('');
  }
  function graphCanvas(a){
    if(a.triggerPending)return `<div class="ag-start-canvas"><img class="ag-start-art" src="assets/empty-states/workflow-empty-approved.png" width="1774" height="887" alt="" aria-hidden="true" draggable="false"><span class="ag-start-eyebrow">YOUR WORKFLOW STARTS HERE</span><h2>Ready to build your workflow?</h2><p>Choose a trigger to get started, or build it with Savant.</p>${btn('Choose a trigger','show-triggers','ghost','plus')}${btn(aiOrb()+'Build with Savant','focus-savant','ghost','')}</div>`;
    const size=graphSize(a),issue=graphProblem(a);return `${aiDetachDialog(a)}${s.graphNotice||issue||s.graphLink?`<div class="ag-graph-status" data-ai-ui><span role="status">${E(s.graphNotice||issue||'Choose a destination input port. Escape cancels.')}</span></div>`:''}<div class="ag-world ag-graph-world" id="agWorld" style="width:${size.w}px;height:${size.h}px;transform:translate(${s.x}px,${s.y}px) scale(${s.zoom})"><svg class="ag-graph-lines" width="${size.w}" height="${size.h}" aria-hidden="true">${graphConnections(a)}</svg>${[{id:'trigger',name:triggerLabel(a.trigger),type:'Trigger'},...a.steps].map((st,i)=>{const p=graphPosition(a,st.id),ports=graphPorts(st),note=st.type==='Note';return `<div class="ag-node ag-graph-node ag-flow-card ${st.id==='trigger'?'trigger':''} ${s.selected===st.id?'selected':''} ${note?'ag-canvas-note':''} ${st.type==='AI step'&&contactOutputs.get(a.id+':'+st.id)?.status==='running'?'ag-processor-preview':''}" data-node="${st.id}" data-family="${st.id==='trigger'?triggerFamily(a.trigger):stepFamily(st.type)}" data-tone="${st.id==='trigger'?triggerTone(a.trigger):nodeTone(st.type)}" data-shade="${E(st.config?.shade||'Neutral')}" style="left:${p.x}px;top:${p.y}px"><button class="ag-graph-drag" data-graph-drag="${st.id}" aria-label="Move ${E(st.name)}. Drag or use arrow keys." title="Drag to move; arrow keys move 20 pixels" data-ai-ui></button>${st.id==='trigger'||note?'':`<button class="ag-graph-target ${s.graphLink?'is-ready':''}" data-ag="graph-target" data-id="${st.id}" aria-label="Connect to ${E(st.name)}" title="Input" data-ai-ui></button>`}<button class="ag-node-main ag-flow-face" data-ag="select-step" data-id="${st.id}" aria-label="Configure ${E(st.name===st.type?nodeLabel(st.type):st.name)}" data-ai-ui><span class="ag-flow-identity">${glyph(st.id==='trigger'?triggerIcon(a.trigger):libraryIcons[st.type]||stepIcon(st.type),st.id==='trigger'?triggerFamily(a.trigger):stepFamily(st.type),st.id==='trigger'?triggerTone(a.trigger):nodeTone(st.type))}<span><strong>${E(st.id==='trigger'?triggerLabel(a.trigger):st.name===st.type?nodeLabel(st.type):st.name)}</strong><small>${st.id==='trigger'?'Workflow trigger':String(i).padStart(2,'0')+' · '+nodeCategory(st.type)}</small></span>${I('settings')}</span><span class="ag-flow-body"><span class="ag-flow-description">${E(st.id==='trigger'?(a.triggerConfigured===false?triggerChoices.find(t=>t[0]===a.trigger)?.[2]||a.trigger:a.trigger.startsWith('Schedule')?scheduleSummary(a.triggerConfig):triggerChoices.find(t=>t[0]===a.trigger)?.[2]||a.trigger):st.type==='Save account'&&st.config?`Save to ${st.config.destination} · ${st.config.duplicates}`:st.config||st.description?stepSummary(st):helpFor(st.type))}</span><span class="ag-flow-footer">${tagMarkup(st.id==='trigger'?triggerTag(a.trigger):nodeTag(st.type))}<span class="ag-setup-state" data-ready="${st.id==='trigger'?!triggerNeedsSetup(a):!stepSetupIssue(st)}">${I((st.id==='trigger'?triggerNeedsSetup(a):!!stepSetupIssue(st))?'info':'check')}${(st.id==='trigger'?triggerNeedsSetup(a):!!stepSetupIssue(st))?'Needs setup':'Configured'}</span><span class="ag-configure-label">Configure ${I('chevR')}</span></span></span></button>${note?`<div class="ag-note-markdown">${notePreview(st.config?.markdown)}</div>`:''}${st.id==='trigger'?'':`<div class="ag-node-actions" data-ai-ui>${iconBtn('Duplicate step','duplicate','copy',`data-id="${st.id}"`)}${iconBtn('Delete step','delete','trash',`data-id="${st.id}"`)}</div>`}${aiGraphPorts(st)}${ports.map((port,k)=>`<div class="ag-graph-output" data-connected="${(a.graph.edges||[]).some(e=>e.from===st.id&&e.port===port)}" style="left:${100*(k+1)/(ports.length+1)}%"><button class="ag-graph-source ${s.graphLink?.from===st.id&&s.graphLink.port===port?'on':''}" data-ag="graph-source" data-id="${st.id}" data-port="${E(port)}" aria-label="Connect ${E(st.name)} ${E(port)} output" title="Drag or click to connect" data-ai-ui></button>${port!=='Next'?`<span>${E(port)}</span>`:''}<button class="ag-insert" data-ag="graph-insert" data-id="${st.id}" data-port="${E(port)}" data-index="${i}" aria-label="Add step on ${E(port)} path after ${E(st.name)}" data-ai-ui>${I('plus')}</button></div>`).join('')}</div>`;}).join('')}${aiSubcanvas(a)}${(a.graph.edges||[]).map((e,i)=>{const f=graphPosition(a,e.from),t=graphPosition(a,e.to),ports=graphPorts(a.steps.find(st=>st.id===e.from)),x1=f.x+360*(ports.indexOf(e.port)+1)/(ports.length+1);return `<button class="ag-edge-remove" data-ag="graph-remove-edge" data-index="${i}" data-from="${E(e.from)}" data-to="${E(e.to)}" style="left:${(x1+t.x+180)/2}px;top:${(f.y+140+t.y)/2}px" title="Remove connection" aria-label="Remove ${E(e.port)} connection from ${E(e.from==='trigger'?'Trigger':a.steps.find(st=>st.id===e.from)?.name||e.from)}" data-ai-ui>${I('x')}</button>`;}).join('')}</div>`;
  }
  function refreshGraphLines(a){const size=graphSize(a),world=root.querySelector('.ag-graph-world'),svg=root.querySelector('.ag-graph-lines');if(!world||!svg)return;world.style.width=size.w+'px';world.style.height=size.h+'px';svg.setAttribute('width',size.w);svg.setAttribute('height',size.h);svg.innerHTML=graphConnections(a);for(const n of aiSubnodes(a)){const el=root.querySelector('[data-subnode="'+n.id+'"]');if(el){el.style.left=n.pos.x+'px';el.style.top=n.pos.y+'px';}}root.querySelectorAll('.ag-edge-remove').forEach((b,i)=>{const e=a.graph.edges[i],f=graphPosition(a,e.from),t=graphPosition(a,e.to),ports=graphPorts(a.steps.find(st=>st.id===e.from)),x=f.x+360*(ports.indexOf(e.port)+1)/(ports.length+1);b.style.left=(x+t.x+180)/2+'px';b.style.top=(f.y+140+t.y)/2+'px';});}
  // Direct pointer feedback on the background grid; no idle animation or graph updates.
  function bindCanvasHover(opt){
    let frame=0,canvas=null,layer=null,point=null;
    const clear=()=>{if(frame)cancelAnimationFrame(frame);frame=0;layer?.classList.remove('is-active');canvas=null;layer=null;point=null;};
    const paint=()=>{
      frame=0;if(!canvas?.isConnected||!layer?.isConnected||!point){clear();return;}
      const bounds=canvas.getBoundingClientRect(),x=point.x-bounds.left,y=point.y-bounds.top;
      if(x<0||y<0||x>bounds.width||y>bounds.height){clear();return;}
      layer.style.setProperty('--ag-hover-x',x+'px');layer.style.setProperty('--ag-hover-y',y+'px');layer.classList.add('is-active');
    };
    root.addEventListener('pointermove',e=>{
      const next=e.target.closest('#agCanvas');
      if(e.pointerType==='touch'||!next||e.target.closest('.ag-purpose,.ag-canvas-tools,#agStepPicker,.ag-graph-status')){clear();return;}
      if(next!==canvas){clear();canvas=next;layer=canvas.querySelector('.ag-grid-hover');}
      if(!layer)return;point={x:e.clientX,y:e.clientY};if(!frame)frame=requestAnimationFrame(paint);
    },{...opt,passive:true});
    root.addEventListener('pointerout',e=>{if(canvas&&!canvas.contains(e.relatedTarget))clear();},opt);
    root.addEventListener('pointercancel',clear,opt);
    window.addEventListener?.('blur',clear,opt);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();},opt);
    opt.signal?.addEventListener('abort',clear,{once:true});
  }
  function bindGraph(opt){
    let moving=null,wiring=null,suppressUntil=0,moveFrame=0;
    const measuredSizes=()=>Object.fromEntries([...root.querySelectorAll('.ag-graph-node,.ag-ai-subnode')].map(n=>[n.dataset.node||n.dataset.subnode,{w:n.offsetWidth,h:n.offsetHeight}]));
    const paintMove=()=>{moveFrame=0;if(!moving?.moved)return;const a=agent(),p=moving.position,g=ensureGraph(a);g.subPositions??={};if(moving.group?.length>1){const dx=p.x-moving.start.x,dy=p.y-moving.start.y;for(const id of moving.group){const start=moving.groupStart[id],next={x:Math.max(0,start.x+dx),y:Math.max(0,start.y+dy)};g.positions[id]=next;const node=root.querySelector('[data-node="'+id+'"]');if(node){node.style.left=next.x+'px';node.style.top=next.y+'px';}}for(const [id,start] of Object.entries(moving.groupSubStart||{}))g.subPositions[id]={x:Math.max(0,start.x+dx),y:Math.max(0,start.y+dy)};}else{(moving.sub?g.subPositions:g.positions)[moving.id]=p;const node=root.querySelector('['+(moving.sub?'data-subnode':'data-node')+'="'+moving.id+'"]');if(node){node.style.left=p.x+'px';node.style.top=p.y+'px';}}refreshGraphLines(a);syncCanvasChrome();};
    const stopMoveFrame=()=>{if(moveFrame)cancelAnimationFrame(moveFrame);moveFrame=0;};
    const finishMove=()=>{stopMoveFrame();root.classList.remove('ag-card-dragging');root.querySelector('.is-dragging')?.classList.remove('is-dragging');};
    opt.signal?.addEventListener('abort',stopMoveFrame,{once:true});
    const revealNodeEdges=node=>root.querySelectorAll('.ag-edge-remove').forEach(button=>button.classList.toggle('is-node-hovered',!!node&&(button.dataset.from===node.dataset.node||button.dataset.to===node.dataset.node)));
    root.addEventListener('pointerover',e=>{const node=e.target.closest('.ag-graph-node');if(node)revealNodeEdges(node);},opt);
    root.addEventListener('pointerout',e=>{const node=e.target.closest('.ag-graph-node');if(node&&!node.contains(e.relatedTarget)&&!node.contains(document.activeElement))revealNodeEdges(null);},opt);
    root.addEventListener('focusin',e=>{const node=e.target.closest('.ag-graph-node');if(node)revealNodeEdges(node);},opt);
    root.addEventListener('focusout',e=>{const node=e.target.closest('.ag-graph-node');if(node&&!node.contains(e.relatedTarget)&&!node.matches(':hover'))revealNodeEdges(null);},opt);
    root.addEventListener('dragstart',e=>{if(e.target.closest('.ag-graph-node,.ag-ai-subnode'))e.preventDefault();},opt);
    const point=e=>{const r=root.querySelector('.ag-graph-world').getBoundingClientRect();return {x:(e.clientX-r.left)/s.zoom,y:(e.clientY-r.top)/s.zoom};};
    const clearWire=()=>{root.querySelector('.ag-pending-wire')?.remove();root.querySelectorAll('.ag-wire-target,.ag-wire-invalid').forEach(n=>n.classList.remove('ag-wire-target','ag-wire-invalid'));};
    const targetAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.ag-graph-node');
    const issueFor=(link,to)=>{const a=agent(),g=a.graph||graphDefinition(a);return graphProblem({...a,graph:{...g,edges:[...g.edges.filter(e=>!(e.from===link.from&&e.port===link.port)),{from:link.from,port:link.port,to}]}});};
    const showWire=e=>{clearWire();const a=agent(),link=wiring||s.graphLink;if(!link)return;const p=graphPosition(a,link.from),ports=graphPorts(a.steps.find(st=>st.id===link.from)),x=p.x+360*(ports.indexOf(link.port)+1)/(ports.length+1),y=p.y+140,q=point(e),dy=Math.max(40,Math.abs(q.y-y)/2);root.querySelector('.ag-graph-lines')?.insertAdjacentHTML('beforeend',`<path class="ag-pending-wire" d="M ${x} ${y} C ${x} ${y+dy},${q.x} ${q.y-dy},${q.x} ${q.y}"/>`);const target=targetAt(e);if(target){const issue=issueFor(link,target.dataset.node);target.classList.add(issue&&!issue.includes('disconnected')?'ag-wire-invalid':'ag-wire-target');}};
    root.addEventListener('click',e=>{if(Date.now()<suppressUntil){suppressUntil=0;e.preventDefault();e.stopImmediatePropagation();return;}const card=e.target.closest('.ag-graph-node');if(s.graphLink&&card&&!e.target.closest('[data-ag="graph-source"]')){e.preventDefault();e.stopImmediatePropagation();s.graphNotice=connectGraph(agent(),s.graphLink.from,s.graphLink.port,card.dataset.node);s.graphLink=null;clearWire();draw();}}, {...opt,capture:true});
    root.addEventListener('pointerdown',e=>{if(e.button!==0||space||s.graphLink||e.shiftKey)return;const port=e.target.closest('[data-ag="graph-source"]'),handle=e.target.closest('[data-graph-drag],[data-sub-drag]'),card=e.target.closest('.ag-graph-node,.ag-ai-subnode');if(port){e.preventDefault();closeStepPicker(false);wiring={from:port.dataset.id,port:port.dataset.port,x:e.clientX,y:e.clientY};port.focus({preventScroll:true});port.setPointerCapture?.(e.pointerId);return;}if(!handle&&(!card||e.target.closest('button:not(.ag-node-main):not(.ag-sub-main),input,textarea,select,.ag-ai-graph-ports,.ag-graph-output')))return;if(handle||card){const a=agent(),sub=!!(handle?.dataset.subDrag||card?.dataset.subnode),id=handle?.dataset.graphDrag||handle?.dataset.subDrag||card.dataset.node||card.dataset.subnode,p=sub?aiSubnodes(a).find(n=>n.id===id).pos:graphPosition(a,id),group=!sub&&selectedCanvasSteps(a).includes(id)?selectedCanvasSteps(a):[];moving={id,sub,group,groupStart:Object.fromEntries(group.map(key=>[key,{...graphPosition(a,key)}])),groupSubStart:Object.fromEntries(Object.entries(a.graph?.subPositions||{}).filter(([key])=>group.some(parent=>key.startsWith(parent+':')))),x:e.clientX,y:e.clientY,start:{...p},moved:false,capture:handle||card,pointerId:e.pointerId,originalGraph:a.graph?JSON.parse(JSON.stringify(a.graph)):null,view:{x:s.x,y:s.y},sizes:measuredSizes()};}},opt);
    window.addEventListener?.('pointermove',e=>{if(wiring){if(Math.hypot(e.clientX-wiring.x,e.clientY-wiring.y)>5){wiring.moved=true;showWire(e);}return;}if(s.graphLink){showWire(e);return;}if(!moving||e.pointerId!==moving.pointerId)return;if(!moving.moved&&Math.hypot(e.clientX-moving.x,e.clientY-moving.y)<=5)return;
      if(!moving.moved){moving.capture?.setPointerCapture?.(moving.pointerId);root.classList.add('ag-card-dragging');moving.capture.closest('.ag-graph-node,.ag-ai-subnode')?.classList.add('is-dragging');revealNodeEdges(null);}
      moving.moved=true;e.preventDefault();moving.position={x:Math.max(0,moving.start.x+(e.clientX-moving.x)/s.zoom),y:Math.max(0,moving.start.y+(e.clientY-moving.y)/s.zoom)};if(moving.group?.length>1){const minX=Math.min(...Object.values(moving.groupStart).map(p=>p.x)),minY=Math.min(...Object.values(moving.groupStart).map(p=>p.y));moving.position.x=Math.max(moving.start.x-minX,moving.position.x);moving.position.y=Math.max(moving.start.y-minY,moving.position.y);}
      if(!moveFrame)moveFrame=requestAnimationFrame(paintMove);
    },opt);
    window.addEventListener?.('pointerup',e=>{if(moving&&e.pointerId===moving.pointerId){stopMoveFrame();if(moving.moved){if(moving.group?.length>1){moving.position={x:Math.round(moving.position.x/10)*10,y:Math.round(moving.position.y/10)*10};paintMove();if(!graphGroupClear(agent(),moving.group,moving.sizes)){agent().graph=moving.originalGraph;s.graphNotice='No clear space for this group. The previous positions were kept.';draw();}else{delete agent().textDraft;persist();}}else{moving.position=graphMovePosition(agent(),moving.id,moving.position,{sub:moving.sub,sizes:moving.sizes});paintMove();delete agent().textDraft;persist();}suppressUntil=Date.now()+250;}finishMove();moving=null;}if(!wiring)return;const link=wiring;wiring=null;clearWire();if(!link.moved)return;suppressUntil=Date.now()+80;const target=targetAt(e);if(target){s.graphNotice=connectGraph(agent(),link.from,link.port,target.dataset.node);s.graphLink=null;draw();return;}if(e.target.closest?.('#agCanvas')||document.elementFromPoint(e.clientX,e.clientY)?.closest('#agCanvas')){const q=point(e),index=link.from==='trigger'?0:agent().steps.findIndex(st=>st.id===link.from)+1,port=root.querySelector('[data-ag="graph-source"][data-id="'+link.from+'"][data-port="'+CSS.escape(link.port)+'"]');ensureGraph(agent());openStepPicker({dataset:{index},getBoundingClientRect:()=>({left:e.clientX,top:e.clientY,bottom:e.clientY,width:0}),setAttribute(){},focus:()=>port?.focus()});s.graphInsert={from:link.from,port:link.port,replace:true,position:{x:Math.max(0,q.x-180),y:Math.max(0,q.y)}};}},opt);
    const cancel=()=>{if(moving?.moved){if(moving.originalGraph)agent().graph=moving.originalGraph;else delete agent().graph;s.x=moving.view.x;s.y=moving.view.y;}finishMove();moving=null;wiring=null;clearWire();suppressUntil=Date.now()+250;};
    window.addEventListener?.('pointercancel',()=>{if(moving||wiring){cancel();draw();}},opt);
    root.addEventListener('keydown',e=>{if(e.key==='Escape'&&(wiring||moving)){e.preventDefault();e.stopImmediatePropagation();cancel();draw();root.querySelector('#agCanvas')?.focus({preventScroll:true});return;}const handle=e.target.closest('[data-graph-drag],[data-sub-drag]');if(!handle||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();const a=agent(),sub=!!handle.dataset.subDrag,id=handle.dataset.subDrag||handle.dataset.graphDrag,p=sub?aiSubnodes(a).find(n=>n.id===id).pos:graphPosition(a,id),delta=e.shiftKey?5:20;const group=!sub&&selectedCanvasSteps(a).includes(id)?selectedCanvasSteps(a):[];if(group.length>1){const dx=e.key==='ArrowRight'?delta:e.key==='ArrowLeft'?-delta:0,dy=e.key==='ArrowDown'?delta:e.key==='ArrowUp'?-delta:0,g=ensureGraph(a),before=structuredClone(g),old=Object.fromEntries(group.map(key=>[key,{...graphPosition(a,key)}]));for(const key of group)g.positions[key]={x:Math.max(0,old[key].x+dx),y:Math.max(0,old[key].y+dy)};for(const [key,pos] of Object.entries(g.subPositions||{}))if(group.some(parent=>key.startsWith(parent+':')))g.subPositions[key]={x:Math.max(0,pos.x+dx),y:Math.max(0,pos.y+dy)};if(!graphGroupClear(a,group,measuredSizes())){a.graph=before;return;}delete a.textDraft;persist();for(const key of group){const node=root.querySelector('[data-node="'+key+'"]');if(node){node.style.left=g.positions[key].x+'px';node.style.top=g.positions[key].y+'px';}}refreshGraphLines(a);syncCanvasChrome();return;}const requested={x:Math.max(0,p.x+(e.key==='ArrowRight'?delta:e.key==='ArrowLeft'?-delta:0)),y:Math.max(0,p.y+(e.key==='ArrowDown'?delta:e.key==='ArrowUp'?-delta:0))},next=graphMovePosition(a,id,requested,{sub,snap:1,sizes:measuredSizes()});if(next.x!==requested.x||next.y!==requested.y)return;const g=ensureGraph(a);g.subPositions??={};(sub?g.subPositions:g.positions)[id]=next;delete a.textDraft;persist();const node=root.querySelector('['+(sub?'data-subnode':'data-node')+'="'+id+'"]');if(node){node.style.left=next.x+'px';node.style.top=next.y+'px';}refreshGraphLines(a);}, {...opt,capture:true});
  }

  // List layout was retired: old preferences must not restore a non-draggable canvas.
  function graphVisible(a){return true;}
  const MINIMAP_PADDING=60;
  function miniMapViewBox(size){return `-${MINIMAP_PADDING} -${MINIMAP_PADDING} ${size.w+MINIMAP_PADDING*2} ${size.h+MINIMAP_PADDING*2}`;}
  function miniMapEdgePath(a,edge){const from=graphPosition(a,edge.from),to=graphPosition(a,edge.to),x1=from.x+180,y1=from.y+140,x2=to.x+180,y2=to.y,mid=(y1+y2)/2;return `M ${x1} ${y1} C ${x1} ${mid},${x2} ${mid},${x2} ${y2}`;}
  function miniMapMarkup(a){
    if(a.triggerPending)return '';
    const size=graphSize(a),lines=(a.graph?.edges||[]).map((edge,index)=>`<path data-map-edge="${index}" d="${miniMapEdgePath(a,edge)}"></path>`).join('');
    const nodes=[{id:'trigger'},...a.steps].map(st=>{const p=graphPosition(a,st.id);return `<rect class="ag-minimap-node ${st.id==='trigger'?'is-trigger':''}" data-map-node="${E(st.id)}" x="${p.x}" y="${p.y}" width="360" height="140" rx="14"></rect>`;}).join('');
    return `<aside class="ag-minimap ${s.minimapOpen?'is-open':''}" data-ai-ui aria-label="Workflow minimap"><button type="button" class="ag-minimap-toggle" data-ag="minimap-toggle" aria-label="${s.minimapOpen?'Hide':'Show'} map" title="${s.minimapOpen?'Hide':'Show'} map" aria-expanded="${!!s.minimapOpen}"><span>Map</span>${I(s.minimapOpen?'chevU':'chevD')}</button>${s.minimapOpen?`<div class="ag-minimap-body" role="button" tabindex="0" aria-label="Pan the workflow using the minimap" data-map-width="${size.w}" data-map-height="${size.h}"><svg class="ag-minimap-scene" viewBox="${miniMapViewBox(size)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="ag-minimap-edges">${lines}</g>${nodes}<rect class="ag-minimap-viewport" x="0" y="0" width="0" height="0" rx="12"></rect></svg></div>`:''}</aside>`;
  }
  function syncCanvasChrome(){
    const a=agent(),canvas=root?.querySelector('#agCanvas');if(!a||!canvas)return;
    const selected=new Set(selectedCanvasSteps(a));canvas.querySelectorAll?.('.ag-graph-node[data-node]')?.forEach(node=>{node.classList.toggle('ag-multi-selected',selected.has(node.dataset.node));const face=node.querySelector('.ag-flow-face');if(face){if(selected.has(node.dataset.node))face.setAttribute('aria-description','Selected for group actions');else face.removeAttribute('aria-description');}});
    updateCanvasHistoryControls();
    const map=canvas.querySelector('.ag-minimap-body'),world=canvas.querySelector('.ag-graph-world'),viewport=map?.querySelector?.('.ag-minimap-viewport');if(!map||!world||!viewport)return;
    const size=graphSize(a);map.dataset.mapWidth=String(size.w);map.dataset.mapHeight=String(size.h);
    map.querySelector('.ag-minimap-scene')?.setAttribute('viewBox',miniMapViewBox(size));
    map.querySelectorAll('[data-map-edge]').forEach(path=>{const edge=a.graph?.edges?.[Number(path.dataset.mapEdge)];if(edge)path.setAttribute('d',miniMapEdgePath(a,edge));});
    map.querySelectorAll('[data-map-node]').forEach(node=>{const p=graphPosition(a,node.dataset.mapNode);node.setAttribute('x',p.x);node.setAttribute('y',p.y);});
    const c=canvas.getBoundingClientRect(),w=world.getBoundingClientRect(),x=(c.left-w.left)/s.zoom,y=(c.top-w.top)/s.zoom;
    const scene=map.querySelector('.ag-minimap-scene'),sceneRect=scene.getBoundingClientRect(),scale=Math.min(sceneRect.width/(size.w+MINIMAP_PADDING*2),sceneRect.height/(size.h+MINIMAP_PADDING*2));
    if(!(scale>0))return;
    const inset=3/scale,visibleWidth=sceneRect.width/scale,visibleHeight=sceneRect.height/scale;
    const minX=(size.w-visibleWidth)/2+inset,minY=(size.h-visibleHeight)/2+inset,maxX=(size.w+visibleWidth)/2-inset,maxY=(size.h+visibleHeight)/2-inset;
    const left=Math.max(minX,Math.min(maxX,x)),top=Math.max(minY,Math.min(maxY,y)),right=Math.max(left,Math.min(maxX,x+c.width/s.zoom)),bottom=Math.max(top,Math.min(maxY,y+c.height/s.zoom));
    viewport.setAttribute('x',left);viewport.setAttribute('y',top);viewport.setAttribute('width',right-left);viewport.setAttribute('height',bottom-top);
  }
  function canvas(a){
    const showGraph=graphVisible(a),viewAgent=a.graph?a:{...a,graph:graphDefinition(a)};
    return `<div class="ag-builder ag-ai-builder">${stepsPanel()}<div class="ag-canvas" id="agCanvas" data-work="${currentCanvasWork()?.phase||'idle'}" data-work-stage="${currentCanvasWork()?.stage||''}" aria-busy="${currentCanvasWork()?.phase==='working'}" data-motion="${s.canvasMotion===false?'paused':'running'}" tabindex="0" aria-label="Agent canvas. Scroll to pan. Command or Control and scroll to zoom. Space and drag to pan. Drag nodes or use their move handle with arrow keys. Connect an output to an input.">
${canvasWorkMarkup()}<div class="ag-grid-hover" aria-hidden="true"></div>
      ${showGraph?graphCanvas(viewAgent):`<div class="ag-world" id="agWorld" style="transform:translate(${s.x}px,${s.y}px) scale(${s.zoom})">${node(a,null,-1)}${a.steps.map((st,i)=>node(a,st,i)).join('')}</div>`}
      <div class="ag-canvas-edit-tools" data-ai-ui>${iconBtn('Undo canvas change','history-undo','undo',canvasHistory(a)?.past.length?'':'disabled')}${iconBtn('Redo canvas change','history-redo','undo',canvasHistory(a)?.future.length?'':'disabled')}${iconBtn('Tidy workflow layout','tidy-canvas','tidyBroom',a.triggerPending?'disabled':'')}${canvasClipboard?iconBtn('Paste copied steps','canvas-paste','download'):''}</div>
      ${selectedCanvasSteps(a).length?`<div class="ag-canvas-selection-tools" data-ai-ui role="toolbar" aria-label="Selected steps"><span><b>${selectedCanvasSteps(a).length}</b><em> selected</em></span>${btn('Copy','canvas-copy','ghost','copy','aria-label="Copy selected steps" title="Copy selected steps"')}${iconBtn('Duplicate selected steps','canvas-duplicate','copy')}${iconBtn('Delete selected steps','canvas-delete','trash')}${iconBtn('Clear selection','canvas-clear','x')}</div>`:''}
      <div class="ag-canvas-tools">${iconBtn('Zoom out','zoom-out','zoomMinus')}<output id="agZoom">${Math.round(s.zoom*100)}%</output>${iconBtn('Zoom in','zoom-in','plus')}${btn('Fit','fit-canvas','ghost','','aria-label="Fit workflow to canvas"')}${!showGraph?btn('Connections','graph-toggle','ghost sm'):''}</div>${miniMapMarkup(viewAgent)}<span class="ag-canvas-live-status" role="status" aria-live="polite"></span>
      </div>${s.selected?inspector(a):''}</div>`;
  }

  // Deterministic local planner: edit the draft directly; clarify missing details in Savant.
  function defaultWorkflowRouting(a){const signature=edges=>JSON.stringify(edges.map(({from,port,to})=>[from,port,to]).sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y))));return !a.graph||signature(a.graph.edges)===signature(graphDefinition(a).edges);}
  function workflowPlan(prompt,a,answers={}){
    const q=String(prompt).trim(),lower=q.toLowerCase(),editing=!!a.steps.length;
    const namedTrigger=triggerChoices.find(t=>lower.includes(t[1].toLowerCase()));
    let trigger=answers.trigger||namedTrigger?.[0]||(/webhook|form submiss|inbound/.test(lower)?'Webhook':/every |daily|weekday|weekly|schedule/.test(lower)?'Schedule · daily 8:00am':/sheet|spreadsheet/.test(lower)?'Google Sheet row added':/pric|website visit|intent|technolog|signal/.test(lower)?'Account changed':/new contact|contact creat/.test(lower)?'Contact added':/contact updat|contact chang/.test(lower)?'Contact changed':/new account|account creat/.test(lower)?'Account added':/repl|engagement/.test(lower)?'Campaign reply':!a.triggerPending?a.trigger:'');
    const plan={prompt:q,baseVersion:definitionVersion(a),answers,trigger,config:trigger?triggerInitial(trigger):{},steps:[],questions:[],warnings:[],mode:editing?'Revise workflow':'Create workflow'};
    if(!trigger)plan.questions.push({key:'trigger',label:'What should start this workflow?',options:triggerChoices.map(t=>[t[0],t[1]])});
    if(editing){plan.steps=JSON.parse(JSON.stringify(a.steps));plan.config=trigger===a.trigger?{...a.triggerConfig}:plan.config;}
    if(editing&&!defaultWorkflowRouting(a)&&!answers.anchor)plan.questions.push({key:'anchor',label:'Which path should receive the new steps?',options:[['trigger','Trigger',null],...a.steps.map(st=>[st.id,st.name,st])].flatMap(([id,name,st])=>graphPorts(st).map(port=>[id+'|'+port,name+' · '+port]))});
    const add=(type,config={},at=plan.steps.length)=>{const st={...makeStep(type),config:{...stepDefaults(type),...(type==='Find contacts'?contactDefaults:{}),...config},summaryFromConfig:true};plan.steps.splice(at,0,st);return st;};
    if(editing&&/^(?:add|include) (?:an? )?approval|^review before/i.test(q)){const index=plan.steps.findIndex(st=>['Add to campaign','Post to Slack','HTTP request','Update Google Sheet'].includes(st.type));add('Approval',{message:'Review the records before continuing.'},index<0?plan.steps.length:index);return plan;}
    if(editing&&/^(?:remove|delete) /i.test(q)){const target=Object.values(groups).flat().find(type=>lower.includes(type.toLowerCase()));if(target)plan.steps=plan.steps.filter(st=>st.type!==target);else plan.warnings.push('No exact step name matched. Remove a step directly on the canvas.');return plan;}
    if(trigger.startsWith('Schedule')){
      if(/daily|weekday|every day/.test(lower)){plan.config.frequency=/weekday/.test(lower)?'Weekdays':'Daily';plan.config.time='08:00';}
      const clock=lower.match(/(?:at|daily|weekday[s]?)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);if(clock){let h=Number(clock[1]);if(clock[3]==='pm'&&h<12)h+=12;if(clock[3]==='am'&&h===12)h=0;plan.config.time=String(h).padStart(2,'0')+':'+(clock[2]||'00');}
      const interval=lower.match(/every\s+(\d+)\s+(minute|hour|day)/);if(interval)Object.assign(plan.config,{frequency:'Interval',interval:Number(interval[1]),unit:interval[2][0].toUpperCase()+interval[2].slice(1)+'s'});
      plan.config.enabled='Disabled';plan.warnings.push('Schedule remains paused. No background job is created.');
    }
    if(trigger==='Account changed'&&(!editing||trigger!==a.trigger||/intent|technolog|website|pric/.test(lower))){
      if(/intent/.test(lower)&&!/pric|website/.test(lower))Object.assign(plan.config,{eventType:'Intent signal',topics:answers.topics||'',minimumScore:'High'});
      else if(/technolog|tech stack/.test(lower))Object.assign(plan.config,{eventType:'Tech stack found',technologies:answers.technologies||''});
      else Object.assign(plan.config,{eventType:'Website visit',page:/pric/.test(lower)?'/pricing':'',visitCount:1,recency:'7',funnel:'Any'});
      if(plan.config.eventType==='Intent signal'&&!plan.config.topics)plan.questions.push({key:'topics',label:'Which intent topics should match?'});
      if(plan.config.eventType==='Tech stack found'&&!plan.config.technologies)plan.questions.push({key:'technologies',label:'Which technologies should match?'});
    }
    if(trigger==='Google Sheet row added'){Object.assign(plan.config,{source:answers.sheet||'',sheetName:answers.sheetName||'Sheet1'});if(!answers.sheet)plan.questions.push({key:'sheet',label:'Spreadsheet URL'});}
    const rules=[];
    if(/\bus\b|united states/.test(lower))rules.push({field:'account.country',operator:'Equals',value:'United States'});
    if(/\buk\b|united kingdom/.test(lower))rules.push({field:'account.country',operator:'Equals',value:'United Kingdom'});
    if(/not.*crm|exclude.*crm/.test(lower))rules.push({field:'account.inCRM',operator:'Equals',value:'false'});
    const score=lower.match(/(?:icp|score|fit)[^\d]{0,18}(\d{1,3})/);if(score)rules.push({field:'account.icpPredictionScore',operator:'Greater than',value:String(Number(score[1])-1)});
    if(trigger==='Account added'){
      if(rules.length)plan.config.rules=rules;
      else if(answers.accountField&&answers.accountValue)plan.config.rules=[{field:answers.accountField,operator:'Equals',value:answers.accountValue}];
      else{plan.questions.push({key:'accountField',label:'Which account property should match?',options:[['account.country','Country'],['account.industry','Industry'],['account.icpFitmentScore','ICP fit level']]});plan.questions.push({key:'accountValue',label:'What value should new accounts match?'});}
    }
    if(rules.length&&trigger!=='Account added')add('Account criteria',{rules,match:'All conditions'},0);
    if(!editing&&(/discover|find.*account|research/.test(lower)||trigger.startsWith('Schedule'))){if(!answers.icp)plan.questions.push({key:'icp',label:'Which saved ideal-customer profile should supply accounts?'});add('Discover accounts',{icp:answers.icp||'Mid-market hospitals · US',limit:Number(lower.match(/(\d+)\s+accounts/)?.[1]||25)},0);}
    const outreach=/outreach|campaign|enroll|sequence/.test(lower),contacts=/contact|decision.maker|buyer/.test(lower)||outreach;
    if(contacts&&!plan.steps.some(st=>st.type==='Find contacts')&&!trigger.startsWith('Contact'))add('Find contacts',{quantity:Number(lower.match(/(\d+)\s+(?:contacts|people)/)?.[1]||2)});
    if(/enrich|verified|email/.test(lower)||outreach)add('Enrich contact');
    if(/research|analy[sz]|summari[sz]|ai (?:step|agent)|bengaluru|bangalore/.test(lower))add('AI step',{prompt:q,format:'Structured JSON',outputs:JSON.stringify([{name:'answer',type:'Text',description:'Answer based only on available evidence'},{name:'qualified',type:'Yes / No',description:'Whether the record meets the requested criteria'}])});
    const list=answers.list||lower.match(/list (?:called|named) ["“]?([^"”.;,]+)/)?.[1];
    if(/list|save|assign|message|draft/.test(lower)||outreach){if(!list&&!upstreamList(a,a.steps.at(-1)?.id))plan.questions.push({key:'list',label:'Which list should hold the reviewed contacts?'});if(list)add('Add to list',{list});}
    if(/save.*account/.test(lower))add('Save account',{list:list||''});
    if(/save.*contact/.test(lower))add('Save contact',{list:list||''});
    if(/message|draft|personali[sz]/.test(lower))add('Generate personalized message',{prompt:q,list:list||'',channel:/linkedin/.test(lower)?'LinkedIn':'Email'});
    if(/assign|owner|route.*rep/.test(lower)){if(!answers.owners)plan.questions.push({key:'owners',label:'Who should own the contacts?'});add('Assign owner',{owners:answers.owners||'',list:list||''});}
    if(/approval|review|approve/.test(lower)||outreach)add('Approval',{message:'Review the selected sample records and prepared actions. Nothing is sent by this prototype.'});
    if(outreach){if(!answers.campaign)plan.questions.push({key:'campaign',label:'Which campaign should receive approved contacts?'});add('Add to campaign',{campaign:answers.campaign||'',holdForApproval:true,verifiedOnly:true});}
    if(/slack/.test(lower)){if(!answers.channel)plan.questions.push({key:'channel',label:'Which Slack channel should receive the update?'});add('Post to Slack',{channel:answers.channel||'',message:'Review {{ account.name }}. Workflow criteria matched.'});}
    const wait=lower.match(/wait\s+(\d+)\s+(minute|hour|day)/);if(wait)add('Wait',{duration:Number(wait[1]),unit:wait[2][0].toUpperCase()+wait[2].slice(1)+'s'});
    // Explicit node names are supported for detailed requests; unresolved settings stay visible for review.
    for(const type of Object.values(groups).flat())if(lower.includes(type.toLowerCase())&&!plan.steps.some(st=>st.type===type))add(type);
    if(/\bif\b|otherwise|else/.test(lower)&&!plan.steps.some(st=>st.type==='If / else')){
      if(!answers.branchField)plan.questions.push({key:'branchField',label:'What should decide the two paths?',options:[['account.country','Account country'],['account.icpPredictionScore','Account fit score'],['contact.emailVerified','Email is verified'],['response.qualified','AI qualification result']]});
      if(!answers.branchValue)plan.questions.push({key:'branchValue',label:'What value should match the Yes path?'});
      const firstAction=plan.steps.findIndex(st=>['Add to list','Add to campaign','Save account','Save contact','Post to Slack','Approval'].includes(st.type));
      const branch=add('If / else',{match:'All conditions',rules:[{field:answers.branchField||'',operator:'Equals',value:answers.branchValue||''}]},firstAction<0?plan.steps.length:firstAction);
      plan.branchId=branch.id;plan.warnings.push('Matching records continue on True. Unmatched records stop on False. Add a False-path action on the canvas if needed.');
    }
    if(!plan.steps.length)plan.warnings.push('No action was recognized. Describe what should happen after the trigger, or add steps manually.');
    if(/each|loop|switch/.test(lower))plan.warnings.push('Review each loop or switch field and output destination on the canvas before testing.');
    plan.warnings.push('Local planning preview. No language model, connected service or real customer record is used.');
    return plan;
  }
  function reviewedPlanGraph(a,p){
    if(!a.steps.length)return graphDefinition({steps:p.steps});
    const g=JSON.parse(JSON.stringify(a.graph||graphDefinition(a))),kept=new Set(p.steps.map(st=>st.id)),added=p.steps.filter(st=>!a.steps.some(old=>old.id===st.id));
    for(const old of a.steps.filter(st=>!kept.has(st.id))){const ins=g.edges.filter(e=>e.to===old.id),outs=g.edges.filter(e=>e.from===old.id);if(outs.length>1)return null;g.edges=g.edges.filter(e=>e.to!==old.id&&e.from!==old.id);if(outs.length)g.edges.push(...ins.map(e=>({...e,to:outs[0].to})));delete g.positions[old.id];}
    if(p.answers.anchor&&added.length){const [from,port]=p.answers.anchor.split('|'),matches=g.edges.filter(e=>e.from===from&&e.port===port),edge=matches.length===1?matches[0]:null;if(edge)g.edges=g.edges.filter(e=>e!==edge);let prior=from,priorPort=port;for(const [index,st] of added.entries()){g.edges.push({from:prior,port:priorPort,to:st.id});g.positions[st.id]={x:(g.positions[from]?.x||0)+420,y:(g.positions[from]?.y||0)+230*(index+1)};prior=st.id;priorPort=graphPorts(st)[0];}if(edge)g.edges.push({from:prior,port:priorPort,to:edge.to});return g;}
    for(const st of added){const index=p.steps.indexOf(st),next=p.steps.slice(index+1).find(x=>g.positions[x.id]),previous=p.steps.slice(0,index).reverse().find(x=>g.positions[x.id]);if(next){const incoming=g.edges.filter(e=>e.to===next.id);g.edges=g.edges.filter(e=>e.to!==next.id);g.edges.push(...incoming.map(e=>({...e,to:st.id})),{from:st.id,port:graphPorts(st)[0],to:next.id});const position={...g.positions[next.id]};if(defaultWorkflowRouting(a)){for(const pos of Object.values(g.positions))if(pos.y>=position.y)pos.y+=230;g.positions[st.id]=position;}else g.positions[st.id]={x:position.x+420,y:position.y};}else{const from=previous?.id||'trigger',port=graphPorts(previous)[0],edge=g.edges.find(e=>e.from===from&&e.port===port);g.edges=g.edges.filter(e=>e!==edge);g.edges.push({from,port,to:st.id});if(edge)g.edges.push({from:st.id,port:graphPorts(st)[0],to:edge.to});g.positions[st.id]={x:g.positions[from]?.x||0,y:(g.positions[from]?.y||0)+230};}}
    return g;
  }

  function syncWorkflowQuestion(){
    const a=agent(),p=s.view==='builder'?a?.pendingPlan:null;
    if(!p){presentedPlan=null;return;}
    if(presentedPlan===p||!window.SproutsAgents.onQuestion)return;
    presentedPlan=p;
    const q=p.questions[0];
    window.SproutsAgents.onQuestion({
      question:q?.label||'Continue your earlier request: “'+p.prompt+'”?',
      options:q?.options?.map(([value,label])=>({value,label}))||(q?[]:[{value:'continue',label:'Continue building'}]),
      placeholder:q?'Reply to Savant…':'Continue building, or describe a different change…',
      onAnswer:value=>{if(agent()?.id!==a.id||a.pendingPlan!==p)return;window.SproutsAgents.onUser?.(q?.options?.find(([v])=>v===value)?.[1]||value);performWorkflowReply(a,p,value);},
      onSkip:()=>{if(agent()?.id!==a.id||a.pendingPlan!==p)return;delete a.pendingPlan;persist();demoReply('Cancelled. Your workflow is unchanged.');}
    });
  }
  function performWorkflowReply(a,p,value){
    const work=()=>{if(agent()?.id!==a.id||a.pendingPlan!==p)return;
      if(p.baseVersion!==definitionVersion(a)){delete a.pendingPlan;persist();demoReply('The workflow changed while we were talking. Tell me the change again so I can use the latest version.');return;}
      const q=p.questions[0];
      if(q){
        let answer=String(value).trim();if(!answer){presentedPlan=null;draw();return;}
        if(q.options){const option=q.options.find(([v,label])=>[v,label].some(text=>text.toLowerCase()===answer.toLowerCase()));if(!option){presentedPlan=null;s.aiNotice='Choose one of the available paths or options below.';draw();return;}answer=option[0];}
        a.pendingPlan=workflowPlan(p.prompt,a,{...p.answers,[q.key]:answer});
      }
      finishWorkflowRequest(a);
    };
    if(window.SproutsAgents.onPerform)window.SproutsAgents.onPerform(work,'Updating your workflow…');else work();
  }
  function applyWorkflowPlan(a,p){
    if(!p||p.questions.length)return false;
    const fail=message=>{delete a.pendingPlan;persist();demoReply(message);return false;};
    if(a.status==='Live'){return fail('Pause this agent before changing its workflow.');}
    if([...inspectorDrafts].some(([key,d])=>key.startsWith(a.id+':')&&settingsDirty(d))){return fail('Save or discard your open configuration changes, then ask me again.');}
    if(p.baseVersion!==definitionVersion(a)){return fail('The workflow changed after this request. Tell me the change again so I can use the latest version.');}
    const plannedGraph=reviewedPlanGraph(a,p);
    if(!plannedGraph){return fail('This removes a branch with multiple destinations. Choose how to reconnect that branch on the canvas first.');}
    const added=p.steps.filter(st=>!a.steps.some(old=>old.id===st.id)),removed=a.steps.filter(st=>!p.steps.some(next=>next.id===st.id)),firstBuild=!a.steps.length;
    if(!added.length&&!removed.length&&JSON.stringify([a.trigger,a.triggerConfig,a.steps])===JSON.stringify([p.trigger,p.config,p.steps])){delete a.pendingPlan;persist();demoReply(p.warnings.find(w=>/No exact|No action/.test(w))||'This workflow already has those steps. Tell me what you’d like to change.');return false;}
    if(!p.steps.length&&firstBuild){delete a.pendingPlan;persist();demoReply('What should happen after the trigger? For example, find contacts or enrich an account.');return false;}
    s.aiUndo=JSON.stringify({name:a.name,description:a.description,status:a.status,trigger:a.trigger,triggerConfig:a.triggerConfig,triggerPending:a.triggerPending??null,triggerConfigured:a.triggerConfigured??null,steps:a.steps,graph:a.graph||null});
    Object.assign(a,{trigger:p.trigger,triggerConfig:p.config,triggerPending:false,triggerConfigured:true,steps:p.steps,graph:plannedGraph,status:'Draft'});
    if(firstBuild){a.description=p.prompt;if(a.name==='Untitled agent')a.name=p.prompt.slice(0,80);}
    delete a.pendingPlan;delete a.textDraft;for(const key of inspectorDrafts.keys())if(key.startsWith(a.id+':'))inspectorDrafts.delete(key);
    s.aiUndoVersion=definitionVersion(a);s.selected=null;s.tab='canvas';s.library=true;
    const names=steps=>steps.map(st=>st.type==='Approval'?'an approval step':st.name).join(', ');
    s.aiNotice=firstBuild?'Built your workflow on the canvas. You can configure any step or test it with sample records.':added.length===1&&added[0].type==='Approval'&&/before outreach/i.test(p.prompt)?'Added an approval before outreach.':(added.length?'Added '+names(added)+'. ':'')+(removed.length?'Removed '+names(removed)+'.':'');
    if(!s.aiNotice)s.aiNotice='Updated your workflow on the canvas.';
    persist();draw();
    if(firstBuild&&root?.querySelector('#agCanvas'))action({dataset:{ag:'fit-canvas'}});
    revealCanvasDraft(added.map(st=>st.id));
    if(!firstBuild&&added.length)window.SproutsAgents.followBuild?.(added[0].id);
    return true;
  }
  function finishWorkflowRequest(a){
    s.aiNotice='';s.tab='canvas';s.library=true;
    if(a.pendingPlan.questions.length){persist();draw();}
    else applyWorkflowPlan(a,a.pendingPlan);
  }
  function requestWorkflowPlan(prompt){
    const a=agent();if(a.status==='Live'){demoReply('Pause this agent before changing its workflow.');return;}
    if(/^(?:test|run)(?: with| this| the| sample)/i.test(prompt)&&!a.triggerPending&&!a.pendingPlan){a.runs.unshift(sampleRun(a));persist();s.tab='runs';s.run=a.runs[0].id;demoReply('Local sample ready in Runs. External actions remain held.');return;}
    a.pendingPlan=workflowPlan(prompt,a);finishWorkflowRequest(a);
  }

  function demoSuggestions(a){
    if(a?.pendingPlan)return [];
    if(!a?.demo)return a?.steps.length?[a.steps.some(st=>st.type==='Approval')?'Test with 5 sample records':'Add an approval before outreach',...(!a.steps.some(st=>st.config?.rules?.some(rule=>rule.field==='account.country'&&rule.value==='United States'))?['Only include US accounts']:[])]:null;
    if(a.demo.stage==='scope')return [];
    return ['Test with 3 sample accounts',a.steps.some(st=>st.type==='Approval')?'Explain this agent':'Prepare outreach for my approval','Run every weekday at 9am'];
  }
  function demoReply(text){s.aiNotice=text;draw();}
  function buildSteps(a,steps,notice){
    s.aiNotice='';s.tab='canvas';s.selected=null;s.library=true;draw();
    const commit=step=>{if(agent()?.id!==a.id)return;a.steps.push(step);persist();const pending=root?.querySelector('.ag-building-node');if(pending){pending.insertAdjacentHTML('beforebegin',node(a,step,a.steps.length-1));pending.remove();root.querySelector('[data-node="'+step.id+'"]')?.classList.add('ag-build-resolved');}else draw();};
    const done=()=>{if(agent()?.id===a.id)demoReply(notice);};
    if(window.SproutsAgents.onSequence&&steps.length)window.SproutsAgents.onSequence(steps,commit,done);
    else{steps.forEach(commit);done();}
  }
  function demoScope(value){
    const a=agent();if(!a||a.demo?.stage!=='scope')return;
    const uk=/UK|United Kingdom/i.test(value),us=/US|United States/i.test(value);
    if(!uk&&!us){demoReply('Please include a country and company size, for example: US B2B SaaS companies with 50–500 employees.');return;}
    const sizes=String(value).replaceAll(',','').match(/([0-9]+) *(?:–|-|to) *([0-9]+)/),min=sizes?+sizes[1]:50,max=sizes?+sizes[2]:500;
    if(min>=max){demoReply('The minimum company size needs to be smaller than the maximum. Try 50–500 employees.');return;}
    a.demo={stage:'built',country:uk?'UK':'US',min,max};
    a.name='Inbound qualification';a.description='Qualify inbound accounts, find the right contacts and save them for the team.';
    a.trigger='Account added';a.triggerConfig={source:'Inbound leads'};
    const steps=[
      makeStep('Account criteria',`Keep ${a.demo.country} B2B SaaS accounts with ${min}–${max} employees.`),
      makeStep('Find contacts','Find the revenue leader at each qualified account.'),
      makeStep('AI step','Summarize the account and a relevant reason to reach out.'),
      {...makeStep('Save account','Save qualified accounts to Prospects.'),config:{destination:'Prospects',duplicates:'Skip existing accounts'}},
      makeStep('Assign owner','Assign each qualified account to its account owner.')
    ];
    s.selected=null;s.library=true;s.manual=false;s.tab='canvas';s.x=0;s.y=0;persist();
    buildSteps(a,steps,`I built a five-step agent for ${a.demo.country} B2B SaaS accounts with ${min}–${max} employees. It starts when an account enters Inbound leads, finds a revenue contact and saves the qualified account to Prospects. Existing records are skipped. Nothing sends outreach. Let’s test it with three sample accounts.`);
  }
  function demoTest(){
    const a=agent(),d=a.demo;if(!d||d.stage==='scope')return;
    const samples=runCompanies.map((company,i)=>({...company,country:i===1?'UK':'US',size:[120,240,12][i]}));
    const passed=samples.filter(x=>x.country===d.country&&x.size>=d.min&&x.size<=d.max);
    const trace=[['Sample accounts',samples.map(x=>`${x.name}: ${x.country}, B2B SaaS, ${x.size} employees`).join(' · '),'Input',3],
      ['Account criteria',samples.map(x=>`${x.name}: ${passed.includes(x)?'matches':x.country!==d.country?'outside the target country':'outside the employee range'}`).join(' · '),'Checked',passed.length]];
    for(const st of a.steps.slice(1))trace.push([st.name,st.type==='Approval'?'Outreach drafts held for your review. No messages sent.':st.type==='Generate personalized message'?'Prepared an account-specific draft using the research summary.':st.description,'Checked',passed.length]);
    trace.slice(1).forEach((row,index)=>{row[4]=a.steps[index]?.id;row[5]=row[0]==='Approval'?'Awaiting approval':row[0]==='Account criteria'?'Completed':'Simulated';if(row[5]==='Simulated')row[1]+=' Local preview only; no external action was taken.';});
    const run={id:uid(),name:'Sample run · inbound qualification',time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),duration:'3 sample accounts',trigger:a.trigger,records:3,demoPreview:true,sample:true,version:definitionVersion(a),definition:JSON.parse(JSON.stringify({name:a.name,trigger:a.trigger,triggerConfig:a.triggerConfig||{},steps:a.steps,...(a.graph?{graph:a.graph}:{})})),status:a.steps.some(st=>st.type==='Approval')?'Awaiting approval':'Completed',trace};
    run.accounts=samples.map(x=>({...x,qualified:passed.includes(x),reason:passed.includes(x)?'Matches country and company size':x.country!==d.country?'Country mismatch':'Outside employee range'}));
    a.runs.unshift(run);s.view='builder';s.tab='runs';s.run=run.id;s.selected=null;persist();
    demoReply(`Sample test complete: ${passed.length} of 3 accounts matched; ${3-passed.length} were excluded by your criteria. The run shows why each account passed or stopped.${a.steps.some(st=>st.type==='Approval')?' Drafts stop at your approval step.':' Would you like to prepare outreach for review as well?'}`);
  }
  function demoPrompt(prompt){
    const a=agent(),q=String(prompt).trim();
    if(!a.steps.length&&/inbound|qualif/i.test(q)){
      a.demo={stage:'scope'};persist();s.aiNotice='';draw();
      window.SproutsAgents.onQuestion?.({question:'Which accounts should qualify?',intro:'I’ll build an inbound qualification agent. First, let’s choose the accounts your team wants.',options:[{label:'US B2B SaaS · 50–500 employees',value:'US B2B SaaS 50–500 employees'},{label:'UK B2B SaaS · 50–500 employees',value:'UK B2B SaaS 50–500 employees'}],onAnswer:value=>{if(agent()?.id!==a.id)return;window.SproutsAgents.onUser?.(value);const work=()=>demoScope(value);if(window.SproutsAgents.onPerform)window.SproutsAgents.onPerform(work,'Building your agent…');else work();},onSkip:()=>{if(agent()?.id!==a.id)return;a.demo=null;persist();demoReply('No changes made. Describe the job whenever you’re ready.');}});
      return true;
    }
    if(!a.demo)return false;
    if(a.demo.stage==='scope'){demoScope(q);return true;}
    if(/test|sample/i.test(q)){demoTest();return true;}
    if(/explain/i.test(q)){demoReply('The trigger watches Inbound leads. Account criteria filters for your target market; Find contacts identifies a revenue leader; AI research supplies context; Save account keeps the result in Prospects; Assign owner routes it to your team. '+(a.steps.some(st=>st.type==='Approval')?'The final steps prepare outreach and hold it for approval.':'There is no outreach step yet.'));return true;}
    if(/prepare outreach|draft.*outreach|weekday|9am/i.test(q)){
      if(a.status==='Live'){demoReply('Pause this agent before changing its flow.');return true;}
      s.aiUndo=JSON.stringify({name:a.name,description:a.description,trigger:a.trigger,triggerConfig:a.triggerConfig,steps:a.steps,demo:a.demo});
      if(/weekday|9am/i.test(q)){a.trigger='Schedule · daily 8:00am';a.triggerConfig={frequency:'Weekdays',time:'09:00',timezone:'Asia/Kolkata',source:'Inbound leads'};s.aiNotice='Changed the trigger to weekdays at 9:00 AM, Asia/Kolkata. The agent remains a draft. Select Trigger to change the time zone, or undo this change.';}
      else{
        const additions=[];
        if(!a.steps.some(st=>st.type==='Generate personalized message'))additions.push(makeStep('Generate personalized message','Draft a concise first touch using the account research.'));
        if(!a.steps.some(st=>st.type==='Approval'))additions.push({...makeStep('Approval','Hold the outreach draft for the agent owner to review.'),config:{approver:'Agent owner',notification:'In app',timeout:'Keep waiting'}});
        delete a.textDraft;
        buildSteps(a,additions,'Added personalized outreach and an approval step. Drafts wait for the agent owner; there is no automatic send step. Test again to see where the flow pauses.');return true;
      }
      s.tab='canvas';s.selected=null;delete a.textDraft;persist();draw();return true;
    }
    return false;
  }

  function applyAi(prompt){
    const a=agent(),q=String(prompt||'').trim();if(!q)return;
    if(a.status==='Live'){s.aiNotice='Pause this agent before changing its flow.';draw();return;}
    const before=JSON.stringify({name:a.name,description:a.description,steps:a.steps}),added=[];
    const add=(name,description,index=a.steps.length)=>{const st=makeStep(name,description);a.steps.splice(index,0,st);added.push(st.id);};
    if(!a.steps.length){
      a.name=q.slice(0,80);a.description=q;
      if(/closed.lost|re.engage/i.test(q)){
        add('Discover accounts','Find closed-lost accounts with a new reason to reconnect.');
        add('AI step','Research what changed since the last conversation.');
        add('Generate personalized message','Draft a win-back message grounded in the new context.');
        add('Approval','Hold each draft for your review before outreach.');
      }else if(/research/i.test(q)){
        add('Discover accounts','Find accounts matching your target market.');
        add('AI step','Summarize priorities, recent changes, and relevant account context.');
        add('Save account','Save researched accounts to Prospects.');
      }else if(/inbound|qualify/i.test(q)){
        add('Account criteria','Check inbound accounts against your ideal customer profile.');
        add('Find contacts','Find relevant decision-makers at qualified accounts.');
        add('Assign owner','Route qualified accounts to the appropriate teammate.');
      }else{
        a.name=JSON.parse(before).name;a.description=JSON.parse(before).description;
        s.aiNotice='Try one of the example jobs for this prototype, or build manually.';s.manual=true;s.library=true;draw();return;
      }
      s.aiNotice='Draft plan created. Review the steps and configure details before publishing.';
    }else if(/approval|review before/i.test(q)){
      if(a.steps.some(st=>st.name==='Approval')){s.aiNotice='This flow already includes an approval step. Select it to adjust the details.';draw();return;}
      const i=a.steps.findIndex(st=>st.name==='Add to campaign');
      add('Approval','Hold outreach for a person to approve.',i<0?a.steps.length:i);
      s.aiNotice='Added an approval before outreach. Nothing has been sent.';
    }else if(q.toLowerCase().split(' ').includes('us')||/United States/i.test(q)){
      add('Account criteria','Only include accounts based in the United States.',0);
      s.aiNotice='Added a US-account condition at the start of the flow.';
    }else{
      s.aiNotice='This preview supports adding an approval or limiting accounts to the US. Other changes are available through Add steps.';draw();return;
    }
    s.aiUndo=before;s.manual=false;s.selected=null;s.library=true;s.x=0;s.y=0;delete a.textDraft;persist();draw();
    added.forEach(id=>root.querySelector('[data-node="'+id+'"]')?.classList.add('ag-node-added'));
    window.SproutsAgents.followBuild?.();
  }
  function inspector(a){
    const trigger=s.selected==='trigger',st=a.steps.find(x=>x.id===s.selected);if(!trigger&&!st)return '';
    const d=settingsDraft(a),approval=!trigger&&d.type==='Approval',saveAccount=!trigger&&d.type==='Save account';
    if(!trigger)return sharedEditor(a,d);
    let fields='';
    if(trigger){
      fields=settingsSelect('Starts when','trigger',d.trigger,triggerChoices.map(t=>t[0]).concat(triggerChoices.some(t=>t[0]===d.trigger)?[]:[d.trigger]),'zap');
      const pristine=!settingsDirty(d);fields+=triggerFields(d);if(pristine)d.baseline=settingsSignature(d);
    }else if(saveAccount){
      fields=settingsSelect('Save to','destination',d.config.destination,['Prospects'],'building')+
        settingsSelect('If the account already exists','duplicates',d.config.duplicates,['Skip existing accounts','Fill missing fields'],'copy')+
        '<p class="ag-settings-hint">'+(d.config.duplicates==='Fill missing fields'?'Add only missing values. Existing account details stay unchanged.':'Keep the existing record unchanged and continue to the next step.')+'</p>'+
        '<div class="ag-settings-flow"><span>'+I('arrowR')+'Accounts from the previous step</span><span>'+I('check')+'Saved or matched accounts continue</span></div>'+
        '<details class="ag-settings-more" data-disclosure="details" '+(d.details?'open':'')+'><summary>'+I('settings')+'Step details'+I('chevD')+'</summary><div><label class="ag-field"><span>Step name</span><input class="ag-input" id="agStepName" value="'+E(d.name)+'" aria-describedby="ag-error-name"><small id="ag-error-name" class="ag-field-error" data-setting-error="name">'+E(settingsErrors(d).name||'')+'</small></label><label class="ag-field"><span>Description</span><textarea class="ag-input" id="agStepDescription">'+E(d.description)+'</textarea></label></div></details>';
    }else{
      fields='<label class="ag-field"><span>Step name</span><input class="ag-input" id="agStepName" value="'+E(d.name)+'"></label>';
      if(approval)fields+=settingsSelect('Approver','approver',d.config.approver,['Agent owner','Account owner'],'user')+'<p class="ag-settings-hint">Pause here until the approver reviews the work. Only an approval continues this flow.</p><details class="ag-settings-more" data-disclosure="more" '+(d.more?'open':'')+'><summary>'+I('settings')+'More options'+I('chevD')+'</summary><div>'+settingsSelect('Notify via','notification',d.config.notification,['In app','In app and email'],'bell')+settingsSelect('If there is no response','timeout',d.config.timeout,['Keep waiting','Stop after 24 hours','Stop after 72 hours'])+'</div></details>';
      fields+='<details class="ag-settings-more" '+(!approval?'open':'')+'><summary>'+I('text')+'Step description'+I('chevD')+'</summary><div><label class="ag-field"><span>What this step does</span><textarea class="ag-input" id="agStepDescription">'+E(d.description)+'</textarea></label></div></details>';
    }
    return sharedEditor(a,d,fields);
  }
  function markdown(a){return `---\nname: ${a.name}\ntrigger: ${a.trigger}\ntrigger-config: ${JSON.stringify(a.triggerConfig||{})}\n${a.graph?'graph: '+JSON.stringify(a.graph)+'\n':''}model: ${a.model}\ncost: ${a.cost}\n---\n\n# ${a.name}\n\n${a.description}\n\n## Guards\n${a.guards.map(g=>`- ${g}`).join('\n')}\n\n## Steps\n${a.steps.map((st,i)=>`${i+1}. ${st.name} <!-- step:${st.id} -->\n   ${stepSummary(st)}\n   Configuration: ${JSON.stringify(st.config||{})}`).join('\n')}\n\n## Tools\n${a.tools.map(t=>`- ${t}`).join('\n')}\n\n## Skills\n${a.skills.map(t=>`- ${t}`).join('\n')}\n`;}
  function textHistory(a){
    if(!/^Pricing-intent accounts|^Buyer committees/.test(a.name))return '';
    const committee=/^Buyer committees/.test(a.name);
    return `<details class="ag-text-history"><summary>Recent runs</summary><div class="ag-history-row"><div><strong>Today · 08:00</strong><p>${a.undone?'Enrollment reversed. Parked drafts withdrawn.':committee?'Mapped 3 committees · 2 gaps flagged':'Enrolled 6 accounts · drafts parked at approval'}</p></div>${a.undone?'<span class="ag-muted">Undone</span>':btn('Undo','undo-run','ghost sm','undo')}</div><div class="ag-history-row"><div><strong>Yesterday · 08:00</strong><p>Did not act</p><p>${committee?'Every top opportunity already had a mapped committee under 14 days old.':'Udemy: the account owner changed this week; the play would have gone out under the old owner’s name.'}</p></div>${committee?'':a.guards.includes('The account owner changed in the last 7 days.')?'<span class="ag-muted">Guard added</span>':btn('Teach agent','teach','ghost sm','plus')}</div></details>`;
  }
  const textSource=a=>markdown({...a,...relevantResources(a)}).replace('## Guards','## When not to act').replace('## Skills','## Uses skills');
  const textDirty=a=>a.textDraft!==undefined&&a.textDraft!==textSource(a);
  function relevantResources(a){
    const names=a.steps.map(st=>st.type||st.name).join(' '),outreach=/campaign|message/i.test(names),research=/Discover|Find contacts|Look up|criteria/i.test(names),enrich=/Enrich/i.test(names);
    return {tools:a.tools.filter(t=>/Gmail|send/i.test(t)?outreach:/Enrichment/i.test(t)?enrich:/Global Search/i.test(t)?research:true),skills:a.skills.filter(t=>/Email|Outreach/i.test(t)?outreach:true),guards:a.guards.filter(t=>/campaign|replied/i.test(t)?outreach:true)};
  }
  function textView(a){
    const value=a.instructionDraft||'',source=a.textDraft??textSource(a),mode=s.textMode==='edit'?'edit':'preview',edit=mode==='edit',promptOpen=!!s.textPromptOpen||s.textMode==='instructions';
    const resources=relevantResources(a),slug=a.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'untitled-agent';
    const list=(items,empty)=>items.length?`<ul>${items.map(item=>`<li>${E(item)}</li>`).join('')}</ul>`:`<p class="ag-skill-empty">${E(empty)}</p>`;
    const fileImage='<img class="ag-skill-art" src="assets/personalization/skill-icon.png" alt="" aria-hidden="true">';
    const metadata=[['name',slug],['description',a.description],['trigger',a.trigger.startsWith('Schedule')?scheduleSummary(a.triggerConfig||{}):a.trigger+(a.triggerConfig?.eventType?' · '+a.triggerConfig.eventType:'')],['runtime','Local fixtures only; external actions require review'],['model',a.model],['cost',a.cost],['allowed-tools',resources.tools.map(t=>t.split(' · ')[0]).join(', ')||'None']];
    const preview=`<article class="ag-skill-preview"><div class="ag-skill-intro"><span class="ag-document-eyebrow">AGENT DEFINITION</span><h2>${E(a.name)}</h2></div><dl class="ag-skill-frontmatter">${metadata.map(([label,value])=>`<div><dt>${E(label)}</dt><dd>${E(value)}</dd></div>`).join('')}</dl><section class="ag-skill-section"><h3>Purpose</h3><p>${E(a.description)}</p></section><section class="ag-skill-section"><h3>When not to act</h3><div>${list(resources.guards,'No guards configured.')}</div></section><section class="ag-skill-section"><h3>Steps</h3><ol class="ag-skill-steps">${a.steps.map((st,index)=>`<li><span class="ag-skill-step-number">${String(index+1).padStart(2,'0')}</span><div><strong>${E(st.name)}</strong><p>${E(stepSummary(st))}</p></div></li>`).join('')}</ol></section><section class="ag-skill-section"><h3>Tools</h3><div>${list(resources.tools,'No tools configured.')}</div></section><section class="ag-skill-section"><h3>Uses skills</h3><div>${list(resources.skills,'No skills configured.')}</div></section><section class="ag-skill-section"><h3>Output</h3><p>Review step-by-step output and errors in Runs.</p></section></article>`;
    const editor=`<div class="ag-skill-source"><textarea id="agText" class="ag-text-editor" spellcheck="false" aria-label="Edit SKILL.md source">${E(source)}</textarea><div class="ag-skill-source-footer"><span id="agTextState" role="${s.textError?'alert':'status'}">${E(s.textError|| (textDirty(a)?'Unsaved changes':'Canvas and source are in sync'))}</span>${btn('Discard edits','discard-text','ghost sm')}${btn('Save to canvas','save-text','primary sm','',textDirty(a)?'':'disabled')}</div></div>`;
    const prompt=promptOpen?`<div class="ag-skill-prompt"><label for="agInstructions" class="ag-savant-signature">${aiOrb()}Describe the change for Savant</label><textarea id="agInstructions" aria-label="Agent instructions" placeholder="For example, add an approval before outreach.">${E(value)}</textarea><div class="ag-instruction-footer"><span role="${s.uploadError?'alert':'status'}" class="${s.uploadError?'ag-upload-error':''}">${E(s.uploadError|| (s.uploadedMdName?'Loaded '+s.uploadedMdName+' · Review before applying.':'Savant will update the canvas from this request.'))}</span>${btn('Cancel','text-instructions','ghost sm')}${btn(aiOrb()+'Apply with Savant','apply-instructions','primary sm','',value.trim()?'':'disabled')}</div></div>`:'';
    return `<div class="ag-builder ag-text-builder"><div class="ag-text-view ag-skill-view"><header class="ag-skill-toolbar"><div class="ag-skill-file">${fileImage}<div class="ag-skill-identity"><strong>SKILL.md</strong><span class="ag-skill-path" title="agents/${E(slug)}/SKILL.md">agents/${E(slug)}/SKILL.md</span></div></div><div class="ag-skill-toolbar-actions">${btn(aiOrb()+(promptOpen?'Hide request':'Ask Savant to revise'),'text-instructions','ghost sm','')}${btn('Open Runs','open-runs','ghost sm','arrowR')}${btn('Upload','upload-md','ghost sm','upload','aria-label="Upload Markdown file"')}<input class="ag-md-file" id="agMarkdownUpload" type="file" accept=".md,text/markdown" aria-label="Choose a Markdown file" hidden></div></header>${prompt}<div class="ag-skill-after"><span role="${s.uploadError?'alert':'status'}">${E(s.uploadError||s.textNotice|| (textDirty(a)&&!edit?'Unsaved source edits · open Edit to review.':''))}</span></div><div class="ag-skill-document ${edit?'is-editing':''}"><div class="ag-skill-document-toolbar"><div class="seg sm-tab-group" role="tablist" aria-label="SKILL.md view">${[['preview','Preview'],['edit','Edit']].map(([id,label])=>`<button type="button" role="tab" aria-selected="${mode===id}" class="${mode===id?'on':''}" data-ag="text-mode" data-mode="${id}">${label}</button>`).join('')}</div><div class="ag-skill-copy">${btn('Copy','copy-skill','ghost sm','copy')}</div></div><div class="ag-skill-content">${edit?editor:preview}</div></div></div></div>`;
  }
  const referenceRuns={
    pricing:[{id:'run-001',name:'18 pricing-intent accounts added to campaign',time:'Jun 29, 2026 · 10:56am',duration:'42s',status:'Success',trace:[['Account criteria','31 accounts visited /pricing. 18 kept: ICP fit ≥ 80 with an active signal, not in CRM.','9s',18],['Find contacts','2 per account: economic buyer and champion. 36 found, 7 more from saved contacts.','12s',43],['Enrich contact','Verified email for 38 of 43, phone for 29.','11s',43],['Add to campaign','38 added to Pricing-intent fast follow. 5 skipped: no verified email.','10s',38]]},{id:'run-004',name:'41 pricing-intent accounts added to campaign',time:'Jun 28, 2026 · 3:22pm',duration:'2m 4s',status:'Success',trace:[['Account criteria','53 accounts visited /pricing. 41 kept. 12 already in pipeline.','18s',41],['Find contacts','98 contacts across 41 accounts.','40s',98],['Enrich contact','Verified email for 91 of 98.','22s',98],['Add to campaign','91 added to Pricing-intent fast follow.','26s',91]]}],
    committee:[{id:'run-002',name:'12 contacts found across 3 top opportunities',time:'Jun 29, 2026 · 9:48am',duration:'1m 18s',status:'Success',trace:[['Look up','Headcount by department and recent hires for 3 accounts.','21s',3],['Find contacts','Up to 5 per account: buyer, champion, finance, IT, procurement. 12 found.','34s',12],['Enrich contact','Verified email for 11 of 12, phone for 8.','15s',12],['Post to Slack','Posted the 12 names to #deal-desk with account owners tagged.','2s',1]]}],
    visitors:[{id:'run-003',name:'Held. Campaign daily cap reached (120)',time:'Jun 29, 2026 · 8:00am',duration:'6s',status:'Warning',trace:[['Account criteria','23 accounts matched since the last run.','2s',23],['Add to campaign','The campaign already started 120 contacts today. 23 held and added tomorrow at 8:00am.','4s',0]]},{id:'run-006',name:'Enriched 23 new contacts from visitor accounts',time:'Jun 28, 2026 · 11:30am',duration:'34s',status:'Success',trace:[['Contact criteria','23 of 31 new contacts are Manager or above in RevOps, Sales or Finance.','2s',23],['Enrich contact','Verified email for 21 of 23, phone for 16.','26s',23],['Add to list','Added to Visitor accounts · this week.','6s',23]]}],
    closedlost:[{id:'run-008',name:'Discovered 25 ICP accounts and saved them',time:'Jun 27, 2026 · 8:00am',duration:'56s',status:'Success',trace:[['Discover accounts','89 accounts match the ICP Mid-market fintech, US.','24s',89],['Account criteria','25 kept: 200–2,000 employees, not in CRM, no open opportunity.','14s',25],['Save account','25 saved to Prospects in the list New ICP · June.','18s',25]]}]
  };
  function attachRunHistory(a,key){
    if(a.runHistory!==undefined)return;
    a.runHistory=(referenceRuns[key]||[]).map((run,index)=>({...run,trigger:key==='pricing'?'Account changed · website visit':'Opportunity stage changed',records:key==='pricing'?[312,156][index]:3,trace:run.trace.map(row=>{const matches=a.steps.filter(st=>st.name===row[0]);return [...row,matches.length===1?matches[0].id:null,'Completed'];})}));
  }
  // One-time migration attaches history to the agent, independent of future renames.
  agents.forEach(a=>attachRunHistory(a,/^Pricing-intent accounts/.test(a.name)?'pricing':/^Buyer committees/.test(a.name)?'committee':null));
  persist();
  function seededRuns(a){return [...a.runs,...(a.runHistory||[]).map(r=>({...r,example:true,status:'Example',time:'Example · not executed'}))];}
  const runTone=status=>/Failed|Stopped|Rejected|Timed out|Unsupported/i.test(status)?'error':/Warning|approval|skips/i.test(status)?'warning':/Skipped|Example/i.test(status)?'neutral':/Running/i.test(status)?'running':'success';
  function stepSetupIssue(st){
    const type=st.type||st.name,c={...stepDefaults(type),...st.config},required={
      'Add to list':['list'],'Assign owner':['owners'],'Add to campaign':['campaign'],
      'Post to Slack':['channel','message'],'Update Google Sheet':['sheet','worksheet','mapping'],
      'HTTP request':['url'],'AI step':['prompt'],'Generate personalized message':['prompt'],'OpenAI · your key':['credential','model','prompt'],
      'Anthropic · your key':['credential','model','prompt']
    };
    if(type==='Add to campaign'&&c.campaignMode==='From a field')c.campaign=c.campaignField;if(type==='Generate personalized message'&&c.promptSource==='Prompt library')c.prompt=c.promptLibrary;
    if(type==='Update Google Sheet')required[type]=c.operation==='Create spreadsheet'?['newTitle']:['sheet','worksheet'];if(type==='Look up'&&c.recordType==='Contact'&&c.linkedinUrl)required[type]=[];
    const missing=(required[type]||[]).find(key=>!String(c[key]||'').trim()||/^(Choose a |#choose-)/.test(String(c[key])));
    if(missing)return `Set ${missing.replace(/([A-Z])/g,' $1').toLowerCase()} for ${st.name}.`;
    if(window.SproutsConnectors){for(const [key,value] of Object.entries(c)){if(key!=='connection'&&!key.endsWith('Connection'))continue;const action=/Post to Slack|Update Google Sheet/.test(type)||/create|update|write/i.test(c[key.replace('Connection','Action')]||'')?'write':'read',state=window.SproutsConnectors.readiness(value,action);if(state!=='Ready')return state+': review the connector for '+st.name+'.';}}
    const error=Object.values(contractErrors({type,config:c}))[0];if(error)return error;
    return '';
  }
  function fixtureRecords(){return [
    {name:'Ramp',path:'/pricing',days:2,score:95,intent:true,crm:false,verified:true,campaign:false},
    {name:'GoCardless',path:'/pricing',days:1,score:91,intent:true,crm:false,verified:false,campaign:false},
    {name:'Stripe',path:'/pricing',days:4,score:85,intent:true,crm:false,verified:true,campaign:true},
    {name:'Example existing customer',path:'/pricing',days:1,score:99,intent:true,crm:true,verified:true,campaign:false},
    {name:'Example older visitor',path:'/about',days:12,score:45,intent:false,crm:false,verified:true,campaign:false}
  ].map((r,i)=>({...accountSample,'account.name':r.name,'account.domain':`fixture-${i+1}.example`,'account.lastVisitedPath':r.path,'account.daysSinceVisit':r.days,'account.icpPredictionScore':r.score,'account.hasActiveIntent':r.intent,'account.inCRM':r.crm,'fixture.emailAvailable':r.verified,'contact.inCampaign':r.campaign}));}
  function safeRegex(value){const pattern=String(value||'');if(!pattern||pattern.length>120||/[(){}]/.test(pattern)||/\\[1-9]/.test(pattern)||(pattern.match(/[+*]/g)||[]).length>1)return null;try{return new RegExp(pattern);}catch{return null;}}
  function recordValue(record,path){
    path=String(path).replace(/^\$json\./,'').replace(/^account\.employees$/,'account.noOfEmployee');const keys=path.split('.');if(keys.some(k=>['__proto__','constructor','prototype'].includes(k)))return undefined;
    if(Object.prototype.hasOwnProperty.call(record,path))return record[path];
    if(Object.prototype.hasOwnProperty.call(record,path+'.value'))return record[path+'.value'];
    for(let i=keys.length-1;i>0;i--){const prefix=keys.slice(0,i).join('.');if(!Object.prototype.hasOwnProperty.call(record,prefix))continue;let value=record[prefix];for(const key of keys.slice(i)){if(!value||typeof value!=='object'||!Object.prototype.hasOwnProperty.call(value,key))return undefined;value=value[key];}return value;}return undefined;
  }
  function matchesRule(record,r){const field=r.field.replace(/^\{\{\s*|\s*\}\}$/g,''),v=recordValue(record,field),target=String(r.value??'');if(r.operator==='Is set')return v!==undefined&&v!==null&&v!=='';if(v===undefined||v===null)return false;switch(r.operator){case 'Matches regex':return safeRegex(target)?.test(String(v).slice(0,2000))||false;case 'Equals':return String(v)===target;case 'Not equal':return String(v)!==target;case 'Starts with':return String(v).startsWith(target);case 'Ends with':return String(v).endsWith(target);case 'Contains':return String(v).toLowerCase().includes(target.toLowerCase());case 'Not contains':return !String(v).toLowerCase().includes(target.toLowerCase());case 'Greater than':return Number(v)>Number(target);case 'Less than':return Number(v)<Number(target);default:return false;}}
  function definitionVersion(a){let hash=2166136261;for(const c of JSON.stringify([a.trigger,a.triggerConfig,a.triggerConfigured,a.steps,a.graph||null])){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}return 'local-'+(hash>>>0).toString(16);}
  function graphSampleRun(a,approved=[]){
    const g=a.graph||graphDefinition(a),definition=JSON.parse(JSON.stringify({name:a.name,trigger:a.trigger,triggerConfig:a.triggerConfig||{},steps:a.steps,graph:g}));
    const triggerCheck=sampleRun({...a,steps:[],graph:null},approved,{single:true});
    const incoming=new Map(),pendingLoops=[],done=new Set(['trigger']),trace=[];let status=triggerCheck.status,stopReason=triggerCheck.stopReason;
    const halted=()=>['Stopped','Awaiting approval'].includes(status);
    const deliver=(id,port,records)=>{for(const edge of g.edges.filter(e=>e.from===id&&e.port===port)){if(!incoming.has(edge.to))incoming.set(edge.to,[]);incoming.get(edge.to).push(...records);}};
    deliver('trigger','Next',triggerCheck.triggerPayload.records);
    while(done.size<a.steps.length+1){
      for(const loop of pendingLoops)if(!loop.released&&[...loop.body].every(id=>done.has(id))){deliver(loop.id,'Done',loop.records);loop.released=true;}
      const blocked=new Set(pendingLoops.filter(x=>!x.released).flatMap(x=>g.edges.filter(e=>e.from===x.id&&e.port==='Done').map(e=>e.to)));
      const ready=a.steps.filter(st=>!done.has(st.id)&&!blocked.has(st.id)&&g.edges.filter(e=>e.to===st.id).every(e=>done.has(e.from)));
      if(!ready.length)break;
      for(const st of ready){
        done.add(st.id);const records=incoming.get(st.id)||[],c={...stepDefaults(st.type),...st.config};let state='Completed',detail='',out=records;
        if(halted()||!records.length){trace.push([st.name,halted()?'Not reached: '+stopReason:'No records arrived on this path.','Local sample',0,st.id,'Skipped',{count:records.length,records},{records:[],provenance:'Local fixtures'}]);continue;}
        const issue=stepSetupIssue(st);
        if(issue){state='Failed';status='Stopped';stopReason=detail=issue;out=[];}
        else if(st.type==='If / else'){
          const yes=records.filter(r=>c.rules.every(rule=>matchesRule(r,rule))),no=records.filter(r=>!c.rules.every(rule=>matchesRule(r,rule)));deliver(st.id,'True',yes.map(r=>({...r,result:true})));deliver(st.id,'False',no.map(r=>({...r,result:false})));detail=`${yes.length} matched the True path; ${no.length} followed False.`;
        }else if(st.type==='Switch'){
          const cases=jsonRows(c.caseRules),counts={};for(const r of records){const match=cases.find(rule=>matchesRule(r,{field:c.switchField,operator:rule.operator,value:rule.value})),path=match?.path||(c.useDefault!==false?c.defaultPath:null);if(path){deliver(st.id,path,[r]);counts[path]=(counts[path]||0)+1;}}detail=Object.entries(counts).map(([path,n])=>`${path}: ${n}`).join(' · ');
        }else if(st.type==='For each'){
          const path=String(c.items||'').replace(/^\{\{\s*|\s*\}\}$/g,''),items=path?records.flatMap(r=>Array.isArray(recordValue(r,path))?recordValue(r,path).map((item,index)=>({...r,[c.itemVariable+'.value']:item,[c.itemVariable+'.index']:index,'__loop.index':index})):[]):records.map((r,index)=>({...r,[c.itemVariable+'.value']:r,[c.itemVariable+'.index']:index,'__loop.index':index}));
          if(path&&records.some(r=>!Array.isArray(recordValue(r,path)))){state='Failed';status='Stopped';stopReason=detail='The loop input must resolve to an array for every record.';out=[];}
          else if(Math.ceil(items.length/Number(c.batchSize))>Number(c.maxItems)){state='Failed';status='Stopped';stopReason=detail='The loop exceeds its configured safety cap. No items were run.';out=[];}
          else{out=items;deliver(st.id,'Each item',items);const reachable=(port)=>{const found=new Set();const visit=id=>{if(found.has(id))return;found.add(id);g.edges.filter(e=>e.from===id).forEach(e=>visit(e.to));};g.edges.filter(e=>e.from===st.id&&e.port===port).forEach(e=>visit(e.to));return found;},after=reachable('Done'),body=new Set([...reachable('Each item')].filter(id=>!after.has(id)));pendingLoops.push({id:st.id,records,body,released:false});detail=`Expanded ${items.length} items in batches of ${c.batchSize}. Done receives the original records. This preview does not emulate concurrent timing.`;}
        }else if(st.type==='Merge'){deliver(st.id,'Next',records);detail=`Combined ${records.length} records from incoming paths. Duplicate records are retained.`;}
        else{
          const local=sampleRun({...a,trigger:'Manual start',triggerConfig:{},triggerPending:false,triggerConfigured:true,steps:[st],graph:null},approved,{single:true,records,inheritedList:graphList(a,st.id)}),row=local.trace[0];trace.push(row);if(local.status!=='Completed'){status=local.status;stopReason=local.stopReason;}if(!halted())deliver(st.id,st.type==='Add to campaign'&&st.config?.portContract==='success-error'?'Success':'Next',row[7].records||[]);continue;
        }
        trace.push([st.name,detail,'Local sample',out.length,st.id,state,{count:records.length,records},{records:out,provenance:'Local fixture routing'}]);
      }
    }
    return {...triggerCheck,id:uid(),name:`Sample run · ${a.steps.length} steps`,definition,version:definitionVersion(a),status,stopReason,trace,approved:[...approved]};
  }

  function sampleRun(a,approved=[],context={}){
    if(!context.single&&!graphProblem(a)&&(a.steps.some(st=>['If / else','Switch','For each','Merge'].includes(st.type))||(a.graph&&JSON.stringify(a.graph.edges)!==JSON.stringify(graphDefinition(a).edges))))return graphSampleRun(a,approved);
    let halted=false,status='Completed',records=context.records?JSON.parse(JSON.stringify(context.records)):fixtureRecords(),stopReason='';
    const definition=JSON.parse(JSON.stringify({name:a.name,trigger:a.trigger,triggerConfig:a.triggerConfig||{},steps:a.steps,...(a.graph?{graph:a.graph}:{})}));
    if(!context.records&&['Webhook','Google Sheet row added'].includes(a.trigger))records=Array.from({length:5},()=>({...triggerInputFields(a)}));
    if(!context.records&&a.trigger.startsWith('Schedule'))records=Array.from({length:5},()=>({...triggerInputFields(a)}));
    if(a.trigger.startsWith('Contact')||a.triggerConfig?.scope==='Selected contacts')records=records.map(r=>({...r,...personSample}));
    const nonlinear=a.graph&&JSON.stringify(a.graph.edges)!==JSON.stringify(graphDefinition(a).edges);
    const triggerIssue=(a.triggerPending?'Choose a trigger before testing.':a.triggerConfigured===false?'Configure '+triggerLabel(a.trigger)+' before testing.':'')||graphProblem(a)||(nonlinear?'This graph has custom routing. Connections are saved; the local linear runner does not execute these paths.':'')||Object.values(settingsErrors(savedSettings(a,'trigger')))[0]||(a.trigger==='Campaign reply'?'Campaign reply payload is unsupported in this local prototype.':'');
    if(triggerIssue){halted=true;status='Stopped';stopReason=triggerIssue;}else if(a.triggerConfig?.rules?.length){const c=a.triggerConfig;records=records.filter(r=>c.match==='Any condition'?c.rules.some(rule=>matchesRule(r,rule)):c.rules.every(rule=>matchesRule(r,rule)));if(!records.length){halted=true;stopReason='No local fixture records matched the trigger conditions.';}}
    const triggerRecords=JSON.parse(JSON.stringify(records));
    const trace=a.steps.map((st,index)=>{
      const type=st.type||st.name,c={...stepDefaults(type),...st.config},input=JSON.parse(JSON.stringify(records));let issue=stepSetupIssue(st);if(!issue&&['Assign owner','Generate personalized message','Add to campaign'].includes(type)&&!String(c.list||'').trim()&&!context.inheritedList&&!upstreamList(a,st.id))issue='Choose a list; no list is established on this path.';
      if(!issue&&!halted){for(const key of (type==='Look up'?(c.recordType==='Contact'?(c.linkedinUrl?['linkedinUrl']:['lookup','firstName','lastName']):['lookup']):({'Save account':['domain'],'Save contact':['firstName'],'Look up':['lookup'],'Add to campaign':['campaign'],'Post to Slack':['message']})[type]||[])){const refs=String(c[key]||'').matchAll(/\{\{\s*([^}]+?)\s*\}\}/g);for(const match of refs){const path=match[1]==='account.employees'?'account.noOfEmployee':match[1];if(records.some(r=>recordValue(r,path)===undefined||recordValue(r,path)===null||recordValue(r,path)===''))issue=`Mapped field ${path} is unavailable for ${st.name}.`;}}}let state='Completed',detail='',output={};
      if(halted){state='Skipped';detail='Not reached: '+stopReason;}
      else if(issue){state='Failed';status='Stopped';halted=true;stopReason=detail=issue+' Configuration/input errors are not retried.';output={error:issue};}
      else if(['If / else','Switch','For each','Merge'].includes(type)){state='Unsupported';status='Stopped';halted=true;stopReason=detail='Branch routing, loops and joins require an execution engine. Configuration is saved; this sample does not execute it.';}
      else if(type==='Social signal'){state='Unsupported';status='Stopped';halted=true;stopReason=detail='Social search is disconnected. No posts were retrieved; output fields are unavailable.';}
      else if(type==='Wait'){state='Simulated';detail=`Would wait ${c.duration} ${c.unit}. No delay or timer was scheduled.`;}
      else if(type==='Note'){state='Skipped';detail='Canvas annotation; no execution.';}
      else if(['Account criteria','Contact criteria','Filter'].includes(type)){
        records=records.filter(record=>c.match==='Any condition'?c.rules.some(r=>matchesRule(record,r)):c.rules.every(r=>matchesRule(record,r)));detail=`${records.length} of ${input.length} sample records matched; ${input.length-records.length} excluded.`;
        if(!records.length&&!c.continueEmpty){halted=true;status='Completed';stopReason='No records matched. Downstream steps were not run.';}
      }else if(type==='Find contacts'){
        const config={...contactDefaults,...c};records=records.flatMap(record=>config.skipCampaign&&record['contact.inCampaign']?[]:contactSamples.filter(person=>(config.persona==='Any'||person.persona===config.persona)&&(!config.seniority.length||config.seniority.includes(person.seniority))&&(!config.departments.length||config.departments.includes(person.department))&&(!config.jobTitle||person.title.toLowerCase().includes(config.jobTitle.toLowerCase()))&&(!config.location||person.location===(config.location==='{{ account.country }}'?record['account.country']:config.location))&&(!config.skipCampaign||!person.inCampaign)&&(config.sourceOrder!=='Database only'||person.source==='Database')&&(config.sourceOrder!=='Saved contacts only'||person.source==='Saved')).sort((x,y)=>Number(y.source===(config.sourceOrder==='Saved contacts first'?'Saved':'Database'))-Number(x.source===(config.sourceOrder==='Saved contacts first'?'Saved':'Database'))).slice(0,Number(config.quantity)).map((person,i)=>({...record,...personSample,'contact.firstName':person.name.split(' ')[0],'contact.lastName':person.name.split(' ').slice(1).join(' '),'contact.title':person.title,'contact.designation':person.title,'contact.linkedinUrl':null,'contact.department':person.department,'contact.emailId':null,'contact.phone':null,'contact.emailVerified':false,'contact.inCampaign':record['contact.inCampaign'],'contact.companyName':record['account.name'],'fixture.contactIndex':i})));records=records.map(r=>({...r,contacts:[Object.fromEntries(Object.entries(r).filter(([k])=>k.startsWith('contact.')).map(([k,v])=>[k.slice(8),v]))]}));detail=`Found ${records.length} fixture contacts; current campaign members excluded when configured.`;
      }else if(type==='Enrich contact'){
        records=records.map(record=>({...record,...(c.enrich!=='Email'?{'contact.phone':record['fixture.emailAvailable']?'+1 415 555 0142':null}:{}),...(c.enrich!=='Phone'?{'contact.emailId':record['fixture.emailAvailable']?`sample-${record['fixture.contactIndex']}@${record['account.domain']}`:null,'contact.emailVerified':!!record['fixture.emailAvailable']}:{})}));detail=`Simulated enrichment: ${records.filter(r=>r['contact.emailVerified']).length} verified emails of ${records.length}. Unavailable fields remain empty.`;
      }else if(type==='Discover accounts'){records=fixtureRecords().slice(0,Number(c.limit)||undefined);detail=`${records.length} local fixture accounts; no search performed.`;}
      else if(type==='Approval'||['Add to campaign','Post to Slack','Update Google Sheet','HTTP request','Save account','Save contact','Add to list','Assign owner'].includes(type)){
        if(type==='Add to campaign')records=records.filter(r=>(!c.verifiedOnly||r['contact.emailVerified'])&&(c.existingCampaign!=='Skip'||!r['contact.inCampaign']));
        if(!records.length){detail='No eligible records remain. Nothing held or sent. No external action was taken.';halted=true;stopReason=detail;}
        else if(!approved.includes(st.id)){state='Awaiting approval';status='Awaiting approval';halted=true;stopReason=detail=`${records.length} sample records held for local review. ${input.length-records.length} excluded. Nothing enrolled or sent. No external writes occurred.`;}
        else {if(type==='Add to list')records=records.map(r=>({...r,status:'Simulated',listName:c.list,'list.name':c.list,contactId:null,customerId:null,addedAt:null}));state='Simulated';detail='Approved locally. External action simulated only; nothing enrolled, written or sent.';}
      }else if(type==='AI step'){state='Simulated';const fields=outputFields({type,config:c});records=records.map(r=>({...r,...Object.fromEntries(Object.keys(fields).map(k=>[k,null])),'response.status':'Not executed'}));detail='Output contract preview only. Values are unavailable; no model, tool or memory was used.';}else {state='Simulated';detail=`${type} uses a schema preview only. No service or model was called.`;}
      if(!halted&&!records.length&&!c.continueEmpty&&type!=='Note'){halted=true;stopReason='No records remain. Downstream steps were not run.';}
      if(!Object.keys(output).length)output={records:state==='Skipped'?[]:records,provenance:'Local fixtures — not external results'};
      return [st.name,detail,'Local sample',['Failed','Skipped','Unsupported'].includes(state)?0:records.length,st.id,state,{count:input.length,records:input},output];
    });
    return {id:uid(),name:`Sample run · ${a.steps.length} steps`,time:new Date().toLocaleString(),duration:'Local sample',trigger:a.trigger,records:5,status,trace,sample:true,definition,triggerPayload:{provenance:'Local fixtures',records:triggerRecords},version:definitionVersion(a),stopReason,approved:[...approved]};
  }
  function resolveApproval(a,run,decision){
    if(!run?.sample||run.status!=='Awaiting approval')return;
    const row=run.trace.find(row=>row[5]==='Awaiting approval');if(!row)return;
    const held=run.definition?.steps.find(st=>st.id===row[4]);if(decision==='timeout'&&held?.type==='Approval'&&held.config?.timeout==='Configured duration'&&held.config?.timeoutAction==='Approve locally')decision='approve';
    if(decision!=='approve'){run.status=decision==='reject'?'Rejected':'Timed out';row[5]=run.status;row[1]='Local review '+run.status.toLowerCase()+'. No external action taken.';run.stopReason=row[1];return;}
    if(run.demoPreview){row[5]='Simulated';row[1]='Approved locally. This guided preview performs no external action.';run.status='Completed';run.resumedAt=new Date().toISOString();return;}
    const resumed=sampleRun({...run.definition,id:a.id},[...(run.approved||[]),row[4]]);
    Object.assign(run,resumed,{id:run.id,time:run.time,resumedAt:new Date().toISOString()});
  }
  function sampleRunsView(a){return runs(a);}
  function publishIssue(a){
    if(a.triggerPending)return {id:'trigger',message:'Choose a trigger to start the workflow.'};
    if(a.triggerConfigured===false)return {id:'trigger',message:'Configure '+triggerLabel(a.trigger)+' before running or publishing. You can keep adding nodes.'};
    if(graphProblem(a))return {id:null,message:graphProblem(a)};
    if(a.pendingPlan)return {id:null,message:'Finish or cancel the current request in Savant before publishing.'};
    if(!a.steps.length)return {id:null,message:'Add at least one connected step before publishing.'};
    for(const id of ['trigger',...a.steps.map(st=>st.id)]){
      const d=inspectorDrafts.get(a.id+':'+id);
      if(d&&settingsDirty(d))return {id,message:'Save or discard the open step changes before publishing.'};
      const error=Object.values(settingsErrors(savedSettings(a,id)))[0];if(error)return {id,message:error};
      if(id!=='trigger'){const st=a.steps.find(x=>x.id===id),issue=stepSetupIssue(st);if(issue)return {id,message:issue};}
    }
    return null;
  }
  function runs(a){
    const companyCell=x=>{const company=runCompany(x),logo=company.logo;const avatar=window.acctAva?.({name:company.name,logo,color:'var(--accent)'})||`<span class="co-ava has-img"><img src="${E(logo||'')}" alt=""></span>`;return `<div class="co-cell">${avatar}<div><div class="co-nm">${E(company.name)}</div><div class="co-dm">${E(company.domain||x.info||'')}</div></div></div>`;};
    const list=seededRuns(a),run=list.find(r=>r.id===s.run)||list[0];
    if(!run)return `<div class="ag-runs-workspace"><header class="ag-runs-heading"><h2>Runs</h2><span>0 runs</span></header><div class="ag-runs-empty ag-first-run"><img class="ag-first-run-art" src="assets/agents-first-run-v1.png" alt="" width="280" height="187"><h3>Your first run starts here</h3><div class="ag-empty-run-actions">${a.steps.length?btn('Run on 5 sample records','test','primary','play'):btn('Build on canvas','tab','primary','canvas','data-tab="canvas"')}</div></div></div>`;
    const trace=run.trace||a.steps.map(st=>[st.name,st.description,'Completed','']);
    const accounts=run.accounts|| (trace[0]?.[0]==='Sample accounts'?trace[0][1].split(' · ').map(item=>{const [name,info]=item.split(': '),result=trace[1][1].split(' · ').find(row=>row.startsWith(name+': '))?.slice(name.length+2)||'Result unavailable';return {name,info,qualified:result==='matches',reason:result==='matches'?'Matches country and company size':result==='outside the target country'?'Country mismatch':result==='outside the employee range'?'Outside employee range':result};}):[]);
    const qualified=accounts.filter(x=>x.qualified).length;
    const historyTitle=r=>{const total=r.accounts?.length??(r.trace?.[0]?.[0]==='Sample accounts'?r.trace[0][3]:0),passed=r.accounts?r.accounts.filter(x=>x.qualified).length:r.trace?.[1]?.[3];return total?`${passed} qualified · ${total-passed} excluded`:r.name;};
    const steps=accounts.length?trace.filter(row=>row[0]!=='Sample accounts'):trace;
    const fields=values=>'<div class="ag-run-fields">'+Object.entries(values||{}).map(([key,value])=>'<div><span>'+E(key)+'</span><strong>'+E(typeof value==='object'?JSON.stringify(value,null,2):value)+'</strong></div>').join('')+'</div>';
    const badge=status=>'<span class="ag-run-badge" data-tone="'+runTone(status)+'">'+E(status==='Success'?'Completed':status)+'</span>';
    const accountTable=accounts.length?`<details class="ag-run-records"><summary>${qualified} account${qualified===1?'':'s'} qualified. ${accounts.length-qualified} excluded.</summary><div class="tablecard"><div class="tscroll"><table class="grid ag-account-results" data-column-dnd="off"><thead><tr><th>ACCOUNT</th><th>OUTCOME</th><th>REASON</th></tr></thead><tbody>${accounts.map(x=>`<tr><td>${companyCell(x)}</td><td>${x.qualified?'Qualified':'Excluded'}</td><td>${E(x.reason)}</td></tr>`).join('')}</tbody></table></div></div></details>`:'';
    const runDetails=`<section class="ag-run-sheet" id="agActiveRunDetails" aria-label="Execution details"><div class="ag-run-details-heading"><h3>Steps in ${run.example?'example':'run'} #${list.length-list.indexOf(run)}</h3><span>${steps.length} steps</span></div><div class="ag-run-context"><span><span class="ag-run-meta-label">${run.example?'Example trigger':'Started by'}</span>${E(runCopy(run.trigger||'Not recorded'))}</span></div><p class="ag-settings-hint">${E(run.version?`Definition ${run.version} · local fixtures`:run.example?'Example — not executed. Definition version not recorded.':'Legacy sample — definition version not recorded.')} ${E(run.stopReason||'')}</p>${run.definition?`<details class="ag-run-definition"><summary>View saved workflow definition</summary><pre>${E(JSON.stringify(run.definition,null,2))}</pre></details>`:''}${run.status==='Awaiting approval'&&run.sample?`<div class="ag-header-actions">${btn('Approve locally','approve-run','primary','',`data-id="${E(run.id)}"`)}${btn('Reject','reject-run','ghost','',`data-id="${E(run.id)}"`)}${btn('Simulate timeout','timeout-run','ghost','',`data-id="${E(run.id)}"`)}</div>`:''}${accountTable}<div class="ag-execution-scroll"><table class="grid ag-execution-table" data-column-dnd="off"><thead><tr><th scope="col">STEP</th><th scope="col">WHAT HAPPENED</th><th scope="col">COUNT</th><th scope="col">TIME</th><th scope="col">ACTION</th></tr></thead><tbody>${steps.map(([name,detail,duration,records,id,state,input,output],index)=>{const st=id?a.steps.find(x=>x.id===id):null,type=run.definition?.steps.find(step=>step.id===id)?.type||st?.type||name,copy=runCopy(detail),split=copy.search(/\.\s/),lead=split<0?copy:copy.slice(0,split+1),support=split<0?'':copy.slice(split+2);return `<tr><th scope="row"><div class="ag-run-step-identity" data-family="${stepFamily(type)}">${glyph(libraryIcons[type]||stepIcon(type),stepFamily(type),nodeTone(type))}<span><small>Step ${index+1}</small><strong>${E(({'Account criteria':'Check companies','Contact criteria':'Check people','Find contacts':'Find people','Enrich contact':'Check contact details'})[type]||name)}</strong></span></div></th><td><div class="ag-execution-result"><strong>${E(lead)}</strong>${support?`<p>${E(support)}</p>`:''}${state?badge(run.example?'Example — not executed':state):''}${input||output?`<details class="ag-run-data"><summary>View data before and after</summary><div class="ag-run-io"><section><h4>Input</h4>${fields(input)}</section><section><h4>${state==='Failed'?'Error':'Output'}</h4>${fields(output)}</section></div></details>`:''}</div></td><td class="ag-execution-number">${Number.isFinite(records)?records:'—'}</td><td class="ag-execution-duration">${E(duration)}</td><td class="ag-execution-action">${st?btn('Show on canvas','show-node','ghost sm','canvas',`data-id="${E(st.id)}"`):''}</td></tr>`;}).join('')}</tbody></table></div></section>`;
    return `<div class="ag-runs-workspace"><header class="ag-runs-heading"><div><h2>Runs</h2><p>Test results and labelled examples. Examples have not executed.</p></div><span>${list.length} run${list.length===1?'':'s'} · newest first</span></header><div class="tablecard ag-run-history-card"><div class="tscroll"><table class="grid ag-run-history" data-column-dnd="off" aria-label="Run history"><thead><tr><th>RUN SUMMARY</th><th>STATUS</th><th>STARTED</th><th>TIME TAKEN</th><th>ENTRIES CHECKED</th><th aria-label="Expand run"></th></tr></thead><tbody>${list.map((r,index)=>{const expanded=r.id===s.run;return `<tr class="${expanded?'is-open':''}"><td><button class="ag-run-log-title" data-ag="run-detail" data-id="${E(r.id)}" aria-expanded="${expanded}" ${expanded?'aria-controls="agActiveRunDetails"':''}><span class="ag-run-log-icon">${I('play')}</span><span class="ag-run-summary-copy"><span class="ag-run-number">${r.example?'Example':'Run'} #${list.length-index}</span><strong>${E(runCopy(historyTitle(r)))}</strong></span></button></td><td>${badge(r.status)}</td><td>${E(r.time)}</td><td>${E(r.duration)}</td><td>${Number.isFinite(r.records)?r.records:'—'}</td><td>${iconBtn(expanded?'Collapse run':'Expand run','run-detail',expanded?'chevU':'chevD',`data-id="${E(r.id)}" aria-expanded="${expanded}"`)}</td></tr>${expanded?`<tr class="ag-run-expanded"><td colspan="6">${runDetails}</td></tr>`:''} `;}).join('')}</tbody></table></div></div></div>`;
  }
  function builder(){const a=agent();if(!a)return home();return `<header class="ag-header ag-workflow-header"><nav class="crumb ag-breadcrumb" aria-label="Agent breadcrumb"><button type="button" class="ent" data-ag="home" aria-label="Back to agents">${I('robot','ic xs')}Agents</button>${I('chevR','ic xs')}${s.nameEditing?`<div class="ag-name-editor"><input id="agAgentName" class="ag-input" value="${E(a.name==='Untitled agent'?'':a.name)}" placeholder="Name this agent" maxlength="100" aria-label="Agent name">${btn('Save','save-agent-name','ghost sm')}${iconBtn('Cancel rename','cancel-agent-name','x')}</div>`:`<span class="qchip" aria-current="page"><span class="qtxt" title="${E(a.name)}">${E(a.name)}</span></span>${iconBtn('Rename agent','edit-agent-name','edit')}`}</nav>${status(a)}<div class="res-tools ag-view-toolbar"><nav class="seg sm-tab-group ag-view-nav" role="tablist" aria-label="Agent view">${['canvas','text','runs'].map(t=>`<button class="${s.tab===t?'on':''}" role="tab" aria-selected="${s.tab===t}" data-ag="tab" data-tab="${t}">${I(t==='canvas'?'canvasWorkflow':t==='text'?'code':'clock')}${t[0].toUpperCase()+t.slice(1)}${t==='runs'?' <span class="n">'+seededRuns(a).length+'</span>':''}</button>`).join('')}</nav></div><div class="ag-header-actions">${btn(a.demo?'Test run':'Run on 5 sample records','test','ghost','play')}${btn(a.status==='Live'?'Pause':'Publish',a.status==='Live'?'pause':'publish','primary',a.status==='Live'?'':'upload')}</div></header>${s.publishError?`<div class="ag-publish-error" role="alert">${I('info')}${E(s.publishError)}</div>`:''}${s.tab==='canvas'?canvas(a):s.tab==='text'?textView(a):sampleRunsView(a)}`;}
  function activity(){const a=agent();return `<header class="ag-header">${iconBtn('Back to agent','back-builder','chevL')}<span class="ag-header-title">${E(a?.name||'Agent activity')}</span><span class="ag-status live">Completed</span><div class="ag-header-actions">${btn('New agent','blank','primary','plus')}</div></header><div class="ag-scroll"><div class="ag-activity"><div class="ag-activity-header"><div><h1>Agent activity</h1><p class="ag-run-sub">Your latest run, from captured intent to conversations.</p></div>${btn('View accounts','view-accounts','ghost','building')}</div><div class="ag-stats">${[['128','Captured'],['41','Qualified'],['41','Outreach'],['9','Replies'],['3','Meetings']].map(([n,l])=>`<div class="ag-stat"><strong>${n}</strong><span>${l}</span></div>`).join('')}</div><div class="ag-section-head"><span class="eyebrow">Recent activity</span>${btn('View run','latest-run','ghost sm','clock')}</div><div class="ag-run-table">${[['search','Captured 128 accounts from intent signals','Just now'],['check','41 accounts matched your ICP','Just now'],['edit','Prepared 41 personalized first touches','Just now'],['message','9 replies received','Today'],['cal','3 meetings booked','Today']].map(([i,t,d])=>`<div class="ag-activity-row">${I(i)}<span>${E(t)}</span><time>${d}</time></div>`).join('')}</div></div></div>`;}
  function dialog(){if(s.testing)return `<div class="ag-backdrop"><div class="ag-dialog" role="dialog" aria-modal="true" aria-label="Testing agent"><div class="ag-testing">${I('refresh')}<h3>Running your agent</h3><p class="ag-muted">Checking the trigger and working through each step.</p>${btn('Cancel','cancel-test','ghost')}</div></div></div>`;if(!s.modal)return '';const trigger=s.modal.id==='trigger',group=s.modal.ids||[],st=agent()?.steps.find(x=>x.id===s.modal.id),title=group.length?`Remove ${group.length} steps?`:`Remove ${trigger?'trigger':'this step'}?`,copy=group.length?`The selected steps and their connections will be removed. Other steps stay saved and can be reconnected. Undo can restore the selection.`:trigger?'The trigger and its outgoing connections will be removed. Your steps and their connections stay saved until you choose a new trigger.':`${E(st?.name||'This step')} will be removed from this agent. ${agent()?.graph?'Its incoming and outgoing connections will also be removed. Reconnect any affected paths.':'The remaining steps will stay connected.'}`;return `<div class="ag-backdrop"><div class="ag-dialog" role="dialog" aria-modal="true" aria-labelledby="agDialogTitle"><div class="ag-dialog-body"><h2 id="agDialogTitle">${title}</h2><p>${copy}</p></div><div class="ag-dialog-footer">${btn('Cancel','cancel-modal','ghost')}${btn(group.length?'Remove steps':trigger?'Remove trigger':'Remove step','confirm-delete','primary')}</div></div></div>`;}
  function publishReview(){const a=agent();return `<div class="ag-publish-review"><div>${I('zap')}<strong>Enable local prototype</strong><span>${E(a.trigger)} · ~1 credit per account · ${a.trigger.includes('daily')?'~7 runs/week · ~280 credits/week':'runs on demand'} · ${a.model==='fast'?'Fast':'Smart'} model. Local simulation only. No scheduler, listeners, enrollment or sends are connected. External actions always require review.</span></div><div>${btn('Not now','publish-cancel','ghost sm')}${btn('Enable once locally','publish-once','ghost sm')}${btn('Enable locally','publish-always','primary sm')}</div></div>`;}
function draw(){if(!root)return;if(canvasWork&&(canvasWork.id!==s.id||s.view!=='builder'||s.tab!=='canvas')){cancelCanvasWork();window.SproutsAgents.onCancelWork?.();}const inspectorScroll=root.querySelector('.ag-inspector-body')?.scrollTop||0;root.innerHTML=`<div class="ag-root">${s.view==='home'?home():s.view==='library'?library():s.view==='saved'?savedAgents():s.view==='activity'?activity():builder()}${dialog()}</div>`;if(s.publish&&s.view==='builder')root.querySelector('.ag-header').insertAdjacentHTML('afterend',publishReview());const inspectorBody=root.querySelector('.ag-inspector-body');if(inspectorBody)inspectorBody.scrollTop=inspectorScroll;root.querySelectorAll('.ag-input:not(button)').forEach(el=>el.classList.add('textinput'));root.querySelectorAll('.ag-status').forEach(el=>el.classList.add('pill'));window.SproutsAgents?.onContext?.({silent:!!s.savantSubmitting,key:s.view==='builder'?s.id:'agents-home',name:agent()?.name,empty:s.view!=='builder'||!agent()?.steps.length,notice:s.aiNotice||'',undo:!!s.aiUndo,suggestions:demoSuggestions(agent())});syncCanvasChrome();syncWorkflowQuestion();}
function open(a){presentedPlan=null;s={...s,view:'builder',id:a.id,tab:'canvas',textMode:'preview',textPromptOpen:false,textNotice:'',selected:null,canvasSelected:[],minimapOpen:window.innerWidth>=1000,library:true,manual:false,aiNotice:'',aiUndo:null,x:0,y:0,zoom:1,insert:null,dropdown:false,run:null,modal:null,publish:false,publishError:'',textError:'',textEditing:false,uploadError:'',uploadedMdName:'',graphLink:null,graphInsert:null,graphNotice:'',nameEditing:a.name==='Untitled agent'};canvasHistory(a);window.SproutsAgents.onCollapseSavant?.();draw();if(s.nameEditing)root.querySelector('#agAgentName')?.focus({preventScroll:true});if(!a.triggerPending&&root.querySelector('#agCanvas')?.clientWidth<600)action({dataset:{ag:'fit-canvas'}});}
  function create(prompt,blank=false){
    const text=String(prompt||'').trim();
    const match=blank?-1:/anonym|identify traffic/i.test(text)?2:/closed.lost|win.back|re.engage/i.test(text)?3:/committee|stakeholder|buyer/i.test(text)?1:/pric|visitor|web.?site/i.test(text)?0:-1;
    const a=makeAgent(blank?'Untitled agent':match<0?text.slice(0,100):suggestedAgents[match][0],blank?'Describe what this agent should do.':match<0?text:suggestedAgents[match][1]);
    if(blank){a.steps=[];a.triggerPending=true;a.trigger='';a.triggerConfig={};a.triggerConfigured=false;}
    else if(match===0)configurePricing(a);
    else if(match>=0)a.steps=referenceSteps[match].filter(step=>step[0]!=='Savant').map(([name,description])=>makeStep(referenceStepNames[name]||name,description));
    agents.unshift(a);persist();open(a);
    if(text){window.SproutsAgents.onUser?.(text);s.aiNotice=match>=0?'Assembled “'+a.name+'” on the canvas — the closest proven play to what you described. Review the steps or start from scratch.':'Draft agent created. Review and configure its steps before publishing.';draw();window.SproutsAgents.onFocusSavant?.();}
  }
  function saveText(){
    const a=agent(),value=root.querySelector('#agText')?.value;
    if(value===undefined)return true;
    const front=value.match(/^---\s*\n([\s\S]*?)\n---/);
    if(!front){s.textError='Keep the opening metadata block between --- lines.';a.textDraft=value;draw();return false;}
    const get=k=>front[1].match(new RegExp(`^${k}:\\s*(.+)$`,'m'))?.[1];
    const next=JSON.parse(JSON.stringify(a));
    const fail=message=>{s.textError=message;a.textDraft=value;draw();return false;};
    if(!get('name')?.trim())return fail('Add an agent name in the metadata.');
    if(!triggers.includes(get('trigger')))return fail('Choose a supported trigger. Configure trigger details on the canvas.');
    if(!['smart','fast'].includes(get('model')))return fail('Model must be smart or fast.');
    try{if(get('trigger-config')){next.triggerConfig=JSON.parse(get('trigger-config'));if(!next.triggerConfig||typeof next.triggerConfig!=='object'||Array.isArray(next.triggerConfig))throw Error();}}catch{return fail('Trigger configuration must be a JSON object.');}
    next.name=get('name');next.trigger=get('trigger');next.model=get('model');next.cost=get('cost')||a.cost;
    const section=n=>value.match(new RegExp(`## (?:${n})\\n([\\s\\S]*?)(?=\\n## |$)`))?.[1];
    Object.entries({guards:'When not to act|Guards',tools:'Tools',skills:'Uses skills|Skills'}).forEach(([k,title])=>{const val=section(title);if(val!==undefined)next[k]=val.split('\n').filter(l=>/^\s*- /.test(l)).map(l=>l.replace(/^\s*- /,''));});
    const steps=section('Steps');if(steps===undefined)return fail('Keep the Steps heading so the workflow can be updated safely.');
    const entries=[...steps.matchAll(/^\d+\.\s+([^\n]+)\n?([\s\S]*?)(?=^\d+\.\s|$(?![\s\S]))/gm)];
    if(steps.trim()&&!entries.length)return fail('Write each step as a numbered item, followed by its description.');
    const used=new Set();next.steps=[];
    for(const m of entries){const marker=m[1].match(/<!-- step:([^ ]+) -->/),parts=m[1].replace(/\s*<!-- step:[^ ]+ -->/,'').split(/\s+—\s+/),name=parts[0].trim();const matches=a.steps.filter(st=>st.name===name&&!used.has(st.id));const prior=marker?a.steps.find(st=>st.id===marker[1]):matches.length===1?matches[0]:null;
      if(marker&&!prior)return fail('A step reference is no longer valid. Discard and reopen the source.');
      if(prior&&used.has(prior.id))return fail('Each step reference must appear only once.');
      if(!prior&&!Object.values(groups).flat().includes(name))return fail('Keep each existing step reference when renaming it, or use a supported step name.');
      const configLine=m[2].match(/^\s*Configuration: (.+)$/m);let config=prior?.config;try{if(configLine){config=JSON.parse(configLine[1]);if(!config||typeof config!=='object'||Array.isArray(config))throw Error();}}catch{return fail('Step configuration must be a JSON object.');}
      const step={...(prior||makeStep(name)),name,description:parts.slice(1).join(' — ')||m[2].replace(/^\s*Configuration: .+$/m,'').trim(),...(config?{config}:{} )};step.type=prior?.type||prior?.name||name;used.add(step.id);next.steps.push(step);
    }
    if(get('graph')){try{next.graph=JSON.parse(get('graph'));const issue=graphProblem(next);if(issue)return fail(issue);}catch{return fail('Graph metadata must contain valid connections and positions.');}}
    next.description=value.slice(front[0].length).replace(/^\s*# [^\n]+\n/,'').split(/\n## /)[0].trim();delete next.textDraft;Object.assign(a,next);delete a.textDraft;s.textError='';persist();return true;
  }
  function prepareTextCommit(a){
    if(!textDirty(a))return true;
    if(!root.querySelector('#agText')){s.tab='text';s.textMode='edit';s.textError='Save or discard source edits before continuing.';draw();return false;}
    return saveText();
  }
  function updateTransform(){const world=root?.querySelector('#agWorld');if(world)world.style.transform=`translate(${s.x}px,${s.y}px) scale(${s.zoom})`;const out=root?.querySelector('#agZoom');if(out)out.textContent=`${Math.round(s.zoom*100)}%`;syncCanvasChrome();}
  function action(el){const type=el.dataset.ag,a=agent();switch(type){
    case 'history-undo':restoreCanvasHistory('undo');break;
    case 'history-redo':restoreCanvasHistory('redo');break;
    case 'canvas-clear':setCanvasSelection([]);break;
    case 'canvas-copy':copyCanvasSelection(a);break;
    case 'canvas-paste':pasteCanvasSelection(a);break;
    case 'canvas-duplicate':if(copyCanvasSelection(a))pasteCanvasSelection(a);break;
    case 'canvas-delete':{const ids=selectedCanvasSteps(a);if(ids.length){s.modal={ids};draw();root.querySelector('[data-ag="cancel-modal"]')?.focus({preventScroll:true});}break;}
    case 'minimap-toggle':s.minimapOpen=!s.minimapOpen;draw();root.querySelector('[data-ag="minimap-toggle"]')?.focus({preventScroll:true});break;
    case 'tidy-canvas':{if(!a||a.triggerPending)break;const g=ensureGraph(a),old=structuredClone(g.positions),next=graphLayout(a,Object.fromEntries([...root.querySelectorAll('.ag-graph-node')].map(node=>[node.dataset.node,{h:node.offsetHeight}])));g.positions=next;if(g.subPositions)for(const [id,p] of Object.entries(g.subPositions)){const parent=id.split(':')[0];if(old[parent]&&next[parent])g.subPositions[id]={x:Math.max(0,p.x+next[parent].x-old[parent].x),y:Math.max(0,p.y+next[parent].y-old[parent].y)};}delete a.textDraft;persist();s.graphNotice='';draw();action({dataset:{ag:'fit-canvas'}});root.querySelector('[data-ag="tidy-canvas"]')?.focus({preventScroll:true});const status=root.querySelector('.ag-canvas-live-status');if(status)status.textContent='Layout tidied. Undo restores your previous positions.';playTidyFeedback();break;}
    case 'edit-agent-name':s.nameEditing=true;draw();root.querySelector('#agAgentName')?.focus({preventScroll:true});break;
    case 'cancel-agent-name':s.nameEditing=false;s.publishError='';draw();root.querySelector('[data-ag="edit-agent-name"]')?.focus({preventScroll:true});break;
    case 'save-agent-name':{const input=root.querySelector('#agAgentName'),name=input?.value.trim();if(!name){s.publishError='Give this agent a name.';draw();root.querySelector('#agAgentName')?.focus({preventScroll:true});break;}a.name=name;s.nameEditing=false;s.publishError='';persist();draw();root.querySelector('[data-ag="edit-agent-name"]')?.focus({preventScroll:true});break;}
    case 'social-keywords':{const d=settingsDraft(a);d.config.keywords=[...new Set(String(d.config.socialQuery||'').toLowerCase().match(/[a-z][a-z-]{3,}/g)||[])].filter(w=>!['with','from','about','that','this','find','posts'].includes(w)).slice(0,10).join(', ');contactNotice='Keywords extracted locally from your query; no search or model call.';renderContact();break;}
    case 'criteria-mode':settingsDraft(a).criteriaMode=el.dataset.value;renderContact();break;
    case 'criteria-add':{const d=settingsDraft(a);d.config.rules=[...(d.config.rules||[]),{field:el.dataset.field,operator:el.dataset.kind==='number'?'Greater than':'Equals',value:''}];renderContact();break;}
    case 'http-import-query':{const d=settingsDraft(a);try{const url=new URL(d.config.url);d.config.query=JSON.stringify(Object.fromEntries(url.searchParams));delete d.mappingRows?.query;contactNotice='Query parameters copied from this URL. No request was made.';}catch{contactNotice='Enter a valid URL first.';}renderContact();break;}
    case 'plan-cancel':delete a.pendingPlan;persist();demoReply('Cancelled. Your workflow is unchanged.');break;
    case 'plan-apply':applyWorkflowPlan(a,a.pendingPlan);break;
    case 'show-triggers':s.library=true;draw();root.querySelector('[data-ag="choose-trigger"]')?.focus({preventScroll:true});break;
    case 'choose-trigger':{const value=el.dataset.value;if(!a.triggerPending||!triggerChoices.some(t=>t[0]===value))break;a.trigger=value;a.triggerConfig=triggerInitial(value);a.triggerPending=false;a.triggerConfigured=false;inspectorDrafts.delete(a.id+':trigger');s.selected=null;s.query='';s.library=true;s.graphNotice='';if(a.graph){const g=a.graph,kept=g.edges.filter(edge=>edge.from!=='trigger'),entries=a.steps.filter(step=>step.type!=='Note'&&!kept.some(edge=>edge.to===step.id));g.edges=[...kept,...entries.map(step=>({from:'trigger',port:'Next',to:step.id}))];g.positions.trigger??={x:0,y:0};}else a.graph=graphDefinition(a);delete a.textDraft;persist();draw();if(root.querySelector('#agCanvas'))action({dataset:{ag:'fit-canvas'}});root.querySelector('[data-ag="select-step"][data-id="trigger"]')?.focus({preventScroll:true});break;}
    case 'trigger-data':{const d=settingsDraft(a);d.showTriggerData=!d.showTriggerData;editorDataView='output';renderContact();break;}

    case 'graph-toggle':{if(a.graph?.enabled&&JSON.stringify(a.graph.edges)!==JSON.stringify(graphDefinition(a).edges)){s.graphNotice='Custom routing stays visible in Connections layout.';draw();break;}const visible=graphVisible(a),g=ensureGraph(a);g.enabled=!visible;a.graphWasOpened=true;s.graphLink=null;persist();draw();break;}
    case 'graph-source':s.graphLink={from:el.dataset.id,port:el.dataset.port};s.graphNotice=a.graph?.edges.some(edge=>edge.from===el.dataset.id&&edge.port===el.dataset.port)?'Choose another step to add a parallel path. Existing paths stay connected.':'Choose a destination step. Escape cancels.';draw();root.querySelector('.ag-graph-target')?.focus({preventScroll:true});break;
    case 'graph-target':if(s.graphLink){s.graphNotice=connectGraph(a,s.graphLink.from,s.graphLink.port,el.dataset.id);s.graphLink=null;draw();}break;
    case 'graph-remove-edge':ensureGraph(a).edges.splice(Number(el.dataset.index),1);delete a.textDraft;s.graphNotice='Connection removed. Reconnect the input to include the node.';persist();draw();break;
    case 'graph-insert':{const context={from:el.dataset.id,port:el.dataset.port};openStepPicker(el);s.graphInsert=context;break;}
    case 'contact-close':closeContactEditor();break;
    case 'editor-error-choice':settingsDraft(a).config.onError=el.dataset.value;contactNotice='';renderContact();root.querySelector('[data-ag="editor-error-choice"][data-value="'+el.dataset.value+'"]')?.focus({preventScroll:true});break;
    case 'editor-view-field':inspectedField=inspectedField===el.dataset.path?null:el.dataset.path;renderContact();root.querySelector('[data-ag="editor-view-field"][data-path="'+el.dataset.path+'"]')?.focus({preventScroll:true});break;
    case 'editor-copy-field':navigator.clipboard.writeText('{{ '+el.dataset.path+' }}').then(()=>{const status=root?.querySelector('#agContactStatus');if(status)status.textContent='Field reference copied';}).catch(()=>{const status=root?.querySelector('#agContactStatus');if(status)status.textContent='Copy unavailable. Select the field reference to copy it.';});break;
    case 'editor-copy-json':{const value=el.closest('.ag-contact-output')?contactOutputs.get(a.id+':'+s.selected)?.records.map(nestedFields)||[]:nestedFields(Object.assign({},...editorInput(a).slice().reverse().map(g=>g.fields)));navigator.clipboard.writeText(JSON.stringify(value,null,2)).then(()=>{const status=root?.querySelector('#agContactStatus');if(status)status.textContent='JSON copied';}).catch(()=>{const status=root?.querySelector('#agContactStatus');if(status)status.textContent='Copy unavailable. Select the JSON text to copy it.';});break;}
    case 'editor-map-menu':editorMapping=editorMapping===el.dataset.key?null:el.dataset.key;renderContact();revealEditorPanel(root.querySelector('.ag-editor-field-picker'));break;
    case 'editor-map-field':{const d=settingsDraft(a);d.config[el.dataset.key]='{{ '+el.dataset.path+' }}';editorMapping=null;renderContact();root.querySelector('[data-editor-field="'+el.dataset.key+'"]')?.focus({preventScroll:true});break;}
    case 'contact-discard':closeContactEditor(true);break;
    case 'contact-save':{if(!s.selected)break;const d=settingsDraft(a);if(Object.keys(settingsErrors(d)).length){refreshContactValidation();break;}const st=a.steps.find(x=>x.id===s.selected);if(st){Object.assign(st,{name:d.name.trim(),description:d.description,summaryFromConfig:true,config:JSON.parse(JSON.stringify(d.type==='Find contacts'?contactConfig(d):d.config))});d.config=JSON.parse(JSON.stringify(st.config));if(st.type==='Add to campaign'&&a.graph)for(const edge of a.graph.edges)if(edge.from===st.id&&edge.port==='Next')edge.port='Success';}else{a.trigger=d.trigger;a.triggerConfig={...d.config};a.triggerConfigured=true;delete a.triggerPending;}d.baseline=settingsSignature(d);delete a.textDraft;s.publishError='';persist();closeContactEditor();break;}
    case 'editor-add-rule':{const d=settingsDraft(a);d.config.rules=[...(d.config.rules||(d.trigger?[]:[{field:'account.country',operator:'Equals',value:''}])),{field:'',operator:'Equals',value:''}];renderContact();break;}
    case 'saved-status':s.savedStatus=el.dataset.value;draw();root.querySelector('[data-ag="saved-status"][data-value="'+s.savedStatus+'"]')?.focus();break;
    case 'saved-clear':s.savedStatus='All';s.savedQuery='';draw();root.querySelector('#agSavedQuery')?.focus();break;
    case 'rule-field-choice':{const d=settingsDraft(a);d.config.rules[Number(el.dataset.index)].field=el.dataset.value;s.dropdown=false;renderContact();root.querySelector('[data-rule="'+el.dataset.index+'"][data-part="field"]')?.focus({preventScroll:true});break;}
    case 'editor-remove-rule':{const d=settingsDraft(a);d.config.rules=(d.config.rules||[{field:'account.country',operator:'Equals',value:''}]).filter((_,i)=>i!==Number(el.dataset.index));renderContact();break;}
    case 'contact-tab':contactView=el.dataset.value;renderContact();root.querySelector('[data-ag="contact-tab"][data-value="'+contactView+'"]')?.focus({preventScroll:true});break;
    case 'editor-data':editorDataView=el.dataset.value;renderContact();root.querySelector('[data-ag="editor-data"][data-value="'+editorDataView+'"]')?.focus({preventScroll:true});break;
    case 'editor-expand':editorExpanded=!editorExpanded;renderContact();root.querySelector('[data-ag="editor-expand"]')?.focus({preventScroll:true});break;
    case 'contact-input':contactInputView=el.dataset.value;renderContact();root.querySelector('[data-ag="contact-input"][data-value="'+contactInputView+'"]')?.focus({preventScroll:true});break;
    case 'contact-output':contactOutputView=el.dataset.value;renderContact();root.querySelector('[data-ag="contact-output"][data-value="'+contactOutputView+'"]')?.focus({preventScroll:true});break;
    case 'contact-choice':{const d=settingsDraft(a),key=el.dataset.key,value=el.dataset.value,current=contactConfig(d)[key];d.config[key]=current.includes(value)?current.filter(v=>v!==value):[...current,value];contactNotice='';renderContact();root.querySelector('[data-ag="contact-choice"][data-key="'+key+'"][data-value="'+value+'"]')?.focus({preventScroll:true});break;}
    case 'contact-map':settingsDraft(a).config.location='{{ account.country }}';contactView='parameters';contactNotice='Account country mapped to Location';renderContact();root.querySelector('[data-contact-setting="location"]')?.focus({preventScroll:true});break;
    case 'ai-canvas-edit':{s.selected=el.dataset.id;contactView='parameters';editorDataView='input';s.dropdown=false;settingsDraft(a).aiAttachment=el.dataset.key==='fallback'?'model':el.dataset.key;draw();root.querySelector('[data-ag="contact-close"]')?.focus({preventScroll:true});break;}
    case 'ai-canvas-remove':{const draft=inspectorDrafts.get(a.id+':'+el.dataset.id);if(draft&&settingsDirty(draft)){s.selected=el.dataset.id;contactView='parameters';contactNotice='Save or discard your pending edits before removing this attachment.';draw();break;}s.aiDetach={id:el.dataset.id,key:el.dataset.key};draw();root.querySelector('[data-ag="ai-canvas-cancel"]')?.focus();break;}
    case 'ai-canvas-cancel':s.aiDetach=null;draw();break;
    case 'ai-canvas-confirm':{const {id,key}=s.aiDetach,st=a.steps.find(x=>x.id===id);st.config??={};st.config[key]=key==='model'?'Not attached':key==='memory'?'None':key==='fallback'?'Stop with error':false;if(a.graph?.subPositions)delete a.graph.subPositions[id+':'+key];inspectorDrafts.delete(a.id+':'+id);s.aiDetach=null;delete a.textDraft;persist();draw();break;}
    case 'connector-permissions':window.SproutsConnectors?.permissions(el.dataset.connector,()=>{renderContact();requestAnimationFrame(()=>document.querySelector('[data-ag="connector-choose"]')?.focus({preventScroll:true}));});break;
    case 'connector-choose':{const d=settingsDraft(a),key=el.dataset.key,kind=(d.type||d.trigger||'')+' '+key,provider=/slack/i.test(kind)?'slack':/sheet/i.test(kind)?'sheets':/hubspot/i.test(kind)?'hubspot':null;window.SproutsConnectors?.picker({label:'workflow',ids:provider?[provider]:null,onConnected:connection=>{d.config[key]=connection.id;renderContact();}});break;}
    case 'resource-toggle':{const d=settingsDraft(a);d.resourceKey=d.resourceKey===el.dataset.key?'':el.dataset.key;renderContact();revealEditorPanel(root.querySelector('.ag-resource-picker'));root.querySelector('[data-resource-search]')?.focus({preventScroll:true});break;}
    case 'resource-choice':case 'resource-remove':{const d=settingsDraft(a),key=el.dataset.key,value=el.dataset.value,values=String(d.config[key]||'').split(',').map(x=>x.trim()).filter(Boolean);if(el.dataset.ag==='resource-remove'||el.dataset.multi==='true')d.config[key]=(values.includes(value)?values.filter(x=>x!==value):[...values,value]).join(', ');else{d.config[key]=value;d.resourceKey='';}renderContact();root.querySelector('[data-editor-field="'+key+'"]')?.focus({preventScroll:true});break;}
    case 'mapping-add':case 'mapping-remove':{const d=settingsDraft(a),key=el.dataset.key,rows=mappingRows(d,key);if(el.dataset.ag==='mapping-add')rows.push({name:'',type:'Text',value:''});else rows.splice(Number(el.dataset.index),1);syncMapping(d,key);renderContact();root.querySelector('[data-map-key="'+key+'"][data-map-index="'+Math.max(0,rows.length-1)+'"]')?.focus({preventScroll:true});break;}
    case 'mapping-picker':{const d=settingsDraft(a),key=el.dataset.key+':'+el.dataset.index;d.mappingPick=!el.dataset.key||d.mappingPick===key?'':key;renderContact();revealEditorPanel(root.querySelector('.ag-mapping-choices'));break;}
    case 'mapping-value':{const d=settingsDraft(a),key=el.dataset.key,row=mappingRows(d,key)[Number(el.dataset.index)];row.value='{{ '+el.dataset.path+' }}';row.type='Text';syncMapping(d,key);d.mappingPick='';renderContact();root.querySelector('[data-map-key="'+key+'"][data-map-index="'+el.dataset.index+'"][data-map-part="value"]')?.focus({preventScroll:true});break;}
    case 'ai-attachment':settingsDraft(a).aiAttachment=el.dataset.key;renderContact();break;
    case 'ai-tool-open':{const d=settingsDraft(a);d.config[el.dataset.key]=true;d.aiAttachment=el.dataset.key;renderContact();break;}
    case 'ai-tool-remove':{const d=settingsDraft(a);d.config[el.dataset.key]=false;d.aiAttachment='tools';renderContact();break;}
    case 'ai-output-add':case 'ai-output-remove':case 'switch-add':case 'switch-remove':{const d=settingsDraft(a),output=el.dataset.ag.startsWith('ai-'),key=output?'outputs':'caseRules',rows=jsonRows(d.config[key]);if(el.dataset.ag.endsWith('add'))rows.push(output?{name:'field'+(rows.length+1),type:'Text',description:''}:{operator:'Equals',value:'',path:'Path '+(rows.length+1)});else rows.splice(Number(el.dataset.index),1);d.config[key]=JSON.stringify(rows);renderContact();break;}
    case 'contact-test':{
      const d=settingsDraft(a),key=a.id+':'+s.selected,id=s.selected;
      if(Object.keys(settingsErrors(d)).length||stepTestTimers.has(key)){refreshContactValidation();break;}
      const snapshot=JSON.parse(JSON.stringify(d));
      contactOutputs.set(key,{status:'running',signature:settingsSignature(snapshot),records:[]});
      editorDataView='output';if(d.trigger)d.showTriggerData=true;contactNotice='';renderContact();
      stepTestTimers.set(key,setTimeout(()=>{
        stepTestTimers.delete(key);
        const testRun=snapshot.type?sampleRun({...a,graph:undefined,trigger:'Manual start',triggerConfig:{},steps:[{id,name:snapshot.name,type:snapshot.type,config:snapshot.config}]}):snapshot.trigger==='Campaign reply'?sampleRun({...a,trigger:snapshot.trigger,triggerConfig:snapshot.config,steps:[]}):null;
        const result=snapshot.type==='Find contacts'?contactTest(snapshot):{status:testRun?.status==='Stopped'?'error':'success',signature:settingsSignature(snapshot),message:testRun?.stopReason||'Illustrative schema preview · no external actions performed.',records:testRun?[{'sample.status':testRun.status,'sample.detail':testRun.trace[0]?.[1],'sample.records':testRun.trace[0]?.[7]?.records||[]}]:[snapshot.trigger?triggerInputFields({...a,trigger:snapshot.trigger,triggerConfig:snapshot.config}):previewFields(snapshot)]};
        contactOutputs.set(key,result);if(agent()?.id===a.id&&s.selected===id)editorDataView='output';
        if(root&&agent()?.id===a.id&&s.selected===id){renderContact();}if(root&&agent()?.id===a.id)root.querySelector('[data-node="'+id+'"]')?.classList.remove('ag-processor-preview');
      },1800));
      break;
    }
    case 'schedule-preview':{const d=settingsDraft(a);contactNotice=schedulePreview(d.config);renderContact();break;}
    case 'saved-agents':s.view='saved';draw();break;
    case 'saved-run':{const target=agents.find(x=>x.id===el.dataset.id);if(!target?.runs?.some(run=>run.id===el.dataset.run))break;open(target);s.tab='runs';s.run=el.dataset.run;draw();break;}
    case 'home':s.view='home';draw();break;
    case 'library':s.view='library';s.templateQuery='';s.templateCategory='All';draw();break;
    case 'template-category':s.templateCategory=el.dataset.name;draw();root.querySelector(`[data-ag="template-category"][data-name="${s.templateCategory}"]`)?.focus({preventScroll:true});break;
    case 'template-clear':s.templateCategory='All';s.templateQuery='';draw();root.querySelector('#agTemplateQuery')?.focus({preventScroll:true});break;
    case 'create':{const p=root.querySelector('#agPrompt');if(!p?.value.trim()){p?.focus();return;}const prompt=p.value;create('',true);window.SproutsAgents.handlePrompt(prompt);window.SproutsAgents.onFocusSavant?.();break;}
    case 'blank':create('',true);break;
    case 'focus-savant':window.SproutsAgents.onFocusSavant?.();break;
    case 'voice':if(typeof startListening==='function')startListening();break;
    case 'upload-md':root.querySelector('#agMarkdownUpload')?.click();break;
    case 'manual':s.manual=true;s.library=true;s.selected='trigger';draw();break;
    case 'ai-example':requestWorkflowPlan(el.dataset.prompt);break;
    case 'ai-apply':requestWorkflowPlan(root.querySelector('#agAiPrompt')?.value||'');break;
    case 'ai-undo':if(s.aiUndo){
      if(s.aiUndoVersion&&s.aiUndoVersion!==definitionVersion(a)){demoReply('You’ve edited the workflow since that change. I kept your latest edits; tell me what you’d like to reverse.');break;}
      window.SproutsAgents.onCancelWork?.();Object.assign(a,JSON.parse(s.aiUndo));for(const key of ['triggerPending','triggerConfigured','graph'])if(a[key]===null)delete a[key];delete a.pendingPlan;s.aiUndo=null;s.aiUndoVersion=null;s.aiNotice='Undone. Your previous workflow is restored.';persist();draw();
    }break;
    case 'open':open(agents.find(x=>x.id===el.dataset.id));break;
    case 'suggested':{const index=Number(el.dataset.index),suggestion=suggestedAgents[index];if(!suggestion)break;const item=makeAgent(...suggestion);const steps=index<4?referenceSteps[index].filter(t=>t[0]!=='Savant').map(([name,description])=>makeStep(referenceStepNames[name]||name,description)):index===4?['Account criteria','Find contacts','Save account','Assign owner'].map(name=>makeStep(name)):['Look up','Enrich contact','Save contact'].map(name=>makeStep(name));item.steps=steps;if(index===0)configurePricing(item);else attachRunHistory(item,index===1?'committee':null);agents.unshift(item);persist();open(item);break;}
    case 'template':{const t=Object.values(templates).flat().find(t=>t[0]===el.dataset.name);const item=makeAgent(t[0],t[1]);configureTemplate(item);agents.unshift(item);persist();open(item);break;}
    case 'tab':s.tab=el.dataset.tab;s.run=null;s.dropdown=false;draw();break;
    case 'text-mode':s.textMode=el.dataset.mode;s.textError='';draw();root.querySelector(s.textMode==='edit'?'#agText':'[data-ag="text-mode"][data-mode="'+s.textMode+'"]')?.focus({preventScroll:true});break;
    case 'text-instructions':s.textPromptOpen=s.textMode==='instructions'?false:!s.textPromptOpen;if(s.textMode==='instructions')s.textMode='preview';draw();if(s.textPromptOpen)root.querySelector('#agInstructions')?.focus({preventScroll:true});break;
    case 'copy-skill':{const source=a.textDraft??textSource(a);if(typeof navigator!=='undefined'&&navigator.clipboard?.writeText)navigator.clipboard.writeText(source).then(()=>{s.textNotice='SKILL.md copied';draw();}).catch(()=>{s.textNotice='Copy unavailable in this browser';draw();});else{s.textNotice='Copy unavailable in this browser';draw();}break;}
    case 'open-runs':s.tab='runs';s.run=null;draw();break;
    case 'apply-instructions':{const prompt=(root.querySelector('#agInstructions')?.value||a.instructionDraft||'').trim();if(!prompt)return;a.instructionDraft=prompt;persist();s.tab='canvas';s.textMode='preview';s.textPromptOpen=false;s.selected=null;s.library=true;draw();window.SproutsAgents.onFocusSavant?.();window.SproutsAgents.handlePrompt(prompt);break;}
    case 'select-step':s.settingsNotice='';s.selected=el.dataset.id;{const d=settingsDraft(a);d.aiAttachment='';d.resourceKey='';d.mappingPick='';}s.insert=null;s.dropdown=false;contactView='parameters';editorDataView='input';editorExpanded=false;contactNotice='';draw();if(contactPilot())root.querySelector('[data-ag="contact-close"]')?.focus({preventScroll:true});break;
    case 'close-settings':s.selected=null;draw();break;
    case 'trigger-menu':s.dropdown=!s.dropdown;draw();break;
    case 'set-trigger':settingsDraft(a).trigger=el.dataset.name;s.dropdown=false;draw();break;
    case 'settings-menu':s.dropdown=s.dropdown===el.dataset.key?false:el.dataset.key;renderContact();if(s.dropdown?.startsWith?.('ruleField'))root.querySelector('#agFieldSearch')?.focus({preventScroll:true});break;
    case 'settings-choice':{const d=settingsDraft(a);if(el.dataset.key==='trigger'){d.triggerConfigs??={};d.triggerConfigs[d.trigger]={...d.config};d.trigger=el.dataset.value;d.config=d.triggerConfigs[d.trigger]||triggerInitial(d.trigger);}else if(el.dataset.key==='frequency'){d.scheduleModes??={};d.scheduleModes[d.config.frequency]={date:d.config.date,time:d.config.time,cron:d.config.cron,interval:d.config.interval,unit:d.config.unit};const next=el.dataset.value;Object.assign(d.config,d.scheduleModes[next]||(next==='Once'?{date:'',time:''}:next==='Cron'?{cron:'0 0 * * *'}:{}),{frequency:next});}else if(el.dataset.key.startsWith('ruleOperator')){const rows=d.config.rules||[{field:d.type==='Contact criteria'?'contact.department':'account.country',operator:'Equals',value:''}];rows[Number(el.dataset.key.replace('ruleOperator',''))].operator=el.dataset.value;d.config.rules=rows;}else d.config[el.dataset.key]=el.dataset.value;s.dropdown=false;contactNotice='';renderContact();(root.querySelector('[data-ag="settings-menu"][data-key="'+el.dataset.key+'"]')||root.querySelector('[data-ag="settings-choice"][data-key="'+el.dataset.key+'"][data-value="'+el.dataset.value+'"]'))?.focus({preventScroll:true});break;}
    case 'discard-settings':inspectorDrafts.delete(a.id+':'+s.selected);s.settingsNotice='';s.selected=null;s.dropdown=false;draw();break;
    case 'insert':openStepPicker(el);break;
    case 'close-picker':closeStepPicker(true);break;
case 'add-step':{if(a.triggerPending){s.library=true;s.aiNotice='Choose a trigger first.';draw();break;}const step={...makeStep(el.dataset.name),...(el.dataset.name==='Add to campaign'?{config:{portContract:'success-error'}}:{})},index=insertionIndex(),graphContext=s.graphInsert,hadGraph=!!a.graph;a.steps.splice(index,0,step);if(hadGraph){const g=ensureGraph(a),from=graphContext?.from||(index?a.steps[index-1].id:'trigger'),port=graphContext?.port||graphPorts(a.steps.find(st=>st.id===from))[0],edge=g.edges.find(e=>e.from===from&&e.port===port),p=graphPosition(a,from);g.positions[step.id]=graphContext?.position||{x:p.x+(graphContext?420:port==='False'?420:0),y:p.y+230};g.positions[step.id]=graphMovePosition(a,step.id,g.positions[step.id]);if(step.type!=='Note'){if(!graphContext)g.edges=g.edges.filter(e=>e!==edge);g.edges.push({from,port,to:step.id});if(edge&&!graphContext)g.edges.push({from:step.id,port:graphPorts(step)[0],to:edge.to});}}else if(['If / else','Switch','For each','Merge','AI step'].includes(step.type)){ensureGraph(a);a.graphWasOpened=true;}s.graphInsert=null;if(s.tab==='text')s.tab='canvas';closeStepPicker(false);s.selected=step.id;editorDataView='input';editorExpanded=false;contactView='parameters';s.insert=null;s.query='';delete a.textDraft;persist();draw();const node=root.querySelector('[data-node="'+step.id+'"]');node?.classList.add('ag-node-added');window.SproutsAgents.followBuild?.(step.id);(root.querySelector('[data-ag="contact-close"]')||root.querySelector('#agStepName'))?.focus({preventScroll:true});break;}
    case 'duplicate':{const index=a.steps.findIndex(st=>st.id===el.dataset.id);const step={...JSON.parse(JSON.stringify(a.steps[index])),id:uid()};a.steps.splice(index+1,0,step);if(a.graph){const p=graphPosition(a,el.dataset.id);a.graph.positions[step.id]={x:p.x+420,y:p.y};}s.selected=step.id;delete a.textDraft;persist();draw();break;}
    case 'delete-trigger':s.modal={id:'trigger'};draw();root.querySelector('[data-ag="cancel-modal"]')?.focus({preventScroll:true});break;
    case 'delete':s.modal={id:el.dataset.id};draw();root.querySelector('[data-ag="cancel-modal"]')?.focus({preventScroll:true});break;
    case 'cancel-modal':s.modal=null;draw();break;
    case 'confirm-delete':if(s.modal.ids?.length){const ids=new Set(s.modal.ids);if(a.graph){a.graph.edges=a.graph.edges.filter(e=>!ids.has(e.from)&&!ids.has(e.to));for(const id of ids){delete a.graph.positions[id];for(const key of Object.keys(a.graph.subPositions||{}))if(key.startsWith(id+':'))delete a.graph.subPositions[key];}}a.steps=a.steps.filter(st=>!ids.has(st.id));s.canvasSelected=[];s.selected=null;}else if(s.modal.id==='trigger'){ensureGraph(a).edges=a.graph.edges.filter(edge=>edge.from!=='trigger');a.trigger='';a.triggerConfig={};a.triggerPending=true;a.triggerConfigured=false;inspectorDrafts.delete(a.id+':trigger');s.selected=null;s.graphLink=null;}else{if(a.graph){a.graph.edges=a.graph.edges.filter(e=>e.from!==s.modal.id&&e.to!==s.modal.id);delete a.graph.positions[s.modal.id];for(const key of Object.keys(a.graph.subPositions||{}))if(key.startsWith(s.modal.id+':'))delete a.graph.subPositions[key];}a.steps=a.steps.filter(st=>st.id!==s.modal.id);if(s.selected===s.modal.id)s.selected='trigger';}s.modal=null;delete a.textDraft;persist();draw();break;
    case 'save-step':{const d=settingsDraft(a);if(Object.keys(settingsErrors(d)).length){d.details=true;draw();return;}const step=a.steps.find(st=>st.id===s.selected);if(step){const input=root.querySelector('#agStepName');if(!input.value.trim()){input.focus();return;}step.type=d.type;step.name=input.value.trim();step.description=root.querySelector('#agStepDescription').value.trim();step.config={...d.config};}else{if(d.trigger.startsWith('Schedule')&&!d.config.time){root.querySelector('[data-setting="time"]')?.focus();return;}a.trigger=d.trigger;a.triggerConfig={...d.config};a.triggerConfigured=true;delete a.triggerPending;}delete a.textDraft;inspectorDrafts.delete(a.id+':'+s.selected);persist();s.settingsNotice='';s.selected=null;s.dropdown=false;draw();break;}
    case 'edit-text':s.textEditing=true;s.textError='';draw();root.querySelector('#agText')?.focus({preventScroll:true});break;
    case 'discard-text':delete a.textDraft;s.textEditing=false;s.textError='';persist();draw();break;
    case 'save-text':if(saveText()){s.textEditing=false;draw();}break;
    case 'model':if(!saveText())return;a.model=el.dataset.name;delete a.textDraft;persist();draw();break;
    case 'teach':if(!saveText())return;a.guards.push('The account owner changed in the last 7 days.');delete a.textDraft;persist();draw();root.querySelector('.ag-text-history').open=true;break;
    case 'undo-run':a.undone=true;persist();draw();root.querySelector('.ag-text-history').open=true;break;
    case 'fit-canvas':{if(graphVisible(a)){const c=root.querySelector('#agCanvas'),size=graphSize(a),narrow=c.clientWidth<600,fitWidth=size.w-(narrow?60:0);s.zoom=Math.max(.25,Math.min(1,(c.clientWidth-(narrow?32:80))/fitWidth,(c.clientHeight-150)/size.h));s.x=s.zoom*(180-fitWidth/2);s.y=0;updateTransform();break;}const c=root.querySelector('#agCanvas'),nodes=[...root.querySelectorAll('.ag-node')];if(c&&nodes.length){const bottom=nodes[nodes.length-1].offsetTop+nodes[nodes.length-1].offsetHeight;s.zoom=Math.max(.4,Math.min(1,(c.clientHeight-176)/bottom,(c.clientWidth-96)/nodes[0].offsetWidth));s.x=0;s.y=0;updateTransform();}break;}
    case 'zoom-in':s.zoom=Math.min(2,s.zoom+.1);updateTransform();break;
    case 'zoom-out':s.zoom=Math.max(.25,s.zoom-.1);updateTransform();break;
    case 'publish':{if(!prepareTextCommit(a))return;const issue=publishIssue(a);if(issue){s.selected=issue.id;s.publish=false;s.publishError=issue.message;s.settingsNotice=issue.message;draw();return;}s.publishError='';s.settingsNotice='';s.publish=true;draw();break;}
    case 'publish-cancel':s.publish=false;draw();break;
    case 'publish-once':case 'publish-always':if(publishIssue(a)){s.publish=false;s.publishError=publishIssue(a).message;draw();break;}a.status='Live';a.allow=type==='publish-once'?'once':'always';s.publish=false;persist();draw();break;
    case 'pause':a.status='Paused';persist();draw();break;
    case 'test':if(a.triggerPending||a.triggerConfigured===false){s.publishError=a.triggerPending?'Choose a trigger before testing.':'Configure '+triggerLabel(a.trigger)+' before testing. You can keep adding nodes.';draw();root.querySelector('[data-ag="select-step"][data-id="trigger"]')?.focus({preventScroll:true});break;}if(a.demo){if(window.SproutsAgents.onPerform)window.SproutsAgents.onPerform(()=>demoTest(),'Checking the sample accounts…');else demoTest();break;}if(!prepareTextCommit(a))return;s.testing=true;draw();timer=setTimeout(()=>{const run=sampleRun(a);a.runs.unshift(run);persist();s.testing=false;s.view='builder';s.tab='runs';s.run=run.id;draw();},1200);break;
    case 'cancel-test':clearTimeout(timer);s.testing=false;draw();break;
    case 'back-builder':s.view='builder';draw();break;
    case 'approve-run':case 'reject-run':case 'timeout-run':{resolveApproval(a,a.runs.find(r=>r.id===el.dataset.id),type==='approve-run'?'approve':type==='reject-run'?'reject':'timeout');persist();draw();break;}
    case 'run-detail':{
      const nextId=el.dataset.id,currentId=s.run,motion=window.SproutsMotion;
      const focusRun=()=>root.querySelector('[data-ag="run-detail"][data-id="'+nextId+'"]')?.focus({preventScroll:true});
      const openRun=()=>{
        s.run=nextId;draw();
        const details=root.querySelector('.ag-run-expanded .ag-run-sheet');
        if(details&&motion?.collapse)motion.collapse(details,true);
        focusRun();
      };
      const closeCurrent=after=>{
        const details=root.querySelector('.ag-run-expanded .ag-run-sheet');
        s.run=null;
        if(details&&motion?.collapse){
          root.querySelector('.ag-run-history tr.is-open')?.classList.remove('is-open');
          root.querySelectorAll('[data-ag="run-detail"][data-id="'+currentId+'"]').forEach(control=>control.setAttribute('aria-expanded','false'));
          motion.collapse(details,false,{onFinish:()=>{draw();after?.();}});
        }else{draw();after?.();}
      };
      if(currentId===nextId)closeCurrent(()=>focusRun());
      else if(currentId)closeCurrent(openRun);
      else openRun();
      break;
    }
    case 'all-runs':s.run=null;draw();break;
    case 'show-node':{const index=a.steps.findIndex(st=>st.id===el.dataset.id);if(index<0)break;s.tab='canvas';s.selected=null;s.x=0;s.y=0;draw();const node=root.querySelector('[data-node="'+el.dataset.id+'"]');if(node){s.y=-node.offsetTop*s.zoom;updateTransform();node.classList.add('ag-run-located');}break;}
    case 'latest-run':s.view='builder';s.tab='runs';s.run=seededRuns(a)[0].id;draw();break;
    case 'view-accounts':if(typeof window.SproutsAgents.onViewAccounts==='function')window.SproutsAgents.onViewAccounts();else if(typeof navigate==='function')navigate('prospects');break;
  }}
  function bindCanvasEnhancements(opt){
    let marquee=null,mapDrag=null;
    const canvasReady=()=>s.view==='builder'&&s.tab==='canvas'&&!!agent();
    const panMap=e=>{const body=root.querySelector('.ag-minimap-body'),scene=body?.querySelector('.ag-minimap-scene'),canvas=root.querySelector('#agCanvas'),world=root.querySelector('.ag-graph-world');if(!scene||!canvas||!world)return;const rect=scene.getBoundingClientRect(),worldRect=world.getBoundingClientRect(),canvasRect=canvas.getBoundingClientRect(),mapWidth=Number(body.dataset.mapWidth),mapHeight=Number(body.dataset.mapHeight),viewWidth=mapWidth+MINIMAP_PADDING*2,viewHeight=mapHeight+MINIMAP_PADDING*2,scale=Math.min(rect.width/viewWidth,rect.height/viewHeight);if(!(scale>0))return;const insetX=(rect.width-viewWidth*scale)/2,insetY=(rect.height-viewHeight*scale)/2,x=Math.max(0,Math.min(mapWidth,(e.clientX-rect.left-insetX)/scale-MINIMAP_PADDING)),y=Math.max(0,Math.min(mapHeight,(e.clientY-rect.top-insetY)/scale-MINIMAP_PADDING));s.x+=canvasRect.left+canvasRect.width/2-(worldRect.left+x*s.zoom);s.y+=canvasRect.top+canvasRect.height/2-(worldRect.top+y*s.zoom);updateTransform();};
    root.addEventListener('click',e=>{if(!canvasReady()||!e.shiftKey||!e.target.closest('#agCanvas'))return;const card=e.target.closest('.ag-graph-node[data-node]');if(!card||card.dataset.node==='trigger'||e.target.closest('.ag-graph-source,.ag-graph-target,.ag-graph-output,.ag-node-actions'))return;e.preventDefault();e.stopImmediatePropagation();const ids=new Set(selectedCanvasSteps(agent()));ids.has(card.dataset.node)?ids.delete(card.dataset.node):ids.add(card.dataset.node);setCanvasSelection([...ids]);},{...opt,capture:true});
    root.addEventListener('pointerdown',e=>{if(!canvasReady()||e.button!==0||space)return;const map=e.target.closest('.ag-minimap-body');if(map){e.preventDefault();mapDrag={pointerId:e.pointerId};map.setPointerCapture?.(e.pointerId);panMap(e);return;}const canvas=e.target.closest('#agCanvas');if(!canvas||e.target.closest('[data-ai-ui],.ag-graph-node,.ag-ai-subnode,#agStepPicker'))return;marquee={pointerId:e.pointerId,x:e.clientX,y:e.clientY,moved:false,canvas};canvas.focus({preventScroll:true});},{...opt,capture:true});
    window.addEventListener?.('pointermove',e=>{if(mapDrag&&e.pointerId===mapDrag.pointerId){panMap(e);return;}if(!marquee||e.pointerId!==marquee.pointerId)return;if(Math.hypot(e.clientX-marquee.x,e.clientY-marquee.y)>5)marquee.moved=true;if(!marquee.moved)return;let box=marquee.canvas.querySelector('.ag-selection-marquee');if(!box){box=document.createElement('div');box.className='ag-selection-marquee';box.setAttribute('aria-hidden','true');marquee.canvas.appendChild(box);}const rect=marquee.canvas.getBoundingClientRect();box.style.left=Math.max(0,Math.min(e.clientX,marquee.x)-rect.left)+'px';box.style.top=Math.max(0,Math.min(e.clientY,marquee.y)-rect.top)+'px';box.style.width=Math.abs(e.clientX-marquee.x)+'px';box.style.height=Math.abs(e.clientY-marquee.y)+'px';},{...opt,capture:true});
    window.addEventListener?.('pointerup',e=>{if(mapDrag&&e.pointerId===mapDrag.pointerId){mapDrag=null;return;}if(!marquee||e.pointerId!==marquee.pointerId)return;const m=marquee;marquee=null;m.canvas.querySelector('.ag-selection-marquee')?.remove();if(!m.moved){if(selectedCanvasSteps(agent()).length)setCanvasSelection([]);return;}const box={left:Math.min(m.x,e.clientX),right:Math.max(m.x,e.clientX),top:Math.min(m.y,e.clientY),bottom:Math.max(m.y,e.clientY)};const ids=[...m.canvas.querySelectorAll('.ag-graph-node[data-node]')].filter(node=>node.dataset.node!=='trigger').filter(node=>{const r=node.getBoundingClientRect();return r.left<box.right&&r.right>box.left&&r.top<box.bottom&&r.bottom>box.top;}).map(node=>node.dataset.node);setCanvasSelection(e.shiftKey?[...selectedCanvasSteps(agent()),...ids]:ids);},{...opt,capture:true});
    window.addEventListener?.('pointercancel',()=>{marquee?.canvas.querySelector('.ag-selection-marquee')?.remove();marquee=null;mapDrag=null;},opt);
    root.addEventListener('keydown',e=>{if(!canvasReady()||!e.target.closest('#agCanvas')||e.target.closest('input,textarea,select,[contenteditable="true"],[role="dialog"]'))return;const command=e.metaKey||e.ctrlKey,key=e.key.toLowerCase();if(command&&['a','c','v','z'].includes(key)){e.preventDefault();e.stopImmediatePropagation();if(key==='a')setCanvasSelection(agent().steps.map(step=>step.id));else if(key==='c')copyCanvasSelection(agent());else if(key==='v')pasteCanvasSelection(agent());else restoreCanvasHistory(e.shiftKey?'redo':'undo');return;}if(!command&&e.key==='Escape'&&selectedCanvasSteps(agent()).length&&!s.graphLink&&!s.modal){e.preventDefault();e.stopImmediatePropagation();setCanvasSelection([]);return;}if(!command&&['Delete','Backspace'].includes(e.key)&&selectedCanvasSteps(agent()).length){e.preventDefault();e.stopImmediatePropagation();action({dataset:{ag:'canvas-delete'}});return;}if(e.target.closest('.ag-minimap-body')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const amount=40;s.x+=e.key==='ArrowLeft'?amount:e.key==='ArrowRight'?-amount:0;s.y+=e.key==='ArrowUp'?amount:e.key==='ArrowDown'?-amount:0;updateTransform();}},{...opt,capture:true});
  }
function bindMapping(opt){
    root.addEventListener('dragstart',e=>{const row=e.target.closest('.ag-schema-row[data-path]');if(!row)return;e.dataTransfer.setData('application/x-sprouts-field',row.dataset.path);e.dataTransfer.setData('text/plain','{{ '+row.dataset.path+' }}');e.dataTransfer.effectAllowed='copy';},opt);
    const target=e=>e.target.closest('.ag-contact-config input:not([type=number]):not([type=checkbox]),.ag-contact-config textarea');
    root.addEventListener('dragover',e=>{if(target(e)&&Array.from(e.dataTransfer.types).includes('application/x-sprouts-field')){e.preventDefault();e.dataTransfer.dropEffect='copy';}},opt);
    root.addEventListener('drop',e=>{const input=target(e),path=e.dataTransfer.getData('application/x-sprouts-field');if(!input||input.disabled||!editorInput(agent()).some(g=>Object.hasOwn(g.fields,path)))return;e.preventDefault();const value=input.dataset.part==='field'?path:'{{ '+path+' }}';input.focus();if(input.dataset.part==='field')input.value=value;else input.setRangeText(value,input.selectionStart??input.value.length,input.selectionEnd??input.value.length,'end');input.dispatchEvent(new Event('input',{bubbles:true}));contactNotice='Mapped '+path;refreshContactValidation();},opt);
  }
  function bind(){abort?.abort();abort=new AbortController();const opt={signal:abort.signal};const scrollbarTimers=new WeakMap();root.addEventListener('scroll',e=>{const pane=e.target;if(!(pane instanceof HTMLElement)||!pane.closest('.ag-root'))return;pane.classList.add('ag-is-scrolling');clearTimeout(scrollbarTimers.get(pane));scrollbarTimers.set(pane,setTimeout(()=>pane.classList.remove('ag-is-scrolling'),850));},{...opt,capture:true});bindMapping(opt);bindCanvasHover(opt);bindGraph(opt);bindCanvasEnhancements(opt);root.addEventListener('scroll',e=>{if(s.dropdown&&e.target.classList?.contains('ag-contact-pane'))positionEditorDropdown();},{...opt,capture:true});document.addEventListener('pointerdown',e=>{if(root?.querySelector('#agStepPicker')&&!e.target.closest('#agStepPicker')&&!e.target.closest('[data-ag="insert"]'))closeStepPicker(false);},opt);let narrow=window.innerWidth<1000;window.addEventListener?.('resize',()=>{closeStepPicker(false);const next=window.innerWidth<1000;if(next&&!narrow&&s.library){s.library=true;draw();}narrow=next;if(next&&s.minimapOpen){s.minimapOpen=false;draw();}else syncCanvasChrome();},opt);root.addEventListener('click',e=>{if(e.target.classList.contains('ag-contact-backdrop')){closeContactEditor();return;}const el=e.target.closest('[data-ag]');if(el){e.preventDefault();action(el);}else if(s.dropdown&&!e.target.closest('.ag-select-wrap')){s.dropdown=false;if(s.selected)renderContact();else draw();}},opt);root.addEventListener('change',async e=>{if(e.target.id!=='agMarkdownUpload')return;const file=e.target.files?.[0],a=agent();if(!file||!a)return;if(!/\.md$/i.test(file.name)){s.uploadError='Choose a .md file.';s.uploadedMdName='';draw();return;}if(file.size>1024*1024){s.uploadError='Choose a Markdown file under 1 MB.';s.uploadedMdName='';draw();return;}try{const content=await file.text();if(!content.trim()){s.uploadError='This Markdown file is empty.';s.uploadedMdName='';draw();return;}if(/^---\s*\n/.test(content)&&/\n## Steps\n/.test(content)){a.textDraft=content;s.textMode='edit';}else{a.instructionDraft=content;s.textMode='instructions';}s.uploadedMdName=file.name;s.uploadError='';persist();draw();root.querySelector(s.textMode==='edit'?'#agText':'#agInstructions')?.focus({preventScroll:true});}catch{s.uploadError='Could not read this file. Try another .md file.';s.uploadedMdName='';draw();}},opt);root.addEventListener('input',e=>{if(e.target.dataset.planAnswer&&agent()?.pendingPlan){agent().pendingPlan.answers[e.target.dataset.planAnswer]=e.target.value;persist();}if(e.target.id==='agSavedQuery'){s.savedQuery=e.target.value;root.querySelector('#agSavedCards').innerHTML=savedAgentCards();}if(e.target.id==='agFieldSearch'){const q=e.target.value.toLowerCase();const opts=[...root.querySelectorAll('.ag-field-choices [role="option"]')];opts.forEach(o=>o.hidden=!o.dataset.value.toLowerCase().includes(q));root.querySelector('.ag-field-no-match').hidden=opts.some(o=>!o.hidden);}if(e.target.id==='agPickerQuery'){s.query=e.target.value;root.querySelector('#agPickerResults').innerHTML=stepList();}if(e.target.id==='agStepQuery'){s.query=e.target.value;root.querySelector('#agStepList').innerHTML=stepList();}if(e.target.id==='agTemplateQuery'){s.templateQuery=e.target.value;root.querySelector('#agTemplateResults').innerHTML=templateResults();}if(e.target.id==='agInstructions'){agent().instructionDraft=e.target.value;persist();const apply=root.querySelector('[data-ag="apply-instructions"]');if(apply)apply.disabled=!e.target.value.trim();}if(e.target.id==='agText'){agent().textDraft=e.target.value;persist();const dirty=textDirty(agent()),save=root.querySelector('[data-ag="save-text"]'),label=root.querySelector('#agTextState');if(save)save.disabled=!dirty;if(label)label.textContent=dirty?'Unsaved changes':'No changes';}},opt);root.addEventListener('submit',e=>e.preventDefault(),opt);root.addEventListener('wheel',e=>{if(root.querySelector('#agStepPicker')&&!e.target.closest('#agStepPicker'))closeStepPicker(false);if(!e.target.closest('#agCanvas')||e.target.closest('[data-ai-ui]'))return;e.preventDefault();if(e.ctrlKey||e.metaKey){s.zoom=Math.max(.25,Math.min(2,s.zoom-e.deltaY*.002));}else{s.x-=e.deltaX;s.y-=e.deltaY;}updateTransform();},{...opt,passive:false});document.addEventListener('keydown',e=>{if(!root?.isConnected)return;if(e.key==='Escape'&&s.aiDetach){s.aiDetach=null;draw();return;}if(e.key==='Escape'&&s.graphLink){s.graphLink=null;s.graphNotice='Connection canceled.';draw();return;}if(e.key==='Escape'&&root.querySelector('.ag-contact-editor')){e.preventDefault();closeContactEditor();return;}if(e.key==='Escape'){s.modal=null;s.dropdown=false;if(s.testing){clearTimeout(timer);s.testing=false;}draw();}if(e.code==='Space'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!e.target.closest('button,summary,[role="dialog"]')){space=true;e.preventDefault();root.querySelector('#agCanvas')?.classList.add('space');}},opt);document.addEventListener('keyup',e=>{if(e.code==='Space'){space=false;root?.querySelector('#agCanvas')?.classList.remove('space');}},opt);root.addEventListener('pointerdown',e=>{const c=e.target.closest('#agCanvas');if(!c||e.target.closest('[data-ai-ui]')||(!space&&e.button!==1))return;e.preventDefault();drag={x:e.clientX,y:e.clientY,sx:s.x,sy:s.y};c.setPointerCapture(e.pointerId);c.classList.add('grabbing');},opt);root.addEventListener('pointermove',e=>{if(!drag)return;s.x=drag.sx+e.clientX-drag.x;s.y=drag.sy+e.clientY-drag.y;updateTransform();},opt);root.addEventListener('pointerup',()=>{drag=null;root.querySelector('#agCanvas')?.classList.remove('grabbing');},opt);}
  function keyboardAccess(){root.addEventListener('keydown',e=>{

    if(e.key==='Escape'&&s.graphLink){e.preventDefault();e.stopPropagation();const link=s.graphLink;s.graphLink=null;s.graphNotice='Connection canceled.';draw();[...root.querySelectorAll('[data-ag="graph-source"]')].find(port=>port.dataset.id===link.from&&port.dataset.port===link.port)?.focus({preventScroll:true});return;}
    if(e.key==='Escape'&&s.aiDetach){e.preventDefault();e.stopPropagation();s.aiDetach=null;draw();return;}
    const resourcePicker=e.target.closest?.('.ag-resource-picker');if(resourcePicker&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();const rows=[...resourcePicker.querySelectorAll('[data-ag="resource-choice"]')].filter(x=>!x.hidden),i=rows.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?rows.length-1:(i+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows[next]?.focus();return;}
    const contactDialog=root.querySelector('.ag-contact-editor');
    if(contactDialog){
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const d=settingsDraft(agent());if(d.resourceKey||d.mappingPick){const key=d.resourceKey;d.resourceKey='';d.mappingPick='';renderContact();root.querySelector('[data-ag="resource-toggle"][data-key="'+key+'"]')?.focus({preventScroll:true});return;}if(s.dropdown){const key=s.dropdown;s.dropdown=false;renderContact();root.querySelector('[data-ag="settings-menu"][data-key="'+key+'"]')?.focus({preventScroll:true});}else closeContactEditor();return;}
      if(e.key==='Tab'){const items=[...contactDialog.querySelectorAll('button,input,select,textarea,summary,[tabindex="0"]')].filter(x=>!x.disabled&&x.getClientRects().length);const index=items.indexOf(document.activeElement);if(e.shiftKey&&index<=0){e.preventDefault();items.at(-1)?.focus();}else if(!e.shiftKey&&(index===items.length-1||index<0)){e.preventDefault();items[0]?.focus();}return;}
      if(e.target.dataset.ag==='contact-tab'&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();contactView=e.key==='Home'?'parameters':e.key==='End'?'settings':contactView==='parameters'?'settings':'parameters';renderContact();root.querySelector('[data-ag="contact-tab"][data-value="'+contactView+'"]')?.focus();return;}
    }
    const tabGroup=e.target.closest?.('[role="tablist"]');if(tabGroup&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const tabs=[...tabGroup.querySelectorAll('[role="tab"]')],i=tabs.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;const chosen=tabs[next],signature={...chosen.dataset};action(chosen);[...root.querySelectorAll('[role="tab"]')].find(tab=>Object.entries(signature).every(([k,v])=>tab.dataset[k]===v))?.focus({preventScroll:true});return;}
    const picker=root.querySelector('#agStepPicker');
    if(picker&&e.key==='Escape'){e.preventDefault();e.stopPropagation();closeStepPicker(true);return;}
    if(picker&&e.target.closest('#agStepPicker')&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const choices=[...picker.querySelectorAll('.ag-catalog-item')].filter(b=>b.getClientRects().length);const i=choices.indexOf(document.activeElement);choices[(i+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length]?.focus();return;}
    if(picker&&e.key==='Tab'){const controls=[...picker.querySelectorAll('input,button,summary')].filter(b=>b.getClientRects().length);const i=controls.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();controls.at(-1)?.focus();}else if(!e.shiftKey&&i===controls.length-1){e.preventDefault();controls[0]?.focus();}}
    if(e.target.id==='agAgentName'&&['Enter','Escape'].includes(e.key)){e.preventDefault();e.stopPropagation();action({dataset:{ag:e.key==='Enter'?'save-agent-name':'cancel-agent-name'}});return;}
    if(e.target.id==='agAiPrompt'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();applyAi(e.target.value);return;}
    if(e.target.id==='agInstructions'&&e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&!e.isComposing){e.preventDefault();action({dataset:{ag:'apply-instructions'}});return;}
    if(e.target.id==='agPrompt'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(e.target.value.trim())action({dataset:{ag:'create'}});return;}
    const menu=[...root.querySelectorAll('.ag-dropdown')].find(el=>el.getClientRects().length&&!el.closest?.('details:not([open])')),dialog=root.querySelector('[role="dialog"]');
    if(e.key==='Escape'&&(menu||dialog)){e.preventDefault();e.stopPropagation();const wasMenu=!!menu,menuKey=s.dropdown;s.dropdown=false;s.modal=null;if(s.testing){clearTimeout(timer);s.testing=false;}draw();root.querySelector(wasMenu?'[data-ag="settings-menu"][data-key="'+menuKey+'"]':'[data-ag="delete"]')?.focus();return;}
    if(menu&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const options=[...menu.querySelectorAll('button:not([hidden])')];let index=options.indexOf(document.activeElement);index=e.key==='Home'?0:e.key==='End'?options.length-1:(index+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;options[index]?.focus();}
    if(dialog&&e.key==='Tab'){const items=[...dialog.querySelectorAll('button,input,textarea,[tabindex="0"]')].filter(x=>!x.disabled);if(!items.length)return;const index=items.indexOf(document.activeElement);if(e.shiftKey&&index<=0){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&(index===items.length-1||index<0)){e.preventDefault();items[0].focus();}}
    if(e.target.id==='agText'&&e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();if(saveText())draw();}
  },{signal:abort.signal});}
window.SproutsAgents={connectorUses(id){return agents.flatMap(a=>a.steps.filter(st=>Object.entries(st.config||{}).some(([k,v])=>(k==='connection'||k.endsWith('Connection'))&&v===id)).map(st=>({name:a.name+' · '+st.name,type:'Workflow',action:/Post to Slack|Update Google Sheet/.test(st.type)?'write':'read'})));},beginCanvasWork,endCanvasWork,cancelCanvasWork,getViewState(){return Object.fromEntries(["view","id","tab","zoom","x","y","run","library","query","templateQuery","templateCategory"].map(key=>[key,s[key]]));},restoreViewState(saved){if(!saved||!["home","builder"].includes(saved.view))return;if(saved.view==="builder"&&!agents.some(a=>a.id===saved.id))return;for(const key of ["view","id","zoom","x","y","run","library","query","templateQuery","templateCategory"])if(saved[key]!==undefined)s[key]=saved[key];s.tab=["canvas","text","runs"].includes(saved.tab)?saved.tab:"canvas";s.library=true;s.selected=null;s.canvasSelected=[];s.minimapOpen=window.innerWidth>=1000;s.modal=null;s.testing=false;},render(target){root=typeof target==='string'?document.querySelector(target):target||document.getElementById('content');if(!root)return;bind();keyboardAccess();draw();if(s.view==='builder'&&!agent()?.triggerPending&&root.querySelector('#agCanvas')?.clientWidth<600)action({dataset:{ag:'fit-canvas'}});},resetView(){cancelCanvasWork();s.aiNotice='';s.aiUndo=null;s.view='home';s.canvasSelected=[];s.publish=false;s.modal=null;draw();},destroy(){cancelCanvasWork();abort?.abort();clearTimeout(timer);clearTimeout(tidyFeedbackTimer);tidyFeedbackTimer=null;if(tidyAudioContext&&tidyAudioContext.state!=='closed')void tidyAudioContext.close().catch(()=>{});tidyAudioContext=null;for(const [key,t] of stepTestTimers){clearTimeout(t);contactOutputs.delete(key);}stepTestTimers.clear();s.testing=false;root=null;drag=null;space=false;window.SproutsAgents.onLeave?.();},handlePrompt(prompt){
  prompt=String(prompt).trim();if(!prompt)return false;
  s.savantSubmitting=true;if(s.view!=='builder')create('',true);s.savantSubmitting=false;
  const a=agent(),pending=a.pendingPlan;window.SproutsAgents.onUser?.(prompt);s.aiNotice='';
  if(/^(?:cancel|stop|never mind|nevermind)$/i.test(prompt)){window.SproutsAgents.cancelRequest();return true;}
  const newRequest=/^(?:add|include|remove|delete|build|create|start over|instead|only|change|update|test|run|explain)\b/i.test(prompt);
  if(pending&&!newRequest&&(pending.questions.length||/^(?:continue|yes|go ahead)$/i.test(prompt))){performWorkflowReply(a,pending,prompt);return true;}
  const version=definitionVersion(a);
  const work=()=>{if(agent()?.id!==a.id)return;if(definitionVersion(a)!==version){demoReply('The workflow changed while I was preparing this edit. Send the request again to use the latest version.');return;}s.savantSubmitting=true;try{requestWorkflowPlan(prompt);}finally{s.savantSubmitting=false;}};
  if(window.SproutsAgents.onPerform)window.SproutsAgents.onPerform(work,/^(?:test|run)\b/i.test(prompt)&&!a.triggerPending&&!a.pendingPlan?'Checking the sample accounts…':'Updating your workflow…');else work();return true;
},cancelRequest(){window.SproutsAgents.onCancelWork?.();const a=agent();if(a)delete a.pendingPlan;persist();demoReply('Stopped. Your workflow is unchanged.');},undoAi(){action({dataset:{ag:'ai-undo'}});},onPerform:null,onCancelWork:null,onQuestion:null,onContext:null,onUser:null,onLeave:null,onFocusSavant:null,onViewAccounts:null};
window.SproutsAgents.pendingStep=step=>node(agent(),step,agent().steps.length);
window.SproutsAgents.followBuild=(id)=>{const canvas=root?.querySelector('#agCanvas'),world=root?.querySelector('#agWorld'),nodes=root?.querySelectorAll('.ag-node'),target=(id?root?.querySelector('[data-node="'+id+'"]'):root?.querySelector('.ag-building-node'))||nodes?.[nodes.length-1];if(!canvas||!world||!target)return;const bounds=canvas.getBoundingClientRect(),rect=target.getBoundingClientRect(),overflow=rect.bottom-bounds.bottom+96;const delta=overflow>0?-overflow:rect.top<bounds.top+144?bounds.top+144-rect.top:0;if(delta){const from=world.style.transform;s.y+=delta;updateTransform();if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){world.getAnimations?.().forEach(animation=>animation.cancel());world.animate?.([{transform:from},{transform:world.style.transform}],{duration:360,easing:'cubic-bezier(.16,1,.3,1)'});}}};
})();
