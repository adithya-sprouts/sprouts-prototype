/* Resolve the presentation contract before the first body paint. The legacy
   rollback keeps its own renderer and styles; no source records are changed. */
(() => {
  const url = new URL(location.href);
  window.intelligenceNavigationEnabled = url.searchParams.get('ai02') !== '0';
  window.intelligenceInitialHash = url.hash.slice(1);
  if (window.intelligenceNavigationEnabled) document.documentElement.classList.add('ai02', 'gs-ui');
  if (url.searchParams.has('company')) document.documentElement.classList.add('intelligence-generic');
})();
