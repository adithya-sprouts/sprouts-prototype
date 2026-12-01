export const STORAGE_KEY = 'sprouts:unified:visitors:v1';
export const uid = () => `wv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
export const clone = x => JSON.parse(JSON.stringify(x));
export const STAGES = ['Discover', 'Evaluate', 'Decide', 'Unclassified'];
export const BUYING_STAGES = STAGES.slice(0,3);
export const connectedDomains = data => data.domains.filter(d => !d.archived && d.verified);
export function emptyData(accounts) {
  const data=seed(accounts);
  return {...data,domains:[],visitors:[],pages:[],topics:[],products:[],rules:[]};
}
export function scoreBreakdown(sessions,pages,fit,isExcluded=false) {
  const behavior=sessions*7,intent=pages*3,fitPoints=Number(fit||0)*.25;
  const raw=behavior+intent+fitPoints,blocked=isExcluded||pages===0;
  return {behavior,intent,fit:fitPoints,raw,blocked,total:blocked?0:Math.min(100,Math.round(raw)),pages,sessions};
}
export function classifyPage(page,stage) {
  if(!STAGES.includes(stage)||page.archived)return false;
  page.stage=stage;
  page.recommendedStage=null;
  return true;
}
export const STATUSES = ['Qualified', 'Disqualified', 'Already in CRM', 'Unreviewed'];
export const TABS = ['Overview', 'Automations', 'Visitors', 'Pages', 'Topics', 'Products', 'Setup'];
export const FIELDS = {
  page: 'Page URL',
  industry: 'Industry',
  country: 'Country',
  fit: 'ICP fit',
  sessions: 'Sessions',
  score: 'Intent score',
  stage: 'Funnel stage',
  status: 'Status',
  product: 'Product',
  topic: 'Topic'
};
export const COLUMNS = [['name', 'Account', 'building'], ['status', 'Status', 'check'], ['industry', 'Industry', 'building'], ['score', 'Score', 'target'], ['sessions', 'Sessions', 'pulse'], ['duration', 'Avg session', 'clock'], ['pages', 'Pages', 'sources'], ['products', 'Products', 'layers'], ['location', 'Location', 'mappin'], ['first', 'First seen', 'cal'], ['source', 'Source', 'link'], ['utmSource', 'UTM source', 'link'], ['utmMedium', 'UTM medium', 'link'], ['utmCampaign', 'UTM campaign', 'send'], ['isp', 'ISP provider', 'globe'], ['employees', 'Employees', 'users'], ['revenue', 'Revenue', 'dollar'], ['automation', 'Automation', 'flow'], ['last', 'Last visit', 'clock']].map(([key, label, icon]) => ({
  key,
  label,
  icon,
  required: ['name', 'score', 'sessions', 'products'].includes(key)
}));
export const DEFAULT_COLUMNS = ['name', 'status', 'score', 'sessions', 'duration', 'pages', 'products', 'last'];
const topicSeeds = [['Intent Data', 'Buyer intent,Buying signals,Decision-grade data'], ['Account Scoring', 'Predictive analytics,Purchase intent,Lead scoring'], ['Lead Generation', 'Book a demo,Lead nurturing,Buyers not lists'], ['Data Enrichment', 'B2B contact data,Waterfall,Verified email'], ['Pricing', 'Plans,Cost,ROI'], ['GTM Audit', 'GTM strategy,Revenue operations,KPIs'], ['Security', 'SOC 2,Compliance,SSO'], ['Integrations', 'CRM integration,Data sync,API'], ['Sales Intelligence', 'Target accounts,Prospecting,ICP'], ['Email Marketing', 'Email deliverability,Sequences,Follow-up']];
export const PLAYBOOKS = [{
  name: 'Pricing intent → outreach',
  description: 'Repeat pricing visits from target-profile accounts.',
  conditions: [['page', 'contains', '/pricing'], ['sessions', 'gte', '2'], ['fit', 'gte', '70']],
  action: 'Source contacts and draft sequence',
  contacts: 2,
  credits: 6
}, {
  name: 'Comparison page → battlecard',
  description: 'Reach accounts evaluating an alternative.',
  conditions: [['page', 'contains', '/compare']],
  action: 'Source contacts and draft sequence',
  contacts: 1,
  credits: 3
}, {
  name: 'Repeat researcher → notify rep',
  description: 'Return visits from an account already in your CRM.',
  conditions: [['sessions', 'gte', '3'], ['status', 'eq', 'Already in CRM']],
  action: 'Notify account owner',
  contacts: 0,
  credits: 0
}, {
  name: 'Reached a Decide page → alert',
  description: 'High-fit accounts moving toward a buying decision.',
  conditions: [['stage', 'eq', 'Decide'], ['fit', 'gte', '80']],
  action: 'Qualify, add to Prospects and notify',
  contacts: 3,
  credits: 9
}, {
  name: 'High-fit anonymous → enrich',
  description: 'Identify unresolved traffic before qualifying it.',
  conditions: [['status', 'eq', 'Unreviewed']],
  action: 'Run company identification',
  contacts: 0,
  credits: 1
}, {
  name: 'Docs + integrations → nurture',
  description: 'Technical evaluation without a rep touch.',
  conditions: [['page', 'contains', '/docs']],
  action: 'Add to segment',
  contacts: 0,
  credits: 0
}];
export function condition(field = 'page', op = 'contains', value = '/pricing') {
  return {
    id: uid(),
    field,
    op,
    value
  };
}
export function seed(accounts) {
  const topics = topicSeeds.map(([name, words], i) => ({
    id: 't' + i,
    name,
    keywords: words.split(',')
  }));
  const products = [['Identify Intent Signals', 'Find buying signals across web activity.', ['t0', 't4']], ['Predict Purchase Patterns', 'Prioritize accounts likely to buy.', ['t1', 't5']], ['Enrich Database', 'Verify and enrich your contact data.', ['t3']], ['Discover ICP', 'Find your best-fit accounts.', ['t8', 't2']], ['Automated Outreach', 'Turn intent into relevant outreach.', ['t9']], ['Sprouts', 'One workspace for your go-to-market team.', ['t2', 't8']], ['Integration', 'Connect CRM, outreach and enrichment tools.', ['t7']], ['Free GTM Audit', 'Evaluate your go-to-market strategy.', ['t5']]].map(([name, description, topics], i) => ({
    id: 'p' + i,
    name,
    description,
    topics
  }));
  const pageDefs = [['/', 'Sprouts — sell to buyers, not lists', 'Decide', 'p5', 't8'], ['/pricing', 'Plans and pricing', 'Decide', 'p0', 't4'], ['/contact', 'Book a demo', 'Decide', 'p5', 't2'], ['/discover', 'Discover your ICP', 'Decide', 'p3', 't8'], ['/ai-b2b-data-provider', 'AI B2B data provider', 'Evaluate', 'p0', 't0'], ['/enrich', 'Data enrichment', 'Evaluate', 'p2', 't3'], ['/integrations', 'Connect your tools', 'Evaluate', 'p6', 't7'], ['/compare', 'Compare Sprouts', 'Evaluate', 'p1', 't1'], ['/docs', 'Developer documentation', 'Evaluate', 'p6', 't7'], ['/blog/lead-generation', 'Guide to lead generation', 'Discover', 'p3', 't2'], ['/blog/intent-data', 'Understanding intent data', 'Discover', 'p0', 't0'], ['/security', 'Security and compliance', 'Evaluate', 'p5', 't6'], ['/careers', 'Careers', 'Discover', '', ''], ['/privacy-policy', 'Privacy policy', 'Unclassified', '', ''], ['/terms-of-service', 'Terms of service', 'Unclassified', '', ''], ['/login', 'Customer login', 'Unclassified', '', '']];
  const pages = pageDefs.map(([path, title, stage, product, topic], i) => ({
    id: 'page' + i,
    domain: i === 8 ? 'docs.sprouts.ai' : 'sprouts.ai',
    path,
    title,
    stage: [2,8,10].includes(i) ? 'Unclassified' : stage,
    recommendedStage: [2,8,10].includes(i) ? stage : null,
    product,
    topics: topic ? [topic] : [],
    included: true,
    suggested: i >= 12,
    reason: i === 12 ? 'Recruiting traffic does not indicate purchase intent.' : i === 15 ? 'Customer login is not a prospect signal.' : 'Legal and consent traffic does not indicate purchase intent.',
    crawl: 'Analyzed'
  }));
  const visitors = accounts.slice(0, 24).map((a, i) => ({
    id: 'v' + a.id,
    accountId: a.id,
    name: a.name,
    domain: a.domain,
    industry: a.industry || 'Software',
    country: a.country || 'United States',
    location: a.hq || 'United States',
    fit: a.fit || 70,
    employees: a.empCount || a.employees || 150,
    revenue: a.revenue || '$25M',
    confidence: 99 - i % 8,
    crm: i % 6 === 2,
    manualStatus: null,
    isp: ['AT&T Business', 'Cloudflare', 'Comcast Business', 'Verizon Business'][i % 4],
    events: Array.from({
      length: 2 + i % 6
    }, (_, j) => ({
      id: `e${i}-${j}`,
      age: j === 0 ? i % 4 : j * 4 + i % 3,
      site: j % 4 === 1 ? 'docs.sprouts.ai' : 'sprouts.ai',
      source: ['Organic search', 'Direct', 'LinkedIn', 'Google Ads', 'Referral'][j % 5],
      device: j % 3 ? 'Desktop' : 'Mobile',
      person: j % 3 === 1 ? 'Anonymous visitor' : j % 2 ? 'Revenue operations leader' : 'Finance leader',
      known: j % 3 !== 1,
      pageIds: j % 4 === 1 ? ['page8', 'page6'] : ['page' + (i + j) % 12, 'page' + (i + j + 3) % 12, 'page' + i % 3],
      seconds: 90 + (i * 37 + j * 63) % 620,
      utmSource: j % 2 ? 'linkedin' : 'google',
      utmMedium: j % 2 ? 'paid_social' : 'organic',
      utmCampaign: j % 2 ? 'abm_intent' : '—'
    }))
  }));
  return {
    version: 1,
    domains: [{
      id: 'd1',
      name: 'sprouts.ai',
      tracking: true,
      verified: true
    }, {
      id: 'd2',
      name: 'docs.sprouts.ai',
      tracking: true,
      verified: true
    }, {
      id: 'd3',
      name: 'get.sprouts.ai',
      tracking: false,
      verified: false
    }],
    topics,
    products,
    pages,
    visitors,
    rules: [{
      id: 'q1',
      name: 'High-fit pricing visitors',
      active: true,
      match: 'all',
      conditions: [condition('page', 'contains', '/pricing'), condition('fit', 'gte', '80')]
    }],
    traffic: {},
    autoAdd: [],
    exclusions: [{
      id: 'ex1',
      type: 'Domain',
      value: '*.sprouts.ai',
      reason: 'Internal traffic'
    }, {
      id: 'ex2',
      type: 'Domain',
      value: '*.vercel.app',
      reason: 'Staging'
    }, {
      id: 'ex3',
      type: 'IP address',
      value: '165.23.0.0/16',
      reason: 'Office network'
    }],
    automations: [],
    runs: [],
    archive: [],
    columns: DEFAULT_COLUMNS
  };
}
export function domainName(value) {
  try {
    const u = new URL(/^https?:\/\//i.test(value.trim()) ? value.trim() : 'https://' + value.trim());
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !u.username && !u.password ? u.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}
export function matches(v, rule) {
  if (!rule?.conditions?.length) return false;
  return (rule.conditions || [])[rule.match === 'any' ? 'some' : 'every'](c => {
    if (!FIELDS[c.field] || !String(c.value ?? '').trim()) return false;
    const value = v[c.field];
    const values = Array.isArray(value) ? value : [value];
    const needle = String(c.value).toLowerCase();
    if (c.op === 'gte') return Number(value) >= Number(c.value);
    if (c.op === 'lte') return Number(value) <= Number(c.value);
    if (c.op === 'not') return values.every(x => !String(x ?? '').toLowerCase().includes(needle));
    return values.some(x => c.op === 'eq' ? String(x ?? '').toLowerCase() === needle : String(x ?? '').toLowerCase().includes(needle));
  });
}
export function excluded(v, exclusions) {
  return exclusions.some(e => {
    let s = String({
      Domain: v.domain,
      Country: v.country,
      Industry: v.industry,
      'ISP provider': v.isp,
      Account: v.name
    }[e.type] || '').toLowerCase();
    const value = e.value.toLowerCase();
    return value.startsWith('*.') ? s === value.slice(2) || s.endsWith(value.slice(1)) : s === value;
  });
}
export function records(data, {
  domain = 'all',
  days = 30,
  query = '',
  filters = {}
} = {}) {
  return data.visitors.map(v => {
    const connected=new Set(connectedDomains(data).map(d=>d.name));
    const events = v.events.filter(e => connected.has(e.site) && (domain === 'all' || e.site === domain) && e.age < Number(days)).sort((a,b)=>a.age-b.age);
    const pageIds = [...new Set(events.flatMap(e => e.pageIds))],
      pages = data.pages.filter(p => !p.archived && pageIds.includes(p.id)),
      signalPages = pages.filter(p => p.included && !p.recommendedStage);
    const topicIds = [...new Set(signalPages.flatMap(p => p.topics))].filter(id=>data.topics.some(t=>t.id===id&&!t.archived)),
      products = data.products.filter(p => !p.archived && (signalPages.some(pg => pg.product === p.id) || p.topics.some(t => topicIds.includes(t))));
    const isExcluded = excluded(v, data.exclusions),
      sessions = events.length,
      seconds = events.reduce((s, e) => s + e.seconds, 0),
      stage = signalPages.some(p => p.stage === 'Decide') ? 'Decide' : signalPages.some(p => p.stage === 'Evaluate') ? 'Evaluate' : signalPages.some(p=>p.stage==='Discover') ? 'Discover' : 'Unclassified';
    const scoringSessions=events.filter(e=>e.pageIds.some(id=>signalPages.some(p=>p.id===id))).length;
    const scoreDetails=scoreBreakdown(scoringSessions,signalPages.length,v.fit,isExcluded),score=scoreDetails.total;
    const r = {
      ...v,
      events,
      sessions,
      seconds,
      duration: sessions ? Math.round(seconds / sessions) : 0,
      pages: pageIds.length,
      page: signalPages.map(p => p.path),
      pageIds,
      products: products.map(p => p.name),
      product: products.map(p => p.name),
      topic: data.topics.filter(t => !t.archived && topicIds.includes(t.id)).map(t => t.name),
      score,
      scoreDetails,
      stage,
      isExcluded,
      last: Math.min(...events.map(e => e.age)),
      first: Math.max(...events.map(e => e.age)),
      source: events[0]?.source || '—',
      utmSource: events[0]?.utmSource || '—',
      utmMedium: events[0]?.utmMedium || '—',
      utmCampaign: events[0]?.utmCampaign || '—',
      status: v.crm ? 'Already in CRM' : 'Unreviewed'
    };
    r.status = isExcluded ? 'Disqualified' : v.crm ? 'Already in CRM' : v.manualStatus || (signalPages.length && data.rules.some(rule => rule.active && !rule.archived && matches(r, rule)) ? 'Qualified' : 'Unreviewed');
    r.automation = data.automations.filter(a => a.active && !a.archived && !isExcluded && signalPages.length && matches(r, a)).map(a => a.name).join(', ') || '—';
    return r;
  }).filter(v => v.sessions > 0 && `${v.name} ${v.domain}`.toLowerCase().includes(query.toLowerCase()) && Object.entries(filters).every(([key, val]) => !val || (Array.isArray(v[key]) ? v[key].includes(val) : key === 'pageId' ? v.pageIds.includes(val) : String(v[key]) === String(val))));
}
export function metrics(rows) {
  return {
    sessions: rows.reduce((n, v) => n + v.sessions, 0),
    visitors: rows.reduce((n, v) => n + new Set(v.events.map(e => e.person)).size, 0),
    companies: rows.length,
    fit: rows.filter(v => v.fit >= 80).length,
    buckets: Object.fromEntries(STATUSES.map(s => [s, rows.filter(v => v.status === s).length]))
  };
}
export const duration = s => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
export const age = d => d === 0 ? 'Today' : `${d}d ago`;
export function validRule(r) {
  return !!r.name?.trim() && r.conditions?.length > 0 && r.conditions.every(c => FIELDS[c.field] && String(c.value??'').trim() && ['eq','contains','not','gte','lte'].includes(c.op) && (!['gte', 'lte'].includes(c.op) || ['fit','sessions','score'].includes(c.field)&&Number.isFinite(Number(c.value))));
}
export function routingMatches(data,r,rows){
  if(!r.active||r.archived)return [];
  const rule=r.trigger==='Qualification rule'?data.rules.find(q=>q.id===r.ruleId&&q.active&&!q.archived):{match:'all',conditions:r.conditions};
  return rule?rows.filter(v=>!v.isExcluded&&v.page.length&&matches(v,rule)):[];
}
export const money=v=>typeof v==='number'?`$${v.toLocaleString()}M`:v||'—';
export function normalizeSaved(saved,accounts){
  if(!saved)return emptyData(accounts);
  if(saved.version!==1)throw new Error('Unsupported saved visitor data');
  const base=seed(accounts);
  for(const key of ['domains','topics','products','pages','visitors','rules','autoAdd','exclusions','automations','runs']){
    if(!Array.isArray(saved[key]))throw new Error('Invalid saved visitor data');
  }
  return {...base,...saved,columns:[...new Set([...COLUMNS.filter(c=>c.required).map(c=>c.key),...(saved.columns||DEFAULT_COLUMNS).filter(k=>COLUMNS.some(c=>c.key===k))])]};
}
export function csv(columns, rows) {
  const esc = x => '"' + String(x ?? '').replace(/"/g, '""') + '"';
  return '\uFEFF' + [columns.map(c => esc(c.label)).join(','), ...rows.map(r => columns.map(c => {
    let v = r[c.key];
    if (Array.isArray(v)) v = v.join('; ');
    if (c.key === 'duration') v = duration(v);
    return esc(/^[=+@-]/.test(String(v)) ? '\'' + v : v);
  }).join(','))].join('\r\n');
}
