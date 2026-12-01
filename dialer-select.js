/* Dialer fields share the platform menu anatomy, including iframe and dialog fields. */
(function(host){
  'use strict';
  const scope='#dialer-manager,#dialer-settings,.ds-dialog,.ds-confirm,#studio,.bs-dialog,#partners-workspace,.ptn-dialog';
  const fields=new WeakMap(),documents=new WeakSet();
  let active=null,serial=0;
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const glyph=name=>ic(name,'ic sm');
  function optionAvatar(select,option){
    if(select.closest('#partners-workspace,.ptn-dialog')&&['assignPartner','requestPartner','reportPartner','accountPartner'].includes(select.dataset.ptnChange))return host.SproutsPartners?.renderCompanyLogoForId?.(option.value,true)||'';
    if(!select.matches('[data-dm-owner]'))return '';
    const person=host.SproutsDialerModel?.team.find(member=>member.id===option.value);
    return person?`<span class="dialer-select-avatar" style="background:${escape(person.color)}" aria-hidden="true">${escape(person.initials)}</span>`:'';
  }
  function close(restore=false){
    const current=active;if(!current)return;
    active=null;current.cleanup();current.pop.remove();
    current.trigger.setAttribute('aria-expanded','false');
    current.trigger.removeAttribute('aria-controls');
    if(restore&&current.trigger.isConnected)current.trigger.focus({preventScroll:true});
  }
  function labelFor(select){
    const label=select.closest('label')||select.labels?.[0];
    const labelled=(select.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>select.ownerDocument.getElementById(id)?.textContent.trim()).filter(Boolean).join(' ');
    return select.getAttribute('aria-label')||labelled||label?.querySelector(':scope>span')?.textContent.trim()||label?.textContent.trim()||'Choose an option';
  }
  function position(trigger,pop){
    const rect=trigger.getBoundingClientRect();let left=rect.left,top=rect.top,bottom=rect.bottom;
    let owner=trigger.ownerDocument.defaultView;
    while(owner!==host&&owner.frameElement){const frame=owner.frameElement.getBoundingClientRect();left+=frame.left;top+=frame.top;bottom+=frame.top;owner=owner.parent;}
    const width=Math.min(host.innerWidth-16,Math.max(rect.width,220));
    pop.style.width=width+'px';pop.style.maxHeight=Math.max(120,host.innerHeight-24)+'px';
    pop.style.left=Math.max(8,Math.min(left,host.innerWidth-width-8))+'px';
    const height=pop.offsetHeight;
    pop.style.top=Math.max(8,Math.min(bottom+6+height<=host.innerHeight-8?bottom+6:top-height-6,host.innerHeight-height-8))+'px';
  }
  function focusChoice(pop,choice){
    if(!choice)return;choice.focus({preventScroll:true});
    const list=pop.querySelector('[role=listbox]');
    if(choice.offsetTop<list.scrollTop)list.scrollTop=choice.offsetTop;
    else if(choice.offsetTop+choice.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=choice.offsetTop+choice.offsetHeight-list.clientHeight;
  }
  function restoreField(select,owner,name){
    if(!owner?.isConnected)return;
    const keys=Object.keys(select.dataset).filter(key=>key!=='dialerEnhanced');
    const replacement=[...owner.querySelectorAll('select')].find(next=>select.id?next.id===select.id:labelFor(next)===name&&keys.every(key=>next.dataset[key]===select.dataset[key]));
    if(replacement){enhance(replacement);fields.get(replacement)?.trigger.focus({preventScroll:true});}
  }
  function open(select,trigger,keyboard=false){
    if(active?.trigger===trigger){close(true);return;}
    close();host.closePop?.();
    const doc=host.document,source=select.ownerDocument;
    const dialog=trigger.closest('dialog[open]');
    // Keep modal menus in their modal owner; iframe fields use the host top layer.
    const container=dialog?.ownerDocument===doc?dialog:doc.body;
    const pop=doc.createElement('div');pop.className='pop pai-component-menu dialer-select-pop';pop.id='dialer-select-menu-'+(++serial);
    pop.setAttribute('popover','manual');pop.dataset.keyboard=String(keyboard);
    const name=trigger.getAttribute('aria-label')||labelFor(select);
    pop.innerHTML=`<div class="pop-head">${escape(name)}</div><div role="listbox" aria-label="${escape(name)}">${[...select.options].map((option,index)=>`<button type="button" class="pop-item ${option.selected?'on':''}" role="option" aria-selected="${option.selected}" data-choice="${index}" ${option.disabled||option.parentElement.disabled?'disabled':''}>${optionAvatar(select,option)}<span>${escape(option.textContent)}</span>${option.selected?glyph('check'):''}</button>`).join('')}</div>`;
    container.append(pop);pop.showPopover();position(trigger,pop);
    trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',pop.id);
    const choices=[...pop.querySelectorAll('[role=option]:not(:disabled)')];
    const outside=event=>{if(!pop.contains(event.target)&&!trigger.contains(event.target))close();};
    const scroll=event=>{if(!pop.contains(event.target))close();};
    const owner=select.closest('dialog')||select.closest('#dialer-manager,#dialer-settings,#studio,.bs-dialog,#partners-workspace,.ptn-dialog');
    const resize=()=>close();
    const sources=source===doc?[doc]:[doc,source];
    for(const d of sources){d.addEventListener('pointerdown',outside,true);d.addEventListener('scroll',scroll,true);}
    host.addEventListener('resize',resize);
    active={pop,trigger,select,cleanup(){for(const d of sources){d.removeEventListener('pointerdown',outside,true);d.removeEventListener('scroll',scroll,true);}host.removeEventListener('resize',resize);}};
    for(const choice of choices)choice.onclick=()=>{
      const next=Number(choice.dataset.choice);if(select.selectedIndex===next){close(true);return;}
      select.selectedIndex=next;fields.get(select)?.render();close();
      select.dispatchEvent(new source.defaultView.Event('change',{bubbles:true}));
      host.requestAnimationFrame(()=>restoreField(select,owner,name));
    };
    let typed='',typedAt=0;
    pop.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
      if(event.key==='Tab'){close(true);return;}
      pop.dataset.keyboard='true';
      const index=choices.indexOf(doc.activeElement);
      if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
        event.preventDefault();focusChoice(pop,choices[event.key==='Home'?0:event.key==='End'?choices.length-1:(index+(event.key==='ArrowDown'?1:choices.length-1))%choices.length]);
      }else if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&event.key!==' '){
        typed=Date.now()-typedAt>700?'':typed;typed+=event.key.toLowerCase();typedAt=Date.now();
        const next=[...choices.slice(index+1),...choices.slice(0,index+1)].find(option=>select.options[Number(option.dataset.choice)].textContent.trim().toLowerCase().startsWith(typed));
        if(next){event.preventDefault();focusChoice(pop,next);}
      }
    });
    focusChoice(pop,choices.find(choice=>choice.getAttribute('aria-selected')==='true')||choices[0]);
  }
  function enhance(select){
    if(!select.closest(scope))return;
    const existing=fields.get(select);if(existing){existing.render();return;}
    if(select.hidden)return;
    const doc=select.ownerDocument,name=labelFor(select),shell=doc.createElement('span'),trigger=doc.createElement('button');
    shell.className='cp-select-shell dialer-select-shell';
    select.before(shell);shell.append(select);select.hidden=true;select.dataset.dialerEnhanced='true';
    trigger.type='button';trigger.className='tool cp-select-trigger dialer-select-trigger';trigger.id='dialer-select-field-'+(++serial);
    trigger.setAttribute('aria-label',name);trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
    const render=()=>{trigger.disabled=select.disabled;trigger.innerHTML=`<span>${escape(select.selectedOptions[0]?.textContent||'Choose an option')}</span>${glyph('chevD')}`;};
    fields.set(select,{trigger,render});render();shell.append(trigger);
    const label=select.closest('label');if(label&&!label.htmlFor)label.htmlFor=trigger.id;
    if(select.closest('#partners-workspace,.ptn-dialog'))for(const fieldLabel of [...(select.labels||[])])fieldLabel.htmlFor=trigger.id;
    trigger.onclick=event=>{event.preventDefault();if(!trigger.disabled)open(select,trigger,event.detail===0);};
    trigger.onkeydown=event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();if(!trigger.disabled)open(select,trigger,true);}};
    select.addEventListener('change',render);
  }
  function enhanceIn(root){
    if(root.matches?.('select'))enhance(root);
    root.querySelectorAll?.('select').forEach(enhance);
  }
  function observe(doc){
    if(documents.has(doc))return;documents.add(doc);enhanceIn(doc);
    const observer=new host.MutationObserver(records=>{
      if(active&&(!active.trigger.isConnected||!active.select.isConnected))close();
      for(const record of records){
        const select=record.target.closest?.('select');if(select)enhance(select);
        for(const node of record.addedNodes)if(node.nodeType===1)enhanceIn(node);
      }
    });
    observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
    doc.defaultView.addEventListener('pagehide',()=>{observer.disconnect();if(active?.select.ownerDocument===doc)close();},{once:true});
  }
  host.SproutsDialerSelect={enhanceIn,observe,close};observe(host.document);
})(window);
