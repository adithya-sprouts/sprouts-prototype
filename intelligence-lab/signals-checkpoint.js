/* Signals-only presentation checkpoint. Retain the native data, filtering,
   sorting, creation and evidence callbacks. Rollback: ?signalsCheckpoint=0. */
(() => {
  if (new URL(location.href).searchParams.get('signalsCheckpoint') === '0') return;
  window.installSignalsCheckpoint = frame => {
    const doc=frame.contentDocument, win=frame.contentWindow;
    if(!['signals','opportunities'].includes(frame.dataset.ai02Workspace)||doc.getElementById('signals-checkpoint-style'))return;
    const style=doc.createElement('link');style.id='signals-checkpoint-style';
    style.rel='stylesheet';style.href='intelligence-lab/signals-components.css?v=4';doc.head.append(style);
    doc.documentElement.classList.add('signals-checkpoint');
    const original=win.paperAISignals;
    win.paperAISignals=function(...args){
      const template=doc.createElement('template');template.innerHTML=original.apply(this,args);
      const root=template.content.querySelector('.pai-signals-unified');
      if(!root)return template.innerHTML;
      const toolbar=root.querySelector('.pai-signals-unified-toolbar');
      const groups=[...root.querySelectorAll('.pai-signal-group')];
      const collection=doc.createElement('section');collection.className='signals-collection';
      collection.setAttribute('aria-label','Tracked signals');
      root.append(collection);if(toolbar)collection.append(toolbar);groups.forEach(group=>collection.append(group));
      toolbar?.querySelectorAll('.pai-signal-filter-field').forEach(field=>{
        const label=field.querySelector('span'),button=field.querySelector('button');
        if(!label||!button)return;
        button.setAttribute('aria-label',`Filter signal ${label.textContent.toLowerCase()}: ${button.textContent.trim()}`);
        label.className='signals-filter-label';button.prepend(label);
      });
      root.querySelectorAll('.pai-signal-rich-card').forEach(card=>{
        if(card.querySelector('.pai-signal-rich-heading small')?.textContent==='Technology change'){
          card.querySelector('.pai-signal-rich-icon').innerHTML=icon('software');
        }
      });
      return template.innerHTML;
    };
  };
})();
