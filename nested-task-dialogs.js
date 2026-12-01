/* Keep existing field nodes, validation and save handlers in the shared GS dialog. */
(() => {
  let closeFocused = null;
  const closeBefore = closePaperAIOverlay;
  closePaperAIOverlay = function (...args) {
    if (closeFocused) { const close = closeFocused; closeFocused = null; close(); }
    return closeBefore(...args);
  };
  function migrate(title, description, origin) {
    const host = document.getElementById('overlays');
    const panel = host.querySelector('[role="dialog"]');
    if (!panel) return;
    const body = panel.querySelector('.mo-body,.pai-drawer-body');
    const footer = panel.querySelector('.mo-foot,.pai-drawer-foot');
    if (!body || !footer) return;
    body.className = 'nested-task-body';
    footer.className = 'nested-task-footer';
    if(title==='Create signal'||title==='Add to network'){
      const primary=footer.querySelector('.primary');
      if(primary){primary.disabled=true;primary.removeAttribute('onclick');}
      const limit=document.createElement('p');limit.className='nested-inline-note';
      limit.textContent=title==='Create signal'?'Signal creation and live tracking are not connected in this preview.':'File import is not connected in this preview. No connections will be uploaded.';
      body.append(limit);
      body.querySelectorAll('input,textarea').forEach(field=>field.required=true);
    }
    host.replaceChildren();
    closeFocused = SproutsSegments.focusedDialog({title, description, bodyNode:body, footerNode:footer, returnFocus:origin,
      onClose:() => { closeFocused = null; }});
  }
  const modalBefore = paiOpenModal;
  paiOpenModal = function (options) {
    const origin = document.activeElement;
    const result = modalBefore(options);
    if (['Add company contact','Create signal','Add to network'].includes(options.title)) {
      queueMicrotask(() => migrate(options.title, 'Philips · '+(options.subtitle || 'Browser-local, unverified contact'), origin));
    }
    return result;
  };
  const drawerBefore = paiOpenDrawer;
  paiOpenDrawer = function (options) {
    const origin = document.activeElement, result = drawerBefore(options);
    if (options.title === 'Add opportunity') migrate(options.title, options.subtitle+' · Saved locally', origin);
    return result;
  };

  // Field controls already save locally. Keep the list open and focus stable after each edit.
  let fieldDialog = null, fieldOrigin = null;
  function closeFields() {
    fieldDialog?.close(); fieldDialog?.remove(); fieldDialog = null;
    const target=fieldOrigin?.isConnected?fieldOrigin:document.querySelector('.pai-crm-field-settings');
    requestAnimationFrame(()=>requestAnimationFrame(()=>target?.isConnected&&target.focus({preventScroll:true})));
  }
  function fieldRows(focusLabel, direction) {
    const prefs = PAPER_AI.crmFieldPreferences;
    const scroll = fieldDialog.querySelector('.nested-fields-body')?.scrollTop || 0;
    fieldDialog.innerHTML = `<header><div><h2>CRM fields</h2><p>Philips · Display settings save on this device as you change them.</p></div><button class="btn ghost sm" data-fields-close aria-label="Close field settings">${ic('x','ic sm')}</button></header><div class="nested-fields-body"><p>Choose visible fields and use the arrows to reorder. Keep at least one field visible.</p>${prefs.order.map((label,index)=>`<div class="pai-customize-row" data-field="${esc(label)}"><button class="pai-customize-check-row" role="checkbox" aria-checked="${!prefs.hidden.includes(label)}" data-field-toggle><span class="pai-customize-check ${prefs.hidden.includes(label)?'':'on'}">${prefs.hidden.includes(label)?'':ic('check','ic xs')}</span><span>${esc(label)}</span></button><button data-field-move="-1" aria-label="Move ${esc(label)} up" ${index===0?'disabled':''}>↑</button><button data-field-move="1" aria-label="Move ${esc(label)} down" ${index===prefs.order.length-1?'disabled':''}>↓</button></div>`).join('')}</div><footer><span role="status">Saved locally</span><button class="btn primary sm" data-fields-close>Done</button></footer>`;
    fieldDialog.querySelector('.nested-fields-body').scrollTop = scroll;
    if(focusLabel){
      let persisted=false;try{const saved=JSON.parse(localStorage.getItem('sprouts-pai-opportunity-crm-fields-v1'));persisted=JSON.stringify(saved?.order)===JSON.stringify(prefs.order)&&JSON.stringify(saved?.hidden)===JSON.stringify(prefs.hidden);}catch{}
      const status=fieldDialog.querySelector('[role="status"]');
      status.textContent=persisted?'Saved locally':'Applied for this session; local saving is unavailable.';
    }
    if(focusLabel){const row=[...fieldDialog.querySelectorAll('[data-field]')].find(r=>r.dataset.field===focusLabel);(row?.querySelector(direction?`[data-field-move="${direction}"]:not(:disabled)`:'[data-field-toggle]')||row?.querySelector('[data-field-toggle]'))?.focus({preventScroll:true});}
  }
  paiCrmFieldSettings = function (event) {
    if(fieldDialog)return;
    closePop();fieldOrigin=event?.currentTarget||document.activeElement;
    fieldDialog=document.createElement('dialog');fieldDialog.className='nested-fields-drawer';fieldDialog.setAttribute('aria-label','Configure visible CRM fields');document.body.append(fieldDialog);
    fieldDialog.addEventListener('cancel',e=>{e.preventDefault();closeFields();});
    fieldDialog.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(button?.hasAttribute('data-fields-close'))return closeFields();
      const row=button?.closest('[data-field]');if(!row)return;
      if(button.hasAttribute('data-field-toggle')){paiCrmFieldToggle(row.dataset.field);fieldRows(row.dataset.field);}
      else if(button.hasAttribute('data-field-move')){const direction=Number(button.dataset.fieldMove);paiCrmFieldMove(row.dataset.field,direction);fieldRows(row.dataset.field,direction);}
    });
    fieldRows();fieldDialog.showModal();
  };
})();
