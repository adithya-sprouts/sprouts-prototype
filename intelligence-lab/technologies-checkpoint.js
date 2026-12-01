/* Technologies presentation only; native records, filtering and actions remain owned by the prototype. */
(() => {
  window.installTechnologiesCheckpoint = frame => {
    const doc=frame.contentDocument,win=frame.contentWindow;
    if(frame.dataset.ai02Workspace!=='technologies'||doc.getElementById('technologies-checkpoint-style'))return;
    const style=doc.createElement('link');style.id='technologies-checkpoint-style';style.rel='stylesheet';
    style.href='intelligence-lab/technologies-components.css?v=4';doc.head.append(style);
    doc.documentElement.classList.add('technologies-checkpoint');
    const original=win.paperAITechnologies;
    const expanded=new Map();
    // Handle native disclosure at window capture, before the document motion
    // listener. Two document listeners otherwise toggle the same group twice.
    win.addEventListener('click',event=>{
      const summary=event.target.closest('.pai-tech-bucket>summary');
      if(!summary)return;
      event.preventDefault();
      const group=summary.parentElement;
      group.getAnimations().forEach(animation=>animation.cancel());
      group.style.height='';group.style.overflow='';
      group.open=!group.open;
      expanded.set(summary.querySelector('strong').textContent,group.open);
    },true);
    win.paperAITechnologies=function(...args){
      const template=doc.createElement('template');template.innerHTML=original.apply(this,args);
      const root=template.content.querySelector('.pai-tech-flat');if(!root)return template.innerHTML;
      root.classList.add('tech-collection');root.setAttribute('aria-label','Detected technologies');
      const heading=root.querySelector('.pai-tech-buckets-head'),toolbar=root.querySelector('.pai-v3-toolbar');
      const count=heading.querySelector('h2');count.textContent=count.textContent.replace(/ in \d+ groups?$/,'');
      root.prepend(heading);heading.append(toolbar);
      const summary=heading.querySelector('p'),refreshed=summary.textContent.includes('Sample snapshot updated');
      summary.textContent='Grouped by recorded relationship · sorted by '+(root.querySelector('[onclick*=techSort]')?.textContent.replace('Sort:','').trim()||'Relevance').toLowerCase()+(refreshed?' · Sample snapshot updated':'');
      const query=root.querySelector('input').value.trim();
      root.querySelectorAll('.pai-tech-evidence').forEach(evidence=>{
        for(const node of evidence.childNodes)if(node.nodeType===3)node.textContent=node.textContent.replace(/\b1 job posts\b/,'1 job post');
      });
      root.querySelectorAll('.pai-tech-bucket').forEach(group=>{
        const summary=group.querySelector('summary'),title=summary.querySelector('strong').textContent;
        if(!query&&(!root.querySelector('[onclick*=techCategory]')||root.querySelector('[onclick*=techCategory]').textContent.trim()==='Category: All')&&expanded.has(title))group.open=expanded.get(title);
        const mark=doc.createElement('span');mark.className='tech-group-icon';
        mark.innerHTML=icon(({'Revenue workflow':'purpose','Data & intent':'research','Analytics & data':'readiness'})[title]||'software');summary.prepend(mark);const count=summary.querySelector(':scope>b');if(count){count.className='tech-title-count';summary.querySelector('strong').after(count);}
      });
      if(root.querySelector('.pai-tech-flat-empty')){
        count.textContent='No matching technologies';heading.querySelector('p').hidden=true;
        root.querySelector('.pai-tech-flat-empty').textContent='Try another technology name or change the source or category filter.';
      }
      return template.innerHTML;
    };
    const open=win.openPaperTechnologyDrawer;
    win.openPaperTechnologyDrawer=function(...args){
      open.apply(this,args);
      const drawer=doc.querySelector('#overlays .drawer');if(!drawer)return;
      drawer.classList.add('tech-detail');
      const glyph=drawer.querySelector('.pai-drawer-head svg');if(glyph){const holder=doc.createElement('span');holder.innerHTML=icon('software');glyph.replaceWith(holder.firstElementChild);}
      drawer.querySelector('.pai-tech-drawer-section h3')?.insertAdjacentHTML('afterend','<span class="pai-badge">Sample job evidence</span>');
      const identity=drawer.querySelector('.pai-tech-drawer-identity small');if(identity)identity.textContent='Detected technology';
      // The evidence summary already owns the count; do not repeat it beside the list title.
      drawer.querySelector('.pai-tech-drawer-section header .pai-badge')?.remove();
      drawer.querySelectorAll('.pai-tech-job .pai-badge').forEach(badge=>badge.classList.add('tech-level'));
    };
  };
})();
