/* People presentation adapter. The original runtime still owns every record,
   renderer and action. ?peopleCheckpoint=0 restores the previous presentation. */
(() => {
  if (new URL(location.href).searchParams.get('peopleCheckpoint') === '0') return;

  window.installPeopleCheckpoint = frame => {
    const doc = frame.contentDocument;
    if (doc.documentElement.dataset.workspace !== 'people' || doc.getElementById('people-checkpoint-style')) return;
    const style = doc.createElement('link');
    style.id = 'people-checkpoint-style';
    style.rel = 'stylesheet';
    style.href = 'intelligence-lab/people-checkpoint.css?v=5';
    doc.head.append(style);
    // AI-P02 is isolated from Global Search and other Intelligence workspaces.
    // Disable with ?peopleAtoms=0 without removing the approved coverage panel.
    if (new URL(location.href).searchParams.get('peopleAtoms') !== '0') {
      const atoms = doc.createElement('link');
      atoms.rel = 'stylesheet';
      atoms.href = 'intelligence-lab/people-components.css?v=3';
      doc.head.append(atoms);
    }

    const setCopy = (node, text) => {
      // Reconciliation observes child changes, so unchanged copy must be a no-op.
      if (node && node.textContent !== text) node.textContent = text;
    };
    const reconcile = () => {
      // One results-panel anatomy, retaining the existing nodes and handlers.
      doc.querySelectorAll('.pai2-contact-wrap,.pai-rel-network,.pai-org-results').forEach(panel => panel.classList.add('people-results-panel'));
      // Reuse the shared segmented-control component, not a new tab recipe.
      doc.querySelectorAll('.pai-contact-sheet').forEach(sheet => {
        sheet.classList.add('ai-contact-checkpoint');
        const tabs = sheet.querySelector('.pai-contact-sheet-tabs');
        tabs?.classList.add('pai-subnav');
        sheet.querySelectorAll('.pai-contact-sheet-foot .btn').forEach(button => button.classList.add('sm'));
      });

      // Workforce keeps its original snapshot and chart. Class the owning
      // fragment rather than cloning values into a competing analytics view.
      const stats = doc.querySelector('.pai-workforce-stats');
      doc.querySelectorAll('.pai-body-inner').forEach(body => body.classList.toggle('people-workforce-checkpoint', !!stats && body.contains(stats)));
      if (stats) {
        const body = stats.parentElement;
        body.classList.add('people-workforce-checkpoint');
        setCopy(body.querySelector('.pai2-split-title .eyebrow'), 'Workforce intelligence');
        setCopy(body.querySelector('.pai2-split-title h1'), 'Workforce analytics');
        setCopy(body.querySelector('.pai2-split-title p'), 'Where teams are growing and your relationships need coverage.');
        stats.querySelectorAll('.pai-stat-card > strong > small').forEach(change => {
          if (change.textContent.trim()) change.classList.add('pai-badge', 'green');
        });
        const chart = body.querySelector('.pai-workforce-chart');
        setCopy(chart?.querySelector('p:not(.people-workforce-source)'), 'RevOps leads department growth, followed by Sales Engineering.');
        // The source has no range-switching action. Keep its period visible
        // without presenting a non-working dropdown as an available filter.
        const period = body.querySelector('.pai2-split-title > .pai-control');
        if (period && !period.getAttributeNames().some(name => name.startsWith('on'))) {
          period.disabled = true;
          period.setAttribute('aria-label', 'Last 12 months. Only this sample period is available.');
          period.setAttribute('title', 'Only this sample period is available');
        }
      }

      const contacts = doc.querySelector('.pai2-contacts-page');
      if (!contacts) return;
      contacts.classList.add('ai-contacts-checkpoint');
      // The toolbar already owns the same total; keep one visible count.
      contacts.querySelector('.pai-coverage-count')?.remove();
      contacts.querySelector('.pai-section-title > span')?.setAttribute('title', 'Known contacts');
      contacts.querySelectorAll('.pai-contact-meta .score').forEach(score => {
        score.classList.add('pai-badge');
        if (score.classList.contains('good')) score.classList.add('green');
      });
    };
    const observer = new MutationObserver(reconcile);
    observer.observe(doc.body, {childList: true, subtree: true});
    const lifetime = new MutationObserver(() => {
      if (frame.isConnected) return;
      observer.disconnect();
      lifetime.disconnect();
    });
    lifetime.observe(document.body, {childList: true, subtree: true});
    reconcile();
  };
})();
