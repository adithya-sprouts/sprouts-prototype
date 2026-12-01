/* CC-01 · Shared Prospects / Account Intelligence signal composer. Local illustrative results; no research API or charges. */
(()=>{
  const models=[['Sprouts Research',3],['GPT-6 Luna',3],['GPT-5 Mini',1],['Claude 4.5 Sonnet',7],['Claude 4.5 Opus',12],['Gemini 2.5 Pro',5],['GPT-5.2 Chat',7],['Claude 4.6 Sonnet',7],['GPT 5.5',15],['GPT 5.4 mini',1]];
  // Source-captured prototype catalogue: 52 templates spanning all 20 ABM categories.
  const templates=[
  [
    "Losing Ground To Key Competitors",
    "Market Dynamics",
    "trend",
    "What competitive challenges is the account facing in its core markets or industries, including signs of market share decline, competitive pressure, and business impact?"
  ],
  [
    "Shifting focus to SMB",
    "Market Dynamics",
    "trend",
    "What initiatives and plans has the account taken for targeting small and medium-sized businesses (SMBs), including tailored products, pricing models, or marketing strategies aimed at expanding SMB adoption?"
  ],
  [
    "Global market presence expansion",
    "Market Dynamics",
    "trend",
    "What efforts has the account taken to expand into global markets, including new regions or countries targeted, strategic reasons, and relevant investments?"
  ],
  [
    "Entry into new markets and segments",
    "Market Dynamics",
    "trend",
    "Has the account recently entered new industry segments or markets, and what products, partnerships, or strategies are involved?"
  ],
  [
    "Expanding customer base",
    "Market Dynamics",
    "trend",
    "What efforts and initiatives has the account taken to expand its customer base, including customer acquisition strategies, new market segments, major client wins, partnerships, and pricing or product changes aimed at attracting more customers?"
  ],
  [
    "Declining market share and competitiveness",
    "Market Dynamics",
    "trend",
    "Has the account experienced a decline in market share, and what is the reported impact on its revenue?"
  ],
  [
    "Challenges in market expansion",
    "Market Dynamics",
    "trend",
    "What challenges is the account facing in its new market expansion, specifically regulatory barriers, supply chain constraints, and competitive pressures, and what strategies is it employing to mitigate their impact on growth and revenue?"
  ],
  [
    "Adapting to changing competitive landscape",
    "Market Dynamics",
    "trend",
    "How is the account strategically responding to competitive landscape changes, specifically regarding innovation, pricing adjustments, or market repositioning?"
  ],
  [
    "Competitive pricing strategies",
    "Market Dynamics",
    "trend",
    "How is the account implementing competitive pricing strategies, including key pricing models, discount structures, and promotional tactics?"
  ],
  [
    "Strategic acquisitions for growth",
    "Market Dynamics",
    "trend",
    "What were the account's recent acquisitions, including key targets, deal structures, their impact on market expansion and competitive positioning, and how do these align with industry trends and competitor acquisition strategies?"
  ],
  [
    "Competition from innovative startups",
    "Market Dynamics",
    "trend",
    "How is the account responding to competitive threats from emerging startups, including their disruptive business models, technologies, and strategies, as well as adapting to changes in customer preferences and broader industry dynamics?"
  ],
  [
    "Operating in declining industries",
    "Market Dynamics",
    "trend",
    "What strategies is the account implementing to adapt, diversify, or exit in response to a declining industry, market trends, demand shifts, and external pressures?"
  ],
  [
    "Upscaling focus to enterprise clients",
    "Market Dynamics",
    "trend",
    "What are the account's key strategies, product modifications, and service enhancements for its shift towards enterprise clients, and what are the impacts on revenue growth, market positioning, enterprise adoption challenges, and competitive dynamics?"
  ],
  [
    "Delayed response to emerging market trends",
    "Market Dynamics",
    "trend",
    "What corrective strategies or initiatives has the account implemented to address its lag in adapting to emerging market trends?"
  ],
  [
    "Changes in Board of Directors Composition",
    "Leadership Challenges",
    "users",
    "Has the account announced any recent changes in its board of directors, including new appointments, resignations, or role transitions, and what are their potential strategic implications?"
  ],
  [
    "Appointment of New Executive Leadership",
    "Leadership Challenges",
    "users",
    "Has the account recently appointed new executive leaders (CEO, CFO, CHRO, CISO, CSO, CTO, or General Counsel) and what are the potential strategic impacts of these changes?"
  ],
  [
    "Inadequate change management processes",
    "Leadership Challenges",
    "users",
    "What are the account's challenges in change management, specifically regarding leadership, employee resistance, and structural inefficiencies, and how do these impact its operations, innovation, and growth? What strategies is the account employing to improve change implementation?"
  ],
  [
    "Ineffective knowledge management systems",
    "Leadership Challenges",
    "users",
    "What are the account's challenges in managing and utilizing knowledge effectively, including gaps in information sharing, collaboration, and data accessibility, and what is the impact on productivity, innovation, and decision-making?"
  ],
  [
    "Inefficient internal communication channels",
    "Leadership Challenges",
    "users",
    "What are the account's challenges in internal communication, specifically regarding unclear messaging, fragmented channels, or slow information flow, and what are their impact on productivity, collaboration, and decision-making?"
  ],
  [
    "Insufficient cross-functional collaboration",
    "Leadership Challenges",
    "users",
    "What are the account's challenges in cross-functional collaboration, including communication breakdowns, departmental silos, and misaligned objectives, and what is their impact on efficiency, innovation, and project execution, as well as any initiatives to enhance interdepartmental teamwork?"
  ],
  [
    "Delayed decision-making processes",
    "Leadership Challenges",
    "users",
    "What are the account's challenges in making timely decisions, including factors like bureaucratic inefficiencies, lack of data, or leadership bottlenecks, and what is their impact on operations, competitiveness, and innovation, along with any efforts to streamline these processes?"
  ],
  [
    "Challenges Meeting Industry-Specific Regulations",
    "Compliance Risks",
    "lock",
    "What challenges is the account facing in meeting industry-specific regulations or achieving required certifications, and how are these issues being addressed?"
  ],
  [
    "Regulatory/Compliance Challenges",
    "Compliance Risks",
    "lock",
    "Has the account achieved new security certifications or compliance standards, such as ISO 27001, SOC 2, HIPAA, GDPR, or industry-specific regulatory approvals?"
  ],
  [
    "Auditor concerns over internal financial reporting controls",
    "Compliance Risks",
    "lock",
    "Has the account faced auditor concerns regarding its internal financial reporting controls?"
  ],
  [
    "Data protection regulation violations",
    "Compliance Risks",
    "lock",
    "Has the account faced any data protection regulation violations, breaches, or legal actions recently?"
  ],
  [
    "Rising regulatory compliance and reporting costs",
    "Compliance Risks",
    "lock",
    "Is the account struggling with increasing compliance costs?"
  ],
  [
    "Intellectual property infringement claims",
    "Compliance Risks",
    "lock",
    "Has the account faced intellectual property infringement claims, legal disputes, or allegations?"
  ],
  [
    "Prospect's Success Stories",
    "Company Highlights",
    "building",
    "Has the account published any recent case studies, press releases, or news articles highlighting success stories with specific customers, industries, or use cases?"
  ],
  [
    "Notable Customer Base",
    "Company Highlights",
    "building",
    "Identify and analyze prominent customers or partners associated with the account, particularly highlighting well-known brands or significant partnerships in their portfolio."
  ],
  [
    "Key Competitors Analysis",
    "Company Highlights",
    "building",
    "What is the account's stated competitive strategy or key competitors?"
  ],
  [
    "Investor Partnerships",
    "Company Highlights",
    "building",
    "Has the account engaged in investor partnerships, major funding rounds, or significant investments, highlighting key financial backers and strategic funding moves?"
  ],
  [
    "Competitor News Updates",
    "Competitor News",
    "trend",
    "What recent developments or news articles indicate product launches, partnerships, or significant market strategy changes by the account's key competitors?"
  ],
  [
    "Competitor earnings call highlights",
    "Competitor News",
    "trend",
    "What key insights, strategic priorities, financial performance, and market outlook have the account's competitors shared in their recent earnings calls, and how might these impact the competitive landscape?"
  ],
  [
    "Competitor is existing customer",
    "Competitor News",
    "trend",
    "Has the account listed any direct competitors as existing customers, and what are the strategic implications?"
  ],
  [
    "Leveraging competitor's pain points",
    "Competitor News",
    "trend",
    "What strategic moves or initiatives has the account undertaken to exploit competitor weaknesses?"
  ],
  [
    "GitHub activity insights",
    "Competitor News",
    "trend",
    "How has the account's GitHub activity evolved in terms of repository contributions, commit frequency, and project engagement?"
  ],
  [
    "Competitor website changes",
    "Competitor News",
    "trend",
    "Has the account made recent updates to its website regarding product offerings, pricing, design layout, user experience, or messaging, indicating strategic shifts, new feature rollouts, or repositioning efforts?"
  ],
  [
    "Mergers and Acquisitions",
    "News",
    "text",
    "Identify the account's recent mergers or acquisitions, along with any press releases or reports discussing their strategic rationale and implications."
  ],
  [
    "Managing unfavorable customer feedback",
    "Customer Challenges",
    "users",
    "What unfavorable customer feedback, negative reviews, or public complaints has the account received, and what steps is it taking to address these issues, including response strategies, product or service improvements, or reputation management initiatives?"
  ],
  [
    "Unauthorized access incidents",
    "Security Risks",
    "lock",
    "Has the account experienced any unauthorized access to its sensitive data, such as cybersecurity breaches, insider threats, or external hacking attempts, and what were the details, including data compromised, regulatory implications, and implemented security measures?"
  ],
  [
    "IT operational efficiency challenges",
    "Digital Challenges",
    "code",
    "What challenges are impacting the account's IT operational efficiency, such as system performance issues, infrastructure constraints, process bottlenecks, and inefficient resource allocation, and what initiatives is the account undertaking to optimize IT operations and boost overall productivity?"
  ],
  [
    "Share buyback initiatives",
    "Financial Indicators",
    "dollar",
    "What are the recent announcements, reports, or analyses on the account's share buyback initiatives, including objectives, financial impact, investor sentiment, market reactions, trends in repurchase programs, and strategic implications?"
  ],
  [
    "Steep decline in profitability",
    "Financial Intelligence",
    "dollar",
    "Has the account's recent financial reports, earnings calls, or market analyses highlighted a significant decline in profitability, including factors such as rising costs, declining revenues, margin compression, and competitive pressures?"
  ],
  [
    "Difficulty scaling sales operations",
    "Sales & Marketing",
    "tag",
    "What challenges is the account facing in scaling its sales operations, including operational bottlenecks, resource constraints, and sales process optimization issues, and what strategic initiatives are in place to improve scalability?"
  ],
  [
    "Remote work transition challenges",
    "Talent Management",
    "users",
    "What organizational challenges is the account facing in its transition to remote work, including technology gaps, employee productivity concerns, communication breakdowns, and management adaptation issues, and what strategies are being implemented to address these?"
  ],
  [
    "Misaligned corporate culture across locations",
    "Operations Management",
    "settings",
    "Are there reports or analyses on cultural misalignment across the account's locations, including inconsistencies in corporate values, leadership, and workplace dynamics, and its impact on employee engagement and productivity, along with initiatives to improve cohesion and alignment?"
  ],
  [
    "Key patent awards for groundbreaking technologies",
    "Product Innovation",
    "tag",
    "What technological advancements, competitive advantages, market impact, and strategic positioning has the account gained from its recent patents?"
  ],
  [
    "Marketing efforts fall short",
    "Sales and marketing challenges",
    "trend",
    "What are the account's key marketing challenges, including issues with campaign effectiveness, targeting, customer engagement, or ROI, and what steps has it taken to address them?"
  ],
  [
    "Challenges in adopting circular economy practices",
    "Sustainability & CSR",
    "globe",
    "What difficulties is the account facing in implementing circular economy principles, such as resource efficiency, waste reduction, and sustainable supply chain management, and what strategies or initiatives has it undertaken to overcome these barriers, including regulatory constraints, high costs, or lack of infrastructure?"
  ],
  [
    "Emerging trends and forecasts",
    "Industry Research",
    "search",
    "What emerging market trends and technological advancements are influencing the account's strategic direction or product development?"
  ],
  [
    "Company's primary value proposition",
    "Value proposition",
    "target",
    "What is the account's primary value proposition, including its key benefits, competitive advantages, unique selling points, and how it communicates this value through messaging, branding, and market positioning?"
  ],
  [
    "Company description insights",
    "Social Media",
    "globe",
    "Analyze the account's official description and mission statement to identify key business activities, industry positioning, and value propositions, and evaluate how the account presents itself in public profiles, regulatory filings, and marketing materials."
  ]
];
  const formats=['Paragraph','Yes/No','Bullet points','Number','Custom format'];
  let host,draft,ctx,trigger,rows=[],view='configure',previewed=false,menu,removed,deleteKey,renderedView,suggestionOffset=0,selectedSignals=new Set(),renameKey=null,renameValue='',activeCategory='All Categories',onCreated=null;
  const countries=['Australia','Brazil','Canada','China','France','Germany','India','Ireland','Italy','Japan','Netherlands','New Zealand','Singapore','South Africa','Spain','Sweden','Switzerland','United Arab Emirates','United Kingdom','United States'];
  const E=v=>esc(String(v??'')),I=(n)=>ic(n,'ic sm');
  // Provider marks are content identities, shared by every research-model surface.
  function providerLogo(name){
    const provider=name.startsWith('Sprouts')?'sprouts':name.startsWith('Claude')?'claude':name.startsWith('Gemini')?'google':'openai';
    const asset={sprouts:'sprouts-logo.png',claude:'integrations/claude.png',google:'settings/providers/google.png',openai:'integrations/openai-black.svg'}[provider];
    return `<span class="es-provider-logo es-provider-${provider}" aria-hidden="true"><img src="assets/${asset}" alt="">${provider==='openai'?'<img class="es-provider-dark" src="assets/integrations/openai-white.svg" alt="">':''}</span>`;
  }
  // Lucide outline paths, matching the existing 2px/round-cap control anatomy.
  function researchIcon(kind){
    const paths={question:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6m-5.5 8.5L17 19"/><circle cx="11" cy="13" r="3.5"/>',credits:'<circle cx="12" cy="12" r="9"/><path d="m12 7 4 5-4 5-4-5Z"/>',future:'<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8M6 22H2m4 0h7M10 6h4m-4 4h4m-4 4h2m5 5h6m-3-3v6"/>',microphone:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',preferences:'<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 8h6"/>',categories:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'};
    return `<svg class="ic sm es-lucide" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[kind]}</svg>`;
  }
  // Let the shared .cbox own glyph size and color, not the menu's generic .ic rules.
  const checkboxMark=()=>ic('check','');
  const categoryAppearance={
    'Market Dynamics':['trend','orange'],
    'Leadership Challenges':['roleFlag','violet'],
    'Compliance Risks':['roleSeal','amber'],
    'Company Highlights':['building','blue'],
    'Competitor News':['target','pink'],
    'News':['bell','blue'],
    'Customer Challenges':['message','cyan'],
    'Security Risks':['lock','pink'],
    'Digital Challenges':['code','violet'],
    'Financial Indicators':['trend','orange'],
    'Financial Intelligence':['money','amber'],
    'Sales & Marketing':['target','blue'],
    'Talent Management':['users','violet'],
    'Operations Management':['settings','cyan'],
    'Product Innovation':['sparkle','amber'],
    'Sales and marketing challenges':['target','pink'],
    'Sustainability & CSR':['globe','cyan'],
    'Industry Research':['search','blue'],
    'Value proposition':['tag','violet'],
    'Social Media':['message','pink']
  };
  function categoryIcon(category){
    const [icon,tone]=categoryAppearance[category]||['folder','blue'];
    const glyph=category==='All Categories'?researchIcon('categories'):icon==='money'?(window.EnrichmentIcons?.definitions.revenue.svg||I('trend')):I(icon);
    return `<span class="ag-colored-glyph enrichment-icon es-category-icon" data-tone="${tone}" aria-hidden="true">${glyph}</span>`;
  }
  const noun=()=>ctx.entity==='contacts'?'contacts':'accounts';
  const options={model:models.map(x=>x[0]),region:['Global','North America','Europe','APAC','United States','United Kingdom','Netherlands','India','Japan'],window:['Past 1 month','Past 3 months','Past 6 months','Past 12 months','Anytime'],format:formats,scope:['Current results','Selected records','First records'],refresh:['Every 7 days','Every 15 days','Every 30 days','Every 60 days','Every 90 days']};
  const labels={model:'Research model',region:'Location',window:'Time range',format:'Response format',scope:'Records to enrich',refresh:'Refresh schedule'};
  const icons={model:'sparkle',region:'mappin',window:'clock',format:'text',scope:'users',refresh:'refresh'};
  function demoValue(d,index,record){if(index%3===2)return '';const company=record?.name||'Philips';const expansion=/expan|geograph|market presence|new (?:industry |industries |)?(?:markets|segments)|enter.*markets/i.test(d.prompt||d.name||'');const finding=expansion?`${company} is expanding hospital partnerships in India and Southeast Asia, with an emphasis on diagnostic imaging and connected care. The opportunity is broader access to regional hospital networks; execution depends on local service coverage and procurement timelines.`:`${company} faces competitive pressure from Siemens Healthineers and GE HealthCare in hospital imaging. Buyers are comparing equipment pricing, AI-assisted workflows and long-term service contracts. Longer procurement cycles could put pressure on new equipment orders and margins.`;return d.format==='Yes/No'?'Yes':d.format==='Number'?42:d.format==='Bullet points'?finding.split('. ').map(x=>'• '+x).join('\n'):d.format==='Custom format'?d.customFormat+'\n'+finding:finding;}
  function targets(d=draft,list=rows){if(d.selectedOnly)list=list.filter(r=>r.selected);return d.scope==='Selected records'?list.filter(r=>r.selected):d.scope==='First records'?list.slice(0,Math.max(0,Math.floor(Number(d.limit)||0))):list;}
  function credits(d=draft,list=rows){return targets(d,list).length*(models.find(m=>m[0]===d.model)?.[1]||3);}
  function validate(d=draft,list=rows,columns=ColumnStudio.columns){
    if(!d.name.trim())return 'Give your column a name.';
    if(!d.prompt.trim())return 'Write a research question or choose a template.';
    if(d.format==='Custom format'&&!d.customFormat.trim())return 'Describe your custom response format.';
    if(d.key&&d.type!==(d.format==='Number'?'Number':d.format==='Yes/No'?'Yes/No':'Long text'))return 'Create a new column to change its data type. Existing values must keep their original type.';
    if(d.scope==='First records'&&(!Number.isInteger(Number(d.limit))||Number(d.limit)<1))return 'Enter a whole number of records, starting at 1.';
    if(d.scope==='First records'&&Number(d.limit)>(d.selectedOnly?list.filter(r=>r.selected):list).length)return 'The count exceeds the available records.';
    if(!targets(d,list).length)return 'No records are available. Close and adjust the table filters or selection.';
    if(columns.some(c=>c.module===ctx.module&&c.entity===ctx.entity&&c.key!==d.key&&c.name.toLowerCase()===d.name.trim().toLowerCase()))return 'This column name already exists. Choose a different name.';
    return '';
  }
  function normalizeModel(name){return models.some(([model])=>model===name)?name:models[0][0];}
  function open(el,context,column){
    close(false);trigger=el;ctx={module:context?.module||'prospects',entity:context?.entity||'accounts'};rows=ColumnStudio.scopeRows(ctx);
    if(Array.isArray(context?.rowIds))rows=rows.filter(row=>context.rowIds.includes(row.id));
    onCreated=typeof context?.onCreated==='function'?context.onCreated:null;
    draft={...ctx,name:'',prompt:'',model:'Sprouts Research',region:'Global',locations:[],window:'Past 6 months',format:'Paragraph',customFormat:'',web:true,scope:'First records',selectedOnly:rows.some(r=>r.selected),limit:1,future:false,refresh:'Off',...column};
    draft.model=normalizeModel(draft.model);
    view='configure';previewed=false;deleteKey=null;renameKey=null;removed=null;activeCategory='All Categories';selectedSignals.clear();renderedView=null;suggestionOffset=0;draft.scope='First records';
    host=document.createElement('div');host.className='es-overlay';host.innerHTML='<div class="scrim" style="position:fixed"></div><section class="es-dialog" role="dialog" aria-modal="true" aria-labelledby="es-title"></section>';document.body.append(host);
    host.querySelector('.scrim').addEventListener('click',()=>close());
    document.getElementById('app')?.setAttribute('inert','');
    host.addEventListener('keydown',keyboard);render();
  }
  function close(restore=true){if(!host)return;closeMenu();host.remove();host=null;document.getElementById('app')?.removeAttribute('inert');if(restore)(trigger?.isConnected?trigger:document.querySelector('.table-add-overlay'))?.focus();}
  function keyboard(e){
    if(e.target.id==='es-rename'&&e.key==='Enter'){e.preventDefault();action('saveRename');return;}
    if(e.key==='Escape'&&renameKey){e.preventDefault();e.stopImmediatePropagation();action('cancelRename');return;}
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(menu)closeMenu(true);else if(view==='library'||view==='preview')action('backToQuery');else close();return;}
    if(e.key!=='Tab')return;
    const focusRoot=host;
    const items=[...focusRoot.querySelectorAll('button:not(:disabled),input,textarea,summary,[tabindex="0"]')].filter(x=>x.getClientRects().length),first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  const creditLabel=n=>n+' '+(n===1?'credit':'credits');
  function scopeSummary(){const n=(draft.selectedOnly?rows.filter(r=>r.selected):rows).length;return n+' '+(ctx.entity==='contacts'?(n===1?'contact':'contacts'):(n===1?'account':'accounts'))+(draft.selectedOnly?' selected':' in view');}
  function field(key,label,textarea=false){return `<label class="field es-field"><span class="lbl">${label}</span>${textarea?`<textarea id="es-${key}" data-field="${key}" rows="5" placeholder="Describe the structure you need…">${E(draft[key])}</textarea>`:`<input id="es-${key}" data-field="${key}" maxlength="80" value="${E(draft[key])}" placeholder="e.g. Market expansion">`}</label>`;}
  function render(focus,preserveScroll=false){
    if(!host)return;closeMenu();const existing=ColumnStudio.columns.filter(c=>c.module===ctx.module&&c.entity===ctx.entity&&c.mode==='ai'),subview=view==='library'||view==='preview';
    const previousScroll=preserveScroll?(host.querySelector('.es-content')?.scrollTop||0):0;
    const dialog=host.querySelector('.es-dialog');dialog.dataset.view=view;
    const title=view==='library'?'Template library':view==='preview'?'Research preview':view==='review'?'Signal settings':'Signals';
    const subtitle=view==='library'?'Choose a starting point for your research.':'';
    const content=view==='library'?library():view==='preview'?preview():view==='manage'?manage(existing):workspace();
    const footer=view==='library'?`<span>${templates.length} templates · ${new Set(templates.map(t=>t[1])).size} categories</span>`:view==='preview'?`<button class="btn ghost sm" data-action="backToQuery">Edit question</button><button class="btn primary sm" data-action="review">Continue to settings ${I('chevR')}</button>`:view==='manage'?activeFooter():view==='review'?`<span class="es-credit">${researchIcon('credits')}<strong id="es-credit-count">${creditLabel(credits())}</strong></span><div><button class="btn ghost sm" data-action="preview">${I('eye')} Preview</button><button class="btn primary sm" data-action="save">${draft.key?'Save changes':'Create column'}</button></div>`:`<button class="btn ghost sm" data-action="preview" ${draft.prompt.trim()?'':'disabled'}>${I('eye')} Preview</button><button class="btn primary sm" data-action="review" ${draft.prompt.trim()?'':'disabled'}>Continue to settings ${I('chevR')}</button>`;
    dialog.innerHTML=`<header class="es-head">${view==='review'||subview?`<button class="tool" data-action="${subview?'backToQuery':'back'}" aria-label="Back to query">${I('chevL')}</button>`:''}${window.EnrichmentIcons?.render('signals')||I('activity')}<div><h2 id="es-title">${title}</h2>${subtitle?`<p>${subtitle}</p>`:''}</div><button class="tool" data-action="close" aria-label="Close enrichment">${I('x')}</button></header>${subview||view==='review'?'':`<nav class="es-nav" aria-label="Signals views"><div class="seg" role="tablist" aria-label="Enrichment views"><button role="tab" tabindex="${view!=='manage'?0:-1}" aria-selected="${view!=='manage'}" data-view="configure" class="${view!=='manage'?'on':''}">Create</button><button role="tab" tabindex="${view==='manage'?0:-1}" aria-selected="${view==='manage'}" data-view="manage" class="${view==='manage'?'on':''}">Active <span class="n">${existing.length}/40</span></button></div><span class="pill lo es-context">${I(ctx.entity==='contacts'?'users':'building')} ${scopeSummary()}</span></nav>`}<div class="es-content">${content}</div>${footer?`<footer class="es-foot">${footer}</footer>`:''}`;
    host.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;deleteKey=null;render(`button[data-view="${view}"]`);});
    const tabs=host.querySelector('[role="tablist"]');if(tabs)tabs.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();view=e.key==='Home'?'configure':e.key==='End'?'manage':view==='manage'?'configure':'manage';render(`button[data-view="${view}"]`);};
    host.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));
    host.querySelectorAll('[data-field]').forEach(input=>input.oninput=()=>{draft[input.dataset.field]=input.value;if(input.dataset.field==='limit')input.style.width=`calc(${Math.max(1,input.value.length)}ch + 24px)`;previewed=false;sync();});
    host.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>openMenu(b,b.dataset.pick));
    host.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{const key=b.dataset.toggle;draft[key]=!draft[key];b.setAttribute('aria-checked',String(draft[key]));b.setAttribute('aria-pressed',String(draft[key]));b.classList.toggle('on',draft[key]);b.querySelector('.sw')?.classList.toggle('on',draft[key]);sync();});
    host.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{const t=templates[+b.dataset.template];draft.name=t[0]==='Global market presence expansion'?'International Expansion Activity':t[0];draft.prompt=t[3];draft.category=t[1];view='configure';previewed=false;render('#es-prompt');});
    host.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const c=ColumnStudio.columns.find(c=>c.key===b.dataset.edit);if(c.studio!=='CC-01'){const el=trigger;close(false);ColumnStudio.open(el,c);return;}draft={...draft,...c,scope:'First records',format:c.format||'Paragraph',customFormat:c.customFormat||''};draft.model=normalizeModel(draft.model);view='configure';render('#es-prompt');});
    host.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{deleteKey=b.dataset.delete;render();});
    host.querySelector('#es-library-search')?.addEventListener('input',filterLibrary);
    host.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{host.querySelectorAll('[data-category]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));host.querySelector('#es-library-search').value='';filterLibrary();});
    host.querySelectorAll('[data-active-category]').forEach(b=>b.onclick=()=>{activeCategory=b.dataset.activeCategory;host.querySelectorAll('[data-active-category]').forEach(x=>x.classList.toggle('on',x===b));host.querySelectorAll('[data-active-group]').forEach(x=>x.hidden=b.dataset.activeCategory!=='All Categories'&&x.dataset.activeGroup!==b.dataset.activeCategory);});
    host.querySelectorAll('[data-select-signal]').forEach(b=>b.onclick=()=>{const key=b.dataset.selectSignal;selectedSignals.has(key)?selectedSignals.delete(key):selectedSignals.add(key);deleteKey=null;render(`[data-select-signal="${key}"]`);});
    host.querySelectorAll('[data-rename]').forEach(b=>b.onclick=()=>{renameKey=b.dataset.rename;renameValue=ColumnStudio.columns.find(c=>c.key===renameKey).name;render('#es-rename');});
    host.querySelector('#es-rename')?.addEventListener('input',e=>renameValue=e.target.value);
    if(view==='library')filterLibrary();
    if(view==='review')sync();
    if(preserveScroll){const content=host.querySelector('.es-content');if(content)content.scrollTop=previousScroll;}
    requestAnimationFrame(()=>{if(!menu)host?.querySelector(focus||(view==='library'?'#es-library-search':'.es-head button'))?.focus({preventScroll:preserveScroll});});
  }
  function attribute(key){const label={region:'Location',window:'Time range',format:'Response format',model:'Model',refresh:'Auto-refresh interval'},icon={region:'mappin',window:'clock',format:'text',model:'sparkle',refresh:'refresh'},locations=draft.locations||[];const value=key==='region'?locations.join(', ')||'Any location':draft[key];const short=key==='region'?(locations.length>1?locations[0]+' +'+(locations.length-1):locations[0]||'Location'):key==='window'?draft.window.replace('Past ',''):draft[key];return `<button class="btn ghost sm es-attribute" data-pick="${key}" aria-label="${label[key]}: ${E(value)}" title="${label[key]}: ${E(value)}" aria-haspopup="menu" aria-expanded="false">${key==='model'?providerLogo(draft.model):I(icon[key])}<span data-attribute-value>${E(short)}</span>${I('chevD')}</button>`;}
  function attributes(model=false){return `<div class="es-attributes">${model?attribute('model'):''}${attribute('region')}${attribute('window')}${attribute('format')}<button class="btn ghost sm es-web ${draft.web?'on':''}" data-toggle="web" aria-label="Web search" title="Include public web sources" aria-pressed="${draft.web}">${I('globe')} Web search <span class="sw ${draft.web?'on':''}" aria-hidden="true"></span></button></div>`;}

  function workspace(){return view==='review'?review():`<div class="es-create"><div class="es-composer"><textarea id="es-prompt" data-field="prompt" aria-label="Research query" placeholder="What would you like to learn about these ${noun()}?">${E(draft.prompt)}</textarea><div class="es-composer-tools"><button class="btn ghost sm es-enhance" data-action="refine" aria-label="Enhance prompt" title="Enhance prompt">${I('sparkle')} Enhance</button><button class="btn ghost sm es-model" data-pick="model" aria-label="Research model" aria-haspopup="menu" aria-expanded="false">${providerLogo(draft.model)} ${E(draft.model)}${I('chevD')}</button><button class="btn ghost sm es-microphone" aria-label="Voice input unavailable" title="Voice input unavailable" disabled>${researchIcon('microphone')}</button></div></div>${attributes()}${draft.format==='Custom format'?field('customFormat','Custom Format · Beta',true):''}<section class="es-suggestions"><header><h3>Suggestions</h3><div><button class="tool" data-action="suggestions" aria-label="Refresh suggestions" title="Refresh suggestions">${I('refresh')}</button><button class="btn ghost sm" data-action="library">${I('folder')} Library</button></div></header><div class="es-suggestion-list">${templates.slice(suggestionOffset,suggestionOffset+3).map(t=>`<button class="btn ghost sm" data-template="${templates.indexOf(t)}">${I('sparkle')}${E(t[0])}</button>`).join('')}</div></section><p class="es-error" id="es-error" role="alert"></p></div>`;}
  function preview(){return `<div class="es-preview-results">${targets().slice(0,3).map((r,i)=>`<article class="es-result"><header>${recordIdentity(r)}<span class="pill lo">${E(draft.format)}</span></header><div class="es-preview-question"><span class="es-label">Research question</span><p>${E(draft.prompt)}</p></div><div class="es-result-body"><div class="es-output-heading">Response preview</div><span class="es-label" id="${i===0?'es-preview-name':''}">${E(draft.name||'Research signal')}</span>${sample(i,r)}</div></article>`).join('')||'<p class="es-hint">No records in this scope.</p>'}</div>`;}
  function recordIdentity(r){const philips=ctx.entity==='accounts'&&r.name.toLowerCase()==='philips';return `<div class="es-record"><span class="es-record-logo">${philips?'<img src="assets/companies/philips.png" alt="Philips logo">':E(r.name.slice(0,2).toUpperCase())}</span><div><strong>${E(r.name)}</strong><small>${philips?'philips.com':ctx.entity==='contacts'?'Contact':'Account'}</small></div></div>`;}
  function sample(i,r){const value=demoValue(draft,i,r);return `<div class="es-output-preview" aria-label="Column output preview">${value===''?'<span class="es-hint">No matching finding</span>':draft.format==='Yes/No'?`<span class="pill hi">${E(value)}</span>`:`<p>${E(value)}</p>`}</div>`;}
  function review(){const count=(draft.selectedOnly?rows.filter(r=>r.selected):rows).length;return `<div class="es-settings">${field('name','Column name <em>*</em>')}<section class="es-question-details" aria-label="Research question"><div class="es-section-heading"><span class="es-question-heading">${researchIcon('question')}<span>Research question</span></span><button class="btn ghost sm es-question-edit" data-action="back">${I('edit')} Edit</button></div><p>${E(draft.prompt)}</p></section><section class="es-settings-section"><h3 class="es-icon-heading">${researchIcon('preferences')}Research preferences</h3><div class="es-preferences">${['model','region','window','format'].map(key=>`<div class="es-preference"><span class="es-label">${labels[key]}</span>${attribute(key)}</div>`).join('')}</div><div class="es-future"><span>${I('globe')} Search public web sources</span><button class="sw ${draft.web?'on':''}" role="switch" aria-label="Web search" aria-checked="${draft.web}" data-toggle="web"></button></div>${draft.format==='Custom format'?field('customFormat','Custom format',true):''}</section><section class="es-settings-section"><div class="es-section-heading"><h3>${ctx.entity==='contacts'?'Contacts':'Accounts'} to enrich</h3><span class="es-hint">${count} available</span></div><div class="es-scope-line"><label for="es-limit">First</label><input id="es-limit" style="width:calc(${Math.max(1,String(draft.limit).length)}ch + 24px)" aria-label="Number of ${noun()}" data-field="limit" type="number" min="1" max="${count}" value="${E(draft.limit)}"><span>${noun()}</span><small>${researchIcon('credits')}${creditLabel(models.find(m=>m[0]===draft.model)?.[1]||3)} / ${ctx.entity==='contacts'?'contact':'account'}</small></div><div class="es-future"><span>${researchIcon('future')} Include future ${noun()}</span><button class="sw ${draft.future?'on':''}" role="switch" aria-label="Enrich for all future ${noun()}" aria-checked="${draft.future}" data-toggle="future"></button></div>${draft.key?'<p class="es-hint">Existing cell values are preserved.</p>':''}</section>${refreshSettings()}<p class="es-error" id="es-error" role="alert"></p></div>`;}
  function refreshSettings(){const enabled=draft.refresh&&draft.refresh!=='Off';return `<section class="es-settings-section"><div class="es-future es-refresh-toggle"><span>${I('refresh')} Auto-refresh</span><button class="sw ${enabled?'on':''}" role="switch" aria-label="Auto-refresh" aria-checked="${!!enabled}" data-action="toggleRefresh"></button></div>${enabled?`<div class="es-preference"><span class="es-label">Refresh every</span>${attribute('refresh')}</div><p class="es-hint">Additional cost per run: ${researchIcon('credits')}${creditLabel(models.find(m=>m[0]===draft.model)?.[1]||3)} per ${ctx.entity==='contacts'?'contact':'account'}. Each run is charged for the records included.</p>`:'<p class="es-hint">Keep this signal up to date. Each refresh run costs additional credits.</p>'}</section>`;}
  function library(){return `<div class="es-library-head"><label class="search-history-search">${I('search')}<input id="es-library-search" placeholder="Search templates..." aria-label="Search templates"></label></div><div class="es-library-body"><aside class="es-categories"><h3>Categories</h3>${[...new Set(templates.map(t=>t[1]))].map((c,i)=>`<button class="pop-item" data-category="${E(c)}" title="${E(c)}" aria-pressed="${i===0}">${categoryIcon(c)}<span class="es-category-label">${E(c)}</span></button>`).join('')}</aside><div class="es-template-list"><div class="es-template-grid">${templates.map((t,i)=>`<button class="es-template" data-template="${i}" data-search="${E((t[0]+' '+t[3]).toLowerCase())}" data-group="${E(t[1])}"><span>${E(t[0])}</span>${I('arrowR')}</button>`).join('')}</div><p id="es-library-empty" hidden>No templates match. Try another search.</p></div></div>`;}
  function filterLibrary(){const q=host.querySelector('#es-library-search').value.trim().toLowerCase(),category=host.querySelector('[data-category][aria-pressed="true"]').dataset.category;let n=0;host.querySelectorAll('.es-library-body [data-template]').forEach(b=>{b.hidden=!(q?b.dataset.search.includes(q):b.dataset.group===category);if(!b.hidden)n++;});host.querySelector('#es-library-empty').hidden=n>0;}
  function activeFooter(){return selectedSignals.size?`<span>${selectedSignals.size} signal${selectedSignals.size===1?'':'s'} selected</span><div><button class="btn ghost sm" data-action="clearSelected">Cancel</button><button class="btn ghost sm es-danger" data-action="requestBulkDelete">${I('trash')} Delete Selected</button></div>` :'';}
  function manage(items){if(!items.some(c=>(c.category||'Custom Signal')===activeCategory))activeCategory='All Categories';const groups=['All Categories',...new Set(items.map(c=>c.category||'Custom Signal'))];return `<section class="es-active"><aside class="es-categories"><h3>Categories</h3>${groups.map((c,i)=>`<button class="pop-item ${c===activeCategory?'on':''}" data-active-category="${E(c)}">${categoryIcon(c)}<span class="es-category-label">${E(c)}</span></button>`).join('')}</aside><div class="es-active-list">${removed?.length?'<div class="es-undo" role="status">Signals removed. <button class="btn ghost sm" data-action="undo">Undo</button></div>':''}${deleteKey==='selected'?`<div class="es-delete-confirm"><p>Remove ${selectedSignals.size} selected signals and their local values? You can undo this action.</p><div><button class="btn ghost sm" data-action="cancelDelete">Cancel</button><button class="btn ghost sm es-danger" data-action="delete">Delete signals</button></div></div>`:''}${items.length?items.map(c=>`<article class="es-active-card" data-active-group="${E(c.category||'Custom Signal')}" ${activeCategory!=='All Categories'&&activeCategory!==(c.category||'Custom Signal')?'hidden':''}><header>${categoryIcon(c.category)}<h3>${E(c.name)}</h3><button class="cbox ${selectedSignals.has(c.key)?'on':''}" role="checkbox" aria-label="Select ${E(c.name)}" aria-checked="${selectedSignals.has(c.key)}" data-select-signal="${c.key}">${selectedSignals.has(c.key)?checkboxMark():''}</button></header>${renameKey===c.key?`<div class="es-rename"><input id="es-rename" aria-label="Signal name" maxlength="80" value="${E(renameValue)}"><button class="tool" data-action="saveRename" aria-label="Save signal name">${I('check')}</button><button class="tool" data-action="cancelRename" aria-label="Cancel rename">${I('x')}</button></div><p id="es-error" class="es-error" role="alert"></p>`:''}<div class="es-active-meta"><span>${I('users')} ${Object.keys(c.values||{}).length} ${Object.keys(c.values||{}).length===1?(ctx.entity==='contacts'?'contact':'account'):noun()}</span><span>${I('text')} ${E(c.format||'Paragraph')}</span></div><footer><button class="btn ghost sm" data-edit="${c.key}" aria-label="Edit ${E(c.name)}">${researchIcon('preferences')} Edit signal</button><button class="btn ghost sm" data-rename="${c.key}" aria-label="Rename ${E(c.name)}">Rename</button><button class="tool es-danger" aria-label="Delete ${E(c.name)}" data-delete="${c.key}">${I('trash')}</button></footer>${deleteKey===c.key?`<div class="es-delete-confirm"><p>Remove this column and its local values? You can undo this action.</p><div><button class="btn ghost sm" data-action="cancelDelete">Cancel</button><button class="btn ghost sm es-danger" data-action="delete">Delete signal</button></div></div>`:''}</article>`).join(''):`<div class="es-empty"><img class="es-empty-art" src="assets/empty-states/signals-ready.png" alt=""><h3>No active signals yet</h3><p>Create a signal to add a research column to Prospects.</p><button class="btn ghost sm" data-view="configure">Create signal</button></div>`}</div></section>`;}
  function sync(){const cost=host.querySelector('#es-credit-count');if(cost)cost.textContent=creditLabel(credits());host.querySelectorAll('[data-action="preview"],[data-action="review"]').forEach(b=>b.disabled=!draft.prompt.trim());const err=host.querySelector('#es-error');const issue=view==='review'?validate():'';if(err)err.textContent=issue;const save=host.querySelector('[data-action="save"]');if(save)save.disabled=!!issue;for(const key of ['name','limit']){const input=host.querySelector('#es-'+key);if(input)input.setAttribute('aria-invalid',String(!!issue&&(key==='name'?/name/.test(issue):/count|number|records/.test(issue))));}}
  function error(message){const el=host.querySelector('#es-error');if(el){el.textContent=message;el.scrollIntoView({block:'nearest'});}return false;}
  function action(a){
    if(a==='toggleRefresh'){draft.refresh=draft.refresh&&draft.refresh!=='Off'?'Off':'Every 30 days';render('[data-action="toggleRefresh"]',true);return;}
    if(a==='close')return close();
    if(a==='library'){view='library';render();return;}
    if(a==='backToQuery'){const opener=view==='library'?'library':'preview';view='configure';render(`[data-action="${opener}"]`);return;}
    if(a==='back'){if(view==='review'){view='configure';render('#es-prompt');}else close();return;}
    if(a==='suggestions'){suggestionOffset=(suggestionOffset+3)%Math.max(3,templates.length-2);render('[data-action="suggestions"]');return;}
    if(a==='new'){const el=trigger;open(el,ctx);return;}
    if(a==='refine'){if(!draft.prompt.trim())return error('Write a question or choose a template first.');const suffix=' Include dated evidence and source links. State clearly when no evidence is available.';if(!draft.prompt.includes('State clearly when no evidence'))draft.prompt+=suffix;previewed=false;render('#es-prompt');return;}
    if(a==='preview'||a==='review'){if(!draft.prompt.trim())return error('Write a research query first.');if(draft.format==='Custom format'&&!draft.customFormat.trim())return error('Describe your custom response format.');if(!draft.name)draft.name=/geograph|market.*expan|expan.*market/i.test(draft.prompt)?'Market expansion':'Research signal';previewed=true;view=a==='review'?'review':'preview';render();return;}
    if(a==='clearSelected'){selectedSignals.clear();deleteKey=null;render();return;}
    if(a==='requestBulkDelete'){deleteKey='selected';render('[data-action="cancelDelete"]');return;}
    if(a==='cancelRename'){renameKey=null;render();return;}
    if(a==='saveRename'){const name=renameValue.trim();if(!name)return error('Give your signal a name.');if(ColumnStudio.columns.some(c=>c.module===ctx.module&&c.entity===ctx.entity&&c.key!==renameKey&&c.name.toLowerCase()===name.toLowerCase()))return error('This column name already exists.');const c=ColumnStudio.columns.find(c=>c.key===renameKey);if(c){c.name=name;ColumnStudio.persist();renderPTable();}renameKey=null;render();return;}
    if(a==='cancelDelete'){deleteKey=null;render();return;}
    if(a==='delete'){const keys=deleteKey==='selected'?new Set(selectedSignals):new Set([deleteKey]);removed=[];for(let i=ColumnStudio.columns.length-1;i>=0;i--)if(keys.has(ColumnStudio.columns[i].key))removed.unshift({column:ColumnStudio.columns.splice(i,1)[0],index:i});ColumnStudio.persist();renderPTable();selectedSignals.clear();deleteKey=null;render();return;}
    if(a==='undo'){if(removed?.length){for(const item of removed)ColumnStudio.columns.splice(item.index,0,item.column);ColumnStudio.persist();removed=null;renderPTable();}render();return;}
    if(a==='save'){
      const issue=validate();if(issue)return error(issue);if(!draft.key&&ColumnStudio.columns.filter(c=>c.module===ctx.module&&c.entity===ctx.entity&&c.mode==='ai').length>=40)return error('You have reached 40 active signals. Remove one to create another.');
      const config={...draft,...ctx,name:draft.name.trim(),studio:'CC-01',updatedAt:new Date().toISOString(),type:draft.format==='Number'?'Number':draft.format==='Yes/No'?'Yes/No':'Long text',rowIds:targets().map(r=>r.id),signalCheckpoint:true};
      if(draft.key){const c=ColumnStudio.columns.find(c=>c.key===draft.key);if(!c)return error('This column no longer exists. Close and create a new column.');Object.assign(c,config,{type:c.type});const stored=ColumnStudio.persist();close();renderPTable();toast(stored?'Column updated. Existing values preserved.':'Updated for this session; browser storage is unavailable.');return;}
      const result=ColumnStudio.createFromSavant(config);if(!result.ok)return error(result.reason);const created=onCreated;close();created?.(result.column);toast(result.stored?'Signal created.':'Signal created for this session; browser storage is unavailable.');
    }
  }
  function closeMenu(restore=false){if(!menu)return;const b=menu.trigger;menu.node.remove();b.setAttribute('aria-expanded','false');menu=null;if(restore)b.focus();}
  function openMenu(button,key){
    if(menu?.trigger===button){closeMenu(true);return;}closeMenu();button.setAttribute('aria-expanded','true');
    const node=document.createElement('div');node.className='pop es-menu';node.setAttribute('role','menu');node.setAttribute('aria-label',key==='add'?'Add attributes':labels[key]);
    if(key==='add')node.innerHTML=['region','window','format'].map(k=>`<button class="pop-item" data-add="${k}">${I(icons[k])}<span>${labels[k]}</span>${I('chevR')}</button>`).join('')+`<button class="pop-item" disabled>${I('globe')} Web Search</button>`;
    else if(key==='region'){draft.locations=draft.locations||[];node.innerHTML=`<div class="pop-head">Location</div><label class="pop-search">${I('search')}<input aria-label="Search country" placeholder="Search countries…"></label><div class="es-country-list">${countries.map(c=>`<button class="pop-item ${draft.locations.includes(c)?'on':''}" role="menuitemcheckbox" aria-checked="${draft.locations.includes(c)}" data-country="${c}"><span>${c}</span><span class="rt"><span class="cbox ${draft.locations.includes(c)?'on':''}" aria-hidden="true">${draft.locations.includes(c)?checkboxMark():''}</span></span></button>`).join('')}</div><p class="es-no-country" hidden>No matching countries.</p><footer><button class="btn ghost sm" data-clear>Clear</button><button class="btn ghost sm" data-done>Done</button></footer>`;}
    else if(key==='model'){node.classList.add('es-model-menu');node.innerHTML='<div class="es-model-menu-head"><span>Research model</span><span>Credits / '+(ctx.entity==='contacts'?'contact':'account')+'</span></div>'+models.map(([name,cost])=>`<button class="pop-item es-model-option ${draft.model===name?'on':''}" role="menuitemradio" aria-checked="${draft.model===name}" aria-label="${E(name)}, ${creditLabel(cost)}" data-value="${E(name)}">${providerLogo(name)}<span class="es-model-name">${E(name)}</span><span class="es-model-cost">${researchIcon('credits')}${cost}</span><span class="es-model-check" aria-hidden="true">${draft.model===name?I('check'):''}</span></button>`).join('');}
    else node.innerHTML=`<div class="pop-head">${labels[key]}</div>`+options[key].map(v=>`<button class="pop-item ${draft[key]===v?'on':''}" role="menuitemradio" aria-checked="${draft[key]===v}" data-value="${E(v)}"><span>${E(v)}</span>${key==='model'?`<small class="rt">${creditLabel(models.find(m=>m[0]===v)[1])}</small>`:v==='Custom format'?'<small>Beta</small>':''}<span class="rt"><span class="pcheck">${draft[key]===v?I('check'):''}</span></span></button>`).join('');
    host.append(node);menu={node,trigger:button};node.style.width=(key==='model'?320:key==='region'?300:240)+'px';const rect=button.getBoundingClientRect();node.style.left=Math.max(8,Math.min(rect.left,innerWidth-node.offsetWidth-8))+'px';node.style.top=Math.max(8,Math.min(rect.bottom+4,innerHeight-node.offsetHeight-8))+'px';
    node.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const k=b.dataset.add;closeMenu();openMenu(host.querySelector(`[data-pick="${k}"]`),k);});
    node.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>{const scroll=node.scrollTop;draft[key]=b.dataset.value;render(`[data-pick="${key}"]`);openMenu(host.querySelector(`[data-pick="${key}"]`),key);menu.node.scrollTop=scroll;});
    if(key==='region'){
      const update=()=>{node.querySelectorAll('[data-country]').forEach(b=>{const on=draft.locations.includes(b.dataset.country);b.setAttribute('aria-checked',String(on));b.classList.toggle('on',on);const check=b.querySelector('.cbox');check.classList.toggle('on',on);check.innerHTML=on?checkboxMark():'';});draft.region=draft.locations.join(', ')||'Global';button.title='Location: '+(draft.locations.join(', ')||'Any location');button.setAttribute('aria-label',button.title);button.querySelector('[data-attribute-value]').textContent=draft.locations.length>1?draft.locations[0]+' +'+(draft.locations.length-1):draft.locations[0]||'Location';};
      node.querySelectorAll('[data-country]').forEach(b=>b.onclick=()=>{const c=b.dataset.country;draft.locations.includes(c)?draft.locations.splice(draft.locations.indexOf(c),1):draft.locations.push(c);update();});
      node.querySelector('input').oninput=e=>{let n=0;node.querySelectorAll('[data-country]').forEach(b=>{b.hidden=!b.dataset.country.toLowerCase().includes(e.target.value.toLowerCase());if(!b.hidden)n++;});node.querySelector('.es-no-country').hidden=!!n;};
      node.querySelector('[data-clear]').onclick=()=>{draft.locations=[];update();};node.querySelector('[data-done]').onclick=()=>{closeMenu();render('[data-pick="region"]');};
    }
    node.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||e.target.tagName==='INPUT')return;e.preventDefault();const items=[...node.querySelectorAll('button:not(:disabled)')].filter(b=>!b.hidden),index=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:items.length-1))%items.length]?.focus();});
    (node.querySelector('input')||node.querySelector('.on')||node.querySelector('button'))?.focus();
  }
  document.addEventListener('pointerdown',e=>{if(menu&&!menu.node.contains(e.target)&&!menu.trigger.contains(e.target))closeMenu();});
  window.addEventListener('resize',()=>closeMenu());
  window.EnrichmentStudio={open,close,models,templates,targets,credits,demoValue};
})();
