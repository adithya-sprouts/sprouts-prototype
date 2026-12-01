/* Approved per-record nested-view audit, 6 October 2026.
   Data arrays and list/filter/pagination ownership remain unchanged. */
(()=>{
 const notice=text=>`<p class="nested-source-note">${esc(text)}</p>`;
 const articleFor=button=>{const node=document.createElement('article');node.className=button.className;node.innerHTML=button.innerHTML;button.replaceWith(node);return node;};
 const normalizeIdentity=value=>String(value).replace(/\s+/g,' ').trim().toLowerCase();
 const decision=(group,key,title)=>{const item=window.ACCOUNT_NESTED_AUDIT[group]?.[key];return item&&normalizeIdentity(item.title)===normalizeIdentity(title)?item.decision:'Drawer';};
 const source=()=>sourceLink('Philips_1.pdf',3).replace('Open source export','Source');
 function decorate(){const root=document.querySelector('#list-results');if(!root)return;
  root.querySelectorAll('[data-record="funding"],[data-record="grant"]').forEach(b=>{b.outerHTML=source();});
  if(state.view==='capital')root.querySelectorAll('th').forEach(th=>{if(th.textContent==='Details')th.textContent='Source';});
  root.querySelectorAll('[data-investment]').forEach(b=>{const i=+b.dataset.investment,r=snapshot.investments[i],treatment=decision('investments',i,r['Invested In']);if(treatment==='Drawer'){b.textContent='View investors';return;}const cell=b.closest('tr')?.querySelector('td');if(cell&&treatment==='Inline'){cell.insertAdjacentHTML('beforeend',`<p class="nested-investors"><strong>Investors:</strong> ${esc(r.Investors)}</p>${r['Lead Investor']&&r['Lead Investor']!=='—'?`<p class="nested-source-note">Lead investor: ${esc(r['Lead Investor'])}</p>`:''}`);}b.outerHTML=source();});
  if(state.view==='ecosystem'&&state.tab==='Invested-in rounds'&&!root.querySelector('.nested-round-note'))root.insertAdjacentHTML('afterbegin','<p class="nested-source-note nested-round-note">Round amounts describe the whole transaction, not Philips’s individual contribution. Lead investor is undisclosed unless listed.</p>');
  root.querySelectorAll('[data-relation]').forEach(b=>{const kind=b.dataset.relation,i=+b.dataset.index,r=companyRelationshipData()[kind].items[i];if(decision('relationships',kind+':'+i,r.name)==='Drawer')return;const card=articleFor(b),related=snapshot.investments.filter(t=>t['Invested In'].toLowerCase()===r.name.toLowerCase()),flagged=/miliarslot77gm|creditduet|dewandakwah/.test(r.url||'');card.insertAdjacentHTML('beforeend',flagged?notice(`${r.url} · Provider-listed destination appears unrelated; link disabled.`):external(r.url,'Source-listed website'));if(related.length)card.insertAdjacentHTML('beforeend',disclosure(`${related.length} associated ${related.length===1?'transaction':'transactions'}`,tableMarkup(['Date','Type','Round amount'],related.map(t=>[esc(t.Date),esc(t.Type),esc(t.Amount)]))));});
  if(state.view==='ecosystem'&&state.tab==='Relationships'&&!root.querySelector('.nested-relationship-note'))root.insertAdjacentHTML('afterbegin','<p class="nested-source-note nested-relationship-note">Relationships are source-reported. Ownership share and effective date are not supplied; current status is unverified.</p>');
  root.querySelectorAll('[data-similar]').forEach(b=>{const r=snapshot.similar[+b.dataset.similar],card=articleFor(b);card.insertAdjacentHTML('beforeend',`<small>Founded ${esc(r.founded||'Not supplied')}</small>${r.description?`<p class="nested-similar-description">${esc(r.description)}</p>`:''}${external(r.url,'Website')}<small>Provider match: ${esc(r.matchLabel)} · not a verified competitor</small>`);});
  root.querySelectorAll('.event-list details').forEach(details=>{const summary=details.querySelector('summary'),preview=summary.querySelector('span')?.textContent.trim(),body=details.querySelector(':scope>div');if(!body)return;body.querySelectorAll('p').forEach(p=>{if(p.textContent.trim()===preview)p.remove();});const values=[...body.querySelectorAll('p')];if(!values.length||values.length<=2&&values.every(p=>p.textContent.length<120)){const article=document.createElement('article');article.className='nested-event-inline';const head=document.createElement('div');head.className='nested-event-summary';head.innerHTML=summary.innerHTML;head.querySelector(':scope>.icon')?.remove();article.append(head);if(values.length){body.className='nested-event-values';article.append(body);}details.replaceWith(article);}});
  root.querySelectorAll('[data-record="topic"]').forEach(b=>{const r=snapshot.trends[+b.dataset.index],article=b.closest('article');b.remove();const metric=[...article.querySelectorAll('dt')].find(d=>d.textContent==='Topic growth')?.nextElementSibling;if(metric&&r.growthLabel)metric.insertAdjacentHTML('beforeend',`<small> ${esc(r.growthLabel)}</small>`);article.insertAdjacentHTML('beforeend',r.description?disclosure('About this topic',`<p>${esc(r.description)}</p>`):r.similar?.length?disclosure(`Related topics (${r.similar.length})`,tokens(r.similar)):'');if(/lady shaver/i.test(r.name))article.insertAdjacentHTML('beforeend',notice('Source pairs −100% growth with “Exponential”; these values need clarification.'));});
  requestAnimationFrame(measureProducts);
 }
 const renderBefore=renderList;renderList=function(...args){const result=renderBefore(...args);decorate();return result;};
 const productDisclosures=new WeakMap();
 function measureProducts(){
  document.querySelectorAll('.product-description-plain').forEach(paragraph=>{
   if(paragraph.scrollHeight>paragraph.clientHeight+1){const details=productDisclosures.get(paragraph);if(details)paragraph.replaceWith(details);}
  });
  document.querySelectorAll('.product-description').forEach(details=>{
   const preview=details.querySelector('.product-description-preview');if(!preview||details.open)return;
   if(preview.scrollHeight<=preview.clientHeight+1){const paragraph=document.createElement('p');paragraph.className='product-description-plain product-description-preview';paragraph.textContent=preview.textContent;productDisclosures.set(paragraph,details);details.replaceWith(paragraph);}
  });
 }
 let resize;window.addEventListener('resize',()=>{cancelAnimationFrame(resize);resize=requestAnimationFrame(measureProducts);});
 document.addEventListener('toggle',e=>{if(e.target.matches('.product-description')&&!e.target.open)measureProducts();},true);
 document.fonts?.ready.then(measureProducts);
 window.selectFundingRound=function(index){const r=snapshot.funding[index],chart=document.querySelector('.funding-disclosure');if(!chart)return;let strip=chart.querySelector('.nested-selected-round');if(!strip){strip=document.createElement('div');strip.className='nested-selected-round';strip.setAttribute('aria-live','polite');chart.append(strip);}strip.innerHTML=`<span><strong>${esc(r.Date)}</strong> · ${esc(r.Type)} · ${esc(r.Investors)} · ${esc(r.Amount)}</span>${source()}`;chart.querySelectorAll('[data-funding-point]').forEach(p=>p.setAttribute('aria-pressed',String(+p.dataset.fundingPoint===index)));};
 const refineBefore=refinePage;refinePage=function(...args){const result=refineBefore(...args);document.querySelectorAll('[data-capital-panel="grants"]').forEach(panel=>{if(!panel.querySelector('.nested-grant-source'))panel.insertAdjacentHTML('beforeend',`<div class="nested-grant-source">${source()}</div>`);});return result;};
 decorate();
})();
