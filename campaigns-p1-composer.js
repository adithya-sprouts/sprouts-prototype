/* Step composer extends the existing Campaigns inspector and signature editor. */
(() => {
  'use strict';

  const channels = new Set(['Email', 'Call', 'SMS', 'WhatsApp', 'LinkedIn', 'Task']);
  const linkedInActions = [
    ['Message', 'Send message'],
    ['Connection request', 'Send connection request'],
    ['InMail', 'Send InMail'],
    ['View profile', 'View profile'],
    ['Like recent post', 'Like recent post'],
    ['Comment on recent post', 'Comment on recent post'],
    ['Endorse skills', 'Endorse skills'],
    ['Follow profile', 'Follow profile']
  ];
  const personalization = [
    ['first', 'First name', 'there'],
    ['name', 'Full name', 'there'],
    ['company', 'Company name', 'your team'],
    ['title', 'Job title', 'your role'],
    ['email', 'Work email', 'your email'],
    ['linkedin', 'LinkedIn profile', 'your profile'],
    ['signal', 'Account signal', 'your recent activity'],
    ['personalized_message_1', 'Personalized message 1', 'I thought this might be useful.'],
    ['email_1', 'Email 1', 'Would a quick conversation be useful?'],
    ['email_2', 'Email 2', 'Following up in case this is relevant.'],
    ['email_3', 'Email 3', 'Happy to reconnect when the timing is right.'],
    ['opener', 'Opener', 'I noticed your recent activity.'],
    ['why_now', 'Why now', 'I thought this might be timely.'],
    ['proof', 'Proof', 'We help teams make outreach more relevant.'],
    ['ask', 'Ask', 'Would a short conversation be useful?'],
    ['signature', 'Email signature', '']
  ];
  const topicChoices = ['Politics', 'Religion', 'Personal topics', 'Job posting'];
  const prompts = ['Warm up', 'Start a conversation', 'Compliment the approach', 'Custom prompt'];
  const examplePrompt = 'Reference one detail from the post, add a relevant observation, and end with a brief question. Keep it under two sentences.';
  const linkNames = {video: 'Watch the video', meeting: 'Book a meeting', calendly: 'Book time on Calendly'};
  const attachmentTypes = new Set(['application/pdf', 'text/plain', 'image/png', 'image/jpeg', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
  const variantChoice = new WeakMap();
  const supports = step => channels.has(step?.channel);
  const copyType = step => step.channel !== 'LinkedIn' || ['Message', 'InMail', 'Voice note'].includes(step.options.type) || (step.options.type === 'Connection request' && step.options.connectionNote !== false);

  function fieldTools(deps) {
    const dis = deps.disabled ? 'disabled' : '';
    const field = key => `data-step-field="${key}" ${dis}`;
    const opt = key => `data-step-option="${key}" ${dis}`;
    const draftOpt = key => `data-p1-option="${key}" ${dis}`;
    const notes = (label, value, attr, placeholder = '') => `<label class="cp-field">${deps.E(label)}<textarea class="cp-input" rows="4" placeholder="${deps.E(placeholder)}" ${attr}>${deps.E(value ?? '')}</textarea></label>`;
    return {...deps, dis, field, opt, draftOpt, notes};
  }

  function render(c, s, deps) {
    const ui = fieldTools(deps);
    const {E, input, select, field} = ui;
    let content = '';
    if (s.channel === 'Email') content = email(c, s, ui);
    else if (s.channel === 'LinkedIn') content = linkedIn(c, s, ui);
    else if (s.channel === 'Call') content = call(c, s, ui);
    else if (s.channel === 'Task') content = task(s, ui);
    else content = compactMessage(s, ui);
    const {delivery,writing} = channelOptions(c, s, ui);
    const reply = s.channel!=='Task' && s.channel!=='Call' && copyType(s)
      ? select('On reply', s.options.reply ?? 'Stop everything', ['Stop everything', 'Ignore auto-replies'], ui.opt('reply')) : '';
    return `<div class="cp-p1-compose cp-stack" data-p1-compose data-channel="${E(s.channel)}">${content}${details('Step options', ui.icon, `
      ${input('Step name', s.name, field('name'))}
      ${delivery ? `<section class="cp-p1-option-block"><h4>Delivery</h4>${delivery}</section>` : ''}
      ${writing || reply ? `<section class="cp-p1-option-block"><h4>Message behavior</h4>${writing}${reply}</section>` : ''}
    `)}</div>`;
  }

  function details(title, icon, content, glyph = 'settings') {
    return `<details class="cp-inspector-disclosure">
      <summary data-detail-key="${title}">${icon(glyph)}<span class="cp-disclosure-label"><strong>${title}</strong></span>${icon('chevR', 'ic sm cp-disclosure-chevron')}</summary>
      <div class="cp-stack cp-inspector-section-body">${content}</div>
    </details>`;
  }

  function channelOptions(c, s, ui) {
    const {select, checkbox, opt, notes, dis} = ui;
    const o = s.options;
    const mode = select('Message mode', s.mode, ['AI per contact', 'Message parts', ['Shared', 'Shared template']], ui.field('mode'));
    const parts = s.mode === 'Message parts' ? `
      ${[['opener','Opener'],['why_now','Why now'],['proof','Proof'],['ask','Ask']].map(([key, label]) => notes(label, s.parts?.[key], `data-step-part="${key}" ${dis}`)).join('')}
      ${ui.btn('Use parts in message','use-message-parts','ghost',dis)}` : '';
    const guidance = s.mode === 'AI per contact' ? `
      <div class="cp-fields">${select('Tone', o.tone || c.settings.voice, ['Professional','Conversational','Concise'], opt('tone'))}
      ${select('Length', o.length || 'Short', ['Short','Medium','Detailed'], opt('length'))}</div>
      ${select('Angle', o.angle || 'Relevant question', ['Relevant question','Useful insight','Proof point'], opt('angle'))}
      ${select('Call to action', o.cta || 'Start a conversation', ['Start a conversation','Book a meeting','Share a resource'], opt('cta'))}
      ${select('Personalize from', o.signal || 'Account activity', ['Account activity','Role change','Hiring','Funding'], opt('signal'))}` : '';
    const writing = mode + parts + guidance;
    if (s.channel === 'Task') return {delivery:'',writing:''};
    if (s.channel === 'Email') return {writing,delivery:`
      ${select('Thread', o.thread, ['New thread','Reply in thread'], opt('thread'))}
      ${checkbox('Plain text for this step', o.plain, opt('plain'))}`};
    if (s.channel === 'SMS') return {writing,delivery:`
      ${select('Number', o.number, ['Local presence','Fixed business number'], opt('number'))}
      ${checkbox('STOP opts out on every channel', o.stop, opt('stop'))}`};
    if (s.channel === 'WhatsApp') return {writing,delivery:`
      ${select('Delivery format', o.template, ['Approved template','Free text'], opt('template'))}
      ${checkbox('Only opted-in contacts', o.optIn, opt('optIn'))}
      ${checkbox('Attach one-pager', o.media, opt('media'))}
      <p class="cp-muted">Free text requires an inbound conversation. Confirm template approval and consent with your provider.</p>`};
    if (s.channel === 'LinkedIn') return {writing:copyType(s)?writing:'',delivery:`
      ${select('Warm up first', o.warmup || 'Nothing', ['Nothing','View profile','Like a post','Comment'], opt('warmup'))}
      ${o.type==='Connection request'?checkbox('Skip if already connected', o.skipConnected, opt('skipConnected'))+
        checkbox('Advance when the connection is accepted', o.advanceOnAccept, opt('advanceOnAccept')):''}`};
    return {writing:'',delivery:`
      ${checkbox('Voicemail drop', o.voicemail, opt('voicemail'))}
      ${checkbox('Record and transcribe', o.record, opt('record'))}
      ${checkbox('Local presence number', o.local, opt('local'))}
      ${o.callMode === 'Parallel dial' ? select('Lines at once', o.lines, ['2','3','5'], opt('lines')) : ''}
      ${o.callMode === 'AI agent' ? `${select('Voice', o.voice, ['Ava','Noah','Priya'], opt('voice'))}${checkbox('Hand off on interest', o.handoff, opt('handoff'))}` : ''}`};
  }

  function email(c, s, ui) {
    const {input, field, draftOpt, icon} = ui;
    const o = s.options;
    const rich = (body, bodyHtml) => window.SproutsCampaignSignature.renderMessage({body, bodyHtml}, ui.disabled, ui);
    return `
      <div class="cp-p1-variant-switch">
        <div class="seg" role="group" aria-label="Email variant" data-p1-variants ${o.ab ? '' : 'hidden'}>
          <button type="button" class="on" data-p1-variant="a" aria-pressed="true">Variant A</button>
          <button type="button" data-p1-variant="b" aria-pressed="false">Variant B</button>
        </div>
      </div>
      <div class="cp-p1-variant-panes">
        <section class="cp-p1-variant-pane" aria-label="Variant A" data-p1-variant-pane="a">
          <div class="cp-p1-envelope">${input('Subject', s.subject, field('subject')+' maxlength="250"')}${recipients(s, ui)}</div>
          ${rich(s.body, s.bodyHtml)}
        </section>
        <section class="cp-p1-variant-pane" aria-label="Variant B" data-p1-variant-pane="b" hidden>
          <div class="cp-p1-envelope">${input('Subject', o.variantSubject ?? s.subject, draftOpt('variantSubject')+' maxlength="250"')}</div>
          ${rich(s.variant || '', s.variantHtml)}
        </section>
      </div>
      ${writeTools(ui, {email: true, preview: ui.btn('Contact preview', 'preview-step', 'ghost', 'aria-label="Preview with a contact"')})}
      <div data-p1-attachments class="cp-p1-attachments"></div>
      ${c.settings.plain || o.plain ? '<p class="cp-muted cp-p1-form-note">Campaign delivery uses plain text. Formatting is kept in this draft.</p>' : ''}
      ${ui.disabled ? '' : details('A/B variants', icon, `
        <div class="cp-actions" data-p1-add-variants ${o.ab ? 'hidden' : ''}>
          <button type="button" class="btn ghost sm" data-p1-write="add-variant">${icon('plus')}Add variant</button>
          <button type="button" class="btn ghost sm" data-p1-write="ai-variant">${icon('sparkle')}Generate AI variant</button>
        </div>
        <button class="btn ghost sm cp-p1-inline" type="button" data-p1-write="remove-variant" data-p1-remove-variant hidden>Turn off A/B test</button>
      `, 'flow')}`;
  }

  function recipients(s, ui) {
    const {input, draftOpt, icon} = ui;
    const cc = s.options.cc || '';
    const bcc = s.options.bcc || '';
    if (ui.disabled && !cc && !bcc) return '';
    return `<details class="cp-p1-recipients" ${cc||bcc?'open':''}>
      <summary data-detail-key="Recipients">CC / BCC ${icon('chevD','ic sm cp-disclosure-chevron')}</summary>
      <div class="cp-p1-recipients-fields">
        ${[['cc','CC',cc],['bcc','BCC',bcc]].map(([key,label,value]) => `<div data-p1-recipient-field="${key}">
          ${input(label, value, draftOpt(key)+' inputmode="email" placeholder="name@example.com" maxlength="500"')}
        </div>`).join('')}
      </div>
    </details>`;
  }

  function assignedSeats(c, seats, selected) {
    const assigned = c.settings.linkedinSeats || [];
    const choices = [];
    for (const value of assigned) {
      const seat = seats?.find(x => [x.id, x.name, x.owner].includes(value));
      const valid = seat && seat.active !== false && (!seat.status || ['Healthy', 'Warming', 'Active'].includes(seat.status));
      if (valid) choices.push([String(value), seat.name || seat.owner]);
    }
    const hasSelected = choices.some(([key]) => key === selected);
    return {
      choices: selected && !hasSelected ? [...choices, [selected, selected + ' · Unavailable']] : choices,
      defaultName: choices[0]?.[1]
    };
  }

  function linkedIn(c, s, ui) {
    const {select, checkbox, opt, draftOpt, field, notes, input, icon, E, dis} = ui;
    const o = s.options;
    const options = o.type === 'Voice note' ? [...linkedInActions, ['Voice note', 'Voice note (existing)']] : linkedInActions;
    const assigned = assignedSeats(c, ui.linkedinSeats, o.linkedinSeat);
    const type = o.type || 'Message';
    let body = `
      ${select('Action', type, options, opt('type'))}
      ${select('LinkedIn account', o.linkedinSeat || '', [['', assigned.defaultName ? 'Campaign default · ' + assigned.defaultName : 'No available campaign account'], ...assigned.choices], opt('linkedinSeat'))}`;
    if (type === 'Connection request') {
      const hasNote = o.connectionNote ?? !!s.body?.trim();
      body += `<div class="cp-p1-note-row">
        ${checkbox('Add a connection note', hasNote, opt('connectionNote'))}
        <button type="button" class="cp-icon" aria-label="Connection note limits" aria-expanded="false" data-p1-write="linkedin-help">${icon('info')}</button>
      </div>
      <p class="cp-note" data-p1-linkedin-help hidden>Sample account limits: 3 requests with a note per month on Free. The paid-plan example allows 300 characters per note, with no monthly note cap. Check the connected plan for its actual limits.</p>
      ${hasNote ? `<label class="cp-field">Connection note<textarea class="cp-input cp-p1-message" rows="4" maxlength="300" ${field('body')}>${E(s.body || '')}</textarea><span class="cp-muted" data-p1-count></span></label>${writeTools(ui)}` : ''}`;
    } else if (type === 'Endorse skills') {
      body += select('Number of skills', o.endorseCount || '1', [['1','1 skill'], ['2','2 skills'], ['3','3 skills']], opt('endorseCount'));
    } else if (type === 'Comment on recent post') {
      body += `${select('Comment prompt', o.commentPrompt || prompts[0], prompts, opt('commentPrompt'))}
      ${o.commentPrompt === 'Custom prompt' ? `${notes('Prompt', o.commentPromptText, draftOpt('commentPromptText'), 'How should the comment respond to the post?')}<button type="button" class="btn ghost sm cp-p1-inline" data-p1-write="prompt-suggestion" ${dis}>${icon('sparkle')}Suggest a prompt</button>` : ''}
      ${checkbox('Skip if no posts in the last 30 days', o.skipOlderPosts !== false, opt('skipOlderPosts'))}
      <div class="cp-field"><span>Skip posts about</span><div class="cp-actions cp-p1-topics">${topicChoices.map(topic => `<button type="button" class="btn ghost sm" data-p1-topic="${E(topic)}" aria-pressed="${(o.skipTopics || []).includes(topic)}" ${dis}>${E(topic)}</button>`).join('')}</div></div>`;
    } else if (['Message','InMail','Voice note'].includes(type)) {
      body += `${type === 'InMail' ? input('Subject', s.subject, field('subject')+' maxlength="200"') : ''}
        <label class="cp-field">${type === 'Voice note' ? 'Voice note script' : 'Message'}<textarea class="cp-input cp-p1-message" rows="5" ${field('body')}>${E(s.body || '')}</textarea></label>
        ${writeTools(ui)}`;
    }
    return body;
  }

  function call(c, s, ui) {
    const {E, icon, select, field, opt, notes} = ui;
    const modes = [['Rep dialer','Live Assist'], ['AI agent','Autopilot']];
    if (s.options.callMode === 'Parallel dial') modes.push(['Parallel dial','Parallel dial (existing)']);
    return `${select('Call mode', s.options.callMode || 'Rep dialer', modes, opt('callMode'))}
      ${notes('Call brief', s.body, field('body'), 'What should the caller cover?')}
      <div class="cp-p1-call-route">${icon('phone')}<div><strong>Sprouts Dialer</strong><p class="cp-muted">Calling number · ${E(c.settings.phone || 'Set in campaign settings')}</p></div></div>`;
  }

  function task(s, ui) {
    const {input, select, notes, field, opt, draftOpt, icon} = ui;
    const o = s.options;
    return `<div class="cp-fields">${select('Task type', o.taskType || 'To-do', ['To-do','Meeting'], opt('taskType'))}
      ${select('Assignee', o.assignee || 'You', ['You','SDR pod','Unassigned'], opt('assignee'))}</div>
      ${notes(o.taskType === 'Meeting' ? 'Meeting notes' : 'Instructions', s.body || '', field('body'), 'Add context for the person assigned to this task.')}
      ${input('Due after the step (days)', o.due ?? 0, draftOpt('due')+' min="0" max="90" step="1"', 'number')}
      ${o.taskType === 'Meeting' ? `<p class="cp-note cp-p1-call-route">${icon('cal')}<span>This creates a task to book a meeting with the contact.</span></p>` : ''}`;
  }

  function compactMessage(s, ui) {
    const {E, field, icon} = ui;
    return `<label class="cp-field">Message<textarea class="cp-input cp-p1-message" rows="6" ${field('body')}>${E(s.body || '')}</textarea><span class="cp-muted" data-p1-count></span></label>
      ${writeTools(ui)}
      ${s.channel === 'SMS' ? `<p class="cp-muted cp-p1-call-route">${icon('roleShield')}<span>Review consent and opt-out preferences before sending.</span></p>` : ''}`;
  }

  function writeTools(ui, {email = false, preview = ''} = {}) {
    if (ui.disabled) return preview ? `<div class="cp-p1-write"><div class="cp-actions">${preview}</div></div>` : '';
    const choices = personalization.filter(([key]) => email || key !== 'signature');
    return `<div class="cp-p1-write">
      <div class="cp-actions" aria-label="Message tools">
        <button type="button" class="btn ghost sm" data-p1-write="insert" aria-expanded="false">${ui.icon('plus')}Insert</button>
        <button type="button" class="btn ghost sm" data-p1-write="suggest" aria-expanded="false">${ui.icon('sparkle')}Improve with AI</button>
        ${preview}
      </div>
      <div class="cp-p1-tool-panel" data-p1-tool-panel="insert" hidden>
        ${ui.select('Insert content', 'field', [['field','Personalization field'], ['emoji','Emoji'], ...(email ? [['image','Upload image'], ['attachment','Attach a file'], ['video','Video link'], ['meeting','Book meeting link'], ['calendly','Calendly link']] : [])], 'data-p1-insert-kind')}
        <div class="cp-stack" data-p1-insert-section="field">
          ${ui.select('Personalization field', choices[0][0], choices.map(([key, label]) => [key,label]), 'data-p1-insert-field')}
          ${ui.input('Fallback value', '', 'data-p1-fallback maxlength="180" placeholder="Text to use if this field is empty"')}
        </div>
        <div class="cp-actions cp-p1-emoji" aria-label="Emoji choices" data-p1-insert-section="emoji" hidden>${['👋','💡','📅','🤝','🙂','✅'].map(char => `<button class="btn ghost sm" type="button" data-p1-emoji="${char}">${char}</button>`).join('')}</div>
        ${email ? `<div data-p1-insert-section="link" hidden>${ui.input('Link URL', '', 'data-p1-url placeholder="https://..." maxlength="2000"', 'url')}</div>
          <input type="file" data-p1-attachment-input accept=".pdf,.txt,.docx,.png,.jpg,.jpeg" aria-label="Choose attachment" hidden>
          <p class="cp-muted" data-p1-insert-section="attachment" hidden>Choose a PDF, text document, or image up to 100 KB. Up to 3 per variant.</p>` : ''}
        <div class="cp-actions">
          <button class="btn ghost sm" type="button" data-p1-write="close-tools">Cancel</button>
          <button class="btn primary sm" type="button" data-p1-write="apply-insert">Insert into message</button>
        </div>
      </div>
      <div class="cp-p1-tool-panel" data-p1-tool-panel="suggest" hidden>
        ${email ? `<p class="cp-muted cp-p1-hint" data-p1-response>${ui.icon('trend')} <span>Write a subject and message to see response guidance.</span></p>` : '<p class="cp-muted">Sample suggestion using personalization fields.</p>'}
        <div class="cp-p1-suggest-copy" data-p1-suggestion></div>
        <div class="cp-actions">
          <button class="btn ghost sm" type="button" data-p1-write="close-tools">Discard</button>
          <button class="btn primary sm" type="button" data-p1-write="apply-suggestion">Use suggestion</button>
        </div>
      </div>
    </div>`;
  }

  function sampleCopy(step, variant, original) {
    if (step.channel === 'SMS' || step.channel === 'WhatsApp' || step.channel === 'LinkedIn') {
      const note = step.options.type === 'Connection request' ? 'I noticed {signal|your recent activity} and would like to connect.' : 'Would a quick conversation be useful?';
      return `Hi {first|there}, ${note}`;
    }
    if (variant === 'b') return 'Hi {first|there},\n\nIs improving how {company|your team} finds relevant prospects a priority right now? I’d be happy to share an example.\n\n{signature}';
    return `${original ? 'Hi {first|there},\n\nYour team’s work on {signal|recent initiatives} caught my attention.' : 'Hi {first|there},\n\nI noticed {signal|your recent activity} at {company|your company}.'}\n\nWould it be useful if I shared a short example of how we help teams put research and outreach together?\n\n{signature}`;
  }

  function mount(root, step, {disabled = false, plain = false, onChange = () => {}, notify = () => {}} = {}) {
    const host = root.querySelector('[data-p1-compose]');
    if (!host || host.dataset.p1Bound) return;
    host.dataset.p1Bound = 'true';
    const q = selector => host.querySelector(selector);
    const all = selector => Array.from(host.querySelectorAll(selector));
    const o = step.options;
    let active = 'a';
    const rich = {};
    const field = q('.cp-p1-message');
    const setBody = (text, html) => {
      if (onChange(text, html) === false) return false;
      Object.assign(step, {body:text, bodyHtml:html});
      refreshHint();
      return true;
    };
    if (step.channel === 'Email') {
      rich.a = window.SproutsCampaignSignature.mountMessage(q('[data-p1-variant-pane="a"]'), step, setBody, plain || o.plain);
      rich.b = window.SproutsCampaignSignature.mountMessage(q('[data-p1-variant-pane="b"]'), {body:step.variant, bodyHtml:step.variantHtml}, (text, html) => {
        step.variant = text;
        step.variantHtml = html;
        refreshHint();
        return true;
      }, plain || o.plain);
    }

    function refreshHint() {
      const hint = q('[data-p1-response] span');
      if (hint) {
        const subject = q(`[data-p1-variant-pane="${active}"] input`)?.value || '';
        const body = active === 'a' ? step.body : step.variant;
        const words = body?.trim().split(/\s+/).length || 0;
        hint.textContent = !subject.trim() || !body?.trim()
          ? 'Write a subject and message to see response guidance.'
          : words > 120 ? 'A shorter message may be easier to respond to.'
            : /\?/.test(body) && /{(?:first|name|company|signal)[|}]/.test(body)
              ? 'Moderate response chance · Sample guidance'
              : 'Add a relevant detail and one clear question.';
      }
      const count = q('[data-p1-count]');
      if (count && field) count.textContent = field.maxLength > 0 ? `${field.value.length} / ${field.maxLength} characters` : `${field.value.length} characters`;
    }

    function setPanel(kind) {
      const previous = all('[data-p1-tool-panel]').find(node => !node.hidden)?.dataset.p1ToolPanel;
      for (const node of all('[data-p1-tool-panel]')) node.hidden = node.dataset.p1ToolPanel !== kind;
      for (const key of ['insert','suggest']) q(`[data-p1-write="${key}"]`)?.setAttribute('aria-expanded', String(kind === key));
      if (kind) q(`[data-p1-tool-panel="${kind}"] button:not(:disabled)`)?.focus();
      else if (previous) q(`[data-p1-write="${previous}"]`)?.focus();
    }

    function insertText(value) {
      if (rich[active]) rich[active].insertText(value);
      else if (field && !field.disabled) {
        const from = field.selectionStart;
        const to = field.selectionEnd;
        if (field.maxLength >= 0 && field.value.length - (to - from) + value.length > field.maxLength) {
          notify(`Keep the note within ${field.maxLength} characters.`);
          return;
        }
        field.setRangeText(value, from, to, 'end');
        field.focus();
        field.dispatchEvent(new Event('input', {bubbles:true}));
        refreshHint();
      }
    }

    function update(value, markup) {
      if (rich[active]) return rich[active].update(value, markup);
      if (field && !field.disabled) {
        field.value = field.maxLength > 0 ? value.slice(0, field.maxLength) : value;
        field.dispatchEvent(new Event('input', {bubbles:true}));
        refreshHint();
      }
    }

    function activeAttachments() {
      return active === 'b' ? 'variantAttachments' : 'attachments';
    }
    function renderAttachments() {
      const wrap = q('[data-p1-attachments]');
      if (!wrap) return;
      wrap.replaceChildren();
      for (const [i, file] of (o[activeAttachments()] || []).entries()) {
        const row = document.createElement('div');
        row.className = 'cp-p1-attachment';
        const name = document.createElement('span');
        name.textContent = file.name;
        const size = document.createElement('small');
        size.className = 'cp-muted';
        size.textContent = Math.max(1, Math.round(file.size / 1024)) + ' KB';
        row.append(name, size);
        if (!disabled) {
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'btn ghost sm';
          remove.dataset.p1RemoveAttachment = String(i);
          remove.textContent = 'Remove';
          remove.setAttribute('aria-label', 'Remove ' + file.name);
          row.append(remove);
        }
        wrap.append(row);
      }
    }

    function chooseVariant(value) {
      if (active !== value && rich[active]?.flush() === false) return false;
      active = value;
      variantChoice.set(step, value);
      for (const pane of all('[data-p1-variant-pane]')) pane.hidden = pane.dataset.p1VariantPane !== value;
      for (const button of all('[data-p1-variant]')) {
        const selected = button.dataset.p1Variant === value;
        button.classList.toggle('on', selected);
        button.setAttribute('aria-pressed', String(selected));
      }
      const remove = q('[data-p1-remove-variant]');
      if (remove) remove.hidden = !o.ab;
      renderAttachments();
      refreshHint();
      setPanel('');
      return true;
    }

    function addVariant(generate) {
      if (!o.ab) {
        if (rich.a?.flush() === false) return;
        o.ab = true;
        o.variantSubject ??= step.subject;
        q('[data-p1-variants]').hidden = false;
        q('[data-p1-add-variants]').hidden = true;
      }
      chooseVariant('b');
      if (generate) {
        update(sampleCopy(step, 'b'));
        notify('Sample AI variant added.');
      }
      q('[data-p1-variant="b"]')?.focus();
    }

    const setInsertKind = () => {
      const key = q('[data-p1-insert-kind]')?.value;
      for (const node of all('[data-p1-insert-section]')) node.hidden = node.dataset.p1InsertSection !== (linkNames[key] ? 'link' : key);
      const apply = q('[data-p1-write="apply-insert"]');
      if (apply) apply.hidden = key === 'emoji';
      if (key === 'field') {
        const fallback = q('[data-p1-fallback]');
        const selected = personalization.find(([name]) => name === q('[data-p1-insert-field]').value);
        fallback.placeholder = selected?.[2] || 'Optional text for an empty field';
      }
    };

    function applyInsert() {
      const kind = q('[data-p1-insert-kind]').value;
      if (kind === 'attachment') {
        q('[data-p1-attachment-input]')?.click();
        return;
      }
      if (kind === 'field') {
        const key = q('[data-p1-insert-field]').value;
        const preset = personalization.find(([name]) => name === key)?.[2] || '';
        const fallback = (q('[data-p1-fallback]').value.trim() || preset).replace(/[{}|]/g, '');
        setPanel('');
        insertText(`{${key}${fallback ? '|' + fallback : ''}}`);
      } else if (kind === 'image') {
        setPanel('');
        rich[active]?.openImage();
      } else {
        const url = q('[data-p1-url]').value.trim();
        if (!/^https:\/\//i.test(url) || rich[active]?.insertLink(url, linkNames[kind]) !== true) {
          notify('Enter a valid HTTPS link.');
          q('[data-p1-url]').focus();
          return;
        }
        setPanel('');
      }
    }

    async function attachFile(input) {
      const file = input.files[0];
      const key = activeAttachments();
      input.value = '';
      if (!file) return;
      if (!attachmentTypes.has(file.type) || file.size > 100 * 1024 || (o[key]?.length || 0) >= 3) {
        notify('Choose up to three supported files, each under 100 KB.');
        return;
      }
      try {
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.addEventListener('load', () => resolve(reader.result), {once:true});
          reader.addEventListener('error', reject, {once:true});
          reader.readAsDataURL(file);
        });
        if (!host.isConnected) return;
        if ((o[key]?.length || 0) >= 3) { notify('This variant already has three attachments.'); return; }
        (o[key] ||= []).push({name:file.name, size:file.size, mime:file.type, data});
        setPanel('');
        renderAttachments();
        notify('Attachment added to the draft.');
      } catch (_) {
        notify('Could not read this attachment.');
      }
    }

    host.addEventListener('input', event => {
      const control = event.target;
      if (!disabled && control.dataset.p1Option) {
        o[control.dataset.p1Option] = control.type === 'number' ? Number(control.value) : control.value;
      }
      refreshHint();
    });
    host.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !all('[data-p1-tool-panel]').some(node => !node.hidden)) return;
      if (!event.target.closest('[data-p1-tool-panel]')) return;
      event.stopPropagation();
      setPanel('');
    });
    host.addEventListener('change', event => {
      const el = event.target;
      if (el.matches('[data-p1-insert-kind],[data-p1-insert-field]')) setInsertKind();
      if (el.matches('[data-p1-attachment-input]') && !disabled) attachFile(el);
      if (el.dataset.stepOption === 'type' && el.value === 'Connection request' && o.type !== el.value) o.connectionNote ??= false;
    });
    host.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      if (button.dataset.p1Variant) chooseVariant(button.dataset.p1Variant);
      if (button.dataset.p1Write === 'linkedin-help') {
        const note = q('[data-p1-linkedin-help]');
        note.hidden = !note.hidden;
        button.setAttribute('aria-expanded', String(!note.hidden));
      }
      if (disabled) return;
      if (button.dataset.p1Topic) {
        const topic = button.dataset.p1Topic;
        const topics = new Set(o.skipTopics || []);
        if (topics.has(topic)) topics.delete(topic);
        else topics.add(topic);
        o.skipTopics = [...topics];
        button.setAttribute('aria-pressed', String(topics.has(topic)));
      } else if (button.hasAttribute('data-p1-remove-attachment')) {
        o[activeAttachments()].splice(Number(button.dataset.p1RemoveAttachment), 1);
        renderAttachments();
        q('[data-p1-write="insert"]')?.focus();
      } else if (button.dataset.p1Emoji) {
        setPanel('');
        insertText(button.dataset.p1Emoji);
      }
      switch (button.dataset.p1Write) {
        case 'insert':
          setInsertKind();
          setPanel(button.getAttribute('aria-expanded') === 'true' ? '' : 'insert');
          break;
        case 'suggest': {
          const sample = sampleCopy(step, active, active === 'a' ? step.body : step.variant);
          q('[data-p1-suggestion]').textContent = sample;
          setPanel(button.getAttribute('aria-expanded') === 'true' ? '' : 'suggest');
          break;
        }
        case 'apply-insert': applyInsert(); break;
        case 'apply-suggestion':
          update(q('[data-p1-suggestion]').textContent);
          setPanel('');
          notify('Sample suggestion applied to the draft.');
          break;
        case 'close-tools': setPanel(''); break;
        case 'add-variant': addVariant(false); break;
        case 'ai-variant': addVariant(true); break;
        case 'remove-variant':
          if (!chooseVariant('a')) break;
          o.ab = false;
          q('[data-p1-variants]').hidden = true;
          q('[data-p1-remove-variant]').hidden = true;
          q('[data-p1-add-variants]').hidden = false;
          q('[data-p1-write="add-variant"]').focus();
          break;
        case 'prompt-suggestion': {
          const prompt = q('[data-p1-option="commentPromptText"]');
          if (!prompt) break;
          prompt.value = examplePrompt;
          prompt.dispatchEvent(new Event('input', {bubbles:true}));
          prompt.focus();
          notify('Sample prompt added to the draft.');
          break;
        }
      }
    });

    function flush() {
      if (Object.values(rich).some(editor => editor?.flush() === false)) return false;
      const due = q('[data-p1-option="due"]');
      if (due && !due.validity.valid) {
        notify('Enter a whole number of days from 0 to 90.');
        due.focus();
        return false;
      }
      for (const key of ['cc','bcc']) {
        const value = o[key];
        if (value && value.split(',').some(address => !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(address.trim()))) {
          notify('Enter valid ' + key.toUpperCase() + ' addresses separated by commas.');
          const row = q(`[data-p1-recipient-field="${key}"]`);
          if (row) {
            row.closest('details').open = true;
            row.querySelector('input')?.focus();
          }
          return false;
        }
      }
      return true;
    }

    chooseVariant(o.ab ? variantChoice.get(step) || 'a' : 'a');
    return {flush, insertText, update};
  }

  window.CampaignsP1Composer = {supports, render, mount};
})();
