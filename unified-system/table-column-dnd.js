/* Shared column reordering for every standard V2 data table.
 * Complex spanning rows stay intact; selection and action columns remain pinned.
 */
(()=>{
  const STORAGE_PREFIX='sprouts-table-column-order-v1:';
  const initialized=new WeakMap();
  // Widths deliberately live only in memory. Re-rendering a table in this tab
  // retains the choice, while a new browser session starts from the defaults.
  const sessionWidths=new Map();
  const tablePreferences=new Map();
  let scheduled=false;

  const slug=value=>String(value||'column').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'column';
  const hash=value=>{let result=2166136261;for(let i=0;i<value.length;i++){result^=value.charCodeAt(i);result=Math.imul(result,16777619)}return(result>>>0).toString(36)};
  const directCells=row=>[...row.children].filter(cell=>cell.matches('th,td'));
  const headRow=table=>{
    const rows=[...(table.tHead?.rows||[])];
    if(rows.length!==1)return null;
    const row=rows[0],cells=directCells(row);
    return cells.length>1&&cells.every(cell=>(cell.colSpan||1)===1&&(cell.rowSpan||1)===1)?row:null;
  };
  const labelOf=cell=>{
    const copy=cell.cloneNode(true);
    copy.querySelectorAll('.sx-column-grip,.table-column-grip,.sx-column-menu-trigger,.sx-sort-direction,.sortarr,[aria-hidden="true"],.sx-sr,.sr-only').forEach(node=>node.remove());
    return copy.textContent.replace(/\s+/g,' ').replace(/[↑↓↕▲▼]\s*$/,'').trim();
  };
  const isPinned=(cell,label,index,total)=>{
    const hiddenLabel=cell.querySelector('.sx-sr,.sr-only')?.textContent?.replace(/\s+/g,' ').trim()||'';
    return cell.matches('.col-check,.col-company,.sx-select-cell,[data-column-dnd-fixed],[data-pinned]')||!!cell.querySelector('input[type="checkbox"],[role="checkbox"]')||!label||/^(actions?|select|details?)$/i.test(label)||/^(actions?|select|details?)$/i.test(hiddenLabel)||(index===total-1&&/^(more|menu)$/i.test(label));
  };
  const tableIdentity=(table,signature)=>{
    const owner=table.id||table.dataset.columnDndKey||table.closest('[id]')?.id||table.closest('main,section,article,[class]')?.classList?.[0]||'table';
    return `${slug(owner)}:${hash(signature)}`;
  };
  const load=key=>{try{const value=JSON.parse(localStorage.getItem(STORAGE_PREFIX+key)||'null');return Array.isArray(value)?value:null}catch(_){return null}};
  const save=(key,value)=>{try{localStorage.setItem(STORAGE_PREFIX+key,JSON.stringify(value))}catch(_){}}
  const orderMatches=(a,b)=>a.length===b.length&&a.every((key,index)=>key===b[index]);
  const validOrder=(order,keys)=>order&&order.length===keys.length&&keys.every(key=>order.includes(key));

  const liveRegion=()=>{
    let region=document.getElementById('table-column-dnd-status');
    if(region)return region;
    region=document.createElement('span');
    region.id='table-column-dnd-status';
    region.className='sx-visually-hidden';
    region.setAttribute('role','status');
    region.setAttribute('aria-live','polite');
    document.body.appendChild(region);
    return region;
  };

  function assignRowKeys(state){
    const rows=[...state.table.rows];
    rows.forEach(row=>{
      const cells=directCells(row);
      if(cells.length!==state.originalOrder.length||cells.some(cell=>(cell.colSpan||1)!==1))return;
      cells.forEach((cell,index)=>{if(!cell.dataset.tableColumnKey)cell.dataset.tableColumnKey=state.originalOrder[index]});
    });
    const cols=[...(state.table.querySelector(':scope > colgroup')?.children||[])];
    if(cols.length===state.originalOrder.length)cols.forEach((col,index)=>{if(!col.dataset.tableColumnKey)col.dataset.tableColumnKey=state.originalOrder[index]});
  }

  function applyOrder(state,order){
    assignRowKeys(state);
    [...state.table.rows].forEach(row=>{
      const cells=directCells(row);
      if(cells.length!==state.originalOrder.length||cells.some(cell=>(cell.colSpan||1)!==1))return;
      const byKey=new Map(cells.map(cell=>[cell.dataset.tableColumnKey,cell]));
      if(order.every(key=>byKey.has(key))&&!orderMatches(cells.map(cell=>cell.dataset.tableColumnKey),order))order.forEach(key=>row.appendChild(byKey.get(key)));
    });
    const group=state.table.querySelector(':scope > colgroup');
    if(group){const cols=[...group.children],byKey=new Map(cols.map(col=>[col.dataset.tableColumnKey,col]));if(order.every(key=>byKey.has(key))&&!orderMatches(cols.map(col=>col.dataset.tableColumnKey),order))order.forEach(key=>group.appendChild(byKey.get(key)))}
    state.order=[...order];
  }

  function animateDrop(state,key){
    const cells=[...state.table.querySelectorAll(`[data-table-column-key="${CSS.escape(key)}"]`)];
    cells.forEach(cell=>cell.classList.remove('sx-column-dropped'));
    const header=cells.find(cell=>cell.tagName==='TH');
    if(!header)return;
    void header.offsetWidth;
    cells.forEach(cell=>cell.classList.add('sx-column-dropped'));
    const clear=()=>cells.forEach(cell=>cell.classList.remove('sx-column-dropped'));
    header.addEventListener('animationend',clear,{once:true});
    setTimeout(clear,760);
  }

  function commit(state,key,targetKey,before){
    if(!targetKey||key===targetKey)return;
    const next=state.order.filter(item=>item!==key);
    let target=next.indexOf(targetKey);
    if(target<0)return;
    if(!before)target+=1;
    next.splice(target,0,key);
    if(orderMatches(next,state.order))return;
    applyOrder(state,next);save(state.storageKey,next);animateDrop(state,key);
    const label=state.labels.get(key)||'Column';
    const position=next.filter(item=>state.movable.has(item)).indexOf(key)+1;
    liveRegion().textContent=`${label} moved to column ${position}.`;
  }

  function makeGrip(state,cell,key){
    if(state.table.dataset.columnReorder==='off')return;
    if(cell.querySelector('.table-column-grip'))return;
    const label=state.labels.get(key)||'column';
    const grip=document.createElement('button');
    grip.type='button';grip.className='sx-column-grip table-column-grip';
    grip.setAttribute('aria-label',`Reorder ${label} column`);
    grip.setAttribute('aria-grabbed','false');
    grip.title=`Drag to reorder ${label} · Alt + arrow keys also work`;
    grip.innerHTML=icon('list',state,'ic xs',true);
    cell.insertBefore(grip,cell.firstChild);

    grip.addEventListener('keydown',event=>{
      if(!event.altKey||!['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();
      const movable=state.order.filter(item=>state.movable.has(item));
      const current=movable.indexOf(key),next=current+(event.key==='ArrowLeft'?-1:1);
      if(next<0||next>=movable.length)return;
      commit(state,key,movable[next],event.key==='ArrowLeft');
      requestAnimationFrame(()=>state.table.querySelector(`th[data-table-column-key="${CSS.escape(key)}"] .table-column-grip`)?.focus());
    });

    grip.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      event.preventDefault();event.stopPropagation();
      const source=grip.closest('th'),rect=source.getBoundingClientRect();
      let target=null,before=true,moved=false,scrollFrame=0,lastPointer=null;
      let scroller=state.table.parentElement;
      while(scroller&&!(scroller.scrollWidth>scroller.clientWidth&&/auto|scroll/.test(getComputedStyle(scroller).overflowX)))scroller=scroller.parentElement;
      const preview=document.createElement('div');
      preview.className='sx-column-drag-preview table-column-drag-preview';
      preview.setAttribute('aria-hidden','true');
      preview.style.width=`${Math.max(120,Math.min(260,rect.width))}px`;
      preview.innerHTML=`<span class="table-column-drag-preview-icon">${icon('list',state,'ic xs',true)}</span><span class="table-column-drag-preview-label"></span>`;
      preview.querySelector('.table-column-drag-preview-label').textContent=label;
      preview.style.display='none';
      document.body.appendChild(preview);
      const offsetX=Math.min(Math.max(event.clientX-rect.left,24),rect.width-12),offsetY=Math.min(Math.max(event.clientY-rect.top,12),rect.height-8);
      const position=(x,y)=>preview.style.transform=`translate3d(${Math.round(x-offsetX)}px,${Math.round(y-offsetY)}px,0)`;
      const clearTarget=()=>{target?.classList.remove('sx-column-drop-before','sx-column-drop-after','sx-column-drop-target');target=null};
      const cleanup=()=>{cancelAnimationFrame(scrollFrame);scrollFrame=0;clearTarget();source.classList.remove('sx-column-dragging');document.documentElement.classList.remove('sx-column-drag-active');grip.setAttribute('aria-grabbed','false');preview.remove();try{grip.releasePointerCapture(event.pointerId)}catch(_){}};
      const updateTarget=pointer=>{
        clearTarget();
        const candidate=document.elementFromPoint(pointer.clientX,pointer.clientY)?.closest('th[data-table-column-key]');
        if(!candidate||candidate.closest('table')!==state.table||!state.movable.has(candidate.dataset.tableColumnKey)||candidate===source)return;
        target=candidate;const bounds=candidate.getBoundingClientRect();before=pointer.clientX<bounds.left+bounds.width/2;
        candidate.classList.add('sx-column-drop-target',before?'sx-column-drop-before':'sx-column-drop-after');
      };
      const autoScroll=()=>{
        if(!scroller||!lastPointer||!source.isConnected)return;
        const bounds=scroller.getBoundingClientRect(),x=lastPointer.clientX,y=lastPointer.clientY;
        const edge=48;
        if(y>=bounds.top&&y<=bounds.bottom&&x>=bounds.left&&x<=bounds.right){
          const speed=x>bounds.right-edge?Math.ceil(14*(x-bounds.right+edge)/edge):x<bounds.left+edge?-Math.ceil(14*(bounds.left+edge-x)/edge):0;
          if(speed){scroller.scrollLeft=Math.max(0,Math.min(scroller.scrollWidth-scroller.clientWidth,scroller.scrollLeft+speed));updateTarget(lastPointer);}
        }
        scrollFrame=requestAnimationFrame(autoScroll);
      };
      const move=pointer=>{
        if(!moved&&Math.hypot(pointer.clientX-event.clientX,pointer.clientY-event.clientY)<8)return;
        if(!moved){moved=true;preview.style.display='';grip.setAttribute('aria-grabbed','true');source.classList.add('sx-column-dragging');document.documentElement.classList.add('sx-column-drag-active');}
        position(pointer.clientX,pointer.clientY);
        lastPointer={clientX:pointer.clientX,clientY:pointer.clientY};
        updateTarget(lastPointer);
        if(!scrollFrame&&scroller)scrollFrame=requestAnimationFrame(autoScroll);
      };
      const end=pointer=>{pointer.preventDefault();const targetKey=target?.dataset.tableColumnKey;cleanup();if(moved&&targetKey)commit(state,key,targetKey,before)};
      const cancel=()=>cleanup();
      grip.setPointerCapture(event.pointerId);position(event.clientX,event.clientY);
      grip.addEventListener('pointermove',move);
      grip.addEventListener('pointerup',end,{once:true});
      grip.addEventListener('pointercancel',cancel,{once:true});
      const stop=()=>{grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',end);grip.removeEventListener('pointercancel',cancel)};
      grip.addEventListener('pointerup',stop,{once:true});grip.addEventListener('pointercancel',stop,{once:true});
    });
  }

  function widthStateKey(state){return `sprouts-table-column-width-v1:${state.storageKey}`}

  function makeResizer(state,cell,key){
    if(!state.movable.has(key)||cell.querySelector('.table-column-resizer'))return;
    const resizer=document.createElement('span');
    resizer.className='sx-column-resizer table-column-resizer';
    resizer.tabIndex=0;
    resizer.setAttribute('role','separator');
    resizer.setAttribute('aria-orientation','vertical');
    resizer.setAttribute('aria-label',`Resize ${state.labels.get(key)||'column'} column`);
    resizer.title='Drag to resize column';
    cell.appendChild(resizer);

    const change=(amount)=>{
      const widths=state.widths||measureWidths(state);
      const current=widths.get(key)||cell.getBoundingClientRect().width;
      const next=Math.max(88,Math.min(640,Math.round(current+amount)));
      if(next===current)return;
      widths.set(key,next);applyWidths(state,widths);
      liveRegion().textContent=`${state.labels.get(key)||'Column'} column width ${next} pixels.`;
    };
    resizer.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();change(event.key==='ArrowLeft'?-24:24);
    });
    resizer.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      event.preventDefault();event.stopPropagation();
      const widths=state.widths||measureWidths(state),start=widths.get(key)||cell.getBoundingClientRect().width,startX=event.clientX;
      const move=pointer=>{
        const next=Math.max(88,Math.min(640,Math.round(start+pointer.clientX-startX)));
        if(widths.get(key)===next)return;
        widths.set(key,next);applyWidths(state,widths);
      };
      const end=()=>{
        document.documentElement.classList.remove('sx-column-resizing');
        try{resizer.releasePointerCapture(event.pointerId)}catch(_){}
        resizer.removeEventListener('pointermove',move);
        resizer.removeEventListener('pointerup',end);
        resizer.removeEventListener('pointercancel',end);
        const finalWidth=state.widths?.get(key);
        if(finalWidth)liveRegion().textContent=`${state.labels.get(key)||'Column'} column resized to ${finalWidth} pixels.`;
      };
      resizer.setPointerCapture(event.pointerId);
      document.documentElement.classList.add('sx-column-resizing');
      resizer.addEventListener('pointermove',move);
      resizer.addEventListener('pointerup',end,{once:true});
      resizer.addEventListener('pointercancel',end,{once:true});
    });
  }

  function measureWidths(state){
    const widths=new Map();
    state.order.forEach(key=>{
      const cell=state.row.querySelector(`[data-table-column-key="${CSS.escape(key)}"]`);
      if(cell)widths.set(key,Math.max(1,Math.round(cell.getBoundingClientRect().width)));
    });
    return widths;
  }

  function applyWidths(state,widths){
    let group=state.table.querySelector(':scope > colgroup');
    if(!group){group=document.createElement('colgroup');state.table.insertBefore(group,state.table.firstChild);}
    const current=new Map([...group.children].map(col=>[col.dataset.tableColumnKey,col]));
    state.order.forEach(key=>{
      let col=current.get(key);
      if(!col){col=document.createElement('col');col.dataset.tableColumnKey=key;}
      const width=widths.get(key);
      if(width)col.style.width=`${width}px`;
      if(group.children[state.order.indexOf(key)]!==col)group.appendChild(col);
    });
    const total=[...widths.values()].reduce((sum,width)=>sum+width,0);
    state.table.style.tableLayout='fixed';
    state.table.style.width=`${total}px`;
    state.table.style.minWidth=`${total}px`;
    state.widths=widths;sessionWidths.set(widthStateKey(state),new Map(widths));
  }

  function restoreWidths(state){
    const stored=sessionWidths.get(widthStateKey(state));
    if(stored&&!state.widths&&state.order.every(key=>stored.has(key)))applyWidths(state,new Map(stored));
  }

  const icon=(name,state,cls='ic sm',grip=false)=>state?.table.closest('#settingsRoot')&&window.SproutsSettings?.icon
    ?window.SproutsSettings.icon(grip?'grip':name,cls)
    :typeof ic==='function'?ic(name,cls):'';
  function renderPreference(state){
    const pref=state.pref;
    state.table.querySelectorAll('[data-table-column-key]').forEach(cell=>{
      cell.hidden=pref.hidden.has(cell.dataset.tableColumnKey);
    });
    // Small supporting tables have no paginated data provider. Sort complete
    // row groups, keeping expanded details attached to their owning record.
    if(!state.adapterTable&&pref.sort){
      for(const body of state.table.tBodies){
        const groups=[];for(const row of body.rows){
          if(directCells(row).length===state.originalOrder.length)groups.push([row]);else if(groups.length)groups.at(-1).push(row);
        }
        if(!state.baseRows||state.baseRows.some(row=>row.parentElement!==body))state.baseRows=groups.map(group=>group[0]);
        const {key,dir}=pref.sort;
        const text=row=>row.querySelector(`[data-table-column-key="${CSS.escape(key||'')}"]`)?.textContent.trim()||'';
        const next=[...groups].sort((a,b)=>key?text(a[0]).localeCompare(text(b[0]),undefined,{numeric:true,sensitivity:'base'})*(dir==='asc'?1:-1):state.baseRows.indexOf(a[0])-state.baseRows.indexOf(b[0]));
        if(next.some((group,i)=>group[0]!==groups[i]?.[0]))next.flat().forEach(row=>body.appendChild(row));
      }
    }
  }

  function makeHeader(state,cell,key){
    // App-owned headers can reuse drag/resize without adopting page-local sorting.
    if(state.table.dataset.columnHeader==='plain')return;
    if(cell.querySelector('.table-column-head'))return;
    const label=state.labels.get(key);
    if(!label||cell.matches('.col-check,.sx-select-cell,.add-column-head')||cell.querySelector('[role="checkbox"],input[type="checkbox"]')||/^(actions?|find similar|details?|select|more|menu)$/i.test(label))return;
    // React tables retain their existing sort ownership. Their shared grip and
    // resize behavior is safe; their headers must be composed in React itself.
    if(cell.closest('[data-segments],[data-visitors]'))return;
    const adapter=window.SproutsTableColumnAdapter?.(state.table,cell,label);
    if(!adapter&&['grid','pgrid','paiAI4Table'].includes(state.table.id))return;
    state.adapterTable ||= !!adapter;
    const legacy=cell.querySelector('[onclick]');
    const legacyAction=legacy?.onclick;
    const existingIcon=cell.querySelector('.hwrap .ic')?.cloneNode(true);
    const grip=cell.querySelector('.table-column-grip'),resizer=cell.querySelector('.table-column-resizer');
    const head=document.createElement('div');head.className='sx-member-head table-column-head';
    if(grip)head.appendChild(grip);
    const sort=document.createElement('button');sort.type='button';sort.className='sx-sort-head';
    if(existingIcon)sort.appendChild(existingIcon);
    const text=document.createElement('span');text.textContent=label;sort.appendChild(text);
    const direction=document.createElement('span');direction.className='sx-sort-direction';sort.appendChild(direction);
    head.appendChild(sort);
    const trigger=document.createElement('button');trigger.type='button';trigger.className='sx-column-menu-trigger';trigger.innerHTML=icon('chevD',state);
    trigger.setAttribute('aria-label',`${label} column options`);trigger.setAttribute('aria-haspopup','menu');head.appendChild(trigger);
    if(resizer)head.appendChild(resizer);
    cell.replaceChildren(head);cell.removeAttribute('onclick');
    const current=()=>adapter?window.SproutsTableColumnAdapter(state.table,cell,label)?.sort:state.pref.sort?.key===key?state.pref.sort.dir:null;
    const update=()=>{const dir=current();cell.setAttribute('aria-sort',dir==='asc'?'ascending':dir==='desc'?'descending':'none');sort.classList.toggle('on',!!dir);direction.textContent=dir==='asc'?'↑':dir==='desc'?'↓':'';sort.setAttribute('aria-label',`Sort by ${label}${dir?`, ${dir==='asc'?'ascending':'descending'}`:''}`)};
    const doSort=dir=>{if(adapter)adapter.sortBy(dir);else{state.pref.sort={key:dir?key:null,dir};renderPreference(state);state.row.querySelectorAll('.table-column-head').forEach(el=>el.dispatchEvent(new Event('column-sort-update')))};liveRegion().textContent=dir?`${label} sorted ${dir==='asc'?'ascending':'descending'}.`:'Sort cleared.'};
    head.addEventListener('column-sort-update',update);update();
    sort.addEventListener('click',event=>{event.stopPropagation();doSort(current()==='asc'?'desc':'asc')});
    trigger.addEventListener('click',event=>{
      event.stopPropagation();
      const movable=state.order.filter(k=>state.movable.has(k)&&!state.pref.hidden.has(k)),index=movable.indexOf(key),dir=current();
      const options=[
        {label:'Sort ascending',icon:'sortAZ',run:()=>doSort('asc'),on:dir==='asc'},
        {label:'Sort descending',icon:'sortAZ',run:()=>doSort('desc'),on:dir==='desc'},
        {label:'Clear sort',icon:'x',disabled:!dir,run:()=>doSort(null)},null,
        {label:'Move left',icon:'arrowL',disabled:index<=0,run:()=>commit(state,key,movable[index-1],true)},
        {label:'Move right',icon:'arrowR',disabled:index<0||index===movable.length-1,run:()=>commit(state,key,movable[index+1],false)},
      ];
      if(state.movable.has(key)&&!adapter?.required)options.push({label:'Hide column',icon:'eyeOff',run:()=>{if(adapter?.hide)adapter.hide();else{state.pref.hidden.add(key);renderPreference(state)}}});
      if(state.pref.hidden.size)options.push({label:'Show hidden columns',icon:'columns',run:()=>{state.pref.hidden.clear();renderPreference(state)}});
      const contextual=adapter?.actions||[];
      if(!adapter&&legacyAction)contextual.push({label:`More ${label.toLowerCase()} options…`,icon:'settings',run:e=>legacyAction.call(legacy,e)});
      if(contextual.length)options.push(null,...contextual);
      window.popover(trigger,'<div class="pop-head"></div>',210);
      const menu=document.querySelector('#popRoot .pop');if(!menu)return;
      menu.classList.remove('pai-component-menu');menu.classList.add('sx-menu','sx-column-menu','table-column-menu');menu.dataset.usRoot='';menu.dataset.segments='';menu.setAttribute('role','menu');menu.setAttribute('aria-label',`${label} column options`);menu.querySelector('.pop-head').textContent=label;
      trigger.setAttribute('aria-expanded','true');
      options.forEach(option=>{
        if(!option){const sep=document.createElement('div');sep.className='pop-sep';menu.appendChild(sep);return}
        const button=document.createElement('button');button.type='button';button.className='pop-item';button.setAttribute('role','menuitem');button.disabled=!!option.disabled;button.innerHTML=icon(option.icon,state);
        const caption=document.createElement('span');caption.textContent=option.label;button.appendChild(caption);if(option.on)button.insertAdjacentHTML('beforeend',icon('check',state));
        button.onclick=e=>{e.stopPropagation();window.closePop();trigger.setAttribute('aria-expanded','false');option.run({currentTarget:trigger,stopPropagation(){},preventDefault(){}});if(trigger.isConnected)trigger.focus({preventScroll:true})};menu.appendChild(button);
      });
      const r=trigger.getBoundingClientRect();menu.style.left=`${Math.max(8,Math.min(r.right-menu.offsetWidth,innerWidth-menu.offsetWidth-8))}px`;menu.style.top=`${Math.max(8,r.bottom+menu.offsetHeight+6>innerHeight?r.top-menu.offsetHeight-6:r.bottom+6)}px`;
      menu.addEventListener('keydown',e=>{const items=[...menu.querySelectorAll('button:not(:disabled)')],i=items.indexOf(document.activeElement);if(e.key==='Escape'){e.preventDefault();window.closePop();trigger.setAttribute('aria-expanded','false');trigger.focus()}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:items.length-1))%items.length]?.focus()}});
      menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    });
  }

  function enhanceTable(table){
    if(table.matches('.sx-member-table,[data-column-dnd="off"]'))return;
    const row=headRow(table);if(!row)return;
    let state=initialized.get(table);
    if(state){
      const current=directCells(row).map(cell=>cell.dataset.tableColumnKey||'');
      const schemaIntact=current.length===state.originalOrder.length&&current.every(key=>key&&state.originalOrder.includes(key))&&new Set(current).size===current.length;
      if(!schemaIntact){
        if(state.widths){table.style.width='';table.style.minWidth='';table.style.tableLayout='';}
        table.querySelectorAll('.table-column-grip').forEach(grip=>grip.remove());
        table.querySelectorAll('[data-table-column-key]').forEach(cell=>delete cell.dataset.tableColumnKey);
        table.classList.remove('sx-reorderable-table');initialized.delete(table);enhanceTable(table);return;
      }
      applyOrder(state,state.order);restoreWidths(state);renderPreference(state);return
    }
    const cells=directCells(row),seen=new Map(),labels=new Map(),rawLabels=[];
    const originalOrder=cells.map((cell,index)=>{
      const label=labelOf(cell),base=slug(cell.dataset.columnKey||label||`column-${index+1}`),count=(seen.get(base)||0)+1;
      rawLabels.push(label);
      seen.set(base,count);const key=count===1?base:`${base}-${count}`;
      cell.dataset.tableColumnKey=key;labels.set(key,label||`Column ${index+1}`);return key;
    });
    const movable=new Set(originalOrder.filter((key,index)=>!isPinned(cells[index],rawLabels[index],index,cells.length)));
    if(!movable.size)return;
    const signature=originalOrder.join('|'),storageKey=tableIdentity(table,signature);
    if(!tablePreferences.has(storageKey))tablePreferences.set(storageKey,{hidden:new Set(),sort:null});
    state={table,row,originalOrder,order:[...originalOrder],labels,movable,storageKey,pref:tablePreferences.get(storageKey)};
    initialized.set(table,state);table.classList.add('sx-reorderable-table');assignRowKeys(state);
    const stored=load(storageKey);if(table.dataset.columnReorder!=='off'&&validOrder(stored,originalOrder))applyOrder(state,stored);
    state.order.forEach(key=>{if(!movable.has(key))return;const cell=row.querySelector(`[data-table-column-key="${CSS.escape(key)}"]`);if(cell){makeGrip(state,cell,key);makeResizer(state,cell,key)}});
    cells.forEach(cell=>makeHeader(state,cell,cell.dataset.tableColumnKey));
    restoreWidths(state);
    renderPreference(state);
  }

  function enhance(){scheduled=false;document.querySelectorAll('table').forEach(enhanceTable)}
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(enhance)}
  new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhance,{once:true});else enhance();
  window.SproutsTableColumnDnD={refresh:enhance};
})();
