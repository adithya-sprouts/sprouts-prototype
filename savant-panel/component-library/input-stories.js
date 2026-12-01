/* Developer stories drive the real studio owners. All content/audio is local sample data. */
(() => {
  'use strict';
  const state = (id, label, description) => ({ id, label, description });
  const item = (id, title, description, glyph, sources, contract, states, surface = 'composer') =>
    ({ id, title, group: 'Input', description, glyph, sources, contract, states, surface });
  const items = [
    item('composer', 'Text composer', 'The real editable composer, send control and working state.', 'message-square',
      ['savant-input-component.js', 'savant-main-input.js', 'savant-composer-motion.js'],
      ['Empty Send is disabled; working replaces Send with Stop.', 'The next draft remains editable while Savant works.', 'Enter sends; Shift+Enter adds a line.'], [
        state('empty', 'Empty', 'An empty draft with the placeholder and disabled Send.'),
        state('draft', 'Draft', 'A short editable request with Send available.'),
        state('multiline', 'Multiline', 'A longer draft uses the existing height transition.'),
        state('busy', 'Working', 'A real local thinking task with Stop and an editable next draft.'),
        state('disabled', 'Disabled controls', 'During work, Dictation and Voice are disabled; the text field remains editable.')]),
    item('plan-mode', 'Plan mode', 'The composer preference and its attached review banner.', 'lightbulb',
      ['savant-input-component.js', 'savant-main-input.js'],
      ['Plan is a request preference, not approval.', 'Dismiss the banner to turn Plan off without losing the draft.'], [
        state('off', 'Off', 'Default request mode.'), state('on', 'On', 'The selected lightbulb and review banner.'),
        state('draft', 'With a draft', 'Plan remains selected while the request is edited.'),
        state('voice', 'With voice', 'Toggle Plan directly in voice mode. The shared review banner stays visible while Plan is on.')]),
    item('add-context', 'Add context menu', 'The existing attachment, skill and context menu.', 'plus',
      ['savant-input-component.js', 'savant-studio.js'],
      ['Selection uses the production prototype menu handlers.', 'Escape returns to the initiating control.'], [
        state('open', 'Open', 'Explore the actual Add context menu.'),
        state('with-draft', 'With a draft', 'Opening context preserves the current draft.'),
        state('voice', 'During voice', 'Add remains available while voice is listening.')]),
    item('attachments', 'Attachment strip', 'Actual image and file attachments with removal and preview.', 'paperclip',
      ['savant-input-component.js', 'savant-main-input.js', 'savant-files.js'],
      ['Files remain local to this browser; no upload service is invoked.', 'Loading is a real transition and settles automatically.', 'Image failure preserves a removable attachment.'], [
        state('images', 'Images', 'Two sample images; select either to open the gallery.'),
        state('loading', 'Image loading', 'Replay the real image decode/loading transition.'),
        state('files', 'File types', 'PDF, spreadsheet, document, video, audio and archive cards.'),
        state('mixed', 'Mixed context', 'Images, file cards and a draft coexist in one composer.'),
        state('error', 'Image unavailable', 'An intentionally invalid local PNG exercises the existing No preview state.')]),
    item('file-preview', 'File preview', 'Shared preview dialogs use actual sample files and parsers.', 'file-text',
      ['savant-files.js', 'savant-input-component.js'],
      ['Escape closes and returns focus to the attachment.', 'Original files are local; media never autoplays.', 'Errors retain the attachment rather than replacing the composer.'], [
        state('image', 'Image gallery', 'Two-image gallery with next/previous navigation.'),
        state('pdf', 'PDF', 'Local PDF pages and viewer controls.'),
        state('sheet', 'Spreadsheet', 'Local workbook preview.'),
        state('document', 'Document', 'Local DOCX reading view.'),
        state('video', 'Video', 'Local video with native playback controls.'),
        state('audio', 'Audio', 'Local audio with native playback controls.'),
        state('archive', 'Archive', 'Local ZIP contents preview.'),
        state('text', 'Text', 'Local text attachment preview.'),
        state('unavailable', 'Unavailable', 'An older attachment with no bytes shows the existing recovery message.')], 'dialog'),
    item('skills-input', 'Slash commands & skills', 'The real slash picker and staged skill context.', 'wand-sparkles',
      ['savant-slash-commands.js', 'savant-input-component.js', 'savant-studio-destinations.js'],
      ['Selecting a skill stages context and never submits the request.', 'Arrow keys navigate; Escape dismisses the picker.', 'Skill creation uses the existing local settings surface.'], [
        state('picker', 'Picker', 'All available slash commands.'),
        state('filtered', 'Filtered', 'The catalog filtered by an actual command prefix.'),
        state('empty', 'No matches', 'The existing empty search state.'),
        state('selected', 'Selected', 'A real catalog skill is attached to the draft.'),
        state('create', 'Create skill', 'The existing name/instructions editor; Save and use remains interactive.')]),
    item('inline-voice', 'Voice conversation', 'Continuous local sample turns with a compact voice dock.', 'audio-lines',
      ['savant-main-input.js', 'savant-voice-session.js', 'assets/voice-membrane/savant-membrane.js'],
      ['No microphone permission or real speech capture is requested.', 'Type reveals the input; Return to voice preserves the session.', 'Mute cancels partial capture. End cancels the session and preserves the typed draft.', 'Thinking and speaking are live states and may advance.'], [
        state('listening', 'Listening', 'Start the sample conversation and watch live transcription.'),
        state('muted', 'Muted', 'Capture is paused; Unmute remains available.'),
        state('thinking', 'Thinking', 'A local task activates the session thinking state.'),
        state('speaking', 'Responding', 'The sample reply enters the real speaking phase, then returns to listening.'),
        state('type', 'Type', 'The text field is revealed with Return to voice and End voice.'),
        state('attachments', 'With attachments', 'Attachments remain available; a completed sample spoken turn consumes them.'),
        state('ended', 'Ended', 'The session ends cleanly and restores the unsent typed draft.')]),
    item('dictation', 'Dictation', 'Local transcript capture, editable result and transcription recovery.', 'mic',
      ['savant-dictation.js', 'savant-main-input.js'],
      ['Uses the existing deterministic dictation preview controls, not a microphone.', 'Finish places the transcript into the draft; it does not send.', 'Cancel restores the original text and selection.'], [
        state('idle', 'Off', 'Dictation is off; the original draft remains editable.'),
        state('listening', 'Listening', 'Live sample transcript and voice waveform.'),
        state('paused', 'Paused', 'Existing paused capture state.'),
        state('transcribing', 'Transcribing', 'The existing held processing preview; cancel remains available.'),
        state('ready', 'Ready', 'The transcript has been inserted and is ready to edit.'),
        state('error', 'Error', 'Transcription recovery with Retry and Cancel.')]),
    item('reply-context', 'Reply context', 'A response excerpt attached to the next request.', 'corner-down-right',
      ['savant-input-component.js', 'savant-response-actions.js'],
      ['Reply is explicit draft context, separate from the typed message.', 'Dismiss only removes the excerpt, preserving the draft.'], [
        state('attached', 'Attached', 'A local sample response is attached as reply context.'),
        state('with-draft', 'With a draft', 'The excerpt and an editable follow-up coexist.'),
        state('dismissed', 'Dismissed', 'The real dismiss control removes the excerpt and retains the follow-up.')])
  ];
  function requireValue(value, description) { if (!value) throw new Error('Savant input story unavailable: ' + description); return value; }
  function node(win, selector) { return requireValue(win.document.querySelector(selector), selector); }
  function click(win, selector) { const control = node(win, selector); if (control.disabled) throw new Error('Savant input story control is disabled: ' + selector); control.click(); return control; }
  const wait = (win, ms) => new Promise(resolve => win.setTimeout(resolve, ms));
  async function until(win, predicate, description, timeout = 8000) {
    const started = Date.now();
    while (!predicate()) { if (win.closed || !win.document?.documentElement?.isConnected) throw new Error('Preview was closed.'); if (Date.now() - started > timeout) throw new Error('Savant input story timed out: ' + description); await wait(win, 32); }
  }
  function text(win, value) {
    const field = node(win, '#input-message'); field.value = value; field.focus({ preventScroll: true }); field.setSelectionRange(value.length, value.length);
    field.dispatchEvent(new win.Event('input', { bubbles: true })); win.SavantComposer.resize();
  }
  function localFile(win, name, content, type) {
    const transfer = new win.DataTransfer(); transfer.items.add(new win.File([content], name, { type }));
    const input = node(win, '#input-files'); input.files = transfer.files; input.dispatchEvent(new win.Event('change', { bubbles: true }));
  }
  function skill(win) {
    const groups = requireValue(win.SavantSkillCatalog?.groups(), 'SavantSkillCatalog.groups');
    const row = requireValue(groups.flatMap(group => group.items || []).find(entry => entry[3] === 'skill'), 'a catalog skill');
    return { name: row[1], slug: row[4] || row[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') };
  }
  function thinking(win) {
    const chat = win.SavantChat.getCurrent();
    win.SavantStudio.runTask(chat.id, 'Reviewing the sample request…', { kind: 'demo-thinking' },
      () => win.SavantChat.append({ role: 'assistant', text: 'The local preview is complete. Your next draft is unchanged.' }),
      { steps: ['Reviewing the sample request…', 'Checking the available context…', 'Preparing a response…'], delay: 12000 });
  }
  async function run(win, componentId, stateId) {
    const component = requireValue(items.find(entry => entry.id === componentId), componentId);
    requireValue(component.states.find(entry => entry.id === stateId), componentId + '/' + stateId);
    requireValue(win.SavantComposer, 'SavantComposer'); requireValue(win.SavantChat, 'SavantChat');
    if (win.location.hash !== '#panel') throw new Error('Input stories require the live #panel surface.');
    // The shell supplies a fresh frame per state; no storage, global timers or source models are patched.
    text(win, '');
    const composer = win.SavantComposer;
    if (componentId === 'composer') {
      if (stateId === 'draft') text(win, 'Find VP-level contacts at AI companies in the Bay Area.');
      if (stateId === 'multiline') text(win, 'Find VP-level contacts at AI companies in the Bay Area.\n\nPrioritize marketing and sales leaders. Include company context and supporting sources.\n\nKeep the shortlist concise so I can review the strongest matches.');
      if (stateId === 'busy' || stateId === 'disabled') { thinking(win); text(win, 'Keep this follow-up ready while Savant works.'); }
    } else if (componentId === 'plan-mode') {
      if (stateId !== 'off' && stateId !== 'voice') click(win, '[data-input-mode="Plan first"]');
      if (stateId === 'draft') text(win, 'Find VP-level contacts at AI companies.');
      if (stateId === 'voice') {
        requireValue(win.SavantInlineVoice, 'SavantInlineVoice').start();
        click(win, '.si-session-dock [data-input-mode="Plan first"]');
        await until(win, () => !win.document.querySelector('.si-plan-banner').hidden, 'Plan banner in voice');
      }
    } else if (componentId === 'add-context') {
      if (stateId === 'with-draft') text(win, 'Compare these companies using the attached brief.');
      if (stateId === 'voice') requireValue(win.SavantInlineVoice, 'SavantInlineVoice').start();
      click(win, '#input-add');
    } else if (componentId === 'attachments') {
      if (['images', 'loading', 'mixed'].includes(stateId)) composer.stageDemoImages();
      if (['files', 'mixed'].includes(stateId)) composer.stageDemoFiles();
      if (stateId === 'mixed') text(win, 'Use these references to prepare a concise account brief.');
      if (stateId === 'images') await until(win, () => !win.document.querySelector('#input-attachments .si-loading'), 'image decode');
      if (stateId === 'error') {
        localFile(win, 'Unavailable image.png', 'Intentionally invalid image bytes for the local error story.', 'image/png');
        await until(win, () => win.document.querySelector('#input-attachments .si-image-error'), 'image error');
      }
    } else if (componentId === 'file-preview') {
      if (stateId === 'image') { composer.stageDemoImages(); click(win, '#input-attachments .input-attachment-art'); await until(win, () => node(win, '#input-image-viewer').open, 'image gallery'); }
      else if (stateId === 'unavailable') {
        const file = { id: 'library-missing-bytes', name: 'Older attachment.pdf', kind: 'pdf', type: 'application/pdf' };
        requireValue(win.SavantFiles, 'SavantFiles').open(file, [file], node(win, '#input-add'));
      } else {
        if (stateId === 'text') localFile(win, 'Research notes.txt', 'Local sample notes\n\nReview company context and supporting sources before outreach.', 'text/plain');
        else composer.stageDemoFiles();
        const file = requireValue(composer.getContext().files.find(file => win.SavantFiles.kind(file) === stateId), stateId + ' sample');
        const trigger = node(win, '#input-attachments .sv-file-card[data-kind="' + stateId + '"]');
        composer.previewFile(file, composer.getContext().files, trigger);
        await until(win, () => win.document.querySelector('#savant-file-preview')?.open, 'file preview');
      }
    } else if (componentId === 'skills-input') {
      if (stateId === 'create') requireValue(win.SavantDestinations, 'SavantDestinations').openSkill();
      else if (stateId === 'selected') composer.stageSkill(skill(win));
      else {
        text(win, stateId === 'empty' ? '/no-such-savant-skill-xyz' : stateId === 'filtered' ? '/' + skill(win).slug.slice(0, 4) : '/');
        await until(win, () => !node(win, '.input-slash-menu').hidden, 'slash picker');
      }
    } else if (componentId === 'inline-voice') {
      const voice = requireValue(win.SavantInlineVoice, 'SavantInlineVoice');
      if (stateId === 'type' || stateId === 'ended') text(win, 'Keep this typed draft when I leave voice.');
      if (stateId === 'attachments') composer.stageDemoImages();
      voice.start();
      if (stateId === 'muted') click(win, '.si-session-dock [data-session-action="mute"]');
      if (stateId === 'type') click(win, '.si-session-dock [data-session-action="type"]');
      if (stateId === 'ended') click(win, '.si-session-dock [data-session-action="end"]');
      if (stateId === 'thinking') { thinking(win); await until(win, () => voice.inspect().phase === 'thinking', 'voice thinking'); }
      if (stateId === 'speaking') await until(win, () => voice.inspect().phase === 'speaking', 'voice response', 12000);
    } else if (componentId === 'dictation') {
      text(win, 'Draft before dictation.');
      click(win, '[data-dictation-preview="' + stateId + '"]');
      if (stateId === 'ready') requireValue(node(win, '#input-message').value.includes('Find VP'), 'editable transcript');
    } else if (componentId === 'reply-context') {
      node(win, '#input-component').dispatchEvent(new win.CustomEvent('savant-reply', { detail: { id: 'library-sample-response', text: 'Prioritize AI companies with a clear go-to-market need and review the strongest supporting evidence.' } }));
      if (stateId !== 'attached') text(win, 'Which of these companies should I prioritize?');
      if (stateId === 'dismissed') click(win, '#input-reply-dismiss');
    }
    return { componentId, stateId, localFixture: true };
  }
  window.SavantLibraryInput = { items, run };
})();
