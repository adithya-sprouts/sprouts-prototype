/* Shared S-04 controls use the live Global Search anatomy and Add to Segment spacing. */
window.S04UI=(()=>{
  let returnTo=null,returnLabel='',onDismiss=null,focusVersion=0;
  const E=esc,I=ic;
  function close(){
    const version=++focusVersion,app=document.getElementById('app');if(app)app.inert=false;
    closePop();closeModal();const dismiss=onDismiss;onDismiss=null;dismiss?.();
    requestAnimationFrame(()=>{if(version!==focusVersion||document.querySelector('.s04-modal:not(.sm-exiting)'))return;
      (returnTo?.isConnected?returnTo:[...document.querySelectorAll('#content button,.nv-user')].find(x=>(x.getAttribute('aria-label')||x.textContent.trim())===returnLabel)||document.querySelector('#content button')||document.querySelector('.nv-user'))?.focus({preventScroll:true});
    });
  }
  function modal({title,copy='',icon='settings',leading='',body,footer,wide=false,dismiss=null,connector=false,viewKey=title,frame=''}){
    const existing=document.querySelector('.s04-modal:not(.sm-exiting)'),version=++focusVersion;
    if(!existing){returnTo=document.activeElement;returnLabel=returnTo?.getAttribute('aria-label')||returnTo?.textContent.trim()||'';}
    const active=document.activeElement,oldView=existing?.dataset.cnView,card=existing?.querySelector('.card'),before=card?{height:card.offsetHeight,width:card.offsetWidth}:null;
    closePop();onDismiss=dismiss;if(connector){const app=document.getElementById('app');if(app)app.inert=true;}
    const markup=`<div class="modal s04-modal ${connector?'cn-dialog':''} ${wide?'s04-wide':''}" data-cn-view="${E(viewKey)}" data-cn-frame="${E(frame)}"><div class="scrim" style="position:fixed" onclick="S04UI.close()"></div><section class="card" role="dialog" aria-modal="true" aria-labelledby="s04-title"><header class="mo-head"><div class="s04-modal-heading">${leading||`<span class="ag-colored-glyph ag-glyph-discovery">${I(icon,'ic')}</span>`}<div><h3 id="s04-title">${E(title)}</h3>${copy?`<p class="mo-lead">${E(copy)}</p>`:''}</div></div><button class="tool s04-close" aria-label="Close dialog" onclick="S04UI.close()">${I('x','ic sm')}</button></header><div class="mo-body">${body}</div><footer class="mo-foot">${footer||'<span class="sp"></span><button class="btn ghost sm" onclick="S04UI.close()">Cancel</button>'}</footer></section></div>`;
    if(existing){
      const template=document.createElement('template');template.innerHTML=markup;const next=template.content.firstElementChild;
      existing.className=next.className;existing.dataset.cnView=viewKey;existing.dataset.cnFrame=frame;
      if(connector&&window.ConnectorMotion){
        ConnectorMotion.update(existing,next.innerHTML);
        ConnectorMotion.resize(existing.querySelector('.card'),before);
        if(oldView!==viewKey){existing.querySelector('.mo-body').scrollTop=0;ConnectorMotion.reveal(existing.querySelector('.cn-wizard-content,.cn-mapping')||existing.querySelector('.mo-body'));}
      }else for(const part of ['.mo-head','.mo-body','.mo-foot'])existing.querySelector(part).innerHTML=next.querySelector(part).innerHTML;
    }else document.getElementById('overlays').innerHTML=markup;
    requestAnimationFrame(()=>{
      if(version!==focusVersion)return;
      const dialog=document.querySelector('.s04-modal:not(.sm-exiting)');if(!dialog)return;
      if(existing&&connector){
        // Never move focus to the first input for a local choice or menu update.
        if(active?.isConnected&&dialog.contains(active))return;
        if(document.querySelector('#popRoot .pop:not(.sm-exiting) .s04-options'))return;
        if(oldView===viewKey){
          const id=active?.id,label=active?.getAttribute?.('aria-label');
          const replacement=[...dialog.querySelectorAll('button,input,textarea')].find(node=>id&&node.id===id||label&&node.getAttribute('aria-label')===label);
          (replacement||dialog.querySelector('.cn-condition-list button,.cn-value-pairs button,.s04-close'))?.focus({preventScroll:true});
          return;
        }
        dialog.querySelector('.s04-close')?.focus({preventScroll:true});
      }else (dialog.querySelector('input:not([readonly]):not([disabled]),textarea')||dialog.querySelector('.s04-close'))?.focus({preventScroll:true});
    });
  }
  function field(key,label,value='',options={}){return `<label class="field"><span class="lbl">${E(label)}${options.required?' <span class="s04-required">*</span>':''}</span>${options.multi?`<textarea name="${key}" ${options.placeholder?`placeholder="${E(options.placeholder)}"`:""} ${options.required?'required':''}>${E(value)}</textarea>`:`<input name="${key}" value="${E(value)}" ${options.readonly?'readonly aria-readonly="true"':''} ${options.required?'required':''} ${options.type?`type="${options.type}"`:''} ${options.placeholder?`placeholder="${E(options.placeholder)}"`:''}>`}${options.help?`<span class="hint">${E(options.help)}</span>`:''}<span class="s04-field-error" data-error="${key}" role="alert"></span></label>`;}
  function select(key,label,value,action,compact=false){return `<div class="field ${compact?'s04-compact-field':''}"><span class="lbl" id="${key}-label">${E(label)}</span><button type="button" id="${key}" class="${compact?'btn ghost sm s04-select-compact':'s04-select'}" aria-labelledby="${key}-label ${key}-value" aria-haspopup="menu" onclick="${E(action)}"><span id="${key}-value">${E(value)}</span>${I('chevD','ic xs')}</button></div>`;}
  function focusOption(root,target){
    if(!target||!root.isConnected||root.closest('.sm-exiting'))return;
    target.focus({preventScroll:true});
    const list=target.closest('.s04-options');if(!list)return;
    const r=target.getBoundingClientRect(),bounds=list.getBoundingClientRect();
    if(r.top<bounds.top)list.scrollTop-=bounds.top-r.top;
    else if(r.bottom>bounds.bottom)list.scrollTop+=r.bottom-bounds.bottom;
  }
  function menu(event,options,selected,callback,search=false,icons={},optionDetails={}){
    const trigger=event.currentTarget,connectorMenu=!!trigger?.closest?.('.cn-v2,.cn-dialog');
    const connectorScope=connectorMenu?trigger.closest('.cn-dialog,.cn-detail-panel'):null;
    event.stopPropagation();
    const items=options.map((value,index)=>{
      const detail=Object.hasOwn(optionDetails,value)?optionDetails[value]:null;
      const description=detail?.description;
      const label=description
        ?`<span class="s04-option-copy"><span>${E(value)}</span><small>${E(description)}</small></span>`
        :`<span>${E(value)}</span>`;
      return `<button class="pop-item ${value===selected?'on':''}" role="menuitemradio" aria-checked="${value===selected}" ${detail?.disabled?'aria-disabled="true"':''} data-s04-option="${E([value,description].filter(Boolean).join(' ').toLowerCase())}" data-s04-index="${index}"><span class="s04-option-label">${icons[value]||''}${label}</span><span class="rt">${value===selected?I('check','ic sm'):''}</span></button>`;
    }).join('');
    popover(trigger,`${search?`<label class="pop-search">${I('search','ic sm')}<input aria-label="Search options" placeholder="Search" oninput="S04UI.filterMenu(this.value)"></label>`:''}<div class="s04-options ${connectorMenu?'cn-s04-options':''}" role="menu">${items}</div><p class="s04-menu-empty" hidden>No matches</p>`,Math.max(connectorMenu?190:240,Math.min(connectorMenu?320:360,trigger.offsetWidth)));
    const root=document.querySelector('#popRoot .pop:not(.sm-exiting) .s04-options')?.parentElement;if(!root)return;
    root.querySelectorAll('[data-s04-index]').forEach(button=>button.addEventListener('click',()=>{
      if(button.getAttribute('aria-disabled')==='true')return;
      closePop();callback(options[Number(button.dataset.s04Index)]);
      requestAnimationFrame(()=>{
        const fresh=trigger.id&&(connectorScope
          ? connectorScope.querySelector('#'+CSS.escape(trigger.id))
          : document.getElementById(trigger.id));
        const target=fresh||trigger;
        if(target.isConnected&&!target.closest('[inert]')&&!document.querySelector('#popRoot .pop:not(.sm-exiting)'))target.focus({preventScroll:true});
      });
    }));
    root.addEventListener('keydown',e=>{const list=[...root.querySelectorAll('.pop-item')].filter(x=>!x.hidden),at=list.indexOf(document.activeElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();focusOption(root,list[e.key==='Home'?0:e.key==='End'?list.length-1:(at+(e.key==='ArrowDown'?1:-1)+list.length)%list.length]);}if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePop();trigger.focus({preventScroll:true});}});
    requestAnimationFrame(()=>focusOption(root,root.querySelector(search?'input':'.on')||root.querySelector('.pop-item')));
  }
  function filterMenu(value){let count=0;document.querySelectorAll('[data-s04-option]').forEach(x=>{x.hidden=!x.dataset.s04Option.includes(value.toLowerCase());if(!x.hidden)count++;});const empty=document.querySelector('.s04-menu-empty');if(empty)empty.hidden=count>0;}
  document.addEventListener('keydown',e=>{const dialog=document.querySelector('.s04-modal:not(.sm-exiting) [role="dialog"]');if(!dialog||document.querySelector('#popRoot .pop:not(.sm-exiting) .s04-options'))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(dialog.querySelector('#profileCropCanvas'))window.SproutsProfile?.cancelCrop();else close();}if(e.key==='Tab'){const list=[...dialog.querySelectorAll('button,input,textarea,a[href],canvas[tabindex="0"]')].filter(x=>!x.disabled&&x.getClientRects().length);if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list.at(-1)?.focus({preventScroll:true});}else if(!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();list[0]?.focus({preventScroll:true});}}},true);
  const check=(label,on,action,help='',leading='')=>`<button class="s04-check-row" type="button" role="checkbox" aria-checked="${on}" onclick="${E(action)}"><span class="cbox ${on?'on':''}" aria-hidden="true">${on?I('check','ic xs'):''}</span>${leading}<span><strong>${E(label)}</strong>${help?`<small>${E(help)}</small>`:''}</span></button>`;
  return {modal,close,field,select,menu,filterMenu,check};
})();
