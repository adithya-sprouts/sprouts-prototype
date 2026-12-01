/* Isolated visual alternatives. No product state, storage or enrichment calls. */
(()=>{
  const entries=[
    ['signals','Signals','Research changes that matter to your team','electrocardiogram-pulse.svg','violet'],
    ['tech','Tech Stack','Find the tools a company uses','filters/chip.svg','cyan'],
    ['revenue','Revenue Details','Company revenue in USD millions','filters/money.svg','orange'],
    ['funding','Funding Details','Stage, latest round and total raised','enrichment/money-hand.svg','amber'],
    ['headcount','Company Headcount','Team size and growth over time','group-2.svg','violet'],
    ['department','Department Headcount','Track up to five departments','enrichment/organization-chart.svg','cyan'],
    ['score','Trend Score','Combine fit, engagement and hiring','enrichment/gauge.svg','pink'],
    ['smart','Smart Column','Turn your own question into a column','kanban-view-columns.svg','violet']
  ];
  const artRoot='assets/enrichment-directions/glass-v1/';
  const glyphs=new Map();
  let opener;
  const comparison=document.getElementById('comparison');
  const dialog=document.getElementById('icon-detail');
  async function text(url){const response=await fetch(url);if(!response.ok)throw new Error('Could not load '+url);return response.text();}
  function icon(file){return glyphs.get(file)||'';}
  function art(entry,style){return style==='glass'?`<img class="glass-art" src="${artRoot+entry[0]}.png" alt="" aria-hidden="true">`:window.EnrichmentIcons.render(entry[0]==='smart'?'question':entry[0]);}
  function section(style,letter,title,description){return `<section class="direction" data-direction="${style}" aria-labelledby="title-${style}"><header><span class="direction-letter">${letter}</span><div><h2 id="title-${style}">${title}</h2><p>${description}</p></div></header><div class="pop column-studio preview-menu"><header><h3>Add column</h3><span class="pill lo">With Savant</span></header><div class="cs-body"><div class="cs-intro"><h4>What would you like to learn?</h4><p>Add useful context, one column at a time.</p></div><label class="cs-search search-history-search">${icon('magnifying-glass.svg')}<input type="search" data-search="${style}" aria-label="Search ${title} options" placeholder="Search enrichments"></label><div class="cs-catalog-group">${entries.map(e=>`<button class="cs-recipe" data-key="${e[0]}" aria-label="Inspect ${e[1]}, ${title}"><i>${art(e,style)}</i><span><strong>${e[1]}</strong><small>${e[2]}</small></span>${icon('chevron-right.svg')}</button>`).join('')}<p class="empty" hidden>No matching enrichments.</p></div></div><footer>Same menu density · click an option for a size check</footer></div></section>`;}
  function showDetail(key,trigger){
    const e=entries.find(e=>e[0]===key);if(!e)return;
    opener=trigger;document.getElementById('detail-title').textContent=e[1];document.getElementById('detail-copy').textContent=e[2];
    document.getElementById('detail-body').innerHTML=[['glass','A · Translucent glass'],['colored','B · Agent colors']].map(([style,title])=>`<section class="detail-style"><h3>${title}</h3><div class="detail-sizes">${[32,44,72].map(size=>`<div class="detail-size" style="--preview-size:${size}px">${art(e,style)}<small>${size}px</small></div>`).join('')}</div></section>`).join('');
    dialog.showModal();document.getElementById('close-detail').focus();
  }
  document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>{
    const mode=button.dataset.mode;comparison.dataset.mode=mode;
    document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('on',b===button);b.setAttribute('aria-pressed',String(b===button));});
    document.querySelectorAll('[data-direction]').forEach(panel=>panel.hidden=mode!=='both'&&panel.dataset.direction!==mode);
  }));
  document.querySelectorAll('[data-theme-choice]').forEach(button=>button.addEventListener('click',()=>{
    document.documentElement.dataset.theme=button.dataset.themeChoice;
    document.querySelectorAll('[data-theme-choice]').forEach(b=>{b.classList.toggle('on',b===button);b.setAttribute('aria-pressed',String(b===button));});
  }));
  document.getElementById('close-detail').onclick=()=>dialog.close();document.getElementById('done-detail').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>opener?.focus());
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const first=document.getElementById('close-detail'),last=document.getElementById('done-detail');
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
  async function start(){
    // Read the real working-copy styles rather than inventing an approximation.
    // Only styles are adopted; no application scripts or record state are loaded.
    const source=new DOMParser().parseFromString(await text('discover-prototype-v2.html'),'text/html');
    const reference=document.getElementById('component-styles');
    source.querySelectorAll('head style').forEach(node=>{const style=document.createElement('style');style.textContent=node.textContent;style.dataset.reference='global-search';reference.before(style);});
    const files=['magnifying-glass.svg','chevron-right.svg','cross-medium.svg'];
    await Promise.all(files.map(async file=>{
      const svg=new DOMParser().parseFromString(await text('assets/central-icons/'+file),'image/svg+xml').documentElement;
      svg.setAttribute('class','ic');svg.setAttribute('aria-hidden','true');svg.removeAttribute('width');svg.removeAttribute('height');
      svg.querySelectorAll('[stroke]').forEach(node=>{if(node.getAttribute('stroke')!=='none')node.setAttribute('stroke','currentColor');});
      glyphs.set(file,svg.outerHTML);
    }));
    document.getElementById('close-detail').innerHTML=icon('cross-medium.svg');
    comparison.innerHTML=section('glass','A','Translucent glass','Soft refraction · sculptural · expressive')+section('colored','B','Agent colors','Central Icons · crisp · familiar');
    comparison.removeAttribute('aria-busy');
    comparison.querySelectorAll('[data-key]').forEach(button=>button.onclick=()=>showDetail(button.dataset.key,button));
    comparison.querySelectorAll('[data-search]').forEach(input=>input.addEventListener('input',()=>{
      const query=input.value.trim().toLowerCase();comparison.querySelectorAll('[data-search]').forEach(other=>{if(other!==input)other.value=input.value;});
      comparison.querySelectorAll('[data-direction]').forEach(panel=>{let count=0;panel.querySelectorAll('[data-key]').forEach(row=>{row.hidden=!row.textContent.toLowerCase().includes(query);if(!row.hidden)count++;});panel.querySelector('.empty').hidden=count>0;});
    }));
  }
  start().catch(error=>{comparison.removeAttribute('aria-busy');comparison.textContent='The comparison could not load. Refresh to retry.';console.error(error);});
})();
