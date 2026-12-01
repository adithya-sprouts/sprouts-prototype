/* Philips-only Signals review. Existing records and action handlers remain authoritative. */
(() => {
  const isPhilips = () => typeof PAPER_AI !== 'undefined' && PAPER_AI.selectedCompany === 'Philips';
  const reasoning = {
    'Funding raising': 'The $181M figure relates to legacy venture and portfolio activity. No new Philips primary issuance was found in the reviewed filings.',
    'Website visitor engagement and conversion optimization projects': 'Three job specifications and Philips-domain visits support the finding. A selected vendor or approved contract is not confirmed.',
    'Cost reduction and operational efficiency programs impacting growth': 'Leadership commentary and open roles support the savings program. Exact marketing-technology budgets have not been disclosed.',
    'Data privacy and security compliance updates': 'Company policy and privacy notices support the requirements. Their application depends on the data flow, region and contracting entity.',
    'Strategic vendor or technology stack changes in marketing and sales': 'Four GTM Engineering profiles and systems job posts support a Clay pilot. Production scope and procurement status are not confirmed.'
  };
  const iconFor = {
    'Funding raising':'dollar',
    'Website visitor engagement and conversion optimization projects':'pulse',
    'Cost reduction and operational efficiency programs impacting growth':'trendDown',
    'Data privacy and security compliance updates':'lock',
    'Strategic vendor or technology stack changes in marketing and sales':'chip'
  };
  const confidence = detail => detail.facts.find(([label]) => label === 'Confidence')?.[1] || 'Not assessed';
  const types = detail => [...new Set(detail.sources.map(([,meta]) => meta.split(' · ')[0]))].join(' · ');
  const originalCard = window.paperAIFinalSignalCard;
  window.paperAIFinalSignalCard = function(signal, ...args) {
    const html = originalCard.call(this, signal, ...args);
    if (!isPhilips()) return html;
    if (!document.documentElement.dataset.phSignalDesign) {
      let design = 'header';
      try {
        const query = window.parent !== window ? window.parent.location.search : window.location.search;
        const requested = new URLSearchParams(query).get('signalDesign');
        if (['quiet', 'finding', 'header'].includes(requested)) design = requested;
      } catch (_) { /* Standalone preview keeps the recommended treatment. */ }
      document.documentElement.dataset.phSignalDesign = design;
    }
    const detail = PAI_SIGNAL_DETAILS[signal.title];
    if (!detail) return html;
    const template = document.createElement('template'); template.innerHTML = html;
    const card = template.content.firstElementChild;
    card.classList.add('philips-signal-review'); card.dataset.sentiment = signal.impact.toLowerCase();
    card.querySelector('.signal-card-v2-category')?.insertAdjacentHTML('afterbegin',`<span class="philips-signal-icon" aria-hidden="true">${ic(iconFor[signal.title]||'target','ic sm')}</span>`);
    const finding = card.querySelector('.signal-card-v2-finding, .pai-signal-rich-answer');
    if (finding) {
      const copy = finding.querySelector('p');
      if (copy) copy.textContent = reasoning[signal.title] || signal.detail;
    }
    const sourceMeta = card.querySelector('.signal-card-v2-source-meta, .pai-signal-rich-foot > small');
    if (sourceMeta) {
      sourceMeta.innerHTML = `${ic('sources','ic xs')}<strong>${signal.sources} sources</strong><span>Reviewed ${esc(signal.updated.replace(/^Updated /,''))}</span>`;
      sourceMeta.setAttribute('aria-label', `${signal.sources} source records; ${detail.sources.length} named here. ${detail.sources.map(([name])=>name).join(', ')}`);
    }
    const sourcePeek=document.createElement('div');
    sourcePeek.className='philips-signal-source-peek';
    sourcePeek.innerHTML=`<span>Leading sources</span><strong title="${esc(detail.sources.slice(0,2).map(([name])=>name).join(' · '))}">${esc(detail.sources.slice(0,2).map(([name])=>name).join(' · '))}</strong>`;
    card.querySelector('footer')?.before(sourcePeek);
    const findingLabel = document.createElement('span');
    findingLabel.className = 'philips-signal-finding-label';
    findingLabel.textContent = 'What changed';
    finding?.prepend(findingLabel);
    return template.innerHTML;
  };
  const originalOpen = window.openPaperSignalDrawer;
  window.openPaperSignalDrawer = function(...args) {
    originalOpen.apply(this,args);
    if (!isPhilips()) return;
    const sheet=document.querySelector('.signal-v2-drawer');
    const title=sheet?.dataset.signalTitle, detail=PAI_SIGNAL_DETAILS[title];
    if (!sheet || !detail) return;
    sheet.classList.add('philips-signal-review-drawer');
    sheet.querySelectorAll('.signal-v2-impact').forEach(label => {
      label.classList.add('pai-badge', label.classList.contains('positive') ? 'green' : label.classList.contains('negative') ? 'red' : 'outline');
    });
    const overview=sheet.querySelector('.signal-v2-overview-stack');
    if (!overview) return;
    const display=window.SignalActions?.display?.(title);
    const signal=PAI_FINAL_SIGNALS.find(item=>item.title===title);
    const sourceSection=sheet.querySelector('.signal-v2-sources')?.cloneNode(true) || document.createElement('section');
    if(!sourceSection.firstElementChild){ sourceSection.className='signal-v2-sources'; sourceSection.innerHTML=`<header><div><h3>Sources</h3></div></header><div class="signal-v2-source-list">${detail.sources.map(([name,meta])=>`<div class="signal-v2-source"><span class="signal-v2-source-copy"><strong>${esc(name)}</strong><small>${esc(meta)}</small></span></div>`).join('')}</div>`; }
    if(sourceSection) {
      sourceSection.querySelector('h3').textContent='Sources';
      const summary=document.createElement('p'); summary.className='philips-signal-source-summary';
      summary.textContent=`${signal?.sources||detail.sources.length} sources · ${detail.sources.length} named here · ${types(detail)}`;
      sourceSection.querySelector('header > div')?.append(summary);
      if(detail.sources.every(([,meta])=>/^Company website/.test(meta))) {
        const note=document.createElement('p');note.className='philips-signal-source-summary';note.textContent='The named sources here are from the company website.';sourceSection.append(note);
      }
    }
    const prompt=overview.querySelector('.signal-v2-prompt');
    const facts=overview.querySelector('.signal-v2-facts');
    const context=overview.querySelector('.signal-v2-context');
    const sections=document.createElement('div');sections.className='philips-signal-sections';
    sections.innerHTML=`<section class="philips-signal-finding"><span class="philips-signal-step">01 · WHAT WE FOUND</span><h3>${esc(display?.primary || detail.headline)}</h3>${display?.detail ? `<p>${esc(display.detail)}</p>`:''}</section>
      <div class="philips-signal-analysis"><section class="philips-signal-analysis-item"><div class="philips-signal-section-heading"><span class="philips-signal-step">02 · WHY WE THINK SO</span><span class="pai-badge">${esc(confidence(detail))} confidence</span></div><p>${esc(reasoning[title] || detail.note)}</p></section>
      <section class="philips-signal-analysis-item"><span class="philips-signal-step">03 · WHY IT MATTERS</span><p>${esc(detail.synthesis)}</p></section></div>`;
    sourceSection.classList.add('philips-signal-evidence');
    const sourceIcon=sourceSection.querySelector('.signal-v2-record-icon');
    if(sourceIcon) sourceIcon.innerHTML='<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>';
    const more=document.createElement('details');more.className='philips-signal-more';
    more.innerHTML='<summary>More signal details</summary>';
    [facts,context].filter(Boolean).forEach(node=>more.append(node));
    overview.replaceChildren(...[prompt,sections,sourceSection,more].filter(Boolean));
  };
})();
