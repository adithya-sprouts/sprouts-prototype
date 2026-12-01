/* Personal overview layout only; account data remains read-only. */
(() => {
  const fields=[
    ['founded','Founded','1891'],['stage','Stage','Post-IPO debt'],
    ['headquarters','Headquarters','Amsterdam'],['founder','Founder listed','Gerard Philips'],
    ['website','Website','philips.com','https://www.philips.com/'],
    ['linkedin','LinkedIn','Philips on LinkedIn','https://www.linkedin.com/company/philips/'],
    ['business','Business models','B2B, B2C, SaaS'],['address','Address','Amsterdam, North Holland, Netherlands'],
    ['status','Operating status','Active'],['listing','Listing status','Public'],
    ['stock','Stock label','PHG'],['entity','Legal entity','Public company'],
    ['language','Language','English'],['employees','Reported employees','92,993']
  ];
  const defaults=fields.slice(0,4).map(f=>f[0]);
  const normalize=value=>Array.isArray(value)?[...new Set(value.filter(id=>fields.some(f=>f[0]===id)))]:[...defaults];
  const move=(list,id,index)=>{const result=list.filter(x=>x!==id);result.splice(Math.max(0,Math.min(index,result.length)),0,id);return result;};
  if(typeof module!=='undefined'&&module.exports){module.exports={normalize,move,defaults};return;}
  // Reuse the Integration settings Central Icons and icon-button geometry.
  const fieldIcons={"grip": "<svg viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\" data-central-source=\"figma:CoUmfvn412vzCHe3L5KNul/6225:51344\"><path d=\"M10 5C10 5.55228 9.55228 6 9 6C8.44772 6 8 5.55228 8 5C8 4.44772 8.44772 4 9 4C9.55228 4 10 4.44772 10 5Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M10 19C10 19.5523 9.55228 20 9 20C8.44772 20 8 19.5523 8 19C8 18.4477 8.44772 18 9 18C9.55228 18 10 18.4477 10 19Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M16 19C16 19.5523 15.5523 20 15 20C14.4477 20 14 19.5523 14 19C14 18.4477 14.4477 18 15 18C15.5523 18 16 18.4477 16 19Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M16 5C16 5.55228 15.5523 6 15 6C14.4477 6 14 5.55228 14 5C14 4.44772 14.4477 4 15 4C15.5523 4 16 4.44772 16 5Z\" stroke=\"currentColor\" stroke-width=\"2\"/></svg>", "chevD": "<svg viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\" data-central-source=\"figma:CoUmfvn412vzCHe3L5KNul/13416:26387\"><path d=\"M6 9.5L12 15.5L18 9.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "eye": "<svg viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\" data-central-source=\"figma:CoUmfvn412vzCHe3L5KNul/6910:63704\"><path d=\"M2 12.0001C6.82745 2.66672 17.1725 2.66661 22 11.9999C17.1725 21.3333 6.82745 21.3334 2 12.0001Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "eyeOff": "<svg viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\" data-central-source=\"figma:CoUmfvn412vzCHe3L5KNul/6910:63765\"><path d=\"M10.7424 5.08581C14.9366 4.51215 19.3191 6.81687 22 12C21.4904 12.9851 20.9195 13.8662 20.3 14.6434\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M3.70711 2.29289C3.31658 1.90237 2.68342 1.90237 2.29289 2.29289C1.90237 2.68342 1.90237 3.31658 2.29289 3.70711L3.70711 2.29289ZM20.2929 21.7071C20.6834 22.0976 21.3166 22.0976 21.7071 21.7071C22.0976 21.3166 22.0976 20.6834 21.7071 20.2929L20.2929 21.7071ZM2.29289 3.70711L20.2929 21.7071L21.7071 20.2929L3.70711 2.29289L2.29289 3.70711Z\" fill=\"currentColor\"/>\n<path d=\"M10.3327 10.8948C10.6385 10.4349 10.5136 9.81418 10.0537 9.50839C9.59377 9.20261 8.97305 9.32755 8.66727 9.78745L10.3327 10.8948ZM14.2126 15.3328C14.6725 15.027 14.7974 14.4063 14.4916 13.9463C14.1858 13.4864 13.5651 13.3615 13.1052 13.6673L14.2126 15.3328ZM12 14C10.8954 14 10 13.1046 10 12H8C8 14.2092 9.79086 16 12 16V14ZM10 12C10 11.5897 10.1225 11.211 10.3327 10.8948L8.66727 9.78745C8.24565 10.4216 8 11.1836 8 12H10ZM13.1052 13.6673C12.789 13.8775 12.4103 14 12 14V16C12.8164 16 13.5785 15.7544 14.2126 15.3328L13.1052 13.6673Z\" fill=\"currentColor\"/>\n<path d=\"M6.12816 7C4.54597 8.16112 3.12355 9.8278 2 12.0001C5.4666 18.7023 11.7785 20.5916 16.8492 17.6681\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "chevU": "<svg viewBox=\"0 0 24 24\" fill=\"none\" aria-hidden=\"true\" data-central-source=\"figma:CoUmfvn412vzCHe3L5KNul/13416:26387\"><g transform=\"rotate(180 12 12)\"><path d=\"M6 9.5L12 15.5L18 9.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"};
  const key='sprouts:overview-fields:philips:v1';
  let saved;try{saved=normalize(JSON.parse(localStorage.getItem(key)));}catch(_){saved=[...defaults];}
  let draft=[],dialog,returnFocus;
  const label=id=>fields.find(f=>f[0]===id)[1];
  function paintGrid(grid){
    grid.replaceChildren(...saved.map(id=>{const f=fields.find(f=>f[0]===id),box=document.createElement('div'),small=document.createElement('small'),value=document.createElement(f[3]?'a':'strong');small.textContent=f[1];value.textContent=f[2];if(f[3]){value.href=f[3];value.target='_blank';value.rel='noopener noreferrer';value.append(' ↗');}box.append(small,value);return box;}));
    grid.hidden=!saved.length;
  }
  function decorate(){
    if(window.accountSurface?.restricted)return;
    const purpose=document.querySelector('#view.company-workspace .purpose');if(!purpose||purpose.querySelector('[data-edit-overview]'))return;
    const grid=purpose.querySelector('.fact-grid');if(!grid)return;
    paintGrid(grid);
    const button=document.createElement('button');button.type='button';button.className='overview-edit';button.dataset.editOverview='';button.textContent='Edit fields';button.addEventListener('click',()=>open(button));purpose.querySelector('.section-head').append(button);
  }
  function announce(text){const status=dialog.querySelector('.overview-reorder-status');status.textContent=text;}
  function moveField(id,index,action='grip'){
    if(index<0||index>=draft.length||draft.indexOf(id)===index)return;
    draft=move(draft,id,index);renderRows(id,action);announce(label(id)+' moved to position '+(index+1)+' of '+draft.length+'.');
  }
  function renderRows(focusId,action){
    const before=new Map([...dialog.querySelectorAll('[data-field]')].map(row=>[row.dataset.field,row.getBoundingClientRect().top]));
    const shown=dialog.querySelector('[data-shown]'),hidden=dialog.querySelector('[data-hidden]');shown.replaceChildren();hidden.replaceChildren();
    const row=(id,visible,index)=>{
      const el=document.createElement('div');el.className='overview-field-row';el.dataset.field=id;
      if(visible){const grip=document.createElement('button');grip.type='button';grip.draggable=false;grip.setAttribute('aria-grabbed','false');grip.className='overview-grip overview-icon-button';grip.innerHTML=fieldIcons.grip;grip.setAttribute('aria-label','Reorder '+label(id));grip.title='Drag to reorder · Alt + ↑/↓';grip.onkeydown=e=>{if(e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();moveField(id,index+(e.key==='ArrowUp'?-1:1),'grip');}};grip.dataset.action='grip';el.append(grip);}
      const name=document.createElement('span');name.className='overview-field-name';name.textContent=label(id);el.append(name);
      const actions=document.createElement('div');actions.className='overview-field-actions';el.append(actions);
      const add=(icon,kind,aria,disabled,fn)=>{const b=document.createElement('button');b.type='button';b.className='overview-icon-button';b.innerHTML=fieldIcons[icon];b.title=aria;b.dataset.action=kind;b.setAttribute('aria-label',aria);b.disabled=disabled;b.onclick=fn;actions.append(b);};
      if(visible){add('chevU','up','Move '+label(id)+' up',index===0,()=>{moveField(id,index-1,'up');});add('chevD','down','Move '+label(id)+' down',index===draft.length-1,()=>{moveField(id,index+1,'down');});}
      add(visible?'eye':'eyeOff','visibility',(visible?'Hide ':'Show ')+label(id),false,()=>{draft=visible?draft.filter(x=>x!==id):[...draft,id];renderRows(id,'visibility');});
      return el;
    };
    draft.forEach((id,i)=>shown.append(row(id,true,i)));fields.filter(f=>!draft.includes(f[0])).forEach(f=>hidden.append(row(f[0],false)));
    if(!draft.length)shown.textContent='No fields shown. Use an eye icon below to add fields.';
    if(draft.length===fields.length)hidden.textContent='All fields are shown.';
    if(focusId){
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      dialog.querySelectorAll('[data-field]').forEach(row=>{const delta=before.get(row.dataset.field)-row.getBoundingClientRect().top;if(delta&&!reduced)row.animate([{transform:'translateY('+delta+'px)'},{transform:'translateY(0)'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'});});
      const moved=dialog.querySelector(`[data-field="${focusId}"]`);moved?.classList.add('overview-moved');setTimeout(()=>moved?.classList.remove('overview-moved'),760);
    }
    if(focusId){const r=dialog.querySelector(`[data-field="${focusId}"]`);const b=r?.querySelector(`[data-action="${action}"]`);(b&&!b.disabled?b:r?.querySelector('[data-action="visibility"]'))?.focus({preventScroll:true});}
  }
  function open(button){
    returnFocus=button;draft=[...saved];
    if(!dialog){dialog=document.createElement('dialog');dialog.className='overview-fields-dialog';dialog.setAttribute('aria-labelledby','overview-fields-title');dialog.innerHTML='<header><h2 id="overview-fields-title">Edit overview fields</h2><p>Drag to reorder or use the arrows. Choose which fields to show.</p></header><p class="overview-reorder-status" role="status" aria-live="polite">Fields appear in this order.</p><div class="overview-fields-scroll"><h3>Shown</h3><div data-shown></div><h3>Hidden</h3><div data-hidden></div></div><p class="overview-save-error" role="alert" hidden></p><footer><button type="button" class="btn ghost sm" data-cancel>Cancel</button><button type="button" class="btn primary sm" data-save>Save</button></footer>';document.body.append(dialog);
      dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
      dialog.addEventListener('close',()=>returnFocus?.focus());
      dialog.querySelector('[data-save]').onclick=()=>{
        try{localStorage.setItem(key,JSON.stringify(draft));}catch(_){const error=dialog.querySelector('.overview-save-error');error.hidden=false;error.textContent='Could not save your choices in this browser. Please try again.';return;}
        saved=[...draft];document.querySelectorAll('#view.company-workspace .purpose .fact-grid').forEach(paintGrid);dialog.close();
      };
    }
    dialog.querySelector('.overview-save-error').hidden=true;announce('Fields appear in this order.');renderRows();dialog.showModal();dialog.querySelector('[data-cancel]').focus();
  }
  document.addEventListener('pointerdown',e=>{
    const handle=e.target.closest?.('.overview-grip'),source=handle?.closest('[data-field]');
    if(!source||e.button!==0||!dialog?.contains(source))return;
    e.preventDefault();handle.focus({preventScroll:true});handle.setPointerCapture(e.pointerId);
    const id=source.dataset.field,list=source.parentElement,scroller=source.closest('.overview-fields-scroll');
    let target=null,before=true,active=false,preview=null,frame=0,last={clientX:e.clientX,clientY:e.clientY};
    source.classList.add('overview-held');
    const clearTarget=()=>{target?.classList.remove('overview-drop-before','overview-drop-after');target=null;};
    const update=()=>{
      clearTarget();const hit=document.elementFromPoint(last.clientX,last.clientY)?.closest('[data-field]');
      if(!hit||hit.parentElement!==list||hit===source)return;
      target=hit;const rect=hit.getBoundingClientRect();before=last.clientY<rect.top+rect.height/2;
      hit.classList.add(before?'overview-drop-before':'overview-drop-after');announce('Move '+label(id)+(before?' before ':' after ')+label(hit.dataset.field)+'.');
    };
    const start=()=>{
      if(active||!source.isConnected)return;active=true;
      source.classList.add('overview-dragging');handle.setAttribute('aria-grabbed','true');document.documentElement.classList.add('overview-drag-active');
      preview=document.createElement('div');preview.className='overview-drag-preview';preview.setAttribute('aria-hidden','true');
      preview.innerHTML=fieldIcons.grip+'<span></span>';preview.querySelector('span').textContent=label(id);dialog.appendChild(preview);
      preview.style.transform='translate3d('+(last.clientX+12)+'px,'+(last.clientY-20)+'px,0)';
      announce('Picked up '+label(id)+'. Drag to a new position. Escape cancels.');
    };
    const scroll=()=>{
      if(!source.isConnected){cancel();return;}
      if(scroller){const r=scroller.getBoundingClientRect(),edge=40;
        if(last.clientX>=r.left&&last.clientX<=r.right&&last.clientY>=r.top&&last.clientY<=r.bottom){
          const speed=last.clientY>r.bottom-edge?Math.ceil(10*(last.clientY-r.bottom+edge)/edge):last.clientY<r.top+edge?-Math.ceil(10*(r.top+edge-last.clientY)/edge):0;
          if(speed){scroller.scrollTop+=speed;update();}
        }
      }frame=requestAnimationFrame(scroll);
    };
    const hold=setTimeout(()=>{start();frame=requestAnimationFrame(scroll);},180);
    const move=p=>{
      if(p.pointerId!==e.pointerId)return;last={clientX:p.clientX,clientY:p.clientY};
      if(!active&&Math.hypot(p.clientX-e.clientX,p.clientY-e.clientY)<8)return;
      clearTimeout(hold);start();if(!frame)frame=requestAnimationFrame(scroll);
      preview.style.transform='translate3d('+(p.clientX+12)+'px,'+(p.clientY-20)+'px,0)';update();
    };
    const cleanup=()=>{
      clearTimeout(hold);cancelAnimationFrame(frame);clearTarget();preview?.remove();source.classList.remove('overview-held','overview-dragging');handle.setAttribute('aria-grabbed','false');document.documentElement.classList.remove('overview-drag-active');
      handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',cancel);handle.removeEventListener('lostpointercapture',cancel);document.removeEventListener('keydown',key);window.removeEventListener('blur',cancel);
      if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);
    };
    const cancel=()=>{cleanup();if(active)announce('Reorder cancelled.');};
    const end=p=>{
      if(p.pointerId!==e.pointerId)return;p.preventDefault();last={clientX:p.clientX,clientY:p.clientY};if(active)update();
      const items=draft.filter(x=>x!==id),at=target?items.indexOf(target.dataset.field)+(before?0:1):-1;
      cleanup();if(active&&at>=0)moveField(id,at);else if(active)announce('Order unchanged.');
    };
    const key=p=>{if(p.key==='Escape'){p.preventDefault();cancel();}};
    handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',cancel);handle.addEventListener('lostpointercapture',cancel);document.addEventListener('keydown',key);window.addEventListener('blur',cancel);
  });
  new MutationObserver(decorate).observe(document.getElementById('view'),{childList:true,subtree:true});decorate();
})();
