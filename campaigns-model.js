/* Campaign state and validation are independent of the host renderer. No network sends. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;else root.SproutsCampaignModel = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const clone = x => JSON.parse(JSON.stringify(x));
  const uid = () => 'cp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const stepFamilies = ['Email', 'Call', 'SMS', 'WhatsApp', 'LinkedIn', 'Task', 'Condition'];
  const channels = [...stepFamilies, 'Wait', 'Action'];
  const conditions = ['Opened the last email', 'Replied to a message', 'Clicked a link', 'Accepted the connection', 'Has a verified email', 'Has LinkedIn', 'Pricing visit'];
  const conditionProperties = {
    emailOpened: {label: 'Email opened', type: 'boolean'},
    emailClicked: {label: 'Email clicked', type: 'boolean'},
    linkedinConnection: {label: 'LinkedIn connection request', type: 'choice', values: ['Sent', 'Pending', 'Accepted', 'Withdrawn']},
    icpScore: {label: 'ICP score', type: 'number'},
    addedOn: {label: 'Added on', type: 'date'},
    lastConnected: {label: 'Last connected', type: 'date'},
    lastTouch: {label: 'Last touch', type: 'date'},
    bounceCategory: {label: 'Bounce category', type: 'choice', values: ['Hard bounce', 'Soft bounce', 'None']},
    meetingBooked: {label: 'Meeting booked', type: 'boolean'},
    meetingIntent: {label: 'Meeting intent', type: 'text'},
    domain: {label: 'Domain', type: 'text'},
    currentStep: {label: 'Current step', type: 'step'}
  };
  const comparisonLabels = {is:'is', isNot:'is not', contains:'contains', excludes:'does not contain', starts:'starts with', gt:'greater than', lt:'less than', before:'before', after:'after'};
  const conditionComparisons = {
    boolean:['is','isNot'],
    choice:['is','isNot'],
    number:['is','isNot','gt','lt'],
    date:['is','isNot','before','after'],
    text:['is','isNot','contains','excludes','starts'],
    step:['is','isNot']
  };
  function conditionOperators(property) {
    return (conditionComparisons[conditionProperties[property]?.type] || []).map(key=>[key,comparisonLabels[key]]);
  }
  function conditionRule(property = 'emailOpened') {
    const type = conditionProperties[property]?.type;
    return {property,operator:'is',value:type==='boolean'?'true':conditionProperties[property]?.values?.[0] || ''};
  }
  function validConditionRule(rule, steps) {
    const meta = conditionProperties[rule.property], value = String(rule.value ?? '');
    if (!meta || !conditionOperators(rule.property).some(([operator])=>operator===rule.operator) || !value.trim()) return false;
    if (meta.type==='boolean') return ['true','false'].includes(value);
    if (meta.type==='choice') return meta.values.includes(value);
    if (meta.type==='number') return Number.isFinite(Number(value));
    if (meta.type==='date') {
      const date = new Date(value+'T00:00:00Z');
      return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.valueOf()) && date.toISOString().slice(0,10)===value;
    }
    if (meta.type==='step') return steps.some(step=>step.id===value);
    return true;
  }
  function conditionValue(campaign, person, property) {
    const recorded = campaign.contactFacts?.[person.id]?.[property];
    if (recorded !== undefined && recorded !== null && recorded !== '') return recorded;
    if (property==='addedOn') return campaign.addedAt?.[person.id];
    if (property==='currentStep') return campaign.contactPositions?.[person.id];
    if (property==='icpScore') return person.icpScore;
    if (property==='domain') return person.domain || person.email?.split('@')[1] || person.workEmail?.split('@')[1];
    return undefined;
  }
  function matchCondition(rule, actual) {
    if (actual === undefined || actual === null || actual === '') return undefined;
    const type = conditionProperties[rule.property].type;
    const normal = value=>type==='number'?Number(value):type==='date'?String(value).slice(0,10):String(value).trim().toLowerCase();
    const a = normal(actual), b = normal(rule.value);
    if (type==='number' && !Number.isFinite(a)) return undefined;
    switch (rule.operator) {
      case 'is': return a === b;
      case 'isNot': return a !== b;
      case 'contains': return a.includes(b);
      case 'excludes': return !a.includes(b);
      case 'starts': return a.startsWith(b);
      case 'gt':
      case 'after': return a > b;
      case 'lt':
      case 'before': return a < b;
    }
    return undefined;
  }
  function previewConditionSplit(campaign, step, people) {
    const split = {yes:0,no:0,pending:0};
    const rules = step.conditionRules;
    if (!rules?.length || !rules.every(rule=>validConditionRule(rule,campaign.steps))) return null;
    for (const person of people) {
      const matches = rules.map(rule=>matchCondition(rule,conditionValue(campaign,person,rule.property)));
      if (matches.includes(false)) split.no++;
      else if (matches.includes(undefined)) split.pending++;
      else split.yes++;
    }
    return split;
  }
  function conditionSplit(campaign, step, people) {
    const results = campaign.conditionEvaluations?.[step.id];
    const split = {yes:0,no:0,pending:0};
    for (const person of people) {
      const outcome = results?.[person.id];
      split[outcome==='yes'||outcome==='no'?outcome:'pending']++;
    }
    return split;
  }
  const stepWaitHours = s => s.waitHours !== undefined ? Number(s.waitHours) : Number(s.wait || 0) * 24;
  const linkedinAuthored = ['Message','InMail','Voice note'];
  const channelNeedsMessage = s => ['Email','Call','WhatsApp','SMS'].includes(s.channel) ||
    s.channel==='LinkedIn' && linkedinAuthored.includes(s.options?.type || 'Message');
  const stepAuthorsMessage = s => channelNeedsMessage(s) ||
    s.channel==='LinkedIn' && s.options?.type==='Connection request' && s.options?.connectionNote!==false && !!s.body?.trim();
  const mailboxes = [{
    id: 'kartikay',
    email: 'kartikay@sprouts.ai',
    status: 'Healthy',
    cap: 20,
    dns: true
  }, {
    id: 'ankit',
    email: 'ankit@sprouts.ai',
    status: 'Healthy',
    cap: 20,
    dns: true
  }, {
    id: 'sales',
    email: 'sales@getsprouts.ai',
    status: 'Healthy',
    cap: 20,
    dns: false
  }, {
    id: 'hello',
    email: 'hello@getsprouts.ai',
    status: 'Paused',
    cap: 20,
    dns: false,
    bounceRate: 5.4
  }, {
    id: 'outreach',
    email: 'outreach@trysprouts.ai',
    status: 'Warming',
    cap: 20,
    dns: true
  }, {
    id: 'microsoft',
    email: 'morgan@sprouts.ai',
    provider: 'Microsoft 365',
    status: 'Needs reconnect',
    cap: 20,
    rampUp: 5,
    dns: true,
    totalDelivered: 1240
  }];
  const settings = () => ({
    pool: ['kartikay', 'ankit'],
    rotation: 'Round-robin',
    providerMatch: false,
    domainShare: 'No limit',
    daily: 40,
    gap: 6,
    invites: 25,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    start: '09:00',
    end: '17:00',
    timezone: 'Recipient timezone',
    stopReply: true,
    stopAccount: true,
    stopMeeting: true,
    stopBounce: true,
    stopOpen: false,
    stopClick: false,
    trackOpens: true,
    trackClicks: true,
    plain: false,
    unsubscribe: true,
    verify: true,
    suppression: '',
    linkedinSeats: ['Kartikay', 'Priya'],
    phone: 'Local presence',
    signature: '',
    voice: 'Professional',
    weights: {
      kartikay: 50,
      ankit: 50
    }
  });
  function step(channel = 'Email', name) {
    return {
      id: uid(),
      channel,
      name: name || {
        Wait: 'Wait',
        Condition: 'Check engagement',
        Action: 'Notify account owner',
        Task: 'Task'
      }[channel] || channel + ' introduction',
      wait: 0,
      mode: 'AI per contact',
      subject: channel === 'Email' ? 'A thought for {company}' : '',
      body: ['Wait', 'Condition', 'Action', 'Task'].includes(channel) ? '' : 'Hi {first|there},\n\nI noticed {signal|your recent activity}. Would a short conversation about your team’s priorities be useful?\n\n{signature}',
      variant: '',
      options: {
        thread: 'New thread',
        reply: 'Stop everything',
        ab: false,
        type: channel === 'LinkedIn' ? 'Connection request' : 'Message',
        ...(channel === 'LinkedIn' ? {connectionNote:false} : {}),
        warmup: 'Nothing',
        skipConnected: true,
        advanceOnAccept: true,
        callMode: 'Rep dialer',
        lines: '3',
        voice: 'Ava',
        handoff: true,
        voicemail: true,
        record: true,
        local: true,
        template: 'Approved template',
        optIn: true,
        media: false,
        number: 'Local presence',
        stop: true,
        ...(channel==='Task'?{taskType:'To-do',assignee:'You',due:''}:{})
      },
      condition: conditions[0],
      yes: 'Next step',
      no: 'Exit campaign',
      action: 'Notify account owner',
      target: '',
      assignee: 'Savant'
    };
  }
  function template(type) {
    let rows = type === 'blank' ? [] : type === 'signal' ? [step('Email', 'Relevant introduction'), step('LinkedIn', 'Connection request'), step('Condition', 'Connection accepted?'), step('LinkedIn', 'LinkedIn follow-up'), step('Email', 'Value follow-up'), step('Call', 'Confirm fit')] : type === 'event' ? [step('Email', 'Thanks for joining'), step('LinkedIn', 'Continue the conversation'), step('Email', 'Recording and next step')] : [step('Email', 'Relevant introduction'), step('Email', 'A useful follow-up'), step('Email', 'Close the loop')];
    rows.forEach((s, i) => s.wait = i ? 2 : 0);
    if (type === 'signal') {
      rows[1].options.type = 'Connection request';
      rows[2].condition = 'Accepted the connection';
      rows[2].yes = rows[3].id;
      rows[2].no = rows[4].id;
    }
    return rows;
  }
  function create(name, type = 'blank') {
    return {
      id: uid(),
      name: name || 'Untitled campaign',
      owner: 'You',
      goal: '',
      status: 'Draft',
      steps: template(type),
      segmentIds: [],
      pausedSegments: [],
      contactIds: [],
      excluded: [],
      messages: {},
      subjects: {},
      sourcePeople: [],
      senders: {},
      settings: settings(),
      metrics: {
        sent: 0,
        delivered: 0,
        replies: 0,
        meetings: 0,
        bounced: 0
      },
      log: [],
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      archived: false
    };
  }
  function seed(contactIds = [], segmentIds = []) {
    return ['Champion job-change win-back', 'Pricing-intent fast follow', 'Enterprise FinTech outbound', 'Closed-lost re-engage'].map((name, i) => {
      let c = create(name, i < 2 ? 'signal' : 'email');
      c.id = 'campaign-' + (i + 1);
      c.owner = ['Priya Natarajan', 'You', 'Marcus Hale', 'You'][i];
      c.status = ['Running', 'Running', 'Paused', 'Draft'][i];
      c.contactIds = contactIds.slice(i * 4, i * 4 + 8);
      if (segmentIds[i]) c.segmentIds = [segmentIds[i]];
      c.goal = ['Reconnect with champions in a new role', 'Follow up with qualified pricing visitors', 'Start relevant conversations with FinTech leaders', 'Revisit closed-lost opportunities'][i];
      c.metrics = i === 3 ? c.metrics : {
        sent: [164, 238, 116][i],
        delivered: [160, 232, 111][i],
        replies: [17, 26, 8][i],
        meetings: [6, 9, 2][i],
        bounced: [4, 6, 5][i]
      };
      c.demo = true;
      c.settings.signature='Kartikay\nSprouts.ai';
      // Only initialise new demo campaigns. Loading saved campaigns never calls
      // seed(), so an edited sequence or owner remains the user's choice.
      const snapshot = resultsSnapshot(c);
      if (snapshot) c.steps = snapshot.steps.map(({channel, name}, index) => {
        const s = step(channel, name);
        s.wait = index ? 2 : 0;
        if (channel === 'LinkedIn' && name === 'Connection request') s.options.type = 'Connection request';
        return s;
      });
      if (snapshot) {
        // Bind the preview's current positions to actual step IDs, independently of result totals.
        const slots = [0, 0, 0, 1, 1, 2, Math.max(0, c.steps.length - 1)];
        c.contactPositions = Object.fromEntries(c.contactIds.slice(0, slots.length).map((id, index) => [
          id, c.steps[slots[index]].id
        ]));
        c.sampleContactPositions = true;
      }
      return c;
    });
  }
  // Historical demo snapshots from the main prototype. Never infer delivery
  // from the editable canvas or attach history to a newly created/duplicated campaign.
  function resultsSnapshot(c) {
    if (!c.demo) return null;
    const samples = {
      'campaign-1': [38, 8, [
        ['Email', 'Congrats on the new role', 38, 29, 5],
        ['LinkedIn', 'Connection request', 33, null, 0],
        ['Email', 'What your old team saw', 30, 19, 3],
        ['Call', 'Call task · champion', 9, null, 0]
      ]],
      'campaign-2': [41, 9, [
        ['LinkedIn', 'Connection request', 41, null, 0],
        ['Email', 'Intro email', 41, 33, 6],
        ['LinkedIn', 'Follow-up message', 28, null, 4],
        ['Email', 'Value follow-up', 35, 21, 3],
        ['Call', 'Call task · economic buyer', 12, null, 0]
      ]],
      'campaign-3': [120, 10, [
        ['Email', 'Compliance-ready enrichment', 120, 74, 4],
        ['Email', 'Peer proof · Brex', 112, 61, 3],
        ['Email', 'Data residency answer', 104, 48, 2],
        ['Email', 'Pricing for regulated teams', 96, 37, 1],
        ['Email', 'Close the loop', 90, 30, 0]
      ]]
    };
    const sample = samples[c.id];
    if (!sample) return null;
    const [enrolled, replies, rows] = sample;
    const pct = (n, d) => d ? Math.round(n / d * 100) : 0;
    const meetings = Math.round(replies / 3), channels = new Map();
    const steps = rows.map(([channel, name, reached, opened, replied], i) => {
      const a = channels.get(channel) || {channel, sent:0, opened:0, replied:0, hasOpens:false};
      a.sent += reached; a.opened += opened || 0; a.replied += replied;
      a.hasOpens ||= opened !== null; channels.set(channel, a);
      return {channel, name, reached, reach:pct(reached, rows[0][2]),
        drop:i ? Math.max(0, pct(rows[i-1][2] - reached, rows[i-1][2])) : 0,
        reply:pct(replied, reached)};
    });
    return {enrolled, replyRate:pct(replies,enrolled), meetings, response:'1.4d',
      funnel:[['Enrolled',enrolled,'ink'],['Contacted',enrolled,'accent'],
        ['Opened',Math.round(enrolled*.7),'warn'],['Replied',replies,'accent'],['Meeting',meetings,'accent']]
        .map(([label,value,tone])=>({label,value,tone,percent:pct(value,enrolled)})),
      channels:[...channels.values()].map(a=>({channel:a.channel,sent:a.sent,
        open:a.hasOpens ? pct(a.opened,a.sent)+'%' : '—',
        reply:a.channel==='Call' ? '—' : pct(a.replied,a.sent)+'%'})), steps};
  }
  function recipientIds(c, segments) {
    return [...new Set(c.contactIds.concat(c.segmentIds.filter(id => !c.pausedSegments.includes(id)).flatMap(id => segments.find(s => s.id === id)?.contactIds || [])))].filter(id => !c.excluded.includes(id));
  }
  const emailAddress = value => String(value || '').trim();
  const usableEmail = value => /^[^\s@*•]+@[^\s@]+\.[^\s@]+$/.test(emailAddress(value));
  function suppliedCampaignEmail(person) {
    const email = emailAddress(person.email);
    if (!person.importedFromCampaign || !usableEmail(email)) return false;
    // Older imports only recorded that the contact came from Campaigns.
    if (person.campaignSuppliedEmail == null) return !person.sampleFields?.email;
    return email.toLowerCase() === person.campaignSuppliedEmail.toLowerCase();
  }
  function canVerifyEmail(person) {
    return suppliedCampaignEmail(person) && !person.verified
      && !['verified', 'catch-all', 'verification-failed'].includes(person.emailStatus);
  }
  function emailVerificationQuote(people) {
    const byEmail = new Map();
    for (const person of people.filter(canVerifyEmail)) {
      const email = emailAddress(person.email).toLowerCase();
      if (!byEmail.has(email)) byEmail.set(email, {email, ids: []});
      const {ids} = byEmail.get(email);
      if (!ids.includes(person.id)) ids.push(person.id);
    }
    return [...byEmail.values()];
  }
  function sampleEmailVerification(email) {
    // The reserved .invalid domain supplies a repeatable negative fixture.
    return /\.invalid$/i.test(email) ? 'verification-failed' : 'verified';
  }
  function isCallBlocked(person, entries, accountDomain) {
    if (person.optedOut) return true;
    const email = String(person.email || '').trim().toLowerCase();
    const phone = String(person.phone || '').replace(/\D/g, '');
    const domains = [email.includes('@') ? email.split('@').pop() : '', person.companyDomain, person.domain, accountDomain]
      .filter(Boolean).map(value => String(value).trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].replace(/\.$/, ''));
    return entries.some(entry => {
      const key = String(entry.key || '').trim().toLowerCase();
      if (entry.contactId != null && String(entry.contactId) === String(person.id)) return true;
      if (key.startsWith('contact:')) return key.slice(8) === String(person.id).toLowerCase();
      if (key.startsWith('email:')) return !!email && key.slice(6) === email;
      if (key.startsWith('phone:')) return !!phone && key.slice(6).replace(/\D/g, '') === phone;
      if (!key.startsWith('domain:')) return false;
      const domain = key.slice(7).replace(/^www\./, '');
      return !!domain && domains.some(value => value === domain || value.endsWith('.' + domain));
    });
  }
  function eligible(c, people) {
    const needsEmail = c.steps.some(s => s.channel === 'Email');
    const suppressed = c.settings.suppression.split(/[\n,]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
    return people.filter(p => {
      const email = String(p.email || '').trim();
      if (p.optedOut || suppressed.some(x => email.toLowerCase().includes(x) || String(p.company || '').toLowerCase() === x)) return false;
      if (!needsEmail) return true;
      // Verification and catch-all consent cannot supply a missing address.
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
      if (p.emailStatus === 'verification-failed') return false;
      return p.emailStatus === 'catch-all' ? (c.catchAllApproved || []).includes(p.id) : !c.settings.verify || p.verified;
    });
  }
  // Pure allocation: callers persist the returned ID before allocating the next
  // contact. Pass the complete audience IDs as the fourth argument for segments.
  function senderForContact(c, p, boxes = mailboxes, allRecipientIds) {
    const normalize = value => String(value ?? '').trim().toLowerCase();
    const domain = mailbox => normalize(mailbox.email).split('@')[1] || '';
    const selected = [...new Set(c.settings.pool || [])].map(id => boxes.find(m => m.id === id)).filter(m => m && m.status === 'Healthy' && m.dns && domain(m));
    const assignments = c.senders || {};
    const explicit = selected.find(m => m.id === assignments[p.id]);
    if (explicit) return explicit.id;
    const excluded = new Set((c.excluded || []).map(String));
    const ids = new Set((allRecipientIds || [...(c.contactIds || []), ...Object.keys(assignments)]).map(String).filter(id => !excluded.has(id)));
    if (!excluded.has(String(p.id))) ids.add(String(p.id));
    if (excluded.has(String(p.id))) return null;
    const counts = new Map(), domains = new Map();
    for (const [personId, mailboxId] of Object.entries(assignments)) {
      if (personId === String(p.id) || !ids.has(personId)) continue;
      const mailbox = boxes.find(m => m.id === mailboxId);
      if (!mailbox) continue;
      counts.set(mailboxId, (counts.get(mailboxId) || 0) + 1);
      domains.set(domain(mailbox), (domains.get(domain(mailbox)) || 0) + 1);
    }
    const share = c.settings.domainShare ?? 'No limit';
    if (!['No limit', '50%', '35%'].includes(share)) return null;
    const limit = share === 'No limit' ? Infinity : Math.floor(ids.size * parseInt(share, 10) / 100);
    let candidates = selected.filter(m => (domains.get(domain(m)) || 0) < limit);
    const providerId = value => {
      const key = normalize(value).replace(/[ ._-]/g, '');
      if (['google', 'googleworkspace', 'gmail', 'gsuite', 'googlemail'].includes(key)) return 'google';
      if (['microsoft', 'microsoft365', 'office365', 'outlook', 'exchange', 'outlookcom'].includes(key)) return 'microsoft';
      return ['', 'unknown', 'other', 'notavailable'].includes(key) ? null : key;
    };
    if (c.settings.providerMatch) {
      const recipientDomain = normalize(p.email).split('@')[1];
      const recipientProvider = providerId(p.emailProvider) || (['gmail.com', 'googlemail.com'].includes(recipientDomain) ? 'google' : ['outlook.com', 'hotmail.com', 'live.com', 'msn.com'].includes(recipientDomain) ? 'microsoft' : null);
      if (recipientProvider) candidates = candidates.filter(m => providerId(m.provider || 'Google Workspace') === recipientProvider);
    }
    if (c.settings.rotation === 'Account owner') {
      const owner = normalize(typeof p.owner === 'object' ? p.owner?.name || p.owner?.email || p.owner?.id : p.owner);
      const owned = candidates.find(m => owner && [normalize(typeof m.owner === 'object' ? m.owner?.name || m.owner?.email || m.owner?.id : m.owner), normalize(m.email).split('@')[0]].includes(owner));
      if (owned) return owned.id;
    }
    if (c.settings.rotation === 'Weighted by health') {
      const weight = m => Number(c.settings.weights?.[m.id] ?? 1);
      candidates = candidates.filter(m => Number.isFinite(weight(m)) && weight(m) > 0);
      candidates.sort((a,b) => ((counts.get(a.id) || 0) + 1) / weight(a) - ((counts.get(b.id) || 0) + 1) / weight(b));
    } else candidates.sort((a,b) => (counts.get(a.id) || 0) - (counts.get(b.id) || 0));
    return candidates[0]?.id || null;
  }
  function checks(c, people, boxes = mailboxes) {
    const eligibleContacts = eligible(c, people);
    let active = boxes.filter(m => c.settings.pool.includes(m.id) && m.status === 'Healthy');
    const messages = c.steps.filter(stepAuthorsMessage);
    let errors = [];
    const add = (ok, text, tab) => {
      if (!ok) errors.push({
        text,
        tab
      });
    };
    add(c.name.trim().length > 0, 'Give this campaign a name.', 'settings');
    add(people.length > 0, 'Add at least one contact or a populated segment.', 'audience');
    add(eligible(c, people).length > 0, 'No eligible contacts. Review verification and exclusions.', 'audience');
    add(c.steps.some(s=>!['Wait','Condition','Action'].includes(s.channel)), 'Add at least one message, call or task step.', 'flow');
    add(messages.every(s => (!channelNeedsMessage(s) || s.body.trim()) && (s.channel !== 'Email' || s.subject.trim())), 'Complete every message and email subject.', 'flow');
    const renderedMessages = messages.flatMap(s=>eligibleContacts.map(p=>{
      const subject=c.subjects?.[p.id]?.[s.id] ?? s.subject;
      const variantSubject=c.variantSubjects?.[p.id]?.[s.id] ?? s.options.variantSubject ?? subject;
      return {
        channel:s.channel,
        body:personalize(c.messages?.[p.id]?.[s.id] ?? s.body,p,c,s),
        subject:personalize(subject,p,c,s),
        variant:s.options.ab?personalize(c.messageVariants?.[p.id]?.[s.id]??s.variant,p,c,s):null,
        variantSubject:s.channel==='Email'&&s.options.ab?personalize(variantSubject,p,c,s):null
      };
    }));
    add(renderedMessages.every(message=>[message.body,message.subject,message.variant,message.variantSubject].every(copy=>!copy||!/[{}]/.test(copy))), 'Resolve message variables or add fallback values before starting.', 'flow');
    add(renderedMessages.every(message=>message.body.trim()&&(message.channel!=='Email'||message.subject.trim())&&
      (message.variant===null||message.variant.trim())&&(message.variantSubject===null||message.variantSubject.trim())
    ), 'Complete each contact’s rendered message, email subject, and enabled variant before starting.', 'flow');
    add(c.settings.days.length > 0 && c.settings.start < c.settings.end, 'Choose sending days and a valid delivery window.', 'settings');
    add(Number.isInteger(+c.settings.daily) && +c.settings.daily > 0 && +c.settings.daily <= 1000, 'Set a daily enrollment cap between 1 and 1,000.', 'settings');
    if(c.steps.some(s=>s.channel==='LinkedIn')){
      add(eligibleContacts.every(p=>!c.linkedinSenders?.[p.id]||c.settings.linkedinSeats.includes(c.linkedinSenders[p.id])), 'A contact’s assigned LinkedIn seat is unavailable. Restore the seat or choose another from the contact’s message drafts.', 'audience');
    }
    if (messages.some(s => s.channel === 'Email')) {
      add(active.length > 0, 'Select a healthy sending mailbox.', 'settings');
      add(active.every(m => m.dns), 'A selected sending domain fails DNS checks.', 'settings');
      add(active.reduce((n, m) => n + m.cap, 0) >= +c.settings.daily, 'Daily enrollment exceeds healthy mailbox capacity.', 'settings');
      add(c.settings.unsubscribe, 'Turn on the unsubscribe link.', 'settings');
      add(eligibleContacts.every(p => !c.senders?.[p.id] || active.some(m => m.id === c.senders[p.id] && m.dns)), 'A contact’s assigned sending mailbox is unavailable. Restore the mailbox or choose another from the contact’s message drafts.', 'audience');
    }
    if (c.steps.some(s => s.channel === 'LinkedIn')) add(c.settings.linkedinSeats.length > 0, 'Select a LinkedIn seat.', 'settings');
    const sequence = c.steps.filter(s => !s.branchOf);
    const branchActions = c.steps.filter(s => s.branchOf);
    add(branchActions.every(s => ['yes','no'].includes(s.branchPath) && s.channel !== 'Condition' && sequence.some(parent => parent.id === s.branchOf && parent.channel === 'Condition')) &&
      new Set(branchActions.map(s => s.branchOf + ':' + s.branchPath)).size === branchActions.length, 'A branch action has an invalid or duplicate destination.', 'flow');
    add(sequence.every((s, i) => s.channel !== 'Condition' || [s.yes, s.no].every(t => ['Next step', 'Exit campaign'].includes(t) || sequence.slice(i + 1).some(x => x.id === t))), 'A condition points to a missing or earlier step.', 'flow');
    add(c.steps.every(s => s.channel !== 'Action' || s.action !== 'Move to another campaign' || !!s.target && s.target !== c.id), 'Choose a different campaign as the move-campaign destination.', 'flow');
    add(c.steps.every(s => s.waitHours===undefined
      ? Number.isFinite(+s.wait) && +s.wait >= 0 && +s.wait <= 90
      : Number.isInteger(+s.waitHours) && +s.waitHours >= 0 && +s.waitHours <= 2160
    ), 'Wait times must be between 0 and 90 days.', 'flow');
    add(sequence.every(s=>s.channel!=='Condition'||s.conditionRules===undefined||
      s.conditionRules.length>0&&s.conditionRules.every(rule=>validConditionRule(rule,c.steps))&&Number.isInteger(s.monitorHours)&&s.monitorHours>=1&&s.monitorHours<=2160
    ), 'Complete all condition values and choose a valid monitoring window.', 'flow');
    add(messages.every(s => !s.options.ab || s.variant.trim()), 'Complete variant B for each enabled A/B test.', 'flow');
    add(+c.settings.gap >= 1 && +c.settings.gap <= 120, 'Set an email gap between 1 and 120 minutes.', 'settings');
    add(+c.settings.invites >= 1 && +c.settings.invites <= 100, 'Set invitations per seat between 1 and 100.', 'settings');
    add(c.settings.rotation !== 'Weighted by health' || c.settings.pool.every(id => Number.isFinite(+(c.settings.weights?.[id] ?? 1)) && +(c.settings.weights?.[id] ?? 1) > 0), 'Mailbox weights must be greater than zero.', 'settings');
    add(['No limit','50%','35%'].includes(c.settings.domainShare ?? 'No limit'), 'Choose a domain share limit of 35%, 50%, or No limit.', 'settings');
    return errors;
  }
  function transition(c, next) {
    const allowed = {
      Draft: ['Running', 'Scheduled'],
      Scheduled: ['Draft', 'Running'],
      Running: ['Paused', 'Completed', 'Failed'],
      Paused: ['Running', 'Completed'],
      Failed: ['Paused'],
      Completed: []
    };
    if (!allowed[c.status]?.includes(next)) throw Error('Invalid campaign transition');
    c.status = next;
    c.updated = new Date().toISOString();
    c.log.unshift({
      at: c.updated,
      text: next === 'Running' ? 'Campaign running in prototype mode. Nothing sent.' : 'Campaign ' + next.toLowerCase() + '.'
    });
    return c;
  }
  function duplicate(c) {
    let out = clone(c),
      mapping = new Map(c.steps.map(s => [s.id, uid()]));
    out.id = uid();
    out.name = c.name + ' (copy)';
    out.owner = 'You';
    out.status = 'Draft';
    out.archived = false;
    delete out.channelNotice;
    out.steps = out.steps.map(s => ({
      ...s,
      id: mapping.get(s.id),
      yes: mapping.get(s.yes) || s.yes,
      no: mapping.get(s.no) || s.no,
      ...(s.conditionRules ? {conditionRules:s.conditionRules.map(rule=>rule.property==='currentStep'
        ? {...rule,value:mapping.get(rule.value)||rule.value}
        : clone(rule))} : {}),
      ...(s.branchOf ? {branchOf: mapping.get(s.branchOf)} : {})
    }));
    delete out.approvals;
    out.catchAllApproved = [];
    out.messages = {};
    out.subjects = {};
    out.variantSubjects = {};
    out.senders = {};
    out.linkedinSenders = {};
    out.messageVariants = {};
    delete out.editorDetails;
    out.contactStates = {};
    delete out.contactPositions;
    delete out.sampleContactPositions;
    delete out.conditionEvaluations;
    out.addedAt = {};
    out.metrics = {
      sent: 0,
      delivered: 0,
      replies: 0,
      meetings: 0,
      bounced: 0
    };
    out.log = [];
    out.created = out.updated = new Date().toISOString();
    delete out.scheduledAt;
    delete out.demo;
    return out;
  }
  function personalize(text, p, c, step, mailbox) {
    const mailboxSignature = step?.channel === 'Email' && typeof mailbox?.signature === 'string';
    const vars = Object.assign(Object.create(null), {
      first: String(p.name || '').trim().split(/\s+/)[0],
      last: String(p.name || '').trim().split(/\s+/).slice(1).join(' '),
      name: p.name,
      title: p.title || p.role,
      email: p.email || p.workEmail,
      linkedin: p.linkedinUrl || p.linkedin,
      company: p.company,
      signal: p.signal || '',
      email_1: p.email_1 || 'Hi {first|there}, I thought a short conversation about {company|your team} might be useful.',
      email_2: p.email_2 || 'Hi {first|there}, following up in case this is relevant for {company|your team}.',
      email_3: p.email_3 || 'Hi {first|there}, happy to reconnect when the timing is right.',
      linkedin_1: p.linkedin_1 || 'Hi {first|there}, I would like to connect and compare ideas.',
      linkedin_2: p.linkedin_2 || 'Thanks for connecting, {first|there}. Would a quick conversation be useful?',
      linkedin_3: p.linkedin_3 || 'Hi {first|there}, following up in case this is relevant for your team.',
      signature: mailboxSignature ? mailbox.signature : c.settings.signature,
      opener: 'I noticed your team’s recent activity.',
      why_now: 'This may be a useful time to compare approaches.',
      proof: 'We help teams bring prospect research and outreach into one workflow.',
      ask: 'Would a short conversation be useful?',
      pain: 'manual prospect research',
      trend_evidence: 'recent account activity'
    });
    if(step?.parts)Object.assign(vars,step.parts);
    if(mailboxSignature)vars.signature=mailbox.signature;
    if(step?.mode==='Message parts')for(const key of ['opener','why_now','proof','ask'])vars[key]=step.parts?.[key] ?? '';
    const resolve=(value,seen=new Set(),depth=0)=>{
      const source=String(value ?? '');
      if(depth>24)return {text:source,unresolved:true};
      let output='',unresolved=false;
      for(let i=0;i<source.length;){
        if(source[i]!=='{'){output+=source[i++];continue;}
        let end=i+1,level=1;
        for(;end<source.length&&level;end++){if(source[end]==='{')level++;else if(source[end]==='}')level--;}
        if(level){output+=source.slice(i);unresolved=true;break;}
        const token=source.slice(i,end),raw=token.slice(1,-1);
        let split=-1,nested=0;
        for(let j=0;j<raw.length;j++){if(raw[j]==='{')nested++;else if(raw[j]==='}')nested--;else if(raw[j]==='|'&&!nested){split=j;break;}}
        const key=(split<0?raw:raw.slice(0,split)).trim(),fallback=split<0?undefined:raw.slice(split+1),replacement=vars[key];
        let result={text:token,unresolved:true};
        if(Object.prototype.hasOwnProperty.call(vars,key)&&(replacement!=='' || key==='signature')&&replacement!==null&&replacement!==undefined&&!seen.has(key))result=resolve(replacement,new Set([...seen,key]),depth+1);
        if(result.unresolved&&fallback!==undefined)result=resolve(fallback,seen,depth+1);
        output+=result.text;unresolved ||= result.unresolved;i=end;
      }
      return {text:output,unresolved};
    };
    return resolve(text).text;
  }
  function draftBody(text, p, c, step, mailbox) {
    const voice = mailbox?.voice;
    let source = text;
    if (step.channel === 'Email' && step.mode === 'AI per contact' && voice) {
      source = text.replace(/^Hi {first|there},/, voice === 'Professional' ? 'Hello {first|there},' : 'Hi {first|there},');
      const request = 'Would a short conversation about your team’s priorities be useful?';
      if (voice === 'Conversational') source = source.replace(request,'Would you be open to comparing notes?');
      if (voice === 'Concise') source = source.replace(request,'Open to a quick chat?');
    }
    return personalize(source,p,c,step,mailbox).trim();
  }
  function fromMessageDraft(d, known) {
    if (!Array.isArray(d?.recipients) || !d.recipients.length || !Array.isArray(d.stepIds) || !d.content) throw Error('No saved message draft to import.');
    const c = create('AI message draft');
    c.sourceDraft = d.createdAt;
    c.goal = d.prompt || '';
    c.settings.voice = d.tone || 'Professional';
    c.steps = d.stepIds.map((id, i) => {
      const channel = id.startsWith('email') ? 'Email' : id.startsWith('linkedin') ? 'LinkedIn' : 'Call',
        s = step(channel);
      s.wait = i ? 3 : 0;
      s.name = channel + ' ' + (i + 1);
      s.sourceStep = id;
      const first = d.content[d.recipients[0].id]?.[id];
      s.subject = first?.subject || s.subject;
      s.body = first?.body || s.body;
      return s;
    });
    d.recipients.forEach((p, i) => {
      const found = known.find(k => k.name === p.name && k.company === p.account),
        id = found?.id || -(Date.now() + i);
      if (!found) c.sourcePeople.push({
        id,
        name: p.name,
        title: p.title || 'Contact',
        company: p.account || 'Account',
        email: p.email || '',
        verified: !!p.verified,
        photo: p.photo || '',
        signal: p.signal || ''
      });
      c.contactIds.push(id);
      c.messages[id] = {};
      c.subjects[id] = {};
      c.steps.forEach(s => {
        const copy = d.content[p.id]?.[s.sourceStep];
        if (copy) {
          c.messages[id][s.id] = copy.body || '';
          c.subjects[id][s.id] = copy.subject || s.subject;
        }
      });
    });
    return c;
  }
  function flowText(steps) {
    return steps.filter(s=>!s.branchOf).map((s,i)=>`${i+1}. ${s.name} — ${s.description||s.channel} @${s.assignee||'Savant'}`).join('\n');
  }
  function parseFlowText(text, previous) {
    const used=new Set();
    const result=String(text).split('\n').filter(l=>l.trim()).map((line,i)=>{
      const match=line.trim().match(/^(?:\d+[.)]\s*)?(.+?)(?:\s+[—–-]\s+(.*?))?(?:\s+@([\w ]+))?$/);
      if(!match)throw Error('Check the format on line '+(i+1)+'.');
      const name=match[1].trim(), old=previous.find(s=>!s.branchOf&&s.name.toLowerCase()===name.toLowerCase()&&!used.has(s.id));
      let s;
      if(old){s=clone(old);used.add(old.id);}else{
        const channel=stepFamilies.find(ch=>ch.toLowerCase()===name.toLowerCase());
        if(channel==='Condition')throw Error('Add a Condition from the canvas so you can configure its branches.');
        if(!channel)throw Error('Unknown step “'+name+'”. Use an existing step name or a channel: '+stepFamilies.filter(ch=>ch!=='Condition').join(', ')+'.');
        s=step(channel,name);s.waitHours=0;
      }
      s.description=(match[2]||s.description||s.channel).trim();s.assignee=(match[3]||s.assignee||'Savant').trim();return s;
    });
    const ids=new Set(result.map(s=>s.id));
    result.forEach(s=>{if(!['Next step','Exit campaign'].includes(s.yes)&&!ids.has(s.yes))s.yes='Next step';if(!['Next step','Exit campaign'].includes(s.no)&&!ids.has(s.no))s.no='Exit campaign';});
    return result.flatMap(s=>[s,...previous.filter(child=>child.branchOf===s.id).map(clone)]);
  }
  return {
    resultsSnapshot,
    flowText,
    parseFlowText,
    fromMessageDraft,
    clone,
    uid,
    channels,
    stepFamilies,
    stepWaitHours,
    stepAuthorsMessage,
    channelNeedsMessage,
    conditions,
    conditionProperties,
    conditionOperators,
    conditionRule,
    validConditionRule,
    conditionSplit,
    previewConditionSplit,
    mailboxes,
    settings,
    step,
    template,
    create,
    seed,
    recipientIds,
    usableEmail,
    suppliedCampaignEmail,
    canVerifyEmail,
    emailVerificationQuote,
    sampleEmailVerification,
    isCallBlocked,
    eligible,
    senderForContact,
    checks,
    transition,
    duplicate,
    personalize,
    draftBody
  };
});
