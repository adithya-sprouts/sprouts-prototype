/* A bounded entry into the signal research table from Account Intelligence. */
(() => {
  if (window === window.top) {
    const returnModule = new URLSearchParams(window.location.search).get('signalNav');
    const allowedModules = new Set(['get-started','discover','visitors','prospects','partners','campaigns','inbox','dialer','intelligence','opportunities','agents','personalization','sources']);
    if (allowedModules.has(returnModule)) requestAnimationFrame(() => window.goModuleHome?.(returnModule));
    window.addEventListener('message', event => {
      if (event.origin !== window.location.origin || event.data?.type !== 'sprouts-open-signal-research') return;
      window.location.assign(new URL('signals-v1.html?skipAuth=1', window.location.href).href);
    });
  }
  const original = window.renderPaperAIPage;
  if (typeof original !== 'function') return;
  window.renderPaperAIPage = function (...args) {
    const result = original.apply(this, args);
    const toolbar = document.querySelector('.pai-signals-unified-toolbar');
    if (toolbar && !toolbar.querySelector('.signal-artifact-entry')) {
      const link = document.createElement('a');
      link.className = 'btn ghost sm signal-artifact-entry';
      link.href = 'signals-v1.html?skipAuth=1';
      link.addEventListener('click', event => {
        event.preventDefault();
        window.top.postMessage({type:'sprouts-open-signal-research'}, window.location.origin);
      });
      link.innerHTML = `${ic('columns', 'ic xs')} View research table`;
      const create = toolbar.querySelector('.btn.primary');
      toolbar.insertBefore(link, create || null);
    }
    return result;
  };
})();
