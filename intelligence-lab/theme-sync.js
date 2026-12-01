/* Account Intelligence follows the host appearance without owning a preference.
   Run in the head so the first Account Intelligence paint uses the host theme. */
(() => {
  if (!window.intelligenceNavigationEnabled) return;
  const root = document.documentElement;
  const explicitTheme = value => value === 'dark' || value === 'light' ? value : null;
  const standaloneTheme = explicitTheme(root.dataset.theme);
  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  const frames = new Map();
  let hostRoot = null, hostObserver = null, lifetimeObserver = null;
  try {
    if (window.parent !== window) hostRoot = window.parent.document.documentElement;
  } catch (_) { /* A standalone/cross-origin preview uses its own appearance. */ }

  const currentTheme = () => explicitTheme(hostRoot?.dataset.theme) || standaloneTheme || (media?.matches ? 'dark' : 'light');
  const setTheme = (doc, theme) => {
    if (doc.documentElement.dataset.theme !== theme) doc.documentElement.dataset.theme = theme;
  };
  const syncBackdrop = (frame, theme) => {
    // This copy deliberately has an opaque, script-free sandbox. Update its
    // source rather than weakening that sandbox to access its document.
    const source = frame.srcdoc.replace(/<(?:html|span)\b[^>]*>/gi, tag => {
      if (!/^<html\b/i.test(tag) && !/\bclass="[^"]*\bhandoff-orb\b/.test(tag)) return tag;
      return tag.replace(/(\bdata-theme=")(?:dark|light)(")/i, '$1' + theme + '$2');
    });
    if (source !== frame.srcdoc) frame.srcdoc = source;
  };
  const disconnectFrame = frame => {
    const entry = frames.get(frame);
    if (!entry) return;
    try {
      if (entry.win.applyThemeUI === entry.wrapped) entry.win.applyThemeUI = entry.original;
    } catch (_) { /* A navigated document no longer belongs to this adapter. */ }
    frames.delete(frame);
  };
  const pruneFrames = () => {
    for (const [frame, entry] of frames) {
      let current = false;
      try { current = frame.isConnected && frame.contentDocument === entry.doc; } catch (_) {}
      if (!current) disconnectFrame(frame);
    }
    if (!frames.size && lifetimeObserver) {
      lifetimeObserver.disconnect(); lifetimeObserver = null;
    }
  };
  const sync = () => {
    const theme = currentTheme();
    setTheme(document, theme);
    pruneFrames();
    for (const { doc, win } of frames.values()) {
      setTheme(doc, theme);
      // Refresh existing theme-owned icons/orbs without rerendering records,
      // closing a drawer, or changing the workspace's current subview.
      win.applyThemeUI?.();
    }
    document.querySelectorAll('iframe.people-backdrop-copy').forEach(frame => syncBackdrop(frame, theme));
  };
  window.connectIntelligenceTheme = frame => {
    if (!frame.isConnected) return;
    let doc;
    try { doc = frame.contentDocument; } catch (_) { return; }
    if (!doc?.documentElement) return;
    if (frames.get(frame)?.doc !== doc) {
      disconnectFrame(frame);
      const win = frame.contentWindow;
      const original = win.applyThemeUI;
      const wrapped = typeof original === 'function' ? function(...args) {
        setTheme(doc, currentTheme());
        try { return original.apply(this, args); }
        finally { setTheme(doc, currentTheme()); }
      } : null;
      if (wrapped) win.applyThemeUI = wrapped;
      frames.set(frame, { doc, win, original, wrapped });
    }
    setTheme(doc, currentTheme());
    frame.contentWindow.applyThemeUI?.();
    if (!lifetimeObserver) {
      lifetimeObserver = new MutationObserver(pruneFrames);
      lifetimeObserver.observe(root, { childList:true, subtree:true });
    }
  };
  const start = () => {
    if (hostRoot && !hostObserver) {
      hostObserver = new MutationObserver(sync);
      hostObserver.observe(hostRoot, { attributes:true, attributeFilter:['data-theme'] });
    }
    media?.addEventListener?.('change', sync);
    sync();
  };
  const stop = () => {
    hostObserver?.disconnect(); hostObserver = null;
    lifetimeObserver?.disconnect(); lifetimeObserver = null;
    media?.removeEventListener?.('change', sync);
  };
  window.addEventListener('pagehide', event => {
    stop();
    if (!event.persisted) for (const frame of frames.keys()) disconnectFrame(frame);
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    start();
    for (const frame of frames.keys()) window.connectIntelligenceTheme(frame);
  });
  start();
})();
