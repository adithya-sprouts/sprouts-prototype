/* AI-O01: approved scope is CRM + Potential opportunities only.
   Presentation adapter: original renderers retain data, state and callbacks.
   Rollback: ?opportunitiesCheckpoint=0 on the Intelligence preview. */
(() => {
  if (new URL(location.href).searchParams.get('opportunitiesCheckpoint') === '0') return;
  window.installOpportunitiesCheckpoint = frame => {
    const doc = frame.contentDocument;
    // Activities and the briefing share the same Log activity form.
    if (!['opportunities','activities','briefing'].includes(doc.documentElement.dataset.workspace) || doc.getElementById('opportunities-checkpoint-style')) return;
    const link = doc.createElement('link');
    link.id = 'opportunities-checkpoint-style';
    link.rel = 'stylesheet';
    link.href = 'intelligence-lab/opportunities-components.css?v=8';
    doc.head.append(link);
    doc.documentElement.classList.add('opportunities-checkpoint');
    const win=frame.contentWindow;
    const advance=win.paiCrmAdvance;
    win.paiCrmAdvance=function(...args){
      if(/^closed\b/i.test(doc.querySelector('.pai-crm-detail-title .pai-badge')?.textContent.trim()||''))return;
      return advance?.apply(this,args);
    };
    const reconcile = () => {
      const crm=doc.querySelector('.pai-crm-detail');
      if(crm&&!crm.dataset.closedStateChecked){
        crm.dataset.closedStateChecked='true';
        const stage=crm.querySelector('.pai-crm-detail-title .pai-badge')?.textContent.trim()||'';
        if(/^closed\b/i.test(stage)){
          const action=crm.querySelector('[onclick="paiCrmAdvance()"]');
          if(action){action.disabled=true;action.textContent='Opportunity closed';action.title='Closed opportunities cannot advance to another stage.';}
          const meta=crm.querySelector('.pai-crm-detail-title>p');
          if(meta)meta.textContent=meta.textContent.replace(' · closes ',' · closed ');
          const note=doc.createElement('p');note.className='opp-closed-note';
          note.textContent='Closed opportunity · the intelligence below is prototype context, not a live assessment of this deal.';
          crm.querySelector('.pai-crm-detail-head')?.after(note);
          // The legacy rail defaults unknown stages to Qualification. Closed
          // records already state their final outcome in the header.
          crm.querySelector('.pai-opp-stage-line')?.remove();
          crm.querySelectorAll('.pai-opp-panel').forEach(panel=>{
            const heading=panel.querySelector('h2');
            if(heading?.textContent==='Deal health')heading.textContent='Illustrative deal context';
            if(heading?.textContent==='Stage guidance'){
              heading.textContent='Closed record';
              panel.querySelectorAll('p,small,strong').forEach(copy=>{
                if(copy.textContent.includes('Security review complete'))copy.textContent='Review the recorded outcome before planning a new opportunity.';
                if(copy.textContent==='Exit criteria')copy.textContent='Review';
              });
            }
          });
        }
      }
      doc.querySelectorAll('.pai-opp-panel header p').forEach(copy=>{
        if(copy.textContent==='Synced from Salesforce · two minutes ago.')copy.textContent='Prototype CRM fields · no live Salesforce connection.';
      });
      // Native Central glyphs: kanban-view-columns, suitcase-work and filters/check.
      // Keep values source-owned; cues are decorative and never duplicate labels.
      const metricIcons = {
        'Total pipeline':['pipeline','<rect x="3" y="4" width="18" height="16"/><path d="M9 4V20M15 4V20"/>'],
        'Open deals':['open','<path d="M21 7H3V20H21V7ZM8.00391 7V3H16.0039V7"/>'],
        'Won':['won','<path d="M5 12.75L10 19L19 5"/>'],
        'Closed revenue':['won','<path d="M5 12.75L10 19L19 5"/>'],
        'Lost':['lost','<path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5"/>'],
        'Closed lost':['lost','<path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5"/>'],
        'Closed deals':['pipeline','<path d="M21 7H3V20H21V7ZM8.00391 7V3H16.0039V7"/>'],
      };
      doc.querySelectorAll('.pai-v3-pipeline-kpis>span').forEach(metric=>{
        if(metric.querySelector('.opp-metric-icon'))return;
        const label=metric.querySelector('small')?.textContent.trim();
        const spec=metricIcons[label];
        if(!spec&&label!=='Avg. sales cycle')return;
        const cue=doc.createElement('i');cue.className='opp-metric-icon '+(spec?.[0]||'open');cue.setAttribute('aria-hidden','true');
        cue.innerHTML=spec?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${spec[1]}</svg>`:window.icon('history');
        metric.classList.add('opp-metric');metric.prepend(cue);
      });
      const roles = {
        'opp-results-panel': '.pai-crm-workspace,.pai-potential-reference',
        'opp-record-card': '.pai-v3-deal,.pai-potential-grid>.pai-potential',
        'opp-record-title': '.pai-v3-deal h3,.pai-potential-grid>.pai-potential h3,.pai-crm-list-open>strong',
        'opp-record-meta': '.pai-v3-deal>small,.pai-v3-deal-owner,.pai-potential-metrics,.pai-crm-list-open>small',
        'opp-panel-title': '.pai-crm-board-summary h1',
      };
      Object.entries(roles).forEach(([role, selector]) => doc.querySelectorAll(selector).forEach(node => node.classList.add(role)));
      // Use the existing Global Search segmented control; do not create another.
      doc.querySelectorAll('.pai-status-legend').forEach(node => node.classList.add('seg'));
      doc.querySelectorAll('.pai-potential-open').forEach(node => node.classList.add('opp-card-action'));
      doc.querySelectorAll('.pai-opp-detail-tabs,.pai-opp-committee-views').forEach(node=>node.classList.add('seg'));
      doc.querySelectorAll('.pai-opp-detail').forEach(detail=>{
        const head=detail.querySelector(':scope>.pai-opp-detail-head');
        const back=detail.querySelector(':scope>.pai-opp-detail-back');
        if(!head||!back)return;
        const summary=doc.createElement('section');summary.className='opp-detail-summary';
        summary.setAttribute('aria-label','Opportunity summary');
        const context=doc.createElement('div');context.className='opp-detail-context';
        detail.insertBefore(summary,back);summary.append(context,head);
        const intro=doc.querySelector('.pai-ai-stacked-intro');
        const heading=intro?.querySelector('h1');
        if(heading){
          const row=doc.createElement('div');row.className='opp-page-heading';
          heading.before(row);row.append(back,heading);
          back.setAttribute('aria-label','Back to potential opportunities');
          back.setAttribute('title','Back to potential opportunities');
          back.innerHTML='<svg class="ic sm ic--chevL" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';
        }else{context.append(back)}
        const badge=head.querySelector('.pai-opp-detail-title .pai-badge');
        if(badge)context.append(badge);
      });
      doc.querySelectorAll('.pai2-potential-toolbar').forEach(toolbar=>{
        const search=toolbar.querySelector('.pai-search'),geo=toolbar.querySelector('[onclick="paiPotentialGeoMenu(event)"]');
        if(search&&geo&&geo.nextElementSibling!==search)toolbar.insertBefore(geo,search);
        if(geo&&geo.firstChild.textContent==='Geo: All ')geo.firstChild.textContent='Geography: All ';
      });
      doc.querySelectorAll('.pai-product-group-tools button').forEach(node=>node.remove());
      doc.querySelectorAll('.pai-status-legend').forEach(group=>{
        if(!group.querySelector('[data-opp-all]')){
          const all=doc.createElement('button');all.type='button';all.dataset.oppAll='';all.textContent='All';
          all.onclick=()=>frame.contentWindow.paperAISetPotentialFilter('all');group.prepend(all);
        }
        const selected=!!group.querySelector('[data-potential-priority][aria-pressed="true"]');
        const all=group.querySelector('[data-opp-all]');all.classList.toggle('on',!selected);all.setAttribute('aria-pressed',String(!selected));
        const toolbar=group.closest('.pai2-potential-toolbar');
        const clear=toolbar.querySelector('button.pai-link');
        if(clear)clear.hidden=!selected&&!toolbar.querySelector('input')?.value.trim()&&toolbar.querySelector('[data-product-selection-label]')?.textContent.trim()==='Products: All';
      });
      doc.querySelectorAll('.pai-modal-card[aria-label="Log activity"]').forEach(modal=>{
        if(modal.classList.contains('opp-activity-modal'))return;
        modal.classList.add('opp-activity-modal');
        modal.querySelector('.pai-social-icon')?.remove();
        const footer=modal.querySelector('.mo-foot');footer.querySelector('.sp')?.remove();
        const note=doc.createElement('span');note.className='opp-modal-note';note.textContent='Prototype only · activity is not saved.';footer.prepend(note);
      });
      const groupIcons = {'Predict Purchase Patterns':'purpose', 'Integrations':'software', 'Signal Intelligence':'research', 'Data Enrichment':'registered'};
      doc.querySelectorAll('.pai-product-group-name').forEach(node => {
        if (node.querySelector('.opp-group-icon')) return;
        const name = groupIcons[node.textContent.trim()];
        if (!name || typeof window.icon !== 'function') return;
        const tile = doc.createElement('span');
        tile.className = 'opp-group-icon';
        tile.setAttribute('aria-hidden', 'true');
        tile.innerHTML = window.icon(name);
        node.prepend(tile);
      });
    };
    const observer = new MutationObserver(reconcile);
    observer.observe(doc.body, {childList:true, subtree:true});
    const lifetime = new MutationObserver(() => {
      if (frame.isConnected) return;
      observer.disconnect(); lifetime.disconnect();
    });
    lifetime.observe(document.body, {childList:true, subtree:true});
    reconcile();
  };
})();
