/* Savant Studio: deterministic local interaction examples, without a model or CRM request.
   Integration: load after the header; see window.SavantStudio and the events below. */
(() => {
  'use strict';
  if (window.SavantStudio) return;
  const states = new Map();
  const jobs = new Map();
  const drafts = new Map();
  const planDrafts = new Map();
  const segmentDrafts = new Map();
  const ENRICHMENT_CREDITS_PER_CONTACT = 1; // Preview estimate; replace with the pricing response in production.
  let planDrag = null;
  const SEARCH = 'Find VP-and-above contacts at AI companies in the Bay Area.';
  const REFINE = 'Only people who previously worked at frontier LLM companies.';
  const BASE = { key: 'ai-bay-area', query: SEARCH, count: 24, filters: ['VP and above', 'AI companies', 'Bay Area'] };
  const FRONTIER = { key: 'frontier-llm', query: SEARCH + ' ' + REFINE, count: 8, filters: [...BASE.filters, 'Previously at a frontier LLM company'] };
  const INITIAL = { key: 'initial', query: '', count: 0, filters: [] };
  const copy = value => JSON.parse(JSON.stringify(value));
  const id = () => 'studio-' + (window.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const icon = name => typeof SavantLucide !== 'undefined' ? SavantLucide[name] || '' : '';
  const creditIcon = '<svg class="studio-credit-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 16C5.68629 16 3 13.3137 3 10C3 6.68629 5.68629 4 9 4C11.4597 4 13.5737 5.48012 14.5 7.59829M21 14C21 17.3137 18.3137 20 15 20C12.3841 20 10.1591 18.3259 9.33811 15.9906C9.11911 15.3677 9 14.6978 9 14C9 10.7998 11.5055 8.1847 14.6619 8.00937C14.7738 8.00315 14.8865 8 15 8C18.3137 8 21 10.6863 21 14Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function availableSegments() {
    try { return (parent.SproutsSegments?.list?.() || []).filter(item => !item.archived && item.id && item.name).map(item => ({ id: String(item.id), name: String(item.name), mode: item.mode === 'dynamic' ? 'Dynamic' : 'Static', symbol: String(parent.SproutsSegments.emoji?.(item.name) || '🗂️') })); }
    catch { return []; }
  }
  const api = () => window.SavantChat;
  const current = () => api()?.getCurrent?.();
  const isCurrent = chatId => current()?.id === chatId;
  let lastChatId = null;
  let focusEpoch = 0;

  function state(chatId) {
    if (!states.has(chatId)) states.set(chatId, { result: copy(INITIAL), previous: null, revision: 0, savedLists: [] });
    return states.get(chatId);
  }
  function append(chatId, text, widget) {
    if (!isCurrent(chatId)) return null;
    const message = { id: id(), role: 'assistant', text };
    if (widget) message.widget = { status: 'pending', ...widget };
    api().append(message);
    return message.id;
  }
  function patch(chatId, messageId, widgetPatch) {
    if (!isCurrent(chatId)) return;
    const message = current().messages.find(item => item.id === messageId);
    if (message?.widget) api().updateMessage(messageId, { widget: { ...message.widget, ...widgetPatch } });
  }
  function captureFocus() {
    const element = document.activeElement;
    const widgetId = element?.closest?.('[data-studio-widget]')?.dataset.studioWidget;
    const stop = element?.id === 'topbar-work-stop';
    return widgetId || stop ? { element, widgetId, stop, epoch: focusEpoch, chatId: current()?.id } : null;
  }
  function focusMessage(messageId, ticket) {
    if (!ticket) return;
    const restore=() => {
      if (!isCurrent(ticket.chatId)) return;
      const active = document.activeElement;
      const activeWidget = active?.closest?.('[data-studio-widget]')?.dataset.studioWidget;
      const remainedRelated = active === ticket.element || (ticket.widgetId && activeWidget === ticket.widgetId) || active?.id === 'topbar-work-stop';
      const lostToRender = (!active || active === document.body || active === document.documentElement) && focusEpoch === ticket.epoch;
      if (!remainedRelated && !lostToRender) return;
      const slot = [...document.querySelectorAll('[data-studio-widget]')].find(node => node.dataset.studioWidget === messageId);
      if(slot?.inert){
        const settled=event=>{if(event.detail?.messageId!==messageId)return;document.removeEventListener('savant-widget-settled',settled);requestAnimationFrame(restore);};
        document.addEventListener('savant-widget-settled',settled);return;
      }
      if (slot) { slot.tabIndex = -1; slot.focus({ preventScroll: true }); }
    };
    requestAnimationFrame(restore);
  }
  function publish(chatId, snapshot) {
    if (isCurrent(chatId)) document.dispatchEvent(new CustomEvent('savant-results-change', { detail: copy(snapshot) }));
  }
  function setResults(chatId, snapshot, keepPrevious = true) {
    const s = state(chatId);
    s.previous = keepPrevious && s.result.key !== 'initial' ? copy(s.result) : null;
    s.result = copy(snapshot);
    s.revision += 1;
    if (isCurrent(chatId)) current().messages.filter(message => message.widget?.type === 'undo' && message.widget.status === 'pending').forEach(message => {
      patch(chatId, message.id, { status: 'superseded', outcome: 'A newer result set is now shown' });
    });
    publish(chatId, s.result);
    return s;
  }
  function expirePending(chatId) {
    if (!isCurrent(chatId)) return;
    const ids = current().messages.filter(message => message.widget?.status === 'pending' && ['question', 'permission', 'confirmation', 'plan', 'retry'].includes(message.widget.type)).map(message => message.id);
    ids.forEach(messageId => { planDrafts.delete(messageId); patch(chatId, messageId, { status: 'superseded', outcome: 'Replaced by your newer request' }); });
    planDrag = null;
  }

  function run(chatId, label, intent, finish, options = {}) {
    cancel(chatId, { quiet: true });
    if (!isCurrent(chatId)) return;
    const token = id();
    const job = { token, intent: copy(intent), onCancel: options.onCancel, timer: null, phases: [], activity: options.activity !== false, cancelReceipt: options.cancelReceipt !== false };
    jobs.set(chatId, job);
    api().setWorking(true, label);
    const steps = options.steps?.length ? options.steps : intent.kind === 'refine'
      ? [label, 'Matching frontier LLM experience…', 'Preparing refined results…']
      : intent.kind === 'search'
        ? [label, 'Matching role and location…', 'Preparing your results…'] : [label];
    if (job.activity) window.SavantActivity?.start({ label, steps });
    else window.SavantActivity?.cancel();
    options.onPhase?.(0, steps[0]);
    const delay = options.delay ?? (steps.length > 1 ? 7000 : 950);
    steps.slice(1).forEach((phase, index) => job.phases.push(setTimeout(() => {
      if (isCurrent(chatId) && jobs.get(chatId)?.token === token) {
        if (job.activity) window.SavantActivity?.phase(phase);
        options.onPhase?.(index + 1, phase);
      }
    }, delay * (index + 1) / steps.length)));
    job.timer = setTimeout(() => {
      if (!isCurrent(chatId) || jobs.get(chatId)?.token !== token) return;
      const complete = () => {
        if (!isCurrent(chatId) || jobs.get(chatId)?.token !== token) return;
        jobs.delete(chatId);
        if (!job.activity) window.SavantActivity?.cancel();
        api().setWorking(false);
        finish();
      };
      if (job.activity && window.SavantActivity?.settle) window.SavantActivity.settle(complete);
      else complete();
    }, delay);
  }
  function cancel(chatId = current()?.id, options = {}) {
    const job = jobs.get(chatId);
    for (const [messageId, draft] of planDrafts) if (draft.chatId === chatId) planDrafts.delete(messageId);
    planDrag = null;
    if (!job) return false;
    clearTimeout(job.timer);
    job.phases.forEach(clearTimeout);
    jobs.delete(chatId);
    if (!isCurrent(chatId)) return true;
    const focusTicket = captureFocus();
    if (!job.activity) window.SavantActivity?.cancel();
    api().setWorking(false);
    job.onCancel?.();
    if (!options.quiet && job.cancelReceipt) {
      const messageId = append(chatId, 'Stopped. Your current results are unchanged.', {
        type: 'retry', intent: job.intent, label: job.intent.kind === 'permission' || job.intent.kind === 'confirmation' ? 'Review again' : 'Try again'
      });
      focusMessage(messageId, focusTicket);
    }
    return true;
  }

  function search(chatId, intent = { kind: 'search' }) {
    run(chatId, 'Finding contacts…', intent, () => {
      setResults(chatId, BASE, false);
      append(chatId, '24 contacts match: VP and above, at AI companies in the Bay Area. They’re ready to review in Global Search.', {
        type: 'followups', items: [
          { label: 'Narrow to frontier LLM experience', action: 'refine' },
          { label: 'Choose a buying role', action: 'question' }
        ]
      });
    });
  }
  function refine(chatId, intent = { kind: 'refine' }) {
    const s = state(chatId);
    if (s.result.key === 'initial') {
      if (intent.withBaseline) {
        // The approved plan explicitly included this baseline. Preserve it so
        // Undo can restore the earlier query/result set after the refinement.
        run(chatId, 'Finding the starting contact set…', { kind: 'search', continuation: 'refine' }, () => {
          setResults(chatId, BASE, false);
          refine(chatId);
        });
        return;
      }
      append(chatId, 'Start with the Bay Area search, then narrow it by previous company experience.', { type: 'followups', items: [{ label: 'Find VP+ contacts at AI companies', action: 'search' }] });
      return;
    }
    if (s.result.key === 'frontier-llm') {
      append(chatId, 'The 8 contacts shown already have frontier LLM company experience.', { type: 'followups', items: [{ label: 'Enrich these contacts', action: 'permission' }, { label: 'Save this list', action: 'confirmation' }] });
      return;
    }
    run(chatId, 'Checking previous company experience…', { kind: 'refine' }, () => {
      const next = setResults(chatId, FRONTIER);
      append(chatId, 'Narrowed to 8 contacts with previous experience at frontier LLM companies. The other filters are unchanged.', {
        type: 'undo', snapshot: copy(next.previous), revision: next.revision,
        items: [{ label: 'Enrich these contacts', action: 'permission' }, { label: 'Save this list', action: 'confirmation' }]
      });
    });
  }
  function undo(chatId, sourceId) {
    if(window.SavantHostClient?.routeIntent(chatId,{kind:'undo',sourceId}))return;
    const focusTicket = captureFocus();
    const s = state(chatId);
    const message = sourceId && current()?.messages.find(item => item.id === sourceId);
    const widget = message?.widget;
    const snapshot = widget?.snapshot || s.previous;
    if (!snapshot || (widget && widget.revision !== s.revision)) {
      if (sourceId) patch(chatId, sourceId, { status: 'superseded', outcome: 'These results have since changed' });
      append(chatId, 'There isn’t an earlier result set to restore in this chat yet.');
      return;
    }
    setResults(chatId, snapshot, false);
    if (sourceId) patch(chatId, sourceId, { status: 'resolved', outcome: 'Previous results restored' });
    const messageId = append(chatId, `The previous ${snapshot.count} contacts are back, with the earlier query and filters restored.`, {
      type: 'followups', items: [{ label: 'Choose a buying role', action: 'question' }, { label: 'Save this list', action: 'confirmation' }]
    });
    focusMessage(messageId, focusTicket);
  }
  function question(chatId, intent = {}) {
    append(chatId, 'Which buying role should I prioritize?', {
      type: 'question', title: 'Which buying role should I prioritize?', count: state(chatId).result.count,
      options: ['Engineering and product', 'Sales and marketing', 'All buying roles'],
      ...(intent.discovery ? {questions:[
        {id:'buyingRole',title:'Which buying role should I prioritize?',description:'Start with the people who matter most for your search.',options:['Engineering and product','Sales and marketing','All buying roles']},
        {id:'seniority',title:'What level of seniority are you looking for?',description:'This helps narrow the people worth reaching out to.',options:['VP and above','Director and above','Any seniority']},
        {id:'location',title:'Where should I focus the search?',description:'Choose a location, or add one of your own.',options:['Bay Area','Across the United States','Anywhere']}
      ]} : {})
    });
  }
  function permission(chatId) {
    const s = state(chatId);
    if (!s.result.count) return append(chatId, 'Find a set of contacts first, then review the enrichment step.', { type: 'followups', items: [{ label: 'Find contacts', action: 'search' }] });
    const count = Math.min(8, s.result.count);
    append(chatId, 'Review the enrichment before continuing.', {
      type: 'permission', title: `Enrich ${count} contacts?`, count,
      scope: s.result.count > count ? `First ${count} of ${s.result.count} contacts` : `All ${count} contacts`,
      revision: s.revision, snapshot: copy(s.result)
    });
  }
  function confirmation(chatId) {
    const s = state(chatId);
    if (!s.result.count) return append(chatId, 'Run a search first so there’s a result set to save.', { type: 'followups', items: [{ label: 'Find VP+ contacts at AI companies', action: 'search' }] });
    append(chatId, 'Save this result set for the next step?', {
      type: 'confirmation', title: 'Save contact list', count: s.result.count,
      name: s.result.key === 'frontier-llm' ? 'AI leaders · Frontier experience' : 'AI leaders · Bay Area',
      revision: s.revision, snapshot: copy(s.result)
    });
  }
  function plan(chatId, requested = { kind: 'search' }) {
    const s = state(chatId);
    const intent = requested.kind === 'plan' ? { kind: 'search' } : copy(requested);
    if(window.SavantHostClient&&intent.kind==='refine'){const context=parent.SavantWorkspaceHost.context();intent.workspaceModule=context.module;intent.workspaceScope=context.workspaceScope;}
    let title = 'Find the right AI leaders', actionLabel = 'Start search';
    let steps = ['Find AI companies in the Bay Area.', 'Filter contacts to VP level and above.', 'Show matching contacts in Global Search for review.'];
    if (intent.kind === 'refine') {
      title = 'Narrow by previous company';
      actionLabel = 'Start refinement';
      intent.withBaseline = s.result.key === 'initial';
      steps = [intent.withBaseline
        ? 'First find VP-and-above contacts at AI companies in the Bay Area.'
        : `Keep the current ${s.result.count} contacts and their search filters.`,
      'Keep contacts who previously worked at frontier LLM companies.',
      'Show the refined results, with Undo to restore the starting set.'];
    } else if (intent.kind === 'permission') {
      title = 'Review contact enrichment'; actionLabel = 'Review permission';
      steps = ['Review the contacts and details included in the enrichment.', 'Ask for your permission before continuing.', 'Keep the current result set unchanged.'];
    } else if (intent.kind === 'confirmation') {
      title = 'Save the current result set'; actionLabel = 'Review list';
      steps = [`Use the current ${s.result.count}-contact result set.`, 'Review the list name and destination.', 'Save only after you confirm.'];
    } else if (intent.kind === 'segment-enrich') {
      title = 'Build a fintech contact segment'; actionLabel = 'Approve plan';
      steps = ['Find contacts at fintech companies.', 'Add the top 20 contacts to a segment.', 'Enrich the added contacts.'];
    } else if (intent.kind === 'product-use' || (intent.kind === 'computer-use' && !intent.error)) {
      title = 'Use Sprouts to find AI leaders'; actionLabel = 'Start computer use';
      steps = [intent.kind === 'computer-use' && s.result.count ? `Keep your current ${s.result.count}-contact shortlist and filters.` : 'Find 24 sample VP-and-above contacts at AI companies in the Bay Area.', 'Review two contact profiles, then select both contacts for your review.', 'Stop at any time; keep results already shown.'];
    } else if (intent.kind === 'computer-use') {
      title = 'Review company pages'; actionLabel = 'Start review';
      steps = ['Review company pages for relevant details.', 'Summarize what was checked.', 'Keep your current search results unchanged.'];
    }
    append(chatId, 'Here’s the plan. I’ll wait for your approval before continuing.', {
      type: 'plan', title, steps, planStepIds: steps.map(() => id()), planRevision: 0, actionLabel, intent, revision: s.revision,
      ...(intent.kind === 'segment-enrich' ? { impactPreview: true } : {})
    });
  }
  function errorExample(chatId) {
    run(chatId, 'Loading results…', { kind: 'search' }, () => {
      append(chatId, 'The search didn’t finish. Your current results are still here.', { type: 'retry', intent: { kind: 'search' }, label: 'Retry search', isError: true });
    }, { delay: 700 });
  }
  function execute(chatId, intent) {
    if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.execute(chatId,intent);
    if (!isCurrent(chatId)) return;
    if(window.SavantHostClient?.routeIntent(chatId,intent))return;
    if(intent.kind==='journey-research'||intent.kind==='journey-brief')return window.SavantJourney?.resume(intent.kind.slice(8));
    if(intent.kind==='long-response') return run(chatId,'Preparing your research brief…',intent,()=>window.SavantLongResponse?.show(chatId),{delay:900});
    if(intent.kind==='citations') return run(chatId,'Reviewing company sources…',intent,()=>window.SavantCitations?.example(chatId),{delay:950});
    if (intent.kind === 'navigation') {
      const opened = window.SavantWorkspace?.navigate(intent.destination);
      return append(chatId, opened
        ? (intent.destination === 'prospects' ? 'Opened Prospects.' : 'Back in Global Search.')
        : 'The workspace is still loading. Try opening that view again in a moment.');
    }
    if (intent.kind === 'product-use' || (intent.kind === 'computer-use' && !intent.error)) {
      if(window.SavantHostClient)parent.SavantWorkspaceHost?.act('prepare-review');
      const preserveResults = intent.kind === 'computer-use' && state(chatId).result.count > 0;
      if (window.SavantTakeover?.start) return window.SavantTakeover.start(chatId,{...intent,preserveResults},preserveResults ? undefined : ()=>setResults(chatId,BASE,false));
      return append(chatId, 'The workspace is still loading. Try computer use again in a moment.');
    }
    if (intent.kind === 'computer-use') {
      if (window.SavantComputerUse?.start) return window.SavantComputerUse.start(chatId, intent);
      return append(chatId, 'The browser interaction preview is not available yet. Your results are unchanged.');
    }
    if (intent.kind === 'browser-error') return execute(chatId, {kind:'computer-use',error:true});
    if (intent.kind === 'segment-enrich') return plan(chatId, intent);
    if (intent.kind === 'search' && intent.continuation === 'refine') return refine(chatId, { kind: 'refine', withBaseline: true });
    const actions = { search, refine, question, permission, confirmation, plan, error: errorExample };
    if (intent.kind === 'undo') return undo(chatId);
    actions[intent.kind]?.(chatId, intent);
  }
  function request(chatId, intent, planEnabled) {
    const needsPlan = ['search', 'refine', 'permission', 'confirmation', 'computer-use', 'product-use'].includes(intent.kind);
    // Missing result scope needs guidance first, not an empty operation plan.
    const missingScope = ['permission', 'confirmation'].includes(intent.kind) && !state(chatId).result.count;
    if (planEnabled && needsPlan && !missingScope) return plan(chatId, intent);
    return execute(chatId, intent);
  }
  function classify(message) {
    const text = String(message.text || '').trim().toLowerCase();
    if (message.skill) return { kind: 'unsupported' };
    if (/^(?:open|show)(?: me)? (?:a|the) plan card(?: for me)?[.!?]*$/.test(text)) return {kind:'segment-enrich'};
    if (/^(?:(?:please|can you) )?(?:write|show|give|generate)(?: me)? (?:a |the )?(?:(?:really |very )?long (?:streaming )?(?:text|response|answer)|detailed account research report)[.!?]?$/.test(text)) return {kind:'long-response'};
    if (/^(?:show|compare|preview) (?:the |a )?(?:company research|research sources|citation example|citations)[.!?]?$/.test(text)) return {kind:'citations'};
    if (/\bfintech\b/.test(text) && /\bsegment\b/.test(text) && /\benrich\b/.test(text)) return {kind:'segment-enrich'};
    const navigation = window.SavantWorkspace?.intent?.(text);
    if (navigation) return navigation;
    // This is a bounded interaction preview. Words such as “VP” or “LLM” alone
    // must never turn an informational or differently scoped request into search.
    if (/^(?:(?:can|could|would) you\s+)?(?:what\b|why\b|how\b|explain\b|define\b|tell me about\b)/.test(text)) return { kind: 'unsupported' };
    if (/^(?:(?:show|preview)(?: me)? (?:the )?(?:computer use|savant takeover)|use sprouts(?: for me)?)[.!?]*$/.test(text)) return {kind:'product-use'};
    if (/^(?:preview|show) (?:a |the )?browser error[.!?]?$/.test(text)) return {kind:'computer-use',error:true};
    if (/^(?:(?:can|could|would) you |please )?(?:(?:use|open) (?:the )?browser to (?:inspect|review|read) (?:these |the )?company pages|(?:inspect|review|read) (?:these |the )?company pages(?: with (?:the )?browser)?)[.!?]*$/i.test(text)) return {kind:'computer-use'};
    if (/\bundo\b|previous results|earlier results|restore.{0,20}results/.test(text)) return { kind: 'undo' };
    if (/\benrich|find.{0,15}emails?/.test(text)) return { kind: 'permission' };
    if (/\bsave\b.{0,25}\blist\b|\bcreate\b.{0,25}\blist\b/.test(text)) return { kind: 'confirmation' };
    if (/buying role|prioriti[sz]e|decision makers?/.test(text)) return { kind: 'question' };
    if (/(?:narrow|filter|only|refine|previously worked|previous experience).*(?:frontier|\bllm\b)|frontier.{0,20}experience/.test(text)) return { kind: 'refine' };
    const supported = /\bbay area\b/.test(text) && /\b(?:vp|vps|vice presidents?)\b/.test(text) && /\b(?:ai|artificial intelligence)\s+(?:companies|firms)\b/.test(text);
    if (supported) return { kind: 'search' };
    if (/^(?:(?:can|could) you |please )?(?:help me )?(?:find|search for) (?:(?:some|the right) )?(?:contacts|people)[.!?]?$/.test(text)) return { kind: 'question', discovery: true };
    return { kind: 'unsupported' };
  }
  function submit(event) {
    if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.submit(event.detail);
    const { chatId, message } = event.detail || {};
    if (!message || !isCurrent(chatId)) return;
    cancel(chatId, { quiet: true });
    expirePending(chatId);
    if(window.SavantJourney?.handleRequest(chatId,message))return;
    if(window.SavantMemory?.handleRequest(message))return;
    const intent = classify(message);
    if(window.SavantHostClient&&intent.kind==='search')intent.text=message.text;
    if (intent.kind !== 'unsupported') return request(chatId, intent, message.plan);
    if(window.SavantHostClient?.handleUnsupported(chatId,message))return;
    const text = String(message.text || '');
    const navigation = /(?:take|go|navigate|open).{0,20}prospects/i.test(text);
    const response = navigation
      ? 'That’s a navigation request, not a contact search. This local preview keeps you on Global Search; in the product, Savant would open Prospects.'
      : message.files?.length
        ? 'Your attachments are kept with this message. You can preview the attached files locally, but Savant does not analyze their contents here. You can try the sample contact-search flow below.'
        : message.skill
          ? 'That skill is selected. Live skill execution isn’t connected in this preview; you can explore the contact-search interactions below.'
          : 'This local preview demonstrates a contact-search workflow. Try finding VP-and-above contacts at AI companies in the Bay Area, then refine, undo or save the results.';
    append(chatId, response, { type: 'followups', items: [{ label: 'Try the sample search', action: 'search' }, { label: 'Preview a plan first', action: 'plan' }] });
  }

  const actionButton = (action, label, primary = false, glyph = '', accessibleLabel = '') => `<button type="button" class="studio-action${primary ? ' is-primary' : ''}" data-studio-action="${action}"${accessibleLabel ? ` aria-label="${esc(accessibleLabel)}"` : ''}>${glyph ? icon(glyph) : ''}<span>${esc(label)}</span></button>`;
  const followups = items => items?.length ? `<div class="studio-followups" aria-label="Follow up"><span class="studio-followup-label">Follow up</span>${items.map(item => `<button type="button" data-studio-action="${esc(item.action)}">${icon('corner-down-right')}<span>${esc(item.label)}</span></button>`).join('')}</div>` : '';
  const isSettled = widget => ['resolved', 'declined', 'superseded'].includes(widget?.status);
  const isDecision = widget => ['question', 'permission', 'confirmation', 'plan'].includes(widget?.type);
  // The host uses this before rendering prose or starting text streaming. A
  // decision owns its single heading and its eventual outcome; the old prompt
  // must not survive as a second paragraph above a settled receipt.
  function presentation(message) {
    const w = message.widget;
    const ownsText = isDecision(w) || (w?.type === 'retry' && isSettled(w));
    // Superseded pending decisions never ran. Retain their data, but avoid an
    // administrative "replaced" receipt competing with the user's next request.
    const hidden = w?.type === 'demo-progress' || (isDecision(w) && w.status === 'superseded');
    const rawText = message.text || '';
    const interrupted = !!message.interrupted && !ownsText && !hidden;
    const shortInterrupted = interrupted && rawText.trim().length < 12;
    const responseText = shortInterrupted ? 'Response stopped.' : rawText;
    return {
      kind: isDecision(w) ? 'decision' : 'response', status: w?.status || null, hidden,
      text: ownsText ? (isSettled(w) ? w.outcome || 'Completed.' : w.title) : responseText,
      showText: !hidden && !ownsText && !!responseText, showWidget: !hidden && !!w,
      showStopped: interrupted && !shortInterrupted
    };
  }
  function contextGlyph(type, status) {
    const glyph = isSettled({ status }) ? (status === 'resolved' ? 'check' : status === 'superseded' ? 'clock' : 'x')
      : ({ question: 'user-search', permission: 'wand-sparkles', confirmation: 'notebook-pen', plan: 'lightbulb' })[type] || 'check';
    return `<span class="studio-decision-glyph is-${esc(type)}${status ? ' is-' + esc(status) : ''}" aria-hidden="true">${icon(glyph)}</span>`;
  }
  function settled(widget) {
    const success = widget.status === 'resolved';
    return `<div class="studio-settled" role="status">${icon(success ? 'check' : widget.status === 'declined' ? 'x' : 'clock')}<span>${esc(widget.outcome || (success ? 'Completed' : 'Not continued'))}</span></div>`;
  }
  function receipt(widget) {
    if (widget.status === 'resolved' && widget.type === 'confirmation') {
      return `<span class="studio-result-line"><span class="studio-result-label">Saved </span><strong class="studio-saved-name">${esc(widget.name)}</strong><span class="studio-result-meta"> · ${widget.count} contacts${widget.excludedCount?' · '+widget.excludedCount+' excluded by workspace rules':''}</span></span>`;
    }
    if (widget.status === 'resolved' && widget.type === 'permission') {
      return `<span class="studio-result-line"><span class="studio-result-title">Enrichment preview ready</span><span class="studio-result-meta"> · ${widget.count} contacts</span></span>`;
    }
    return `<span>${esc(widget.outcome || 'Completed.')}</span>`;
  }
  function questionSteps(w) {
    return w.questions || [{ id:'buyingRole', title:w.title, description:'Choose the people who matter most for this search.', options:w.options }];
  }
  function questionDraft(message) {
    const draft=drafts.get(message.id)||{};
    draft.step=Math.max(0,Math.min(draft.step||0,questionSteps(message.widget).length-1));
    draft.answers ||= {};
    drafts.set(message.id,draft);return draft;
  }
  function questionValue(answer) { return answer?.choice==='__custom__' ? (answer.custom||'').trim() : answer?.choice||''; }
  function questionPage(message) {
    const draft=questionDraft(message),steps=questionSteps(message.widget),step=steps[draft.step],answer=draft.answers[step.id]||{};
    const heading='decision-heading-'+message.id,options=[...step.options,'Something else…'];
    return `<form data-studio-form="question" data-question-step="${draft.step}" class="studio-question-form"><h3 id="${esc(heading)}" tabindex="-1">${esc(step.title)}</h3><p class="studio-question-copy">${esc(step.description)}</p><fieldset class="studio-choices studio-question-choices" aria-labelledby="${esc(heading)}">${options.map((option,i)=>{
      const custom=i===step.options.length,value=custom?'__custom__':option;
      return `<label class="studio-question-choice${custom?' is-custom':''}"><input type="radio" name="role-${esc(message.id)}" value="${esc(value)}" aria-label="${esc(option)}" ${answer.choice===value?'checked':''} required><span class="studio-question-key" aria-hidden="true">${String.fromCharCode(65+i)}</span>${custom?`<input class="studio-question-custom" type="text" name="customAnswer" maxlength="240" aria-label="Something else" placeholder="Something else…" value="${esc(answer.custom||'')}" autocomplete="off">`:`<span>${esc(option)}</span>`}</label>`;
    }).join('')}</fieldset><div class="studio-widget-actions studio-question-actions"><button type="button" class="studio-action studio-question-previous" data-studio-action="question-previous" ${draft.step===0?'hidden':''}>Previous</button><span class="studio-question-action-spacer"></span><button type="button" class="studio-action" data-studio-action="question-skip">Skip</button><button type="submit" class="studio-action is-primary" ${!questionValue(answer)?'disabled':''}>${draft.step===steps.length-1?'Continue':'Next'}<span class="studio-question-shortcut" aria-hidden="true"><kbd>⌘</kbd><kbd>↵</kbd></span></button></div></form>`;
  }
  function questionHTML(message) {
    const steps=questionSteps(message.widget),draft=questionDraft(message);
    return `<section class="studio-decision is-question studio-question-card" aria-label="Follow-up questions"><div class="studio-question-header"><span class="studio-question-icon" aria-hidden="true">${icon('message-square-plus')}</span><span>Questions</span><span class="studio-question-progress" role="img" aria-label="Question ${draft.step+1} of ${steps.length}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle class="studio-question-track" cx="10" cy="10" r="7"/><circle class="studio-question-meter" cx="10" cy="10" r="7" pathLength="100" style="stroke-dasharray:${(draft.step+1)/steps.length*100} 100"/></svg></span></div><div class="studio-question-stage">${questionPage(message)}</div></section>`;
  }
  function updateQuestionControls(form,answer) {
    const button=form?.querySelector('button[type="submit"]');
    if(button)button.disabled=!questionValue(answer);
  }
  function saveQuestionInput(ctx,form) {
    const draft=questionDraft(ctx.message),step=questionSteps(ctx.widget)[draft.step];
    if(form.dataset.questionStep!==undefined&&Number(form.dataset.questionStep)!==draft.step)return null;
    const answer=draft.answers[step.id]||{};
    answer.choice=form.querySelector('input:checked')?.value||'';
    const custom=form.elements?.customAnswer;if(custom)answer.custom=custom.value;
    draft.answers[step.id]=answer;return answer;
  }
  function moveQuestion(ctx,next) {
    const draft=questionDraft(ctx.message),steps=questionSteps(ctx.widget),stage=ctx.slot.querySelector?.('.studio-question-stage');
    const old=draft.step;draft.step=Math.max(0,Math.min(next,steps.length-1));
    if(!stage){render();return;}
    stage.dataset.direction=draft.step<old?'back':'forward';
    const apply=()=>{
      stage.innerHTML=questionPage(ctx.message);
      const progress=ctx.slot.querySelector('.studio-question-progress');
      progress.setAttribute('aria-label',`Question ${draft.step+1} of ${steps.length}`);
      progress.querySelector('.studio-question-meter').style.strokeDasharray=`${(draft.step+1)/steps.length*100} 100`;
    };
    if(window.SavantActivity?.discloseWidget)window.SavantActivity.discloseWidget(stage,true,apply,{crossfade:true,duration:240});else apply();
    stage.querySelector('h3')?.focus({preventScroll:true});
  }
  function finishQuestions(ctx,focusTicket) {
    const draft=questionDraft(ctx.message),steps=questionSteps(ctx.widget);
    const answers=Object.fromEntries(steps.map(step=>[step.id,questionValue(draft.answers[step.id])]).filter(([,value])=>value));
    if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.question(ctx,answers);
    const values=Object.values(answers),choice=answers.buyingRole||'',count=state(ctx.chat.id).result.count;
    if(choice)state(ctx.chat.id).buyingRole=choice;
    state(ctx.chat.id).questionPreferences={...state(ctx.chat.id).questionPreferences,...answers};
    const outcome=values.length ? (steps.length===1?`${values[0]} selected.`:`Preferences noted: ${values.join(' · ')}.`)+(count?` Your ${count} contacts are unchanged.`:'') : 'Questions skipped. No preference added.';
    patch(ctx.chat.id,ctx.message.id,{status:values.length?'resolved':'declined',choice,answers,outcome,items:[{label:count?'Save this list':'Find VP+ contacts at AI companies',action:count?'confirmation':'search'}]});
    focusMessage(ctx.message.id,focusTicket);
  }
  function questionKeydown(event) {
    const ctx=context(event.target);if(!ctx||ctx.widget.type!=='question'||ctx.widget.status!=='pending'||jobs.has(ctx.chat.id)||event.repeat||event.isComposing||event.keyCode===229||ctx.slot.inert)return;
    const form=event.target.closest('form')||ctx.slot.querySelector('form');if(!form)return;
    if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){event.preventDefault();if(!form.querySelector('button[type="submit"]').disabled)form.requestSubmit();return;}
    if(event.metaKey||event.ctrlKey||event.altKey||event.target.matches('input[type=text],textarea,[contenteditable=true]'))return;
    const index=event.key.toUpperCase().charCodeAt(0)-65;
    if(event.key.length!==1||index<0||index>25)return;
    const radios=[...form.querySelectorAll('input[type=radio]')],radio=radios[index];if(!radio)return;
    event.preventDefault();radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));
    if(radio.value==='__custom__')form.elements.customAnswer.focus();else radio.focus();
  }

  function widgetHTML(message, showFollowups = true) {
    const w = message.widget;
    const hosted=window.SavantHostMessages?.widgetHTML(w,message);if(hosted!==null&&hosted!==undefined)return hosted;
    if (presentation(message).hidden) return '';
    const settledState = isSettled(w);
    const nextSteps = items => showFollowups ? followups(items) : '';
    if (w.type === 'followups') return nextSteps(w.items);
    const showcase=window.SavantShowcase?.widgetHTML(w);if(showcase!==null&&showcase!==undefined)return showcase;
    if (w.type === 'takeover') return (window.SavantTakeover?.html(w)||'')+nextSteps(w.items);
    if (w.type === 'computer-use') return (window.SavantComputerUse?.html(w) || '')+nextSteps(w.items);
    if (w.type === 'undo') {
      const restoreLabel = w.snapshot?.count ? `Restore ${w.snapshot.count} contacts` : 'Restore previous results';
      return `${settledState ? settled(w) : `<div class="studio-undo">${actionButton('undo', restoreLabel, false, 'rotate-ccw', 'Undo refinement: ' + restoreLabel.toLowerCase())}</div>`}${nextSteps(w.items)}`;
    }
    if (w.type === 'retry') return settledState ? settled(w) : `<div class="studio-recovery">${actionButton('retry', w.label || 'Try again', false, 'rotate-ccw')}<span>${w.isError ? 'Results preserved' : 'No changes were made'}</span></div>`;
    if (settledState) return `<div class="studio-decision-receipt is-${esc(w.status)}" role="status">${receipt(w)}</div>${nextSteps(w.items)}`;
    const headingId = 'decision-heading-' + message.id;
    const header = `<div class="studio-decision-heading">${contextGlyph(w.type)}<h3 id="${esc(headingId)}">${esc(w.title)}</h3>${w.type === 'confirmation' ? `<span class="studio-decision-count">${w.count} contacts</span>` : ''}</div>`;
    const section = `<section class="studio-decision is-${esc(w.type)}" aria-labelledby="${esc(headingId)}">`;
    if (w.status === 'running') return `<section class="studio-decision is-running" aria-label="Previewing enrichment" aria-busy="true"><div class="studio-decision-heading">${contextGlyph(w.type)}<h3>Previewing enrichment…</h3><span class="studio-inline-spinner" aria-hidden="true"></span></div><p class="studio-decision-copy">${esc(w.scope)} · work email and company details</p></section>`;
    if (w.type === 'plan') return planHTML(message, section, header);
    if (w.type === 'permission') return `${section}${header}<p class="studio-decision-copy">Add work emails and company details for ${w.scope.startsWith('First') ? 'the ' : ''}${esc(w.scope.toLowerCase())}.</p><div class="studio-widget-actions">${actionButton('decline', 'Not now')}${actionButton('allow', 'Allow enrichment', true)}</div></section>`;
    if (w.type === 'confirmation') {
      const draft = drafts.get(message.id) || {};
      const name = draft.name ?? w.name;
      return `${section}${header}<form data-studio-form="confirmation"><label class="studio-field"><span class="studio-visually-hidden">List name</span><input type="text" name="listName" required maxlength="70" value="${esc(name)}" autocomplete="off" placeholder="List name"></label><div class="studio-widget-actions">${actionButton('decline', 'Cancel')}<button class="studio-action is-primary" type="submit" ${!String(name || '').trim() ? 'disabled' : ''}>Save list</button></div></form></section>`;
    }
    if (w.type === 'question') return questionHTML(message);
    return '';
  }
  // A saved plan records review notes and order. The local preview still executes its supported intent.
  function planRevision(widget) { return Number(widget.planRevision) || 0; }
  function planSteps(message) {
    return (message.widget.steps || []).map((text, index) => ({ id: message.widget.planStepIds?.[index] || message.id + '-step-' + index, text }));
  }
  function planDraft(message) {
    const draft = planDrafts.get(message.id);
    if (draft && (draft.chatId !== current()?.id || draft.revision !== planRevision(message.widget) || message.widget.status !== 'pending')) {
      planDrafts.delete(message.id); return null;
    }
    return draft;
  }
  function planCanChange(ctx, target) {
    const shownRevision = target?.closest?.('[data-plan-revision]')?.dataset?.planRevision;
    return ctx?.widget.type === 'plan' && ctx.widget.status === 'pending' && !jobs.has(ctx.chat.id)
      && !window.SavantActivity?.isStreaming?.() && !ctx.widget.demoStage && !ctx.slot.inert && ctx.slot.isConnected !== false
      && target?.isConnected !== false && (shownRevision === undefined || Number(shownRevision) === planRevision(ctx.widget))
      && (ctx.widget.revision === undefined || ctx.widget.revision === state(ctx.chat.id).revision);
  }
  function planValid(draft) { return draft?.steps.length > 0 && draft.steps.every(step => step.text.trim().length > 0 && step.text.length <= 400); }
  function planFocus(ctx, selector) {
    const epoch = focusEpoch;
    requestAnimationFrame(() => {
      if (!isCurrent(ctx.chat.id) || focusEpoch !== epoch) return;
      const slot = [...document.querySelectorAll('[data-studio-widget]')].find(node => node.dataset.studioWidget === ctx.message.id);
      slot?.querySelector?.(selector)?.focus({ preventScroll: true });
    });
  }
  function planHTML(message, section, header) {
    const w = message.widget, draft = planDraft(message), revision = planRevision(w);
    const busy = jobs.has(current()?.id) || window.SavantActivity?.isStreaming?.();
    const editing = !!draft, helpId = 'plan-help-' + message.id;
    const steps = editing ? draft.steps : planSteps(message);
    const segmentDraft = segmentDrafts.get(message.id) || { choice: '', name: 'Fintech contacts', query: '' };
    const rows = steps.map((step, index) => editing
      ? `<li data-plan-row="${esc(step.id)}"><span class="studio-plan-number" aria-hidden="true">${index + 1}</span><textarea data-plan-step="${esc(step.id)}" aria-label="Step ${index + 1}" maxlength="400" rows="2" ${busy ? 'disabled' : ''}>${esc(step.text)}</textarea><button type="button" class="studio-plan-grip" data-plan-grip="${esc(step.id)}" draggable="${!busy}" aria-label="Move step ${index + 1}" aria-describedby="${esc(helpId)}" aria-keyshortcuts="ArrowUp ArrowDown" title="Drag to reorder, or use arrow keys" ${busy ? 'disabled' : ''}>${icon('grip-vertical')}</button></li>`
      : w.impactPreview ? `<li class="studio-impact-step ${w.demoStage === 'searching' && index === 0 || w.demoStage === 'adding' && index === 1 ? 'is-active' : ''}"><span class="studio-impact-copy">${esc(step.text)}${step.id === w.planStepIds?.[1] ? `<span class="studio-impact-tag">${w.selectedSegment ? esc(w.selectedSegment) : 'Choose segment'}</span>` : step.id === w.planStepIds?.[2] ? '<span class="studio-impact-tag is-approval">Approval required</span>' : ''}</span></li>`
      : `<li><span>${esc(step.text)}</span></li>`).join('');
    const edit = `<button class="studio-plan-edit" type="button" data-studio-action="edit-plan" ${busy || w.demoStage ? 'disabled' : ''}>${icon('square-pen')}<span>Edit plan</span></button>`;
    const top = header.replace('</h3>', '</h3>' + (editing ? '<span class="studio-plan-editing">Editing</span>' : edit));
    let controls = editing
      ? `${actionButton('cancel-plan-edit', 'Cancel')}<button type="button" class="studio-action is-primary" data-studio-action="save-plan" ${!planValid(draft) || busy ? 'disabled' : ''}>Save changes</button>`
      : actionButton('decline', 'Cancel') + actionButton('start-plan', w.actionLabel || 'Start search', true);
    if (w.impactPreview && !editing) {
      if (w.demoStage === 'searching' || w.demoStage === 'adding') controls = `<span class="studio-impact-progress" role="status">${w.demoStage === 'searching' ? 'Finding contacts…' : 'Adding contacts…'}</span>`;
      if (w.demoStage === 'segment') controls = actionButton('skip-segment', 'Cancel') + actionButton('confirm-segment', 'Add 20 contacts', true).replace('<button ', `<button ${!segmentDraft.choice ? 'disabled ' : ''}`);
      if (w.demoStage === 'gate') controls = actionButton('skip-enrichment', 'Skip enrichment') + `<button type="button" class="studio-action is-primary studio-impact-approve" data-studio-action="preview-enrichment" aria-label="Approve and use ${20 * ENRICHMENT_CREDITS_PER_CONTACT} credits"><span>Approve</span><span class="studio-impact-price" aria-hidden="true">${creditIcon}<span>${20 * ENRICHMENT_CREDITS_PER_CONTACT}</span></span></button>`;
    }
    if (busy) controls = controls.replace(/<button(?![^>]* disabled)/g, '<button disabled');
    const segments = availableSegments(), segmentQuery = segmentDraft.query.toLowerCase().trim();
    const segmentOptions = segments.map(item => `<button type="button" role="option" class="studio-impact-choice ${segmentDraft.segmentId === item.id ? 'is-selected' : ''}" data-studio-action="select-segment" data-segment-id="${esc(item.id)}" data-segment-search="${esc(item.name.toLowerCase())}" aria-selected="${segmentDraft.segmentId === item.id}" title="${esc(item.name)} · ${item.mode}" ${item.name.toLowerCase().includes(segmentQuery) ? '' : 'hidden'}><span class="studio-impact-symbol" aria-hidden="true">${esc(item.symbol)}</span><span class="studio-impact-choice-copy">${esc(item.name)}</span><span class="studio-impact-mode">${item.mode}</span>${segmentDraft.segmentId === item.id ? icon('check') : ''}</button>`).join('');
    const segmentPicker = w.impactPreview && !editing && w.demoStage === 'segment' ? `<div class="studio-impact-picker" role="group" aria-label="Choose a contact segment"><details class="studio-impact-dropdown"><summary aria-label="${segmentDraft.choice === 'existing' ? `Selected segment: ${esc(segmentDraft.segmentName)}` : segmentDraft.choice === 'new' ? 'New segment' : 'Choose a segment'}"><span class="studio-impact-summary-icon">${icon('list')}</span><span>${segmentDraft.choice === 'existing' ? esc(segmentDraft.segmentName) : segmentDraft.choice === 'new' ? 'New segment' : 'Choose a segment'}</span>${icon('chevron-down')}</summary><div class="studio-impact-menu"><label class="studio-impact-search">${icon('search')}<input name="impactSegmentSearch" type="search" placeholder="Search segments" value="${esc(segmentDraft.query)}" aria-label="Search segments" autocomplete="off"></label><div class="studio-impact-options" role="listbox" aria-label="Available segments">${segmentOptions}<span class="studio-impact-empty" ${segments.some(item => item.name.toLowerCase().includes(segmentQuery)) ? 'hidden' : ''}>${segments.length ? 'No matching segments' : 'No segments yet'}</span></div><button type="button" class="studio-impact-create" data-studio-action="segment-new">${icon('plus')}Create a new segment</button></div></details>${segmentDraft.choice === 'new' ? `<label class="studio-impact-name"><span>Segment name</span><input name="impactSegmentName" maxlength="60" value="${esc(segmentDraft.name)}" required aria-label="New segment name"></label>` : ''}</div>` : '';
    const impactNote = w.impactPreview && !editing && w.demoStage === 'gate' ? `<div class="studio-impact-note" role="group" aria-label="Enrichment approval"><div class="studio-impact-note-head"><span class="studio-impact-credit-mark">${creditIcon}</span><strong>${20 * ENRICHMENT_CREDITS_PER_CONTACT} credits</strong><small>estimated</small></div><p>Enrich 20 contacts in <b>${esc(w.selectedSegment || 'your segment')}</b></p></div>` : '';
    return `${section.replace(' aria-labelledby=', ` data-plan-revision="${revision}" aria-labelledby=`)}${top}<ol class="studio-plan-steps${editing ? ' studio-plan-editor' : ''}">${rows}</ol>${segmentPicker}${impactNote}${editing ? `<p class="studio-plan-help" id="${esc(helpId)}">Drag a handle or use its ↑ ↓ keys to reorder.</p><p class="studio-plan-editor-status studio-visually-hidden" role="status" aria-live="polite">${esc(draft.announcement || '')}</p>` : ''}${!w.impactPreview && (editing || revision > 0) ? '<p class="studio-plan-preview-note">Your edited steps and their order will be sent for approval.</p>' : ''}<div class="studio-widget-actions">${controls}</div></section>`;
  }
  function planAction(ctx, action, button) {
    if (!['edit-plan', 'save-plan', 'cancel-plan-edit'].includes(action)) return false;
    if (!planCanChange(ctx, button)) return true;
    const draft = planDraft(ctx.message);
    if (action === 'edit-plan') {
      if (!draft) planDrafts.set(ctx.message.id, { chatId: ctx.chat.id, revision: planRevision(ctx.widget), steps: planSteps(ctx.message), announcement: '' });
      render(); planFocus(ctx, '[data-plan-step]');
    } else if (action === 'cancel-plan-edit') {
      planDrafts.delete(ctx.message.id); planDrag = null; render(); planFocus(ctx, '[data-studio-action="edit-plan"]');
    } else if (draft && planValid(draft)) {
      const steps = draft.steps.map(step => step.text.trim()), ids = draft.steps.map(step => step.id);
      const changed = JSON.stringify(steps) !== JSON.stringify(ctx.widget.steps) || JSON.stringify(ids) !== JSON.stringify(planSteps(ctx.message).map(step => step.id));
      planDrafts.delete(ctx.message.id); planDrag = null;
      if (changed) patch(ctx.chat.id, ctx.message.id, { steps, planStepIds: ids, planRevision: planRevision(ctx.widget) + 1 }); else render();
      planFocus(ctx, '[data-studio-action="start-plan"]');
    }
    return true;
  }
  function movePlanStep(ctx, stepId, to) {
    const draft = planDraft(ctx.message);
    if (!draft) return;
    const from = draft.steps.findIndex(step => step.id === stepId);
    if (from < 0 || to < 0 || to >= draft.steps.length || from === to) return;
    draft.steps.splice(to, 0, draft.steps.splice(from, 1)[0]);
    draft.announcement = `Step moved to position ${to + 1} of ${draft.steps.length}.`;
    render(); planFocus(ctx, `[data-plan-grip="${stepId}"]`);
  }
  function planKeydown(event) {
    const grip = event.target.closest?.('[data-plan-grip]');
    if (!grip || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const ctx = context(grip); if (!planCanChange(ctx, grip)) return;
    const draft = planDraft(ctx.message); if (!draft) return;
    event.preventDefault();
    const index = draft.steps.findIndex(step => step.id === grip.dataset.planGrip);
    movePlanStep(ctx, grip.dataset.planGrip, index + (event.key === 'ArrowUp' ? -1 : 1));
  }
  function planDragStart(event) {
    const grip = event.target.closest?.('[data-plan-grip]'), ctx = grip && context(grip);
    if (!grip || !planCanChange(ctx, grip) || !planDraft(ctx.message)) { if (grip) event.preventDefault(); return; }
    planDrag = { chatId: ctx.chat.id, messageId: ctx.message.id, revision: planRevision(ctx.widget), stepId: grip.dataset.planGrip };
    event.dataTransfer?.setData('text/plain', planDrag.stepId);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }
  function planDragOver(event) {
    const row = event.target.closest?.('[data-plan-row]'), ctx = row && context(row);
    if (!planDrag || !ctx || !planCanChange(ctx, row) || planDrag.chatId !== ctx.chat.id || planDrag.messageId !== ctx.message.id || planDrag.revision !== planRevision(ctx.widget)) return;
    event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }
  function planDrop(event) {
    const row = event.target.closest?.('[data-plan-row]'), ctx = row && context(row), drag = planDrag;
    planDrag = null;
    if (!drag || !ctx || !planCanChange(ctx, row) || drag.chatId !== ctx.chat.id || drag.messageId !== ctx.message.id || drag.revision !== planRevision(ctx.widget)) return;
    const draft = planDraft(ctx.message); if (!draft) return;
    event.preventDefault();
    movePlanStep(ctx, drag.stepId, draft.steps.findIndex(step => step.id === row.dataset.planRow));
  }
  function render(event) {
    const chat = event?.detail?.chat || current();
    if (!chat) return;
    if (chat.id !== lastChatId) { planDrafts.clear(); planDrag = null; lastChatId = chat.id; publish(chat.id, state(chat.id).result); }
    const messages = new Map(chat.messages.map(message => [message.id, message]));
    document.querySelectorAll('[data-studio-widget]').forEach(slot => {
      const message = messages.get(slot.dataset.studioWidget);
      if (!message?.widget) return;
      slot.classList.add('studio-widget');
      slot.dataset.widgetState=message.widget.type+':'+(message.widget.status||'pending');
      slot.innerHTML = widgetHTML(message, chat.messages.at(-1)?.id === message.id && !jobs.has(chat.id));
    });
    window.SavantComputerUse?.mountAll(chat.messages);
  }
  function context(target) {
    const slot = target.closest('[data-studio-widget]');
    const chat = current();
    if (!slot || !chat) return null;
    const message = chat.messages.find(item => item.id === slot.dataset.studioWidget);
    return message?.widget ? { chat, message, widget: message.widget, slot } : null;
  }
  function scopeIsCurrent(ctx) {
    if (ctx.widget.revision === undefined || ctx.widget.revision === state(ctx.chat.id).revision) return true;
    const focusTicket = captureFocus();
    patch(ctx.chat.id, ctx.message.id, { status: 'superseded', outcome: 'Results changed. Review the current set first.' });
    focusMessage(ctx.message.id, focusTicket);
    return false;
  }
  function onClick(event) {
    const openSegmentMenu = document.querySelector('.studio-impact-dropdown[open]');
    if (openSegmentMenu && !openSegmentMenu.contains(event.target)) openSegmentMenu.open = false;
    const button = event.target.closest?.('[data-studio-action]');
    if (!button) return;
    const ctx = context(button);
    if (!ctx) return;
    event.preventDefault();
    const action = button.dataset.studioAction;
    const { chat, message, widget } = ctx;
    if(action.startsWith('host:')){if(chat.messages.at(-1)?.id===message.id&&!jobs.has(chat.id)&&!ctx.slot.inert&&ctx.slot.isConnected!==false)parent.SavantWorkspaceHost?.act(action);return;}
    if(action==='computer-use'){if(chat.messages.at(-1)?.id===message.id&&!jobs.has(chat.id)&&!ctx.slot.inert)return request(chat.id,{kind:'computer-use'},!!window.SavantComposer?.getContext?.().plan);return;}
    const focusTicket = captureFocus();
    if (planAction(ctx, action, button)) return;
    if (widget.impactPreview && widget.demoStage === 'segment' && ['select-segment','segment-new'].includes(action)) {
      const prior = segmentDrafts.get(message.id) || {};
      const selected = action === 'select-segment' ? availableSegments().find(item => item.id === button.dataset.segmentId) : null;
      if (action === 'select-segment' && !selected) return;
      segmentDrafts.set(message.id, { ...prior, query: '', choice: selected ? 'existing' : 'new', segmentId: selected?.id || '', segmentName: selected?.name || '', name: selected ? (prior.name || 'Fintech contacts') : (prior.choice === 'new' && prior.name ? prior.name : (prior.query?.trim() || 'Fintech contacts')) });
      render();
      if (action === 'segment-new') requestAnimationFrame(() => document.querySelector('[name="impactSegmentName"]')?.focus({ preventScroll: true }));
      return;
    }
    if(window.SavantJourney?.handleAction(ctx,action))return;
    if(message.journeyStage&&action==='computer-retry'&&chat.messages.at(-1)?.id!==message.id)return;
    if (action === 'computer-retry' && widget.type === 'computer-use' && widget.status === 'error' && !widget.retryRequested && !jobs.has(chat.id)) {
      patch(chat.id, message.id, {retryRequested:true});
      return execute(chat.id, {kind:'computer-use',error:false});
    }
    if (['search', 'refine', 'question', 'permission', 'confirmation', 'plan'].includes(action)) {
      cancel(chat.id, { quiet: true });
      expirePending(chat.id);
      const planEnabled = !!window.SavantComposer?.getContext?.().plan;
      api().append({ id: id(), role: 'user', plan: planEnabled, text: ({ search: SEARCH, refine: REFINE, question: 'Help me choose a buying role.', permission: 'Enrich these contacts.', confirmation: 'Save this list.', plan: 'Plan the Bay Area contact search first.' })[action] });
      return request(chat.id, { kind: action }, planEnabled);
    }
    if (widget.status !== 'pending' || jobs.has(chat.id) || ctx.slot.inert || ctx.slot.isConnected===false) return;
    if (['question-previous','question-skip'].includes(action) && widget.type==='question') {
      const form=ctx.slot.querySelector?.('form'),draft=questionDraft(message);
      if(form){if(Number(form.dataset.questionStep)!==draft.step)return;saveQuestionInput(ctx,form);}
      if(action==='question-previous')return moveQuestion(ctx,draft.step-1);
      draft.answers[questionSteps(widget)[draft.step].id]={};
      if(draft.step<questionSteps(widget).length-1)return moveQuestion(ctx,draft.step+1);
      return finishQuestions(ctx,focusTicket);
    }
    if (action === 'decline') {
      const count = widget.snapshot?.count || state(chat.id).result.count;
      const unchanged = count ? ` Your ${count} contacts are unchanged.` : '';
      patch(chat.id, message.id, { status: 'declined', outcome: widget.type === 'question' ? 'Buying role skipped. No preference added.' : widget.type === 'permission' ? 'Enrichment skipped.' + unchanged : widget.type === 'confirmation' ? 'List not saved.' + unchanged : 'Plan canceled. No action was started.' });
      return focusMessage(message.id, focusTicket);
    }
    if (action === 'undo') return undo(chat.id, message.id);
    if (action === 'retry') {
      patch(chat.id, message.id, { status: 'resolved', outcome: 'Retried' });
      return execute(chat.id, widget.intent);
    }
    if (action === 'start-plan') {
      if (!scopeIsCurrent(ctx) || !planCanChange(ctx, button) || planDraft(message)) return;
      const intent = widget.intent || { kind: 'search' };
      if (widget.impactPreview) {
        patch(chat.id, message.id, { demoStage: 'searching' });
        setTimeout(() => {
          if (current()?.id !== chat.id || current().messages.find(item => item.id === message.id)?.widget?.demoStage !== 'searching') return;
          patch(chat.id, message.id, { demoStage: 'segment' });
        }, 1100);
        return;
      }
      patch(chat.id, message.id, { status: 'resolved', approvedPlanRevision: planRevision(widget), outcome: intent.kind === 'refine' ? 'Refinement plan approved.' : intent.kind === 'search' ? 'Search plan approved.' : 'Plan approved. Ready for your review.' });
      return execute(chat.id, intent);
    }
    if (widget.impactPreview && widget.demoStage === 'segment') {
      if (action === 'skip-segment') { segmentDrafts.delete(message.id); patch(chat.id, message.id, { status: 'declined', outcome: 'Plan stopped before adding contacts.' }); return; }
      if (action === 'confirm-segment') {
        const choice = segmentDrafts.get(message.id);
        if (!choice?.choice) return;
        const name = choice.choice === 'new' ? choice.name.trim() : choice.segmentName;
        if (!name) { ctx.slot.querySelector('[name="impactSegmentName"]')?.reportValidity(); return; }
        segmentDrafts.delete(message.id);
        patch(chat.id, message.id, { demoStage: 'adding', selectedSegment: name });
        setTimeout(() => {
          if (current()?.id !== chat.id || current().messages.find(item => item.id === message.id)?.widget?.demoStage !== 'adding') return;
          patch(chat.id, message.id, { demoStage: 'gate' });
        }, 1100);
        return;
      }
    }
    if (widget.impactPreview && widget.demoStage === 'gate') {
      if (action === 'preview-enrichment') patch(chat.id, message.id, { status: 'resolved', outcome: `Enrichment approved for 20 contacts in “${widget.selectedSegment}”.` });
      if (action === 'skip-enrichment') patch(chat.id, message.id, { status: 'resolved', outcome: `20 contacts added to “${widget.selectedSegment}”. Enrichment skipped.` });
      return;
    }
    if (action === 'allow' && scopeIsCurrent(ctx)) {
      patch(chat.id, message.id, { status: 'running' });
      run(chat.id, 'Previewing enrichment…', { kind: 'permission' }, () => {
        const resultCount = state(chat.id).result.count;
        patch(chat.id, message.id, {
          status: 'resolved', outcome: `Enrichment preview ready · ${widget.count} contacts.`,
          preview: { count: widget.count, recordsChanged: 0, creditsSpent: 0 },
          items: [{ label: `Save ${resultCount} contacts`, action: 'confirmation' }]
        });
        focusMessage(message.id, focusTicket);
      }, { onCancel: () => patch(chat.id, message.id, { status: 'declined', outcome: `Enrichment stopped. Your ${widget.snapshot.count} contacts are unchanged.` }) });
    }
  }
  function onSubmit(event) {
    const form = event.target.closest?.('[data-studio-form]');
    if (!form) return;
    event.preventDefault();
    const ctx = context(form);
    if (!ctx || ctx.slot.inert || form.isConnected===false || ctx.widget.status !== 'pending' || jobs.has(ctx.chat.id) || !form.reportValidity()) return;
    const { chat, message, widget } = ctx;
    const focusTicket = captureFocus();
    if (form.dataset.studioForm === 'question') {
      const answer=saveQuestionInput(ctx,form);if(!questionValue(answer))return;
      const draft=questionDraft(message);
      if(draft.step<questionSteps(widget).length-1)return moveQuestion(ctx,draft.step+1);
      return finishQuestions(ctx,focusTicket);
    }
    if (form.dataset.studioForm === 'confirmation' && scopeIsCurrent(ctx)) {
      const field = form.elements.listName;
      const name = field.value.trim();
      if (!name) { field.setCustomValidity('Enter a list name.'); field.reportValidity(); return; }
      if(window.__SAVANT_LIVE__)return window.SavantLiveHooks.confirm(ctx,name);
      let saved = null;
      if(window.SavantHostClient){
        saved=parent.SavantWorkspaceHost?.act('save-list',{chatId:chat.id,name,snapshot:copy(widget.snapshot)});
        if(!saved||!saved.id||saved.error){field.setCustomValidity(saved?.error||'The workspace could not save this list. Your results are preserved.');field.reportValidity();return;}
      }
      const savedSnapshot={...copy(widget.snapshot),...(saved?{count:saved.count,recordIds:saved.recordIds||widget.snapshot.recordIds}:{})};
      state(chat.id).savedLists.push({ id: saved?.id||id(), name, snapshot:savedSnapshot, workspace:!!saved });
      patch(chat.id, message.id, { status: 'resolved', name, count:saved?.count??widget.count, excludedCount:saved?.excludedCount||0, snapshot:savedSnapshot, workspaceListId:saved?.id, outcome: `Saved “${name}” · ${saved?.count??widget.count} contacts.${saved?.excludedCount?' '+saved.excludedCount+' contacts were excluded by workspace rules.':''}` });
      document.dispatchEvent(new CustomEvent('savant-list-saved', { detail: { chatId: chat.id, name, snapshot: copy(widget.snapshot), localPreview: true } }));
      focusMessage(message.id, focusTicket);
    }
  }
  function onInput(event) {
    const ctx = context(event.target);
    if (!ctx) return;
    if (ctx.widget.type === 'plan') {
      if (ctx.widget.impactPreview && ctx.widget.demoStage === 'segment' && event.target.name === 'impactSegmentName') {
        const draft = segmentDrafts.get(ctx.message.id);
        if (draft) draft.name = event.target.value;
        const next = ctx.slot.querySelector('[data-studio-action="confirm-segment"]');
        if (next) next.disabled = !event.target.value.trim();
        return;
      }
      if (ctx.widget.impactPreview && ctx.widget.demoStage === 'segment' && event.target.name === 'impactSegmentSearch') {
        const draft = segmentDrafts.get(ctx.message.id) || { choice: '', name: 'Fintech contacts' };
        draft.query = event.target.value;
        segmentDrafts.set(ctx.message.id, draft);
        const query = draft.query.toLowerCase().trim();
        let visible = 0;
        ctx.slot.querySelectorAll('[data-segment-search]').forEach(option => { option.hidden = !option.dataset.segmentSearch.includes(query); if (!option.hidden) visible++; });
        const empty = ctx.slot.querySelector('.studio-impact-empty');
        if (empty) empty.hidden = visible > 0;
        return;
      }
      const field = event.target, draft = planDraft(ctx.message);
      if (!field.dataset?.planStep || !draft || !planCanChange(ctx, field)) return;
      const step = draft.steps.find(item => item.id === field.dataset.planStep);
      if (step) step.text = field.value;
      const save = ctx.slot.querySelector?.('[data-studio-action="save-plan"]');
      if (save) save.disabled = !planValid(draft);
      field.setAttribute?.('aria-invalid', String(!field.value.trim()));
      return;
    }
    if(ctx.widget.type==='question'){
      if(ctx.widget.status!=='pending'||jobs.has(ctx.chat.id))return;
      const form=event.target.closest('[data-studio-form]');if(!form)return;
      if(event.target.name==='customAnswer')form.querySelector('input[value="__custom__"]').checked=true;
      const answer=saveQuestionInput(ctx,form);if(answer)updateQuestionControls(form,answer);return;
    }
    const draft = drafts.get(ctx.message.id) || {};
    if (event.target.name === 'listName') { draft.name = event.target.value; event.target.setCustomValidity(''); }
    if (event.target.type === 'radio') draft.choice = event.target.value;
    drafts.set(ctx.message.id, draft);
    const form = event.target.closest('[data-studio-form]');
    const submit = form?.querySelector('button[type="submit"]');
    if (submit) submit.disabled = form.dataset.studioForm === 'question' ? !form.querySelector('input:checked') : !form.elements.listName.value.trim();
  }
  function demo(action, options = {}) {
    const chat = current();
    if (!chat) return false;
    cancel(chat.id, { quiet: true });
    expirePending(chat.id);
    const aliases = { confirm: 'confirmation', clarify: 'question', results: 'search', approval: 'permission' };
    if(options.prepare&&['permission','confirmation','refine','undo','error'].includes(action)&&!state(chat.id).result.count)setResults(chat.id,BASE,false);
    execute(chat.id, { kind: aliases[action] || action, ...(options.discovery?{discovery:true}:{}) });
    return true;
  }
  function init() {
    document.addEventListener('savant-studio-submit', submit);
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onInput);
    document.addEventListener('keydown',questionKeydown);
    document.addEventListener('keydown',planKeydown);
    document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const menu=document.querySelector('.studio-impact-dropdown[open]');if(menu){event.stopPropagation();menu.open=false;menu.querySelector('summary')?.focus({preventScroll:true});}});
    document.addEventListener('toggle',event=>{if(event.target?.matches?.('.studio-impact-dropdown')&&event.target.open)requestAnimationFrame(()=>event.target.querySelector('[name="impactSegmentSearch"]')?.focus({preventScroll:true}));},true);
    document.addEventListener('dragstart',planDragStart);
    document.addEventListener('dragover',planDragOver);
    document.addEventListener('drop',planDrop);
    document.addEventListener('dragend',()=>{ planDrag = null; });
    document.addEventListener('savant-stop-request',()=>{ if (planDrafts.size) { planDrafts.clear(); planDrag = null; render(); } });
    document.addEventListener('focusin',event=>{
      focusEpoch+=1;
      if(event.target?.name==='customAnswer')onInput(event);
    });
    document.addEventListener('pointerdown', () => { focusEpoch += 1; });
    document.getElementById('topbar-component')?.addEventListener('savant-chat-render', render);
    render();
    if (new URLSearchParams(location.search).has('impactPlan')) queueMicrotask(() => demo('segment-enrich'));
  }
  window.SavantStudio = {
    cancel, demo, render, presentation, runTask: run, request, classify, isBusy: chatId => jobs.has(chatId),
    beginDemo(){const c=current();if(c){cancel(c.id,{quiet:true});expirePending(c.id);window.SavantActivity?.cancel();}},
    setWorkspaceResult(snapshot,chatId=current()?.id){if(chatId&&isCurrent(chatId))return setResults(chatId,snapshot,snapshot.key!=='initial');},
    getState: (chatId = current()?.id) => chatId ? copy(state(chatId)) : null,
    snapshots: { initial: copy(INITIAL), search: copy(BASE), refined: copy(FRONTIER) }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
