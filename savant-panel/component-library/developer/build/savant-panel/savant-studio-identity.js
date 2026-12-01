/* Connect existing Studio lifecycle to the approved assets/voice-membrane renderer.
   This file does not create a shader, an audio source, an animation loop or timers. */
(() => {
  'use strict';
  if (window.SavantStudioIdentity) return;
  let workState = 'ready', queued = 0, disposed = false;
  const observers = [];
  const orbState = (element, next) => {
    if (!element) return;
    element.classList.add('studio-identity-orb');
    if (element.dataset.state !== next) element.dataset.state = next;
  };
  function promoteVoiceOrb(element) {
    if (element.classList.contains('handoff-orb')) return;
    element.classList.add('handoff-orb', 'studio-identity-orb');
    element.dataset.theme = 'light';
    element.setAttribute('aria-hidden', 'true');
    // Keep the original image as the renderer's documented fallback. Wrapping it
    // also notifies the existing renderer's child-list observer of this new host.
    const image = element.querySelector('img');
    if (image && !image.closest('.savant-orb-motion')) {
      const fallback = document.createElement('span');
      fallback.className = 'savant-orb-motion';
      image.replaceWith(fallback);
      fallback.append(image);
    }
  }
  function refresh() {
    queued = 0;
    if (disposed) return;
    const host = document.getElementById('topbar-component');
    const frame = host?.querySelector('.topbar-frame');
    const composer = document.getElementById('input-composer');
    const draft = document.getElementById('input-message');
    const voice = [...document.querySelectorAll('.studio-voice-body')].find(element => !element.closest('[hidden]'));
    const voiceState = voice?.dataset.voiceState;
    const dictationState = composer?.dataset.dictation;
    const isEmpty = !(window.SavantChat?.getCurrent?.()?.messages?.length);
    let next = workState === 'working' || frame?.dataset.responseState === 'streaming' ? 'thinking' : isEmpty && !draft?.value.trim() ? 'idle' : 'paused';
    if (dictationState === 'listening') next = 'listening';
    else if (dictationState === 'transcribing') next = 'thinking';
    else if (dictationState === 'paused' || dictationState === 'error') next = 'paused';
    if (voice) next = ['listening', 'speaking'].includes(voiceState) ? voiceState : 'paused';
    if (document.hidden) next = 'paused';
    if (frame) {
      frame.dataset.identityState = next;
      frame.dataset.pageHidden = String(document.hidden);
    }
    host?.querySelectorAll('.topbar-header .handoff-orb, .topbar-reopen .handoff-orb').forEach(element => orbState(element, next));
    host?.querySelectorAll('.studio-welcome-orb .handoff-orb').forEach(element => orbState(element, next === 'idle' ? 'idle' : 'paused'));
    document.querySelectorAll('.studio-voice-orb').forEach(element => {
      promoteVoiceOrb(element);
      orbState(element, document.hidden ? 'paused' : ['listening', 'speaking'].includes(voiceState) ? voiceState : 'paused');
    });
  }
  function schedule() {
    if (!queued && !disposed) queued = requestAnimationFrame(refresh);
  }
  // Publish before hidden tabs suspend animation frames.
  function onVisibilityChange() {
    if (queued) cancelAnimationFrame(queued);
    refresh();
  }
  function onChatRender(event) { workState = event.detail?.workState || 'ready'; refresh(); }
  function inspect() {
    return {
      renderer: document.documentElement.dataset.membraneRenderer || 'not initialized',
      orbs: [...document.querySelectorAll('.studio-identity-orb')].map(element => ({
        location: element.closest('.studio-voice-body') ? 'voice' : element.closest('.studio-welcome-orb') ? 'welcome' : 'header',
        state: element.dataset.state,
        motion: element.dataset.motion || 'pending',
        ready: element.classList.contains('membrane-ready'),
        canvasCount: element.querySelectorAll('.savant-membrane-canvas').length,
        width: Math.round(element.getBoundingClientRect().width)
      }))
    };
  }
  function init() {
    const host = document.getElementById('topbar-component');
    const composer = document.getElementById('input-composer');
    host?.addEventListener('savant-chat-render', onChatRender);
    workState = host?.querySelector('.topbar-frame')?.dataset.workState || 'ready';
    if (composer) {
      const observer = new MutationObserver(schedule);
      observer.observe(composer, { attributes: true, attributeFilter: ['data-dictation'] });
      observers.push(observer);
    }
    const voiceObserver = new MutationObserver(records => {
      if (records.some(record => record.type === 'attributes' ? record.target.matches?.('.studio-voice-body') : [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 && (node.matches?.('.studio-voice-body') || node.querySelector?.('.studio-voice-body'))))) schedule();
    });
    voiceObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-voice-state'] });
    observers.push(voiceObserver);
    document.getElementById('input-message')?.addEventListener('input', schedule);
    document.addEventListener('savant-destination-change', schedule);
    document.addEventListener('visibilitychange', onVisibilityChange);
    refresh();
    window.addEventListener('pagehide', () => {
      disposed = true;
      if (queued) cancelAnimationFrame(queued);
      observers.forEach(observer => observer.disconnect());
      host?.removeEventListener('savant-chat-render', onChatRender);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('savant-destination-change', schedule);
    }, { once: true });
  }
  window.SavantStudioIdentity = { refresh, inspect };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
