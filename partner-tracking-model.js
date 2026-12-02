/* Partner-reported activity and company-scoped conversations for the local prototype. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SproutsPartnerTrackingModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function() {
  'use strict';
  const DAY = 86400000;
  const BANDS = ['< 200', '200 – 999', '1,000 – 4,999', '5,000 – 19,999', '20,000+'];
  const STATUSES = ['Untouched', 'Contacted', 'Meeting set', 'Interested', 'Won', 'Lost'];
  // Headquarters metadata for the existing illustrative portfolio.
  const DEMO_HQ = {'razorpay.com':'India','highradius.com':'United States','freshworks.com':'United States','browserstack.com':'Ireland','stripe.com':'United States','micron.com':'United States','keppel.com':'Singapore','henkel.com':'Germany','appliedmaterials.com':'United States','gf.com':'United States','rolls-royce.com':'United Kingdom','sanofi.com':'France','wohhup.com':'Singapore','infineon.com':'Germany','dsv.com':'Denmark','se.com':'France','innowave.com.sg':'Singapore','cloud.google.com':'United States','thepyxis.co':'Singapore','singdata.com':'Singapore','aliciabots.com':'Singapore','vccp.com':'United Kingdom','stellarlifestyle.com.sg':'Singapore'};
  const band = n => n == null || !Number.isFinite(Number(n)) ? 'Unknown' : BANDS[n < 200 ? 0 : n < 1000 ? 1 : n < 5000 ? 2 : n < 20000 ? 3 : 4];
  const key = (partnerId, accountId) => JSON.stringify([partnerId, accountId]);
  const elapsed = (value, date) => value && Number.isFinite(Date.parse(value)) ? Math.max(0, Math.floor((date - new Date(value)) / DAY)) : null;
  function sampleActivity(account) {
    const values=account.fieldValues;
    // Vary unedited seed values while respecting explicit partner updates.
    if(!/^acct-\d+$/.test(account.id)||!values||values.product!=='Laptops'||Number(values.deal)!==Number(account.pipeline)||Object.keys(account.partnerUpdate||{}).length)return null;
    const id=Number(account.id.slice(5));
    const baseline=[[6,16,43636,43640],[17,23,44285,44290],[24,26,40000,40000],[27,30,37500,37500],[31,39,46666,46672],[40,41,47500,47500]].find(([start,end])=>id>=start&&id<=end);
    if(!baseline||Number(values.deal)!==(id===baseline[0]?baseline[3]:baseline[2]))return null;
    const index=id-1;
    const products=['Laptops','Workstations','Printers','Accessories'];
    const deals=[18000,27500,42000,65000,84000,125000,32000,56000,96000,22500,47500,71000,112500];
    return {product:products[index%products.length],deal:deals[index*5%deals.length]+Math.floor(index/deals.length)*750};
  }
  function report(account, date = new Date()) {
    const values = account.fieldValues || {}, update = account.partnerUpdate || {}, sample = sampleActivity(account);
    const status = STATUSES.includes(update.status) ? update.status : account.stage === 'Won' ? 'Won' : account.stage === 'Lost' ? 'Lost' : account.stage === 'Interested' ? 'Interested' : account.stage === 'Working' ? (values.meeting === 'Scheduled' || values.meeting === 'Held' ? 'Meeting set' : 'Contacted') : 'Untouched';
    const touched = status !== 'Untouched';
    const assignedDays = elapsed(account.assignedAt, date);
    const updatedAt = update.updatedAt || (touched && assignedDays != null ? new Date(Math.min(date.getTime(), Date.parse(account.assignedAt) + (account.firstTouchDays || 1) * DAY)).toISOString() : null);
    const expectedPipeline=Math.max(0,Number(account.expectedPipeline??account.pipeline)||0);
    const deal=status==='Won'?Math.max(0,Number(update.deal??sample?.deal??values.deal??0)||0):0;
    return {...account, status, product: update.product ?? sample?.product ?? values.product ?? 'None yet', expectedPipeline, deal, country: account.hqCountry || account.country || DEMO_HQ[account.domain] || 'Unknown', size: band(account.employees), touched, stale: status === 'Untouched' && assignedDays != null && assignedDays >= 30, assignedDays, updatedAt, updateDays: elapsed(updatedAt, date)};
  }
  function accounts(state, partnerId, date = new Date()) {
    return state.accounts.filter(a => a.partnerId === partnerId).map(a => report(a, date));
  }
  function cohort(rows, filters = {}) {
    return rows.filter(a => (!filters.industry || filters.industry === 'all' || a.industry === filters.industry) && (!filters.country || filters.country === 'all' || a.country === filters.country) && (!filters.size || filters.size === 'all' || a.size === filters.size));
  }
  function followups(rows, status = 'All', query = '') {
    const q = query.trim().toLowerCase();
    return rows.filter(a => (status === 'All' || status === 'Untouched 30+ days' ? status === 'All' || a.stale : a.status === status) && (!q || `${a.name} ${a.domain} ${a.industry}`.toLowerCase().includes(q))).sort((a,b) => a.name.localeCompare(b.name));
  }
  function summary(rows) {
    const touched = rows.filter(a => a.touched).length;
    const meetings = rows.filter(a => ['Meeting set','Interested','Won'].includes(a.status)).length;
    const won = rows.filter(a => a.status === 'Won');
    return {allocated:rows.length, touched, touchedPct:rows.length ? touched / rows.length * 100 : 0, meetings, meetingsPct:rows.length ? meetings / rows.length * 100 : 0, pipeline:rows.filter(a => ['Meeting set','Interested'].includes(a.status)).reduce((n,a) => n + a.expectedPipeline, 0), won:won.length, wonValue:won.reduce((n,a) => n+a.deal, 0), stale:rows.filter(a=>a.stale).length};
  }
  function enrichmentActivity(state,partnerId,filters={},query='') {
    const q=query.trim().toLowerCase();
    return (state.partnerActivity||[]).filter(event=>event.partnerId===partnerId&&event.type==='enrichment').map(event=>{
      const account=report(state.accounts.find(a=>a.id===event.accountId)||{id:event.accountId,name:event.accountName,domain:event.domain});
      return {...event,account};
    }).filter(event=>cohort([event.account],filters).length&&(!q||`${event.account.name} ${event.account.domain} ${event.actor}`.toLowerCase().includes(q))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  }
  function owned(state, partnerId, accountId) {
    const account = state.accounts.find(a=>a.id===accountId && a.partnerId===partnerId);
    const partner = state.partners.find(p=>p.id===partnerId);
    if (!account || !partner) throw new Error('This account is no longer allocated to this partner.');
    return {account, partner};
  }
  function sampleThread(state, partnerId, accountId, date = new Date()) {
    const {account,partner} = owned(state,partnerId,accountId), r = report(account,date);
    // Incoming notes illustrate the existing reported status, without changing account data.
    const text = ({Untouched:`We’re identifying the right contact at ${account.name}. I’ll add an update after our first outreach.`,Contacted:`We’ve reached out to ${account.name} and shared the HP product overview. Waiting for their team to confirm the next step.`, 'Meeting set':`Our meeting with ${account.name} is confirmed. We’ll discuss ${r.product === 'None yet' ? 'their device requirements' : 'requirements for ' + r.product.toLowerCase()} and share the outcome here.`,Interested:`${account.name} is interested in ${r.product === 'None yet' ? 'the HP range' : r.product.toLowerCase()}. We’re confirming scope and budget before preparing a proposal.`,Won:`${account.name} has confirmed the order. We’re coordinating delivery and will share the handover details here.`,Lost:`${account.name} isn’t moving forward at this time. We’ll record any changes in their plans here.`})[r.status];
    const at = r.updatedAt || (Number.isFinite(Date.parse(account.assignedAt)) ? account.assignedAt : date.toISOString());
    return [{id:'partner-note-'+accountId, author:'partner', name:partner.contact || partner.name, partnerName:partner.name, text, at:new Date(at).toISOString()}];
  }
  function thread(state, partnerId, accountId, date = new Date()) {
    owned(state,partnerId,accountId);
    const saved=state.partnerConversations?.[key(partnerId,accountId)];
    // Older Accounts notes are retained in the same partner-scoped conversation.
    const legacy=(state.accountThreads?.[accountId]?.[partnerId]||[]).filter(note=>!saved||!note.sample).map((note,index)=>({id:`legacy-${note.id||`${accountId}-${partnerId}-${index}`}`,author:note.side==='partner'?'partner':'you',name:note.author||'You',partnerName:state.partners.find(p=>p.id===partnerId)?.name,text:note.text,at:Number.isFinite(Date.parse(note.createdAt))?new Date(note.createdAt).toISOString():date.toISOString()}));
    if(!saved&&!legacy.length)return sampleThread(state,partnerId,accountId,date);
    return [...new Map([...(saved||[]),...legacy].map(note=>[note.id,note])).values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
  }
  function addNote(state, partnerId, accountId, text, date = new Date()) {
    owned(state,partnerId,accountId);
    const clean = String(text || '').trim();
    if (!clean) throw new Error('Write a note before sending.');
    if (clean.length > 4000) throw new Error('Keep your note within 4,000 characters.');
    const history = [...thread(state,partnerId,accountId,date)];
    const note = {id:`note-${date.getTime()}-${history.length}`,author:'you',name:'You',text:clean,at:date.toISOString()};
    history.push(note);
    state.partnerConversations ||= {};
    state.partnerConversations[key(partnerId,accountId)] = history;
    return note;
  }
  return {BANDS,STATUSES,band,key,report,accounts,cohort,followups,summary,enrichmentActivity,thread,addNote};
});
