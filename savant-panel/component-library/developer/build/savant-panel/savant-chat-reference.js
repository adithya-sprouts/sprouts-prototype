/* A separate, browser-local study of chat input.mov. No audio or model service is called. */
(() => {
  'use strict';
  const host = document.querySelector('#chat-input-component');
  if (!host) return;
  const icon = name => SavantLucide[name] || SavantLucide['file-text'];
  const spinner = '<svg aria-hidden="true" class="cr-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3a9 9 0 1 1-9 9"/></svg>';
  const voiceIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 10v4m3-7v10m4-13v16m4-13v10m3-7v4"/></svg>';
  const stopIcon = '<svg aria-hidden="true" viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" rx="2"/></svg>';
  host.innerHTML = `
    <div class="cr-stage">
      <div class="cr-assembly">
        <p class="cr-transcript" aria-live="off" data-visible="false"></p>
        <p class="cr-sent" data-visible="false"></p>
        <div class="cr-composer" data-state="idle" role="group" aria-label="Reference chat composer">
          <div class="cr-glow-clip" aria-hidden="true"><div class="cr-glow"></div></div>
          <div class="cr-attachments"><div class="cr-attachment-track" role="list" aria-label="Attachments"></div></div>
          <div class="cr-row">
            <button class="cr-tool cr-add" type="button" aria-label="Add files" data-hint="Add files">${icon('plus')}</button>
            <textarea class="cr-editor" rows="1" placeholder="Ask anything" aria-label="Reference message" spellcheck="true"></textarea>
            <div class="cr-model-wrap">
              <button class="cr-model" type="button" aria-label="Choose model" aria-haspopup="menu" aria-expanded="false" aria-controls="cr-model-menu">Opus 5.5 ${icon('chevron-down')}</button>
              <div class="cr-model-menu" id="cr-model-menu" role="menu" aria-label="Model" hidden><button class="cr-model-option" type="button" role="menuitemradio" aria-checked="true" tabindex="-1">Opus 5.5 ${icon('check')}</button></div>
            </div>
            <button class="cr-tool cr-mic" type="button" aria-label="Dictate" data-hint="Dictate">${icon('mic')}</button>
            <button class="cr-tool cr-action" type="button" aria-label="Start voice mode" data-hint="Voice mode" data-action="voice">${voiceIcon}</button>
            <div class="cr-dictation" hidden>
              <svg class="cr-wave" viewBox="0 0 480 28" preserveAspectRatio="none" aria-hidden="true"></svg>
              <button class="cr-tool cr-confirm" type="button" aria-label="Finish dictation" data-hint="Finish dictation">${icon('check')}</button>
              <button class="cr-tool cr-cancel" type="button" aria-label="Cancel dictation" data-hint="Cancel">${icon('x')}</button>
            </div>
          </div>
          <input type="file" class="cr-file-input" multiple hidden>
        </div>
      </div>
    </div>
    <div class="cr-review" role="group" aria-label="Reference study controls">
      <button type="button" data-cr-demo="attachments">Add example screenshots</button>
      <button type="button" data-cr-demo="reset">Reset</button>
      <a href="?glow=behind&view=full#chat-input" target="_blank" rel="noopener">Open full preview</a>
    </div>
    <p class="cr-help">Local interaction study · audio, transcription and sending are simulated.</p>
    <div class="sr-only cr-status" role="status" aria-live="polite"></div>
    <dialog class="cr-viewer" aria-label="Attachment preview">
      <button class="cr-tool cr-viewer-close" type="button" aria-label="Close preview">${icon('x')}</button>
      <div class="cr-viewer-image"><img alt=""></div>
      <div class="cr-viewer-controls"><button class="cr-tool cr-prev" type="button" aria-label="Previous image">${icon('chevron-left')}</button><span class="cr-counter"></span><button class="cr-tool cr-next" type="button" aria-label="Next image">${icon('chevron-right')}</button><button class="cr-tool cr-zoom" type="button" aria-label="Zoom image" aria-pressed="false">${icon('zoom-in')}</button></div>
    </dialog>`;
  const $ = selector => host.querySelector(selector);
  const composer = $('.cr-composer'), editor = $('.cr-editor'), row = $('.cr-row');
  const attachments = $('.cr-attachments'), track = $('.cr-attachment-track'), filesInput = $('.cr-file-input');
  const add = $('.cr-add'), mic = $('.cr-mic'), action = $('.cr-action');
  const modelWrap = $('.cr-model-wrap'), model = $('.cr-model'), modelMenu = $('.cr-model-menu');
  const dictation = $('.cr-dictation'), confirm = $('.cr-confirm'), cancel = $('.cr-cancel');
  const wave = $('.cr-wave'), transcript = $('.cr-transcript'), status = $('.cr-status'), sent = $('.cr-sent');
  const viewer = $('.cr-viewer'), viewerImage = $('.cr-viewer-image img'), viewerPane = $('.cr-viewer-image');
  const files = new Map();
  let mode = 'idle', generation = 0, serial = 0, timer = 0, waveFrame = 0, previousFrame = 0, started = 0;
  let savedDraft = null, voiceTimer = 0, sentTimer = 0, currentImage = null, returnFocus = null;
  const phrase = 'Savant helps me find the right people and turn insights into action.';
  const samples = Array(160).fill(null);
  const lines = samples.map((_, i) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', i * 3 + 1); line.setAttribute('x2', i * 3 + 1);
    line.setAttribute('y1', '14'); line.setAttribute('y2', '14'); line.setAttribute('opacity', '0'); wave.append(line); return line;
  });
  function announce(text) { status.textContent = text; }
  function focus(node) { node?.focus({ preventScroll: true }); }
  function animate(node, frames, options) {
    return node.animate(frames, { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)', ...options });
  }
  function dismissHints() { host.querySelectorAll('[data-hint]').forEach(node => node.dataset.hintDismissed = 'true'); }
  host.addEventListener('pointerdown', dismissHints);
  host.addEventListener('pointerout', event => { const node = event.target.closest('[data-hint]'); if (node && !node.contains(event.relatedTarget)) delete node.dataset.hintDismissed; });
  host.addEventListener('focusout', event => { delete event.target.dataset.hintDismissed; });
  function resizeDraft() {
    const oldHeight = editor.getBoundingClientRect().height;
    editor.style.transition = 'none';
    editor.style.height = '24px';
    const next = Math.min(144, Math.max(24, editor.scrollHeight));
    editor.style.height = oldHeight + 'px';
    editor.getBoundingClientRect();
    editor.style.removeProperty('transition');
    editor.style.height = next + 'px';
  }
  function sync() {
    composer.dataset.state = mode;
    const recording = mode === 'dictation' || mode === 'transcribing';
    editor.hidden = recording; modelWrap.hidden = recording; mic.hidden = recording; action.hidden = recording;
    dictation.hidden = !recording;
    attachments.style.height = files.size ? '114px' : '0px';
    const busy = mode === 'voice' || mode === 'voice-finishing';
    const hasContent = editor.value.trim().length > 0 || [...files.values()].some(file => !file.removing);
    action.dataset.action = busy ? 'stop' : hasContent ? 'send' : 'voice';
    action.innerHTML = mode === 'voice-finishing' ? spinner : busy ? stopIcon : hasContent ? icon('arrow-up') : voiceIcon;
    action.setAttribute('aria-label', busy ? 'Stop voice mode' : hasContent ? 'Send message' : 'Start voice mode');
    action.dataset.hint = busy ? 'Stop voice mode' : hasContent ? 'Send message' : 'Voice mode';
    action.disabled = false;
    confirm.innerHTML = mode === 'transcribing' ? spinner : icon('check');
    confirm.setAttribute('aria-label', mode === 'transcribing' ? 'Transcribing' : 'Finish dictation');
    confirm.setAttribute('aria-disabled', String(mode === 'transcribing'));
    confirm.dataset.hint = mode === 'transcribing' ? 'Transcribing' : 'Finish dictation';
    resizeDraft();
  }
  function clearActivity() {
    generation++; clearTimeout(timer); clearTimeout(voiceTimer); cancelAnimationFrame(waveFrame); waveFrame = 0;
  }
  function stopVoice(immediate = false) {
    if (!['voice', 'voice-finishing'].includes(mode)) return;
    clearActivity(); transcript.dataset.visible = 'false';
    if (immediate) { mode = 'idle'; transcript.textContent = ''; sync(); return; }
    mode = 'voice-finishing'; sync(); const token = generation;
    timer = setTimeout(() => { if (generation !== token) return; mode = 'idle'; transcript.textContent = ''; sync(); }, 620);
  }
  function startVoice() {
    closeModel(); clearActivity(); sent.dataset.visible = 'false';
    mode = 'voice'; transcript.textContent = ''; transcript.dataset.visible = 'true'; sync();
    announce('Voice mode started. This study uses a sample transcript.');
    const words = phrase.split(' '); let i = 0; const token = generation;
    const reveal = () => {
      if (generation !== token || mode !== 'voice') return;
      transcript.textContent = words.slice(0, ++i).join(' ');
      if (i < words.length) voiceTimer = setTimeout(reveal, i < 3 ? 420 : 250);
      else announce('Sample voice transcript: ' + phrase);
    };
    voiceTimer = setTimeout(reveal, 650);
  }
  function tickWave(time) {
    if (!['dictation', 'transcribing'].includes(mode)) return;
    if (time - previousFrame >= 38) {
      const elapsed = (time - started) / 1000;
      let height = elapsed < 1 ? .5 : 1 + Math.pow(Math.max(0, Math.sin(elapsed * 1.25) * .45 + Math.sin(elapsed * 3.7) * .25 + .3), 1.4) * 22;
      if (mode === 'transcribing') height *= .35;
      samples.push(height); samples.shift();
      lines.forEach((line, i) => {
        line.setAttribute('opacity', samples[i] !== null ? '1' : '0');
        const h = samples[i];
        line.setAttribute('y1', String(14 - h / 2)); line.setAttribute('y2', String(14 + h / 2));
      });
      previousFrame = time;
    }
    waveFrame = requestAnimationFrame(tickWave);
  }
  function startDictation() {
    if (mode === 'dictation' || mode === 'transcribing') return;
    stopVoice(true); clearActivity(); closeModel(); sent.dataset.visible = 'false';
    savedDraft = { value: editor.value, start: editor.selectionStart, end: editor.selectionEnd };
    samples.fill(null); lines.forEach(line => { line.setAttribute('opacity', '0'); line.setAttribute('y1', '14'); line.setAttribute('y2', '14'); });
    mode = 'dictation'; started = performance.now(); previousFrame = 0; sync();
    waveFrame = requestAnimationFrame(tickWave); focus(confirm); announce('Dictation started. Finish to insert a sample transcript, or cancel.');
  }
  function cancelDictation(restoreFocus = true) {
    if (!['dictation', 'transcribing'].includes(mode)) return;
    clearActivity(); mode = 'idle';
    if (savedDraft) editor.value = savedDraft.value;
    sync(); if (restoreFocus) focus(editor);
    if (savedDraft) editor.setSelectionRange(savedDraft.start, savedDraft.end);
    savedDraft = null; announce('Dictation canceled. Draft restored.');
  }
  function finishDictation() {
    if (mode !== 'dictation') return;
    mode = 'transcribing'; sync(); announce('Transcribing.'); const token = generation;
    timer = setTimeout(() => {
      if (token !== generation || mode !== 'transcribing') return;
      clearActivity(); const before = savedDraft.value.slice(0, savedDraft.start), after = savedDraft.value.slice(savedDraft.end);
      const insertion = (before && !/\s$/.test(before) ? ' ' : '') + 'Find the right people for my next campaign.' + (after && !/^\s/.test(after) ? ' ' : '');
      editor.value = before + insertion + after; mode = 'idle'; sync(); focus(editor);
      editor.setSelectionRange((before + insertion).length, (before + insertion).length);
      savedDraft = null; announce('Sample transcript added. Edit it before sending.');
    }, 780);
  }
  function closeModel(restoreFocus = false) { modelMenu.hidden = true; model.setAttribute('aria-expanded', 'false'); if (restoreFocus) focus(model); }
  function openModel() { modelMenu.hidden = false; model.setAttribute('aria-expanded', 'true'); focus($('.cr-model-option')); }
  model.addEventListener('click', () => modelMenu.hidden ? openModel() : closeModel(true));
  model.addEventListener('keydown', event => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); openModel(); } });
  modelMenu.addEventListener('keydown', event => { if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) event.preventDefault(); if (event.key === 'Tab') closeModel(); });
  $('.cr-model-option').addEventListener('click', () => closeModel(true));
  document.addEventListener('pointerdown', event => { if (!modelWrap.contains(event.target)) closeModel(); });
  mic.addEventListener('click', startDictation);
  confirm.addEventListener('click', finishDictation);
  cancel.addEventListener('click', () => cancelDictation());
  editor.addEventListener('input', sync);
  editor.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault(); if (!event.repeat && mode === 'idle') send();
    }
  });
  function clearFiles() {
    if (viewer.open) viewer.close();
    files.forEach(file => { if (file.blob) URL.revokeObjectURL(file.url); }); files.clear(); track.replaceChildren();
  }
  function send() {
    const count = [...files.values()].filter(file => !file.removing).length;
    if (mode !== 'idle' || (!editor.value.trim() && !count)) return;
    const text = editor.value.trim();
    sent.textContent = text || `${count} attachment${count === 1 ? '' : 's'}`;
    sent.dataset.visible = 'true'; clearTimeout(sentTimer); sentTimer = setTimeout(() => sent.dataset.visible = 'false', 5000);
    clearFiles(); editor.value = ''; sync(); focus(editor); announce('Message sent in this local study.');
  }
  action.addEventListener('click', () => { if (['voice', 'voice-finishing'].includes(mode)) stopVoice(mode === 'voice-finishing'); else if (action.dataset.action === 'send') send(); else startVoice(); });
  function makeCard(file) {
    const card = document.createElement('div'); card.className = 'cr-card'; card.dataset.id = file.id; card.dataset.loading = 'true'; card.setAttribute('role', 'listitem');
    card.innerHTML = `<button class="cr-card-open" type="button"><span class="cr-thumb"></span><span class="cr-filename"></span></button><button class="cr-remove" type="button">${icon('x')}</button>`;
    const open = card.querySelector('.cr-card-open'); open.setAttribute('aria-label', `Preview ${file.name}`);
    card.querySelector('.cr-filename').textContent = file.name;
    const remove = card.querySelector('.cr-remove'); remove.setAttribute('aria-label', `Remove ${file.name}`);
    remove.addEventListener('click', () => removeFile(file.id));
    open.addEventListener('click', () => { if (file.image && !file.loading) openViewer(file.id, open); else announce(`${file.name}, ${Math.ceil((file.size || 0) / 1024)} KB. Attached locally.`); });
    track.append(card); file.node = card; file.loading = true;
    animate(card, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    const tokenFile = file;
    setTimeout(async () => {
      if (files.get(file.id) !== tokenFile) return;
      const thumb = card.querySelector('.cr-thumb');
      if (file.image) {
        const img = new Image(); img.alt = ''; img.src = file.url;
        try { await img.decode(); } catch { file.image = false; }
        if (files.get(file.id) !== tokenFile) return;
        if (file.image) thumb.replaceChildren(img); else thumb.innerHTML = icon('file-text');
      } else thumb.innerHTML = icon('file-text');
      file.loading = false; card.dataset.loading = 'false';
    }, 600);
  }
  function attach(entries) {
    entries.forEach(entry => { const file = { ...entry, id: String(++serial) }; files.set(file.id, file); makeCard(file); });
    sync(); announce(`${files.size} attachment${files.size === 1 ? '' : 's'} added.`);
    track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
  }
  function addFiles(list) {
    attach(Array.from(list).map(file => ({ name: file.name, size: file.size, image: file.type.startsWith('image/'), url: URL.createObjectURL(file), blob: true })));
  }
  function removeFile(id) {
    const file = files.get(id); if (!file || file.removing) return; file.removing = true;
    if (currentImage === id && viewer.open) viewer.close();
    const card = file.node; const hadFocus = card.contains(document.activeElement);
    const siblings = [...track.children].filter(node => node !== card);
    const live = [...track.children].filter(node => node !== card && !node.inert && !files.get(node.dataset.id)?.removing);
    const nextFocus = live.find(node => Number(node.dataset.id) > Number(id))?.querySelector('.cr-remove') || live.at(-1)?.querySelector('.cr-remove') || add;
    if (hadFocus) focus(nextFocus);
    card.inert = true;
    const finish = () => {
      if (files.get(id) !== file) return;
      const before = siblings.filter(node => node.isConnected).map(node => [node, node.getBoundingClientRect().left]);
      files.delete(id); card.remove(); if (file.blob) URL.revokeObjectURL(file.url); sync();
      before.forEach(([node, x]) => { const dx = x - node.getBoundingClientRect().left; if (dx) animate(node, [{ transform: `translateX(${dx}px)` }, { transform: 'none' }]); });
      announce(`${file.name} removed.`);
    };
    const animation = animate(card, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 160, fill: 'forwards' });
    if (animation) animation.finished.then(finish, finish); else finish();
  }
  add.addEventListener('click', () => { closeModel(); filesInput.click(); });
  filesInput.addEventListener('change', () => { addFiles(filesInput.files); filesInput.value = ''; });
  composer.addEventListener('paste', event => {
    const pasted = Array.from(event.clipboardData?.files || []);
    if (pasted.length) { event.preventDefault(); addFiles(pasted); }
  });
  let dragDepth = 0;
  composer.addEventListener('dragenter', event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); dragDepth++; composer.dataset.drag = 'true'; } });
  composer.addEventListener('dragover', event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } });
  composer.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) delete composer.dataset.drag; });
  composer.addEventListener('drop', event => { event.preventDefault(); dragDepth = 0; delete composer.dataset.drag; if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files); });
  const images = () => [...files.values()].filter(file => file.image && !file.loading && !file.removing);
  function renderViewer() {
    const available = images(), index = available.findIndex(file => file.id === currentImage), file = available[index];
    if (!file) { viewer.close(); return; }
    viewerImage.src = file.url; viewerImage.alt = file.name;
    viewerPane.dataset.zoom = 'false'; $('.cr-zoom').setAttribute('aria-pressed', 'false');
    $('.cr-counter').textContent = `${index + 1} / ${available.length}`;
    $('.cr-prev').disabled = index === 0; $('.cr-next').disabled = index === available.length - 1;
  }
  function openViewer(id, opener) { currentImage = id; returnFocus = opener; renderViewer(); viewer.showModal(); focus($('.cr-viewer-close')); }
  function moveImage(delta) { const available = images(); const next = available[available.findIndex(file => file.id === currentImage) + delta]; if (next) { currentImage = next.id; renderViewer(); } }
  $('.cr-prev').addEventListener('click', () => moveImage(-1)); $('.cr-next').addEventListener('click', () => moveImage(1));
  function zoom() { const active = viewerPane.dataset.zoom !== 'true'; viewerPane.dataset.zoom = String(active); $('.cr-zoom').setAttribute('aria-pressed', String(active)); }
  viewerImage.addEventListener('click', zoom); $('.cr-zoom').addEventListener('click', zoom);
  $('.cr-viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => { viewerImage.removeAttribute('src'); currentImage = null; if (returnFocus?.isConnected && !host.hidden) focus(returnFocus); returnFocus = null; });
  viewer.addEventListener('click', event => { if (event.target === viewer || event.target === viewerPane) viewer.close(); });
  viewer.addEventListener('keydown', event => { if (event.key === 'ArrowRight') { event.preventDefault(); moveImage(1); } if (event.key === 'ArrowLeft') { event.preventDefault(); moveImage(-1); } });
  host.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || viewer.open) return;
    if (!modelMenu.hidden) { event.preventDefault(); closeModel(true); }
    else if (['dictation', 'transcribing'].includes(mode)) { event.preventDefault(); cancelDictation(); }
    else if (['voice', 'voice-finishing'].includes(mode)) { event.preventDefault(); stopVoice(); focus(action); }
    dismissHints();
  });
  function reset() {
    clearActivity(); clearTimeout(sentTimer); savedDraft = null; mode = 'idle';
    clearFiles(); closeModel(); editor.value = ''; transcript.textContent = ''; transcript.dataset.visible = 'false'; sent.dataset.visible = 'false'; sent.textContent = '';
    sync(); announce('Reference input reset.');
  }
  host.querySelector('[data-cr-demo=attachments]').addEventListener('click', () => attach([
    { name: 'Screenshot — Settings.png', url: './assets/chat-input-reference/chat-reference-settings.jpg', image: true },
    { name: 'Screenshot — Memory.png', url: './assets/chat-input-reference/chat-reference-memory.jpg', image: true }
  ]));
  host.querySelector('[data-cr-demo=reset]').addEventListener('click', reset);
  function route() {
    host.hidden = location.hash !== '#chat-input';
    document.title = !host.hidden ? 'Chat input reference · Savant' : document.documentElement.dataset.preview === 'full' ? 'Global Search · Savant' : 'Savant studio · Sprouts';
    if (host.hidden) { cancelDictation(false); stopVoice(true); closeModel(); if (viewer.open) viewer.close(); }
    else requestAnimationFrame(resizeDraft);
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelDictation(false); stopVoice(true); } });
  window.addEventListener('pagehide', event => { cancelDictation(false); stopVoice(true); clearActivity(); if (event.persisted) return; files.forEach(file => { if (file.blob) URL.revokeObjectURL(file.url); }); });
  let previousWidth = 0;
  new ResizeObserver(entries => { const width = entries[0].contentRect.width; if (Math.abs(width - previousWidth) > .5) { previousWidth = width; if (!host.hidden && mode === 'idle') resizeDraft(); } }).observe(row);
  sync(); route();
})();
