/* Elevated Campaigns overview. Reads the existing model and delegates all actions. */
(function (root) {
  'use strict';
  const defaultReplyStages = [
    {id: 'positive', name: 'Positive reply', phrases: ['interested', 'happy to chat']},
    {id: 'negative', name: 'Negative reply', phrases: ['not interested', 'no thanks']},
    {id: 'document', name: 'Requested a document', phrases: ['send the deck', 'send a one pager']}
  ];
  const sampleReplies = [
    'I’m interested. What times work for you next week?',
    'Happy to chat. How does Friday look?',
    'Thanks for reaching out, but I’m not interested.',
    'No thanks, we’re set for now.',
    'Could you send the deck before we meet?',
    'Please send a one-pager for my team.',
    'Could you share your pricing?',
    'I’m out of office this week.'
  ];
  const normalizePhrase = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const stagePhrases = input => [...new Map(input.split(/[,\n]+/).map(text => text.trim())
    .filter(text => normalizePhrase(text)).map(text => [normalizePhrase(text), text])).values()];
  function previewOutcomes(stages) {
    const rules = stages.flatMap(stage => stage.phrases.map(phrase => ({id: stage.id, phrase: normalizePhrase(phrase)})))
      .filter(rule => rule.phrase)
      .sort((a, b) => b.phrase.split(' ').length - a.phrase.split(' ').length);
    return sampleReplies.map(reply => {
      const text = ' ' + normalizePhrase(reply) + ' ';
      const match = rules.find(rule => text.includes(' ' + rule.phrase + ' '));
      return {reply, stageId: match?.id ?? null};
    });
  }

  function create(deps) {
    const {getDb, E, icon, btn, getFunnelScope, leadStages, audience, workspaceMetrics, stageIcon = icon,
      dialog, save, rerender} = deps;
    const replyStages = () => getDb().replyOutcomeStages ?? defaultReplyStages;
    const number = value => Number(value || 0).toLocaleString('en-US');
    const usedByMailbox = {kartikay:18, ankit:11, sales:22};
    const limit = box => Math.max(0, Number(box.cap) || 0);
    const rememberFunnel = root.SproutsCampaignReporting.disclosureState(['cpoLeadFunnel']);
    const rememberReadiness = root.SproutsCampaignReporting.disclosureState(['cpoChannelReadiness', 'cpoDomainChecks']);
    const reporting = root.SproutsCampaignReporting;
    const periods = [['1', '1 day'], ['7', '1 week'], ['14', '2 weeks'], ['30', '30 days'], ['90', '90 days'], ['all', 'All activity']];
    const periodLabels = Object.fromEntries(periods);
    let period = '7';
    let channel = 'all';
    const channelOptions = [
      ['all', 'All channels', 'layers'], ['calls', 'Calls', 'phone'],
      ['email', 'Email', 'mail'], ['linkedin', 'LinkedIn', 'li-neutral']
    ];
    // Illustrative channel totals, never written to campaign or Dialer state.
    // Scale each channel first, then sum it so every displayed total reconciles.
    const channelSamples = {
      email: {sent: 518, delivered: 503, replies: 51, positive: 17, meetings: 17},
      calls: {dialed: 212, connected: 39, conversations: 26, positive: 9, meetings: 3, voicemail: 61},
      linkedin: {requests: 160, accepted: 62, sent: 192, replies: 28, positive: 10, meetings: 6}
    };
    let pendingRemovalDraft = null;
    // The prototype has cumulative totals but no dated delivery events.
    // Dated views use the same illustrative scaling as historical Results.
    const sampleActivity = {sent: 518, delivered: 503, replies: 51, meetings: 17, bounced: 15};
    const scale = value => {
      if (period === '1') return Math.round(value / 30);
      if (period === '14') {
        const week = reporting.scaleSampleCount(value, 7);
        const month = reporting.scaleSampleCount(value, 30);
        return Math.round(week + (month - week) * 7 / 23);
      }
      return reporting.scaleSampleCount(value, period === 'all' ? 30 : period);
    };

    function setPeriod(value) {
      if (Object.hasOwn(periodLabels, value)) period = String(value);
    }

    function renderPeriodPicker() {
      return `<select id="cpOverviewPeriod" class="cp-select" aria-label="Activity timeframe">${periods.map(([value, label]) =>
        `<option value="${value}" ${period === value ? 'selected' : ''}>${label}</option>`
      ).join('')}</select>`;
    }

    function renderReplyTotals() {
      const stages = replyStages();
      const sample = previewOutcomes(stages);
      return [...stages, {id: null, name: 'Unclassified'}].map(({id, name}) => `
        <div class="cpo-reply-count"><dt>${E(name)}</dt><dd>${sample.filter(item => item.stageId === id).length}</dd></div>`
      ).join('');
    }

    function renderReplyOutcomes() {
      return `<section class="cpo-reply-outcomes" aria-labelledby="cpoReplyOutcomesTitle">
        <header class="cpo-reply-head">
          <div><h3 id="cpoReplyOutcomesTitle">Reply outcomes</h3><p>Stages after Replied · ${sampleReplies.length} sample replies</p></div>
          ${btn('Manage outcomes', 'manage-reply-outcomes', 'ghost', 'aria-haspopup="dialog"')}
        </header>
        <dl class="cpo-reply-counts" data-cpo-reply-counts>${renderReplyTotals()}</dl>
      </section>`;
    }

    function outcomeDialog(title, body, footer) {
      const heading = `<div class="cp-grow sx-segment-picker-title">
        <span class="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true">${icon('message')}</span>
        <h2 id="cpDialogTitle">${E(title)}</h2>
      </div>`;
      return dialog(title, `<div class="cpo-outcome-dialog">${body}</div>`, footer, {
        title: heading, descriptionId: 'cpoOutcomeDescription', className: 'cp-draft-navigation-dialog'
      });
    }

    function manageOutcomes(focusStageId) {
      const stages = replyStages();
      const sample = previewOutcomes(stages);
      const manage = outcomeDialog('Reply outcomes', `
        <p id="cpoOutcomeDescription">Set the stages that follow Replied. This preview matches phrases on sample replies. Live AI classification is proposed.</p>
        ${stages.length ? `<ul class="cpo-outcome-stages" aria-label="Reply outcome stages">${stages.map(stage => {
          const count = sample.filter(item => item.stageId === stage.id).length;
          return `<li>
            <div><strong>${E(stage.name)}</strong><small>${E(stage.phrases.join(' · '))}</small></div>
            <span class="cpo-outcome-matches">${count} ${count === 1 ? 'match' : 'matches'}</span>
            ${btn(icon('edit'), 'edit-reply-outcome', 'ghost', `data-id="${E(stage.id)}" aria-label="Edit ${E(stage.name)}" title="Edit ${E(stage.name)}"`)}
          </li>`;
        }).join('')}</ul>` : '<p class="cpo-outcome-empty">Add a stage to start classifying sample replies.</p>'}
      `, btn('Done', 'dialog-close') + btn(icon('plus') + ' Add stage', 'add-reply-outcome', 'primary'));
      const previous = [...manage.querySelectorAll('[data-cp="edit-reply-outcome"]')].find(button => button.dataset.id === focusStageId);
      (previous || manage.querySelector('[data-cp="add-reply-outcome"]')).focus({preventScroll: true});
    }

    function editOutcome(id, values) {
      const stages = replyStages();
      const stage = stages.find(item => item.id === id);
      if (id && !stage) return manageOutcomes();
      const name = values?.name ?? stage?.name ?? '';
      const phrases = values?.phrases ?? stage?.phrases.join(', ') ?? '';
      const editor = outcomeDialog(stage ? 'Edit reply outcome' : 'Add reply outcome', `
        <p id="cpoOutcomeDescription">Name the stage and choose phrases to match in sample replies.</p>
        <form class="cpo-outcome-form" novalidate>
          <div class="cp-field"><label for="cpoOutcomeName">Stage name</label>
            <input id="cpoOutcomeName" class="cp-input" maxlength="48" required value="${E(name)}" placeholder="e.g. Asked about pricing" aria-describedby="cpoOutcomeError">
          </div>
          <div class="cp-field"><label for="cpoOutcomePhrases">Match phrases</label>
            <textarea id="cpoOutcomePhrases" class="cp-input" rows="2" maxlength="280" required placeholder="e.g. share your pricing, how much" aria-describedby="cpoOutcomePhraseHint cpoOutcomeError">${E(phrases)}</textarea>
            <small id="cpoOutcomePhraseHint" class="cpo-outcome-hint">Separate phrases with commas or new lines. Longer matches take precedence.</small>
          </div>
          <p id="cpoOutcomeError" class="cp-error" role="alert" hidden></p>
        </form>
        <section class="cpo-outcome-preview" aria-label="Sample reply preview" aria-live="polite"></section>`,
        (stage ? btn('Remove stage', 'confirm-remove-reply-outcome', 'ghost', `data-id="${E(stage.id)}"`) : '') +
        btn('Cancel', 'manage-reply-outcomes', 'ghost', stage ? `data-id="${E(stage.id)}"` : '') +
        btn(stage ? 'Save changes' : 'Add stage', 'save-reply-outcome', 'primary'));
      const form = editor.querySelector('form');
      const nameInput = form.querySelector('#cpoOutcomeName');
      const phrasesInput = form.querySelector('#cpoOutcomePhrases');
      const status = form.querySelector('#cpoOutcomeError');
      const sample = editor.querySelector('.cpo-outcome-preview');
      const readDraft = () => ({id: stage?.id || 'draft', name: nameInput.value.trim(), phrases: stagePhrases(phrasesInput.value)});
      const withDraft = draft => stage ? stages.map(item => item.id === stage.id ? draft : item) : [...stages, draft];
      const showError = (message, field) => {
        status.textContent = message;
        status.hidden = !message;
        form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
        if (field) {
          field.setAttribute('aria-invalid', 'true');
          field.focus();
        }
      };
      const updateSample = () => {
        const draft = readDraft();
        const matches = previewOutcomes(withDraft(draft)).filter(item => item.stageId === draft.id);
        sample.innerHTML = `<strong>Sample preview <span>${matches.length} of ${sampleReplies.length} matched</span></strong>
          ${matches.length ? `<ul>${matches.map(item => `<li>${E(item.reply)}</li>`).join('')}</ul>` :
            `<p>${draft.phrases.length ? 'No sample replies match these phrases.' : 'Add a phrase to preview matches.'}</p>`}`;
      };
      form.addEventListener('input', () => {
        if (!status.hidden) showError('');
        updateSample();
      });
      form.addEventListener('submit', event => {
        event.preventDefault();
        const draft = readDraft();
        const normalizedName = normalizePhrase(draft.name);
        if (!normalizedName) return showError('Enter a stage name.', nameInput);
        if (normalizedName === 'unclassified' ||
          stages.some(item => item.id !== draft.id && normalizePhrase(item.name) === normalizedName)) {
          return showError('Use a different stage name.', nameInput);
        }
        if (!draft.phrases.length) return showError('Enter at least one match phrase.', phrasesInput);
        const otherPhrases = new Set(stages.filter(item => item.id !== draft.id)
          .flatMap(item => item.phrases.map(normalizePhrase)));
        if (draft.phrases.some(phrase => otherPhrases.has(normalizePhrase(phrase)))) {
          return showError('One of these phrases is already assigned to another stage.', phrasesInput);
        }
        if (!stage) draft.id = root.crypto.randomUUID();
        if (!persistOutcomes(withDraft(draft))) return showError('The stage could not be saved. Please try again.');
        manageOutcomes(draft.id);
      });
      updateSample();
      nameInput.focus({preventScroll: true});
    }

    function persistOutcomes(stages) {
      const db = getDb();
      const previous = db.replyOutcomeStages;
      db.replyOutcomeStages = stages;
      if (!save()) {
        if (previous === undefined) delete db.replyOutcomeStages;
        else db.replyOutcomeStages = previous;
        return false;
      }
      const totals = document.querySelector('[data-cpo-reply-counts]');
      if (totals) totals.innerHTML = renderReplyTotals();
      return true;
    }

    function confirmRemoveOutcome(id) {
      const stage = replyStages().find(item => item.id === id);
      if (!stage) return manageOutcomes();
      pendingRemovalDraft = {
        name: document.getElementById('cpoOutcomeName')?.value,
        phrases: document.getElementById('cpoOutcomePhrases')?.value
      };
      const confirmation = outcomeDialog('Remove reply outcome?', `
        <p id="cpoOutcomeDescription">Remove <strong>${E(stage.name)}</strong> from Reply outcomes. Its sample replies will be classified again against the remaining stages.</p>
        <p id="cpoOutcomeError" class="cp-error" role="alert" hidden></p>`,
        btn('Cancel', 'cancel-remove-reply-outcome', 'ghost', `data-id="${E(id)}"`) +
        btn('Remove stage', 'remove-reply-outcome', 'danger', `data-id="${E(id)}"`));
      confirmation.querySelector('[data-cp="cancel-remove-reply-outcome"]').focus({preventScroll: true});
    }

    function click(action, element) {
      if (action === 'overview-channel') return true;
      const id = element.dataset.id;
      const removalDraft = pendingRemovalDraft;
      if (action !== 'remove-reply-outcome') pendingRemovalDraft = null;
      switch (action) {
        case 'manage-reply-outcomes': manageOutcomes(id); return true;
        case 'add-reply-outcome': editOutcome(); return true;
        case 'edit-reply-outcome': editOutcome(id); return true;
        case 'save-reply-outcome': document.querySelector('.cpo-outcome-form')?.requestSubmit(); return true;
        case 'confirm-remove-reply-outcome': confirmRemoveOutcome(id); return true;
        case 'cancel-remove-reply-outcome': editOutcome(id, removalDraft); return true;
        case 'remove-reply-outcome':
          if (persistOutcomes(replyStages().filter(item => item.id !== id))) {
            pendingRemovalDraft = null;
            manageOutcomes();
          }
          else {
            const status = document.getElementById('cpoOutcomeError');
            status.textContent = 'The stage could not be removed. Please try again.';
            status.hidden = false;
          }
          return true;
        default: return false;
      }
    }

    function renderFunnelRows() {
      const db = getDb(), column = getFunnelScope() === 'mine' ? 3 : 2;
      const visible = leadStages.filter(([id]) => !db.funnelStages?.[id]?.hidden);
      if (!visible.length) return '<div class="cpo-empty-stages">No stages shown. Use Edit stages to bring them back.</div>';
      return leadStages.map(([id, label, all, mine, benchmark, glyph], index) => {
        const pref = db.funnelStages?.[id] || {};
        if (pref.hidden) return '';
        const value = scale(column === 3 ? mine : all);
        // Conversion always refers to the underlying preceding stage, including
        // when that stage is hidden or renamed. Benchmarks remain stage-bound.
        const previous = index ? scale(leadStages[index - 1][column]) : null;
        const rate = previous ? Math.round(value / previous * 100) : null;
        const below = rate !== null && rate < benchmark;
        return `<article class="cpo-stage ${below ? 'is-below' : ''}" data-overview-stage="${E(id)}">
          <span class="cpo-stage-label">${stageIcon(glyph)}<span data-stage-label="${E(id)}">${E(pref.name || label)}</span></span>
          <strong class="cpo-stage-value">${number(value)}</strong>
          ${rate === null ? '<div class="cpo-stage-entry">Starting cohort</div>' : `<div class="cpo-stage-conversion" aria-label="${rate}% conversion; ${benchmark}% benchmark${below ? '; ' + (benchmark - rate) + ' percentage points below benchmark' : ''}"><div class="cpo-stage-rate"><strong>${rate}%</strong><span>vs ${benchmark}%</span></div>${root.SproutsCampaignReporting.renderBar(rate,pref.name||label,rate+'% from previous stage · '+benchmark+'% benchmark',{E},below?'warn':'accent',benchmark)}<span class="cpo-stage-delta">${below ? (benchmark - rate) + ' pp below' : ''}</span></div>`}
        </article>`;
      }).join('');
    }

    function renderSending() {
      const disclosures = rememberReadiness();
      const db = getDb(), boxes = db.mailboxes || [], enabled = db.sendingEnabled !== false;
      const healthy = boxes.filter(box => box.status === 'Healthy' && box.dns);
      const capacity = healthy.reduce((n, box) => n + limit(box), 0);
      const used = healthy.reduce((n, box) => n + (usedByMailbox[box.id] || 0), 0);
      const needsAttention = boxes.filter(box => !box.dns || !['Healthy','Warming'].includes(box.status)
        || (box.bounceRate != null && Number(box.bounceRate) >= parseFloat(db.protection?.bounce || '5%')));
      const warming = boxes.filter(box => box.status === 'Warming' && !needsAttention.includes(box));
      const readyMailboxes = healthy.filter(box => !needsAttention.includes(box));
      const groups = [
        ['paused', 'Needs attention', 'warning', needsAttention.length],
        ['warming', 'Warming', 'clock', warming.length],
        ['sending', 'Ready', 'send', readyMailboxes.length]
      ];
      const domains = [...new Set(boxes.map(box => String(box.email || '').split('@')[1]).filter(Boolean))];
      const issues = domains.filter(domain => boxes.some(box => String(box.email).endsWith('@' + domain) && !box.dns));
      const ready = domains.filter(domain => !issues.includes(domain));
      return `<details id="cpoChannelReadiness" class="cpo-report-details" ${disclosures.get('cpoChannelReadiness')?'open':''}>
        <summary><span class="cpo-icon-well is-accent">${icon('mail')}</span><b id="cpoSendingTitle">Channel readiness</b><span>Mailboxes, domains and sending controls</span>${icon('chevD')}</summary>
        <section class="cpo-sending" aria-labelledby="cpoSendingTitle">
        <div class="cpo-sending-overview"><div class="cpo-workspace-switch"><span class="cpo-live-dot ${enabled ? '' : 'is-off'}"></span><strong>Sending ${enabled ? 'on' : 'off'}</strong><button type="button" class="cp-sending-toggle" role="switch" aria-label="Enable workspace sending" aria-checked="${enabled}" data-cp="sending-toggle"><span></span></button></div><span class="cpo-daily-quantity"><strong>${number(Math.max(0, capacity - used))}</strong> of ${number(capacity)} sends left today</span><span class="cpo-bounce">${icon('roleShield')}<strong>Unavailable</strong> bounce rate</span></div>
        ${issues.length ? `<div class="cpo-attention"><span class="cpo-attention-icon">${icon('warning')}</span><span><strong>${E(issues.join(', '))}</strong><small>DMARC needs attention</small></span>${btn('Review ' + icon('arrowR'), 'review-sending-domains', 'ghost')}</div>` : ''}
        <div class="cpo-sending-groups cpo-mailbox-aggregate">${groups.map(([state, title, glyph, total]) => `<div class="cpo-sending-group is-${state}"><header><span class="cpo-state-title">${icon(glyph)}${title}</span><span class="cpo-state-count">${total}</span></header></div>`).join('')}${btn('Manage mailboxes '+icon('arrowR'),'manage-mailboxes','ghost')}</div>
        ${ready.length ? `<details id="cpoDomainChecks" class="cpo-domain-checks" ${disclosures.get('cpoDomainChecks')?'open':''}><summary>${icon('check')}<span>${ready.length} ${ready.length === 1 ? 'domain' : 'domains'} ready</span><span class="cpo-domain-hint">SPF, DKIM and DMARC</span>${icon('chevD')}</summary><div>${ready.map(domain => `<span>${icon('globe')}${E(domain)}<small>Checks passed</small></span>`).join('')}</div></details>` : ''}
        </section>
      </details>`;
    }

    function renderLeadFunnel() {
      const disclosures = rememberFunnel(), scope = getFunnelScope();
      const funnelPeriod = period === 'all' ? '30 days' : periodLabels[period];
      return `<details id="cpoLeadFunnel" class="cpo-report-details" ${disclosures.get('cpoLeadFunnel')?'open':''}><summary><span class="cpo-icon-well is-accent">${icon('trend')}</span><b>Lead funnel</b><span>Stages and benchmarks</span>${icon('chevD')}</summary><section class="cpo-funnel" aria-labelledby="cpoFunnelTitle"><header class="cpo-section-head"><div><h2 id="cpoFunnelTitle" class="sr-only">Lead funnel</h2><span class="cpo-section-meta">Sample funnel · Last ${funnelPeriod}</span></div><div class="cpo-funnel-actions"><div class="seg" role="group" aria-label="Funnel owner">${['all', 'mine'].map(value => `<button type="button" class="${scope === value ? 'on' : ''}" aria-pressed="${scope === value}" data-cp="funnel-scope" data-value="${value}">${value === 'all' ? 'All' : 'Mine'}</button>`).join('')}</div>${btn('Edit stages', 'edit-stages', 'ghost', 'aria-haspopup="dialog" aria-expanded="false"')}</div></header><div class="cp-lead-funnel">${renderFunnelRows()}</div><footer class="cpo-funnel-key"><span>Conversion from the previous stage</span><span><i aria-hidden="true"></i>Reference benchmark</span></footer>${renderReplyOutcomes()}</section></details>`;
    }

    // Retained for review/rollback via ?campaignOverview=classic.
    function renderClassic() {
      const db = getDb(), live = (db.campaigns || []).filter(c => !c.archived);
      const activityScope = period === 'all' ? 'All recorded activity' : 'Sample activity · Last ' + periodLabels[period];
      const outcomeTitle = period === 'all' ? 'Recorded outcomes' : 'Sample outcomes';
      const metrics = period === 'all' ? workspaceMetrics() : Object.fromEntries(
        Object.entries(sampleActivity).map(([key, value]) => [key, scale(value)])
      );
      const running = live.filter(c => c.status === 'Running').length, paused = live.filter(c => c.status === 'Paused').length;
      const drafts = live.filter(c=>c.status==='Draft').length;
      const enrolled = live.reduce((sum, c) => sum + audience(c).length, 0);
      return `<div class="cpo-overview cp-dashboard-page">
        <header class="cpo-overview-heading"><div><h2>Campaign overview</h2><p>Activity and campaign operations at a glance</p></div>${renderPeriodPicker()}</header>
        <div class="cpo-operation-band">${[[running,'Running','play','positive'],[paused,'Paused','pause','warning'],[drafts,drafts===1?'Draft':'Drafts','edit','accent'],[enrolled,'Enrolled','users','accent']].map(([value,label,glyph,tone])=>`<div><span class="cpo-icon-well is-${tone}">${icon(glyph)}</span><strong>${number(value)}</strong><span>${label}</span></div>`).join('')}</div>
        <p class="cp-chart-description cpo-provenance">${activityScope}</p>
        ${root.SproutsCampaignReporting?.renderMetrics(metrics,{E,icon})||''}
        <div class="cpo-overview-main">${root.SproutsCampaignReporting?.renderOutcomeChart(metrics,{E,icon},{scope: activityScope, title: outcomeTitle})||''}<section class="cpo-work-card"><header><span class="cpo-icon-well is-accent">${icon('send')}</span><h2>Campaign operations</h2></header><div><strong>${number(drafts)} ${drafts===1?'draft':'drafts'}</strong><p>Review audiences, sequences and launch readiness.</p></div><div><strong>${number(paused)} paused</strong><p>Review campaign settings before resuming.</p></div>${btn('Open campaigns '+icon('arrowR'),'home-tab','ghost','data-value="campaigns"')}</section></div>
        ${renderLeadFunnel()}
      </div>`;
    }
    function activityData() {
      const data = Object.fromEntries(Object.entries(channelSamples).map(([key, sample]) => [key,
        Object.fromEntries(Object.entries(sample).map(([metric, value]) => [metric, scale(value)]))
      ]));
      data.email.bounced = data.email.sent - data.email.delivered;
      data.calls.unanswered = data.calls.dialed - data.calls.connected - data.calls.voicemail;
      data.linkedin.touches = data.linkedin.requests + data.linkedin.sent;
      data.all = {
        activities: data.email.sent + data.calls.dialed + data.linkedin.touches,
        replies: data.email.replies + data.linkedin.replies,
        connected: data.calls.connected,
        engagements: data.email.replies + data.linkedin.replies + data.calls.connected,
        positive: data.email.positive + data.calls.positive + data.linkedin.positive,
        meetings: data.email.meetings + data.calls.meetings + data.linkedin.meetings
      };
      return data;
    }

    const rate = (value, total) => total ? (value / total * 100).toFixed(1) + '%' : '—';
    const activityScope = () => 'Sample activity · ' + (period === 'all' ? 'All time' : 'Last ' + periodLabels[period]);

    function renderChannelFilter() {
      return `<div class="cpo-activity-toolbar"><div class="seg cpo-channel-filter" role="group" aria-label="Filter overview by channel">
        ${channelOptions.map(([id, label, glyph]) => `<button type="button" class="${channel === id ? 'on' : ''}" aria-pressed="${channel === id}" aria-controls="cpoActivity" data-cp="overview-channel" data-overview-filter data-value="${id}">${icon(glyph)}${label}</button>`).join('')}
      </div><p class="cp-chart-description cpo-provenance">${activityScope()}</p></div>`;
    }

    function renderActivityMetrics(data) {
      const m = data[channel];
      const values = channel === 'all' ? [
        ['Activities', m.activities, 'layers', 'Calls, emails and LinkedIn touches', 'accent'],
        ['Replies & connects', m.engagements, 'message', `${number(m.replies)} replies · ${number(m.connected)} connected calls`, 'positive'],
        ['Positive outcomes', m.positive, 'check', 'Interested or qualified', 'accent'],
        ['Meetings booked', m.meetings, 'cal', 'Across all channels', 'accent']
      ] : channel === 'calls' ? [
        ['Calls dialed', m.dialed, 'phone', 'Total call attempts', 'accent'],
        ['Connected', m.connected, 'users', 'Calls answered by a person', 'positive'],
        ['Conversations', m.conversations, 'message', 'Meaningful conversations', 'accent'],
        ['Meetings booked', m.meetings, 'cal', 'From calls', 'accent'],
        ['Connect rate', rate(m.connected, m.dialed), 'trend', `${number(m.connected)} of ${number(m.dialed)} attempts`, 'accent']
      ] : channel === 'email' ? [
        ['Emails sent', m.sent, 'mail', 'Total emails sent', 'accent'],
        ['Delivered', m.delivered, 'check', `${rate(m.delivered, m.sent)} of sent`, 'positive'],
        ['Replies', m.replies, 'message', `${rate(m.replies, m.delivered)} of delivered`, 'accent'],
        ['Meetings booked', m.meetings, 'cal', 'From email', 'accent'],
        ['Bounce rate', rate(m.bounced, m.sent), 'warning', `${number(m.bounced)} of ${number(m.sent)} sends`, 'warning']
      ] : [
        ['Requests sent', m.requests, 'li-neutral', 'Connection invitations', 'accent'],
        ['Accepted', m.accepted, 'users', `${rate(m.accepted, m.requests)} acceptance rate`, 'positive'],
        ['Messages sent', m.sent, 'send', 'Messages and InMail', 'accent'],
        ['Replies', m.replies, 'message', `${rate(m.replies, m.sent)} of messages`, 'accent'],
        ['Meetings booked', m.meetings, 'cal', 'From LinkedIn', 'accent']
      ];
      return `<div class="cpo-metric-summary" data-metric-count="${values.length}" aria-label="${channelOptions.find(([id]) => id === channel)[1]} activity summary">${values.map(([label, value, glyph, help, tone]) => `<div class="cpo-metric"><span class="cpo-metric-label"><span class="cpo-icon-well is-${tone}">${icon(glyph)}</span>${E(label)}</span><strong>${E(typeof value === 'number' ? number(value) : value)}</strong><small>${E(help)}</small></div>`).join('')}</div>`;
    }

    function renderChannelPerformance(data) {
      const rows = [
        ['calls', 'Calls', 'phone', data.calls.dialed, 'calls dialed', data.calls.connected, 'connected', rate(data.calls.connected, data.calls.dialed) + ' connect rate', data.calls.meetings],
        ['email', 'Email', 'mail', data.email.sent, 'emails sent', data.email.replies, 'replies', rate(data.email.replies, data.email.delivered) + ' reply rate', data.email.meetings],
        ['linkedin', 'LinkedIn', 'li-neutral', data.linkedin.touches, 'touches', data.linkedin.replies, 'replies', rate(data.linkedin.replies, data.linkedin.sent) + ' reply rate', data.linkedin.meetings]
      ];
      const max = Math.max(...rows.map(row => row[3]), 1);
      return `<section class="cp-result-card cpo-channel-performance" aria-labelledby="cpoChannelsTitle">
        <header class="cpo-chart-head"><span class="cpo-icon-well is-accent">${icon('layers')}</span><div><h2 id="cpoChannelsTitle">Channel performance</h2><p class="cp-chart-description">Activity and outcomes across your channels</p></div></header>
        <div class="cpo-channel-table-wrap"><table class="cpo-channel-table" data-column-dnd="off" aria-label="Campaign performance by channel"><thead><tr><th scope="col">Channel</th><th scope="col">Activity</th><th scope="col">Engagement</th><th scope="col">Meetings</th></tr></thead>
        <tbody>${rows.map(([id, label, glyph, total, unit, engaged, engagement, conversion, meetings]) => `<tr><th scope="row"><span class="cpo-channel-link"><span class="cpo-icon-well is-accent">${icon(glyph)}</span>${label}</span></th><td><strong>${number(total)}</strong> <span>${unit}</span><span class="cpo-volume-track" aria-hidden="true"><i style="width:${total / max * 100}%"></i></span></td><td><strong>${number(engaged)}</strong> <span>${engagement}</span><small>${conversion}</small></td><td class="cpo-channel-meetings"><strong>${number(meetings)}</strong></td></tr>`).join('')}</tbody></table></div>
        <p class="cpo-channel-footnote">LinkedIn activity includes ${number(data.linkedin.requests)} connection requests and ${number(data.linkedin.sent)} messages. Reply rates use delivered emails or sent LinkedIn messages.</p>
      </section>`;
    }

    function renderChannelOutcomes(data) {
      const m = data[channel];
      const label = channelOptions.find(([id]) => id === channel)[1];
      const rows = channel === 'calls' ? [
        ['Connected', m.connected, 'positive'], ['Voicemail', m.voicemail, 'accent'], ['No answer', m.unanswered, 'warning'],
        ['Interested', m.positive, 'positive'], ['Meetings booked', m.meetings, 'accent']
      ] : channel === 'email' ? [
        ['Sent', m.sent, 'accent'], ['Delivered', m.delivered, 'positive'], ['Replies', m.replies, 'accent'], ['Meetings', m.meetings, 'accent'], ['Bounced', m.bounced, 'warning']
      ] : [
        ['Requests sent', m.requests, 'accent'], ['Accepted', m.accepted, 'positive'], ['Messages', m.sent, 'accent'], ['Replies', m.replies, 'accent'], ['Meetings', m.meetings, 'accent']
      ];
      const max = Math.max(...rows.map(row => row[1]), 1);
      const magnitude = Math.pow(10, Math.floor(Math.log10(max / 4)));
      const step = [1, 2, 5, 10].find(value => value * magnitude >= max / 4) * magnitude;
      const ceiling = step * 4;
      const description = channel === 'calls' ? 'Call attempts and outcomes from connected calls' : 'Activity and outcomes · Independent categories';
      const note = channel === 'calls' ? `${number(m.conversations)} conversations · Interested and meetings booked are outcomes from connected calls.` : channel === 'linkedin' ? 'Connection requests and messages are separate activities. Acceptance rate uses requests; reply rate uses messages.' : 'Delivery and replies are measured separately. Bounce rate uses all sent emails.';
      return `<section class="cp-result-card cpo-outcome-chart cpo-channel-outcomes" data-channel="${channel}" aria-label="${label} outcomes chart"><header class="cpo-chart-head"><span class="cpo-icon-well is-accent">${icon(channel === 'calls' ? 'phone' : channel === 'email' ? 'mail' : 'li-neutral')}</span><div><h2>${channel === 'calls' ? 'Call' : label} outcomes</h2><p class="cp-chart-description">${description}</p></div></header>
        <div class="cpo-plot" role="table" aria-label="${label} outcome counts"><div class="cpo-plot-axis" aria-hidden="true"><span></span><div>${[0, .25, .5, .75, 1].map(value => `<span>${ceiling * value}</span>`).join('')}</div><span>Count</span></div>
        ${rows.map(([name, value, tone]) => `<div class="cpo-plot-row ${channel === 'calls' && name === 'Interested' ? 'cpo-call-conversion-start' : ''}" role="row"${channel === 'calls' ? ` data-outcome-kind="${['Interested', 'Meetings booked'].includes(name) ? 'conversion' : 'attempt'}"` : ''}><span role="rowheader">${E(name)}</span><div role="cell" class="cpo-static-plot" aria-label="${E(name)}: ${number(value)}"><span class="cpo-plot-track"><i class="is-${tone}" style="width:${value / ceiling * 100}%"></i></span></div><strong role="cell">${number(value)}</strong></div>`).join('')}</div>
        <p class="cpo-channel-footnote">${note}</p></section>`;
    }

    function renderOperations(live) {
      const drafts = live.filter(c => c.status === 'Draft').length;
      const paused = live.filter(c => c.status === 'Paused').length;
      const running = live.filter(c => c.status === 'Running').length;
      return `<section class="cpo-work-card"><header><span class="cpo-icon-well is-accent">${icon('send')}</span><div><h2>Campaign operations</h2><p class="cp-chart-description">Across all channels</p></div></header>
        <div><strong>${number(drafts)} ${drafts === 1 ? 'draft' : 'drafts'}</strong><p>${drafts ? 'Review audiences, sequences and launch readiness.' : 'No campaigns waiting to launch.'}</p></div>
        <div><strong>${number(paused)} paused</strong><p>${paused ? 'Review campaign settings before resuming.' : 'No paused campaigns to review.'}</p></div>
        <div><strong>${number(running)} running</strong><p>${running ? 'Campaigns are working through their sequences.' : 'Launch a campaign to start reaching prospects.'}</p></div>
        ${btn('Open campaigns ' + icon('arrowR'), 'home-tab', 'ghost', 'data-value="campaigns"')}</section>`;
    }

    function render() {
      if (new URLSearchParams(root.location?.search || '').get('campaignOverview') === 'classic') return renderClassic();
      rememberFunnel();
      const live = (getDb().campaigns || []).filter(c => !c.archived);
      const data = activityData();
      const running = live.filter(c => c.status === 'Running').length;
      const paused = live.filter(c => c.status === 'Paused').length;
      const drafts = live.filter(c => c.status === 'Draft').length;
      const enrolled = live.reduce((sum, c) => sum + audience(c).length, 0);
      // The lead funnel is workspace-wide; preserve its existing controls and
      // rules in the consolidated view, without implying channel attribution.
      const funnel = channel === 'all' ? renderLeadFunnel()
        .replace('<b>Lead funnel</b><span>Stages and benchmarks</span>', '<b>Lead funnel</b><span>All channels · Stages and benchmarks</span>') : '';
      return `<div class="cpo-overview cpo-consolidated cp-dashboard-page" data-overview-channel="${channel}">
        <header class="cpo-overview-heading"><div><h2>Campaign overview</h2><p>Calls, email and LinkedIn activity in one place</p></div>${renderPeriodPicker()}</header>
        <div class="cpo-operation-band" aria-label="Current campaigns across all channels">${[[running, 'Running', 'play', 'positive'], [paused, 'Paused', 'pause', 'warning'], [drafts, drafts === 1 ? 'Draft' : 'Drafts', 'edit', 'accent'], [enrolled, 'Enrolled', 'users', 'accent']].map(([value, label, glyph, tone]) => `<div><span class="cpo-icon-well is-${tone}">${icon(glyph)}</span><strong>${number(value)}</strong><span>${label}</span></div>`).join('')}</div>
        <p class="cp-chart-description cpo-provenance">${activityScope()}</p>
        <section id="cpoActivity" class="cpo-activity" aria-label="Channel activity" aria-live="polite" aria-atomic="true">
          ${renderActivityMetrics(data)}
          <div class="cpo-overview-main">${channel === 'all' ? renderChannelPerformance(data) : renderChannelOutcomes(data)}${renderOperations(live)}</div>
        </section>${funnel}
      </div>`;
    }
    return {render, renderFunnelRows, renderSending, setPeriod, click};
  }
  root.SproutsCampaignOverview = {create};
})(typeof window !== 'undefined' ? window : globalThis);
