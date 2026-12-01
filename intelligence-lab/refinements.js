'use strict';
function financialDataLabel(){return state.financial==='EBITDA'?'EBITDA':'Market capitalization';}
function responsibilityVisuals(){return `<div class="responsibility-metrics">
 <div class="responsibility-metric"><div class="responsibility-label"><span>Female employees</span><strong>21.25<span>%</span></strong></div><div class="representation-bar" role="meter" aria-label="Female employees" aria-valuemin="0" aria-valuemax="100" aria-valuenow="21.25"><span></span></div></div>
 <div class="responsibility-metric"><div class="responsibility-label"><span>ESG risk score</span><strong class="risk-value">51</strong></div><div class="risk-scale" role="img" aria-label="ESG risk score 51. Source category: medium risk."><span></span><span></span><span></span><span></span><span></span><i></i></div><div class="risk-endpoints"><span>Lower risk</span><span>Higher risk</span></div></div>
 </div>`;}
function fundingInvestors(round){
 const raw=round.Investors,names=(Array.isArray(raw)?raw:String(raw||'').split(/[,;\n]+/)).map(n=>String(n).trim()).filter(n=>n&&n!=='—');
 if(!names.length)return `<span class="funding-investors"><span class="funding-investor" title="Investor not disclosed" aria-label="Investor not disclosed">${icon('people')}</span></span>`;
 return `<span class="funding-investors">${names.map(name=>{
  const known=Object.keys(logoDomains).find(k=>k.toLowerCase()===name.toLowerCase());
  const relation=Object.values(snapshot.relations).flatMap(r=>r.items).find(r=>r.name.toLowerCase()===name.toLowerCase());
  let domain=known?logoDomains[known]:'';if(!domain&&safeUrl(relation?.url))domain=new URL(safeUrl(relation.url)).hostname;
  return `<span class="funding-investor" title="${esc(name)}" aria-label="${esc(name)}">${icon('people')}${domain?`<img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64" alt="${esc(name)} logo" width="24" height="24" onerror="this.hidden=true">`:''}</span>`;
 }).join('')}</span>`;
}
function publisherIdentity(record,withLogo=true){
 const matching=[...snapshot.curated,...snapshot.news].find(r=>r.publisher===record.publisher&&r.url);
 let domain='';try{const url=new URL(record.url||matching?.url);if(['http:','https:'].includes(url.protocol))domain=url.hostname;}catch{}
 const logo=domain?`<img class="publisher-logo" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64" width="16" height="16" alt="" referrerpolicy="no-referrer" onerror="this.hidden=true">`:'';
 return `<span class="publisher-identity">${withLogo?logo:''}<span>${esc(record.publisher)}</span></span>`;
}
function publisherMeta(record){return `<p class="publisher-meta">${publisherIdentity(record,false)}<span aria-hidden="true">·</span><span>${esc(record.date)}</span></p>`;}
function interactiveFinancialChart(metric,compact){const points=metric==='EBITDA'?snapshot.ebitda:snapshot.marketCap,max=Math.ceil(Math.max(...points.map(p=>p.value))),dates=points.map(p=>Date.parse('1 '+p.date)),x=i=>48+(dates[i]-dates[0])/(dates.at(-1)-dates[0])*560,y=v=>156-v/max*124,path=points.map((p,i)=>`${i?'L':'M'}${x(i)},${y(p.value)}`).join(' ');return `<div class="interactive-chart"><div class="chart-summary"><strong>${points.at(-1).amount}</strong><span>${metric} · ${points.at(-1).date}</span></div><svg class="line-chart" viewBox="0 0 640 194" aria-label="${metric} history"><g>${[0,max/2,max].map(v=>`<line x1="48" x2="608" y1="${y(v)}" y2="${y(v)}" class="gridline"/><text x="3" y="${y(v)+4}">${Number(v.toFixed(1))}B</text>`).join('')}<path d="${path}" class="trendline"/>${points.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.value)}" r="7" class="chart-point" tabindex="0" role="button" aria-label="${esc(p.date)}: ${esc(p.amount)}" data-chart-point="${i}" data-chart-value="${esc(p.amount)}" data-chart-date="${esc(p.date)}" data-chart-metric="${metric}"></circle>`).join('')}${points.filter((p,i)=>i===0||i===points.length-1||(!compact&&i%3===0)).map(p=>`<text x="${x(points.indexOf(p))}" y="180" text-anchor="middle">${p.date}</text>`).join('')}</g></svg><div class="chart-tooltip" role="tooltip" hidden></div></div>`;}
function readChartPoint(point){
 const root=point.closest('.interactive-chart'),tip=root.querySelector('.chart-tooltip');
 root.querySelectorAll('.chart-point').forEach(p=>p.classList.toggle('active',p===point));
 tip.innerHTML=`<span>${esc(point.dataset.chartDate)}</span><strong>${esc(point.dataset.chartMetric)} <b>${esc(point.dataset.chartValue)}</b></strong>`;
 tip.hidden=false;
 const box=root.getBoundingClientRect(),dot=point.getBoundingClientRect();
 tip.style.left=Math.max(8,Math.min(box.width-tip.offsetWidth-8,dot.left-box.left+dot.width/2-tip.offsetWidth/2))+'px';
 tip.style.top=Math.max(0,dot.top-box.top-tip.offsetHeight-12)+'px';
}
function hideChartPoint(point){const root=point.closest('.interactive-chart');root.querySelector('.chart-tooltip').hidden=true;root.querySelectorAll('.chart-point').forEach(p=>p.classList.remove('active'));}
document.addEventListener('pointerout',e=>{const p=e.target.closest('[data-chart-point]');if(p)hideChartPoint(p)});
document.addEventListener('focusout',e=>{const p=e.target.closest('[data-chart-point]');if(p)hideChartPoint(p)});
document.addEventListener('keydown',e=>{const p=e.target.closest('[data-chart-point]');if(p&&e.key==='Escape')hideChartPoint(p)});
document.addEventListener('pointerover',e=>{const p=e.target.closest('[data-chart-point]');if(p)readChartPoint(p)});
document.addEventListener('focusin',e=>{const p=e.target.closest('[data-chart-point]');if(p)readChartPoint(p)});
document.addEventListener('keydown',e=>{const p=e.target.closest('[data-chart-point]');if(p&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const points=[...p.closest('svg').querySelectorAll('[data-chart-point]')],i=points.indexOf(p);points[e.key==='Home'?0:e.key==='End'?points.length-1:Math.max(0,Math.min(points.length-1,i+(e.key==='ArrowRight'?1:-1)))].focus()}const bar=e.target.closest('[data-funding-point]');if(bar&&['Enter',' '].includes(e.key)){e.preventDefault();recordDetail('funding',+bar.dataset.fundingPoint)}});
document.addEventListener('click',e=>{const bar=e.target.closest('[data-funding-point]');if(bar)recordDetail('funding',+bar.dataset.fundingPoint);const point=e.target.closest('[data-chart-point]');if(point)readChartPoint(point)});
function refinePage(){
 document.body.dataset.section=state.view;
 if(state.view==='briefing'){
  let account;try{account=window.parent.SproutsAccountContext?.get('Philips')}catch(_){}
  const metrics=document.querySelector('.metrics');metrics.classList.add('has-icp');metrics.insertAdjacentHTML('afterbegin',`<div class="metric icp-metric"><span>${icon('shield')}ICP fit</span><strong>${esc(account?.fit||'Not assessed')}</strong><small>${account?'Workspace demo score':'Open from workspace for score'}</small></div>`);
  const labels={news:'View all stories',capital:'View financials',innovation:'Explore innovation'};document.querySelectorAll('.section-head [data-view]').forEach(b=>{if(labels[b.dataset.view])b.innerHTML=labels[b.dataset.view]+icon('chevron')});
 }
 document.querySelectorAll('.metric[data-detail]').forEach(b=>{const div=document.createElement('div');div.className=b.className;div.innerHTML=b.innerHTML;b.replaceWith(div)});
 document.querySelectorAll('.capital-lanes button').forEach(b=>{b.classList.add('capital-metric');const symbol=b.querySelector('.icon').outerHTML,value=b.querySelector('strong').textContent,label=b.querySelector('span').textContent;b.innerHTML=`<span class="capital-label">${symbol}${esc(label)}</span><strong>${esc(value)}</strong>`});
 document.querySelectorAll('.section-head h2').forEach(h=>{if(h.closest('[hidden]')||h.querySelector('svg,img'))return;const t=h.textContent;if(t==='Transaction history')return;const i=/transaction|capital|funding|financial|earnings/i.test(t)?'capital':/people/i.test(t)?'people':/purpose|story|company/i.test(t)?'dna':/innovation|product/i.test(t)?'box':'news';const headingIcons={'People':'team','Organization coverage':'team','GTM department growth':'capital','Newsroom':'news','Financials':'capital','Ecosystem':'link','Corporate hierarchy':'company','Company profile':'company','Products & innovation':'research','Purpose & positioning':'purpose','People & responsibility':'team','A company in context':'company'};const scoped=headingIcons[t]||i;h.insertAdjacentHTML('afterbegin',icon(scoped))});
 document.querySelectorAll('.funding-bars>div').forEach((row,i)=>{const record=snapshot.funding[i],raw=record.Investors,names=(Array.isArray(raw)?raw:String(raw||'').split(/[,;\n]+/)).map(n=>String(n).trim()).filter(n=>n&&n!=='—'),name=names.map(n=>({'exor':'Exor','artisan partners':'Artisan Partners'}[n.toLowerCase()]||n)).join(', ')||'Investor not disclosed',unknown=financialAmount(record.Amount)===null;row.dataset.fundingPoint=i;row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label',`${name}, ${record.Type}, ${record.Date}, ${unknown?'Amount undisclosed':record.Amount}${record['Down Round']==='Yes'?', Down round':''}. View transaction`);const label=row.querySelector('span');label.classList.add('funding-round-label');label.innerHTML=fundingInvestors(record)+`<span class="funding-round-copy"><b class="funding-investor-name">${esc(name)}</b><small>${esc(record.Date)} · ${esc(record.Type)}</small>${record['Down Round']==='Yes'?'<small class="funding-down-round">Down round</small>':''}</span>`;if(unknown){row.querySelector('.bar-track').innerHTML='';row.querySelector('.bar-track').classList.add('is-undisclosed');row.querySelector(':scope>strong').textContent='Undisclosed';}});
 document.querySelectorAll('.disclosure>summary,.profile-disclosure>summary,.funding-disclosure>summary').forEach(s=>!s.closest('[hidden]')&&!s.querySelector('svg')&&s.insertAdjacentHTML('afterbegin',icon(state.view==='dna'?(/story/i.test(s.textContent)?'history':/industr|profile/i.test(s.textContent)?'company':'collection'):/industr|profile/i.test(s.textContent)?'globe':/story/i.test(s.textContent)?'dna':'capital')));
 document.querySelectorAll('.growth small').forEach(s=>{if(s.textContent==='Source-reported horizons')s.textContent='Change over each period'});
 document.querySelectorAll('.profile-details h3').forEach(h=>{if(h.textContent==='Source description')h.textContent='About Philips'});
 refineList();
}
function refineList(){
 const root=document.querySelector('#list-results');if(!root)return;
 root.querySelectorAll('small').forEach(s=>{if(/source-supplied review text|related imagery/i.test(s.textContent))s.remove()});
 root.querySelectorAll('.tag').forEach(t=>{const text=t.textContent.toLowerCase();t.dataset.tone=/unverified|down round|applied/i.test(text)?'amber':/invest|fund|capital/i.test(text)?'blue':/affili|partner|topic/i.test(text)?'purple':/client|customer|product/i.test(text)?'teal':'neutral'});
 root.querySelectorAll('.industry-tags .tag').forEach((t,i)=>t.dataset.tone=['blue','purple','teal'][i%3]);

 if(state.view==='dna'&&state.tab==='Social profiles'){const domains={LinkedIn:'linkedin.com',X:'x.com',Facebook:'facebook.com',YouTube:'youtube.com'};root.querySelectorAll('tbody tr td:first-child').forEach(td=>{const domain=domains[td.textContent];if(domain&&!td.querySelector('img'))td.insertAdjacentHTML('afterbegin',`<img class="social-brand" src="https://www.google.com/s2/favicons?domain=${domain}&sz=64" alt="">`)});}
 root.querySelectorAll('.product-card>.textlink').forEach(b=>b.classList.add('product-action'));
 document.querySelectorAll('.industry-tags .tag').forEach((t,i)=>t.dataset.tone=['blue','purple','teal'][i%3]);
}
function refineDetail(){const root=document.querySelector('#detail-body');root.querySelectorAll('small').forEach(s=>{if(/related imagery|source-supplied review text|not independently|source-supplied/i.test(s.textContent))s.remove()});root.querySelectorAll('.tag').forEach(t=>t.dataset.tone=/applied|unverified/i.test(t.textContent)?'amber':'blue');root.querySelectorAll('.industry-tags .tag').forEach((t,i)=>t.dataset.tone=['blue','purple','teal'][i%3]);}

function publisherMark(record){
 const identity=document.createElement('span');identity.innerHTML=publisherIdentity(record);const image=identity.querySelector('img');
 const initials=String(record.publisher||'').split(/\s+/).filter(Boolean).map(s=>s[0]).slice(0,2).join('').toUpperCase()||'—';
 return `<span class="news-publisher-mark" aria-label="${esc(record.publisher||'Publisher')}"><span>${esc(initials)}</span>${image?`<img src="${esc(image.getAttribute('src'))}" alt="" onload="this.classList.add('loaded')" onerror="this.remove()">`:''}</span>`;
}
