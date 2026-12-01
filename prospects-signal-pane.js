/* Prospects signal results. Keeps ColumnStudio's stored values and column settings. */
(() => {
  if (!window.ColumnStudio) return;
  const baseCell = ColumnStudio.cell;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const glyph = (name, size='sm') => ic(name, `ic ${size}`);
  const relatedIcon = () => '<svg class="ic xs lucide lucide-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-icon-library="lucide" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
  const signalColumn = column => S.module === 'prospects' && column?.mode === 'ai' && (column.studio === 'CC-01' || column.signalCheckpoint || column.recipe === 'signals');
  const clean = value => String(value ?? '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
  const status = value => value === '' || value === null || value === undefined ? 'empty' : /^(?:no signal found|not found|no sample evidence)/i.test(value) ? 'notfound' : /^(?:researching|checking)/i.test(value) ? 'checking' : /^(?:research failed|failed)/i.test(value) ? 'failed' : 'found';
  const lead = value => clean(value).split(/\n|(?<=[.!?])\s+/)[0].replace(/^[-•]\s*/, '');
  const format = column => column.format || (column.type === 'Yes/No' ? 'Yes/No' : column.type === 'Number' ? 'Number' : column.type === 'Date' ? 'Date' : 'Paragraph');
  const shownValue = (column,value) => format(column)==='Date'&&/^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? new Date(value+'T00:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}) : value;
  const signalTitle = column => String(column.name || '').replace(/\s*·\s*(?:Paragraph|Long text|Bullets?|Bullet points|Yes\s*\/\s*No|Number|Date|Custom(?: format| \(Beta\))?|Related|No (?:signal found|result)|Checking|Failed)\s*$/i, '');
  function sampleValue(column,row) {
    const name=row.name || 'This account', industry=row.industry || 'its market';
    const topic=`${column.name || ''} ${column.prompt || column.question || ''}`.toLowerCase();
    const finding=/compet|losing ground|market.share|pressure/.test(topic)
      ? `${name} may face stronger competition in ${industry} as buyers compare pricing, product capabilities, and implementation support. This could lengthen sales cycles and put pressure on new customer wins.`
      : /expan|new office|new market|geograph|relocat/.test(topic)
      ? `${name} is exploring opportunities to grow its presence in ${industry}. New markets could broaden its customer base, while local partnerships and delivery capacity will shape the pace of expansion.`
      : /leadership|appointment|hiring|executive/.test(topic)
      ? `${name} is reviewing leadership and hiring priorities across ${industry}. Changes to the team could influence budget ownership, operating plans, and the timing of new initiatives.`
      : `${name} has a potential signal related to ${column.name || 'this topic'} in ${industry}. Review the research question and run a check for a current result.`;
    const type=format(column);
    if(type==='Yes/No')return 'Yes';
    if(type==='Number')return '3';
    if(type==='Date')return 'Oct 20, 2026';
    if(type==='Bullet points')return finding.split(/(?<=\.)\s+/).filter(Boolean).map(line=>`• ${line}`).join('\n');
    if(type==='Custom format'||type==='Custom (Beta)')return `Account: ${name}\nIndustry: ${industry}\nFinding: ${finding}`;
    return finding;
  }
  function displayResult(column,row) {
    if(previewChecks.has(`${column.key}:${row.id}`))return {value:'Researching',sample:false};
    const saved=column.values?.[row.id];
    if (saved !== undefined && saved !== null) return {value:saved,sample:false};
    return {value:sampleValue(column,row),sample:true};
  }
  let active = null;
  let removed = null;
  const previewChecks=new Map();

  function cell(column, row) {
    if (!signalColumn(column)) return baseCell(column, row);
    const {value,sample} = displayResult(column,row);
    const state = status(value);
    const type=format(column), count=clean(value).split('\n').filter(Boolean).length;
    const label = state === 'found' ? (type === 'Bullet points' ? column.summary?.[row.id] || clean(value).split('\n').filter(Boolean)[0].replace(/^[•\-*]\s*/, '') : type === 'Custom format' ? column.summary?.[row.id] || lead(value) : type === 'Number'&&column.unit ? `${shownValue(column,value)} ${column.unit}` : lead(shownValue(column,value))) : state === 'notfound' ? 'No signal found' : state === 'checking' ? 'Researching' : state === 'failed' ? 'Failed' : 'Not checked';
    const preview=previewChecks.get(`${column.key}:${row.id}`);
    const secondary = preview ? `${preview.choice.replace(/^./,letter=>letter.toUpperCase())} research · ${preview.choice==='standard'?'Past 6 months':'Past 12 months'}` : column.subtext?.[row.id] || (state === 'found' ? type === 'Bullet points' ? `${count} points` : column.summary?.[row.id] || '' : state === 'notfound' ? 'Past 6 months · Lite' : state === 'checking' ? 'Standard research' : state === 'failed' ? 'Showing previous answer' : '');
    const confidence=column.confidence?.[row.id], relation=column.relation?.[row.id];
    const quality=confidence && state==='found' ? `<span class="ps-cell-quality ${relation==='Related'?'is-related':''}">${relation==='Related'?'Related':'Direct'}</span>` : '';
    return `<td data-cs-cell="${column.key}:${row.id}" class="ps-signal-td" onclick="event.stopPropagation()"><button type="button" class="ps-signal-cell ps-state-${state}" data-ps-signal="${column.key}:${row.id}" onclick="event.stopPropagation();ProspectSignals.open('${column.key}',${row.id},this)" aria-label="Open ${escape(column.name)} for ${escape(row.name)}"><span class="ps-signal-cell-main">${state!=='found'?`<span class="ps-signal-state-mark" aria-hidden="true">${glyph(state === 'checking' ? 'refresh' : state === 'failed' ? 'warning' : 'search', 'xs')}</span>`:''}<span class="ps-signal-text"><strong>${escape(label)}</strong>${secondary?`<small>${escape(secondary)}</small>`:''}</span></span><span class="ps-signal-cell-end">${quality}${glyph('chevR','xs')}</span></button></td>`;
  }
  ColumnStudio.cell = cell;

  function rowFor(column, id) {
    const rows = ColumnStudio.scopeRows({module:'prospects', entity:column.entity || 'accounts'});
    const record = rows.find(row => String(row.id) === String(id)) || {id, name:'Account'};
    const account = column.entity === 'contacts' ? acctById?.(record.acct) : acctById?.(Number(id));
    return {...record, domain:account?.domain || '', industry:account?.industry || '', logo:record.logo || account?.logo || ''};
  }
  function entriesFor(column) {
    const cells = [...document.querySelectorAll('#pgrid tbody [data-ps-signal]')];
    return cells.map(button => button.dataset.psSignal.split(':')).filter(([key]) => key === column.key).map(([,id]) => id);
  }
  function researchMeta(column) {
    const model = column.model || 'Sprouts Research';
    return [column.window || 'Past 6 months', column.region || 'Global', model, format(column)];
  }
  function answerMarkup(column, row, value) {
    const type = format(column);
    const lines = clean(value).split('\n').map(line => line.trim()).filter(Boolean);
    if (type === 'Bullet points' || lines.every(line => /^[•\-*]\s/.test(line))) {
      return `<ul class="ps-answer-list">${lines.map(line => `<li><span class="ps-answer-dot" aria-hidden="true"></span><span>${escape(line.replace(/^[•\-*]\s*/, ''))}</span></li>`).join('')}</ul>`;
    }
    if (type === 'Custom format' || type === 'Custom (Beta)') {
      return `<div class="ps-answer-fields">${lines.map(line => {const cut = line.indexOf(':');return cut > 0 ? `<div><span>${escape(line.slice(0,cut))}</span><strong>${escape(line.slice(cut+1).trim())}</strong></div>` : `<p>${escape(line)}</p>`;}).join('')}</div>`;
    }
    const isShort = ['Yes/No','Number','Date'].includes(type);
    return isShort ? `<div class="ps-answer-value">${escape(clean(value))}</div>` : `<p class="ps-answer-prose">${escape(clean(value))}</p>`;
  }
  function evidenceMarkup(column, id) {
    const evidence = column.evidence?.[id] || column.sources?.[id] || [];
    if (!Array.isArray(evidence) || !evidence.length) return '';
    return `<details class="ps-evidence"><summary><span class="ps-evidence-trigger">${glyph('sources','xs')}<strong>Evidence</strong><small>${evidence.length} ${evidence.length === 1 ? 'source' : 'sources'}</small></span><span class="ps-evidence-action"><span class="ps-evidence-show">View sources</span><span class="ps-evidence-hide">Hide sources</span>${glyph('chevD','xs')}</span></summary><div class="ps-evidence-list">${evidence.map((source,index) => {
      const title = typeof source === 'string' ? source : source.title || source.name || 'Source';
      const meta = typeof source === 'string' ? '' : [source.domain,source.date].filter(Boolean).join(' · ');
      const quote = typeof source === 'string' ? '' : source.quote;
      const href = typeof source === 'string' ? '' : /^https:\/\//i.test(source.url || '') ? source.url : '';
      return `<article class="ps-source"><span class="ps-source-number">${index+1}</span><div><strong>${href ? `<a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(title)} ${glyph('external','xs')}</a>` : escape(title)}</strong>${meta ? `<small>${escape(meta)}</small>` : ''}${quote ? `<blockquote>${escape(quote)}</blockquote>` : ''}</div></article>`;
    }).join('')}</div></details>`;
  }
  const choiceCredits=choice=>choice==='lite'?1:choice==='advanced'?3:2;
  const choiceCost=choice=>`${choiceCredits(choice)} ${choiceCredits(choice)===1?'credit':'credits'}`;
  function researchChoices(){
    const selected=active?.researchChoice||'standard';
    const options=[['lite','Past 12 months, Lite',1],['standard','Past 6 months, Standard',2],['advanced','Past 12 months, Advanced',3]];
    return `<section class="ps-research-options"><div class="ps-research-title"><strong>Try a wider search</strong><details class="ps-research-help"><summary>What’s the difference?</summary><p>Lite checks a wider date range. Standard reads more sources. Advanced combines deeper research with a longer range.</p></details></div><div class="ps-research-list">${options.map(([value,label,credits])=>`<label class="ps-research-option"><input type="radio" name="ps-research" value="${value}" ${selected===value?'checked':''}><span>${label}${value==='standard'?'<em>Suggested</em>':''}</span><small>${credits} ${credits===1?'credit':'credits'}</small></label>`).join('')}</div></section>`;
  }
  function previousMarkup(column,row,expanded=false){
    const previous=column.previous?.[row.id];if(!previous)return '';
    const source=(column.evidence?.[row.id]||column.sources?.[row.id]||[])[0];
    const confidence=column.confidence?.[row.id],relation=column.relation?.[row.id]||'Direct';
    return `<section class="ps-previous"><div class="ps-previous-heading"><span class="ps-previous-icon">${glyph('clock','xs')}</span><div><strong>Previous answer</strong><small>Checked ${escape(column.checked?.[row.id]||'earlier')}</small></div></div><p>${escape(previous)}</p>${confidence?`<div class="ps-previous-quality"><span>${relation==='Related'?relatedIcon():glyph('check','xs')} ${escape(relation)} evidence</span></div>`:''}${expanded&&source?`<details class="ps-previous-source"><summary><span>${glyph('sources','xs')}<strong>${escape(source.title||'Saved source')}</strong></span>${glyph('chevD','xs')}</summary><div>${[source.domain,source.date].filter(Boolean).length?`<small>${escape([source.domain,source.date].filter(Boolean).join(' · '))}</small>`:''}${source.quote?`<blockquote>${escape(source.quote)}</blockquote>`:''}<button type="button" data-ps-action="find-source">Find another source ${glyph('chevR','xs')}</button></div></details>`:''}</section>`;
  }
  function resultMarkup(column, row, value, sample=false) {
    const state = status(value);
    const question = column.prompt || column.question || '';
    const meta = researchMeta(column);
    const saved = column.updatedAt ? new Date(column.updatedAt) : null;
    const date = column.checked?.[row.id] || (saved && !Number.isNaN(saved.valueOf()) ? saved.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}) : '');
    const questionBlock = question ? `<section class="ps-question"><div class="ps-question-copy"><div class="ps-question-label">Research question</div><p>${escape(question)}</p></div></section>` : '';
    let content = '', evidence = '';
    if (state === 'found') {
      const type=format(column), leading=lead(shownValue(column,value)), confidence=column.confidence?.[row.id], relation=column.relation?.[row.id]||'Direct';
      const paragraph=clean(value).slice(leading.length).trim();
      const heading=type==='Bullet points'||type==='Custom format'||type==='Custom (Beta)'?(column.summary?.[row.id]||column.name):type==='Number'&&column.unit?`${leading} ${column.unit}`:leading;
      const answer=type==='Paragraph'||type==='Long text'?(paragraph?`<p class="ps-answer-prose">${escape(paragraph)}</p>`:''):type==='Bullet points'||type==='Custom format'||type==='Custom (Beta)'?answerMarkup(column,row,value):'';
      const detail=column.body?.[row.id];
      const body=answer+(detail?`<p class="ps-answer-detail">${escape(detail)}</p>`:'');
      const provenance=confidence?`<span class="ps-answer-provenance ${relation==='Related'?'is-related':''}">${relation==='Related'?relatedIcon():glyph('check','xs')}${escape(relation)} evidence</span>`:`<span class="ps-answer-provenance">${glyph('check','xs')}Result</span>`;
      content=`<div class="ps-finding">${questionBlock}<section class="ps-answer"><div class="ps-answer-top"><div><span>Answer</span><h2>${escape(heading)}</h2></div><button type="button" class="ps-edit-result" data-ps-action="edit" aria-label="Edit result" title="Edit result">${glyph('edit','xs')}</button></div>${body?`<div class="ps-answer-content">${body}</div>`:''}<div class="ps-answer-meta"><span class="ps-answer-verification">${provenance}</span>${date?`<span>Checked ${escape(date)}</span>`:''}</div></section></div>`;
      evidence=evidenceMarkup(column,row.id);
    }
    else if (state === 'notfound') content = `<section class="ps-state-panel ps-notfound"><div class="ps-state-lead"><span class="ps-state-icon">${glyph('search')}</span><h2>No signal found for ${escape(row.name)}</h2></div><p>${escape(column.stateBody?.[row.id]||'No matching source was found in the selected research window. Try a wider search or a deeper model for more context.')}</p><div class="ps-state-meta"><span>0 sources</span><span>${escape(meta[0])}</span><span>${escape(meta[2])}</span><span>Checked ${escape(date)}</span></div></section>`;
    else if (state === 'checking') content = `<section class="ps-state-panel ps-checking"><div class="ps-state-lead"><span class="ps-state-icon ps-spinning">${glyph('refresh')}</span><h2>Checking ${escape(row.name)} again</h2></div><p>${escape(active?.startedHere?'You can close this drawer or move to another account. The table shows the current research status.':column.stateBody?.[row.id]||'The result will appear in this column when research finishes. You can close this drawer and continue working.')}</p><div class="ps-state-meta"><span class="ps-state-status">${glyph('refresh','xs')} Researching</span><span>${escape((active?.researchChoice||'standard').replace(/^./,letter=>letter.toUpperCase()))} research</span><span>${escape(active?.startedHere&&active.researchChoice!=='standard'?'Past 12 months':meta[0])}</span><span>${escape(meta[1])}</span></div><ol class="ps-progress-list"><li class="done"><span>${glyph('check','xs')}</span>Searched news and the web</li><li class="current"><span>${glyph('refresh','xs')}</span>Reading 3 sources</li><li><span>${glyph('edit','xs')}</span>Writing the answer</li></ol></section>`;
    else if (state === 'failed') content = `<section class="ps-state-panel ps-failed"><div class="ps-state-lead"><span class="ps-state-icon">${glyph('warning')}</span><h2>The check didn’t finish</h2></div><p>${escape(column.stateBody?.[row.id]||'The saved result is unchanged. Try again when research is available.')}</p><div class="ps-state-meta"><span class="ps-state-status">${glyph('warning','xs')} Failed</span><span>Standard research</span><span>2 minutes ago</span></div></section>`;
    else content = `<section class="ps-state-panel"><span class="ps-state-icon">${glyph('search')}</span><h2>No research yet</h2><p>Run this signal for ${escape(row.name)} to fill the column.</p><button type="button" class="ps-empty-edit" data-ps-action="edit">Enter value manually</button></section>`;
    const signalHeading=`<div class="ps-pane-subhead"><div class="ps-signal-heading"><span class="ps-signal-heading-icon" aria-hidden="true">${glyph('pulse','xs')}</span><div><small>Signal</small><strong>${escape(signalTitle(column))}</strong></div></div></div>`;
    const stateSupplement=state==='notfound'?researchChoices():state==='checking'||state==='failed'?previousMarkup(column,row,state==='failed'):'';
    return `<section class="ps-signal-entity" aria-label="${escape(signalTitle(column))}">${signalHeading}${state==='found'?content:questionBlock}</section>${state==='found'?'':content}${stateSupplement}${evidence}${state==='checking'||state==='failed'?'':`<details class="ps-search-details" ${state==='notfound'?'open':''}><summary><span>${glyph('search','xs')} What we searched</span><span>${escape(meta[0])} · ${escape(meta[1])} ${glyph('chevD','xs')}</span></summary><dl>${[['Time range',meta[0]],['Location',meta[1]],['Research',meta[2]],['Format',meta[3]]].map(([key,text])=>`<div><dt>${key}</dt><dd>${escape(text)}</dd></div>`).join('')}</dl></details>`}`;
  }
  function render() {
    if (!active) return;
    const {column,id} = active, row = rowFor(column,id), result = displayResult(column,row), value = active.phase || result.value, sample = result.sample, entries = entriesFor(column), at = entries.indexOf(String(id)), state=status(value);
    const root = document.getElementById('psSignalOverlay');
    const removeButton=`<button type="button" class="btn ghost sm ps-remove" data-ps-action="remove" ${sample ? 'disabled' : ''}>${glyph('trash','xs')} Remove from this signal</button>`;
    const footer=state==='checking'?`<footer class="ps-pane-footer"><button type="button" class="btn ghost sm" data-ps-action="cancel-check">Cancel check</button></footer>`:state==='notfound'?`<footer class="ps-pane-footer">${removeButton}<button type="button" class="btn primary sm ps-research-submit" data-ps-action="check">Search again · ${choiceCost(active.researchChoice)}</button></footer>`:state==='failed'?`<footer class="ps-pane-footer">${removeButton}<button type="button" class="btn primary sm" data-ps-action="check">Try again · 2 credits</button></footer>`:`<footer class="ps-pane-footer">${removeButton}<button type="button" class="btn primary sm" data-ps-action="check">${glyph('refresh','xs')} ${sample?'Check signal':'Check again'}</button></footer>`;
    const title=signalTitle(column);
    const logo=row.logo?`<img src="${escape(row.logo)}" alt="" onerror="this.remove();this.parentElement.classList.remove('has-logo')">`:'';
    root.innerHTML = `<div class="ps-overlay-scrim" data-ps-action="close"></div><aside class="ps-pane" role="dialog" aria-modal="true" aria-label="${escape(title)} for ${escape(row.name)}"><header class="ps-pane-header"><div class="ps-account-avatar${logo?' has-logo':''}" aria-hidden="true">${logo}<span>${escape(row.name.charAt(0))}</span></div><div class="ps-pane-identity"><strong>${escape(row.name)}</strong>${row.domain ? `<span>${escape(row.domain)}</span>` : ''}</div><span class="ps-pane-count">${at >= 0 ? `${at+1} of ${entries.length}` : ''}</span><div class="ps-pane-nav"><button type="button" class="ps-icon-button" data-ps-action="previous" aria-label="Previous account (K)" ${at <= 0 ? 'disabled' : ''}>${glyph('chevU')}</button><button type="button" class="ps-icon-button" data-ps-action="next" aria-label="Next account (J)" ${at < 0 || at >= entries.length-1 ? 'disabled' : ''}>${glyph('chevD')}</button><button type="button" class="ps-icon-button" data-ps-action="close" aria-label="Close signal drawer">${glyph('x')}</button></div></header><div class="ps-pane-body">${resultMarkup(column,row,value,sample)}</div>${footer}</aside>`;
    root.querySelector('[data-ps-action="close"]:not(.ps-overlay-scrim)')?.focus({preventScroll:true});
  }
  function open(key,id,trigger) {
    const column = ColumnStudio.columns.find(item => item.key === key);
    if (!column || !signalColumn(column)) return;
    close(false);
    const preview=previewChecks.get(`${column.key}:${id}`);
    active = {column,id:String(id),trigger:trigger || document.activeElement,researchChoice:preview?.choice||'standard',phase:null,startedHere:!!preview};
    const root = document.createElement('div');root.id='psSignalOverlay';root.className='ps-signal-overlay';document.body.append(root);
    document.getElementById('app')?.setAttribute('inert','');
    render();
  }
  function close(restore=true) {
    if (!active) return;
    const trigger=active.trigger;
    document.getElementById('psSignalOverlay')?.remove();
    document.getElementById('app')?.removeAttribute('inert');
    active=null;
    if (restore) trigger?.isConnected && trigger.focus({preventScroll:true});
  }
  function move(delta) {
    if (!active) return;
    const entries=entriesFor(active.column), index=entries.indexOf(active.id), next=entries[index+delta];
    if (!next) return;
    active.id=next;
    const preview=previewChecks.get(`${active.column.key}:${next}`);
    active.phase=null;active.startedHere=!!preview;active.researchChoice=preview?.choice||'standard';
    render();
  }
  function check() {
    if (!active) return;
    const current=status(active.phase||displayResult(active.column,rowFor(active.column,active.id)).value);
    if(current==='notfound'||current==='failed'){
      const key=`${active.column.key}:${active.id}`;
      previewChecks.set(key,{choice:active.researchChoice,previous:active.column.values?.[active.id]});
      active.phase='Researching';active.startedHere=true;renderPTable();render();return;
    }
    const {column,id} = active, trigger=active.trigger;
    close(false);
    const control = document.querySelector(`[data-cs-cell="${column.key}:${id}"] .ps-signal-cell`) || trigger;
    ColumnStudio.enrich(column.key,Number(id),control);
  }
  function cancelCheck(){
    if(!active)return;
    const {column,id}=active;
    const key=`${column.key}:${id}`;
    if(previewChecks.has(key)){previewChecks.delete(key);active.phase=null;active.startedHere=false;renderPTable();render();return;}
    if(status(column.values?.[id])!=='checking')return;
    column.values[id]=column.previous?.[id]||'No signal found';
    ColumnStudio.persist();renderPTable();render();toast('Check canceled. Previous answer restored.');
  }
  function edit() {
    if (!active) return;
    const {column,id}=active,trigger=active.trigger;
    close(false);
    const control=document.querySelector(`[data-cs-cell="${column.key}:${id}"] .ps-signal-cell`) || trigger;
    ColumnStudio.edit(column.key,Number(id),control);
  }
  function remove() {
    if (!active) return;
    const {column,id} = active;
    const value=column.values[id];
    if (!value) return;
    const pane=document.querySelector('#psSignalOverlay .ps-pane');
    pane.querySelectorAll(':scope > header,:scope > .ps-pane-body,:scope > .ps-pane-footer').forEach(node=>node.inert=true);
    pane.insertAdjacentHTML('beforeend',`<div class="ps-confirm-backdrop"><div class="ps-confirm" role="alertdialog" aria-modal="true" aria-labelledby="psConfirmTitle" aria-describedby="psConfirmBody"><div class="ps-confirm-head"><span class="ps-confirm-icon">${glyph('trash')}</span><div><h2 id="psConfirmTitle">Remove signal result?</h2><p id="psConfirmBody">${escape(rowFor(column,id).name)} will be cleared from “${escape(signalTitle(column))}”. You can undo this after removal.</p></div></div><div class="ps-confirm-actions"><button type="button" class="btn ghost sm" data-ps-action="cancel-remove">Cancel</button><button type="button" class="btn primary sm" data-ps-action="confirm-remove">Remove result</button></div></div></div>`);
    pane.querySelector('[data-ps-action="cancel-remove"]')?.focus();
  }
  function cancelRemove() {
    document.querySelector('.ps-confirm-backdrop')?.remove();
    document.querySelectorAll('#psSignalOverlay .ps-pane > [inert]').forEach(node=>node.inert=false);
    document.querySelector('[data-ps-action="remove"]')?.focus();
  }
  function confirmRemove() {
    if (!active) return;
    const {column,id}=active,value=column.values[id];
    if (value === undefined || value === '') return;
    removed={key:column.key,id,value};
    column.values[id]='';ColumnStudio.persist();
    renderPTable();render();
    toast('Signal result removed.',{label:'Undo',fn:'ProspectSignals.undo()'});
  }
  function undo() {if(!removed)return;restore(removed.key,removed.id,removed.value);removed=null;}
  function restore(key,id,value) {
    const column=ColumnStudio.columns.find(item=>item.key===key);if(!column)return;
    column.values[id]=value;ColumnStudio.persist();renderPTable();if(active?.column===column&&active.id===String(id))render();
  }
  document.addEventListener('click', event => {
    const cell=event.target.closest('[data-ps-signal]');
    if (cell) {event.stopPropagation();const [key,id]=cell.dataset.psSignal.split(':');open(key,id,cell);return;}
    if (!active)return;
    const action=event.target.closest('[data-ps-action]')?.dataset.psAction;
    if (action==='close')close();else if(action==='previous')move(-1);else if(action==='next')move(1);else if(action==='check'||action==='find-source')check();else if(action==='cancel-check')cancelCheck();else if(action==='edit')edit();else if(action==='remove')remove();else if(action==='cancel-remove')cancelRemove();else if(action==='confirm-remove')confirmRemove();
  });
  document.addEventListener('change',event=>{
    if(!active||!event.target.matches('input[name="ps-research"]'))return;
    active.researchChoice=event.target.value;
    const button=document.querySelector('#psSignalOverlay .ps-research-submit');
    if(button)button.textContent=`Search again · ${choiceCost(active.researchChoice)}`;
  });
  document.addEventListener('keydown', event => {
    if (!active) return;
    const evidenceSummary=event.target.closest?.('.ps-evidence summary');
    if (evidenceSummary && (event.key==='Enter'||event.key===' ')){
      event.preventDefault();
      evidenceSummary.parentElement.open=!evidenceSummary.parentElement.open;
      return;
    }
    if (event.key==='Escape'){event.preventDefault();if(document.querySelector('.ps-confirm-backdrop'))cancelRemove();else close();return;}
    if (event.key==='Tab'){
      const scope=document.querySelector('.ps-confirm') || document.querySelector('#psSignalOverlay');
      const items=[...scope.querySelectorAll('button:not(:disabled),a,summary')].filter(item=>item.getClientRects().length);
      if (items.length && event.shiftKey && document.activeElement===items[0]){event.preventDefault();items.at(-1).focus();}
      else if(items.length && !event.shiftKey && document.activeElement===items.at(-1)){event.preventDefault();items[0].focus();}
      return;
    }
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||''))return;
    if (event.key.toLowerCase()==='j'){event.preventDefault();move(1);}
    if (event.key.toLowerCase()==='k'){event.preventDefault();move(-1);}
  });
  window.ProspectSignals={open,close,restore,undo,status};
})();
