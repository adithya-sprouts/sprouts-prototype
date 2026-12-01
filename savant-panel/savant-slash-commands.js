/* Local slash-command picker. Selection edits the draft; it does not run a skill. */
(() => {
  const host=document.querySelector('#input-component');
  const message=host?.querySelector('#input-message');
  if(!host||!message)return;
  const status=host.querySelector('#input-status');
  const artwork=typeof icons==='object'?icons:{};
  const announce=text=>{if(status)status.textContent=text;};
  const commands=()=>{
    const groups=window.SavantSkillCatalog?.groups?.()||(typeof sprouts!=='undefined'?sprouts:[]);
    return (Array.isArray(groups)?groups:[]).flatMap(group=>Array.isArray(group?.items)?group.items:[]).filter(item=>Array.isArray(item)&&item[3]==='skill'&&typeof item[1]==='string'&&item[1].trim()).map(([icon,name,description,kind,customSlug])=>({
      icon,name:name.trim(),description:String(description||''),slug:String(customSlug||name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))
    })).filter(command=>command.slug);
  };
  const menu=document.createElement('div');
  menu.className='input-slash-menu';menu.hidden=true;
  menu.innerHTML='<div class="input-slash-heading" id="input-slash-heading">Skills</div><div class="input-slash-list" id="input-slash-list" role="listbox" aria-labelledby="input-slash-heading"></div><p class="input-slash-empty" hidden>No matching commands</p>';
  host.append(menu);
  const list=menu.querySelector('.input-slash-list'),empty=menu.querySelector('.input-slash-empty');
  message.setAttribute('role','combobox');message.setAttribute('aria-autocomplete','list');
  message.setAttribute('aria-haspopup','listbox');message.setAttribute('aria-controls',list.id);message.setAttribute('aria-expanded','false');

  const mirror=document.createElement('div');
  mirror.className='input-caret-mirror';mirror.setAttribute('aria-hidden','true');document.body.append(mirror);
  let context=null,matches=[],active=0,dismissed=null,composing=false,frame=0,catalogKey='';
  function readContext(){
    if(composing||message.readOnly||message.disabled||host.hidden||host.closest('[inert]')||document.activeElement!==message||message.selectionStart!==message.selectionEnd)return null;
    const end=message.selectionStart,match=/(?:^|\s)\/([\p{L}\p{N}\p{M}_-]*)$/u.exec(message.value.slice(0,end));
    if(!match)return null;
    const suffix=/^[\p{L}\p{N}\p{M}_-]*/u.exec(message.value.slice(end))[0];
    return {start:end-match[1].length-1,end,replaceEnd:end+suffix.length,query:match[1].toLowerCase()};
  }
  const signature=value=>value?`${value.start}:${value.end}:${value.query}`:'';
  function close(dismiss=false){
    if(dismiss)dismissed=signature(context);
    cancelAnimationFrame(frame);frame=0;
    menu.hidden=true;message.setAttribute('aria-expanded','false');message.removeAttribute('aria-activedescendant');context=null;
  }
  function caretRect(){
    const style=getComputedStyle(message),rect=message.getBoundingClientRect();
    for(const prop of ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','wordSpacing','textIndent','textTransform','textAlign','direction','paddingTop','paddingRight','paddingBottom','paddingLeft','tabSize'])mirror.style[prop]=style[prop];
    mirror.style.width=message.clientWidth+'px';mirror.textContent=message.value.slice(0,context.end);
    const marker=document.createElement('span');marker.textContent='\u200b';mirror.append(marker);
    const markerRect=marker.getBoundingClientRect(),mirrorRect=mirror.getBoundingClientRect();
    const scale=rect.width/message.offsetWidth||1,height=(parseFloat(style.lineHeight)||20)*scale;
    return {left:rect.left+(markerRect.left-mirrorRect.left-message.scrollLeft)*scale,top:Math.max(rect.top,Math.min(rect.bottom-height,rect.top+(markerRect.top-mirrorRect.top-message.scrollTop)*scale)),height};
  }
  function position(){
    if(menu.hidden||!context)return;
    const caret=caretRect(),width=Math.min(296,innerWidth-24),below=innerHeight-caret.top-caret.height-20,above=caret.top-20;
    menu.style.width=width+'px';menu.style.maxHeight='none';list.style.maxHeight='none';
    const natural=menu.offsetHeight,down=below>=natural||below>=above,available=Math.max(60,down?below:above),height=Math.min(natural,available);
    menu.style.maxHeight=available+'px';list.style.maxHeight=Math.max(32,available-36)+'px';
    menu.style.left=Math.max(12,Math.min(caret.left,innerWidth-width-12))+'px';
    menu.style.top=Math.max(12,down?caret.top+caret.height+6:caret.top-6-height)+'px';
  }
  function setActive(index){
    active=index;
    const rows=[...list.children];
    rows.forEach((row,i)=>row.setAttribute('aria-selected',String(i===active)));
    if(rows[active]){
      message.setAttribute('aria-activedescendant',rows[active].id);
      // Scroll only the option list. scrollIntoView can move the conversation or
      // page while the user is choosing a skill from a caret-anchored popup.
      if(!menu.hidden){const option=rows[active].getBoundingClientRect(),viewport=list.getBoundingClientRect();if(option.top<viewport.top)list.scrollTop-=viewport.top-option.top;else if(option.bottom>viewport.bottom)list.scrollTop+=option.bottom-viewport.bottom;}
    }else message.removeAttribute('aria-activedescendant');
  }
  function choose(index){
    const command=matches[index],current=readContext();
    if(!command||!current)return;
    if(typeof window.SavantComposer?.stageSkill!=='function'){announce('Skills are not ready yet. Your draft is unchanged.');return;}
    const end=current.replaceEnd+(message.value[current.replaceEnd]===' '?1:0);
    message.setRangeText('',current.start,end,'end');
    window.SavantComposer?.stageSkill({name:command.name,slug:command.slug});
    close();dismissed=null;message.focus();message.dispatchEvent(new Event('input',{bubbles:true}));
    announce(command.name+' added to your draft. Send when ready.');
  }
  function render(){
    list.replaceChildren();empty.hidden=matches.length>0;
    matches.forEach((command,index)=>{
      const row=document.createElement('button');row.type='button';row.className='input-slash-option';row.tabIndex=-1;
      row.id='input-slash-option-'+index+'-'+command.slug;row.setAttribute('role','option');row.title=command.description;
      const glyph=document.createElement('span');glyph.className='input-slash-icon';glyph.setAttribute('aria-hidden','true');glyph.innerHTML=artwork[command.icon]||'';
      const label=document.createElement('span');label.textContent='/'+command.slug;
      row.append(glyph,label);row.addEventListener('pointerdown',event=>event.preventDefault());
      row.addEventListener('pointermove',()=>setActive(index));row.addEventListener('click',()=>choose(index));list.append(row);
    });
    setActive(active);
  }
  function sync(){
    const next=readContext(),key=signature(next);
    if(!next||key===dismissed){close();return;}
    if(dismissed!==key)dismissed=null;
    const changed=!context||context.query!==next.query||context.start!==next.start,inventory=commands(),nextCatalog=JSON.stringify(inventory),selected=matches[active]?.slug;context=next;
    if(changed||nextCatalog!==catalogKey){
      catalogKey=nextCatalog;matches=inventory.filter(command=>`${command.slug} ${command.name} ${command.description}`.toLowerCase().includes(context.query));active=changed?0:Math.max(0,matches.findIndex(command=>command.slug===selected));render();
    }
    menu.hidden=false;message.setAttribute('aria-expanded','true');position();setActive(active);
  }
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(sync);}
  message.addEventListener('input',sync);
  message.addEventListener('click',sync);
  message.addEventListener('blur',()=>close());
  message.addEventListener('compositionstart',()=>{composing=true;close();});
  message.addEventListener('compositionend',()=>{composing=false;sync();});
  message.addEventListener('keydown',event=>{
    if(menu.hidden||composing||event.isComposing||event.keyCode===229)return;
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close(true);}
    else if(event.key==='Tab')close(true);
    else if(['ArrowDown','ArrowUp'].includes(event.key)){
      event.preventDefault();event.stopImmediatePropagation();
      if(matches.length)setActive((active+(event.key==='ArrowDown'?1:-1)+matches.length)%matches.length);
    }else if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){close(true);}
    else if(event.key==='Enter'&&!event.shiftKey&&!event.altKey){
      event.preventDefault();event.stopImmediatePropagation();
      if(matches.length)choose(active);else announce('No matching commands. Keep typing or press Escape.');
    }
  },true);
  message.addEventListener('scroll',position);
  document.addEventListener('selectionchange',()=>{if(document.activeElement===message)schedule();});
  document.addEventListener('pointerdown',event=>{if(!menu.contains(event.target)&&event.target!==message)close();});
  window.addEventListener('resize',position);window.addEventListener('scroll',position,true);
  window.addEventListener('hashchange',()=>close());
  const closeForContext=()=>{dismissed=signature(readContext());close();};
  ['savant-composer-context','savant-dictation-start','savant-dictation-reset','savant-submit'].forEach(name=>host.addEventListener(name,closeForContext));
  document.addEventListener('savant-skill-created',()=>{if(!menu.hidden)sync();});
})();
