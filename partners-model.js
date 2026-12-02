/* Local prototype data. Pair workspaces, invites and credit changes are simulated. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SproutsPartnersModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const requireValue = (condition, message) => { if (!condition) throw new Error(message); };
  const TYPES = ['Single select', 'Text', 'Number', 'Currency', 'Date'];
  const CREDIT_TYPES = ['accounts', 'emails', 'phones'];
  const DEFAULT_FIELD_IDS = ['meeting', 'deal'];
  const SIGNAL_TOTALS = [12, 20, 8, 25, 16, 24, 5, 4, 18, 10, 22, 15];
  const normalizeDomain = value => String(value || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0].replace(/:\d+$/, '');
  function assignmentState(accounts) {
    const rows = accounts || [], reassign = rows.length > 0 && rows.every(a => !!a.partnerId);
    const partners = [...new Set(rows.map(a => a.partnerId).filter(Boolean))];
    return {reassign, partnerId:reassign && partners.length === 1 ? partners[0] : '', multiplePartners:reassign && partners.length > 1};
  }
  function syncAssignedPortfolio(state, date = new Date()) {
    const active = state.partners.filter(p => p.status === 'Active');
    const activeIds = new Set(active.map(p => p.id));
    const pending = state.accounts.filter(a => !activeIds.has(a.partnerId));
    if (pending.length) {
      requireValue(active.length, 'An active partner is required for account assignments.');
      const loads = new Map(active.map(p => [p.id, state.accounts.filter(a => a.partnerId === p.id).length]));
      pending.forEach(a => {
        const p = [...active].sort((a, b) => loads.get(a.id) - loads.get(b.id))[0];
        a.partnerId = p.id; a.stage = 'Assigned'; a.priority = a.priority || a.tier || 'P1';
        a.assignedAt = date.toISOString().slice(0, 10); a.firstTouchDays = null;
        loads.set(p.id, loads.get(p.id) + 1);
      });
      active.forEach(p => { p.capacity = Math.max(p.capacity || 0, loads.get(p.id) + 10); });
    }
    state.allocationWorkflowVersion = 2;
    return state;
  }
  function syncSignalCoverage(state) {
    if (state.signalCoverageVersion === 2) return;
    state.accounts.forEach((account, index) => {
      if (account.signalTotal === 9 || account.signalTotal == null) {
        account.signalTotal = SIGNAL_TOTALS[index % SIGNAL_TOTALS.length];
        account.signals = Math.min(account.signalTotal, Math.max(0, Number(account.signals) || 0));
      }
    });
    state.signalCoverageVersion = 2;
  }
  function quarter(date = new Date()) { return `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}`; }
  function syncQuarter(state, date = new Date()) {
    const next = quarter(date);
    if (state.quarter !== next) {
      state.quarter = next;
      state.partners.forEach(partner => { partner.used = {accounts: 0, emails: 0, phones: 0}; });
    }
    return state;
  }
  function syncSetupFields(state) {
    const status = state.fields.find(field => field.id === 'meeting');
    if (status && /^meeting status$/i.test(status.name.trim())) status.name = 'Status';
    return state;
  }
  function partnerRequiredFields(state, partner) {
    const ids = partner?.requiredFields || DEFAULT_FIELD_IDS;
    return [...new Set(ids)].filter(id => state.fields.some(field => field.id === id));
  }
  function companySizeSummary(accounts) {
    const labels=['< 200','200 – 999','1,000 – 4,999','5,000 – 19,999','20,000+','Unknown'];
    const counts=labels.map(()=>0);
    accounts.forEach(account=>{
      const size=account.employees==null?NaN:Number(account.employees);
      const index=!Number.isFinite(size)||size<0?5:size<200?0:size<1000?1:size<5000?2:size<20000?3:4;
      counts[index]++;
    });
    return labels.map((label,index)=>({label,count:counts[index]})).filter((row,index)=>index<5||row.count);
  }
  function syncPartnerProductRequirements(state,date=new Date()) {
    if(!state.companySizeReportingVersion){
      if(!state.widgets.includes('company-size'))state.widgets.push('company-size');
      state.companySizeReportingVersion=1;
    }
    state.partnerActivity ||= [];
    if(!state.partnerEnrichmentHistoryVersion){
      state.accounts.filter(a=>a.partnerId&&a.contacts>0).forEach(account=>{
        const partner=partnerById(state,account.partnerId);
        const at=Date.parse(account.assignedAt);
        state.partnerActivity.push({id:`sample-enrichment-${account.id}`,type:'enrichment',partnerId:account.partnerId,accountId:account.id,accountName:account.name,domain:account.domain,actor:partner?.contact||partner?.name||'Partner',emails:account.verifiedEmails||0,phones:Math.min(account.contacts,Math.max(1,Math.round(account.contacts/2))),at:new Date(Number.isFinite(at)?Math.min(date.getTime(),at+86400000):date).toISOString(),sample:true});
      });
      state.partnerEnrichmentHistoryVersion=1;
    }
    return state;
  }
  function recordPartnerEnrichment(state,accountId,details={},date=new Date()) {
    const account=state.accounts.find(a=>a.id===accountId&&a.partnerId);
    requireValue(account,'This account needs an assigned partner before activity can be recorded.');
    const emails=Number(details.emails||0),phones=Number(details.phones||0);
    requireValue([emails,phones].every(n=>Number.isInteger(n)&&n>=0)&&emails+phones>0,'Enter valid enriched email or phone counts.');
    const event={id:`enrichment-${date.getTime()}-${(state.partnerActivity||[]).length}`,type:'enrichment',partnerId:account.partnerId,accountId:account.id,accountName:account.name,domain:account.domain,actor:details.actor||'You',emails,phones,at:date.toISOString(),sample:false};
    state.partnerActivity ||= [];state.partnerActivity.unshift(event);
    return copy(event);
  }
  function updateCreditRequest(state,id,amounts,date=new Date()) {
    const request=state.requests.find(r=>r.id===id);
    requireValue(request?.type==='credits'&&request.status==='Pending','Only pending quota requests can be edited.');
    requireValue(request.quarter===state.quarter,'This request is from a previous quarter.');
    const clean=Object.fromEntries(CREDIT_TYPES.map(key=>[key,Number(amounts[key])]));
    requireValue(CREDIT_TYPES.every(key=>String(amounts[key]??'').trim()!==''&&Number.isInteger(clean[key])&&clean[key]>=0),'Use a whole number of zero or more for each amount.');
    requireValue(CREDIT_TYPES.some(key=>clean[key]>0),'Keep at least one requested amount above zero.');
    request.reviewCredits=clean;request.amountsEditedAt=date.toISOString();
    return request;
  }
  function createSeed(date = new Date()) {
    const fields = [
      {id: 'meeting', name: 'Status', type: 'Single select', options: ['Not started', 'Scheduled', 'Held', 'No-show']},
      {id: 'deal', name: 'Deal value', type: 'Currency', options: []}
    ];
    const rows = [
      ['capio', 'Capio International', 'capio.com.sg', 'EMEA', 'On track', [164, 492, 164], [240, 720, 240], 11, 480000, '2h ago', 'CI'],
      ['jk', 'JK Technology', 'jktech.com.sg', 'APAC', 'On track', [108, 324, 108], [180, 540, 180], 7, 310000, 'Yesterday', 'JK'],
      ['starhub', 'StarHub', 'starhub.com', 'APAC', 'Watch', [60, 180, 60], [100, 300, 100], 3, 120000, '3d ago', 'SH'],
      ['nanyang', 'Nanyang Technologies', 'nanyangtech.com', 'APAC', 'At risk', [122, 366, 122], [140, 420, 140], 4, 150000, '6d ago', 'NT'],
      ['ncs', 'NCS Group', 'ncs.co', 'APAC', 'On track', [152, 456, 152], [240, 720, 240], 9, 420000, '4h ago', 'NC'],
      ['nemo', 'Nemo Inc', 'nemo.inc', 'APAC', 'On track', [46, 310, 72], [200, 1000, 300], 2, 95000, '1h ago', 'NE'],
      ['dori', 'Dori', 'dori.com', 'APAC', '—', [0, 0, 0], [150, 600, 250], 0, 0, 'Invited 28 Nov', 'DO']
    ];
    const partners = rows.map((r, index) => ({id: r[0], name: r[1], domain: r[2], email: `admin@${r[2]}`, contact: ['Sarah Lim', 'Jonathan Tan', 'Michelle Lee', 'Daniel Ong', 'Rachel Ng', 'Alex Chen', 'Jamie Tan'][index], region: r[3], health: r[4], used: Object.fromEntries(CREDIT_TYPES.map((k, i) => [k, r[5][i]])), quota: Object.fromEntries(CREDIT_TYPES.map((k, i) => [k, r[6][i]])), status: index === 6 ? 'Invited' : 'Active', enrichment: true, campaigning: true, discovery: index === 1 ? 'notify' : index === 4 ? 'approval' : 'off', shareSignals: false, requiredFields: fields.map(f => f.id), activity: r[9], initials: r[10]}));
    const names = [
      ['Razorpay','razorpay.com'], ['HighRadius','highradius.com'], ['Freshworks','freshworks.com'], ['BrowserStack','browserstack.com'], ['Stripe','stripe.com'],
      ['Micron Semiconductor Asia','micron.com'], ['Keppel Infrastructure','keppel.com'], ['Henkel Singapore','henkel.com'], ['Applied Materials','appliedmaterials.com'], ['GlobalFoundries','gf.com'], ['Rolls-Royce Singapore','rolls-royce.com'], ['Sanofi Singapore','sanofi.com'], ['Woh Hup','wohhup.com'], ['Infineon Technologies','infineon.com'], ['DSV','dsv.com'], ['Schneider Electric','se.com'],
      ['Innowave Tech','innowave.com.sg'], ['Google Cloud Asia Pacific','cloud.google.com'], ['Pyxis','thepyxis.co'], ['Singdata','singdata.com'], ['AliciaBots','aliciabots.com'], ['GOVT VCCP','vccp.com'], ['Stellar Lifestyle','stellarlifestyle.com.sg'],
      ['Y3 Technologies','y3technologies.com'], ['Cooley','cooley.com'], ['Delivery Hero','deliveryhero.com'], ['Skyfy Technology','skyfy.com.sg'], ['Morgenrot','morgenrot.net'], ['EFA Invest','efa-group.net'], ['Ntegrator Holdings','ntegrator.com'],
      ['Allkin Singapore','allkin.org.sg'], ['Info-Tech Systems','info-tech.com.sg'], ['HRnetGroup','hrnetgroup.com'], ['Blackpanda','blackpanda.com'], ['Greenprint Technologies','gprnt.ai'], ['Greenphyto','greenphyto.com'], ['SleekFlow','sleekflow.io'], ['Databricks','databricks.com'], ['SMRT Trains','smrt.com.sg'], ['Ninja Van','ninjavan.co'], ['Carousell','carousell.com'],
      ['Grab','grab.com'], ['Sea Group','sea.com'], ['Singtel','singtel.com'], ['DBS Bank','dbs.com'], ['OCBC','ocbc.com'], ['UOB','uobgroup.com'], ['CapitaLand','capitaland.com'], ['Mapletree','mapletree.com.sg'], ['ComfortDelGro','comfortdelgro.com'], ['Sembcorp','sembcorp.com'], ['ST Engineering','stengg.com'], ['Wilmar International','wilmar-international.com'], ['Olam Group','olamgroup.com'], ['Frasers Property','frasersproperty.com'], ['Genting Singapore','gentingsingapore.com'], ['Singapore Airlines','singaporeair.com'], ['Changi Airport Group','changiairport.com'], ['PSA International','globalpsa.com'], ['Raffles Medical','rafflesmedicalgroup.com'], ['IHH Healthcare','ihhhealthcare.com'], ['Parkway Life','plifereit.com'], ['Great Eastern','greateasternlife.com'], ['Income Insurance','income.com.sg'], ['AIA Singapore','aia.com.sg'], ['Prudential Singapore','prudential.com.sg'], ['Manulife Singapore','manulife.com.sg'], ['FWD Singapore','fwd.com.sg'], ['Trust Bank','trustbank.sg'], ['GXS Bank','gxs.com.sg'], ['YouTrip','you.co'], ['Nium','nium.com'], ['Wise','wise.com'], ['Airwallex','airwallex.com'], ['Aspire','aspireapp.com'], ['ShopBack','shopback.com'], ['PropertyGuru','propertyguru.com'], ['99.co','99.co'], ['RedMart','redmart.com'], ['Lazada','lazada.sg'], ['Shopee','shopee.sg'], ['Zalora','zalora.sg'], ['Love Bonito','lovebonito.com'], ['Castlery','castlery.com'], ['Secretlab','secretlab.co'], ['Razer','razer.com'], ['Creative Technology','creative.com'], ['Hyphens Pharma','hyphensgroup.com'], ['Nanofilm','nti-nanofilm.com'], ['AEM Holdings','aem.com.sg'], ['UMS Holdings','umsgroup.com.sg']
    ];
    const industries = ['Information technology', 'Financial services', 'Manufacturing', 'Logistics', 'Professional services'];
    partners.forEach((p,i)=>{p.capacity=[20,15,8,10,15,12,10][i];p.activityAt=new Date(date.getTime()-[2,24,72,144,4,1,72][i]*3600000).toISOString();});
    const accounts = names.map((n, i) => ({id: `acct-${i + 1}`, name: n[0], domain: n[1], industry: industries[i % 5], employees: [28, 74, 240, 1200, 450][i % 5], signals: Math.min(4 + i % 6, SIGNAL_TOTALS[i % SIGNAL_TOTALS.length]), signalTotal: SIGNAL_TOTALS[i % SIGNAL_TOTALS.length], icp: 95 - i % 23, tier: ['P0', 'P0', 'P1', 'P2', 'P1', 'P3'][i % 6], priority: ['P0', 'P0', 'P1', 'P2', 'P1', 'P3'][i % 6], intent: i % 4 ? i % 12 : 0, partnerId: null, stage: 'Unallocated', pipeline: 0, contacts: 0, assignedAt: null}));
    // First five accounts stay in the queue for the allocation walkthrough.
    let cursor = 5;
    rows.forEach(r => {
      for (let j = 0; j < r[7]; j++) {
        const a = accounts[cursor++];
        a.partnerId = r[0]; a.stage = j % 5 === 0 ? 'Won' : j % 3 === 0 ? 'Assigned' : 'Working';
        a.pipeline = Math.floor(r[8] / r[7]) + (j === 0 ? r[8] % r[7] : 0);
        a.contacts = 2 + j % 7; a.assignedAt = `2026-${j % 3 === 0 ? '12-01' : '11-' + String(10 + j).padStart(2, '0')}`;
        a.verifiedEmails = Math.max(0, a.contacts - j % 3);
        a.firstTouchDays = a.stage === 'Assigned' ? null : 1 + j % 4;
        a.fieldValues = {meeting: a.stage === 'Won' ? 'Held' : a.stage === 'Assigned' ? 'Not started' : j % 2 ? 'Scheduled' : 'Not started', product: 'Laptops', deal: a.pipeline};
      }
    });
    const state = {version: 1, signalCoverageVersion: 2, quarter: quarter(date), partners, accounts, fields, widgets: ['conversion', 'pipeline', 'tiers', 'unworked'], requests: [
      {id: 'req-1', type: 'accounts', partnerId: 'ncs', submitted: '2026-12-01T07:30:00Z', status: 'Pending', reason: 'New accounts for our Singapore workplace refresh campaign.', accounts: [{name: 'Datadog Singapore', domain: 'datadoghq.com', tier: 'P1', icp: 89}, {name: 'Zendesk Singapore', domain: 'zendesk.com', tier: 'P1', icp: 87}]},
      {id: 'req-2', type: 'credits', partnerId: 'nanyang', submitted: '2026-12-01T05:20:00Z', status: 'Pending', reason: 'Additional contact enrichment for the December laptop refresh campaign.', credits: {accounts: 100, emails: 300, phones: 100}, quarter: quarter(date)},
      {id: 'req-3', type: 'accounts', partnerId: 'jk', submitted: '2026-11-30T09:10:00Z', status: 'Pending', reason: 'Prospects identified by our regional sales team.', accounts: [{name: 'Micron Semiconductor Asia', domain: 'micron.com', tier: 'P0', icp: 93}, {name: 'Cloudflare Singapore', domain: 'cloudflare.com', tier: 'P1', icp: 88}]},
      {id: 'req-4', type: 'credits', partnerId: 'starhub', submitted: '2026-11-30T03:00:00Z', status: 'Pending', reason: 'Phone credits for follow-up calls to qualified prospects.', credits: {accounts: 0, emails: 0, phones: 150}, quarter: quarter(date)}
    ]};
    return syncAssignedPortfolio(state, date);
  }
  const partnerById = (s, id) => s.partners.find(p => p.id === id);
  function stats(s, partnerId, since) {
    const accounts = s.accounts.filter(a => (!partnerId || a.partnerId === partnerId) && a.partnerId && (!since || a.assignedAt >= since));
    return {allocated: accounts.length, working: accounts.filter(a => a.stage === 'Working' || a.stage === 'Won').length, won: accounts.filter(a => a.stage === 'Won').length, pipeline: accounts.reduce((sum, a) => sum + a.pipeline, 0), closed: accounts.filter(a => a.stage === 'Won').reduce((sum, a) => sum + a.pipeline, 0), contacts: accounts.reduce((sum, a) => sum + a.contacts, 0), tiers: ['P0', 'P1', 'P2', 'P3'].map(t => accounts.filter(a => a.tier === t).length), unworked: accounts.filter(a => a.priority === 'P0' && a.stage === 'Assigned').length};
  }
  function validatePartner(s, data, id) {
    requireValue(String(data.name || '').trim(), 'Enter a partner name.');
    requireValue(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email || '').trim()), 'Enter a valid contact email.');
    requireValue(['off', 'notify', 'approval'].includes(data.discovery), 'Choose a discovery mode.');
    requireValue(!s.partners.some(p => p.id !== id && p.email.toLowerCase() === data.email.trim().toLowerCase()), 'A partner with this contact email already exists.');
    const existing = partnerById(s, id);
    CREDIT_TYPES.forEach(k => requireValue(data.quota[k] !== '' && Number.isInteger(Number(data.quota[k])) && Number(data.quota[k]) >= (existing?.used[k] || 0), `The ${k} quota must be a whole number, at least ${existing?.used[k] || 0} already used.`));
    requireValue(data.requiredFields.every(fid => s.fields.some(f => f.id === fid)), 'One of the required fields is no longer available.');
  }
  function savePartner(s, data, id) {
    validatePartner(s, data, id);
    const current = partnerById(s, id);
    const clean = copy(data);
    clean.name = clean.name.trim(); clean.email = clean.email.trim(); clean.contact = String(clean.contact || '').trim();
    clean.personalization = !!clean.personalization;
    clean.personalizationFeatures = Object.fromEntries(['website', 'scoring', 'savant'].map(key => [key, clean.personalization && !!clean.personalizationFeatures?.[key]]));
    CREDIT_TYPES.forEach(k => { clean.quota[k] = Number(clean.quota[k]); });
    if (current) Object.assign(current, clean, {id: current.id, used: current.used, status: current.status});
    else {
      const partner = {...clean, id: `partner-${Date.now()}-${s.partners.length}`, status: 'Invited', health: '—', used: {accounts: 0, emails: 0, phones: 0}, capacity:10, activity: 'Invited just now', activityAt:new Date().toISOString(), domain: clean.email.split('@')[1], initials: clean.name.split(/\s+/).map(v => v[0]).join('').slice(0, 2).toUpperCase()};
      s.partners.push(partner); return partner;
    }
    return current;
  }
  function assign(s, ids, partnerId, options = {}) {
    const partner = partnerById(s, partnerId);
    requireValue(partner?.status === 'Active', 'Choose an active partner. Invited partners can receive accounts after accepting.');
    const selected = [...new Set(ids)].map(id => s.accounts.find(a => a.id === id));
    requireValue(selected.length && selected.every(Boolean), 'Select at least one available account.');
    requireValue(!selected.some(a => a.partnerId && a.partnerId !== partnerId) || options.confirmReassignment, 'Some accounts already belong to another partner. Review the allocation conflict before reassigning.');
    requireValue(['P0', 'P1', 'P2', 'P3', 'suggested'].includes(options.priority), 'Choose a priority.');
    requireValue(options.pipeline === '' || options.pipeline == null || Number.isFinite(Number(options.pipeline)) && Number(options.pipeline) >= 0, 'Expected pipeline must be zero or a positive amount.');
    selected.forEach(a => {
      const sameOwner = a.partnerId === partnerId;
      a.partnerId = partnerId; a.priority = options.priority === 'suggested' ? a.tier : options.priority;
      if (options.pipeline !== '' && options.pipeline != null) a.pipeline = Number(options.pipeline);
      if (!sameOwner) {
        a.stage = 'Assigned'; a.assignedAt = options.date || new Date().toISOString();
        a.firstTouchDays = null;
      }
    });
    partner.activity = 'Just now'; partner.activityAt = new Date().toISOString(); return selected.length;
  }
  function planDistribution(s, ids) {
    const accounts=[...new Set(ids)].map(id=>s.accounts.find(a=>a.id===id));
    requireValue(accounts.length&&accounts.every(a=>a&&!a.partnerId),'Automatic distribution requires accounts without an existing partner.');
    const loads=s.partners.filter(p=>p.status==='Active').map(p=>({id:p.id,count:stats(s,p.id).allocated,capacity:p.capacity??20}));
    const plan=[];
    accounts.forEach(a=>{
      const candidates=loads.filter(p=>p.count<p.capacity).sort((a,b)=>a.count/a.capacity-b.count/b.capacity||a.id.localeCompare(b.id));
      requireValue(candidates.length,'There is not enough partner capacity for all selected accounts. Select fewer accounts or assign them manually.');
      plan.push({accountId:a.id,partnerId:candidates[0].id});candidates[0].count++;
    });
    return plan;
  }
  function prospectAccounts(s, records) {
    requireValue(Array.isArray(records) && records.length, 'Select at least one account.');
    const seen = new Set(), rows = [];
    records.forEach(record => {
      const domain = normalizeDomain(record.domain);
      requireValue(/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(domain) && String(record.name || '').trim(), 'Each selected company needs a name and valid website.');
      if (seen.has(domain)) return;
      seen.add(domain);
      const existing = s.accounts.find(a => normalizeDomain(a.domain) === domain);
      if (existing) { rows.push(copy(existing)); return; }
      const numeric = value => Number(String(value ?? '').replace(/[,%]/g, ''));
      const matched = Math.min(25, Math.max(0, Math.floor(numeric(record.signals) || 0)));
      const total = Math.min(25, Math.max(matched, Math.floor(numeric(record.signalTotal) || 0)));
      const tier = ['P0', 'P1', 'P2', 'P3'].includes(record.tier) ? record.tier : record._p?.priority === 'Act now' ? 'P0' : 'P1';
      rows.push({id:`prospect-${domain.replace(/\./g, '_')}`, name:String(record.name).trim(), domain, logo:record.logo || '', industry:record.industry || 'Not recorded', employees:Math.max(0, numeric(record.empCount ?? record.employees) || 0), icp:Math.min(100, Math.max(0, numeric(record.icp ?? record.fit) || 0)), signals:matched, signalTotal:total, tier, priority:tier, intent:Math.max(0, numeric(record.intent) || 0), partnerId:null, stage:'Unassigned', pipeline:0, contacts:0, assignedAt:null, source:'HP', prospectId:record.id});
    });
    return rows;
  }
  function stageProspects(s, records) {
    const next = copy(s), rows = prospectAccounts(next, records);
    rows.forEach(row => { if (!next.accounts.some(a => a.id === row.id)) next.accounts.push(row); });
    return {next, ids:rows.map(a => a.id)};
  }
  function assignProspects(s, records, partnerId, options = {}) {
    const {next, ids} = stageProspects(s, records);
    const count = assign(next, ids, partnerId, options);
    Object.assign(s, next);
    return count;
  }
  function planProspectDistribution(s, records) {
    const {next, ids} = stageProspects(s, records);
    return planDistribution(next, ids);
  }
  function applyProspectDistribution(s, records, plan, options = {}) {
    const {next, ids} = stageProspects(s, records);
    requireValue(plan.length === ids.length && plan.every(row => ids.includes(row.accountId)), 'The selected accounts changed. Review the distribution again.');
    const count = applyDistribution(next, plan, options);
    Object.assign(s, next);
    return count;
  }
  function applyDistribution(s, plan, options) {
    requireValue(plan.length&&new Set(plan.map(row=>row.accountId)).size===plan.length,'The distribution plan is invalid.');
    const next=copy(s);
    plan.forEach(row=>{
      const a=next.accounts.find(a=>a.id===row.accountId),p=partnerById(next,row.partnerId);
      requireValue(a&&!a.partnerId,'An account in this plan is already allocated. Review the distribution again.');
      requireValue(p?.status==='Active'&&stats(next,p.id).allocated<(p.capacity??20),'A partner in this plan no longer has capacity. Review the distribution again.');
      assign(next,[a.id],p.id,options);
    });
    Object.assign(s,next);return plan.length;
  }
  function conflicts(s, request) {
    return (request.accounts || []).map(a => ({...a, existing: s.accounts.find(existing => existing.domain.toLowerCase() === a.domain.toLowerCase())})).filter(a => a.existing?.partnerId && a.existing.partnerId !== request.partnerId);
  }
  function decide(s, id, decision, options = {}) {
    const r = s.requests.find(item => item.id === id);
    requireValue(r?.status === 'Pending', 'This request has already been reviewed.');
    requireValue(['Approved', 'Rejected'].includes(decision), 'Choose an approval decision.');
    requireValue(decision !== 'Rejected' || String(options.reason || '').trim(), 'Add a reason so the partner knows what to change.');
    const partner = partnerById(s, r.partnerId);
    if (decision === 'Approved') {
      requireValue(partner?.status === 'Active', 'This partner must be active before a request can be approved.');
      if (r.type === 'credits') {
        requireValue(r.quarter === s.quarter, 'This request is from a previous quarter. Reject it and ask the partner to request current-quarter credits.');
        const amounts=r.reviewCredits||r.credits;
        CREDIT_TYPES.forEach(k => requireValue(Number.isInteger(amounts[k]) && amounts[k] >= 0, 'The requested amounts are invalid.'));
        CREDIT_TYPES.forEach(k => { partner.quota[k] += amounts[k]; });
        r.approvedCredits=copy(amounts);
      } else {
        const blocked = conflicts(s, r);
        requireValue(!blocked.length || options.skipConflicts, 'An account already belongs to another partner. Exclude conflicting accounts to continue.');
        const approved = r.accounts.filter(a => !blocked.some(b => b.domain === a.domain));
        requireValue(approved.length, 'There are no eligible accounts to approve.');
        approved.forEach((a, i) => {
          let existing = s.accounts.find(row => row.domain.toLowerCase() === a.domain.toLowerCase());
          if (!existing) {
            const total = SIGNAL_TOTALS[s.accounts.length % SIGNAL_TOTALS.length];
            existing = {id: `${r.id}-account-${i}`, ...copy(a), industry: 'Information technology', employees: 500, signals: Math.min(6, total), signalTotal: total, intent: 3, contacts: 0, pipeline: 0};
            s.accounts.push(existing);
          }
          if(existing.partnerId!==partner.id){existing.partnerId = partner.id; existing.priority = existing.tier; existing.stage = 'Assigned'; existing.assignedAt = new Date().toISOString().slice(0, 10);}
        });
        r.approvedCount = approved.length; r.excludedCount = blocked.length;
      }
    }
    r.status = decision; r.reviewedAt = new Date().toISOString(); r.decisionReason = String(options.reason || '').trim();
    return r;
  }
  function saveField(s, data, id) {
    const name = String(data.name || '').trim();
    requireValue(name, 'Enter a field name.');
    requireValue(!s.fields.some(f => f.id !== id && f.name.toLowerCase() === name.toLowerCase()), 'A field with this name already exists.');
    requireValue(TYPES.includes(data.type), 'Choose a supported field type.');
    const options = [...new Set((data.options || []).map(o => o.trim()).filter(Boolean))];
    requireValue(data.type !== 'Single select' || options.length >= 2, 'Add at least two unique options.');
    const field = {id: id || `field-${Date.now()}`, name, type: data.type, options: data.type === 'Single select' ? options : []};
    const current = s.fields.find(f => f.id === id);
    if (current) Object.assign(current, field); else s.fields.push(field);
    return field;
  }
  function removeField(s,id) {
    requireValue(s.fields.some(f=>f.id===id),'This field is no longer available.');
    s.fields=s.fields.filter(f=>f.id!==id);
    s.partners.forEach(p=>{p.requiredFields=p.requiredFields.filter(fid=>fid!==id);});
  }
  function accountNotes(s, accountId, partnerId) {
    const account = s.accounts.find(a => a.id === accountId);
    requireValue(account, 'This account is no longer available.');
    const pid = partnerId || account.partnerId, partner = partnerById(s, pid);
    requireValue(partner, 'This account needs an assigned partner.');
    const saved = s.accountThreads?.[accountId]?.[pid];
    if (saved) return copy(saved);
    const createdAt = account.assignedAt || new Date().toISOString();
    return [
      {id:`sample-hp-${accountId}-${pid}`, side:'hp', author:'HP team', partnerId:pid, createdAt, sample:true, text:`Sharing ${account.name} for outreach. Please confirm the right contact and add your next steps here.`},
      {id:`sample-partner-${accountId}-${pid}`, side:'partner', author:partner.contact || partner.name, partnerId:pid, createdAt, sample:true, text:'We’re reviewing the account and identifying the right contacts. We’ll share outreach updates in this thread.'}
    ];
  }
  function addAccountNote(s, accountId, partnerId, text, options = {}) {
    const account = s.accounts.find(a => a.id === accountId), partner = partnerById(s, partnerId);
    requireValue(account && account.partnerId === partnerId, 'The assigned partner changed. Reopen account notes to continue.');
    requireValue(partner?.status === 'Active', 'Notes require an active assigned partner.');
    const body = String(text || '').trim();
    requireValue(body, 'Write a note before adding it.');
    requireValue(body.length <= 4000, 'Keep your note under 4,000 characters.');
    const messages = accountNotes(s, accountId, partnerId);
    const note = {id:`note-${Date.now()}-${messages.length}`, side:'hp', author:'You', partnerId, createdAt:options.date || new Date().toISOString(), sample:false, text:body};
    s.accountThreads ||= {}; s.accountThreads[accountId] ||= {};
    s.accountThreads[accountId][partnerId] = [...messages, note];
    return copy(note);
  }
  return {createSeed, quarter, syncQuarter, syncSetupFields, partnerRequiredFields, DEFAULT_FIELD_IDS, companySizeSummary, syncPartnerProductRequirements, recordPartnerEnrichment, updateCreditRequest, syncSignalCoverage, syncAssignedPortfolio, normalizeDomain, assignmentState, stats, partnerById, validatePartner, savePartner, assign, prospectAccounts, assignProspects, planProspectDistribution, applyProspectDistribution, planDistribution, applyDistribution, conflicts, decide, saveField, removeField, accountNotes, addAccountNote, TYPES, CREDIT_TYPES, copy};
});
